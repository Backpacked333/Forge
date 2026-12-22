"""Make a .glb smaller without changing how it looks: normals in 8 bits, texture
coordinates in 16, indices in 16 where they fit. python pack.py a.glb [b.glb ...]"""
import json, struct, sys, os
import numpy as np
TYPE = {5120: 'i1', 5121: 'u1', 5122: '<i2', 5123: '<u2', 5125: '<u4', 5126: '<f4'}; SIZE = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}
def pack(path):
    raw = open(path, 'rb').read(); n = struct.unpack('<I', raw[12:16])[0]; j = json.loads(raw[20:20 + n]); b = raw[28 + n:]; out = bytearray(); views = []; seen = {}
    def read(i):
        a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; t = np.dtype(TYPE[a['componentType']]); w = SIZE[a['type']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0)
        assert v.get('byteStride', t.itemsize * w) == t.itemsize * w; return np.frombuffer(b, t, a['count'] * w, o).reshape(a['count'], w)
    def write(i, x, comp, norm, kind, target):
        while len(out) % 4: out.append(0)
        views.append(dict(buffer=0, byteOffset=len(out), byteLength=x.nbytes, target=target)); 
        if target == 34962: views[-1]['byteStride'] = x.nbytes // len(x)
        out.extend(x.tobytes()); a = j['accessors'][i]; a.update(bufferView=len(views) - 1, byteOffset=0, componentType=comp, type=kind); a.pop('normalized', None)
        if norm: a['normalized'] = True; a.pop('min', None); a.pop('max', None)
    for m in j['meshes']:
        for p in m['primitives']:
            for k, i in p['attributes'].items():
                if i in seen: continue
                seen[i] = 1; x = read(i)
                if k == 'NORMAL' and x.dtype == np.dtype('<f4'): q = np.zeros((len(x), 4), 'i1'); q[:, :3] = np.round(x * 127); write(i, q, 5120, True, 'VEC3', 34962)
                elif k.startswith('TEXCOORD') and x.dtype == np.dtype('<f4') and x.min() >= 0 and x.max() <= 1: write(i, np.round(x * 65535).astype('<u2'), 5123, True, 'VEC2', 34962)
                else: write(i, x, j['accessors'][i]['componentType'], j['accessors'][i].get('normalized', False), j['accessors'][i]['type'], 34962)
            i = p['indices']
            if i not in seen: seen[i] = 1; x = read(i); small = x.max() < 65535; write(i, x.astype('<u2') if small else x.astype('<u4'), 5123 if small else 5125, False, 'SCALAR', 34963)
    j['bufferViews'] = views; j['buffers'] = [dict(byteLength=len(out))]; j['extensionsUsed'] = sorted(set(j.get('extensionsUsed', []) + ['KHR_mesh_quantization'])); j['extensionsRequired'] = sorted(set(j.get('extensionsRequired', []) + ['KHR_mesh_quantization']))
    while len(out) % 4: out.append(0)
    s = json.dumps(j, separators=(',', ':')).encode(); s += b' ' * (-len(s) % 4)
    open(path, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(s) + len(out)) + struct.pack('<I4s', len(s), b'JSON') + s + struct.pack('<I4s', len(out), b'BIN\0') + bytes(out)); print(os.path.basename(path), len(raw) // 1024, '->', (28 + len(s) + len(out)) // 1024, 'KB')
if __name__ == '__main__':
    for p in sys.argv[1:]: pack(p)
