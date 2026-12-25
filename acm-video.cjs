const pw=require(process.env.PW_MODULE||'playwright');
const url=require('node:url').pathToFileURL(require('node:path').resolve('index.html')).href;
(async()=>{
 const b=await pw.chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
 const size={width:1366,height:850},p=await b.newPage({viewport:size,recordVideo:{dir:'preview',size}});
 p.setDefaultTimeout(6500);
 const wait=ms=>p.waitForTimeout(ms);
 const tap=async(key,ms=750)=>{await wait(ms);await p.click('[data-oj="'+key+'"]');await p.mouse.move(1,1)};
 await p.goto(url);await wait(1200);await p.click('[data-act=acm]');await tap('open-1',1500);
 await tap('cpp',1200);await tap('py');await tap('reference');await wait(1000);
 const code=await p.locator('.solution').innerText();
 await p.fill('#src',code);await tap('problem');await tap('run');await p.waitForFunction(()=>!document.querySelector('[data-oj=run]').disabled,null,{timeout:45000});
 await tap('animate',1000);await tap('play',700);await wait(7600);await p.fill('#extra','2');await tap('update',300);await tap('play',400);await wait(3200);
 await tap('submit');await p.waitForFunction(()=>document.querySelector('#result-label').innerText.includes('AC'),null,{timeout:45000});
 await wait(3000);
 const v=p.video();await p.close();await v.saveAs('preview/acm-demo.webm');await v.delete()
 }finally{await b.close()}
})()
