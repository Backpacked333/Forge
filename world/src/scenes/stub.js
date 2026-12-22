import * as T from 'three';
import {shotOf} from '../engine/camera.js';
// Stands in for a scene that is not part of this build.
export async function make(ctx){const scene=new T.Scene();scene.background=new T.Color(0x0b0d10);return {scene,shots:{a:shotOf([0,1,4],[0,0,0])},start:'a',enter(){ctx.say('This scene is not in this build.')},update(){}}}
