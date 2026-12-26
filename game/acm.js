// ACM workspace, local progress and trace playback.
const Arena=(()=>{
 const {problems,program,cases,sample}=Challenges;
 const durations=[10,15,20];
 let editor,ranked=false;
 let showTags=read('acm-show-tags',false)===true;
 let referenceLang=read('acm-reference-lang',null);
 let id,p,lang=read('acm-lang','py'),interval,playback,until,minutes,tab,trace,frame,arr,arg,job=0,busy=false,serial=0,selected=0,tasks=[],detachLayout;
 if(!['py','cpp'].includes(lang))lang='py';
 const el=selector=>document.querySelector(selector);
 let demo=0;
 const draftKey=()=>ranked?'ranked-code-'+id+'-'+lang:'code-'+(p.src?'q-'+p.src:id)+'-'+lang;
 const action=(act,title,cls='')=>`<button type="button" class="${cls}" data-oj="${act}">${title}</button>`;
 const esc=escapeHTML;
 const tagList=q=>'<span class="problem-tags">'+q.tags.map(t=>'<span class="problem-tag">'+esc(t)+'</span>').join('')+'</span>';
 function dispose(){
  detachLayout?.();detachLayout=null;editor=null;tasks=[];selected=0;serial=0;
  clearInterval(interval);clearInterval(playback);job++;busy=false;Judge.release()
 }
 const filter={level:-1,category:'',tag:'',query:'',page:0,order:'default',unseen:false};
 const number=i=>i<6?'ABCDEF'[i]:String(i+1).padStart(3,'0');
 const categories=['字符串','哈希','树','思维','序列','动态规划','图与搜索','数据结构'];
 function rankedOpen(i){
  if(!window.Ranked||!window.Site?.user||phase!=='home'||!Number.isInteger(i)||i<0||i>=6)return;
  ranked=true;run=null;timer=null;app.classList.add('oj');open(i)
 }
 function lobby(){
  ranked=false;
  Music.scene(3);
  dispose();phase='arena';run=null;timer=null;$('.burst')?.remove();
  app.classList.add('oj');
  const wins=Challenges.wins(read('acm-pass',[]));
  const tags=[...new Set(problems.flatMap(q=>q.tags))].filter(x=>!categories.includes(x)).sort((a,b)=>a.localeCompare(b,'zh'));
  const option=(x,label=x)=>`<option value="${x}">${label}</option>`;
  app.innerHTML=`<section class="catalog panel">
   <div class="oj-line">${action('home','← 首页','oj-btn')}${Music.button()}<strong>${wins.size} / ${problems.length} 已通过</strong></div>
   <div class="oj-heading">${I('code',48)}<div><h2>ACM 编程挑战</h2><span>完整程序 · 标准输入输出 · 本地评测</span></div></div>
   <div class="oj-line setup"><b>每题限时</b><div class="switch">${[0,...durations].map(n=>action('time-'+n,n?n+' 分钟':'按难度',!minutes&&!n||minutes===n?'selected':'')).join('')}</div></div>
   <div class="filter-row tiers">${[-1,0,1,2].map(l=>`<button data-level="${l}">${l<0?'全部':levels[l].name} <b>${problems.filter(q=>l<0||q.level===l).length}</b></button>`).join('')}</div>
   <div class="filter-row subjects">${['',...categories].map(c=>`<button data-kind="${c}">${c||'全部专题'}</button>`).join('')}</div>
   <div class="library-controls">
   <input type="search" id="search-q" aria-label="搜索题目" placeholder="题名、编号、算法或估分">
   <select id="tag-q" aria-label="算法标签">${option('','全部标签')+tags.map(t=>option(t)).join('')}</select>
   <select id="order-q" aria-label="排序">${option('default','默认顺序')+option('asc','估分从低到高')+option('desc','估分从高到低')}</select>
   <label><input type="checkbox" id="unseen-q"> 未通过</label></div>
   <div class="oj-line stats"><span id="total-q"></span>
    <span class="catalog-actions"><label class="tag-toggle"><input id="show-tags-q" type="checkbox" role="switch">显示标签</label>
    <button class="linklike" id="random-q">随机一题 ↗</button></span></div>
   <div class="problem-list"></div>
   <div class="oj-line pager"><button id="back-q" class="oj-btn">上一页</button><b id="page-q"></b><button id="next-q" class="oj-btn">下一页</button></div>
   <p class="fine">Rating 为站内估分。选题后计时，超时仍可练习。仅运行自己信任的代码。</p></section>`;
  const list=el('.problem-list'),pageSize=10;
  function refresh(reset=true){
   if(reset)filter.page=0;
   const ids=problems.map((_,i)=>i).filter(i=>{
    const q=problems[i];
    return (filter.level<0||q.level===filter.level)&&(!filter.category||q.tags.includes(filter.category))&&
     (!filter.tag||q.tags.includes(filter.tag))&&(!filter.unseen||!wins.has(Challenges.key(i)))&&
     (number(i)+' '+q.name+' '+(q.platform||'')+' '+(q.src||'')+' '+q.tag+' '+q.rating+' '+(['string','hash','tree','math','array'][categories.indexOf(q.tags[0])]||'')).toLowerCase().includes(filter.query.trim().toLowerCase())
   });
   if(filter.order!=='default')ids.sort((a,b)=>(problems[a].rating-problems[b].rating)*(filter.order==='asc'?1:-1));
   const pages=Math.max(1,Math.ceil(ids.length/pageSize));
   filter.page=Math.min(filter.page,pages-1);
   const first=filter.page*pageSize;
   list.innerHTML=ids.slice(first,first+pageSize).map(i=>{
    const q=problems[i];
    return `<button data-oj="open-${i}" class="quest">
    <span class="qid">${number(i)}</span><div class="quest-title"><strong>${esc(q.name)}</strong>${showTags?tagList(q):''}</div>
    <span class="quest-end"><span class="difficulty lv${q.level}">${levels[q.level].name} ${q.rating}</span><small>${minutes||durations[q.level]} 分钟 ${wins.has(Challenges.key(i))?'✓':'›'}</small></span></button>`
   }).join('')||'<div class="no-q">这个组合暂无题目。<button id="clear-q" class="linklike">清空筛选</button></div>';
   if(!ids.length)el('#clear-q').onclick=()=>{Object.assign(filter,{level:-1,category:'',tag:'',query:'',page:0,unseen:false});lobby()};
   el('#total-q').textContent='共 '+ids.length+' 题 · 已通过 '+ids.filter(i=>wins.has(Challenges.key(i))).length;
   el('#random-q').disabled=!ids.length;
   el('#random-q').onclick=()=>open(ids[Math.floor(Math.random()*ids.length)]);
   el('#page-q').textContent=(filter.page+1)+' / '+pages;
   el('#next-q').disabled=filter.page+1>=pages;el('#back-q').disabled=!filter.page;
   for(const b of document.querySelectorAll('[data-level]'))b.setAttribute('aria-pressed',+b.dataset.level===filter.level);
   for(const b of document.querySelectorAll('[data-kind]'))b.setAttribute('aria-pressed',b.dataset.kind===filter.category)
  }
  for(const b of document.querySelectorAll('[data-level]'))b.onclick=()=>{filter.level=+b.dataset.level;refresh()};
  for(const b of document.querySelectorAll('[data-kind]'))b.onclick=()=>{filter.category=b.dataset.kind;filter.tag=el('#tag-q').value='';refresh()};
  for(const [id,key,prop] of [['search','query','value'],['tag','tag','value'],['order','order','value'],['unseen','unseen','checked']]){
   const field=el('#'+id+'-q');field[prop]=filter[key];field.oninput=()=>{filter[key]=field[prop];refresh()}
  }
  const toggle=el('#show-tags-q');
  toggle.checked=showTags;
  toggle.onchange=()=>{showTags=toggle.checked;save('acm-show-tags',showTags);refresh(false)};
  for(const [key,delta] of [['next',1],['back',-1]])el('#'+key+'-q').onclick=()=>{
   filter.page+=delta;refresh(false);el('.tiers').scrollIntoView({block:'start'})
  };
  refresh(false);window.scrollTo(0,0)
 }
 let mission=null;
 function snapshot(pausedFor){
  const src=el('#src');
  const submissions=mission.retries??tasks.filter(t=>t.submit&&!t.done).map(t=>({src:t.src,lang:t.lang}));
  return {id,source:p.src,lang,submissions,used:mission.used,done:mission.done,reason:mission.reason,pending:mission.pending,success:mission.success,hits:mission.hits,
   left:Math.max(0,until-Date.now()+pausedFor),drafts:{...mission.drafts,[lang]:src.value},
   stdin:el('#stdin').value,caret:[src.selectionStart,src.selectionEnd,src.selectionDirection],
   scroll:[src.scrollTop,src.scrollLeft,el('#reading').scrollTop],
   selfTest:tasks.some(t=>t.id===selected&&!t.submit),
   output:busy?null:[el('#result-label').textContent,el('#result').textContent.slice(0,8000),el('#result-label').className]}
 }
 function challenge(level,saved=null){
  mission={used:false,done:false,pending:false,drafts:{},hits:0,success:false};
  timer=null;$('.burst')?.remove();app.classList.add('oj');
  const bySource=saved?.source?problems.findIndex(q=>q.src===saved.source):-1;
  const problem=saved?(bySource>=0?bySource:saved.id):CodeStage.choose(level);
  mission.legacy=!!saved&&!saved.source&&saved.id>=Challenges.firstNew;
  run.codeIds??=[];
  if(!run.codeIds.includes(problem))run.codeIds.push(problem);
  if(!saved){open(problem);Timing.start();clock();return}
  lang=saved.lang;
  mission.drafts=saved.drafts;
  open(problem,true);
  mission.used=saved.used;mission.hits=saved.hits;
  until=Date.now()+saved.left;
  if(mission.used){drawPower();showAid()}
  if(saved.stdin!=null)el('#stdin').value=saved.stdin;
  const src=el('#src');
  src.setSelectionRange(...saved.caret);
  [src.scrollTop,src.scrollLeft,el('#reading').scrollTop]=saved.scroll;
  syncScroll();
  Timing.paint();
  if(saved.done)return seal(saved.success,saved.hits,saved.reason);
  if(saved.pending&&(!saved.left||Timing.reason())){
   // An on-time submission can be retried, with the exact same source only.
   mission.pending=mission.retry=true;
   mission.retries=saved.submissions?.length?saved.submissions:[{lang:saved.lang,src:saved.drafts[saved.lang]}];
   controls();
   el('[data-oj=submit]').disabled=false;
   el('[data-oj=submit]').textContent='重新提交';
   result('判题中断','时间已到，仍可重新提交当时的代码。')
  }else if(saved.pending&&saved.submissions?.length){
   for(const task of saved.submissions)enqueue(true,task)
  }else if(!saved.selfTest&&saved.output&&/^(AC|WA|CE|RE|TLE|MLE|OLE|ERR)(?: · |$)/.test(saved.output[0]))verdict(saved.output[0].split(' ')[0]);
  else if(saved.output)result(...saved.output);
  else result('运行中断','代码已恢复，请重新运行或提交。');
  Timing.start();clock()
 }
 function leave(){
  dispose();mission=null;ranked=false;app.classList.remove('oj')
 }
 function resume(elapsed){if(mission&&!mission.done)until+=elapsed}
 function drawPower(){
  el('#code-power').innerHTML=CodeStage.banner(mission);
  const b=el('[data-oj=code-power]');if(b)b.disabled=busy&&!mission.done
 }
 function usePower(){
  if(!mission||mission.done||mission.used||busy||paused)return;
  if(Date.now()>=until||Timing.reason()){clock();return}
  mission.used=true;
  if(hero==='maodie'){until+=180000;Timing.bonus(180000);clock()}
  drawPower();
  if(hero==='sage'||hero==='ember')showAid();
  el('#code-power').animate([{transform:'translateY(2px)'},{transform:'translateY(-4px)'},{transform:'none'}],{duration:300})
 }
 function showAid(){
  const box=el('#code-aid');
  box.innerHTML=CodeStage.tips(p,lang);
  if(box.innerHTML)el('#reading').scrollTop=0
 }
 function seal(success,hits,reason=''){
  if(modal.open&&el('#confirm-code-skip'))modal.close();
  Timing.stop();Timing.paint();mission.reason=reason;
  mission.done=true;mission.success=success;mission.hits=hits;mission.pending=false;
  clearInterval(interval);
  if(!success&&busy){job++;Judge.release();tasks=[];busy=false;el('#task-list').hidden=true}
  controls();
  el('#remaining').classList.toggle('due',!success);
  el('#remaining').textContent=success?'已通关':'时间到';
  if(success){
   if(hits===10)saveWin();
   verdict(hits===10?'AC':'WA');
   confetti(24)
  }else result(reason||'限时挑战结束','未在时限内通过本关。','bad');
  drawPower();window.scrollTo(0,0);Checkpoint.write()
 }
 function advance(){
  if(!mission?.done||paused)return;
  const {hits,success,reason}=mission;leave();codeResult(p,hits,success,reason)
 }
 function soloQuestion(){return run.route.length===1&&Rules.part(3).count===1}
 function skipLocked(){
  return busy||!!(mission&&(mission.done||mission.pending||mission.retry||paused||run.hp<2||run.codeSkipped))
 }
 function skipButton(){
  const label=!mission?'换一道同难度题':run.codeSkipped?'本局已跳过':run.hp<2?'仅剩 1 心，无法跳过':soloQuestion()?'跳过换题 · −1 ♥':'跳过 · −1 ♥';
  return '<button type="button" class="skip-code" data-oj="skip"'+(skipLocked()?' disabled':'')+'>'+label+'</button>'
 }
 function requestSkip(){
  if(skipLocked()||modal.open)return;
  if(!mission){
   const options=problems.flatMap((q,i)=>q.level===p.level&&i!==id?[i]:[]);
   if(options.length)open(pick(options));
   return
  }
  if(Date.now()>=until||Timing.reason())return clock();
  const replace=soloQuestion();
  const next=replace?'整局只有这一题，将换一道同难度题，沿用剩余时间和技能状态。'
   :run.index+1<Rules.part(3).count?'跳过后进入下一道编程题。'
   :run.step+1<run.route.length?'跳过后进入下一关。':'跳过后直接结算本局。';
  show('跳过这道题？','<p>消耗 1 颗心（'+run.hp+' → '+(run.hp-1)+'），清空连击。本题不得分、不计通过，放弃本题的闯关草稿。</p>'+
   '<p>'+next+'每局只能跳过一次，确认期间继续计时。</p><button type="button" class="small" id="confirm-code-skip">确认跳过 · −1 ♥</button>','继续作答');
  const current=mission;
  el('#confirm-code-skip').onclick=()=>{
   if(!modal.open||current!==mission||skipLocked())return;
   modal.close();
   if(Date.now()>=until||Timing.reason())return clock();
   run.hp--;run.streak=0;run.codeSkipped=p.name;run.total++;
   noteCode(p,'已跳过');
   if(replace){
    const nextId=CodeStage.choose(level);
    run.codeIds.push(nextId);
    mission.drafts={};mission.legacy=false;
    open(nextId,true);
    if(mission.used)showAid();
    clock()
   }else{
    Timing.stop();leave();nextCode()
   }
   Checkpoint.write()
  }
 }
 function saveWin(){
  const wins=new Set(read('acm-pass',[]));if(!mission?.legacy){wins.add(Challenges.key(id));save('acm-pass',[...wins])}return Challenges.wins([...wins]).size
 }
 function clock(){
  if(ranked)return;
  if(mission&&(paused||mission.done))return;
  const reason=mission?Timing.reason():'';
  if(mission)Timing.paint();
  if(mission&&(Date.now()>=until||reason)){
   if(mission.pending)el('#remaining').textContent=mission.retry?'待重试':'判题中';
   else seal(false,mission.hits,reason);
   return
  }
  const seconds=Math.ceil((until-Date.now())/1000);
  el('#remaining').textContent=seconds<=0?'超时练习':String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');
  el('#remaining').classList.toggle('due',seconds<=60)
 }
 function restart(){
  until=Date.now()+(mission?Rules.seconds(3,run.index)*1000:(minutes||durations[p.level])*60000);if(!mission)clock()
 }
 function open(i,restoring=false){
  Music.scene(3);
  dispose();id=i;demo=0;p=mission?.legacy?Practice.legacy(id-Challenges.firstNew):problems[id];phase='acm';tab='problem';
  arr=p.example.slice();arg=p.param;frame=0;
  app.innerHTML=`<section class="desk${mission?' trial':''}">
  <div class="oj-line oj-top"><div class="oj-flex">${homeButton('oj-btn')}${mission?`<button class="oj-btn" data-act="pause">Ⅱ 暂停</button><b class="run-step">第 ${run.step+1} / ${run.route.length} 关</b>`:ranked?action('rank-back','‹ 排位','oj-btn'):action('list','‹ 题单','oj-btn')}<strong>${number(id)}. ${p.name}</strong></div>
  ${mission?Timing.strip():''}<div class="oj-flex">${mission?`<span class="run-hp">${I('heart',19)} ${run.hp}　${I('coin',19)} ${run.score}</span>`:''}${Music.button()}<b id="remaining">${ranked?'排位赛':''}</b>${mission||ranked?'':action('restart','重新计时','oj-btn')}</div></div>
  ${mission?'<div id="code-power" class="oj-flex"></div>':''}
  <div class="columns">
   <section class="paper"><nav class="oj-tabs">${ranked?'<strong>ACM 排位 · '+levels[p.level].name+'</strong><span>服务端复判</span>':mission?'<strong>ACM 编程 · '+levels[level].name+' · '+(run.index+1)+' / '+Rules.part(3).count+' 题</strong><span>独立作答</span>':action('problem','题目','selected')+action('animate','动画题解')+action('reference','参考代码')}</nav><div id="reading"></div></section>
   <div class="split split-columns" role="separator" tabindex="0" aria-label="题面与编辑器宽度" aria-orientation="vertical"></div>
   <section class="paper editor"><div class="oj-line editor-bar">
   <div class="switch">${action('py','Python 3')}${action('cpp','C++')}</div>
   ${action('reset','恢复模板','oj-btn')}</div>
   <div class="source"><div id="nums" aria-hidden="true"></div><div class="code-area"><pre id="paint" aria-hidden="true"></pre><textarea id="src" wrap="off" maxlength="50000" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" aria-label="完整程序"></textarea></div></div>
   <div role="separator" class="split split-console" tabindex="0" aria-label="调试面板高度" aria-orientation="horizontal"></div>
   <div class="oj-line commands"><small id="saved">草稿保存在本机</small><div class="oj-flex">${action('stop','停止','oj-btn')}${action('run','▷ 运行','oj-btn')}${action('submit',ranked?'提交复判':'提交判题','oj-btn send')}</div></div>
   <div class="io-grid"><div><div class="oj-line"><b>标准输入</b>${action('sample','还原样例','linklike')}</div>
   <textarea aria-label="自测输入" id="stdin" spellcheck="false" maxlength="1200000"></textarea></div>
   <div role="separator" class="split split-io" tabindex="0" aria-label="输入和结果面板比例" aria-orientation="vertical"></div>
   <div class="output-pane"><div class="oj-line"><b id="result-label">运行结果</b><select id="task-list" aria-label="查看运行或提交任务" hidden></select></div><pre id="result" aria-live="polite">运行使用左侧输入，提交会检查全部 10 组数据。</pre></div></div>
   <div class="fine"><button type="button" class="linklike" popovertarget="editor-keys">快捷键</button>　Ctrl + ' 运行 · Ctrl + Shift + Enter 提交 · 每个用例 ${Judge.caseMs/1000} 秒 · ${Judge.memoryFor(p)} MiB</div>
   <div id="editor-keys" popover aria-label="编辑器快捷键">
    <div class="oj-line"><strong>编辑器快捷键</strong>${homeButton('oj-btn')}<button type="button" class="oj-btn" popovertarget="editor-keys" popovertargetaction="hide">关闭</button></div>
    <dl>
     <dt>Ctrl + D</dt><dd>选中当前词，再按追加下一处。输入、删除或粘贴会同步修改。</dd>
     <dt>Esc</dt><dd>退出多选或关闭补全列表</dd>
     <dt>Alt + ↑ / ↓<br>Ctrl + Shift + ↑ / ↓</dt><dd>上移或下移当前行、选中的多行</dd>
     <dt>Alt + Shift + ↑ / ↓</dt><dd>向上或向下复制当前行、选中的多行</dd>
     <dt>Ctrl + /</dt><dd>注释或取消注释当前行、选中的多行</dd>
     <dt>Ctrl + X</dt><dd>剪切选区，无选区时剪切整行</dd>
     <dt>Ctrl + C → Ctrl + V</dt><dd>没有选区时复制整行，粘贴到下一行</dd>
     <dt>Backspace / Delete</dt><dd>在对齐的行首缩进处，一次向前或向后删除 4 个空格</dd>
     <dt>Tab / Shift + Tab</dt><dd>增加或减少缩进。有候选时用 ↑↓ 选择，Tab 补全。</dd>
     <dt>Home / Shift + Home</dt><dd>定位或选到本行首个非空白字符</dd>
     <dt>Ctrl + Enter</dt><dd>在当前行下方插入新行并自动缩进</dd>
     <dt>Ctrl + '</dt><dd>用自测输入运行程序</dd>
     <dt>Ctrl + Shift + Enter</dt><dd>提交全部测试用例</dd>
    </dl>
   </div>
   </section>
  </div></section>`;
  if(mission)drawPower();
  el('#stdin').value=sample(p,arr,arg).input;
  el('#src').oninput=saveSource;el('#src').onscroll=syncScroll;
  editor=CodeEditor.attach(el('#src'),el('#paint'),()=>lang);
  el('.editor').onkeydown=e=>{
   if(e.isComposing||e.keyCode===229||e.altKey||!(e.ctrlKey||e.metaKey)||!e.target.matches('#src,#stdin'))return;
   const submit=e.shiftKey&&e.key==='Enter';
   if(submit||!e.shiftKey&&(e.key==="'"||e.code==='Quote')){
    e.preventDefault();if(!e.repeat)judge(submit)
   }
  };
  detachLayout=DeskLayout.attach(el('.desk'));
  el('#task-list').onchange=e=>{selected=+e.target.value;displayTasks()};
  el('#stdin').oninput=()=>{if(!tasks.length)result('运行结果','输入已更改，请重新运行。')};
  switchLang(lang);renderTab();controls();if(!ranked){if(!restoring)restart();interval=setInterval(clock,250)}window.scrollTo(0,0)
 }
 function syncScroll(){
  const t=el('#src'),pre=el('#paint');
  el('#nums').scrollTop=pre.scrollTop=t.scrollTop;pre.scrollLeft=t.scrollLeft
 }
 function lines(){
  const t=el('#src');
  editor.render();
  el('#nums').textContent=Array.from({length:t.value.split('\n').length},(_,i)=>i+1).join('\n');
  syncScroll()
 }
 function saveSource(){
  const value=el('#src').value;
  if(mission)mission.drafts[lang]=value;else save(draftKey(),value);
  lines();
  el('#saved').textContent=mission?'本局草稿':read(draftKey(),null)===value?'草稿已保存':'仅本次有效';
  if(!tasks.length)result('运行结果','代码已修改，请重新运行。')
 }
 function switchLang(l){
  if(mission?.done||mission?.retry)return;
  lang=l;save('acm-lang',lang);Judge.warm(lang,Judge.memoryFor(p));
  for(const name of ['cpp','py'])el('[data-oj="'+name+'"]').classList.toggle('selected',name===lang);
  el('#src').value=mission?mission.drafts[lang]??program(p,lang):read(draftKey(),program(p,lang));lines();
  if(mission){
   el('#saved').textContent='本局草稿';
   if(mission.used&&hero==='ember'&&el('#code-aid'))showAid()
  }
  el('#src').scrollTop=0;
  if(!tasks.length)result('运行结果',ranked?'运行仅在本机执行。提交将上传当前源码，服务端复判 10 组用例后计分。':mission?'在限时内提交并通过判题。可多次尝试，自测不计通关。':'运行使用自测输入。提交会检查 10 组数据。');
 }
 function renderTab(){
  halt();
  for(const b of document.querySelectorAll('.oj-tabs button'))b.classList.toggle('selected',b.dataset.oj===tab);
  const r=el('#reading');r.scrollTop=0;
  if(tab==='problem'){
   const ex=sample(p,p.example,p.param);
   r.innerHTML=`<div class="meta-q"><span class="difficulty lv${p.level}">${levels[p.level].name} ${p.rating}</span>${skipButton()}</div>
   ${mission?'<div id="code-aid"></div>':''}${Statement.render(p,ex,!mission&&!ranked)}
   ${mission||ranked?'':'<details class="statement-tags"><summary>题目标签</summary>'+tagList(p)+'</details>'}
   <p class="fine">每个用例限时 ${Judge.caseMs/1000} 秒，内存上限 ${Judge.memoryFor(p)} MiB。编译不计时。提交按空白分隔比较输出。难度分为本站估算。${p.src&&!mission?'题型参考　'+esc(p.platform+' · '+p.src)+'（本站改编）':''}</p>`
  }else if(tab==='reference'){
   if(!['cpp','py'].includes(referenceLang))referenceLang=lang;
   r.innerHTML=`<div class="oj-line reference-tools">
    <div class="switch" role="group" aria-label="参考代码语言">
     ${['py','cpp'].map(l=>`<button type="button" data-oj="ref-${l}" aria-pressed="${l===referenceLang}" class="${l===referenceLang?'selected':''}">${l==='py'?'Python':'C++'}</button>`).join('')}
    </div>
    ${action('copy','复制参考代码','oj-btn')}
   </div><span id="copied" role="status"></span><p>${p.idea}</p>
   <pre class="solution">${CodeEditor.highlight(program(p,referenceLang,true),referenceLang)}</pre><p class="fine">${p.complexity}（不计输入数组）</p>`
  }else{
   if(p.src||p.topic){
    r.innerHTML=p.src?QuestLesson.layout(p,demo,action):Lesson.layout(p,arr,action);
    el('#step').oninput=e=>{halt();frame=Number(e.target.value);draw()};
    buildTrace();return
   }
   r.innerHTML=`<h3>${p.tag} · 逐步推演</h3><p>${p.idea}</p><div class="viz">
   <div class="track-scene"><div id="runner">${I(hero,34)}</div><div id="bars"></div></div>
   <div id="cells"></div><div id="values"></div><div id="explain" aria-live="polite"></div>
   <input type="range" id="step" min="0" aria-label="算法步骤">
   <div class="oj-line"><span id="counter"></span><div class="oj-flex">${action('prev','上一步','oj-btn')}${action('play','播放','oj-btn send')}${action('nextframe','下一步','oj-btn')}</div></div></div>
   <div class="oj-line"><b>更换演示数据</b>${action('restore','恢复样例','linklike')}</div>
   <div class="oj-flex edit-data"><input id="array-data" aria-label="动画数组" maxlength="100" value="${arr.join(' ')}">
   ${p.arg?'<label>'+p.arg+' <input id="extra" type="number" min="1" max="999" value="'+arg+'"></label>':''}${action('update','推演','oj-btn')}</div>
   <div id="validation" role="status"></div>
   <p class="fine">输入 1–10 个整数，以空格分隔。点击柱子跳步。蓝色为当前范围，黄色为正在处理的位置。<br>${p.complexity}（不计输入数组）</p>`;
   el('#step').oninput=e=>{halt();frame=Number(e.target.value);draw()};
   buildTrace()
  }
 }
 function halt(){clearInterval(playback);playback=null;if(el('[data-oj=play]'))el('[data-oj=play]').textContent='播放'}
 function buildTrace(){
  halt();trace=[];frame=0;
  if(p.src){
   trace=QuestLesson.frames(p,demo);el('#step').max=trace.length-1;draw();return
  }
  if(p.topic){
   trace=Lesson.frames(p,arr);el('#step').max=trace.length-1;draw();return
  }
  const emit=(left,right,cursor,msg,stats,aux)=>trace.push({left,right,cursor,msg,stats,aux:aux?.slice()});
  emit(-1,-1,-1,'从下标 0 开始。点击播放，或拖动进度条。',{'数组长度':arr.length});
  p.trace(arr,arg,emit);
  emit(-1,-1,-1,'完成！标准输出为 '+p.oracle(arr,arg),{'已处理':arr.length},trace.at(-1).aux);
  el('#step').max=trace.length-1;draw()
 }
 function draw(){
  const {left,right,cursor,msg,stats,aux}=trace[frame];
  el('#step').value=frame;el('#counter').textContent=(frame+1)+' / '+trace.length;
  if(p.src||p.topic){
   if(p.src)QuestLesson.draw(p,trace,frame,demo);
   else Lesson.draw(p,arr,trace[frame],frame);
   el('[data-oj=prev]').disabled=!frame;el('[data-oj=nextframe]').disabled=frame===trace.length-1;
   if(frame===trace.length-1)halt();return
  }
  const cells=el('#cells'),bars=el('#bars'),runner=el('#runner');
  if(bars.childElementCount!==arr.length)bars.innerHTML=arr.map((_,i)=>'<button data-oj="seek-'+i+'" aria-label="跳到下标 '+i+'"></button>').join('');
  const min=Math.min(0,...arr),span=Math.max(1,Math.max(...arr)-min);
  const at=cursor<0?(frame?arr.length-1:0):cursor;
  runner.style.left=((at+.5)*100/arr.length)+'%';
  runner.style.bottom=(13+42*(arr[at]-min)/span)+'px';
  bars.style.setProperty('--count',arr.length);
  if(cells.childElementCount!==arr.length)cells.innerHTML=arr.map(()=>'<div><small></small><b></b><span></span></div>').join('');
  arr.forEach((x,i)=>{
   const box=cells.children[i];box.className=i===cursor?'current':i>=left&&i<=right?'inside':'';
   const bar=bars.children[i];bar.className=box.className;bar.style.height=(11+42*(x-min)/span)+'px';bar.title='下标 '+i+' · 值 '+x+'，点击定位';
   box.children[0].textContent=i;box.children[1].textContent=x;
   box.children[2].textContent=aux?(aux[i]??'·'):''
  });
  el('#values').innerHTML=Object.entries(stats).map(([key,value])=>'<span>'+key+'　<b>'+value+'</b></span>').join('');
  el('#explain').textContent=msg;el('[data-oj=prev]').disabled=!frame;el('[data-oj=nextframe]').disabled=frame===trace.length-1;
  if(frame===trace.length-1)halt()
 }
 function update(){
  if(p.topic){
   const data=Lesson.parse(p,el('#array-data').value);
   el('#validation').textContent=data.error||'';
   if(data.arr){arr=data.arr;buildTrace()}
   return
  }
  const raw=el('#array-data').value.trim().split(/[ ,，]+/),a=raw.map(Number),k=Number(el('#extra')?.value);
  const min=id===2?-99:id===3?1:0,max=id===0?1:99;
  const error=el('#validation');
  if(raw.length>10||raw.some(x=>!/^[-+]?\d+$/.test(x))||a.some(x=>x<min||x>max)){error.textContent='请输入 1–10 个 '+min+' 到 '+max+' 的整数。';return}
  if(p.arg&&(!Number.isInteger(k)||k<1||k>(id===1?a.length:999))){error.textContent=id===1?'k 应在 1 到数组长度之间。':'s 应在 1 到 999 之间。';return}
  arr=a;arg=k;error.textContent='';buildTrace()
 }
 function result(label,text,style=''){
  el('#result').toggleAttribute('data-verdict',text===Judge.verdicts[label]);
  el('#result-label').textContent=label;el('#result-label').className=style;
  el('#result').textContent=text;el('#result').scrollTop=0
 }
 function controls(){
  busy=tasks.some(t=>!t.done);
  const locked=!!(mission?.done||mission?.retry);
  el('.editor').setAttribute('aria-busy',String(busy));
  const skip=el('[data-oj=skip]');if(skip)skip.disabled=skipLocked();
  const power=el('[data-oj=code-power]');if(power)power.disabled=busy||locked;
  for(const node of document.querySelectorAll('.editor-bar button,[data-oj=run],[data-oj=submit],[data-oj=sample]'))node.disabled=locked;
  el('#src').readOnly=el('#stdin').readOnly=locked;
  el('[data-oj=stop]').hidden=!tasks.some(t=>t.id===selected&&!t.done&&!t.remote)
 }
 function normalize(text){return text.trim().split(/\s+/).join(' ')}
 function verdict(kind){
  result(kind,Judge.verdicts[kind],kind==='AC'?'good':'bad')
 }
 function displayTasks(){
  const list=el('#task-list');
  list.hidden=!tasks.length;
  let option=0;
  for(const t of tasks){
   const item=list.options[option++]||list.appendChild(document.createElement('option'));
   const title='#'+t.id+' '+(t.lang==='py'?'Py':'C++')+' '+(t.submit?'提交':'运行')+' · '+(t.kind||t.status);
   if(item.text!==title){item.text=title;item.value=t.id}
  }
  list.length=option;list.value=String(selected);
  controls();
  const task=tasks.find(t=>t.id===selected);
  if(!task)return;
  if(task.submit&&task.done&&!task.view)verdict(task.kind);
  else if(task.done)result(...task.view);
  else result(task.submit?'判题中':'自测中',task.status+'…')
 }
 function judge(submit){
  if(paused||mission?.done)return;
  if(mission?.retry){
   if(!submit)return;
   const saved=mission.retries;
   mission.retry=false;mission.retries=null;
   el('[data-oj=submit]').textContent='提交判题';
   for(const copy of saved)enqueue(true,copy);
   return
  }
  if(mission&&(Date.now()>=until||Timing.reason())){clock();return}
  const src=el('#src').value;
  if(!src.trim()||src.length>50000){
   if(submit)verdict('CE');else result('代码长度有误','请输入 1 到 50000 个字符的完整程序。','bad');
   return
  }
  enqueue(submit,{src,lang,input:submit?null:el('#stdin').value})
 }
 async function enqueue(submit,copy){
  // Keep immutable strings from this click. Later edits never feed a pending job.
  const context=job,problem=p;
  const t={...copy,id:++serial,submit,remote:ranked&&submit,status:'排队中',done:false,inTime:!!mission||Date.now()<=until};
  tasks.push(t);selected=t.id;
  if(mission){Timing.sync();if(submit)mission.pending=true}
  displayTasks();if(mission)Checkpoint.write();
  const tests=submit&&!ranked?(mission?.legacy?Practice.cases(p):cases(id)):null;
  const status={queued:'排队中',load:'加载环境',compile:'编译中',execute:submit?'评测中':'运行中'};
  let res;
  try{
   t.promise=t.remote?Ranked.submit(id,t.lang,t.src,state=>{
    if(context!==job||t.done)return false;
    t.status=state;displayTasks();return true
   }):Judge.run(t.lang,t.src,submit?tests.map(c=>c.input):[t.input],stage=>{
    if(context!==job||t.done||t.status===status[stage])return;
    t.status=status[stage]||'处理中';displayTasks()
   },submit?tests.map(c=>c.output):undefined,mission?.used&&hero==='cat',Judge.memoryFor(problem));
   res=await t.promise
  }catch{res={kind:'ERR'}}
  if(context!==job)return;
  if(mission)Timing.sync();
  t.done=true;t.status='完成';t.promise=null;
  let wins=false,hits=0;
  if(submit){
   t.kind=Judge.verdicts[res.kind]?res.kind:'ERR';
   if(t.remote&&res.error)t.view=['复判提示',res.error,'bad'];
   hits=t.kind==='AC'?10:res.assisted?9:0;
   wins=mission&&!mission.done&&hits>0
  }else if(res.kind){
   t.kind=res.kind;
   t.view=[res.kind,res.error||Judge.verdicts[res.kind],'bad']
  }else{
   const text=res.outputs[0],ex=sample(problem,problem.example,problem.param);
   const match=normalize(ex.input)===normalize(t.input),pass=normalize(text)===normalize(ex.output);
   t.status=match?(pass?'样例通过':'样例不符'):'标准输出';
   t.view=[t.status,text||'（无输出）',match?(pass?'good':'bad'):'']
  }
  delete t.src;delete t.input;
  // Keep recent verdicts, including a selected older result. Never evict active jobs.
  const finished=tasks.filter(x=>x.done&&x.id!==selected);
  if(finished.length>15)tasks=tasks.filter(x=>x!==finished[0]);
  if(mission&&!mission.done){
   mission.pending=tasks.some(x=>x.submit&&!x.done);
   if(wins){selected=t.id;displayTasks();seal(true,hits);return}
  }
  displayTasks();
  if(mission){
   if(!mission.done)clock();
   Checkpoint.write()
  }else if(t.kind==='AC'){
   if(!ranked)saveWin();clearInterval(interval);el('#remaining').textContent=ranked?'复判通过':t.inTime?'已通过':'练习通过';
   confetti(32);jumpUntil=performance.now()+600
  }
 }
 async function copyReference(){
  const status=el('#copied'),text=program(p,referenceLang,true);
  let ok=false;
  try{await navigator.clipboard.writeText(text);ok=true}
  catch{
   // Local file pages may have no asynchronous clipboard support.
   if(!status.isConnected)return;
   const field=document.createElement('textarea'),focus=document.activeElement;
   field.value=text;field.readOnly=true;
   field.style.cssText='position:fixed;top:0;left:-10000px;opacity:0';
   document.body.append(field);
   try{field.select();ok=document.execCommand('copy')}
   catch{ok=false}
   finally{field.remove();focus?.focus({preventScroll:true})}
  }
  status.textContent=ok?'已复制参考代码':'请选中代码手动复制'
 }
 async function handle(key){
  if(ranked&&key==='rank-back'){returnHome();Ranked.open();return}
  if(ranked&&!['cpp','py','run','submit','sample','reset','stop','home'].includes(key))return;
  if(key==='skip')return requestSkip();
  if(key==='stop')return tasks.find(t=>t.id===selected)?.promise?.cancel?.();
  if(mission){
   if(key==='advance')return advance();
   if(mission.done||paused)return;
   if(key==='code-power')return usePower();
   if(key==='show-aid')return showAid();
   if(!['cpp','py','run','submit','sample','reset'].includes(key))return
  }
  if(key==='demo-0'||key==='demo-1'){demo=Number(key.at(-1));renderTab();return}
  if(key.startsWith('guess-')){
   halt();const next=trace[frame+1],answer=next.v[next.cursor];
   if(Number(key.slice(6))===answer){
    frame++;draw();el('#explain').textContent='答对了！'+el('#explain').textContent
   }else{
    el('[data-oj="'+key+'"]').disabled=true;el('#explain').textContent='再试试，把 '+arr[next.cursor]+' 代入规则。也可以点下一步看推导。'
   }
   return
  }
  if(key.startsWith('seek-')){
   halt();const i=Number(key.slice(5));
   const match=trace.findIndex(t=>p.topic?t.phase===trace[frame].phase&&t.cursor===i:t.cursor===i||t.right===i);
   frame=Math.max(0,match);draw();return
  }
  if(key.startsWith('time-')){minutes=Number(key.slice(5));lobby();return}
  if(key.startsWith('open-')){open(Number(key.slice(5)));return}
  switch(key){
   case 'home':returnHome();break;
   case 'list':lobby();break;
   case 'restart':clearInterval(interval);restart();interval=setInterval(clock,250);break;
   case 'py':case 'cpp':switchLang(key);break;
   case 'ref-py':case 'ref-cpp':
    referenceLang=key.slice(4);save('acm-reference-lang',referenceLang);renderTab();break;
   case 'problem':case 'animate':case 'reference':tab=key;renderTab();break;
   case 'reset':if(confirm('用初始模板覆盖当前语言的草稿？')){el('#src').value=program(p,lang);saveSource()}break;
   case 'copy':await copyReference();break;
   case 'sample':el('#stdin').value=sample(p,p.example,p.param).input;el('#stdin').oninput();break;
   case 'run':case 'submit':judge(key==='submit');break;
   case 'nextframe':case 'prev':halt();frame+=key==='prev'?-1:1;draw();break;
   case 'restore':arr=p.example.slice();arg=p.param;renderTab();break;
   case 'update':update();break;
   case 'play':
    if(playback){halt();break}
    if(frame===trace.length-1)frame=0;
    el('[data-oj=play]').textContent='暂停';
    playback=setInterval(()=>{frame++;draw()},1100);
    if(!frame){frame++;draw()}break
  }
 }
 app.addEventListener('click',e=>{const btn=e.target.closest('[data-oj]');if(btn&&!btn.disabled)handle(btn.dataset.oj)});
 return {ranked:rankedOpen,lobby,challenge,resume,leave,snapshot,active:()=>mission&&!mission.done,waiting:()=>!!mission?.retry}
})();
