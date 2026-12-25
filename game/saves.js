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
 const prefix=owner?owner+slot+':v1:':slot===1?'brain-quest-v1-':'brain-quest-local-'+slot+'-v1-';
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
  else store.setItem(prefix+k,raw)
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
 function choose(locked=false){
  const title=locked?'存档 '+slot+' 正在其他窗口使用':'本机存档 '+slot;
  const line=locked?'可以换一个存档继续玩，或关闭原窗口后重试。':'每个存档分别保留闯关进度、草稿、错题和战绩。'+(owner?'':'存档 1 沿用原有记录。');
  const buttons=Array.from({length:6},(_,j)=>'<button class="small" data-slot="'+(j+1)+'" '+(slot===j+1?'disabled':'')+'>存档 '+(j+1)+'</button>').join('');
  const dlg=document.createElement('dialog');dlg.className='slot-picker';
  dlg.innerHTML='<h2>'+title+'</h2><p>'+line+'</p><div>'+buttons+'</div><button class="primary">'+(locked?'重试':'返回')+'</button>';
  document.body.append(dlg);
  dlg.oncancel=e=>{if(locked)e.preventDefault()};
  dlg.onclose=()=>dlg.remove();
  dlg.onclick=e=>{
   const b=e.target.closest('button');if(!b)return;
   if(b.dataset.slot){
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
 document.addEventListener('DOMContentLoaded',()=>{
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
