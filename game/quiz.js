// Knowledge rounds use disjoint samples and keep one unused card for a swap.
const levels=[
 {name:'入门',seconds:20,rush:45,minutes:10},
 {name:'进阶',seconds:25,rush:60,minutes:15},
 {name:'挑战',seconds:35,rush:90,minutes:20}
];
const rows=Object.entries(BANK).flatMap(([cat,list])=>list.map((q,id)=>({
 cat,id:q[11]||cat+id,topic:q[0],text:q[1],opts:q.slice(2,6),why:q[6],hint:q[7],level:q[8],...(q.length===12?{
  source:q[9],order:[0,1,2,3].map(i=>i===q[10]?0:i<q[10]?i+1:i)
 }:{style:q[9],code:q[10]})
})));
const escapeHTML=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
function deck(quick,seen=new Set()){
 const cats=shuffle(subjects().map(i=>modes[i]));
 const banks=cats.map(cat=>rows.filter(q=>q.cat===cat&&q.level===level));
 const pools=banks.map(list=>shuffle(list.filter(q=>!seen.has(q.id))));
 const p=Rules.part(quick?2:0),count=p.count+(quick&&!p.fixed?3:0),out=[];
 for(let i=0;i<count;i++){
  let k=i%cats.length;
  if(!pools[k].length){
   const next=pools.findIndex(a=>a.length);
   if(next>=0)k=next;
   else for(let j=0;j<cats.length;j++)pools[j]=shuffle(banks[j]);
  }
  const pool=pools[k];
  if(pool.at(-1)===out.at(-1)&&pool.length>1)pool.unshift(pool.pop());
  out.push(pool.pop())
 }
 return out
}
function tags(q){
 return `<div class="tags"><span class="tier t${q.level}">${levels[q.level].name}</span><span># ${escapeHTML(q.topic)}</span><span>${escapeHTML(q.source||'原创模拟')}</span></div>`
}
function codeBlock(q){
 return q.code?'<pre class="snippet"><code>'+escapeHTML(q.code)+'</code></pre>':''
}
function headClue(q){
 const ans=q.opts[0].trim(),num=ans.match(/^[+−(\[-]?(\d)/);
 if(num)return '首位数字为 '+num[1];
 // When every choice has the same prefix, show through the first differing character.
 let n=1;
 while(n<ans.length&&q.opts.every(s=>s.startsWith(ans.slice(0,n))))n++;
 return (n>1?'答案开头为 ':'首字符为 ')+ans.slice(0,n)
}
function utilities(){
 const tool=(id,label,mark)=>`<button data-aid="${id}" ${id==='hint'?'aria-expanded="false"':run.stock[id]?'':'disabled'}><i>${mark}</i>${label}${id==='hint'?'':'<small>'+run.stock[id]+'</small>'}</button>`;
 return `<div class="aids">${tool('hint','提示','?')}${review?'':tool('swap','换题','↻')+tool('cut','排除','−')+tool('head','首位','⌕')}</div>
 <div id="clues" aria-live="polite"><div id="hint" hidden></div><div id="head" hidden></div></div>`
}
function useAid(id){
 if(phase!=='answer'||paused||modal.open)return;
 if(timer&&(performance.now()>=timer.end||Timing.reason())){tick();return}
 const button=$('[data-aid="'+id+'"]');
 if(!button||button.disabled)return;
 if(id==='hint'){
  const hint=$('#hint');hint.textContent='思路 · '+question.hint;
  hint.hidden=!hint.hidden;button.setAttribute('aria-expanded',String(!hint.hidden));return
 }
 if(review||!run.stock[id])return;
 if(id==='swap'){
  const bank=rows.filter(q=>q.level===level&&q.cat===question.cat&&q.id!==question.id);
  let possible=bank.filter(q=>!run.seen.has(q.id));
  if(!possible.length)possible=bank.filter(q=>!run.deck.slice(run.index+1).includes(q));
  if(!possible.length)possible=bank;
  if(!possible.length)return;
  const replacement=pick(possible);
  run.seen.add(replacement.id);run.stock.swap--;
  run.deck[run.index]=replacement;
  // A swap changes only the question. It keeps the clock, freeze and existing cuts.
  const cuts=document.querySelectorAll('.option.cut').length,assist=run.assist;
  ask(true);removeChoices(cuts);run.assist=assist;refreshSkill();return
 }
 if(id==='cut')removeChoices(1);
 if(id==='head'){
  $('#head').textContent=headClue(question);$('#head').hidden=false
 }
 run.stock[id]--;button.disabled=true;button.querySelector('small').textContent='0'
}
