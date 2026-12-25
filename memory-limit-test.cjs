const pw=require(process.env.PW_MODULE||'playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await pw.chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
  const p=await b.newPage();
  await p.goto(require('node:url').pathToFileURL(require('node:path').resolve(process.argv[2]||'game/index.html')).href);
  const probe=async(lang,src,memory=256)=>{const r=await p.evaluate(([l,s,m])=>Judge.run(l,s,[''],undefined,undefined,false,m),[lang,src,memory]);console.log(lang,memory,JSON.stringify(r).slice(0,390));return r};
  const results=[];
  for(const lang of ['py','cpp']){
   for(const memory of [256,512]){
    const src=lang==='py'?'x=bytearray('+memory+'*1024**2);print(len(x))':'#include <bits/stdc++.h>\nint main(){std::vector<char> a('+memory+'u<<20); std::cout<<a.size();}';
    results.push((await probe(lang,src,memory)).kind);
    results.push((await probe(lang,lang==='py'?'print(41+1)':'#include <bits/stdc++.h>\nint main(){std::cout<<42;}',memory)).outputs?.[0]?.trim())
   }
  }
  results.push((await probe('cpp','int main(){__builtin_trap();}')).kind);
  results.push((await probe('cpp','#include <cstdlib>\nint main(){auto p=malloc(300u<<20);return p?0:1;}')).kind);
  assert.deepEqual(results,['MLE','42','MLE','42','MLE','42','MLE','42','RE','MLE'])
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
