import * as esbuild from 'esbuild';
import {cpSync,mkdirSync,copyFileSync,readdirSync,rmSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import {creditsPage} from './credits.mjs';
import {scenes} from './src/scenes/list.js';
// The 3D world is its own page at /world/, so it loads nothing the rest needs.
// Each scene becomes its own file and is fetched when the visitor gets near it.
const here=fileURLToPath(new URL('./',import.meta.url)),out=process.env.WORLD_OUT||join(here,'../dist/world');
rmSync(out,{recursive:true,force:true});mkdirSync(out,{recursive:true});cpSync(join(here,'assets'),join(out,'assets'),{recursive:true});
for(const f of ['manrope.woff2','plex.woff2','forge.webp'])copyFileSync(join(here,'../src/assets',f),join(out,'assets',f));
cpSync(join(here,'../src/assets/sound'),join(out,'assets/sound'),{recursive:true});
for(const f of readdirSync(here))if(f.endsWith('.html')||f.endsWith('.css'))copyFileSync(join(here,f),join(out,f));
writeFileSync(join(out,'credits.html'),creditsPage(here,scenes));
// ONLY=cut,hold builds just those scenes, so one unfinished file can't stop the rest.
const only=process.env.ONLY?.split(','),plugins=only?[{name:'only',setup(b){b.onResolve({filter:/^\.\/[a-z]+\.js$/},a=>a.importer.endsWith('list.js')&&!only.includes(a.path.slice(2,-3))?{path:join(here,'src/scenes/stub.js')}:null)}}]:[];
await esbuild.build({plugins,absWorkingDir:here,entryPoints:{world:'src/main.js'},outdir:out,bundle:true,splitting:true,format:'esm',target:['es2022'],chunkNames:'js/[name]-[hash]',minify:!process.argv.includes('--dev'),legalComments:'eof'});
console.log('Built the 3D world in '+out);
