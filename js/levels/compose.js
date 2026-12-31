// Baukasten für Strecken: Ein Level ist eine Folge von Bausteinen (Slalom, Sprung, Brücke, Röhre, Raum …).
// Jeder Baustein rückt den Zeiger `s` weiter – so können sich Elemente nie überlappen.
import { rng } from '../util.js';
const R3 = (v) => Math.round(v * 100) / 100;

export function compose(o, build) {
  const D = { id: o.id, theme: o.theme, look: o.look, length: 0, finish: 0, speed: o.speed || [18, 26], hills: o.hills || { a: 5, b: 17 }, half: 5.5, flat: !!o.flat, channel: o.channel, keys: [], gaps: [], tunnels: [], ramps: [], zones: [], checkpoints: [], hints: [], obstacles: [], coins: [], items: [] };
  const rnd = rng(o.seed || 1), pick = (a) => a[Math.floor(rnd() * a.length)], gap = o.space || 24;   // gap = Meter zwischen zwei Hindernissen
  let s = 34, side = rnd() < .5 ? -1 : 1;
  const ob = (t, x, at = s, e = {}) => D.obstacles.push({ t, s: R3(at), x: R3(x), ...e });
  const coins = (at, n, x, x2 = x, e = {}) => { if (n > 1) D.coins.push({ s: R3(at), n, x: R3(x), x2: R3(x2), ...e }); };
  const b = {
    get s() { return s; }, D, rnd,
    /** freie Fahrt mit Münzen */
    go(n = 30, x = 0, x2 = x) { coins(s + 4, Math.floor((n - 8) / 2.6), x, x2); s += n; return b; },
    skip(n) { s += n; return b; },
    /** Slalom: abwechselnd links/rechts, Münzen in der freien Spur */
    slalom(n, kinds, off = 2.2) { for (let i = 0; i < n; i++) { const x = side * (off + rnd() * 1.2); ob(pick(kinds), x); coins(s - 5, 5, -side * 2.6); side = -side; s += gap; } return b; },
    /** Tor: zwei Hindernisse, dazwischen/daneben frei. at = freie Spur */
    gate(kinds, at = 0) { for (const x of [-4.4, -2.2, 0, 2.2, 4.4]) if (Math.abs(x - at) > 1.9) ob(pick(kinds), x + (rnd() - .5) * .3, s + (rnd() - .5) * 1.2); coins(s - 6, 6, at); s += gap; return b; },
    gates(list, kinds) { for (const x of list) b.gate(kinds, x); return b; },
    /** niedriges Hindernis: drüberspringen (w = Breite, x = Mitte) */
    low(t, w = 10.6, x = 0) { ob(t, x, s, { w }); coins(s - 6.5, 6, x, x, { arc: 1.7 }); s += Math.max(gap, 27); return b; },
    /** Balken in Kopfhöhe: ducken */
    duck(t, w = 12) { ob(t, 0, s, { w }); coins(s - 5, 5, 0, 0, { low: 1 }); s += gap; return b; },
    /** bewegliche Hindernisse quer zur Bahn */
    cross(t, n, v = 4, d = gap * .7) { for (let i = 0; i < n; i++) { ob(t, side * 9, s, { v: R3(-side * v * (.9 + rnd() * .25)), ...(t === 'car' ? { aim: side * 2.5 } : {}) }); side = -side; s += d; } s += gap * .3; return b; },
    /** rollt die Strecke hinunter und wird überholt */
    roll(t, n, vs = 9, d = gap * .8) { for (let i = 0; i < n; i++) { ob(t, side * (1 + rnd() * 2.4), s, { vs: R3(vs * (.85 + rnd() * .3)) }); side = -side; s += d; } s += gap * .5; return b; },
    /** pendelt seitlich */
    swing(t, n, amp = 3, w = 1.3, d = gap) { for (let i = 0; i < n; i++) { ob(t, 0, s, { amp, w0: R3(w), ph: R3(i * 2.1 + rnd()) }); s += d; } return b; },
    /** fällt von oben herunter, kurz bevor man da ist */
    drop(t, n, d = gap * .75) { for (let i = 0; i < n; i++) { ob(t, side * (.4 + rnd() * 3.2), s, { drop: 14 }); side = -side; s += d; } s += gap * .3; return b; },
    /** große Tiere */
    herd(n) { for (let i = 0; i < n; i++) { ob('elephant', side * 3.4, s, { v: R3(-side * .85) }); side = -side; s += Math.max(24, gap); } return b; },
    giraffe() { ob('giraffe', side * 7.6, s, { dir: -side }); side = -side; s += gap; return b; },
    /** Schanze über die ganze Breite, dahinter eine Schlucht */
    jump(len = 12, h = 2.3) { s += 6; D.ramps.push({ s: R3(s), len: 9, w: 11, h, x: 0, gap: true }); coins(s - 16, 5, 0); s += 9; D.gaps.push({ from: R3(s), to: R3(s + len) }); coins(s, 8, 0, 0, { arc: 1.5 + h * .75, base: h }); s += len + 32; return b; },
    /** kleine Schanze, optional; darüber ein Extra */
    kick(x = 0, item) { D.ramps.push({ s: R3(s), len: 7, w: 4.4, h: 1.8, x }); coins(s + 7, 7, x, x, { arc: 3, base: 1.6 }); if (item) D.items.push({ t: item, s: R3(s + 14), x, h: 4 }); s += 57; return b; },
    /** Schlucht mit schmaler Brücke. list = [Länge, x, Breite, Pendelweite, Tempo] */
    bridge(list, style) { const from = s, P = []; for (const [len, x, w, amp = 0, w0 = 1] of list) { P.push({ a: R3(s - .3), b: R3(s + len + .3), x, w, amp, w0, ph: R3(rnd() * 6) }); if (!amp) coins(s + 2, Math.floor(len / 2.6), x); s += len; } D.gaps.push({ from: R3(from), to: R3(s), plates: P, style, depth: o.depth }); s += 20; return b; },
    /** Röhre: man kann die Wände hinauffahren */
    tube(len, r, skin, fn) { s += 24; const from = s; D.tunnels.push({ from: R3(from), to: R3(from + len), r, skin }); s += 16; fn?.(b); s = Math.max(s, from + len) + 26; return b; },
    spiral(n, dir = 1, a = 5.5) { for (let i = 0; i < n; i++) { coins(s, 8, dir * a * (i % 2 ? -1 : 1), dir * a * (i % 2 ? 1 : -1)); s += 23; } return b; },
    ring(n, a = 4, w = .8, d = Math.max(29, gap * 1.6)) { for (let i = 0; i < n; i++) { ob('ring', 0, s, { amp: a, w0: w, ph: R3(rnd() * 6), open: 5.2 }); s += d; } return b; },
    /** Bereich mit eigener Umgebung (Raum, Dach, Tempel …). half = halbe Bahnbreite */
    zone(k, fn, half) { const from = s; fn(b); D.zones.push({ k, from: R3(from), to: R3(s), half }); return b; },
    item(t, x = 0, h = 1, back = 0) { D.items.push({ t, s: R3(s - back), x, h }); return b; },
    chest(x) { D.items.push({ t: 'chest', s: R3(s), x, h: 0 }); s += 8; return b; },
    hint(id) { D.hints.push([Math.max(4, Math.round(s - 32)), id]); return b; },
    cp() { s += 12; D.checkpoints.push(Math.round(s)); s += 26; return b; },
    ob(t, x, e, adv = 0) { ob(t, x, s, e); s += adv; return b; },
  };
  build(b);
  for (const it of D.items) for (let k = 0; k < 6 && D.obstacles.some((q) => Math.abs(q.s - it.s) < 3); k++) it.s = R3(it.s + 2.5);   // Extras nie in ein Hindernis legen
  // Sterne sind Pflicht für die Freischaltung: an die freieste Stelle in der Nähe rücken, damit man sie sicher holen kann
  const inTube = (q) => D.tunnels.findIndex((t) => q > t.from + 6 && q < t.to - 6), inGap = (q) => D.gaps.some((g) => q > g.from - 14 && q < g.to + 14) || D.ramps.some((r) => q > r.s - 3 && q < r.s + r.len + 62);   // auch nicht dort, wo man noch fliegt
  for (const it of D.items) if (it.t === 'star' && it.h < 2) {
    if (Math.abs(it.x) > 5) it.x = Math.sign(it.x) * 5;
    let best = null; for (let e = 0; e <= 56; e += 2) for (const q of [it.s - e, it.s + e]) { if (inTube(q) !== inTube(it.s) || inGap(q)) continue; const m = Math.min(13, ...D.obstacles.map((k) => Math.abs(k.s - q))) - e * .12; if (!best || m > best.m + .5) best = { m, q }; } if (best) it.s = R3(best.q);
  }
  D.finish = Math.round(s + 20); D.length = D.finish + 80;
  // Kurven und Gefälle: [Länge, Grad, Gefälle] – wird wiederholt, bis die Strecke voll ist
  let k = 0, i = 0; D.keys.push([0, 0, .1]); k = 40;
  while (k < D.finish - 60) { const [len, deg, sl] = o.path[i++ % o.path.length], c = deg * Math.PI / 180 / Math.max(20, len - 40); D.keys.push([k, c * 0, sl]); D.keys.push([k + 40, c, sl], [Math.max(k + 41, k + len - 40), c, sl]); k += len; }
  D.keys = D.keys.filter((q) => q[0] < D.finish - 50); D.keys.push([D.finish, 0, .06], [D.length, 0, 0]);
  return D;
}
