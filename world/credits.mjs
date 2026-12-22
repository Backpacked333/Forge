import {readFileSync,readdirSync,existsSync} from 'node:fs';
import {join} from 'node:path';
// Turns every assets/CREDITS-*.md into one page, so a new scene can't be forgotten.
const esc=s=>s.replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
const words=s=>esc(s).replace(/`([^`]+)`/g,'<code>$1</code>').replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)|(https?:[^\s|)<,]+[^\s|)<,.])/g,(m,t,u,bare)=>`<a href="${u||bare}">${t||bare.replace(/^https?:\/\/(www\.)?/,'').slice(0,60)}</a>`);
export function read(md){
 const out=[];let rows=null,list=null,text=[];
 const flush=()=>{if(text.length)out.push(`<p>${words(text.join(' '))}</p>`);text=[];if(rows){const [h,...b]=rows;out.push(`<div><table><tr>${h.map(c=>`<th>${words(c)}</th>`).join('')}</tr>${b.map(r=>`<tr>${r.map(c=>`<td>${words(c)}</td>`).join('')}</tr>`).join('')}</table></div>`)}rows=null;if(list)out.push(`<ul>${list.map(l=>`<li>${words(l)}</li>`).join('')}</ul>`);list=null};
 for(const l of md.split('\n')){
  if(/^#+ /.test(l)){flush();continue}
  if(/^\|/.test(l)){if(!rows){flush();rows=[]}const c=l.replace(/^\||\|\s*$/g,'').split('|').map(x=>x.trim());if(!c.every(x=>/^:?-+:?$/.test(x)))rows.push(c);continue}
  if(/^- /.test(l)){if(!list){flush();list=[]}list.push(l.slice(2));continue}
  if(!l.trim()){flush();continue}
  if(list){list[list.length-1]+=' '+l.trim();continue}if(rows)flush();text.push(l.trim())
 }flush();return out.join('\n')
}
export function creditsPage(here,scenes){
 const dir=join(here,'assets'),have=readdirSync(dir).filter(f=>/^CREDITS-.*\.md$/.test(f)).map(f=>f.slice(8,-3)),order=[...scenes.filter(s=>have.includes(s.id)),...have.filter(h=>!scenes.some(s=>s.id===h)).map(id=>({id,name:id[0].toUpperCase()+id.slice(1)}))];
 const own=join(here,'../src/assets/credits.txt'),sound=existsSync(own)?readFileSync(own,'utf8'):'';
 return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Credits · FORGE World</title><link rel="stylesheet" href="world.css"></head>
<body class="paper"><article><p><a href="./">Back to the 3D world</a></p><h1>Who made what</h1><p>Every machine, building and part that says nothing else was modelled for FORGE. These are the pictures, shapes, data and sounds other people made and let everyone use. Two of them ask to be named: the clouds on the Earth are by <a href="https://www.solarsystemscope.com/textures/">Solar System Scope / INOVE</a>, and the list of towns is by <a href="https://www.geonames.org">GeoNames</a>. Both are under <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>, and both were changed to fit here.</p>
${order.map(s=>`<h2>${esc(s.name)}</h2>\n${read(readFileSync(join(dir,`CREDITS-${s.id}.md`),'utf8'))}`).join('\n')}
${sound?`<h2>Sounds, type and the rest of the site</h2><pre>${words(sound)}</pre>`:''}</article></body></html>`
}
