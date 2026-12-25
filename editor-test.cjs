const pw=require(process.env.PW_MODULE||'playwright'),assert=require('node:assert/strict');
const url=require('node:url').pathToFileURL(require('node:path').resolve('index.html')).href;
(async()=>{
 const b=await pw.chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
  const p=await b.newPage({viewport:{width:1366,height:820}});
  const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  p.setDefaultTimeout(5000);
  await p.goto(url);await p.click('[data-act=acm]');await p.click('[data-oj=open-1]');
  const src=p.locator('#src'),press=k=>p.keyboard.press(k),type=k=>p.keyboard.type(k);
  async function set(data){
   const a=data.indexOf('|'),b=data.lastIndexOf('|');
   assert(a>=0);
   await src.fill(data.replaceAll('|',''));
   await src.evaluate((t,[a,b])=>{t.focus();t.setSelectionRange(a,b)},[a,b>a?b-1:a])
  }
  async function check(data){
   const [s,a,b]=await src.evaluate(t=>[t.value,t.selectionStart,t.selectionEnd]);
   assert.equal(s.slice(0,a)+'|'+s.slice(a,b)+(b>a?'|':'')+s.slice(b),data);
   assert.equal(await p.locator('#paint').textContent(),s+'\n')
  }
  const unmatched=()=>p.locator('#paint .unpaired').count();
  for(const lang of ['py','cpp']){
   await p.click('[data-oj='+lang+']');
   await set('        one|');await press('Enter');await check('        one\n        |');
   await set('|\n        two');await press('Enter');await check('\n        |\n        two');
   await set('    x|\n        two');await press('Enter');await check('    x\n    |\n        two');
   await set('\t\tone|');await press('Enter');await check('\t\tone\n\t\t|');
   await set('        one|');await press('Shift+Home');await check('        |one|');await press('Shift+Home');await check('        |one|');
   await press('ArrowLeft');await press('Home');await check('        |one');
   await set('    |one\ntwo|');await press('Tab');await check('        |one\n    two|');
   await press('Shift+Tab');await check('    |one\ntwo|');
   await set('x|');await type('({[');await check('x({[|]})');await type(']})');await check('x({[]})|');
   await set('f(|)');await type('(');await check('f((|))');
   await set('f(g(|x))');await press('Backspace');assert.equal(await unmatched(),1);
   await type('(');await check('f(g(|x))');assert.equal(await unmatched(),0);
   await set('f(g(x|))');await press('Delete');assert.equal(await unmatched(),1);
   await type(')');await check('f(g(x)|)');assert.equal(await unmatched(),0);
   await set('        {\n            value\n|');await type('}');await check('        {\n            value\n        }|');
   await set('|\n            value\n        }');await type('{');await check('        {|\n            value\n        }');
   await set('        |');await type('{');await press('Enter');await check('        {\n            |\n        }');
   await set('x = "|abc"');await type('(');await check('x = "(|abc"');
   await set('x = |abc|');await type('[');await check('x = [|abc|]');
   await set('x|');await type('(');await press('Control+z');await check('x|');
   console.log(lang,'indent, selection, auto-pairs, repair and undo OK')
  }
  await p.click('[data-oj=py]');
  await set('    if ok:  # (|');await press('Enter');await check('    if ok:  # (\n        |');
  await set('""" [( \n { """\n# }\nx = ")"|');assert.equal(await p.locator('#paint .bracket').count(),0);
  await p.click('[data-oj=cpp]');
  await set('/* [ ( \n } */ auto s = R"tag({)tag"; // [|');assert.equal(await p.locator('#paint .bracket').count(),0);
  await set('#include <iostream>\n#include <vector>\nusing namespace std;\n\nint main() {\n    int n;\n    cin >> n;\n    vector<int> a(n);\n    for (int i = 0; i < n; ++i) {\n        cin >> a[i];\n        if (a[i] > 0) {\n            cout << a[i] << " ";\n        }\n    }\n    return 0;\n}|\n');
  const hover=async loc=>{
   const r=await loc.boundingBox();await p.mouse.move(r.x+r.width/2,r.y+r.height/2);
   return p.locator('.pair-tip').innerText()
  };
  await src.evaluate(t=>{t.scrollTop=0});
  await p.waitForTimeout(100);
  const target=p.locator('#paint .level-2').filter({hasText:'{'}).first();
  const hint=await hover(target);console.log(hint);
  assert(hint.includes('第 3 层')&&hint.includes('第 13 行')&&hint.includes('Tab 2'));
  assert.equal(await p.locator('#paint .matched').allTextContents().then(a=>a.join('')),'{}');
  assert.equal(await p.evaluate(()=>new Set([...document.querySelectorAll('#paint .bracket')].map(n=>getComputedStyle(n).color)).size),4);
  await p.locator('.editor').screenshot({path:'preview/editor.png'});
  await set('\t\t函数("文字", ['+'1,2])|');
  assert((await hover(p.locator('#paint .bracket').last())).includes('Tab 2'));
  await set('    x(\n|');assert((await hover(p.locator('#paint .bracket'))).includes('缺少右括号'));
  await set('int i;\n'.repeat(38)+' '.repeat(120)+'f(42)|');
  await src.evaluate(t=>{t.scrollTop=t.scrollHeight;t.scrollLeft=t.scrollWidth});
  await p.waitForTimeout(100);
  const scroll=await p.evaluate(()=>['src','paint','nums'].map(id=>{
   const e=document.getElementById(id);return [e.scrollLeft,e.scrollTop]
  }));
  assert(scroll[0][0]>0&&scroll[0][1]>0);
  assert.deepEqual(scroll[0],scroll[1]);assert.equal(scroll[0][1],scroll[2][1]);
  assert((await hover(p.locator('#paint .bracket').last())).includes('第 39 行'));
  await set('    if (ok) {\n        for (;;) {\n            x();\n        |}\n    }');
  await press('Delete');await press('Shift+Tab');await type('}');
  await check('    if (ok) {\n        for (;;) {\n            x();\n        }|\n    }');
  assert.equal(await unmatched(),0);
  assert.deepEqual(errors,[]);console.log('highlight, comments and hover OK')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
