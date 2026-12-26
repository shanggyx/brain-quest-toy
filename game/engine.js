// Load only the selected language. The worker uses an in-memory archive instead of a network.
globalThis.acmEngines={};
const Judge=(()=>{
 const caseMs=1000;
 const memoryFor=p=>p.level===0?256:512;
 const verdicts={MLE:'Memory Limit Exceeded',AC:'Accepted',WA:'Wrong Answer',TLE:'Time Limit Exceeded',CE:'Compilation Error',RE:'Runtime Error',OLE:'Output Limit Exceeded',ERR:'System Error',STOP:'Cancelled'};
 const requests={};
 let pythonImage=null;
 function load(lang){
  if(!requests[lang])requests[lang]=new Promise((resolve,reject)=>{
   const tag=document.createElement('script');tag.src=window.engineRoot+(lang==='pch'?'std-pch':lang)+'.js';
   tag.onload=()=>resolve(acmEngines[lang]);
   tag.onerror=()=>{delete requests[lang];reject(Error('找不到运行环境，请完整解压游戏并保留 runtime 文件夹。'))};
   document.head.append(tag)
  });
  return requests[lang]
 }
 function bootstrap(assets,py){
  // Only Pyodide needs the same files for each new interpreter.
  const cache=new Map();
  globalThis.unpack=async data=>{
   let bytes;
   if(Uint8Array.fromBase64)bytes=Uint8Array.fromBase64(data);
   else{
    const bin=atob(data);bytes=new Uint8Array(bin.length);
    for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i)
   }
   return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  };
  globalThis.fetch=async url=>{
   const name=String(url).split('/').pop(),data=assets[name];
   if(typeof data!=='string')throw Error('本地运行环境不含 '+name);
   const raw=await (cache.get(name)||unpack(data));
   if(py)cache.set(name,raw);
   return new Response(raw,{headers:{'content-type':name.endsWith('wasm')?'application/wasm':'application/octet-stream','content-length':String(raw.byteLength)}})
  }
 }
 function runtime(language,config,headerData,caseMs,memoryMiB,mode='local'){
  let memoryBytes=memoryMiB*1048576;
  // Pyodide creates a separate linear memory for each interpreter in this worker.
  if(language==='py'){
   WebAssembly.Memory=class extends WebAssembly.Memory{
    constructor(options){super({...options,maximum:Math.min(options.maximum??65536,memoryBytes/65536)})}
   }
  }
  const exceeded=()=>{throw Object.assign(Error('Memory Limit Exceeded'),{kind:'MLE'})};
  // Trap allocation failures separately from ordinary aborts in no-exception WASI builds.
  const allocator=`
extern "C" {
 using Size=__SIZE_TYPE__;
 __attribute__((import_module("judge"),import_name("oom"),noreturn)) void oom();
 void *__real_malloc(Size);
 void *__real_calloc(Size,Size);
 void *__real_realloc(void*,Size);
 void *__wrap_malloc(Size n){void *p=__real_malloc(n); if(!p && n)oom(); return p;}
 void *__wrap_calloc(Size n,Size m){void *p=__real_calloc(n,m); if(!p && n && m)oom(); return p;}
 void *__wrap_realloc(void *old,Size n){void *p=__real_realloc(old,n); if(!p && n)oom(); return p;}
}`;
  let snapshot,pristine,pch,allocatorObject;
  const modules=new Map();
  const notify=(stage,index)=>postMessage({stage,index});
  const encoder=new TextEncoder(),decoder=new TextDecoder();
  const pyJudge=`
import sys,io,marshal
class Output(io.BytesIO):
    def write(self,b):
        if self.tell()+len(b)>1048576:
            raise RuntimeError("输出超过 1 MiB")
        return super().write(b)
def judge_one(code, inp):
    stdin, stdout, stderr = sys.stdin, sys.stdout, sys.stderr
    out, err = Output(), Output()
    try:
        sys.stdin=io.TextIOWrapper(io.BytesIO(inp.encode()),encoding="utf-8")
        sys.stdout=io.TextIOWrapper(out,encoding="utf-8",write_through=True)
        sys.stderr=io.TextIOWrapper(err,encoding="utf-8",write_through=True)
        try:
            exec(marshal.loads(bytes.fromhex(code)),{'__name__':'__main__','__file__':'main.py'})
        except MemoryError:
            return None
        except SystemExit as x:
            if x.code not in (None,0): raise RuntimeError('exit '+str(x.code))
        return out.getvalue().decode('utf-8',errors='replace')
    finally:
        sys.stdin,sys.stdout,sys.stderr=stdin,stdout,stderr
`;
  const interpreter=options=>loadPyodide({indexURL:'https://local.invalid/python/',jsglobals:Object.create(null),...options});
  async function init(image){
   if(language==='py'){
    if(image){snapshot=image;return}
    // Snapshot the pinned Pyodide build before any user code, files or globals exist.
    try{
     pristine=await interpreter({_makeSnapshot:true});
     snapshot=pristine.makeMemorySnapshot();
     postMessage({image:snapshot})
    }catch{pristine=await interpreter()}
   }else if(mode!=='execute'){
    await Promise.all([runClang(),headerData?unpack(headerData).then(raw=>{pch=new Uint8Array(raw)}).catch(()=>{}):null]);
    headerData=null;
    if(mode==='compiler'){
     const tree=await runClang([...config.flags,'-c','alloc.cpp','-o','alloc.o'],{'alloc.cpp':allocator});
     allocatorObject=tree['alloc.o'];
     if(!allocatorObject)throw Error('allocator setup failed')
    }
   }
  }
  let ready;
  async function fresh(){
   let py=pristine;pristine=null;
   if(!py&&snapshot){
    try{py=await interpreter({_loadSnapshot:snapshot})}catch{snapshot=null}
   }
   py??=await interpreter();
   py.runPython(pyJudge);
   return py
  }
  async function build(src){
   if(mode==='local'&&modules.has(src))return modules.get(src);
   async function compile(usePch){
    let log='';
    try{
     const extra=usePch?['-include-pch','std.pch']:[];
     const support=allocatorObject?'alloc.o':'alloc.cpp';
     const tree=await runClang([...config.flags,...extra,'-Wl,--max-memory='+memoryBytes+',--wrap=malloc,--wrap=calloc,--wrap=realloc','main.cpp',support,'-o','result.wasm'],
      {'main.cpp':src,[support]:allocatorObject||allocator,bits:{'stdc++.h':config.header},...(usePch?{'std.h':config.header,'std.pch':pch}:{})},
      {stderr:b=>{if(b&&log.length<6000)log+=decoder.decode(b)},stdout:()=>{},decodeASCII:false});
     const bytes=tree['result.wasm'];
     if(mode==='compiler'&&bytes.byteLength>8*1048576)exceeded();
     const module=await WebAssembly.compile(bytes);
     return mode==='compiler'?{module,bytes:bytes.byteLength}:module
    }catch(e){
     if(/maximum memory too small|initial memory too large/i.test(log))exceeded();
     throw Error(log||String(e))
    }
   }
   // Never force an umbrella header ahead of a user macro or a different include.
   let compiled;
   if(pch&&/^\s*#\s*include\s*<bits\/stdc\+\+\.h>\s*(?:\n|$)/.test(src)){
    try{compiled=await compile(true)}catch(e){
     if(!/precompiled|PCH|std\.pch/i.test(e.message))throw e;
     pch=null
    }
   }
   compiled??=await compile(false);
   if(mode==='compiler')return compiled;
   if(modules.size>=3)modules.delete(modules.keys().next().value);
   modules.set(src,compiled);
   return compiled
  }
  async function cpp(input,compiled){
   const {WASI,OpenFile,File,ConsoleStdout}=Shim;
   let output='',err='',count=0;
   function stream(isErr){
    const dec=new TextDecoder();
    return new ConsoleStdout(buf=>{
     if((count+=buf.length)>1048576)throw Error('输出超过 1 MiB');
     const part=dec.decode(buf,{stream:true});if(isErr)err+=part;else output+=part
    })
   }
   const wasi=new WASI(['main'],[],[new OpenFile(new File(encoder.encode(input))),stream(false),stream(true)]);
   const instance=await WebAssembly.instantiate(compiled,{wasi_snapshot_preview1:wasi.wasiImport,judge:{oom:exceeded}});
   const status=wasi.start(instance);
   if(status)throw Error(err||'exit '+status);
   return output
  }
  const normalize=s=>s.trim().split(/\s+/).join(' ');
  onmessage=async({data})=>{
   if(data.boot){
    if(language==='py'&&mode==='execute'&&data.pyModule){
     // Reuse only Pyodide's compiled, immutable wasm. Every load instantiates
     // fresh memory, globals, imports and filesystem for a single test case.
     const module=data.pyModule,fetchAsset=globalThis.fetch;
     const streaming=WebAssembly.instantiateStreaming.bind(WebAssembly);
     const markers=new WeakSet();
     globalThis.fetch=async url=>{
      if(!String(url).endsWith('/pyodide.asm.wasm'))return fetchAsset(url);
      const response=new Response(null,{headers:{'Content-Type':'application/wasm'}});
      markers.add(response);return response
     };
     WebAssembly.instantiateStreaming=async(response,imports)=>{
      const asset=await response;
      if(markers.has(asset))return {module,instance:await WebAssembly.instantiate(module,imports)};
      return streaming(asset,imports)
     }
    }
    ready=init(data.image).then(()=>null,e=>String(e));
    if(mode!=='local')ready.then(error=>postMessage({booted:!error}));
    return
   }
   const {lang,src,inputs,expected}=data;
   const outputs=[],checks=[];let stage='load';
   function fail(kind,message){
    postMessage(expected?{kind}:{error:message,kind,outputs})
   }
   try{
    const failure=await ready;
    if(failure)throw Error(failure);
    let py,compiled;
    if(mode==='compiler'){
     stage='compile';memoryBytes=(data.memory===256?256:512)*1048576;
     const artifact=await build(src);
     postMessage(artifact);return
    }
    if(lang==='py')py=await fresh();
    notify('compile');stage='compile';
    if(py){
     py.globals.set('_source',src);
     compiled=py.runPython("marshal.dumps(compile(_source,'main.py','exec')).hex()")
    }else compiled=mode==='execute'?data.module:await build(src);
    for(const [i,input] of inputs.entries()){
     if(lang==='py'&&i){
      stage='load';notify('load',i);
      py=await fresh()
     }
     stage='execute';notify('execute',i);
     const start=performance.now();
     let text;
     if(lang==='py'){
      py.globals.set('_code',compiled);py.globals.set('_input',input);
      text=py.runPython('judge_one(_code,_input)');py=null;
      if(text==null)exceeded()
     }else text=await cpp(input,compiled);
     if(performance.now()-start>caseMs)return fail('TLE','单个用例运行超时');
     notify('compare',i);
     if(expected)checks.push(normalize(text)===normalize(expected[i]));
     else outputs.push(text)
    }
    postMessage(expected?{checks}:{outputs})
   }catch(e){
    if(e.kind==='MLE')return fail('MLE','Memory Limit Exceeded');
    fail(stage==='compile'?'CE':stage==='load'?'ERR':String(e).includes('输出超过 1 MiB')?'OLE':'RE',String(e).slice(-5000))
   }
  }
 }
 // Only the standalone judge page installs this hook before loading the engine.
 if(typeof globalThis.installJudgeHost==='function')globalThis.installJudgeHost(bootstrap,runtime);
 function lane(){
 let worker,language,timeout,pending,sourceURL,epoch=0,idle,pyCases=0,limit;
 function stop(reason='已停止运行'){
  epoch++;clearTimeout(idle);clearTimeout(timeout);worker?.terminate();worker=null;
  if(sourceURL)URL.revokeObjectURL(sourceURL);sourceURL=null;
  if(pending){pending.resolve({error:reason,kind:'STOP'});pending=null}
 }
 function retire(){clearTimeout(idle);idle=setTimeout(()=>{if(!pending)stop()},120000)}
 // Cancel active work immediately. Reuse an idle compiler between consecutive questions.
 function release(){if(pending)stop();else if(worker)retire()}
 async function ensure(lang){
  if(worker)return;
  const ticket=epoch;
  const [payload,pch]=await Promise.all([load(lang),lang==='cpp'?load('pch').catch(()=>null):null]);
  if(ticket!==epoch||worker)return;
  if(!payload)throw Error('语言包未加载');
  const data=pch&&JSON.stringify(pch.config)===JSON.stringify(CppConfig)?pch.data:null;
  const contents=['('+bootstrap.toString()+')(',JSON.stringify(payload.assets),',',String(lang==='py'),');\n',payload.script,'\n;('+runtime.toString()+')(',JSON.stringify(lang),',',JSON.stringify(CppConfig),',',JSON.stringify(data),',',String(caseMs),',',String(limit),')'];
  sourceURL=URL.createObjectURL(new Blob(contents,{type:'text/javascript'}));
  worker=new Worker(sourceURL);
  worker.onerror=()=>stop();
  pyCases=0;
  worker.addEventListener('message',event=>{
   if(event.data.image){pythonImage=event.data.image;event.stopImmediatePropagation()}
  });
  worker.postMessage({boot:true,image:lang==='py'?pythonImage:null})
 }
 function warm(lang,memory){
  if(pending)return;
  if(language!==lang||limit!==memory){stop();language=lang;limit=memory}
  retire();ensure(lang).catch(()=>{})
 }
 function run(lang,src,inputs,report,expected,memory){
  if(language!==lang||limit!==memory)stop();
  limit=memory;
  language=lang;clearTimeout(idle);
  return new Promise(resolve=>{
   const job=pending={resolve};
   let state='load',index=0;
   function arm(ms){
    clearTimeout(timeout);timeout=setTimeout(()=>{
     if(pending!==job)return;
     pending=null;stop();resolve({error:state==='execute'?'第 '+(index+1)+' 个用例运行超时':'运行环境启动或编译超时',kind:state==='execute'?'TLE':'ERR'})
    },ms)
   }
   function fail(msg){
    if(pending!==job)return;
    pending=null;stop();resolve({error:msg,kind:'ERR'})
   }
   report('load');arm(75000);
   ensure(lang).then(()=>{
    if(pending!==job)return;
    worker.onerror=e=>{e.preventDefault();fail(e.message||'浏览器未能启动 Web Worker')};
    worker.onmessage=({data})=>{
     if(pending!==job)return;
     if(data.stage){
      state=data.stage;index=data.index||0;arm(state==='execute'?caseMs:75000);
      if(state!=='compare'&&!(state==='load'&&index))report(state,expected?undefined:index);
      return
     }
     clearTimeout(timeout);pending=null;resolve(data);
     // Pyodide retains Wasm memory across interpreter restores. The clean startup
     // image survives worker retirement, but user state and old heaps never do.
     if(lang==='py')pyCases+=inputs.length;
     if(data.kind==='ERR'||pyCases>=10)stop();else retire()
    };
    worker.postMessage({lang,src,inputs,expected})
   }).catch(e=>fail(e.message))
  })
 }
 return {run,stop,warm,release,get language(){return language}}
 }
 // Limit concurrent compiler memory. Each task owns its worker until completion.
 const lanes=Array.from({length:navigator.deviceMemory<=4||navigator.hardwareConcurrency<=2?1:2},lane);
 const queue=[];
 function available(lang){
  return lanes.find(l=>!l.task&&l.language===lang)||lanes.find(l=>!l.task)
 }
 // The offline problem-bank verifier runs more than a normal ten-case submission.
 // Bound its interpreter lifetime too, without imposing any batch time limit.
 async function execute(l,t){
  if(t.lang!=='py'||t.inputs.length<=10)return l.run(t.lang,t.src,t.inputs,t.report,t.expected,t.memory);
  const all=t.expected?{checks:[]}:{outputs:[]};
  for(let i=0;i<t.inputs.length;i+=10){
   const part=await l.run(t.lang,t.src,t.inputs.slice(i,i+10),t.report,t.expected?.slice(i,i+10),t.memory);
   if(part.kind)return part;
   if(t.expected)all.checks.push(...part.checks);
   else all.outputs.push(...part.outputs)
  }
  return all
 }
 function pump(){
  while(queue.length){
   const t=queue[0],l=available(t.lang);
   if(!l)return;
   queue.shift();l.task=t;t.lane=l;
   execute(l,t).catch(()=>({kind:'ERR'})).then(data=>{
    l.task=null;t.lane=null;
    // A submission only returns a verdict. Keep raw output for custom runs.
    if(t.expected){
     const valid=data.checks?.length===t.expected.length;
     const kind=data.kind||(valid?(data.checks.every(Boolean)?'AC':'WA'):'ERR');
     const assisted=valid&&kind==='WA'&&t.tolerate&&CodeStage.qualifies(data.checks,true);
     t.resolve(assisted?{kind,assisted:true}:{kind})
    }else t.resolve(data);
    pump()
   })
  }
 }
 function run(lang,src,inputs,report=()=>{},expected,tolerate=false,memory=512){
  const t={memory:memory===256?256:512,lang,src,inputs:inputs.slice(),report,tolerate,expected:expected?.slice()};
  const promise=new Promise(resolve=>{t.resolve=resolve});
  promise.cancel=()=>{
   if(t.lane)return t.lane.stop();
   const i=queue.indexOf(t);
   if(i<0)return;
   queue.splice(i,1);t.resolve({kind:'STOP'})
  };
  queue.push(t);report('queued');pump();return promise
 }
 function warm(lang,memory=512){
  if(!lanes.some(l=>l.language===lang&&l.task))available(lang)?.warm(lang,memory)
 }
 function release(){
  for(const t of queue.splice(0))t.resolve({kind:'STOP'});
  for(const l of lanes)l.release()
 }
 function stop(){release();for(const l of lanes)l.stop()}
 return {run,stop,warm,release,caseMs,memoryFor,verdicts}
})();
