import { readdir } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
for(const dir of ['src','src/scene','scripts','.']){
  for(const name of await readdir(dir)){
    if(name.endsWith('.mjs'))execFileSync(process.execPath,['--check',dir+'/'+name],{stdio:'inherit'});
  }
}
