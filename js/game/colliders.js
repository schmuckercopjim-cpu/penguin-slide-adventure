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

/** Baut die Kollisionskörper eines Hindernisses. Körper sind bewusst etwas kleiner als die Grafik (fair). */
export function makeColliders(o) {
  const { s, x } = o, d = o.dir || (o.v < 0 ? -1 : 1);
  switch (o.t) {
    case 'rock': { const r = o.r || 1; return [cyl(s, x, r * 0.95, -1, r * 1.45)]; }
    case 'mound': return [cyl(s, x, 0.85, -1, 2.6)];
    case 'spire': return [cyl(s, x, 0.7, -1, 3)];
    case 'log': return [box(s, x, 0.35, o.w / 2, -1, 0.72)];
    case 'weed': return [cyl(s, x, 0.75, 0, 1.6)];
    case 'zebra': return [box(s, x - d * 0.1, 0.3, 0.72, 0, 1.75), box(s, x + d * 1.1, 0.15, 0.3, 1.3, 2)];
    case 'calf': return [box(s, x, 0.45, 0.9, 0, 1.9)];
    case 'giraffe': return [box(s, x, 0.45, 0.9, 0, 5), box(s, x + d * 7.5, 0.22, 3.1, 1.18, 1.7)];
    case 'elephant': return [box(s, x - d * 1.45, 0.75, 0.33, 0, 2), box(s, x + d * 1.45, 0.75, 0.33, 0, 2), box(s, x, 0.8, 1.8, 2, 4.4), cyl(s, x + d * 3.5, 0.3, 0, 3)];
  }
  return [];
}
/** Abstand, in dem sich ein bewegliches Hindernis in Gang setzt – so gewählt, dass es beim Eintreffen mitten auf der Bahn ist. */
export function triggerDist(o) {
  if (o.t === 'elephant' || o.t === 'calf') return 60;
  const aim = o.aim ?? ((o.id * 37) % 5 - 2) * 0.9;
  return Math.min(75, 23 * (o.k || 1) * Math.abs(o.x0 - aim) / Math.abs(o.v));
}
