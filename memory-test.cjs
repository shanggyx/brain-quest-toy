const pw=require(process.env.PW_MODULE||'playwright'),assert=require('node:assert/strict');
const url=require('node:url').pathToFileURL(require('node:path').resolve('index.html')).href;
(async()=>{
 const b=await pw.chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
  const p=await b.newPage({viewport:{width:1280,height:720}});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(4000);
  const read=s=>p.evaluate(s),press=k=>p.keyboard.press(k);
  const hit=k=>p.click('[data-act="'+k+'"]');
  const expire=()=>read('timer.end=0;tick()');
  const begin=async(lv,i,h='cat')=>p.evaluate(([l,i,h])=>{hero=h;level=l;start();run.stage=1;run.index=i;memory()},[lv,i,h]);
  const shot=async(name)=>{if(process.env.UPDATE_PREVIEWS==='1'){await p.mouse.move(2,2);await p.screenshot({path:'preview/'+name+'.png'})}};
  await p.goto(url);
  await read('Saves.ready');
  assert(await p.evaluate(()=>{
   for(const size of [1,2,8,10,26])for(let i=0;i<100;i++){
    const seq=memorySequence(size,30);
    if(seq.length!==30||!seq.every((n,j)=>Number.isInteger(n)&&n>=0&&n<size&&
     (size===1||n!==seq[j-1]||n!==seq[j-2])))return false
   }
   return true
  }));
  assert.deepEqual(await p.evaluate(()=>{
   const routeBefore=route;route=[1];level=0;
   const old=Rules.defaults();old.parts[1]={count:2,watch:3,per:10,digitWatch:2,digitPer:7,cap:26};
   old.total=30;save('plan-0-1',old);
   const migrated=Rules.current();
   Object.assign(old.parts[1],{watch:4,cap:48,each:[13,14]});
   old.total=77;old.customTotal=true;save('plan-0-1',old);
   const manual=Rules.current();save('plan-0-1',null);route=routeBefore;
   return [migrated.parts[1].watch,migrated.parts[1].cap,migrated.total,manual.parts[1].watch,
    manual.parts[1].each,manual.parts[1].cap,manual.total]
  }),[2,19,20,4,[13,14],48,77]);
  for(let lv=0;lv<3;lv++)for(let i=0;i<2;i++){
   await begin(lv,i);
   const seq=await read('pattern.slice()');
   assert.equal(seq.length,7+i+2*lv);
   assert.equal(await read('timer.ms'),[[2000,1500],[1500,1000],[1000,750]][lv][i]);
   assert.equal(await read('Rules.part(1).cap'),[19,16,13][lv]);
   assert.equal(await p.locator('.tile:disabled').count(),i?10:8);
   assert.equal(await p.locator('.slot.shown').count(),seq.length);
   await press('1');assert.equal(await read('typed.length'),0);
   if(lv===1){await shot(i?'memory-numbers':'memory-icons')}
   await expire();assert.equal(await read('phase'),'recall');
   assert.equal(await p.locator('.slot.shown').count(),0);
   assert.equal(await read('timer.ms'),(i?7000:8000)-1000*lv);
   for(const [j,n] of seq.entries()){
    if(j%2)await p.locator('.tile[data-choice="'+n+'"]').click();
    else await press(String(i?n:n+1));
   }
   assert(await read("phase==='feedback'&&run.hits===1&&run.hp===3"))
  }
  await begin(2,1);await read('pattern=[0,9,9,2,3,5,6,0]');await expire();
  await press('a');assert.equal(await read('typed.length'),0);
  for(const k of '09923560')await press(k);
  assert.equal(await read('run.hits'),1);
  await begin(1,1,'maodie');await read('run.rage=true;pattern=[0,0,3,7,2,9,5]');await expire();
  assert.deepEqual(await read('typed'),[0]);await press('0');await press('4');
  assert.equal(await p.locator('.slot.miss').count(),1);
  assert((await p.innerText('#feed')).includes('第 3 格应为 3'));
  await read('finish(false)');await hit('log');
  const log=await p.innerText('.review');
  assert(log.includes('数字记忆')&&log.includes('0 0 4')&&log.includes('0 0 3 7 2 9 5'));
  await hit('close');
  await begin(1,1,'ember');await expire();await press('q');
  assert(await read('typed.length===2&&typed.every((x,i)=>x===pattern[i])'));
  await expire();assert(await read('run.hp===2&&run.log.length===1'));
  await begin(2,0,'sage');await press('q');assert(await read('timer.hold>performance.now()'));
  await hit('pause');assert(await read('paused'));await hit('close');
  await p.waitForFunction('!document.querySelector(".burst")');
  for(const [width,height] of [[320,568],[390,844],[844,390],[1280,720]]){
   await p.setViewportSize({width,height});
   for(const i of [0,1,6,7]){
    await begin(2,i);
    assert.equal(await read('pattern.length'),i<2?11+i:14);
    await p.waitForTimeout(180);
    const layout=await read('({width:document.documentElement.scrollWidth,height:document.documentElement.scrollHeight,keys:document.querySelector(".tiles").getBoundingClientRect().bottom,slots:document.querySelector(".slots").getBoundingClientRect().width,inner:document.querySelector(".slots").scrollWidth})');
    console.log(width,i,layout);assert(layout.width<=width&&layout.keys<=height&&layout.inner<=layout.slots+1);
    if(width===390&&i===1)await shot('memory-phone');
    if(width===320&&!i)await shot('memory-small');
    if(width===844&&!i)await shot('memory-wide');
    await expire();const a=await read('pattern');await press(String(i%2?a[0]:a[0]+1));
    assert.equal(await p.locator('.current.slot').count(),1);
    if(width===1280&&i)await shot('memory-recall')
   }
  }
  // A checkpoint made before progressive lengths was introduced keeps both rounds intact.
  await read("Checkpoint.clear();home();route=[1];level=0;start();run.plan.parts[1]={count:2,watch:3,per:10,digitWatch:2,digitPer:7,cap:26};memory();Checkpoint.write()");
  const oldPattern=await read('pattern.slice()');
  assert.equal(oldPattern.length,5);await p.reload();await hit('resume');
  assert.deepEqual(await read('pattern'),oldPattern);
  assert.match(await p.innerText('#cue'),/5 个图案/);
  await expire();await read('pattern.forEach(recall);next()');
  assert.deepEqual(await read('[pattern.length,timer.ms]'),[6,2000]);
  // Keyboard input, key conflicts, mixed modes and partially filled saves.
  await read("Checkpoint.clear();home();route=[1];hero='ember';level=0;refreshPlan()");
  await hit('settings');
  await p.selectOption('#memory-mode','mixed');
  await p.click('#plan-form .primary');await hit('start');
  assert.equal(await read('memoryRound.type'),'digits');
  await press('0');assert.deepEqual(await read('typed'),[]);
  await read('pattern=[0,2,2,8,4,9];timer.end=0;tick()');
  await press('0');await press('Numpad2');await press('Numpad2');
  await p.click('.tile[data-choice="8"]');await press('4');await press('Numpad9');
  assert.equal(await read('run.response.ok'),true);await press('Space');
  assert.equal(await read('memoryRound.type'),'letters');
  await press('q');assert.equal(await read('run.castStage'),-1);
  await read('pattern=[16,7,23,5,17,25];timer.end=0;tick()');
  await press('q');await press('Shift+H');
  assert.deepEqual(await read('typed'),[16,7]);assert(await read("$('.memo-text').hidden"));
  await press('2');assert(!await read("$('.memo-text').hidden"));await press('2');
  await p.locator('button.home-link:visible').last().click();await hit('resume');
  assert.deepEqual(await read('typed'),[16,7]);
  await p.setViewportSize({width:375,height:780});
  await press('x');await p.click('.tile[aria-label="F"]');await press('1');
  assert.deepEqual(await read('typed'),[16,7,23,5,17,25]);assert.equal(await read('run.response.ok'),true);
  await press('Space');await hit('quit');
  await hit('settings');await p.selectOption('#memory-mode','letters');
  await p.fill('#count1','1');await p.click('#plan-form .primary');await hit('start');
  assert.equal(await read('memoryRound.type'),'letters');
  await read('pattern=[0,1,2,3,4,5];timer.end=0;tick()');
  await press('Escape');await press('x');assert.deepEqual(await read('typed'),[]);
  await hit('close');await press('z');
  assert.equal(await read('run.response.ok'),false);
  await press('Space');await hit('log');
  assert.match(await p.innerText('#modal'),/字母记忆[\s\S]*Z[\s\S]*A B C D E F/);
  assert.deepEqual(errors,[]);console.log('memory tests OK')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
