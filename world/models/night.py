"""The hall the cell stands in at night, the bedside table, and the box the parts leave in.
python models/night.py [look | bake | dawn]   writes night.glb; bake and dawn write night-*.webp

Two sheets of baked light for each thing, one light source in each colour channel,
so the page can turn every window up, down or amber and the bounce comes with it:
 a: red mill 1's window, green mill 2's, blue mill 3's
 b: red the high windows, green the roof lamps, blue the open roller door
The morning is a third sheet in true colour: a low sun through the open door, and the sky.
"""
import cell
from cell import *
nodes, world = cell.nodes, cell.world
X0, X1, Y0, Y1, H = -13.6, 9.6, -6.6, 5.1, 6.7
def hall():
    S = []; m = (X0 + X1) / 2; L = X1 - X0; D = Y1 - Y0
    # Walls: painted block below, sheet above, a long band of steel windows.
    S += [box((L, .25, 3.5), (m, Y1 + .125, 1.75), 'wall', 0), box((L, .25, H - 5.6), (m, Y1 + .125, (H + 5.6) / 2), 'wall', 0), box((L, .02, 1.25), (m, Y1 - .005, .625), 'charcoal', 0)]
    S += [box((L, .10, .06), (m, Y1 - .04, 3.52), 'cast', .006, 1)]
    for x in np.arange(X0 + .6, X1, 1.2): S += [box((.05, .09, 2.1), (x, Y1 + .02, 4.55), 'dark', .004, 1)] + [box((.02, .05, 2.1), (x + .4 * k, Y1 + .02, 4.55), 'dark', 0) for k in (1, 2)]
    S += [box((L, .05, .03), (m, Y1 + .02, z), 'dark', 0) for z in (4.05, 4.58, 5.1)]
    for x in np.arange(X0 + 4.2, X1 - 1, 4.8): S.append(box((.45, .25, 2.2), (x, Y1 + .125, 4.55), 'wall', 0))
    S += [box((L, .25, H), (m, Y0 - .125, H / 2), 'wall', 0), box((L, .02, 1.25), (m, Y0 + .005, .625), 'charcoal', 0), box((.25, D, H), (X1 + .125, (Y0 + Y1) / 2, H / 2), 'wall', 0)]
    # The far wall, with a roller door for the van and a small door for people.
    dy0, dy1, dz = -3.9, .3, 4.1
    S += [box((.25, Y1 - dy1, H), (X0 - .125, (Y1 + dy1) / 2, H / 2), 'wall', 0), box((.25, dy0 - Y0, H), (X0 - .125, (Y0 + dy0) / 2, H / 2), 'wall', 0), box((.25, dy1 - dy0, H - dz), (X0 - .125, (dy0 + dy1) / 2, (H + dz) / 2), 'wall', 0)]
    S += [box((.16, .14, dz), (X0 + .05, y, dz / 2), 'yellow', .006, 1) for y in (dy0 + .02, dy1 - .02)] + [box((.55, dy1 - dy0 + .4, .55), (X0 + .28, (dy0 + dy1) / 2, dz + .30), 'charcoal', .03, 2), box((.3, .3, .4), (X0 + .3, dy1 + .4, dz + .28), 'dark', .02, 2)]
    S += [cyl(.07, 1.1, (X0 + .5, y, 0), 'yellow', .02, 20) for y in (dy0 - .25, dy1 + .25)]
    S += [box((.06, 1.0, 2.1), (X0 + .02, 2.1, 1.05), 'charcoal', .006, 1), box((.03, .92, 2.02), (X0 + .05, 2.1, 1.03), 'blue', .004, 1), box((.05, .10, .02), (X0 + .10, 1.75, 1.05), 'steel', .004), box((.03, .5, .6), (X0 + .06, 2.1, 1.5), 'screen', .004, 1)]
    # Roof: deck, purlins, trusses, columns.
    S += [box((L, D, .1), (m, (Y0 + Y1) / 2, H + .05), 'charcoal', 0)] + [box((L, .07, .18), (m, y, H - .09), 'cast', 0) for y in np.arange(Y0 + .8, Y1, 1.45)]
    def bar(a, b, w=.05, mt='cast'):
        a, b = Vector(a), Vector(b); v = b - a; q = box((w, w, v.length), (a + b) / 2, mt, 0); q.rotation_euler = v.to_track_quat('Z', 'Y').to_euler(); S.append(q)
    for x in (-11.2, -6.4, -1.6, 3.2, 8.0):
        zt, zb = H - .25, H - 1.15; S += [box((.12, D, .10), (x, (Y0 + Y1) / 2, zt), 'cast', 0), box((.12, D, .10), (x, (Y0 + Y1) / 2, zb), 'cast', 0)]; n = 9; w = D / n
        for i in range(n): y = Y0 + i * w; bar((x, y, zb), (x, y + w / 2, zt)); bar((x, y + w / 2, zt), (x, y + w, zb))
        for y in (Y0 + .16, Y1 - .16): S += [box((.24, .02, H), (x, y + s * .12, H / 2), 'cast', .003, 1) for s in (-1, 1)] + [box((.014, .24, H), (x, y, H / 2), 'cast', 0), box((.40, .40, .03), (x, y, .015), 'cast', .004, 1)] + [screw((x + a, y + b, .03), .014) for a in (-.15, .15) for b in (-.15, .15)]
        S += [box((.26, .28, 1.1), (x, Y1 - .16, .55), 'yellow', .004, 1)]
    # Lamp housings, cable tray, a duct with its hangers, pipes, a cable reel.
    for x in (-10.4, -4.8, .8, 6.4):
        for y in (-3.2, 1.2): S += [lathe([(.10, .30), (.12, .30), (.24, .06), (.25, 0), (.235, 0), (.22, .05), (.10, .28)], (x, y, 5.0), 'charcoal', 36, close=True), cyl(.075, .20, (x, y, 5.28), 'dark', .006, 20), tube([(x, y, 5.45), (x, y, 5.7)], .008, 'steel', 6, smooth=1)]
    S += [box((L - 1, .32, .012), (m, 3.9, 4.35), 'steel', 0), box((L - 1, .012, .08), (m, 3.74, 4.39), 'steel', 0), box((L - 1, .012, .08), (m, 4.06, 4.39), 'steel', 0)] + [tube([(X0 + 1, 3.82 + i * .05, 4.38), (m, 3.83 + i * .05, 4.375), (X1 - 1, 3.82 + i * .05, 4.38)], .016, 'rubber', 6, smooth=3) for i in range(5)]
    S += [tube([(X0 + 2, 2.55, 5.05), (m, 2.55, 5.05), (X1 - .4, 2.55, 5.05)], .24, 'steel', 28, smooth=1)] + [ring(.242, .262, .03, (x, 2.55, 5.05), 'steel', .003, 36, XP) for x in np.arange(X0 + 2.4, X1, 1.5)] + [box((.03, .62, .03), (x, 2.55, 4.78), 'cast', 0) for x in np.arange(X0 + 3, X1, 3)]
    for x in MILLS: S.append(tube([(x - .62, MY + 1.8, 3.12), (x - .62, 3.6, 3.14), (x - .62, 3.62, 3.5), (x - .62, 3.4, 4.6), (x - .62, 2.75, 5.0)], .078, 'steel', 20))
    S += [tube([(X0 + .4, Y1 - .12, 3.2), (m, Y1 - .12, 3.2), (X1 - .3, Y1 - .12, 3.2)], .045, 'red', 12, smooth=1), tube([(X0 + .4, Y1 - .10, 3.0), (m, Y1 - .10, 3.0), (X1 - .3, Y1 - .10, 3.0)], .025, 'copper', 10, smooth=1)]
    # Behind the fence: racking with stock, drums, a bench, pallets.
    for x0 in (-12.9, -10.3):
        for x in (x0, x0 + 2.4): S += [box((.09, .07, 3.6), (x, y, 1.8), 'blue', .003, 1) for y in (3.75, 4.65)] + [box((.03, .9, .03), (x, 4.2, z), 'blue', 0) for z in (.5, 1.4, 2.3, 3.2)]
        for z in (.22, 1.45, 2.65):
            S += [box((2.4, .05, .12), (x0 + 1.2, y, z), 'arm', .003, 1) for y in (3.75, 4.65)]
            for k in range(2):
                if rnd.random() < .85: w, h = rnd.uniform(.7, .95), rnd.uniform(.35, .8); S += [box((1.05, .95, .12), (x0 + .65 + k * 1.15, 4.2, z + .13), 'wood', .004, 1), box((w, .8, h), (x0 + .65 + k * 1.15, 4.2, z + .19 + h / 2), 'card', .006, 1), box((w + .004, .05, h + .004), (x0 + .65 + k * 1.15, 4.2, z + .19 + h / 2), 'wood', 0)]
    def drum(x, y, m, z=0): return [lathe([(0, 0), (.285, 0), (.292, .012), (.286, .02), (.286, .29), (.296, .30), (.296, .315), (.286, .325), (.286, .56), (.296, .57), (.296, .585), (.286, .595), (.286, .86), (.292, .87), (.292, .88), (.275, .88), (.272, .862), (0, .862)], (x, y, z), m, 48), cyl(.03, .02, (x + .16, y, z + .862), 'steel', .003, 16)]
    S += drum(-8.6, 1.9, 'blue', .14) + drum(-8.62, 2.6, 'blue', .14) + drum(-9.3, 2.25, 'charcoal', .14) + [box((1.3, 1.3, .13), (-8.95, 2.25, .065), 'wood', .004, 1)]
    for (x, y, n) in ((-9.7, -4.9, 5), (-8.2, -5.2, 2)):
        for i in range(n):
            z = i * .145; S += [box((1.2, .1, .022), (x, y + j * .175, z + .133), 'wood', .002, 1) for j in range(-2, 3)] + [box((.1, .8, .022), (x + a, y, z + .011), 'wood', 0) for a in (-.55, 0, .55)] + [box((.1, .1, .09), (x + a, y + b, z + .066), 'wood', 0) for a in (-.55, 0, .55) for b in (-.35, 0, .35)]
    bx, by = -3.4, -5.9; S += [box((2.6, .75, .06), (bx, by, .90), 'wood', .006, 2), box((2.5, .05, .1), (bx, by - .34, 1.0), 'steel', .004)] + [box((.07, .07, .87), (bx + a, by + b, .435), 'charcoal', .004, 1) for a in (-1.2, 1.2) for b in (-.3, .3)] + [box((.62, .6, .7), (bx + .7, by, .48), 'red', .01, 2)] + [box((.56, .01, .15), (bx + .7, by + .305, .25 + i * .18), 'steel', .004, 1) for i in range(4)] + [box((.14, .3, .16), (bx - .8, by + .1, 1.01), 'cast', .01, 2)]
    node('hall', S)
    node('hall_floor', [prism([(X0, Y0), (X1, Y0), (X1, Y1), (X0, Y1)], .001, (0, 0, -.001), 'concrete', 0)])
    n = 27; node('roller', [side([(-.012, 0), (.012, .012), (.018, .075), (.012, .14), (-.012, .152)], 0, dy1 - dy0 - .16, 'paint', 0, 1) for i in range(0)] + [box((.03, dy1 - dy0 - .18, .148), (X0 - .02, (dy0 + dy1) / 2, .08 + i * .152), 'paint', .012, 2) for i in range(n)] + [box((.05, dy1 - dy0 - .18, .07), (X0 - .02, (dy0 + dy1) / 2, .035), 'dark', .01, 1)])
    for k, xs in enumerate(((6.4, .8), (-4.8, -10.4))): node('hall_lamps%d' % (k + 1), [cyl(.21, .006, (x, y, 5.045), 'lamp', 0, 28) for x in xs for y in (-3.2, 1.2)])
    node('exit', [box((.05, .42, .17), (X0 + .06, 2.1, 2.36), 'lampLow', .008, 1)], (X0 + .06, 2.1, 2.36))
    node('clock', [box((.94, .09, .32), (-.55, 2.25, 0), 'dark', .012, 3), box((.02, .02, .5), (-.9, 2.25, .4), 'steel', 0), box((.02, .02, .5), (-.2, 2.25, .4), 'steel', 0)], (-.55, 2.20, 0)); nodes['clock'].location = (-.55, .76, 2.72)
    node('sky', [box((L, .01, 2.1), (m, Y1 + .2, 4.55), 'day', 0)])

def bedside():
    """A bedside table at one in the morning. It stands far below the hall, out of sight."""
    S = [box((.52, .42, .03), (0, 0, .535), 'wood', .006, 3), box((.48, .38, .18), (0, 0, .43), 'wood', .004, 2), box((.44, .012, .14), (0, -.195, .43), 'wood', .004, 2), lathe([(0, 0), (.006, 0), (.006, .012), (.014, .018), (.014, .026), (0, .03)], (0, -.2, .43), 'brass', 24, YN)]
    S += [box((.03, .03, .35), (x, y, .17), 'wood', .004, 2) for x in (-.21, .21) for y in (-.16, .16)]
    S += [lathe([(0, 0), (.055, 0), (.06, .004), (.058, .012), (.02, .018), (.012, .03), (.011, .19), (0, .19)], (-.15, .09, .55), 'brass', 48), lathe([(.06, .16), (.115, .16), (.085, .33), (.083, .33), (.113, .162), (.06, .162)], (-.15, .09, .55), 'white', 56, close=True)]
    S += [box((.15, .21, .022), (.13, .05, .562), 'blue', .003, 2, (0, 0, 14)), box((.142, .2, .017), (.133, .05, .562), 'white', .001, 1, (0, 0, 14)), box((.14, .2, .018), (.12, .055, .583), 'charcoal', .003, 2, (0, 0, -6))]
    S += [tube([(.10, .03, .5945), (.11, -.005, .597), (.15, .0, .603), (.155, .04, .5945)], .0016, 'dark', 6), tube([(.165, .03, .5945), (.17, -.005, .597), (.20, .0, .6), (.20, .04, .5945)], .0016, 'dark', 6)]
    S += [box((3.0, .02, 1.6), (0, .24, .8), 'wall', 0), box((3.0, .035, .09), (0, .225, .045), 'white', .004, 2), box((3.0, 2.4, .02), (0, -.9, -.01), 'wood', 0)]
    node('bedside', S)
    # The edge of a bed: a mattress, a pillow and a rumpled cover.
    def cloth(w, d, x, y, z, f, m, n=40):
        bm = bmesh.new(); g = [[bm.verts.new((x + (i / n - .5) * w, y + (j / n - .5) * d, z + f(i / n, j / n))) for j in range(n + 1)] for i in range(n + 1)]
        for i in range(n):
            for j in range(n): bm.faces.new((g[i][j], g[i + 1][j], g[i + 1][j + 1], g[i][j + 1]))
        o = solid(bm, 'cloth', m)
        for p in o.data.polygons: p.use_smooth = True
        return o
    pillow = lambda u, v: .13 * (max(0, 1 - (2 * u - 1) ** 4) ** .5) * (max(0, 1 - (2 * v - 1) ** 4) ** .5) + .008 * math.sin(u * 9 + v * 5) * math.sin(v * 7)
    cover = lambda u, v: .05 + .028 * math.sin(u * 17 + 3 * math.sin(v * 6)) * (.4 + v) + .02 * math.sin(v * 23 + u * 4) - .5 * max(0, .07 - u) ** .8
    node('bed', [box((1.2, 2.1, .24), (1.02, -.75, .38), 'white', .05, 4), cloth(.62, .42, .82, -.02, .50, pillow, 'white'), cloth(1.3, 1.5, 1.05, -1.05, .51, cover, 'fabric', 60)])
    node('phone', [prism(rounded(.074, .152, .011, 8), .0082, (0, 0, 0), 'dark', .0022, 3)], (0, 0, 0)); p = node('phone_face', [prism(rounded(.0688, .1465, .0085, 8), .0002, (0, 0, .0083), 'screen', 0)], (0, 0, 0), 'phone')
    nodes['phone'].location = (-.035, -.095, .5505); nodes['phone'].rotation_euler = (0, 0, math.radians(17))

def leaving():
    """The box the mounts go in, the list on a clipboard, a van."""
    w, d, h, t = .62, .46, .20, .006
    B = [box((w, d, t), (0, 0, t / 2), 'card', 0)] + [box((w, t, h), (0, s * d / 2, h / 2), 'card', .001, 1) for s in (-1, 1)] + [box((t, d, h), (s * w / 2, 0, h / 2), 'card', .001, 1) for s in (-1, 1)]
    B += [box((w - .01, .004, .10), (0, -d / 2 + (j + 1) * d / 5, .055), 'card', 0) for j in range(4)] + [box((.004, d - .01, .10), (-w / 2 + (i + 1) * w / 5, 0, .055), 'card', 0) for i in range(4)]
    B += [box((w, .19, .004), (0, s * (d / 2 + .078), h - .045), 'card', 0, rot=(s * -32, 0, 0)) for s in (-1, 1)] + [box((.004, d, .17), (s * (w / 2 + .05), 0, h - .065), 'card', 0, rot=(0, s * -36, 0)) for s in (-1, 1)]
    node('box', B)
    node('clip', [box((.23, .32, .004), (0, 0, .002), 'wood', .002, 2), box((.10, .025, .010), (0, .142, .009), 'steel', .003, 2), box((.055, .012, .018), (0, .152, .013), 'steel', .003, 2)]); node('clip_paper', [box((.208, .284, .0008), (0, -.008, .0048), 'white', 0)], (0, 0, 0), 'clip')
    P = [(0, .32), (.05, .30), (5.0, .30), (5.12, .42), (5.12, .78), (4.98, 1.0), (4.35, 1.16), (3.72, 1.86), (3.45, 2.0), (.10, 2.06), (.02, 2.0)]
    V = [side(P, -.94, .94, 'white', .05, 4)]
    for y in (.95, 4.15):
        for s in (-1, 1): V += [lathe([(0, 0), (.20, 0), (.21, .02), (.335, .02), (.35, .05), (.35, .19), (.335, .215), (0, .215)], (s * .96, y, .35), 'rubber', 40, XN if s > 0 else XP), lathe([(0, 0), (.19, 0), (.2, .012), (.2, .03), (0, .03)], (s * .972, y, .35), 'steel', 32, XN if s > 0 else XP), lathe([(0, 0), (.40, 0), (.40, .01), (0, .01)], (s * .935, y, .37), 'dark', 40, XP if s > 0 else XN)]
    V += [side([(3.62, 1.18), (4.18, 1.18), (3.68, 1.82), (3.2, 1.86), (3.2, 1.18)], s * .945 - .004, s * .945 + .004, 'screen', .004, 1) for s in (-1, 1)] + [box((1.56, .03, .78), (0, 4.03, 1.53), 'screen', .01, 1, (-44.5, 0, 0))]
    V += [box((.84, .02, 1.56), (s * .43, -.01, 1.16), 'white', .015, 3) for s in (-1, 1)] + [box((.62, .02, .5), (s * .43, -.024, 1.55), 'screen', .01, 2) for s in (-1, 1)] + [box((.03, .03, .16), (.04, -.03, 1.08), 'dark', .005), box((1.86, .12, .16), (0, .0, .40), 'charcoal', .02, 2), box((1.86, .12, .22), (0, 5.10, .46), 'charcoal', .03, 2), box((.5, .01, .11), (0, -.03, .62), 'yellow', .003, 1)]
    node('van', V); node('van_tail', [box((.07, .03, .34), (s * .885, -.012, .98), 'red', .008, 2) for s in (-1, 1)], (0, 0, 0), 'van'); node('van_head', [box((.24, .06, .13), (s * .72, 5.08, .76), 'lampLow', .02, 2) for s in (-1, 1)], (0, 0, 0), 'van')

def grey():
    """Same brightness, no colour, no metal: then each colour channel carries one lamp."""
    for m in bpy.data.materials:
        if not m.use_nodes or 'Principled BSDF' not in m.node_tree.nodes: continue
        b = m.node_tree.nodes['Principled BSDF'].inputs; c = SURFACE.get(m.name.split('.')[0], ((.5, .5, .5), 0, .5))[0]; v = min(.62, .2126 * c[0] + .7152 * c[1] + .0722 * c[2])
        b['Base Color'].default_value = (v, v, v, 1); b['Metallic'].default_value = 0; b['Roughness'].default_value = .8; b['Emission Strength'].default_value = 0
def lit(size, at, rot, radiance, color): return area(size, at, rot, math.pi * size[0] * size[1] * radiance, color)
def bake_into(o, name, w, h, samples, tops):
    """Light on one object, through its second UVs, as the square root of light / top."""
    sm = float(os.environ.get('SMALL', '1')); w, h, samples = int(w * sm), int(h * sm), max(8, int(samples * float(os.environ.get('RAYS', '1')))); s = cycles(samples, 4); s.cycles.use_adaptive_sampling = False; o.data.uv_layers.active = o.data.uv_layers[1]
    for q in bpy.context.selected_objects: q.select_set(False)
    o.select_set(True); bpy.context.view_layer.objects.active = o; img = bpy.data.images.new('bake', w, h, float_buffer=True, alpha=False); made = []
    for sl in o.material_slots: nt = sl.material.node_tree; n = nt.nodes.new('ShaderNodeTexImage'); n.image = img; nt.nodes.active = n; made.append((nt, n))
    b = s.render.bake; b.margin = max(3, int(8 * sm)); b.use_pass_direct = True; b.use_pass_indirect = True; b.use_pass_color = False; bpy.ops.object.bake(type='DIFFUSE')
    px = np.empty(w * h * 4, 'f4'); img.pixels.foreach_get(px); px = px.reshape(h, w, 4)[::-1, :, :3]
    for nt, n in made: nt.nodes.remove(n)
    np.save(TMP + name + '.npy', px); top = [max(.02, float(np.percentile(px[..., c], 99.8)) * 1.15) for c in range(3)]; tops[name] = [round(t, 4) for t in top]
    from PIL import Image
    Image.fromarray((np.sqrt(np.clip(px / np.array(top), 0, 1)) * 255 + .5).astype('u1')).save(OUT + '/' + name + '.webp', quality=88, method=6); print('baked', name, tops[name], flush=True)
def stage(which=()):
    """The hall with the three mills standing in it and the station as one piece."""
    fresh(); bpy.ops.import_scene.gltf(filepath=TMP + 'cell-raw.glb'); bpy.ops.import_scene.gltf(filepath=TMP + 'night-raw.glb')
    ob = bpy.data.objects; bpy.context.view_layer.update()
    kids = lambda o: [o] + [k for c in o.children for k in kids(c)]
    for n in ('carriage', 'block', 'half', 'mount', 'other', 'curl', 'link', 'snapped', 'bed', 'bedside', 'phone', 'box', 'clip', 'van', 'sky', 'hall_lamps1', 'hall_lamps2', 'exit', 'clock', 'fence_front', 'gate'):
        for o in kids(ob[n]) if n in ob else []: bpy.data.objects.remove(o)
    for n in ('mill_glassL', 'mill_glassR', 'mill_chips', 'bin_chips', 'mill_stub'): bpy.data.objects.remove(ob[n])
    mill0 = ob['mill']; parts = kids(mill0); mills = [mill0]
    if 'room' in which:   # One mill on its own, lit by its own lamps.
        for m in bpy.data.materials: SURFACE.setdefault(m.name.split('.')[0], ((.5, .5, .5), 0, .5))
        grey(); glow('lamp', 11); sky(color=(0, 0, 0)); hid = [o for o in bpy.context.scene.objects if o not in parts]
        for o in hid: o.hide_render = True
        bake_into(ob['mill_room'], 'cell-room', 1024, 1024, 56, which['room'])
        for o in hid: o.hide_render = False
    for x in MILLS[1:]:
        m = {}
        for o in parts: q = o.copy(); bpy.context.collection.objects.link(q); m[o] = q
        for o, q in m.items(): q.parent = m.get(o.parent) or o.parent
        q = m[mill0]; q.data = mill0.data.copy(); q.location.x = x; mills.append(q)
    bpy.context.view_layer.update()
    st = [ob[n] for n in cell.SHEETS['station']]
    for o in bpy.context.selected_objects: o.select_set(False)
    for o in st:
        w = o.matrix_world.copy(); o.parent = None; o.matrix_world = w; o.select_set(True)
    bpy.context.view_layer.objects.active = st[0]; bpy.ops.object.join(); return ob, mills, st[0]
def bake(which):
    path = OUT + '/night-light.json'; tops = json.load(open(path)) if os.path.exists(path) else {}
    ob, mills, station = stage(dict(room=tops) if 'room' in which else {}); grey(); sky(color=(0, 0, 0))
    A = [lit((.84, 1.08), (x, MY - .722, 1.44), (-90, 0, 0), 4, c) for x, c in zip(MILLS, ((1, 0, 0), (0, 1, 0), (0, 0, 1)))]
    B = [lit((X1 - X0 - .4, 1.95), ((X0 + X1) / 2, Y1 + .17, 4.55), (-90, 0, 0), 1, (1, 0, 0)), lit((4.0, 4.05), (X0 + .02, -1.8, 2.05), (0, -90, 0), 1, (0, 0, 1))] + [lit((.42, .42), (x, y, 5.03), (0, 0, 0), 22, (0, 1, 0)) for x in (-10.4, -4.8, .8, 6.4) for y in (-3.2, 1.2)]
    targets = [('floor', ob['hall_floor'], 1024, 512, 128), ('hall', ob['hall'], 1024, 1024, 40), ('station', station, 1024, 1024, 40)] + [('mill%d' % (i + 1), m, 512, 512, 64) for i, m in enumerate(mills)]
    for tag, on, off in (('a', A, B), ('b', B, A)):
        for l in on: l.hide_render = False
        for l in off: l.hide_render = True
        ob['roller'].hide_render = tag == 'b'
        for n, o, w, h, sm in targets:
            if n in which or 'all' in which: bake_into(o, 'night-%s-%s' % (n, tag), w, h, sm, tops); json.dump(tops, open(path, 'w'))
    json.dump(tops, open(path, 'w'))
SUN = Vector((37.5, 3.4, -3.3))   # which way the morning sun travels; night.js aims its lamp the same way
def dawn(which):
    """08:30. True colours this time. The sun itself is left to the page, which can cast
    its shadows; the bake holds the sky, and everything the sunlit floor throws back."""
    from clean import clean
    from PIL import Image
    path = OUT + '/night-light.json'; tops = json.load(open(path)); ob, mills, station = stage(); ob['roller'].location.z += 3.72; sky(color=(0, 0, 0))
    for m in bpy.data.materials:
        if m.use_nodes and 'Principled BSDF' in m.node_tree.nodes:
            c, metal, rough = SURFACE.get(m.name.split('.')[0], ((.5, .5, .5), 0, .5)); b = m.node_tree.nodes['Principled BSDF'].inputs; b['Base Color'].default_value = (*(min(.8, v) for v in c), 1); b['Metallic'].default_value = 0; b['Roughness'].default_value = .7; b['Emission Strength'].default_value = 0
    air = [lit((X1 - X0 - .4, 1.95), ((X0 + X1) / 2, Y1 + .17, 4.55), (-90, 0, 0), .85, (.62, .80, 1.0)), lit((4.0, 4.05), (X0 + .02, -1.8, 2.05), (0, -90, 0), 1.9, (.92, .95, 1.0))]
    l = bpy.data.lights.new('sun', 'SUN'); l.energy = 7; l.color = (1, .76, .50); l.angle = .012; sun = bpy.data.objects.new('sun', l); bpy.context.collection.objects.link(sun); sun.rotation_euler = SUN.to_track_quat('-Z', 'Y').to_euler()
    k = float(os.environ.get('SMALL', '1')); targets = [('floor', ob['hall_floor'], 1024, 512, 256), ('hall', ob['hall'], 1024, 1024, 160), ('station', station, 1024, 1024, 160)] + [('mill%d' % (i + 1), m, 512, 512, 192) for i, m in enumerate(mills)]
    for n, o, w, h, sm in targets:
        if which and n not in which: continue
        w, h, px = int(w * k), int(h * k), 0
        for lamps, direct in ((air, True), ([sun], False)):
            for q in air + [sun]: q.hide_render = q not in lamps
            s = cycles(max(8, int(sm * float(os.environ.get('RAYS', '1')))), 5); s.cycles.use_adaptive_sampling = False; s.cycles.sample_clamp_indirect = 4; o.data.uv_layers.active = o.data.uv_layers[1]
            for q in bpy.context.selected_objects: q.select_set(False)
            o.select_set(True); bpy.context.view_layer.objects.active = o; img = bpy.data.images.new('bake', w, h, float_buffer=True, alpha=False); made = []
            for sl in o.material_slots: nt = sl.material.node_tree; t = nt.nodes.new('ShaderNodeTexImage'); t.image = img; nt.nodes.active = t; made.append((nt, t))
            b = s.render.bake; b.margin = 16; b.use_pass_direct = direct; b.use_pass_indirect = True; b.use_pass_color = False; bpy.ops.object.bake(type='DIFFUSE')
            a = np.empty(w * h * 4, 'f4'); img.pixels.foreach_get(a); px = px + clean(a.reshape(h, w, 4)[::-1, :, :3])
            for nt, t in made: nt.nodes.remove(t)
            bpy.data.images.remove(img)
        name = 'night-%s-c' % n; np.save(TMP + name + '.npy', px); top = [max(.02, float(np.percentile(px[..., c], 99.8)) * 1.15) for c in range(3)]; tops = json.load(open(path)); tops[name] = [round(t, 4) for t in top]; json.dump(tops, open(path, 'w'))
        Image.fromarray((np.sqrt(np.clip(px / np.array(top), 0, 1)) * 255 + .5).astype('u1')).save(OUT + '/' + name + '.webp', quality=90, method=6); print('dawn', name, tops[name], flush=True)

if __name__ == '__main__':
    if 'bake' in sys.argv: bake(sys.argv[sys.argv.index('bake') + 1:] or ['all', 'room'])
    elif 'dawn' in sys.argv: dawn(sys.argv[sys.argv.index('dawn') + 1:])
    else:
        fresh(); hall(); bedside(); leaving(); cell.unwrap(['hall'], .0016); f = nodes['hall_floor'].data
        while len(f.uv_layers) < 2: f.uv_layers.new(name='light%d' % len(f.uv_layers))
        for l in f.loops: v = f.vertices[l.vertex_index].co; f.uv_layers[1].data[l.index].uv = ((v.x - X0) / (X1 - X0), (v.y - Y0) / (Y1 - Y0))
        export(TMP + 'night-raw.glb')
