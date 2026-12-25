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
  const shot=async(name)=>{await p.mouse.move(2,2);await p.screenshot({path:'preview/'+name+'.png'})};
  await p.goto(url);
  for(let lv=0;lv<3;lv++)for(let i=0;i<2;i++){
   await begin(lv,i);
   const seq=await read('pattern.slice()');
   assert.equal(seq.length,5+i+lv);
   assert.equal(await read('timer.ms'),(i?2000:3000)-500*lv);
   assert.equal(await p.locator('.tile:disabled').count(),i?10:8);
   assert.equal(await p.locator('.slot.shown').count(),seq.length);
   await press('1');assert.equal(await read('typed.length'),0);
   if(lv===1){await shot(i?'memory-numbers':'memory-icons')}
   await expire();assert.equal(await read('phase'),'recall');
   assert.equal(await p.locator('.slot.shown').count(),0);
   assert.equal(await read('timer.ms'),(i?7000:10000)-1000*lv);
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
   for(let i=0;i<2;i++){
    await begin(2,i);
    await p.waitForTimeout(180);
    const layout=await read('({width:document.documentElement.scrollWidth,height:document.documentElement.scrollHeight,keys:document.querySelector(".tiles").getBoundingClientRect().bottom,slots:document.querySelector(".slots").getBoundingClientRect().width,inner:document.querySelector(".slots").scrollWidth})');
    console.log(width,i,layout);assert(layout.width<=width&&layout.keys<=height&&layout.inner<=layout.slots+1);
    if(width===390&&i===1)await shot('memory-phone');
    if(width===320&&!i)await shot('memory-small');
    if(width===844&&!i)await shot('memory-wide');
    await expire();const a=await read('pattern');await press(String(i?a[0]:a[0]+1));
    assert.equal(await p.locator('.current.slot').count(),1);
    if(width===1280&&i)await shot('memory-recall')
   }
  }
  assert.deepEqual(errors,[]);console.log('memory tests OK')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
