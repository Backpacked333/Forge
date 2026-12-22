// The FORGE light. Lamps are white, a little cool, wherever a scene puts them.
// Only two colours carry meaning: mint is what FORGE knows, amber is trouble.
export const mint=0x35dfc0,amber=0xffa14a;
const lum=c=>c.r*.2126+c.g*.7152+c.b*.0722;
export function neutral(scene){
 const lights=[];scene.traverse(o=>{if(o.isLight&&!o.userData.signal)lights.push(o)});
 return ()=>{for(const l of lights){const y=lum(l.color);l.color.setRGB(y*.94,y,y*1.05);if(l.groundColor){const g=lum(l.groundColor);l.groundColor.setRGB(g*.92,g,g*1.08)}}}
}
