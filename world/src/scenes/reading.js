// A reading that counts to its value like a real gauge does, instead of jumping there.
//   const r=makeReading();r.set(41.98);r.update(dt)      r.value is what it shows now
export function makeReading(){
 let want=0,now=0,ticked=0;
 return {set(v,at){want=v;if(at||!now)now=at?v:v-.06},get value(){return now},get want(){return want},get busy(){return Math.abs(want-now)>.0004},
  update(dt){const d=want-now;if(!d)return false;const s=Math.max(.006,Math.abs(d)*4.2)*dt;now=Math.abs(d)<=s?want:now+Math.sign(d)*s;const t=Math.round(now*1000);if(t!==ticked){ticked=t;return true}return false}}
}
