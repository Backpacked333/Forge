import * as T from 'three';
import {buildBank} from '../../../src/banks.js';
import {buildPowder} from '../../../src/powder.js';
import {buildFlex} from '../../../src/flex.js';
import {buildOutbound} from '../../../src/outbound.js';
import {buildRail} from '../../../src/rail.js';
import {buildArm} from '../../../src/arm.js';
import {buildHuman} from '../../../src/human.js';
import {buildCart} from '../../../src/logistics.js';
// The machines of the original FORGE hall, one call each: {root,update(t,state)}.
// They stand on y = 0, face +z and are in metres.
const make={cnc:()=>buildBank('cnc'),laser:()=>buildBank('laser'),metal:()=>buildPowder('metal'),polymer:()=>buildPowder('polymer'),inspect:()=>buildFlex('inspect'),assembly:()=>buildFlex('assembly'),finish:()=>buildFlex('finish'),stock:()=>buildOutbound('stock'),ship:()=>buildOutbound('ship'),rail:buildRail,arm:()=>buildArm(()=>new T.Group()),person:buildHuman,cart:buildCart};
export const kinds=Object.keys(make);
export function machine(kind,x=0,z=0,turn=0){const m=make[kind]();m.root.position.set(x,0,z);m.root.rotation.y=turn;return m}
// Machines that only stand there share the geometry of one, which costs almost nothing.
export function still(m,x=0,z=0,turn=0){const g=m.root.clone(true);g.position.set(x,0,z);g.rotation.y=turn;return g}
