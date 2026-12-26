// One authenticated consumer per CPU slot. No host eval, native compiler or OS
// subprocess ever receives a player's source as a command or script.
'use strict';
const fs=require('node:fs'), path=require('node:path'), vm=require('node:vm');
const {createHmac}=require('node:crypto');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.resolve(__dirname,'..'), resolve=file=>path.join(root,file);
const [worker,port]=process.argv.slice(2);
const key=process.env.QUEST_JUDGE_KEY;
const origin=process.env.QUEST_JUDGE_ORIGIN||'http://127.0.0.1:'+port;
if(!key||key.length<32||!/^[\w-]{1,40}$/.test(worker||'')||
  !/^(http:\/\/127\.0\.0\.1:\d+|https:\/\/[\w.-]+(:\d+)?)$/.test(origin))throw Error('Check node id, judge URL and key');
delete process.env.QUEST_JUDGE_KEY;
const {chromium}=require(process.env.PW_MODULE||'playwright');
const Challenges=vm.runInNewContext(['game/practice.js','runtime/quests.js','game/problems.js'].map(f=>fs.readFileSync(resolve(f),'utf8')).join('\n')+'\nChallenges');
function cases({week,problem}){
 const tests=Challenges.cases(problem);
 // Three additional server-specific inputs in place of three public small cases.
 for(const i of [4,6,8]){
  const bytes=createHmac('sha256',key).update('cases:'+week+':'+problem+':'+i).digest();
  let seed=bytes.readUInt32LE(0);
  function rnd(n){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed/4294967296*n)}
  const n=30+rnd(i*35),a=Array.from({length:n},()=>problem===0?rnd(2):problem===2?rnd(2001)-1000:rnd(1000)+1);
  tests[i]=Challenges.sample(Challenges.problems[problem],a,problem===1?1+rnd(n):1+rnd(n*400))
 }
 return tests
}
const files=['/game/cpp-config.js','/site/judge-host.js','/game/engine.js','/runtime/py.js','/runtime/cpp.js'];
if(fs.existsSync(resolve('runtime/std-pch.js')))files.push('/runtime/std-pch.js');
const host='https://judge.invalid',normalize=s=>s.trim().replace(/\s+/g,' ');
const deck=new Map();
let browser,page,active,stopped=false;
function vectors(job){
 const id=job.week+'-'+job.problem;
 if(!deck.has(id)){
  if(deck.size>=6)deck.delete(deck.keys().next().value);
  deck.set(id,cases(job).map(t=>({input:t.input,out:normalize(t.output)})))
 }
 return deck.get(id)
}
async function bounded(promise,ms){
 let timer;
 try{return await Promise.race([promise,new Promise((_,reject)=>timer=setTimeout(()=>reject(Error('sandbox watchdog')),ms))])}
 finally{clearTimeout(timer)}
}
async function reset(){
 const old=browser;browser=page=null;
 if(old)await bounded(old.close(),5000).catch(()=>process.exit(2))
}
async function start(){
 const env={};
 for(const k of ['PATH','SystemRoot','TEMP','TMP','USERPROFILE','LOCALAPPDATA','HOME','ProgramFiles','WINDIR','COMSPEC','LANG'])if(process.env[k])env[k]=process.env[k];
 browser=await chromium.launch({chromiumSandbox:true,env,executablePath:process.env.CHROMIUM_PATH||undefined,
  args:['--js-flags=--wasm-num-compilation-tasks=2','--disable-background-networking','--disable-extensions','--disable-webgl','--host-resolver-rules=MAP * ~NOTFOUND']});
 const ctx=await browser.newContext({serviceWorkers:'block',acceptDownloads:false,permissions:[]});
 const allowed=new Set(files.map(f=>host+f));
 await ctx.routeWebSocket('**/*',ws=>ws.close());
 await ctx.route('**/*',route=>{
  const req=route.request(),url=req.url();
  if(req.method()!=='GET')return route.abort();
  if(url===host+'/')return route.fulfill({contentType:'text/html',
   headers:{'Content-Security-Policy':"sandbox allow-scripts; default-src 'none'; script-src https://judge.invalid 'wasm-unsafe-eval'; worker-src blob:; connect-src 'none'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'"},
   body:'<!doctype html><html><head></head><body></body></html>'});
  if(allowed.has(url))return route.fulfill({path:resolve(url.slice(host.length)),contentType:'text/javascript'});
  return route.abort()
 });
 page=await ctx.newPage();
 page.on('crash',()=>{console.error('Renderer exited');page=null});
 await page.goto(host+'/',{timeout:10000});
 // Loading all archives concurrently drives up Chromium and transport memory.
 for(const file of files){
  await page.evaluate(src=>new Promise((ok,fail)=>{
   const script=document.createElement('script');
   script.src=src;script.onload=()=>ok(true);script.onerror=()=>fail(Error('Asset unavailable'));
   document.head.append(script)
  }),host+file);
  console.log(worker,'preloaded',file)
 }
 await ctx.setOffline(true);
 await ctx.unrouteAll({behavior:'wait'});
 await ctx.route('**/*',route=>route.abort());
 const session=await ctx.newCDPSession(page);
 await session.send('HeapProfiler.collectGarbage');
 let failed;
 const broken=new Promise((_,reject)=>{failed=()=>reject(Error('Renderer closed during startup'))});
 const owner=page;
 owner.once('crash',failed);
 const t=await Promise.race([broken,page.evaluate(()=>{
  if(self.origin!=='null'||navigator.onLine)throw Error('sandbox isolation unavailable');
  return prime()
 })]);
 owner.off('crash',failed);
 await session.send('HeapProfiler.collectGarbage');
 await session.detach();
 if(!t.snapshot)throw Error('pristine interpreter snapshot unavailable');
 console.log(worker,'warm',JSON.stringify(t))
}
async function evaluate(job){
 const tests=vectors(job),memory=job.problem<2?256:512;
 const cacheKey=job.lang==='cpp'?createHmac('sha256',key).update('clang:'+(job.cacheOwner||job.id)+':'+memory+':'+job.source).digest('hex'):null;
 const owner=page;
 let failed;
 const crashed=new Promise((resolve,reject)=>{failed=()=>reject(Error('Renderer terminated'))});
 owner.once('crash',failed);
 let result;
 try{
  result=await bounded(Promise.race([crashed,owner.evaluate(payload=>evaluateSource(payload),{
  lang:job.lang,source:job.source,inputs:tests.map(t=>t.input),memory,cacheKey})]),90000)
 }finally{owner.off('crash',failed)}
 const out=result?.outputs;
 console.log(job.id,'metrics',JSON.stringify({...result.stats,outputs:out?.length||0}));
 if(result?.kind)return ['TLE','MLE','CE','RE','OLE'].includes(result.kind)?result.kind:'ERR';
 if(!Array.isArray(out)||out.length!==tests.length)return 'ERR';
 return tests.every((t,i)=>typeof out[i]==='string'&&normalize(out[i])===t.out)?'AC':'WA'
}
async function rpc(action,body={}){
 const response=await fetch(origin+'/internal/judge/'+action,{method:'POST',signal:AbortSignal.timeout(6000),redirect:'error',
 headers:{'Content-Type':'application/json','X-Judge-Key':key},body:JSON.stringify({worker,...body})});
 if(!response.ok)throw Error(action+' HTTP '+response.status);
 return response.json()
}
async function main(){
 await bounded(start(),70000);
 console.log(worker,'ready');
 while(!stopped){
  try{
   if(!browser?.isConnected()||!page||page.isClosed()){await reset();await bounded(start(),110000)}
   const job=await rpc('claim');
   if(!job.id){await wait(160);continue}
   const ref={id:job.id,lease:job.lease};
   const beat=setInterval(()=>rpc('beat',ref).catch(()=>{}),6500);
   try{
    const now=Date.now();
    let verdict='ERR';
    try{
     verdict=await evaluate(job);
     // A saturated host can deschedule a renderer during a timed case.
     // Confirm exactly once with a new execution worker and the same per-case limits.
     if(verdict==='TLE'&&!stopped){
      console.log(job.id,'confirm TLE');
      verdict=await evaluate(job)
     }
    }catch(e){verdict='ERR';console.error('Evaluation failed',e.name)}
    if(verdict==='ERR')await reset();
    if(stopped)break;
    const {ok}=await rpc('finish',{...ref,verdict});
    console.log(job.id,job.lang,ok?verdict:'lease expired',Date.now()-now)
   }finally{clearInterval(beat)}
  }catch(e){console.error('Node unavailable',e.message.slice(0,90));await wait(2000)}
 }
}
async function stop(){
 if(stopped)return;
 stopped=true;clearInterval(active);
 await browser?.close().catch(()=>{});
 process.exit(0)
}
process.on('SIGINT',stop);process.on('SIGTERM',stop);
const started=Date.now(),marker=path.join(__dirname,'.local','stop-'+(process.env.QUEST_WRAPPER_PID||process.pid));
active=setInterval(()=>{if(fs.statSync(marker,{throwIfNoEntry:false})?.mtimeMs>=started)stop()},500);
main().catch(e=>{console.error(e.message.slice(0,300));process.exit(1)});
