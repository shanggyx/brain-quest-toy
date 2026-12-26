// Hold one browser lock per local profile, covering all keys including deletions.
// Anonymous local slots never serve as a platform account identifier.
const Saves=(()=>{
 // Optional host-provided identity, fixed for the lifetime of this document.
 // A Toy host must resolve consent before loading the game. Never read IDs from the URL.
 const profile=globalThis.brainQuestProfile;
 const identified=typeof profile?.toyOpenId==='string'&&profile.toyOpenId.trim()&&
  typeof profile.toy==='string'&&profile.toy.trim();
 const owner=identified?'brain-quest-toy:'+encodeURIComponent(profile.toy)+':'+encodeURIComponent(profile.toyOpenId)+':':'';
 const slotKey=owner?owner+'slot':'brain-quest-local-slot';
 let slot=1,store;
 try{
  slot=Number(sessionStorage.getItem(slotKey))||1;
  if(!Number.isInteger(slot)||slot<1||slot>6)slot=1;
  if(navigator.locks&&(profile===undefined||owner))store=window.localStorage
 }catch{}
 const prefixFor=n=>owner?owner+n+':v1:':n===1?'brain-quest-v1-':'brain-quest-local-'+n+'-v1-';
 const prefix=prefixFor(slot);
 const initial=new Map(),pending=new Map();
 let state='opening',release;
 const app=document.querySelector('#app');
 app.inert=true;app.style.visibility='hidden';
 function get(k,def){
  if(state==='blocked'||state==='closed')return def;
  if(pending.has(k))return JSON.parse(pending.get(k))??def;
  if(!store)return def;
  try{
   const raw=store.getItem(prefix+k);
   if(state==='opening')initial.set(k,raw);
   return JSON.parse(raw)??def
  }catch{return def}
 }
 function write(k,value){
  if(state==='blocked'||state==='closed')throw Error('存档未解锁');
  const raw=value===null?null:JSON.stringify(value);
  if(state==='opening'||state==='temporary'){pending.set(k,raw);return}
  if(raw===null)store.removeItem(prefix+k);
  else store.setItem(prefix+k,raw);
  globalThis.Cloud?.changed(slot,k)
 }
 function reveal(){
  signal(state);
  app.inert=false;app.style.visibility='';
  if(state==='temporary'){
   const warning=document.createElement('div');
   warning.className='save-warning';warning.textContent='临时模式 · 无法启用独立存档，关闭或刷新后进度会丢失';
   document.body.append(warning)
  }
 }
 // Preview only this player's six slots. Count draft keys without loading source code.
 function slotCard(n,locked,keys){
  const base=prefixFor(n),current=n===slot;
  function load(key){
   try{return JSON.parse(store.getItem(base+key))}catch{return null}
  }
  const count=key=>{const list=load(key);return Array.isArray(list)?list.length:0};
  const drafts=keys.filter(k=>k.startsWith(base)&&/^(?:code-(?:\d+|q-[a-zA-Z0-9-]+)|ranked-code-[0-5])-(py|cpp)$/.test(k.slice(base.length))).length;
  const records=count('records'),wrong=count('wrong'),passed=Challenges.wins(load('acm-pass')).size;
  const legacy=Number(load('legacy-score')??load('best'))||0;
  const s=load('run-v1'),r=s?.run;
  const active=Array.isArray(r?.route)&&r.route.length&&Number.isInteger(r.step)&&r.step>=0&&r.step<r.route.length&&
   Number.isInteger(r.stage)&&names[r.stage]&&Number.isInteger(s.level)&&levels[s.level]&&Object.keys(heroes).includes(s.hero);
  const saved=active?s.hero:load('hero'),character=Object.keys(heroes).includes(saved)?saved:'cat';
  const badge=current?(locked?'其他窗口使用中':'当前使用'):'切换 ›';
  let progress='暂无可续玩的闯关';
  if(active){
   const left=r.time?.totalLeft;
   const clock=Number.isFinite(left)?' · 整局剩余 '+Timing.fmt(Math.max(0,left)):'';
   progress='<b>第 '+(r.step+1)+' / '+r.route.length+' 关 · '+names[r.stage]+' · '+levels[s.level].name+'</b>'+
    '<span>'+(Number(r.score)||0)+' 分'+clock+'</span>'
  }else if(s)progress='有闯关存档，无法预览';
  else if(!records&&legacy>0)progress='旧版最高分 '+legacy+' 分';
  else if(!records&&!wrong&&!passed&&!drafts)progress='暂无闯关和练习记录';
  const stats=records||wrong||passed||drafts||active?
   '<span class="slot-stats"><span>战绩 '+records+' 局 · 错题 '+wrong+' 道</span><span>ACM 已通过 '+passed+' 题 · 练习草稿 '+drafts+' 份</span></span>':'';
  return '<button class="slot-card" data-slot="'+n+'" '+(current?'disabled':'')+'>'+
   '<span class="slot-head">'+I(character,32)+'存档 '+n+'<small>'+heroes[character]+'</small><strong>'+badge+'</strong></span>'+
   '<span class="slot-progress">'+progress+'</span>'+stats+'</button>'
 }
 function choose(locked=false){
  const title=locked?'存档 '+slot+' 正在其他窗口使用':'切换本机存档';
  const line=locked?'可以换一个存档继续玩，或关闭原窗口后重试。':'每档自动保存 1 局闯关，战绩、错题和练习草稿各自独立。切换不会覆盖原档。';
  let keys=[];
  try{keys=Object.keys(store)}catch{}
  const buttons=Array.from({length:6},(_,j)=>slotCard(j+1,locked,keys)).join('');
  const dlg=document.createElement('dialog');dlg.className='slot-picker';
  dlg.setAttribute('aria-labelledby','slot-title');
  dlg.innerHTML='<h2 id="slot-title">'+title+'</h2><p>'+line+'</p>'+
   '<details><summary>每个存档会保存什么？</summary>'+
   '<p><b>可续玩 1 局</b>　自动保存关卡、当前题目、得分、爱心、剩余时间、技能使用情况和本局代码。回到首页点「继续上一局」即可恢复。确认开新局会覆盖这一局。</p>'+
   '<p><b>跨局保留</b>　最近 200 局战绩、错题本、ACM 通过记录和练习草稿，以及角色、关卡设置和音乐偏好。每题的 Python 和 C++ 草稿分开计数。</p>'+
   '<p>'+(globalThis.Site?.user?.syncEnabled?'切换到对应档位时会同步本档数据，请留意首页同步状态。':'数据只保存在本机当前浏览器，清除网站数据会丢失。')+(owner?'':'存档 1 沿用旧版记录。')+'</p></details>'+
   '<div class="slot-grid">'+buttons+'</div><button class="primary">'+(locked?'重试':'返回首页')+'</button>';
  document.body.append(dlg);
  dlg.oncancel=e=>{if(locked)e.preventDefault()};
  dlg.onclose=()=>dlg.remove();
  dlg.onclick=async e=>{
   const b=e.target.closest('button');if(!b)return;
   if(b.dataset.slot){
    if(globalThis.Cloud)await Cloud.flush(false);
    try{sessionStorage.setItem(slotKey,b.dataset.slot)}catch{dlg.querySelector('p').textContent='浏览器已禁用窗口存储，无法切换。';return}
    location.reload()
   }else if(locked)location.reload();else dlg.close()
  };
  dlg.showModal()
 }
 function temporary(){
  if(state!=='opening')return;
  state='temporary';store=null;initial.clear();reveal()
 }
 function request(){
  if(!store)return temporary();
  navigator.locks.request(prefix+'writer',{ifAvailable:true},lock=>{
   if(state!=='opening')return;
   if(!lock){
    state='blocked';initial.clear();pending.clear();signal(state);choose(true);return
   }
   // A different window may have finished while our scripts were loading.
   for(const [k,v] of initial)if(store.getItem(prefix+k)!==v){location.reload();return}
   initial.clear();state='ready';
   for(const [k,raw] of pending)try{write(k,JSON.parse(raw))}catch{}
   pending.clear();
   const held=new Promise(resolve=>{release=resolve});
   reveal();return held
  }).catch(temporary)
 }
 // Wait for all startup reads and script-defined event handlers before exposing the UI.
 let signal;
 const ready=new Promise(resolve=>{signal=resolve});
 document.addEventListener(globalThis.Site?'quest-scripts-ready':'DOMContentLoaded',()=>{
  request();
  window.addEventListener('pagehide',()=>{
   // Checkpoint's final write runs first.
   if(state==='ready'){state='closed';release()}
  })
 },{once:true});
 window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
 return {get,write,slot,choose,ready,get state(){return state}}
})();
function read(key,def){return Saves.get(key,def)}
function save(key,value){try{Saves.write(key,value);return true}catch{return false}}
