const pw=require(process.env.PW_MODULE||'playwright'),assert=require('node:assert/strict');
const url=require('node:url').pathToFileURL(require('node:path').resolve(__dirname,'index.html')).href;
(async()=>{
 const b=await pw.chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
  const p=await b.newPage({viewport:{width:1366,height:900}});
  const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error(e)});
  p.setDefaultTimeout(5500);await p.goto(url);
  const act=a=>p.click('[data-act="'+a+'"]'),read=s=>p.evaluate(s),input=(k,n)=>p.fill('#'+k,String(n));
  const route=ids=>p.evaluate(ids=>{route=ids;save('route',ids);refreshPlan()},ids);
  const save=()=>p.click('.plan-actions .primary'),n=()=>p.locator('#record-list details').count();
  const answer=()=>read('answer(order.indexOf(0));next()');
  const shot=name=>p.screenshot({path:'preview/'+name+'.png'});
  const totals=await p.evaluate(()=>{
   const values=[];
   for(level=0;level<3;level++)for(let mask=1;mask<16;mask++){
    route=stageOrder.filter(i=>mask&(1<<i));
    const plan=Rules.current(true),sum=route.reduce((n,i)=>n+plan.parts[i].cap*Rules.unit(i),0);
    if(plan.total%10||plan.total<sum||plan.total>=sum+10)throw Error('Invalid rounded total');
    if(mask===15)values.push(plan.total)
   }
   level=0;return values
  });
  assert.deepEqual(totals,[730,1060,1410]);
  await route([0,1,3,2]);await act('settings');
  assert.equal(await p.inputValue('#overall'),'730');
  await input('overall',735);await p.click('#sum-caps');
  assert.equal(await p.inputValue('#overall'),'730');
  await input('overall',735);await p.click('#reset-plan');
  assert.equal(await p.inputValue('#overall'),'730');
  await shot('rounds');
  await input('count0',100);await save();assert(await p.isVisible('#count0'));
  await act('close');await p.click('[data-level="2"]');await act('settings');
  assert.equal(await read("$('#count0').max"),'12');assert.equal(await read("$('#per3').min"),'8');
  await p.setViewportSize({width:360,height:740});
  assert(await read('modal.scrollWidth<=modal.clientWidth'));await shot('rounds-mobile');
  await act('close');await p.click('[data-level="0"]');await p.setViewportSize({width:1366,height:900});
  await route([0,1,2]);await act('noBanks');await p.click('[data-mode="3"]');await act('settings');
  await input('count0',2);await input('per0',18);await p.click('#individual0 summary');await input('each0-1',9);
  await input('count1',3);await input('watch',1.5);await input('digitWatch',1.5);await input('per1',7);
  await input('count2',2);await input('per2',6);await p.selectOption('#rush-rule','fixed');await input('overall',98);await save();
  await p.reload();await shot('rounds-home');
  await act('start');assert.deepEqual(await read('[timer.ms,run.deck.length,run.plan.total]'),[18000,2,98]);
  await p.waitForTimeout(350);await answer();assert.equal(await read('timer.ms'),9000);
  await p.waitForTimeout(300);await shot('rounds-play');await act('pause');const e=await read('run.time.elapsed');
  await p.waitForTimeout(700);await p.reload();await act('resume');
  assert(await read('run.time.elapsed')-e<500);
  assert.equal(await read('timer.ms'),9000);await answer();await act('next');
  for(let i=0;i<3;i++){
   assert.equal(await read('timer.ms'),1500);await read('timer.end=0;tick()');
   assert.equal(await read('timer.ms'),7000);await read('pattern.forEach(recall);next()')
  }
  await act('next');assert.deepEqual(await read('[timer.ms,run.deck.length]'),[6000,2]);
  for(let i=0;i<2;i++){await read('answer(order.indexOf(0))');await p.waitForFunction(()=>phase!=='transition')}
  assert.equal(await read('phase'),'result');await p.waitForTimeout(300);await shot('rounds-finish');
  assert(await read("read('records')[0].won&&read('records')[0].started>0&&read('records')[0].hits===7"));
  await act('quit');
  await route([0]);await act('noBanks');await p.click('[data-mode="1"]');await act('settings');await input('cap0',5);await input('overall',12);await save();
  await act('start');await p.waitForFunction(()=>phase==='result',null,{timeout:8000});
  assert.match(await p.textContent('.mid h2'),/本关时间到/);
  assert(await read('run.time.elapsed>=4990&&run.time.elapsed<6000'));
  await act('quit');await act('settings');await input('overall',5);await input('cap0',90);await save();
  await act('start');await p.waitForFunction(()=>phase==='result',null,{timeout:8000});
  assert.match(await p.textContent('.mid h2'),/整局时间到/);
  await act('quit');
  await route([3]);await act('settings');await input('count3',2);await input('per3',5);await input('cap3',8);await input('overall',450);await save();
  await read("hero='ember'");await act('start');
  for(let i=0;i<2;i++){
   const id=await read('run.codeIds.at(-1)');
   assert.equal(await read('run.index'),i);await p.click('[data-oj=code-power]');
   await p.click('[data-oj=py]');
   await p.fill('#src',await read("Challenges.program(Challenges.problems["+id+"],'py',true)"));
   await p.click('[data-oj=submit]');await p.waitForSelector('[data-oj=advance]',{timeout:85000});
   assert.match(await p.textContent('#result-label'),/^AC/);
   await p.click('[data-oj=advance]')
  }
  assert.deepEqual(await read('[phase,new Set(run.codeIds).size,run.hits]'),['result',2,2]);
  await act('records');assert.equal(await n(),4);await p.click('#record-list summary');await shot('rounds-records');
  assert.equal(await read("Object.values(read('records')[0].breakdown).reduce((a,b)=>a+b.points,0)"),220);
  await p.selectOption('#filter-route','has0');assert.equal(await n(),3);
  await p.selectOption('#filter-route','0');assert.equal(await n(),2);
  await p.selectOption('#filter-bank','3');assert.equal(await n(),0);
  await p.check('#filter-exact');assert.equal(await n(),1);
  await act('close');await act('quit');
  await p.click('[data-level="2"]');await route([0,2]);await act('settings');await input('count0',12);await input('count2',16);await save();
  await act('start');assert(await read("run.deck.length===12&&new Set(run.deck).size===12"));
  await read("for(let i=0;i<12;i++){answer(order.indexOf(0));next()}next()");
  assert(await read("run.deck.length===19&&run.deck.every(Boolean)"));
  assert.deepEqual(errors,[]);console.log('PASS bounds, overrides, timing, restore, both limits, 2 judged ACM tasks, history filters, bank rollover')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

