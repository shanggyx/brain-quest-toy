const pw=require(process.env.PW_MODULE||'playwright'), assert=require('node:assert/strict');
const url=require('node:url').pathToFileURL(require('node:path').resolve(__dirname,'index.html')).href;
(async()=>{
 const b=await pw.chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
  const p=await b.newPage({viewport:{width:1366,height:820}});
  const errors=[];
  p.on('pageerror',e=>{console.error(e);errors.push(e.message)});
  p.setDefaultTimeout(6000);
  const hit=s=>p.click('[data-act="'+s+'"]'),oj=s=>p.click('[data-oj="'+s+'"]'),mod=i=>p.click('[data-module="'+i+'"]');
  const text=s=>p.textContent(s),read=s=>p.evaluate(s),src=p.locator('#src');
  const hero=async h=>{await hit('roster');await p.click('[data-hero='+h+']');await hit('equip')};
  const exit=async()=>{await hit('pause');await hit('quit')};
  const judge=async(key,code)=>{
   if(code)await src.fill(code);
   await oj(key);
   await p.waitForFunction(()=>document.querySelector('[data-oj=advance]')||document.querySelector('.editor').getAttribute('aria-busy')==='false',null,{timeout:100000});
   console.log(await text('#result-label'));return text('#result-label')
  };
  await p.goto(url);
  // Check every skill payload and both protected cases before exercising the UI.
  await p.evaluate(()=>{
   const ensure=(ok,label)=>{if(!ok)throw Error(label)};
   for(const q of Challenges.problems){
    for(const l of ['cpp','py']){
     const code=CodeStage.fragment(q,l);
     ensure(code.startsWith(l==='cpp'?'//':'#')&&!/print\(|cout |int main|input\(/.test(code),q.name);
    }
    hero='sage';
    const notes=CodeStage.tips(q,'py');
    ensure(!notes.includes('undefined')&&notes.split('<li>').length>=3,q.name)
   }
   hero='cat';
   for(let level=0;level<3;level++)ensure(Challenges.problems[CodeStage.choose(level)].level===level,'tier');
   for(let i=0;i<10;i++){
    const checks=Array(10).fill(true);checks[i]=false;
    ensure(CodeStage.qualifies(checks,true)===(i!==0&&i!==9)&&!CodeStage.qualifies(checks,false),'tolerance '+i)
   }
  });
  await mod(3);await hit('noBanks');await p.click('[data-mode="1"]');await p.click('[data-mode="3"]');
  await p.click('[data-level="1"]');
  assert.match(await text('[data-module="3"]'),/15 分钟/);
  await p.reload();
  assert.deepEqual(await read('[route,subjects(),level]'),[[0,1,3,2],[1,3],1]);
  await p.screenshot({path:'preview/modules.png'});
  await p.setViewportSize({width:360,height:740});
  await p.screenshot({path:'preview/modules-mobile.png'});
  assert(await read('document.documentElement.scrollWidth<=innerWidth'));
  await p.setViewportSize({width:1366,height:820});
  await hit('start');assert.deepEqual(await read('[...new Set(run.deck.map(q=>q.cat))].sort()'),['考公','高考']);
  await exit();
  await p.click('[data-level="0"]');
  for(const i of [0,1,2,3])await mod(i);
  assert(await p.isDisabled('[data-act=start]'));await mod(3);
  assert(!await p.isDisabled('[data-mode="1"]'));
  await read("CodeStage.choose=()=>0;save('code-0-py','practice draft')");
  const correct=await read("Challenges.program(Challenges.problems[0],'py',true)");
  const partial=correct.replace('print(best)','print(-1 if n == 1 else best)');
  assert.notEqual(correct,partial);
  await hit('start');
  assert.notEqual(await src.inputValue(),'practice draft');
  assert.equal(await p.locator('[data-oj=reference],[data-oj=restart],[data-oj=animate],.statement-hint').count(),0);
  assert.match(await judge('run',correct),/样例通过/);
  assert.match(await judge('submit',partial),/^WA$/);
  await oj('code-power');
  assert.match(await judge('submit','print(0)'),/WA/);
  assert.equal(await p.locator('[data-oj=advance]').count(),0);
  assert.match(await judge('submit',partial),/^WA$/);
  await oj('advance');
  assert.match(await text('#app'),/技能通关/);
  assert.deepEqual(await read("[read('acm-pass',[]),read('code-0-py')]"),[[],'practice draft']);
  await hit('quit');
  await hero('maodie');await hit('start');await oj('code-power');
  assert.match(await text('#remaining'),/13:00|12:5/);await exit();
  await hero('sage');await hit('start');await oj('code-power');
  assert(await p.locator('#code-aid li').count()>=1);await exit();
  await hero('ember');await mod(2);await hit('start');await oj('code-power');
  assert.match(await text('#code-aid pre'),/# /);
  await oj('cpp');assert.match(await text('#code-aid pre'),/\/\/ /);
  await p.screenshot({path:'preview/code-stage.png'});
  await hit('pause');await hit('close');
  assert.match(await judge('submit',await read("Challenges.program(Challenges.problems[0],'cpp',true)")),/^AC/);
  await oj('advance');assert.equal(await read('phase'),'between');await hit('next');
  assert.deepEqual(await read('[run.stage,run.hits,run.step,read("acm-pass",[])]'),[2,1,1,[0]]);
  await exit();await hit('start');
  await read('Date.now=()=>Number.MAX_SAFE_INTEGER');
  await oj('advance');assert.match(await text('#app'),/编程时间到/);
  await p.reload();
  await read('CodeStage.choose=()=>0;hero="cat"');
  for(let mask=1;mask<16;mask++){
   const stages=await p.evaluate(m=>{
    route=stageOrder.filter(i=>m&(1<<i));refreshPlan();return route
   },mask);
   await hit('start');
   for(const [step,id] of stages.entries()){
    assert.deepEqual(await read('[run.step,run.stage]'),[step,id]);
    if(id===0)await read('for(let j=0;j<3;j++){answer(order.indexOf(0));next()}');
    if(id===1)await read('for(let j=0;j<2;j++){timer.end=0;tick();pattern.forEach(recall);next()}');
    if(id===3){
     await oj('py');
     assert.match(await judge('submit',correct),/^AC/);
     await oj('advance')
    }
    if(id===2)for(let j=0;j<5;j++){
     await read('answer(order.indexOf(0))');await p.waitForFunction(()=>phase!=='transition')
    }
    if(step+1<stages.length)await hit('next');
   }
   assert.equal(await read('phase'),'result');assert.match(await text('#app'),/成功登顶/);
   if(mask===15)assert.equal(await read('run.score'),2050);
   await hit('quit')
  }
  console.log('PASS all 15 routes and all 306 skill payloads');
  assert.deepEqual(errors,[]);
  console.log('PASS module selection, mixed banks, real Python/C++ judging, skills, isolated drafts, pause, timeout');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

