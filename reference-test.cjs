const pw=require(process.env.PW_MODULE||'playwright'),assert=require('node:assert/strict');
const url=require('node:url').pathToFileURL(require('node:path').resolve('index.html')).href;
(async()=>{
 const b=await pw.chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
  const p=await b.newPage({viewport:{width:1440,height:850}});
  const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  const hit=k=>p.click('[data-oj="'+k+'"]'),press=k=>p.keyboard.press(k);
  const src=p.locator('#src'),solution=p.locator('.solution');
  p.setDefaultTimeout(5000);
  await p.goto(url);await p.click('[data-act=acm]');await p.fill('#search-q','028');await hit('open-27');
  await hit('cpp');const draft=await src.inputValue();
  await hit('reference');assert((await solution.textContent()).includes('int main()'));
  await hit('ref-py');const py=(await solution.textContent()).trim();
  assert(py.includes('print('));assert.equal(await src.inputValue(),draft);
  assert.equal(await p.innerText('.editor-bar .selected'),'C++');
  await p.mouse.move(0,0);await p.waitForTimeout(250);await p.screenshot({path:'preview/reference.png'});
  for(const width of [320,390,768,1024,1366]){
   await p.setViewportSize({width,height:820});
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.querySelector('.reference-tools').scrollWidth<=document.querySelector('#reading').clientWidth),'overflow '+width)
  }
  await hit('copy');await p.waitForFunction(()=>document.querySelector('#copied').textContent);
  assert.match(await p.innerText('#copied'),/已复制/);
  await src.focus();await press('Control+a');await press('Control+v');assert.equal((await src.inputValue()).trim(),py);
  await src.fill(draft);await hit('py');await hit('cpp');assert.equal(await src.inputValue(),draft);
  assert.equal((await solution.textContent()).trim(),py);
  await hit('problem');await hit('reference');assert.equal((await solution.textContent()).trim(),py);
  await hit('py');await src.fill(py);await hit('ref-cpp');
  assert((await solution.textContent()).includes('int main()'));assert.equal(await src.inputValue(),py);
  console.log('independent references, copy, drafts and responsive layout OK');
  const done=()=>p.waitForFunction(()=>!document.querySelector('[data-oj=submit]').disabled,null,{timeout:78000});
  await src.focus();await press("Control+'");await done();
  assert((await p.innerText('#result-label')).includes('样例通过'));
  await press('Control+Shift+Enter');await done();
  assert((await p.innerText('#result-label')).includes('AC · 10 / 10'));
  await p.reload();await p.click('[data-act=acm]');await p.fill('#search-q','028');await hit('open-27');
  await hit('reference');assert.equal(await p.innerText('.reference-tools .selected'),'C++');
  assert.equal(await p.innerText('.editor-bar .selected'),'Python 3');
  assert.deepEqual(errors,[]);console.log('run and submit keyboard shortcuts and reference preference OK')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
