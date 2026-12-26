const pw=require(process.env.PW_MODULE||'playwright'),assert=require('node:assert/strict');
const url=require('node:url').pathToFileURL(require('node:path').resolve('index.html')).href;
(async()=>{
 const b=await pw.chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
  const p=await b.newPage({viewport:{width:1366,height:870}});
  const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  p.setDefaultTimeout(4500);
  const hit=s=>p.click('[data-oj="'+s+'"]');
  await p.goto(url);await p.click('[data-act=acm]');
  const shot=async(name,sel)=>{await p.mouse.move(1,1);await p.waitForTimeout(150);await p.locator(sel).screenshot({path:'preview/'+name+'.png'})};
  await shot('library','.catalog');
  for(let l=0;l<3;l++){
   await p.click('[data-level="'+l+'"]');
   assert((await p.innerText('#total-q')).includes('120'));
  }
  await p.click('#next-q');assert((await p.innerText('#page-q')).startsWith('2 '));
  await p.click('[data-level="-1"]');
  await p.selectOption('#tag-q',{label:'KMP'});assert.equal(await p.locator('.quest').count(),1);
  await p.selectOption('#tag-q','');
  for(const [topic,name,idx] of [['每站为根','tree',4],['边界回声','string',5],['七日结算','hash',4],['矩形拼片','logic',1],['滚动中位数','median',4]]){
   await p.fill('#search-q',topic);
   await p.locator('.quest').first().click();await hit('animate');
   await hit('seek-'+idx);
   await shot('lesson-'+name,'.paper:not(.editor)');
   await hit('play');await hit('play');
   await p.focus('#step');await p.keyboard.press('End');assert.match(await p.innerText('#explain'),/标准输出/);
   await p.fill('#array-data','<a>');await hit('update');assert(await p.innerText('#validation'));
   await hit('restore');await hit('reference');assert((await p.innerText('.solution')).includes('print('));
   await hit('list')
  }
  await p.fill('#search-q','');
  await p.evaluate(()=>{
   const root=document.createElement('div');document.body.append(root);
   const ids=new Set();
   for(let p of Practice.problems){
    if(ids.has(p.name))throw Error(p.name);
    ids.add(p.name);
    root.innerHTML=Lesson.layout(p,p.example,()=>'<button></button>');
    for(let a of [p.example,p.example.slice(0,1)]){
     const frames=Lesson.frames(p,a);
     frames.forEach((f,j)=>Lesson.draw(p,a,f,j));
     if(!root.querySelector('#explain').textContent.endsWith(String(p.oracle(a))))throw Error(p.name);
    }
   }
   root.remove();
  });
  await p.fill('#search-q','树冠索道');await p.locator('.quest').last().click();
  await hit('animate');await hit('py');
  const src=p.locator('#src'),type=k=>p.keyboard.type(k),press=k=>p.keyboard.press(k);
  await src.fill('');await type('pri');await press('Tab');assert.equal(await src.inputValue(),'print()');await type('42');assert.equal(await src.inputValue(),'print(42)');
  await src.fill('');await type('for');await press('Tab');assert.equal(await src.inputValue(),'for i in range():\n    ');
  await src.fill('my_answer = 1\n');await type('my_a');await press('Tab');assert.equal(await src.inputValue(),'my_answer = 1\nmy_answer');
  await src.fill('');await type('pr');await press('Escape');await press('Tab');assert.equal(await src.inputValue(),'pr  ');
  await src.fill('');await type('# pri');assert(await p.locator('.suggest').isHidden());
  await hit('cpp');await src.fill('');await type('    cou');await press('Tab');assert.equal(await src.inputValue(),"    cout <<  << '\\n';");
  await src.fill('');await type('    ve');await press('Tab');await type('int');assert.equal(await src.inputValue(),'    vector<int>');
  await src.fill('');await type('    fo');await press('ArrowDown');await press('Tab');assert((await src.inputValue()).includes('auto x'));
  await src.fill('');await type('    ');await press('Tab');assert.equal(await src.inputValue(),'        ');
  await src.fill('#include <bits/stdc++.h>\nusing namespace std;\n\nint main() {\n    int n;\n    cin >> n;\n    ');await type('fo');
  await shot('suggest','.editor');
  for(const w of [390,320,768,1024,1366]){
   await p.setViewportSize({width:w,height:750});assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'desk overflow '+w)
  }
  await hit('list');await p.fill('#search-q','');
  for(const w of [390,320,768,1024,1366]){
   await p.setViewportSize({width:w,height:750});assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'list overflow '+w)
  }
  assert.deepEqual(errors,[]);console.log('60 topic lessons, library and Tab OK')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
