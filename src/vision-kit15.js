// Pieces that the Vision and Phase 1 pages share.
import {loop,options,cover} from './vision15.js';

// Concept images come in two widths, so a phone never loads the large one.
const wide=/^(day|night|stopmill|stoprobot|shop|part|glass|hold|cut|check|wear|ship|hall|site|desk)$/;
export const photo=(name,alt,cls='',sizes='100vw',eager=false)=>`<img class="${cls}" src="assets/vision/${name}.webp" ${wide.test(name)?`srcset="assets/vision/${name}-s.webp 900w, assets/vision/${name}.webp 1800w" sizes="${sizes}"`:''} alt="${alt}" ${eager?'fetchpriority="high"':'loading="lazy"'} decoding="async">`;
export const slider=(k,label,min,max,step,value,show)=>`<label class="vSlide"><span>${label}</span><output data-out="${k}">${show}</output><input type="range" data-range="${k}" min="${min}" max="${max}" step="${step}" value="${value}"></label>`;
const doers=['They do it','FORGE proposes, they do it','FORGE does it'];
const spoken=k=>[2,1,0].map(n=>[doers[n],loop.filter((l,i)=>cover[k][i]===n).map(l=>l.name.toLowerCase())]).filter(x=>x[1].length).map(x=>x[0]+': '+x[1].join(', ')+'.').join(' ');
export const matrix=on=>`<div class="vMatrix" role="group" aria-label="Who does each step"><div class="vMatrixHead" aria-hidden="true"><span></span>${loop.map(l=>`<span>${l.key==='ship'?'Ship':l.name}</span>`).join('')}</div>
 ${options.map(o=>`<button data-v="option.${o.key}" aria-label="${o.name}. ${o.line} ${spoken(o.key)}" ${on===o.key?'aria-current="true"':''}><b>${o.name}<small>${o.line}</small></b>${cover[o.key].map((c,i)=>`<i class="c${c}" title="${loop[i].name}: ${doers[c]}"></i>`).join('')}</button>`).join('')}
 <p class="vKey" aria-hidden="true">${[2,1,0].map(n=>`<span><i class="c${n}"></i>${doers[n]}</span>`).join('')}</p></div>`;
