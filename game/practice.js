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
 goal('all','全景图','模拟','按顺序输出全部 n 个得分。','按照原下标写回 v，再按顺序输出。',v=>v.join(' '),'print(*v)','for (ll x : v) cout << x << " ";');
 goal('sum','总贡献','贡献法','求全部得分之和。','每个位置贡献一次。C++ 用 64 位整数累加。',sum,'print(sum(v))','cout << accumulate(v.begin(), v.end(), 0LL);');
 goal('peak','首个峰值','最值','求全局最高分最早出现的下标。','只有严格超过纪录才替换下标。',v=>v.indexOf(Math.max(...v)),'print(v.index(max(v)))','cout << max_element(v.begin(), v.end()) - v.begin();');
 goal('rise','上升区间','连续计数','求得分严格递增的最长连续段的长度。','相邻得分没有增长，当前段就从长度 1 重新开始。',v=>{let b=1,k=1;for(let i=1;i<v.length;i++)b=Math.max(b,k=v[i]>v[i-1]?k+1:1);return b},
 'best = k = 1\nfor i in range(1, n):\n    k = k + 1 if v[i] > v[i-1] else 1\n    best = max(best, k)\nprint(best)',
 'int best = 1, k = 1;\nfor (int i = 1; i < n; ++i) {\n    k = v[i] > v[i-1] ? k+1 : 1;\n    best = max(best, k);\n}\ncout << best;');
 goal('jumps','波动成本','差分','从下标 0 依次走到末尾，代价为相邻得分之差的绝对值，求总代价。','每条相邻边只经过一次。只有一个位置时没有边。',v=>sum(v.slice(1).map((x,i)=>Math.abs(x-v[i]))),
 'print(sum(abs(v[i]-v[i-1]) for i in range(1, n)))','ll ans = 0;\nfor (int i = 1; i < n; ++i) ans += abs(v[i]-v[i-1]);\ncout << ans;');
 goal('record','刷新纪录','前缀最大值','有多少个位置的得分严格超过此前所有位置？首项一定计入。','用已经出现的最高分判断新纪录，注意相等时不计。',v=>{let m=-Infinity,k=0;for(const x of v)if(x>m){k++;m=x}return k},
 'ans, top = 0, -1\nfor x in v:\n    if x > top:\n        ans += 1\n        top = x\nprint(ans)',
 'll top = -1, ans = 0;\nfor (ll x : v) if (x > top) { ++ans; top = x; }\ncout << ans;');
 goal('odd','奇偶接力','状态机','求得分奇偶性交替的最长连续段长度。','检查相邻项的最低位，奇偶相同就重开一段。',v=>{let b=1,k=1;for(let i=1;i<v.length;i++)b=Math.max(b,k=v[i]%2!==v[i-1]%2?k+1:1);return b},
 'best = k = 1\nfor i in range(1, n):\n    k = k+1 if v[i]%2 != v[i-1]%2 else 1\n    best = max(best, k)\nprint(best)',
 'int best = 1, k = 1;\nfor (int i = 1; i < n; ++i) {\n    k = v[i]%2 != v[i-1]%2 ? k+1 : 1;\n    best = max(best, k);\n}\ncout << best;');
 goal('mean','越过均线','整数运算','统计严格高于全部得分平均值的位置个数。','乘以 n 后比较，避免浮点误差。',v=>{const s=sum(v);return v.filter(x=>x*v.length>s).length},
 'total = sum(v)\nprint(sum(x*n > total for x in v))','ll total = accumulate(v.begin(), v.end(), 0LL), ans = 0;\nfor (ll x : v) ans += x*n > total;\ncout << ans;');
 goal('gain','择时交易','贪心','只能先买入再卖出一次，价格为当时得分。求最大利润，可以不交易。','维护此前最低买价，依次枚举卖出点。',v=>{let m=v[0],b=0;for(const x of v){m=Math.min(x,m);b=Math.max(b,x-m)}return b},
 'low, ans = v[0], 0\nfor x in v:\n    low = min(low, x)\n    ans = max(ans, x-low)\nprint(ans)',
 'll low = v[0], ans = 0;\nfor (ll x : v) {\n    low = min(low, x);\n    ans = max(ans, x-low);\n}\ncout << ans;');
 goal('pairs','同分搭档','哈希计数','求得分相等的下标对 (i, j) 的数量，要求 i < j。','值出现 c 次就能组成 c(c−1)/2 对。也可以一边读一边累计此前出现次数。',v=>sum([...freq(v).values()].map(x=>x*(x-1)/2)),
 'seen = {}\nans = 0\nfor x in v:\n    ans += seen.get(x, 0)\n    seen[x] = seen.get(x, 0) + 1\nprint(ans)',
 'unordered_map<ll,ll> seen;\nll ans = 0;\nfor (ll x : v) ans += seen[x]++;\ncout << ans;');
 goal('ind','隔位取宝','动态规划','选择若干下标，任意两个不能相邻，求可获得的最大得分和。','取本项就只能接到前两项的最优解。和跳过本项比较，滚动保存两个状态。',v=>v.reduce(([a,b],x)=>[b,Math.max(b,a+x)],[0,0])[1],
 'prev = best = 0\nfor x in v:\n    prev, best = best, max(best, prev+x)\nprint(best)',
 'll prev = 0, best = 0;\nfor (ll x : v) {\n    ll take = prev+x;\n    prev = best;\n    best = max(best, take);\n}\ncout << best;');
 goal('balance','两队平分','前缀和','把序列切成两个非空连续段，输出两段得分和之差的最小绝对值。','枚举切口，左侧为前缀和 L，差的绝对值为 |2L − 总和|。',v=>{let s=sum(v),b=s,l=0;for(const x of v)b=Math.min(b,Math.abs(s-2*(l+=x)));return v.length===1?0:b},
 'total = sum(v)\nbest = total if n > 1 else 0\nleft = 0\nfor x in v[:-1]:\n    left += x\n    best = min(best, abs(total-2*left))\nprint(best)',
 'll total = accumulate(v.begin(), v.end(), 0LL);\nll best = n > 1 ? total : 0, left = 0;\nfor (int i = 0; i+1 < n; ++i) {\n    left += v[i];\n    best = min(best, abs(total-2*left));\n}\ncout << best;');
 goal('unique','无重复区间','滑动窗口','求区间内得分两两不同的最长连续区间长度。','记录每个得分上一次出现的下标。左端只能右移，不能退回已经丢掉的区域。',v=>{let m=new Map(),l=0,b=0;v.forEach((x,i)=>{l=Math.max(l,m.get(x)||0);b=Math.max(b,i-l+1);m.set(x,i+1)});return b},
 'last = {}\nleft = ans = 0\nfor i, x in enumerate(v):\n    left = max(left, last.get(x, 0))\n    last[x] = i+1\n    ans = max(ans, i-left+1)\nprint(ans)',
 'unordered_map<ll,int> last;\nint left = 0, ans = 0;\nfor (int i = 0; i < n; ++i) {\n    left = max(left, last[v[i]]);\n    last[v[i]] = i+1;\n    ans = max(ans, i-left+1);\n}\ncout << ans;');
 goal('lis','跳跃阶梯','二分查找','可以跳过任意位置，求严格递增得分子序列的最长长度。','维护每个长度的最小结尾，二分替换首个不小于当前得分的结尾。',v=>{let a=[];for(const x of v){let l=0,r=a.length;while(l<r){let m=(l+r)>>1;if(a[m]<x)l=m+1;else r=m}a[l]=x}return a.length},
 'from bisect import bisect_left\ntails = []\nfor x in v:\n    j = bisect_left(tails, x)\n    if j == len(tails): tails.append(x)\n    else: tails[j] = x\nprint(len(tails))',
 'vector<ll> tails;\nfor (ll x : v) {\n    auto it = lower_bound(tails.begin(), tails.end(), x);\n    if (it == tails.end()) tails.push_back(x);\n    else *it = x;\n}\ncout << tails.size();','n log n');
 goal('dist','全员差距','排序','求所有 i < j 的得分差绝对值之和。','排序后每个数对左边是正贡献，对右边是负贡献，合并系数即可。',v=>sum([...v].sort((a,b)=>a-b).map((x,i)=>x*(2*i-v.length+1))),
 'print(sum(x*(2*i-n+1) for i, x in enumerate(sorted(v))))',
 'sort(v.begin(), v.end());\nll ans = 0;\nfor (int i = 0; i < n; ++i) ans += v[i]*(2*i-n+1);\ncout << ans;','n log n');
 goal('rect','最大展台','单调栈','把得分当作等宽柱高。选一段连续柱子，求区间长度乘以区间最低柱高的最大值。','维护递增栈。遇到矮柱，弹出更高的柱并确定它能延伸的左右边界。末尾补零结算。',v=>{const st=[];let b=0;[...v,0].forEach((x,i)=>{let j=i;while(st.length&&st.at(-1)[1]>x){let [k,h]=st.pop();b=Math.max(b,(i-k)*h);j=k}st.push([j,x])});return b},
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
 scan(0,str,'字母阶梯','连续段','以 i 结尾、所有相邻字母严格递增的最长子串长度','比较这一格和左边的字母。严格变大就延长上一段，否则从 1 开始。',a=>runs(a,(x,y)=>x>y),
 'v[i] = v[i-1]+1 if i and s[i] > s[i-1] else 1','v[i] = i && s[i] > s[i-1] ? v[i-1]+1 : 1;');
 scan(0,str,'镜面对照','双指针','字母 s[i] 与镜像位置 s[n−1−i] 在字母表中的距离（相同为 0）','左右对称下标之和恒等于 n−1。用字符编码相减并取绝对值。',a=>a.map((c,i)=>Math.abs(c.charCodeAt(0)-a.at(-1-i).charCodeAt(0))),
 'v[i] = abs(ord(s[i])-ord(s[n-1-i]))','v[i] = abs(s[i]-s[n-1-i]);','','',{mirror:true});
 scan(0,str,'元音灯塔','前缀和','从开头到 i（含）出现的元音总数，元音为 a、e、i、o、u','在计数器中保留已见的元音个数，其他字符不影响它。',a=>{let k=0;return a.map(c=>k+=+'aeiou'.includes(c))},
 'k += s[i] in "aeiou"\nv[i] = k','k += string("aeiou").find(s[i]) != string::npos;\nv[i] = k;','k = 0','int k = 0;');
 scan(0,str,'相同尾音','游程编码','从 i 开始、所有字符完全相同的最长子串长度','从右向左处理。当前字符和右边相同，就直接延长已知的右侧游程。',a=>runs([...a].reverse(),(x,y)=>x===y).reverse(),
 'v[i] = v[i+1]+1 if i+1 < n and s[i] == s[i+1] else 1','v[i] = i+1 < n && s[i] == s[i+1] ? v[i+1]+1 : 1;','','',{reverse:true});
 scan(0,hash,'回声编号','频次','a[i] 在前缀 a[0..i] 中是第几次出现（从 1 开始）','先给当前键的计数加一，再读取这个键的新计数。',a=>mapCount(a,k=>k+1),
 'f[a[i]] = f.get(a[i], 0)+1\nv[i] = f[a[i]]','v[i] = ++f[a[i]];','f = {}','unordered_map<ll,ll> f;');
 scan(0,hash,'重逢间隔','最近位置','到左侧最近一个相同值的下标距离，找不到时为 0','查询上次下标后再覆盖。先写入会让每个距离都变成零。',a=>{let f=new Map();return a.map((x,i)=>{let y=i-(f.get(x)??i);f.set(x,i);return y})},
 'v[i] = i-last.get(a[i], i)\nlast[a[i]] = i','if (last.count(a[i])) v[i] = i-last[a[i]];\nlast[a[i]] = i;','last = {}','unordered_map<ll,int> last;',{table:'last'});
 scan(0,hash,'图鉴扩容','集合','前缀 a[0..i] 内不同数的个数','把当前值放进集合，重复加入同一个值不会改变集合大小。',a=>{let f=new Set();return a.map(x=>f.add(x).size)},
 'seen.add(a[i])\nv[i] = len(seen)','seen.insert(a[i]);\nv[i] = seen.size();','seen = set()','unordered_set<ll> seen;');
 scan(0,hash,'同伴清单','计数','除 i 本身以外，整个序列中与 a[i] 相等的元素个数','先扫完整个序列统计总频次，第二遍查询时减去自己。',a=>{let f=freq(a);return a.map(x=>f.get(x)-1)},
 'v[i] = f[a[i]]-1','v[i] = f[a[i]]-1;','from collections import Counter\nf = Counter(a)','unordered_map<ll,ll> f;\nfor (ll x : a) ++f[x];',{table:'all'});
 scan(0,tree,'树屋楼层','树的深度','节点 i 到根的边数','父编号总比子编号小，所以父节点的深度已经算好，往下走一步加 1。',depths,
 'if i: v[i] = v[a[i]]+1','if (i) v[i] = v[a[i]]+1;');
 scan(0,tree,'下属档案','度数','节点 i 的直接孩子数','除根节点外，每个节点都为自己的父亲贡献一个孩子。',a=>children(a).map(x=>x.length),
 'if i: v[a[i]] += 1','if (i) ++v[a[i]];','','',{focus:'parent'});
 scan(0,tree,'枝头邻居','同父分组','节点 i 的兄弟姐妹数量，不包含自己，根的得分为 0','按父亲分组统计孩子个数，再减去自己。根在任何分组之外。',a=>{let c=children(a);return a.map((x,i)=>i?c[x].length-1:0)},
 'if i: v[i] = cnt[a[i]]-1','if (i) v[i] = cnt[a[i]]-1;','from collections import Counter\ncnt = Counter(a[1:])','vector<int> cnt(n);\nfor (int j = 1; j < n; ++j) ++cnt[a[j]];');
 scan(0,tree,'树上路牌','祖先','节点 i 的祖父编号，向上不足两步则为 0','沿父指针跳两次。根的父指针指向自身，浅层节点自动得到 0。',a=>a.map(x=>a[x]),
 'v[i] = a[a[i]]','v[i] = a[a[i]];');
 scan(0,math,'环形站台','取模','在有 n 个站的环上从 i 出发顺时针走 a[i] 步后的站号，顺时针站号加 1','完整绕圈不影响落点。起点和步数相加后除以 n 取余。',a=>a.map((x,i)=>(x+i)%a.length),
 'v[i] = (i+a[i]) % n','v[i] = (i+a[i]) % n;');
 scan(0,math,'整箱配送','向上取整','把 a[i] 个物品放入容量为 i+1 的箱子，所需的最少箱数','每箱容量为 d 时，在分子上加 d−1 后做整数除法，就能让残余物品单独占一箱。',a=>a.map((x,i)=>Math.ceil(x/(i+1))),
 'v[i] = (a[i]+i) // (i+1)','v[i] = (a[i]+i) / (i+1);');
 scan(0,math,'十进制拆包','数位','a[i] 的十进制各位数字之和','反复对 10 取余得到末位，再整除 10 去掉该位。',a=>a.map(x=>sum([...String(x)].map(Number))),
 'v[i] = sum(map(int, str(a[i])))','for (ll x = a[i]; x; x /= 10) v[i] += x % 10;','','',{time:'n log A'});
 scan(0,math,'双灯开关','位运算','a[i] 的二进制表示中 1 的数量','x 与 x−1 做按位与会清掉最低的一个 1。记录清空所需的次数。',a=>a.map(x=>x.toString(2).split('1').length-1),
 'x = a[i]\nwhile x:\n    x &= x-1\n    v[i] += 1','for (ll x = a[i]; x; x &= x-1) ++v[i];','','',{time:'n log A'});
 scan(0,seq,'低谷回升','前缀最小值','a[i] 减去前缀 a[0..i] 中的最小值','向右扫描时保留历史最低点，当前值减去最低点即为回升幅度。',a=>{let m=Infinity;return a.map(x=>x-(m=Math.min(m,x)))},
 'low = min(low, a[i])\nv[i] = a[i]-low','low = min(low, a[i]);\nv[i] = a[i]-low;','low = a[0]','ll low = a[0];');
 scan(0,seq,'尾部灯带','后缀和','从 i 开始直到末尾的元素之和','从右向左累计，已处理的右侧区间只需要加入当前项。',a=>{let s=0;return [...a].reverse().map(x=>s+=x).reverse()},
 'total += a[i]\nv[i] = total','total += a[i];\nv[i] = total;','total = 0','ll total = 0;',{reverse:true});
 scan(0,seq,'邻里温差','邻域','a[i] 与相邻元素的最大绝对差，只有一个元素时为 0','分别检查左右邻居。不存在的邻居可以用自己替代，贡献为 0。',a=>a.map((x,i)=>Math.max(Math.abs(x-(a[i-1]??x)),Math.abs(x-(a[i+1]??x)))),
 'v[i] = max(abs(a[i]-a[max(0,i-1)]), abs(a[i]-a[min(n-1,i+1)]))','v[i] = max(abs(a[i]-a[max(0,i-1)]), abs(a[i]-a[min(n-1,i+1)]));');
 scan(0,seq,'逆序检票','后缀最大值','从 i 到末尾的最大值和 a[i] 的差','倒着扫描，每次先更新后缀最大值再减去当前值。',a=>{let m=0;return [...a].reverse().map(x=>(m=Math.max(m,x))-x).reverse()},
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
  const condition=k?'只使用至多两种字符':'所有字符互不相同';
  scan(1,str,k?'双色墨水':'无重电文','滑动窗口','以 i 结尾、'+condition+'的最长子串长度','右端字符入窗后，只要'+(k?'种类超过两种':'新字符出现两次')+'就移走左端字符。两个指针都只前进。',a=>linearWindow(a,k),
   'f[s[i]] = f.get(s[i], 0)+1\nwhile '+(k?'len(f) > 2':'f[s[i]] > 1')+':\n    c = s[left]\n    f[c] -= 1\n    if not f[c]: del f[c]\n    left += 1\nv[i] = i-left+1',
   '++f[s[i]];\nwhile ('+(k?'f.size() > 2':'f[s[i]] > 1')+') {\n    char c = s[left++];\n    if (!--f[c]) f.erase(c);\n}\nv[i] = i-left+1;','f, left = {}, 0','unordered_map<char,int> f;\nint left = 0;',{window:true});
 }
 scan(1,str,'回文工坊','奇偶统计','将前缀 s[0..i] 的字符任意重排后，可拼出的最长回文长度，允许丢弃字符','偶数频次全部可用，每个奇数频次留下一个单字。至多一个单字能放在中心。',a=>{let odd=0;return mapCount(a,(k,x,i)=>{odd+=k%2?-1:1;return i+1-Math.max(0,odd-1)})},
 'c = s[i]\nif c in odd: odd.remove(c)\nelse: odd.add(c)\nv[i] = i+1-max(0, len(odd)-1)',
 'if (!odd.erase(s[i])) odd.insert(s[i]);\nv[i] = i+1-max(0, int(odd.size())-1);','odd = set()','set<char> odd;');
 scan(1,str,'三字暗号','子序列','前缀 s[0..i] 中按下标递增选出 a、b、c 的方案数，三个位置不必连续','维护 a、ab、abc 的个数。读到 c 时追加到所有已有 ab 组合，读到 b 时同理。',a=>{let x=0,y=0,z=0;return a.map(c=>{if(c==='a')x++;if(c==='b')y+=x;if(c==='c')z+=y;return z})},
 'if s[i] == "a": x += 1\nif s[i] == "b": y += x\nif s[i] == "c": z += y\nv[i] = z',
 "if (s[i]=='a') ++x;\nif (s[i]=='b') y += x;\nif (s[i]=='c') z += y;\nv[i] = z;",'x = y = z = 0','ll x=0, y=0, z=0;',{example:'ababcac',limit:4000});
 scan(1,hash,'成双入场','贡献法','前缀 a[0..i] 中能组成的相等元素对数（两下标不同，不计顺序，可跨对复用）','加入一个值时，新产生的配对数量恰好是它之前的频次。',a=>{let k=0;return mapCount(a,c=>k+=c)},
 'ans += f.get(a[i], 0)\nf[a[i]] = f.get(a[i], 0)+1\nv[i] = ans','ans += f[a[i]]++;\nv[i] = ans;','f, ans = {}, 0','unordered_map<ll,ll> f;\nll ans = 0;');
 scan(1,hash,'孤独徽章','频次迁移','前缀 a[0..i] 中恰好出现一次的数有几种','频次从 0 到 1 时多一个单例，从 1 到 2 时少一个，其他变化没有影响。',a=>{let k=0;return mapCount(a,c=>k+=c===0?1:c===1?-1:0)},
 'c = f.get(a[i], 0)\nans += (c == 0)-(c == 1)\nf[a[i]] = c+1\nv[i] = ans','int c = f[a[i]]++;\nans += (c == 0)-(c == 1);\nv[i] = ans;','f, ans = {}, 0','unordered_map<ll,int> f;\nint ans = 0;');
 for(const xor of [false,true]){
  const op=xor?'^':'+';
  scan(1,hash,xor?'异或归零':'七日结算',xor?'前缀异或':'同余','以 i 结尾、'+(xor?'异或和为 0':'元素之和能被 7 整除')+'的非空连续段数量','把空前缀的 0 预存一次。当前前缀和此前具有相同'+(xor?'异或值':'余数')+'的前缀配对，查询之后再入表。',a=>{let s=0;return mapCount([0,...a.map(x=>s=xor?s^x:(s+x)%7)],c=>c).slice(1)},
   'key = (key '+op+' a[i])'+(xor?'':' % 7')+'\nv[i] = f.get(key, 0)\nf[key] = v[i]+1','key = (key '+op+' a[i])'+(xor?'':' % 7')+';\nv[i] = f[key]++;','key, f = 0, {0: 1}','ll key = 0;\nunordered_map<ll,ll> f{{0,1}};',{prefix:xor?'xor':'mod'});
 }
 const up=(l,name,tag,def,note,solve,py,cpp,init='',decl='',opt={})=>scan(l,tree,name,tag,def,'从大编号向根汇总。'+note,solve,py,cpp,init,decl,{reverse:true,...opt});
 up(1,'森林户籍','子树大小','以 i 为根的子树中的节点数（含自己）','每个节点先计自己一次，再把整棵子树的人数交给父亲。',sizes,
  'v[i] += 1\nif i: v[a[i]] += v[i]','++v[i];\nif (i) v[a[i]] += v[i];');
 const heights=a=>{let v=a.map(()=>0);for(let i=a.length-1;i;i--)v[a[i]]=Math.max(v[a[i]],v[i]+1);return v};
 up(1,'最长枝条','树高','从节点 i 向下到最远叶子的边数','叶子高度为零，父节点取所有孩子高度加一后的最大值。',heights,
  'if i: v[a[i]] = max(v[a[i]], v[i]+1)','if (i) v[a[i]] = max(v[a[i]], v[i]+1);');
 up(1,'叶片收集','叶子统计','i 的子树内叶节点总数，无孩子的节点是叶子','没有收到任何贡献的节点本身就是叶子，向父亲上报 1。',a=>{const d=children(a).map(c=>+!c.length);for(let i=a.length-1;i;i--)d[a[i]]+=d[i];return d},
  'if not v[i]: v[i] = 1\nif i: v[a[i]] += v[i]','if (!v[i]) v[i] = 1;\nif (i) v[a[i]] += v[i];');
 scan(1,tree,'同层信标','分层计数','与节点 i 到根距离相同的其他节点数','先通过父指针递推深度，按深度统计每层人数，再减去自己。',a=>{let d=depths(a),f=freq(d);return d.map(x=>f.get(x)-1)},
  'v[i] = f[d[i]]-1','v[i] = f[d[i]]-1;','from collections import Counter\nd = [0]*n\nfor j in range(1,n): d[j] = d[a[j]]+1\nf = Counter(d)','vector<int> d(n), f(n);\nfor (int j=1; j<n; ++j) d[j] = d[a[j]]+1;\nfor (int x : d) ++f[x];');
 scan(1,math,'切绳刻度','欧几里得','可以无余料切分前 i+1 根绳子的最大整数段长，绳长为 a[j]','答案是前缀最大公约数。从 0 开始，利用 gcd(x,y) = gcd(y,x mod y) 逐个合并。',a=>{let g=0;return a.map(x=>g=gcd(g,x))},
  'g = gcd(g, a[i])\nv[i] = g','g = gcd(g, a[i]);\nv[i] = g;','from math import gcd\ng = 0','ll g = 0;',{time:'n log A'});
 scan(1,math,'矩形拼片','约数枚举','面积为 a[i]、边长为正整数的矩形有几种，旋转后相同算一种','只枚举较短边 d，条件 d² ≤ 面积能防止长宽交换重复计数。',a=>a.map(x=>{let k=0;for(let d=1;d*d<=x;d++)if(!(x%d))k++;return k}),
  'd = 1\nwhile d*d <= a[i]:\n    v[i] += a[i]%d == 0\n    d += 1','for (int d=1; d*d<=a[i]; ++d) v[i] += a[i]%d == 0;','','',{time:'n √A'});
 scan(1,math,'补齐楼梯','贪心','仅允许增加各元素，让前缀 a[0..i] 非递减的最少单位增量总和','从左到右只补到已见最大值。再多加既增加当前费用，又不会降低后续费用。',a=>{let h=0,s=0;return a.map(x=>s+=(h=Math.max(h,x))-x)},
  'high = max(high, a[i])\ntotal += high-a[i]\nv[i] = total','high = max(high, a[i]);\ntotal += high-a[i];\nv[i] = total;','high = total = 0','ll high=0, total=0;');
 scan(1,math,'最少翻灯','奇偶不变量','前缀中把奇数看作亮、偶数看作灭。每次翻转从某位置到该前缀末尾的所有灯，全部熄灭的最少次数','令序列前有一个虚拟灭灯。翻转后缀只改变切口的一处相邻异或值，必须且只需清除所有差异。',a=>{let k=0;return a.map((x,i)=>k+=+((a[i-1]||0)%2!==x%2))},
  'if a[i]%2 != (a[i-1]%2 if i else 0): flips += 1\nv[i] = flips','if (a[i]%2 != (i ? a[i-1]%2 : 0)) ++flips;\nv[i] = flips;','flips = 0','int flips = 0;');
 for(const less of [true,false]){
  const op=less?'>=':'<=';
  scan(1,seq,less?'左岸浅滩':'左岸高墙','单调栈','到左侧最近的严格较'+(less?'小':'大')+'元素的距离，没有则为 0','弹出所有'+(less?'大于等于':'小于等于')+'当前值的栈顶。剩下的栈顶就是最近的合法位置。每个位置只出入栈一次。',a=>{let st=[];return a.map((x,i)=>{while(st.length&&(less?a[st.at(-1)]>=x:a[st.at(-1)]<=x))st.pop();let r=i-(st.at(-1)??i);st.push(i);return r})},
   'while st and a[st[-1]] '+op+' a[i]: st.pop()\nif st: v[i] = i-st[-1]\nst.append(i)',
   'while (!st.empty() && a[st.back()] '+op+' a[i]) st.pop_back();\nif (!st.empty()) v[i] = i-st.back();\nst.push_back(i);','st = []','vector<int> st;',{stack:less?'min':'max'});
 }
 scan(1,seq,'双步收费','动态规划','从下标 0 走到 i，每次前进 1 或 2 格，每经过一格支付该格费用（含起终点，跳过的格子不收费）的最小总费用','到达 i 的最后一步只可能来自前一格或前两格。取已知的较小费用，再加当前格费用。',a=>{let v=[];a.forEach((x,i)=>v.push(x+(i?Math.min(v[i-1],v[i-2]??Infinity):0)));return v},
  'v[i] = a[i] + (min(v[max(0,i-2):i]) if i else 0)','v[i] = a[i] + (i ? min(v[i-1], v[max(i-2,0)]) : 0);');
 scan(1,seq,'错峰采矿','动态规划','前缀 a[0..i] 中选择互不相邻的元素能取得的最大和','不选当前项就沿用上个前缀，否则加上隔一格的最优值。',a=>{let x=0,y=0;return a.map(t=>{[x,y]=[y,Math.max(y,x+t)];return y})},
  'v[i] = max(v[i-1] if i else 0, a[i]+(v[i-2] if i>1 else 0))','v[i] = max(i ? v[i-1] : 0LL, a[i]+(i>1 ? v[i-2] : 0LL));');

 add(2,str,'边界回声','KMP','前缀 s[0..i] 的最长相等真前后缀长度，允许重叠，但不能是整个前缀','令 j 为上一格的答案。不匹配就跳到更短的边界 v[j−1]，匹配时将长度增加 1。',a=>{let v=[0];for(let i=1;i<a.length;i++){let j=v[i-1];while(j&&a[j]!==a[i])j=v[j-1];v.push(j+ +(a[i]===a[j]))}return v},
  'for i in range(1,n):\n    j = v[i-1]\n    while j and s[i] != s[j]: j = v[j-1]\n    v[i] = j + (s[i] == s[j])',
  'for (int i=1; i<n; ++i) {\n    int j = v[i-1];\n    while (j && s[i] != s[j]) j = v[j-1];\n    v[i] = j + (s[i] == s[j]);\n}',{match:'border',example:'abababaca'});
 add(2,str,'前缀投影','Z 函数','从 i 开始的后缀与整个字符串的最长公共前缀长度，位置 0 的得分为 n','记录右端最远的已匹配区间 [l,r)。区间内部可复用相对下标 i−l 的匹配长度，但不超出 r，再向外扩展。',a=>{let z=[a.length],l=0,r=0;for(let i=1;i<a.length;i++){let k=i<r?Math.min(r-i,z[i-l]):0;while(i+k<a.length&&a[k]===a[i+k])k++;z.push(k);if(i+k>r){l=i;r=i+k}}return z},
  'v[0] = n\nl = r = 0\nfor i in range(1,n):\n    k = min(r-i,v[i-l]) if i < r else 0\n    while i+k<n and s[k]==s[i+k]: k += 1\n    v[i] = k\n    if i+k>r: l, r = i, i+k',
  'v[0] = n;\nint l=0, r=0;\nfor (int i=1; i<n; ++i) {\n    int k = i<r ? min(r-i, int(v[i-l])) : 0;\n    while (i+k<n && s[k]==s[i+k]) ++k;\n    v[i] = k;\n    if (i+k>r) { l=i; r=i+k; }\n}',{match:'z',example:'aabaabaab'});
 for(const even of [0,1]){
  const off=even?'-1':'',mid=even?'+1':'';
  add(2,str,even?'双心折镜':'单心折镜','Manacher',even?'以 i−1 和 i 之间为中心的最长偶数回文子串的半长，位置 0 为 0':'以 i 为中心的最长奇数回文子串向右延伸的格数，不计中心本身',
   '维护最靠右的回文区间 [l,r]。在区间内借用镜像中心的半径，最多到右边界，再逐对向外核对。',a=>{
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
  scan(2,hash,xor?'静默区间':'黑白平衡',xor?'异或与哈希':'前缀差','以 i 结尾、'+(xor?'异或和为 0':'奇偶元素数量相同')+'的最长连续段长度，不存在则为 0',
   '把'+(xor?'异或和':'奇数个数减偶数个数')+'作为前缀键。只保留每个键第一次出现的位置，使相同键之间的距离尽可能长。空前缀记为 −1。',
   a=>{let f=new Map([[0,-1]]),k=0;return a.map((x,i)=>{k=xor?k^x:k+x%2*2-1;if(!f.has(k))f.set(k,i);return i-f.get(k)})},
   'key = '+expr+'\nv[i] = i-first.setdefault(key, i)','key = '+expr+';\nfirst.emplace(key, i);\nv[i] = i-first[key];','first, key = {0:-1}, 0','unordered_map<ll,int> first{{0,-1}};\nll key = 0;',{prefix:xor?'xor':'diff',table:'first'});
 }
 scan(2,hash,'色彩贡献','贡献法','所有以 i 为右端点的非空子数组中，不同数的个数之和','新增元素会让从上一次出现位置之后开始的所有区间多出一种数。因此总贡献增加 i−last。',a=>{let f=new Map(),s=0;return a.map((x,i)=>{s+=i-(f.get(x)??-1);f.set(x,i);return s})},
 'total += i-last.get(a[i], -1)\nlast[a[i]] = i\nv[i] = total',
 'total += i+1-last[a[i]];\nlast[a[i]] = i+1;\nv[i] = total;','last, total = {}, 0','unordered_map<ll,int> last;\nll total = 0;',{table:'last'});
 scan(2,hash,'等值引力','位置和','i 到所有与 a[i] 相等的位置的下标距离之和','同值位置分成左右两组。右边的位置和减去数量乘 i，左边的贡献则恰好相反。移动时把当前点转到左边。',a=>{
  let f=new Map(),g=new Map();a.forEach((x,i)=>{if(!f.has(x))f.set(x,[]);f.get(x).push(i)});
  let v=[];for(let ids of f.values()){let s=sum(ids),l=0;ids.forEach((i,j)=>{v[i]=i*(2*j-ids.length)+s-2*l;l+=i})}return v
 },'x = a[i]\nv[i] = total[x]-i*count[x]\ntotal[x] -= 2*i\ncount[x] -= 2',
 'll x = a[i];\nv[i] = total[x]-i*cnt[x];\ntotal[x] -= 2*i;\ncnt[x] -= 2;',
 'from collections import Counter, defaultdict\ncount, total = Counter(a), defaultdict(int)\nfor j, x in enumerate(a): total[x] += j',
 'unordered_map<ll,ll> cnt, total;\nfor (int j=0; j<n; ++j) { total[a[j]] += j; ++cnt[a[j]]; }',{table:'all'});
 up(2,'子树邮差','树形 DP','从节点 i 到其子树中所有节点的距离之和，每条边长 1','合并孩子时，除了它的内部距离和，还要为其子树中每个节点多走一条边。',a=>{let v=a.map(()=>0),d=sizes(a);for(let i=a.length-1;i;i--)v[a[i]]+=d[i]+v[i];return v},
  'if i:\n    v[a[i]] += v[i]+sz[i]\n    sz[a[i]] += sz[i]','if (i) {\n    v[a[i]] += v[i]+sz[i];\n    sz[a[i]] += sz[i];\n}','sz = [1]*n','vector<ll> sz(n,1);');
 scan(2,tree,'每站为根','换根 DP','从 i 到全树所有节点的距离之和，每条边长 1','先逆序求子树大小。根的距离和等于所有非根子树大小之和。沿父边走向 i 时，子树内每个点近 1，其余点远 1。',a=>{let d=sizes(a),v=[sum(depths(a))];for(let i=1;i<a.length;i++)v.push(v[a[i]]+a.length-2*d[i]);return v},
  'if i: v[i] = v[a[i]]+n-2*sz[i]','if (i) v[i] = v[a[i]]+n-2*sz[i];',
  'sz = [1]*n\nfor j in range(n-1,0,-1): sz[a[j]] += sz[j]\nv[0] = sum(sz)-n','vector<ll> sz(n,1);\nfor (int j=n-1; j>0; --j) sz[a[j]] += sz[j];\nv[0] = accumulate(sz.begin(),sz.end(),0LL)-n;',{reroot:true});
 up(2,'守夜人','树上独立集','在 i 的子树中挑选互不直接相连的节点，最多能选多少个','选父节点时所有孩子必须放弃，不选父节点时每个孩子可以独立择优。保存选和不选两种状态。',a=>{let x=a.map(()=>1),y=a.map(()=>0);for(let i=a.length-1;i;i--){x[a[i]]+=y[i];y[a[i]]+=Math.max(x[i],y[i])}return x.map((z,i)=>Math.max(z,y[i]))},
  'v[i] = max(take[i], skip[i])\nif i:\n    take[a[i]] += skip[i]\n    skip[a[i]] += v[i]',
  'v[i] = max(take[i], skip[i]);\nif (i) {\n    take[a[i]] += skip[i];\n    skip[a[i]] += v[i];\n}','take, skip = [1]*n, [0]*n','vector<ll> take(n,1), skip(n);');
 up(2,'树冠索道','子树直径','节点 i 的子树内两点间的最大距离，按边计，单点为 0','最远路径要么完全在某棵孩子子树中，要么经过当前节点。后者由最长和次长的两条下行链拼成。',a=>{let h=heights(a),c=children(a),v=a.map(()=>0);for(let i=a.length-1;i>=0;i--){let x=0,y=0;for(let j of c[i]){v[i]=Math.max(v[j],v[i]);let z=h[j]+1;if(z>x){y=x;x=z}else y=Math.max(y,z)}v[i]=Math.max(v[i],x+y)}return v},
 'if i:\n    parent = a[i]\n    v[parent] = max(v[parent], v[i], h[parent]+h[i]+1)\n    h[parent] = max(h[parent], h[i]+1)',
 'if (i) {\n    int p = a[i];\n    v[p] = max({v[p], v[i], h[p]+h[i]+1});\n    h[p] = max(h[p], h[i]+1);\n}','h = [0]*n','vector<ll> h(n);');

 scan(2,math,'整除网络','倍数筛','整个数组中能整除 a[i] 的元素个数（含自身，重复按位置算）','统计频率后，从每个约数 d 向 d 的所有倍数发放频次。所有内循环的总长度是调和级数乘上最大值 A。',a=>{let f=freq(a);return a.map(x=>{let t=0;for(let d=1;d*d<=x;d++)if(x%d===0)t+=(f.get(d)||0)+(d*d===x?0:f.get(x/d)||0);return t})},
 'v[i] = cnt[a[i]]','v[i] = cnt[a[i]];',
 'A = max(a)\nf, cnt = [0]*(A+1), [0]*(A+1)\nfor x in a: f[x] += 1\nfor d in range(1,A+1):\n    for j in range(d,A+1,d): cnt[j] += f[d]',
 'int A = *max_element(a.begin(), a.end());\nvector<int> f(A+1), cnt(A+1);\nfor (ll x : a) ++f[x];\nfor (int d=1; d<=A; ++d)\n    for (int j=d; j<=A; j+=d) cnt[j] += f[d];',{time:'n + A log A'});
 scan(2,math,'互异位权','按位贡献','a[i] 与所有数组元素分别做按位异或后，所得数值的总和','每个二进制位独立贡献。当前位为 1 时统计其他数的 0，反之统计 1，再乘该位权重。',a=>{let d=range(14).map(j=>sum(a.map(x=>x>>j&1)));return a.map(x=>sum(d.map((c,j)=>((x>>j&1)?a.length-c:c)*2**j)))},
 'for j in range(14):\n    c = n-ones[j] if a[i]>>j&1 else ones[j]\n    v[i] += c << j',
 'for (int j=0; j<14; ++j) {\n    ll c = (a[i]>>j&1) ? n-ones[j] : ones[j];\n    v[i] += c << j;\n}',
 'ones = [sum(x>>j&1 for x in a) for j in range(14)]','vector<int> ones(14);\nfor (ll x : a) for (int j=0; j<14; ++j) ones[j] += x>>j&1;',{time:'n log A'});
 scan(2,math,'重排搬运','排序与前缀和','把所有数变成 a[i] 的最少操作数，每次将任意一个数加一或减一','按数值排序，在排序后的位置分别合并左侧和右侧的差。记得将代价写回原下标。',a=>{let s=sum(a),v=[],l=0;range(a.length).sort((i,j)=>a[i]-a[j]).forEach((i,k)=>{v[i]=s-2*l+a[i]*(2*k-a.length);l+=a[i]});return v},
 'j = order[i]\nv[j] = total-2*left+a[j]*(2*i-n)\nleft += a[j]',
 'int j = order[i];\nv[j] = total-2*left+a[j]*(2*i-n);\nleft += a[j];',
 'order = sorted(range(n), key=a.__getitem__)\ntotal, left = sum(a), 0','vector<int> order(n);\niota(order.begin(),order.end(),0);\nsort(order.begin(),order.end(),[&](int x,int y){return a[x]<a[y];});\nll total = accumulate(a.begin(),a.end(),0LL), left = 0;',{time:'n log n',sort:true});
 scan(2,math,'公因数轨迹','GCD 压缩','以 i 结尾的所有非空连续区间中，最大公约数有多少种','上一格的每一种值与当前项取 gcd，加上当前项本身即可。不同公约数沿整除链严格下降时至少减半。',a=>{let st=new Set();return a.map(x=>{st=new Set([x,...[...st].map(y=>gcd(x,y))]);return st.size})},
 'st = {gcd(y,a[i]) for y in st} | {a[i]}\nv[i] = len(st)',
 'unordered_set<ll> cur{a[i]};\nfor (ll y : st) cur.insert(gcd(y,a[i]));\nst.swap(cur);\nv[i] = st.size();','from math import gcd\nst = set()','unordered_set<ll> st;',{time:'n log² A'});
 scan(2,seq,'逆序账本','树状数组','左侧比 a[i] 严格大的元素个数','树状数组按值维护频率，查询不大于当前值的数量后用 i 减掉它。更新时沿最低位向上累加。',a=>{let bit=Array(10001).fill(0);return a.map((x,i)=>{let k=i;for(let j=x;j;j-=j&-j)k-=bit[j];for(let j=x;j<=10000;j+=j&-j)bit[j]++;return k})},
 'j, v[i] = a[i], i\nwhile j:\n    v[i] -= bit[j]\n    j -= j & -j\nj = a[i]\nwhile j <= A:\n    bit[j] += 1\n    j += j & -j',
 'v[i] = i;\nfor (int j=a[i]; j; j-=j&-j) v[i] -= bit[j];\nfor (int j=a[i]; j<=A; j+=j&-j) ++bit[j];','A = max(a)\nbit = [0]*(A+1)','int A = *max_element(a.begin(),a.end());\nvector<int> bit(A+1);',{time:'A + n log A'});
 scan(2,seq,'上升落脚点','耐心排序','必须以位置 i 收尾的最长严格递增子序列长度，可跳过元素','维护每个长度的最小末项。当前值替换的第一个不小于它的位置，加一才是本项的答案，并非全局长度。',a=>{let d=[];return a.map(x=>{let l=0,r=d.length;while(l<r){let m=l+r>>1;if(d[m]<x)l=m+1;else r=m}d[l]=x;return l+1})},
 'j = bisect_left(tails,a[i])\nv[i] = j+1\nif j == len(tails): tails.append(a[i])\nelse: tails[j] = a[i]',
 'auto it = lower_bound(tails.begin(), tails.end(), a[i]);\nv[i] = it-tails.begin()+1;\nif (it == tails.end()) tails.push_back(a[i]);\nelse *it = a[i];','from bisect import bisect_left\ntails = []','vector<ll> tails;',{time:'n log n'});
 scan(2,seq,'滚动中位数','对顶堆','将前缀 a[0..i] 排序后的中位数，长度为偶数时取较小的中间元素','小的一半放入大根堆，大的一半放小根堆。让左堆长度等于右堆或比它多 1，左堆堆顶即答案。',a=>{let d=[];return a.map((x,i)=>{let l=0,r=i;while(l<r){let m=(l+r)>>1;if(d[m]<x)l=m+1;else r=m}d.splice(l,0,x);return d[i>>1]})},
 'heappush(lo,-a[i])\nheappush(hi,-heappop(lo))\nif len(hi)>len(lo): heappush(lo,-heappop(hi))\nv[i] = -lo[0]',
 'lo.push(a[i]);\nhi.push(lo.top()); lo.pop();\nif (hi.size()>lo.size()) { lo.push(hi.top()); hi.pop(); }\nv[i] = lo.top();',
 'from heapq import heappush, heappop\nlo, hi = [], []','priority_queue<ll> lo;\npriority_queue<ll,vector<ll>,greater<ll>> hi;',{time:'n log n'});
 scan(2,seq,'谷底总值','单调栈','以 i 为右端点的所有非空子数组的最小值之和','找到左侧上一个严格更小的位置 j。起点在 j 右边的区间贡献当前值，其余贡献直接复用 v[j]。',a=>{let st=[],v=[];a.forEach((x,i)=>{while(st.length&&a[st.at(-1)]>=x)st.pop();let j=st.at(-1)??-1;v.push((v[j]||0)+(i-j)*x);st.push(i)});return v},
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
 const format=t=>'第一行是整数 n，第二行是'+(t.kind===str?'字符串 s。':t.kind===tree?'父节点数组 a，包含 n 个以空格分隔的整数。':'n 个以空格分隔的正整数。');
 function describe(t,g){
  const intro=t.kind===str?'给你一个长度为 n 的字符串 s，下标从 0 开始。':
   t.kind===tree?'给你一棵有 n 个节点的树，根节点为 0。对每个非根节点 i，a[i] 表示它的父节点。':
   '给你一个长度为 n 的正整数数组 a，下标从 0 开始。';
  const definition=t.name==='环形站台'?
   '环线上有 n 个站台，顺时针编号从 0 到 n−1，首尾相连。\n\n给你一个长度为 n 的正整数数组 a。从站台 i 出发，顺时针走 a[i] 步，将到达的站台编号记为 v[i]。':
   intro+'\n\n'+(t.kind===tree?'节点':'位置')+' i 的得分 v[i] 为'+t.definition+'。';
  return definition+'\n\n**'+(g===goals.all&&t.name==='环形站台'?'请按出发站台的编号顺序，输出每次到达的站台编号。':g.task)+'**'+(g===goals.balance?'\n\n当 `n == 1` 时，输出 0。':'')
 }
 const problems=[];
 // Interleave topics so consecutive pages introduce different algorithms.
 for(let j=0;j<5;j++)for(let k=0;k<20;k++)for(let l=0;l<3;l++){
  const index=l*20+(k%5)*4+Math.floor(k/5),t=topics[index],key=['all',...menus[index].split(' ')][j],g=goals[key];
  if(t.level!==l||!g)throw Error(index);
  const limit=t.limit||10000;
  const time=[...new Set([t.time||'n',g.time])].filter((x,i,a)=>x!=='n'||a.length===1).join(' + ');
  const rating=[900,1400,1900][l]+[0,100,175,250,350][j]+25*(index%4);
  const tags=[...new Set([t.kind,t.tag,...(j?[g.tag]:[])])];
  problems.push({name:t.name+(j?' · '+g.name:''),level:l,topic:t,goal:g,key,rating,limit,tags,tag:tags.join(' / '),
   desc:describe(t,g),
   hint:t.idea.split('。')[0]+'。',idea:t.idea+(j?g.note:''),input:format(t),
   constraints:['1 ≤ n ≤ '+(limit===10000?'10⁴':limit),...(t.kind===str?
    ['s.length == n','s[i] ∈ {a, …, z}']:t.kind===tree?['a[0] == 0','0 ≤ a[i] < i（非根节点）']:['1 ≤ a[i] ≤ 10⁴'])],
   output:j?'输出一个整数。':'按下标顺序输出 n 个整数，以空格分隔。',
   complexity:'时间 O('+time+') · 辅助空间 O(n'+(/A \+|A log/.test(time)?' + A':'')+')'+(time.includes('A')?'，A 为输入最大值':''),
   example:sampleData(t,j),oracle:a=>g.solve(t.solve(a)),seed:index*11+j
  })
 }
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
 return {topics,problems,sample,program,cases,children,chain,sizes}
})();
