(() => {
  'use strict';
  const scripts=document.currentScript.dataset.scripts.split(' ');
  const status=text=>{
    Site.status=text;
    dispatchEvent(new Event('site-status'));
  };
  let access=null, renewing=null;
  const channel=typeof BroadcastChannel==='function'?new BroadcastChannel('quest-login'):null;
  if(channel)channel.onmessage=()=>location.reload();
  const locked=fn=>navigator.locks?navigator.locks.request('quest-session',fn):fn();
  function reload(){
    channel?.postMessage('changed');
    location.reload()
  }
  const labels={400:'请求格式不正确',401:'登录已失效，请刷新后登录',403:'无权执行此操作',409:'数据已更新，请刷新',413:'提交内容过大',429:'操作频繁，稍后重试'};
  async function request(path,{method='GET',body}={},bearer=null){
    if(!path.startsWith('/api/'))throw Error('仅允许站内接口');
    const headers={'X-Quest':'1'};
    if(Site.user)headers['X-Account-Id']=Site.user.id;
    if(bearer)headers.Authorization='Bearer '+bearer;
    const opts={method,headers,cache:'no-store',credentials:'same-origin',mode:'same-origin',signal:AbortSignal.timeout(12000)};
    if(method!=='GET'){headers['Content-Type']='application/json';opts.body=JSON.stringify(body??{})}
    const res=await fetch(path,opts);
    const data=await res.json().catch(()=>({}));
    if(!res.ok)throw Object.assign(new Error(data.message||labels[res.status]||'服务暂不可用'),{status:res.status});
    return data
  }
  async function refresh(){
    return renewing??=locked(async()=>{
      const next=await request('/api/auth/refresh',{method:'POST'});
      if(Site.user&&next.user?.id!==Site.user.id){location.reload();throw Error('登录状态已变更')}
      access=next.accessToken;
      return next.user
    }).finally(()=>{renewing=null})
  }
  async function api(path,opts){
    const sent=access;
    try{return await request(path,opts,sent)}
    catch(e){
      if(e.status!==401||!sent)throw e;
      if(sent===access)await refresh();
      return request(path,opts,access)
    }
  }
  async function identify(action,body){
    await locked(()=>request('/api/auth/'+action,{method:'POST',body}));
    reload()
  }
  const Site=window.Site={
    api,user:null,status:'游客',
    login:body=>identify('login',body),register:body=>identify('register',body),
    reloadProfile:reload,syncNow:()=>Cloud.flush(),
    async logout(){
      if(!await Cloud.flush(false)&&!confirm('云端尚未同步，仍要退出吗？本机记录会保留。'))return;
      await identify('logout')
    },
    record({score,elapsed}){
      if(!Site.user||score<=0)return;
      api('/api/scores',{method:'POST',body:{score,elapsed}}).catch(()=>status('未上榜 · 战绩已存本机'))
    }
  };
  async function boot(){
    window.engineRoot='/runtime/';
    if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js',{updateViaCache:'none'}).catch(()=>{});
    Site.user=await refresh();
    if(Site.user)window.brainQuestProfile={toy:'website',toyOpenId:Site.user.id};
    await Cloud.prepare(Site.user,api,status);
    await Promise.all(scripts.map(src=>new Promise((resolve,reject)=>{
      const script=document.createElement('script');
      script.src=src;script.async=false;script.onload=resolve;script.onerror=()=>reject(Error('无法加载 '+src));
      document.head.append(script)
    })));
    document.dispatchEvent(new Event('quest-scripts-ready'));
    await Saves.ready;
    Cloud.start();
    Portal.mount();
    document.getElementById('site-loading').remove()
  }
  boot().catch(e=>{
    const el=document.getElementById('site-loading');
    el.textContent='启动失败，请刷新重试。'+e.message;
    console.error(e)
  })
})();
