// Local diagnostic. No real user data, no external requests, no publishing.
const pw=require(process.env.PW_MODULE||'playwright'), fs=require('node:fs'),assert=require('node:assert/strict');
const path=require('node:path');
(async()=>{
 const browser=await pw.chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
  const errors=[];
  async function page(ctx,profile){
   const p=await ctx.newPage();
   if(profile!==undefined)await p.addInitScript(value=>{globalThis.brainQuestProfile=value},profile);
   p.on('pageerror',e=>errors.push(e.message));
   await p.route('**/*',async route=>{
    const {origin,pathname}=new URL(route.request().url());
    if(origin!=='https://quiz.test'||!/^\/(game|runtime)\/[a-z0-9-]+(?:\.umd)?\.(js|html|css|mp3)$/.test(pathname))return route.abort();
    return route.fulfill({path:path.join(__dirname,pathname)})
   });
   await p.goto('https://quiz.test/game/index.html');
   await p.evaluate(()=>Saves.ready);
   return p
  }
  const a=await browser.newContext(),b=await browser.newContext();
  let alice=await page(a),bob=await page(b),tab=await page(a);
  const set=(p,value)=>p.evaluate(v=>{save('code-0-py',v);save('run-v1',{marker:v})},value);
  const get=p=>p.evaluate(()=>[read('code-0-py',null),read('run-v1',{}).marker||null]);
  await set(alice,'A');assert.deepEqual(await get(bob),[null,null]);
  await set(bob,'B');await set(tab,'A2');
  const persisted=await Promise.all([get(alice),get(bob),get(tab)]);
  console.log('A, B, second tab of A (draft / save)',persisted);
  assert.deepEqual(persisted[1],['B','B']);
  assert.deepEqual(persisted[2],[null,null]);
  assert.equal(await tab.evaluate(()=>Saves.state),'blocked');
  await tab.click('[data-slot="2"]');
  await tab.waitForFunction(()=>Saves.state==='ready'&&Saves.slot===2);
  assert.deepEqual(await get(tab),[null,null]);
  await set(tab,'A2');await tab.reload();await tab.evaluate(()=>Saves.ready);
  assert.deepEqual(await get(tab),['A2','A2']);
  assert.deepEqual(await get(alice),['A','A']);
  await alice.close();
  await tab.click('[data-act="slots"]');await tab.click('[data-slot="1"]');
  await tab.waitForFunction(()=>Saves.state==='ready'&&Saves.slot===1);
  assert.deepEqual(await get(tab),['A','A']);
  const overwritten=persisted[0].some(value=>value!=='A');
  await tab.close();alice=await page(a);
  const profile={toy:'local-demo',toyOpenId:'mock-user-a'};
  const signed=await page(a,profile),other=await page(a,{...profile,toyOpenId:'mock-user-b'});
  assert.deepEqual(await get(signed),[null,null]);
  await set(signed,'account A');await set(other,'account B');
  await signed.reload();await signed.evaluate(()=>Saves.ready);
  assert.deepEqual(await get(signed),['account A','account A']);
  assert.deepEqual(await get(other),['account B','account B']);
  const guest=await page(a,null);
  assert.equal(await guest.evaluate(()=>Saves.state),'temporary');
  await set(guest,'guest');await guest.reload();await guest.evaluate(()=>Saves.ready);
  assert.deepEqual(await get(guest),[null,null]);
  assert.deepEqual(await get(alice),['A','A']);
  await Promise.all([signed.close(),other.close(),guest.close()]);
  console.log('account namespaces, anonymous save and temporary guest OK');
  async function bench(p,lang,n,change=false,id=0){
   const result=await p.evaluate(async({lang,n,change,id})=>{
    const src=Challenges.program(Challenges.problems[id],lang,true)+(change?'\n\n':'');
    const cases=Challenges.cases(id).slice(0,n),now=performance.now();
    const r=await Judge.run(lang,src,cases.map(t=>t.input));
    const norm=s=>s.trim().replace(/\s+/g,' ');
    return {lang,n,ms:Math.round(performance.now()-now),ok:!r.error&&cases.every((t,i)=>norm(t.output)===norm(r.outputs[i])),kind:r.kind,error:r.error?.slice(-450)}
   },{lang,n,change,id});
   console.log(result);assert(result.ok);
  }
  console.log('parallel A / B cold run');
  await Promise.all([bench(alice,'cpp',1),bench(bob,'py',1)]);
  console.log('parallel A / B identical source submit');
  await Promise.all([bench(alice,'cpp',10),bench(bob,'py',10)]);
  console.log('changed cpp submit');await bench(alice,'cpp',10,true);
  console.log('umbrella header task 151 before and after edit, then cached');
  for(const change of [false,true,false])await bench(alice,'cpp',10,change,150);
  console.log('warm Python single case');await bench(bob,'py',1);
  const echo=(p,tag)=>p.evaluate(async name=>{
    const inputs=Array.from({length:10},(_,i)=>name+'-'+i);
    const {outputs}=await Judge.run('py','print(input())',inputs);
    return outputs?.length===10&&outputs.every((s,i)=>s.trim()===inputs[i])
  },tag);
  assert.deepEqual(await Promise.all([echo(alice,'A'),echo(bob,'B')]),[true,true]);
  console.log('two concurrent Python submissions, 20 distinct inputs OK');
  const probe=await bob.evaluate(async()=>{
   const src='import decimal\nprint(decimal.getcontext().prec)\ndecimal.getcontext().prec=17';
   const x=await Judge.run('py',src,['','']),y=await Judge.run('py',src,['']);
   return [x.outputs,y.outputs]
  });
  console.log('decimal precision within submission, then new submission',probe);
  assert.deepEqual(probe[1],['28\n']);
  assert.equal(probe[0][0],'28\n');
  const sharedPrecision=probe[0][1]!=='28\n';
  const clean=await bob.evaluate(async()=>Judge.run('py',`import os, sys, builtins, math
print(hasattr(math,'marker'),hasattr(builtins,'marker'),os.path.exists('marker'), 'marker' in sys.modules)
math.marker = builtins.marker = 1
sys.modules['marker'] = math
open('marker','w').close()`,Array(10).fill('')));
  assert.deepEqual(clean.outputs,Array(10).fill('False False False False\n'));
  const latest=await bob.evaluate(async()=>{
    const first=Judge.run('py','print(1)',['']);
    const second=Judge.run('py','print(2)',['']);
    return [(await first).outputs,(await second).outputs]
  });
  assert.deepEqual(latest,[['1\n'],['2\n']]);assert.deepEqual(errors,[]);
  console.log('concurrent outputs',latest);
  const risks=[overwritten&&'shared checkpoint/draft across tabs',sharedPrecision&&'Python state persists across cases'].filter(Boolean);
  console.log('observed isolation risks',risks);
  assert.deepEqual(risks,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
