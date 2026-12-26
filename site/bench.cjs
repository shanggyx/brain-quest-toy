// Node 24, isolated loopback integration DB only. Creates up to 24 test accounts.
// node site/bench.cjs [2 4 6 8 24 6] [--port=18090] [--timeout=250]
// node site/bench.cjs --waves=6,6,6 --repeat --output=warm.json
// Without --repeat every reference source has a unique comment, as in the old final run.
'use strict';
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const {randomBytes, randomUUID} = require('node:crypto');
const {setTimeout: sleep} = require('node:timers/promises');
const {parseArgs} = require('node:util');
const {values, positionals} = parseArgs({allowPositionals:true, options:{
  port:{type:'string',default:'18090'}, timeout:{type:'string',default:'250'}, waves:{type:'string'},
  repeat:{type:'boolean',default:false},output:{type:'string',default:'bench.json'}
}});
const port = Number(values.port), timeoutMs = Number(values.timeout)*1000;
if (!Number.isInteger(port) || port<1 || port>65535 || !(timeoutMs>=5000 && timeoutMs<=600000))
  throw Error('Expected --port=1..65535 and --timeout=5..600 seconds');
const origin = 'http://127.0.0.1:'+port;
const specs = [values.waves,...positionals].filter(Boolean).flatMap(s=>s.split(','));
const plan = (specs.length?specs:['2','4','6','8','24','6']).map(s=>{
  const m = /^([1-9]|1[0-9]|2[0-4])(py|cpp|mixed)?$/.exec(s.trim());
  if(!m) throw Error('Each wave requires 1..24, optionally followed by py, cpp or mixed');
  return {count:Number(m[1]), mode:m[2]||'mixed'};
});
const bank = vm.runInNewContext(['game/practice.js','runtime/quests.js','game/problems.js']
  .map(f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8')).join('\n')+'\nChallenges');
if(!/^[a-z0-9][a-z0-9_.-]{0,95}\.json$/i.test(values.output) ||
   /^(con|prn|aux|nul|com[1-9]|lpt[1-9])\./i.test(values.output))
  throw Error('--output must be a simple JSON filename inside site/.local/');
const output = path.join(__dirname,'.local',values.output);
const baselineFile=path.join(__dirname,'benchmark-results.json');
const baseline=fs.existsSync(baselineFile)?
  JSON.parse(fs.readFileSync(baselineFile,'utf8').replace(/^\uFEFF/,'')).final?.batches?.[0]:null;
const pollMs=1500, clients=[], accountCount=Math.max(...plan.map(w=>w.count)), maxPerMinute=6;
const now=()=>new Date().toISOString();
const report={origin,startedAt:now(),pollMs,timeoutMs,plan,repeat:values.repeat,
  baseline:baseline?.startedAt??null,registered:0,requests:0,waves:[]};
function save(){
  fs.mkdirSync(path.dirname(output),{recursive:true});
  fs.writeFileSync(output+'.tmp',JSON.stringify(report,null,2)+'\n');
  fs.renameSync(output+'.tmp',output);
}

async function request(user,route,body){
  const headers={Origin:origin,'X-Quest':'1','User-Agent':'Quest loopback benchmark'};
  if(body)headers['Content-Type']='application/json';
  if(user.id)headers['X-Account-Id']=user.id;
  if(route==='/auth/refresh') headers.Cookie=user.cookie;
  else if(user.token) headers.Authorization='Bearer '+user.token;
  report.requests++;
  const r=await fetch(origin+'/api'+route,{method:body?'POST':'GET',headers,
    body:JSON.stringify(body),redirect:'error',signal:AbortSignal.timeout(15000)});
  if(!r.ok){await r.arrayBuffer();return {http:r.status}}
  const data=await r.json();
  if(route.startsWith('/auth/')){
    const cookie=r.headers.getSetCookie().find(s=>s.startsWith('quest_refresh='))?.split(';')[0];
    if(!data.user?.id || !data.accessToken || !cookie || user.id&&user.id!==data.user.id)
      throw Error('Invalid benchmark session');
    Object.assign(user,{id:data.user.id,token:data.accessToken,cookie,issued:Date.now()});
  }
  return {http:r.status,data};
}
async function register(){
  for(let i=0;i<accountCount;i++){
    const u={number:i+1,submits:[]};
    const r=await request(u,'/auth/register',{username:'bench_'+randomBytes(7).toString('hex'),
      password:randomBytes(20).toString('hex'),nickname:'本地测评'+u.number,avatar:'cat',syncEnabled:false});
    if(!r.data)throw Error('Registration HTTP '+r.http);
    clients.push(u);report.registered++;await sleep(250);
  }
  console.log('Registered',clients.length,'distinct accounts on',origin);
}

function percentiles(xs){
  const a=xs.filter(Number.isFinite).sort((x,y)=>x-y);
  const at=p=>a[Math.ceil(a.length*p)-1]??null;
  return {p50:at(.50),p95:at(.95),max:at(1)};
}
function languageStats(jobs){
  return Object.fromEntries(['py','cpp'].map(lang=>{
    const rows=jobs.filter(j=>j.lang===lang&&Number.isFinite(j.totalMs));
    return [lang,{completed:rows.length,ac:rows.filter(j=>j.state==='AC').length,
      runMs:percentiles(rows.filter(j=>Number.isFinite(j.waitMs)).map(j=>j.totalMs-j.waitMs))}];
  }));
}
function summarize(wave){
  const jobs=wave.jobs, finished=jobs.filter(j=>Number.isFinite(j.totalMs));
  // Use database timestamps and durations to remove status polling latency.
  const start=Math.min(...jobs.map(j=>Date.parse(j.submittedAt)).filter(Number.isFinite));
  const end=finished.map(j=>j.totalMs+(Date.parse(j.submittedAt)-start)).filter(Number.isFinite);
  const span=end.length?Math.max(...end):null;
  return {accepted:jobs.filter(j=>j.accepted).length,completed:finished.length,
    ac:jobs.filter(j=>j.state==='AC').length,
    workers:[...new Set(jobs.map(j=>j.worker).filter(Boolean))],
    httpMs:percentiles(jobs.map(j=>j.httpMs)),waitMs:percentiles(finished.map(j=>j.waitMs)),
    totalMs:percentiles(finished.map(j=>j.totalMs)),
    runMs:percentiles(finished.filter(j=>Number.isFinite(j.waitMs)).map(j=>j.totalMs-j.waitMs)),
    byLanguage:languageStats(jobs),
    within:Object.fromEntries([5,10,30,60].map(t=>[t+'s',end.filter(x=>x<=1000*t).length])),
    serverSpanMs:span, jobsPerSecond:span>0?Number((1000*end.length/span).toFixed(3)):null};
}

// Positive reductions mean faster execution. Compare like-for-like wave positions
// only, so the two 6-job waves retain their own historical baseline.
function compare(w){
  const old=baseline?.waves?.[w.index-1],s=w.summary;
  if(!old||old.count!==w.count||old.mode!==w.mode)return null;
  const b=old.summary,langs=languageStats(old.jobs);
  const drop=(before,after)=>before>0&&Number.isFinite(after)?
    Number((100*(before-after)/before).toFixed(1)):null;
  const sameProblems=old.jobs.every((j,i)=>j.lang===w.jobs[i].lang&&j.problem===w.jobs[i].problem);
  return {sameProblems,comparable:sameProblems&&!values.repeat&&s.ac===w.count&&b.ac===w.count,
    oldServerSpanMs:b.serverSpanMs,oldJobsPerSecond:b.jobsPerSecond,oldByLanguage:langs,
    spanReductionPct:drop(b.serverSpanMs,s.serverSpanMs),
    totalP95ReductionPct:drop(b.totalMs.p95,s.totalMs.p95),
    runP95ReductionPct:{py:drop(langs.py.runMs.p95,s.byLanguage.py.runMs.p95),
      cpp:drop(langs.cpp.runMs.p95,s.byLanguage.cpp.runMs.p95)},
    throughputGainPct:drop(b.jobsPerSecond,s.jobsPerSecond)===null?null:-drop(b.jobsPerSecond,s.jobsPerSecond)};
}

let offset=0;
async function wave({count,mode},index){
  const users=Array.from({length:count},(_,i)=>clients[(i+offset)%clients.length]);
  offset+=count;
  // Rotate the same accounts and hold back the whole burst if any participant is at its cap.
  const until=Math.max(...users.map(u=>u.submits.at(-maxPerMinute)??0))+60100;
  if(until>Date.now())await sleep(until-Date.now());
  for(const u of users)if(Date.now()-u.issued>12*60000){
    const r=await request(u,'/auth/refresh',{});
    if(!r.data)throw Error('Session refresh HTTP '+r.http);
  }
  const inputs=users.map((u,i)=>{
    const problem=(values.repeat?i:index+i)%6, lang=mode==='mixed'?(i%2?'cpp':'py'):mode;
    const answer=bank.program(bank.problems[problem],lang,true);
    const source=values.repeat?answer:answer+'\n'+(lang==='py'?'# ':'// ')+randomUUID()+'\n';
    return {id:randomUUID(),problem,lang,source};
  });
  const jobs=inputs.map(({id,problem,lang},i)=>({account:users[i].number,id,problem,lang,
    http:null,httpMs:null,accepted:false,state:'SENDING',worker:null,waitMs:null,totalMs:null,polls:0}));
  const w={index:index+1,count,mode,startedAt:now(),jobs};
  report.waves.push(w);save();
  const start=performance.now();
  const checkpoint=()=>{w.observedMs=Math.round(performance.now()-start);w.summary=summarize(w);save()};
  async function update(j,i,submit){
    const began=performance.now();
    if(submit)users[i].submits.push(Date.now());else j.polls++;
    try{
      const {http,data}=await request(users[i],submit?'/ranked':'/ranked/'+j.id,submit?inputs[i]:undefined);
      if(submit){j.http=http;j.httpMs=Math.round(performance.now()-began);j.accepted=!!data}
      else j.pollHttp=http;
      if(!data){j.state=submit?'REJECTED':'POLL_ERROR';return}
      if(data.id!==j.id||data.lang!==j.lang||data.problem!==j.problem)throw Error('Job identity mismatch');
      const {state,submittedAt,worker,waitMs,totalMs}=data;
      Object.assign(j,{state,submittedAt,worker,waitMs,totalMs});
    }catch(e){
      j.state=submit?'HTTP_ERROR':'POLL_ERROR';j.error=e.message;
    }
  }
  await Promise.all(jobs.map((j,i)=>update(j,i,true)));
  checkpoint();
  const pending=j=>j.state==='QUEUED'||j.state==='RUNNING';
  while(jobs.some(pending)&&performance.now()-start<timeoutMs){
    // Leave room for submissions and session refreshes below the 900 requests/min cap.
    await sleep(Math.max(pollMs,Math.ceil(jobs.filter(pending).length*60000/720)));
    await Promise.all(jobs.map((j,i)=>pending(j)&&update(j,i,false)));
    checkpoint();
  }
  for(const j of jobs)if(pending(j))j.state='POLL_TIMEOUT';
  w.finishedAt=now();checkpoint();
  w.comparison=compare(w);save();
  console.log('Wave',w.index,count+mode,JSON.stringify(w.summary));
  if(w.comparison){
    const c=w.comparison;
    console.log(c.comparable?'vs old final':'Reference only (source mix or verdicts differ)',
      'span',c.oldServerSpanMs,'->',w.summary.serverSpanMs,'ms, reduction',c.spanReductionPct,
      '%, p95 reduction',c.totalP95ReductionPct,'%, throughput change',c.throughputGainPct,'%');
  }
  if(jobs.some(j=>j.state!=='AC'))process.exitCode=1;
  if(jobs.some(j=>j.state.endsWith('_ERROR')||j.state==='POLL_TIMEOUT'||!j.accepted))
    throw Error('Wave stopped after HTTP failure, rejection or timeout. Inspect jobs in '+output);
}

(async()=>{
  await register();
  for(const [i,spec] of plan.entries())await wave(spec,i);
})().catch(e=>{
  report.error=e.message; console.error(e.message); process.exitCode=1;
}).finally(()=>{
  report.byLanguage=languageStats(report.waves.flatMap(w=>w.jobs));
  console.log('Run time by language (ms)',JSON.stringify(report.byLanguage));
  report.finishedAt=now();report.ok=!process.exitCode;save();
  console.log(report.ok?'PASS':'FAIL',report.requests,'requests. Results',output);
});
