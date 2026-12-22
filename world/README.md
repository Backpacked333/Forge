# FORGE World

One broken part, followed from a stopped wind turbine, through a mill that listens, to a place nothing can be delivered. It runs live in the browser at `/world/`. Nothing in it is a video.

## Layout

| Path | What it holds |
|---|---|
| `src/main.js` | The journey: one canvas, one camera, one scene at a time, words, numbers, controls, input |
| `src/scenes/list.js` | The scenes, in order. Each is its own file, fetched when the visitor gets near |
| `src/scenes/<id>.js` | One scene. Exports `make(ctx)` |
| `src/sim/` | The arithmetic, with no drawing code. Tests run these files on their own |
| `src/engine/` | Lens and film (`post.js`), surfaces, camera, loading, sound |
| `src/engine/forge.js` | The FORGE stage: light, grid floor, marked places, lines that fill, ours in white and mint, theirs in graphite |
| `src/engine/plant.js` | The machines of the original hall, one call each |
| `models/*.py` | Blender scripts that model the objects kept as files, and bake their light |
| `src/voice.js` | What the narrator says, keyed by the line on screen. Recordings are in `assets/voice/` |
| `credits.mjs` | Gathers `assets/CREDITS-*.md` into `/world/credits.html` |
| `assets/` | What those scripts write: `.glb` models, `.webp` baked light, `.hdr` surroundings |

`node world/build.mjs` writes `dist/world/`. `--dev` skips minifying. `ONLY=cut,hold` builds just those scenes. `WORLD_OUT=/some/dir` writes elsewhere.

## A scene

```js
export async function make(ctx){
 return {
  scene, shots:{wide:shotOf(eye,at,fov,{shift,up,tall})}, start:'wide', limits:{x,y,zoom},   // how far a hand can swing the camera
  look,                    // overrides of look0 in post.js, or a function returning them
  hero(){},                // world position of the part: the next place opens from there
  focus(cam){},            // distance to what should be sharp
  back:{how,hard,worth,links:[[text,url]]},   // the "How it works" panel, 45 words each at most
  length,                  // seconds before "Play it for me" moves on, if done() was never called (95)
  controls:[{id,type:'range',label,min,max,step,get,set,text,when},{id,type:'button',label,run,text,when,tone}],
  rows(){return [[label,value,'good'|'bad'|'']]},                      // the numbers beside the picture
  pins(){return [{at,text,kind,up}]},                                  // labels hung on things in it
  panel(){return {html,time,vars}},                                    // a plan or a chart under the numbers
  views:{list:[[id,label]],get(){},set(id){}},                         // where to stand, top right
  enter({from}){}, update(dt,time){}, exit(){}, dispose(){}, async leave(to){},       // leave may play a closing move of up to 2 s
  grab(p){return {move(p){},up(p){}}},   // the hand took hold of something, or null to swing the camera
  press(p){}, hover(p){return cursor}, wheel(d,pinch){return true if used}, key(e){return true if used}
 }
}
```

`tone` on a button is `'main'` (mint, the one thing to do now), `'warn'` (amber, it shows what goes wrong) or nothing. It can be a function. While a mint button is on screen, Next steps back.

`pins()` lists the most important first: a label that would cover an earlier one, the words or the edge of the window gives way.

In `shotOf`, `shift` moves the picture sideways and up as a share of the window. The camera already makes room for the words on a wide window, so `shift` 0 is the middle of what is left. On a tall screen `up` lifts it clear of the words and `tall` says how far the camera backs away.

`p` has `x,y` (-1 to 1), `px,py,dx,dy` in pixels and `p.ray`, a ready `Raycaster`.

`ctx` gives: `say(line,hint)`, `hint(text)`, `stamp(text)` (one line in the "How it works" panel), `done()` (the act is finished), `next()`, `go(id)`, `idle()` seconds since anyone touched anything (counted in frames, so a slow load is not boredom), `film` (true while it plays by itself), `store` (kept between scenes), `eye` (the camera: `cut`, `go(shot,seconds)`, `limit`), `sound` (`play`, `loop`, `hiss`, `note`, `hit`, `ring`, `thud`, `tick`), `room` (shared shader values), `rend`, `small` (phone), `still` (reduced motion).

Two scenes hand over keys: `store.keys` is `{plan,alone}`, earned in `software` and `cells`, read by `doors` and `hall`.

`rend.compileAsync(scene,camera)` builds shaders for the picture they will be drawn into, so call it for any second scene you switch to. A texture drawn for one scene only gets `userData.once=true`, and is thrown away with it. Keep the number of lights fixed after loading and change their strength instead: a different count rebuilds every material. `surface(name,{wear,tint,bump,brush,scale})` takes those amounts as values, so many materials share one program. Give a `key` to any material with its own `vertex` or `fragment` code.

Open `/world/?scene=hold` for one place, `?film` to have it play, and `?still` to hold every frame until a test calls `forge.step(n)`.

## House rules

- One verb a scene, done with the hand on the object. A wrong try looks and sounds wrong and is never punished.
- One line of words at a time, 14 words at most, in plain English.
- Nobody touches anything: a hint at 8 seconds, and at 14 the scene does it slowly by itself.
- Every number is worked out in `src/sim/`, linked to a source, or called an assumption.
- Right is quieter than wrong.
- FORGE has no face, orb or hologram. When it acts, a light or a mint line goes to what it is looking at.
- It has to look like FORGE: near-black halls, white and graphite machines, and two signal colours only. Mint is known or right, amber is trouble. No wood, paper or brass.
- Numbers go in `rows()`, or hang on the thing they measure with `pins()`.
- A control that does nothing at this moment is hidden with `when()`.

## Making models

`models/kit.py` wraps Blender's Python module. Run a script with a Python that has `bpy`, for example `python world/models/inside.py`. Shapes are in metres. Give edges a radius, name the material and let `src/engine/surfaces.js` do the rest. `lightmap()` and `panorama()` bake with Cycles.
