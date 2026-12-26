"use strict";
const $=q=>document.querySelector(q),app=$('#app'),modal=$('#modal'),I=ART.icon;
const modes=['','高考','考研','考公','编程'], icons=['dice','book','cap','case','code'];
const names=['限时答题','闪现记忆','题海冲刺','ACM 编程'];
const pick=arr=>arr[Math.floor(Math.random()*arr.length)];
function shuffle(list){
 const out=[...list];
 for(let i=out.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[out[i],out[j]]=[out[j],out[i]]}
 return out;
}
let best=read('best',0),mode=read('mode',0),mistakes=read('wrong',[]);
if(read('legacy-score',null)===null)save('legacy-score',best);
let level=read('level',0);
if(!Number.isInteger(level)||!levels[level])level=0;
if(!Number.isInteger(mode)||!modes[mode])mode=0;
let run,phase,jumpUntil=0,timer=null,after,paused=false,delay,question,order,pattern,typed,review=false;
const heroes={cat:'小猫',maodie:'耄耋',ember:'赤羽',sage:'星砂'};
const savedHero=read('hero','cat');
let hero=Object.keys(heroes).includes(savedHero)?savedHero:'cat',candidate=hero;
let guideReturn=null,previewHero;
function roster(fromGuide=false){
 guideReturn=fromGuide?modal.scrollTop:null;
 candidate=fromGuide?previewHero:hero;
 modal.innerHTML=`<div class="roster-head"><h2 id="dialogtitle">选择角色</h2>${homeButton()}<button data-act="close" aria-label="${fromGuide?'返回闯关指南':'取消'}" class="dismiss">${fromGuide?'‹':'×'}</button></div>
 <div class="roster">${Object.entries(heroes).map(([id,name])=>`<button class="portrait" data-hero="${id}" aria-pressed="${id===candidate}">${I(id,90)}${name}</button>`).join('')}</div>
 <div class="skill-card" aria-live="polite">${skillCard(candidate)}</div>
 <button class="primary" data-act="equip">使用${heroes[candidate]}</button>
 ${fromGuide?'<button class="guide-back" data-act="close">‹ 返回闯关指南</button>':''}`;
 modal.showModal();modal.scrollTop=0
}
function equip(){
 hero=candidate;previewHero=hero;save('hero',hero);close();
 const button=$('[data-act="roster"]');
 button.innerHTML=I(hero,28)+'换角色';
 button.title='当前角色 · '+heroes[hero];
 jumpUntil=performance.now()+550;redraw()
}
// Stage IDs keep the old skill rules independent of their position in a run.
const defaultOrder=[0,1,3,2],classic=[0,1,2],banks=[1,2,3];
const isQuiz=i=>i===0||i===2;
const savedOrder=read('stage-order',[]);
let stageOrder=Array.isArray(savedOrder)&&savedOrder.length===4&&defaultOrder.every(i=>savedOrder.includes(i))?savedOrder:defaultOrder.slice();
let route=read('route',classic);
route=Array.isArray(route)?stageOrder.filter(i=>route.includes(i)):classic;
const oldMix=read('mix',null);
let mix=read('banks',Array.isArray(oldMix)&&oldMix.some(i=>banks.includes(i))?oldMix:banks.includes(mode)?[mode]:banks);
mix=banks.filter(i=>Array.isArray(mix)&&mix.includes(i));
let suspended=read('suspended-quizzes',[]);
if(!Array.isArray(suspended))suspended=[];
if(!mix.length)route=route.filter(i=>!isQuiz(i));
mode=mix.length===1?mix[0]:0;
function subjects(){return mix}
function saveRoute(){
 save('route',route);save('stage-order',stageOrder);refreshPlan()
}
function refreshPlan(){
 const plan=Rules.current(),settings=$('[data-act=settings]');
 settings.disabled=!route.length;
 settings.textContent='题量与计时'+(route.length?' · '+Timing.fmt(plan.total*1000):'')+' ›';
 for(const b of document.querySelectorAll('[data-module]')){
  const i=+b.dataset.module,j=route.indexOf(i);
  b.disabled=!mix.length&&isQuiz(i);
  b.setAttribute('aria-pressed',j>=0);
  b.querySelector('em').textContent=b.disabled?'–':j<0?'+':j+1;
  b.querySelector('small').textContent=b.disabled?'请先选择题库':Rules.summary(i,plan.parts[i])
 }
 $('#bank-warning').hidden=!!mix.length;
 $('[data-act=allBanks]').disabled=mix.length===banks.length;
 $('[data-act=noBanks]').disabled=!mix.length;
 for(const b of document.querySelectorAll('.bank')){
  const i=+b.dataset.mode;
  b.setAttribute('aria-pressed',mix.includes(i));
  b.querySelector('small').textContent=rows.filter(q=>q.cat===modes[i]&&q.level===level).length+' 题'
 }
 $('[data-act=start]').disabled=!route.length;
 $('#start-caption').textContent=route.length?'开始闯关 · '+route.length+' 关':'请选择关卡'
}
function selectBanks(ids){
 const selected=banks.filter(i=>ids.includes(i));
 if(!selected.length&&mix.length){
  suspended=route.filter(isQuiz);route=route.filter(i=>!isQuiz(i))
 }else if(selected.length&&!mix.length){
  route=stageOrder.filter(i=>route.includes(i)||isQuiz(i)&&suspended.includes(i));suspended=[]
 }
 mix=selected;mode=mix.length===1?mix[0]:0;
 save('banks',mix);save('suspended-quizzes',suspended);saveRoute()
}
function chooseBank(i){selectBanks(mix.includes(i)?mix.filter(x=>x!==i):[...mix,i])}
function enableSorting(){
 const grid=$('.modules'),buttons=()=>Array.from(grid.querySelectorAll('[data-module]'));
 let drag=null,skipClick=false;
 function move(button,index){
  const nodes=buttons(),old=nodes.indexOf(button);
  if(index===old||index<0||index>=nodes.length)return;
  nodes.splice(old,1);nodes.splice(index,0,button);
  grid.append(...nodes);
  stageOrder=nodes.map(b=>Number(b.dataset.module));
  route=stageOrder.filter(i=>route.includes(i));saveRoute();
  $('#order-status').textContent='当前顺序 '+route.map(i=>names[i]).join('、')
 }
 grid.addEventListener('keydown',e=>{
  const b=e.target.closest('[data-module]');
  if(!b||!e.altKey||!/^Arrow/.test(e.key))return;
  e.preventDefault();move(b,buttons().indexOf(b)+(/Left|Up/.test(e.key)?-1:1));b.focus()
 });
 grid.addEventListener('pointerdown',e=>{
  const b=e.target.closest('[data-module]');
  if(!b||b.disabled||!e.isPrimary||e.button!==0)return;
  skipClick=false;drag={b,id:e.pointerId,x:e.clientX,y:e.clientY};
  b.setPointerCapture(e.pointerId)
 });
 grid.addEventListener('pointermove',e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const {x,y,b}=drag,dx=e.clientX-x,dy=e.clientY-y;
  if(!drag.active&&Math.hypot(dx,dy)<7)return;
  if(!drag.active){
   drag.active=true;drag.rects=buttons().map(n=>n.getBoundingClientRect());
   b.classList.add('dragging')
  }
  b.style.transform=`translate(${dx}px,${dy}px) scale(1.04)`;
  const near=drag.rects.map(r=>Math.hypot(e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2));
  drag.to=near.indexOf(Math.min(...near));
  buttons().forEach((n,i)=>n.classList.toggle('drop-here',i===drag.to&&b!==n))
 });
 function end(e){
  if(!drag||drag.id!==e.pointerId)return;
  const {active,b,to}=drag;drag=null;
  if(!active)return;
  skipClick=true;b.classList.remove('dragging');b.style.transform='';
  buttons().forEach(n=>n.classList.remove('drop-here'));
  if(e.type==='pointerup')move(b,to)
 }
 for(const type of ['pointerup','pointercancel','lostpointercapture'])grid.addEventListener(type,end);
 grid.addEventListener('click',e=>{if(skipClick&&e.detail){skipClick=false;e.stopPropagation();e.preventDefault()}},true)
}
function homeButton(style=''){
 const title=run&&!review&&phase!=='result'?'保存并返回首页':'返回首页';
 return `<button type="button" class="home-link ${style}" data-act="home" aria-label="返回首页" title="${title}"><svg aria-hidden="true" viewBox="0 0 16 16" width="17" height="17" fill="currentColor" shape-rendering="crispEdges"><path d="M7 1h2v1h1v1h1v1h1V2h2v5h1v1h1v2h-2v5H9v-5H7v5H2v-5H0V8h1V7h1V6h1V5h1V4h1V3h1V2h1z"/></svg><span>首页</span></button>`
}
function returnHome(){
 // Preserve a parked challenge while leaving practice or browsing a result.
 if(run&&!review&&phase!=='result'&&!Checkpoint.park()){
  const notice='无法完整保存。请检查浏览器存储空间，或先复制代码和自测输入。';
  if(modal.open&&$('#pause-notice'))$('#pause-notice').textContent=notice;
  else show('无法保存进度','<p>'+notice+'</p>','留在本页');
  return
 }
 Timing.stop();
 guideReturn=null;after=null;paused=false;
 if(modal.open)modal.close();
 app.style.visibility='';Music.pause(false);
 if(phase==='acm'||phase==='arena')Arena.leave();
 home()
}
function home(){
 Music.scene(-1);
 $('.burst')?.remove();
 timer=null;run=null;phase='home';review=false;
 app.innerHTML=`
 <header class="top menu"><div class="actions"><button class="tool" data-act="records" aria-label="闯关战绩">${I("trophy")}<span>战绩</span></button><button class="tool" data-act="slots" aria-label="切换本机存档" title="当前使用存档 ${Saves.slot}，点击查看各档进度和练习记录"><span>当前存档</span>${Saves.slot}</button>${Music.button()}</div>
 <div class="actions"><button class="tool" data-act="roster" title="当前角色 · ${heroes[hero]}">${I(hero,28)}换角色</button><button class="tool" data-act="book">${I('note',23)}错题本</button>
 <button class="tool" data-act="help" aria-label="玩法说明"><span class="help">?</span><span class="hide">玩法说明</span></button></div></header>
 <section class="home"><div class="title"><h1 aria-label="脑力大冒险">${I('star',50)}<canvas id="logo"></canvas>${I('star',50)}</h1>
 </div>
 ${Checkpoint.card()}
 <div class="panel lobby">
  <div class="plan-heading"><b>闯关模块 <small>拖动排序</small></b><button data-act="settings">题量与计时</button></div>
  <div class="modules" role="group" aria-label="拖动排序，或按 Alt 加方向键移动">${stageOrder.map(i=>`<button data-module="${i}" aria-label="${names[i]}" title="拖动排序，或按 Alt 加方向键移动"><em></em>${names[i]}<small></small></button>`).join('')}</div>
  <span class="sr-only" id="order-status" aria-live="polite"></span>
  <div class="bank-area">
   <div class="plan-heading"><b>选择题库 <small>可多选 · 本档题数</small></b><div class="bank-actions"><button data-act="allBanks">全选</button><button data-act="noBanks">全不选</button></div></div>
   <div class="banks">${banks.map(i=>`<button class="bank" data-mode="${i}">${I(icons[i],37)}<span>${modes[i]}</span><small></small></button>`).join('')}</div>
   <div role="status" id="bank-warning" hidden>选一个题库即可解锁限时答题和题海冲刺。</div>
  </div>
  <div class="levels" role="group" aria-label="选择难度"><b>难度</b>${levels.map((lv,i)=>`<button data-level="${i}" aria-pressed="${i===level}">${lv.name}</button>`).join('')}</div>
 </div>
 <div class="launch"><button class="primary start" data-act="start"><span class="play"></span><span id="start-caption"></span></button><button class="primary coding" data-act="acm">${I("code",32)}ACM 练习</button></div></section>`;
 enableSorting();refreshPlan();
 ART.logo($('#logo'));window.scrollTo(0,0)
}
function show(title,content,label='知道了'){
 modal.innerHTML=`<div class="roster-head"><h2 id="dialogtitle">${title}</h2>${paused?'':homeButton()}</div>${content}<button class="primary" data-act="close">${label}</button>`;
 modal.showModal();modal.scrollTop=0
}
function previewSkill(id){
 previewHero=id;
 for(const b of modal.querySelectorAll('[data-preview]'))b.setAttribute('aria-pressed',b.dataset.preview===id);
 modal.querySelector('.skill-card').innerHTML=skillCard(id);
 modal.querySelector('[data-act=chooseHero]').textContent='前往换角色 · '+heroes[id]+' ›'
}
function help(id=hero){
 const plan=Rules.current();
 previewHero=id;
 show('闯关指南',`<p>带着 3 颗爱心，陪${heroes[hero]}登上城堡。选择题或记忆组答错、超时扣 1 颗，爱心耗尽即结束。</p>
 <ol>${stageOrder.map(i=>'<li>'+Rules.describe(i,plan.parts[i])+'</li>').join('')}</ol>
 <p>点击「题量与计时」调整当前组合的规则。闪现记忆默认交替出现图案和数字，可在「记忆内容」里选择字母题。从第 3 组起，每两组多记一格，最多 14 格。分行时从左到右，先上后下。冲刺答完自动切题。</p>
 <p>ACM 需要提交完整程序，超时未通过会结束挑战。每局可花 1 颗心跳过一题，至少要有 2 颗心才能使用。跳过会清空连击，本题不得分、不计通过。如果整局只有一道编程题且没有其他关卡，就换一道同难度题，时间和技能状态不重置。</p>
 <p>本关与整局只在作答时计时。读解析、切关和暂停时不扣时间。关卡或整局超时将结束挑战。</p>
 <p><b>通用道具</b>　每题可查看思路提示。换题、排除一个错项、查看答案首位各有一次机会，整局共用。换题保留时间和已排除的数量，原题线索不会转移。文字题显示开头。快捷键依次是 H、R、X、F。</p>
 <p>拖动模块或按 Alt 加方向键调整顺序。高考、考研和考公可多选。全不选时，限时答题和题海冲刺暂时关闭。「ACM 编程」要写完整程序，另有独立的「ACM 练习」可看题解。</p>
 <p>每次答对得 100 分，连续答对每次再多得 20 分，最多加 100 分。通关每颗剩余爱心加 50 分。</p>
 <p>闯关进度自动保存在本机。刷新或重新打开后，点击首页「继续上一局」。离开期间倒计时暂停。</p>
 <section class="guide-heroes">
 <div class="plan-heading"><b>四位角色</b><span>当前使用 · ${heroes[hero]}</span></div>
 <div class="hero-tabs" role="group" aria-label="选择角色查看技能">${Object.entries(heroes).map(([key,name])=>`<button data-preview="${key}" aria-pressed="${key===id}">${I(key,39)}${name}</button>`).join('')}</div>
 <div class="skill-card" aria-live="polite">${skillCard(id)}</div>
 <button class="guide-back" data-act="chooseHero">前往换角色 · ${heroes[id]} ›</button>
 </section>
 <p>点击头像查看技能。主动技能按 Q，字母记忆时改按 1。ACM 关用页面上的专属技能按钮，键盘留给编辑器。重练不触发技能。</p>
 <p>知识题按 A–D 或 1–4，图案按 1–8，数字按 0–9，也可用数字小键盘。字母按 A–Z，不区分大小写，按 2 查看提示。空格继续。战绩和知识类错题保存在本机。</p>
 <details><summary>选择题来源与难度</summary>
 <p>高考选自 OpenLMLab 的 GAOKAO-Bench，考研选自 roizenken-design 的 kaoyan-quiz（408），考公选自 ProfessorZhi 的 gwy-zhenti（国考行测，粉笔整理版）。历年整理题保留原选项顺序，个别题目调整了排版和解析。另有原创模拟题。</p>
 <p>入门侧重基础概念，进阶侧重应用，挑战侧重多步推理与多条件计算。难度为游戏内估计。历年资料可能有录入误差，涉及旧知识点请结合题目年份理解。</p></details>`)
}
// Keep the existing ID list compatible with older saves. Missing stage data is unknown.
const wrongStages=read('wrong-stages',{});
let practiceIds=null;
const remainingPractice=()=>mistakes.filter(id=>!practiceIds||practiceIds.has(id));
function book(){
 const back=phase==='result'?'返回战绩':'返回首页';
 const all=mistakes.map(id=>rows.find(q=>q.id===id)).filter(Boolean);
 if(!all.length)return show('错题本','<p>还没有错题。知识题答错或单题超时后，可以来这里看解析、重新练习。</p>',back);
 const cats=['',...modes.slice(1).filter(cat=>cat!=='编程'||all.some(q=>q.cat===cat))];
 const stage=q=>wrongStages[q.id]===0?names[0]:wrongStages[q.id]===2?names[2]:'早期记录';
 const options=values=>values.map(v=>'<option>'+escapeHTML(v)+'</option>').join('');
 show('错题本 · '+all.length+' 题',`<section class="wrong-book">
  <div class="wrong-tabs" role="group" aria-label="题库">${cats.map((cat,i)=>{
   const count=all.filter(q=>!cat||cat===q.cat).length;
   return '<button data-bank-filter="'+i+'" aria-pressed="'+(!cat)+'" '+(count?'':'disabled')+'>'+(cat||'全部')+' <b>'+count+'</b></button>'
  }).join('')}</div>
  <div class="wrong-filter">
   <select aria-label="知识点"></select>
   <select aria-label="难度"><option value="">全部难度</option>${options(levels.map(x=>x.name))}</select>
   <select aria-label="答错关卡"><option value="">全部关卡</option>${options([...new Set(all.map(stage))])}</select>
  </div>
  <div class="wrong-action"><span aria-live="polite"></span><button class="small" data-act="practice">重练错题</button></div>
  <div class="wrong-list"></div>
 </section>`,back);
 const box=modal.querySelector('.wrong-book'),[topic,difficulty,module]=box.querySelectorAll('select');
 let pool=all;
 function filter(){
  const list=pool.filter(q=>(!topic.value||q.topic===topic.value)&&(!difficulty.value||levels[q.level].name===difficulty.value)&&(!module.value||stage(q)===module.value));
  box.querySelector('[data-act=practice]').onclick=()=>{practiceIds=new Set(list.map(q=>q.id))};
  box.querySelector('.wrong-action span').textContent='匹配 '+list.length+' 题 · 最近答错优先';
  box.querySelector('[data-act=practice]').disabled=!list.length;
  const target=box.querySelector('.wrong-list');
  target.innerHTML=list.map(q=>`<article class="review">
   <div class="wrong-title"><b>${q.cat}</b><span>${stage(q)}</span></div>
   ${tags(q)}<p>${escapeHTML(q.text)}</p>${codeBlock(q)}
   <details><summary>答案与解析</summary><b class="good">${escapeHTML(q.opts[0])}</b><p>${escapeHTML(q.why)}</p></details>
  </article>`).join('')||'<p>没有符合条件的错题，请调整筛选。</p>';
  target.scrollTop=0
 }
 function choose(i){
  for(const b of box.querySelectorAll('[data-bank-filter]'))b.setAttribute('aria-pressed',+b.dataset.bankFilter===i);
  pool=all.filter(q=>!i||q.cat===cats[i]);
  topic.innerHTML='<option value="">全部知识点</option>'+options([...new Set(pool.map(q=>q.topic))].sort((a,b)=>a.localeCompare(b,'zh-CN')));
  difficulty.value=module.value='';filter()
 }
 box.onchange=filter;
 box.onclick=e=>{const btn=e.target.closest('[data-bank-filter]');if(btn)choose(+btn.dataset.bankFilter)};
 choose(0)
}
function start(practice=false){
 if(!practice&&!route.length)return;
 review=practice;
 if(!practice)Checkpoint.beginRun();
 run={hp:3,score:0,streak:0,max:0,route:practice?[0]:route.slice(),step:0,stage:0,index:0,total:0,hits:0,goal:0,log:[],shield:hero==='cat',rage:false,castStage:-1,seen:new Set(),stock:{swap:1,cut:1,head:1}};
 Timing.init();enterStage(0)
}
function enterStage(step){
 if(step>0)Timing.summarize();
 timer=null;run.step=step;run.stage=run.route[step];run.index=0;Timing.stage();
 if(run.stage===1)return memory();
 if(run.stage===3)return Arena.challenge(level);
 const rush=run.stage===2;
 run.deck=review?remainingPractice().map(id=>rows.find(r=>r.id===id)).filter(Boolean):deck(rush,run.seen);
 run.deck.forEach(q=>run.seen.add(q.id));
 ask();

}
function path(){
 return '<div class="path">'+run.route.map((id,i)=>`<span class="${i===run.step?'on':i<run.step?'done':''}">${i<run.step?'✓':'0'+(i+1)} ${names[id]}</span>`).join('')+'</div>'
}
function hud(){
 return `<span class="avatar" aria-label="${heroes[hero]}">${I(hero,30)}</span><div class="score">${review?'错题重练':I('coin',23)+'<b class="num">'+run.score+'</b>'}</div>
 ${review?'':`<div class="lives" aria-label="剩余${run.hp}颗爱心">${[0,1,2].map((_,i)=>'<span class="'+(i>=run.hp?'lost':'')+'">'+I('heart',24)+'</span>').join('')}</div>`}`
}
function board(content,hasPath=true){
 Music.scene(phase==='result'?-1:run.stage);
 app.innerHTML=`<header class="top"><div class="tool" id="hud">${hud()}</div><div class="actions">${Music.button()}${homeButton('tool')}${review?'':'<button class="tool" data-act="pause">Ⅱ 暂停</button>'}</div></header>
 <section class="board">${hasPath&&!review?path():''}${!review&&phase!=='between'?Timing.strip():''}<div class="panel">${content}</div>${skillDock()}</section>`;window.scrollTo(0,0)
}
function clock(label){
 return `<div class="labels"><span>${label}</span><span class="timer"></span></div>${review?'<br>':'<div class="track"><div id="bar"></div></div>'}`
}
function begin(ms,callback,saved){
 Timing.start();
 const now=performance.now(),hold=saved?.hold||0;
 timer={end:now+(saved?.left??ms)+hold,ms,callback,hold:hold?now+hold:0};tick();refreshSkill()
}
function thaw(){
 $('.panel')?.classList.remove('frozen');
 if($('.timer'))$('.timer').removeAttribute('data-ice')
}
function tick(){
 if(!timer||paused)return;
 const reason=Timing.reason();Timing.paint();
 if(reason){finish(false,reason);return}
 const now=performance.now(),frozen=timer.hold>now;
 let left=Math.max(0,timer.end-Math.max(now,timer.hold));
 if($('#bar')){
   if(frozen){
    $('.panel').classList.add('frozen');
    $('.timer').dataset.ice='冻结 '+Math.ceil((timer.hold-now)/1000)+'s'
   }else if($('.panel').classList.contains('frozen'))thaw();
   $('#bar').style.transform='scaleX('+left/timer.ms+')';
   $('.timer').textContent=(left/1000).toFixed(1)+' s';
   $('.panel').classList.toggle('urgent',left<Math.min(timer.ms*.26,5000))
 }
 if(!left){let fn=timer.callback;timer=null;fn();Checkpoint.write()}
}
setInterval(tick,40);
function pause(){
 if(!run||modal.open||phase==='result'||phase==='transition')return;
 if(review){home();return}
 tick();if(phase==='result'||phase==='transition')return;
 Timing.stop();paused=true;Music.pause(true);delay=performance.now();app.style.visibility='hidden';
 const saved=Checkpoint.write();
 show('已暂停','<p id="pause-notice">'+(saved?'进度已保存到本机。离开期间不扣时间。':'无法完整保存，请检查浏览器存储空间。')+'</p><div class="pause-options"><button class="small" data-act="park">保存并返回首页</button><button class="small" data-act="quit">结束并删除本局</button></div>','继续挑战')
}
function close(){
 if(guideReturn!==null){
  const position=guideReturn;guideReturn=null;
  help(previewHero);modal.scrollTop=position;return
 }
 if(paused){
  const elapsed=performance.now()-delay;
  if(phase==='acm')Arena.resume(elapsed);
  if(timer){timer.end+=elapsed;if(timer.hold>delay)timer.hold+=elapsed}
  paused=false;Music.pause(false);app.style.visibility='';if(timer||phase==='acm'&&Arena.active())Timing.start();tick();refreshSkill()
 }
 modal.close()
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
modal.oncancel=e=>{e.preventDefault();close()};
function ask(replacing=false,saved=null){
 const recap=saved?.phase==='feedback',index=run.index-(recap?1:0);
 phase='answer';question=run.deck[index];order=saved?.quiz?.order??(question.order||shuffle([0,1,2,3]));
 const detail=run.stage===2?rushLabel():'第 '+(index+1)+' / '+run.deck.length+' 题';
 board(clock(question.cat+'　'+detail)+`
 ${tags(question)}<h2 class="prompt">${escapeHTML(question.text)}</h2>${codeBlock(question)}<div class="answers">${order.map((n,i)=>`<button class="option" data-choice="${i}"><kbd>${'ABCD'[i]}</kbd>${escapeHTML(question.opts[n])}</button>`).join('')}</div>${utilities()}<div id="feed" aria-live="polite"></div>`);
 if(saved?.quiz){
  const q=saved.quiz;
  for(const i of q.cut)cutChoice(i);
  if(recap)return showAnswer(run.response.i);
  if(q.hint){$('#hint').hidden=false;$('#hint').textContent='思路 · '+question.hint;$('[data-aid=hint]').setAttribute('aria-expanded',true)}
  if(q.head){$('#head').hidden=false;$('#head').textContent=headClue(question)}
 }else burnRage();
 if(!replacing&&!review){
  const seconds=Rules.seconds(run.stage,run.index);
  begin(seconds*1000,()=>{
   if(run.stage===2&&seconds>=Rules.part(2).cap)finish(false,'冲刺时间到');
   else answer(-1)
  },saved?.time)
 }else if(replacing)tick()
}
function rushLabel(){
 const p=Rules.part(2);
 return p.fixed?'第 '+Math.min(run.index+1,p.count)+' / '+p.count+' 题':'已答对 '+run.goal+' / '+p.count
}
function rushWon(){
 const p=Rules.part(2);
 return run.hp>0&&(p.fixed?run.index:run.goal)>=p.count
}
function record(ok){
 run.blocked=false;run.total++;
 if(ok)run.streak++;
 else if(review||hero!=='maodie')run.streak=0;
 run.max=Math.max(run.max,run.streak);
 if(ok){
   run.hits++;jumpUntil=performance.now()+550;
   const pts=100+Math.min(run.streak-1,5)*20;
   if(!review){
    run.score+=pts;
    let float=document.createElement('div');float.className='fly';float.textContent='+'+pts+(run.streak>1?' ×'+run.streak+'连对':'');app.append(float);setTimeout(()=>float.remove(),850)
   }
 }else if(!review)mistake();
 if($('#hud'))$('#hud').innerHTML=hud();
 refreshSkill()
}
function answer(i){
 if(phase!=='answer')return;
 if(i>=0&&$('.option[data-choice="'+i+'"]')?.disabled)return;
 if(i>=0&&timer&&timer.end<=performance.now()){tick();return}
 const ok=order[i]===0;
 if(!review&&Timing.reason()){tick();return}
 Timing.stop();timer=null;
 phase='feedback';record(ok);
 if(ok)delete wrongStages[question.id];
 else if(!review)wrongStages[question.id]=run.stage;
 save('wrong-stages',wrongStages);
 mistakes=mistakes.filter(id=>id!==question.id);if(!ok)mistakes.unshift(question.id);save('wrong',mistakes);
 if(!ok)run.log.push({q:question,choice:question.opts[order[i]]||'超时'});
 run.index++;run.response={i};
 showAnswer(i)
}
function showAnswer(i){
 const rush=run.stage===2,ok=order[i]===0;
 $('.aids').hidden=true;$('#clues').hidden=true;
 document.querySelectorAll('.option').forEach((b,j)=>{b.disabled=true;if(order[j]===0)b.classList.add('right');else if(j===i)b.classList.add('wrong')});
 if(rush){
   if(ok)run.goal++;
   $('.labels span').textContent=question.cat+'　'+rushLabel();
   const won=rushWon(),over=won||!run.hp;
   if(over){timer=null;thaw()}
   phase='transition';
   const current=run;
   setTimeout(()=>{if(run!==current||phase!=='transition')return;
     if(over){if(won)between();else finish(false);Checkpoint.write()}else{ask();if(document.hidden)pause();Checkpoint.write()}
   },510);
 }else feedback(ok,i===-1?'时间到':null,question.why,()=>run.index<run.deck.length?ask():review?finish(true):between())
}
function feedback(ok,msg,text,fn){
 phase='feedback';timer=null;thaw();refreshSkill();
 const label=run.hp===0?'查看战绩':run.stage===0&&run.index<run.deck.length?'下一题':review?'查看练习结果':run.stage===1&&run.index<Rules.part(1).count?'下一组':'关卡结算';
 $('#feed').innerHTML=`<div class="feedback"><b class="${ok?'good':'bad'}">${msg||(ok?'回答正确':'回答错误')}${ok||review?'':run.blocked?'　肉垫护盾 · 免扣心':'　−1 颗爱心'}</b><p>${escapeHTML(text)}</p><button class="primary" data-act="next">${label}　→</button></div>`;
 after=()=>run.hp===0?finish(false):fn();
 if($('#feed').getBoundingClientRect().bottom>innerHeight)$('#feed').scrollIntoView({block:'end'})
}
function between(){
 if(run.step+1===run.route.length){finish(true);return}
 phase='between';confetti(18);
 const n=run.step+1,id=run.route[n];
 const info=Rules.describe(id,Rules.part(id))+(id===3?'<br>'+codePowers[hero].hint:'');
 const skipped=run.stage===3&&run.codeSkipped&&Rules.part(3).count===1;
 board(`<section class="mid">${I('flag',64)}<h2>第 ${n} 关${skipped?'已跳过':'通过！'}</h2><p>下一关 · ${names[id]}</p>
 <b>${info}</b>
 <button class="primary" data-act="next">进入第 ${n+1} 关　→</button></section>`);
 after=()=>enterStage(n)
}
function noteCode(p,status){
 const line=p.name+' · '+status;
 run.codeSummary=run.codeSummary?run.codeSummary+' ｜ '+line:line
}
function codeResult(p,hits,passed,reason){
 noteCode(p,!passed?'未通过':hits===10?'全部通过':'技能通关');
 if(!passed){run.total++;finish(false,reason||'编程时间到');return}
 record(true);nextCode()
}
function nextCode(){
 run.index++;
 if(run.index<Rules.part(3).count)Arena.challenge(level);
 else between()
}
const memoryIcons=[
 ['star','星星'],['gem','宝石'],['heart','爱心'],['coin','金币'],
 ['book','书本'],['flag','旗帜'],['dice','骰子'],['trophy','奖杯']
];
let memoryRound;
function memorySequence(size,count){
 // Keep the sequence varied even after exhausting a small set of symbols.
 if(!Number.isInteger(size)||size<1)throw RangeError('记忆元素不足');
 const choices=Array.from({length:size},(_,i)=>i),out=[],seen=new Set();
 while(out.length<count){
  const needNew=seen.size<size&&out.length-seen.size>=2;
  const available=choices.filter(i=>(!needNew||!seen.has(i))&&(size===1||out.at(-1)!==i||out.at(-2)!==i));
  const item=pick(available);out.push(item);seen.add(item)
 }
 return out
}
const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const memoryKinds={pictures:'图案',digits:'数字',letters:'字母'};
function memoryName(n,type){
 return type==='letters'?alphabet[n]:type==='digits'?String(n):memoryIcons[n][1]
}
function memoryAnswer(items,type){
 return items.map(n=>memoryName(n,type)).join(type==='pictures'?' → ':' ')||'未作答'
}
function slots(items,miss=-1){
 const {type}=memoryRound;
 return pattern.map((_,i)=>{
  const n=items[i],empty=n==null;
  const state=i===miss?'miss':!empty?'shown':i===items.length?'current':'';
  const name=empty?'空':memoryName(n,type);
  return `<div class="slot ${state}" aria-label="第 ${i+1} 格，${name}">${empty?'?':type==='pictures'?I(memoryIcons[n][0],44):name}</div>`
 }).join('')
}
function memory(saved=null){
 const recap=saved?.phase==='feedback',index=run.index-(recap?1:0);
 const mem=Rules.part(1),type=Rules.memoryType(mem,index),pictures=type==='pictures',letters=type==='letters';
 const count=mem.count,watch=pictures?mem.watch:mem.digitWatch??mem.watch,seconds=Rules.seconds(1,index);
 const kind=memoryKinds[type],length=saved?.memory.pattern.length??Rules.memoryLength(mem,index);
 const keys=pictures?memoryIcons.map((_,i)=>i):letters?Array.from('QWERTYUIOPASDFGHJKLZXCVBNM',c=>alphabet.indexOf(c)):[1,2,3,4,5,6,7,8,9,0];
 memoryRound={type,size:keys.length};
 phase='watch';typed=saved?.memory.typed??[];pattern=saved?.memory.pattern??memorySequence(keys.length,length);
 const tip=pictures?'把相邻的图案串成小故事，注意同一个图案可能出现两次。':letters?'每两三个字母读成一组，按原顺序输入，不区分大小写。':'分成两段来读，开头的 0 也要记住。';
 const shortcut=pictures?'点击图案或按数字键 1–8':letters?'键盘 A–Z · 不区分大小写':'键盘 0–9 · 支持数字小键盘';
 const label='第 '+(index+1)+' / '+count+' 组 · ';
 const tiles=keys.map(i=>`<button class="tile" data-choice="${i}" aria-label="${memoryName(i,type)}" disabled>${pictures?'<kbd>'+(i+1)+'</kbd>'+I(memoryIcons[i][0],36)+memoryIcons[i][1]:memoryName(i,type)}</button>`).join('');
 board(clock(label+'观察')+`
 <div class="memory-tip"><span>${levels[level].name} · ${kind}记忆</span><button data-act="memoHint" aria-expanded="false">提示 [${letters?'2':'H'}]</button></div>
 <div class="memo-text" hidden>${tip}</div>
 <h2 class="center" id="cue">记住这 ${length} ${type==='digits'?'位':'个'}${kind}</h2>
 <div class="slots${length>8?' long':''}" style="--columns:${Math.ceil(length/2)}">${slots(pattern)}</div>
 <div class="tiles ${type}">${tiles}</div>
 <div class="memory-keys">${shortcut} · 元素可重复</div>
 <div id="feed" aria-live="polite"></div>`);
 if(saved?.memory.hint)memoHint();
 if(recap)return showMemory(run.response.ok,run.response.late);
 function reveal(resuming=false){
  phase='recall';$('.labels span').textContent=label+'复原';
  $('.slots').innerHTML=slots(typed);$('#cue').textContent='按刚才的顺序输入'+kind;
  document.querySelectorAll('.tile').forEach(t=>t.disabled=false);
  if(resuming){
   const cells=document.querySelectorAll('.slot');
   for(const i of saved.memory.filled)cells[i]?.classList.add('filled')
  }else burnRage();
  begin(seconds*1000,()=>memoryEnd(false,true),resuming?saved.time:null)
 }
 if(saved?.phase==='recall')reveal(true);
 else begin(watch*1000,()=>reveal(),saved?.time)
}
function memoryKey(e){
 // An IME may report "Process" instead of the physical key.
 const k=e.key.length===1?e.key.toUpperCase():/^(Digit|Numpad)\d$|^Key[A-Z]$/.test(e.code)?e.code.slice(-1):'';
 const letters=memoryRound.type==='letters';
 if(k===(letters?'1':'Q')){e.preventDefault();cast();return}
 if(k===(letters?'2':'H')){e.preventDefault();memoHint();return}
 if(!k)return;
 let i=-1;
 if(letters)i=alphabet.indexOf(k);
 else if(memoryRound.type==='digits')i=/^\d$/.test(k)?Number(k):-1;
 else if(/^[1-8]$/.test(k))i=Number(k)-1;
 else if(/^[A-D]$/.test(k))i='ABCD'.indexOf(k);
 if(i<0)return;
 e.preventDefault();
 if(phase!=='recall')return;
 const tile=$('.tile[data-choice="'+i+'"]');
 tile?.animate?.([{background:'#ffdf63',transform:'translateY(3px)'},{background:'#fff',transform:'none'}],160);
 recall(i)
}
function recall(i){
 if(phase!=='recall'||i<0||i>=memoryRound.size)return;
 if(timer.end<=performance.now()||Timing.reason()){tick();return}
 const ok=pattern[typed.length]===i;typed.push(i);
 if(!ok||typed.length===pattern.length)memoryEnd(ok,false);
 else $('.slots').innerHTML=slots(typed)
}
function memoryEnd(ok,late){
 Timing.stop();timer=null;run.index++;record(ok);run.response={ok,late};
 if(!ok)run.log.push({sequence:pattern.slice(),memoryType:memoryRound.type,choice:memoryAnswer(typed,memoryRound.type)});
 showMemory(ok,late)
}
function showMemory(ok,late){
 const {type}=memoryRound,miss=ok?-1:late?typed.length:typed.length-1;
 $('#cue').textContent='正确顺序';$('.slots').innerHTML=slots(pattern,miss);
 $('.tiles').hidden=true;$('.memory-keys').hidden=true;
 $('.labels span').textContent='第 '+run.index+' / '+Rules.part(1).count+' 组 · 复盘';
 const answer=memoryAnswer(typed,type);
 const note=ok?'顺序完全正确！':'第 '+(miss+1)+' 格应为 '+memoryName(pattern[miss],type)+'。你的顺序为 '+answer;
 feedback(ok,late?'时间到':null,note,()=>run.index===Rules.part(1).count?between():memory())
}
function confetti(n){
 for(let j=0;j<n;j++){
  const s=document.createElement('i');s.className='confetti';s.style.left=Math.random()*98+'%';s.style.background=pick(['#ff5271','#ffe049','#47eeaa','#8665ea']);s.style.animationDelay=Math.random()*.55+'s';app.append(s);setTimeout(()=>s.remove(),2800)
 }
}
function finish(won,reason){
 Timing.stop();Timing.summarize();if(!review)Checkpoint.clear();
 timer=null;phase='result';const hp=run.hp;
 if(won&&!review)run.score+=hp*50;
 const high=!review&&run.score>best;
 if(high){best=run.score;save('best',best)}
 const label=review?'重练完成':won?'成功登顶！':reason||'爱心用完了';
 app.innerHTML=`<section class="board"><div class="panel mid"><div class="row">${I(hero,76)}${won?I('trophy',55):''}</div><h2>${label}</h2>
 ${review?'':`<div class="total">${run.score} 分</div>${Records.record(won,label)}`}
 ${run.codeSummary?'<b>ACM · '+escapeHTML(run.codeSummary)+'</b>':''}
 <div class="stats"><div>答对 / 作答<b>${run.hits}/${run.total}</b></div><div>最高连对<b>${run.max}</b></div><div>${review?'本组剩余':'到达关卡'}<b>${review?remainingPractice().length:run.step+1}</b></div></div>
 <div class="row"><button class="small" data-act="quit">返回首页</button>${review?'<button class="small" data-act="book">错题本</button>':'<button class="small" data-act="records">战绩</button>'}${run.log.length?'<button class="small" data-act="log">本局错题 ('+run.log.length+')</button>':''}</div>
 ${!review||remainingPractice().length?'<button class="primary" data-act="'+(review?'practice':'start')+'">'+(review?'继续重练':'再来一局')+'</button>':''}</div></section>`;
 if(won)confetti(46);window.scrollTo(0,0)
}
function log(){
 show('本局错题',run.log.map(({q,choice,sequence,digits,memoryType=digits?'digits':'pictures'})=>`<div class="review">${q?tags(q):''}<b>${q?escapeHTML(q.text):memoryKinds[memoryType]+'记忆'}</b>${q?codeBlock(q):''}<p class="bad">你的答案　${escapeHTML(choice)}</p><p class="good">正确答案　${q?escapeHTML(q.opts[0]):memoryAnswer(sequence,memoryType)}</p>${q?escapeHTML(q.why):''}</div>`).join(''),'返回战绩')
}
function next(){if(phase==='feedback'||phase==='between'){const fn=after;after=null;fn()}}
function memoHint(){const tip=$('.memo-text');tip.hidden=!tip.hidden;$('[data-act=memoHint]').setAttribute('aria-expanded',String(!tip.hidden))}
function quit(){
 if(!review)Checkpoint.clear();
 close();if(phase==='acm')Arena.leave();home()
}
const handlers={home:returnHome,settings:Rules.settings,records:Records.open,chooseHero:()=>roster(true),resume:Checkpoint.restore,park:returnHome,replace:()=>{close();start()},allBanks:()=>selectBanks(banks),noBanks:()=>selectBanks([]),acm:()=>Arena.lobby(),memoHint,start:Checkpoint.startNew,cast,roster,equip,book,help,practice:()=>{close();start(true)},pause,close,quit,next,log};
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b||b.disabled)return;
 let d=b.dataset;
 if(d.act==='slots'){
  if(Saves.state==='temporary')show('临时模式','<p>当前窗口无法持久保存。请在关闭或刷新前复制需要保留的代码。</p>');
  else Saves.choose()
 }
 else if(d.aid!=null){useAid(d.aid)}
 else if(d.module!=null&&phase==='home'){
  const id=+d.module;route=stageOrder.filter(i=>i===id?!route.includes(i):route.includes(i));
  saveRoute()
 }else if(d.level!=null&&phase==='home'){
  level=+d.level;save('level',level);refreshPlan();
  document.querySelectorAll('[data-level]').forEach((el,i)=>el.setAttribute('aria-pressed',i===level))
 }else if(d.preview!=null)previewSkill(d.preview);
 else if(d.hero!=null){
  candidate=d.hero;
  $('.skill-card').innerHTML=skillCard(candidate);
  modal.querySelectorAll('[data-hero]').forEach(t=>t.setAttribute('aria-pressed',t===b));
  modal.querySelector('[data-act="equip"]').textContent='使用'+heroes[candidate]
 }else if(d.mode!=null&&phase==='home')chooseBank(+d.mode);
 else if(d.choice!=null){if(phase==='recall')recall(+d.choice);else answer(+d.choice)}
 else if(handlers[d.act])handlers[d.act]()
});
document.addEventListener('keydown',e=>{
 if(document.body.classList.contains('website-modal')||phase==='arena'||phase==='acm'||e.repeat||e.ctrlKey||e.metaKey||e.altKey||modal.open||$('.slot-picker'))return;
 const k=e.key.toLowerCase(),i='1234abcd'.indexOf(k);
 if(k==='escape'){e.preventDefault();pause()}
 else if(phase==='watch'||phase==='recall')memoryKey(e);
 else if(k==='q')cast();
 else if(k==='h'&&$('#cue'))memoHint();
 else if(['h','r','x','f'].includes(k))useAid({h:'hint',r:'swap',x:'cut',f:'head'}[k]);
 else if(phase==='answer'&&i>=0&&i<8&&k.length===1)answer(i%4);
 else if(k===' '&&['feedback','between'].includes(phase)){e.preventDefault();next()}
});
Checkpoint.listen();
home();const redraw=ART.landscape($('#world'),()=>performance.now()<jumpUntil,()=>hero);
