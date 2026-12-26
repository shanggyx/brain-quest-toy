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
  const report=await p.evaluate(()=>{
   const paper=document.createElement('section');
   paper.id='reading';document.body.append(paper);
   const check=(ok,why)=>{if(!ok)throw Error(why)};
   const src=new Set(),platforms=new Set();
   let count=0;
   check(Practice.problems.length===60&&Challenges.firstNew===66,'catalog migration');
   check(Challenges.wins([0,65,66,305,'lemonade-change']).size===3,'retired wins');
   for(let i=0;i<240;i++){
    const old=Practice.legacy(i);
    check(old.key!=='all'&&Practice.cases(old).length===10,old.name);
    check(!Statement.markdown(old,Practice.sample(old,old.example)).includes('undefined'),old.name)
   }
   for(const [i,q] of Challenges.problems.entries()){
    if(!q.src)continue;
    check(!src.has(q.src)&&Challenges.key(i)===q.src,q.name);src.add(q.src);platforms.add(q.platform);
    const tests=Challenges.cases(i);
    check(tests.length===10&&new Set(tests.map(t=>t.input)).size===10,q.name+' fixtures');
    check(new Set(tests.map(t=>t.output)).size>1,q.name+' constant output');
    for(const lang of ['py','cpp']){
     const frag=CodeStage.fragment(q,lang);
     check(!/undefined|print\(|cout |int main|input\(/.test(frag)&&frag.split('\n').length>=3,q.name+' '+lang);
     const starter=Challenges.program(q,lang);
     check(!starter.includes('undefined')&&starter!==Challenges.program(q,lang,true),q.name+' starter');
    }
    for(let demo=0;demo<2;demo++){
     const trace=QuestLesson.frames(q,demo);
     check(trace.length>=3,q.name+' missing animation');
     paper.innerHTML=QuestLesson.layout(q,demo,()=>'<button></button>');
     trace.forEach(([line],frame)=>{
      QuestLesson.draw(q,trace,frame,demo);count++;
      if(line>0)check(paper.querySelector('#ql-line').textContent.trim().length>0,q.name+' line '+line);
     });
     check(paper.querySelector('#ql-line').textContent===tests[demo].output,q.name+' final');
    }
   }
   paper.remove();return [src.size,platforms.size,count]
  });
  assert.deepEqual(report.slice(0,2),[294,5]);console.log('New questions, sources, frames',report);
  const toggle=p.getByRole('switch',{name:'显示标签'});
  assert.equal(await toggle.isChecked(),false);
  assert.equal(await p.locator('.quest .problem-tag').count(),0);
  await p.setViewportSize({width:320,height:800});
  await p.click('#next-q');
  await toggle.check();
  assert.match(await p.innerText('#page-q'),/^2 /);
  assert(await toggle.evaluate(t=>t.offsetWidth>=32&&document.documentElement.scrollWidth<=innerWidth));
  await p.setViewportSize({width:1366,height:870});
  await p.fill('#search-q','环形传球');
  const tags=['动态规划','递推'];
  assert.deepEqual(await p.locator('.quest .problem-tag').allTextContents(),tags);
  await p.reload();await p.click('[data-act=acm]');
  assert.equal(await toggle.isChecked(),true);
  await p.fill('#search-q','环形传球');
  assert.deepEqual(await p.locator('.quest .problem-tag').allTextContents(),tags);
  await toggle.uncheck();
  assert.equal(await p.locator('.quest .problem-tag').count(),0);
  assert.equal(await p.inputValue('#search-q'),'环形传球');
  await p.locator('.quest').click();
  const tagPanel=p.locator('#reading .statement-tags');
  assert.equal(await tagPanel.count(),1);
  assert.equal(await tagPanel.evaluate(el=>el.open),false);
  assert.equal(await p.locator('.meta-q .problem-tag').count(),0);
  await tagPanel.locator('summary').click();
  assert.deepEqual(await tagPanel.locator('.problem-tag').allTextContents(),tags);
  await hit('list');
  await p.evaluate(()=>{save('code-66-py','old draft');save('acm-pass',[66])});
  await p.fill('#search-q','lemonade-change');await p.locator('.quest').click();await hit('py');
  assert.notEqual(await p.inputValue('#src'),'old draft');
  await p.fill('#src','print(7)');
  await hit('animate');await hit('nextframe');await hit('play');await hit('play');
  await hit('demo-1');await p.focus('#step');await p.keyboard.press('End');
  assert.match(await p.innerText('#explain'),/标准输出/);
  await hit('reference');await hit('ref-cpp');
  assert.match(await p.innerText('.solution'),/int main/);
  await hit('list');
  assert.deepEqual(await p.evaluate(()=>[read('code-66-py'),read('code-q-lemonade-change-py')]),['old draft','print(7)']);
  for(const name of ['仓库扩散','宴会邀请','校稿费用','双词拼接']){
   await p.fill('#search-q',name);await p.locator('.quest').first().click();await hit('animate');
   await p.evaluate(()=>{const el=document.querySelector('#step');el.value=Math.floor(el.max/2);el.dispatchEvent(new Event('input'))});
   for(const width of [320,1366]){
    await p.setViewportSize({width,height:850});
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.querySelector('#reading').scrollWidth<=document.querySelector('#reading').clientWidth),name+' '+width)
   }
   if(process.env.QUEST_PREVIEW&&name==='仓库扩散')await p.locator('.paper:not(.editor)').screenshot({path:process.env.QUEST_PREVIEW});
   await hit('list')
  }
  await toggle.check();
  await hit('home');
  await p.evaluate(()=>{
   route=[3];level=0;hero='sage';refreshPlan();CodeStage.choose=()=>66
  });
  await p.click('[data-act=start]');await hit('py');await hit('code-power');
  assert.equal(await p.locator('#reading .statement-tags,#reading .problem-tag,.meta-q b').count(),0);
  assert.equal(await p.innerText('#code-aid h3'),'星图推演');
  await p.fill('#src','print(100)');
  await p.reload();await p.click('[data-act=resume]');
  assert.equal(await p.locator('#reading .statement-tags,#reading .problem-tag,.meta-q b').count(),0);
  assert(await p.isVisible('.meta-q .difficulty'));
  assert.match(await p.innerText('.oj-top'),/夏日找零/);
  assert.equal(await p.inputValue('#src'),'print(100)');
  assert.equal(await p.evaluate(()=>Arena.snapshot(0).used),true);
  const oldName=await p.evaluate(()=>{
   const snap=Arena.snapshot(0);
   delete snap.source;snap.drafts.py='print(200)';
   Arena.leave();Arena.challenge(0,snap);
   return Practice.legacy(0).name
  });
  assert((await p.innerText('.oj-top')).includes(oldName));
  assert.equal(await p.inputValue('#src'),'print(200)');
  assert.deepEqual(errors,[]);console.log('Quest library and legacy checkpoints OK')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
