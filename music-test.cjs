const pw=require(process.env.PW_MODULE||'playwright'),assert=require('node:assert/strict');
const url=require('node:url').pathToFileURL(require('node:path').resolve(__dirname,'index.html')).href;
(async()=>{
 const browser=await pw.chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
  const p=await browser.newPage({viewport:{width:1366,height:820},reducedMotion:'reduce'});
  p.setDefaultTimeout(12000);
  const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error(e)});
  const check=()=>p.evaluate(()=>{const a=document.querySelector('audio');return [a.paused,a.volume,a.loop,a.duration,a.error?.message||'',a.currentTime]});
  const click=s=>p.click(s),act=s=>click('[data-act="'+s+'"]'),open=()=>click('.music-open'),mute=()=>click('.music-mute');
  await p.goto(url);assert((await check())[0]);await open();
  await p.waitForFunction(()=>document.querySelector('audio').currentTime>.1);console.log(await check());
  assert.deepEqual((await check()).slice(0,3),[false,0.25,true]);assert((await check())[5]>.1);
  await p.screenshot({path:'preview/music.png'});
  await p.locator('.music-panel input').fill('38');
  assert.equal((await check())[1],.38);
  await mute();assert((await check())[0]);await p.reload();
  await open();assert((await check())[0]);await mute();
  await p.waitForFunction(()=>document.querySelector('audio').currentTime>.1);
  assert.equal((await check())[1],.38);
  await p.evaluate(()=>{const a=document.querySelector('audio');a.currentTime=a.duration-.18});
  await p.waitForFunction(()=>document.querySelector('audio').currentTime<1);assert((await check())[5]<1&&!(await check())[0]);
  const title=()=>p.locator('.music-song').inputValue();
  const mode=m=>click('[data-playback="'+m+'"]');
  const skip=dir=>click('[data-skip="'+dir+'"]');
  const playing=async()=>p.waitForFunction(()=>document.querySelector('audio').currentTime>.07&&!document.querySelector('audio').paused);
  const end=async()=>{await playing();await p.evaluate(()=>{const a=document.querySelector('audio');a.currentTime=a.duration-.15})};
  await skip(1);assert.equal(await title(),'1');await playing();await skip(-1);assert.equal(await title(),'0');
  await mode('list');await end();await p.waitForFunction(()=>document.querySelector('.music-song').value==='1');
  await mode('shuffle');const set=new Set([await title()]);
  for(let i=0;i<4;i++){await skip(1);await playing();set.add(await title())}
  assert.equal(set.size,5);
  await p.selectOption('.music-song','4');await mode('one');await p.reload();await open();
  assert.equal(await title(),'4');assert((await check())[2]);
  await end();await p.waitForFunction(()=>document.querySelector('audio').currentTime<1);assert.equal(await title(),'4');
  await mode('stage');assert.equal(await title(),'0');
  for(const width of [320,360,390]){
   await p.setViewportSize({width,height:740});
   await p.waitForFunction(()=>document.documentElement.scrollWidth<=innerWidth);assert(await p.evaluate(()=>document.querySelector('.top').getBoundingClientRect().right<=innerWidth&&document.documentElement.scrollWidth<=innerWidth));
  }
  await open();await act('start');await open();assert.equal(await title(),'1');await p.screenshot({path:'preview/music-mobile.png'});
  await p.keyboard.press('Escape');assert(!(await p.evaluate('paused')));
  await act('pause');assert((await check())[0]);await act('close');assert(!(await check())[0]);
  await act('pause');await act('quit');await act('acm');await open();assert.equal(await title(),'4');await mute();assert((await check())[0]);
  await p.evaluate(()=>{home();route=[2,1,0];start()});
  assert.equal(await title(),'3');await p.evaluate(()=>enterStage(1));assert.equal(await title(),'2');
  await p.evaluate(()=>enterStage(2));assert.equal(await title(),'1');
  assert.deepEqual(errors,[]);console.log('PASS background playback, volume, reload, loop, mobile controls, pause and ACM');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
