import {mkdir,cp,rm,readFile,writeFile} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..'),dist=resolve(root,'dist');
await rm(dist,{recursive:true,force:true});await mkdir(dist,{recursive:true});
// Tiny deterministic module packer. No package download is required to build.
// The packed HTML also works by double-clicking a local file (no CORS/module fetch).
const names=['engine','map','world','simulation','audio','controls','ui','main'];
let packed='(()=>{ "use strict"; const modules = {};\n';
for(const name of names){
 let source=await readFile(resolve(root,`src/${name}.js`),'utf8');
 const exported=[...source.matchAll(/export\s+(?:const|let|class|function)\s+(\w+)/g)].map(m=>m[1]);
 source=source.replace(/import\s*\{([^}]+)\}\s*from\s*['"]\.\/(\w+)\.js['"];?/g,(_,bindings,id)=>`const {${bindings}} = modules['${id}'];`);
 source=source.replace(/export\s+(?=(?:const|let|class|function)\s)/g,'');
 packed+=`modules['${name}'] = (()=>{\n${source}\nreturn {${exported.join(',')}};\n})();\n`;
}
packed+='})();';
const css=await readFile(resolve(root,'src/style.css'),'utf8');
let html=await readFile(resolve(root,'index.html'),'utf8');
const icon=await readFile(resolve(root,'icon.svg'),'utf8');
html=html.replace('href="./icon.svg"',`href="data:image/svg+xml,${encodeURIComponent(icon)}"`);
html=html.replace('<link rel="stylesheet" href="./src/style.css">',`<style>${css}</style>`);
html=html.replace('<script type="module" src="./src/main.js"></script>',()=>`<script>${packed.replace(/<\/script/gi,'<\\/script')}</script>`);
await writeFile(resolve(dist,'index.html'),html);
await writeFile(resolve(root,'play.html'),html);
for(const name of ['icon.svg','LICENSE'])await cp(resolve(root,name),resolve(dist,name));
await writeFile(resolve(dist,'.nojekyll'),'');
console.log(`Built dist/ and play.html (${Math.round(Buffer.byteLength(html)/1024)} KB) — self-contained, no CDN or runtime dependencies.`);
