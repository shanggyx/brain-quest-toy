const {chromium}=require(process.env.PW_MODULE||'playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
  const p=await browser.newPage({viewport:{width:1280,height:780}});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(5000);
  await p.goto(require('node:url').pathToFileURL(require('node:path').resolve('index.html')).href);
  await p.evaluate(()=>Saves.ready);
  const click=name=>p.click('#modal [data-act="'+name+'"]');
  await p.evaluate(()=>{
   const qs=['高考','考研','考公'].flatMap(cat=>rows.filter(q=>q.cat===cat).slice(0,4));
   save('wrong',qs.map(q=>q.id));save('wrong-stages',Object.fromEntries(qs.slice(0,9).map((q,i)=>[q.id,i%2?2:0])))
  });
  await p.reload();await p.click('[data-act=book]');
  assert.equal(await p.locator('.wrong-list article').count(),12);
  await p.locator('.wrong-list summary').first().click();
  assert(await p.locator('.wrong-list details[open] .good').isVisible());
  await p.screenshot({path:require('node:path').join(process.env.TEMP||'.','wrong-book-110.png')});
  await p.click('[data-bank-filter="3"]');
  assert.equal(await p.locator('.wrong-list article').count(),4);
  await p.selectOption('[aria-label="答错关卡"]','早期记录');
  assert.equal(await p.locator('.wrong-list article').count(),3);
  await p.setViewportSize({width:360,height:740});
  assert(await p.evaluate(()=>modal.scrollWidth<=modal.clientWidth));
  await p.click('[data-bank-filter="1"]');
  const [topic,difficulty]=await p.evaluate(()=>[rows[0].topic,levels[rows[0].level].name]);
  await p.selectOption('.wrong-filter select:first-child',topic);
  await p.selectOption('.wrong-filter select:nth-child(2)',difficulty);
  await p.selectOption('.wrong-filter select:last-child','限时答题');
  assert.equal(await p.locator('.wrong-list article').count(),1);
  await click('practice');
  assert(await p.evaluate(()=>review&&run.deck.length===1&&question===rows[0]));
  await p.evaluate(()=>{answer(order.indexOf(0));next()});
  assert(await p.evaluate(()=>mistakes.length===11&&!mistakes.includes(rows[0].id)&&!(rows[0].id in wrongStages)));
  await p.reload();await p.click('[data-act=book]');
  assert.equal(await p.locator('.wrong-list article').count(),11);
  assert.deepEqual(errors,[]);
  console.log('PASS exam tabs, topic, difficulty, stage, legacy records, filtered review and persistence')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
