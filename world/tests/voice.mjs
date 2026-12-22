// Every recording is used, every line that should speak has a recording, and
// each line still exists word for word in the scene that says it.
import assert from 'node:assert/strict';
import {existsSync,readFileSync,readdirSync} from 'node:fs';
import {voice} from '../src/voice.js';
const at=p=>new URL('../'+p,import.meta.url),used=new Set();
for(const [id,lines] of Object.entries(voice)){const file=readFileSync(at(`src/scenes/${id}.js`),'utf8').replace(/\\'/g,"'");
 for(const [line,[name,words]] of Object.entries(lines)){assert.ok(file.includes(line),`${id} no longer says: ${line}`);assert.ok(existsSync(at(`assets/voice/${name}.mp3`)),`missing recording ${name}`);assert.ok(!used.has(name),`${name} is used twice`);assert.ok(words.length>20&&!/—|–/.test(words));used.add(name)}}
const files=existsSync(at('assets/voice'))?readdirSync(at('assets/voice')).map(f=>f.replace('.mp3','')):[];
assert.deepEqual(files.sort(),[...used].sort());
console.log('Voice: '+used.size+' recordings, each tied to a line that is still said.');
