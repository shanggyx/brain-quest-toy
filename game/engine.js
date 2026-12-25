// Load only the selected language. The worker uses an in-memory archive instead of a network.
globalThis.acmEngines={};
const Judge=(()=>{
 let worker,language,timeout,pending,sourceURL;
 const requests={};
 function load(lang){
  if(!requests[lang])requests[lang]=new Promise((resolve,reject)=>{
   const tag=document.createElement('script');tag.src=window.engineRoot+lang+'.js';
   tag.onload=()=>resolve(acmEngines[lang]);
   tag.onerror=()=>{delete requests[lang];reject(Error('找不到运行环境，请完整解压游戏并保留 runtime 文件夹。'))};
   document.head.append(tag)
  });
  return requests[lang]
 }
 function bootstrap(assets){
  globalThis.fetch=async url=>{
   const name=String(url).split('/').pop(),data=assets[name];
   if(typeof data!=='string')throw Error('本地运行环境不含 '+name);
   const bin=atob(data),bytes=new Uint8Array(bin.length);
   for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);
   const body=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
   const raw=await new Response(body).arrayBuffer();
   return new Response(raw,{headers:{'content-type':name.endsWith('wasm')?'application/wasm':'application/octet-stream','content-length':String(raw.byteLength)}})
  }
 }
 function runtime(){
  let python,compiled,last;
  const notify=(stage,index)=>postMessage({stage,index});
  const encoder=new TextEncoder(),decoder=new TextDecoder();
  const pyJudge=`
import sys,io,traceback
class Output(io.BytesIO):
    def write(self,b):
        if self.tell()+len(b)>1048576:
            raise RuntimeError("输出超过 1 MiB")
        return super().write(b)
def judge_one(src, inp):
    stdin, stdout, stderr = sys.stdin, sys.stdout, sys.stderr
    out, err = Output(), Output()
    try:
        sys.stdin=io.TextIOWrapper(io.BytesIO(inp.encode()),encoding="utf-8")
        sys.stdout=io.TextIOWrapper(out,encoding="utf-8",write_through=True)
        sys.stderr=io.TextIOWrapper(err,encoding="utf-8",write_through=True)
        try:
            exec(compile(src,'main.py','exec'),{'__name__':'__main__','__file__':'main.py'})
        except SystemExit as x:
            if x.code not in (None,0): raise RuntimeError('exit '+str(x.code))
        return out.getvalue().decode('utf-8',errors='replace')
    finally:
        sys.stdin,sys.stdout,sys.stderr=stdin,stdout,stderr
`;
  async function prepare(lang,src){
   if(lang==='py'){
    if(!python){
     python=await loadPyodide({indexURL:'https://local.invalid/python/',jsglobals:Object.create(null)});
     python.runPython(pyJudge)
    }
    notify('compile');python.globals.set('_source',src);python.runPython("compile(_source,'main.py','exec'); None");
   }else if(src!==last){
    notify('compile');
    // WASI uses libc++. Supply a contest umbrella header for GNU-style submissions.
    const includes=[
     'iostream algorithm vector string utility numeric cmath climits cstdint cstdio cstdlib sstream iomanip map set queue stack deque array unordered_map unordered_set functional tuple limits bitset cstring iterator list',
     'memory type_traits cassert string_view optional variant any bit compare concepts numbers ranges span version source_location expected'
    ].join(' ').split(' ').map(s=>'#include <'+s+'>').join('\n');
    let log='';
    try{
     const tree=await runClang(['clang++','-std=c++23','-fno-exceptions','-O0','-I.','-Wl,--max-memory=134217728','main.cpp','-o','result.wasm'],
      {'main.cpp':src,bits:{'stdc++.h':includes}},
      {stderr:b=>{if(b&&log.length<6000)log+=decoder.decode(b)},stdout:()=>{},decodeASCII:false});
     compiled=await WebAssembly.compile(tree['result.wasm']);last=src
    }catch(e){throw Error(log||String(e))}
   }
  }
  async function cpp(input){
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
   const instance=await WebAssembly.instantiate(compiled,{wasi_snapshot_preview1:wasi.wasiImport});
   const status=wasi.start(instance);
   if(status)throw Error(err||'exit '+status);
   return output
  }
  onmessage=async({data:{lang,src,inputs}})=>{
   const outputs=[];let stage='compile';
   try{
    await prepare(lang,src);stage='execute';
    for(const [i,input] of inputs.entries()){
     notify('execute',i);
     if(lang==='py'){
      python.globals.set('_input',input);outputs.push(python.runPython('judge_one(_source,_input)'))
     }else outputs.push(await cpp(input))
    }
    postMessage({outputs})
   }catch(e){postMessage({error:String(e).slice(-5000),kind:stage==='compile'?'CE':'RE',outputs})}
  }
 }
 function stop(reason='已停止运行'){
  clearTimeout(timeout);worker?.terminate();worker=null;
  if(sourceURL)URL.revokeObjectURL(sourceURL);sourceURL=null;
  if(pending){pending.resolve({error:reason,kind:'STOP'});pending=null}
 }
 function run(lang,src,inputs,report=()=>{}){
  if(pending||language!==lang||lang==='py')stop();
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
   load(lang).then(payload=>{
    if(pending!==job)return;
    if(!worker){
     if(!payload)throw Error('语言包未加载');
     const contents=['('+bootstrap.toString()+')(',JSON.stringify(payload.assets),');\n',payload.script,'\n;('+runtime.toString()+')()'];
     sourceURL=URL.createObjectURL(new Blob(contents,{type:'text/javascript'}));
     worker=new Worker(sourceURL);language=lang
    }
    worker.onerror=e=>{e.preventDefault();fail(e.message||'浏览器未能启动 Web Worker')};
    worker.onmessage=({data})=>{
     if(pending!==job)return;
     if(data.stage){state=data.stage;index=data.index||0;arm(state==='execute'?3000:75000);report(state,index);return}
     clearTimeout(timeout);pending=null;resolve(data);
     if(lang==='py')stop()
    };
    worker.postMessage({lang,src,inputs})
   }).catch(e=>fail(e.message))
  })
 }
 return {run,stop}
})();
