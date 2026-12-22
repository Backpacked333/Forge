import {build} from 'esbuild'
import {readFileSync as read, writeFileSync as put, mkdirSync} from 'node:fs'
mkdirSync('../dist/planning',{recursive:true})
const output=await build({entryPoints:['app.js'],bundle:true,write:false,format:'iife',minify:true,legalComments:'inline',target:'es2020'})
const str=read('skin.html','utf8').replace('</style>',()=>read('order.css','utf8')+'</style>').replace('@@MONO@@',read('../node_modules/@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-500-normal.woff2').toString('base64')).replace('@@FONT@@',read('../node_modules/@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2').toString('base64')).replace('@@JS@@',()=>output.outputFiles[0].text.replace(/<\/script/gi,'<\\/script'))
const notices=['three','@fontsource-variable/manrope','@fontsource/ibm-plex-mono'].map(pkg=>pkg+'\n'+read('../node_modules/'+pkg+'/LICENSE','utf8')).join('\n\n')
put('../dist/planning/index.html',str.replace('</body>',()=>'<script type="text/plain" id="third-party-licenses">'+notices+'</script></body>'))
