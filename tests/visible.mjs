// Prüft im Browser: Wo die Physik einen Zusammenstoß meldet, muss auch wirklich etwas zu sehen sein.
// Für jedes Hindernis und jede Spur wird der Pinguin-Körper mit den echten Gitterpunkten des Modells verglichen.
// Aufruf: node tests/visible.mjs <playwright-Pfad>  (Server auf :8099)
const { chromium } = await import(process.argv[2]);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 200, height: 150 } }); await p.goto('http://localhost:8099/tools/dev.html'); await p.waitForFunction('window.ok', null, { timeout: 240000 });
const bad = await p.evaluate(async () => {
  const { hits } = await import('/js/game/colliders.js'), { PHYS: P } = await import('/js/config.js'), T = S.track, out = [], M = 0.3; let n = 0;
  S.r.render = () => {};
  for (const v of S.obs) {
    const o = v.o; S.sim.reset(Math.max(0, o.s0 - 5)); if (o.v) { o.x = 0; o.time = 1; S.sim.place(o); } S.place(0); v.g.updateMatrixWorld(true);
    const pts = []; v.g.traverse((m) => { if (!m.isMesh) return; const a = m.geometry.attributes.position, q = S.cam.position.clone(); const ix = m.geometry.index;
      const tri = (ix ? ix.count : a.count) / 3; for (let t = 0; t < tri; t++) { const id = [0, 1, 2].map((k) => ix ? ix.getX(t * 3 + k) : t * 3 + k), w = [0, 0, 0]; for (const i of id) { q.fromBufferAttribute(a, i).applyMatrix4(m.matrixWorld); w[0] += q.x / 3; w[1] += q.y / 3; w[2] += q.z / 3; pts.push([q.x, q.y, q.z]); } pts.push(w); } });
    // Welt → Streckenkoordinaten (Fahrbahn-lokal, auch in der Röhre)
    const tk = pts.map(([x, y, z]) => { let s = o.s; for (let i = 0; i < 4; i++) { const th = T.theta(s); s += (x - T.at(T.px, s)) * Math.sin(th) - (z - T.at(T.pz, s)) * Math.cos(th); } const th = T.theta(s), X = (x - T.at(T.px, s)) * Math.cos(th) + (z - T.at(T.pz, s)) * Math.sin(th), Y = y - T.baseY(s), k = T.tube(s); if (k > 1e-3) { const R = 1 / k, a = Math.atan2(X, R - Y); return [s, a * R, R - Math.hypot(X, R - Y) - T.surface(s, a * R)]; } return [s, X, Y - T.surface(s, X)]; });
    for (const [pose, h] of [['sitzend', P.height], ['geduckt', P.duckHeight]]) for (let x = -7; x <= 7; x += 0.2) {
      let hs = null; for (let s = o.s - 3; s <= o.s + 3 && hs === null; s += 0.15) if (o.cols.some((c) => hits(c, s, x, 0, P.radius, h))) hs = s;
      if (hs === null) continue; n++;
      if (!tk.some(([s, X, Y]) => Math.hypot(s - hs, X - x) < P.radius + M && Y > -M && Y < h + M)) out.push(`${o.t} s=${o.s0} Spur x=${x.toFixed(1)} (${pose})`);
    }
  }
  return { n, out };
});
console.log(`${bad.n} Treffer-Situationen geprüft, unsichtbare Treffer: ${bad.out.length}`); const g = {}; for (const l of bad.out) { const k = l.replace(/ Spur.*/, ''); (g[k] ||= []).push(l.match(/x=(\S+) \((.)/).slice(1).join('')); } for (const k in g) console.log('  ' + k + ': ' + g[k].join(' '));
await b.close(); process.exit(bad.out.length ? 1 : 0);
