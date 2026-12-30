// Streckengeometrie ohne 3D-Bibliothek (läuft auch in den automatischen Tests).
// Alles im Spiel wird in Streckenkoordinaten beschrieben:
//   s = Meter entlang der Strecke, x = Meter nach rechts, h = Meter über der Oberfläche.
// Tunnel biegen den Querschnitt zur Röhre – x läuft dann die Wand hinauf.
import { lerp, smooth, clamp, fbm2, noise2 } from '../util.js';

export const EDGE = 8.5;        // bis hier folgt der Boden dem Tunnel-Querschnitt
const DS = 1;

export class Track {
  constructor(def) {
    this.def = def; this.length = def.length;
    this.gaps = def.gaps || []; this.ramps = def.ramps || []; this.tunnels = def.tunnels || [];
    this.half = def.half || 5.5; this.zones = def.zones || []; this.flat = !!def.flat; this.clock = 0;
    const n = Math.ceil(def.length / DS) + 2;
    this.n = n;
    this.px = new Float32Array(n); this.py = new Float32Array(n); this.pz = new Float32Array(n);
    this.th = new Float32Array(n); this.ka = new Float32Array(n); this.sl = new Float32Array(n);
    let th = 0, x = 0, y = 0, z = 0;
    for (let i = 0; i < n; i++) {
      const [k, sl] = this.key(i * DS);
      this.px[i] = x; this.py[i] = y; this.pz[i] = z; this.th[i] = th; this.ka[i] = k; this.sl[i] = sl;
      th += k * DS; x += Math.sin(th) * DS; z -= Math.cos(th) * DS; y -= sl * DS;
    }
  }
  key(s) {
    const K = this.def.keys;
    for (let i = K.length - 1; i >= 0; i--) if (s >= K[i][0]) {
      const a = K[i], b = K[i + 1] || a, t = b === a ? 0 : smooth((s - a[0]) / (b[0] - a[0]));
      return [lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
    }
    return [K[0][1], K[0][2]];
  }
  at(arr, s) { const f = clamp(s / DS, 0, this.n - 1.001), i = f | 0; return lerp(arr[i], arr[i + 1], f - i); }
  theta(s) { return this.at(this.th, s); }
  kappa(s) { return this.at(this.ka, s); }
  slope(s) { return this.at(this.sl, s); }
  baseY(s) { return this.at(this.py, s); }

  /** Krümmung des Querschnitts: 0 = flach, 1/R = Röhre */
  tube(s) {
    let k = 0;
    for (const t of this.tunnels) k = Math.max(k, smooth((s - t.from + 22) / 20) * smooth((t.to + 22 - s) / 20) / t.r);
    return k;
  }
  inTunnel(s) { for (const t of this.tunnels) if (s > t.from && s < t.to) return t; return null; }
  gapAt(s) { for (const g of this.gaps) if (s > g.from && s < g.to) return g; return null; }

  zoneAt(s) { for (const z of this.zones) if (s >= z.from && s < z.to) return z; return null; }
  halfAt(s) { return this.zoneAt(s)?.half ?? this.half; }
  plateX(p, t = this.clock) { return p.x + (p.amp ? p.amp * Math.sin(p.w0 * t + p.ph) : 0); }
  /** Brücke oder Plattform unter (s, x)? */
  plateAt(g, s, x, t) { if (g.plates) for (const p of g.plates) if (s >= p.a && s <= p.b && Math.abs(x - this.plateX(p, t)) < p.w / 2) return p; return null; }
  /** offenes Loch (Schlucht ohne Brücke darunter)? */
  hole(s, x, t) { const g = this.gapAt(s); return !!g && !this.plateAt(g, s, x, t); }

  /** Höhe der Fahrbahn relativ zur Mittellinie (ohne Rampen) */
  ground(s, x) {
    if (this.hole(s, x)) return -this.depth(s, x);
    return this.surface(s, x);
  }
  depth(s, x) { return (this.gapAt(s)?.depth || this.def.depth || 15) + 3 * noise2(s * 0.3, x * 0.2); }
  surface(s, x) {
    if (this.flat) return 0;
    const ax = Math.abs(x), tb = this.tube(s) * 7;
    let h = 0;
    const b = clamp((ax - this.half) / 3, 0, 1);
    h += 1.7 * b * b * (1 - tb);                                   // Böschung
    h -= clamp(x, -EDGE, EDGE) * this.kappa(s) * 13 * (1 - tb);      // Kurvenüberhöhung
    if (ax > EDGE) h += this.outer(s, x);
    return h;
  }
  outer(s, x) {
    const d = Math.abs(x) - EDGE, th = this.theta(s);
    const wx = this.at(this.px, s) + Math.cos(th) * x, wz = this.at(this.pz, s) + Math.sin(th) * x;
    const o = this.def.hills || { a: 7, b: 16 };
    const ch = this.def.channel ? -5.2 * smooth((d - 1.2) / 2.6) * smooth((17 - d) / 5) : 0;      // Graben für Lava oder Wasser
    return ch + fbm2(wx * 0.09, wz * 0.09) * Math.min(d * 0.25, 1.3) * 1.2 + smooth(d / 85) * (o.a + o.b * fbm2(wx * 0.018 + 3, wz * 0.018));
  }
  rampAt(s, x) {
    for (const r of this.ramps) if (s >= r.s && s < r.s + r.len && Math.abs(x - (r.x || 0)) < r.w / 2) return r;
    return null;
  }
  rampH(r, s) { const t = (s - r.s) / r.len; return r.h * (0.35 * t + 0.65 * t * t); }
  /** Boden inkl. Rampen: das, worauf der Pinguin fährt */
  floor(s, x) { const r = this.rampAt(s, x); return this.ground(s, x) + (r ? this.rampH(r, s) : 0); }

  /** Weltposition für (s, x, h). h zählt ab Mittellinie, entlang der Oberflächennormale. */
  pos(s, x, h, o) {
    const th = this.theta(s), c = Math.cos(th), si = Math.sin(th), k = this.tube(s);
    let X = x, Y = 0, a = 0;
    if (k > 1e-4) {
      const xe = clamp(x, -EDGE, EDGE); a = xe * k;
      X = Math.sin(a) / k + (x - xe); Y = (1 - Math.cos(a)) / k;
      if (x !== xe) a = 0;
    }
    X -= Math.sin(a) * h; Y += Math.cos(a) * h;
    o.x = this.at(this.px, s) + c * X; o.y = this.baseY(s) + Y; o.z = this.at(this.pz, s) + si * X;
    return o;
  }
  /** Neigung der Oberfläche quer zur Fahrt (Rollwinkel) */
  rollAt(s, x) {
    if (this.hole(s, x)) return 0;
    const k = this.tube(s), e = 0.3;
    return clamp(x, -EDGE, EDGE) * k + Math.atan((this.surface(s, x + e) - this.surface(s, x - e)) / (2 * e)) * (Math.abs(x) < EDGE ? 1 : 0);
  }
}
