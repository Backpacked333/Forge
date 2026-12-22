// How to hold a block of metal: how deep the jaws reach (bite, mm) and how hard
// they press (squeeze, kN). Four things can go wrong, and each has its own sum.
//
// Block 114 x 90 x 38 mm: the 28 mm part, 1 mm to skim off and a 9 mm spare
// strip for the jaws. The hardest moment is a 16 mm three-tooth cutter in a
// corner, 6 mm wide and 14 mm deep, 0.12 mm a tooth: 805 N along, 418 N out and
// 227 N up for each square millimetre of 6061 it shears.
export const cut={side:905,up:224,finish:155,cutter:16,wide:6,deep:14};
export const block={x:114,y:90,z:38,strip:9,part:28,kg:1.05};
export const friction=.15;            // steel on sawn aluminium with coolant, assumed low
export const bites={from:.5,to:10,step:.5},squeezes={from:1,to:20,step:1};
export const ticks=25;                // the seat may be 42.000 to 42.025 mm: 25 thousandths
const pull=Math.hypot(cut.side,cut.up);

// Room to spare in each sum. 1 is the edge. Below 1 it fails.
export const slide=(b,F,safe=1)=>2*friction*F*1000/(safe*pull);
// It tips about the top edge of one jaw. The first millimetre of bite is lost to
// the rounded edge and the saw cut.
export const tip=(b,F)=>Math.max(0,F*1000*(b-1)/(cut.side*(block.strip-b+21.6)));
// The cutter runs 1 mm below the part, so the jaws must end lower than that.
export const jaw=(b,air=0)=>(block.strip-b)/(1+air);
// From a finite-element run of this part on its strip: how far the seat goes out
// of round, in thousandths of a millimetre, when the jaws let go.
export const across=(b,F)=>-F*(.904-.064*b),along=(b,F)=>F*(.655-.0467*b);
export const oval=(b,F)=>along(b,F)-across(b,F);
export const spring=(b,F,may=12.5)=>may/oval(b,F);
// Radius of the seat once it is free, at an angle from the long side, in µm off round.
export const seatAt=(t,b,F)=>.5*(along(b,F)*Math.cos(t)**2+across(b,F)*Math.sin(t)**2);
export const spent=(b,F)=>Math.min(ticks,Math.round(oval(b,F)));

// What happens on an ordinary day. weak below 1 is a dirty jaw or an uneven saw
// cut. The tipping sum leaves out the friction that helps to hold the lifting
// side down; here it is worth 15%. The seat counts as spoiled once the squeeze has
// used half the ticks, because heat and a worn cutter need the rest.
export function happens(b,F,weak=1){
 if(slide(b,F)*weak<1)return 'slides';
 if(tip(b,F)*1.15*weak<1)return 'tips';
 if(jaw(b)<=1)return 'hits';
 if(spring(b,F)*weak<1)return 'springs';
 return 'holds'
}
// The same four sums as answers: how many times over it grips and stands against the
// push, how far the cutter passes above the jaws (mm), how oval the seat springs and
// how oval it may be (thousandths of a millimetre).
export const checks=(b,F,weak=1)=>({slide:slide(b,F)*weak,tip:tip(b,F)*1.15*weak,clear:block.strip-1-b,bend:oval(b,F),may:12.5*weak});
// What FORGE asks for before it says yes: half the friction, 1 mm of clear air
// over the jaw, and no more than 8 of the 25 ticks.
export const margin=(b,F)=>Math.min(slide(b,F,2),tip(b,F),jaw(b,1),spring(b,F,8));
export const safe=(b,F)=>margin(b,F)>=1-1e-9;

// Every grip on the floor: 20 bites by 20 squeezes. Each block is a little
// different, always the same way for the same place on the floor.
const luck=n=>{const s=Math.sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s)};
export function everyGrip(){
 const out=[];for(let j=0;j<20;j++)for(let i=0;i<20;i++){const b=bites.from+i*bites.step,F=squeezes.from+j*squeezes.step,weak=1-.16*luck(j*20+i);out.push({i,j,n:j*20+i,b,F,weak,ends:happens(b,F,weak),margin:margin(b,F),safe:safe(b,F)})}
 return out
}
export const best=()=>everyGrip().reduce((a,g)=>g.margin>a.margin?g:a);
// Would it still hold with oil on the jaws, which is half the friction?
export const oily=g=>g.ends==='holds'&&slide(g.b,g.F,2)*g.weak>=1;
// Hard to rough, then half of it for the light last cuts, which push with 155 N.
export const plan={bite:6.5,rough:8,finish:4};
export const holdsFinish=(F=plan.finish)=>2*friction*F*1000/cut.finish;
