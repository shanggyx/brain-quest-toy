// Batch independent programs to amortize the local wasm compiler startup.
const pw=require(process.env.PW_MODULE||'playwright'),assert=require('node:assert/strict');
const url=require('node:url').pathToFileURL(require('node:path').resolve('index.html')).href;
(async()=>{
 const browser=await pw.chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
  const page=await browser.newPage();
  await page.goto(url);
  const sizes=await page.evaluate(()=>[0,1,2].map(l=>Challenges.problems.filter(p=>p.level===l).length));
  assert.deepEqual(sizes,[102,102,102]);
  for(const lang of ['py','cpp']){
   const size=lang==='py'?300:75;
   for(let start=0;start<300;start+=size){
    const r=await page.evaluate(async({start,size,lang})=>{
     const list=Practice.problems.slice(start,start+size);
     const codes=list.map(p=>Practice.program(p,lang,true));
     const src=lang==='py'?'import sys\ncode = '+JSON.stringify(codes)+'\nexec(code[int(sys.stdin.readline())], {"__name__":"__main__"})':
      codes.map((s,i)=>s.replace('int main()', 'int solve'+i+'()')).join('\n')+
      '\nint main(){ios::sync_with_stdio(false);cin.tie(nullptr);int id;cin>>id;switch(id){'+codes.map((s,i)=>'case '+i+':return solve'+i+'();').join('')+'}}';
     const data=list.flatMap((p,i)=>Practice.cases(p).map(t=>({input:i+'\n'+t.input,output:t.output})));
     const res=await Judge.run(lang,src,data.map(t=>t.input));
     if(res.error)return [res.kind,res.error.slice(-1400),res.outputs?.length];
     return res.outputs.flatMap((s,i)=>s.trim().split(/\s+/).join(' ')===data[i].output?[]:[[list[Math.floor(i/10)].name,i%10,s.slice(0,64),data[i].output.slice(0,64)]]).slice(0,6)
    },{start,size,lang});
    console.log(lang,start,size,r);assert.deepEqual(r,[])
   }
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
