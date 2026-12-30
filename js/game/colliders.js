// Kollisionskörper in Streckenkoordinaten. Ohne 3D-Bibliothek, damit Tests sie direkt prüfen können.
// cyl: stehender Zylinder {s,x,r,y0,y1} · box: Quader {s,x,hs,hx,y0,y1}
export function hits(c, s, x, y, r, height) {
  if (y + height <= c.y0 || y >= c.y1) return false;
  if (c.r !== undefined) { const ds = s - c.s, dx = x - c.x, q = r + c.r; return ds * ds + dx * dx < q * q; }
  const ds = Math.max(Math.abs(s - c.s) - c.hs, 0), dx = Math.max(Math.abs(x - c.x) - c.hx, 0);
  return ds * ds + dx * dx < r * r;
}
const cyl = (s, x, r, y0, y1) => ({ s, x, r, y0, y1 });
const box = (s, x, hs, hx, y0, y1) => ({ s, x, hs, hx, y0, y1 });

// stehende Hindernisse [Radius, Höhe] · niedrige [Höhe, halbe Tiefe] · Balken in Kopfhöhe [Unterkante, Oberkante, halbe Tiefe]
export const STAND = { mound: [0.85, 2.6], spire: [0.7, 3], shard: [0.6, 3], snowman: [0.7, 2], chimney: [0.8, 2.6], cabinet: [0.8, 2.4], plant: [0.55, 1.9], barrel: [0.6, 1.35], tank: [0.9, 3], pillar: [0.8, 5], idol: [0.85, 3], geyser: [0.7, 6], mushroom: [0.6, 2.2], valve: [0.7, 1.9], weed: [0.75, 1.6], snowball: [1.05, 2.2], boulder: [1.05, 2.2] };
export const LOW = { log: [0.72, 0.35], drift: [0.7, 0.5], sofa: [0.8, 0.45], barrier: [0.85, 0.12], crack: [0.3, 0.7], crates: [0.8, 0.4], lion: [0.8, 0.4], pipelow: [0.7, 0.3], rubble: [0.7, 0.4], whirl: [0.4, 0.8] };
export const BAR = { icicles: [1.15, 4, 0.2], beam: [1.15, 2.2, 0.35], pipebar: [1.12, 1.8, 0.28], table: [1.02, 1.3, 0.6] };

/** Baut die Kollisionskörper eines Hindernisses. Körper sind bewusst etwas kleiner als die Grafik (fair). */
export function makeColliders(o) {
  const { s, x, t } = o, d = o.dir || (o.v < 0 ? -1 : 1);
  if (t === 'rock' || t === 'dropRock' || t === 'bomb') { const r = o.r || 1; return [cyl(s, x, r * 0.95, -1, r * 1.45)]; }
  if (STAND[t]) return [cyl(s, x, STAND[t][0], t === 'weed' || t === 'snowball' || t === 'boulder' ? 0 : -1, STAND[t][1])];
  if (t === 'icicleDrop') return [cyl(s, x, 0.45, -1, 1.45)];
  if (LOW[t]) return [box(s, x, LOW[t][1], o.w / 2, -1, LOW[t][0])];
  if (BAR[t]) return [box(s, x, BAR[t][2], o.w / 2, BAR[t][0], BAR[t][1])];
  switch (t) {
    case 'zebra': case 'gnu': return [box(s, x - d * 0.1, 0.3, 0.72, 0, 1.75), box(s, x + d * 1.1, 0.15, 0.3, 1.5, 2)];
    case 'car': return [box(s, x, 0.75, 1.9, 0, 1.4)];
    case 'calf': return [box(s, x, 0.45, 0.9, 0, 1.9)];
    case 'giraffe': return [box(s, x, 0.45, 0.9, 0, 5), box(s, x + d * 7.5, 0.22, 3.1, 1.18, 1.7)];
    case 'elephant': return [box(s, x - d * 1.45, 0.75, 0.33, 0, 2), box(s, x + d * 1.45, 0.75, 0.33, 0, 2), box(s, x, 0.8, 1.8, 2, 4.4), cyl(s, x + d * 3.5, 0.3, 0, 3)];
    case 'ring': { const h = o.open / 2; return [box(s, x - h - 10, 0.25, 10, -1, 6), box(s, x + h + 10, 0.25, 10, -1, 6)]; }   // Schott mit Öffnung
  }
  throw new Error('Unbekanntes Hindernis: ' + t);
}
export const oscX = (o, t) => o.x0 + o.amp * Math.sin(o.w0 * t + o.ph);
/** Abstand, in dem sich ein bewegliches Hindernis in Gang setzt – so gewählt, dass es beim Eintreffen mitten auf der Bahn ist. */
export function triggerDist(o) {
  if (o.t === 'elephant' || o.t === 'calf') return 60;
  if (o.vs) return 46;
  if (o.drop) return 40 * (o.k || 1);
  const aim = o.aim ?? ((o.id * 37) % 5 - 2) * 0.9;
  return Math.min(75, 23 * (o.k || 1) * Math.abs(o.x0 - aim) / Math.abs(o.v));
}
