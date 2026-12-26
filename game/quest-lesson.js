// Local execution traces are recorded during the build. No code is run in the UI.
const QuestLesson=(()=>{
 const e=v=>escapeHTML(String(v));
 const repr=v=>typeof v==='object'?JSON.stringify(v):String(v);
 const changed=(x,y)=>repr(x)!==repr(y);
 // Small programs often inline the whole computation in the output. Give
 // learners one building block in their chosen language instead of that line.
 const snippets={
  P1036:['if n - i < left:\n    return 0','if (n - i < left) return 0;'],
  'search-insert-position':['mid = (l + r) // 2','auto it = lower_bound(a.begin(), a.end(), x);'],
  CF4A:['even = x % 2 == 0','bool even = x % 2 == 0;'],
  CF266B:["pair = s[i:i+2] == 'BG'","if (s[i-1]=='B' && s[i]=='G') {\n    swap(s[i-1], s[i]);\n    ++i;\n}"],
  'first-unique-character-in-a-string':['freq = s.count(c)','++freq[c];'],
  CF122A:["lucky = all(c in '47' for c in str(i))",'bool lucky = to_string(i).find_first_not_of("47") == string::npos;'],
  ABC071B:["missing = chr(97+i) not in s","bool missing = s.find('a'+i) == string::npos;"],
  P1428:['shorter = a[j] < a[i]','bool shorter = a[j] < a[i];'],
  'shuffle-the-array':['pair = (a[i], b[i])','auto pair = make_pair(a[i], b[i]);'],
  'is-subsequence':['if j < len(s) and s[j] == c:\n    j += 1','if (j < s.size() && s[j] == c) ++j;'],
  'length-of-last-word':["end = len(s.rstrip('_'))","auto end = s.find_last_not_of('_');"],
  CF479A:['left = (x + y) * z','ll left = (x + y) * z;'],
  ABC096B:['boost = max(a) * (2 ** k)','ll boost = *max_element(a.begin(), a.end()) << k;'],
  ABC137B:['left = x - k + 1','ll left = x - k + 1;'],
  P5726:['removed = min(a) + max(a)','auto bounds = minmax_element(a.begin(), a.end());'],
  'transpose-matrix':['column = [row[j] for row in g]','for (const auto& row : g) column.push_back(row[j]);'],
  'maximum-number-of-balloons':["need = 2 if c in 'lo' else 1","int need = (c == 'l' || c == 'o') ? 2 : 1;"],
  HJ32:['while l >= 0 and r < len(s) and s[l] == s[r]:\n    l -= 1\n    r += 1','while (l >= 0 && r < s.size() && s[l] == s[r]) {\n    --l;\n    ++r;\n}'],
  'minimum-add-to-make-parentheses-valid':["if c == '(':\n    left += 1","if (c == '(') ++left;"],
  'string-compression':['while j < len(s) and s[i] == s[j]:\n    j += 1','while (j < s.size() && s[i] == s[j]) ++j;'],
  ABC237C:["mid = s.strip('a')","auto left = s.find_first_not_of('a');"],
  CF1B:['x, digit = divmod(x - 1, 26)',"char digit = 'A' + (x - 1) % 26;"],
  'longest-consecutive-sequence':['while y in seen:\n    y += 1','while (seen.count(y)) ++y;'],
  CF474B:['prefix[i] = prefix[i-1] + a[i]','partial_sum(a.begin(), a.end(), a.begin());'],
  'isomorphic-strings':['pairs = set(zip(s, t))','pairs.emplace(s[i], t[i]);'],
  'minimum-path-sum':['if i and j:\n    g[i][j] += min(g[i-1][j], g[i][j-1])','if (i && j) g[i][j] += min(g[i-1][j], g[i][j-1]);'],
  'count-square-submatrices-with-all-ones':['size = 1 + min(up, left, diagonal)','int size = 1 + min({up, left, diagonal});'],
  P1162:["if g[x][y] == '0':\n    q.append((x,y))","if (g[x][y] == '0') q.emplace_back(x,y);"],
  'edit-distance':['replace = dp[j-1] + (c != d)','int replaceCost = dp[j-1] + (c != d);'],
  'stone-game-vii':['left = s[r+1] - s[l+1] - dp[l+1][r]','ll left = s[r+1] - s[l+1] - dp[l+1][r];'],
  'next-permutation':['while i >= 0 and a[i] > a[i+1]:\n    i -= 1','while (i >= 0 && a[i] > a[i+1]) --i;'],
  ABC184D:['red = i / (i+j+h) * f(i+1,j,h)','double red = double(i) / (i+j+h) * d[i+1][j][h];'],
  'reverse-pairs':['while j < len(r) and u > 2*r[j]:\n    j += 1','while (j < r && a[i] > 2*a[j]) ++j;'],
  CF371C:['shortage = max(0, mid * need - stock)','ll shortage = max(0LL, mid * need - stock);'],
  P1462:['if a[i] <= mid:\n    dp[i] = b[i] + min(prev, prev2)','if (a[i] <= mid) dp[i] = b[i] + min(prev, prev2);']
 };
 function fragment(p,lang){
  const py=lang==='py',prefix=py?'# ':'// ';
  const start=py?p.offset-1:p.starterCpp.split('/*')[0].trimEnd().split('\n').length;
  const body=p[lang].split('\n').slice(start).map(l=>l.trim());
  const candidates=body.filter(l=>l&&!/(?:\bprint\(|\bcout\b|\bcin\b|\binput\(|^return\b|^import |^from |^def |^[{}]|[{:,(]$|^else|^(for|if|while)\s*\(|^<<|^break|^continue)/.test(l));
  const update=candidates.find(l=>/\+=|-=|\*=|\+\+|--|\b(?:min|max|abs|append|push|sort|pop|count|find|add|insert)\b|\[[^\]]+\] =/.test(l));
  const code=snippets[p.src]?.[py?0:1]||update||candidates.at(-1);
  if(!code)throw Error('Missing skill fragment for '+p.name);
  return prefix+p.tags.at(-1)+' · '+p.hint+'\n'+prefix+p.idea.split('。')[0]+'。\n'+code
 }
 function layout(p,demo,btn){
  const option=(i,title)=>btn('demo-'+i,title,'oj-btn'+(demo===i?' send':''));
  return '<div class="ql"><div class="oj-line"><b>'+e(p.tags.at(-1))+' · 逐步推演</b><div class="oj-flex">'+
   option(0,'题目样例')+option(1,'换组数据')+'</div></div><p>'+e(p.idea)+'</p>'+
   '<div class="viz"><div class="oj-line"><span id="counter"></span><div class="oj-flex">'+
   btn('prev','上一步','oj-btn')+btn('play','播放','oj-btn send')+btn('nextframe','下一步','oj-btn')+
   '</div></div><input type="range" id="step" min="0" aria-label="算法步骤">'+
   '<div id="explain" aria-live="polite"></div><div id="ql-figure"></div><pre id="ql-line"></pre><div id="ql-vars"></div></div>'+
   '<p class="fine">按 Python 参考程序推演，黄色表示变化。长过程选取关键帧，长数组只展示前 12 项。'+e(p.complexity)+'</p></div>'
 }
 function frames(p,demo){
  return [[0,{}],...p.demos[demo],[-1,{}]]
 }
 function cells(v,old){
  if(Array.isArray(v)){
   const grid=Array.isArray(v[0]);
   if(grid)return '<div class="ql-matrix">'+v.map((row,j)=>cells(row,old?.[j])).join('')+'</div>';
   return '<div class="ql-row">'+(v.map((x,j)=>'<span class="'+(changed(x,old?.[j])?'diff':'')+'">'+e(repr(x))+'</span>').join('')||'∅')+'</div>'
  }
  if(v&&typeof v==='object')return '<div class="ql-row">'+(Object.entries(v).map(([k,x])=>'<span class="'+(changed(x,old?.[k])?'diff':'')+'">'+e(k)+' → '+e(repr(x))+'</span>').join('')||'∅')+'</div>';
  if(typeof v==='string'&&v.length>1)return cells([...v],typeof old==='string'?[...old]:[]);
  return '<span class="'+(changed(v,old)?'diff':'')+'">'+e(v===''?'空串':v)+'</span>'
 }
 const labels={ans:'答案',best:'最优值',q:'队列',stack:'栈',dp:'状态表',seen:'已访问',cnt:'计数',pos:'位置',dist:'距离',size:'子树大小',color:'颜色',mask:'掩码',cur:'当前值',last:'上一次',need:'还需',total:'合计',tree:'树状数组',path:'路径',degree:'出度',prev:'上一步'};
 function treeView(parent,v){
  const n=parent.length,depth=[0],layers=[[0]],xy=[];
  for(let i=1;i<n;i++){
   const d=depth[parent[i]]+1;depth.push(d);
   (layers[d]??=[]).push(i)
  }
  layers.forEach((nodes,d)=>nodes.forEach((i,j)=>xy[i]=[240*(j+1)/(nodes.length+1),16+36*d]));
  const cur=v.i??v.x;
  let edges='',points='';
  for(const [i,[x,y]] of xy.entries()){
   const [u,w]=xy[parent[i]],hot=cur===i;
   if(i)edges+='<line x1="'+u+'" y1="'+w+'" x2="'+x+'" y2="'+y+'" stroke="'+(hot?'#cf7113':'#819fc1')+'" stroke-width="2"/>';
   points+='<circle cx="'+x+'" cy="'+y+'" r="11" fill="'+(hot?'#ffda62':i===parent[cur]?'#a0f4cf':'white')+'" stroke="#24436c"/><text x="'+x+'" y="'+(y+4)+'" text-anchor="middle" font-size="11" fill="#19325a">'+i+'</text>'
  }
  return '<div class="ql-caption">树结构 · 圆内为节点编号</div><svg class="ql-tree" role="img" aria-label="树的父子关系" viewBox="0 0 240 '+layers.length*36+'">'+edges+points+'</svg>'
 }
 function diagram(p,input,v,old){
  if(p.constraints.includes('a[0] == 0')){
   const a=input.trim().split('\n')[1].split(' ').map(Number);
   if(a.length<=10)return treeView(a,v)
  }
  if(Array.isArray(v.g)&&Array.isArray(v.g[0])){
   const infection=p.src==='rotting-oranges';
   const caption=infection?'仓库 · 绿为鲜果，橙为坏果，灰为空位':'网格 · 深蓝框标记当前坐标';
   const r=v.i??v.r,c=v.j??v.c;
   return '<div class="ql-caption">'+caption+'</div><div class="ql-map">'+v.g.map((row,i)=>'<div>'+row.map((x,j)=>{
    const color=infection?['#e1e8f2','#90e5bb','#ffad72'][x]:changed(x,old.g?.[i]?.[j])?'#ffdf7c':'#fff';
    return '<span style="background:'+color+'" class="'+(r===i&&c===j?'cursor':'')+'">'+e(x)+'</span>'
   }).join('')+'</div>').join('')+'</div>'
  }
  const seq=typeof v.s==='string'?[...v.s]:Array.isArray(v.a)?v.a:[];
  if(!seq.length||seq.some(x=>typeof x==='object'))return '';
  const i=v.i??(v.l!=null?v.l:-1),active=j=>j===i||j===v.r||j===v.j;
  return '<div class="ql-caption">'+(typeof v.s==='string'?'字符':'数组')+' · 下方为下标</div><div class="ql-tape">'+seq.map((x,j)=>
   '<div class="'+(active(j)?'cursor':j>=v.l&&j<=(v.r??i)?'range':'')+'">'+e(x)+'<small>'+j+'</small></div>').join('')+'</div>'
 }
 function describeChange(keys,v,old){
  const edits=keys.map(k=>{
   const label=labels[k]||k;
   if(typeof v[k]==='number'&&typeof old[k]==='number')return label+' '+old[k]+' → '+v[k];
   if(Array.isArray(v[k])&&Array.isArray(old[k])){
    const i=v[k].findIndex((x,j)=>changed(x,old[k][j]));
    if(i>=0&&typeof v[k][i]!=='object')return k+'['+i+'] ← '+v[k][i]
   }
   return label
  });
  return edits.length?'更新 '+edits.slice(0,4).join('、'):'检查当前状态'
 }
 function draw(p,trace,frame,demo){
  const [line,vars]=trace[frame],prev=trace[frame-1]?.[1]||{};
  const keys=Object.keys(vars),updates=keys.filter(k=>changed(vars[k],prev[k]));
  const [input,output]=p.cases[demo],code=p.py.split('\n')[line-1]?.trim();
  const end=line===-1,start=line===0;
  document.getElementById('explain').textContent=start?'读入数据 · '+p.hint:end?'标准输出 · '+(demo?'第二组执行结束，回拖进度条可以检查中间值。':p.why):
   '第 '+line+' 行执行后 · '+describeChange(updates,vars,prev);
  document.getElementById('ql-line').textContent=start?input.trimEnd():end?output:code;
  const panel=document.getElementById('ql-vars');
  document.getElementById('ql-figure').innerHTML=(!start&&!end)?diagram(p,input,vars,prev):'';
  const scalars=keys.filter(k=>typeof vars[k]!=='object'&&String(vars[k]).length<=10);
  const arrays=keys.filter(k=>!scalars.includes(k)&&k!=='g');
  panel.innerHTML='<div class="ql-scalars">'+scalars.map(k=>'<div><b>'+e(k)+'</b> '+cells(vars[k],prev[k])+'</div>').join('')+'</div>'+arrays.map(k=>'<div class="ql-var"><b>'+e(k)+'</b>'+cells(vars[k],prev[k])+'</div>').join('');
 }
 return {frames,draw,layout,fragment}
})();
