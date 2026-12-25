const pw=require(process.env.PW_MODULE||'playwright'),fs=require('node:fs');
const url=require('node:url').pathToFileURL(require('node:path').join(__dirname,'index.html')).href;
(async()=>{
const b=await pw.chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
try{
const p=await b.newPage({viewport:{width:1280,height:720},reducedMotion:'reduce'});
await p.setContent(fs.readFileSync("index.html","utf8").replace("paint(ctx,character(),cx-12*z","paint(ctx,character(),-1000"));
await p.addStyleTag({content:`
.top,.panel,.launch{display:none}.home{margin:0 auto;padding:43px 0 0;width:900px}.ribbon{font-size:30px;gap:28px;padding:10px 52px}.ribbon i{width:12px;height:12px}
`});
await p.evaluate(()=>{
 const c=document.createElement('canvas');c.width=1280;c.height=720;c.style='position:absolute;left:0;top:0;pointer-events:none';
 const ctx=c.getContext('2d');document.body.append(c);
 for(let i=0;i<7;i++)ART.paint(ctx,'coin',346+91*i,475+Math.round(8*(i-3)**2),4);
 ART.paint(ctx,'cat',519,365,9);
});
await p.screenshot({path:'preview/cover.png'});
const data=await p.evaluate(()=>{
 const c=document.createElement('canvas');c.width=c.height=512;
 const ctx=c.getContext('2d'),grad=ctx.createLinearGradient(0,0,0,512);
 grad.addColorStop(0,'#48acff');grad.addColorStop(1,'#cbffef');ctx.fillStyle=grad;ctx.fillRect(0,0,512,512);
 ART.paint(ctx,'cat',25,56,17);ART.paint(ctx,'star',13,17,8);ART.paint(ctx,'coin',413,295,8);
 return c.toDataURL()
});
fs.writeFileSync('preview/icon.png',Buffer.from(data.split(',')[1],'base64'));
}finally{await b.close()}
})()
