// A second presentation of the same route and inspection state for devices
// with limited graphics support. Coordinates in the elevation are millimetres.
const palette={pass:'#50e5d1',stop:'#ff926c',warm:'#ffb046',idle:'#83929c'}
const head=(W,H,title)=>`<svg role="img" aria-label="${title}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
 <defs><pattern id="axGrid" width="24" height="24" patternUnits="userSpaceOnUse"><path stroke="#29353e" stroke-width=".8" d="M0 24V0H24" fill="none"/></pattern>
 <pattern id="cutStock" width="7" height="7" patternTransform="rotate(45)" patternUnits="userSpaceOnUse"><rect width="7" height="7" fill="#486069"/><path stroke="#617c85" d="M0 0V7" stroke-width="2"/></pattern>
 <marker id="aTip" viewBox="0 0 10 10" markerWidth="6" markerHeight="6" refX="9" refY="5" orient="auto-start-reverse"><path d="M0 1L10 5 0 9Z" fill="#b9d4df"/></marker></defs>
 <rect width="100%" height="100%" rx="10" fill="url(#axGrid)" opacity=".61"/>`
function elevation(){
 const circle=(x,y,r)=>`<circle cx="${x}" cy="${y}" r="${r}"/>`
 let holes=''
 for(let d of [-1,1]){
  holes+=`<rect x="${32*d-7.8}" y="-15.8" width="15.6" height="31.6" rx="5.8" fill="#51646f"/><rect x="${32*d-4}" y="-11" width="8" height="22" rx="4"/>`
  for(let f of [-1,1])holes+=circle(d*41,f*21,4.7)+circle(d*41,f*21,3.3)
 }
 return head(820,556,'Camera adapter top view showing four fastener holes, optical bore and two slots')+`
 <g transform="translate(410 267) scale(5.55)" fill="#111c22" stroke="#dbebf0" stroke-width=".32">
 <rect x="-50" y="-30" width="100" height="60" rx="5.3" fill="url(#cutStock)"/>
 ${holes}${circle(0,0,21)}<path d="M-58 0H58M0-34V35" stroke="#55d1c5" stroke-width=".17" stroke-dasharray="3 1 .5 1"/></g>
 <g stroke="#b9d4df" fill="none"><path d="M132.5 94V45M687.5 94V45M698 100.5H755M698 433.5H755"/>
 <path marker-start="url(#aTip)" marker-end="url(#aTip)" d="M132.5 57H687.5"/><path marker-start="url(#aTip)" marker-end="url(#aTip)" d="M738 100.5V433.5"/>
 <path d="M238 217L135 160H16M325 347L411 257H507M638 384L675 468H783"/></g>
 <g class="axMeasure"><text x="410" y="42" text-anchor="middle">100.00 mm</text><text transform="translate(762 268) rotate(-90)" text-anchor="middle">60.00 mm</text>
 <text x="16" y="120">2× 22 × 8</text><text x="16" y="148">±0.10 mm</text><text x="420" y="246">Ø42.00</text>
 <text x="675" y="458">4× Ø6.60</text><text x="132" y="485">F-204 · C</text><text x="132" y="517" opacity=".73">TOP VIEW  /  20 mm THICK</text></g>
 <g fill="#59efda">${circle(238,217,4)}${circle(325,347,4)}${circle(638,384,4)}</g></svg>`
}
const glyphs={
 stock:'M-42-25H42V23H-42Z M-42-9H42M-42 7H42M-31-25V22M32-25V22',
 saw:'M-44 12H44V22H-44ZM-35 11V-13H-6M-3-25A18 18 0 1 0-2.99-25M-3-11A4 4 0 1 0-2.99-11M-3-7L20-26H38',
 finish:'M-42-6V24H42V-6M-41 6Q-30-1-20 6T0 6T20 6T41 6 M-28-25H28M-22-19V-11M0-19V-11M22-19V-11',
 qa:'M-41 23H41M-34 22V-23H34V22M-4-23V-10H6V-23M1-10V5M-15 18V10H18V18Z',
 dock:'M0-26L32-11V12L0 28-32 12V-11ZM-32-11L0 5 32-11M0 5V28M-14-18L16-4V6',
 mill:'M-35 22V-25H35V22ZM-30 16H30M-19 16V8H20V16M-7-25V-10H7V-25M0-10V1M25-17V-4M19-17V-4'
}
export function schematic(step,p,current){
 if(!step)return elevation()
 const cutX=240+(p.route-1)*164,machines=['m1','m2','m3','m4']
 const cursor=current?.spot|| (step===4?'qa':'m'+p.route)
 const path=`M81 138 V393 M81 393 V267 H${cutX} V138 M${cutX} 138 V286 H318 V393 M318 393V286 H543 V393 M543 393V286 H750 V393`
 const label=(x,y,t,c,cl='')=>`<text x="${x}" y="${y}" class="${cl}" text-anchor="middle" fill="${c}">${t}</text>`
 let main=head(820,515,'Order route via mill 0'+p.route+' to inspection and dispatch')+
  `<g fill="none" stroke-linejoin="round"><path d="${path}" stroke="#364852" stroke-width="8"/><path d="${path}" stroke="#52e5d2" stroke-width="2.8" stroke-dasharray="9 8" class="axflow"/></g>`
 function station(id,type,x,y,w,title,detail,color){
   const here=id===cursor||id==='m'+p.route&&cursor==='agv'
   const ctrl=step===1&&machines.includes(id)
   const accent=here?color:'#465a66'
   return `<g transform="translate(${x} ${y})" ${ctrl?'class="axlink" data-order="mill-'+id.slice(-1)+'"':''}>
    <rect x="${-w/2}" y="-81" width="${w}" height="162" rx="9" fill="#19242c" stroke-width="${here?2.5:1.5}" stroke="${accent}"/>
    <path d="${glyphs[type]}" stroke="${color}" fill="none" stroke-width="2.7" stroke-linejoin="round" stroke-linecap="round"/>
    ${here?`<rect x="${-w/2+6}" y="-75" width="${w-12}" height="150" rx="6" fill="none" stroke="${accent}" class="axhere"/>`:''}
    ${label(0,-45,title,'#f2f7f7','axtitle')}${label(0,59,detail,color,'axdesc')}</g>`
 }
 const {idle,pass,warm,stop}=palette
 main+=station('stores','stock',81,138,136,'Stock','AL-932',cursor==='stores'?pass:idle)
 for(let c of p.choices){
  const chosen=p.route===c.id
  const hue=c.status==='Repair'?stop:chosen?pass:c.eligible?warm:idle
  main+=station('m'+c.id,'mill',240+(c.id-1)*164,138,138,'CNC 0'+c.id,c.status==='Repair'?'Repair':!c.eligible?'Blocked':c.id===4?'+35 min':'Primary',hue)
 }
 main+=station('prep','saw',81,393,136,'Saw',p.planned+' pcs',cursor==='prep'?pass:idle)
 main+=station('finish','finish',318,393,170,'Finish','Wash',cursor==='finish'?pass:idle)
 main+=station('qa','qa',543,393,170,'Inspect',step===4?p.measured.toFixed(2)+' mm':'CMM',step===4&&p.defect?stop:cursor==='qa'?pass:idle)
 main+=station('dock','dock',750,393,134,'Pack','12 pcs',cursor==='dock'?pass:idle)
 if(cursor==='agv')main+=`<g transform="translate(0 286)"><g class="axcarrier" style="--axstart:${cutX}px"><rect x="-28" y="-15" width="56" height="30" rx="5" fill="#ffad35" stroke="#131d22" stroke-width="3"/><path d="M-17-8V8M-6-8V8M6-8V8M17-8V8" stroke="#3c3529" stroke-width="3"/></g></g>`
 return main+'</svg>'
}
