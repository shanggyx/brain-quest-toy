// Run with Playwright (chromium). Set CHROMIUM_PATH to override browser location.
const pw=require(process.env.PW_MODULE||'playwright');
const assert=require('node:assert/strict');
const url=require('node:url').pathToFileURL(require('node:path').join(__dirname,'index.html')).href;
(async()=>{
 const b=await pw.chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 const errors=[];
 try{
 const p=await b.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
 p.on('pageerror',e=>errors.push(String(e)));
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
 p.setDefaultTimeout(3500);
 const read=expr=>p.evaluate(expr);
 const click=act=>p.click('[data-act="'+act+'"]');
 const answer=async(ok=true)=>p.click('[data-choice="'+await read(ok?'order.indexOf(0)':'order.findIndex((x,i)=>x!==0&&!document.querySelectorAll(".option")[i].disabled)')+'"]');
 const expire=()=>read('timer.end=0;tick()');
 await p.goto(url);
 assert.equal(await read('hero'),'cat');
 const original=await read('document.querySelector("#world").toDataURL()');
 for(const id of ['ember','sage','cat','maodie']){
  await click('roster');await p.click('[data-hero="'+id+'"]');await click('equip');
  assert.equal(await read('hero'),id);
  assert.equal(original===await read('document.querySelector("#world").toDataURL()'),id==='cat')
 }
 await click('roster');await p.click('[data-hero="sage"]');await click('close');
 assert.equal(await read('hero'),'maodie');await p.reload();assert.equal(await read('hero'),'maodie');
 for(const [width,height] of [[320,568],[360,720],[390,844],[844,390],[1280,720],[1920,1080]]){
  await p.setViewportSize({width,height});assert(await read('document.documentElement.scrollWidth<=innerWidth'));
  console.log(width,height, await read('document.querySelector(".start").getBoundingClientRect().bottom'));
 }
 await p.setViewportSize({width:390,height:844});
 for(let m=0;m<4;m++){
   if(m){await click('noBanks');await p.click('[data-mode="'+m+'"]')}else if(!await p.isDisabled('[data-act=allBanks]'))await click('allBanks');
   for(const quick of [true,false]){
     const cats=await read('deck('+quick+').map(q=>q.cat)');
     assert.equal(new Set(cats).size,m?1:3);
     if(m)assert(cats.every(c=>c===['','高考','考研','考公'][m]));
   }
 }
 for(let lv=0;lv<3;lv++){
   await p.click('[data-level="'+lv+'"]');
   for(let m=0;m<4;m++){
    if(m){await click('noBanks');await p.click('[data-mode="'+m+'"]')}else if(!await p.isDisabled('[data-act=allBanks]'))await click('allBanks');
    assert(await read(`Array.from({length:50},()=>{
     const a=deck(false),b=deck(true,new Set(a.map(q=>q.id))),c=a.concat(b);
     return c.length===11&&c.every(q=>q&&q.level===level&&q.topic&&q.hint&&(!mode||q.cat===modes[mode]))&&new Set(c.map(q=>q.id)).size===11
    }).every(Boolean)`))
   }
 }
 await p.reload();assert(await read('level===2&&mode===3'));
 await click('start');assert(await read('timer.ms===35000&&question.cat==="考公"'));
 const aid=id=>p.click('[data-aid="'+id+'"]');
 await aid('hint');assert(await read('document.querySelector("#hint").textContent.includes(question.hint)'));
 await aid('cut');await aid('head');assert(await read('document.querySelector("#head").textContent===headClue(question)'));
 const before=await read('[question.id,timer.end]');await aid('swap');
 assert.notEqual(await read('question.id'),before[0]);assert.equal(await read('timer.end'),before[1]);
 assert(await read('run.total===0&&run.hp===3&&question.cat==="考公"&&question.level===2&&document.querySelectorAll(".option.cut").length===1'));
 await p.keyboard.press('r');assert(await read('run.seen.size===4&&Object.values(run.stock).every(v=>v===0)'));
 await click('pause');await click('quit');await p.click('[data-level="0"]');
 console.log('PASS 12 level / category combinations and utilities');
 await click('allBanks');await click('help');await click('close');await click('start');
 assert.equal(await read('document.querySelector(".avatar").getAttribute("aria-label")'),'耄耋');
 await click('pause');assert(await read('paused'));await p.keyboard.press('Escape');assert(!await read('paused'));
 await expire();assert.equal(await read('run.hp'),2);await click('next');
 for(let i=0;i<2;i++){await answer(false);await click('next')}
 assert.equal(await read('phase'),'result');await click('log');await click('close');
 await click('quit');await p.reload();await click('book');assert.equal(await read('mistakes.length'),3);await click('practice');
 for(let i=0;i<3;i++){await answer();await click('next')}
 assert.equal(await read('mistakes.length'),0);assert.equal(await read('best'),0);
 await click('quit');
 console.log('PASS timeout / failure / persistent mistakes / retry / pause / deck');
 for(let win of [false,true]){
  await click('start');
  for(let i=0;i<3;i++){await answer();await click('next')}
  await click('next');
  for(let i=0;i<2;i++){
    assert.equal(await read('phase'),'watch');await expire();assert.equal(await read('phase'),'recall');
    const seq=await read('pattern.slice()');assert.equal(seq.length,5+i);
    if(win){for(const k of seq)await p.keyboard.press(String(i?k:k+1))}
    else if(!i)await expire();
    else await p.click('[data-choice="'+((seq[await read("typed.length")]+1)%4)+'"]');
    await click('next')
  }
  await click('next');
  if(!win){await expire();assert.equal(await read('run.hp'),1);assert.equal(await read('phase'),'result');await click('quit');continue}
  for(let i=0;i<5;i++){await answer();await p.waitForFunction('phase!=="transition"')}
  assert.equal(await read('phase'),'result');assert.equal(await read('run.score'),1850);
  await p.reload();assert.equal(await read('best'),1850);
 }
 assert.equal(await read('best'),1850);
 const choose=async id=>{await click('roster');await p.click('[data-hero="'+id+'"]');await click('equip');await click('start')};
 const leave=async()=>{await click('pause');await click('quit')};
 await choose('ember');await aid('cut');await click('cast');
 assert(await read('document.querySelectorAll(".cut").length===3 && !document.querySelectorAll(".option")[order.indexOf(0)].disabled'));
 await leave();await choose('sage');await click('cast');const hold=await read('timer.hold');await aid('swap');
 assert.equal(await read('timer.hold'),hold);await leave();
 await choose('maodie');await answer();await click('next');await answer(false);
 assert(await read('run.streak===1 && run.hp===2 && run.rage'));
 await click('next');assert.equal(await p.locator('.cut').count(),1);
 await answer(false);await click('next');await click('next');await expire();
 assert(await read('typed.length===1&&typed[0]===pattern[0]'));await leave();
 await choose('ember');await click('cast');
 assert.equal(await p.locator('.cut').count(),2);
 await p.keyboard.press(await read('String(1+Number(document.querySelector(".cut").dataset.choice))'));
 assert(await read('phase==="answer" && run.total===0'));await p.keyboard.press('q');
 assert.equal(await p.locator('.cut').count(),2);
 for(let i=0;i<3;i++){await answer();await click('next')}
 await click('next');await expire();await p.keyboard.press(await read('String(pattern[0]+1)'));
 await p.keyboard.press(await read('String(pattern[1]+1)'));await p.keyboard.press(await read('String(pattern[2]+1)'));await click('cast');
 assert(await read('phase==="feedback"&&run.hits===4'));await leave();
 await choose('ember');
 for(let i=0;i<3;i++){await answer();await click('next')}
 await click('next');await expire();await click('cast');
 assert(await read('typed.length===2 && document.querySelector("#cast").disabled'));
 await p.keyboard.press('q');assert.equal(await read('typed.length'),2);
 await leave();
 await choose('sage');const old=await read('timer.end');await p.keyboard.press('q');
 assert.equal(await read('timer.end'),old+6000);
 const display=await read('document.querySelector(".timer").textContent');
 await click('pause');await p.waitForTimeout(250);await click('close');await p.waitForTimeout(220);
 assert.equal(await read('document.querySelector(".timer").textContent'),display);
 await answer();await click('next');assert(await read('document.querySelector("#cast").disabled'));await leave();
 await choose('cat');await answer(false);assert(await read('run.hp===3&&!run.shield&&run.blocked'));
 await click('next');await answer(false);assert.equal(await read('run.hp'),2);await leave();
 await choose('cat');
 for(let i=0;i<3;i++){await answer();await click('next')}
 await click('next');
 for(let i=0;i<2;i++){await expire();for(const k of await read('pattern.slice()'))await p.keyboard.press(String(i?k:k+1));await click('next')}
 await click('next');
 const rushEnd=await read('timer.end');await aid('swap');assert.equal(await read('timer.end'),rushEnd);
 for(let i=0;i<8;i++){await answer(i>=3);await p.waitForFunction('phase!=="transition"')}
 assert(await read('phase==="result"&&run.goal===5&&run.hp===1'));
 assert.deepEqual(errors,[]);console.log('PASS all skills, blocked keys, pause while frozen, eighth sprint question, full win 1850, no external requests');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
