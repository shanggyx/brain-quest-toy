const pw=require(process.env.PW_MODULE||'playwright');
const url=require('node:url').pathToFileURL(require('node:path').join(__dirname,'index.html')).href;
(async()=>{
const b=await pw.chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
try{
const size={width:1280,height:720},p=await b.newPage({viewport:size,recordVideo:{dir:'preview',size}});
p.on('pageerror',e=>console.error(e));p.setDefaultTimeout(7000);
const wait=ms=>p.waitForTimeout(ms);
const tap=async(act,ms=1100)=>{await wait(ms);await p.click('[data-act="'+act+'"]')};
const answer=async(ok,ms)=>{await wait(ms);await p.click('[data-choice="'+await p.evaluate('order.indexOf('+(ok?0:1)+')')+'"]')};
await p.goto(url);
await tap('start',2000);
for(let i=0;i<3;i++){await answer(i!==1,1850);await tap('next',1550)}
await tap('next',1400);
for(let i=0;i<2;i++){
 if(!i){await wait(600);await p.screenshot({path:'preview/memory.png'})}
 await p.waitForFunction('phase==="recall"');
 for(const n of await p.evaluate('pattern.slice()')){
  await wait(450);await p.click('[data-choice="'+n+'"]')
 }
 await tap('next',1000)
}
await tap('next',1600);
for(let i=0;i<5;i++){await answer(true,1100);await p.waitForFunction('phase!=="transition"')}
await wait(850);await p.screenshot({path:'preview/win.png'});await wait(1700);await tap('log',0);await wait(2000);
const video=p.video();await p.close();await video.saveAs('preview/demo.webm');await video.delete();
console.log('Recorded demo')
}finally{await b.close()}
})()
