// Standalone regression against the editable local sources, no release build required.
const {chromium}=require(process.env.PW_MODULE||'playwright');
const {pathToFileURL}=require('node:url'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
  const p=await browser.newPage({viewport:{width:1440,height:880}});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(8000);
  const done=()=>p.waitForSelector('.editor[aria-busy=false]',{timeout:90000});
  const click=k=>p.click('[data-oj="'+k+'"]');
  const view=async n=>{await p.selectOption('#task-list',String(n));return p.textContent('#result')};
  await p.goto(pathToFileURL(path.join(__dirname,'game/index.html')).href);
  await p.evaluate(()=>Saves.ready);
  await p.evaluate(()=>{CodeStage.choose=()=>187;route=[3];refreshPlan()});
  await p.click('[data-act=start]');
  assert(await p.locator('.statement p code').allTextContents().then(a=>a.includes('n == 1')));
  assert(await p.locator('.statement li code').allTextContents().then(a=>a.includes('s.length == n')));
  const size=async(s,key)=>(await p.locator(s).boundingBox())[key];
  async function drag(s,dx,dy){
   const {x,y,width,height}=await p.locator(s).boundingBox();
   await p.mouse.move(x+width/2,y+height/2);await p.mouse.down();
   await p.mouse.move(x+width/2+dx,y+height/2+dy,{steps:6});await p.mouse.up()
  }
  const height=await size('#result','height');
  await drag('.split-console',0,-70);assert(await size('#result','height')>height+50);
  const w=await size('#stdin','width');await drag('.split-io',50,0);
  assert(await size('#stdin','width')>w+30);
  const left=await size('#reading','width');await drag('.split-columns',-60,0);
  assert(await size('#reading','width')<left-40);
  await p.reload();await p.click('[data-act=resume]');
  assert(await size('#result','height')>height+50);
  await click('py');
  await p.fill('#stdin','apple');await p.fill('#src','print(input(),1)');await click('run');
  assert.equal(await p.locator('#src').isEditable(),true);
  await p.fill('#stdin','pear');await p.fill('#src','print(input(),2)');await click('run');
  await p.fill('#src','print("secret output")');await click('submit');
  await p.fill('#src','print(');await click('submit');
  await p.fill('#src','raise RuntimeError("hidden data")');await click('submit');
  await p.fill('#src','while True: pass');await click('submit');
  await p.fill('#src','print("later draft")');
  await done();
  for(const [i,expected] of ['apple 1','pear 2','Wrong Answer','Compilation Error','Runtime Error','Time Limit Exceeded'].entries()){
   assert.equal((await view(i+1)).trim(),expected);
  }
  assert.equal(await p.inputValue('#src'),'print("later draft")');
  assert.equal(await p.locator('#task-list option').count(),6);
  console.log('PASS 188 notation, three persisted splitters, six snapshots, hidden verdicts');
  const timed=await p.evaluate(async()=>{
   const input=['a','b','c','d'];
   const src='import time\nstart=time.perf_counter()\nwhile time.perf_counter()-start<0.32: pass\nprint(input())';
   const before=performance.now();
   const verdict=await Judge.run('py',src,input,undefined,input);
   return {verdict,ms:performance.now()-before}
  });
  assert.deepEqual(timed.verdict,{kind:'AC'});assert(timed.ms>1000);
  console.log('PASS 4 individually short cases exceeding 1s in total',Math.round(timed.ms),'ms');
  const cancelled=await p.evaluate(async()=>{
   const one=Judge.run('py','print(123)',['']);
   const two=Judge.run('py','print(456)',['']);
   const three=Judge.run('py','print(789)',['']);
   three.cancel();
   return [(await one).outputs,(await two).outputs,(await three).kind]
  });
  assert.deepEqual(cancelled,[['123\n'],['456\n'],'STOP']);
  await click('cpp');
  await p.fill('#src','#include <iostream>\nint main(){std::cout<<962;}');await click('run');
  await p.fill('#src','#include <bits/stdc++.h>\nint main(){std::cout<<187;}');await click('run');
  await p.fill('#src','int main(){return 0;}');await done();
  assert.equal(await view(7),'962');assert.equal(await view(8),'187');
  assert.deepEqual(errors,[]);
  console.log('PASS editing during C++ compilation')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
