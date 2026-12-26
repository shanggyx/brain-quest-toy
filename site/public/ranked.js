window.Ranked=(()=>{
 'use strict';
 const pending=s=>s==='QUEUED'||s==='RUNNING';
 const points=i=>100+50*Math.floor(i/2);
 const label=job=>pending(job.state)?(job.state==='QUEUED'?'已排队':'复判中'):job.state;
 let dialog,timer,version=0;
 function open(){
  if(!dialog){
   dialog=document.createElement('dialog');dialog.id='rank-room';
   dialog.setAttribute('aria-labelledby','rank-title');
   document.body.append(dialog);
   dialog.addEventListener('close',()=>{clearTimeout(timer);version++;document.body.classList.remove('website-modal')});
   dialog.addEventListener('click',event=>{
    const b=event.target.closest('button');if(!b)return;
    if(b.hasAttribute('data-rank-close'))dialog.close();
    if(b.hasAttribute('data-rank-refresh'))refresh();
    if(b.hasAttribute('data-rank-problem')){dialog.close();Arena.ranked(+b.dataset.rankProblem)}
   })
  }
  document.body.classList.add('website-modal');
  dialog.innerHTML='<header><h2 id="rank-title">'+ART.icon('code',30)+' ACM 排位赛</h2><button class="site-btn" data-rank-refresh>刷新</button><button class="site-btn" data-rank-close>返回首页</button></header><div class="rank-body">正在读取本周赛况…</div>';
  dialog.showModal();dialog.scrollTop=0;refresh()
 }
 async function refresh(){
  const v=++version;
  clearTimeout(timer);
  const body=dialog.querySelector('.rank-body');
  try{
   const {nodes,week,wins,leaders,jobs}=await Site.api('/api/ranked');
   if(v!==version||!dialog.open)return;
   const rows=Challenges.problems.slice(0,6).map((p,i)=>`
    <button data-rank-problem="${i}" class="rank-choice ${wins.includes(i)?'won':''}">
     <b>${'ABCDEF'[i]}</b><span>${escapeHTML(p.name)}</span><small>${levels[p.level].name}</small>
     <strong>${wins.includes(i)?'✓ 已通过':'+'+points(i)+' 分'}</strong>
    </button>`).join('');
   const top=leaders.map((u,i)=>`<div class="rank-person ${u.userId===Site.user.id?'is-me':''}"><b>${i+1}</b>${Portal.portrait(u,25)}<span>${escapeHTML(u.nickname)}</span><strong>${u.points} 分</strong></div>`).join('');
   const history=jobs.map(j=>`<div class="rank-job">
    <time>${new Date(j.submittedAt).toLocaleString('zh-CN',{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false})}</time>
    <b>${'ABCDEF'[j.problem]} · ${j.lang==='cpp'?'C++':'Python'}</b><span>${j.totalMs==null?'等待结果':(j.totalMs/1000).toFixed(1)+' 秒'}</span>
    <strong class="${j.state==='AC'?'pass':pending(j.state)?'':'fail'}">${escapeHTML(label(j))}</strong></div>`).join('');
   const focus=document.activeElement?.dataset?.rankProblem;
   body.innerHTML=`<div class="rank-banner">
    <div><small>本周积分</small><b id="rank-score">${wins.reduce((s,i)=>s+points(i),0)} 分</b></div>
    <div><small>解题进度</small><b>${wins.length} / 6</b></div>
    <div><small>判题节点</small><b>${nodes} 在线</b></div>
   </div>
   <p class="rule">${escapeHTML(week)} 起 · 每周一零点（北京时间）重计。每题首次通过得分，同分按达成时间排序。</p>
   ${nodes?'':'<p class="fail">节点暂时离线。仍可本地运行，恢复后再提交。</p>'}
   <div class="rank-columns"><section><h3>本周题单</h3>${rows}
   <p class="rule">自测在本机运行。提交时上传源码，由服务端复判 10 组用例。任务结束后清空队列中的源码。超时会重新复核一次。离开页面不影响复判。</p></section>
   <section><h3>本周排行榜</h3><div class="rank-leaders">${top||'<p class="rule">本周还没有通过记录，来拿首分吧！</p>'}</div></section></div>
   <section class="rank-recent"><h3>最近提交</h3>${history||'<p class="rule">提交后可在这里查看复判结果。</p>'}</section>`;
   if(focus)body.querySelector('[data-rank-problem="'+focus+'"]')?.focus({preventScroll:true});
   if(jobs.some(j=>pending(j.state)))timer=setTimeout(refresh,2400)
  }catch(e){if(v===version)body.textContent=e.message+'。请点击刷新重试。'}
 }
 async function submit(problem,lang,source,show){
  const id=crypto.randomUUID();
  try{
   show('提交到服务器');
   let job=await Site.api('/api/ranked',{method:'POST',body:{id,problem,lang,source}});
   const started=Date.now(),until=started+16*60000;
   while(pending(job.state)){
    if(!show(label(job)))return {kind:'STOP'};
    if(Date.now()>until)throw Error('请在最近提交中查看最终结果');
    // Fast cache hits should be visible immediately. Back off while queued.
    const age=Date.now()-started;
    const delay=age<1000?300:job.state==='RUNNING'&&age<8000?450:age<20000?1500:2500;
    await new Promise(resolve=>setTimeout(resolve,delay));
    job=await Site.api('/api/ranked/'+id)
   }
   return {kind:job.state}
  }catch(e){
   return {kind:'ERR',error:e.status?e.message:'暂时无法确认结果，请回排位页查看最近提交。'}
  }
 }
 return {open,submit}
})();
