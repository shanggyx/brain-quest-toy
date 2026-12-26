// Controlled, bounded fixtures. For an idle local site with real consumers.
'use strict';
const assert=require('node:assert/strict');
const {randomUUID,randomBytes}=require('node:crypto');
const sleep=require('node:timers/promises').setTimeout;
const port=process.argv[2]||'18089';
assert(['18089','18090'].includes(port));
const origin='http://127.0.0.1:'+port;
const headers={Origin:origin,'X-Quest':'1','Content-Type':'application/json'};
async function send(path,body){
 const res=await fetch(origin+'/api/'+path,{headers,method:body?'POST':'GET',redirect:'error',body:JSON.stringify(body),signal:AbortSignal.timeout(15000)});
 assert.equal(res.status,200,path+' HTTP '+res.status);
 return res.json()
}
async function run(lang,source,expected){
 const id=randomUUID(),start=Date.now();
 let job=await send('ranked',{id,lang,source,problem:0});
 while(['QUEUED','RUNNING'].includes(job.state)&&Date.now()-start<150000){
  await sleep(1000);job=await send('ranked/'+id)
 }
 console.log(lang,expected,job.state,job.totalMs+'ms',job.worker);
 assert.equal(job.state,expected);
 for(const k of ['source','tests','checks','outputs','expected','lease','error','message'])assert(!Object.hasOwn(job,k),k)
}
(async()=>{
 const {user,accessToken}=await send('auth/register',{username:'verdict_'+randomBytes(6).toString('hex'),password:randomBytes(20).toString('hex'),nickname:'判题测试',avatar:'cat',syncEnabled:false});
 headers.Authorization='Bearer '+accessToken;
 headers['X-Account-Id']=user.id;
 assert((await send('ranked')).nodes>0);
 // Deliberately invalid submissions, including one bounded by the per-case watchdog.
 await run('py','print(0)','WA');
 await run('cpp','int main( {','CE');
 await run('py','raise ValueError("fixture")','RE');
 await run('py','while True: pass','TLE');
 await run('py','print("a"*1100000)','OLE');
 await run('py','buf=bytearray(300*1024*1024)','MLE');
 const board=await send('ranked');
 assert.deepEqual(board.wins,[]);assert.equal(board.jobs.length,6);
 console.log('PASS 6 real failure verdicts, no points or hidden output')
})().catch(e=>{console.error(e);process.exitCode=1});
