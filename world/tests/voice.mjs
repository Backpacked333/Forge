// Every recording is used, every line that should speak has a recording, and
// each line still exists word for word in the scene that says it.
import assert from 'node:assert/strict';
import {existsSync,readFileSync,readdirSync} from 'node:fs';
import {voice,shape} from '../src/voice.js';
// A number worked out in the scene shows in its code as ${...}.
const plain=code=>shape(code.replace(/\$\{(?:[^{}]|\{[^{}]*\})*\}/g,'#')).replace(/#+/g,'#');
const at=p=>new URL('../'+p,import.meta.url),used=new Set();
for(const [id,lines] of Object.entries(voice)){const file=readFileSync(at(`src/scenes/${id}.js`),'utf8').replace(/\\'/g,"'"),code=plain(file);
 for(const [line,[name,words]] of Object.entries(lines)){assert.ok(code.includes(shape(line)),`${id} no longer says: ${line}`);assert.ok(existsSync(at(`assets/voice/${name}.mp3`)),`missing recording ${name}`);assert.ok(!used.has(name),`${name} is used twice`);assert.ok(words.length>20&&!/—|–/.test(words));used.add(name)}}
const files=existsSync(at('assets/voice'))?readdirSync(at('assets/voice')).map(f=>f.replace('.mp3','')):[];
assert.deepEqual(files.sort(),[...used].sort());
console.log('Voice: '+used.size+' recordings, each tied to a line that is still said.');
