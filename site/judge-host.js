// Loaded only by a node's private, network-disabled Chromium page.
// Keep the compiler and a clean Python snapshot. Run each submission in a
// disposable worker. Never put the expected outputs or node key in this page.
globalThis.installJudgeHost=(bootstrap,runtime)=>{
 'use strict';
 const blobs=new Map(), modules=new Map();
 let clang,image,pyModule;
 const expire=()=>{
  const now=performance.now();
  for(const [k,v] of modules)if(now-v.since>600000)modules.delete(k)
 };
 setInterval(expire,30000);
 const elapsed=start=>Math.round(performance.now()-start);
 function url(lang,mode,limit){
  const id=[lang,mode,limit].join('-');
  if(!blobs.has(id)){
   const payload=acmEngines[lang],pch=acmEngines.pch;
   const build=mode==='compiler';
   const header=build&&pch&&JSON.stringify(pch.config)===JSON.stringify(CppConfig)?pch.data:null;
   const parts=['('+bootstrap+')(',JSON.stringify(build||lang==='py'?payload.assets:{}),',',String(lang==='py'),');\n',
    payload.script,'\n;('+runtime+')(',JSON.stringify(lang),',',JSON.stringify(CppConfig),',',JSON.stringify(header),
    ',1000,',String(limit),',',JSON.stringify(mode),')'];
   blobs.set(id,URL.createObjectURL(new Blob(parts,{type:'text/javascript'})))
  }
  return blobs.get(id)
 }
 function rpc(worker,data,prime=false){
  return new Promise((resolve,reject)=>{
   let timer;
   const finish=result=>{
    clearTimeout(timer);
    worker.onmessage=worker.onerror=worker.onmessageerror=null;
    resolve(result)
   };
   function arm(executing=false){
    clearTimeout(timer);
    timer=setTimeout(()=>{worker.terminate();finish({kind:executing?'TLE':'ERR'})},executing?1000:45000)
   }
   worker.onerror=e=>{e.preventDefault();finish({kind:'ERR'})};
   worker.onmessageerror=()=>finish({kind:'ERR'});
   worker.onmessage=({data:d})=>{
    if(d?.image){if(prime)image=d.image;return}
    if(d?.stage){arm(d.stage==='execute');return}
    finish(d)
   };
   arm();
   try{worker.postMessage(data)}catch(e){clearTimeout(timer);reject(e)}
  })
 }
 async function spawn(lang,limit,compiler=false,prime=false){
  const worker=new Worker(url(lang,compiler?'compiler':'execute',limit),{name:compiler?'compiler':'submission'});
  const reply=await rpc(worker,{boot:true,image:lang==='py'?image:null,pyModule:lang==='py'?pyModule:null},prime);
  if(!reply?.booted){worker.terminate();throw Error(lang+' startup failed')}
  return worker
 }
 globalThis.prime=async()=>{
  const start=performance.now();
  const compilerURL=url('cpp','compiler',512);
  const boot=spawn('cpp',512,true);
  for(const limit of [256,512])url('cpp','execute',limit);
  delete acmEngines.cpp;delete acmEngines.pch;
  clang=await boot;
  URL.revokeObjectURL(compilerURL);
  blobs.delete('cpp-compiler-512');
  const compileMs=elapsed(start);
  const assets=acmEngines.py.assets;
  const bytes=Uint8Array.fromBase64(assets['pyodide.asm.wasm']);
  pyModule=await WebAssembly.compile(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  delete assets['pyodide.asm.wasm'];
  const py=await spawn('py',256,false,true);
  py.terminate();
  url('py','execute',512);
  delete acmEngines.py;
  return {compileMs,initMs:elapsed(start),snapshot:!!image}
 };
 globalThis.evaluateSource=async({lang,source,inputs,memory,cacheKey})=>{
  const start=performance.now(),stats={cache:'-',compileMs:0};
  let module;
  if(lang==='cpp'){
   const now=performance.now();
   expire();
   const cached=modules.get(cacheKey);
   if(cached){
    modules.delete(cacheKey);modules.set(cacheKey,cached);
    module=cached.module;stats.cache='hit'
   }else{
    stats.cache='miss';
    const artifact=await rpc(clang,{src:source,memory});
    if(!artifact?.module)return {kind:artifact?.kind||'ERR',stats};
    module=artifact.module;
    const budget=16*1024*1024;
    let bytes=artifact.bytes;
    for(const item of modules.values())bytes+=item.bytes;
    while(modules.size&&(bytes>budget||modules.size>=16)){
     const key=modules.keys().next().value;
     bytes-=modules.get(key).bytes;modules.delete(key)
    }
    if(artifact.bytes<=budget)modules.set(cacheKey,{module,bytes:artifact.bytes,since:now})
   }
   stats.compileMs=elapsed(start)
  }
  const chunk=lang==='py'?2:inputs.length;
  const outputs=[];
  stats.setupMs=stats.runMs=0;
  for(let i=0;i<inputs.length;i+=chunk){
   const from=performance.now(),worker=await spawn(lang,memory);
   stats.setupMs+=elapsed(from);
   const before=performance.now();
   try{
    const group=inputs.slice(i,i+chunk);
    const r=await rpc(worker,{lang,module,inputs:group,src:lang==='py'?source:undefined});
    stats.runMs+=elapsed(before);
    if(r?.kind)return {kind:r.kind,stats};
    if(!Array.isArray(r?.outputs)||r.outputs.length!==group.length||
       !r.outputs.every(t=>typeof t==='string'&&t.length<=1048576))return {kind:'ERR',stats};
    outputs.push(...r.outputs)
   }finally{worker.terminate()}
  }
  return {outputs,stats}
 }
};
