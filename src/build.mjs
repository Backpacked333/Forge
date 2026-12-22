import * as esbuild from 'esbuild';
import {cpSync,copyFileSync,mkdirSync,readdirSync,statSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';

const src = fileURLToPath(new URL('./',import.meta.url));
const out = fileURLToPath(new URL('../dist/',import.meta.url));
const planning = fileURLToPath(new URL('../planning/',import.meta.url));
const dev=process.argv.includes('--watch');
function copyStatic(){
  mkdirSync(out,{recursive:true});
  cpSync(join(src,'assets'),join(out,'assets'),{recursive:true});
  for (const f of readdirSync(src)) {
    if(f==='index.html'||f.endsWith('.css'))copyFileSync(join(src,f),join(out,f));
  }
}
function buildPlanning(){
  execFileSync(process.execPath,['build.mjs'],{cwd:planning,stdio:'inherit'});
}
// The 3D world is a page of its own, at /world/.
function buildJourney(){
  execFileSync(process.execPath,[join(src,'../world/build.mjs'),...(dev?['--dev']:[])],{stdio:'inherit'});
}
async function buildWorld(){
  await esbuild.build({
    absWorkingDir:src,entryPoints:['app.js'],outfile:join(out,'factory.js'),
    target:['es2021'],minify:!dev,legalComments:'eof',bundle:true,
    sourcemap:dev?'inline':false
  });
}
copyStatic();
await buildWorld();
buildPlanning();
buildJourney();
console.log('Built the factory, planning simulator and 3D world in dist/.');
if(dev){
  await import('../scripts/preview.mjs');
  // A short polling loop also works on network drives and in containers
  // where recursive native file watchers may be unavailable.
  function fingerprint(dir, accept = () => true) {
    const rows = [];
    for (const name of readdirSync(dir, {recursive:true}).sort()) {
      if (!accept(name)) continue;
      const info = statSync(join(dir, name), {throwIfNoEntry:false});
      if (info?.isFile()) rows.push([name, info.size, info.mtimeMs]);
    }
    return JSON.stringify(rows);
  }
  const jobs = [
    [() => fingerprint(src, name => name.endsWith('.js')), buildWorld],
    [() => fingerprint(src, name => /^assets[\\/]/.test(name) || /\.(css|html)$/.test(name)), copyStatic],
    [() => fingerprint(planning), buildPlanning],
    [() => fingerprint(join(src,'../world'),name => /^(src|assets)[\\/]|\.(css|html)$/.test(name)), buildJourney]
  ];
  const previous = jobs.map(([snapshot]) => snapshot());
  async function refresh() {
    try {
      let changed = false;
      for (const [i, [snapshot, build]] of jobs.entries()) {
        const current = snapshot();
        if (previous[i] === current) continue;
        previous[i] = current;
        await build();
        changed = true;
      }
      if (changed) console.log('Updated. Refresh the browser to see changes.');
    } catch (error) {
      console.error(error.message);
    } finally {
      setTimeout(refresh, 750);
    }
  }
  setTimeout(refresh, 750);
  console.log('Watching src/, planning/ and world/.');
}
