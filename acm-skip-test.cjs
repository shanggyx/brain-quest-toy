const pw=require(process.env.PW_MODULE||'playwright'),assert=require('node:assert/strict');
const url=require('node:url').pathToFileURL(require('node:path').resolve(__dirname,'index.html')).href;
(async()=>{
 const browser=await pw.chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
  const p=await browser.newPage({viewport:{width:1366,height:850}});
  const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  p.setDefaultTimeout(5000);
  const hit=key=>p.click('[data-act="'+key+'"]'),oj=key=>p.click('[data-oj="'+key+'"]');
  const confirm=async()=>{await oj('skip');await p.click('#confirm-code-skip')};
  const exit=async()=>{await hit('pause');await hit('quit')};
  const begin=async (stages,character='cat')=>{
   await p.evaluate(([s,h])=>{route=s;level=0;hero=h;refreshPlan()},[stages,character]);
   await hit('start')
  };
  const resume=async()=>{await p.reload();await hit('resume')};
  const skip=p.locator('[data-oj=skip]');
  await p.goto(url);await hit('acm');
  await p.locator('.quest').first().click();
  const title=await p.innerText('.oj-top strong'),tier=await p.innerText('.meta-q .difficulty');
  await p.fill('#src','print(123)');await oj('skip');
  assert.notEqual(await p.innerText('.oj-top strong'),title);
  assert.equal((await p.innerText('.meta-q .difficulty')).split(' ')[0],tier.split(' ')[0]);
  await oj('list');await p.locator('.quest').first().click();assert.equal(await p.inputValue('#src'),'print(123)');
  await hit('home');

  await begin([3],'ember');
  await oj('code-power');await p.fill('#src','print(321)');
  await oj('skip');await hit('close');
  assert.deepEqual(await p.evaluate(()=>[run.hp,run.total,run.codeIds.length]),[3,0,1]);
  const before=await p.evaluate(()=>Arena.snapshot(0));
  await confirm();
  const now=await p.evaluate(()=>Arena.snapshot(0));
  assert.notEqual(before.id,now.id);
  assert(now.left<=before.left&&now.left>before.left-10000&&now.used);
  assert.equal(await p.evaluate(()=>Challenges.problems[Arena.snapshot(0).id].level),0);
  assert.notEqual(await p.inputValue('#src'),'print(321)');
  assert(await p.isVisible('#code-aid h3'));
  await resume();
  assert.deepEqual(await p.evaluate(()=>[run.hp,run.hits,run.total,run.score,run.index,Arena.snapshot(0).used,Arena.snapshot(0).id]),[2,0,1,0,0,true,now.id]);
  assert(await skip.isDisabled());
  await exit();

  await begin([3,0]);
  await p.evaluate(()=>{run.streak=3;run.score=360;run.plan.parts[3].count=2});
  await confirm();
  assert.deepEqual(await p.evaluate(()=>[run.hp,run.shield,run.score,run.streak,run.hits,run.index,new Set(run.codeIds).size,read('acm-pass',[])]),[2,true,360,0,0,1,2,[]]);
  assert(await skip.isDisabled());await exit();

  await begin([3,0]);await confirm();
  assert.match(await p.innerText('.mid h2'),/已跳过/);
  await resume();await hit('next');
  assert.deepEqual(await p.evaluate(()=>[run.stage,run.hp,run.total,run.hits,run.score]),[0,2,1,0,0]);
  await exit();

  await begin([3]);
  await p.evaluate(()=>{run.hp=1;Checkpoint.write()});await resume();
  assert(await skip.isDisabled());await exit();

  await begin([3,0]);
  await p.evaluate(()=>{Judge.run=()=>new Promise(resolve=>{window.done=()=>resolve({kind:'WA'})})});
  await oj('submit');assert(await skip.isDisabled());
  await p.evaluate(()=>window.done());await p.waitForSelector('[data-oj=skip]:enabled');
  await oj('skip');await p.evaluate(()=>{run.time.stageLeft=0});
  await p.waitForSelector('[data-oj=advance]');
  assert.equal(await p.isVisible('#confirm-code-skip'),false);
  assert.equal(await p.evaluate(()=>run.hp),3);
  await oj('advance');await hit('quit');

  await begin([0,3]);
  await p.evaluate(()=>enterStage(1));
  const name=await p.evaluate(()=>Challenges.problems[Arena.snapshot(0).id].name);
  await confirm();
  assert.deepEqual(await p.evaluate(()=>{const r=read('records')[0];return [r.codeSkipped,r.reward,r.hits,r.total,read('acm-pass',[])]}),[name,100,0,1,[]]);
  await hit('records');await p.locator('#record-list summary').first().click();
  assert((await p.locator('#record-list details').first().innerText()).includes('已跳过「'+name+'」'));
  assert.deepEqual(errors,[]);
  console.log('ACM practice swap, skip cost, single-question replacement, resume, limits, timeout and records OK')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
