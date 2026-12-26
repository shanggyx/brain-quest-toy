// Protocol integration only. Run with all actual workers stopped, with the
// server's test QUEST_JUDGE_KEY in the environment. No source is executed here.
// PostgreSQL reads verify erasure independently of the API's redacted views.
'use strict';
const assert = require('node:assert/strict');
const {randomBytes,randomUUID} = require('node:crypto');
const {readFileSync} = require('node:fs');
const {spawnSync} = require('node:child_process');
const {join} = require('node:path');
const {setTimeout:sleep} = require('node:timers/promises');
const origin = 'http://127.0.0.1:18089';
const port = process.env.QUEST_TEST_PG_PORT || '55440';
const key = process.env.QUEST_JUDGE_KEY;
const tag = randomBytes(6).toString('hex');
const one = 'mockA_'+tag, two = 'mockB_'+tag;
const start = performance.now();
let calls = 0;
function pass(msg) {console.log('PASS',msg,'('+Math.round(performance.now()-start)+' ms elapsed)')}

function query(sql) {
  assert(['55439','55440'].includes(port),'Unexpected test Postgres port');
  const work = join(__dirname,'.local');
  const result = spawnSync(join(work,'pgsql/bin/psql.exe'),
    ['-XqAt','-w','-v','ON_ERROR_STOP=1','-h','127.0.0.1','-p',port,
     '-U','quest_app_quest_test','-d','quest_test','-c',sql],
    {encoding:'utf8',windowsHide:true,timeout:10000,env:{
      SystemRoot:process.env.SystemRoot, PATH:process.env.PATH,
      PGOPTIONS:'-c default_transaction_read_only=on -c statement_timeout=5000',
      PGPASSWORD:readFileSync(join(work,'dbpass-quest_test'),'utf8').trim()
    }});
  assert(result.status===0,'Read-only query on the isolated test database failed');
  return result.stdout.trim();
}
async function send(path,{body,user,judgeKey,status=200}={}) {
  const headers = {'X-Quest':'1', Origin:origin};
  if (user) {
    headers.Authorization='Bearer '+user.accessToken;
    headers['X-Account-Id']=user.user.id;
    if (path==='/api/auth/logout') headers.Cookie=user.cookie;
  }
  if (body) headers['Content-Type']='application/json';
  if (judgeKey) headers['X-Judge-Key']=judgeKey;
  ++calls;
  const response = await fetch(origin+path,{
    method:body?'POST':'GET',headers,body:JSON.stringify(body),redirect:'error',
    signal:AbortSignal.timeout(30000)
  });
  assert(response.status===status,path+' returned HTTP '+response.status+' instead of '+status);
  if (status!==200) {await response.arrayBuffer();return}
  const data=await response.json();
  if (path==='/api/auth/register') {
    data.cookie=response.headers.getSetCookie().find(s=>s.startsWith('quest_refresh=')).split(';')[0];
  }
  return data;
}
const register=name=>send('/api/auth/register',{body:{
  username:'rank_'+tag+name,nickname:'排位测试'+name,avatar:'cat',password:randomBytes(18).toString('hex')
}});
const run=(problem=0)=>({id:randomUUID(),problem,lang:'py',source:'print('+problem+')\n'});
const submit=(user,body,status=200)=>send('/api/ranked',{body,user,status});
const board=user=>send('/api/ranked',{user});
const view=(user,id,status=200)=>send('/api/ranked/'+id,{user,status});
const work=(op,worker,job={},verdict)=>send('/internal/judge/'+op,{
  judgeKey:key,body:{worker,id:job.id,lease:job.lease,verdict}
});
const finish=(worker,job,verdict)=>work('finish',worker,job,verdict);
function redacted(job) {
  for(const field of ['source','lease','lease_until','leaseUntil']) assert(!Object.hasOwn(job,field),field+' leaked');
}
function expectJob(job,submission) {
  assert(job.id===submission.id && job.problem===submission.problem && job.lang===submission.lang &&
         job.source===submission.source && !!job.lease,'worker received an unexpected task');
}
function noPending() {
  assert.equal(query('SELECT count(*) FROM ranked_jobs WHERE finished_at IS NULL'),'0',
    'Use an idle test database with no outstanding jobs');
}

async function main(){
  assert(key && key.length>=32,'Set QUEST_JUDGE_KEY to the isolated server test key first');
  noPending();
  await send('/api/ranked',{status:401});
  await submit(undefined,run(),401);
  const a=await register('a'),b=await register('b');
  try {
    // A previous test's heartbeat can stay visible for up to 18 seconds.
    if ((await board(a)).nodes) await sleep(18500);
    assert.equal((await board(a)).nodes,0,'Stop all actual workers before running this test');
    await submit(a,run(),503);
    await send('/internal/judge/claim',{body:{worker:one},judgeKey:'not-an-authorized-test-node',status:403});
    assert.equal((await board(a)).nodes,0);
    assert.deepEqual(await work('claim',one),{});
    assert.equal((await board(a)).nodes,1);
    await send('/api/scores',{user:a,body:{score:450,elapsed:12000}});
    assert.deepEqual((await board(a)).wins,[]);
    pass('authenticated ranked queue, offline 503, unregistered node rejected, entertainment score isolated');

    const first=run(),retry=run(),failure=run(1);
    const pair=await Promise.all([submit(a,first),submit(a,first)]);
    for(const job of pair){assert.equal(job.state,'QUEUED');redacted(job)}
    assert.equal((await board(a)).jobs.length,1);
    await view(b,first.id,404);
    await submit(b,first,404);
    assert.equal((await board(b)).jobs.length,0);
    // All IDs in SQL below are locally generated UUIDs, never server or user input.
    assert.equal(query("SELECT count(*) FROM ranked_jobs WHERE id='"+first.id+"' AND source IS NOT NULL"),'1');
    const old=await work('claim',one);
    expectJob(old,first);
    assert.deepEqual(await work('claim',two),{});
    assert((await work('beat',one,old)).ok);
    assert.equal((await finish(two,old,'AC')).ok,false);
    assert.equal((await finish(one,{id:first.id,lease:randomUUID()},'AC')).ok,false);
    assert.equal((await view(a,first.id)).state,'RUNNING');
    pass('idempotent submission, cross-account isolation, exclusive claim, heartbeat and receipt ownership');

    await submit(a,retry);
    await submit(a,failure);
    await submit(a,run(2),429);
    const claimed=await Promise.all([work('claim',one),work('claim',two)]);
    assert.equal(new Set(claimed.map(j=>j.id)).size,2);
    const owners=new Map(claimed.map((j,i)=>[j.id,[i?two:one,j]]));
    const [nodeB,second]=owners.get(retry.id);
    const [nodeC,third]=owners.get(failure.id);
    expectJob(second,retry);expectJob(third,failure);
    assert((await finish(nodeB,second,'AC')).ok);
    assert(!(await finish(nodeB,second,'AC')).ok);
    assert((await finish(nodeC,third,'WA')).ok);
    assert.equal((await view(a,failure.id)).state,'WA');
    pass('per-account queue limit, independent concurrent claims, AC/WA settlement and duplicate callback');

    // Exercise the real 30 s database lease without writing timestamps directly.
    await sleep(31000);
    assert(!(await work('beat',one,old)).ok);
    assert(!(await finish(one,old,'WA')).ok);
    const replacement=await work('claim',two);
    expectJob(replacement,first);
    assert(old.lease!==replacement.lease,'new owner must get a fresh lease');
    assert(!(await finish(one,old,'WA')).ok);
    assert((await finish(two,replacement,'AC')).ok);
    const summary=await board(a);
    assert.deepEqual(summary.wins,[0]);
    const me=summary.leaders.find(entry=>entry.userId===a.user.id);
    assert(me && me.points===100 && me.solved===1,'two ACs must count once');
    assert.equal(summary.jobs.length,3);
    summary.jobs.forEach(redacted);
    const last=await view(a,first.id);
    redacted(last);assert.equal(last.state,'AC');
    assert.deepEqual((await board(b)).wins,[]);
    const ids=[first,retry,failure].map(job=>"'"+job.id+"'").join(',');
    assert.equal(query('SELECT count(*) FROM ranked_jobs WHERE id IN ('+ids+
      ') AND source IS NULL AND lease IS NULL AND lease_until IS NULL AND finished_at IS NOT NULL'),'3');
    noPending();
    pass('real lease timeout, late receipt rejection, reassignment, one weekly award and SQL source erasure');
  } finally {
    for (const user of [a,b]) await send('/api/auth/logout',{user,body:{}});
  }
  pass(calls+' HTTP calls, simulated workers only');
}
main().catch(error=>{
  console.error('Ranked protocol test failed after',calls,'requests:',error.message);
  process.exitCode=1;
});
