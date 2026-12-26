// Challenge assistance stays local. No power can advance the route by itself.
const codePowers={
 cat:{title:'九命容错',button:'开启容错',hint:'允许错 1 组，样例和最大规模用例必须正确。9/10 只算本局通关。'},
 maodie:{title:'哈气续时',button:'加时 3 分钟',hint:'本关加时 3 分钟，需通过全部 10 组用例。'},
 sage:{title:'星图推演',button:'生成思路',hint:'按本题生成分步思路，不提供代码。需通过全部 10 组用例。'},
 ember:{title:'赤羽点睛',button:'生成代码片段',hint:'按当前语言给出带注释的关键片段。需自行补全程序并通过 10 组用例。'}
};
const CodeStage=(()=>{
 function choose(level){
  const wins=Challenges.wins(read('acm-pass',[])),prev=read('last-stage-question',-1);
  const ids=Challenges.problems.flatMap((p,i)=>p.level===level&&!run?.codeIds?.includes(i)?[i]:[]);
  const fresh=ids.filter(i=>!wins.has(Challenges.key(i))&&Challenges.key(i)!==prev);
  const id=pick(fresh.length?fresh:ids.filter(i=>Challenges.key(i)!==prev));
  save('last-stage-question',Challenges.key(id));return id
 }
 function qualifies(checks,tolerate){
  return checks.length===10&&checks[0]&&checks[9]&&checks.filter(Boolean).length>=(tolerate?9:10)
 }
 // Extract a local update from the topic, never the complete program, I/O
 // or the follow-up reduction. Keep matched statements on the same scope.
 function fragment(p,lang){
  if(p.src)return QuestLesson.fragment(p,lang);
  const t=p.topic||p;
  const target={
   连续计数:/streak = .*if|streak = x/,定长滑窗:/\+= a\[i\]/,最大子段和:/= max\(/,
   双指针:p.topic?/v\[i\]/:/min\(ans/,动态规划:/dp\[i\] =|v\[i\]/,
   单调栈:p.topic?/v\[i\]/:/ans\[j\]/,
   位运算:/x &=/,约数枚举:/v\[i\] \+=/,滑动窗口:/v\[i\]/,子序列:/==\s*["']b/,
   KMP:/while /,'Z 函数':/while /,Manacher:/while /,树状数组:/v\[i\] -=/,
   '换根 DP':/v\[i\]/,耐心排序:/bisect_left\(tails|lower_bound\(/,对顶堆:/heappush\(hi|hi\.push/,
   倍数筛:/cnt\[j\]/,子树直径:/max\(.*v\[/,子树大小:/v\[a\[i\]\]/,叶子统计:/v\[a\[i\]\]/,
   前缀异或:/key = \(/,同余:/key = \(/,频次迁移:/ans \+=/,奇偶不变量:/flips \+=|\+\+flips/,贡献法:/ans \+=|total \+=/
  };
  const lines=t[lang].split('\n').map(line=>line.trim()).filter(line=>line&&!/^(?:[{}]|print\(|cout |return |import |from )/.test(line));
  const match=target[t.tag]||/v\[/;
  const at=lines.findIndex(s=>match.test(s)&&!/[{:]\s*$/.test(s));
  if(at<0)throw Error('Missing fragment: '+t.name+' '+lang);
  let core=lines[at];
  // Adjacent updates are useful together. Never cut a block in half.
  const before=lines[at-1],after=lines[at+1];
  const near=line=>line&&!/[{}:]\s*$/.test(line)&&!/^(for |else|while .*:$)/.test(line);
  const follow=['连续计数','定长滑窗','最大子段和','树形 DP','树状数组','贡献法','同余','前缀异或','子树直径','耐心排序','奇偶不变量','约数枚举'];
  if(follow.includes(t.tag)&&near(after))core+='\n'+after;
  else if(near(before)&&!/^(else|if .*:)$/.test(core)&&
    !['滑动窗口','换根 DP','倍数筛','贪心','树上独立集'].includes(t.tag))core=before+'\n'+core;
  const note=(t.idea.split('。').find(line=>line.length>9)||t.idea.split('。')[0])+'。';
  const mark=lang==='py'?'# ':'// ';
  return mark+t.tag+' · '+(t.reverse?'逆序处理':'关键更新')+'\n'+mark+note+'\n'+core
 }
 function tips(p,lang){
  if(hero==='sage'){
   const steps=(p.topic||p).idea.split('。').filter(s=>s&&!s.includes('下方第二排'));
   if(p.src)steps.unshift(p.hint.replace(/[。？]$/,''));
   if(p.topic)steps.push(p.goal.note.replace(/。$/,''));
   return '<h3>星图推演 · '+escapeHTML(p.topic?.tag||p.tag)+'</h3><ol>'+
    steps.map(s=>'<li>'+escapeHTML(s)+'。</li>').join('')+'</ol><p>'+escapeHTML(p.complexity)+'</p>'
  }
  if(hero==='ember')return '<h3>赤羽点睛 · '+(lang==='py'?'Python':'C++')+'</h3><pre class="solution">'+
   CodeEditor.highlight(fragment(p,lang),lang)+'</pre><p>这段更新需要放入自己的算法中。请补齐变量、循环和输出。</p>';
  return ''
 }
 function banner(m){
  const power=codePowers[hero];
  const message=m.done?m.success?(m.hits===10?'全部通过':'技能通关 · 不计题库 AC'):'超时未通过':
   m.used?({cat:'容错生效 · 至少 9/10，含样例和最大规模用例',maodie:'已加时 3 分钟 · 通过 10 组即可过关',sage:'思路已生成 · 通过 10 组即可过关',ember:'片段已生成 · 通过 10 组即可过关'})[hero]:power.hint;
  const button=m.done?`<button class="oj-btn send" data-oj="advance">${m.success&&run.index+1<Rules.part(3).count?'下一道编程题':m.success&&run.step+1<run.route.length?'继续闯关':'查看战绩'} →</button>`:
   m.used?(hero==='sage'||hero==='ember'?'<button class="oj-btn" data-oj="show-aid">查看提示</button>':'<b class="power-used">已发动</b>'):
   `<button class="oj-btn send" data-oj="code-power">${power.button}</button>`;
  return `<div class="power-avatar">${I(hero,40)}</div><div class="power-text"><strong>${heroes[hero]} · ${power.title}</strong><small>${message}</small></div>${button}`
 }
 return {choose,qualifies,fragment,tips,banner}
})();
