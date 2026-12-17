// Bundle the same static site into one HTML file for local play or sharing.
import { build } from 'esbuild';
import { readFileSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { extname } from 'node:path';

const read=file=>readFileSync(file,'utf8');
const types={'.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2'};
const embed=file=>{
  const mime=types[extname(file)];
  if(!mime)throw new Error('Unknown asset format '+file);
  return 'data:'+mime+';base64,'+readFileSync(file).toString('base64');
};
const {outputFiles:[script]}=await build({
  entryPoints:['src/main.mjs'],bundle:true,format:'esm',target:'es2022',minify:true,
  write:false,legalComments:'inline',
  plugins:[{
    name:'embed-game-images',
    setup(builder){
      builder.onLoad({filter:/[\\/](main|trail|duel-ui)\.mjs$/},({path})=>({
        contents:read(path).replace(/new URL\(['"](?:\.\.\/)+(assets\/[^'"]+)['"],\s*import\.meta\.url\)\.href/g,
          (_,file)=>JSON.stringify(embed(file))),
        loader:'js',
      }));
    },
  }],
});
const notices=['LICENSE','assets/vendor/three-LICENSE.txt','assets/vendor/averia-LICENSE.txt','assets/vendor/nunito-LICENSE.txt']
  .map(name=>name+'\n'+read(name)).join('\n\n');
const html=read('index.html')
  .replace(/<link rel="preload"[^>]+>/g,'')
  .replace(/<link rel="stylesheet" href="([^"]+)">/g,(_,css)=>'<style>'+read(css).replace(/url\((assets\/[^)]+)\)/g,(_,file)=>'url('+embed(file)+')')+'</style>')
  .replace(/(src|href)="(assets\/[^"]+)"/g,(_,attr,file)=>attr+'="'+embed(file)+'"')
  .replace('<script type="module" src="src/main.mjs"></script>',()=>'<script type="module">'+script.text.replace(/<\/script/gi,'<\\/script')+'</script>')
  .replace('</body>',()=>'<template id="notices"><pre>'+notices.replaceAll('&','&amp;').replaceAll('<','&lt;')+'</pre></template>\n</body>');
await mkdir('release',{recursive:true});
await writeFile('release/Kotoba-Trail.html',html);
console.log('Built release/Kotoba-Trail.html ('+(Buffer.byteLength(html)/1e6).toFixed(2)+' MB)');
