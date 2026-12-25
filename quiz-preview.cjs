const pw=require(process.env.PW_MODULE||'playwright');
const url=require('node:url').pathToFileURL(require('node:path').join(__dirname,'index.html')).href;
(async()=>{
 const b=await pw.chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
 const size={width:1280,height:800},p=await b.newPage({viewport:size,recordVideo:{dir:'preview',size}});
 p.setDefaultTimeout(4500);
 p.on('pageerror',e=>console.error(e));
 const wait=ms=>p.waitForTimeout(ms),tap=async(sel,ms=700)=>{await wait(ms);await p.click(sel)};
 const shot=async name=>{await p.mouse.move(40,160);await wait(300);await p.screenshot({path:'preview/'+name+'.png'})};
 await p.goto(url);
 await tap('[data-mode="4"]');await tap('[data-level="1"]');await shot('choose-code');
 // Choose an actual code-reading card for the walkthrough.
 await p.evaluate(()=>{const deal=deck;deck=(quick,seen)=>{const sample=deal(quick,seen);if(!quick){const q=rows.find(r=>r.cat==='编程'&&r.level===level&&r.topic==='递归');return [q,...sample.filter(c=>c!==q)].slice(0,3)}return sample}});
 await tap('[data-act=start]');await tap('[data-aid=hint]',1050);await wait(650);await tap('[data-aid=cut]');await shot('coding');await tap('[data-aid=head]',1150);await wait(1100);
 await tap('[data-aid=swap]');await wait(1200);await tap('[data-choice="'+await p.evaluate('order.indexOf(0)')+'"]');await wait(1700);
 const video=p.video();await p.close();await video.saveAs('preview/quiz.webm');await video.delete();
 const m=await b.newPage({viewport:{width:390,height:844}});
 await m.goto(url);await m.click('[data-mode="4"]');await m.click('[data-level="2"]');await m.click('[data-act=start]');
 await m.evaluate(()=>{run.deck[0]=rows.find(q=>q.cat==='编程'&&q.topic==='位运算');ask()});
 await m.click('[data-aid=hint]');await m.waitForTimeout(300);await m.screenshot({path:'preview/code-phone.png'});
 }finally{await b.close()}
})()
