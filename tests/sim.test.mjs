import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Track } from '../js/world/track.js';
import { Sim } from '../js/game/sim.js';
import { hits } from '../js/game/colliders.js';
import { LEVELS } from '../js/levels/index.js';
import { PHYS as P } from '../js/config.js';
import { drive } from './bot.mjs';

const make = (id = 'safari-1', log = []) => { const d = LEVELS[id], t = new Track(d); return new Sim(t, d, (e, a) => log.push([e, a, Math.round(sref.s?.s ?? 0)])); };
const sref = {};
const run = (sim, fn, max = 200) => { sref.s = sim; for (let i = 0; i < max / P.step; i++) { fn && fn(sim, i); sim.step(P.step); if (sim.state !== 'run') break; } return sim; };

for (const id of Object.keys(LEVELS)) {
  test(`${id}: Testfahrer erreicht das Ziel`, () => {
    const log = []; const sim = run(make(id, log), drive);
    const die = log.find((l) => l[0] === 'die');
    console.log(id, sim.state, 's=' + sim.s.toFixed(0), 'Zeit', sim.time.toFixed(1), 'Münzen', sim.coinCount + '/' + sim.coins.length, 'Sterne', sim.stars, 'Punkte', sim.score, die ? JSON.stringify([die[1].kind, die[1].o?.t, die[1].o?.s0]) : '');
    assert.equal(sim.state, 'finish');
  });
  for (const c of LEVELS[id].checkpoints) test(`${id}: Weiterfahrt ab Checkpoint ${c}`, () => {
    const log = []; const sim = make(id, log); sim.checkpoint = c; sim.resume(); run(sim, drive);
    assert.equal(sim.state, 'finish', JSON.stringify(log.find((l) => l[0] === 'die')?.[1]?.o ?? log.find((l) => l[0] === 'die')));
  });
  test(`${id}: Sprungschluchten gehen auf ganzer Breite`, () => {
    for (const g of LEVELS[id].gaps) for (const x of [-4.5, 0, 4.5]) {
      const sim = make(id); sim.obstacles = []; sim.reset(g.from - 45);
      run(sim, (q) => { q.tx = x; if (q.s > g.to + 6) q.state = 'ok'; });
      assert.equal(sim.state, 'ok', `Schlucht ${g.from} x=${x}`);
    }
  });
}
test('Ohne Lenken endet die Fahrt am Hindernis', () => { const s = run(make()); assert.equal(s.state, 'crash'); assert.ok(s.s < 200); });
test('Kein Tunneln: bei Höchsttempo wird jedes frontale Hindernis erkannt', () => {
  for (const t of ['rock', 'mound', 'log', 'zebra', 'spire']) {
    const sim = make(); sim.obstacles = sim.obstacles.filter((o) => o.t === t).slice(0, 1); const o = sim.obstacles[0]; o.v = 0; o.x = 0; sim.place(o);
    sim.reset(o.s0 - 20); sim.invul = 0; run(sim, (q) => { q.speed = 80; q.tx = q.x = 0; if (q.s > o.s0 + 10) q.state = 'missed'; }); assert.equal(sim.state, 'crash', t);
  }
});
test('Ducken passt unter den Giraffenhals, Sitzen nicht', () => {
  const sim = make(), o = sim.obstacles.find((q) => q.t === 'giraffe'), n = o.cols[1];
  assert.ok(hits(n, o.s0, 0, 0, P.radius, P.height)); assert.ok(!hits(n, o.s0, 0, 0, P.radius, P.duckHeight));
});
test('Schutzblase fängt genau einen Zusammenstoß ab', () => {
  const sim = make(); sim.power.shield = true; const o = sim.obstacles[0]; sim.reset(o.s0 - 20); sim.power.shield = true; sim.invul = 0;
  run(sim, (q) => { q.tx = o.x; if (q.s > o.s0 + 4) q.state = 'ok'; }); assert.equal(sim.state, 'ok'); assert.equal(sim.power.shield, false);
});
test('Münzen und Sterne liegen nicht in Felsen', () => {
  const sim = make();
  for (const c of [...sim.coins, ...sim.items]) for (const o of sim.obstacles) if (!o.v) for (const k of o.cols) assert.ok(!hits(k, c.s, c.x, c.h - .2, .35, .5), `${c.t || 'Münze'} s=${c.s.toFixed(0)} in ${o.t} ${o.s0}`);
});
