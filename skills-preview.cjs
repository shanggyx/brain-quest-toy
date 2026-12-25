const pw=require(process.env.PW_MODULE||'playwright');
const url=require('node:url').pathToFileURL(require('node:path').join(__dirname,'index.html')).href;
(async()=>{
 const b=await pw.chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
 const size={width:1120,height:720},p=await b.newPage({viewport:size,recordVideo:{dir:'preview',size}});
 p.setDefaultTimeout(4000);
 p.on('pageerror',e=>console.error(e));
 const wait=ms=>p.waitForTimeout(ms);
 const click=act=>p.click('[data-act="'+act+'"]');
 const shot=name=>p.screenshot({path:'preview/'+name+'.png'});
 await p.goto(url);
 for(const id of ['maodie','cat','ember','sage']){
  await click('roster');await p.click('[data-hero="'+id+'"]');await wait(950);
  if(id==='maodie')await shot('roles');
  await click('equip');await wait(500);await click('start');await wait(950);
  if(id==='maodie'||id==='cat')await p.click('[data-choice="'+await p.evaluate('order.indexOf(1)')+'"]');
  else await click('cast');
  await wait(255);if(!await p.evaluate(()=>Number(getComputedStyle(document.querySelector(".callout")).opacity)>.7))throw Error("caption hidden");await shot('fx-'+id);await wait(1300);
  if(id==='maodie'){await click('next');await wait(1200)}
  if(id==='sage')await wait(1600);
  if(id!=='sage'){await click('pause');await click('quit')}
 }
 const video=p.video();await p.close();await video.saveAs('preview/skills.webm');await video.delete()
 const m=await b.newPage({viewport:{width:390,height:844}});
 await m.goto(url);await m.click('[data-act=roster]');await m.click('[data-hero=maodie]');await m.waitForTimeout(350);
 await m.screenshot({path:'preview/roles-phone.png'});
 await m.click('[data-hero=sage]');await m.click('[data-act=equip]');await m.click('[data-act=start]');await m.waitForTimeout(300);
 await m.click('#cast');await m.waitForTimeout(1500);await m.screenshot({path:'preview/sage-phone.png'});
 }finally{await b.close()}
})()
