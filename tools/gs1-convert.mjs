// Ground Sound I: glb -> compact line-drawing data (gs1.bin) for the product page.
// Per part: a simplified fill mesh (for hiding lines behind surfaces) and an edge list where each
// edge carries the normals of its two faces, so the shader can draw creases and silhouettes.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder, MeshoptSimplifier } from 'meshoptimizer';
import { writeFileSync } from 'node:fs';
await MeshoptDecoder.ready; await MeshoptSimplifier.ready;

const [, , IN, OUT] = process.argv;
const doc = await new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder }).read(IN);

// how much of each part to keep (fraction of triangles); small parts keep everything
const KEEP = { 'Alpha 6 A Left': 0.09, 'ALpha 6 aARight': 0.09, 'Lab12': 0.08 };
const ID = {
  'Main Housing': 'housing', 'Baffle Sub': 'baffleSub', 'Lab12': 'lab12',
  'Left Housing alpha': 'podL', 'Right Housing Alpha': 'podR', 'Alpha 6 A Left': 'alphaL', 'ALpha 6 aARight': 'alphaR',
  'Baffle Left': 'baffleL', 'Baffle Right': 'baffleR', 'Stand left': 'standL', 'stand right': 'standR',
  'Horn': 'horn', 'Horn Driver': 'hornDriver', 'Horn Driver Cover': 'hornCover', 'Horn Stand': 'hornStand',
  'DSP Back plate': 'plate', 'Connectors': 'connectors', 'Connector plugs': 'plugs', 'Wire': 'wire',
};

const mul = (m, x, y, z) => [m[0]*x+m[4]*y+m[8]*z+m[12], m[1]*x+m[5]*y+m[9]*z+m[13], m[2]*x+m[6]*y+m[10]*z+m[14]];
const parts = [];
for (const node of doc.getRoot().listNodes()) {
  const mesh = node.getMesh(); if (!mesh) continue;
  const M = node.getWorldMatrix();
  const P = [], I = [];
  for (const prim of mesh.listPrimitives()) {
    const pos = prim.getAttribute('POSITION'), base = P.length / 3, el = [];
    for (let i = 0; i < pos.getCount(); i++) { pos.getElement(i, el); P.push(...mul(M, el[0], el[1], el[2])); }
    const idx = prim.getIndices();
    if (idx) for (let i = 0; i < idx.getCount(); i++) I.push(base + idx.getScalar(i));
    else for (let i = 0; i < pos.getCount(); i++) I.push(base + i);
  }
  parts.push({ name: node.getName(), id: ID[node.getName()] || node.getName(), P: new Float32Array(P), I: new Uint32Array(I) });
}

// global bounds
const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
for (const p of parts) for (let i = 0; i < p.P.length; i += 3) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], p.P[i+k]); hi[k] = Math.max(hi[k], p.P[i+k]); }
const size = Math.max(hi[0]-lo[0], hi[1]-lo[1], hi[2]-lo[2]);
const eps = size * 2e-5;

function weld(P, I) {
  const map = new Map(), np = [], remap = new Uint32Array(P.length / 3);
  for (let i = 0; i < P.length / 3; i++) {
    const k = `${Math.round(P[i*3]/eps)},${Math.round(P[i*3+1]/eps)},${Math.round(P[i*3+2]/eps)}`;
    let j = map.get(k); if (j === undefined) { j = np.length / 3; map.set(k, j); np.push(P[i*3], P[i*3+1], P[i*3+2]); }
    remap[i] = j;
  }
  const ni = [];
  for (let t = 0; t < I.length; t += 3) { const a = remap[I[t]], b = remap[I[t+1]], c = remap[I[t+2]]; if (a !== b && b !== c && a !== c) ni.push(a, b, c); }
  return { P: new Float32Array(np), I: new Uint32Array(ni) };
}
function compact(P, I) {
  const used = new Int32Array(P.length / 3).fill(-1), np = [], ni = new Uint32Array(I.length);
  for (let t = 0; t < I.length; t++) { let j = used[I[t]]; if (j < 0) { j = used[I[t]] = np.length / 3; np.push(P[I[t]*3], P[I[t]*3+1], P[I[t]*3+2]); } ni[t] = j; }
  return { P: new Float32Array(np), I: ni };
}

const q = (v, k) => Math.round(((v - lo[k]) / size) * 65534 - 32767);
const qn = (v) => Math.max(-127, Math.min(127, Math.round(v * 127)));
const chunks = []; let off = 0;
const push = (buf) => { const pad = (4 - (off % 4)) % 4; if (pad) { chunks.push(new Uint8Array(pad)); off += pad; } const o = off; chunks.push(new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength)); off += buf.byteLength; return o; };
const header = { lo, size, parts: [] };
let totT = 0, totE = 0;
for (const part of parts) {
  let { P, I } = weld(part.P, part.I);
  const keep = KEEP[part.name] ?? 1;
  if (keep < 1) {
    const target = Math.floor((I.length / 3) * keep) * 3;
    const [si] = MeshoptSimplifier.simplify(I, P, 3, target, 0.01, []);
    ({ P, I } = compact(P, si));
  }
  // faces and their normals
  const nt = I.length / 3, FN = new Float32Array(nt * 3);
  for (let t = 0; t < nt; t++) {
    const a = I[t*3]*3, b = I[t*3+1]*3, c = I[t*3+2]*3;
    const ux = P[b]-P[a], uy = P[b+1]-P[a+1], uz = P[b+2]-P[a+2], vx = P[c]-P[a], vy = P[c+1]-P[a+1], vz = P[c+2]-P[a+2];
    let nx = uy*vz-uz*vy, ny = uz*vx-ux*vz, nz = ux*vy-uy*vx; const l = Math.hypot(nx, ny, nz) || 1;
    FN[t*3] = nx/l; FN[t*3+1] = ny/l; FN[t*3+2] = nz/l;
  }
  const edges = new Map();
  for (let t = 0; t < nt; t++) for (let e = 0; e < 3; e++) {
    const a = I[t*3+e], b = I[t*3+(e+1)%3], k = a < b ? a * 4294967296 + b : b * 4294967296 + a;
    const f = edges.get(k); if (f) f.push(t); else edges.set(k, [t]);
  }
  const E = []; // a, b, face1, face2 (face2 = -1 for open edges)
  for (const [k, f] of edges) {
    const a = Math.floor(k / 4294967296), b = k % 4294967296;
    if (f.length === 2) {
      const d = FN[f[0]*3]*FN[f[1]*3] + FN[f[0]*3+1]*FN[f[1]*3+1] + FN[f[0]*3+2]*FN[f[1]*3+2];
      if (d > 0.9995) continue; // flat: never a crease, and its faces face the same way
      E.push(a, b, f[0], f[1]);
    } else E.push(a, b, f[0], -1);
  }
  // fill: int16x4 positions, uint32 indices
  const fp = new Int16Array((P.length / 3) * 4);
  for (let i = 0; i < P.length / 3; i++) for (let k = 0; k < 3; k++) fp[i*4+k] = q(P[i*3+k], k);
  // edges: per vertex int16x4 pos + int8x4 n1 + int8x4 n2 (w of n2 = 1 for open edges)
  const ne = E.length / 4, eb = new ArrayBuffer(ne * 2 * 16), dv = new DataView(eb);
  for (let i = 0; i < ne; i++) {
    const [a, b, f1, f2] = E.slice(i*4, i*4+4);
    for (let s = 0; s < 2; s++) {
      const v = s ? b : a, o = (i*2+s) * 16;
      for (let k = 0; k < 3; k++) dv.setInt16(o + k*2, q(P[v*3+k], k), true);
      for (let k = 0; k < 3; k++) dv.setInt8(o + 8 + k, qn(FN[f1*3+k]));
      for (let k = 0; k < 3; k++) dv.setInt8(o + 12 + k, qn(f2 < 0 ? FN[f1*3+k] : FN[f2*3+k]));
      dv.setInt8(o + 15, f2 < 0 ? 1 : 0);
    }
  }
  const pl = [1e9,1e9,1e9], ph = [-1e9,-1e9,-1e9];
  for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) { pl[k] = Math.min(pl[k], P[i+k]); ph[k] = Math.max(ph[k], P[i+k]); }
  const big = P.length / 3 > 65535;
  const idx = big ? I : Uint16Array.from(I);
  header.parts.push({ id: part.id, min: pl, max: ph,
    fill: { v: push(fp), vn: P.length / 3, i: push(idx), in: I.length, big },
    edge: { o: push(new Uint8Array(eb)), n: ne * 2 } });
  totT += nt; totE += ne;
  console.log(part.id.padEnd(12), 'tris', String(nt).padStart(6), 'edges', String(ne).padStart(6));
}
const hj = new TextEncoder().encode(JSON.stringify(header));
const out = new Uint8Array(4 + hj.length + ((4 - (hj.length % 4)) % 4) + off);
new DataView(out.buffer).setUint32(0, hj.length, true);
out.set(hj, 4);
let o = 4 + hj.length + ((4 - (hj.length % 4)) % 4);
// offsets in the header are relative to the start of the data block
for (const c of chunks) { out.set(c, o); o += c.byteLength; }
writeFileSync(OUT, out);
console.log('total tris', totT, 'edges', totE, 'bytes', out.length, 'bounds', lo.map(v=>v.toFixed(2)), size.toFixed(2));
