// Local-only browser acceptance run. Uses the development mailbox for its own fresh address.
const {chromium}=require(process.env.PW_MODULE || 'playwright');
const path=require('node:path'), fs=require('node:fs/promises');
const {randomBytes}=require('node:crypto'), assert=require('node:assert/strict');
const url=new URL(process.env.SITE_URL || 'http://127.0.0.1:18089');
assert(['127.0.0.1','localhost','[::1]'].includes(url.hostname),'Local tests only');
const mailbox=path.join(__dirname,'.local','mailbox-'+url.port);
const nonce=randomBytes(6).toString('hex'),username='mail_'+nonce,email=username+'@example.com';
const secret=()=>randomBytes(18).toString('base64url');
const password=secret(),replacement=secret();
async function files(){
 try{return (await fs.readdir(mailbox)).filter(f=>/^[\da-f-]+\.json$/i.test(f))}
 catch(e){if(e.code==='ENOENT')return [];throw e}
}
async function codeForTestAddress(before){
 const end=Date.now()+10000;
 while(Date.now()<end){
  for(const file of await files()){
   if(before.has(file))continue;
   let letter;
   try{letter=JSON.parse(await fs.readFile(path.join(mailbox,file),'utf8'))}
   catch{continue}
   if(letter.email===email && /^\d{8}$/.test(String(letter.code)))return String(letter.code)
  }
  await new Promise(resolve=>setTimeout(resolve,100))
 }
 throw Error('Development mailbox did not receive a new code for this test account')
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
  const p=await browser.newPage({viewport:{width:390,height:824}}),errors=[];
  p.setDefaultTimeout(24000);
  p.on('pageerror',e=>errors.push(e.message));
  const click=act=>p.click('[data-site="'+act+'"]:visible');
  const fill=(name,value)=>p.fill('#site-dialog [name="'+name+'"]',value);
  const submit=()=>p.click('#site-dialog [type=submit]');
  const waitProfile=()=>p.waitForSelector('#site-nav [data-site=account]');
  async function requestCode(){
   const before=new Set(await files());
   await submit();
   await p.waitForSelector('#site-dialog [name=code]');
   assert((await p.innerText('#site-dialog')).includes('未发送邮件'));
   await fill('code',await codeForTestAddress(before))
  }
  await p.goto(url.href);
  await click('register');await fill('username',username);await fill('nickname','邮箱验证');
  await fill('password',password);await submit();await waitProfile();
  await click('account');await click('email');
  await fill('email',email);await fill('password',password);
  await requestCode();await submit();
  await p.waitForSelector('[data-form=profile]');
  await click('email');await p.waitForSelector('[data-form=email-start]');
  assert((await p.innerText('.site-mail')).includes(email));
  console.log('PASS email bound to new account through local mailbox');
  await click('profile');await click('logout');
  await click('login');await click('forgot');await fill('email',email);
  await requestCode();await fill('password',replacement);await submit();
  await p.waitForSelector('[data-form=login]');
  await fill('username',username);await fill('password',replacement);await submit();
  await waitProfile();
  assert.equal(await p.evaluate(()=>Site.user.username),username);
  assert.deepEqual(errors,[]);
  console.log('PASS password reset and login with the new password')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
