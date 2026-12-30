// Winterstadt: Dächer, Wohnungen, Lüftungsschacht, Kanal und Straße entstehen als zusammenhängende Räume entlang der Strecke.
import * as THREE from '../three/three.module.js';
import * as P from '../models/props.js';
import * as P2 from '../models/props2.js';
import { rng, noise3, clamp, lerp } from '../util.js';

const DEEP = -18;   // Straße unter den Dächern
/** Räume: halbe Breite der Wand, Höhe, Licht */
export const ROOMS = {
  living: { H: 4.8, sky: '#ffe3bd', ground: '#c79a72', I: 2.1, lamp: '#fff0c4' }, kitchen: { H: 4.8, sky: '#f4fbff', ground: '#b9c4c4', I: 2.2, lamp: '#ffffff' }, stairs: { H: 5.6, sky: '#ffe9cc', ground: '#b09478', I: 2, lamp: '#fff0c4' },
  loft: { H: 7.4, sky: '#fff0da', ground: '#c0a080', I: 2.3, lamp: '#ffd98a' }, vent: { H: 4.7, sky: '#dfe9f2', ground: '#8f9aa6', I: 1.8, lamp: '#bfe6ff' }, sewer: { H: 6, sky: '#ffe2ae', ground: '#8f8a6a', I: 1.7, lamp: '#ffd98a' },
};
const tex = (env, w, h, f, srgb = true) => { const t = env.keep(P.paintTex(w, h, f)); if (!srgb) t.colorSpace = THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const speck = (g, w, h, n, c, R, s = 2) => { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${c},${R() * .22})`; g.fillRect(R() * w, R() * h, 1 + R() * s, 1 + R() * s); } };
function bricks(g, w, h, base, R, bw = 32, bh = 13) { for (let y = 0; y < h; y += bh) for (let x = -bw; x < w; x += bw) { const v = .82 + R() * .3, o = (y / bh) % 2 ? bw / 2 : 0; g.fillStyle = `rgb(${base.map((c) => Math.min(255, c * v) | 0).join()})`; g.fillRect(x + o + 1, y + 1, bw - 2, bh - 2); } }

function facade(env, base, seed) {
  const lit = env.T.lit ?? .4, wins = [[22, 24], [150, 24], [22, 152], [150, 152]], R0 = rng(seed), on = wins.map(() => R0() < lit * .62);
  const paint = (glow) => (g, w, h) => { const R = rng(seed + 7); if (glow) { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); } else { g.fillStyle = `rgb(${base.map((c) => c * .62 | 0).join()})`; g.fillRect(0, 0, w, h); bricks(g, w, h, base, R, 24, 10); }
    wins.forEach(([x, y], i) => { if (!glow) { g.fillStyle = '#d8cfc0'; g.fillRect(x - 7, y - 9, 98, 100); g.fillStyle = '#27303c'; g.fillRect(x, y, 84, 82); } const gr = g.createLinearGradient(x, y, x + 60, y + 82); on[i] ? (gr.addColorStop(0, '#ffd98a'), gr.addColorStop(1, '#ff9a3c')) : (gr.addColorStop(0, '#7f97b8'), gr.addColorStop(1, '#36465e')); if (!glow || on[i]) { g.fillStyle = gr; for (const [a, b] of [[4, 4], [44, 4], [4, 42], [44, 42]]) g.fillRect(x + a, y + b, 36, 36); } if (!glow) { g.fillStyle = '#f3f8ff'; g.fillRect(x - 9, y + 86, 102, 8); } }); };
  const m = env.keep(new THREE.MeshLambertMaterial({ map: tex(env, 256, 256, paint(false)), side: THREE.DoubleSide, emissive: '#ffffff', emissiveMap: tex(env, 256, 256, paint(true)), emissiveIntensity: .35 + lit * .4 })); return m;
}
export function* buildCity(env) {
  const t = env.track, D = env.def, R = rng(31), K = (o) => env.keep(o), v = {}, M = (map, o = {}) => K(new THREE.MeshLambertMaterial({ map, side: THREE.DoubleSide, ...o })), vc = env.vc = K(new THREE.MeshLambertMaterial({ vertexColors: true }));
  D.zones[0].from = 0; D.zones[D.zones.length - 1].to = D.length;
  const T = {
    roof: M(tex(env, 256, 256, (g, w, h) => { g.fillStyle = '#7d8794'; g.fillRect(0, 0, w, h); speck(g, w, h, 1500, '30,36,44', R); g.fillStyle = 'rgba(40,46,56,.5)'; g.fillRect(0, 0, w, 3); g.fillRect(0, 0, 3, h); const I = g.getImageData(0, 0, w, h), N = (x, y, q, z) => { const u = x / w * q, r = y / h * q, i = Math.floor(u), j = Math.floor(r); let a = u - i, b = r - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); const s = (c, d) => noise3(c % q, d % q, z); return lerp(lerp(s(i, j), s(i + 1, j), a), lerp(s(i, j + 1), s(i + 1, j + 1), a), b); }; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = clamp((N(x, y, 4, 1.5) * .5 + N(x, y, 9, 2.5) * .3 + N(x, y, 28, 3.5) * .2 - .47) * 9, 0, 1) * .88, o = (y * w + x) * 4; for (let c = 0; c < 3; c++) I.data[o + c] += ([240, 246, 253][c] - I.data[o + c]) * k; } g.putImageData(I, 0, 0); })),
    wood: M(tex(env, 256, 256, (g, w, h) => { for (let i = 0; i < 8; i++) for (let j = -1; j < 3; j++) { const k = .84 + R() * .26; g.fillStyle = `rgb(${196 * k | 0},${138 * k | 0},${84 * k | 0})`; g.fillRect(i * 32 + 1, j * 128 + (i % 3) * 42 + 1, 30, 126); } speck(g, w, h, 900, '80,40,10', R, 5); })),
    tiles: M(tex(env, 256, 256, (g, w, h) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? '#e9eef0' : '#6fa3b0'; g.fillRect(i * 64 + 1, j * 64 + 1, 62, 62); } })),
    steps: M(tex(env, 128, 256, (g, w, h) => { for (let j = 0; j < 8; j++) { const y = j * 32; g.fillStyle = '#b98a5c'; g.fillRect(0, y, w, 32); g.fillStyle = '#e0b98a'; g.fillRect(0, y, w, 6); g.fillStyle = '#6a4526'; g.fillRect(0, y + 25, w, 7); } g.fillStyle = '#c03a48'; g.fillRect(34, 0, 60, h); for (let j = 0; j < 8; j++) { g.fillStyle = 'rgba(40,0,10,.35)'; g.fillRect(34, j * 32 + 25, 60, 7); } })),
    metal: M(tex(env, 256, 256, (g, w, h) => { g.fillStyle = '#9aa6b2'; g.fillRect(0, 0, w, h); speck(g, w, h, 900, '255,255,255', R, 14); for (const q of [0, 128]) { g.fillStyle = '#6a7682'; g.fillRect(0, q, w, 5); g.fillRect(q, 0, 4, h); g.fillStyle = '#d3dbe3'; for (let i = 0; i < 8; i++) { g.beginPath(); g.arc(16 + i * 32, q + 14, 4, 0, 7); g.fill(); } } })),
    sewer: M(tex(env, 256, 256, (g, w, h) => { g.fillStyle = '#4a463c'; g.fillRect(0, 0, w, h); bricks(g, w, h, [122, 116, 92], R, 42, 21); speck(g, w, h, 700, '30,60,30', R, 8); })),
    street: M(tex(env, 256, 256, (g, w, h) => { g.fillStyle = '#c5d0dc'; g.fillRect(0, 0, w, h); speck(g, w, h, 1400, '90,105,125', R, 3); for (const x of [40, 72, 180, 212]) { g.fillStyle = 'rgba(95,108,128,.35)'; g.fillRect(x, 0, 14, h); } })),
    snow: K(new THREE.MeshLambertMaterial({ color: env.T.bank, side: THREE.DoubleSide })), ceil: K(new THREE.MeshLambertMaterial({ color: '#f1e9dc', side: THREE.DoubleSide })),
    water: env.liquid('water', '#5f8a55'),
  };
  const frame = (g, x, y, w, h, c) => { g.fillStyle = '#6b4526'; g.fillRect(x - 6, y - 6, w + 12, h + 12); g.fillStyle = c; g.fillRect(x, y, w, h); };
  const W = {   // Wände: 512 × 256 Punkte = 10 m × Raumhöhe
    living: M(tex(env, 512, 256, (g, w, h) => { g.fillStyle = '#d9b98f'; g.fillRect(0, 0, w, h); for (let i = 0; i < 32; i++) { g.fillStyle = i % 2 ? '#e2c69e' : '#cfa97b'; g.fillRect(i * 16, 0, 16, h); } g.fillStyle = '#8a5a34'; g.fillRect(0, h - 60, w, 60); g.fillStyle = '#a8713f'; for (let i = 0; i < 8; i++) g.fillRect(i * 64 + 6, h - 50, 52, 38); frame(g, 60, 50, 110, 80, '#6fb0d8'); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(64, 128); g.lineTo(110, 70); g.lineTo(165, 128); g.fill(); frame(g, 235, 40, 70, 95, '#e8885a'); g.fillStyle = '#1f2836'; g.fillRect(360, 30, 116, 130); g.fillStyle = '#9fc0e2'; for (const [a, b] of [[366, 36], [421, 36], [366, 98], [421, 98]]) g.fillRect(a, b, 49, 56); })),
    kitchen: M(tex(env, 512, 256, (g, w, h) => { for (let i = 0; i < 20; i++) for (let j = 0; j < 10; j++) { g.fillStyle = (i * 7 + j * 3) % 5 ? '#eef4f4' : '#a9d0d4'; g.fillRect(i * 26, j * 26, 24, 24); } g.fillStyle = '#3f8f8a'; g.fillRect(0, 0, w, 64); g.fillRect(0, h - 92, w, 92); g.fillStyle = '#57a8a2'; for (let i = 0; i < 6; i++) { g.fillRect(i * 86 + 5, 6, 76, 50); g.fillRect(i * 86 + 5, h - 72, 76, 66); } g.fillStyle = '#d9cbb0'; g.fillRect(0, h - 98, w, 12); g.fillStyle = '#ffd36b'; for (let i = 0; i < 6; i++) { g.fillRect(i * 86 + 38, 48, 12, 4); g.fillRect(i * 86 + 38, h - 66, 12, 4); } })),
    stairs: M(tex(env, 512, 256, (g, w, h) => { g.fillStyle = '#e6d9c3'; g.fillRect(0, 0, w, h); g.fillStyle = '#7fa39a'; g.fillRect(0, h - 110, w, 110); g.fillStyle = '#5a3a22'; g.fillRect(0, h - 116, w, 10); for (let i = 0; i < 16; i++) { g.fillStyle = '#5a3a22'; g.fillRect(i * 32 + 12, h - 106, 6, 100); } frame(g, 200, 40, 90, 70, '#c9a0c0'); })),
    loft: M(tex(env, 512, 256, (g, w, h) => { g.fillStyle = '#6f4436'; g.fillRect(0, 0, w, h); bricks(g, w, h, [172, 98, 74], R, 26, 9); for (const x of [40, 296]) { g.fillStyle = '#1d232c'; g.fillRect(x, 24, 176, 170); const gr = g.createLinearGradient(0, 24, 0, 194); gr.addColorStop(0, env.T.sky[0]); gr.addColorStop(1, env.T.sky[1]); g.fillStyle = gr; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) g.fillRect(x + 5 + i * 43, 29 + j * 41, 38, 36); } })),
    vent: T.metal, sewer: T.sewer,
  };
  const F = [facade(env, [176, 92, 70], 3), facade(env, [196, 160, 112], 9), facade(env, [142, 128, 122], 15)];
  const wall = (a, b, x, h0, h1, mat, kx = .1, ky) => { const pos = [], uv = [], idx = [], n = Math.max(1, Math.ceil((b - a) / 4)); for (let i = 0; i <= n; i++) for (const q of [0, 1]) { const s = lerp(a, b, i / n); t.pos(s, x, q ? h1 : h0, v); pos.push(v.x, v.y, v.z); uv.push(s * kx, ky ? (q ? h1 : h0) * ky : q); } for (let i = 0; i < n; i++) { const o = i * 2; idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); } const g = K(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; env.chunk((a + b) / 2).add(m); return m; };
  const face = (s, x0, x1, h0, h1, mat) => { const g = K(new THREE.PlaneGeometry(x1 - x0, h1 - h0)), u = g.attributes.uv; for (let i = 0; i < 4; i++) u.setXY(i, (u.getX(i) * (x1 - x0) + x0) / 8, (u.getY(i) * (h1 - h0) + h0) / 7); const m = new THREE.Mesh(g, mat), th = t.theta(s), c = (x0 + x1) / 2; m.position.set(t.at(t.px, s) + Math.cos(th) * c, t.baseY(s) + (h0 + h1) / 2, t.at(t.pz, s) + Math.sin(th) * c); m.rotation.y = -th; m.receiveShadow = true; env.chunk(s).add(m); };
  /** Hauswand mit Öffnung, durch die gefahren wird */
  const portal = (s, w, h, mat, low, wide, high) => { face(s, -wide, -w, low, high, mat); face(s, w, wide, low, high, mat); face(s, -w, w, h, high, mat); if (low < 0) face(s, -w, w, low, 0, mat);
    for (const [cx, cy, bw, bh] of [[-w - .15, h / 2, .45, h + .4], [w + .15, h / 2, .45, h + .4], [0, h + .1, w * 2 + .8, .45]]) { const m = new THREE.Mesh(K(P.tint(new THREE.BoxGeometry(bw, bh, .7), '#e9e2d4')), vc), th = t.theta(s); m.position.set(t.at(t.px, s) + Math.cos(th) * cx, t.baseY(s) + cy, t.at(t.pz, s) + Math.sin(th) * cx); m.rotation.y = -th; m.castShadow = true; env.chunk(s).add(m); } };
  // Ausschnitte ohne Schluchten und Röhren
  const spans = (a, b, step, f, tubes = true) => { let s = a; while (s < b - .01) { const g = t.gapAt(s + .01), q = tubes && t.tunnels.find((n) => s + .01 >= n.from && s < n.to); if (g) { s = Math.min(b, g.to); continue; } if (q) { s = Math.min(b, q.to); continue; } let e = Math.min(b, s + step); for (const n of [...t.gaps, ...(tubes ? t.tunnels : [])]) if (n.from > s + .01 && n.from < e) e = n.from; f(s, e); s = e; } };
  const lampG = K(new THREE.SphereGeometry(.32, 12, 9)), bG = [[18, 30, 18], [14, 38, 14], [22, 24, 18]].map(([w, h, d]) => { const g = new THREE.BoxGeometry(w, h, d), u = g.attributes.uv, n = g.attributes.normal; for (let i = 0; i < u.count; i++) { const k = Math.abs(n.getX(i)) > .5 ? d : w; u.setXY(i, u.getX(i) * k / 8, u.getY(i) * h / 7); } g.translate(0, h / 2, 0); return K(g); }), capG = K(P.tint(new THREE.BoxGeometry(1, 1, 1), '#f3f8ff')), H3 = [30, 38, 24], W3 = [[18, 18], [14, 14], [22, 18]];
  const deco = { chimney: K(P2.chimneyGeo()), tank: K(P2.tankGeo()), pine: K(P.pineGeo(2)), car: K(P2.carGeo('#4a7fc0')), car2: K(P2.carGeo('#c4452f')) };
  let prev = null, cnt = 0;
  for (const z of D.zones) {
    const room = ROOMS[z.k], k = z.k === 'chase' ? 'roof' : z.k, hw = room ? (z.half ? z.half + 1.7 : 7.4) : 8, out = !room, a = z.from, b = z.to, first = z === D.zones[0];
    const floor = { roof: T.roof, street: T.street, living: T.wood, kitchen: T.tiles, stairs: T.steps, loft: T.wood, vent: T.metal, sewer: T.sewer }[k];
    spans(a, b, 20, (s, e) => env.chunk((s + e) / 2).add(env.ribbon(s, e, 2, [-hw, hw], 0, floor, k === 'stairs' ? .125 : .16, 8)));
    for (const n of t.tunnels) if (n.from >= a && n.from < b) for (let s = n.from; s < n.to; s += 20) env.chunk(s).add(env.ribbon(s, Math.min(s + 20, n.to), 2, [-8.5, 8.5], 0, floor, .16, 16));
    if (room) {
      env.darks.push({ from: a, to: b, sky: room.sky, ground: room.ground, I: room.I });
      spans(a, b, 20, (s, e) => { for (const x of [-hw, hw]) wall(s, e, x, 0, room.H, W[k]); env.chunk((s + e) / 2).add(env.ribbon(s, e, 4, [-hw, hw], room.H, k === 'vent' ? T.metal : k === 'sewer' ? T.sewer : T.ceil, .16, 2)); });
      for (const g of t.gaps) if (g.from >= a && g.to <= b) { for (const x of [-hw, hw]) wall(g.from, g.to, x, -12, room.H, W[k], .1, 1 / room.H); env.chunk(g.from).add(env.ribbon(g.from, g.to, 4, [-hw, hw], room.H, T.sewer, .16, 2)); face(g.from, -hw, hw, -12, 0, T.sewer); face(g.to, -hw, hw, -12, 0, T.sewer); env.chunk(g.from).add(env.ribbon(g.from, g.to, 4, [-hw, hw], -9, T.water, .1, 2)); }
      const lm = K(new THREE.MeshBasicMaterial({ color: room.lamp })); for (let s = a + 6; s < b; s += 11) { if (t.inTunnel(s)) continue; const m = new THREE.Mesh(lampG, lm); t.pos(s, 0, room.H - .35, v); m.position.set(v.x, v.y, v.z); env.chunk(s).add(m); }
      const F1 = F[cnt++ % 3], pw = hw - .45, ph = room.H - .7;
      if (!prev || prev.out) portal(a, pw, ph, F1, prev?.k === 'street' ? 0 : DEEP, 26, 15); else portal(a, Math.min(pw, prev.hw - .45), Math.min(ph, prev.H - .7), W[k] === T.metal ? T.metal : k === 'sewer' ? T.sewer : T.ceil, 0, 11, 9);
    } else {
      if (prev && !prev.out) portal(a, prev.hw - .45, prev.H - .7, F[cnt++ % 3], k === 'street' ? 0 : DEEP, 26, 15);
      const base = k === 'street' ? 0 : DEEP; if (k === 'street' && prev) face(a, -120, 120, DEEP, 0, F[2]);
      for (let s = a; s < b; s += 40) env.chunk(s).add(env.ribbon(s, Math.min(b, s + 40), 10, [-130, 130], base - .06, T.snow, .1, 6));
      if (k === 'roof') {
        spans(a, b, 20, (s, e) => { for (const sd of [-1, 1]) { wall(s, e, sd * 7.7, 0, .75, F[2], .12, .14); wall(s, e, sd * 8.3, DEEP, .75, F[(cnt + 1) % 3], .125, 1 / 7); env.chunk(s).add(env.ribbon(s, e, 4, sd > 0 ? [7.6, 8.45] : [-8.45, -7.6], .8, T.snow, .1, 1)); } });
        for (const g of t.gaps) if (g.from >= a && g.from < b) { face(g.from, -8.3, 8.3, DEEP, 0, F[cnt % 3]); face(g.to, -8.3, 8.3, DEEP, 0, F[(cnt + 1) % 3]); }
      } else spans(a, b, 20, (s, e) => { for (const sd of [-1, 1]) { env.chunk(s).add(env.ribbon(s, e, 4, sd > 0 ? [8, 12.5] : [-12.5, -8], .16, T.snow, .1, 1)); } });
      const by = {}, put = (key, s, o) => { ((by[key] ||= {})[Math.floor(s / 80)] ||= []).push(o); };
      for (let s = a + (prev ? 14 : 0); s < b + 6; s += 15 + R() * 5) for (const sd of [-1, 1]) for (const row of [0, 1]) {
        const i = Math.floor(R() * 3), off = k === 'street' ? 14 + W3[i][0] / 2 : 13 + W3[i][0] / 2 + R() * 4, x = sd * (off + row * 24), topH = k === 'street' ? 14 + R() * 12 : (row ? 2 : -7) + R() * (row ? 24 : 15); t.pos(Math.min(s, t.length - 1), x, 0, v); const y = v.y + topH - H3[i], ry = -t.theta(s);
        put('b' + i, s, { x: v.x, y, z: v.z, ry, s: 1 }); put('cap', s, { x: v.x, y: v.y + topH + .15, z: v.z, ry, s: 1, sx: Math.max(...W3[i]) + .5, sy: .5 }); if (R() < .45) put(R() < .5 ? 'chimney' : 'tank', s, { x: v.x + (R() - .5) * 6, y: v.y + topH + .2, z: v.z + (R() - .5) * 6, ry, s: 1.2 + R() * .5 });
      }
      if (k === 'street') for (let s = a + 10; s < b; s += 11) for (const sd of [-1, 1]) if (R() < .75) { const x = sd * 10; t.pos(Math.min(s, t.length - 1), x, .1, v); const c = R(); put(c < .4 ? 'pine' : c < .7 ? 'car' : 'car2', s, { x: v.x, y: v.y, z: v.z, ry: -t.theta(s) + (c < .4 ? 0 : Math.PI / 2), s: c < .4 ? .55 : 1 }); }
      for (const key in by) for (const c in by[key]) { const ch = env.chunks[Math.min(+c, env.chunks.length - 1)]; key[0] === 'b' ? env.inst(ch, bG[+key[1]], F[+key[1]], by[key][c], true) : env.inst(ch, key === 'cap' ? capG : deco[key], vc, by[key][c], key !== 'cap'); }
    }
    prev = { k, out, hw, H: room?.H }; yield;
  }
}
