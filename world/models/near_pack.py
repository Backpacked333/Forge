"""Packs near-raw.glb for the page. python near_pack.py <raw.glb> <gltfpack> <out.glb>
Every mesh is centred and shrunk to about one unit first, with the way back kept
on its node, so that 16 bits hold a 3 mm bolt as well as a 60 m hall."""
import json, os, struct, subprocess, sys
import numpy as np
raw, tool, out = sys.argv[1:4]; b = open(raw, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); data = bytearray(b[28 + n:])
for node in j['nodes']:
    if 'mesh' not in node: continue
    t = np.array(node.pop('translation', (0, 0, 0)), 'f8'); assert 'rotation' not in node and 'scale' not in node and 'matrix' not in node
    acc = [j['accessors'][p['attributes']['POSITION']] for p in j['meshes'][node['mesh']]['primitives']]; lo = np.min([a['min'] for a in acc], 0); hi = np.max([a['max'] for a in acc], 0); c = (lo + hi) / 2; s = max(1e-3, float((hi - lo).max() / 2))
    for a in acc:
        v = j['bufferViews'][a['bufferView']]; at = v.get('byteOffset', 0) + a.get('byteOffset', 0); assert v.get('byteStride', 12) == 12
        p = (np.frombuffer(data, 'f4', a['count'] * 3, at).reshape(-1, 3) - c) / s; data[at:at + p.size * 4] = p.astype('f4').tobytes(); a['min'], a['max'] = p.min(0).tolist(), p.max(0).tolist()
    node['translation'] = (t + c).tolist(); node['scale'] = [s] * 3
h = json.dumps(j, separators=(',', ':')).encode(); h += b' ' * (-len(h) % 4); tmp = out + '.tmp.glb'
open(tmp, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(h) + len(data)) + struct.pack('<II', len(h), 0x4E4F534A) + h + struct.pack('<II', len(data), 0x004E4942) + data)
subprocess.run([tool, '-i', tmp, '-o', out, '-cc', '-kn', '-km', '-kv', '-vp', '13', '-vtf', '-vt', '13', '-vn', '8'], check=True); os.remove(tmp); print(os.path.getsize(out) // 1024, 'KB')
