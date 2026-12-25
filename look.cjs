const pw=require(process.env.PW_MODULE||"playwright");
const url=require('node:url').pathToFileURL(require('node:path').resolve(process.argv[2]||'game/index.html')).href;
(async()=>{
 const b=await pw.chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
 const p=await b.newPage({viewport:{width:1366,height:768}});
 p.on('pageerror',e=>console.error(e));
 await p.goto(url);
 for(const [width,height,file] of [[1366,768,'home'],[390,844,'phone'],[768,1024,'tablet'],[1920,1080,'large']]){
 await p.setViewportSize({width,height});await p.waitForTimeout(250);
 await p.screenshot({path:'preview/'+file+'.png'});
 }
 await p.setViewportSize({width:390,height:844});
 await p.click('[data-act=roster]');await p.click('[data-hero=maodie]');
 await p.waitForTimeout(250);await p.screenshot({path:'preview/roles-phone.png'});
 await p.setViewportSize({width:1280,height:720});
 await p.waitForTimeout(250);await p.screenshot({path:'preview/roles.png'});
 await p.click('[data-act=equip]');await p.waitForTimeout(600);await p.screenshot({path:'preview/maodie.png'});await p.click('[data-act=start]',{timeout:3000});await p.waitForTimeout(500);await p.screenshot({path:'preview/play.png'});
 }finally{await b.close()}
})()
