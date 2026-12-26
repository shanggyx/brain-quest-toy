// Run manually with a fresh local test DB and one idle, optimized worker.
// Usage from the site directory: node judge-regression.cjs [18089|18090]
// Six sequential problem-A submissions under one synthetic account.
'use strict';
const assert=require('node:assert/strict');
const {randomBytes,randomUUID}=require('node:crypto');
const {setTimeout:sleep}=require('node:timers/promises');
const port=process.argv[2]||'18089';
assert(['18089','18090'].includes(port),'Only local test ports 18089 and 18090 are allowed');
const origin='http://127.0.0.1:'+port;
const headers={Origin:origin,'X-Quest':'1','Content-Type':'application/json'};

async function api(path,body){
 const response=await fetch(origin+'/api/'+path,{
  headers,redirect:'error',method:body?'POST':'GET',
  body:JSON.stringify(body),signal:AbortSignal.timeout(20000)
 });
 assert.equal(response.status,200,path+' HTTP '+response.status);
 return response.json()
}

// These are ordinary longest-streak solutions. A fresh program must always
// start with one invocation. Reusing user globals causes an incorrect result.
// The altered constant leaves the first nine fixtures unchanged. The public
// large fixture in game/problems.js has 100000 consecutive ones, so only the
// final case distinguishes the modified program from the correct one.
const sources={
 py:`try:
    invocations += 1
except NameError:
    invocations = 1
n = int(input())
best = streak = 0
for value in map(int, input().split()):
    streak = streak + 1 if value else 0
    best = max(best, streak)
cap = 100000
print(min(cap, best) if invocations == 1 else -1)
`,
 cpp:`#include <bits/stdc++.h>
using namespace std;
int invocations = 0;
int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    ++invocations;
    int n, value, best = 0, streak = 0;
    cin >> n;
    for (int i = 0; i < n; ++i) {
        cin >> value;
        streak = value ? streak + 1 : 0;
        best = max(best, streak);
    }
    const int cap = 100000;
    cout << (invocations == 1 ? min(cap, best) : -1) << '\\n';
    return 0;
}
`
};
const jobs=new Map();
function verifyView(job,id,lang,verdict){
 assert.equal(job.id,id);
 assert.equal(job.problem,0);
 assert.equal(job.lang,lang);
 assert.equal(job.state,verdict,id+' produced '+job.state+' instead of '+verdict);
 assert(job.worker&&job.submittedAt,'Missing dispatch information for '+id);
 assert(Number.isFinite(job.waitMs)&&Number.isFinite(job.totalMs)&&job.totalMs>=job.waitMs&&job.waitMs>=0,
  'Missing or invalid timings for '+id);
 for(const field of ['source','outputs','expected','checks','tests','error','lease','message']){
  assert(!Object.hasOwn(job,field),'Unexpected field '+field)
 }
}
async function run(lang,source,verdict,label){
 const id=randomUUID();
 const start=Date.now();
 let job=await api('ranked',{id,lang,source,problem:0});
 assert.equal(job.id,id);
 assert(['QUEUED','RUNNING'].includes(job.state),'Expected a fresh queued job on each submission');
 while(['QUEUED','RUNNING'].includes(job.state)){
  assert(Date.now()-start<150000,'Judge did not finish '+id);
  await sleep(500);
  job=await api('ranked/'+id)
 }
 verifyView(job,id,lang,verdict);
 jobs.set(id,{lang,verdict});
 console.log(lang,label,id,job.worker,job.state,'queue='+job.waitMs+'ms','total='+job.totalMs+'ms')
}
async function main(){
 const {user,accessToken}=await api('auth/register',{
  username:'reg_'+randomBytes(6).toString('hex'),password:randomBytes(18).toString('hex'),
  nickname:'判题回归',avatar:'cat',syncEnabled:false
 });
 headers.Authorization='Bearer '+accessToken;
 headers['X-Account-Id']=user.id;
 const initial=await api('ranked');
 assert(initial.nodes>0,'Start a real judge on this test site');
 if(initial.nodes>1)console.warn('Multiple workers active. For a same-worker cache test use one idle node.');
 assert.deepEqual(initial.wins,[]);
 assert.equal(initial.jobs.length,0);
 for(const [lang,source] of Object.entries(sources)){
  const changed=source.replace('cap = 100000','cap = 99999');
  assert.notEqual(source,changed);
  await run(lang,source,'AC','original');
  await run(lang,changed,'WA','altered');
  await run(lang,source,'AC','repeat');
  const board=await api('ranked');
  assert.equal(board.week,initial.week,'Week changed during the test, rerun');
  assert.deepEqual(board.wins,[0]);
  const ranks=board.leaders.filter(row=>row.userId===user.id);
  // A long-running load database can have more than fifty earlier winners.
  // Only the public top 50 are returned. The private wins above must still be [0].
  if(ranks.length===0&&board.leaders.length===50){
   console.warn('Outside the top 50. Verified my wins, public points not visible.')
  }else{
   assert.equal(ranks.length,1);assert.equal(ranks[0].points,100);assert.equal(ranks[0].solved,1)
  }
  assert.equal(board.jobs.length,jobs.size);
  const workers=new Set();
  for(const [id,expected] of jobs){
   const row=board.jobs.find(j=>j.id===id);
   assert(row,'Missing distinct submission '+id);
   verifyView(row,id,expected.lang,expected.verdict);
   if(row.lang===lang)workers.add(row.worker)
  }
  if(workers.size>1)console.warn(lang+' ran on multiple nodes. Cache locality is inconclusive.');
  console.log('PASS',lang,'AC / WA / AC, one win',ranks.length?'and 100 points':'')
 }
 assert.equal(jobs.size,6);
 // The public API intentionally hides case counts and cache hits. Correlate
 // the printed job IDs with worker metrics for exact per-submission evidence.
 console.log('PASS 6 separately dispatched jobs, global-state fixtures, revised source and scoring')
}
main().catch(err=>{console.error(err);process.exitCode=1});
