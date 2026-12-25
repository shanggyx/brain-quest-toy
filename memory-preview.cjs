// Capture a full, real-time challenge round. Only the opening quiz is fast-forwarded.
const pw=require(process.env.PW_MODULE||'playwright'),assert=require('node:assert/strict');
const url=require('node:url').pathToFileURL(require('node:path').resolve('index.html')).href;
(async()=>{
 const b=await pw.chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
  const size={width:1280,height:720};
  const p=await b.newPage({viewport:size,recordVideo:{dir:'preview',size}});
  p.setDefaultTimeout(5000);
  const wait=ms=>p.waitForTimeout(ms),next=()=>p.click('[data-act=next]');
  await p.goto(url);
  await p.evaluate(()=>{level=2;start();for(let i=0;i<3;i++){answer(order.indexOf(0));next()}});
  await wait(1550);
  for(let j=0;j<2;j++){
   await next();await p.mouse.move(20,320);
   await p.waitForFunction('phase==="recall"');
   for(const item of await p.evaluate('pattern.slice()')){
    await wait(345);
    await p.click('.tile[data-choice="'+item+'"]')
   }
   assert(await p.evaluate('phase==="feedback"&&run.hits===3+run.index'));
   await wait(1350)
  }
  await next();await wait(1000);
  const video=p.video();await p.close();
  await video.saveAs('preview/flash-memory.webm');await video.delete();
  console.log('Saved challenge replay')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
