"""A small modelling kit on top of Blender's Python module.

Shapes are in metres, Y is depth, Z is up (Blender's axes). Every solid gets a
real edge radius, because sharp corners are what make 3D look like 3D. A model
keeps material names only; the page gives each name its real surface.
"""
import math, os, sys, json
import bpy, bmesh
import numpy as np
from mathutils import Vector, Matrix, Euler

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', 'assets')
# Rough colours, so that light bounces off each surface the right way in a bake.
SURFACE = dict(
    paint=((.72, .74, .74), .0, .45), dark=((.035, .04, .045), .0, .5), charcoal=((.09, .1, .11), .0, .6),
    teal=((.0, .33, .27), .0, .4), steel=((.42, .43, .44), 1., .38), bright=((.66, .67, .68), 1., .2),
    ground=((.55, .56, .57), 1., .28), oxide=((.045, .045, .05), .6, .42), alu=((.78, .79, .8), 1., .32),
    cast=((.3, .31, .32), .7, .6), rubber=((.02, .02, .02), .0, .8), carbide=((.2, .2, .21), 1., .25),
    brass=((.7, .48, .2), 1., .3), copper=((.8, .4, .25), 1., .3), glass=((.8, .9, .9), .0, .05), screen=((.02, .02, .02), .0, .2),
    concrete=((.38, .37, .35), .0, .75), wall=((.6, .6, .57), .0, .85), brick=((.33, .17, .12), .0, .9),
    wood=((.36, .22, .12), .0, .7), card=((.5, .34, .19), .0, .85), yellow=((.75, .43, .02), .0, .5),
    red=((.5, .03, .02), .0, .45), blue=((.03, .1, .32), .0, .45), white=((.82, .82, .8), .0, .5),
    lamp=((1, 1, 1), .0, .5), ruby=((.5, .0, .02), .0, .08), ceramic=((.85, .85, .82), .0, .25),
    ironpaint=((.5, .52, .51), .0, .55), gearsteel=((.3, .29, .27), 1., .36), motorgrey=((.2, .23, .25), .0, .45), plate=((.5, .51, .52), 1., .35), paintwhite=((.8, .8, .78), .0, .5), pot=((.5, .3, .08), .0, .15), alarm=((.5, .02, .01), .0, .2),
    shellwhite=((.74, .76, .76), .0, .35), boxgreen=((.1, .17, .13), .0, .45), tiles=((.28, .13, .09), .0, .8), plaster=((.68, .63, .54), .0, .9), stone=((.42, .39, .34), .0, .9), timber=((.16, .11, .08), .0, .8), pane=((.05, .06, .07), .0, .08), grease=((.12, .08, .03), .0, .25), glassfibre=((.45, .44, .36), .0, .6),
    skin=((.6, .4, .3), .0, .6), fabric=((.1, .14, .2), .0, .95), plastic=((.06, .065, .07), .0, .4),
    arm=((.62, .3, .02), .0, .42), granite=((.012, .013, .015), .0, .15),
)

def fresh():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.unit_settings.system = 'METRIC'
    return s

def mat(name):
    m = bpy.data.materials.get(name)
    if m: return m
    base = name.split('.')[0]
    c, metal, rough = SURFACE.get(base, ((.5, .5, .5), 0, .5))
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Metallic'].default_value = metal; b.inputs['Roughness'].default_value = rough
    return m

def solid(bm, name, material, parent=None):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    me.materials.append(mat(material))
    if parent: o.parent = parent
    return o

def place(o, at=(0, 0, 0), rot=(0, 0, 0)):
    o.location = at; o.rotation_euler = Euler([math.radians(a) for a in rot]); return o

def soften(o, r, seg=2, angle=32):
    """Round every hard edge by r and keep the flats flat."""
    if r:
        m = o.modifiers.new('edge', 'BEVEL'); m.width = r; m.segments = seg; m.limit_method = 'ANGLE'
        m.angle_limit = math.radians(angle); m.harden_normals = False; m.miter_outer = 'MITER_ARC'
    for p in o.data.polygons: p.use_smooth = True
    if hasattr(o.data, 'set_sharp_from_angle') and not r: o.data.set_sharp_from_angle(angle=math.radians(angle))
    if r:
        w = o.modifiers.new('flat', 'WEIGHTED_NORMAL'); w.keep_sharp = True; w.weight = 60
    return o

def box(size, at=(0, 0, 0), m='paint', r=.002, seg=2, rot=(0, 0, 0), name='box', parent=None):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    return soften(place(solid(bm, name, m, parent), at, rot), min(r, min(size) * .45), seg)

def lathe(profile, at=(0, 0, 0), m='steel', n=64, rot=(0, 0, 0), name='lathe', smooth=32, parent=None, close=False):
    """Spin (radius, height) points about Z."""
    bm = bmesh.new(); rings = []
    for r, z in profile:
        rings.append([bm.verts.new((0, 0, z))] if r < 1e-7 else [bm.verts.new((r * math.cos(a * math.tau / n), r * math.sin(a * math.tau / n), z)) for a in range(n)])
    pairs = list(zip(rings, rings[1:])) + ([(rings[-1], rings[0])] if close else [])
    for a, b in pairs:
        for i in range(n):
            j = (i + 1) % n
            f = [a[i % len(a)], a[j % len(a)], b[j % len(b)], b[i % len(b)]]
            f = [v for k, v in enumerate(f) if v not in f[:k]]
            if len(f) > 2:
                try: bm.faces.new(f)
                except ValueError: pass
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    o = place(solid(bm, name, m, parent), at, rot)
    for p in o.data.polygons: p.use_smooth = True
    o.data.set_sharp_from_angle(angle=math.radians(smooth))
    return o

def cyl(r, h, at=(0, 0, 0), m='steel', c=.0008, n=48, rot=(0, 0, 0), name='cyl', parent=None):
    """A turned cylinder with a chamfer, standing on its base."""
    c = min(c, r * .4, h * .4)
    return lathe([(0, 0), (r - c, 0), (r, c), (r, h - c), (r - c, h), (0, h)], at, m, n, rot, name, parent=parent)

def ring(r0, r1, h, at=(0, 0, 0), m='steel', c=.0006, n=64, rot=(0, 0, 0), name='ring', parent=None):
    c = min(c, (r1 - r0) * .3, h * .3)
    return lathe([(r0 + c, 0), (r1 - c, 0), (r1, c), (r1, h - c), (r1 - c, h), (r0 + c, h), (r0, h - c), (r0, c)], at, m, n, rot, name, parent=parent, close=True)

def prism(points, h, at=(0, 0, 0), m='paint', r=.002, seg=2, rot=(0, 0, 0), name='prism', holes=(), parent=None):
    """Extrude an outline upward. Holes are (x, y, radius) or lists of points."""
    bm = bmesh.new()
    def loop(pts, z): return [bm.verts.new((x, y, z)) for x, y in pts]
    if not holes:
        bm.faces.new(loop(points, 0)); 
    else:
        edges = []
        rings = [points] + [[(q[0] + q[2] * math.cos(a * math.tau / 40), q[1] + q[2] * math.sin(a * math.tau / 40)) for a in range(40)] if len(q) == 3 and not hasattr(q[0], '__len__') else q for q in holes]
        for pts in rings:
            vs = loop(pts, 0); edges += [bm.edges.new((vs[i], vs[(i + 1) % len(vs)])) for i in range(len(vs))]
        bmesh.ops.triangle_fill(bm, use_beauty=True, use_dissolve=True, edges=edges)
    g = bmesh.ops.extrude_face_region(bm, geom=list(bm.faces))
    bmesh.ops.translate(bm, vec=(0, 0, h), verts=[v for v in g['geom'] if isinstance(v, bmesh.types.BMVert)])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return soften(place(solid(bm, name, m, parent), at, rot), r, seg)

def rounded(w, d, r, n=8, x=0, y=0):
    """Outline of a rounded rectangle."""
    out = []
    for cx, cy, a0 in ((w / 2 - r, d / 2 - r, 0), (-w / 2 + r, d / 2 - r, 90), (-w / 2 + r, -d / 2 + r, 180), (w / 2 - r, -d / 2 + r, 270)):
        for i in range(n + 1):
            a = math.radians(a0 + 90 * i / n); out.append((x + cx + r * math.cos(a), y + cy + r * math.sin(a)))
    return out

def tube(points, r, m='rubber', n=12, name='tube', smooth=8, parent=None):
    """A hose or cable through points."""
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = max(1, n // 4); cu.resolution_u = smooth; cu.use_fill_caps = True
    s = cu.splines.new('NURBS'); s.points.add(len(points) - 1); s.use_endpoint_u = True; s.order_u = min(4, len(points))
    for p, q in zip(s.points, points): p.co = (*q, 1)
    o = bpy.data.objects.new(name, cu); bpy.context.collection.objects.link(o); o.data.materials.append(mat(m))
    bpy.context.view_layer.update()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o)
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    for p in me.polygons: p.use_smooth = True
    if parent: o.parent = parent
    return o

def bolt(at, r=.004, rot=(0, 0, 0), m='oxide', parent=None):
    """Socket head cap screw, head up."""
    h = r * 1.15; o = lathe([(0, h * .35), (r * .52, h * .35), (r * .52, h), (r * .86, h), (r, h * .86), (r, 0), (0, 0)], at, m, 24, rot, 'bolt', parent=parent)
    return o

def cut(o, tool, op='DIFFERENCE'):
    """Boolean, applied straight away. Runs before the edge radius."""
    b = o.modifiers.new('cut', 'BOOLEAN'); b.object = tool; b.operation = op; b.solver = 'EXACT'
    order = [k for k in o.modifiers]; bpy.context.view_layer.objects.active = o
    while o.modifiers[0] != b: bpy.ops.object.modifier_move_up({'object': o}, modifier='cut') if False else o.modifiers.move(len(o.modifiers) - 1, 0)
    with bpy.context.temp_override(object=o, active_object=o, selected_objects=[o]): bpy.ops.object.modifier_apply(modifier=b.name)
    bpy.data.objects.remove(tool); return o

def meshes(): return [o for o in bpy.context.scene.objects if o.type == 'MESH']

def apply(objs=None):
    """Bake modifiers and transforms into the meshes."""
    dg = bpy.context.evaluated_depsgraph_get(); bpy.context.view_layer.update()
    for o in objs or meshes():
        me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg)
        o.modifiers.clear(); old = o.data; o.data = me
        if not old.users: bpy.data.meshes.remove(old)

def join(objs, name):
    """Merge into one object, keeping one slot for each material."""
    objs = [o for o in objs if o.type == 'MESH']
    if not objs: return None
    apply(objs)
    w = {o: o.matrix_world.copy() for o in objs}
    for o in objs: o.parent = None; o.matrix_world = w[o]
    for o in bpy.context.selected_objects: o.select_set(False)
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1: bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active; o.name = name
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    slots, keep, remap = [s.material.name for s in o.material_slots], [], {}
    for i, n in enumerate(slots):
        if n not in keep: keep.append(n)
        remap[i] = keep.index(n)
    idx = np.empty(len(o.data.polygons), 'i4'); o.data.polygons.foreach_get('material_index', idx)
    o.data.materials.clear()
    for n in keep: o.data.materials.append(bpy.data.materials[n])
    o.data.polygons.foreach_set('material_index', np.array([remap.get(int(i), 0) for i in idx], 'i4')); o.data.update()
    return o

def tris(objs=None):
    n = 0
    for o in objs or meshes(): o.data.calc_loop_triangles(); n += len(o.data.loop_triangles)
    return n

# Light ---------------------------------------------------------------------
def cycles(samples=64, bounces=6):
    s = bpy.context.scene; s.render.engine = 'CYCLES'; c = s.cycles; c.device = 'CPU'; c.samples = samples; c.max_bounces = bounces
    c.use_denoising = True; c.sample_clamp_indirect = 8; c.caustics_reflective = False; c.caustics_refractive = False
    s.render.threads_mode = 'FIXED'; s.render.threads = int(os.environ.get('THREADS', '4')); return s

def sky(path=None, power=1., turn=0., color=(.05, .055, .06)):
    w = bpy.data.worlds.new('sky'); bpy.context.scene.world = w; w.use_nodes = True; nt = w.node_tree; bg = nt.nodes['Background']
    if path:
        t = nt.nodes.new('ShaderNodeTexEnvironment'); t.image = bpy.data.images.load(path)
        mp = nt.nodes.new('ShaderNodeMapping'); co = nt.nodes.new('ShaderNodeTexCoord'); mp.inputs['Rotation'].default_value[2] = math.radians(turn)
        nt.links.new(co.outputs['Generated'], mp.inputs['Vector']); nt.links.new(mp.outputs['Vector'], t.inputs['Vector']); nt.links.new(t.outputs['Color'], bg.inputs['Color'])
    else: bg.inputs['Color'].default_value = (*color, 1)
    bg.inputs['Strength'].default_value = power; return w

def area(size, at, rot, watts, color=(1, 1, 1), name='area'):
    l = bpy.data.lights.new(name, 'AREA'); l.shape = 'RECTANGLE'; l.size, l.size_y = size; l.energy = watts; l.color = color
    o = bpy.data.objects.new(name, l); bpy.context.collection.objects.link(o); return place(o, at, rot)

def glow(o_mat, strength, color=(1, 1, 1)):
    b = mat(o_mat).node_tree.nodes['Principled BSDF']; b.inputs['Emission Color'].default_value = (*color, 1); b.inputs['Emission Strength'].default_value = strength

def panorama(path, at, size=1024, samples=96):
    """What a shiny thing at this point sees, as an equirectangular HDR."""
    s = cycles(samples); cam = bpy.data.cameras.new('pano'); cam.type = 'PANO'; cam.panorama_type = 'EQUIRECTANGULAR'; cam.clip_start = .001
    o = bpy.data.objects.new('pano', cam); bpy.context.collection.objects.link(o); o.location = at; o.rotation_euler = (math.pi / 2, 0, -math.pi / 2)
    s.camera = o; s.render.resolution_x = size; s.render.resolution_y = size // 2; s.render.resolution_percentage = 100
    s.render.image_settings.file_format = 'HDR'; s.render.filepath = path; s.view_settings.view_transform = 'Raw' if False else 'Standard'
    bpy.ops.render.render(write_still=True); bpy.data.objects.remove(o)

def lightmap(o, path, size=1024, samples=64, direct=True, margin=6, top=4.):
    """Bake the light falling on an object to a second UV set.

    Stored as the square root of light / top, so 8 bits hold the shadows."""
    s = cycles(samples)
    me = o.data
    while len(me.uv_layers) < 1: me.uv_layers.new(name='UVMap')
    lm = me.uv_layers.get('light') or me.uv_layers.new(name='light'); me.uv_layers.active = lm
    for q in bpy.context.selected_objects: q.select_set(False)
    o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(62), island_margin=.0025, area_weight=.2, correct_aspect=True, scale_to_bounds=False)
    bpy.ops.object.mode_set(mode='OBJECT')
    img = bpy.data.images.new('bake', size, size, float_buffer=True, alpha=False)
    for sl in o.material_slots:
        nt = sl.material.node_tree; n = nt.nodes.new('ShaderNodeTexImage'); n.image = img; nt.nodes.active = n
    b = s.render.bake; b.margin = margin; b.use_pass_direct = direct; b.use_pass_indirect = True; b.use_pass_color = False
    bpy.ops.object.bake(type='DIFFUSE')
    px = np.empty(size * size * 4, 'f4'); img.pixels.foreach_get(px); px = px.reshape(size, size, 4)[::-1, :, :3]
    save_light(px, path, top); return px

def save_light(px, path, top=4.):
    from PIL import Image
    v = np.sqrt(np.clip(px / top, 0, 1)); Image.fromarray((v * 255 + .5).astype('u1')).save(path, quality=90, method=6)

# Files ---------------------------------------------------------------------
def export(path, objs=None):
    for o in bpy.context.selected_objects: o.select_set(False)
    for o in objs or [o for o in bpy.context.scene.objects if o.type in ('MESH', 'EMPTY')]: o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_apply=True, export_yup=True, export_materials='EXPORT',
                              export_image_format='NONE', export_animations=False, export_normals=True, export_texcoords=True, export_extras=True)
    print('wrote', os.path.basename(path), os.path.getsize(path) // 1024, 'KB', tris(), 'triangles')

def shot(path, at, look, lens=50, size=(960, 600), samples=48, fstop=None, exposure=0.):
    """A quick look at a model, before it goes to the page."""
    s = cycles(samples); cam = bpy.data.cameras.new('look'); cam.lens = lens; o = bpy.data.objects.new('look', cam); bpy.context.collection.objects.link(o)
    o.location = at; o.rotation_euler = (Vector(look) - Vector(at)).to_track_quat('-Z', 'Y').to_euler(); cam.clip_start = .001
    if fstop: cam.dof.use_dof = True; cam.dof.focus_distance = (Vector(look) - Vector(at)).length; cam.dof.aperture_fstop = fstop
    s.camera = o; s.render.resolution_x, s.render.resolution_y = size; s.render.image_settings.file_format = 'PNG'; s.render.filepath = path
    s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast' if False else 'None'; s.view_settings.exposure = exposure
    bpy.ops.render.render(write_still=True); bpy.data.objects.remove(o)
