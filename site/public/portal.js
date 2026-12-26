// Account controls belong to the standalone website, separate from the offline entry.
window.Portal=(()=>{
 'use strict';
 const avatars={cat:'小猫',maodie:'耄耋',ember:'赤羽',sage:'星砂'};
 const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const avatar=(value,size=28)=>ART.icon(Object.hasOwn(avatars,value)?value:'cat',size);
 const statusLabel={APPROVED:'已通过',PENDING:'审核中',REJECTED:'未通过'};
 function portrait(user,size=28){
  const url=user?.avatarUrl;
  if(!/^\/api\/avatar\/[a-f0-9-]{36}(\?v=[\w.-]+)?$/i.test(url))return avatar(user?.avatar,size);
  return `<img class="site-avatar" src="${esc(url)}" width="${Number(size)}" height="${Number(size)}" alt="">`
 }
 function reviewNote(u){
  if(!u.id)return '<p class="site-sub">昵称仅限中英文、数字、空格及 · _ -，审核通过后公开。注册后可上传自定义头像。</p>';
  return `<div class="site-row">${portrait(u,46)}
   <div class="site-grow"><b>对外显示 · ${esc(u.displayName||'玩家')}</b>
    <span class="site-sub">昵称${statusLabel[u.nicknameStatus]||'待审核'} · ${u.avatarStatus==='NONE'?'预设头像':'自定义头像'+(statusLabel[u.avatarStatus]||'待审核')}</span>
    ${u.reviewReason?`<span class="site-reason">审核意见 · ${esc(u.reviewReason)}</span>`:''}
   </div>
   ${btn('avatar','自定义头像')}
  </div><p class="site-sub">修改昵称或上传头像需经人工审核，通过后才会公开。已通过的自定义头像会优先显示。</p>`
 }
 function avatarPanel(){
  const u=Site.user;
  open('自定义头像',portrait(u),`
   <form class="site-stack" data-form="avatar">
    <div class="site-row">
     <div id="site-preview">${portrait(u,94)}</div>
     <div class="site-grow"><b id="site-preview-label">当前公开头像</b>
      <span class="site-sub">上传 JPG 或 PNG，最大 3 MB。自动从中心裁剪为正方形。</span>
     </div>
    </div>
    <label class="site-upload"><input name="upload" type="file" accept="image/png,image/jpeg" required><b>选择图片</b><span class="site-cut">尚未选择文件</span></label>
    <p class="site-info">选择图片仅在本机预览。提交后由管理员审核，审核通过后才向其他玩家展示。请使用有权分享的图片，勿上传冒充他人、涉黄暴恐、引流广告或含个人联系方式的内容。驳回后删除待审图片，并用图片摘要在 30 天内拦截相同上传。</p>
    <button class="site-btn site-go" type="submit" disabled>提交审核</button>
   </form>
   <div class="site-inline site-space">
    <button class="site-link" data-site="profile">返回个人资料</button>
    ${u.avatarUrl||u.avatarStatus==='PENDING'?btn('remove-avatar','恢复预设头像','site-danger'):''}
   </div>`);
  const form=find('[data-form=avatar]'),input=form.elements.upload,send=form.querySelector('[type=submit]');
  let sequence=0;
  input.onchange=async()=>{
   const step=++sequence,file=input.files[0];
   send.disabled=true;
   find('.site-upload span').textContent=file?.name||'尚未选择文件';
   find('#site-preview').innerHTML=portrait(u,94);
   find('#site-preview-label').textContent='当前公开头像';
   showMessage('');
   if(!file)return;
   if(!['image/png','image/jpeg'].includes(file.type)||file.size>3145728)return showMessage('请选择不超过 3 MB 的 JPG 或 PNG 图片。',true);
   let bitmap;
   try{
    bitmap=await createImageBitmap(file);
    if(step!==sequence||!form.isConnected)return;
    const side=Math.min(bitmap.width,bitmap.height);
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=192;
    canvas.getContext('2d').drawImage(bitmap,(bitmap.width-side)/2,(bitmap.height-side)/2,side,side,0,0,192,192);
    find('#site-preview').replaceChildren(canvas);
    find('#site-preview-label').textContent='本机预览';
    send.disabled=false
   }catch{
    if(step===sequence&&form.isConnected)showMessage('图片读取失败，请重新选择。',true)
   }finally{bitmap?.close()}
  }
 }
 async function changeAvatar(remove){
  const canvas=find('#site-preview canvas');
  if(!remove&&!canvas)throw Error('请先选择图片。');
  const payload=remove?{method:'DELETE'}:{method:'POST',body:{image:canvas.toDataURL('image/png')}};
  const {user}=await Site.api('/api/profile/avatar',payload);
  return Site.reloadProfile(user)
 }
 const date=value=>value?new Date(value).toLocaleString('zh-CN',{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false}):'—';
 const duration=ms=>{
  const sec=Math.ceil(Math.max(0,Number(ms)||0)/1000);
  return Math.floor(sec/60)+' 分 '+sec%60+' 秒'
 };
 const btn=(id,text,extra='')=>`<button type="button" data-site="${id}" class="site-btn ${extra}">${text}</button>`;
 const submit=text=>`<button class="site-btn site-go" type="submit">${text}</button>`;
 let nav,dialog,version=0;
 const find=s=>dialog.querySelector(s);
 const isAdmin=()=>Site.user?.role==='ADMIN';
 function showMessage(message,error=false){
  const el=find('#site-alert');
  el.toggleAttribute('data-error',error);
  el.textContent=message;
  if(error&&!el.closest('[hidden]'))dialog.scrollTop=0
 }
 function syncStatus(){
  const label=Site.status||(Site.user?.syncEnabled?'等待同步':'仅本机');
  for(const node of document.querySelectorAll('#site-nav [data-site=sync],#site-dialog .site-cloud-state')){
   node.textContent=label;
   node.title=label;
   node.dataset.tone=/失败|冲突|错误|失效/.test(label)?'error':/仅本机|离线|等待|暂停/.test(label)?'warn':'ok'
  }
 }
 function header(){
  const u=Site.user;
  nav.innerHTML=`<div class="site-inner">
   ${u?`<button class="site-person" data-site="account" aria-label="账号设置" title="账号设置">${portrait(u,26)}<span>${esc(u.nickname)}</span></button>
    <button class="site-sync" data-site="sync" aria-label="云存档状态" aria-live="polite"></button>`:
    `<div class="site-person">${avatar('cat',26)}<span>游客</span></div><span class="site-guest">进度保存在本机</span>`}
   <button data-site="ranked" aria-label="ACM 排位">${ART.icon('code',23)}<span>ACM </span>排位</button>
   <button data-site="rank">${ART.icon('trophy',22)}排行榜</button>
   ${isAdmin()?'<button data-site="admin">管理</button>':''}
   ${u?'':'<button data-site="login">登录</button><button data-site="register">注册</button>'}
  </div>`;
  syncStatus()
 }
 function open(title,icon,body,wide=false){
  ++version;
  dialog.toggleAttribute('data-wide',wide);
  dialog.innerHTML=`<header class="site-title">${icon}<h2 id="site-heading">${title}</h2>
   <button class="site-close" type="button" data-site="close" title="返回首页" aria-label="返回首页">×</button></header>
   <div class="site-body"><div id="site-alert" class="site-alert" role="status"></div><div id="site-content" class="site-stack">${body}</div></div>`;
  document.body.classList.add('website-modal');
  if(!dialog.open)dialog.showModal();
  dialog.scrollTop=0;
  if(find('[autofocus]'))find('[autofocus]').focus({preventScroll:true});
  else find('.site-close').focus({preventScroll:true});
  return version
 }
 function preferences(user){
  return `<label class="site-field">公开昵称
    <input name="nickname" value="${esc(user.nickname)}" maxlength="16" required autocomplete="nickname" placeholder="排行榜显示的名字"></label>
   ${reviewNote(user)}
   <fieldset class="site-avatars"><legend>账号头像</legend>
    ${Object.entries(avatars).map(([id,name])=>`<label><input type="radio" name="avatar" value="${id}" ${user.avatar===id?'checked':''}>${avatar(id,36)}${name}</label>`).join('')}
   </fieldset>
   <div class="site-info"><label class="site-toggle"><input type="checkbox" name="syncEnabled" ${user.syncEnabled?'checked':''}>开启云存档</label>
   <p>将当前存档的闯关进度、错题、战绩和代码草稿同步到本站服务器。6 个存档切换时分别同步。关闭后仅保存到本机。</p></div>`
 }
 function auth(register){
  open(register?'注册账号':'账号登录',avatar('cat'),`
   <form class="site-stack" data-form="${register?'register':'login'}">
    <label class="site-field">用户名<input name="username" required autofocus autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="24" pattern="[A-Za-z0-9_]{3,24}" title="3～24 位英文字母、数字或下划线" placeholder="3～24 位英文字母、数字或下划线"></label>
    ${passwordField(register,'密码')}
    ${register?preferences({nickname:'',avatar:'cat'}):''}
    <p class="site-sub">游客与账号的存档相互独立。登录后参与本周娱乐榜，榜上显示公开昵称和头像。</p>
    ${submit(register?'注册并登录':'登录')}
   </form>
   <div class="site-inline site-space">
    <button class="site-link" data-site="${register?'login':'register'}">${register?'已有账号，去登录':'没有账号？注册新账号'}</button>
    ${register?'':'<button class="site-link" data-site="forgot">忘记密码？</button>'}
   </div>`)
 }
 function accountTabs(devices){
  return `<div class="site-tabs"><button data-site="profile" aria-pressed="${!devices}">个人资料</button>
   <button data-site="devices" aria-pressed="${devices}">登录设备</button></div>`
 }
 function account(){
  const u=Site.user;
  open('账号设置',portrait(u),`${accountTabs(false)}
   <div class="site-inline site-space"><b>@${esc(u.username)}</b>
    <div class="site-inline"><button class="site-link" data-site="email">邮箱设置</button>
    <button class="site-link" data-site="logout">退出登录</button></div></div>
   <form class="site-stack" data-form="profile">
    ${preferences(u)}
    <div class="site-inline site-space"><span class="site-cloud-state site-sub"></span>
     ${u.syncEnabled?btn('sync-now','立即同步'):''}</div>
    ${submit('保存设置')}
   </form>`);
  syncStatus()
 }
 const passwordField=(reset,label=reset?'新密码':'当前密码')=>`<div class="site-field">
  <label for="site-password">${label}</label>
  <div class="site-secret"><input id="site-password" type="password" name="password" required minlength="10" maxlength="72" autocomplete="${reset?'new-password':'current-password'}" placeholder="10～72 个字符">
   <button type="button" data-site="eye" aria-label="显示密码" title="显示密码" aria-pressed="false" aria-controls="site-password">
    <svg width="21" height="21" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
     <path d="M2 12 Q12 -3 22 12 Q12 27 2 12Z"/><circle cx="12" cy="12" r="3.4"/><path d="M3 3 L21 21" class="site-slash"/>
    </svg>
   </button>
  </div></div>`;
 function togglePassword(button){
  const input=find('#site-password'),show=input.type==='password';
  input.type=show?'text':'password';
  button.setAttribute('aria-pressed',String(show));
  button.title=show?'隐藏密码':'显示密码';
  button.setAttribute('aria-label',button.title)
 }
 const mailBack=reset=>reset?'<button class="site-link" data-site="login">返回登录</button>':'<button class="site-link" data-site="profile">返回个人资料</button>';
 function mailForm(reset,email){
  return `<p class="site-info site-mail">${reset?'输入已绑定的邮箱，验证后可设置新密码。':email?'当前已绑定 <b>'+esc(email)+'</b>。如需更换，请在下方验证新邮箱。':'验证邮箱后，可以用它找回密码。'}</p>
   <form class="site-stack" data-form="${reset?'reset-request':'email-start'}">
    <label class="site-field">${reset?'已绑定邮箱':email?'新邮箱':'邮箱地址'}
     <input type="email" name="email" required autofocus autocomplete="email" maxlength="254" placeholder="name@example.com"></label>
    ${reset?'':passwordField(false)}
    ${submit('获取验证码')}
   </form>${mailBack(reset)}`
 }
 async function emailSettings(){
  const id=open('邮箱设置',avatar(Site.user.avatar),'<div class="site-list">正在读取邮箱…</div>'+mailBack(false));
  const {email}=await Site.api('/api/email');
  if(id===version)open('邮箱设置',avatar(Site.user.avatar),mailForm(false,email))
 }
 function verifyMail(reset,email){
  open(reset?'重设密码':'验证邮箱',ART.icon('note',26),`
   <p class="site-info site-mail">本地演示，验证码写入 <code>site/.local/mailbox-${location.port}</code>，未发送邮件。</p>
   <form class="site-stack" data-form="${reset?'reset':'email-verify'}">
    <p class="site-mail"><b>${esc(email)}</b><br>验证码 10 分钟内有效。</p>
    <input type="hidden" name="email" value="${esc(email)}">
    <label class="site-field">验证码<input name="code" inputmode="numeric" pattern="[0-9]{8}" maxlength="8" required autofocus autocomplete="one-time-code" placeholder="8 位数字"></label>
    ${reset?passwordField(true):''}
    ${submit(reset?'保存新密码':'确认绑定')}
   </form>
   <div class="site-inline site-space">${mailBack(reset)}
    <button class="site-link" data-site="${reset?'forgot':'email'}">重新获取验证码</button></div>`)
 }
 async function mailAction(action,values){
  const id=version, email=values.get('email').trim(), password=values.get('password'), code=values.get('code');
  const requests={
   'email-start':['/api/email/start',{email,password}],
   'email-verify':['/api/email/verify',{code}],
   'reset-request':['/api/auth/reset-request',{email}],
   reset:['/api/auth/reset',{email,code,password}]
  };
  const [path,body]=requests[action];
  await Site.api(path,{method:'POST',body});
  if(id!==version)return;
  if(action==='email-start'||action==='reset-request')return verifyMail(action==='reset-request',email);
  if(action==='reset'){auth(false);showMessage('密码已更新，请使用新密码登录。')}
  else{account();showMessage('邮箱已绑定，可用它找回密码。')}
 }
 async function devices(){
  const id=open('账号设置',avatar(Site.user.avatar),`${accountTabs(true)}
   <div class="site-list">正在读取登录设备…</div>`);
  const data=await Site.api('/api/sessions');
  if(id!==version)return;
  find('.site-list').innerHTML=data.sessions.map(s=>`<div class="site-row">
   <div class="site-grow"><b>${esc(s.device||'浏览器')}</b>
    <span class="site-sub">登录于 ${date(s.createdAt)}</span>
    <span class="site-sub">最近活跃 ${date(s.lastSeen)}</span></div>
   ${s.current?'<span class="site-badge">当前设备</span>':`<button class="site-btn site-danger" data-site="revoke" data-id="${esc(s.id)}">下线</button>`}
  </div>`).join('')
 }
 async function rank(){
  const id=open('本周娱乐榜',ART.icon('trophy',27),`
   <p class="site-info">每个账号取本周自由闯关最高分。成绩由客户端上报，关卡配置各不相同，仅供娱乐。</p>
   <div class="site-board">正在读取排行榜…</div>`,true);
  const {entries,me}=await Site.api('/api/leaderboard');
  if(id!==version)return;
  const myScore=!Site.user?'<button class="site-link" data-site="login">登录后参加排名</button>':
   me?`<span class="site-badge">我排第 ${esc(me.rank)} 名 · ${esc(me.score)} 分</span>`:'<span class="site-sub">本周还没有上榜成绩</span>';
  find('.site-board').innerHTML=`<div class="site-inline site-space">${myScore}<button class="site-link" data-site="rank">刷新</button></div>
   ${entries.length?`<table class="site-table"><thead><tr><th>名次</th><th>玩家</th><th>得分</th></tr></thead>
    <tbody>${entries.map((e,i)=>`<tr class="${e.userId===Site.user?.id?'site-current':''}">
     <td class="site-rank">${i+1}</td>
     <td><div class="site-row-player">${portrait(e,26)}<div class="site-grow"><b>${esc(e.nickname)}</b>
      <span class="site-sub">${date(e.createdAt)} · 用时 ${duration(e.elapsed)}</span></div></div></td>
     <td><strong>${esc(e.score)}</strong></td>
    </tr>`).join('')}</tbody></table>`:'<p class="site-empty">本周还没有成绩。登录后完成一次闯关，争取第一个上榜吧！</p>'}`
 }
 async function admin(query=''){
  const id=open('站点管理',ART.icon('note',26),`
   ${btn('reviews','审核昵称和头像')}
   <div class="site-info" id="site-stats">正在读取统计…</div>
   <form class="site-inline" data-form="search">
    <input class="site-grow" name="q" aria-label="按用户名查找" placeholder="按用户名查找" value="${esc(query)}" maxlength="24">
    <button type="submit" class="site-btn">查询</button>
    ${query?btn('admin','全部'):''}
   </form>
   <div class="site-list"></div>`,true);
  const data=await Site.api('/api/admin'+(query?'?q='+encodeURIComponent(query):''));
  if(id!==version)return;
  const {users,blocked,scores,saves}=data.stats;
  find('#site-stats').innerHTML=[['用户',users],['已封禁',blocked],['成绩',scores],['云存档',saves]]
   .map(([label,value])=>`<div><small>${label}</small><b>${esc(value)}</b></div>`).join('');
  find('.site-list').innerHTML=data.users.map(u=>`
   <div class="site-row site-admin-user" data-username="${esc(u.username)}">
    <div class="site-grow"><b>${esc(u.nickname)}</b>
     <span class="site-sub">@${esc(u.username)}${u.blocked?' · 已封禁':''}${u.hidden?' · 已隐藏成绩':''}</span></div>
    ${u.role==='ADMIN'?'<span class="site-badge">管理员</span>':`
     <button class="site-btn" data-site="hide" data-id="${esc(u.id)}" data-value="${!u.hidden}">${u.hidden?'恢复成绩':'隐藏成绩'}</button>
     <button class="site-btn${u.blocked?'':' site-danger'}" data-site="block" data-id="${esc(u.id)}" data-value="${!u.blocked}">${u.blocked?'解封':'封禁'}</button>`}
   </div>`).join('')||'<p class="site-empty">没有匹配的用户</p>'
 }
 async function reviews(query=''){
  const id=open('资料审核',ART.icon('note',26),`
   <div class="site-inline site-space">${btn('admin','返回管理')}${btn('reviews','刷新')}</div>
   <form class="site-inline" data-form="review-search">
    <input class="site-grow" name="q" aria-label="按用户名或昵称筛选审核" placeholder="用户名或昵称" value="${esc(query)}" maxlength="24">
    <button type="submit" class="site-btn">查询</button>
   </form>
   <p class="site-sub">核对昵称和头像有无冒名仿冒、违法或不良信息、侵权、隐私泄露、二维码及引流信息。存疑时请暂缓通过。审核意见会告知本人并记录在管理日志。</p>
   <div class="site-list">正在读取待审核资料…</div>`,true);
  const {reviews:rows}=await Site.api('/api/admin/reviews'+(query?'?q='+encodeURIComponent(query):''));
  if(id!==version)return;
  const decision=(key,label)=>`<select name="${key}" aria-label="${label}审核" required><option value="">选择结果</option><option value="yes">通过</option><option value="no">拒绝</option></select>`;
  find('.site-list').innerHTML=rows.map(r=>{
   const source=typeof r.image==='string'?r.image.replace(/\s+/g,''):'';
   const image=/^data:image\/(png|jpeg);base64,[a-zA-Z0-9+/]+=*$/.test(source);
   return `<form class="site-review" data-form="review" data-id="${esc(r.userId)}" data-version="${esc(r.version)}">
    <b>@${esc(r.username)}</b>
    ${r.nicknameStatus==='PENDING'?`<div class="site-inline site-space"><span class="site-grow">昵称　${esc(r.nickname)}</span>${decision('nicknameApproved','昵称')}</div>`:''}
    ${r.avatarStatus==='PENDING'?`<div class="site-inline site-space">${image?`<img class="site-avatar" width="110" height="110" src="${source}" alt="待审核头像">`:'头像读取失败，请刷新'}
      ${image?decision('avatarApproved','头像'):'<input type="hidden" name="avatarApproved" value="no">仅可拒绝'}</div>`:''}
    <div class="site-inline"><input name="reason" class="site-grow" placeholder="审核意见（可选）" aria-label="审核意见" maxlength="120">${submit('提交结果')}</div>
   </form>`
  }).join('')||'<p class="site-empty">没有待审核的资料。</p>'
 }
 async function decide(form,values){
  const id=version;
  const body={version:Number(form.dataset.version),reason:values.get('reason').trim()};
  for(const key of ['nicknameApproved','avatarApproved']){
   if(values.has(key))body[key]=values.get(key)==='yes'
  }
  await Site.api('/api/admin/reviews/'+encodeURIComponent(form.dataset.id),{method:'PATCH',body});
  if(id!==version)return;
  form.remove();
  if(!find('[data-form=review]'))find('.site-list').innerHTML='<p class="site-empty">当前列表已处理完毕。</p>';
  showMessage('审核结果已保存。')
 }
 function ask(button){
  const row=button.closest('.site-admin-user');
  find('.site-confirm')?.remove();
  const kind=button.dataset.site==='block'?'blocked':'hidden';
  row.insertAdjacentHTML('afterend',`<div class="site-info site-confirm">
   <p>确定要对 @${esc(row.dataset.username)} 执行「${esc(button.textContent)}」吗？</p>
   <div class="site-inline">${btn('cancel','取消')}
    <button class="site-btn site-danger" data-site="confirm" data-id="${esc(button.dataset.id)}" data-value="${button.dataset.value}" data-kind="${kind}">确认</button></div></div>`);
  find('[data-site=cancel]').focus()
 }
 async function formAction(form){
  const values=new FormData(form);
  const input=key=>String(values.get(key)||'').trim();
  if(['email-start','email-verify','reset-request','reset'].includes(form.dataset.form))return mailAction(form.dataset.form,values);
  if(form.dataset.form==='avatar')return changeAvatar(false);
  if(form.dataset.form==='review-search'&&isAdmin())return reviews(input('q'));
  if(form.dataset.form==='review'&&isAdmin())return decide(form,values);
  if(form.dataset.form==='search')return admin(input('q'));
  const creds={username:input('username'),password:values.get('password')};
  if(form.dataset.form==='login')return Site.login(creds);
  const profile={nickname:input('nickname'),avatar:input('avatar'),syncEnabled:values.has('syncEnabled')};
  if(!profile.nickname)throw Error('请填写公开昵称。');
  if(form.dataset.form==='register')return Site.register({...creds,...profile});
  const {user}=await Site.api('/api/me',{method:'PATCH',body:profile});
  return Site.reloadProfile(user)
 }
 async function click(button){
  const {site,id,value,kind}=button.dataset;
  switch(site){
   case 'close':dialog.close();break;
   case 'login':return auth(false);
   case 'register':return auth(true);
   case 'email':return emailSettings();
   case 'forgot':return open('找回密码',ART.icon('note',26),mailForm(true));
   case 'rank':return rank();
   case 'ranked':return Site.user?window.Ranked.open():auth(false);
   case 'account':case 'profile':case 'sync':return account();
   case 'devices':return devices();
   case 'logout':return Site.logout();
   case 'sync-now':await Site.syncNow();syncStatus();break;
   case 'revoke':
    await Site.api('/api/sessions/'+encodeURIComponent(id),{method:'DELETE',body:{}});
    return devices();
   case 'avatar':return avatarPanel();
   case 'remove-avatar':
    button.closest('.site-inline').innerHTML=`<p>已上传和待审核的头像都会删除。</p>${btn('avatar','取消')}${btn('confirm-avatar','确认恢复','site-danger')}`;
    break;
   case 'confirm-avatar':return changeAvatar(true);
   case 'reviews':if(isAdmin())return reviews();break;
   case 'admin':if(isAdmin())return admin();break;
   case 'block':case 'hide':return ask(button);
   case 'cancel':button.closest('.site-confirm').remove();break;
   case 'confirm':{
    const q=find('[name=q]').value;
    await Site.api('/api/admin/users/'+encodeURIComponent(id),{method:'PATCH',body:{[kind]:value==='true'}});
    return admin(q)
   }
  }
 }
 async function perform(button,action){
  if(button.disabled)return;
  if(dialog.open)showMessage('');
  button.disabled=true;
  const task=action(),id=version;
  try{await task}
  catch(error){
   if(dialog.open&&id===version){
    for(const pending of dialog.querySelectorAll('.site-list,.site-board,#site-stats')){
     if(pending.textContent.startsWith('正在读取'))pending.textContent=''
    }
    showMessage(error.message||'操作失败，请稍后重试。',true)
   }
  }finally{button.disabled=false}
 }
 function mount(){
  if(nav)return;
  nav=document.createElement('nav');nav.id='site-nav';nav.setAttribute('aria-label','账号与排行');
  document.querySelector('#app').before(nav);
  dialog=document.createElement('dialog');dialog.id='site-dialog';dialog.setAttribute('aria-labelledby','site-heading');
  document.body.append(dialog);
  for(const el of [nav,dialog]){
   el.addEventListener('click',e=>{
    const b=e.target.closest('button[data-site]');
    if(!b)return;
    e.stopPropagation();
    if(b.dataset.site==='eye')return togglePassword(b);
    perform(b,()=>click(b))
   })
  }
  dialog.addEventListener('submit',e=>{
   e.preventDefault();
   perform(e.target.querySelector('[type=submit]'),()=>formAction(e.target))
  });
  dialog.addEventListener('close',()=>{
   if(dialog.open)return;
   ++version;dialog.replaceChildren();
   document.body.classList.remove('website-modal')
  });
  window.addEventListener('site-status',syncStatus);
  header()
 }
 return {mount,portrait}
})();
