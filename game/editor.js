// One lexical pass supplies syntax highlighting, pair repair, and cursor hints.
const CodeEditor=(()=>{
 const pairs={'(':')','[':']','{':'}'},right=Object.values(pairs);
 const unit='    ';
 const lineStart=(s,i)=>i?s.lastIndexOf('\n',i-1)+1:0;
 const lineEnd=(s,i)=>{const j=s.indexOf('\n',i);return j<0?s.length:j};
 const indent=s=>s.match(/^[ \t]*/)[0];
 const width=s=>{let n=0;for(const c of s)n+=c==='\t'?4-n%4:1;return n};
 const tabFor=prefix=>prefix.includes('\t')?'\t':unit;
 const syntax={
  cpp:/\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$)|#include[^\n]*|R"([^\s()\\]{0,16})\([\s\S]*?(?:\)\1"|$)|"(?:\\[\s\S]|[^"\\\n])*"?|'(?:\\[\s\S]|[^'\\\n])*'?|\b(?:using|namespace|auto|int|long|double|const|for|while|if|else|return|bool|void|false|true|break|continue|class|struct|static|char|unsigned|vector|string|size_t|concept|requires|constexpr|consteval|constinit|co_await|co_return|co_yield|decltype|template|typename|static_assert)\b|\b\d+\w*\b|\b\w+(?=\s*\()|[()[\]{}]/g,
  py:/#[^\n]*|"""(?:\\[\s\S]|(?!""")[^\\])*(?:"""|$)|'''(?:\\[\s\S]|(?!''')[^\\])*(?:'''|$)|"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?|\b(?:import|as|from|def|class|for|in|while|if|elif|else|return|not|and|or|True|False|None|break|continue|pass|with|try|except|lambda|yield)\b|\b\d+\b|\b\w+(?=\s*\()|[()[\]{}]/g
 };
 function parse(s,lang){
  const tokens=[],brackets=new Map(),stack=[],literals=[];
  let count=0;
  for(const m of s.matchAll(syntax[lang])){
   const c=m[0],pos=m.index,token={pos,c,end:pos+c.length};
   tokens.push(token);
   if(Object.hasOwn(pairs,c)||right.includes(c)){
    brackets.set(pos,token);
    if(pairs[c]){
     token.depth=stack.push(token);
    }else{
     const open=stack.at(-1);
     if(open&&pairs[open.c]===c){
      token.depth=open.depth;token.mate=open.pos;open.mate=pos;
      stack.pop();count++;
     }
    }
   }else{
    token.kind=c[0]==='/'||lang==='py'&&c[0]==='#'?'comment':
     /^["'#]|^R"/.test(c)?'str':/^\d/.test(c)?'digit':s[token.end]==='('?'fun':'kw';
    if(token.kind==='comment'||token.kind==='str'){
     const quote=c.startsWith('"""')||c.startsWith("'''")?c.slice(0,3):c[0];
     token.unfinished=token.kind==='comment'?!c.startsWith('/*')||!c.endsWith('*/'):
      c.startsWith('R"')?!c.endsWith(')'+m[1]+'"'):
      c[0]==='#'||c.length<2*quote.length||!c.endsWith(quote)||/(?:^|[^\\])(?:\\\\)*\\["']$/.test(c);
     literals.push(token)
    }
   }
  }
  const literalAt=i=>literals.find(t=>i>t.pos&&(i<t.end||i===t.end&&t.unfinished));
  return {tokens,brackets,count,literalAt}
 }
 function highlight(s,lang,model=parse(s,lang)){
  let out='',last=0;
  for(const t of model.tokens){
   out+=escapeHTML(s.slice(last,t.pos));
   if(t.kind)out+='<span class="'+t.kind+'">'+escapeHTML(t.c)+'</span>';
   else{
    const style=t.mate==null?'unpaired':'level-'+((t.depth-1)%6);
    out+='<span class="bracket '+style+'" data-pos="'+t.pos+'" data-depth="'+(t.depth||0)+'">'+t.c+'</span>'
   }
   last=t.end
  }
  return out+escapeHTML(s.slice(last))+'\n'
 }
 function attach(t,paint,language){
  let model,active,hover;
  const tip=document.createElement('div');
  tip.className='pair-tip';tip.hidden=true;
  t.parentElement.append(tip);
  function mark(token){
   if(token===active)return;
   for(const item of [active,token]){
    if(!item)continue;
    item.node.classList.toggle('matched',item===token);
    model.brackets.get(item.mate)?.node.classList.toggle('matched',item===token)
   }
   active=token
  }
  function caret(){
   if(hover)return;
   const i=t.selectionStart;
   mark(document.activeElement===t&&i===t.selectionEnd?
    model.brackets.get(i)??model.brackets.get(i-1):undefined)
  }
  function hide(){
   tip.hidden=true;hover=null;caret()
  }
  function render(){
   dismiss();commands.reset();
   model=parse(t.value,language());
   paint.innerHTML=highlight(t.value,language(),model);
   for(const node of paint.querySelectorAll('.bracket'))model.brackets.get(+node.dataset.pos).node=node;
   active=null;hide()
  }
  // Hit-test the actual glyph underneath the textarea, including scrolled tabs and CJK text.
  t.addEventListener('mousemove',e=>{
   if(e.buttons)return hide();
   const node=document.elementsFromPoint(e.clientX,e.clientY).find(n=>n.parentElement===paint&&n.classList.contains('bracket'));
   if(!node)return hide();
   const token=model.brackets.get(+node.dataset.pos);
   if(hover===token)return;
   hover=token;mark(token);
   if(token.mate==null)tip.textContent='未匹配 · 缺少'+(pairs[token.c]?'右':'左')+'括号';
   else{
    const i=token.mate,s=t.value;
    const cols=width(indent(s.slice(lineStart(s,i),i)));
    const level=cols%4?cols+' 空格':'Tab '+cols/4;
    tip.textContent='第 '+token.depth+' 层 · 配对在第 '+s.slice(0,i).split('\n').length+' 行 · '+level
   }
   const box=t.getBoundingClientRect(),r=node.getBoundingClientRect();
   tip.hidden=false;
   const x=r.right-box.left+14;
   if(!t.value.slice(token.end,lineEnd(t.value,token.end)).trim()&&x+tip.offsetWidth<t.clientWidth){
    tip.style.left=x+'px';
    tip.style.top=Math.max(0,Math.min(t.clientHeight-tip.offsetHeight,(r.top+r.bottom-tip.offsetHeight)/2-box.top))+'px';
    return
   }
   tip.style.left=Math.max(0,Math.min(r.left-box.left-8,t.clientWidth-tip.offsetWidth-2))+'px';
   const top=r.top-box.top-tip.offsetHeight-6;
   tip.style.top=(top>=0?top:r.bottom-box.top+5)+'px'
  });
  for(const event of ['mouseleave','scroll','mousedown','blur'])t.addEventListener(event,hide);
  for(const event of ['keyup','click','focus','selectionchange'])t.addEventListener(event,caret);

  // Keep each assisted edit in the native textarea undo history.
  function edit(a,b,text,start=a+text.length,end=start,direction='forward'){
   if(t.value.length-(b-a)+text.length>t.maxLength)return;
   t.setSelectionRange(a,b);
   if(!document.execCommand(text?'insertText':'delete',false,text)){
    t.setRangeText(text,a,b,'end');
    t.dispatchEvent(new Event('input',{bubbles:true}))
   }
   t.setSelectionRange(start,end,direction);hide()
  }
  function home(extend){
   const back=t.selectionDirection==='backward';
   const focus=back?t.selectionStart:t.selectionEnd,anchor=back?t.selectionEnd:t.selectionStart;
   const s=t.value,i=lineStart(s,focus),first=i+indent(s.slice(i,lineEnd(s,focus))).length;
   if(!extend)t.setSelectionRange(first,first);
   else t.setSelectionRange(Math.min(anchor,first),Math.max(anchor,first),first<anchor?'backward':'forward');
   hide()
  }
  function enter(){
   const s=t.value,a=t.selectionStart,b=t.selectionEnd;
   const i=lineStart(s,a),j=lineEnd(s,b),left=s.slice(i,a),tail=s.slice(b,j);
   const previous=s.slice(0,i).trimEnd(),next=s.slice(j+1).match(/^(?:[ \t]*\n)*([ \t]*)\S/);
   let base=indent(left),end=b+indent(tail).length;
   const comment=model.literalAt(a);
   const code=(comment?.kind==='comment'?s.slice(i,comment.pos):left).trimEnd();
   const last=i+code.length-1,open=model.brackets.get(last);
   const block=pairs[open?.c]||language()==='py'&&code.endsWith(':')&&!model.literalAt(last);
   if(!left.trim()){
    // A blank line takes its context from the code below, then the previous line.
    if(tail.trim())base+=indent(tail);
    else if(!base){
     if(next)base=next[1];
     else if(previous){
      const row=previous.slice(lineStart(previous,previous.length));
      base=indent(row);
      if(pairs[model.brackets.get(previous.length-1)?.c]||language()==='py'&&row.endsWith(':'))base+=tabFor(base)
     }
    }
   }
   let inner=block?base+tabFor(base):base;
   if(block&&!tail.trim()&&next&&width(next[1])>width(base))inner=next[1];
   const split=block&&open?.mate===end&&tail.trim();
   const text='\n'+inner;
   edit(a,end,text+(split?'\n'+base:''),a+text.length)
  }
  function tab(outdent){
   const s=t.value,a=t.selectionStart,b=t.selectionEnd,i=lineStart(s,a);
   if(!outdent&&!s.slice(a,b).includes('\n')){
    const prefix=s.slice(i,a);
    edit(a,b,indent(prefix).includes('\t')?'\t':unit.slice(width(prefix)%4));return
   }
   const end=b>a&&s[b-1]==='\n'?b-1:lineEnd(s,b);
   const rows=s.slice(i,end).split('\n'),dir=t.selectionDirection;
   let first=0,delta=0;
   const text=rows.map((row,k)=>{
    const value=outdent?row.replace(/^(?:\t| {1,4})/,''):tabFor(indent(row))+row;
    if(!k)first=value.length-row.length;
    delta+=value.length-row.length;
    return value
   }).join('\n');
   if(text===s.slice(i,end))return;
   const start=Math.max(i,a+first);
   edit(i,end,text,start,a===b?start:Math.max(start,b+delta),dir)
  }
  function bracket(c){
   const s=t.value,a=t.selectionStart,b=t.selectionEnd;
   if(model.literalAt(a))return false;
   if(a!==b){
    if(!pairs[c])return false;
    edit(a,b,c+s.slice(a,b)+pairs[c],a+1,b+1,t.selectionDirection);
    return true
   }
   // An extra pair in a trial parse means the new key repairs an orphan.
   // This distinguishes f(g|x)) from f(|) even with identical nested delimiters.
   const trial=parse(s.slice(0,a)+c+s.slice(a),language());
   const mate=trial.brackets.get(a)?.mate,repair=mate!=null&&trial.count>model.count;
   if(pairs[c]&&!repair){
    edit(a,a,c+pairs[c],a+1);return true
   }
   const skip=!pairs[c]&&!repair&&s[a]===c;
   const target=skip?model.brackets.get(a)?.mate:mate;
   const i=lineStart(s,a),prefix=s.slice(i,a);
   if(target!=null&&!prefix.trim()){
    const pos=target>a&&!skip?target-1:target;
    if(lineStart(s,pos)!==i){
     const aligned=indent(s.slice(lineStart(s,pos),pos));
     if(aligned!==prefix){edit(i,a+Number(skip),aligned+c);return true}
    }
   }
   if(skip){t.setSelectionRange(a+1,a+1);hide();return true}
   if(repair){edit(a,a,c);return true}
   return false
  }
  const snippets={
   py:{'for':'for i in range(|):\n    ','forin':'for x in |:\n    ','while':'while |:\n    ','if':'if |:\n    ','def':'def |():\n    ','print':'print(|)','input':'input()|','range':'range(|)','enumerate':'enumerate(|)','append':'append(|)','len':'len(|)','sort':'sort()|','readints':'list(map(int, input().split()))|','import':'import |','return':'return |'},
   cpp:{'for':'for (int i = 0; i < |; ++i) {\n    \n}','forauto':'for (auto x : |) {\n    \n}','while':'while (|) {\n    \n}','if':'if (|) {\n    \n}','vector':'vector<|>','cout':"cout << | << '\\n';",'cin':'cin >> |;','push_back':'push_back(|)','emplace_back':'emplace_back(|)','size':'size()|','sort':'sort(|);','lower_bound':'lower_bound(|)','upper_bound':'upper_bound(|)','return':'return |;','unordered_map':'unordered_map<|>','pair':'pair<|>','include':'include <|>'}
  };
  const words={
   py:'False None True and as assert break class continue elif else except finally from global in is lambda nonlocal not or pass raise try with yield abs all any bool chr dict divmod filter float int list map max min next ord pow reversed round set sorted str sum tuple zip bisect_left bisect_right Counter defaultdict deque join split strip extend remove items values keys',
   cpp:'auto bool break case char class const continue default double else false float int long namespace new nullptr private public static string struct switch template true typedef using void unsigned max min accumulate reverse swap fill find count queue priority_queue stack deque set map unordered_set tuple begin end empty front back erase insert pop_back resize reserve substr length gcd concept requires constexpr consteval constinit co_await co_return co_yield decltype typename static_assert ranges views span transform filter take drop iota popcount bit_width bit_floor bit_ceil countl_zero countr_zero byteswap contains expected'
  };
  const menu=document.createElement('div');
  menu.className='suggest';menu.hidden=true;menu.setAttribute('role','listbox');
  menu.setAttribute('aria-label','代码补全');
  t.parentElement.append(menu);
  let matches=[],index=0,at=-1,prefix='';
  function dismiss(){matches=[];menu.hidden=true}
  function display(){
   menu.innerHTML=matches.map(({name,kind,value},j)=>`<button role="option" tabindex="-1" data-pick="${j}" aria-selected="${j===index}"><span>${escapeHTML(name)}</span><small>${kind}${j===index?' · Tab':''}</small></button>`).join('');
   menu.hidden=false;
   const walker=document.createTreeWalker(paint,NodeFilter.SHOW_TEXT);
   let offset=at,node;
   while((node=walker.nextNode())&&offset>node.length)offset-=node.length;
   if(!node)return dismiss();
   const range=document.createRange();range.setStart(node,offset);range.collapse(true);
   const caretBox=range.getBoundingClientRect(),box=t.getBoundingClientRect();
   let x=caretBox.left-box.left,y=caretBox.bottom-box.top+5;
   if(y+menu.offsetHeight>t.clientHeight)y=caretBox.top-box.top-menu.offsetHeight-5;
   menu.style.left=Math.max(0,Math.min(x,t.clientWidth-menu.offsetWidth-2))+'px';
   menu.style.top=Math.max(0,y)+'px'
  }
  function suggest(force=false){
   dismiss();
   if(commands.multiple())return;
   at=t.selectionStart;
   if(t.readOnly||at!==t.selectionEnd||model.literalAt(at)||/\w/.test(t.value[at]||''))return;
   const s=t.value.slice(0,at),l=language();
   prefix=s.match(/[A-Za-z_]\w*$/)?.[0]||'';
   if(!force&&prefix.length<2)return;
   const pool=new Map(),add=(name,kind,value=name)=>{
    if(!pool.has(name)&&name.startsWith(prefix)&&(name!==prefix||value!==name))pool.set(name,{name,kind,value})
   };
   for(const [name,value] of Object.entries(snippets[l]))add(name,'片段',value);
   const identifiers=t.value.match(/\b[A-Za-z_]\w*\b/g)||[];
   for(const name of identifiers)if(!(name in snippets[l])&&!words[l].split(' ').includes(name))add(name,'文档');
   for(const name of words[l].split(' '))add(name,'关键字 / 常用');
   matches=[...pool.values()].sort((a,b)=>a.name.length-b.name.length).slice(0,5);
   if(!matches.length)return;
   index=0;display()
  }
  function accept(){
   if(at!==t.selectionStart||at!==t.selectionEnd||t.value.slice(at-prefix.length,at)!==prefix)return dismiss();
   const start=at-prefix.length,base=indent(t.value.slice(lineStart(t.value,at),at));
   let value=matches[index].value.replaceAll('\n','\n'+base);
   if(t.value[at]==='('&&value.includes('('))value=matches[index].name;
   const cursor=start+(value.includes('|')?value.indexOf('|'):value.length);
   dismiss();edit(start,at,value.replace('|',''),cursor);dismiss()
  }
  const commands=editorCommands(t,paint,{edit,dismiss,lineStart,lineEnd,width,unit,language});
  menu.onmousedown=e=>{
   const b=e.target.closest('[data-pick]');if(!b)return;
   e.preventDefault();index=Number(b.dataset.pick);accept()
  };
  t.addEventListener('input',e=>{
   if(e.inputType==='insertText'&&!e.isComposing&&/^\w+$/.test(e.data||''))suggest();
   else dismiss()
  });
  for(const event of ['blur','mousedown','scroll','compositionstart'])t.addEventListener(event,dismiss);
  t.addEventListener('keydown',e=>{
   if(e.isComposing||t.readOnly||e.altKey)return;
   if(e.ctrlKey&&e.code==='Space'){e.preventDefault();suggest(true);return}
   if(menu.hidden)return;
   if(!e.shiftKey&&!e.ctrlKey&&!e.metaKey&&['Tab','ArrowUp','ArrowDown','Escape'].includes(e.key)){
    e.preventDefault();e.stopImmediatePropagation();
    if(e.key==='Escape')dismiss();
    else if(e.key==='Tab')accept();
    else{index=(index+(e.key==='ArrowDown'?1:-1)+matches.length)%matches.length;display()}
   }else if(e.key.length>1&&e.key!=='Shift')dismiss()
  });
  t.addEventListener('keydown',e=>{
   if(e.isComposing||e.keyCode===229||e.altKey)return;
   if(e.ctrlKey||e.metaKey){
    if(e.key==='Enter'&&!e.shiftKey&&!t.readOnly){
     e.preventDefault();
     const focus=t.selectionDirection==='backward'?t.selectionStart:t.selectionEnd;
     const end=lineEnd(t.value,focus);
     t.setSelectionRange(end,end);enter()
    }
    return
   }
   if(e.key==='Home'){e.preventDefault();home(e.shiftKey);return}
   if(t.readOnly)return;
   if(e.key==='Enter'){e.preventDefault();enter()}
   else if(e.key==='Tab'){e.preventDefault();tab(e.shiftKey)}
  });
  t.addEventListener('beforeinput',e=>{
   if(t.readOnly||!e.cancelable||e.isComposing)return;
   if(e.inputType==='insertLineBreak'){e.preventDefault();enter()}
   else if(e.inputType==='insertText'&&(Object.hasOwn(pairs,e.data)||right.includes(e.data))&&bracket(e.data))e.preventDefault()
  });
  return {render}
 }
 return {attach,highlight}
})();
