const fs=require('fs'),z=require('zlib'),path=require('path'),esbuild=require('esbuild');
const read=name=>fs.readFileSync('node_modules/'+name,'utf8')
fs.mkdirSync('../runtime',{recursive:true});
for(const lang of ['py','cpp']){
 let py=lang==='py', dir=py?'pyodide/':'@yowasp/clang/gen/';
 let files=fs.readdirSync('node_modules/'+dir).filter(n=>/\.(wasm|tar|zip)$|^pyodide-lock\.json$/.test(n));
 let assets={};
 for(const name of files)assets[name]=z.gzipSync(fs.readFileSync('node_modules/'+dir+name),{level:8}).toString('base64');
 let script=py?read('pyodide/pyodide.asm.js')+'\n'+read('pyodide/pyodide.js') :
 esbuild.buildSync({stdin:{contents:"import * as wasi from '@bjorn3/browser_wasi_shim';globalThis.Shim=wasi",resolveDir:process.cwd()},bundle:true,write:false,format:'iife',minify:true}).outputFiles[0].text+
 '\n(()=>{'+read(dir+'bundle.js').replaceAll('import.meta.url','"https://local.invalid/engine/"').replace(/export \{[^}]+\};\s*$/,'globalThis.runClang=runClang;')+'})();';
 const payload=JSON.stringify({assets,script});
 const body='globalThis.acmEngines.'+lang+'='+payload+';\n';
 fs.writeFileSync('../runtime/'+lang+'.js',body);
 console.log(lang,body.length);
}
