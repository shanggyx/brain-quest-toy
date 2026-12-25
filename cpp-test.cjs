const pw=require(process.env.PW_MODULE||'playwright'),assert=require('node:assert/strict');
const source=String.raw`#include <bits/stdc++.h>
using namespace std;
int main() {
    int n;
    std::cin >> n;
    std::vector<int> a(n);
    for (int i = 0; i < n; ++i) {
        std::cin >> a[i];
        a[i] = (a[i] + i) / (i + 1);
    }
    int ans = 0;
    for (int suf = 0; int x: a | views::reverse) {
        ans = std::max(ans, suf - x);
        suf = std::max(suf, x);
    }
    std::cout << ans << '\n';
}`;
(async()=>{
 const b=await pw.chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
  const p=await b.newPage();
  await p.goto(require('node:url').pathToFileURL(require('node:path').resolve(__dirname,'index.html')).href);
  // Recreate the reported challenge using the normal editor and submit button.
  await p.evaluate(()=>{
   CodeStage.choose=()=>150;
   route=[3];refreshPlan()
  });
  await p.click('[data-act=start]');
  await p.click('[data-oj=cpp]');
  await p.fill('#src',source);
  await p.click('[data-oj=submit]');
  await p.waitForFunction(()=>document.querySelector('[data-oj=advance]')||document.querySelector('.editor').getAttribute('aria-busy')==='false',null,{timeout:95000});
  assert.match(await p.textContent('#result-label'),/^AC$/,await p.textContent('#result'));
  await p.screenshot({path:'preview/cpp-ranges.png'});
  console.log('151: views::reverse 10/10');
  const feature=await p.evaluate(src=>Judge.run('cpp',src,['']),String.raw`#include <ranges>
#include <iostream>
#include <vector>
#include <algorithm>
#include <bit>
#include <concepts>
#include <span>
#include <utility>
static_assert(__cplusplus >= 202302L);
template<std::integral T> constexpr T triple(T x) { return 3*x; }
int main() {
    std::vector<int> v{2,1,3};
    std::ranges::sort(v);
    for (auto x : std::span(v) | std::views::reverse | std::views::transform(triple<int>)) std::cout << x;
    std::cout << std::popcount(15u) << std::byteswap((unsigned short) 1);
}`);
  assert.deepEqual(feature,{outputs:['9634256']});
  console.log('C++20 ranges/concepts/span/bit and C++23 byteswap OK');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
