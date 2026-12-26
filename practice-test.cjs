// Batch independent programs to amortize the local wasm compiler startup.
const pw=require(process.env.PW_MODULE||'playwright'),assert=require('node:assert/strict');
const url=require('node:url').pathToFileURL(require('node:path').resolve('index.html')).href;
(async()=>{
 const browser=await pw.chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
  const page=await browser.newPage();
  await page.goto(url);
  const sizes=await page.evaluate(()=>[0,1,2].map(l=>Challenges.problems.filter(p=>p.level===l).length));
  assert.deepEqual(sizes,[120,120,120]);
  for(const lang of process.argv[2]?[process.argv[2]]:['cpp','py']){
   let size;
   for(let start=Number(process.argv[3]||0);start<360;start+=size){
    size=lang==='py'?(start<6?1:start<66?5:14):45;
    const r=await page.evaluate(async({start,size,lang})=>{
     const list=Challenges.problems.slice(start,start+size);
     const codes=list.map(p=>Challenges.program(p,lang,true));
     const src=lang==='py'?[
       'import sys, io','streams=sys.stdin,sys.stdout',
       'for code in '+JSON.stringify(codes)+':',
       '    raw=streams[0].read(int(streams[0].readline()))',
       '    sys.stdin,sys.stdout=io.StringIO(raw),io.StringIO()',
       '    exec(code, {"__name__":"__main__"})',
       '    output=sys.stdout.getvalue()',
       '    sys.stdin,sys.stdout=streams',
       '    print(output.strip())'
     ].join('\n'):
      codes.map((s,i)=>s.replace('int main()', 'int solve'+i+'()')).join('\n')+
      '\nint main(){ios::sync_with_stdio(false);cin.tie(nullptr);int id;cin>>id;switch(id){'+codes.map((s,i)=>'case '+i+':return solve'+i+'();').join('')+'}}';
     // Pack trusted fixtures by test index so interpreter startup stays bounded.
     const fixtures=list.map((p,i)=>Challenges.cases(start+i));
     const data=lang==='py'?Array.from({length:10},(_,j)=>({
       input:fixtures.map(c=>c[j].input.length+'\n'+c[j].input).join(''),
       output:fixtures.map(c=>c[j].output).join('\n')
     })):list.flatMap((p,i)=>Challenges.cases(start+i).map(t=>({input:i+'\n'+t.input,output:t.output})));
     const res=await Judge.run(lang,src,data.map(t=>t.input));
     if(res.error)return [res.kind,res.error.slice(-1400),res.outputs?.length];
     return res.outputs.flatMap((s,i)=>s.trim().split(/\s+/).join(' ')===data[i].output.trim().split(/\s+/).join(' ')?[]:[[list[Math.floor(i/10)].name,i%10,s.slice(0,64),data[i].output.slice(0,64)]]).slice(0,6)
    },{start,size,lang});
    console.log(lang,start,size,r);assert.deepEqual(r,[])
   }
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
