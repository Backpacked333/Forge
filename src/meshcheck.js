import {BufferGeometry, BufferAttribute} from 'three';

// Read the local File directly. STL has no unit metadata; dimensions assume mm.
const MAX_BYTES = 16 * 1024 * 1024;
const MAX_FACES = 200_000;
const invalid = () => { throw new Error('This STL is incomplete or invalid. Export a new STL and try again.'); };
const crowded = () => { throw new Error('Simplify the mesh to 200,000 triangles or fewer.'); };

function readBinary(view, count) {
  if (!count) invalid();
  if (count > MAX_FACES) crowded();
  const vertices = new Float32Array(count * 9);
  for (let f = 0, p = 84; f < count; f++, p += 50) {
    for (let n = 0; n < 3; n++) {
      if (!Number.isFinite(view.getFloat32(p + 4*n, true))) invalid();
    }
    for (let k = 0; k < 9; k++) vertices[f*9+k] = view.getFloat32(p + 12 + 4*k, true);
  }
  return vertices;
}

function readASCII(bytes) {
  if (bytes.includes(0)) invalid();
  const text = new TextDecoder().decode(bytes);
  // Consume one token at a time rather than creating a giant array of strings.
  const token = /\S+/g;
  const decimal = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i;
  const next = () => token.exec(text)?.[0];
  function word(expected) {
    if (next()?.toLowerCase() !== expected) invalid();
  }
  function number() {
    const str = next();
    if (!str || str.length > 64 || !decimal.test(str)) invalid();
    const value = Number(str);
    if (!Number.isFinite(value)) invalid();
    return value;
  }
  function skipName() {
    let p = token.lastIndex;
    while (p < text.length && text[p] !== '\n' && text[p] !== '\r') p++;
    token.lastIndex = p;
  }
  // A valid ASCII facet contains at least 80 bytes even with one-digit values.
  const vertices = new Float32Array(Math.min(MAX_FACES, Math.ceil(text.length/80))*9);
  let i = 0, inSolid = false;
  for (;;) {
    const key = next()?.toLowerCase();
    if (key === undefined) break;
    if (!inSolid && key === 'solid') { inSolid = true; skipName(); continue; }
    if (inSolid && key === 'endsolid') { inSolid = false; skipName(); continue; }
    if (key !== 'facet' || !inSolid) invalid();
    if (i + 9 > vertices.length) crowded();
    word('normal'); number(); number(); number();
    word('outer'); word('loop');
    for (let n = 0; n < 3; n++) {
      word('vertex');
      vertices[i++] = number(); vertices[i++] = number(); vertices[i++] = number();
    }
    word('endloop'); word('endfacet');
  }
  if (inSolid || !i) invalid();
  return vertices.subarray(0, i);
}

export async function inspectMesh(file) {
  if (!file || !file.size || typeof file.arrayBuffer !== 'function') invalid();
  if (file.size > MAX_BYTES) throw new Error('Choose an STL file of 16 MB or less.');
  let buffer;
  try { buffer = await file.arrayBuffer(); }
  catch { throw new Error('Could not read this file. Choose it again.'); }
  if (buffer.byteLength !== file.size) invalid();
  const view = new DataView(buffer);
  const count = view.byteLength >= 84 ? view.getUint32(80, true) : -1;
  // Binary headers may also begin with "solid". Verify the record count first.
  const xyz = count >= 0 && 84 + 50*count === view.byteLength ?
    readBinary(view, count) : readASCII(new Uint8Array(buffer));
  const faces = xyz.length / 9;
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < xyz.length; i++) {
    const value = xyz[i];
    if (!Number.isFinite(value)) throw new Error('The STL has invalid coordinates. Re-export the mesh.');
    if (Math.abs(value) > 1e8) throw new Error('Move the design closer to the origin and export in millimetres.');
    if (value === 0) xyz[i] = 0; // weld signed zero
    const axis = i % 3;
    lo[axis] = Math.min(lo[axis], value);
    hi[axis] = Math.max(hi[axis], value);
  }
  const dims = hi.map((v,k) => v - lo[k]);
  const center = lo.map((v,k) => v + dims[k] / 2);
  const extent = Math.max(...dims);
  if (extent < 1e-7) throw new Error('No measurable shape found. Export the mesh in millimetres.');

  // Join seam duplicates at one part in ten million of the bounding box.
  // The actual surfaces and measurements remain untouched by this tolerance.
  const bits = new Int32Array(xyz.length);
  for (let i=0; i<xyz.length; i++) bits[i] = Math.round((xyz[i]-center[i%3]) * 1e7 / extent);
  const capacity = 2 ** Math.ceil(Math.log2(faces * 6));
  const slots = new Int32Array(capacity);
  function vertex(p) {
    const hash = Math.imul(bits[p],73856093) ^ Math.imul(bits[p+1],19349663) ^ Math.imul(bits[p+2],83492791);
    let key = (hash ^ (hash >>> 16)) & (capacity-1);
    for (;;) {
      const j = slots[key] - 1;
      if (j < 0) { slots[key] = p+1; return p; }
      if (bits[j] === bits[p] && bits[j+1] === bits[p+1] && bits[j+2] === bits[p+2]) return j;
      key = (key+1) & (capacity-1);
    }
  }
  // +1/-1 retain the first edge direction, 0 records a second occurrence.
  const edges = new Map();
  let closed = true, oriented = true, area = 0, signedVolume = 0;
  function edge(a,b) {
    const id = Math.min(a,b)*xyz.length + Math.max(a,b);
    const dir = a < b ? 1 : -1;
    const old = edges.get(id);
    if (old === undefined) edges.set(id,dir);
    else {
      if (old === dir) oriented = false;
      if (!old) closed = false;
      edges.set(id,0);
    }
  }
  for (let i = 0; i < xyz.length; i += 9) {
    const ax = xyz[i], ay = xyz[i+1], az = xyz[i+2];
    const ux = xyz[i+3]-ax, uy = xyz[i+4]-ay, uz = xyz[i+5]-az;
    const vx = xyz[i+6]-ax, vy = xyz[i+7]-ay, vz = xyz[i+8]-az;
    const nx = uy*vz - uz*vy, ny = uz*vx - ux*vz, nz = ux*vy - uy*vx;
    const crossLength = Math.hypot(nx,ny,nz);
    if (!crossLength) { closed = false; continue; }
    area += crossLength / 2;
    signedVolume += ((ax-center[0])*nx + (ay-center[1])*ny + (az-center[2])*nz) / 6;
    const a = vertex(i), b = vertex(i+3), c = vertex(i+6);
    edge(a,b); edge(b,c); edge(c,a);
  }
  if (!area) throw new Error('The mesh has no usable triangles.');
  closed = closed && edges.size * 2 === faces * 3;
  const volume = closed && oriented && signedVolume ? Math.abs(signedVolume) : null;

  // Recenter and rotate from authoring Z-up to scene Y-up after metrology.
  const scale = 3.5 / extent;
  for (let p = 0; p < xyz.length; p += 3) {
    const y = xyz[p+1];
    xyz[p]   = (xyz[p] - center[0]) * scale;
    xyz[p+1] = (xyz[p+2] - center[2]) * scale;
    xyz[p+2] = (center[1] - y) * scale;
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position',new BufferAttribute(xyz,3));
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return {geometry,dims,faces,volume,closed,area,name:String(file.name || 'mesh.stl')};
}
