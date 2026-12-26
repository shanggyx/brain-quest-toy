// Each topic defines a sequence of observations v. The extensions below
// change what must be computed from v, including ordered and constrained choices.
const Practice=(()=>{
 const topics=[],goals={};
 const sum=a=>a.reduce((x,y)=>x+y,0),range=n=>Array.from({length:n},(_,i)=>i);
 const gcd=(a,b)=>b?gcd(b,a%b):a;
 const freq=a=>{const f=new Map();for(const x of a)f.set(x,(f.get(x)||0)+1);return f};
 const add=(level,kind,name,tag,definition,idea,solve,py,cpp,options={})=>
  topics.push({level,kind,name,tag,definition,idea,solve,py,cpp,...options});
 function goal(key,name,tag,task,note,solve,py,cpp,time='n'){
  goals[key]={name,tag,task,note,solve,py,cpp,time}
 }
 goal('all','全景图','模拟',
   '请按原顺序输出整个数组 v。',
   '算出每一项后按原下标存入数组，最后按下标从小到大输出。',v=>v.join(' '),'print(*v)','for (ll x : v) cout << x << " ";');
 goal('sum','总贡献','贡献法',
   '把 v 中的 n 个数全部加起来，求它们的总和。',
   '每个位置都要加一次，即使两个数相同也不能漏掉。累加时注意使用足够大的整数类型。',sum,'print(sum(v))','cout << accumulate(v.begin(), v.end(), 0LL);');
 goal('peak','首个峰值','最值',
   '找出 v 中最大的数。如果最大值出现多次，取它第一次出现的下标，下标从 0 开始。',
   '从左往右记录最大值和它出现的位置。只有遇到更大的数才更新位置，相等时保留原位置。',v=>v.indexOf(Math.max(...v)),'print(v.index(max(v)))','cout << max_element(v.begin(), v.end()) - v.begin();');
 goal('rise','上升区间','连续计数',
   '在 v 中找连续的一段，要求后一项总比前一项大。相等也会中断这一段。求最长能取多少项。',
   '比较相邻两项，变大就把当前长度加 1，否则从当前位置重新计 1。记住出现过的最大长度。',v=>{let b=1,k=1;for(let i=1;i<v.length;i++)b=Math.max(b,k=v[i]>v[i-1]?k+1:1);return b},
 'best = k = 1\nfor i in range(1, n):\n    k = k + 1 if v[i] > v[i-1] else 1\n    best = max(best, k)\nprint(best)',
 'int best = 1, k = 1;\nfor (int i = 1; i < n; ++i) {\n    k = v[i] > v[i-1] ? k+1 : 1;\n    best = max(best, k);\n}\ncout << best;');
 goal('jumps','波动成本','差分',
   '从 v 的第一项走到最后一项，每次只走到下一项。每一步的代价是相邻两数之差的绝对值。求总代价。当 n == 1 时，代价为 0。',
   '从第二项开始，分别与前一项相减并取绝对值。把每一步的代价累加起来。',v=>sum(v.slice(1).map((x,i)=>Math.abs(x-v[i]))),
 'print(sum(abs(v[i]-v[i-1]) for i in range(1, n)))','ll ans = 0;\nfor (int i = 1; i < n; ++i) ans += abs(v[i]-v[i-1]);\ncout << ans;');
 goal('record','刷新纪录','前缀最大值',
   '按原顺序读 v。第一项算一次新纪录。此后只有严格超过之前所有数才算刷新纪录，追平不算。求一共创下了几次纪录。',
   '先记下第一项的值并计一次。之后每次遇到更大的数才更新最大值，同时把次数加 1。',v=>{let m=-Infinity,k=0;for(const x of v)if(x>m){k++;m=x}return k},
 'ans, top = 0, -1\nfor x in v:\n    if x > top:\n        ans += 1\n        top = x\nprint(ans)',
 'll top = -1, ans = 0;\nfor (ll x : v) if (x > top) { ++ans; top = x; }\ncout << ans;');
 goal('odd','奇偶接力','状态机',
   '从 v 中取连续的一段，让每两个相邻的数都是一奇一偶。可以从奇数或偶数开始，0 算偶数。最长能取多少项？',
   '先把每个数分成奇数或偶数。相邻两项奇偶不同就延长这一段，相同就重新从 1 开始计数。',v=>{let b=1,k=1;for(let i=1;i<v.length;i++)b=Math.max(b,k=v[i]%2!==v[i-1]%2?k+1:1);return b},
 'best = k = 1\nfor i in range(1, n):\n    k = k+1 if v[i]%2 != v[i-1]%2 else 1\n    best = max(best, k)\nprint(best)',
 'int best = 1, k = 1;\nfor (int i = 1; i < n; ++i) {\n    k = v[i]%2 != v[i-1]%2 ? k+1 : 1;\n    best = max(best, k);\n}\ncout << best;');
 goal('mean','越过均线','整数运算',
   '求 v 所有项的平均值，再统计有多少项严格大于这个平均值。刚好等于平均值的不算。',
   '先求总和。比较时把每一项乘以 n 再与总和比较，可以避免小数舍入带来的误差。',v=>{const s=sum(v);return v.filter(x=>x*v.length>s).length},
 'total = sum(v)\nprint(sum(x*n > total for x in v))','ll total = accumulate(v.begin(), v.end(), 0LL), ans = 0;\nfor (ll x : v) ans += x*n > total;\ncout << ans;');
 goal('gain','择时交易','贪心',
   '把 v 中的数依次当作每天的价格。你最多买卖一次，必须先买入，再在之后某天卖出。利润是卖价减买价。也可以不交易，利润为 0。求最大利润。',
   '依次尝试每一天作为卖出日。记住此前的最低买价，用今天的价格减去它。如果始终没有正利润，就不交易。',v=>{let m=v[0],b=0;for(const x of v){m=Math.min(x,m);b=Math.max(b,x-m)}return b},
 'low, ans = v[0], 0\nfor x in v:\n    low = min(low, x)\n    ans = max(ans, x-low)\nprint(ans)',
 'll low = v[0], ans = 0;\nfor (ll x : v) {\n    low = min(low, x);\n    ans = max(ans, x-low);\n}\ncout << ans;');
 goal('pairs','同分搭档','哈希计数',
   '在 v 中选两个不同的下标 i 和 j，要求 i < j 且 v[i] == v[j]。同一位置可以和多个位置配对。求一共有多少对。',
   '对每种数记录它已出现的次数。再次遇到这个数时，它和之前每一次出现都能组成一对。',v=>sum([...freq(v).values()].map(x=>x*(x-1)/2)),
 'seen = {}\nans = 0\nfor x in v:\n    ans += seen.get(x, 0)\n    seen[x] = seen.get(x, 0) + 1\nprint(ans)',
 'unordered_map<ll,ll> seen;\nll ans = 0;\nfor (ll x : v) ans += seen[x]++;\ncout << ans;');
 goal('ind','隔位取宝','动态规划',
   '从 v 中选出若干项，使任意两个选中的下标都不相邻。可以跳过任意项。求选中各项之和的最大值。',
   '选 v[i] 时要跳过前一项，所以只能加上到下标 i−2 为止的最大总和。跳过 v[i] 时可以沿用上一项的结果。比较这两种选法，取较大的总和。',v=>v.reduce(([a,b],x)=>[b,Math.max(b,a+x)],[0,0])[1],
 'prev = best = 0\nfor x in v:\n    prev, best = best, max(best, prev+x)\nprint(best)',
 'll prev = 0, best = 0;\nfor (ll x : v) {\n    ll take = prev+x;\n    prev = best;\n    best = max(best, take);\n}\ncout << best;');
 goal('balance','两队平分','前缀和',
   '在 v 的两个相邻位置之间切一刀，分成左右两段。两段都不能为空，也不能重排。分别求和后，求两段总和之差的绝对值最小能是多少。当 n == 1 时，约定答案为 0。',
   '先算出所有项的总和。逐个尝试切口，左段的和每次增加一项，右段的和就是总和减去左段的和。',v=>{let s=sum(v),b=s,l=0;for(const x of v)b=Math.min(b,Math.abs(s-2*(l+=x)));return v.length===1?0:b},
 'total = sum(v)\nbest = total if n > 1 else 0\nleft = 0\nfor x in v[:-1]:\n    left += x\n    best = min(best, abs(total-2*left))\nprint(best)',
 'll total = accumulate(v.begin(), v.end(), 0LL);\nll best = n > 1 ? total : 0, left = 0;\nfor (int i = 0; i+1 < n; ++i) {\n    left += v[i];\n    best = min(best, abs(total-2*left));\n}\ncout << best;');
 goal('unique','无重复区间','滑动窗口',
   '从 v 中找出一段连续的数，要求这一段里没有两个数相等。求最长能保留多少项。',
   '用下标记录每个数上次在哪里出现。遇到当前段内的重复值时，把左边界移动到上次出现的下一个位置。',v=>{let m=new Map(),l=0,b=0;v.forEach((x,i)=>{l=Math.max(l,m.get(x)||0);b=Math.max(b,i-l+1);m.set(x,i+1)});return b},
 'last = {}\nleft = ans = 0\nfor i, x in enumerate(v):\n    left = max(left, last.get(x, 0))\n    last[x] = i+1\n    ans = max(ans, i-left+1)\nprint(ans)',
 'unordered_map<ll,int> last;\nint left = 0, ans = 0;\nfor (int i = 0; i < n; ++i) {\n    left = max(left, last[v[i]]);\n    last[v[i]] = i+1;\n    ans = max(ans, i-left+1);\n}\ncout << ans;');
 goal('lis','跳跃阶梯','二分查找',
   '从 v 中按原顺序选出一些数，允许跳过中间的项。后一个选中的数必须严格大于前一个。求最多能选多少项。',
   '同样长度的递增序列，结尾越小越容易接上新数。记录每种长度的最小结尾，用二分查找替换第一个不小于新数的结尾，找不到就追加。',v=>{let a=[];for(const x of v){let l=0,r=a.length;while(l<r){let m=(l+r)>>1;if(a[m]<x)l=m+1;else r=m}a[l]=x}return a.length},
 'from bisect import bisect_left\ntails = []\nfor x in v:\n    j = bisect_left(tails, x)\n    if j == len(tails): tails.append(x)\n    else: tails[j] = x\nprint(len(tails))',
 'vector<ll> tails;\nfor (ll x : v) {\n    auto it = lower_bound(tails.begin(), tails.end(), x);\n    if (it == tails.end()) tails.push_back(x);\n    else *it = x;\n}\ncout << tails.size();','n log n');
 goal('dist','全员差距','排序',
   '在 v 中任选两个不同的位置，求这两个数之差的绝对值。把所有位置对的结果相加，每对只算一次。相同数值出现在不同位置也要分别配对。',
   '先把数从小到大排序。每个数与前面的数配对时，用它乘以前面的个数再减去前面的总和，最后把各项加起来。',v=>sum([...v].sort((a,b)=>a-b).map((x,i)=>x*(2*i-v.length+1))),
 'print(sum(x*(2*i-n+1) for i, x in enumerate(sorted(v))))',
 'sort(v.begin(), v.end());\nll ans = 0;\nfor (int i = 0; i < n; ++i) ans += v[i]*(2*i-n+1);\ncout << ans;','n log n');
 goal('rect','最大展台','单调栈',
   '把 v 看成一排宽度都为 1 的柱子，数值表示柱高。选一段连续的柱子，能放下的矩形宽度等于柱子数，高度等于其中最矮的柱子。求最大的矩形面积。',
   '用栈保存还可以向右延伸的柱子。遇到更矮的柱子时，依次取出较高的柱子，确定每根柱子能覆盖的宽度。最后用一根高度为 0 的柱子收尾。',v=>{const st=[];let b=0;[...v,0].forEach((x,i)=>{let j=i;while(st.length&&st.at(-1)[1]>x){let [k,h]=st.pop();b=Math.max(b,(i-k)*h);j=k}st.push([j,x])});return b},
 'st = []\nans = 0\nfor i, x in enumerate(v+[0]):\n    start = i\n    while st and st[-1][1] > x:\n        start, h = st.pop()\n        ans = max(ans, (i-start)*h)\n    st.append((start, x))\nprint(ans)',
 'vector<pair<int,ll>> st;\nll ans = 0;\nv.push_back(0);\nfor (int i = 0; i <= n; ++i) {\n    int start = i;\n    while (!st.empty() && st.back().second > v[i]) {\n        start = st.back().first;\n        ans = max(ans, st.back().second*(i-start));\n        st.pop_back();\n    }\n    st.emplace_back(start, v[i]);\n}\ncout << ans;');

 function scan(l,k,name,tag,def,idea,solve,py,cpp,init='',decl='',opt={}){
  const rev=opt.reverse;
  const start=rev?'n-1, -1, -1':'n';
  add(l,k,name,tag,def,idea,solve,(init?init+'\n':'')+'for i in range('+start+'):\n    '+py.replaceAll('\n','\n    '),
   (decl?decl+'\n':'')+'for (int i = '+(rev?'n-1; i >= 0; --i':'0; i < n; ++i')+') {\n    '+cpp.replaceAll('\n','\n    ')+'\n}',opt)
 }
 const str='字符串',hash='哈希',tree='树',math='思维',seq='序列';
 const children=a=>{const c=a.map(()=>[]);for(let i=1;i<a.length;i++)c[a[i]].push(i);return c};
 const depths=a=>{const d=[0];for(let i=1;i<a.length;i++)d[i]=1+d[a[i]];return d};
 const sizes=a=>{const d=a.map(()=>1);for(let i=a.length-1;i;i--)d[a[i]]+=d[i];return d};
 const chain=(a,i)=>{let r=[i];while(i)r.push(i=a[i]);return r};
 const mapCount=(a,fn)=>{const f=new Map();return a.map((x,i)=>{const y=fn(f.get(x)||0,x,i,f);f.set(x,1+(f.get(x)||0));return y})};
 const runs=(a,test)=>{let k=0;return a.map((x,i)=>k=i&&test(x,a[i-1])?k+1:1)};
 scan(0,str,'字母阶梯','连续段',
   '找一段以 s[i] 结尾的连续字母。从左到右，每个字母在字母表中都要排在前一个之后。例如 ac 可以，aa 和 ca 都不可以。用 v[i] 记录最长能取几个字母。',
   '比较相邻两个字母的顺序。右边更大就把上一段的长度加 1，相同或更小就从当前字母重新计 1。',a=>runs(a,(x,y)=>x>y),
 'v[i] = v[i-1]+1 if i and s[i] > s[i-1] else 1','v[i] = i && s[i] > s[i-1] ? v[i-1]+1 : 1;');
 scan(0,str,'镜面对照','双指针',
   '把字符串的首尾配成一对，第二个和倒数第二个配成一对，依此类推。v[i] 表示 s[i] 与另一端的字母在字母表中相隔几步。相同记 0，相邻记 1。',
   '下标 i 和 n−1−i 正好左右对称。用两个小写字母的编码相减，再取绝对值，中间的单个字母与自己配对。',a=>a.map((c,i)=>Math.abs(c.charCodeAt(0)-a.at(-1-i).charCodeAt(0))),
 'v[i] = abs(ord(s[i])-ord(s[n-1-i]))','v[i] = abs(s[i]-s[n-1-i]);','','',{mirror:true});
 scan(0,str,'元音灯塔','前缀和',
   '从开头读到 s[i]，包括当前字母。把这段中元音出现的总次数记为 v[i]。元音只有 a、e、i、o、u，同一个元音每出现一次都要计数。',
   '用一个变量记录已经读到的元音个数。遇到元音加 1，遇到其他字母保持不变，每读一个字母就记下当前值。',a=>{let k=0;return a.map(c=>k+=+'aeiou'.includes(c))},
 'k += s[i] in "aeiou"\nv[i] = k','k += string("aeiou").find(s[i]) != string::npos;\nv[i] = k;','k = 0','int k = 0;');
 scan(0,str,'相同尾音','游程编码',
   '从 s[i] 开始向右读，遇到不同字母或到达末尾就停。把连续读到的相同字母个数记为 v[i]，起点本身也算一个。',
   '从右往左计算每个起点的长度。若当前字母和右边相同，就在右边的长度上加 1，否则只算当前字母。',a=>runs([...a].reverse(),(x,y)=>x===y).reverse(),
 'v[i] = v[i+1]+1 if i+1 < n and s[i] == s[i+1] else 1','v[i] = i+1 < n && s[i] == s[i+1] ? v[i+1]+1 : 1;','','',{reverse:true});
 scan(0,hash,'回声编号','频次',
   '按顺序读数组。读到位置 i 时，数一数从开头到这里一共见过几次 a[i]，把次数记为 v[i]。第一次见到某个数时填 1。',
   '给每个数单独记录出现次数。每读到一个数，先给它的次数加 1，再把更新后的次数写到当前位置。',a=>mapCount(a,k=>k+1),
 'f[a[i]] = f.get(a[i], 0)+1\nv[i] = f[a[i]]','v[i] = ++f[a[i]];','f = {}','unordered_map<ll,ll> f;');
 scan(0,hash,'重逢间隔','最近位置',
   '从位置 i 向左找上一次出现的 a[i]。如果找到，把两次出现的下标之差记为 v[i]，相邻时距离为 1。如果是第一次出现，填 0。',
   '只保存每个数最近一次出现的下标。先用当前下标减去上次的下标，第一次出现填 0，然后再更新记录。',a=>{let f=new Map();return a.map((x,i)=>{let y=i-(f.get(x)??i);f.set(x,i);return y})},
 'v[i] = i-last.get(a[i], i)\nlast[a[i]] = i','if (last.count(a[i])) v[i] = i-last[a[i]];\nlast[a[i]] = i;','last = {}','unordered_map<ll,int> last;',{table:'last'});
 scan(0,hash,'图鉴扩容','集合',
   '从 a[0] 读到 a[i]，每种数只算一次。把已经见过的不同数的个数记为 v[i]。',
   '用集合保存已经见过的数。每读到一个数就把它放进去，集合中的元素个数就是当前的种数。',a=>{let f=new Set();return a.map(x=>f.add(x).size)},
 'seen.add(a[i])\nv[i] = len(seen)','seen.insert(a[i]);\nv[i] = seen.size();','seen = set()','unordered_set<ll> seen;');
 scan(0,hash,'同伴清单','计数',
   '在整个数组里，找出所有与 a[i] 相等的其他位置。把这样的位置数记为 v[i]，左边和右边都要算，但不算 i 自己。',
   '第一遍记录每个数出现的总次数。第二遍查出当前数的次数，减掉自己占的一次，就得到其他位置的个数。',a=>{let f=freq(a);return a.map(x=>f.get(x)-1)},
 'v[i] = f[a[i]]-1','v[i] = f[a[i]]-1;','from collections import Counter\nf = Counter(a)','unordered_map<ll,ll> f;\nfor (ll x : a) ++f[x];',{table:'all'});
 scan(0,tree,'树屋楼层','树的深度',
   '从节点 i 沿着父节点一路走到根。每走过一条边算一步，把总步数记为 v[i]。根就在起点时，步数为 0。',
   '按编号从小到大处理节点。从根的 0 步开始，每个非根节点都比自己的父节点多走 1 步。',depths,
 'if i: v[i] = v[a[i]]+1','if (i) v[i] = v[a[i]]+1;');
 scan(0,tree,'下属档案','度数',
   '如果一个节点的父节点是 i，它就是 i 的直接孩子。用 v[i] 记录节点 i 有几个直接孩子。孩子的孩子不算。',
   '从编号 1 开始逐个查看父节点。每读到一个父节点编号，就把对应的孩子数加 1，跳过根的占位值。',a=>children(a).map(x=>x.length),
 'if i: v[a[i]] += 1','if (i) ++v[a[i]];','','',{focus:'parent'});
 scan(0,tree,'枝头邻居','同父分组',
   '对于每个非根节点 i，找出和它拥有同一个父节点的其他节点。把个数记为 v[i]。根没有父节点，填 0。',
   '先数出每个父节点有几个直接孩子。再给每个非根节点填入其父节点的孩子数减 1，减掉的是它自己。',a=>{let c=children(a);return a.map((x,i)=>i?c[x].length-1:0)},
 'if i: v[i] = cnt[a[i]]-1','if (i) v[i] = cnt[a[i]]-1;','from collections import Counter\ncnt = Counter(a[1:])','vector<int> cnt(n);\nfor (int j = 1; j < n; ++j) ++cnt[a[j]];');
 scan(0,tree,'树上路牌','祖先',
   '从节点 i 开始，先走到它的父节点，再走到父节点的父节点。把到达的节点编号记为 v[i]。如果走不到两步就已经到根，填 0。',
   '用当前编号查出父节点，再用父节点编号查一次。根的占位值为 0，所以从根或根的孩子出发也能得到 0。',a=>a.map(x=>a[x]),
 'v[i] = a[a[i]]','v[i] = a[a[i]];');
 scan(0,math,'环形站台','取模',
   '一条环线上有 n 个站台，顺时针从 0 编到 n−1。最后一站的下一站是 0。分别从每个站台 i 出发，顺时针走 a[i] 步。把到达的站台编号记为 v[i]。',
   '每走满 n 步就会回到原来的站台。把起点编号和步数相加，除以 n 取余，就得到最后的站台编号。',a=>a.map((x,i)=>(x+i)%a.length),
 'v[i] = (i+a[i]) % n','v[i] = (i+a[i]) % n;');
 scan(0,math,'整箱配送','向上取整',
   '每个位置代表一批货。下标 i 对应的这批有 a[i] 件，每箱最多装 i+1 件，每一批单独装箱。最后一箱可以不满。把这一批最少需要的箱数记为 v[i]。',
   '用货物件数除以每箱容量。整除时商就是箱数，有余数时再加 1。也可以先加上容量减 1，再做整数除法。',a=>a.map((x,i)=>Math.ceil(x/(i+1))),
 'v[i] = (a[i]+i) // (i+1)','v[i] = (a[i]+i) / (i+1);');
 scan(0,math,'十进制拆包','数位',
   '把 a[i] 按十进制写出来。将各位上的数字相加，得到 v[i]。只加一次，即使结果有两位也不用继续拆。',
   '每次取出最后一位数字加到总和中。再把原数整除 10 去掉这一位，直到没有剩余数字。',a=>a.map(x=>sum([...String(x)].map(Number))),
 'v[i] = sum(map(int, str(a[i])))','for (ll x = a[i]; x; x /= 10) v[i] += x % 10;','','',{time:'n log A'});
 scan(0,math,'双灯开关','位运算',
   '把 a[i] 写成二进制，每个 1 代表一盏亮灯，每个 0 代表一盏灭灯。用 v[i] 记录亮灯的数量。',
   '把当前数与它减 1 后的数做按位与，每次恰好清除最右边的一个 1。数一数经过几次才变成 0。',a=>a.map(x=>x.toString(2).split('1').length-1),
 'x = a[i]\nwhile x:\n    x &= x-1\n    v[i] += 1','for (ll x = a[i]; x; x &= x-1) ++v[i];','','',{time:'n log A'});
 scan(0,seq,'低谷回升','前缀最小值',
   '从 a[0] 到 a[i] 找到最低的数值。用 a[i] 减去这个最低值，得到 v[i]。如果当前值就是最低值，结果为 0。',
   '从左到右记录目前见过的最小值。先考虑当前数会不会成为新的最小值，再计算当前数与最小值的差。',a=>{let m=Infinity;return a.map(x=>x-(m=Math.min(m,x)))},
 'low = min(low, a[i])\nv[i] = a[i]-low','low = min(low, a[i]);\nv[i] = a[i]-low;','low = a[0]','ll low = a[0];');
 scan(0,seq,'尾部灯带','后缀和',
   '从位置 i 开始，把 a[i] 和它右边的所有数加起来，结果记为 v[i]。最后一个位置只算它自己。',
   '从最右边开始累加。每向左移动一格，把新经过的数加进总和，记下的就是从这里到结尾的总和。',a=>{let s=0;return [...a].reverse().map(x=>s+=x).reverse()},
 'total += a[i]\nv[i] = total','total += a[i];\nv[i] = total;','total = 0','ll total = 0;',{reverse:true});
 scan(0,seq,'邻里温差','邻域',
   '分别求 a[i] 与左边、右边紧邻数字的差的绝对值。把较大的差记为 v[i]。只有一个邻居时就用这一项，没有邻居时填 0。',
   '分别算出左侧和右侧的温差。某一侧没有邻居时把那一侧的差记作 0，最后取两者中较大的值。',a=>a.map((x,i)=>Math.max(Math.abs(x-(a[i-1]??x)),Math.abs(x-(a[i+1]??x)))),
 'v[i] = max(abs(a[i]-a[max(0,i-1)]), abs(a[i]-a[min(n-1,i+1)]))','v[i] = max(abs(a[i]-a[max(0,i-1)]), abs(a[i]-a[min(n-1,i+1)]));');
 scan(0,seq,'逆序检票','后缀最大值',
   '从位置 i 到数组末尾，找出这段里的最大值。用最大值减去 a[i]，结果记为 v[i]。如果右边没有更大的数，填 0。',
   '从右向左记录当前范围内的最大值。先把当前项纳入比较，再减去当前项，保证差不会小于 0。',a=>{let m=0;return [...a].reverse().map(x=>(m=Math.max(m,x))-x).reverse()},
 'high = max(high, a[i])\nv[i] = high-a[i]','high = max(high, a[i]);\nv[i] = high-a[i];','high = 0','ll high = 0;',{reverse:true});

 const linearWindow=(a,k)=>{
  let f=new Map(),j=0;
  return a.map((x,i)=>{
   f.set(x,(f.get(x)||0)+1);
   while(k?f.size>k:f.get(x)>1){
    const t=a[j++];f.set(t,f.get(t)-1);if(!f.get(t))f.delete(t)
   }
   return i-j+1
  })
 };
 for(const k of [0,2]){
  scan(1,str,k?'双色墨水':'无重电文','滑动窗口',
   k?'找一段以 s[i] 结尾的连续字母，里面最多只能有两种不同的字母。同一种字母可以出现多次。把最长长度记为 v[i]。':'选一段连续的字母，最后一个必须是 s[i]，段内任何字母都不能出现两次。用 v[i] 记录这段最多能有多长。',
   k?'每加入一个字母就更新各种字母的个数。若超过两种，就从左边逐个移走字母，直到某一种完全消失，记下剩余长度。':'从左到右读入字母，记录当前这段内每种字母的个数。新字母重复时，从左端逐个移除字母，直到不再重复，剩下的长度就是答案。',a=>linearWindow(a,k),
   'f[s[i]] = f.get(s[i], 0)+1\nwhile '+(k?'len(f) > 2':'f[s[i]] > 1')+':\n    c = s[left]\n    f[c] -= 1\n    if not f[c]: del f[c]\n    left += 1\nv[i] = i-left+1',
   '++f[s[i]];\nwhile ('+(k?'f.size() > 2':'f[s[i]] > 1')+') {\n    char c = s[left++];\n    if (!--f[c]) f.erase(c);\n}\nv[i] = i-left+1;','f, left = {}, 0','unordered_map<char,int> f;\nint left = 0;',{window:true});
 }
 scan(1,str,'回文工坊','奇偶统计',
   '只用 s[0] 到 s[i] 之间的字母，可以任意打乱顺序，也可以丢掉一些。每个位置最多用一次。正着读和反着读一样的字符串叫回文串。把能拼出的最长回文串的长度记为 v[i]。',
   '同一个字母每凑成一对，就可以分别放在回文串两端。把所有配对都用上，如果还有剩余字母，再挑一个放在中间。',a=>{let odd=0;return mapCount(a,(k,x,i)=>{odd+=k%2?-1:1;return i+1-Math.max(0,odd-1)})},
 'c = s[i]\nif c in odd: odd.remove(c)\nelse: odd.add(c)\nv[i] = i+1-max(0, len(odd)-1)',
 'if (!odd.erase(s[i])) odd.insert(s[i]);\nv[i] = i+1-max(0, int(odd.size())-1);','odd = set()','set<char> odd;');
 scan(1,str,'三字暗号','子序列',
   '只看开头到 s[i] 这段，按从左到右的顺序选出 a、b、c 三个字母。中间可以跳过其他字母。只要选的下标有一个不同就算另一种选法。把选法总数记为 v[i]。',
   '分别累计选出 a、按顺序选出 ab 和选出 abc 的方法数。读到 b 时增加已有的 a 的个数，读到 c 时增加已有的 ab 的选法数。',a=>{let x=0,y=0,z=0;return a.map(c=>{if(c==='a')x++;if(c==='b')y+=x;if(c==='c')z+=y;return z})},
 'if s[i] == "a": x += 1\nif s[i] == "b": y += x\nif s[i] == "c": z += y\nv[i] = z',
 "if (s[i]=='a') ++x;\nif (s[i]=='b') y += x;\nif (s[i]=='c') z += y;\nv[i] = z;",'x = y = z = 0','ll x=0, y=0, z=0;',{example:'ababcac',limit:4000});
 scan(1,hash,'成双入场','贡献法',
   '只看 a[0] 到 a[i]，任选两个不同的位置。如果两处数字相等，就算一对。交换顺序不算新的一对，同一个位置可以参加多对。用 v[i] 记录总对数。',
   '先把这个数之前的出现次数加到总对数上。再将它的出现次数加 1，这样不会把当前位置和自己配对。',a=>{let k=0;return mapCount(a,c=>k+=c)},
 'ans += f.get(a[i], 0)\nf[a[i]] = f.get(a[i], 0)+1\nv[i] = ans','ans += f[a[i]]++;\nv[i] = ans;','f, ans = {}, 0','unordered_map<ll,ll> f;\nll ans = 0;');
 scan(1,hash,'孤独徽章','频次迁移',
   '只看 a[0] 到 a[i]。用 v[i] 记录其中有多少种数恰好出现一次。出现两次或更多次的数字都不计入。',
   '第一次遇到某个数时，答案加 1。第二次遇到它时，答案减 1。继续遇到同一个数，答案保持不变。',a=>{let k=0;return mapCount(a,c=>k+=c===0?1:c===1?-1:0)},
 'c = f.get(a[i], 0)\nans += (c == 0)-(c == 1)\nf[a[i]] = c+1\nv[i] = ans','int c = f[a[i]]++;\nans += (c == 0)-(c == 1);\nv[i] = ans;','f, ans = {}, 0','unordered_map<ll,int> f;\nint ans = 0;');
 for(const xor of [false,true]){
  const op=xor?'^':'+';
  scan(1,hash,xor?'异或归零':'七日结算',xor?'前缀异或':'同余',
   xor?'枚举所有以 a[i] 结尾的非空连续段。对一段里的数依次做按位异或，每一位上两个数码相同得 0，不同得 1。用 v[i] 记录结果为 0 的段数。':'固定右端点 i，左端点可以从 0 到 i 任选。把两端之间的数连同两端一起相加。如果结果能被 7 整除，这段就符合要求。用 v[i] 记录符合要求的起点个数。',
   xor?'从左往右累计异或，开始前的值 0 先记一次。先查当前值过去出现的次数，每一次都对应一段异或为 0 的区间，再记录这次出现。':'记录每种余数此前出现的次数，开始前余数 0 算一次。算出当前累计和除以 7 的余数，先查它之前出现过几次，再把次数加 1。',a=>{let s=0;return mapCount([0,...a.map(x=>s=xor?s^x:(s+x)%7)],c=>c).slice(1)},
   'key = (key '+op+' a[i])'+(xor?'':' % 7')+'\nv[i] = f.get(key, 0)\nf[key] = v[i]+1','key = (key '+op+' a[i])'+(xor?'':' % 7')+';\nv[i] = f[key]++;','key, f = 0, {0: 1}','ll key = 0;\nunordered_map<ll,ll> f{{0,1}};',{prefix:xor?'xor':'mod'});
 }
 const up=(l,name,tag,def,note,solve,py,cpp,init='',decl='',opt={})=>scan(l,tree,name,tag,def,note,solve,py,cpp,init,decl,{reverse:true,...opt});
 up(1,'森林户籍','子树大小',
   '节点 i 和从它出发往下能到达的所有节点，合起来叫作 i 的子树。用 v[i] 记录这棵子树有多少个节点，别漏掉 i 自己。',
   '按编号从大到小处理，让孩子先算完。每个节点先算自己 1 个，再把已经算出的总人数加到它的父节点上。',sizes,
  'v[i] += 1\nif i: v[a[i]] += v[i]','++v[i];\nif (i) v[a[i]] += v[i];');
 const heights=a=>{let v=a.map(()=>0);for(let i=a.length-1;i;i--)v[a[i]]=Math.max(v[a[i]],v[i]+1);return v};
 up(1,'最长枝条','树高',
   '从节点 i 出发，每次只能走向它的一个孩子。一直走到没有孩子的节点，也就是叶子。把最多能走的步数记为 v[i]，已经是叶子时填 0。',
   '从编号大的节点往回算，叶子的步数为 0。对于每个父节点，取各个孩子的最大步数，再加上走向孩子的 1 步。',heights,
  'if i: v[a[i]] = max(v[a[i]], v[i]+1)','if (i) v[a[i]] = max(v[a[i]], v[i]+1);');
 up(1,'叶片收集','叶子统计',
   '没有孩子的节点叫作叶子。从节点 i 出发，只能沿父子关系往下走。用 v[i] 记录能找到多少个不同的叶子。如果 i 本身就是叶子，也把它算进去。',
   '从编号最大的节点开始往回统计。没有孩子的节点填 1，其余节点把各个孩子下面的叶子数相加，再把结果交给父节点。',a=>{const d=children(a).map(c=>+!c.length);for(let i=a.length-1;i;i--)d[a[i]]+=d[i];return d},
  'if not v[i]: v[i] = 1\nif i: v[a[i]] += v[i]','if (!v[i]) v[i] = 1;\nif (i) v[a[i]] += v[i];');
 scan(1,tree,'同层信标','分层计数',
   '从根到每个节点，走过的边数就是它所在的层数。对每个节点 i，数出有多少个其他节点和它在同一层，记为 v[i]。它们的父节点可以不同。',
   '按编号从小到大计算层数，孩子比父节点深 1 层。数出每层有多少个节点，再给每个节点填入所在层的总数减 1。',a=>{let d=depths(a),f=freq(d);return d.map(x=>f.get(x)-1)},
  'v[i] = f[d[i]]-1','v[i] = f[d[i]]-1;','from collections import Counter\nd = [0]*n\nfor j in range(1,n): d[j] = d[a[j]]+1\nf = Counter(d)','vector<int> d(n), f(n);\nfor (int j=1; j<n; ++j) d[j] = d[a[j]]+1;\nfor (int x : d) ++f[x];');
 scan(1,math,'切绳刻度','欧几里得',
   'a[i] 是一根绳子的长度。只取下标 0 到 i 的绳子，把它们分别切成一样长的小段。每段长度必须是正整数，不能拼接，也不能有剩余。用 v[i] 记录最长能切成多长。',
   '前几根绳子能共用的最大段长就是它们的最大公约数。每加入一根新绳子，只需把当前最大段长和新长度再求一次最大公约数。',a=>{let g=0;return a.map(x=>g=gcd(g,x))},
  'g = gcd(g, a[i])\nv[i] = g','g = gcd(g, a[i]);\nv[i] = g;','from math import gcd\ng = 0','ll g = 0;',{time:'n log A'});
 scan(1,math,'矩形拼片','约数枚举',
   '用 a[i] 个单位正方形拼成一个完整的矩形，不能留下空格或剩余拼片。长和宽都必须是正整数，旋转后能重合的只算一种。用 v[i] 记录能拼出多少种矩形。',
   '从 1 开始尝试较短的边，直到它的平方超过面积。每遇到一个能整除面积的数，就找到一种矩形，正方形也只计一次。',a=>a.map(x=>{let k=0;for(let d=1;d*d<=x;d++)if(!(x%d))k++;return k}),
  'd = 1\nwhile d*d <= a[i]:\n    v[i] += a[i]%d == 0\n    d += 1','for (int d=1; d*d<=a[i]; ++d) v[i] += a[i]%d == 0;','','',{time:'n √A'});
 scan(1,math,'补齐楼梯','贪心',
   '只看 a[0] 到 a[i]，每次可以把其中一个数增加 1，不能减少。目标是让每个数都大于或等于前一个数。用 v[i] 记录最少需要的操作次数。每个 i 都从原数组出发。',
   '从左往右记录见过的最高一级。较矮的台阶只补到这个高度，把补的差值累加起来。补得更高还可能让后面的台阶多花代价。',a=>{let h=0,s=0;return a.map(x=>s+=(h=Math.max(h,x))-x)},
  'high = max(high, a[i])\ntotal += high-a[i]\nv[i] = total','high = max(high, a[i]);\ntotal += high-a[i];\nv[i] = total;','high = total = 0','ll high=0, total=0;');
 scan(1,math,'最少翻灯','奇偶不变量',
   '只看下标 0 到 i 的灯。每盏灯由对应位置的数字控制，奇数表示亮，偶数表示灭。一次操作选一个起点，把从起点到 i 的所有灯同时翻转，亮变灭，灭变亮。v[i] 是把这段灯全部熄灭所需的最少操作次数。每次换一个 i 都从原来的灯光状态开始。',
   '翻转起点到末尾时，只有起点与它左边那盏灯的异同关系会变化。每处亮灭交界都必须消掉一次，依次从这些位置翻转也恰好够用。',a=>{let k=0;return a.map((x,i)=>k+=+((a[i-1]||0)%2!==x%2))},
  'if a[i]%2 != (a[i-1]%2 if i else 0): flips += 1\nv[i] = flips','if (a[i]%2 != (i ? a[i-1]%2 : 0)) ++flips;\nv[i] = flips;','flips = 0','int flips = 0;');
 for(const less of [true,false]){
  const op=less?'>=':'<=';
  scan(1,seq,less?'左岸浅滩':'左岸高墙','单调栈',
   less?'从位置 i 向左找，遇到第一个严格小于 a[i] 的数就停。用 v[i] 记录走了几格。相等时要继续找，找不到就填 0。':'从位置 i 向左找，遇到第一个严格大于 a[i] 的数就停。用 v[i] 记录走了几格。跳过与当前数相等的位置，找不到就填 0。',
   less?'用栈保存还可能被选中的下标。把栈顶大于或等于当前数的位置依次移走，剩下的栈顶就是最近的较小值。记下距离后再放入当前下标。':'用栈保存候选下标。依次移走栈顶小于或等于当前数的位置，剩下的栈顶就是最近的较大值。算完距离再把当前下标放进去。',a=>{let st=[];return a.map((x,i)=>{while(st.length&&(less?a[st.at(-1)]>=x:a[st.at(-1)]<=x))st.pop();let r=i-(st.at(-1)??i);st.push(i);return r})},
   'while st and a[st[-1]] '+op+' a[i]: st.pop()\nif st: v[i] = i-st[-1]\nst.append(i)',
   'while (!st.empty() && a[st.back()] '+op+' a[i]) st.pop_back();\nif (!st.empty()) v[i] = i-st.back();\nst.push_back(i);','st = []','vector<int> st;',{stack:less?'min':'max'});
 }
 scan(1,seq,'双步收费','动态规划',
   '从格子 0 出发，每次向右走 1 格或 2 格，必须刚好停在格子 i。格子 i 的费用为 a[i]。起点和每次落脚的格子都要付费，跳过的格子免费。把到达 i 的最低总费用记为 v[i]。如果目标就是起点，只付一次。',
   '先算起点的费用，走到格子 1 时两格都要付费。从格子 2 开始，在前面一格和前面两格的最低费用中取较小值，再加当前格的费用。',a=>{let v=[];a.forEach((x,i)=>v.push(x+(i?Math.min(v[i-1],v[i-2]??Infinity):0)));return v},
  'v[i] = a[i] + (min(v[max(0,i-2):i]) if i else 0)','v[i] = a[i] + (i ? min(v[i-1], v[max(i-2,0)]) : 0);');
 scan(1,seq,'错峰采矿','动态规划',
   '只在位置 0 到 i 之间选矿点。矿点 i 的收益为 a[i]，相邻的两个矿点不能同时选。把最多能取得的收益总和记为 v[i]。每个范围都可以重新选择。',
   '跳过当前矿点，就沿用上一格的最佳收益。选它，就把它的收益加到往前两格的最佳收益上。比较两种结果，缺少的前面部分按 0 算。',a=>{let x=0,y=0;return a.map(t=>{[x,y]=[y,Math.max(y,x+t)];return y})},
  'v[i] = max(v[i-1] if i else 0, a[i]+(v[i-2] if i>1 else 0))','v[i] = max(i ? v[i-1] : 0LL, a[i]+(i>1 ? v[i-2] : 0LL));');

 add(2,str,'边界回声','KMP',
   '截取 s[0] 到 s[i]，只看这一段。分别从它的开头和结尾取同样多的字母，要求两段按原顺序读完全相同。两段可以重叠，但每段都必须比截取的整段短。最多能从每端取几个字母？把长度记为 v[i]，一个也取不到就填 0。',
   '先试着把上一段相同的开头和结尾各延长一个字母。设原来匹配了 j 个字母，比较新字母和下标 j 处的字母。若不同，就尝试这 j 个字母自身更短的相同开头和结尾，长度可从 v[j−1] 查到。相同就把长度加 1，退到 0 仍不匹配就填 0。',a=>{let v=[0];for(let i=1;i<a.length;i++){let j=v[i-1];while(j&&a[j]!==a[i])j=v[j-1];v.push(j+ +(a[i]===a[j]))}return v},
  'for i in range(1,n):\n    j = v[i-1]\n    while j and s[i] != s[j]: j = v[j-1]\n    v[i] = j + (s[i] == s[j])',
  'for (int i=1; i<n; ++i) {\n    int j = v[i-1];\n    while (j && s[i] != s[j]) j = v[j-1];\n    v[i] = j + (s[i] == s[j]);\n}',{match:'border',example:'abababaca'});
 add(2,str,'前缀投影','Z 函数',
   '把同一个字符串看成两行。第一行从下标 0 开始读，第二行从下标 i 开始读。两行每次各读一个字母，第一次不同或任一行读完就停。把连续相同的字母对数记为 v[i]。当 i == 0 时，两行完全相同，填 n。',
   '记住已经匹配到最右边的那段文字。新起点在这段内时，先沿用开头对应位置的匹配长度，但不能超过已知的右边界。再从尚未确认的位置逐字比较，必要时更新边界。',a=>{let z=[a.length],l=0,r=0;for(let i=1;i<a.length;i++){let k=i<r?Math.min(r-i,z[i-l]):0;while(i+k<a.length&&a[k]===a[i+k])k++;z.push(k);if(i+k>r){l=i;r=i+k}}return z},
  'v[0] = n\nl = r = 0\nfor i in range(1,n):\n    k = min(r-i,v[i-l]) if i < r else 0\n    while i+k<n and s[k]==s[i+k]: k += 1\n    v[i] = k\n    if i+k>r: l, r = i, i+k',
  'v[0] = n;\nint l=0, r=0;\nfor (int i=1; i<n; ++i) {\n    int k = i<r ? min(r-i, int(v[i-l])) : 0;\n    while (i+k<n && s[k]==s[i+k]) ++k;\n    v[i] = k;\n    if (i+k>r) { l=i; r=i+k; }\n}',{match:'z',example:'aabaabaab'});
 for(const even of [0,1]){
  const off=even?'-1':'',mid=even?'+1':'';
  add(2,str,even?'双心折镜':'单心折镜','Manacher',
   even?'把下标 i 当作右半段的起点，中心是 s[i] 左边的缝。先比较 s[i−1] 和 s[i]，相同就向两边各移一格继续比较。遇到不同字母或越界就停。v[i] 表示配成了几对。当 i == 0 时左边没有字母，填 0。':'以 s[i] 为中心，先比较左右紧挨着它的两个字母。相同就继续向两侧各走一格，再比较下一对。遇到不同字母或越界就停止。v[i] 表示成功配对的次数，中心字母不计入。',
   even?'记录右端伸得最远的偶数长度回文段。在段内找到与当前缝对称的那条缝，先借用它在边界内的配对数，再逐对向外比较。第一对就不同时，长度为 0。':'记下右端伸得最远的回文段。新中心落在段内时，先借用对称位置已经配好的对数，最多用到段的边缘。然后向外逐对比较，最后只记录一侧的长度。',a=>{
    let d=[],l=0,r=-1;
    for(let i=0;i<a.length;i++){
     let k=i>r?1-even:Math.min(d[l+r-i+even],r-i+1);
     while(i-k-even>=0&&i+k<a.length&&a[i-k-even]===a[i+k])k++;
     d.push(k);if(i+k-1>r){l=i-k+1-even;r=i+k-1}
    }return d.map(x=>x-1+even)
   },
   'd = [0]*n\nl, r = 0, -1\nfor i in range(n):\n    k = '+(1-even)+' if i>r else min(d[l+r-i'+mid+'], r-i+1)\n    while i-k'+off+'>=0 and i+k<n and s[i-k'+off+']==s[i+k]: k += 1\n    d[i] = k\n    v[i] = k-'+(1-even)+'\n    if i+k-1 > r: l,r = i-k+'+(1-even)+', i+k-1',
   'vector<int> d(n);\nint l=0, r=-1;\nfor (int i=0; i<n; ++i) {\n    int k = i>r ? '+(1-even)+' : min(d[l+r-i'+mid+'], r-i+1);\n    while (i-k'+off+'>=0 && i+k<n && s[i-k'+off+']==s[i+k]) ++k;\n    d[i] = k;\n    v[i] = k-'+(1-even)+';\n    if (i+k-1>r) { l=i-k+'+(1-even)+'; r=i+k-1; }\n}',{match:even?'even':'odd',example:even?'abbaacca':'abacaba'});
 }
 for(const xor of [false,true]){
  const expr=xor?'key ^ a[i]':'key + (a[i]%2)*2 - 1';
  scan(2,hash,xor?'静默区间':'黑白平衡',xor?'异或与哈希':'前缀差',
   xor?'找一段以 a[i] 结尾的非空连续数字，使这段数字依次按位异或的结果为 0。异或时每一位相同得 0，不同得 1。v[i] 是最长一段的长度，找不到就填 0。':'把奇数看成黑色，偶数看成白色。找一段以 a[i] 收尾的连续数字，使其中的黑色和白色一样多。把最长的这段有多少个数记为 v[i]，找不到就填 0。',
   xor?'记录每个累计异或值第一次出现的下标，开始前的 0 对应下标 −1。再次遇到相同值时，用当前下标减去最早下标，便得到以这里结尾的最长长度。':'记录从开头到当前位置的黑白数量差。如果这个差以前出现过，中间一段的两种颜色就一样多。只保留每个差最早出现的下标，开始前差为 0，下标记为 −1。',
   a=>{let f=new Map([[0,-1]]),k=0;return a.map((x,i)=>{k=xor?k^x:k+x%2*2-1;if(!f.has(k))f.set(k,i);return i-f.get(k)})},
   'key = '+expr+'\nv[i] = i-first.setdefault(key, i)','key = '+expr+';\nfirst.emplace(key, i);\nv[i] = i-first[key];','first, key = {0:-1}, 0','unordered_map<ll,int> first{{0,-1}};\nll key = 0;',{prefix:xor?'xor':'diff',table:'first'});
 }
 scan(2,hash,'色彩贡献','贡献法',
   '每个数字代表一种颜色。固定终点 i，从下标 0 到 i 分别选一个起点，得到所有以 a[i] 结尾的非空连续段。每段单独数不同颜色的种数，再把这些种数加起来，得到 v[i]。同一种颜色在不同段里要分别计算。',
   '设这种颜色上次出现的位置是 j，从未出现就取 −1。只有起点在 j 之后的段会多一种颜色，连同只含当前项的新段，一共增加 i−j。把这个增量加到上一项的结果上。',a=>{let f=new Map(),s=0;return a.map((x,i)=>{s+=i-(f.get(x)??-1);f.set(x,i);return s})},
 'total += i-last.get(a[i], -1)\nlast[a[i]] = i\nv[i] = total',
 'total += i+1-last[a[i]];\nlast[a[i]] = i+1;\nv[i] = total;','last, total = {}, 0','unordered_map<ll,int> last;\nll total = 0;',{table:'last'});
 scan(2,hash,'等值引力','位置和',
   '在整个数组里找到所有与 a[i] 相同的位置。对每个这样的位置，计算它和 i 的下标相差多少。把这些距离加起来，得到 v[i]。如果没有其他相同的数，填 0。',
   '把相同数字的位置按当前下标分成左右两组。左侧用当前位置乘个数，再减去左侧下标之和，右侧用下标之和减去当前位置乘个数。向右扫描时同步更新两组的数量与总和。',a=>{
  let f=new Map(),g=new Map();a.forEach((x,i)=>{if(!f.has(x))f.set(x,[]);f.get(x).push(i)});
  let v=[];for(let ids of f.values()){let s=sum(ids),l=0;ids.forEach((i,j)=>{v[i]=i*(2*j-ids.length)+s-2*l;l+=i})}return v
 },'x = a[i]\nv[i] = total[x]-i*count[x]\ntotal[x] -= 2*i\ncount[x] -= 2',
 'll x = a[i];\nv[i] = total[x]-i*cnt[x];\ntotal[x] -= 2*i;\ncnt[x] -= 2;',
 'from collections import Counter, defaultdict\ncount, total = Counter(a), defaultdict(int)\nfor j, x in enumerate(a): total[x] += j',
 'unordered_map<ll,ll> cnt, total;\nfor (int j=0; j<n; ++j) { total[a[j]] += j; ++cnt[a[j]]; }',{table:'all'});
 up(2,'子树邮差','树形 DP',
   '只考虑节点 i 和它下方的所有后代，这些节点组成 i 的子树。从 i 分别走到子树中的每个节点，每经过一条边算一步。把这些距离相加，得到 v[i]。到自身的距离为 0，不计返程。',
   '从编号大的节点往回算，同时保存每棵子树的人数和距离总和。对每个孩子，把它的距离总和加上它那一支的人数，累加到父节点。',a=>{let v=a.map(()=>0),d=sizes(a);for(let i=a.length-1;i;i--)v[a[i]]+=d[i]+v[i];return v},
  'if i:\n    v[a[i]] += v[i]+sz[i]\n    sz[a[i]] += sz[i]','if (i) {\n    v[a[i]] += v[i]+sz[i];\n    sz[a[i]] += sz[i];\n}','sz = [1]*n','vector<ll> sz(n,1);');
 scan(2,tree,'每站为根','换根 DP',
   '把节点 i 当作出发点，沿树上的边可以上下双向行走。分别求从 i 到整棵树中每个节点的最短距离，每条边算一步。把所有距离相加，得到 v[i]，到自己为 0 步。',
   '先从下往上统计每棵子树的节点数，所有非根子树的节点数之和就是从根出发的总距离。再从根往下换起点，进入的子树里每个节点少走一步，其余节点各多走一步。',a=>{let d=sizes(a),v=[sum(depths(a))];for(let i=1;i<a.length;i++)v.push(v[a[i]]+a.length-2*d[i]);return v},
  'if i: v[i] = v[a[i]]+n-2*sz[i]','if (i) v[i] = v[a[i]]+n-2*sz[i];',
  'sz = [1]*n\nfor j in range(n-1,0,-1): sz[a[j]] += sz[j]\nv[0] = sum(sz)-n','vector<ll> sz(n,1);\nfor (int j=n-1; j>0; --j) sz[a[j]] += sz[j];\nv[0] = accumulate(sz.begin(),sz.end(),0LL)-n;',{reroot:true});
 up(2,'守夜人','树上独立集',
   '只考虑节点 i 和它下方的所有后代。可以挑一些节点安排守夜人，但一条边的两个端点不能同时被选。用 v[i] 记录最多能选多少个。每个 i 都可以重新安排。',
   '从下往上分别计算选当前节点和跳过它的最好结果。选它时加上各个孩子不被选的结果，跳过它时每个孩子都能自由取两种结果中较大的一种。最后取两者的较大值。',a=>{let x=a.map(()=>1),y=a.map(()=>0);for(let i=a.length-1;i;i--){x[a[i]]+=y[i];y[a[i]]+=Math.max(x[i],y[i])}return x.map((z,i)=>Math.max(z,y[i]))},
  'v[i] = max(take[i], skip[i])\nif i:\n    take[a[i]] += skip[i]\n    skip[a[i]] += v[i]',
  'v[i] = max(take[i], skip[i]);\nif (i) {\n    take[a[i]] += skip[i];\n    skip[a[i]] += v[i];\n}','take, skip = [1]*n, [0]*n','vector<ll> take(n,1), skip(n);');
 up(2,'树冠索道','子树直径',
   '节点 i 和它的所有后代组成 i 的子树。在这棵子树里任选两个节点，沿树上的路径从一个走到另一个，每条边算一步。用 v[i] 记录最多能走多少步。路径可以不经过 i。只有一个节点时填 0。',
   '从叶子往上算，记录每个孩子向下能走的最远距离和它那一支的最长路径。经过当前节点时，把来自不同分支的两条最长路线接起来，缺的一条算 0。再和各分支内部的最长路径比较。',a=>{let h=heights(a),c=children(a),v=a.map(()=>0);for(let i=a.length-1;i>=0;i--){let x=0,y=0;for(let j of c[i]){v[i]=Math.max(v[j],v[i]);let z=h[j]+1;if(z>x){y=x;x=z}else y=Math.max(y,z)}v[i]=Math.max(v[i],x+y)}return v},
 'if i:\n    parent = a[i]\n    v[parent] = max(v[parent], v[i], h[parent]+h[i]+1)\n    h[parent] = max(h[parent], h[i]+1)',
 'if (i) {\n    int p = a[i];\n    v[p] = max({v[p], v[i], h[p]+h[i]+1});\n    h[p] = max(h[p], h[i]+1);\n}','h = [0]*n','vector<ll> h(n);');

 scan(2,math,'整除网络','倍数筛',
   '固定 a[i] 作为被除数，依次用整个数组里的每个数去除它。只要能整除，就把对应位置算一次。v[i] 表示符合要求的位置总数。要算上 i 自己，相同数字出现在不同位置也要分别计数。',
   '先统计每个数出现的次数。对每个出现过的数，从它本身开始逐个访问它的倍数，把出现次数加到这些倍数的计数上。最后按原数组顺序查询。',a=>{let f=freq(a);return a.map(x=>{let t=0;for(let d=1;d*d<=x;d++)if(x%d===0)t+=(f.get(d)||0)+(d*d===x?0:f.get(x/d)||0);return t})},
 'v[i] = cnt[a[i]]','v[i] = cnt[a[i]];',
 'A = max(a)\nf, cnt = [0]*(A+1), [0]*(A+1)\nfor x in a: f[x] += 1\nfor d in range(1,A+1):\n    for j in range(d,A+1,d): cnt[j] += f[d]',
 'int A = *max_element(a.begin(), a.end());\nvector<int> f(A+1), cnt(A+1);\nfor (ll x : a) ++f[x];\nfor (int d=1; d<=A; ++d)\n    for (int j=d; j<=A; j+=d) cnt[j] += f[d];',{time:'n + A log A'});
 scan(2,math,'互异位权','按位贡献',
   '固定 a[i]，把它与数组中的每一项分别做一次按位异或，包括它自己。异或时二进制同一位相同得 0，不同得 1。将这 n 个异或结果按普通加法求和，记为 v[i]。',
   '先统计每一位上有多少个 1。当前位为 0 就数其他数中的 1，当前位为 1 就数 0。把不同的个数乘以这一位代表的数值，再把各位的贡献加起来。',a=>{let d=range(14).map(j=>sum(a.map(x=>x>>j&1)));return a.map(x=>sum(d.map((c,j)=>((x>>j&1)?a.length-c:c)*2**j)))},
 'for j in range(14):\n    c = n-ones[j] if a[i]>>j&1 else ones[j]\n    v[i] += c << j',
 'for (int j=0; j<14; ++j) {\n    ll c = (a[i]>>j&1) ? n-ones[j] : ones[j];\n    v[i] += c << j;\n}',
 'ones = [sum(x>>j&1 for x in a) for j in range(14)]','vector<int> ones(14);\nfor (ll x : a) for (int j=0; j<14; ++j) ones[j] += x>>j&1;',{time:'n log A'});
 scan(2,math,'重排搬运','排序与前缀和',
   '固定目标值 a[i]。每次操作可以选数组中的一个数，让它加 1 或减 1。把所有数都变成这个目标值，最少需要多少次操作？将次数记为 v[i]。换目标时从原数组重新开始。',
   '把数值和原下标一起排序，并记录从开头到各处的和。目标左边的数统一补高，右边的数统一降低，用两侧的数量和总和分别算差距。把总次数写回原下标。',a=>{let s=sum(a),v=[],l=0;range(a.length).sort((i,j)=>a[i]-a[j]).forEach((i,k)=>{v[i]=s-2*l+a[i]*(2*k-a.length);l+=a[i]});return v},
 'j = order[i]\nv[j] = total-2*left+a[j]*(2*i-n)\nleft += a[j]',
 'int j = order[i];\nv[j] = total-2*left+a[j]*(2*i-n);\nleft += a[j];',
 'order = sorted(range(n), key=a.__getitem__)\ntotal, left = sum(a), 0','vector<int> order(n);\niota(order.begin(),order.end(),0);\nsort(order.begin(),order.end(),[&](int x,int y){return a[x]<a[y];});\nll total = accumulate(a.begin(),a.end(),0LL), left = 0;',{time:'n log n',sort:true});
 scan(2,math,'公因数轨迹','GCD 压缩',
   '把所有以 a[i] 结尾的非空连续段列出来。每段求一个最大公约数，也就是能整除这段中每个数的最大正整数。把重复结果合并后，剩下的不同结果个数就是 v[i]。只有一个数时，最大公约数就是它自己。',
   '先记下只含当前数的新段。再把上一格所有不同的最大公约数分别与当前数求最大公约数，把相同的结果合并。保存这批结果给下一格使用。',a=>{let st=new Set();return a.map(x=>{st=new Set([x,...[...st].map(y=>gcd(x,y))]);return st.size})},
 'st = {gcd(y,a[i]) for y in st} | {a[i]}\nv[i] = len(st)',
 'unordered_set<ll> cur{a[i]};\nfor (ll y : st) cur.insert(gcd(y,a[i]));\nst.swap(cur);\nv[i] = st.size();','from math import gcd\nst = set()','unordered_set<ll> st;',{time:'n log² A'});
 scan(2,seq,'逆序账本','树状数组',
   '只看位置 i 的左边，数一数有几个位置上的数严格大于 a[i]，把个数记为 v[i]。相等不算，重复出现的较大值按位置分别计数。',
   '按数值记录已经出现的次数。用树状数组快速求出不大于当前数的总个数，用 i 减去它，最后把当前数的次数加 1。',a=>{let bit=Array(10001).fill(0);return a.map((x,i)=>{let k=i;for(let j=x;j;j-=j&-j)k-=bit[j];for(let j=x;j<=10000;j+=j&-j)bit[j]++;return k})},
 'j, v[i] = a[i], i\nwhile j:\n    v[i] -= bit[j]\n    j -= j & -j\nj = a[i]\nwhile j <= A:\n    bit[j] += 1\n    j += j & -j',
 'v[i] = i;\nfor (int j=a[i]; j; j-=j&-j) v[i] -= bit[j];\nfor (int j=a[i]; j<=A; j+=j&-j) ++bit[j];','A = max(a)\nbit = [0]*(A+1)','int A = *max_element(a.begin(),a.end());\nvector<int> bit(A+1);',{time:'A + n log A'});
 scan(2,seq,'上升落脚点','耐心排序',
   '从开头到位置 i 可以跳过一些数，但不能改变顺序，且最后必须选 a[i]。要求每个选中的数都严格大于上一个。用 v[i] 记录最多能选几个数。',
   '给每种长度保留尽可能小的结尾。用二分查找找到第一个不小于当前数的结尾并替换它，找不到就追加。写入位置的下标加 1 是以当前数结尾的长度。',a=>{let d=[];return a.map(x=>{let l=0,r=d.length;while(l<r){let m=l+r>>1;if(d[m]<x)l=m+1;else r=m}d[l]=x;return l+1})},
 'j = bisect_left(tails,a[i])\nv[i] = j+1\nif j == len(tails): tails.append(a[i])\nelse: tails[j] = a[i]',
 'auto it = lower_bound(tails.begin(), tails.end(), a[i]);\nv[i] = it-tails.begin()+1;\nif (it == tails.end()) tails.push_back(a[i]);\nelse *it = a[i];','from bisect import bisect_left\ntails = []','vector<ll> tails;',{time:'n log n'});
 scan(2,seq,'滚动中位数','对顶堆',
   '每到一个位置 i，就把 a[0] 到 a[i] 这几个数从小到大排列。奇数个时取正中间的数，偶数个时取中间两个里较小的数。把取出的数记为 v[i]，不改变原数组的顺序。',
   '较小的一组用大根堆，方便拿出其中最大值。较大的一组用小根堆，方便拿出其中最小值。让较小组与较大组数量相同或多一个，较小组的最大值就是答案。',a=>{let d=[];return a.map((x,i)=>{let l=0,r=i;while(l<r){let m=(l+r)>>1;if(d[m]<x)l=m+1;else r=m}d.splice(l,0,x);return d[i>>1]})},
 'heappush(lo,-a[i])\nheappush(hi,-heappop(lo))\nif len(hi)>len(lo): heappush(lo,-heappop(hi))\nv[i] = -lo[0]',
 'lo.push(a[i]);\nhi.push(lo.top()); lo.pop();\nif (hi.size()>lo.size()) { lo.push(hi.top()); hi.pop(); }\nv[i] = lo.top();',
 'from heapq import heappush, heappop\nlo, hi = [], []','priority_queue<ll> lo;\npriority_queue<ll,vector<ll>,greater<ll>> hi;',{time:'n log n'});
 scan(2,seq,'谷底总值','单调栈',
   '固定终点 i，起点依次取 0 到 i。对每一段从起点到 i 的连续数字，先取出其中的最小值。再把所有段的最小值加起来，得到 v[i]。即使不同段的最小值相同，也要重复相加。',
   '用栈找左侧最近且严格更小的位置 j。起点在 j 右边的每段都取当前数作最小值，其余段沿用 v[j] 的总和。找不到更小值时，所有段都取当前数。',a=>{let st=[],v=[];a.forEach((x,i)=>{while(st.length&&a[st.at(-1)]>=x)st.pop();let j=st.at(-1)??-1;v.push((v[j]||0)+(i-j)*x);st.push(i)});return v},
 'while st and a[st[-1]] >= a[i]: st.pop()\nj = st[-1] if st else -1\nv[i] = (v[j] if j>=0 else 0)+(i-j)*a[i]\nst.append(i)',
 'while (!st.empty() && a[st.back()]>=a[i]) st.pop_back();\nint j = st.empty() ? -1 : st.back();\nv[i] = (j<0 ? 0 : v[j])+(i-j)*a[i];\nst.push_back(i);','st = []','vector<int> st;',{stack:'min'});

 const menus=[
 'sum peak odd mean','sum peak rise jumps','sum jumps odd mean','sum peak jumps mean',
 'sum peak rise mean','sum peak jumps mean','sum rise mean jumps','sum peak record odd',
 'sum peak odd rise','odd jumps rise mean','sum peak jumps mean','sum jumps rise odd',
 'sum peak record rise','sum gain odd mean','sum peak gain mean','sum peak odd jumps',
 'sum peak record odd','sum jumps odd mean','sum peak rise mean','sum peak jumps odd',
 'sum pairs balance ind','sum balance unique ind','sum pairs unique balance','sum balance pairs ind',
 'sum balance pairs ind','sum unique gain pairs','sum pairs ind unique','sum pairs ind balance',
 'sum pairs balance unique','sum unique ind pairs','sum balance pairs ind','sum pairs unique balance',
 'sum pairs balance ind','sum unique gain pairs','sum pairs ind balance','sum balance pairs ind',
 'sum gain unique ind','sum pairs unique balance','sum ind balance unique','sum ind pairs balance',
 'sum rect dist lis','sum rect pairs dist','sum rect dist ind','sum rect lis dist',
 'sum dist lis rect','sum rect ind dist','sum dist rect balance','sum lis rect dist',
 'sum dist rect ind','sum lis rect dist','sum dist balance rect','sum dist rect pairs',
 'sum lis rect dist','sum dist ind rect','sum rect lis dist','sum pairs dist rect',
 'sum lis rect dist','sum dist rect pairs','sum lis rect dist','sum lis rect dist'
 ];
 function sampleData(t,j){
  if(t.kind===str)return [...(j?['','abcbaaba','aaabbcabc','abacbbca','cbabacabc'][j]:t.example||'abacbbaa')];
  if(t.kind===tree)return [[0,0,0,1,1,2,3,3],[0,0,1,1,0,4,4],[0,0,0,0,2,2,5,5],[0,0,0,2,2,4,3],[0,0,1,0,1,1,3,6]][j];
  const a=[[4,3,4,7,3,4,2,7],[2,6,2,3,2,6,4,1],[5,2,2,5,1,8,2],[2,4,6,4,2,3,2,4],[3,3,2,6,3,2,3,1]][j];
  return t.kind===math?a.map((x,i)=>x*[12,6,4,2,3,2,1,1][i]):a
 }
 // Hints give a starting point. Worked solutions and skill cards use the full idea.
 const topicHints={
  字母阶梯:'想一想，什么情况下能把新字母接到上一段末尾？',
  镜面对照:'把字符串对折，配对的两个下标相加是多少？',
  元音灯塔:'读入一个新字母时，之前数过的元音还需要再数一遍吗？',
  相同尾音:'从最右边开始看，两个相邻字母相同时可以复用什么？',
  回声编号:'不同的数要分别计数，这一次出现也算在内。',
  重逢间隔:'一个数出现过很多次时，哪一次的位置对下一次最有用？',
  图鉴扩容:'如果这个数以前出现过，种数会变化吗？',
  同伴清单:'先数出每个数在整个数组里出现了几次。',
  树屋楼层:'父节点的编号更小，能否先算出父节点到根的距离？',
  下属档案:'从每个孩子出发，看看该给谁的计数加 1。',
  枝头邻居:'同一个父节点的所有孩子，答案有什么共同点？',
  树上路牌:'已知父节点的编号，还可以用它再查一次数组。',
  环形站台:'走完一整圈后，站台编号会发生变化吗？',
  整箱配送:'先装满尽可能多的箱子，再看还有没有剩下的物品。',
  十进制拆包:'一个整数除以 10 的余数，刚好是哪一位？',
  双灯开关:'观察一个正整数和它减 1 后的二进制，最右边的 1 有什么变化？',
  低谷回升:'每读入一个新数，只需要把它和之前的最低值比较。',
  尾部灯带:'相邻两个起点的求和范围只差哪一项？',
  邻里温差:'先看当前位置实际有几个邻居，再比较差距。',
  逆序检票:'从数组末尾往前看，已经读过的最大值能不能继续用？',
  无重电文:'加入新字母后，如果它重复了，应该从左边删到哪里？',
  双色墨水:'第三种字母出现时，怎样尽可能多地保留右边这段？',
  回文工坊:'回文串的左右两边要成对，只有哪个位置可以放一个落单的字母？',
  三字暗号:'读到一个 c 时，前面每一种选出 a、b 的方法都能用上。',
  成双入场:'新读到一个数时，前面有多少个数能和它配成新的一对？',
  孤独徽章:'一个数第一次、第二次、第三次出现，对答案的影响一样吗？',
  七日结算:'两个累计和除以 7 的余数相同，它们的差有什么特点？',
  异或归零:'一个数和自己异或会抵消。两个相同的累计异或值说明了什么？',
  森林户籍:'如果每个孩子都报出自己那一支的人数，父节点还要加上谁？',
  最长枝条:'如果知道每个孩子最多还能走几步，你会选哪一个孩子？',
  叶片收集:'一个叶子该向自己的父节点报多少个叶子？',
  同层信标:'先确定每个节点在哪一层，再对同一层的节点一起计数。',
  切绳刻度:'段长必须能同时整除每根绳子的长度。',
  矩形拼片:'确定较短的一条边后，另一条边还有几种选择？',
  补齐楼梯:'前面的高度已经确定，下一阶至少要补到多高？',
  最少翻灯:'在最左边想象一盏始终熄灭的灯。一次翻转会改变哪些相邻灯的异同关系？',
  左岸浅滩:'左边一个更远且不比当前数小的候选位置，以后还用得上吗？',
  左岸高墙:'如果当前数更高又更近，左边较矮的位置以后还有用吗？',
  双步收费:'到达目标前的最后一步，可能从哪两个格子出发？',
  错峰采矿:'考虑最后一个矿点。选它和跳过它，前面还能选到哪里？',
  边界回声:'上一段的开头和结尾已经相同。多读一个字母后，先试试能否接着匹配。',
  前缀投影:'如果一段文字已经和开头完全重合，在这段里面换个起点，哪些比较可以省掉？',
  单心折镜:'在一段左右对称的文字里，中心两侧对称位置的匹配结果有什么联系？',
  双心折镜:'先画出字母之间的缝。两条缝对称时，哪些已经比较过的字母可以直接配对？',
  黑白平衡:'黑色记作加 1，白色记作减 1。什么时候一段的总变化为 0？',
  静默区间:'如果两次算出的累计异或值相同，中间那段的异或结果是多少？',
  色彩贡献:'新颜色加入后，哪些起点对应的段里原本没有这种颜色？',
  等值引力:'把同一个数出现的下标列出来，分别看看左边和右边的距离怎么加。',
  子树邮差:'从父节点出发去孩子那一支，每个目的地都比从孩子出发多走几步？',
  每站为根:'起点从父节点移到一个孩子后，哪些节点近了一步，哪些远了一步？',
  守夜人:'如果选了当前节点，它的直接孩子还能选吗？孙节点呢？',
  树冠索道:'最长路径有两种可能，它是否经过当前节点？',
  整除网络:'换个方向看，一个数能给它的哪些倍数增加计数？',
  互异位权:'只看二进制的某一位，有多少个数在这一位与当前数不同？',
  重排搬运:'对一个固定目标值，较小的数要补多少，较大的数要减多少？',
  公因数轨迹:'把上一格结尾的每一段都接上当前数，最大公约数会怎样变？',
  逆序账本:'左边一共 i 个数，减去不大于当前数的个数还剩什么？',
  上升落脚点:'要给一条递增序列接上新数，同样长度下，哪种结尾最容易接？',
  滚动中位数:'把读过的数分成较小和较大两组，中间偏左的数应放在哪组？',
  谷底总值:'往左找到第一个比当前数小的位置。哪些起点对应的最小值一定是当前数？'
 };
 const goalHints={
  sum:'每个位置都贡献一次，总和会不会超出普通整数的范围？',
  peak:'如果出现两个同样大的数，要保留哪个下标？',
  rise:'从某一项开始，什么情况会打断连续上升？',
  jumps:'有 n 个位置，实际需要走几步？',
  record:'追平已有的最高值时，纪录次数是否增加？',
  odd:'只看每个数除以 2 的余数，什么时候需要重新计数？',
  mean:'不做小数除法，能否判断某一项超过平均值？',
  gain:'如果确定了卖出的日期，只需知道此前价格的哪个信息？',
  pairs:'一个数第 3 次出现时，新增了几对？',
  ind:'如果选择最后一项，它前面的哪一项就不能选？',
  balance:'切口向右移一格后，哪一项从右段移到了左段？',
  unique:'如果读到重复的数，左端至少要移到哪里？',
  lis:'长度相同的两种选法，哪个结尾更容易继续接上新数？',
  dist:'把数排序后，两数之差的绝对值是否还要分情况讨论？',
  rect:'如果选定一根最矮的柱子，向两边最远能扩到哪里？'
 };
 const outputs={
  all:'完整的数组 v',
  sum:'所有项的总和',
  peak:'最大值第一次出现的下标',
  rise:'最长连续严格递增段的长度',
  jumps:'所有相邻项的差的绝对值之和',
  record:'创下新纪录的总次数',
  odd:'最长奇偶交替段的长度',
  mean:'严格高于平均值的项数',
  gain:'能获得的最大利润',
  pairs:'符合要求的下标对数',
  ind:'不选相邻位置时的最大总和',
  balance:'两段总和之差的最小绝对值',
  unique:'最长无重复连续段的长度',
  lis:'最长严格递增子序列的长度',
  dist:'所有位置对的绝对差之和',
  rect:'能放下的最大矩形面积'
 };
 function format(t){
  if(t.kind===str)return '第一行给出字符串长度 n。第二行给出由 n 个小写英文字母组成的字符串 s。';
  if(t.kind===tree)return '第一行给出节点数 n。第二行按节点编号给出数组 a 的 n 个整数，用空格分隔。首项 a[0] == 0，只是占位，不代表一条边。';
  return '第一行给出数组长度 n。第二行按下标从小到大给出数组 a 的 n 个正整数，用空格分隔。'
 }
 function describe(t,g){
  const intro=t.kind===str?'给你一个长度为 n 的字符串 s，字母的下标从 0 开始。':
   t.kind===tree?'有一棵树，节点从 0 编到 n−1。节点 0 是根。对于其他节点 i，a[i] 是它的父节点编号，也就是从 i 往根走一步到达的节点。':
   t.name==='环形站台'?'':'给你一个长度为 n 的正整数数组 a，下标从 0 开始。';
  const lines=intro?[intro]:[];
  const target=t.kind===tree?'节点':'位置';
  if(g===goals.all)lines.push(t.definition,'**'+g.task+'**');
  else lines.push('**第一步**　算出每个'+target+'对应的 v[i]，按'+(t.kind===tree?'节点编号':'下标')+'排成数组 v。',t.definition,
   '**第二步**　用数组 v 求最终答案。',g.task);
  return lines.join('\n\n')
 }
 const problems=[];
 // Interleave topics so consecutive pages introduce different algorithms.
 function make(j,k,l){
  const index=l*20+(k%5)*4+Math.floor(k/5),t=topics[index],key=['all',...menus[index].split(' ')][j],g=goals[key];
  if(t.level!==l||!g)throw Error(index);
  const limit=t.limit||10000;
  const time=[...new Set([t.time||'n',g.time])].filter((x,i,a)=>x!=='n'||a.length===1).join(' + ');
  const rating=[900,1400,1900][l]+[0,100,175,250,350][j]+25*(index%4);
  const tags=[...new Set([t.kind,t.tag,...(j?[g.tag]:[])])];
  return {name:t.name+(j?' · '+g.name:''),level:l,topic:t,goal:g,key,rating,limit,tags,tag:tags.join(' / '),
   desc:describe(t,g),
   hint:topicHints[t.name]+(j?'\n\n第二步提示　'+goalHints[key]:''),idea:t.idea+(j?g.note:''),input:format(t),
   constraints:['1 ≤ n ≤ '+(limit===10000?'10⁴':limit),...(t.kind===str?
    ['s.length == n','s[i] ∈ {a, …, z}']:t.kind===tree?['a[0] == 0','0 ≤ a[i] < i（非根节点）']:['1 ≤ a[i] ≤ 10⁴'])],
   output:j?'只输出一个整数，表示'+outputs[key]+'。无需输出数组 v。':'在一行中按'+(t.kind===tree?'节点编号':'下标')+'顺序输出 v 的 n 项，用空格分隔。',
   complexity:'时间 O('+time+') · 辅助空间 O(n'+(/A \+|A log/.test(time)?' + A':'')+')'+(time.includes('A')?'，A 为输入最大值':''),
   example:sampleData(t,j),oracle:a=>g.solve(t.solve(a)),seed:index*11+j
  }
 }
 for(let i=0;i<60;i++)problems.push(make(0,Math.floor(i/3),i%3));
 // Only reconstruct a retired problem when reopening a pre-migration checkpoint.
 function legacy(i){return make(Math.floor(i/60)+1,Math.floor(i%60/3),i%3)}
 function program(p,lang,answer){
  const t=p.topic,g=p.goal,s=t.kind===str;
  if(lang==='py')return 'import sys\ninput = sys.stdin.readline\n\nn = int(input())\n'+(s?'s = input().strip()':'a = list(map(int, input().split()))')+'\n\n'+(answer?'v = [0]*n\n'+t.py+'\n\n'+g.py:'# 在这里编写算法，用 print 输出结果\n');
  const body=answer?'vector<ll> v(n);\n{\n    '+t.cpp.replaceAll('\n','\n    ')+'\n}\n\n'+g.cpp:'// 在这里编写算法，用 cout 输出结果\n';
  return '#include <bits/stdc++.h>\nusing namespace std;\nusing ll = long long;\n\nint main() {\n    ios::sync_with_stdio(false);\n    cin.tie(nullptr);\n    int n;\n    cin >> n;\n    '+(s?'string s;\n    cin >> s;':'vector<ll> a(n);\n    for (auto &x : a) cin >> x;')+'\n\n    '+body.replaceAll('\n','\n    ')+'\n    return 0;\n}'
 }
 function sample(p,a){
  return {input:a.length+'\n'+a.join(p.topic.kind===str?'':' ')+'\n',output:String(p.oracle(a))}
 }
 function cases(p){
  const inputs=[sample(p,p.example)];
  let seed=p.seed+839;
  const pick=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed/4294967296*n)};
  [1,2,6,9,15,31,92,211,p.limit].forEach((n,k)=>{
   const a=range(n).map(i=>{
    if(p.topic.kind===tree)return !i?0:k===2||k===0?0:k===3?i-1:k===4?Math.floor((i-1)/2):k===5?Math.min(3,i-1):k===8&&i<n/2?i-1:pick(i);
    const text=p.topic.kind===str,m=text?26:10000;
    const x=k===0?m-1:k===1?i:k===2?0:k===3?i:k===4?n-1-i:k===5?i%3:k===6?pick(4):k===7?pick(m):i%13?pick(text?3:12):pick(m);
    return text?String.fromCharCode(x+97):x+1
   });
   inputs.push(sample(p,a))
  });
  return inputs
 }
 return {topics,problems,legacy,sample,program,cases,children,chain,sizes}
})();
