"""Compile the locally authored lessons. Only run on trusted sources in questions/."""
import ast, collections, io, json, random, re, string, subprocess, sys, contextlib
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
here=ROOT/'questions'
BANK=ROOT/'runtime'/'quests.js'
NC=dict(zip('17 26 32 19 16 77 24 43'.split(),'119bcca3befb405fbe58abe9c532eb29 5190a1db6f4f4ddb92fd9c365c944584 3cd4621963e8454594f00199f4536bb1 2baa6aba39214d6ea91a2e03dff3fbeb f9c6f980eeec43ef85be20755ddbeaf4 97ba57c35e9f4749826dc3befaeae109 6d9d69e3898f45169a441632b325c7b4 cf24906056f4488c9ddb132f317e03bc'.split()))
def origin(id):
    if id.startswith('P'):return '洛谷','https://www.luogu.com.cn/problem/'+id
    if id.startswith('CF'):return 'Codeforces','https://codeforces.com/problemset/problem/'+re.sub(r'^CF(\d+)([A-Z]\d*)$',r'\1/\2',id)
    if id.startswith('ABC'):
        c=id[:-1].lower()
        return 'AtCoder','https://atcoder.jp/contests/'+c+'/tasks/'+{'ABC083C':'arc088_a','ABC087C':'arc090_a','ABC098C':'arc098_a','ABC098D':'arc098_b','ABC077C':'arc084_a','ABC107C':'arc101_a'}.get(id,c+'_'+id[-1].lower())
    if id.startswith('HJ'):return '牛客','https://www.nowcoder.com/practice/'+NC[id[2:]]
    return 'LeetCode','https://leetcode.com/problems/'+id+'/'
def parse(block,level):
    top,body=block.split('\n',1)
    src,title,tag,spec,sample,cost,rating=top.split()
    rating=int(rating)
    assert 800+400*level<=rating<1200+400*level
    wording,body=body.split('\n',1)
    desc,hint,idea,why=wording.split('|')
    assert len(idea.split('。'))>=2
    py,cpp=body.split('\n>',1)
    def endcode(s,ispy):
        if ispy:
            lines=s.splitlines()
            if not lines[-1].startswith(('=','!')):return s
            sign,expr=lines[-1][0],lines[-1][1:]
            prefix='\n'.join(lines[:-1])+'\n'
        else:
            m=re.search(r'(?:^|[;}])([!=])([^=].*[^;]|[^=;])$',s)
            if not m:return s
            sign,expr=m.groups();prefix=s[:m.start(1)]
        if sign=='!':
            expr=("('YES' if ("+expr+") else 'NO')") if ispy else '(('+expr+') ? "YES" : "NO")'
        return prefix+('print('+expr+')' if ispy else 'cout<<('+expr+')<<"\\n";')
    boolean=py.splitlines()[-1].startswith('!')
    py=endcode(py,True)
    cpp=endcode(cpp,False)
    # Compact input schemas produce both the starter programs and the case generators.
    if spec=='K':spec='K,a0:100'
    meta=make(spec,sample,src)
    hpy='import sys\ninput = sys.stdin.readline\n'+meta['py']+'\n'
    hcpp='#include <bits/stdc++.h>\nusing namespace std;\nusing ll = long long;\nint main(){ios::sync_with_stdio(false);cin.tie(nullptr);'+meta['cpp']
    code=ast.unparse(ast.parse(py))
    ref=hpy+'\n'+code+'\n'
    cppcode=hcpp+'\n'+cpp+'\nreturn 0;\n}'
    cases=[];demos=[]
    for ci,inp in enumerate(meta['cases']):
        out,frames=run(ref,inp,len(hpy.splitlines())+2,ci<2)
        assert out and len(out)<200000,(title,ci,out[:10])
        cases.append([inp,out])
        if ci<2:demos.append(frames)
    assert len(set(tuple(x.split()) for _,x in cases))>1,(src,'constant answers')
    assert all(demos),src
    cat=category(spec,tag)
    platform,url=origin(src)
    return dict(name=title,level=level,src=src,url=url,platform=platform,tag=' / '.join(dict.fromkeys((cat,tag))),tags=list(dict.fromkeys((cat,tag))),rating=rating,desc=desc,hint=hint,idea=idea,why=why,input=meta['input'],output='满足条件输出 YES，否则输出 NO。' if boolean else format_output(cases),constraints=meta['constraints'],complexity='时间复杂度 O('+cost+')',py=ref,cpp=cppcode,starter=hpy,starterCpp=hcpp,cases=cases,demos=demos,offset=len(hpy.splitlines())+2)
def format_output(cases):
    values=[out for _,out in cases]
    if any('\n' in out for out in values):
        return '按行输出，每行字符之间不加空格。' if all(' ' not in x for x in values) else '按行输出，每行的整数用空格分隔。'
    if any(' ' in out for out in values):return '在一行中依次输出各项，用空格分隔。'
    if all(re.fullmatch('-?[0-9]+',out) for out in values):return '输出一个整数。'
    return '在一行中输出结果，区分大小写。'
def category(spec,tag):
    if tag in '树 祖先 树形DP 树上搜索 直径 子树 换根'.split():return '树'
    if tag in '图 连通性 最短路 多源BFS BFS DFS 拓扑排序 并查集 网格 搜索 路径 环检测'.split():return '图与搜索'
    if tag in '背包 动态规划 递推 区间DP 状态压缩 线性DP 记忆化 完全背包 子序列'.split():return '动态规划'
    if tag in '哈希 计数 集合 频次 映射'.split():return '哈希'
    if tag in '堆 栈 单调栈 优先队列 队列 双端队列 单调队列 树状数组 有序集合 链表'.split():return '数据结构'
    if re.search('(^|,)s',spec) or tag in ['字符串','回文','解析','字典树']:return '字符串'
    if 'a' in spec or spec.startswith(('K','A','R')):return '序列'
    return '思维'
def snapshot(value,depth=0):
    if isinstance(value,(int,float,bool,str)):return value if not isinstance(value,str) else value[:48]
    if depth>1:return '…'
    if isinstance(value,set):value=sorted(value,key=str)
    if isinstance(value,(list,tuple,collections.deque)):
        return [snapshot(x,depth+1) for x in list(value)[:12]]+(['…'] if len(value)>12 else [])
    if isinstance(value,dict):return {str(k):snapshot(v,depth+1) for k,v in list(value.items())[:10]}
def run(src,inp,offset,trace):
    orig=sys.stdin;sys.stdin=io.StringIO(inp)
    buf=io.StringIO();frames=[];last={}
    def collect(f,event,arg):
        if f.f_code.co_filename!='<lesson>' or f.f_code.co_name.startswith('<') and f.f_code.co_name!='<module>':return None
        if event in ('line','return') and f.f_lineno>=offset:
            row=last.get(id(f))
            if row and (len(frames)<125 or (event=='return' and f.f_code.co_name=='<module>')):
                vals={k:snapshot(v) for k,v in f.f_locals.items() if not k.startswith('_')}
                vals={k:v for k,v in vals.items() if v is not None}
                if vals and (not frames or frames[-1][1]!=vals):frames.append([row,vals])
            last[id(f)]=f.f_lineno
        return collect
    try:
        with contextlib.redirect_stdout(buf):
            if trace:sys.settrace(collect)
            exec(compile(src,'<lesson>','exec'),{'__name__':'__main__'})
    finally:sys.settrace(None);sys.stdin=orig
    if len(frames)>32:frames=[frames[round(i*(len(frames)-1)/31)] for i in range(32)]
    return buf.getvalue().strip(),frames
def bounds(u):
    if u.startswith('='):return list(map(int,u[1:].split('.')))
    if not u:return range(1,101)
    if ':' in u:
        l,r=map(int,u.split(':'));return range(l,r+1)
    return range(1,int(u)+1)
def specmeta(spec):
    p=[];c=[];desc=[];cons=[]
    for param in spec.split(','):
        head,_,mx=param.partition('#');key=head[0];u=head[1:];lim=int(mx or (40 if key in 'gG' else 500))
        if key=='K':
            p+=['k = int(input())'];c+=['int k;cin>>k;'];desc+=['整数 k'];cons+=['1 ≤ k ≤ n'];continue
        if key in 'stw':
            alphabet=chars(u);label={'':'小写英文字母','Digits':'十进制数字','Mixed':'大小写英文字母','AZ':'大写英文字母'}.get(u,'字符集 '+alphabet)
            desc+=['字符串 '+key];cons+=[f'1 ≤ {key}.length ≤ {lim}',key+' 仅含'+label]
            p+=[key+' = input().strip()'];c+=[f'string {key};cin>>{key};'];continue
        if key in 'gG':
            desc+=['行数 n 和列数 m，随后 n 行'+('各输入 m 个整数' if key=='G' else '各输入 m 个字符，不含空格')]
            cons+=[f'1 ≤ n, m ≤ {lim}']
            p+=['n, m = map(int, input().split())'];c+=['int n,m;cin>>n>>m;']
            if key=='g':
                p+=['g = [list(input().strip()) for _ in range(n)]'];c+=['vector<string> g(n);for(auto &row:g)cin>>row;'];cons+=['格子字符取自 '+chars(u)];continue
            p+=['g = [list(map(int, input().split())) for _ in range(n)]'];c+=['vector<vector<ll>>g(n,vector<ll>(m));for(auto &row:g)for(auto &v:row)cin>>v;'];item='g[i][j]'
        elif key in 'ab':
            if key=='a':
                desc+=['数组长度 n','数组 a 的 n 个整数'];cons+=[f'1 ≤ n ≤ {lim}']
                p+=['n = int(input())'];c+=['int n;cin>>n;']
            else:desc+=['数组 b 的 n 个整数']
            p+=[key+' = list(map(int, input().split()))'];c+=[f'vector<ll>{key}(n);for(auto &v:{key})cin>>v;'];item=key+'[i]'
            if u in ['P','T','I','D','R']:
                cons+=[dict(P='a 是 1 到 n 的排列',T='a[0] == 0，0 ≤ a[i] < i（i > 0）',I='0 ≤ a[i] < n',D='1 ≤ a[i] ≤ 10000，互不相同',R='1 ≤ a[i] ≤ 1000，已按非递减顺序排列')[u].replace('a',key)];continue
        else:
            desc+=['整数 '+key];p+=[key+' = int(input())'];c+=[f'll {key};cin>>{key};'];item=key
        pool=bounds(u)
        cons+=[item+' ∈ {'+','.join(map(str,pool))+'}' if isinstance(pool,list) else f'{pool[0]} ≤ {item} ≤ {pool[-1]}']
    if len(cons)<2:cons[:]=[cons[0].split(' ≤ ')[0]+' ≤ '+key,key+' ≤ '+cons[0].split(' ≤ ')[-1]]
    cons=[part for rule in cons for part in rule.split('，')]
    cons=[rule.replace('互不相同','数组元素互不相同').replace('已按非递减顺序排列','数组按非递减顺序排列') for rule in cons]
    return dict(py='\n'.join(p),cpp=''.join(c),input='按以下顺序输入，每项另起一行。'+'、'.join(desc)+'。'+('同一行的整数用空格分隔。' if re.search('[abGg]',spec) else ''),constraints=cons)
def chars(u):
    return {'':string.ascii_lowercase,'Mixed':string.ascii_letters,'AZ':string.ascii_uppercase,'Digits':string.digits}.get(u,u)
def make(spec,sample,src):
    rng=random.Random(src)

    meta=specmeta(spec)
    params=spec.split(',')
    def draw(i):
        raw=sample.split('/') if i==0 else [None]*len(params)
        assert len(raw)==len(params)
        ns=[0,1,2,3,5,7,11,16,30,10**6]
        n=0
        for tok,x in zip(params,raw):
            if tok[0]=='a':n=len(x.split(',')) if x else min(ns[min(i,9)],int(tok.partition('#')[2] or 500))
        res=[]
        for tok,x in zip(params,raw):
            h,_,mx=tok.partition('#');key=h[0];u=h[1:];lim=int(mx or (40 if key in 'gG' else 500))
            m=min(ns[min(i,9)],lim)
            if key=='K':
                v=int(x) if x else rng.randint(1,n)
                assert 1<=v<=n;res+=[str(v)];continue
            if key in 'stw':
                opts=chars(u)
                v=x or (opts[0]*m if i in (1,4) else ''.join(rng.choices(opts if i!=6 else opts[:3],k=m)))
                assert set(v)<=set(opts) and 0<len(v)<=lim
                res+=[v];continue
            if key in 'gG':
                if x:rows=x.split(':')
                else:
                    opts=chars(u) if key=='g' else bounds(u)
                    cols=lim if i==9 else rng.randint(1,min(8,lim))
                    rows=[('' if key=='g' else ',').join(map(str,rng.choices(opts,k=cols))) for j in range(m)]
                cols=len(rows[0]) if key=='g' else len(rows[0].split(','))
                assert all((len(r) if key=='g' else len(r.split(',')))==cols for r in rows)
                assert 1<=len(rows)<=lim and 1<=cols<=lim
                if key=='g':assert all(set(row)<=set(chars(u)) for row in rows)
                else:assert all(int(c) in bounds(u) for row in rows for c in row.split(','))
                res+=[f'{len(rows)} {cols}']+[r.replace(',',' ') for r in rows];continue
            if key in 'ab':
                if x:a=list(map(int,x.split(',')))
                elif u=='T':a=[0]+[rng.randrange(h) if i!=5 else h-1 for h in range(1,n)]
                elif u=='P':a=rng.sample(range(1,n+1),n)
                elif u=='I':a=rng.choices(range(n),k=n)
                elif u=='D':a=rng.sample(range(1,10001),n)
                else:
                    opts=bounds('1000' if u=='R' else u)
                    a=rng.choices(opts,k=n)
                    if i==1:a=[opts[0]]
                    if i==2:a=[opts[-1],opts[0]]
                    if i==3:a=[opts[-1]]*n if key=='a' else a
                    if i==4:a=[opts[0]]*n
                    if i==5:a.sort(reverse=True)
                    if i==6:a.sort()
                    if u=='R':a.sort()
                assert len(a)==n and n<=lim
                if u=='T':assert a[0]==0 and all(0<=a[j]<j for j in range(1,n))
                elif u=='I':assert all(0<=v<n for v in a)
                elif u=='R':assert a==sorted(a) and 1<=min(a)<=max(a)<=1000
                elif u=='D':assert len(set(a))==n and 1<=min(a)<=max(a)<=10000
                elif u=='P':assert sorted(a)==list(range(1,n+1))
                else:assert all(v in bounds(u) for v in a)
                if key=='a':res+=[str(n)]
                res+=[' '.join(map(str,a))];continue
            opts=bounds(u)
            v=int(x) if x else opts[0] if i==1 else opts[-1] if i==9 else rng.choice(opts)
            assert v in opts
            res+=[str(v)]
        return '\n'.join(res)+'\n'
    cases=[]
    for j in [0,3,1,2,4,5,6,7,8,9]+[8]*30:
        value=draw(j)
        if value not in cases:cases.append(value)
        if len(cases)==10:break
    if len(cases)<10:raise ValueError('too few unique inputs')
    meta['cases']=cases
    return meta

def build():
    data=[];ids=set();names=set()
    for file in sorted(here.glob('[012]*.txt')):
        if sys.argv[1:] and file.stem not in sys.argv[1:]:continue
        for block in file.read_text(encoding='utf-8-sig').strip().split('\n\n'):
            try:
                p=parse(block,int(file.stem[0]))
                assert p['src'] not in ids and p['name'] not in names
                ids.add(p['src']);names.add(p['name']);data.append(p)
            except Exception:
                print(file,block.splitlines()[0]);raise
    print('tasks',len(data),collections.Counter(p['level'] for p in data))
    if sys.argv[1:]:return
    units=[]
    for p in data:
        units.extend([p['cpp'],p['starterCpp']+'\n\n/* 在这里编写算法 */\nreturn 0;}'])
    fmt=subprocess.run(['clang-format','-style={BasedOnStyle: LLVM, IndentWidth: 4, ColumnLimit: 76, AllowShortLoopsOnASingleLine: false, AllowShortIfStatementsOnASingleLine: Never}'],input='\n// BREAK\n'.join(units),text=True,encoding='utf8',capture_output=True,check=True)
    chunks=fmt.stdout.split('// BREAK')
    assert len(chunks)==len(units)
    for i,p in enumerate(data):
        p['cpp'],p['starterCpp']=[s.strip()+'\n' for s in chunks[2*i:2*i+2]]
    assert collections.Counter(p['level'] for p in data)=={0:98,1:98,2:98}
    payload=json.dumps(data,ensure_ascii=False,allow_nan=False,separators=(',',':'))
    BANK.write_text('// Generated from questions/ by build.py\nconst QuestBank='+payload+';\n',encoding='utf8')
if __name__=='__main__':build()
