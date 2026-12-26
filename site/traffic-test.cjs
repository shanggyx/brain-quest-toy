// Short loopback smoke check on synthetic data. This does not model production capacity.
const assert=require('node:assert/strict'),{randomBytes}=require('node:crypto');
const origin='http://127.0.0.1:18089';
async function call(path,identity,method='GET',body){
 const headers={Origin:origin,'X-Quest':'1','Content-Type':'application/json'};
 if(identity){headers['X-Account-Id']=identity.user.id;headers.Authorization='Bearer '+identity.accessToken}
 const r=await fetch(origin+'/api/'+path,{headers,method,body:JSON.stringify(body)});
 assert.equal(r.status,200,path+' '+r.status);return await r.json()
}
(async()=>{
 const clients=[];
 for(let i=0;i<8;i++)clients.push(await call('auth/register',null,'POST',{
  username:'load_'+randomBytes(6).toString('hex'),password:randomBytes(20).toString('hex'),
  nickname:'本地读写测试',avatar:'sage',syncEnabled:true
 }));
 const started=performance.now(),times={};
 await Promise.all(clients.map(async u=>{
   let v=0;
   for(let i=0;i<40;i++){
     const t=performance.now();
     const mode=i%4,kind=['save','load','rank','load'][mode];
     if(mode===0){
       const result=await call('saves/1',u,'PUT',{version:v,data:{'code-0-py':'# test\n'.repeat(640),best:i}});
       assert.equal(result.version,++v)
     }else if(mode===2)await call('leaderboard',u);
     else assert.equal((await call('saves/1',u)).version,v);
     (times[kind]??=[]).push(performance.now()-t)
   }
 }));
 const ms=performance.now()-started;
 console.log('8 clients, 320 requests, duration ms',Math.round(ms),'requests/s',Math.round(320000/ms));
 for(const [k,list] of Object.entries(times)){
   list.sort((a,b)=>a-b);
   console.log(k,list.length,'p50 / p95 / max ms',...[.5,.95,1].map(q=>list[Math.ceil(q*list.length)-1].toFixed(1)))
 }
})().catch(e=>{console.error(e);process.exitCode=1})
