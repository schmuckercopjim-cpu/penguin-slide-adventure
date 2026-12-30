// Weiche, organische Körper: Formen werden als Distanzfeld beschrieben (Kugeln, Kapseln, …),
// ineinander verschmolzen und einmalig beim Laden zu einem Gitternetz gemacht („Surface Nets“).
import * as THREE from '../three/three.module.js';
const C = new THREE.Color();
export const col = (hex) => { C.set(hex); return [C.r, C.g, C.b]; };

export const ball = (x, y, z, r, c, o = {}) => ({ k: 0, p: [x, y, z], r: Array.isArray(r) ? r : [r, r, r], c: col(c), ...o });
/** Kapsel von a nach b mit Radien ra, rb */
export const cap = (a, b, ra, rb, c, o = {}) => ({ k: 1, a, b, ra, rb, c: col(c), ...o });

function dist(q, x, y, z) {
  if (q.k === 0) {
    let dx = x - q.p[0], dy = y - q.p[1], dz = z - q.p[2];
    if (q.rz) { const c = Math.cos(q.rz), s = Math.sin(q.rz), t = dx * c + dy * s; dy = -dx * s + dy * c; dx = t; }
    if (q.rx) { const c = Math.cos(q.rx), s = Math.sin(q.rx), t = dy * c + dz * s; dz = -dy * s + dz * c; dy = t; }
    const [a, b, c] = q.r, k0 = Math.hypot(dx / a, dy / b, dz / c), k1 = Math.hypot(dx / (a * a), dy / (b * b), dz / (c * c));
    return k1 < 1e-9 ? -Math.min(a, b, c) : (k0 * (k0 - 1)) / k1;
  }
  const { a, b } = q, bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], ax = x - a[0], ay = y - a[1], az = z - a[2];
  const t = Math.max(0, Math.min(1, (ax * bx + ay * by + az * bz) / (bx * bx + by * by + bz * bz)));
  return Math.hypot(ax - bx * t, ay - by * t, az - bz * t) - (q.ra + (q.rb - q.ra) * t);
}
/**
 * prims: Liste aus ball/cap. o.sub = abziehen. blend = Verschmelzung (m), cell = Netzfeinheit (m)
 * paint(x,y,z,rgb,nx,ny,nz) darf die Farbe je Punkt ändern.
 */
export function mesh(prims, { blend = 0.1, cell = 0.05, paint, displace } = {}) {
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (const q of prims) if (!q.sub) for (let i = 0; i < 3; i++) {
    const m = q.k === 0 ? Math.max(...q.r) : 0;
    const l = q.k === 0 ? q.p[i] - m : Math.min(q.a[i] - q.ra, q.b[i] - q.rb), h = q.k === 0 ? q.p[i] + m : Math.max(q.a[i] + q.ra, q.b[i] + q.rb);
    lo[i] = Math.min(lo[i], l); hi[i] = Math.max(hi[i], h);
  }
  const pad = blend * 0.5 + cell * 2, N = [0, 1, 2].map((i) => Math.ceil((hi[i] - lo[i] + 2 * pad) / cell) + 1);
  for (let i = 0; i < 3; i++) lo[i] -= pad;
  const f = (x, y, z) => {
    let d = 1e9;
    for (const q of prims) {
      let e = dist(q, x, y, z);
      if (q.sub) { d = Math.max(d, -e); continue; }
      const k = q.blend ?? blend, h = Math.max(k - Math.abs(d - e), 0) / k;
      d = Math.min(d, e) - h * h * k * 0.25;
    }
    return displace ? d + displace(x, y, z) : d;
  };
  const [nx, ny, nz] = N, F = new Float32Array(nx * ny * nz), id = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) F[id(i, j, k)] = f(lo[0] + i * cell, lo[1] + j * cell, lo[2] + k * cell);
  const V = new Int32Array(nx * ny * nz).fill(-1), pos = [], nor = [], clr = [], idx = [];
  const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const v = [], b = id(i, j, k); let m = 0;
    for (let c = 0; c < 8; c++) { const g = F[b + (c & 1) + nx * ((c >> 1) & 1) + nx * ny * (c >> 2)]; v.push(g); if (g < 0) m++; }
    if (m === 0 || m === 8) continue;
    let x = 0, y = 0, z = 0, n = 0;
    for (const [p, q] of E) if (v[p] < 0 !== v[q] < 0) {
      const t = v[p] / (v[p] - v[q]);
      x += (p & 1) + ((q & 1) - (p & 1)) * t; y += ((p >> 1) & 1) + (((q >> 1) & 1) - ((p >> 1) & 1)) * t; z += (p >> 2) + ((q >> 2) - (p >> 2)) * t; n++;
    }
    x = lo[0] + (i + x / n) * cell; y = lo[1] + (j + y / n) * cell; z = lo[2] + (k + z / n) * cell;
    V[b] = pos.length / 3; pos.push(x, y, z);
    const e = cell * 0.5, gx = f(x + e, y, z) - f(x - e, y, z), gy = f(x, y + e, z) - f(x, y - e, z), gz = f(x, y, z + e) - f(x, y, z - e), l = Math.hypot(gx, gy, gz) || 1;
    nor.push(gx / l, gy / l, gz / l);
    let w = 0; const rgb = [0, 0, 0];
    for (const q of prims) if (!q.sub) { const s = q.soft ?? 0.035, u = Math.exp(-Math.max(0, dist(q, x, y, z)) / s) * (q.w ?? 1); w += u; for (let c = 0; c < 3; c++) rgb[c] += q.c[c] * u; }
    for (let c = 0; c < 3; c++) rgb[c] /= w || 1;
    if (paint) paint(x, y, z, rgb, gx / l, gy / l, gz / l);
    clr.push(...rgb);
  }
  const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (flip) idx.push(a, c, b, a, d, c); else idx.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const b = id(i, j, k), s = F[b] < 0;
    if (s !== F[b + 1] < 0) quad(V[b - nx - nx * ny], V[b - nx * ny], V[b], V[b - nx], !s);
    if (s !== F[b + nx] < 0) quad(V[b - 1 - nx * ny], V[b - 1], V[b], V[b - nx * ny], !s);
    if (s !== F[b + nx * ny] < 0) quad(V[b - 1 - nx], V[b - nx], V[b], V[b - 1], !s);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(clr, 3));
  g.setIndex(idx);
  return g;
}
