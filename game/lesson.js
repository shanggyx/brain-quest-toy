// Small, editable teaching examples. Render exactly the selected step, including after seek.
const Lesson=(()=>{
 const $=x=>document.querySelector(x);
 const styles={
  '字符串':['字符对齐','输入 1–10 个小写英文字母。'],
  '哈希':['键值变化','输入 1–10 个正整数，用空格分隔。'],
  '树':['节点传递','根为 0。依次输入父节点编号，每个编号必须小于当前下标。最多 10 个节点。'],
  '思维':['推理卡片','输入 1–10 个正整数，用空格分隔。'],
  '序列':['状态推演','输入 1–10 个正整数，用空格分隔。']
 };
 function layout(p,a,action){
  const [title,help]=styles[p.topic.kind];
  return `<h3>${title} · ${p.topic.tag}</h3><p>${escapeHTML(p.topic.idea)}</p>
  <div class="viz studio"><div id="scene"></div><div id="values"></div><div id="explain" aria-live="polite"></div>
  <input type="range" id="step" min="0" aria-label="算法步骤">
  <div class="oj-line"><span id="counter"></span><div class="oj-flex">${action('prev','上一步','oj-btn')}${action('play','播放','oj-btn send')}${action('nextframe','下一步','oj-btn')}</div></div></div>
  ${p.key==='all'?'':'<h3>第二步 · '+p.goal.name+'</h3><p>'+escapeHTML(p.goal.note)+'</p>'}
  <div class="oj-line"><b>更换演示数据</b>${action('restore','恢复样例','linklike')}</div>
  <div class="oj-flex edit-data"><input id="array-data" aria-label="演示数据" maxlength="85" value="${a.join(p.topic.kind==='字符串'?'':' ')}">${action('update','推演','oj-btn')}</div>
  <div id="validation" role="status"></div><p class="fine">${help}点击节点或下标跳步。<br>${p.complexity}</p>`
 }
 function parse(p,s){
  s=s.trim();const k=p.topic.kind,error=styles[k][1];
  if(k==='字符串')return /^[a-z]{1,10}$/.test(s)?{arr:[...s]}:{error};
  const v=s.split(/[ ,，]+/),arr=v.map(Number);
  if(arr.length>10||v.some(x=>!/^\d+$/.test(x)))return {error};
  if(k==='树')return arr.some((x,i)=>i?x>=i:x!==0)?{error}:{arr};
  return arr.some(x=>x<1||x>10000)?{error:'请输入 1–10 个 1 到 10000 的整数。'}:{arr}
 }
 const sum=a=>a.reduce((x,y)=>x+y,0);
 function frames(p,a){
  const t=p.topic,v=t.solve(a),order=a.map((_,i)=>i);
  if(t.reverse)order.reverse();
  if(t.sort)order.sort((i,j)=>a[i]-a[j]);
  const steps=[],shown=a.map(()=>null);
  for(const i of order){
   shown[i]=v[i];
   steps.push({cursor:i,v,shown:shown.slice(),phase:1})
  }
  if(p.key!=='all'){
   for(let i=0;i<a.length;i++)steps.push({cursor:i,v,shown:v,phase:2,partial:p.goal.solve(v.slice(0,i+1))})
  }
  steps.push({...steps.at(-1),final:true,answer:p.goal.solve(v)});
  return steps
 }
 const label=(x,y)=>`<div class="lesson-label"><b>${x}</b><span>${y}</span></div>`;
 const row=(a,i,inRange=()=>false)=>`<div class="glyphs">${a.map((x,j)=>`<button data-oj="seek-${j}" class="${i===j?'lit':inRange(j)?'band':''}"><small>${j}</small><b>${x??'·'}</b></button>`).join('')}</div>`;
 function letters(t,a,i,v){
  const x=v[i],s=a.join(''),pair=a.length-1-i;
  let l=0,r=i,msg='读入 '+a[i]+'，当前前缀为 '+s.slice(0,i+1)+'。',mark='',extra='';
  if(t.match==='border'||t.match==='z'){
   l=t.match==='border'?i-x+1:i;r=l+x-1;
   mark=x?s.slice(0,x):'空串';
   extra=label('对齐前缀','长度 '+x)+row(a.map((_,j)=>j>=l&&j<=r?a[j-l]:null),-1,j=>j>=l&&j<=r);
   msg=x?'从下标 '+l+' 到 '+r+' 的「'+mark+'」与开头的 '+x+' 个字符完全一致。':'没有匹配的非空前缀。'
  }else if(t.match){
   l=i-x;r=i+x-Number(t.match==='even');
   msg=l<=r?'从中心向两边延伸，得到「'+s.slice(l,r+1)+'」，半径为 '+x+'。':'中心两侧没有可以配对的字符。'
  }else if(t.mirror){
   l=r=pair;msg='镜像位置是 '+pair+'，比较 '+a[i]+' 和 '+a[pair]+'，字母距离为 '+x+'。'
  }else if(t.reverse){
   l=i;r=i+x-1;msg='从右向左，合并相邻的相同字符，得到「'+s.slice(l,r+1)+'」。'
  }else if(t.window||t.tag==='连续段'){
   l=i-x+1;msg='当前合法区间为 ['+l+', '+i+']，保留「'+s.slice(l,r+1)+'」。'
  }else if(t.tag==='子序列'){
   let u=0,w=0;for(const c of a.slice(0,i+1)){if(c==='a')u++;if(c==='b')w+=u}
   msg='a 有 '+u+' 个，ab 有 '+w+' 组，abc 有 '+x+' 组。'
  }else if(t.tag==='奇偶统计'){
   const odd=new Set();for(const c of a.slice(0,i+1))odd.has(c)?odd.delete(c):odd.add(c);
   msg='奇数频次字符有 '+odd.size+' 种，需要舍弃 '+Math.max(0,odd.size-1)+' 个字符。'
  }
  return [label('字符带','金色为当前位置')+row(a,i,j=>j>=l&&j<=r)+extra,msg]
 }
 function table(t,a,i,v){
  const f=new Map();let key=0,prev;
  if(t.prefix)f.set(0,t.table==='first'?-1:1);
  for(let j=0;j<=(t.table==='all'?a.length-1:i);j++){
   const x=a[j];
   key=t.prefix==='mod'?(key+x)%7:t.prefix==='xor'?key^x:t.prefix==='diff'?key+(x%2?1:-1):x;
   prev=f.get(key);
   f.set(key,t.table==='first'?prev??j:t.table==='last'?j:(prev||0)+1)
  }
  if(t.table==='all')key=a[i];
  const title=t.table==='last'?'最近下标':t.table==='first'?'最早下标':'出现次数';
  const html=label('键 → '+title,t.table==='all'?'全表查询':'处理后')+
   '<div class="buckets">'+[...f].map(([k,c])=>`<div class="${k===key?'lit':''}">${k} <span>→</span> <b>${c}</b></div>`).join('')+'</div>';
  const note=t.table==='all'?'全表中 '+key+' 出现 '+f.get(key)+' 次。':'键 '+key+' 的'+title+'从 '+(prev??'空')+' 变为 '+f.get(key)+'。';
  return [row(a,i)+html,note+' 这一项得分为 '+v[i]+'。']
 }
 function graph(t,a,i,v,shown){
  const child=Practice.children(a),size=Practice.sizes(a),coords=[],path=Practice.chain(a,i);
  let col=0,height=0;
  function place(x,d){
   height=Math.max(height,d);
   const xs=child[x].map(j=>place(j,d+1));
   const u=xs.length?(xs[0]+xs.at(-1))/2:col++;
   coords[x]=[u,d];return u
  }
  place(0,0);
  const w=390,h=65+height*62;
  const xy=coords.map(([x,y])=>[col===1?w/2:23+(w-46)*x/(col-1),22+62*y]);
  const inside=j=>Practice.chain(a,j).includes(i);
  let svg=`<div class="tree-wrap"><svg viewBox="0 0 ${w} ${h}" aria-label="父子关系树">`;
  xy.forEach(([x,y],j)=>{
   if(j)svg+=`<line x1="${x}" y1="${y}" x2="${xy[a[j]][0]}" y2="${xy[a[j]][1]}" class="${(t.reverse?inside(j)&&j!==i:path.includes(j))?'trail':''}"/>`
  });
  xy.forEach(([x,y],j)=>{
   svg+=`<g data-oj="seek-${j}" transform="translate(${x},${y})" class="${j===i?'lit':(t.reverse?inside(j):path.includes(j))?'band':''}"><circle r="16"/><text y="5">${j}</text><text class="score" y="32">${shown[j]??'·'}</text></g>`
  });
  let msg=t.reverse?'节点 '+i+' 的直接孩子为 '+(child[i].join('、')||'空')+'，合并后得分 '+v[i]+'。':'节点 '+i+' 到根的路径为 '+path.join(' → ')+'。';
  if(t.reroot)msg=i?'从 '+a[i]+' 移到 '+i+'，有 '+size[i]+' 个节点更近。'+v[a[i]]+' + '+a.length+' − 2 × '+size[i]+' = '+v[i]+'。':'根到所有节点的距离和为 '+v[i]+'。';
  if(t.focus)msg='节点 '+i+' 的孩子为 '+(child[i].join('、')||'空')+'，直接孩子数 '+v[i]+'。';
  return [label('节点编号','下方数字为得分')+svg+'</svg></div>',msg]
 }
 function proof(t,a,i,v){
  const x=a[i],z=v[i],pre=a.slice(0,i+1),y=v[i-1]||0;
  const gcd=(u,w)=>w?gcd(w,u%w):u;
  const equations={
   '取模':()=>'( '+i+' + '+x+' ) mod '+a.length,
   '向上取整':()=>'⌈ '+x+' ÷ '+(i+1)+' ⌉',
   '数位':()=>[...String(x)].join(' + '),
   '位运算':()=>x+' → '+x.toString(2)+'₂ 中的 1',
   '欧几里得':()=>'gcd( '+y+', '+x+' )',
   '约数枚举':()=>'短边 ∈ { '+Array.from({length:Math.floor(Math.sqrt(x))},(_,j)=>j+1).filter(d=>!(x%d)).join(', ')+' }，种数',
   '贪心':()=>y+' + ( '+Math.max(...pre)+' − '+x+' )',
   '奇偶不变量':()=>y+' + '+(z-y)+' 次翻转',
   '倍数筛':()=>'可整除 '+x+' 的项 [ '+a.filter(d=>!(x%d)).join(', ')+' ]，个数',
   '按位贡献':()=>a.map(b=>b^x).join(' + '),
   '排序与前缀和':()=>a.map(b=>Math.abs(b-x)).join(' + '),
   'GCD 压缩':()=>'{ '+[...new Set(pre.map((_,j)=>pre.slice(j).reduce(gcd)))].join(', ')+' }，种数'
  };
  const formula=equations[t.tag]();
  return [row(a,i)+`<div class="formula"><small>代入 · i = ${i}</small><div>${formula}</div><strong>= ${z}</strong></div>`,t.idea.split('。').filter(Boolean).at(-1)+'。']
 }
 function sequence(t,a,i,v){
  let html=row(a,i),msg='读入 '+a[i]+'，得到 v['+i+'] = '+v[i]+'。';
  if(t.stack){
   const st=[],removed=[];
   for(let j=0;j<=i;j++){
    while(st.length&&(t.stack==='min'?a[st.at(-1)]>=a[j]:a[st.at(-1)]<=a[j])){
     const idx=st.pop();if(i===j)removed.push(idx)
    }
    st.push(j)
   }
   html+=label('栈底 → 栈顶','存下标')+'<div class="buckets">'+st.map(j=>'<div>'+j+'</div>').join('')+'</div>';
   msg='本步弹出 '+(removed.length?'下标 '+removed.join('、'):'0 项')+'，再压入 '+i+'。'
  }else if(t.tag==='对顶堆'){
   const sorted=a.slice(0,i+1).sort((x,y)=>x-y),m=i>>1;
   html+=label('较小的一半','较大的一半')+'<div class="split-q"><b>'+sorted.slice(0,m+1).join(' · ')+'</b><b>'+(sorted.slice(m+1).join(' · ')||'空')+'</b></div>';
   msg='左堆最大值是 '+v[i]+'，即当前中位数。'
  }else if(t.tag==='树状数组')msg='此前 '+i+' 项中有 '+(i-v[i])+' 个不大于 '+a[i]+'，剩下 '+v[i]+' 个更大。';
  else if(t.tag==='动态规划')msg='最近两个状态为 '+(v[i-2]??'空')+' 和 '+(v[i-1]??'空')+'，本格费用或收益为 '+a[i]+'，最优值为 '+v[i]+'。';
  return [html,msg]
 }
 function aggregate(p,v,i,ans){
  const a=v.slice(0,i+1),x=v[i],prev=a.slice(0,-1),key=p.key;
  let detail='',note=p.goal.note,band=j=>j<i;
  const pills=(title,items)=>label(title,'')+'<div class="buckets">'+items.map(item=>'<div>'+item+'</div>').join('')+'</div>';
  if(key==='lis'){
   const tails=[];
   for(const y of a){
    const at=tails.findIndex(z=>z>=y);
    tails[at===-1?tails.length:at]=y
   }
   detail=pills('每种长度的最小结尾',tails);
   note=x+' 放在第 '+(tails.indexOf(x)+1)+' 格。共有 '+tails.length+' 种可达长度，格中数值不一定在原序列中依次出现。'
  }else if(key==='rect'){
   let best=0,left=0,right=0;
   for(let j=0;j<=i;j++){
    let h=Infinity;
    for(let k=j;k<=i;k++){
     h=Math.min(h,v[k]);
     if(h*(k-j+1)>best){left=j;right=k;best=h*(k-j+1)}
    }
   }
   band=j=>j>=left&&j<=right;
   note='前 '+(i+1)+' 格中最优区间 ['+left+', '+right+']，宽 '+(right-left+1)+' × 最低高度 '+Math.min(...a.slice(left,right+1))+' = '+ans+'。'
  }else if(key==='ind'){
   const skip=i?p.goal.solve(prev):0,take=(i>1?p.goal.solve(a.slice(0,-2)):0)+x;
   detail=pills('比较两种决策',['跳过 '+skip,'选择 '+take]);
   note='跳过本格可以保留 '+skip+'，选择本格则得到 '+(take-x)+' + '+x+'，两者取大。'
  }else if(key==='balance'){
   let k=0;
   if(i)while(k<i&&Math.abs(sum(a)-2*sum(a.slice(0,k+1)))!==ans)k++;
   band=j=>j<=k;
   note=i?'切在位置 '+k+' 后，左边 '+sum(a.slice(0,k+1))+'，右边 '+sum(a.slice(k+1))+'，最小差为 '+ans+'。':'只有一项，按约定输出 0。'
  }else if(key==='dist'){
   detail=pills('按得分排序',a.slice().sort((b,c)=>b-c));
   note='新增 '+x+' 与前面各项的距离总计 '+sum(prev.map(y=>Math.abs(x-y)))+'，累计差距 '+ans+'。'
  }else if(key==='unique'){
   let l=i;while(l>0&&!a.slice(l).includes(v[l-1]))l--;
   band=j=>j>=l&&j<=i;
   note='当前窗口 ['+l+', '+i+'] 内无重复，长度 '+(i-l+1)+'，历史最长 '+ans+'。'
  }else if(key==='pairs'){
   band=j=>j<i&&v[j]===x;
   note='当前得分 '+x+' 在之前出现 '+prev.filter(y=>y===x).length+' 次，累计有 '+ans+' 对。'
  }else if(key==='sum')note='前一项的累计和 '+(ans-x)+'，加上 '+x+'，得到 '+ans+'。';
  else if(key==='jumps')note=i?'新增波动 |'+x+' − '+v[i-1]+'| = '+Math.abs(x-v[i-1])+'，累计 '+ans+'。':'起点还没有移动，代价为 0。';
  else if(key==='gain')note='当前最低价 '+Math.min(...a)+'，若今日卖出可得 '+(x-Math.min(...a))+'，最佳利润 '+ans+'。';
  else if(key==='mean'){
   band=j=>j<i&&v[j]*a.length>sum(a);
   note='当前均值为 '+sum(a)+' / '+a.length+'，严格超过它的有 '+ans+' 项。'
  }else if(key==='peak'||key==='record'){
   band=j=>j<=i&&v[j]===Math.max(...a);
   note='已见最大值 '+Math.max(...a)+'，首次出现在下标 '+a.indexOf(Math.max(...a))+'。'+(key==='record'?'已创纪录 '+ans+' 次。':'')
  }else if(key==='rise'||key==='odd'){
   let j=i;while(j&&(key==='rise'?v[j]>v[j-1]:v[j]%2!==v[j-1]%2))j--;
   band=k=>k>=j&&k<=i;
   note='从下标 '+j+' 起满足要求，当前连续长度 '+(i-j+1)+'，最长 '+ans+'。'
  }
  return [label('第二步 · '+p.goal.name,'前 '+a.length+' 项')+row(v,i,band)+detail,note]
 }
 const views={'字符串':letters,'哈希':table,'树':graph,'思维':proof,'序列':sequence};
 function draw(p,a,f,step){
  const {cursor:i,v,shown,phase,partial,final}=f,t=p.topic;
  let [graphic,note]=phase===1?views[t.kind](t,a,i,v,shown):
   aggregate(p,v,i,partial);
  if(phase===1&&t.kind!=='树')graphic+=label('得分 v',t.reverse?'← 逆序':'')+row(shown,i);
  if(t.kind==='思维'&&phase===1&&step<a.length-1){
   const next=t.sort?a.map((x,j)=>j).sort((b,c)=>a[b]-a[c])[step+1]:i+1;
   const ans=v[next],choices=[ans,ans+1,ans>0?ans-1:2];
   choices.push(...choices.splice(0,(a[next]+i)%3));
   graphic+='<div class="predict">猜一猜，v['+next+'] 是多少？'+choices.map(x=>'<button class="oj-btn" data-oj="guess-'+x+'">'+x+'</button>').join('')+'</div>'
  }
  $('#scene').innerHTML=graphic;
  const wrap=$('.tree-wrap'),node=$('.tree-wrap .lit');
  if(wrap&&node)wrap.scrollTop=node.getBoundingClientRect().top-wrap.getBoundingClientRect().top-wrap.clientHeight/2+20;
  $('#values').innerHTML='<span>i　<b>'+i+'</b></span><span>v[i]　<b>'+v[i]+'</b></span>'+(phase===2?'<span>当前结果　<b>'+partial+'</b></span>':'');
  $('#explain').textContent=final?'完成！标准输出为 '+f.answer:note
 }
 return {layout,parse,frames,draw}
})();
