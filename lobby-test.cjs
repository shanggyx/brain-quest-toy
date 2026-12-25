const pw=require(process.env.PW_MODULE||'playwright'),assert=require('node:assert/strict');
const url=require('node:url').pathToFileURL(require('node:path').resolve(__dirname,'index.html')).href;
(async()=>{
 const b=await pw.chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
  const p=await b.newPage({viewport:{width:1366,height:820},reducedMotion:'reduce',hasTouch:true});
  const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error(e)});
  p.setDefaultTimeout(5000);await p.goto(url);
  const hit=s=>p.click('[data-act="'+s+'"]'),mod=i=>p.locator('[data-module="'+i+'"]');
  const read=s=>p.evaluate(s),shot=async name=>{await p.mouse.move(1,1);await p.screenshot({path:'preview/'+name+'.png'})};
  assert.equal(await p.locator('[data-mode]').count(),3);
  assert.equal(await p.locator('[data-mode][aria-pressed=true]').count(),3);
  assert(await read('rows.filter(q=>q.source).every(q=>q.order.join().length===7&&new Set(q.order).size===4&&q.order.indexOf(0)===BANK[q.cat].find(t=>t[11]===q.id)[10])'));
  await p.evaluate(()=>{
   const oldRoute=route,oldLevel=level,oldMix=mix;
   route=[2,0];
   for(level=0;level<3;level++)for(const id of banks){
    mix=[id];const plan=Rules.current(true);
    plan.parts[0].count=[6,9,12][level];plan.parts[2].count=[8,12,16][level];
    run={plan};
    for(const quick of [true,false]){
     const a=deck(quick),b=deck(!quick,new Set(a.map(q=>q.id))),all=a.concat(b);
     if(!all.every(q=>q.level===level&&q.cat===modes[id])||new Set(all.map(q=>q.id)).size!==all.length)throw Error('wrong deck');
    }
   }
   run=null;route=oldRoute;level=oldLevel;mix=oldMix
  });
  await shot('banks');
  await hit('noBanks');await p.reload();
  assert(await p.isVisible('#bank-warning'));
  assert.deepEqual(await read('route'),[1]);
  for(let i of [0,2])assert(await mod(i).isDisabled());
  for(let i of [1,3])assert(await mod(i).isEnabled());
  await shot('banks-empty');
  await mod(1).click();assert(await p.isDisabled('[data-act=start]'));
  await mod(1).click();await hit('allBanks');
  assert.deepEqual(await read('route'),[0,1,2]);
  await p.setViewportSize({width:360,height:740});await shot('banks-mobile');
  assert(await read('document.documentElement.scrollWidth<=innerWidth'));
  const center=async i=>{const r=await mod(i).boundingBox();return {x:r.x+r.width/2,y:r.y+r.height/2}};
  const c=await p.context().newCDPSession(p);
  const touch=(type,point)=>c.send('Input.dispatchTouchEvent',{type,touchPoints:point?[point]:[]});
  await touch('touchStart',await center(2));await touch('touchMove',await center(0));await touch('touchEnd');
  await p.waitForFunction(()=>route[0]===2);
  await mod(2).press('Alt+ArrowRight');assert.deepEqual(await read('route'),[0,2,1]);
  await p.setViewportSize({width:1366,height:820});
  const a=await center(2),z=await center(0);
  await p.mouse.move(a.x,a.y);await p.mouse.down();await p.mouse.move(z.x,z.y,{steps:10});await p.mouse.up();
  await p.reload();assert.deepEqual(await read('route'),[2,0,1]);
  await shot('banks-sorted');
  await hit('settings');await p.fill('#count2','1');await p.click('.plan-actions .primary');
  await hit('start');assert.equal(await read('run.stage'),2);
  await read('answer(order.indexOf(0))');await p.waitForFunction(()=>phase==='between');
  await p.reload();await hit('resume');await hit('next');assert.equal(await read('run.stage'),0);
  await read('for(let i=0;i<3;i++){answer(order.indexOf(0));next()}');
  await hit('next');assert.equal(await read('run.stage'),1);
  await read('for(let i=0;i<2;i++){timer.end=0;tick();pattern.forEach(recall);next()}');
  assert(await read("phase==='result'&&read('records')[0].route.join()==='2,0,1'"));
  await hit('quit');await mod(2).click();await mod(1).click();
  await hit('noBanks');await p.click('[data-mode="3"]');await p.click('[data-level="2"]');await hit('start');
  await read("run.deck[0]=rows.find(q=>q.id==='G2011-79');ask()");
  assert(await read('run.stage===0&&question.level===level&&timer.ms===35000'));
  assert(await read("question.source&&order.indexOf(0)===BANK[question.cat].find(t=>t[11]===question.id)[10]"));
  await shot('exam');await read('answer(order.indexOf(0))');
  assert(await read("document.querySelector('#feed').innerText.includes(question.why)"));
  await p.setViewportSize({width:320,height:640});
  assert(await read('document.documentElement.scrollWidth<=innerWidth'));
  assert.deepEqual(errors,[]);
  console.log('PASS bank lock + restore, exam option order, mobile touch, keyboard, mouse, rush first, resume, full clear')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
