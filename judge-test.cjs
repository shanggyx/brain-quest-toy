const pw=require(process.env.PW_MODULE||'playwright'),assert=require('node:assert/strict');
(async()=>{
const b=await pw.chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
try{
const p=await b.newPage();p.on('pageerror',e=>console.error(e.message.slice(0,500)));
await p.goto(require('url').pathToFileURL(require('path').resolve('index.html')).href);
for(let lang of ['py','cpp']){
 for(let i=0;i<6;i++){
 const r=await p.evaluate(async([lang,i])=>{
 const a=Challenges.cases(i),src=Challenges.program(Challenges.problems[i],lang,true);
 const r=await Judge.run(lang,src,a.map(x=>x.input));
 if(r.error)return r;
 return r.outputs.filter((x,j)=>x.trim()!==a[j].output)
 },[lang,i]);
 console.log(lang,i,JSON.stringify(r).slice(0,650));assert.deepEqual(r,[])
 }
}
for(const [src,result] of [['print(','CE'],['1/0','RE'],['while True: pass','TLE']]){
const r=await p.evaluate(s=>Judge.run('py',s,['']),src);assert.equal(r.kind,result);console.log(result)
}
}finally{await b.close()}
})()
