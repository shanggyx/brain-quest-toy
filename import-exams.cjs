// Build the offline exam supplement from local copies. See exam-sources.md.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=process.argv[2]||process.env.TEMP;
const read=name=>fs.readFileSync(path.join(root,'toy-'+name),'utf8');
const list=[],known=new Set();
const clean=s=>s.replace(/&nbsp;|&#160;/g,' ').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/\s+/g,' ').replace(/(?<=[\u3400-\u9fff，。、”：；“（]) +(?=[\u3400-\u9fff，。、”：；“（）])/g,'').replace(/（\s*）/g,'（ ）').trim();
const plain=s=>clean(s.replace(/<br\s*\/?>|<\/p>/gi,' ').replace(/<[^>]*>/g,''));
const math=s=>clean(s.replace(/\$/g,'').replace(/\\(?:mathrm|text|operatorname|mathbf|mathit)\s*\{([^{}]*)\}/g,'$1')
 .replace(/\\(?:left|right|quad|qquad|,|;|!| )\s*/g,'').replace(/\\([a-zA-Z]+)\b/g,(m,n)=>({pi:'π',sin:'sin ',cos:'cos ',tan:'tan ',log:'log',ln:'ln ',in:'∈',leq:'≤',geq:'≥',le:'≤',ge:'≥',neq:'≠',times:'×',cdot:'·',alpha:'α',beta:'β',theta:'θ',varphi:'φ',omega:'ω',Delta:'Δ',cup:'∪',cap:'∩',infty:'∞',pm:'±',prime:'′',therefore:'∴',because:'∵',rightarrow:'→',to:'→',subseteq:'⊆',subset:'⊂',emptyset:'∅',lambda:'λ',circ:'°',angle:'∠',perp:'⊥',sim:'∼',parallel:'∥',ell:'ℓ',dots:'…',ldots:'…',sigma:'σ',mu:'μ',delta:'δ',approx:'≈',equiv:'≡'})[n]||m)
 .replace(/\\sqrt\s*\{([^{}]+)\}/g,'√($1)').replace(/\\(?:d?frac)\s*\{([^{}]+)\}\s*\{([^{}]+)\}/g,'($1)/($2)').replace(/\^\{([0-9]+)\}/g,'^$1').replace(/\^\{([^{}]+)\}/g,'^($1)').replace(/_\{([a-zA-Z0-9]+)\}/g,'_$1').replace(/\^([23])(?![0-9])/g,(_,v)=>v==='2'?'²':'³').replace(/_\s*(\d+)/g,(_,digits)=>[...digits].map(x=>'₀₁₂₃₄₅₆₇₈₉'[x]).join('')).replace(/\\([{}])/g,'$1'));
function add(cat,key,src,topic,stem,opts,answer,exp,hint,level){
 const a='ABCD'.indexOf(answer),len=opts.join('').length+stem.length;
 if(answer.length!==1||a<0||opts.length!==4||new Set(opts).size!==4||opts.some(s=>!s||s.length>73)||!stem||len>245||!exp||exp.length<12||exp.length>350)return;
 const all=stem+opts.join('')+exp;
 if(/\\|\$|katex|<[^>]{1,9}>|<img|data:image|如下[表图]|下[图表]|图[中示甲乙]|[如见]图|图所示|图\d|示意图|如下所示|如上|如表|根据材料|根据上述资料|上述材料|前文|图像如|公式缺|解析略|暂无解析|参考答案|扫描|如右|示意如|图形如下|[�□]|!\[|https?:|题库|本题存在|争议|同学们|解析有误|答案有误|原题|[Aa]pp|题目有误|此题有误|粉笔|本题选项|题干缺|\.png|(?:请|略|详)见|\\n|__|\*\*|^空$/.test(all))return;
 if(/[|]{2}|[{}]|\bundefined\b/.test(all)||/[（）(] *[）)] *[，。]? *[（(] *[）)]/.test(stem))return;
 const k=stem.replace(/[\s。，、（）？?：；,.]/g,'')+(stem.length<32?opts.slice().sort().join(''):'');
 if(known.has(k))return;known.add(k);
 list.push({cat,key,src,topic,stem,opts,a,exp,hint,level})
}
function hintFor(stem,topic,base){
 const all=stem+' '+topic;
 const map=[
 [/页表|页框|页面|缺页/,'区分页号与页内偏移，逐次检查访问或替换状态。'],
 [/栈|队列/,'按操作顺序模拟，先标清哪个端点允许移出。'],
 [/子网|IP地址|IP 地址|路由表/,'把网络前缀和主机位分开，再检查可用地址的边界。'],
 [/排序|排序算法/,'模拟第一趟，留意比较次数、元素次序和有序区间。'],
 [/二叉|哈夫曼|结点/,'画一棵小树，数清结点、边和层数之间的关系。'],
 [/进程|线程/,'区分运行、就绪、阻塞，判断哪些资源可以共享。'],
 [/中断|DMA/,'按时间顺序分清 CPU、控制器、外设各自的工作。'],
 [/TCP|UDP|协议/,'先定位协议所在层，再辨别它提供的服务。'],
 [/缓存|Cache|cache|主存/,'先统一位和字节，区分地址范围、容量与实际访问次数。'],
 [/指令|时钟|周期/,'拆开取指、执行与访存，留意时间和频率的单位。'],
 [/递增|单调|切线|导数|极值/,'先确定定义域，再看导数或斜率的符号。'],
 [/概率|随机|不放回/,'列出等可能的基本情况，注意事件是否独立。'],
 [/椭圆|双曲线|抛物线/,'把方程化为标准形式，先找焦点和对称轴。'],
 [/数列/,'先写前几项，比较相邻两项的差或比。'],
 [/溶液|化学反应|元素周期/,'检查条件是否充分，再用守恒关系核对。'],
 [/平均|比例|百分|增长|利润/,'先明确比较基准，必要时将总量设为 100。'],
 [/最多|最少|至少|至多/,'先构造极端情形，再验证能否真正取到边界值。'],
 [/速度|千米|公里|相遇/,'统一时间与距离单位，分段列出运动关系。'],
 [/几天|效率|工程/,'把总任务量设为 1，比较单位时间完成的工作量。'],
 [/错误的是|不正确的是|不属于|不符合|不可能/,'这是反向设问，逐项寻找不满足条件的反例。']
 ];
 return (map.find(([r])=>r.test(all))||[])[1]||base
}
function gk(subject,name){
 const data=JSON.parse(read(subject+'.json')).example;
 for(const q of data){
  if(q.answer.length!==1)continue;
  const [stem,...opts]=q.question.split(/(?:^|\s)[A-D][．.、]\s*/m).map(math);
  if(opts.length!==4)continue;
  let text=stem.replace(/^\d+\s*[、．.]\s*/,'').replace(/^[（(]\s*[\d.]+\s*分\s*[)）]\s*/,'').replace(/[（(]\s*[)）]\s*$/,'（ ）');
  if(/题共用|题。.*?题|第\d+题|题。.*题|^读|^根据图|高考|[《]?\d{4}年.*卷|噬菌体|病毒|转基因|细菌培养|接种|大肠杆菌|基因工程|培养基|微生物|酵母菌|病原|疫苗|质粒|体外培养|杂交瘤|诱变|菌种|核酸检测|扩增|遗传物质|重组|药物|实验操作/.test(text+opts.join('')+q.analysis))continue;
  let exp=math(q.analysis).replace(/^解[：:]\s*/,'').replace(/故选[：: ]*[A-D]\s*[。．.]?.*$/,'').trim();
  if(['Biology','Chemistry'].includes(subject)){
   const choices=exp.split(/(?=[ABCD]\s*[、:：])/).find(s=>s.startsWith(q.answer[0]));
   if(choices&&choices.length>20)exp=choices.replace(/^[A-D]\s*[、:：]/,'')
  }
  if(exp.length>226)continue;
  const id=subject[0]+(subject.includes('Math')?subject.slice(5):'')+q.index;
  const topic=name;
  const hint=hintFor(text,name,({历史:'圈出年代、地点和人物，区分材料直接反映的现象与推断。',生物:'先确定生命活动的层次，再检查选项有没有扩大适用范围。',化学:'留意物质的状态和反应条件，逐项排除反例。',物理:'先画出对象和变化过程，核对公式的适用条件。',数学:'把题目中的已知量代回关系式，排除不符合约束的值。'})[name]);
  add('高考',id,q.year+'年高考 · '+name+q.category.replace(/\s/g,''),topic,text,opts,q.answer[0],exp,hint,1)
 }
}
for(const [s,n] of Object.entries({History:'历史',Biology:'生物',Chemistry:'化学',Math_I:'数学',Math_II:'数学',Physics:'物理'}))gk(s,n);
const cs=JSON.parse(read('408.js').split('window.QB_CS408 = ')[1].trim().replace(/;$/,'')).questions;
for(const q of cs){
 if(q.mode!=='choice'||!q.exp||!q.options||q.y>2025||/katex|<svg|<img|<table|<pre|<sup|<sub|见下|如下|右图|如题|附图|如[（\(]|其图|有向图|无向图|为图|程序段|代码段|示意|图中|示图/.test(q.stem+q.options.map(o=>o.v).join('')+q.exp))continue;
 const stem=plain(q.stem),opts=q.options.map(o=>plain(o.v)),exp=plain(q.exp);
 if(/见图|下列程序|以下程序|^已知.*如下|如.*所示|见题|如图|选项.*有误|如上|参见|[①②③④]/.test(stem+exp))continue;
 const topic=q.no<=11?'数据结构':q.no<=22?'计算机组成原理':q.no<=32?'操作系统':'计算机网络';
 const hint=hintFor(stem,topic,({'数据结构':'先看数据的组织方式，再区分逻辑关系与存储形式。','计算机组成原理':'按数据流向梳理部件职责，检查位宽和单位。','计算机网络':'按分层模型梳理发送者、接收者和通信范围。','操作系统':'关注资源由谁分配、何时占用以及何时释放。'})[topic]);
 add('考研','K'+q.y+'-'+q.no,q.y+'年考研 408 · 第'+q.no+'题',topic,stem,opts,q.ans,exp,hint,1)
}
for(let y=2008;y<=2025;y++){
 for(const m of read(y+'.md').matchAll(/^### 第 (\d+) 题\s+([\s\S]*?)<details>[\s\S]*?\*\*参考答案[^\n]+\s+([ABCD])\s+\*\*解析\*\*\s+([\s\S]*?)\*\*考点\*\*：([^\n]+)/gm)){
  const [,num,block,a,why,tag]=m;
  if(block.includes('#')||/!\[|如下|如图|[①②③④]|下列.*图形|下划线|画线|划线|横线|排序|填入|这段文字|这段话|一段文字/.test(block)||/争议|有误|本题答案不唯一/.test(why))continue;
  const [stem,...opts]=block.trim().split(/\n[A-D]\. /).map(math);
  if(opts.length!==4||stem.length>176)continue;
  let exp,topic,hint,level=1;
  if(/第一步：判断题干词语|第一步：判断题干逻辑|第一步：判断题干中词语/.test(why)&&!stem.includes('对于')){
   topic='类比推理';hint='先将题干词语连成一句话，再按同样的顺序代入各选项。';
   exp=why.split('第二步')[0].split('\n').filter(s=>s&&!s.startsWith('第一步')).join('')+why.split('\n').find(s=>s.startsWith(a+'项'));
   level=0
  }else if(/工程|行程|几何|概率|计数|排列|组合|方程|单位|最值|利润|数列|星期|年龄|周期|比例|和差|余数|经济|倍数|代入|代数|容斥|统筹|赋值|构造|数学|枚举|不定|推算/.test(tag)&&+num>=50&&+num<80){
   topic='数量关系';hint=hintFor(stem,tag,'把未知数写出来，用题目给出的数量关系列方程，再代回核对。');
   exp=why.split(/故正确|故本题|方法二|另解/)[0];level=2
  }else if(+num<=25&&/常识|历史|文学|物理|化学|生物|科技|人文|地理|天文|艺术|文化|经济|生活|自然/.test(why.slice(0,40)+tag)&&!/法律|根据.*法》|医学|政治|习近平|药物|病毒|细菌|免疫|疫苗|急救|救治|食物中毒|感染/.test(block+why)){
   topic='常识判断';hint=hintFor(stem,tag,'留意事物与年代、地点或属性的对应关系，逐个验证。');
   exp=why.split('\n').find(s=>s.startsWith(a+'项'));level=0
  }else continue;
  if(!exp||/图|undefined/.test(exp))continue;
  if(topic==='类比推理'&&!stem.includes('：')&&!stem.includes(':'))continue;
  exp=math(exp).replace(/[；;]$/,'。');
  add('考公','G'+y+'-'+num,y+'年国考行测 · 整理版第'+num+'题',topic,stem,opts,a,exp,hint,level)
 }
}
for(const cat of ['高考','考研','考公']){
 let arr=list.filter(r=>r.cat===cat);
 console.log(cat,arr.length,Object.fromEntries([...new Set(arr.map(r=>r.topic))].map(t=>[t,arr.filter(r=>r.topic===t).length])))
}
fs.writeFileSync(path.join(root,'toy-pool.json'),JSON.stringify(list))
