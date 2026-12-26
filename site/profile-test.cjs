// Real browser test for the isolated local test site. No production data.
const {chromium}=require(process.env.PW_MODULE || 'playwright');
const {randomBytes}=require('node:crypto');
const assert=require('node:assert/strict');
const path=require('node:path');
const url=new URL(process.env.SITE_URL||'http://127.0.0.1:18089');
assert(['localhost','127.0.0.1','[::1]'].includes(url.hostname)&&url.port==='18089','Use the local test site');
assert(process.env.ADMIN_PASSWORD,'Set ADMIN_PASSWORD to run moderation acceptance');
const suffix=randomBytes(5).toString('hex'),username='avatar_'+suffix,nickname='小猫'+suffix;
const password=randomBytes(16).toString('hex');
const errors=[];
const click=(p,k)=>p.locator('[data-site="'+k+'"]:visible').last().click();
const fill=(p,k,v)=>p.fill('#site-dialog [name="'+k+'"]',v);
const submit=p=>p.click('#site-dialog [type=submit]:visible');
const shot=(p,name)=>p.screenshot({path:path.join(__dirname,process.env.QUEST_SCREENSHOTS||'test-results',name+'.png')});
async function visit(b,width){
 const p=await b.newPage({viewport:{width,height:820}});
 p.setDefaultTimeout(22000);
 p.on('pageerror',err=>errors.push(err.message));
 await p.goto(url.href);
 await p.waitForSelector('#site-nav [data-site=login]');
 assert(await p.evaluate(()=>document.getElementById('site-nav').scrollWidth<=innerWidth));
 return p
}
async function eye(p){
 const field=p.locator('#site-password');
 const original=await field.inputValue();
 for(const [label,type] of [['显示密码','text'],['隐藏密码','password']]){
  await p.getByRole('button',{name:label,exact:true}).click();
  assert.equal(await field.getAttribute('type'),type);
  assert.equal(await field.inputValue(),original)
 }
}
async function review(admin,id,approve){
 await click(admin,'admin');
 await click(admin,'reviews');
 await fill(admin,'q',username);
 await admin.click('[data-form=review-search] [type=submit]');
 const row=admin.locator('[data-form="review"][data-id="'+id+'"]');
 await row.waitFor();
 await row.locator('[name=nicknameApproved]').selectOption(approve?'yes':'no');
 if(approve){
  await row.locator('[name=avatarApproved]').selectOption('yes');
  assert(await row.locator('img').evaluate(async img=>{await img.decode();return img.naturalWidth>0}));
  await shot(admin,'profile-review')
 }else await row.locator('[name=reason]').fill('请更换昵称');
 await row.locator('[type=submit]').click();
 await row.waitFor({state:'detached'});
 await click(admin,'close')
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
  const p=await visit(b,320);
  await click(p,'ranked');
  await p.waitForSelector('[data-form=login]');
  await fill(p,'password',password);await eye(p);
  await click(p,'register');await fill(p,'username',username);
  await fill(p,'password',password);await eye(p);await fill(p,'nickname',nickname);
  await submit(p);await p.waitForSelector('#site-nav [data-site=account]');
  const user=await p.evaluate(()=>Site.user);
  assert.equal(user.nicknameStatus,'PENDING');
  assert.notEqual(user.displayName,nickname);
  await click(p,'account');await click(p,'email');await eye(p);
  await click(p,'profile');await click(p,'avatar');
  const picture=await p.evaluate(()=>{
   const c=document.createElement('canvas');c.width=160;c.height=126;
   const g=c.getContext('2d');g.fillStyle='#152461';g.fillRect(0,0,160,126);
   g.fillStyle='#ffe155';g.fillRect(36,20,16,50);g.fillRect(106,20,16,50);g.fillRect(43,85,71,10);
   return c.toDataURL().split(',')[1]
  });
  await p.setInputFiles('[name=upload]',{name:'avatar.png',mimeType:'image/png',buffer:Buffer.from(picture,'base64')});
  await p.waitForSelector('#site-preview canvas');
  await shot(p,'profile-preview');await submit(p);
  await p.waitForFunction(()=>window.Site?.user?.avatarStatus==='PENDING');
  assert.equal(await p.evaluate(()=>Site.user.avatarUrl),null);
  const admin=await visit(b,1024);
  const png='/api/avatar/'+user.id;
  assert.equal((await admin.request.get(new URL(png,url).href)).status(),404);
  console.log('PASS eye controls, compact ranked entry, pending image stays private');
  await click(admin,'login');await fill(admin,'username','admin');
  await fill(admin,'password',process.env.ADMIN_PASSWORD);await submit(admin);
  await admin.waitForSelector('#site-nav [data-site=admin]');
  await review(admin,user.id,true);
  await p.reload();await p.waitForSelector('#site-nav img.site-avatar');
  assert.equal(await p.evaluate(()=>Site.user.displayName),nickname);
  assert.equal((await admin.request.get(new URL(png,url).href)).status(),200);
  await click(p,'account');await fill(p,'nickname','新'+nickname);await submit(p);
  await p.waitForFunction(()=>window.Site?.user?.nicknameStatus==='PENDING');
  assert.equal(await p.evaluate(()=>Site.user.displayName),nickname);
  await review(admin,user.id,false);
  await p.reload();await p.waitForSelector('#site-nav [data-site=account]');
  assert.equal(await p.evaluate(()=>Site.user.nicknameStatus),'REJECTED');
  assert.equal(await p.evaluate(()=>Site.user.displayName),nickname);
  await click(p,'account');
  assert.match(await p.innerText('#site-content'),/请更换昵称/);
  await click(p,'avatar');await click(p,'remove-avatar');await click(p,'confirm-avatar');
  await p.waitForFunction(()=>window.Site?.user?.avatarStatus==='NONE');
  assert.equal((await admin.request.get(new URL(png,url).href)).status(),404);
  // No real personal data. Refused images are screened again even after the
  // first queued copy has been removed.
  const upload=async image=>p.evaluate(async image=>{
   try{await Site.api('/api/profile/avatar',{method:'POST',body:{image}});return 200}catch(e){return e.status}
  },image);
  assert.equal(await upload('data:image/png;base64,QUJD'),400);
  const denied=await p.evaluate(()=>{
   const c=document.createElement('canvas');c.width=c.height=128;
   const g=c.getContext('2d');g.fillStyle='#da7134';g.fillRect(0,0,128,128);
   g.fillStyle='#222';g.fillText(crypto.randomUUID().slice(0,16),6,55);
   return c.toDataURL()
  });
  assert.equal(await upload(denied),200);
  await admin.evaluate(async uid=>{
   const api='/api/admin/reviews';
   const row=(await Site.api(api)).reviews.find(x=>x.userId===uid);
   await Site.api(api+'/'+uid,{method:'PATCH',body:{version:row.version,avatarApproved:false,reason:'测试驳回'}})
  },user.id);
  assert.equal(await upload(denied),400);
  assert.equal((await admin.request.get(new URL(png,url).href)).status(),404);
  const invalid=await p.evaluate(async()=>{
   try{await Site.api('/api/me',{method:'PATCH',body:{nickname:'官 方 客 服',avatar:'cat',syncEnabled:false}});return 200}catch(e){return e.status}
  });
  assert.equal(invalid,400);
  console.log('PASS rejected image match, malformed PNG and disguised reserved name');
  assert.deepEqual(errors,[]);
  console.log('PASS approve profile, reject update, retain approved name, reset avatar')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
