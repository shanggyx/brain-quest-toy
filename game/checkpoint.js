// One local checkpoint per game. Timers are durations; time away is never charged.
const Checkpoint=(()=>{
 const key='brain-quest-v1-run-v1';
 let active=false,failed=false;
 const load=()=>read('run-v1',null);
 function card(){
  const s=load();
  if(!s||!heroes[s.hero]||!levels[s.level]||!s.run?.route?.length)return '';
  const r=s.run,ms=s.code?.left??s.time?.left;
  const seconds=Math.ceil(Math.max(0,ms)/1000);
  const clock=ms==null?'':String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');
  const state=s.code?.done?(s.code.success?'已通过':'已超时'):s.phase==='between'?'待进入下一关':s.phase==='feedback'?'查看解析':clock;
  return `<button class="continue-run" data-act="resume">${I(s.hero,40)}<span><b>继续上一局 · ${names[r.stage]}</b><small>${heroes[s.hero]} · ${levels[s.level].name} · 第 ${+r.step+1} / ${r.route.length} 关 · ${+r.score} 分</small></span><strong>${state}</strong> ❯</button>`
 }
 function beginRun(){active=true;failed=false}
 function clear(){
  if(!active)return;
  active=false;
  try{localStorage.removeItem(key)}catch{}
 }
 function snapshot(){
  Timing.sync();
  const state={hero,level,mode,mix,phase,run:{...run,seen:[...run.seen],
   deck:run.deck?.map(q=>q.id),log:run.log.map(e=>({...e,q:e.q?.id}))}};
  const now=paused?delay:performance.now();
  if(timer)state.time={left:Math.max(0,timer.end-Math.max(now,timer.hold)),hold:Math.max(0,timer.hold-now)};
  if(phase==='acm')state.code=Arena.snapshot(paused?performance.now()-delay:0);
  if(phase==='answer'||phase==='feedback'&&run.stage===0){
   state.quiz={order,cut:Array.from(document.querySelectorAll('.option.cut'),b=>+b.dataset.choice),
    hint:!$('#hint').hidden,head:!$('#head').hidden}
  }
  if(run.stage===1&&phase!=='between'){
   state.memory={pattern,typed,hint:!$('.memo-text').hidden,
    filled:Array.from(document.querySelectorAll('.slot'),(b,i)=>b.classList.contains('filled')?i:-1).filter(i=>i>=0)}
  }
  return state
 }
 function write(){
  if(!active||!run||review||phase==='result')return false;
  const state=snapshot();
  try{
   localStorage.setItem(key,JSON.stringify(state));failed=false
  }catch{
   // Large custom input can exceed the browser quota. Keep the program first.
   failed=true;
   if(state.code){
    delete state.code.stdin;delete state.code.output;
    try{localStorage.setItem(key,JSON.stringify(state))}catch{}
   }
  }
  const status=$('#saved');
  if(status)status.textContent=failed?'存档空间不足，请备份代码':'本局已自动保存';
  return !failed
 }
 function restore(){
  const s=load();if(!s)return home();
  const find=id=>rows.find(q=>q.id===id);
  run={...s.run,seen:new Set(s.run.seen),deck:s.run.deck?.map(find),
   log:s.run.log.map(e=>({...e,q:e.q?find(e.q):undefined}))};
  hero=s.hero;level=s.level;route=run.route.slice();
  const stored=Array.isArray(s.mix)?s.mix.filter(i=>banks.includes(i)):[];
  mix=stored.length?stored:banks.includes(s.mode)?[s.mode]:route.some(isQuiz)?banks.slice():[];
  mode=mix.length===1?mix[0]:0;
  if(stageOrder.filter(i=>route.includes(i)).join()!==route.join())stageOrder=[...route,...stageOrder.filter(i=>!route.includes(i))];
  review=false;paused=false;timer=null;after=null;
  beginRun();Timing.init(true);
  if(!s.run.time){
   // Earlier checkpoints stored only the current countdown.
   if(run.stage===2&&s.time)run.time.stageLeft=s.time.left;
   if(s.code&&s.code.left>run.time.stageLeft)Timing.bonus(s.code.left-run.time.stageLeft)
  }
  if(s.phase==='acm')Arena.challenge(level,s.code);
  else if(s.phase==='between')between();
  else if(run.stage===1)memory(s);
  else if(s.phase==='transition'&&(!run.hp||rushWon())){if(rushWon())between();else finish(false)}
  else ask(false,s)
  write()
 }
 function park(){
  if(!write()){
   $('#pause-notice').textContent='无法完整保存。请检查浏览器存储空间，或先复制代码和自测输入。';return
  }
  active=false;quit()
 }
 function startNew(){
  if(!load())return start();
  show('开始新一局？','<p>开始后会覆盖上一局的存档，包括代码和剩余时间。</p><button class="small" data-act="replace">确认开始新一局</button>','保留上一局')
 }
 function listen(){
  // Save after the game handlers, including keyboard shortcuts and custom editor input.
  document.addEventListener('click',write);
  document.addEventListener('keydown',e=>{if(phase!=='acm')write()});
  document.addEventListener('input',e=>{if(e.target.matches('#src,#stdin'))write()});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)write()});
  window.addEventListener('pagehide',write);
  setInterval(()=>{if(active&&!paused&&(timer||phase==='acm'))write()},1000)
 }
 return {card,beginRun,clear,restore,park,startNew,write,listen}
})();
