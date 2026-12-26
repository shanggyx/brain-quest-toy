// Passive abilities are resolved at grading time. The two active abilities
// are spent per stage, not per question. Review sessions never spend them.
const powers={
 cat:{title:'肉垫护盾',hint:'每局首次失误免扣一颗心。',color:'#72e8ad',passive:true},
 maodie:{title:'哈气反击',hint:'失误会扣心，但保住连击。下题震掉一个错项，记忆关自动填首格。',color:'#ffae57',passive:true},
 ember:{title:'一刀两断',hint:'每关一次，斩掉两个错项。记忆关自动填接下来两格。',color:'#ff8072'},
 sage:{title:'星砂停时',hint:'每关一次，冻结当前计时器 6 秒。看图、复原和冲刺时都能用。',color:'#8cdbff'}
};
function skillCard(id){
 const skill=powers[id];
 const code=codePowers[id];
 return `<strong>${skill.title} · ${skill.passive?'被动':'主动'}</strong><span>${skill.hint}</span><strong>ACM · ${code.title}</strong><span>${code.hint}</span>`
}
function skillDock(){
 if(review||phase==='between')return '';
 const skill=powers[hero];
 return `<div class="skill-dock" data-id="${hero}" style="--tone:${skill.color}">
  <div class="skill-label">${I(hero,38)}<div><b>${skill.title}</b><small id="skill-hint"></small></div></div>
  ${skill.passive?'<span class="passive">被动</span>':'<button id="cast" data-act="cast">发动 <kbd>Q</kbd></button>'}
 </div>`
}
function skillReady(){
 return !review&&run&&!paused&&timer&&run.castStage!==run.stage&&!powers[hero].passive&&
  (phase==='answer'||phase==='recall'||(hero==='sage'&&phase==='watch'))
}
function refreshSkill(){
 const hint=$('#skill-hint');if(!hint)return;
 const spent=run.castStage===run.stage;
 if(hero==='cat')hint.textContent=run.shield?'首次失误免扣心':'护盾已消耗';
 if(hero==='maodie')hint.textContent=run.rage?'反击就绪 · 下一题生效':run.assist?'反击生效 · 连击保留':'失误保连击，下题反击';
 if(powers[hero].passive)return;
 const btn=$('#cast');
 btn.disabled=!skillReady();
 const key=run.stage===1&&memoryRound?.type==='letters'?'1':'Q';
 btn.innerHTML=spent?'已用':phase==='watch'&&hero==='ember'?'待复原':'发动 <kbd>'+key+'</kbd>';
 hint.textContent=spent?(run.step+1===run.route.length?'本局技能已用完':'下一关恢复'):hero==='ember'?(run.stage===1?'自动补齐接下来两格':'斩掉两个错误选项'):'暂停倒计时 6 秒'
}
function removeChoices(count){
 const targets=shuffle([0,1,2,3].filter(i=>order[i]!==0&&!$('.option[data-choice="'+i+'"]').disabled)).slice(0,count);
 for(const i of targets)cutChoice(i)
}
function cutChoice(i){
  const b=$('.option[data-choice="'+i+'"]');
  b.disabled=true;b.classList.add('cut');b.setAttribute('aria-label','已排除 '+ 'ABCD'[i])
}
function burnRage(){
 run.assist=!review&&run.rage;
 if(run.assist){
  run.rage=false;
  if(phase==='answer')removeChoices(1);
  else{typed.push(pattern[0]);$('.slots').innerHTML=slots(typed);$('.slot').classList.add('filled')}
 }
 refreshSkill()
}
function cast(){
 if(!skillReady())return;
 const now=performance.now();if(now>=timer.end||Timing.reason()){tick();return}
 run.castStage=run.stage;
 if(hero==='sage'){
  timer.hold=now+6000;timer.end+=6000;
  skillEffect('时间冻结','6 秒');tick()
 }else{
  if(phase==='answer'){
   removeChoices(2);skillEffect('一刀两断','斩掉 2 个错项')
  }else{
   const from=typed.length;
   typed.push(...pattern.slice(from,from+2));
   $('.slots').innerHTML=slots(typed);
   const mark=()=>document.querySelectorAll('.slot').forEach((s,i)=>{
    if(i>=from&&i<typed.length)s.classList.add('filled')
   });
   mark();skillEffect('一刀两断','补齐 '+(typed.length-from)+' 格');
   if(typed.length===pattern.length){memoryEnd(true,false);mark()}
  }
 }
 refreshSkill()
}
function mistake(){
 if(hero==='cat'&&run.shield){
  run.shield=false;run.blocked=true;
  skillEffect('喵！接住了','免扣 1 颗心')
 }else{
  run.hp--;
  if(hero==='maodie'){
   run.rage=run.hp>0;
   skillEffect('哈——！',run.hp?(run.streak?'保住 '+run.streak+' 连对':'反击就绪'):'最后的倔强')
  }
 }
}
function skillEffect(title,detail){
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 document.querySelector('.burst')?.remove();
 const fx=document.createElement('div');
 fx.className='burst '+hero;fx.setAttribute('role','status');
 fx.style.setProperty('--tone',powers[hero].color);
 fx.innerHTML=`<div class="callout">${I(hero,76)}<div><b>${title}</b><span>${detail}</span></div></div>`;
 document.body.append(fx);
 if(!reduced&&typeof fx.animate==='function'){
  const maodie=hero==='maodie';
  const area=$('.panel');
  if(maodie){
   const jitter=[0,-7,7,-5,5,-3,3,0].map((x,i)=>({transform:'translate('+x+'px,'+(i%2?x/2:-x/2)+'px)'}));
   app.animate(jitter,{duration:360});$('#world').animate(jitter,{duration:365});
  }
  const rect=area.getBoundingClientRect();
  const cx=rect.left+rect.width/2,cy=rect.top+rect.height/2;
  if(hero==='cat'){
   const bubble=document.createElement('div');bubble.className='bubble';
   Object.assign(bubble.style,{left:rect.left-5+'px',top:rect.top-5+'px',width:rect.width+10+'px',height:rect.height+10+'px'});
   fx.append(bubble)
  }
  if(hero==='ember'){
   const targets=document.querySelectorAll('.cut,.slot.filled');
   targets.forEach(b=>{
    const r=b.getBoundingClientRect(),blade=document.createElement('i');
    blade.className='blade';blade.style.cssText='left:'+r.left+'px;top:'+(r.top+r.height*.5)+'px;width:'+r.width+'px';fx.append(blade)
   })
  }
  for(let i=0;i<26;i++){
   const angle=i*Math.PI*2/26;
   const particle=document.createElement('i');
   const dx=Math.cos(angle),dy=Math.sin(angle);
   const radius=65+Math.random()*96;
   const x=cx+dx*rect.width*.41,y=cy+dy*rect.height*.39;
   particle.className='particle';
   particle.style.left=x+'px';particle.style.top=y+'px';
   if(hero==='cat'&&i%3===0)particle.innerHTML=I('heart',21);
   if(hero==='sage')particle.textContent=i%2?'✦':'❄';
   if(maodie&&i%2===0)particle.classList.add('puff');
   fx.append(particle);
   particle.animate([
    {opacity:0,transform:'scale(.25)'},
    {opacity:1,offset:.14},
    {opacity:0,transform:'translate('+dx*radius+'px,'+(dy*radius-45)+'px) rotate('+(i*33)+'deg) scale('+(maodie?1.6:.8)+')'}
   ],{duration:650+Math.random()*420,fill:'both',easing:'ease-out'})
  }
 }
 setTimeout(()=>fx.remove(),1250)
}
