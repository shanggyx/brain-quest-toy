const pw=require(process.env.PW_MODULE||'playwright'),assert=require('node:assert/strict');
const url=require('node:url').pathToFileURL(require('node:path').resolve(__dirname,'index.html')).href;
(async()=>{
 const b=await pw.chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
  const ctx=await b.newContext({viewport:{width:1366,height:820}});
  let p;
  const errors=[];
  async function open(){
   p=await ctx.newPage();p.setDefaultTimeout(5000);
   p.on('pageerror',e=>{console.error(e);errors.push(e.message)});
   await p.goto(url)
  }
  const hit=s=>p.click('[data-act="'+s+'"]'),oj=s=>p.click('[data-oj="'+s+'"]');
  const read=s=>p.evaluate(s),resume=async()=>{await p.reload();await hit('resume')};
  const quit=async()=>{await hit('pause');await hit('quit')};
  const set=async(stages,h)=>p.evaluate(([stages,h])=>{route=stages;hero=h;save('route',route);save('hero',hero);refreshPlan()},[stages,h]);
  const snapshot=()=>read("read('run-v1',null)");
  function sameRun(before,after){
   const {time:a,...old}=before,{time:b,...back}=after;
   assert.deepEqual(back,old);assert.equal(a.started,b.started);
   for(const k of ['elapsed','stage','stageLeft','totalLeft'])assert(Math.abs(a[k]-b[k])<1500,k)
  }
  await open();await hit('help');
  assert.equal(await p.locator('[data-preview]').count(),4);
  for(const h of ['cat','ember','sage','maodie']){
   await p.click('[data-preview='+h+']');
   assert(await read("$('.skill-card').innerHTML===skillCard(previewHero)"));
   assert.equal(await read('hero'),'cat')
  }
  await read("$('.guide-heroes').scrollIntoView({block:'center'})");
  await p.screenshot({path:'preview/guide-heroes.png'});
  const y=await read('modal.scrollTop');
  await hit('chooseHero');assert.equal(await read('candidate'),'maodie');
  await p.keyboard.press('Escape');assert.equal(await read('modal.scrollTop'),y);
  await hit('chooseHero');await hit('equip');
  assert.equal(await read('hero'),'maodie');assert(await p.isVisible('.hero-tabs'));
  await hit('close');
  await set([0,1,3,2],'ember');await hit('start');
  await p.keyboard.press('q');await p.keyboard.press('h');await p.keyboard.press('f');
  const first=await snapshot();
  assert.equal(first.quiz.cut.length,2);
  await resume();
  const second=await snapshot();
  assert.deepEqual(second.quiz,first.quiz);sameRun(first.run,second.run);
  assert(Math.abs(first.time.left-second.time.left)<1500);
  assert(await p.isDisabled('#cast'));assert(await p.isVisible('#head'));
  await read("answer(order.indexOf(0))");await resume();
  assert.deepEqual(await read('[phase,run.hits,run.index,run.score]'),['feedback',1,1,100]);
  await hit('next');
  await read('answer(order.indexOf(1));next();answer(order.indexOf(0));next()');
  await resume();assert.equal(await read('phase'),'between');
  await hit('next');const seq=await read('pattern');await resume();assert.deepEqual(await read('pattern'),seq);
  await read('timer.end=0;tick();recall(pattern[0])');await hit('cast');await hit('memoHint');
  const mem=await snapshot();await resume();
  assert.deepEqual((await snapshot()).memory,mem.memory);
  assert.equal(await read('phase'),'recall');
  await read('pattern.slice(typed.length).forEach(recall)');await resume();
  assert.deepEqual(await read('[phase,run.index,run.hp,run.total]'),['feedback',1,2,4]);
  await hit('next');await read('timer.end=0;tick();pattern.forEach(recall);next();CodeStage.choose=()=>150');
  await hit('next');await oj('code-power');await oj('py');
  await p.fill('#src','print(7)');await oj('cpp');
  await p.fill('#src','int main() {\n    return 0;\n}');await p.fill('#stdin','7\n3 2 4');
  await read("$('#src').setSelectionRange(5,8);Checkpoint.write()");
  const old=await snapshot();
  await p.close();await open();
  await p.screenshot({path:'preview/continue.png'});
  await hit('start');await hit('close');
  await hit('resume');const back=await snapshot();
  for(const k of ['lang','stdin','id','drafts','used','caret','hits'])assert.deepEqual(old.code[k],back.code[k],k);
  assert.equal(back.code.id,150);sameRun(old.run,back.run);
  assert(Math.abs(old.code.left-back.code.left)<1500);
  assert(await p.isVisible('#code-aid pre'));assert.equal(await p.locator('[data-oj=code-power]').count(),0);
  await oj('py');assert.equal(await p.inputValue('#src'),'print(7)');
  await hit('pause');const left=(await snapshot()).code.left;
  await p.waitForTimeout(1200);await hit('park');await p.waitForTimeout(1200);await hit('resume');
  assert(Math.abs(left-(await snapshot()).code.left)<600);
  await p.fill('#src',await read("Challenges.program(Challenges.problems[150],'py',true)"));
  await oj('submit');await p.waitForSelector('[data-oj=advance]',{timeout:80000});
  await resume();assert(await p.isVisible('[data-oj=advance]'));await oj('advance');
  assert.equal(await read('run.hits'),5);await hit('next');
  await read('answer(order.indexOf(0))');await resume();
  assert.deepEqual(await read('[run.goal,run.stage,run.index,run.total]'),[1,2,1,7]);
  await quit();assert.equal(await snapshot(),null);
  await set([0],'sage');await hit('start');await hit('cast');await hit('pause');
  await resume();assert(await read('timer.hold>performance.now()&&run.castStage===0'));
  await quit();
  await set([3],'maodie');await hit('start');await oj('code-power');await resume();
  assert((await snapshot()).code.left>770000);
  await hit('pause');await hit('park');await hit('start');await hit('replace');
  assert(!(await snapshot()).code.used);
  await quit();
  // The same tab can be used for practice without consuming or overwriting a parked game.
  await set([3],'sage');await hit('start');await oj('code-power');
  await p.fill('#src','print(12345)');await hit('pause');await hit('park');
  const parked=await snapshot();
  await hit('acm');await oj('open-0');await p.fill('#src','print("practice")');
  await p.reload();assert.deepEqual(await snapshot(),parked);
  await hit('resume');assert.equal(await p.inputValue('#src'),'print(12345)');
  assert(await p.isVisible('#code-aid ol'));await quit();
  await set([0],'cat');await hit('start');await read('answer(order.indexOf(2))');await resume();
  assert.deepEqual(await read('[run.hp,run.shield,run.blocked,run.log.length]'),[3,false,true,1]);
  await read('next();answer(order.indexOf(0));next();answer(order.indexOf(0));next()');
  assert.equal(await snapshot(),null);
  await hit('quit');
  // Interrupt the worker after a valid submission and advance the clock before reload.
  await set([3],'cat');await read('CodeStage.choose=()=>150');await hit('start');await oj('py');
  await p.fill('#src',await read("Challenges.program(Challenges.problems[150],'py',true)"));
  await read("Judge.run=()=>new Promise(()=>{});$('#src').focus();document.querySelector('[data-oj=submit]').click();Date.now=()=>Number.MAX_SAFE_INTEGER;Checkpoint.write()");
  assert((await snapshot()).code.pending);await resume();
  assert(await read("$('#src').readOnly"));assert.equal(await p.textContent('[data-oj=submit]'),'重新提交');
  await oj('submit');await p.waitForSelector('[data-oj=advance]',{timeout:80000});
  assert.match(await p.textContent('#result-label'),/^AC · 10 \/ 10/);
  await oj('advance');await hit('quit');assert.equal(await snapshot(),null);
  await p.setViewportSize({width:360,height:700});await hit('help');
  await p.click('[data-preview=sage]');await hit('chooseHero');
  await p.click('.guide-back');assert(await p.isVisible('.hero-tabs'));
  assert(await read('modal.scrollWidth<=modal.clientWidth'));
  assert.deepEqual(errors,[]);
  console.log('PASS guide, all stage checkpoints, reload/close, drafts, timers, skills, transition and completed verdict')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

