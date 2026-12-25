// Scoped to the ACM source textarea. The most recent range is the native
// selection. Extra ranges use the syntax layer for accurate glyph geometry.
function editorCommands(t,paint,{edit,dismiss,lineStart,lineEnd,width,unit,language}){
 const layer=document.createElement('div'),count=document.createElement('span');
 layer.className='extra-ranges';layer.setAttribute('aria-hidden','true');
 count.className='range-count';count.setAttribute('role','status');count.hidden=true;
 t.parentElement.append(layer,count);
 let ranges=[],whole=false,changing=false,copied=null;
 const selection=()=>({a:t.selectionStart,b:t.selectionEnd});
 const same=(x,y)=>x.a===y.a&&x.b===y.b;
 const word=c=>!!c&&/[\p{L}\p{N}\p{M}_]/u.test(c);
 const valid=()=>ranges.length&&same(ranges.at(-1),selection());
 function clear(){
  ranges=[];whole=false;count.hidden=true;layer.replaceChildren()
 }
 function locate(){
  // Consume offsets in order, walking the text nodes only once per repaint.
  const walk=document.createTreeWalker(paint,NodeFilter.SHOW_TEXT);
  let node=walk.nextNode(),offset=0;
  return pos=>{
   while(node&&offset+node.length<=pos){offset+=node.length;node=walk.nextNode()}
   return node?[node,pos-offset]:[paint,paint.childNodes.length]
  }
 }
 function draw(reveal=false){
  layer.replaceChildren();count.hidden=ranges.length<2;
  if(!ranges.length)return;
  count.textContent=ranges.length+' 处 · Esc 退出';
  const box=t.getBoundingClientRect(),point=locate(),fragment=document.createDocumentFragment();
  let focus;
  for(const r of [...ranges].sort((x,y)=>x.a-y.a)){
   const range=document.createRange();
   range.setStart(...point(r.a));range.setEnd(...point(r.b));
   if(r===ranges.at(-1)){
    focus=range.getBoundingClientRect();continue
   }
   for(const rect of range.getClientRects()){
    if(rect.bottom<box.top||rect.top>box.bottom||rect.right<box.left||rect.left>box.right)continue;
    const span=document.createElement('i');
    span.className=r.a===r.b?'extra-caret':'extra-selection';
    Object.assign(span.style,{left:(rect.left-box.left)+'px',top:(rect.top-box.top)+'px',
     width:Math.max(2,rect.width)+'px',height:rect.height+'px'});
    fragment.append(span)
   }
  }
  layer.append(fragment);
  if(reveal&&focus?.height){
   if(focus.top<box.top+4)t.scrollTop-=box.top+8-focus.top;
   else if(focus.bottom>box.top+t.clientHeight-5)t.scrollTop+=focus.bottom-box.top-t.clientHeight+12;
   if(focus.left<box.left)t.scrollLeft-=box.left-focus.left+8;
   else if(focus.right>box.left+t.clientWidth)t.scrollLeft+=focus.right-box.left-t.clientWidth+8
  }
 }
 function select(list){
  ranges=list;
  const last=ranges.at(-1);
  t.setSelectionRange(last.a,last.b);dismiss();draw(true)
 }
 function addNext(){
  if(!valid())clear();
  const s=t.value,{a,b}=selection();
  if(a===b){
   let l=a,r=a;
   while(word(s[l-1]))l--;
   while(word(s[r]))r++;
   if(l===r)return;
   whole=true;select([{a:l,b:r}]);return
  }
  if(!ranges.length)ranges=[{a,b}];
  const needle=s.slice(a,b);
  // Search to EOF, then wrap once. Never include overlapping occurrences.
  const taken=new Set(ranges.map(r=>r.a));
  for(const [from,to] of [[b,s.length],[0,a]]){
   let i=from;
   while((i=s.indexOf(needle,i))>=0&&i+needle.length<=to){
    const end=i+needle.length;
    if(!taken.has(i)&&(!whole||!word(s[i-1])&&!word(s[end]))&&
       !ranges.some(r=>r.a<end&&r.b>i)){
     select([...ranges,{a:i,b:end}]);return
    }
    i++
   }
  }
  dismiss()
 }
 function indentation(s,i,back){
  const prefix=s.slice(lineStart(s,i),i);
  if(prefix.trim()||width(prefix)%unit.length)return 0;
  return (back?prefix.endsWith(unit):s.startsWith(unit,i))?unit.length:0
 }
 function lineBlock(){
  const s=t.value,{a,b}=selection(),dir=t.selectionDirection;
  // A selection ending at column zero does not include that new line.
  const l=lineStart(s,a),r=lineEnd(s,b>a&&s[b-1]==='\n'?b-1:b);
  return {s,a,b,dir,l,r,block:s.slice(l,r)}
 }
 function duplicateLines(down){
  const {s,a,b,dir,l,r,block}=lineBlock();
  const shift=down?block.length+1:0;
  const pos=down?r:l;
  edit(pos,pos,down?'\n'+block:block+'\n',a+shift,Math.min(s.length+block.length+1,b+shift),dir)
 }
 function commentLines(){
  const {a,b,dir,l,r,block}=lineBlock(),mark=language()==='py'?'#':'//';
  const rows=block.split('\n'),nonblank=rows.filter(row=>row.trim());
  const removing=nonblank.length>0&&nonblank.every(row=>row.trimStart().startsWith(mark));
  let offset=l,start=a,end=b;
  const text=rows.map(row=>{
   const n=row.match(/^[ \t]*/)[0].length,at=offset+n;
   offset+=row.length+1;
   if(n===row.length&&nonblank.length)return row;
   const remove=removing?mark.length+Number(row[n+mark.length]===' '):0;
   const prefix=removing?'':mark+' ';
   const shift=pos=>pos<at?0:prefix.length-Math.min(remove,pos-at);
   if(a===b||a!==l)start+=shift(a);
   end+=shift(b);
   return row.slice(0,n)+prefix+row.slice(n+remove)
  }).join('\n');
  edit(l,r,text,start,end,dir)
 }
 function moveLines(down){
  const {s,a,b,dir,l,r,block}=lineBlock();
  if(down?r===s.length:l===0)return;
  const start=down?l:lineStart(s,l-1),end=down?lineEnd(s,r+1):r;
  const neighbor=down?s.slice(r+1,end):s.slice(start,l-1);
  const shift=(neighbor.length+1)*(down?1:-1);
  edit(start,end,down?neighbor+'\n'+block:block+'\n'+neighbor,a+shift,Math.min(s.length,b+shift),dir)
 }
 // Replace a single bounding interval so a synchronized edit is undoable
 // in one operation, even when the active range has wrapped to the top.
 function replaceMany(text,back=null){
  const s=t.value,sorted=[...ranges].sort((x,y)=>x.a-y.a);
  const changes=[];
  for(const r of sorted){
   let {a,b}=r;
   if(a===b&&back!==null){
    if(back&&a)a-=indentation(s,a,true)||(/[\uDC00-\uDFFF]/.test(s[a-1])?2:1);
    if(!back&&b<s.length)b+=indentation(s,b,false)||(/[\uD800-\uDBFF]/.test(s[b])?2:1)
   }
   const prev=changes.at(-1);
   if(prev&&a<prev.b){prev.b=Math.max(prev.b,b);prev.refs.push(r)}
   else changes.push({a:Math.max(0,a),b:Math.min(s.length,b),refs:[r]})
  }
  const start=changes[0].a,end=changes.at(-1).b;
  let value='',pos=start;
  const updated=new Map();
  for(const c of changes){
   value+=s.slice(pos,c.a)+text;pos=c.b;
   const caret=start+value.length;
   for(const r of c.refs)updated.set(r,caret)
  }
  if(s.length+value.length-(end-start)>t.maxLength)return;
  const next=[...new Set(ranges.map(r=>updated.get(r)))].map(a=>({a,b:a}));
  changing=true;
  try{
   if(value!==s.slice(start,end))edit(start,end,value,next.at(-1).a);
   if(next.length>1)select(next);else clear()
  }finally{changing=false}
 }
 const marker='application/x-toy-quiz-line';
 function clipboardLine(e,cut){
  const {s,a,l,r,block}=lineBlock();
  const mode=!cut?'copy':r<s.length?'cut':l?'last':'only';
  copied={text:block+'\n',mode};
  e.clipboardData.setData('text/plain',copied.text);
  e.clipboardData.setData(marker,mode);e.preventDefault();
  if(!cut||!s.length)return;
  clear();dismiss();
  if(r<s.length)edit(l,r+1,'',l+Math.min(a-l,lineEnd(s,r+1)-r-1));
  else edit(Math.max(0,l-1),r,'')
 }
 t.addEventListener('copy',e=>{
  copied=null;
  if(t.selectionStart===t.selectionEnd&&e.clipboardData)clipboardLine(e,false)
 });
 t.addEventListener('cut',e=>{
  copied=null;
  if(t.readOnly||!e.clipboardData)return;
  if(t.selectionStart===t.selectionEnd){clipboardLine(e,true);return}
  if(valid()&&ranges.length>1){
   e.preventDefault();
   e.clipboardData.setData('text/plain',ranges.map(r=>t.value.slice(r.a,r.b)).join('\n'));
   replaceMany('')
  }
 });
 t.addEventListener('paste',e=>{
  if(t.readOnly||!e.clipboardData)return;
  const text=e.clipboardData.getData('text/plain').replace(/\r\n?/g,'\n');
  if(valid()&&ranges.length>1){
   e.preventDefault();if(text)replaceMany(text);return
  }
  const {a,b}=selection();
  const mode=e.clipboardData.getData(marker)||(text===copied?.text&&copied.mode);
  if(a!==b||!text.endsWith('\n')||!mode)return;
  e.preventDefault();
  const s=t.value,end=lineEnd(s,a),column=a-lineStart(s,a);
  if(!s&&mode==='only'){if(text.length>1)edit(0,0,text.slice(0,-1));return}
  if(mode==='cut'||mode==='last'&&end<s.length){
   const pos=lineStart(s,a);
   edit(pos,pos,text,pos+Math.min(column,text.length-1));return
  }
  edit(end,end,'\n'+text.slice(0,-1),end+1+Math.min(column,text.length-1))
 });
 function consume(e){e.preventDefault();e.stopImmediatePropagation();dismiss()}
 t.addEventListener('keydown',e=>{
  if(e.isComposing||e.keyCode===229||t.readOnly)return;
  const mod=e.ctrlKey||e.metaKey,k=e.key;
  if(mod&&!e.altKey&&!e.shiftKey&&(k==='/'||e.code==='Slash'||e.code==='NumpadDivide')){
   consume(e);clear();commentLines();return
  }
  if(e.altKey&&e.shiftKey&&!mod&&(k==='ArrowUp'||k==='ArrowDown')){
   consume(e);clear();duplicateLines(k==='ArrowDown');return
  }
  if(mod&&!e.altKey&&!e.shiftKey&&k.toLowerCase()==='d'){
   consume(e);addNext();return
  }
  if((e.altKey&&!mod&&!e.shiftKey||mod&&e.shiftKey&&!e.altKey)&&
      (k==='ArrowUp'||k==='ArrowDown')){
   consume(e);clear();moveLines(k==='ArrowDown');return
  }
  if(ranges.length&&!valid())clear();
  if(k==='Escape'&&ranges.length){
   consume(e);clear();t.setSelectionRange(t.selectionEnd,t.selectionEnd);return
  }
  if(ranges.length>1&&!mod&&!e.altKey&&!e.shiftKey&&(k==='ArrowLeft'||k==='ArrowRight')){
   consume(e);
   const right=k==='ArrowRight';
   const points=ranges.map(({a,b})=>a!==b?(right?b:a):Math.max(0,Math.min(t.value.length,a+(right?1:-1))));
   select([...new Set(points)].map(a=>({a,b:a})));return
  }
  if(/^(Arrow|Home|End|Page|Tab|Escape)/.test(k)||mod&&/^[azy]$/i.test(k))clear();
  if(mod||e.altKey||e.shiftKey)return;
  if(k==='Backspace'||k==='Delete'){
   const back=k==='Backspace';
   if(ranges.length>1){consume(e);replaceMany('',back);return}
   const {a,b}=selection(),size=a===b&&indentation(t.value,a,back);
   if(size){consume(e);edit(back?a-size:a,back?a:a+size,'')}
  }else if(k==='Enter'&&ranges.length>1){consume(e);replaceMany('\n')}
 });
 t.addEventListener('beforeinput',e=>{
  if(changing||!valid()||ranges.length<2||e.isComposing||!e.cancelable||t.readOnly)return;
  if(e.inputType==='insertText'&&e.data!=null){consume(e);replaceMany(e.data)}
  else if(['deleteContentBackward','deleteContentForward'].includes(e.inputType)){
   consume(e);replaceMany('',e.inputType==='deleteContentBackward')
  }
 });
 for(const event of ['blur','mousedown','compositionstart'])t.addEventListener(event,clear);
 t.addEventListener('selectionchange',()=>{if(!changing&&ranges.length&&!valid())clear()});
 t.addEventListener('scroll',()=>{if(ranges.length)draw()});
 return {reset(){if(!changing)clear()},multiple:()=>ranges.length>1}
}
