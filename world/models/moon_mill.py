"""Inside the workshop on the Moon: one small mill in a pressurised drum.
The part's base sits at the origin and the drum lies along Y, its big round
window towards the camera (-Y). Writes moon-mill.glb, its light, and what the part sees.
The Sun comes in through the window; everything else is one warm lamp."""
from kit import *
fresh(); rnd = np.random.default_rng(5); S = []
R, AX, Yf, Yb = 1.2, .16, -1.0, 1.5           # drum radius, its middle's height, the two ends
FW, BW = (0., .27, .42), (.12, .46, .30)      # windows: x, height, radius
SURFACE['quilt'] = ((.62, .61, .57), 0, .9); SURFACE['foil'] = ((.8, .78, .74), 1, .3); SURFACE['orange'] = ((.7, .22, .03), 0, .5)
# Vise with cooled jaws ------------------------------------------------------
for side in (1, -1):
    W = .1; prof = [(0, -.0035), (0, -.008), (-.0035, -.008), (-.0035, -.021), (-.012, -.021), (-.012, -.034), (.052, -.034), (.052, -.016), (.044, -.012), (.02, -.012), (.011, -.0035)]
    o = prism(prof, W, m='ground', r=.0006, seg=2, name='jaw'); o.data.transform(Matrix(((0, 0, 1, -W / 2), (side, 0, 0, side * .046), (0, 1, 0, 0), (0, 0, 0, 1))))
    if side < 0: o.data.flip_normals()
    S.append(o); S += [box((.0024, .0011, .0034), (-.0475 + i * .00413, side * .0461, -.0058), 'steel', .0002, 1) for i in range(24)]
    S += [bolt((x, side * .078, -.0135), .0042) for x in (-.034, .034)]
    # Copper lines carry the heat out through the jaws: there is no air outside to take it.
    for k, z in enumerate((-.0195, -.0275)):
        S += [tube([(-.05, side * .088, z), (-.062, side * .09, z), (-.075, side * .1, z - .004), (-.085, side * (.125 + .012 * k), -.05), (-.1, side * (.15 + .012 * k), -.09), (-.16, side * (.17 + .012 * k), -.112), (-.25, side * (.18 + .012 * k), -.115)], .0032, 'copper', 12)]
        S += [lathe([(0, 0), (.0062, 0), (.0062, .009), (.0045, .0095), (.0045, .012), (0, .012)], (-.05, side * .088, z), 'brass', 6, (0, -90, 0), smooth=20)]
    S += [box((.05, .0006, .004), (0, side * .0985, -.024), 'dark', 0)]
S += [box((.118, .216, .034), (0, 0, -.053), 'ground', .003, 3), box((.104, .21, .012), (0, 0, -.031), 'steel', .001), cyl(.0075, .23, (0, -.115, -.05), 'bright', rot=(-90, 0, 0)), lathe([(0, 0), (.011, 0), (.012, .001), (.012, .009), (0, .009)], (0, -.108, -.05), 'oxide', 6, (90, 0, 0), smooth=20)]
S += [bolt((x, y, -.036), .0045) for x in (-.05, .05) for y in (-.094, .094)]
S += [box((.16, .235, .02), (0, 0, -.081), 'ground', .002), *[bolt((x, y, -.071), .0055) for x in (-.07, .07) for y in (-.1, 0, .1)]]
# Table with slots, a cast bed, an open-sided column on the left -------------
top = box((.62, .33, .034), (.03, 0, -.119), 'ground', .002, 2)
for y in (-.11, -.04, .04, .11): cut(top, box((.8, .0105, .02), (.03, y, -.1035), 'ground', 0))
S += [top, box((.6, .3, .05), (.03, 0, -.16), 'cast', .006, 3), box((.5, .42, .11), (.0, .02, -.24), 'cast', .014, 4), box((.8, .72, .2), (-.02, .05, -.42), 'paint', .02, 5)]
S += [box((.5, .03, .02), (0, y, -.18), 'bright', .002) for y in (-.12, .16)] + [box((.06, .06, .035), (x, y, -.18), 'dark', .004) for x in (-.18, .2) for y in (-.12, .16)]
col = prism([(-.13, -.14), (.13, -.14), (.15, -.1), (.15, .16), (-.15, .16), (-.15, -.1)], 1.05, (-.02, .42, -.33), 'paint', .02, 5); S.append(col)
S += [box((.035, .02, .8), (x, .272, .1), 'bright', .002) for x in (-.1, .06)] + [bolt((x, .262, z), .0045, (90, 0, 0)) for x in (-.1, .06) for z in np.arange(-.24, .48, .08)]
S += [cyl(.012, .8, (-.02, .255, -.28), 'bright', n=24), box((.09, .05, .05), (-.02, .26, .52), 'dark', .006)]
S += [box((.012, .3, .5), (.142, .44, .05), 'charcoal', .004), *[bolt((.149, y, z), .005, (0, 90, 0)) for y in (.32, .56) for z in (-.17, .27)]]
# Tool ring at the right, blanks close to shape on a rack, a small arm on a rail.
S += [cyl(.13, .025, (.42, .33, .03), 'charcoal', .004, 64, (0, -90, 0)), cyl(.035, .06, (.45, .33, .03), 'ground', .003, 40, (0, -90, 0)), box((.12, .1, .5), (.5, .36, -.22), 'paint', .01, 3)]
for i in range(8):
    a = math.radians(i * 45 + 22); y, z = .33 + .105 * math.cos(a), .03 + .105 * math.sin(a)
    S += [lathe([(0, 0), (.011, 0), (.011, .02), (.02, .021), (.02, .032), (.013, .033), (.009, .06), (0, .06)], (.395, y, z), 'ground', 28, (0, -90, 0)), cyl(.0035 + .002 * (i % 3), .035, (.335, y, z), 'carbide', .0003, 14, (0, -90, 0))]
S += [box((.03, .5, .02), (-.78, -.05, z), 'steel', .003) for z in (-.12, .06, .24)] + [box((.03, .03, .62), (-.79, y, .0), 'dark', .004) for y in (-.28, .18)]
for k, z in enumerate((-.108, .072, .252)):
    for i in range(4 if k else 3): S.append(box((.098, .1, .037), (-.73 + .004 * float(rnd.normal()), -.24 + i * .115 + .004 * float(rnd.normal()), z + .02), 'alu', .001, rot=(0, 0, float(rnd.normal(0, 2)))))
base = (.52, -.18, -.3)
S += [box((.09, .85, .04), (.52, -.05, -.34), 'steel', .004), box((.02, .85, .012), (.49, -.05, -.314), 'bright', .001), box((.02, .85, .012), (.55, -.05, -.314), 'bright', .001), box((.16, .18, .03), base, 'dark', .006, 3), cyl(.06, .1, (.52, -.18, -.285), 'paint', .008, 48), cyl(.055, .04, (.52, -.18, -.185), 'charcoal', .004, 48)]
S += [cyl(.048, .15, (.445, -.18, -.12), 'paint', .01, 40, (0, 90, 0)), prism([(-.045, -.045), (.045, -.045), (.036, .32), (-.036, .32)], .07, (.49, -.18, -.12), 'paint', .014, 4, (90, 0, 74), name='arm'), cyl(.05, .1, (.47, -.24, .18), 'charcoal', .006, 40, (0, 90, 0))]
S += [cyl(.032, .28, (.53, -.24, .18), 'paint', .008, 36, (-20, -78, 0)), cyl(.028, .06, (.25, -.31, .235), 'charcoal', .004, 32, (-20, -78, 0)), box((.05, .07, .035), (.19, -.325, .247), 'dark', .005, 3, (0, 12, 0)), box((.05, .012, .02), (.145, -.35, .256), 'alu', .001, rot=(0, 12, 0)), box((.05, .012, .02), (.145, -.3, .256), 'alu', .001, rot=(0, 12, 0))]
S += [tube([(.6, -.18, -.25), (.63, -.2, -.05), (.6, -.24, .16), (.5, -.27, .26), (.36, -.29, .28), (.22, -.31, .28)], .009, 'rubber', 12)]
# The drum: ribs, quilted lining between them, two windows, a hatch.
def wall_at(a, r): return (r * math.sin(a), AX + r * math.cos(a))
bays = np.linspace(Yf, Yb, 6)
for y0, y1 in zip(bays, bays[1:]):
    for k in range(18): # one quilted pad a panel, slightly puffed
        a0 = (k + .5) / 18 * math.tau; bm = bmesh.new(); n = 6; g = []
        for i in range(n + 1):
            row = []
            for j in range(n + 1):
                u, v = i / n, j / n; puff = .035 * (max(0, 4 * u * (1 - u)) * max(0, 4 * v * (1 - v))) ** .35; a = a0 + (u - .5) * math.tau / 18 * .97; x, z = wall_at(a, R - .012 - puff); row.append(bm.verts.new((x, y0 + .03 + v * (y1 - y0 - .06), z)))
            g.append(row)
        for i in range(n):
            for j in range(n): bm.faces.new((g[i][j], g[i + 1][j], g[i + 1][j + 1], g[i][j + 1]))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces); o = solid(bm, 'pad', 'quilt')
        for p in o.data.polygons: p.use_smooth = True
        if o.data.polygons[0].normal.dot(Vector((-math.sin(a0), 0, -math.cos(a0)))) < 0: o.data.flip_normals()
        S.append(o)
def hoop(r0, r1, y, w, m, c=.004, n=96): return lathe([(r0 + c, 0), (r1, 0), (r1, w), (r0 + c, w), (r0, w - c), (r0, c)], (0, y + w, AX), m, n, (90, 0, 0), close=True)
S += [hoop(R - .07, R + .02, y - .02, .04, 'alu') for y in bays[1:-1]]
def endcap(y, win, m='paint'): # a flat wall with a round hole and a heavy ring
    x, z, r = win; o = prism([(1.21 * math.cos(a), AX + 1.21 * math.sin(a)) for a in np.linspace(0, math.tau, 97)[:-1]], .03, (0, y + (.03 if y < 0 else 0), 0), m, 0, rot=(90, 0, 0), holes=[(x, z, r)]); S.append(o)
    k = 1 if y < 0 else -1; d = y + (.03 if y < 0 else -.03)
    S.append(lathe([(r - .02, 0), (r + .075, 0), (r + .075, .022), (r + .06, .034), (r + .004, .034), (r - .02, .012)], (x, d, z), 'steel', 128, (-90 * k, 0, 0), smooth=26, close=True)); S.append(lathe([(r - .012, .0), (r + .012, .0), (r + .012, .02), (r - .012, .02)], (x, d + .02 * k, z), 'rubber', 128, (-90 * k, 0, 0), close=True))
    for i in range(20): a = i / 20 * math.tau; S.append(bolt((x + (r + .043) * math.cos(a), d + .032 * k, z + (r + .043) * math.sin(a)), .0085, (-90 * k, 0, 0), 'steel'))
endcap(Yf, FW); endcap(Yb, BW)
# Back wall furniture: a gauge, pipes, straps, boxes.
S += [box((.34, .09, .46), (-.62, Yb - .06, .2), 'charcoal', .01, 3), box((.28, .012, .2), (-.62, Yb - .108, .3), 'dark', .003), *[cyl(.018, .012, (-.71 + i * .06, Yb - .105, .09), 'brass', .001, 24, (90, 0, 0)) for i in range(4)]]
for i, z in enumerate((.82, .87, .92)): S.append(tube([(-.95, Yb - .05, z - .5), (-.8, Yb - .05, z - .1), (-.5, Yb - .05, z), (.2, Yb - .05, z), (.6, Yb - .05, z - .1), (.85, Yb - .05, z - .45)], .014, ('copper', 'rubber', 'copper')[i], 14))
S += [box((.36, .1, .3), (.72, Yb - .07, .1), 'paint', .012, 3), box((.05, .02, .1), (.63, Yb - .13, .12), 'yellow', .004), cyl(.05, .5, (.62, Yb - .1, -.72), 'red', .02, 40), cyl(.05, .5, (.76, Yb - .1, -.72), 'teal', .02, 40)]
S += [box((2.0, 2.5, .02), (0, .25, -.64), 'charcoal', .002), box((1.6, .9, .012), (0, -.05, -.46), 'steel', .003)] + [box((1.6, .012, .09), (0, y, -.42), 'steel', .003) for y in (-.5, .4)]
# Cable tray and hoses overhead; the one warm lamp on a jointed arm.
S += [box((.16, 2.3, .012), (-.45, .25, 1.12), 'steel', .002), *[tube([(-.45 + d, -.95, 1.14), (-.45 + d * 1.1, .1, 1.145), (-.45 + d, 1.4, 1.14)], .011, 'rubber', 10) for d in (-.05, -.02, .01, .045)]]
S += [cyl(.03, .05, (-.36, -.2, 1.03), 'dark', .004, 32), tube([(-.36, -.2, 1.04), (-.36, -.2, .9), (-.34, -.2, .82)], .01, 'steel', 12), tube([(-.34, -.2, .82), (-.4, -.18, .68), (-.37, -.17, .56)], .01, 'steel', 12)]
lampAt, lampTo = Vector((-.345, -.16, .53)), Vector((0, 0, .02)); q = (lampTo - lampAt).to_track_quat('Z', 'Y').to_euler()
shade = lathe([(.016, -.05), (.03, -.045), (.062, .035), (.064, .04), (.061, .04), (.028, -.04), (.014, -.044)], tuple(lampAt), 'orange', 48, name='shade', close=True); shade.rotation_euler = q
bulb = lathe([(0, .012), (.05, .012), (.05, .015), (0, .015)], tuple(lampAt), 'lampWarm', 40, name='bulb'); bulb.rotation_euler = q; S += [shade, bulb]
# A readout beside the vise: the page writes on its face.
S += [box((.012, .012, .1), (.13, .13, -.06), 'steel', .002), box((.092, .022, .05), (.13, .128, .006), 'dark', .005, 3)]
room = join(S, 'mill')
o = box((.08, .0008, .038), (.13, .1165, .006), 'screen', 0, name='readout'); join([o], 'readout')
g1 = lathe([(0, 0), (FW[2], 0), (FW[2], .012), (0, .012)], (FW[0], Yf + .012, FW[1]), 'glass', 96, (90, 0, 0), name='pane'); g2 = lathe([(0, 0), (BW[2], 0), (BW[2], .012), (0, .012)], (BW[0], Yb + .012, BW[1]), 'glass', 96, (90, 0, 0), name='pane2')
# The head that carries the spindle. It moves with the tool, so its origin is the tool's tip.
H = [box((.2, .3, .2), (0, .13, .46), 'paint', .022, 5), box((.17, .12, .1), (0, .24, .36), 'paint', .016, 4), cyl(.066, .1, (0, 0, .555), 'charcoal', .008, 48), cyl(.05, .02, (0, 0, .655), 'dark', .004, 40), *[box((.004, .11, .012), (.1015, .1, .42 + i * .022), 'dark', .0005) for i in range(5)], tube([(.06, .16, .56), (.12, .3, .72), (.05, .45, .85), (-.1, .5, .8)], .016, 'rubber', 14), box((.05, .02, .03), (.0, -.03, .38), 'yellow', .003)]
H += [bolt((x, -.022, z), .006, (90, 0, 0)) for x in (-.08, .08) for z in (.39, .53)]
head = join(H, 'head'); print('triangles', tris())
# Light ---------------------------------------------------------------------
SURFACE['lampWarm'] = SURFACE['lamp']; glow('lampWarm', 60, (1, .62, .3)); sky(color=(.0, .0, .0))
l = bpy.data.lights.new('lamp', 'SPOT'); l.energy = 36; l.color = (1, .66, .36); l.spot_size = math.radians(105); l.spot_blend = .5; l.shadow_soft_size = .04; o = bpy.data.objects.new('lamp', l); bpy.context.collection.objects.link(o); o.location = lampAt + (lampTo - lampAt).normalized() * .05; o.rotation_euler = (lampTo - lampAt).to_track_quat('-Z', 'Y').to_euler()
l = bpy.data.lights.new('sun', 'SUN'); l.energy = 26; l.angle = math.radians(.53); o = bpy.data.objects.new('sun', l); bpy.context.collection.objects.link(o); o.rotation_euler = Vector((.784, .588, -.199)).to_track_quat('-Z', 'Y').to_euler()
area((.84, .84), (FW[0], Yf - .02, FW[1]), (90, 0, 0), 1.1, (1, .99, .97)); area((.6, .6), (BW[0], Yb + .03, BW[1]), (-90, 0, 0), .5, (.96, .98, 1))
g1.hide_render = g2.hide_render = True
if 'look' in sys.argv:
    bpy.ops.import_scene.gltf(filepath=OUT + '/tools.glb')
    for o in meshes():
        if o.name in ('mill4', 'facemill', 'probe', 'drill'): o.hide_render = True
        elif o.name in ('mill10', 'spindle', 'holder', 'head'): o.location = (-.02, .01, .03)
    box((.116, .092, .037), (0, 0, .0105), 'alu', .0003)
    shot('/tmp/forge/moon/mill1.png', (.16, -.62, .2), (.0, 0, .075), 27, (1120, 630), 24, exposure=.4); shot('/tmp/forge/moon/mill2.png', (.5, -4.2, .3), (0, 0, .2), 60, (900, 600), 16, exposure=.4)
else:
    head.hide_render = True
    if 'export' not in sys.argv: panorama(OUT + '/moon-mill.hdr', (0, 0, .06), 512, 128)
    lightmap(room, OUT + '/moon-mill-light.webp', 256 if 'export' in sys.argv else 1024, 2 if 'export' in sys.argv else 128); export(OUT + '/moon-mill.glb', [o for o in bpy.context.scene.objects if o.type == 'MESH'])
