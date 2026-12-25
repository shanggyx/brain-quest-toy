// Each challenge has a complete stdin/stdout solution, an independent test oracle,
// and a trace for the interactive explanation.
const Challenges=(()=>{
 const problems=[
 {
  name:'连胜补给站',tag:'连续计数',example:[1,1,0,1,1,1,0,1],
  desc:'小猫经过 n 个补给站。1 表示拿到金币，0 表示错过。求连续拿到金币的最长长度。如果没有拿到，输出 0。',
  hint:'遇到 0 时，跨过它的连续段不可能有效。',
  idea:'从左到右扫描。遇到 1，把当前连续长度加一。遇到 0 就清零。每次都更新历史最大值，避免漏掉末尾的一段。',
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
  desc:'矿车沿轨道经过 n 个格子，第 i 格可收集 aᵢ 枚金币。加速器只能使用一次，连续覆盖恰好 k 格。求最多能收集多少枚金币。',
  hint:'窗口右移一格时，只有两个位置发生变化。',
  idea:'先计算最左边 k 格的总和。之后每次减掉移出去的元素，再加上新进入的元素。每个窗口只需常数次运算。',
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
  desc:'飞艇沿途会获得或损失能量。请在 n 段航线中选择一段非空连续区间，让总能量变化最大。即使全是负值，也必须选至少一段。',
  hint:'如果之前的累加值为负，保留它会让后面的区间变差。',
  idea:'只考虑以当前位置结尾的最优值。比较从当前格重新起飞和延续上一段，留下更大的结果。同时维护所有结尾的最大值。',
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
  desc:'沿路每个仓库有正整数份物资。找到总量至少为 s 的最短连续区间，输出其长度。没有这样的区间就输出 0。',
  hint:'所有数量都为正。总量达标时，可以尝试移动左端点。',
  idea:'右端逐格加入物资。一旦达标，先记录长度，再连续移走最左边的仓库，直到总量不足。两个端点都只向右移动。',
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
  desc:'从第一块浮石出发，每次可以向前跳 1 或 2 块。每次消耗等于起点与落点的高度差绝对值。求到达最后一块石头的最小总消耗。仅有一块时输出 0。',
  hint:'到达第 i 块时，最后一步只可能来自前一块或前两块。',
  idea:'令 dp[i] 表示到达下标 i 的最小总消耗。起点为 0，之后比较两种合法前驱的已知成本加跳跃成本。下方第二排是已求出的 dp 值。',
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
  desc:'给出从左到右 n 座塔的高度。对每座塔，输出向右遇到的第一座严格更高的塔距离它几格。若不存在，输出 0。相同高度不算更高。',
  hint:'把暂时没有答案的位置存起来，新塔可以同时解决多个位置。',
  idea:'栈里存还在等待的下标，塔高从栈底到栈顶单调不增。新塔更高就弹出栈顶，用下标差填入答案。每个下标至多入栈、出栈一次。',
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
  p.input='第一行输入'+(p.arg?'两个整数 n 和 '+p.arg:'一个整数 n')+'。第二行输入 n 个整数，以空格分隔。';
  p.output=i===5?'按从左到右的顺序输出 n 个距离，以空格分隔。':'输出一个整数。';
  p.constraints=['1 ≤ n ≤ 10⁵',bounds[i]];
  if(p.arg)p.constraints.push(p.arg==='k'?'1 ≤ k ≤ n':'1 ≤ s ≤ 10⁹')
 });
 problems.push(...Practice.problems);
 function program(p,lang,answer=false){
  if(p.topic)return Practice.program(p,lang,answer);
  const arg=p.arg;
  if(lang==='py')return `import sys
input = sys.stdin.readline

${arg?'n, '+arg+' = map(int, input().split())':'n = int(input())'}
a = list(map(int, input().split()))

${answer?p.py:'# 在这里编写算法，用 print 输出结果\n'}`;
  return `#include <iostream>
#include <vector>
#include <algorithm>
#include <numeric>
#include <ranges>
#include <cstdlib>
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
  if(p.topic)return Practice.sample(p,a);
  return {input:a.length+(p.arg?' '+k:'')+'\n'+a.join(' ')+'\n',output:String(p.oracle(a,k))}
 }
 function cases(id){
  const p=problems[id];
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
 return {problems,program,cases,sample}
})();
