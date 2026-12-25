// Original pixel sprites. Each character is one painted cell.
const ART = (() => {
const palette={k:'#202748', w:'#fffef2',s:'#bfddf0',o:'#ff9d37',r:'#f85039',d:'#b9343d',p:'#ffac94',y:'#ffdd40',b:'#4985f8',n:'#334fa8',t:'#65e2ff',g:'#21bf88',l:'#a0f56c',v:'#9761ed',u:'#6639ba',a:'#dca061',h:'#92504a',m:'#674456',c:'#ffe4a7'};
const shapes={
code:`
 kkkkkkkkkkkkkk
kttttttttttttttk
ktkkkkkkkkkkkkbk
ktk   w  y   kbk
ktk  w  y  w kbk
ktk w   y   wkbk
ktk  w y   w kbk
ktk   wy  w  kbk
ktkkkkkkkkkkkkbk
kbbbbbbbbbbbbbbk
 kkkkkkkkkkkkkk
      kssk
    kksssskk
   kkkkkkkkkk`,
maodie:`
   kkkk             kkkk
   kopkkk         kkkpok
   kopppkkkkkkkkkkppppok
    koooooooooooooooook
    kooohhoohhoohoooook
   kooohhooohhooohhooook
   koooooooooooooooooook
   koookkkocccccokkkoook
   khoocwkkccccckkwcoohk
   koohcwkkccppckkwchoook
   khhccccccchhccccccohhk
    kocccckkkkkkkkccccok
    kocccckwkkkkwkccccok
     kccckkkkkkkkkkccck
      kcckddppppddkcck
  kk  kokckppppppkccok
 khokkohockkkkkkkkcohok
 kooohhooccccccccccoohk
  khkkooocwwwwwwwwwcoook
  kokhooccwwwwwwwwwcoohk
  kokoooccwwwwwwwwwcoook
   khhoooccwwwwwwwcoohk
    kkooookcccccckooook
      kwwwkkk  kkwwwwk
       kkkk      kkkk`,
ember:`
    kkkkk
  kkroorrkk
 krroorrdrk  kkkk
 krrrdkkkykkkroorkkk
 krrdk  kyrrrooorrrrk
 krdk  kkrroooorrrrrrk
 kdk  krrrooorrdrrroork
  k   krrorrrddcrrdrrrk
     krrrrddcccdrdcdrrk
     krrddcccccddccccdk
     kddpccckkccccckkck
      kdpcpckkccccckkck
       kddcppccccccppk
   kkkkkkkkcccccchcck
 krrroorrrrkkkkkkkkk
krrrddkkddrrrroorryk
 kkkk  kbnkkkkddkybk
  k   kbbtkbnnyyknnbk
 ktk kbbnkkbnnyynkkck
  ktkkcckyyyyyyyyk kk
   kkkykknnnbbbnnk
    kykknnnkknnnnk
   kyk kkkk  kkkk
    k  khhk  khhhk
       kkkk  kkkkk`,
sage:`
             kkkk
           kkvtvtk
          kvvvvukk
         kvvvuuk
        kvvvvvuuk
       kvvvvvvuuuk
      kvtvvvyvvvuuk
     kvtvvvyyyvvvuuk
     kggggggyggggggk
  kkkvvvvvvvvvvvvvvvkkk
 kttvvvvvvvvvvvvvvvvuuuk
  kkkkkuuuuuuuuuuukkkkk
 ktk  kyyyyycoyyyyyyk
ktwtk kyocckkcccckkok
 ktk  kyycckkcccckkyk
  k  kyoyppccccccppyok
  h kyookkcccccccckyyk
  h  kkkggkkkkkkkkggk
  h  kvvgtkggyyggktgk
  hkkvvvukvvvyyvvkuuvk
  hkcckkvvvvuuvvvvkkck
  h kkkuuvvvvuuuvvvukk
  h  kgggggggggggggggk
  h   kkkhhkkkkkhhkkk
  k     kkkk   kkkk`,
cat:`
       kkk         kkk
      kwwkk       kppk
      kwppkk     kpopk
     kwpppwwkkkkkoooook
     kwpwwwwooooooowook
     kwwwwwwwwooowwwwwkk
    kwwwwwwwwwwwwwwwwwwk
    kwwwwwwwwwwwwwwwwwwk
    kwwwwwkkwwwwwwwkkwwk
    kwwwwwkkwwwwwwwkkwwk
    kwwppwwwwwkkwwwwwppk
     kwwwwwwkwkwwkwwwwk
   kkkswwwwwwkekkwwwwk
  krrrkkkkwwwwwwwwkkk
 krrdkkrrrkkkkkkkkrrk
kddkkahkkrrrrrrrrrdk
 kkkaacakkddddddyykk
   kacankwwwksssyyk
 kkkaahkwwwwkwwwwwk
kookhhhkwwwskwwwwwk
kowkkmmkksskwwwwwsk
 kwwkkkkwkkwwwwwssk
  kssskwwwwwkkwwwsk
   kkkkssssskkssssk
       kkkkk  kkkk`.replace('e','w'),
trophy:`
   kkkkkkkk
 kkkyyyyyykkk
kkyywyyyyyooyk
kykywyyyyyokyk
kykywyyyyyokyk
koykyyyyyokyok
 kkkoyyyyokkk
    kooyok
     kyyk
     koyk
    koyyyk
   kkkkkkkk
   khhyyhhk
  kkkkkkkkkk`,
book:`
  kkkkkkkkkkk
 kggggggggggk
klglggggggggk
klglgwwwwwggk
klglgwwwwwggk
klglggggggggk
klglggggggggk
klglggggggggk
kgkkkkkkkkkkk
kkwwwwwwwwwk
ksssssrrsssk
kwwwwwrrwwwk
 kkkkkrrkkkkk
      r`,
note:`
   kkkkkkkkk
  kwwwwwwwsk
 kkkkkkkkwsk
kbbbbbbbkksk
kbtbbbbbkksk
kbtwwwwbkksk
kbtbbbbbkksk
kbtwwwbbkksk
kbtbbbbbkksk
kbnbbbbkkk
 kkkkkkk`,
case:`
     kkkkkk
    khkkkkhk
    khk  khk
 kkkkkkkkkkkkkk
kaaaaaaaaaaaaaak
kaccccccccccccak
kaaaaaaaaaaaaaak
khhaaaakkkaaaahk
khhhhhhkykhhhhhk
kakkkkkkykkkkkhk
kahhhhhkkkhhhhhk
kahhhhhhhhhhhhhk
kahhhhhhhhhhhhhk
khhhhhhhhhhhhhhk
 kkkkkkkkkkkkkk`,
cap:`
       kkk
     kkbbtkk
   kkbtbbbbnkk
 kkbtbbbbbbnnnkk
kbbbbbbbbnnnnnnnk
 kkbbbbnnnnnnkkok
   kkbnnbnnkk  ok
   kbkkbnkknk  ok
   kbbbkkbnnk  yk
   kbtbbbbnnk kyk
   knbbbbnnnk kyk
    kknnnnkk  kkk
      kkkk`,
dice:`
      kkkk
    kkvvvvkk
  kkvvvwwvvvkk
 kvevvwwwwvvvvk
kvvevvvwwvvvvuuk
kvvvveevvvvuuuwk
kvwwvvvevuuuuwwk
kvwwvvvvkuuuuwuk
kvvvwwvvkuwwuuuk
kvvvwwvvkuwwuuuk
kvvvvvvvkuuuuwuk
 kvvvvwwkuuuwwuk
  kkvvwwkuuuwkk
    kkvvkuukk
      kkkk`.replaceAll('e','w'),
heart:`
  kkk   kkk
 krrrkkkrrrk
krwwrrrrrrrrk
krwrrrrrrrrrk
krrrrrrrrrrdk
krrrrrrrrrddk
 krrrrrrrddk
  krrrrrddk
   krrrddk
    krddk
     kdk
      k`,
star:`
       k
      kyk
      kyk
     kyyyk
 kkkkyyyyokkkk
kwyyyyyyyyyyook
 kyyyyyyyyyook
  kyykyyykyok
   kykyyykok
   kyyyyyyok
  kyyyyyyyo ok
  kyyookoyoook
  kookk kkoook
  kkk     kkk`.replace('o o','oo'),
gem:`
   kkkkkkkk
  ktttwwttbk
 ktwttwtttbbk
kwwwwwttttbbbk
kbtwtttttbbbbk
 kbbtttttbbnk
  kbbtttbbnk
   kbbtbbnk
    kbbb nk
     kbnk
      kk`.replace('b n','bn'),
coin:`
   kkkk
  koyyyk
 kyywyyok
 koywyook
koywyoyyok
koywyoyyok
koywyoyyok
 koyyyook
 koyyyook
  kooook
   kkkk`,
flower:`
  ww
 wwww
wwyyww
wwyyww
 wwww
  gg g
g ggg
 ggg`,
flag:`
kk
kkyyy
kkrrryyy
kkrrrrrryy
kkrrrrrrryy
kkrrrrryy
kkrrryy
kkyyy
kk
kk
kk
kk
kk`
};
function paint(ctx,name,x,y,z=1,flip=false,colors={}) {
  const lines=shapes[name].trimEnd().split('\n').slice(1);
  const width=Math.max(...lines.map(l=>l.length));
  lines.forEach((row,j)=>[...row].forEach((v,i)=>{
    if(!palette[v])return;
    ctx.fillStyle=colors[v]||palette[v];ctx.fillRect(x+(flip?width-i-1:i)*z,y+j*z,z,z);
  }));
}
const icons={};
function icon(name,n=25){
 if(!icons[name]){
   const rows=shapes[name].trimEnd().split('\n').slice(1),w=Math.max(...rows.map(l=>l.length)), size=Math.max(w,rows.length);
   const c=document.createElement('canvas');c.width=c.height=size;
   paint(c.getContext('2d'),name,Math.floor((size-w)/2),Math.floor((size-rows.length)/2)); icons[name]=c.toDataURL();
 }
 return '<img alt="" class="icon" width="'+n+'" height="'+n+'" src="'+icons[name]+'">';
}
function logo(c){
 // Block lettering rendered in layers, including the stepped arcade shadow.
 const ctx=c.getContext('2d');
 // Each glyph is an independent 16 × 16 grid.
 const glyphs=[
 ['        ##      ',' ####   ##      ',' #### ##########',' ## #           ',' ## # # ##   # #',' #### #  ## ## #',' #### #   ###  #',' ## # #   ###  #',' ## # #  ## ## #',' #### # ##   # #',' #### #        #',' ## # #        #',' ## # ##########','##  # ##########','## ## #        #'],
 ['      ##        ','      ##        ','      ##        ',' ############## ',' ############## ','      ##     ## ','      ##     ## ','     ###     ## ','     ##      ## ','    ###      ## ','    ##       ## ','   ###       ## ','  ###        ## ',' ###     ###### ','###      #####  '],
 ['       ##       ','       ##       ','       ##       ','       ##       ','################','################','      ####      ','      ####      ','     ##  ##     ','    ###  ###    ','   ###    ###   ','  ###      ###  ',' ###        ### ','###          ###','##            ##'],
 [' ############## ',' ##          ## ',' ############## ',' ##          ## ',' ############## ','                ','  ############  ','  ##        ##  ','  ############  ','  ##        ##  ','  ############  ','  ##        ##  ','  ##        ##  ','  ############  ','  ##        ##  '],
 ['          ##    ','#####    ####   ','## ##   ######  ','## ##  ###  ### ','####  ###    ###','#### #  ###### #','## ##   ######  ','## ##           ','## ## ## ##  ## ','## ## ## ##  ## ','##### ##  #  ## ','####   #    ##  ','##          ##  ','##   ###########','##   ###########']
 ];
 c.width=96*6;c.height=23*6;
 function layer(dx,dy,r,fill){
 ctx.fillStyle=fill;
 glyphs.forEach((g,a)=>g.forEach((row,j)=>[...row].forEach((s,i)=>{
 if(s===' ')return;ctx.fillRect((3+18.5*a+i)*6+dx-r,(j+3)*6+dy-r,6+2*r,6+2*r);
 })));
 }
 layer(0,15,10,'#387aba');layer(0,10,10,'#152543');layer(0,6,9,'#152543');layer(0,0,9,'#152543');
 layer(0,5,1,'#96382e');layer(0,2,1,'#f69528');
 const grad=ctx.createLinearGradient(0,18,0,110);
 ['#fffde2','#fff7b8','#ffe965','#ffca31'].forEach((col,i)=>{grad.addColorStop(i/4,col);grad.addColorStop((i+1)/4,col)});
 layer(0,0,0,grad);
}
function landscape(canvas,active,character){
 const ctx=canvas.getContext('2d',{alpha:false});let W,H,unit,seed;
 function random(){seed=(seed*16807)%2147483647;return seed/2147483647}
 const R=Math.round,F=Math.floor;
 function box(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(R(x),R(y),R(w),R(h))}
 function circle(x,y,r,col){for(let b=-r;b<=r;b++){const a=R(Math.sqrt(r*r-b*b));box(x-a,y+b,a*2+1,1,col)}}
 function cloud(x,y,s){
  for(const [offset,col] of [[2,'#9cddfd'],[0,'#d7f5ff'],[-2,'#fffff1']]){
    const g=(a,b,w,h)=>box(x+a*s,y+b*s+offset*s,w*s,h*s,col);
    g(-26,0,52,3);g(-22,-3,41,4);g(-18,-5,12,4);g(-12,-8,18,6);g(-9,-11,13,5);g(-6,-13,7,5);g(4,-6,9,6);g(10,-4,6,6);
  }
  box(x+29*s,y,5*s,2*s,'#fffee9');box(x-19*s,y+7*s,18*s,s,'#d7f8ff');
 }
 function tree(x,y,h,col,light){
  box(x-1,y-h,3,h,col);
  for(let i=0;i<4;i++){
   let top=y-h+F(i*h*.16);
   for(let j=0;j<h*.31+i;j++){
    const m=F(j*.52*(.81+i*.10));
    box(x-m,top+j,m*2+1,1,col);if(light)box(x-m,top+j,m+1,1,light);
   }
  }
 }
 function castle(x,y,z){
  const b=(a,t,w,h,c)=>box(x+a*z,y+t*z,w*z,h*z,c);
  const edge='#303761',shade='#878bbc',ivory='#fff4ce',stone='#dbd8df';
  function tower(a,t,w,roof){
    b(a-1,t-1,w+2,-t+2,edge);b(a,t,w,-t,stone); b(a,t,w*.5,-t,ivory); b(a+w-2,t,2,-t,shade);
    for(let j=t+3;j<-1;j+=4)b(a+1+(j%3===0?2:0),j,2,1,'#ddc7b9');
    b(a-1,t,w+2,2,shade);b(a-1,t+1,w+2,1,edge);
    b(a+F(w/2)-1,t+4,2,4,edge);
    if(roof){
      for(let j=0;j<w+4;j++){
        let m=F(j*.5);b(a+F(w/2)-m,t-w-3+j,m*2+1,1,edge);
        if(m>0){b(a+F(w/2)-m+1,t-w-3+j,m*2-1,1,'#ed4852');b(a+F(w/2),t-w-3+j,m,1,'#a43156')}
      }
      b(a-2,t,w+4,1,edge);
    }else for(let i=-1;i<=w;i+=4){b(a+i,t-3,3,4,edge);b(a+i,t-2,2,2,ivory)}
  }
  paint(ctx,'flag',x,y-49*z,z);
  tower(-6,-24,13,true);tower(-12,-13,25,false);
  tower(-17,-17,9,true);tower(8,-17,9,true);
  b(-4,-7,9,8,edge);b(-3,-9,7,4,edge);b(-2,-10,5,3,edge);b(-2,-7,5,7,'#70455a');
  b(-1,-6,1,6,'#382f51');b(2,-6,1,6,'#382f51');
 }
 function land(x,y,width,dir){
  const b=(a,t,w,h,c)=>box(dir===1?x+a:x-a-w,y+t,w,h,c);
  const ink='#243354';
  b(1,3,width,H,ink);b(4,0,width,H,ink);b(3,7,width,H,'#8a5060');b(6,4,width,H,'#bc6950');
  for(let j=11;j<H-y+5;j+=6)for(let i=5+F(random()*6);i<width;i+=8){
    const shade=random();b(i,j,6,4,shade<.28?'#88495a':shade<.54?'#e48a4d':'#a85348');b(i,j,2,1,'#ec9659');
  }
  b(2,3,width,8,ink);b(3,2,width,7,'#278765');b(5,1,width,5,'#84d537');b(4,2,width,2,'#ddfa55');
  for(let i=4;i<width;i+=5){
    let h=F(random()*6);b(i,6,4,h+2,'#22554c');b(i,5,3,h+1,'#39ab52');b(i,4,3,h,'#8cd731');
    if(random()<.35){b(i,-2,1,3,'#208858');b(i+1,-1,2,2,'#82c937')}
  }
  for(let i=7;i<width;i+=19)if(random()<.64)paint(ctx,'flower',x+dir*i-3,y-7,1,false,random()<.45?{w:'#ff7a73'}:{});
 }
 let base,front,meta;
 function build(){
  unit=Math.max(2,R(Math.min(innerWidth/340,innerHeight/208)));
  if(innerWidth<600)unit=2;
  W=canvas.width=R(innerWidth/unit);H=canvas.height=R(innerHeight/unit);
  seed=83;
  let sky=ctx.createLinearGradient(0,0,0,H*.77);
  sky.addColorStop(0,'#4199ef');sky.addColorStop(.42,'#74ceff');sky.addColorStop(.85,'#bbf1ff');sky.addColorStop(1,'#fff6bf');
  box(0,0,W,H,sky);
  for(let i=0;i<65;i++)box(random()*W,random()*H*.66,2+random()*14,1,'#ffffff1c');
  base=document.createElement('canvas');base.width=W;base.height=H;base.getContext('2d').drawImage(canvas,0,0);
  const small=innerWidth<760,gy=R(H*(small?.89:.79)),sea=R(H*.8);
  for(let i=0;i<3;i++){
    let line=H*(.57+i*.08);
    for(let j=0;j<W;j++){
      let u=j/W;
      const y=R(line+(Math.sin(j*.062+i*4)+.58*Math.cos(j*.114+i*7))*(8-i)+Math.cos(j*.32)*1.2+Math.sin(Math.PI*u)*9);
      box(j,y,1,H,['#85c6e6','#59afcc','#338eab'][i]);
      if(i>0&&random()<.38)tree(j,y+5,F(random()*13+4),i===1?'#59afcc':'#338eab');
    }
  }
  for(let i=0;i<2;i++){
   const x=R(W*(i?.89:.09)),y=R(H*(i?.44:.48));
   for(let j=0;j<H*.30;j++){
    const m=F(j*.93+Math.sin(j*.43)*1.7);
    box(x-m,y+j,2*m+1,1,'#85c6e6');box(x,y+j,m+1,1,'#6db3d7');
    if(j<12)for(let a=-m;a<=m;a++)if(j<8+Math.cos(a*.73)*3)box(x+a,y+j,1,1,a>=0?'#c8edff':'#f2ffff');
   }
  }
  box(0,sea,W,H,'#46b9e4');box(0,sea,W,3,'#a6ffff');
  for(let i=0;i<W*.9;i++)box(random()*W,sea+random()*(H-sea),random()*12+2,1,random()<.5?'#8bebfa':'#309ad4');
  for(const d of [0,1]){
    for(let i=0;i<W*.38;i+=2){
      const x=d?W-i:i,y=sea+R(7*Math.sin(i*.08)+i*.17);
      box(x,y,3,H,'#217976');tree(x,y+1,F(12+random()*20),'#217976','#299683');
    }
  }
  let cliff=R(small?W*.34:Math.min(W*.28,(W-440/unit)/2)),cx=R(cliff*.69),rx=W-cx;
  const z=small?1:Math.min(2,Math.max(1,F(W/245)));
  for(let i=0;i<2;i++){
    const x=i?W-1:0,d=i?-1:1;
    for(let j=0;j<cliff*.51;j+=8){
      tree(x+d*j,gy,F(19+(cliff*.52-j)*.62+random()*10),'#194866','#186978');
    }
    for(let j=0;j<cliff*.45;j+=6){
      let r=F(6+random()*7);circle(x+d*j,gy-1,r+1,'#17465c');circle(x+d*j,gy-1,r,'#188458');circle(x+d*j,gy-4,F(r*.72),'#59ba38');
    }
  }
  castle(rx,gy,small?1:Math.max(1,Math.min(z,F(H/165))));
  land(cliff,gy,cliff+9,-1);land(W-cliff,gy,cliff+9,1);
  meta={gy,cx,rx,z,small,sea,cliff};
  front=document.createElement('canvas');front.width=W;front.height=H;
  const fc=front.getContext('2d');fc.drawImage(canvas,0,0);
  // The sky layer stays transparent behind the ridgeline.
  const a=fc.getImageData(0,0,W,H),b=base.getContext('2d').getImageData(0,0,W,H);
  for(let i=0;i<a.data.length;i+=4)if(a.data[i]===b.data[i]&&a.data[i+1]===b.data[i+1]&&a.data[i+2]===b.data[i+2])a.data[i+3]=0;
  fc.putImageData(a,0,0);
 }
 function frame(t){
  const {gy,cx,rx,z,small,sea,cliff}=meta;
  ctx.drawImage(base,0,0);
  for(const [u,v,s] of [[.08,.24,1.3],[.85,.3,1.05],[.26,.48,.9],[.72,.5,1.4],[.02,.44,.7],[.99,.16,.68],[.47,.12,.55]]){
    cloud(R(u*W+Math.sin(t*.00023+v*22)*7),R(v*H),s);
  }
  ctx.drawImage(front,0,0);
  const jump=active()?R(Math.abs(Math.sin(t*.009))*6):0;
  paint(ctx,character(),cx-12*z,gy-25*z-jump+R(Math.sin(t*.004)*.65),z);
  for(let i=0;i<3;i++){
    const x=cliff-9+i*13,y=gy-15-i*(small?7:10)+R(2*Math.sin(t*.004+i));
    if(!small&&x<W*.37&&x+10<(W-Math.min(600,innerWidth*.62)/unit)/2)paint(ctx,'coin',x,y,1);
  }
  for(let j=0;j<22;j++){
    const x=F((j*.618+.12)%1*W),y=F((j*.173+.1)%.68*H),r=R(Math.sin(t*.003+j*12)+1);
    if(r){box(x,y-r,1,r*2+1,'#fffbd3');box(x-r,y,2*r+1,1,'#fffbd3')}
  }
  for(let i=0;i<12;i++)box(W*.37+((t*.009+21*i)%(W*.26)),sea+3+(i*11)%(H-sea-3),3+Math.sin(i+t*.004)*3,1,'#d9ffff');
 }
 function resize(){build();frame(0)}
 resize();addEventListener('resize',resize);
 let last=0;function tick(t){if(t-last>65&&!document.hidden){frame(t);last=t}requestAnimationFrame(tick)}
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)requestAnimationFrame(tick);
 return ()=>frame(0)
}
return {icon,logo,landscape,paint}
})();
