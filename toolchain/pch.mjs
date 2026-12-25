// Run with node toolchain/pch.mjs after changing Clang or cpp-config.js.
import {runClang} from '@yowasp/clang';
import {readFileSync,writeFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {runInNewContext} from 'node:vm';
const file=p=>new URL('../'+p,import.meta.url);
const config=runInNewContext(readFileSync(file('game/cpp-config.js'),'utf8')+';CppConfig');
const tree=await runClang([...config.flags,'-x','c++-header','std.h','-o','std.pch'],{'std.h':config.header},{decodeASCII:false});
const data=gzipSync(tree['std.pch'],{level:8}).toString('base64');
writeFileSync(file('runtime/std-pch.js'),'globalThis.acmEngines.pch='+JSON.stringify({config,data})+';\n');
console.log('PCH bytes',tree['std.pch'].length,'encoded',data.length);
