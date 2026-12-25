// Three resizable boundaries. Persist proportions independently for wide and stacked layouts.
const DeskLayout=(()=>{
 function attach(root){
  const query=s=>root.querySelector(s);
  const source=query('.source'),input=query('#stdin'),output=query('#result');
  const column=query('.split-columns'),consoleGrip=query('.split-console'),io=query('.split-io');
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const compact=()=>matchMedia('(max-width:960px)').matches;
  const stacked=()=>matchMedia('(max-width:760px)').matches;
  const settings=read('desk-layout',{})||{};
  const key=g=>g===column?'paper':g===io?(stacked()?'stack':'input'):(stacked()?'short':compact()?'medium':'height');
  function apply(g,value){
   const vertical=g===column||g===io&&!stacked();
   const width=query('.columns').clientWidth;
   const bounds=g===column?[Math.max(25,30000/width),Math.min(65,100-45600/width)]:g===io?[28,72]:[0,100];
   const n=clamp(value,...bounds);
   g.setAttribute('aria-orientation',vertical?'vertical':'horizontal');
   g.setAttribute('aria-valuemin',Math.round(bounds[0]));
   g.setAttribute('aria-valuemax',Math.round(bounds[1]));
   g.setAttribute('aria-valuenow',Math.round(n));
   if(g===column)root.style.setProperty('--paper-width',n+'%');
   else if(g===io){
    root.style.setProperty('--input-width',n+'%');
    root.style.setProperty('--input-ratio',n/100)
   }else{
    const current=input.offsetHeight+(stacked()?output.offsetHeight:0);
    const total=source.offsetHeight+current;
    const low=stacked()?210:96,high=Math.max(low,total-165);
    const px=Math.round(low+(high-low)*(1-n/100));
    root.style.setProperty('--io-size',px+'px');
    if(compact())root.style.setProperty('--source-size',(total-px)+'px');
    g.setAttribute('aria-valuetext','调试区 '+px+' 像素')
   }
   return n
  }
  function range(g){
   if(g===column)return query('.columns').clientWidth;
   if(g===io)return stacked()?input.offsetHeight+output.offsetHeight:query('.io-grid').clientWidth;
   return Math.max(1,source.offsetHeight+input.offsetHeight+(stacked()?output.offsetHeight-210:-96)-165)
  }
  function reset(){
   for(const name of ['--io-size','--source-size','--input-ratio','--input-width','--paper-width'])root.style.removeProperty(name);
   for(const g of [column,consoleGrip,io]){
    if(g===column&&compact())continue;
    const initial=g===column?43:g===io?50:100*(source.offsetHeight-165)/range(g);
    apply(g,Number.isFinite(settings[key(g)])?settings[key(g)]:initial)
   }
  }
  for(const g of [column,consoleGrip,io]){
   let drag;
   const axis=e=>g.getAttribute('aria-orientation')==='horizontal'?e.clientY:e.clientX;
   const value=()=>Number(g.getAttribute('aria-valuenow'));
   const change=v=>{settings[key(g)]=apply(g,v)};
   const persist=()=>save('desk-layout',settings);
   g.title=g.getAttribute('aria-label')+' · 拖动调整，双击复位';
   g.onpointerdown=e=>{
    if(e.button!==0||drag)return;
    g.setPointerCapture(e.pointerId);g.classList.add('moving');
    drag={pointer:e.pointerId,pos:axis(e),value:value(),span:range(g)};
    e.preventDefault()
   };
   g.onpointermove=e=>{
    if(drag?.pointer===e.pointerId)change(drag.value+(axis(e)-drag.pos)*100/drag.span)
   };
   g.onlostpointercapture=()=>{drag=null;g.classList.remove('moving');persist()};
   g.ondblclick=()=>{delete settings[key(g)];reset();persist()};
   g.onkeydown=e=>{
    const keys=g.getAttribute('aria-orientation')==='horizontal'?['ArrowUp','ArrowDown']:['ArrowLeft','ArrowRight'];
    if(!keys.includes(e.key))return;
    e.preventDefault();change(value()+(e.key===keys[0]?-3:3));persist()
   }
  }
  reset();window.addEventListener('resize',reset);
  return ()=>window.removeEventListener('resize',reset)
 }
 return {attach}
})();
