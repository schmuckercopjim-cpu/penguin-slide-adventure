// Testfahrer: spielt mit den echten Eingaben (lenken, springen, ducken) und derselben Physik wie im Spiel.
// Plant alle 1/20 s per dynamischer Programmierung die günstigste Spur über die nächsten 45 m.
import { PHYS as P } from '../js/config.js';
import { hits, triggerDist, oscX } from '../js/game/colliders.js';
const DX = 0.4, H = 45;
export function drive(sim, i = 0, greedy = 0.35) {
  if (i % 6) return;
  const T = sim.track, w = T.tube(sim.s + 8) > 0.1 ? 6.4 : 4.8, n = Math.round(2 * w / DX) + 1, xs = Array.from({ length: n }, (_, k) => -w + k * DX);
  const obs = sim.obstacles.filter((o) => !o.dead && o.s > sim.s - 3 && o.s < sim.s + H + 3);
  const at = (o, c, d) => { if (o.amp) return oscX(o, sim.clock + d / sim.speed) + (c.x - o.x); if (!o.v) return c.x; const t = d / sim.speed, wait = Math.max(0, (o.s0 - sim.s - triggerDist(o)) / sim.speed); return c.x + o.v * Math.max(0, t - wait); };
  const cell = (d, x) => {
    let cost = Math.abs(x) * 0.01, act = null;
    if (T.gapAt(sim.s + d)?.plates) { const tt = sim.clock + d / sim.speed; if (T.hole(sim.s + d, x, tt) || T.hole(sim.s + d, x + .7, tt) || T.hole(sim.s + d, x - .7, tt)) cost += 60; }
    for (const o of obs) for (const c0 of o.cols) {
      const c = o.vs ? { ...c0, s: Math.min(o.s0 + 28, c0.s + (o.time ? o.vs * o.k * d / sim.speed : Math.max(0, d - Math.max(0, o.s0 - sim.s - triggerDist(o))) * o.vs * o.k / sim.speed)) } : o.drop ? { ...c0, y0: -1, y1: 1.45 } : c0;
      if (Math.abs(c.s - sim.s - d) > 3) continue;
      if (!hits({ ...c, x: at(o, c, d) }, sim.s + d, x, 0, P.radius + 0.38, P.height)) continue;
      if (c.y1 < 1) { cost += 1; act = 'jump'; } else if (c.y0 > 0.85 && c.y0 < 1.5) { cost += 1; act = 'duck'; } else cost += 100;
    }
    for (const c of sim.coins) if (!c.taken && Math.abs(c.s - sim.s - d) < 0.5 && Math.abs(c.x - x) < 0.8) cost -= greedy;
    for (const c of sim.items) if (!c.taken && Math.abs(c.s - sim.s - d) < 0.5 && Math.abs(c.x - x) < 0.8) cost -= greedy * (c.t === 'star' ? 90 : 12);
    return [cost, act];
  };
  const G = []; for (let d = 0; d <= H; d++) G.push(xs.map((x) => cell(d, x)));
  // Vorsicht: schon 1–4 m vor einem Hindernis in der freien Spur sein
  for (let d = 0; d < H - 4; d++) for (let k = 0; k < n; k++) for (let q = 1; q <= 4; q++) if (G[d + q][k][0] > 50) { G[d][k][0] += 14 / q; break; }
  let V = G[H].map((c) => c[0]); const next = [];
  for (let d = H - 1; d >= 0; d--) { const N = [], W = []; for (let k = 0; k < n; k++) { let b = 1e9, bk = k; for (let j = Math.max(0, k - 1); j <= Math.min(n - 1, k + 1); j++) { const v = V[j] + (j !== k ? 0.03 : 0); if (v < b - 1e-9 || (j === k && v <= b)) { b = v; bk = j; } } N.push(b + G[d][k][0]); W.push(bk); } V = N; next[d] = W; }
  let k = Math.max(0, Math.min(n - 1, Math.round((sim.x + w) / DX))), aim = k;
  const path = [k]; for (let d = 0; d < H; d++) { k = next[d][k]; path.push(k); if (d === 1) aim = k; }
  sim.tx = sim.x + (xs[aim] - sim.x) * (T.tube(sim.s) > 0.05 ? 2.1 : 1.4);   // in der Röhre gegen das Abrutschen
  for (let d = 0; d < 12; d++) {
    const a = G[d][path[d]][1]; if (!a) continue;
    if (a === 'jump' && d < sim.speed * 0.3 && sim.grounded) sim.jump();
    if (a === 'duck' && d < sim.speed * 0.28 && sim.duck < 0.25) sim.crouch();
    break;
  }
}
