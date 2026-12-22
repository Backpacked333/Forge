import {desk,blank} from './doors-model.js';
// What FORGE shows beside the machinist's vise: the plan drawing itself as the cutter moves,
// what the machinist said about it, and the rule that is kept. Seen from above, like the mill.
const W=640,H=400,white='#eef6f8',mint='#35dfc0',amber='#ffa14a',grey='#4d626e',quiet='#9fb4bd',at=[320,198];
// Ink that stays: only the newest strokes of a cutter path are drawn each time.
function ink(path,k,turn=false){
 const cv=document.createElement('canvas');cv.width=W;cv.height=H;const c=cv.getContext('2d');let line=0,i=0,was=-1;c.lineWidth=2.6;c.strokeStyle=mint;c.lineCap='round';
 const xy=(p,j)=>turn?[at[0]+p[j*3+2]*k,at[1]-p[j*3]*k]:[at[0]+p[j*3]*k,at[1]+p[j*3+2]*k];
 return now=>{if(now<was){c.clearRect(0,0,W,H);line=i=0}was=now;c.beginPath();while(line<path.lines.length){const {p,when}=path.lines[line],n=p.length/3;if(i<n&&when[i]>now)break;c.moveTo(...xy(p,Math.max(0,i-1)));while(i<n&&when[i]<=now)c.lineTo(...xy(p,i++));if(i<n)break;line++;i=0}c.stroke();return cv}
}
export function makeScreen(paths,loops){
 const K=212,inks={mount:ink(paths[0],K,true),plate:ink(paths[1],150),jaws:ink(paths[2],K*.92),inside:ink(paths[3],K*.92)};
 const ring=(c,r,k=1,flat=1)=>{c.beginPath();c.ellipse(...at,r*(1-k*.0),r*flat,0,0,7);c.stroke()},say=(c,text,x,y,size,color,align='left',weight=700)=>{c.font=`${weight} ${size}px Manrope,Arial`;c.textAlign=align;c.textBaseline='middle';c.fillStyle=color;c.fillText(text,x,y)};
 const jaws=(c,half,tall,color=grey)=>{c.fillStyle=color;for(const s of [-1,1]){const x=at[0]+s*half;c.fillRect(s>0?x:x-52,at[1]-tall/2,52,tall)}},tick=(c,x,y,r,color)=>{c.strokeStyle=color;c.lineWidth=r*.42;c.lineCap=c.lineJoin='round';c.beginPath();c.moveTo(x-r,y);c.lineTo(x-r*.25,y+r*.7);c.lineTo(x+r,y-r*.8);c.stroke()};
 // The thin ring seen from above, held by three mint shoes that push outwards.
 const held=(c,x,y,r,open=1)=>{c.strokeStyle=white;c.lineWidth=r*.13;c.beginPath();c.arc(x,y,r,0,7);c.stroke();c.fillStyle=mint;for(let i=0;i<3;i++){const a=i*2.0944-1.571;c.beginPath();c.arc(x+Math.cos(a)*open*r*.06,y+Math.sin(a)*open*r*.06,r*.8,a-.85,a+.85);c.arc(x,y,r*.3,a+.85,a-.85,true);c.fill()}};
 const paint=(c,{part=0,now=0,note='',tone='',open=1,rule=0,typed=1})=>{
  blank(c);say(c,'FORGE',22,30,27,white,'left',800);
  if(rule){tick(c,506,31,13,mint);say(c,'Saved',W-22,31,27,mint,'right');held(c,142,214,92,open);say(c,'Thin wall',268,166,64,white);say(c,'Hold from',268,238,52,mint);say(c,'inside',268,294,52,mint);return}
  say(c,['BM-110','LP-240','RX-5'][part],W-22,30,27,quiet,'right');c.strokeStyle=white;c.lineWidth=4;
  if(part===0){jaws(c,.46*K,236);const w=.86*K,h=1.1*K;c.beginPath();c.roundRect(at[0]-w/2,at[1]-h/2,w,h,24);c.stroke();ring(c,.21*K);for(const x of [-.31,.31])for(const y of [-.43,.43]){c.beginPath();c.arc(at[0]+x*K,at[1]+y*K,9,0,7);c.stroke()}c.drawImage(inks.mount(now),0,0)}
  else if(part===1){c.strokeStyle=grey;c.lineWidth=3;for(let i=0;i<13;i++){const x=at[0]+(i-6)*30;c.beginPath();c.moveTo(x,72);c.lineTo(x,324);c.stroke()}c.strokeStyle='#6d828d';c.lineWidth=2;for(const l of loops){c.beginPath();for(let i=0;i<l.length;i+=2)c.lineTo(at[0]+l[i]*1.5,at[1]-l[i+1]*1.5);c.closePath();c.stroke()}c.drawImage(inks.plate(now),0,0)}
  else if(tone==='inside'){held(c,...at,.53*K*.92,open);c.drawImage(inks.inside(now),0,0)}
  else{const bad=tone==='bad';jaws(c,.59*K*.92,236,bad?amber:grey);c.strokeStyle=bad?amber:white;c.lineWidth=11;c.beginPath();c.ellipse(...at,(bad?.55:.54)*K*.92,(bad?.5:.54)*K*.92,0,0,7);c.stroke();if(!bad)c.drawImage(inks.jaws(now),0,0)}
  if(note){const color=tone==='bad'?amber:tone==='ask'?white:mint;c.fillStyle='rgba(5,14,19,.94)';c.fillRect(0,340,W,60);c.fillStyle=color;c.fillRect(0,338,W,3);const t=note.slice(0,Math.ceil(note.length*typed));if(tone==='ok'||tone==='inside'){tick(c,38,370,11,mint);say(c,t,66,371,32,color)}else say(c,t,24,371,32,color)}
 };
 return desk(paint)
}
