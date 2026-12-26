// Local browser integration with the real test DB and real workers.
// Requires a running 18089 server and a live judge. No mocked judge responses.
const {chromium}=require(process.env.PW_MODULE||'playwright');
const {randomBytes}=require('node:crypto');
const path=require('node:path');
const assert=require('node:assert/strict');
const url=new URL(process.env.SITE_URL||'http://127.0.0.1:18089');
assert(['localhost','127.0.0.1','[::1]'].includes(url.hostname)&&url.port==='18089','Use the local test site');
const suffix=randomBytes(6).toString('hex');
const correct=`n = int(input())
best = current = 0
for x in map(int, input().split()):
    current = current + 1 if x == 1 else 0
    best = max(best, current)
print(best)
`;
const practice=correct+'# practice '+suffix+'\n',wrong='print(-23)\n',edited='print(999) # after submission\n';
const rankedPath=request=>new URL(request.url()).pathname;
const isRankPost=r=>r.method()==='POST'&&rankedPath(r)==='/api/ranked';

(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
  const p=await browser.newPage({viewport:{width:1440,height:920}});
  p.setDefaultTimeout(30000);
  const calls=[],errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('request',r=>{if(rankedPath(r).startsWith('/api/ranked'))calls.push(r)});
  p.on('response',r=>{if(r.status()>=500)errors.push(r.status()+' '+rankedPath(r))});
  const site=act=>p.click('#site-nav [data-site="'+act+'"]');
  const oj=act=>p.click('[data-oj="'+act+'"]:visible');
  const shot=name=>p.screenshot({path:path.join(__dirname,process.env.QUEST_SCREENSHOTS||'test-results',name+'.png')});
  const practiceOpen=async()=>{
   await p.click('[data-act=acm]');
   await oj('open-0');await oj('py')
  };
  const awaitResult=async label=>{
   await p.waitForFunction(expected=>document.querySelector('#result-label')?.textContent===expected,
    label,{timeout:90000});
   if(label==='AC'||label==='WA')assert.equal(await p.innerText('#result'),label==='AC'?'Accepted':'Wrong Answer')
  };
  async function room(trigger){
   const response=p.waitForResponse(r=>rankedPath(r)==='/api/ranked'&&r.request().method()==='GET'&&r.ok());
   await trigger();
   const data=await (await response).json();
   await p.waitForSelector('#rank-room [data-rank-problem="0"]');
   return data
  }
  async function verifyPoints(data){
   assert.deepEqual(data.wins,[0]);
   assert.equal(data.jobs.length,2);
   assert.deepEqual(data.jobs.map(j=>j.state).sort(),['AC','WA']);
   assert(data.jobs.every(j=>j.worker&&!('source' in j)&&!('output' in j)));
   await p.waitForFunction(()=>document.querySelector('#rank-room #rank-score')?.textContent.includes('100 分'));
   const me=await p.evaluate(()=>Site.user);
   const entry=data.leaders.find(e=>e.userId===me.id);
   // The leaderboard only returns the first 50 players. Personal points survive that cap.
   if(entry||data.leaders.length<50){
    assert.equal(entry?.points,100);
    assert.equal(entry.nickname,me.displayName);
    assert((await p.innerText('#rank-room .rank-leaders')).includes(me.displayName))
   }
  }
  await p.goto(url.href);
  await site('register');
  await p.fill('#site-dialog [name=username]','oj_'+suffix);
  await p.fill('#site-dialog [name=password]',randomBytes(18).toString('hex'));
  await p.fill('#site-dialog [name=nickname]','排位'+suffix);
  await p.click('#site-dialog [type=submit]');
  await p.waitForSelector('#site-nav [data-site=account]');
  await practiceOpen();
  await p.fill('#src',practice);await oj('run');await awaitResult('样例通过');
  await oj('submit');await awaitResult('AC');
  assert.equal(calls.length,0,'practice must never contact the ranked API');
  await p.locator('button.home-link:visible').last().click();
  console.log('PASS Python practice run and AC stayed local');
  const initial=await room(()=>site('ranked'));
  assert(initial.nodes>0,'No live judge nodes');
  assert.deepEqual(initial.wins,[]);assert.equal(initial.jobs.length,0);
  await p.click('#rank-room [data-rank-problem="0"]');
  await oj('py');
  assert.notEqual(await p.inputValue('#src'),practice);
  assert.equal(await p.locator('[data-oj=animate],[data-oj=reference],[data-oj=code-power],#code-power').count(),0);
  const before=calls.length;
  await p.fill('#src',correct);await oj('run');await awaitResult('样例通过');
  assert.equal(calls.length,before,'ranked sample run must stay local');
  await p.fill('#src',wrong);await oj('submit');await awaitResult('WA');
  const first=calls.filter(isRankPost);
  assert.equal(first.length,1);assert.equal(first[0].postDataJSON().source,wrong);
  // Hold the outgoing request until after editing. The actual request and response
  // are forwarded unchanged. This avoids races even on fast judge nodes.
  let unblock;
  const gate=new Promise(resolve=>{unblock=resolve});
  const forward=async route=>{
   if(isRankPost(route.request()))await gate;
   await route.continue()
  };
  const endpoint=new URL('/api/ranked',url).href;
  await p.route(endpoint,forward);
  await p.fill('#src',correct);
  try{
   const [sent]=await Promise.all([p.waitForRequest(isRankPost),oj('submit')]);
   const data=sent.postDataJSON();
   assert.equal(data.source,correct);assert.equal(data.problem,0);assert.equal(data.lang,'py');
   assert.notEqual(data.id,first[0].postDataJSON().id);
   await p.fill('#src',edited)
  }finally{unblock()}
  await awaitResult('AC');
  await p.unroute(endpoint,forward);
  assert.equal(await p.inputValue('#src'),edited);
  assert.equal(calls.filter(isRankPost).length,2);
  await shot('ranked-submission');
  const results=await room(()=>oj('rank-back'));
  await verifyPoints(results);
  console.log('PASS ranked local run, server WA and AC, immutable pending source, +100',results.jobs.map(({worker,state,totalMs})=>({worker,state,totalMs})));
  await shot('ranked-board');
  await p.reload();
  await p.waitForSelector('#site-nav [data-site=account]');
  const count=calls.length;
  await practiceOpen();
  assert.equal(await p.inputValue('#src'),practice);
  assert.equal(calls.length,count);
  await p.locator('button.home-link:visible').last().click();
  await p.setViewportSize({width:390,height:844});
  await verifyPoints(await room(()=>site('ranked')));
  await shot('ranked-phone');
  for(const width of [390,320]){
   await p.setViewportSize({width,height:812});
   const bounds=await p.locator('#rank-room').evaluate(el=>({
    width:el.getBoundingClientRect().width,overflow:el.scrollWidth-el.clientWidth
   }));
   assert(bounds.width<=width&&bounds.overflow<=1,JSON.stringify({width,bounds}))
  }
  assert.deepEqual(errors,[]);
  console.log('PASS practice draft isolation, leaderboard persists across refresh and 320/390px')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
