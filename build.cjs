// Node.js 18+. Run from any directory. Offline output needs no web server.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const get=file=>fs.readFileSync(path.join(__dirname,'game',file),'utf8');
const vm=require('node:vm');
const bank=vm.runInNewContext(get('bank.js')+'\n'+get('exams.js')+';BANK');
const tasks=vm.runInNewContext(get('practice.js')+'\n'+get('../runtime/quests.js')+'\n'+get('problems.js')+'\nChallenges');
const statement=vm.runInNewContext(get('statement.js')+'\nStatement',{marked:require('./game/marked.umd.js')});
for(const q of tasks.problems){
 assert(q.input&&q.output&&q.constraints?.length>=2,q.name+' needs input, output and constraints');
 assert(q.constraints.every(c=>c.trim()&&!/[\n\r　]/.test(c)),q.name+' needs one constraint per item');
}
const levels=[0,1,2].map(level=>tasks.problems.filter(q=>q.level===level).length);
assert.deepEqual(levels,[120,120,120]);
const fresh=tasks.problems.filter(p=>p.src);
assert.equal(new Set(fresh.map(p=>p.src)).size,294);
for(const p of fresh){
 assert(p.why&&p.idea&&p.hint&&p.demos.length===2&&p.url.startsWith('https://'),p.name);
 assert.equal(new Set(p.cases.map(([input])=>input)).size,10,p.name)
}
assert.equal(new Set(tasks.problems.map(q=>q.name)).size,tasks.problems.length);
const patterns=new Set();
for(const q of tasks.problems.filter(q=>q.topic)){
 assert(q.tags.length&&q.hint&&q.idea&&q.input&&q.output&&q.rating);
 const outputs=Array.from({length:40},(_,j)=>{
  const a=Array.from({length:j+1},(_,i)=>{
   const z=(i*i+4519*i+119*j)%31;
   return q.topic.kind==='树'?(i?z%i:0):q.topic.kind==='字符串'?'abcde'[z%5]:z%8+1
  });
  const v=q.topic.solve(a);
  assert(v.length===a.length&&v.every(Number.isSafeInteger),q.name);
  return q.goal.solve(v)
 }).join('#');
 assert(!patterns.has(outputs),'Repeated outputs on 40 inputs: '+q.name);
 patterns.add(outputs)
}
console.log('ACM',levels);
const sheets=tasks.problems.map((q,i)=>{
 const num=i<6?'ABCDEF'[i]:String(i+1).padStart(3,'0');
 const info=[['入门','进阶','挑战'][q.level]+' '+q.rating,...q.tags].join(' · ');
 const md=statement.markdown(q,tasks.sample(q,q.example,q.param));
 assert(!md.includes('undefined'),q.name+' missing example explanation');
 return ['## '+num+'. '+q.name,info,...(q.src?['题型参考　['+q.platform+' · '+q.src+']('+q.url+')（本站改编）']:[]),md,'### 提示',q.hint].join('\n\n')
});
fs.writeFileSync(path.join(__dirname,'acm-problems.md'),'# ACM 编程挑战\n\n'+sheets.join('\n\n---\n\n')+'\n');
const ids=new Set();
for(const [name,list] of Object.entries(bank)){
 // Allow a full timed quiz, a full sprint + three retries and one swap, in either order.
 if(name!=='编程')for(const [level,min] of [18,25,32].entries()){
   assert(list.filter(q=>q[8]===level).length>=min,name+' needs '+min+' cards for level '+level)
 }
 assert.equal(new Set(list.map(q=>q[1])).size,list.length);
 for(const q of list){
   if(q.length===12){
     assert(q[9].includes('年')&&[0,1,2,3].includes(q[10]));
     assert(q[11]&&!ids.has(q[11]),q[11]);ids.add(q[11])
   }else assert.equal(q.length,name==='编程'?11:9,q[1]);assert(q.slice(0,8).every(x=>x.trim()),q[1]);
   assert([0,1,2].includes(q[8]),q[1]);assert.notEqual(q[6],q[7]);
   assert.equal(new Set(q.slice(2,6)).size,4,q[1]);
 }
 console.log(name,list.length,[0,1,2].map(i=>list.filter(q=>q[8]===i).length));
}
assert(ids.size>=500);console.log('历年题',ids.size);
const html=get('index.html').replace('<link rel="stylesheet" href="acm.css">','').replace('../runtime/','runtime/').replace('<link rel="stylesheet" href="style.css">',()=>'<style>\n'+get('style.css')+'\n'+get('acm.css')+'\n</style>')
 .replace('<link rel="stylesheet" href="practice.css">',()=>'<style>\n'+get('practice.css')+'\n</style>')
 .replace(/<script src="([^"]+)"><\/script>/g,(_,name)=>{
  if(name==='../runtime/quests.js')return '<script src="runtime/quests.js"></script>';
  const license=name==='marked.umd.js'?'/*!\n'+get('marked-LICENSE.md')+'\n*/\n':'';
  return '<script>\n'+license+get(name)+'\n</script>'
 });
assert(Buffer.byteLength(html)<1000000);
fs.writeFileSync(path.join(__dirname,'index.html'),html);
console.log('index.html',Buffer.byteLength(html),'bytes');
