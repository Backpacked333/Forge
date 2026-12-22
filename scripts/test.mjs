import {readdirSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const quick = process.argv.includes('--quick');
const planningOnly = process.argv.includes('--planning');
let num=0;
function suite(folder,filter) {
  const cwd = fileURLToPath(new URL('../'+folder+'/',import.meta.url));
  const files = readdirSync(cwd).filter(filter).sort();
  if(!files.length)throw Error('No tests found in '+folder);
  for(const file of files){
    console.log('\n▶ '+folder+'/'+file);
    const task=spawnSync(process.execPath,[file],{cwd,stdio:'inherit'});
    if(task.error)throw task.error;
    if(task.status!==0)process.exit(task.status||1);
    num++;
  }
}
const short=new Set(['test-reader.mjs','test-cycle10.mjs','test-guide11.mjs']);
if(!planningOnly)suite('src',file=>quick?short.has(file):/^test-.*\.mjs$/.test(file));
if(!quick&&!planningOnly)suite('world/tests',file=>file.endsWith('.mjs'));
if(!quick)suite('planning',file=>file==='verify.mjs'||file.endsWith('-check.mjs'));
console.log('\nPassed '+num+' test scripts.');
