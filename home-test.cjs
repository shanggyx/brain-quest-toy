const pw=require(process.env.PW_MODULE||'playwright'),assert=require('node:assert/strict');
const url=require('node:url').pathToFileURL(require('node:path').resolve(__dirname,'index.html')).href;
(async()=>{
 const b=await pw.chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
  const p=await b.newPage({viewport:{width:1280,height:820}}),errors=[];
  p.setDefaultTimeout(4500);p.on('pageerror',e=>errors.push(e.message));
  const read=s=>p.evaluate(s),act=a=>p.click('[data-act="'+a+'"]:visible'),oj=a=>p.click('[data-oj="'+a+'"]:visible');
  const check=async()=>assert(await read("phase==='home'&&!modal.open&&!run&&!paused&&!timer&&!app.classList.contains('oj')&&app.style.visibility!=='hidden'"));
  const back=async()=>{await p.locator('button.home-link:visible').last().click();await check()};
  const start=async stages=>{await p.evaluate(s=>{route=s;refreshPlan()},stages);await act('start')};
  const width=async(w)=>{await p.setViewportSize({width:w,height:760});await p.waitForTimeout(60);const overflow=await read("Array.from(document.querySelectorAll('.top,.oj-top,.roster-head')).filter(n=>n.offsetWidth&&n.scrollWidth>n.clientWidth+1).map(n=>[n.className,n.clientWidth,n.scrollWidth])");assert.deepEqual(overflow,[],String(w)+'px '+JSON.stringify(overflow))};
  await p.goto(url);await read('Saves.ready');
  for(const key of ['help','settings','roster','records','book']){
   await act(key);await width(320);await back()
  }
  await act('help');await act('chooseHero');await back();
  await start([0,1,2]);const id=await read('question.id');
  for(const w of [320,360,390,720,1280])await width(w);
  await back();await act('resume');assert.equal(await read('question.id'),id);
  await read('answer(order.indexOf(0))');await back();await act('resume');assert.equal(await read('phase'),'feedback');
  await read('next();answer(order.indexOf(0));next();answer(order.indexOf(0));next()');
  await back();await act('resume');assert.equal(await read('phase'),'between');
  await act('next');await back();await act('resume');
  await read('timer.end=0;tick();recall(pattern[0])');const seq=await read('typed.slice()');
  await back();await act('resume');assert.deepEqual(await read('typed'),seq);
  await act('pause');await act('quit');await start([2]);await read('answer(order.indexOf(0))');
  await back();await p.waitForTimeout(600);await check();await act('resume');assert.equal(await read('run.index'),1);
  await act('pause');await act('quit');
  await start([3]);await oj('py');await oj('code-power');await p.fill('#src','print(44)');
  for(const w of [320,390,510,680,961,1280])await width(w);
  await back();const saved=await read("read('run-v1')");
  await act('acm');await oj('open-0');await oj('py');await p.fill('#src','print(55)');
  await oj('reference');await width(320);await back();assert.deepEqual(await read("read('run-v1')"),saved);
  await act('acm');await oj('open-0');assert.equal(await p.inputValue('#src'),'print(55)');
  await oj('animate');await back();
  await act('resume');assert.equal(await p.inputValue('#src'),'print(44)');assert(await read("read('run-v1').code.used"));
  await back();await read("mistakes=[rows[0].id]");await act('book');await act('practice');await back();
  await act('resume');assert.equal(await p.inputValue('#src'),'print(44)');
  await act('pause');await act('park');await check();
  assert.deepEqual(errors,[]);console.log('PASS home navigation, mobile headers, all stages, reviews, practice and saved challenge')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
