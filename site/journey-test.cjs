// Run with node journey-test.cjs on the isolated quest_test instance only.
const {chromium}=require(process.env.PW_MODULE||'playwright');
const assert=require('node:assert/strict');
const {randomBytes}=require('node:crypto');
const origin='http://127.0.0.1:18089',username='mix_'+randomBytes(5).toString('hex');
const password=randomBytes(20).toString('hex');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
  const errors=[];
  async function account(fresh){
   const p=await browser.newPage({viewport:{width:1440,height:900}});
   p.on('pageerror',e=>errors.push(e.message));
   p.on('response',r=>{if(r.status()>=500)errors.push(r.status()+' '+r.url())});
   p.setDefaultTimeout(20000);
   await p.goto(origin);await p.waitForSelector('#site-nav');
   await p.evaluate(async args=>{
    if(args.fresh)await Site.register({username:args.username,password:args.password,nickname:'四关测试',avatar:'cat',syncEnabled:true});
    else await Site.login({username:args.username,password:args.password})
   },{username,password,fresh});
   await p.waitForSelector('#site-nav [data-site=account]');
   return p
  }
  let p=await account(true);
  const act=a=>p.click('[data-act="'+a+'"]:visible'),oj=a=>p.click('[data-oj="'+a+'"]:visible');
  const answer=async()=>p.click('.option[data-choice="'+await p.evaluate(()=>order.indexOf(0))+'"]');
  const mark=async(kind)=>{
   const now=Date.now();
   await oj('submit');
   await p.waitForFunction(()=>document.querySelector('.editor')?.getAttribute('aria-busy')==='false',null,{timeout:90000});
   const got=await p.innerText('#result-label');assert(got.includes(kind),got);
   console.log('PASS',got,Date.now()-now,'ms')
  };
  await act('acm');await oj('open-0');await oj('py');
  await p.fill('#src','print(-1)');await mark('WA');
  await p.fill('#src',await p.evaluate(()=>Challenges.program(Challenges.problems[0],'py',true)));await mark('AC');
  await p.locator('.home-link:visible').last().click();
  await p.evaluate(()=>{route=[0,1,3,2];refreshPlan()});
  await act('start');
  for(let i=0;i<3;i++){await answer();await act('next')}
  await act('next');
  for(let i=0;i<2;i++){
   await p.waitForFunction(()=>phase==='recall');
   const sequence=await p.evaluate(()=>pattern.map(n=>memoryRound.type==='digits'?n:n+1));
   for(const n of sequence)await p.keyboard.press(String(n));
   assert(await p.evaluate(()=>run.response.ok));
   await act('next')
  }
  await act('next');await oj('cpp');await oj('code-power');
  const expected=await p.evaluate(()=>{
   const id=run.codeIds.at(-1);
   return {id,source:Challenges.program(Challenges.problems[id],'cpp',true),score:run.score}
  });
  await p.fill('#src',expected.source);
  await p.locator('.home-link:visible').last().click();
  await p.waitForFunction(()=>Site.status==='已同步');
  const paused=await p.evaluate(()=>read('run-v1').code);
  assert.equal(paused.used,true);
  await p.close();
  p=await account(false);
  const loaded=await p.evaluate(()=>read('run-v1').code);
  assert.deepEqual(loaded,paused);
  await act('resume');assert.equal(await p.inputValue('#src'),expected.source);
  assert.equal(await p.evaluate(()=>run.score),expected.score);
  console.log('PASS cross-device ACM, timer, power, source and score',expected.id,expected.score);
  await mark('AC');
  await oj('advance');await act('next');
  for(let i=0;i<5;i++){await p.waitForFunction(()=>phase==='answer');await answer()}
  await p.waitForSelector('.result-time');
  const result=await p.evaluate(()=>read('records')[0]);
  assert(result.won);assert.equal(result.route.length,4);assert.equal(result.hits,11);
  await p.waitForFunction(async score=>(await Site.api('/api/leaderboard')).me?.score===score,result.score);
  await act('quit');await p.waitForFunction(()=>Site.status==='已同步');
  const remote=await p.evaluate(async()=>(await Site.api('/api/saves/1')).data);
  assert(!remote['run-v1']);assert.equal(remote.records[0].score,result.score);assert(remote['acm-pass'].length>=1);
  console.log('PASS 4 modules',result.hits,result.score,'cleared checkpoint, saved ACM, ranked');
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
