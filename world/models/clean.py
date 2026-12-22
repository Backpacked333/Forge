"""Take the speckle out of a baked picture."""
import os, tempfile
import bpy, numpy as np
def clean(px, path=None):
    """Intel's denoiser, by way of the compositor. px is h x w x 3, top row first."""
    path = path or os.path.join(tempfile.gettempdir(), 'dn-%d.exr' % os.getpid())
    h, w = px.shape[:2]; img = bpy.data.images.new('noisy', w, h, float_buffer=True, alpha=False); img.colorspace_settings.name = 'Linear Rec.709'
    a = np.ones((h, w, 4), 'f4'); a[..., :3] = px[::-1]; img.pixels.foreach_set(a.ravel()); img.update()
    s = bpy.data.scenes.new('dn'); s.render.engine = 'CYCLES'; s.cycles.samples = 1; s.cycles.device = 'CPU'; s.render.resolution_x = w; s.render.resolution_y = h; s.render.resolution_percentage = 100
    cam = bpy.data.objects.new('dnc', bpy.data.cameras.new('dnc')); s.collection.objects.link(cam); s.camera = cam
    g = bpy.data.node_groups.new('dn', 'CompositorNodeTree'); g.interface.new_socket('Image', in_out='OUTPUT', socket_type='NodeSocketColor'); s.compositing_node_group = g; s.render.use_compositing = True; s.render.compositor_device = 'CPU'
    i = g.nodes.new('CompositorNodeImage'); i.image = img; d = g.nodes.new('CompositorNodeDenoise'); o = g.nodes.new('NodeGroupOutput')
    g.links.new(i.outputs[0], d.inputs[0]); g.links.new(d.outputs[0], o.inputs[0])
    s.render.image_settings.file_format = 'OPEN_EXR'; s.render.image_settings.color_mode = 'RGB'; s.render.image_settings.color_depth = '32'; s.render.filepath = path; s.view_settings.view_transform = 'Raw'
    bpy.ops.render.render(write_still=True, scene=s.name); r = bpy.data.images.load(path); r.colorspace_settings.name = 'Linear Rec.709'
    b = np.empty(w * h * r.channels, 'f4'); r.pixels.foreach_get(b); out = b.reshape(h, w, r.channels)[::-1, :, :3].copy()
    bpy.data.images.remove(r); bpy.data.images.remove(img); bpy.data.scenes.remove(s); return out
