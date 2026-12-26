"""Cross-check all generated answers with the standalone C++ reference bodies."""
import json, subprocess, tempfile, pathlib, sys
bank=pathlib.Path(__file__).resolve().parents[1]/'runtime'/'quests.js'
items=json.loads(bank.read_text(encoding='utf8').split('const QuestBank=')[1].strip()[:-1])
with tempfile.TemporaryDirectory() as folder:
    cpp=pathlib.Path(folder)/'check.cpp'
    exe=cpp.with_suffix('.exe')
    for start in range(0,len(items),75):
        group=items[start:start+75]
        code=['#include<bits/stdc++.h>\nusing namespace std;']
        runner=['int main(){ios::sync_with_stdio(false); cin.tie(nullptr);auto in=cin.rdbuf();auto out=cout.rdbuf();']
        keys=[]
        for i,p in enumerate(group):
            code.append(p['cpp'].replace('int main()',f'int run{i}()').replace('#include <bits/stdc++.h>',''))
            for j,(inp,expected) in enumerate(p['cases']):
                keys.append((p['src'],j,expected))
                runner.append('{istringstream input('+json.dumps(inp)+');ostringstream r;cin.rdbuf(input.rdbuf());cout.rdbuf(r.rdbuf());run'+str(i)+'();cin.rdbuf(in);cout.rdbuf(out);cout<<r.str()<<"\\036";}')
        cpp.write_text('\n'.join(code+runner)+'}',encoding='utf8')
        subprocess.run(['g++','-std=c++23','-O0','-w',str(cpp),'-o',str(exe)],check=True)
        res=subprocess.run([str(exe)],capture_output=True,timeout=50,check=True).stdout.decode().split('\036')[:-1]
        assert len(res)==len(keys)
        for (src,j,expected),actual in zip(keys,res):
            if actual.split()!=expected.split():raise ValueError((src,j,expected[:100],actual[:100]))
        print('C++ verified',len(keys),flush=True)
