// Felsen, Bäume, Stämme, Rampen, Münzen … – alles prozedural erzeugt.
import * as THREE from '../three/three.module.js';
import { mergeGeometries, mergeVertices } from '../three/BufferGeometryUtils.js';
import { ball, cap, mesh, col } from './sdf.js';
import { rng, noise3, clamp, smooth } from '../util.js';

/** Einfarbige Geometrie mit Farbattribut (zum Zusammenfügen) */
export function tint(g, hex, f) {
  g = g.index ? g.toNonIndexed() : g; const c = col(hex), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const k = f ? f(g.attributes.position.getX(i), g.attributes.position.getY(i), g.attributes.position.getZ(i)) : 1; a[i * 3] = c[0] * k; a[i * 3 + 1] = c[1] * k; a[i * 3 + 2] = c[2] * k; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
}
export const place = (g, x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => { const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s)); return g.applyMatrix4(m); };
// zusammenfügen und doppelte Punkte teilen (die Grafikkarte rechnet dann nur einen Bruchteil der Ecken)
export const merge = (l) => mergeVertices(mergeGeometries(l.map((g) => { g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color', 'uv'].includes(k)) g.deleteAttribute(k); return g; }), false), 1e-4);

/** Fels: verrauschte Kugel mit Bruchkanten, r≈1, steht bei y=0 */
export function rockGeo(seed, c1 = '#8a5f45', c2 = '#c9966a', snow = false) {
  const g0 = new THREE.IcosahedronGeometry(1, 4); g0.deleteAttribute('uv'); g0.deleteAttribute('normal'); const g = mergeVertices(g0, 1e-3), p = g.attributes.position, n = p.count, a = new Float32Array(n * 3), A = col(c1), B = col(c2), S = col('#f4f9ff'), v = new THREE.Vector3();
  const R = rng(seed), cuts = Array.from({ length: 9 }, () => { const u = new THREE.Vector3(R() - .5, R() * .9 - .15, R() - .5).normalize(); return { u, d: .72 + R() * .22 }; });
  for (let i = 0; i < n; i++) {
    v.fromBufferAttribute(p, i).normalize(); let r = 1.06;
    for (const c of cuts) { const q = v.dot(c.u); if (q > .1) r = Math.min(r, c.d / q); }
    r *= .86 + .2 * noise3(v.x * 2.2 + seed, v.y * 2.2, v.z * 2.2) + .13 * noise3(v.x * 5.5, v.y * 8 + seed, v.z * 5.5);
    v.multiplyScalar(r); v.y = v.y * .95 + .5; p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  const N = g.attributes.normal;
  for (let i = 0; i < n; i++) { v.fromBufferAttribute(p, i); const t = clamp(.25 + N.getY(i) * .5 + noise3(v.x * 6, v.y * 16, v.z * 6) * .9 - .25, 0, 1), ao = .45 + .55 * smooth((v.y + .1) / .7), s = snow ? smooth((N.getY(i) - .35) * 4) : 0; for (let k = 0; k < 3; k++) { let c = (A[k] + (B[k] - A[k]) * t) * ao; c += (S[k] - c) * s; a[i * 3 + k] = c; } }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g;
}
export function moundGeo() {
  return mesh([cap([0, 0, 0], [.08, 2.3, 0], .85, .22, '#b5673c'), cap([.4, 0, .25], [.5, 1.35, .3], .4, .14, '#a85c34'), cap([-.42, 0, -.1], [-.48, 1.65, -.05], .42, .14, '#bd7044'), cap([0, 0, -.45], [.05, .95, -.5], .4, .15, '#a85c34'), ball(0, 0, 0, [1.15, .28, 1.1], '#a5683f')],
    { blend: .22, cell: .1, displace: (x, y, z) => (noise3(x * 4, y * 4, z * 4) - .5) * .16, paint: (x, y, z, c) => { const k = .72 + .5 * noise3(x * 6, y * 6, z * 6); const h = Math.sin(y * 9 + x * 5) * Math.sin(z * 8 + x * 6) > .82 ? .35 : 1; for (let i = 0; i < 3; i++) c[i] *= k * h; } });
}
export function spireGeo() {   // Tropfstein im Tunnel
  return mesh([cap([0, 0, 0], [.05, 2.6, 0], .72, .12, '#7a4a35'), cap([.35, 0, .2], [.42, 1.3, .22], .35, .08, '#8d573d'), ball(0, 0, 0, [1, .2, 1], '#6a3f2e')], { blend: .2, cell: .1, displace: (x, y) => Math.sin(y * 9) * .03, paint: (x, y, z, c) => { for (let i = 0; i < 3; i++) c[i] *= .75 + .5 * noise3(x * 4, y * 9, z * 4); } });
}
export function logGeo(w) {
  const g = new THREE.CylinderGeometry(.42, .46, w, 14, Math.max(6, w * 2 | 0), true); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + (noise3(x * 5, y * .8, z * 5) - .5) * .25; p.setXYZ(i, x * k, y, z * k); }
  g.computeVertexNormals();
  const L = [tint(g, '#7b4f30', (x, y, z) => .6 + .8 * noise3(x * 14, y * 1.4, z * 14))];
  for (const s of [-1, 1]) { const c = new THREE.CircleGeometry(.43, 14); L.push(tint(place(c, 0, s * w / 2, 0, -s * Math.PI / 2), '#dba968', (x, y, z) => .75 + .25 * Math.sin(Math.hypot(x, z) * 45))); }
  const R = rng(w * 100 | 0);
  for (let i = 0; i < 3; i++) L.push(tint(place(new THREE.CylinderGeometry(.06, .11, .6, 6), .25, (R() - .5) * w * .8, .35, .9, 0, -.7 + R()), '#7b4f30'));
  const m = merge(L); m.rotateZ(Math.PI / 2); m.translate(0, .36, 0); return m;
}
export function weedGeo() {
  const R = rng(5), L = [];
  for (let i = 0; i < 17; i++) { const r = .5 + R() * .36, g = new THREE.TorusGeometry(r, .024 + R() * .02, 4, 15, 3.5 + R() * 2.7); L.push(tint(place(g, (R() - .5) * .3, (R() - .5) * .3, (R() - .5) * .3, R() * 6, R() * 6, R() * 6), i % 3 ? '#a8743f' : '#7d5128')); }
  for (let i = 0; i < 40; i++) { const u = new THREE.Vector3(R() - .5, R() - .5, R() - .5).normalize().multiplyScalar(.78); const g = new THREE.ConeGeometry(.02, .22, 3); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), u.clone().normalize())); g.translate(u.x, u.y, u.z); L.push(tint(g, '#caa066')); }
  return merge(L);
}
/** Schirmakazie: Stamm + Blätterdach. Liefert {trunk, crown} */
export function acaciaGeo(seed) {
  const R = rng(seed), H = 5.2 + R() * 1.6, prim = [], tips = [], B = '#6a4a35';
  const fork = 1.7 + R() * .6, lean = (R() - .5) * .5; prim.push(cap([0, -.4, 0], [lean, fork, 0], .42, .27, B));
  const n = 4 + (R() * 2 | 0);
  for (let i = 0; i < n; i++) { const a = i / n * 6.283 + R() * .6, d = 1.3 + R() * .7, m = [lean + Math.cos(a) * d * .55, fork + (H - fork) * .55, Math.sin(a) * d * .55], e = [lean + Math.cos(a) * d * 1.5, H - .2 + R() * .3, Math.sin(a) * d * 1.5]; prim.push(cap([lean, fork - .1, 0], m, .2, .13, B), cap(m, e, .13, .06, B)); tips.push(e); }
  const trunk = mesh(prim, { blend: .16, cell: .23, paint: (x, y, z, c) => { const k = .7 + .6 * noise3(x * 8, y * 2, z * 8); for (let i = 0; i < 3; i++) c[i] *= k; } });
  const L = [], n1 = col('#5d7430'), n2 = col('#a7a648'), n3 = col('#2c3b1b');
  const card = (x, y, z, s, up) => {
    const g = new THREE.PlaneGeometry(s, s); g.rotateX(-Math.PI / 2 + (R() - .5) * 1.1); g.rotateY(R() * 6.283); g.rotateZ((R() - .5) * .8); g.translate(x, y, z);
    const N = g.attributes.normal, a = new Float32Array(12); const o = new THREE.Vector3(x - lean, 2.2, z).normalize();
    for (let i = 0; i < 4; i++) { N.setXYZ(i, o.x, o.y, o.z); const c0 = up > .5 ? n1 : n3, c1 = up > .5 ? n2 : n1, t = up > .5 ? (up - .5) * 2 * (.4 + R() * .6) : up * 2; for (let k = 0; k < 3; k++) a[i * 3 + k] = c0[k] + (c1[k] - c0[k]) * t; }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3)); L.push(g);
  };
  const blobs = [[lean, H + .55, 0, 2.3], ...tips.map((e) => [e[0], e[1] + .15, e[2], 1.45 + R() * .5])];
  for (const [x, y, z, r] of blobs) for (let i = 0; i < 26; i++) { const a = R() * 6.283, d = Math.sqrt(R()) * r, up = R(); card(x + Math.cos(a) * d, y + (up - .35) * .75 * (1 - (d / r) ** 2 * .6), z + Math.sin(a) * d, 1.25 + R() * .5, up); }
  return { trunk, crown: merge(L) };
}
/** Verschneite Tanne */
export function pineGeo(seed) {
  const R = rng(seed), L = [], H = 6 + R() * 3, G = col('#1f4a3c'), S = col('#f2f8ff');
  L.push(tint(place(new THREE.CylinderGeometry(.12, .24, 1.6, 7), 0, .6, 0), '#5b4030'));
  const t = 7;
  for (let i = 0; i < t; i++) {
    const f = i / (t - 1), r = 2 * (1 - f * .86), y = 1.1 + f * (H - 1.8), g = new THREE.ConeGeometry(r, 1.7 * (1 - f * .35), 18, 3, true), p = g.attributes.position;
    for (let j = 0; j < p.count; j++) { const x = p.getX(j), z = p.getZ(j), a = Math.atan2(z, x), q = Math.hypot(x, z), k = 1 + .2 * Math.sin(a * 9 + i * 2) * (q / r); p.setXYZ(j, x * k, p.getY(j) - .22 * (q / r) * (1 + Math.sin(a * 9 + i * 2)), z * k); }
    g.computeVertexNormals(); g.translate(0, y, 0); const h = g.toNonIndexed(), P = h.attributes.position, a = new Float32Array(P.count * 3);
    for (let j = 0; j < P.count; j++) { const x = P.getX(j), z = P.getZ(j), q = Math.hypot(x, z) / r, s = clamp(noise3(x * 2 + i, P.getY(j), z * 2) * 1.7 - .35 + (q > .8 ? .1 : 0), 0, 1); for (let k = 0; k < 3; k++) a[j * 3 + k] = G[k] * (.6 + q * .7) * (1 - s) + S[k] * s; }
    h.setAttribute('color', new THREE.BufferAttribute(a, 3)); L.push(h);
  }
  return merge(L);
}
export function grassGeo() {   // Büschel aus gebogenen Halmen
  const R = rng(11), pos = [], nor = [], c = [];
  for (let i = 0; i < 7; i++) {
    const a = R() * 6.283, d = R() * .22, x = Math.cos(a) * d, z = Math.sin(a) * d, h = .45 + R() * .5, w = .035 + R() * .02, b = R() * 6.283, cx = Math.cos(b) * w, cz = Math.sin(b) * w, bx = Math.cos(a) * h * .45, bz = Math.sin(a) * h * .45;
    const q = [[x - cx, 0, z - cz], [x + cx, 0, z + cz], [x - cx * .7 + bx * .35, h * .6, z - cz * .7 + bz * .35], [x + cx * .7 + bx * .35, h * .6, z + cz * .7 + bz * .35], [x + bx, h, z + bz]], s = [.42, .42, .85, .85, 1.25];
    for (const k of [0, 1, 2, 1, 3, 2, 2, 3, 4]) { pos.push(...q[k]); nor.push(Math.cos(a) * .3, .95, Math.sin(a) * .3); c.push(s[k], s[k], s[k] * .92); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return mergeVertices(g, 1e-4);
}
export function bushGeo(seed, c1 = '#4c5a2a', c2 = '#9a8f45') {
  const R = rng(seed), L = [], A = col(c1), B = col(c2);
  for (let i = 0; i < 34; i++) { const a = R() * 6.283, d = Math.sqrt(R()) * .8, y = .15 + R() * .75 * (1 - d * .7), g = new THREE.PlaneGeometry(.75, .75); g.rotateX((R() - .5) * 1.8); g.rotateY(R() * 6.283); g.translate(Math.cos(a) * d, y, Math.sin(a) * d); const N = g.attributes.normal, q = new Float32Array(12); for (let j = 0; j < 4; j++) { N.setXYZ(j, Math.cos(a) * d * .7, .8, Math.sin(a) * d * .7); const t = clamp(y + R() * .3 - .1, 0, 1); for (let k = 0; k < 3; k++) q[j * 3 + k] = (A[k] + (B[k] - A[k]) * t) * (.6 + y * .5); } g.setAttribute('color', new THREE.BufferAttribute(q, 3)); L.push(g); }
  return merge(L);
}
export function leafTex() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), R = rng(3);
  for (let i = 0; i < 230; i++) { const a = R() * 6.283, d = Math.sqrt(R()) * 56, v = 165 + R() * 90 | 0; g.save(); g.translate(64 + Math.cos(a) * d, 64 + Math.sin(a) * d); g.rotate(R() * 6.283); g.fillStyle = `rgb(${v},${v},${v * .9 | 0})`; g.beginPath(); g.ellipse(0, 0, 7.5, 3.1, 0, 0, 6.283); g.fill(); g.restore(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
/** Körnige Bodenstruktur (Helligkeit) + passende Reliefkarte */
export function groundTex(kind) {
  const n = 256, c = document.createElement('canvas'), b = document.createElement('canvas'); c.width = c.height = b.width = b.height = n;
  const H = new Float32Array(n * n), R = rng(9), wrap = (f, x, y, q) => { const u = x / n * q, v = y / n * q, s = (a, d) => noise3(((a % q) + q) % q, ((d % q) + q) % q, f); const i = Math.floor(u), j = Math.floor(v); let p = u - i, r = v - j; p = p * p * (3 - 2 * p); r = r * r * (3 - 2 * r); return (s(i, j) * (1 - p) + s(i + 1, j) * p) * (1 - r) + (s(i, j + 1) * (1 - p) + s(i + 1, j + 1) * p) * r; };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let h = wrap(1.5, x, y, 6) * .4 + wrap(2.5, x, y, 17) * .3 + wrap(3.5, x, y, 48) * .3; if (kind === 'snow') h = h * .5 + .25; H[y * n + x] = h; }
  if (kind !== 'snow') for (let i = 0; i < 420; i++) { const x = R() * n | 0, y = R() * n | 0, r = 1 + R() * 2.6; for (let a = -4; a <= 4; a++) for (let d = -4; d <= 4; d++) { const q = 1 - Math.hypot(a, d) / r; if (q > 0) H[((y + a + n) % n) * n + ((x + d + n) % n)] += q * .35; } }
  const I = new ImageData(n, n), J = new ImageData(n, n), at = (x, y) => H[((y + n) % n) * n + ((x + n) % n)];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4, v = clamp((kind === 'snow' ? 215 : 150) + at(x, y) * (kind === 'snow' ? 40 : 125), 0, 255); I.data[i] = I.data[i + 1] = I.data[i + 2] = v; I.data[i + 3] = 255; const dx = (at(x - 1, y) - at(x + 1, y)) * 2.2, dy = (at(x, y - 1) - at(x, y + 1)) * 2.2, l = Math.hypot(dx, dy, 1); J.data[i] = (dx / l * .5 + .5) * 255; J.data[i + 1] = (dy / l * .5 + .5) * 255; J.data[i + 2] = (1 / l * .5 + .5) * 255; J.data[i + 3] = 255; }
  c.getContext('2d').putImageData(I, 0, 0); b.getContext('2d').putImageData(J, 0, 0);
  const T = [new THREE.CanvasTexture(c), new THREE.CanvasTexture(b)]; T[0].colorSpace = THREE.SRGBColorSpace; for (const t of T) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; } return T;
}
export const paintTex = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
/** Holzrampe mit aufgemalten Fischgräten-Pfeilen; Profil kommt aus der Physik */
export function rampMesh(r, track) {
  const tex = paintTex(256, 512, (g, w, h) => {
    const R = rng(r.s | 0);
    for (let i = 0; i < 12; i++) { const v = 150 + R() * 45; g.fillStyle = `rgb(${v + 30},${v * .72},${v * .4})`; g.fillRect(0, i * h / 12, w, h / 12); g.fillStyle = 'rgba(50,25,8,.55)'; g.fillRect(0, i * h / 12, w, 3); for (let k = 0; k < 14; k++) { g.fillStyle = `rgba(60,30,10,${R() * .22})`; g.fillRect(R() * w, i * h / 12 + R() * h / 12, 30 + R() * 90, 1.5); } }
    g.lineWidth = 20; g.lineJoin = 'round'; g.lineCap = 'round';
    for (let i = 0; i < 3; i++) { const y = 130 + i * 145; g.strokeStyle = '#fff6df'; g.beginPath(); g.moveTo(64, y + 44); g.lineTo(128, y - 22); g.lineTo(192, y + 44); g.stroke(); g.strokeStyle = '#1f8fe0'; g.lineWidth = 11; g.stroke(); g.lineWidth = 20; }
  });
  const N = 12, P = [], U = [], I = [], v = {}, x0 = r.x || 0;
  for (let i = 0; i <= N; i++) { const s = r.s + r.len * i / N; for (const x of [-1, 1]) for (const lo of [0, 1]) { const X = x0 + x * r.w / 2; track.pos(s, X, track.surface(s, X) + (lo ? -.3 : track.rampH(r, s) + .05), v); P.push(v.x, v.y, v.z); U.push(x * .5 + .5, i / N); } }
  for (let i = 0; i < N; i++) { const a = i * 4, b = a + 4; I.push(a, a + 2, b + 2, a, b + 2, b, a, b, b + 1, a, b + 1, a + 1, a + 2, a + 3, b + 3, a + 2, b + 3, b + 2); }
  const e = N * 4; I.push(e, e + 2, e + 3, e, e + 3, e + 1);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); const q = g.toNonIndexed(); q.computeVertexNormals();
  const m = new THREE.Mesh(q, new THREE.MeshLambertMaterial({ map: tex, side: THREE.DoubleSide })); m.castShadow = m.receiveShadow = true; return m;
}
export function coinGeo() {   // Goldmünze mit geprägtem Fisch
  const G = '#ffc21f', D = '#ff9d0a', L = [tint(new THREE.CylinderGeometry(.4, .4, .09, 18), D), tint(place(new THREE.TorusGeometry(.38, .055, 5, 18), 0, 0, 0, Math.PI / 2), G)];
  for (const s of [-1, 1]) { L.push(tint(place(new THREE.SphereGeometry(.15, 7, 4), .04, s * .05, 0, 0, 0, 0, [1.2, .3, .75]), '#ffe27a')); L.push(tint(place(new THREE.ConeGeometry(.1, .14, 4), -.18, s * .05, 0, 0, 0, -Math.PI / 2, [1, 1, .3]).rotateX(Math.PI / 2 * 0), '#ffe27a')); }
  const g = merge(L); g.rotateX(Math.PI / 2); return g;
}
export function starGeo() { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 + Math.PI / 2, r = i % 2 ? .3 : .62; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: .14, bevelEnabled: true, bevelSize: .07, bevelThickness: .09, bevelSegments: 3 }); g.translate(0, 0, -.07); return g; }
export function gemGeo() { const g = new THREE.LatheGeometry([[0, .5], [.26, .48], [.44, .28], [0, -.5]].map((p) => new THREE.Vector2(...p)).reverse(), 8).toNonIndexed(); g.computeVertexNormals(); return g; }
export function chestMesh() {
  const g = merge([tint(place(new THREE.BoxGeometry(1.3, .65, .8), 0, .33, 0), '#8a4f24'), tint(place(new THREE.CylinderGeometry(.4, .4, 1.3, 14, 1, false, 0, Math.PI), 0, .66, 0, 0, 0, Math.PI / 2).rotateX(0), '#9b5c2b'), ...[-.5, 0, .5].map((x) => tint(place(new THREE.BoxGeometry(.12, .7, .84), x, .34, 0), '#ffc62e')), tint(place(new THREE.BoxGeometry(.26, .26, .1), 0, .62, .43), '#ffe27a'), tint(place(new THREE.BoxGeometry(1.34, .08, .86), 0, .66, 0), '#ffc62e')]);
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .4, metalness: .2 })); m.castShadow = true; return m;
}
export function magnetMesh() { const g = merge([tint(new THREE.TorusGeometry(.3, .11, 10, 18, Math.PI), '#e8364a'), tint(place(new THREE.CylinderGeometry(.11, .11, .26, 10), -.3, -.13, 0), '#e8364a'), tint(place(new THREE.CylinderGeometry(.11, .11, .26, 10), .3, -.13, 0), '#e8364a'), tint(place(new THREE.CylinderGeometry(.115, .115, .14, 10), -.3, -.3, 0), '#eef3f8'), tint(place(new THREE.CylinderGeometry(.115, .115, .14, 10), .3, -.3, 0), '#eef3f8')]); return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .3, metalness: .3 })); }
/** Tor quer über die Bahn: Ziel oder Checkpoint */
export function gateMesh(text, w, h, finish) {
  const G = new THREE.Group(), pole = tint(new THREE.CylinderGeometry(.16, .2, h + 1, 10).translate(0, h / 2 - .5, 0), '#8a5a33', (x, y) => .8 + .3 * Math.sin(y * 9));
  const pm = new THREE.MeshLambertMaterial({ vertexColors: true });
  for (const s of [-1, 1]) { const p = new THREE.Mesh(pole, pm); p.position.x = s * w / 2; p.castShadow = true; G.add(p); const b = new THREE.Mesh(new THREE.SphereGeometry(.3, 14, 10), new THREE.MeshStandardMaterial({ color: finish ? '#ffc62e' : '#1f8fe0', roughness: .3 })); b.position.set(s * w / 2, h + .6, 0); G.add(b); }
  const t = paintTex(1024, 192, (g, W, H) => {
    g.fillStyle = finish ? '#fffaf0' : '#1f8fe0'; g.fillRect(0, 0, W, H);
    if (finish) for (let i = 0; i < 32; i++) for (const y of [0, 1, 4, 5]) if ((i + y) % 2) { g.fillStyle = '#1b2130'; g.fillRect(i * 32, y * 32, 32, 32); }
    g.font = '900 104px ui-rounded, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 22; g.lineJoin = 'round'; g.strokeStyle = finish ? '#fffaf0' : '#0c4f8c'; g.strokeText(text, W / 2, H / 2 + 4); g.fillStyle = finish ? '#e8364a' : '#fff'; g.fillText(text, W / 2, H / 2 + 4);
  });
  const bg = new THREE.PlaneGeometry(w, w * .1875 * .8, 24, 1); bg.attributes.position.array.forEach((v, i, a) => { if (i % 3 === 1) a[i] -= (1 - (2 * a[i - 1] / w) ** 2) * .3; });
  const b = new THREE.Mesh(bg, new THREE.MeshLambertMaterial({ map: t, emissive: '#fff', emissiveMap: t, emissiveIntensity: .25 })); b.position.y = h - .5; b.castShadow = true; G.add(b); const back = new THREE.Mesh(bg, b.material); back.position.copy(b.position); back.rotation.y = Math.PI; G.add(back); return G;
}
