const pw=require(process.env.PW_MODULE);
(async()=>{
const b=await pw.chromium.launch({executablePath:process.env.CHROMIUM_PATH});
try{
const p=await b.newPage();p.on('pageerror',e=>console.log(e.message.slice(0,500)));p.on('console',e=>console.log(e.text().slice(0,450)));await p.goto(require('url').pathToFileURL(require('path').resolve('index.html')).href);
for(let [l,s] of [['py','print(int(input())+2)'],['cpp','#include <iostream>\nusing namespace std; int main(){int x;cin>>x;cout<<x+3<<endl;}'],['cpp','#include <bits/stdc++.h>\nint main(){int x; std::cin>>x; std::cout<<x+5;}']]){
console.time(l);console.log(await p.evaluate(([l,s])=>Judge.run(l,s,['8\n','10\n'],console.log),[l,s]));console.timeEnd(l)
}
}finally{await b.close()}
})()
