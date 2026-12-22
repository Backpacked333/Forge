"""Things that move in the great hall: the crane, job packets, the wall board, the two-key
lock, the conveyor and the crate. Writes hall-props.glb. Metres, X along the hall, Z up;
every node's origin is where it is held or hung (see the end of the file)."""
from kit import *
fresh(); rnd = np.random.default_rng(4)
XP, YP, YN = (0, 90, 0), (-90, 0, 0), (90, 0, 0); OUTS = []
def node(name, objs, pivot=(0, 0, 0)):
    p = Vector(pivot); o = join([q for q in objs if q], name); o.data.transform(Matrix.Translation(-p)); o.location = (0, 0, 0); OUTS.append(o); return o
def text(s, at, size, m='dark', rot=(90, 0, 0), align='CENTER'):
    cu = bpy.data.curves.new('t', 'FONT'); cu.body = s; cu.size = size; cu.align_x = align; cu.align_y = 'CENTER'; cu.resolution_u = 3
    o = bpy.data.objects.new('t', cu); bpy.context.collection.objects.link(o); bpy.context.view_layer.update(); me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o)
    o = bpy.data.objects.new('t', me); bpy.context.collection.objects.link(o); me.materials.clear(); me.materials.append(mat(m)); return place(o, at, rot)
def bolt(at, r=.012, rot=(0, 0, 0), m='steel'): return lathe([(0, 0), (r, 0), (r, r*.7), (0, r*.7)], at, m, 6, rot, smooth=20)
def nuts(at, r=.05, n=8): return None

# Crane: two girders across the hall (Y), 26.1 m apart on rails whose top is at z 8.04.
Y1, RT = 13.05, 8.04; S = []
for x in (-.85, .85):
    S.append(box((.42, 2*Y1 - .5, .92), (x, 0, 8.62), 'yellow', .012, 2)); S += [box((.5, 2*Y1 - .5, .025), (x, 0, z), 'yellow', .004, 1) for z in (8.16, 9.09)]
    S.append(box((.05, 2*Y1 - .8, .05), (x, 0, 9.125), 'bright', .004, 1))
    S += [box((.012, .06, .86), (x + s*.216, y, 8.62), 'yellow', 0, 1) for s in (-1, 1) for y in np.arange(-11.4, 11.5, 1.9)]
for s in (-1, 1): # end trucks, wheels, motors, buffers
    y = s*Y1; S.append(box((3.6, .34, .42), (0, y, 8.32), 'yellow', .014, 2)); S.append(box((.6, .36, .5), (0, y, 8.6), 'yellow', .01, 2))
    for x in (-1.45, 1.45):
        S += [cyl(.17, .1, (x, y - .05, RT + .17), 'cast', .01, 32, YP), cyl(.19, .02, (x, y - .07, RT + .17), 'steel', .003, 32, YP), cyl(.19, .02, (x, y + .05, RT + .17), 'steel', .003, 32, YP)]
        S += [box((.2, .1, .12), (x*1.31, y, 8.3), 'rubber', .02, 2), cyl(.09, .42, (x*.62, y - s*.2, 8.3), 'blue', .01, 24, YN if s > 0 else YP), cyl(.075, .05, (x*.62, y - s*.62, 8.3), 'dark', .006, 24, YN if s > 0 else YP)]
S += [text('32 t', (-1.066, y, 8.62), .52, 'dark', (90, 0, -90)) for y in (-7., 7.)] + [text('32 t', (1.066, y, 8.62), .52, 'dark', (90, 0, 90)) for y in (-7., 7.)]
# Walkway on one side with a hand rail, and a cable on its track.
S.append(box((.5, 2*Y1 - 1.2, .03), (1.36, 0, 8.2), 'steel', .003, 1)); S += [box((.03, .03, .9), (1.58, y, 8.65), 'yellow', .002, 1) for y in np.arange(-12, 12.1, 2.)] + [box((.03, 24.4, .03), (1.58, 0, z), 'yellow', .002, 1) for z in (8.7, 9.1)]
S.append(box((.04, 25, .06), (-1.3, 0, 9.02), 'steel', .003, 1))
node('crane_bridge', S)
# Trolley: frame, drum, motor, wheels.
S = [box((2.1, .14, .16), (0, s*.62, 9.27), 'charcoal', .006, 2) for s in (-1, 1)] + [box((.14, 1.38, .16), (s*.98, 0, 9.27), 'charcoal', .006, 2) for s in (-1, 1)]
S += [cyl(.2, 1.1, (-.55, .05, 9.33), 'steel', .01, 40, XP)] + [ring(.2, .212, .03, (-.5 + i*.05, .05, 9.33), 'oxide', .002, 32, XP) for i in range(20)] + [cyl(.26, .05, (x, .05, 9.33), 'charcoal', .004, 40, XP) for x in (-.6, .55)]
S += [cyl(.14, .42, (.62, .05, 9.33), 'blue', .012, 32, XP), box((.34, .4, .34), (-.8, .05, 9.33), 'blue', .02, 3), box((.4, .3, .22), (.3, -.45, 9.4), 'charcoal', .012, 2)]
S += [cyl(.1, .06, (x - .03, y, 9.24), 'cast', .006, 28, XP) for x in (-.85, .85) for y in (-.5, .5)]
node('crane_trolley', S)
# Hook block: sheaves in a yellow case, a forged hook. Origin at the throat of the hook.
S = [box((.5, .24, .46), (0, 0, .62), 'yellow', .05, 4), box((.51, .245, .1), (0, 0, .62), 'dark', .004, 1)] + [cyl(.2, .03, (x, -.0, .82), 'steel', .004, 40, XP) for x in (-.12, -.05, .02, .09)]
pts = [(0, 0, .42), (0, 0, .3)] + [(-.115*math.cos(a), 0, .1 - .115*math.sin(a) + .0) for a in np.linspace(-1.2, 3.5, 14)]
S += [cyl(.055, .14, (0, 0, .3), 'steel', .01, 24), tube([(0, 0, .34), (0, 0, .24), (.03, 0, .19), (.105, 0, .12), (.125, 0, .03), (.09, 0, -.06), (.0, 0, -.1), (-.09, 0, -.065), (-.12, 0, .01), (-.115, 0, .06)], .042, 'steel', 14)]
node('crane_hook', S)
# Spreader: a beam with an eye. Slings are drawn by the page. Origin at the eye.
S = [box((7.4, .22, .3), (0, 0, -.62), 'yellow', .01, 2), box((7.42, .3, .02), (0, 0, -.47), 'yellow', .003, 1), box((7.42, .3, .02), (0, 0, -.78), 'yellow', .003, 1), ring(.07, .12, .05, (0, .025, 0), 'steel', .006, 28, YN)]
S += [tube([(0, 0, -.08), (s*1.5, 0, -.46)], .016, 'steel', 8) for s in (-1, 1)] + [box((.1, 3.2, .16), (s*3.5, 0, -.72), 'yellow', .008, 2) for s in (-1, 1)] + [ring(.03, .055, .03, (s*3.5, t*1.5 + .015, -.84), 'steel', .004, 20, YN) for s in (-1, 1) for t in (-1, 1)]
node('spreader', S)
# A job packet: a cardboard box, tape, the order sheet in its pocket. Origin under it.
S = [box((.42, .32, .2), (0, 0, .1), 'card', .006, 2), box((.4205, .045, .2006), (0, 0, .1), 'cardtape', .006, 2), box((.15, .11, .002), (.09, -.085, .2008), 'white', 0, 1), box((.002, .13, .08), (.2108, .02, .11), 'white', 0, 1), box((.1, .012, .001), (.09, -.055, .202), 'dark', 0, 1), box((.12, .004, .001), (.09, -.085, .202), 'dark', 0, 1), box((.12, .004, .001), (.09, -.1, .202), 'dark', 0, 1)]
node('packet', S)
# Roller conveyor, 2 m of it. Origin on the floor in the middle.
S = [box((2., .045, .11), (0, s*.3, .62), 'charcoal', .004, 1) for s in (-1, 1)] + [cyl(.028, .55, (x, -.275, .645), 'steel', .002, 14, YP) for x in np.arange(-.93, .95, .1333)] + [box((.05, .05, .58), (x, s*.28, .29), 'charcoal', .003, 1) for x in (-.8, .8) for s in (-1, 1)] + [box((.04, .52, .04), (x, 0, .2), 'charcoal', .003, 1) for x in (-.8, .8)]
node('roller', S)
# The board: a frame hung on the wall, 4.6 x 2 m. The page draws its face. Origin in the middle of the face.
S = [box((4.8, .14, .1), (0, .06, s*1.05), 'charcoal', .008, 2) for s in (-1, 1)] + [box((.1, .14, 2.2), (s*2.35, .06, 0), 'charcoal', .008, 2) for s in (-1, 1)] + [box((4.7, .02, 2.1), (0, .1, 0), 'dark', 0, 1)] + [box((.05, .3, .05), (s*1.8, .2, .9), 'steelwork', .003, 1) for s in (-1, 1)]
node('board', S)
# Key panel: a thick machined plate, two lock barrels, two lamps, four screws. 0.36 x 0.2 m, faces -Y.
S = [box((.36, .03, .2), (0, .015, 0), 'charcoal', .008, 4), box((.33, .004, .17), (0, -.001, 0), 'alu', .002, 2)] + [lathe([(0, 0), (.0065, 0), (.007, .001), (.007, .003), (.0055, .0045), (.0035, .0045), (.003, .002), (0, .002)], (x, -.003, z), 'steel', 24, YN) for x in (-.15, .15) for z in (-.07, .07)]
for x in (-.075, .075): S += [lathe([(.0165, 0), (.029, 0), (.029, .003), (.027, .006), (.0195, .006), (.0175, .004), (.0165, .004)], (x, -.003, 0), 'steel', 64, YN, close=True)]
node('lock', S)
S = [lathe([(0, 0), (.0163, 0), (.0163, .0036), (.0155, .0044), (0, .0044)], (0, 0, 0), 'brass', 56, YN), box((.0032, .0012, .011), (0, -.0044, 0), 'dark', 0, 1), box((.0058, .0012, .0028), (0, -.0044, .0035), 'dark', 0, 1)]
node('barrel', S) # turns with its key
def key(m):
    b = prism([(.011*math.cos(a)*1.15, .011*math.sin(a)) for a in np.linspace(0, math.tau, 40, endpoint=False)], .0026, (0, 0, 0), m, .0006, 2, (0, 0, 0))
    return b
# Key: bow, blade with cuts, standing out along -Y with its flat upright. Origin at the lock's face.
o = prism([(-.0105, -.026), (-.0125, -.032), (-.0125, -.042), (-.0085, -.05), (.0085, -.05), (.0125, -.042), (.0125, -.032), (.0105, -.026), (.0045, -.0235), (.0045, -.004), (-.0045, -.004), (-.0045, -.0235)], .0028, (0, 0, -.0014), 'keymetal', .0006, 2, (0, 0, 0), 'bow', [[(.0045*math.cos(a), -.0425 + .0038*math.sin(a)) for a in np.linspace(0, math.tau, 24, endpoint=False)]])
S = [o, ring(.0155, .0178, .0018, (0, -.0585, 0), 'steel', .0004, 40, XP)]; k = join(S, 'key'); k.data.transform(Matrix.Rotation(math.radians(90), 4, 'Y')); OUTS.append(k)
# The crate: a pine box on runners, 4.2 x 2.1 x 1.9 m, slats with gaps, its lid apart. Origin on the floor in the middle.
L, D, H = 4.2, 2.1, 1.9; S = [box((L, .1, .12), (0, y, .06), 'pine', .004, 1) for y in (-.85, 0, .85)] + [box((.14, D, .035), (-L/2 + .07 + i*.1575*1.0, 0, .138), 'pine', .003, 1) for i in range(27)]
for s in (-1, 1):
    for i in range(9): S.append(box((L, .025, .16), (rnd.uniform(-.006, .006), s*(D/2 - .012), .25 + i*.186), 'pine', .003, 1)); S.append(box((.025, D - .06, .16), (s*(L/2 - .012), 0, .25 + i*.186), 'pine', .003, 1))
    for x in (-L/2 + .06, -.7, .7, L/2 - .06): S.append(box((.11, .03, H - .16), (x, s*(D/2 + .016), .16 + (H - .16)/2), 'pine', .003, 1))
    for y in (-.98, 0, .98): S.append(box((.03, .1, H - .16), (s*(L/2 + .016), y, .16 + (H - .16)/2), 'pine', .003, 1))
    for x in (-L/2 + .06, -.7, .7, L/2 - .06): S += [bolt((x + a, s*(D/2 + .031), z), .007, YN if s < 0 else YP) for a in (-.03, .03) for z in (.25, .62, 1.0, 1.37, 1.74)]
S += [box((.62, .003, .4), (-.0, -(D/2 + .0265), 1.05), 'cardtape', 0, 1)] if False else []
node('crate', S)
S = [box((L + .06, .15, .025), (0, -D/2 + .075 + i*.1625, 0), 'pine', .003, 1) for i in range(13)] + [box((.1, D + .04, .035), (x, 0, .03), 'pine', .003, 1) for x in (-1.8, -.6, .6, 1.8)]
node('crate_lid', S)
print('props', {o.name: tris([o]) for o in OUTS})
export('/tmp/claude-0/s/183803141104/scratchpad/hall/props-raw.glb', OUTS)
import subprocess
subprocess.run(['/tmp/claude-0/s/183803141104/scratchpad/hall/node_modules/.bin/gltfpack', '-i', '/tmp/claude-0/s/183803141104/scratchpad/hall/props-raw.glb', '-o', OUT + '/hall-props.glb', '-cc', '-kn', '-km', '-vpf', '-vp', '16', '-vn', '8'])
