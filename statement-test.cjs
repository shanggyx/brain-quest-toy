const pw=require(process.env.PW_MODULE||'playwright'),assert=require('node:assert/strict');
const url=require('node:url').pathToFileURL(require('node:path').resolve('index.html')).href;
(async()=>{
 const b=await pw.chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
  const p=await b.newPage({viewport:{width:1440,height:960}});
  const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
  p.setDefaultTimeout(5000);
  const hit=k=>p.click('[data-oj="'+k+'"]');
  await p.goto(url);await p.click('[data-act=acm]');await p.fill('#search-q','016');await hit('open-15');
  const article=p.locator('.statement');
  await article.waitFor();await p.mouse.move(0,0);
  const shot=async key=>p.locator('.paper:not(.editor)').screenshot({path:'preview/'+key+'.png'});
  await shot('markdown');await p.screenshot({path:'preview/markdown-desk.png'});
  await p.locator('.statement-hint summary').click();assert(await p.locator('.statement-hint p').isVisible());
  await hit('reference');assert(await p.locator('.solution').isVisible());
  await hit('problem');assert.equal(await article.locator('li').count(),2);
  const stats=await p.evaluate(()=>{
   const el=document.createElement('div');el.id='reading';el.style.cssText='width:285px;position:absolute;left:0;top:0';
   document.querySelector('.desk').append(el);
   let count=0;
   for(const q of Challenges.problems){
    const ex=Challenges.sample(q,q.example,q.param);
    el.innerHTML=Statement.render(q,ex);
    const text=el.textContent,items=[...el.querySelectorAll('li')],code=[...el.querySelectorAll('pre code')];
    const check=(ok,test)=>{if(!ok)throw Error(q.name+' '+test+' '+text.slice(0,230))};
    check(!/undefined|NaN|\*\*|`/.test(text),'unparsed Markdown');
    check(items.length===q.constraints.length&&items.every((li,i)=>li.querySelector('code')?.textContent===q.constraints[i]),'constraints');
    check(items.every((li,i)=>!i||li.offsetTop>items[i-1].offsetTop),'rows');
    check(code.length===2&&code[0].textContent.trim()===ex.input.trim()&&code[1].textContent.trim()===ex.output.trim(),'example');
    check(el.scrollWidth<=el.clientWidth,'overflow');
    check(!el.querySelector('script,iframe,img,a,style,object'),'unexpected external content');
    count++
   }
   el.remove();return count
  });
  assert.equal(stats,360);
  for(const width of [320,390,768,1024,1366]){
   await p.setViewportSize({width,height:800});
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.querySelector('#reading').scrollWidth<=document.querySelector('#reading').clientWidth),'overflow '+width);
   if(width===390)await shot('markdown-phone')
  }
  assert.deepEqual(errors,[]);console.log('360 statements OK')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
