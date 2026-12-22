import * as T from 'three';
// Light for looking closely, the way a machine is lit for its picture: one big warm
// box of light at the front, cool strips behind and above, and nothing anywhere else.
// Each is a small picture of its own surroundings, so a piece can stand in the warm
// one, in the cool one, or in both, and that is how made and bought are told apart.
export const keyDir=new T.Vector3(-.12,.72,.68).normalize();
const card=(dir,w,h,color,power,roll=0)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.ShaderMaterial({side:T.DoubleSide,uniforms:{c:{value:new T.Color(color).multiplyScalar(power)}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 v;uniform vec3 c;void main(){vec2 e=smoothstep(vec2(0.),vec2(.18),v)*smoothstep(vec2(0.),vec2(.18),1.-v);gl_FragColor=vec4(c*e.x*e.y,1.);}',blending:T.AdditiveBlending,depthWrite:false}));m.position.set(...dir).normalize().multiplyScalar(4);m.lookAt(0,0,0);m.rotateZ(roll);return m};
export function makeStudio(rend){
 const pm=new T.PMREMGenerator(rend),shoot=(...cards)=>{const s=new T.Scene();s.background=new T.Color(0,0,0);s.add(...cards);const t=pm.fromScene(s,.012,.1,20);for(const c of cards){c.geometry.dispose();c.material.dispose()}return t};
 // Directions are the hall's: +x towards the camera, +z to the front of the machines.
 const warm=shoot(card([-.62,.18,.78],3.4,4.4,0xffc48a,5.2),card([.75,.72,.42],2.6,.9,0xffd9b0,5,.3),card([.1,.99,.1],3,3,0xffcf9c,1.5),card([.8,-.05,-.55],.8,4,0xffb878,1.3)),
  cool=shoot(card([-.86,.30,-.42],4.6,1.5,0x9cc4ff,4.4),card([.18,.18,-1],.7,5,0xa8ccff,7),card([.0,1,-.35],4,1.2,0xbcd8ff,3),card([-.2,-.1,1],.35,4,0x9cc4ff,1.6),card([1,.02,.1],.5,5,0x7fb0ff,.8));
 const uni={stuW:{value:warm.texture},stuC:{value:cool.texture},studio:{value:0},keyDir:{value:keyDir},keyCol:{value:new T.Color(2.5,1.75,1.05)},near0:{value:new T.Vector3(13,1.3,-8.4)},reach:{value:3.6}};
 return {uni,dispose(){warm.dispose();cool.dispose();pm.dispose()}}
}
export const studioPars='uniform sampler2D stuW,stuC;uniform float studio,reach;uniform vec3 keyDir,keyCol,near0;float gW=1.,gC=1.,gAO=1.,gR=0.,keyShade=1.;\n';
// Laid over a finished hall material: the last word before the colour is written.
export const studioCode=/* glsl */`
if(studio>0.){
 vec3 Nw=inverseTransformDirection(normal,viewMatrix),Vw=inverseTransformDirection(normalize(vViewPosition),viewMatrix),Rw=reflect(-Vw,Nw);float r=max(material.roughness,.05);Rw=normalize(mix(Rw,Nw,r*r));
 vec3 F=EnvironmentBRDF(normal,normalize(vViewPosition),material.specularColor,1.,r);float open=gAO*gAO,nl=max(0.,dot(Nw,keyDir)),under=smoothstep(-1.,.4,Nw.y)*.5+.5;
 vec3 warm=material.diffuseColor*(textureCubeUV(stuW,Nw,1.).rgb*1.2*gAO+keyCol*nl*keyShade)+F*textureCubeUV(stuW,Rw,r).rgb*open*mix(.42,1.,keyShade);
 vec3 cool=material.diffuseColor*textureCubeUV(stuC,Nw,1.).rgb*gAO+F*textureCubeUV(stuC,Rw,r).rgb*open;
 float d=length(vSpot-near0),far=1./(1.+pow(d/reach,3.));
 cool+=gR*vec3(.05,.10,.19)*pow(1.-max(0.,dot(Nw,Vw)),2.5)*open;
 vec3 s=(warm*gW*far+cool*gC*(.18+.82*far))*under+totalEmissiveRadiance;outgoingLight=mix(outgoingLight,s,studio);
}
`;
export function inStudio(m,uni,key='studio'){const was=m.onBeforeCompile,k=m.customProgramCacheKey;m.onBeforeCompile=(s,r)=>{was(s,r);Object.assign(s.uniforms,uni);s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+studioPars).replace('directLight.color*=under*.68;','keyShade=directLight.color.r;directLight.color*=under*.68;').replace('#include <opaque_fragment>',studioCode+'\n#include <opaque_fragment>')};m.customProgramCacheKey=()=>key+k.call(m);return m}
