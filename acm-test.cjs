const pw=require(process.env.PW_MODULE||'playwright'),assert=require('node:assert/strict');
const url=require('node:url').pathToFileURL(require('node:path').resolve('index.html')).href;
(async()=>{
 const b=await pw.chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
 const p=await b.newPage({viewport:{width:1366,height:820}});
 const errs=[];p.on('pageerror',e=>{errs.push(e.message);console.log(e.message)});p.on('request',r=>{if(r.url().startsWith("http"))errs.push(r.url())});p.setDefaultTimeout(5000);
 const hit=s=>p.click('[data-oj="'+s+'"]');
 const txt=s=>p.locator(s).innerText();
 const shot=async name=>{await p.mouse.move(10,10);await p.waitForTimeout(260);await p.screenshot({path:'preview/'+name+'.png'})};
 const submit=async(action,label)=>{
  await hit(action);await p.waitForFunction(()=>document.querySelector('.editor').getAttribute('aria-busy')==='false',null,{timeout:78000});
  const status=await txt('#result-label');console.log(status);assert(status.includes(label),await txt('#result'))
 };
 await p.goto(url);await shot('home');await p.click('[data-act=acm]');await shot('acm-list');
 for(let i=0;i<6;i++){
  await hit('open-'+i);assert((await txt('#remaining')).startsWith(String([10,15,20][i>>1])));
  await hit('animate');await hit('nextframe');await hit('prev');await hit('play');await hit('play');
  await p.locator('#step').focus();await p.keyboard.press('End');assert((await txt('#explain')).includes('标准输出'));
  await hit('restore');await hit('list')
 }
 await hit('time-20');await hit('open-1');assert((await txt('#remaining')).startsWith('20'));
 await p.fill('#src','print(0)');await submit('submit','WA');
 await hit('cpp');await p.fill('#src','int main(){}');await hit('py');assert.equal(await p.inputValue('#src'),'print(0)');
 const source=lang=>p.evaluate(l=>Challenges.program(Challenges.problems[1],l,true),lang);
 await p.fill('#src',await source('py'));await submit('run','样例通过');
 await p.fill('#stdin','4 2\n1 2 5 3\n');await submit('run','标准输出');assert.equal((await txt('#result')).trim(),'8');
 await hit('sample');await submit('submit','AC');
 await hit('animate');for(let i=0;i<4;i++)await hit('nextframe');await p.waitForTimeout(2850);await shot('acm-animation');
 await p.fill('#array-data','9 1 6 9');await p.fill('#extra','2');await hit('update');await p.locator('#step').focus();await p.keyboard.press('End');assert((await txt('#explain')).includes('15'));
 await hit('problem');await hit('cpp');await p.fill('#src',await source('cpp'));await hit('restart');await submit('submit','AC');await p.waitForTimeout(2850);await shot('acm-cpp');
 await hit('list');await hit('open-1');assert.equal(await p.inputValue('#src'),await source('cpp'));
 await hit('reference');assert((await txt('.solution')).includes('main()'));await hit('animate');
 await p.setViewportSize({width:390,height:844});await hit('nextframe');await shot('acm-phone');
 for(const w of [320,390,768,1024,1366]){
  await p.setViewportSize({width:w,height:760});assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'overflow '+w)
 }
 await hit('list');await hit('home');assert.deepEqual(errs,[]);
 console.log('ACM integration OK')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
