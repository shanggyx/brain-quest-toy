// Each challenge has a complete stdin/stdout solution, an independent test oracle,
// and a trace for the interactive explanation.
const Challenges=(()=>{
 const problems=[
 {
  name:'连胜补给站',tag:'连续计数',example:[1,1,0,1,1,1,0,1],
  desc:'小猫依次经过 n 个补给站。a[i] 为 1 表示在这一站拿到了金币，为 0 表示错过。\n\n小猫最多能连续多少站都拿到金币？如果一次也没拿到，答案为 0。',
  hint:'经过一个空站后，下一次拿到金币时，连续站数该从几开始？',
  idea:'用两个数分别记录当前连续站数和到目前为止的最长纪录。拿到金币就把当前站数加 1，错过就清零。每站都更新最长纪录，这样最后一段也不会漏掉。',
  input:'第一行给出站数 n。第二行按经过顺序给出 n 个 0 或 1，用空格分隔。',
  output:'输出最长连续站数。',
  complexity:'时间 O(n) · 额外空间 O(1)',
  oracle:a=>Math.max(...a.join('').split('0').map(s=>s.length)),
  py:`best = streak = 0
for x in a:
    streak = streak + 1 if x else 0
    best = max(best, streak)
print(best)`,
  cpp:`int best = 0, streak = 0;
for (int x : a) {
    streak = x ? streak + 1 : 0;
    best = max(best, streak);
}
cout << best << '\\n';`,
  trace(a,k,emit){
   let x=0,b=0;
   a.forEach((v,i)=>{x=v?x+1:0;b=Math.max(b,x);
    emit(i-x+1,i,i,v?'拿到金币，连续长度增加。':'遇到空站，连续长度归零。',{当前连续:x,最长连续:b})})
  }
 },
 {
  name:'矿车冲刺',tag:'定长滑窗',arg:'k',example:[2,1,5,1,3,2],param:3,
  desc:'轨道上有 n 格，a[i] 是第 i 格的金币数，下标从 0 开始。你可以任选一个起点启动一次加速器，只收集从这里开始连续 k 格的金币，不能超出轨道。\n\n怎样选能让收到的金币最多？只需给出金币总数。',
  hint:'把起点向右挪一格，原先选中的 k 格里有几格可以继续用？',
  idea:'先把最左边 k 格的金币相加。每往右移动一格，就减去刚离开的那格，再加上刚进入的那格。把每次得到的总数与之前的最大值比较。',
  input:'第一行给出格子数 n 和覆盖长度 k。第二行按轨道顺序给出 n 个金币数，用空格分隔。',
  output:'输出连续 k 格内能收集的最多金币数。',
  complexity:'时间 O(n) · 额外空间 O(1)',
  oracle:(a,k)=>Math.max(...a.slice(k-1).map((_,i)=>a.slice(i,i+k).reduce((x,y)=>x+y,0))),
  py:`s = sum(a[:k])
best = s
for i in range(k, n):
    s += a[i] - a[i-k]
    best = max(best, s)
print(best)`,
  cpp:`long long sum = accumulate(a.begin(), a.begin()+k, 0LL);
long long best = sum;
for (int i = k; i < n; i++) {
    sum += a[i] - a[i-k];
    best = max(best, sum);
}
cout << best << '\\n';`,
  trace(a,k,emit){
   let s=0,b=0;
   a.forEach((v,i)=>{s+=v;if(i>=k)s-=a[i-k];if(i>=k-1)b=Math.max(b,s);
    emit(Math.max(0,i-k+1),i,i,i<k?'加入 '+v+'，建立第一个窗口。':'移出 '+a[i-k]+'，加入 '+v+'。',{窗口和:s,最大值:i<k-1?'—':b})})
  }
 },
 {
  name:'逆风航线',tag:'最大子段和',example:[-3,4,-1,2,-6,3,1],
  desc:'一条航线分成 n 段。每段的能量变化用 a[i] 表示，正数代表获得能量，负数代表消耗能量。\n\n任选连续的一段或多段飞行，求能量变化之和的最大值。即使每一段都消耗能量，也必须至少飞一段。',
  hint:'如果飞到上一段时累计变化是负数，继续带着这笔损失划算吗？',
  idea:'每次只比较两种飞法，从当前段重新起飞，或接在上一段的最佳连续航程后面。保留较大的变化值，再和历史最佳结果比较。初值用第一段的变化值，才能处理全为负数的情况。',
  input:'第一行给出航段数 n。第二行依次给出 n 个能量变化值，用空格分隔。',
  output:'输出最大的能量变化总和，结果可以是负数。',
  complexity:'时间 O(n) · 额外空间 O(1)',
  oracle:a=>{let b=-Infinity;for(let i=0;i<a.length;i++){let s=0;for(let j=i;j<a.length;j++)b=Math.max(b,s+=a[j])}return b},
  py:`end = best = a[0]
for i in range(1, n):
    end = max(a[i], end + a[i])
    best = max(best, end)
print(best)`,
  cpp:`long long cur = a[0], best = cur;
for (int i = 1; i < n; i++) {
    cur = max(a[i], cur + a[i]);
    best = max(best, cur);
}
cout << best << '\\n';`,
  trace(a,k,emit){
   let left=0,s=0,b=-Infinity;
   a.forEach((v,i)=>{const reset=!i||s<0;if(reset){left=i;s=0}
    s+=v;b=Math.max(s,b);emit(left,i,i,reset?'从这一格开始新航线。':'保留前面的收益，加上 '+v+'。',{以此格结尾:s,历史最优:b})})
  }
 },
 {
  name:'最短补给线',tag:'双指针',arg:'s',param:7,example:[2,3,1,2,4,3],
  desc:'路边按顺序排着 n 个仓库，每个仓库都有正整数份物资。你要选一段连续的仓库，从中取得至少 s 份物资。\n\n最少需要选几个仓库？如果全部加起来仍然不够，答案为 0。',
  hint:'物资总量足够时，能否去掉最左边的仓库，少走一站？',
  idea:'从左到右逐个加入新的仓库。总量达标就记下当前长度，再移走最左边的仓库，直到总量不足。保留所有达标长度中的最小值。',
  input:'第一行给出仓库数 n 和所需物资量 s。第二行按道路顺序给出 n 个仓库的物资量，用空格分隔。',
  output:'输出满足要求的最少仓库数。无法满足时输出 0。',
  complexity:'时间 O(n) · 额外空间 O(1)',
  oracle:(a,s)=>{let b=Infinity;for(let i=0;i<a.length;i++){let x=0;for(let j=i;j<a.length;j++)if((x+=a[j])>=s){b=Math.min(b,j-i+1);break}}return b===Infinity?0:b},
  py:`left = total = 0
ans = n + 1
for right, x in enumerate(a):
    total += x
    while total >= s:
        ans = min(ans, right-left+1)
        total -= a[left]
        left += 1
print(0 if ans > n else ans)`,
  cpp:`int left = 0, ans = n + 1;
long long total = 0;
for (int right = 0; right < n; right++) {
    total += a[right];
    while (total >= s) {
        ans = min(ans, right-left+1);
        total -= a[left++];
    }
}
cout << (ans > n ? 0 : ans) << '\\n';`,
  trace(a,s,emit){
   let l=0,x=0,b=Infinity;
   a.forEach((v,r)=>{x+=v;
    emit(l,r,r,'右端加入 '+v+'，目标为 '+s+'。',{区间和:x,最短长度:b===Infinity?'—':b});
    while(x>=s){b=Math.min(b,r-l+1);emit(l,r,l,'达标！记录长度 '+(r-l+1)+'，再从左边移除 '+a[l]+'。',{区间和:x,最短长度:b});x-=a[l++]}
   })
  }
 },
 {
  name:'跃过浮石',tag:'动态规划',example:[10,30,40,20,25],
  desc:'从第一块浮石出发，目标是最后一块。每次可以跳到下一块，也可以跳过一块落在下下块。一次跳跃消耗的能量是起跳和落脚两块石头的高度差的绝对值。\n\n求到达终点的最小总消耗。当 n == 1 时，无需跳跃，消耗为 0。',
  hint:'回看最后一次跳跃，可能从哪两块石头起跳？',
  idea:'第一块石头的消耗为 0。分别用前一块和前两块石头的最小总消耗，加上这次跳跃的高度差绝对值。只比较存在的起点，保留较小的结果。',
  input:'第一行给出浮石数 n。第二行按从起点到终点的顺序给出 n 个高度，用空格分隔。',
  output:'输出跳到最后一块浮石所需的最少能量。',
  complexity:'时间 O(n) · 额外空间 O(n)',
  oracle:a=>{const d=Array(a.length).fill(Infinity);d[0]=0;for(let i=0;i<a.length;i++)for(let j=i+1;j<=i+2&&j<a.length;j++)d[j]=Math.min(d[j],d[i]+Math.abs(a[j]-a[i]));return d.at(-1)},
  py:`dp = [0] * n
for i in range(1, n):
    dp[i] = dp[i-1] + abs(a[i]-a[i-1])
    if i >= 2:
        dp[i] = min(dp[i], dp[i-2] + abs(a[i]-a[i-2]))
print(dp[-1])`,
  cpp:`vector<long long> dp(n);
for (int i = 1; i < n; i++) {
    dp[i] = dp[i-1] + abs(a[i]-a[i-1]);
    if (i >= 2)
        dp[i] = min(dp[i], dp[i-2]+abs(a[i]-a[i-2]));
}
cout << dp.back() << '\\n';`,
  trace(a,k,emit){
   const d=[0];emit(0,0,0,'起点不需要消耗。',{当前成本:0},d);
   for(let i=1;i<a.length;i++){
    const x=d[i-1]+Math.abs(a[i]-a[i-1]),y=i>1?d[i-2]+Math.abs(a[i]-a[i-2]):Infinity;
    d[i]=Math.min(x,y);const from=i-(x<=y?1:2);
    emit(i,i,from,'从下标 '+from+' 跳到 '+i+'，最小成本为 '+d[i]+'。',{跳一步:x,跳两步:i>1?y:'—'},d)
   }
  }
 },
 {
  name:'下一座高塔',tag:'单调栈',example:[3,1,4,4,2,6,5],
  desc:'从左到右排着 n 座塔，相邻两塔相距 1 格。站在每座塔上向右看，找到第一座比它严格更高的塔，和它一样高的塔要跳过。\n\n分别求到这座更高的塔有几格远。右边没有更高的塔时，距离记为 0。',
  hint:'一座新塔出现时，它可以同时成为左边多座塔等到的第一座高塔。',
  idea:'用栈存放仍在等更高塔的下标。新塔比栈顶的塔高时，取出那个下标，用两座塔的下标差填入答案。重复到栈空或遇到不低于新塔的塔，再放入新下标。最后仍在等待的塔填 0。',
  input:'第一行给出塔的数量 n。第二行从左到右给出 n 个塔高，用空格分隔。',
  output:'按原顺序输出 n 个距离，相邻两个数用空格分隔。',
  complexity:'时间 O(n) · 额外空间 O(n)',
  oracle:a=>a.map((v,i)=>a.slice(i+1).findIndex(x=>x>v)+1).join(' '),
  py:`st = []
ans = [0] * n
for i, x in enumerate(a):
    while st and a[st[-1]] < x:
        j = st.pop()
        ans[j] = i - j
    st.append(i)
print(*ans)`,
  cpp:`vector<int> st, ans(n);
for (int i = 0; i < n; i++) {
    while (!st.empty() && a[st.back()] < a[i]) {
        int j = st.back();
        st.pop_back();
        ans[j] = i - j;
    }
    st.push_back(i);
}
for (int i = 0; i < n; i++)
    cout << ans[i] << (i+1 == n ? '\\n' : ' ');`,
  trace(a,k,emit){
   const st=[],out=Array(a.length).fill(0);
   a.forEach((v,i)=>{
    while(st.length&&a[st.at(-1)]<v){
     const j=st.pop();out[j]=i-j;
     emit(j,j,i,'弹出下标 '+j+'，第一个更高的塔在 '+i+'，距离为 '+(i-j)+'。',{栈内下标:st.join(' · ')||'空'},out)
    }
    st.push(i);emit(i,i,i,'下标 '+i+' 入栈，等待更高的塔。',{栈内下标:st.join(' · ')},out)
   })
  }
 }];
 const bounds=['a[i] ∈ {0, 1}','0 ≤ a[i] ≤ 10⁸','−10⁸ ≤ a[i] ≤ 10⁸','1 ≤ a[i] ≤ 10⁸','0 ≤ a[i] ≤ 10⁸','0 ≤ a[i] ≤ 10⁸'];
 problems.forEach((p,i)=>{
  p.level=i>>1;p.tags=['序列',p.tag];p.rating=[850,1050,1400,1525,1750,1900][i];
  p.constraints=['1 ≤ n ≤ 10⁵',bounds[i]];
  if(p.arg)p.constraints.push(p.arg==='k'?'1 ≤ k ≤ n':'1 ≤ s ≤ 10⁹')
 });
 problems.push(...Practice.problems);
 const firstNew=problems.length;
 const groups=[0,1,2].map(l=>QuestBank.filter(p=>p.level===l));
 for(let i=0;i<QuestBank.length;i++){
  const q=groups[i%3][Math.floor(i/3)];
  q.example=q.cases[0][0];
  problems.push(q)
 }
 const key=i=>problems[i]?.src??i;
 const current=new Set(problems.map((_,i)=>key(i)));
 const wins=list=>new Set(Array.isArray(list)?list.filter(k=>current.has(k)):[]);
 function program(p,lang,answer=false){
  if(p.src)return answer?p[lang]:lang==='py'?p.starter+'\n# 在这里编写算法，用 print 输出结果\n':p.starterCpp;
  if(p.topic)return Practice.program(p,lang,answer);
  const arg=p.arg;
  if(lang==='py')return `import sys
input = sys.stdin.readline

${arg?'n, '+arg+' = map(int, input().split())':'n = int(input())'}
a = list(map(int, input().split()))

${answer?p.py:'# 在这里编写算法，用 print 输出结果\n'}`;
  return `#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n${arg?', '+arg:''};
    cin >> n${arg?' >> '+arg:''};
    vector<long long> a(n);
    for (auto &x : a) cin >> x;

    ${answer?p.cpp.replaceAll('\n','\n    '):'// 在这里编写算法，用 cout 输出结果\n'}
    return 0;
}`
 }
 function sample(p,a,k){
  if(p.src)return {input:p.cases[0][0],output:p.cases[0][1]};
  if(p.topic)return Practice.sample(p,a);
  return {input:a.length+(p.arg?' '+k:'')+'\n'+a.join(' ')+'\n',output:String(p.oracle(a,k))}
 }
 function cases(id){
  const p=problems[id];
  if(p.src)return p.cases.map(([input,output])=>({input,output}));
  if(p.topic)return Practice.cases(p);
  const inputs=[sample(p,p.example,p.param)];
  for(let t=0;t<8;t++){
   const n=[1,2,5,8,10,15,27,48,120][t];
   const a=Array.from({length:n},(_,i)=>{
    const x=(i*i*17+t*i*11+t*17)%41;
    if(id===0)return t===0||t===2?1:t===3?0:Number(x%4!==0);
    if(id===2)return t===0?-5:t===2?-x-1:x-21;
    return t===0?7:t===1?3:t===2?i+1:t===3?n-i:t===4?3:x+1
   });
   const k=id===1?[1,2,1,5,9,2,8,24,120][t]:[8,6,3,15,6,50,100,78,1000000000][t];
   inputs.push(sample(p,a,k))
  }
  // A large, analytically checked case without invoking the quadratic teaching oracles.
  const n=id===5?20000:100000;
  const array=Array.from({length:n},(_,i)=>id===0?1:id===5?n-i:100000000);
  const extra=id===1?' 50000':id===3?' 1000000000':'';
  const expected=[n,5000000000000,10000000000000,10,0,'0 '.repeat(n).trimEnd()][id];
  inputs.push({input:n+extra+'\n'+array.join(' ')+'\n',output:String(expected)});
  return inputs
 }
 return {problems,program,cases,sample,key,wins,firstNew}
})();
