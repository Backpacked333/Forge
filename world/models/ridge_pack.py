"""Make a .glb small enough to send: snap its numbers to a fine grid, drop what
the page never reads, lay the bytes out in planes and zip them. The page undoes
it in ridge-land.js. python models/ridge_pack.py in.glb out.bin
Add the word room for a set that is only seen from a hand's width away or more."""
import sys, json, struct, gzip, numpy as np
b = open(sys.argv[1], 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); raw = b[28 + n:]
KIND = {5126: '<f4', 5123: '<u2', 5125: '<u4', 5121: 'u1'}; WIDE = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}; fine = 'room' not in sys.argv; GRID = dict(POSITION=2 ** (16 if fine else 14), NORMAL=2 ** (8 if fine else 7), TEXCOORD_0=2 ** 13, TEXCOORD_1=2 ** (13 if fine else 11))
out, views, accs, seen = [], [], [], {}
def add(i, name):
    if (i, name) in seen: return seen[i, name]
    a = dict(j['accessors'][i]); v = j['bufferViews'][a['bufferView']]; c = WIDE[a['type']]; d = np.frombuffer(raw, KIND[a['componentType']], a['count'] * c, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, c).copy()
    if name in GRID:
        d = (np.round(d * GRID[name]) / GRID[name]).astype('<f4') + 0.
        if name == 'POSITION': a['min'], a['max'] = d.min(0).tolist(), d.max(0).tolist()
    elif a['count'] and d.max() < 65535: d = d.astype('<u2'); a['componentType'] = 5123
    s = d.tobytes(); s += b'\0' * (-len(s) % 4); a['bufferView'] = len(views); a.pop('byteOffset', None); views.append(dict(buffer=0, byteOffset=sum(map(len, out)), byteLength=len(d.tobytes()))); out.append(s); accs.append(a); seen[i, name] = len(accs) - 1; return len(accs) - 1
for m in j['meshes']:
    for p in m['primitives']:
        name = j['materials'][p['material']]['name']; p['attributes'] = {k: add(i, k) for k, i in p['attributes'].items() if k != 'TEXCOORD_0' or name.startswith('screen')}; p['indices'] = add(p['indices'], 'index')
j['bufferViews'], j['accessors'] = views, accs; big = b''.join(out); j['buffers'] = [dict(byteLength=len(big))]; j['materials'] = [dict(name=m['name']) for m in j['materials']]; js = json.dumps(j, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4)
planes = np.frombuffer(big, 'u1').reshape(-1, 4).T.tobytes(); z = gzip.compress(struct.pack('<II', len(js), len(big)) + js + planes, 9, mtime=0); open(sys.argv[2], 'wb').write(z)
print(sys.argv[2], len(b) // 1024, '->', len(z) // 1024, 'KB', sum(a['count'] for a in accs if a['type'] == 'SCALAR') // 3, 'triangles')
