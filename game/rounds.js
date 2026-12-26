// Settings use seconds except for the ACM fields (minutes).
const Rules=(()=>{
 const bounds=[
  {count:[6,9,12],per:[[5,60],[8,90],[10,120]],cap:[[5,360],[8,810],[10,1440]]},
  {count:[4,6,8],per:[[4,20],[3,16],[2,12]],cap:[[6,100],[5,120],[4,120]],watch:[[1,5],[1,4],[.5,3]]},
  {count:[8,12,16],per:[[3,45],[3,60],[2,90]],cap:[[5,180],[6,240],[8,300]]},
  {count:[2,3,4],per:[[3,20],[5,30],[8,45]],cap:[[3,40],[5,90],[8,180]]}
 ];
 const memoryModes={
  classic:['图案 + 数字','pictures','digits'],
  mixed:['数字 + 字母','digits','letters'],
  picturesLetters:['图案 + 字母','pictures','letters'],
  digits:['仅数字','digits','digits'],
  letters:['仅字母','letters','letters']
 };
 const memoryMode=p=>Object.hasOwn(memoryModes,p.memoryMode)?memoryModes[p.memoryMode]:memoryModes.classic;
 const memoryType=(p,index)=>memoryMode(p)[1+index%2];
 function memoryLength(p,index,lv=level){
  const extra=memoryType(p,index)==='pictures'?0:1;
  // In-progress games and records retain the lengths from their ruleset.
  if(!p.progressive)return 5+lv+extra;
  return Math.min(14,7+2*lv+extra+Math.floor(index/2))
 }
 function memoryDefaults(){
  const [watch,digitWatch,per,digitPer]=[[2,1.5,8,7],[1.5,1,7,6],[1,.75,6,5]][level];
  return {count:2,per,digitWatch,digitPer,cap:Math.ceil(watch+digitWatch+per+digitPer),watch,progressive:true}
 }
 const totalRange=[[5,3600],[8,7200],[10,10800]];
 const unit=i=>i===3?60:1;
 const label=i=>i===3?'分钟':'秒';
 const clamp=(n,[lo,hi])=>Math.min(hi,Math.max(lo,n));
 const key=()=> 'plan-'+level+'-'+defaultOrder.filter(i=>route.includes(i)).join('');
 function defaults(){
  const lv=levels[level];
  return {parts:[
   {count:3,per:lv.seconds,cap:lv.seconds*3},
   memoryDefaults(),
   {count:5,per:lv.rush,cap:lv.rush,fixed:false},
   {count:1,per:lv.minutes,cap:lv.minutes}
  ],total:0}
 }
 function recommended(cap){
  const sum=route.reduce((n,i)=>n+cap(i)*unit(i),0);
  return clamp(Math.ceil(sum/10)*10,totalRange[level])
 }
 function current(reset=false){
  const base=defaults(),plan=reset?base:read(key(),base);
  const m=plan.parts[1];
  if(!m.progressive){
   const priorWatch=3-level*.5,priorPer=10-level;
   m.digitWatch??=m.watch===priorWatch?priorWatch-1:m.watch;
   m.digitPer??=m.per===priorPer?priorPer-3:m.per;
   const standard=m.count===2&&!m.each&&m.watch===priorWatch&&m.per===priorPer&&
    m.digitWatch===priorWatch-1&&m.digitPer===priorPer-3&&m.cap===26-level*3;
   if(standard){
    Object.assign(m,base.parts[1]);
    if(!plan.customTotal&&route.includes(1))plan.total=0
   }else m.progressive=true
  }
  // Migrate previously saved, unchanged defaults without rounding custom limits.
  const oldDefault=!plan.customTotal&&plan.total===route.reduce((n,i)=>n+base.parts[i].cap*unit(i),0)
   &&JSON.stringify(plan.parts)===JSON.stringify(base.parts);
  if(!plan.total||oldDefault)plan.total=recommended(i=>plan.parts[i].cap);
  return plan
 }
 function part(i){return (run?.plan||current()).parts[i]}
 function seconds(i,index){
  const p=part(i);
  return (p.each?.[index]??(i===1&&memoryType(p,index)!=='pictures'?p.digitPer??p.per:p.per))*unit(i)
 }
 function summary(i,p=part(i)){
  return [p.count+' 道快答',p.count+' 组记忆',(p.fixed?'共 ':'答对 ')+p.count+' 题',p.count+' 题 · '+p.per+' 分钟'][i]
 }
 function describe(i,p,lv=level){
  if(i===1){
   const mode=memoryMode(p),groups=mode[1]===mode[2]?1:Math.min(p.count,2);
   const times=(picture,character)=>Array.from({length:groups},(_,j)=>memoryType(p,j)==='pictures'?picture:character);
   const sizes=Array.from({length:p.count},(_,j)=>memoryLength(p,j,lv));
   return '闪现记忆 · '+p.count+' 组，'+mode[0]+'。依次记住 '+sizes.join(' / ')+' 格，观察 '+times(p.watch,p.digitWatch??p.watch).join(' / ')+' 秒，复原 '+(p.each||times(p.per,p.digitPer??p.per)).join(' / ')+' 秒，本关 '+p.cap+' 秒'
  }
  const time=(p.each?.join(' / ')||p.per)+' '+label(i);
  return names[i]+' · '+(i===2&&!p.fixed?'答对 ':'')+p.count+(i===1?' 组，观察 '+p.watch+' 秒，复原 ':' 题，每题 ')+time+'，限 '+p.cap+' '+label(i)
 }
 function input(id,value,range,title,step=1){
  return `<label><span>${title}</span><input id="${id}" name="${id}" type="number" inputmode="${step===1?'numeric':'decimal'}" required min="${range[0]}" max="${range[1]}" step="${step}" value="${value}"><small>${range.join('–')}</small></label>`
 }
 function settings(reset=false){
  const plan=current(reset);
  function field(i){
   const p=plan.parts[i],b=bounds[i],u=label(i);
   return `<fieldset><legend>${names[i]}</legend>
   ${i===1?`<label class="rush-rule">记忆内容 <select id="memory-mode">${Object.entries(memoryModes).map(([id,m])=>'<option value="'+id+'" '+(m===memoryMode(p)?'selected':'')+'>'+m[0]+'</option>').join('')}</select></label>`:''}
   <div class="values">
    ${input('count'+i,p.count,[1,b.count[level]],i===1?'组数':i===2?'目标题数':'题数')}
    ${i===1?input('watch',p.watch,b.watch[level],'图案观察 / 秒',.25):''}
    ${input('per'+i,p.per,b.per[level],(i===1?'图案复原':'单题')+' / '+u)}
    ${input('cap'+i,p.cap,b.cap[level],'本关 / '+u)}
   </div>
   ${i===1?`<div class="values digits-time">${input('digitWatch',p.digitWatch,b.watch[level],'数字或字母观察 / 秒',.25)}${input('digitPer',p.digitPer,b.per[level],'数字或字母复原 / 秒')}</div><small id="memory-lengths"></small>`:''}
   ${i===2?`<label class="rush-rule">过关方式 <select id="rush-rule"><option value="goal">答对目标题数</option><option value="fixed" ${p.fixed?'selected':''}>固定题数，答完有心即过</option></select></label>`:''}
   <details id="individual${i}"><summary>逐题设置${i===1?'复原':''}时限 · ${u}</summary><div class="per-item"></div></details></fieldset>`
  }
  modal.innerHTML=`<form id="plan-form"><div class="roster-head"><h2 id="dialogtitle">题量与计时 · ${levels[level].name}</h2>${homeButton()}<button type="button" data-act="close" class="dismiss" aria-label="取消">×</button></div>
   <div class="total-rule">${input('overall',plan.total,totalRange[level],'整局时限 / 秒')}<b id="overall-clock"></b><button type="button" id="sum-caps" title="各关合计后向上取整到 10 秒的倍数">合计取整 · 10 秒</button></div>
   <p>单题和本关同时计时。任一关或整局用时耗尽即结束。暂停、看解析和关间休息不计时。</p>
   ${route.map(field).join('')}
   <div class="plan-actions"><button type="button" id="reset-plan" class="small">恢复默认</button><button class="primary" type="submit">保存设置</button></div></form>`;
  const form=$('#plan-form'),overall=$('#overall');
  const isPicture=j=>memoryType({memoryMode:$('#memory-mode').value},j)==='pictures';
  function times(i,rebuild=false){
   const host=$('#individual'+i+' .per-item'),n=+$('#count'+i).value;
   if(!$('#count'+i).validity.valid)return;
   const per=j=>i===1&&!isPicture(j)?+$('#digitPer').value:+$('#per'+i).value;
   const old=Array.from(host.querySelectorAll('input'),e=>+e.value);
   host.innerHTML=Array.from({length:n},(_,j)=>input('each'+i+'-'+j,rebuild?per(j):old[j]??plan.parts[i].each?.[j]??per(j),bounds[i].per[level],'第 '+(j+1)+(i===1?' 组':' 题'))).join('');
   if(i===2)host.insertAdjacentHTML('beforeend','<small>补答题沿用单题时限。</small>')
  }
  // Enough time to actually reveal every memory sequence and enter an answer.
  const validate=()=>{
   const min=route.reduce((sum,i)=>{
    let lo=bounds[i].cap[level][0];
    if(i===1){
     const watch=$('#watch'),count=$('#count1');
     const hasPictures=isPicture(0),pictures=hasPictures?Math.ceil(count.value/2):0;
     for(const field of [watch,$('#per1')]){
      if(!hasPictures&&!field.validity.valid)field.value=field.defaultValue;
      field.parentElement.hidden=!hasPictures
     }
     const mode={memoryMode:$('#memory-mode').value,progressive:true};
     const sizes=count.validity.valid?Array.from({length:+count.value},(_,j)=>memoryLength(mode,j)):[];
     $('#memory-lengths').textContent=sizes.length?'每组格数　'+sizes.join(' → '):'';
     if(watch.validity.valid&&sizes.length&&$('#digitWatch').validity.valid){
      const inputTime=sizes.reduce((n,size,j)=>n+Math.min(Math.ceil(size/3),+$('#each1-'+j)?.value||Math.ceil(size/3)),0);
      lo=Math.max(lo,Math.ceil(inputTime+pictures*watch.value+(sizes.length-pictures)*$('#digitWatch').value))
     }
     const cap=$('#cap1');
     cap.min=lo;cap.nextElementSibling.textContent=lo+'–'+cap.max
    }
    return sum+lo*unit(i)
   },0);
   overall.min=Math.max(min,totalRange[level][0]);
   overall.nextElementSibling.textContent=overall.min+'–'+overall.max
  };
  const display=()=>{validate();$('#overall-clock').textContent=overall.validity.valid?Timing.fmt(+overall.value*1000):'超出范围'};
  form.oninput=display;
  for(const i of route){
   times(i);
   if(i===1){
    $('#digitPer').oninput=e=>{if(e.target.validity.valid)times(i,true)};
    $('#memory-mode').onchange=()=>{times(i,true);display()}
   }
   $('#count'+i).oninput=()=>times(i);
   $('#per'+i).oninput=e=>{if(e.target.validity.valid)times(i,true)}
  }
  display();
  $('#sum-caps').onclick=()=>{
   for(const i of route)if(!$('#cap'+i).reportValidity())return;
   overall.value=recommended(i=>+$('#cap'+i).value);display()
  };
  $('#reset-plan').onclick=()=>settings(true);
  form.addEventListener('invalid',e=>{const d=e.target.closest('details');if(d)d.open=true},true);
  form.onsubmit=e=>{
   e.preventDefault();
   for(const i of route){
    const p=plan.parts[i];
    for(const k of ['count','per','cap'])p[k]=+$('#'+k+i).value;
    if(i===1){
     const mode=$('#memory-mode').value;
     if(mode==='classic')delete p.memoryMode;else p.memoryMode=mode;
     p.watch=+$('#watch').value;p.digitWatch=+$('#digitWatch').value;p.digitPer=+$('#digitPer').value}
    if(i===2)p.fixed=$('#rush-rule').value==='fixed';
    const each=Array.from(document.querySelectorAll('#individual'+i+' input'),el=>+el.value);
    if(each.some((v,j)=>v!==(i===1&&memoryType(p,j)!=='pictures'?p.digitPer:p.per)))p.each=each;else delete p.each
   }
   plan.total=+overall.value;plan.customTotal=true;save(key(),plan);close();refreshPlan()
  };
  modal.showModal();modal.scrollTop=0
 }
 return {current,defaults,part,seconds,summary,describe,settings,unit,memoryType,memoryLength}
})();

const Timing=(()=>{
 let mark=null;
 function fmt(ms){
  const n=Math.ceil(ms/1000),two=x=>String(x).padStart(2,'0');
  return (n>=3600?two(Math.floor(n/3600))+':':'')+two(Math.floor(n/60)%60)+':'+two(n%60)
 }
 function init(legacy=false){
  mark=null;
  if(!run.plan)run.plan=Rules.current(legacy);
  if(!run.time)run.time={started:legacy?null:Date.now(),elapsed:0,stage:0,totalLeft:run.plan.total*1000,
   stageLeft:run.plan.parts[run.stage].cap*Rules.unit(run.stage)*1000}
 }
 function summarize(){
  const t=run.time;
  if(t.base==null)return;
  t.breakdown??={};
  t.breakdown[run.stage]={points:run.score-t.base,ms:Math.round(t.stage)}
 }
 function stage(){
  mark=null;run.time.base=run.score;
  run.time.stage=0;run.time.stageLeft=Rules.part(run.stage).cap*Rules.unit(run.stage)*1000
 }
 function start(){
  if(!review&&mark===null&&!paused)mark=performance.now();
  paint()
 }
 function sync(){
  if(mark===null||!run?.time)return;
  // Players can keep editing while tasks run. Exclude only a locked retry.
  const now=performance.now(),t=run.time,actual=phase==='acm'&&Arena.waiting()?0:now-mark;
  const used=Math.max(0,now-Math.max(mark,timer?.hold||0));
  const counted=Math.max(0,actual-Math.max(0,used-Math.min(t.stageLeft,t.totalLeft)));
  mark=now;t.elapsed+=counted;t.stage+=counted;
  t.stageLeft=Math.max(0,t.stageLeft-used);t.totalLeft=Math.max(0,t.totalLeft-used)
 }
 function stop(){sync();mark=null}
 function reason(){
  if(review||!run?.time)return '';
  sync();
  return !run.time.totalLeft?'整局时间到':!run.time.stageLeft?'本关时间到':''
 }
 function bonus(ms){sync();run.time.totalLeft+=ms;run.time.stageLeft+=ms;paint()}
 function strip(){return '<div class="limits"><span>本关 <b id="part-left"></b></span><span>整局 <b id="game-left"></b></span></div>'}
 function paint(){
  const a=$('#part-left');if(!a||!run?.time)return;
  const t=run.time;
  for(const [b,left] of [[a,t.stageLeft],[$('#game-left'),t.totalLeft]]){
   const str=fmt(left);if(b.textContent!==str)b.textContent=str;
   b.classList.toggle('low',left<=10000)
  }
 }
 return {init,start,stop,stage,summarize,sync,reason,bonus,strip,paint,fmt}
})();
const Records=(()=>{
 function detail(r,i){
  const stats=r.breakdown?.[i];
  const line=escapeHTML(Rules.describe(i,r.plan.parts[i],r.level))+
   (i===3&&r.codeSkipped?'<br>已跳过「'+escapeHTML(r.codeSkipped)+'」 · 消耗 1 颗心':'');
  return stats?line+'<br><b>本关 +'+Number(stats.points)+' 分 · 作答 '+Timing.fmt(stats.ms)+'</b>':line
 }
 const history=()=>read('records',[]);
 const banks=()=>route.some(i=>i===0||i===2)?subjects().slice().sort():[];
 const subjectText=ids=>ids.map(i=>i===4?'旧版编程':modes[i]).join(' + ')||'无选择题';
 const modules=ids=>ids.map(i=>names[i]).join(' → ');
 const signature=r=>JSON.stringify([r.level,r.route,r.banks,r.plan.total,r.route.map(i=>r.plan.parts[i])]);
 function stamp(ms){
  if(!ms)return '旧存档未记录';
  const d=new Date(ms),pad=n=>String(n).padStart(2,'0');
  return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())+' '+pad(d.getHours())+':'+pad(d.getMinutes())+':'+pad(d.getSeconds())
 }
 function duration(r){return (r.started?'':'续玩后 ')+Timing.fmt(r.elapsed)}
 function record(won,label){
  const r={route:run.route,level,banks:banks(),hero,plan:run.plan,score:run.score,started:run.time.started,elapsed:Math.round(run.time.elapsed),breakdown:run.time.breakdown,reward:won?run.hp*50:0,hits:run.hits,total:run.total,codeSkipped:run.codeSkipped,won,label};
  const all=history(),peers=all.filter(v=>signature(v)===signature(r));
  save('records',[r,...all].slice(0,200));
  globalThis.Site?.record(r);
  const max=Math.max(r.score,...peers.map(v=>v.score));
  return `<div class="result-time"><b>${modules(r.route)}</b><span>${levels[level].name} · ${subjectText(r.banks)} · 同配置最佳 ${max} 分</span><span>开始 ${stamp(r.started)}　作答 ${duration(r)}</span>${won?'<span>爱心奖励 +'+run.hp*50+'</span>':''}</div>`
 }
 function open(){
  const all=history(),current=signature({level,route,banks:banks(),plan:Rules.current()});
  const options=(items,display)=>[...new Set(items)].map(key=>`<option value="${key}">${display(key)}</option>`).join('');
  modal.innerHTML=`<section id="records"><div class="roster-head"><h2 id="dialogtitle">闯关战绩</h2>${homeButton()}<button class="dismiss" data-act="close" aria-label="关闭">×</button></div>
   <div class="filters"><select aria-label="关卡组合" id="filter-route"><option value="all">全部关卡组合</option><optgroup label="包含模块">${options(stageOrder.map(i=>"has"+i),v=>"含"+names[v.slice(3)])}</optgroup><optgroup label="精确组合">${options(all.map(r=>r.route.join()),k=>modules(k.split(',')))}</optgroup></select>
   <select aria-label="题库组合" id="filter-bank"><option value="all">全部题库</option>${options(all.map(r=>r.banks.join()),k=>subjectText(k?k.split(',').map(Number):[]))}</select>
   <select aria-label="难度" id="filter-level"><option value="all">全部难度</option>${options([0,1,2],i=>levels[i].name)}</select></div>
   <label class="exact"><input type="checkbox" id="filter-exact">只看与首页相同的组合、难度和计时设置</label>
   <div id="record-summary"></div><div id="record-list"></div>
   <small>本机保留最近 200 局。点击战绩查看当局规则。${read('legacy-score',0)?'旧版仅记录了总最高分 '+Number(read('legacy-score',0))+'，未计入分组。':''}</small></section>`;
  function refresh(){
   const exact=$('#filter-exact').checked;
   const filters=Array.from(modal.querySelectorAll('select'));
   filters.forEach(f=>f.disabled=exact);
   const list=all.filter(r=>exact?signature(r)===current:filters.every((f,i)=>f.value==='all'||(i===0&&f.value.startsWith('has')&&r.route.includes(+f.value.slice(3)))||f.value===[r.route.join(),r.banks.join(),String(r.level)][i]));
   $('#record-summary').textContent=list.length?list.length+' 局　通关 '+list.filter(r=>r.won).length+' 局　平均 '+Math.round(list.reduce((a,r)=>a+r.score,0)/list.length)+' 分':'暂无匹配战绩';
   $('#record-list').innerHTML=list.map(r=>`<details><summary><b>${modules(r.route)}</b><strong>${+r.score} 分</strong>
    <span>${levels[r.level].name} · ${subjectText(r.banks)} · ${heroes[r.hero]} · ${r.won?'通关':escapeHTML(r.label)}</span>
    <small>开始 ${stamp(r.started)}　作答 ${duration(r)}</small></summary>
    <div>答对 ${+r.hits} / ${+r.total} · 整局限时 ${Timing.fmt(r.plan.total*1000)}<br>${r.route.map(i=>detail(r,i)).join('<br>')}${r.reward?'<br>爱心奖励 +'+Number(r.reward)+' 分':''}</div></details>`).join('')||'<p>完成一局后，分数和作答时间会出现在这里。</p>'
  }
  $('#records').onchange=refresh;refresh();modal.showModal();modal.scrollTop=0
 }
 return {open,record}
})();
