const assert=require('node:assert/strict'),pw=require(process.env.PW_MODULE||'playwright');
const rand=()=>require('node:crypto').randomBytes(8).toString('hex');
(async()=>{
 const b=await pw.chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
  const credentials={username:'cf_'+rand(),password:rand()};
  const client=async register=>{
   const p=await b.newPage();p.setDefaultTimeout(15000);
   await p.goto('http://127.0.0.1:18089');await p.waitForSelector('#site-nav');
   await p.evaluate(({register,credentials})=>register?
    Site.register({...credentials,nickname:'同步测试',avatar:'cat',syncEnabled:true}):Site.login(credentials),{register,credentials});
   await p.waitForSelector('[data-site=account]');
   await p.waitForFunction(()=>Site.status==='已同步'||Site.status==='已从云端恢复');
   return p
  };
  const a=await client(true),b2=await client(false);
  const update=(p,n)=>p.evaluate(async n=>{save('code-0-py','print('+n+')');return Cloud.flush(false)},n);
  assert(await update(a,41));
  assert.equal(await update(b2,42),false);
  assert((await b2.evaluate(()=>Site.status)).includes('冲突'));
  assert.equal(await b2.evaluate(()=>read('code-0-py')),'print(42)');
  await b2.evaluate(()=>{void Site.syncNow()});await Promise.all([b2.waitForEvent('framenavigated',frame=>frame===b2.mainFrame()),b2.click('#cloud-conflict button[value=remote]')]);
  await b2.waitForFunction(()=>document.querySelector('[data-site=account]')&&read('code-0-py')==='print(41)');
  assert(await update(b2,43));
  assert.equal(await update(a,44),false);
  await a.evaluate(()=>{void Site.syncNow()});await a.click('#cloud-conflict button[value=local]');
  await a.waitForFunction(()=>Site.status==='已同步');
  assert.equal(await a.evaluate(async()=>(await Site.api('/api/saves/1')).data['code-0-py']),'print(44)');
  await a.click('[data-act=slots]');await a.click('[data-slot="2"]');
  await a.waitForFunction(()=>document.querySelector('[data-site=account]')&&Saves.slot===2);
  assert.equal(await a.evaluate(()=>read('code-0-py',null)),null);
  assert(await update(a,45));
  await a.click('[data-act=slots]');await a.click('[data-slot="1"]');
  await a.waitForFunction(()=>document.querySelector('[data-site=account]')&&Saves.slot===1);
  assert.equal(await a.evaluate(()=>read('code-0-py')),'print(44)');
  console.log('PASS real two-browser conflict, keep-remote & keep-local, switch slot and back');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
