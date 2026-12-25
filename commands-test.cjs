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
  const copy=()=>press('Control+c'),paste=()=>press('Control+v'),add=()=>press('Control+d');
  const extra=()=>p.locator('.extra-selection').count();
  assert.equal(await p.innerText('[data-oj=cpp]'),'C++');
  for(const lang of ['py','cpp']){
   await p.click('[data-oj='+lang+']');
   await set('        |abc');await press('Backspace');await check('    |abc');await press('Backspace');await check('|abc');
   await set('      |abc');await press('Backspace');await check('     |abc');
   await set('\t    |abc');await press('Backspace');await check('\t|abc');
   await set('    |    abc');await press('Delete');await check('    |abc');
   await set('word    |abc');await press('Backspace');await check('word   |abc');
   await set('zero\n    o|ne\ntwo');await press('Alt+ArrowDown');await check('zero\ntwo\n    o|ne');
   await press('Alt+ArrowDown');await check('zero\ntwo\n    o|ne');
   await press('Control+Shift+ArrowUp');await check('zero\n    o|ne\ntwo');
   await set('first\n   o|ne\n    tw|o\nthree');await press('Control+Shift+ArrowDown');await check('first\nthree\n   o|ne\n    tw|o');
   await press('Alt+ArrowUp');await check('first\n   o|ne\n    tw|o\nthree');
   await set('|one\ntwo\n|three\nfour');await press('Alt+ArrowDown');await check('three\n|one\ntwo\n|four');
   await set('a\n|\nb');await press('Alt+ArrowDown');await check('a\nb\n|');
   await set('foo|\n');await press('Alt+ArrowDown');await check('\nfoo|');
   console.log(lang,'indent deletion and moving OK');
   await set('    a|bc\nlast');await copy();await paste();await check('    abc\n    a|bc\nlast');
   await paste();await check('    abc\n    abc\n    a|bc\nlast');
   await set('first\n    a|bc');await copy();await paste();await check('first\n    abc\n    a|bc');
   await set('a\n|\nb');await copy();await paste();await check('a\n\n|\nb');
   await set('x = |abc|');await copy();await press('ArrowRight');await paste();await check('x = abcabc|');
   console.log(lang,'line and selection copy OK');
   const comment=lang==='py'?'# ':'// ';
   await set('    va|lue = 1');await press('Control+/');await check('    '+comment+'va|lue = 1');
   await press('Control+/');await check('    va|lue = 1');
   await set('|alpha\n    beta\n\n\tgamma\n|last');
   await press('Control+/');await check('|'+comment+'alpha\n    '+comment+'beta\n\n\t'+comment+'gamma\n|last');
   await press('Control+/');await check('|alpha\n    beta\n\n\tgamma\n|last');
   await set('    |alpha\n    '+comment+'beta|');await press('Control+/');await press('Control+/');
   await check('    |alpha\n    '+comment+'beta|');
   await set('  |');await press('Control+/');await check('  '+comment+'|');
   await press('Control+/');await check('  |');
   await set('one\n    tw|o\nthree');await press('Control+x');await check('one\nthree|');
   await paste();assert.equal(await src.inputValue(),'one\n    two\nthree');
   await set('    o|ne\ntwo');await press('Control+x');await check('two|');await paste();assert.equal(await src.inputValue(),'    one\ntwo');
   await set('one\ntw|o');await press('Control+x');await check('one|');await paste();await check('one\ntwo|');
   await set('on|ly');await press('Control+x');await check('|');await paste();await check('only|');
   for(const data of ['one|\n','\n|two','|\n']){
    await set(data);await press('Control+x');await check('|');await paste();
    assert.equal(await src.inputValue(),data.replace('|',''))
   }
   await set('one\n|\ntwo');await press('Control+x');await check('one\n|two');await paste();await check('one\n|\ntwo');
   await set('one |two| three');await press('Control+x');await check('one | three');await paste();await check('one two| three');
   await set('    a|bc');await press('Alt+Shift+ArrowUp');await check('    a|bc\n    abc');
   await press('Control+z');assert.equal(await src.inputValue(),'    abc');
   await set('    a|bc\nlast');await press('Alt+Shift+ArrowDown');await check('    abc\n    a|bc\nlast');
   await set('one\n  ab|c\n  d|ef\nfour');await press('Alt+Shift+ArrowUp');await check('one\n  ab|c\n  d|ef\n  abc\n  def\nfour');
   await set('|one\ntwo\n|three');await press('Alt+Shift+ArrowDown');await check('one\ntwo\n|one\ntwo\n|three');
   await set('    ab|c\ndef');await press('Control+Enter');await check('    abc\n    |\ndef');
   await set('    if |ok'+(lang==='py'?':':' {'));await press('Control+Enter');await check('    if ok'+(lang==='py'?':':' {')+'\n        |');
   console.log(lang,'comments, cutting, duplicating and adding lines OK');
   await set('i|d = id2 + id\nprint(id)');await add();await check('|id| = id2 + id\nprint(id)');
   await add();await check('id = id2 + |id|\nprint(id)');assert.equal(await extra(),1);
   await add();await check('id = id2 + id\nprint(|id|)');assert.equal(await extra(),2);
   await add();assert.equal(await extra(),2);await type('value');await check('value = id2 + value\nprint(value|)');
   assert.equal(await p.locator('.extra-caret').count(),2);
   await press('Backspace');await check('valu = id2 + valu\nprint(valu|)');
   await press('Escape');await type('e');await check('valu = id2 + valu\nprint(value|)');
   await set('a b a| b');await add();await add();await check('|a| b a b');await type('x');await check('x| b x b');
   await press('Control+z');assert.equal(await src.inputValue(),'a b a b');
   await set('|abc|');await copy();
   await set('xx|foo| foo_x');await add();await paste();await check('xxabc abc|_x');
   await set('|aa bb aa');await add();await add();await press('Delete');await check(' bb |');
   await type('q');await check('q bb q|');
   await set('total| = total + total');await add();await add();await press('ArrowRight');await type('_1');await check('total_1 = total_1| + total');
   await set('n|ame = name + name');await add();await add();await press('Escape');await check('name = name| + name');
   await set('计|数 = 计数 + 1');await add();await add();await type('cnt');await check('cnt = cnt| + 1');
   console.log(lang,'multi edit OK')
  }
  await set('#include <iostream>\nusing namespace std;\n\nint main() {\n    int n;\n    cin >> n;\n    int to|tal = 0;\n    for (int i = 1; i <= n; ++i) {\n        total += i;\n    }\n    cout << total << "\\n";\n    return 0;\n}');
  await add();await add();await add();
  await p.locator('.editor').screenshot({path:'preview/multi.png'});
  await p.click('[data-oj=reference]');assert.equal(await p.innerText('.reference-tools .selected'),'C++');
  assert.equal(await extra(),0);
  for(const w of [1366,320]){
   await p.setViewportSize({width:w,height:760});
   await p.click('.fine [popovertarget=editor-keys]');
   assert(await p.isVisible('#editor-keys'));
   assert(await p.locator('#editor-keys').evaluate(el=>el.scrollWidth<=el.clientWidth));
   await press('Escape');assert(await p.isHidden('#editor-keys'))
  }
  await p.setViewportSize({width:1366,height:820});
  await set('ta|rget\n'+'    pass\n'.repeat(55)+'target');
  await add();await add();await p.waitForTimeout(120);
  assert(await src.evaluate(t=>t.scrollTop>0));
  await type('new');await check('new\n'+'    pass\n'.repeat(55)+'new|');
  await press('Escape');
  await set('   |first\n   second| \nthird');
  await src.evaluate(t=>t.setSelectionRange(t.selectionStart,t.selectionEnd,'backward'));
  await press('Alt+ArrowDown');await check('third\n   |first\n   second| ');
  assert.equal(await src.evaluate(t=>t.selectionDirection),'backward');
  assert.deepEqual(errors,[]);console.log('help, scrolling and backward selection OK')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
