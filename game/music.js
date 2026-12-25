// A single player survives every screen and question change.
const Music=(()=>{
 const key='brain-quest-v1-music';
 // Index 0 is the lobby. Other entries follow module IDs, not route positions.
 const songs=[
  ['meadow-bgm','草地漫步','首页 · 木琴'],
  ['clockwork','晴空列车','限时答题 · 波萨诺瓦'],
  ['lantern','萤火星河','闪现记忆 · 钟琴'],
  ['dash','云端冲刺','题海冲刺 · 街机电子'],
  ['library','深夜代码','ACM 编程 · 低保真爵士']
 ];
 const modes={stage:'跟随关卡',list:'列表循环',shuffle:'随机播放',one:'单曲循环'};
 let mode='stage',current=0,sceneIndex=0,queue=[],history=[],generation=0;
 let volume=25,muted=false,started=false,blocked=false,failed=false;
 try{
  const saved=JSON.parse(localStorage.getItem(key));
  if(saved&&Number.isInteger(saved.volume)&&saved.volume>0&&saved.volume<=100){
   volume=saved.volume;muted=saved.muted===true;
   if(Object.hasOwn(modes,saved.mode))mode=saved.mode;
   if(mode!=='stage'&&Number.isInteger(saved.current)&&songs[saved.current])current=saved.current
  }
 }catch{}
 const track=new Audio();
 track.id='soundtrack';track.loop=true;track.preload='none';track.volume=volume/100;
 function setLoop(){track.loop=mode==='stage'||mode==='one'}
 function source(){return window.engineRoot+songs[current][0]+'.mp3'}
 setLoop();track.src=source();document.body.append(track);
 function select(index){
  if(index!==current||failed){
   generation++;failed=false;current=index;
   track.pause();track.src=source()
  }else if(track.ended)track.currentTime=0;
  save()
 }
 function scene(stage){
  const next=stage+1;
  if(sceneIndex===next)return;
  sceneIndex=next;
  if(mode==='stage')select(sceneIndex)
 }
 function step(dir){
  if(mode!=='shuffle')return select((current+dir+songs.length)%songs.length);
  if(dir<0&&history.length){
   queue.push(current);return select(history.pop())
  }
  if(!queue.length){
   queue=songs.map((_,i)=>i).filter(i=>i!==current);
   for(let i=queue.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [queue[i],queue[j]]=[queue[j],queue[i]]
   }
  }
  history.push(current);if(history.length>50)history.shift();
  select(queue.pop())
 }
 track.addEventListener('ended',()=>{if(!track.loop&&track.ended)step(1)});
 const on=()=>!muted&&!failed;
 function button(){
  return `<div class="music">
   <button class="tool music-open" type="button" title="背景音乐与音量" aria-label="背景音乐" aria-expanded="false" data-muted="${!on()}"><svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" shape-rendering="crispEdges"><path fill="currentColor" d="M8 4h5V3h5V2h4v15h-1v2h-2v1h-4v-1h-1v-4h2v-1h3V8h-4v1h-4v10h-1v2H8v1H4v-1H2v-4h1v-1h2v-1h3Z"/><path class="slash" stroke="#cf3847" stroke-width="3" d="M2 2l20 20"/></svg></button>
   <div class="music-panel" hidden>
    <div><strong aria-live="polite">${songs[current][1]}</strong><button type="button" class="music-mute">${muted?'开启':'静音'}</button></div>
    <div class="music-skip"><button type="button" data-skip="-1" aria-label="上一首">◀</button>
     <select class="music-song" aria-label="选择曲目">${songs.map((s,i)=>`<option value="${i}" ${current===i?'selected':''}>${i+1}. ${s[1]}</option>`).join('')}</select>
     <button type="button" data-skip="1" aria-label="下一首">▶</button></div>
    <div class="music-modes" role="group" aria-label="播放模式">${Object.entries(modes).map(([k,label])=>`<button type="button" data-playback="${k}" aria-pressed="${mode===k}">${label}</button>`).join('')}</div>
    <label>音量 <input aria-label="背景音乐音量" type="range" min="0" max="100" value="${muted?0:volume}"><output>${muted?0:volume}%</output></label>
    <small role="status">${failed?'音乐未加载，请检查离线包':'纯音乐 · 循环播放'}</small>
   </div></div>`
 }
 function paint(){
  for(const box of document.querySelectorAll('.music')){
   box.querySelector('.music-open').dataset.muted=!on();
   box.querySelector('strong').textContent=songs[current][1];
   box.querySelector('select').value=current;
   for(const b of box.querySelectorAll('[data-playback]'))b.setAttribute('aria-pressed',b.dataset.playback===mode);
   box.querySelector('.music-mute').textContent=muted?'开启':'静音';
   box.querySelector('input').value=muted?0:volume;
   box.querySelector('output').textContent=(muted?0:volume)+'%';
   box.querySelector('small').textContent=failed?'音乐未加载，请检查离线包':muted?'已静音':songs[current][2]+(mode==='stage'&&current!==sceneIndex?' · 下关自动切换':'')
  }
 }
 function sync(){
  track.volume=volume/100;
  if(!started||blocked||document.hidden||!on()){track.pause();return}
  const token=generation;
  if(track.paused)track.play().catch(e=>{
   if(token!==generation)return;
   if(e.name==='NotAllowedError')started=false;
   else if(e.name!=='AbortError'){failed=true;paint()}
  })
 }
 function save(){
  try{localStorage.setItem(key,JSON.stringify({volume,muted,mode,current}))}catch{}
  paint();sync()
 }
 function unlock(){
  if(!started){started=true;sync()}
 }
 function close(except){
  for(const box of document.querySelectorAll('.music'))if(box!==except){
   box.querySelector('.music-panel').hidden=true;
   box.querySelector('.music-open').setAttribute('aria-expanded','false')
  }
 }
 function place(panel){
  panel.style.left='0px';
  const r=panel.getBoundingClientRect();
  panel.style.left=Math.min(0,document.documentElement.clientWidth-r.right-10)+'px'
 }
 window.addEventListener('resize',()=>document.querySelectorAll('.music-panel:not([hidden])').forEach(place));
 document.addEventListener('click',e=>{
  unlock();
  const box=e.target.closest('.music');close(box);
  if(!box)return;
  const panel=box.querySelector('.music-panel'),opener=box.querySelector('.music-open');
  if(opener.contains(e.target)){
   panel.hidden=!panel.hidden;opener.setAttribute('aria-expanded',String(!panel.hidden));
   if(!panel.hidden){place(panel);paint()}
  }else if(e.target.dataset.skip){
   step(Number(e.target.dataset.skip))
  }else if(e.target.dataset.playback){
   mode=e.target.dataset.playback;queue=[];history=[];setLoop();
   select(mode==='stage'?sceneIndex:current)
  }else if(e.target.closest('.music-mute')){
   muted=!muted;save()
  }
 },true);
 document.addEventListener('change',e=>{
  if(!e.target.matches('.music-song'))return;
  queue=[];history=[];select(Number(e.target.value))
 });
 document.addEventListener('input',e=>{
  if(!e.target.matches('.music input'))return;
  const n=Number(e.target.value);muted=n===0;if(n)volume=n;
  started=true;save()
 });
 document.addEventListener('keydown',e=>{
  unlock();
  if(e.key==='Escape'&&document.querySelector('.music-panel:not([hidden])')){
   e.preventDefault();e.stopImmediatePropagation();close();document.querySelector('.music-open')?.focus()
  }else if(e.target.matches('.music-song')||e.target.closest('.music')&&[' ','Enter','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Home','End'].includes(e.key))e.stopImmediatePropagation()
 },true);
 document.addEventListener('visibilitychange',sync);
 window.addEventListener('pagehide',()=>track.pause());
 window.addEventListener('pageshow',sync);
 return {button,scene,pause(value){blocked=value;close();sync()}}
})();
