// Spiellogik und Fahrphysik – komplett ohne Grafik. Grafik und Ton hören über `emit` zu.
import { PHYS as P, SCORE, DIFFS } from '../config.js';
import { clamp, damp } from '../util.js';
import { hits, makeColliders, triggerDist, oscX } from './colliders.js';

export function expandCoins(def) {
  const out = [];
  for (const c of def.coins) for (let i = 0; i < c.n; i++) {
    const t = c.n > 1 ? i / (c.n - 1) : 0, gap = c.gap || 2.6;
    out.push({ s: c.s + i * gap, x: c.x + ((c.x2 ?? c.x) - c.x) * t, h: (c.low ? 0.45 : 0.75) + (c.base || 0) * (1 - t) + (c.arc ? 4 * t * (1 - t) * (c.arc - (c.base || 0) * 0.5) : 0), taken: false });
  }
  return out;
}

export class Sim {
  constructor(track, def, emit = () => {}, level = DIFFS[1]) {
    this.level = level; this.lives = level.lives;
    this.track = track; this.def = def; this.emit = emit;
    this.coins = expandCoins(def);
    this.items = def.items.map((i) => ({ ...i, taken: false }));
    this.obstacles = def.obstacles.map((o, id) => { const cs = makeColliders(o); return { ...o, id, k: level.speed, x0: o.x, s0: o.s, time: 0, cols: cs, rel: cs.map((c) => [c.s - o.s, c.x - o.x, c.y0]), y: o.drop || 0, passed: false, dead: false }; });
    this.score = 0; this.coinCount = 0; this.stars = 0; this.diamonds = 0; this.chest = false;
    this.time = 0; this.crashes = 0; this.streak = 0; this.checkpoint = 0; this.power = { magnet: 0, double: 0, shield: false };
    this.reset(0);
  }
  reset(s) {
    this.s = s; this.x = 0; this.tx = 0; this.vx = 0; this.y = this.track.floor(s, 0); this.vy = 0;
    this.speed = s ? 16 : 6; this.grounded = true; this.air = 0; this.duck = 0; this.jumpBuf = 0; this.coyote = 0; this.launch = null; this.invul = s ? 1.2 : 0;
    this.state = 'run'; this.steer = 0; this.lean = 0; this.bumped = 0;
  }
  /** vom letzten Checkpoint weiter */
  resume() {
    this.lives = this.level.lives;
    const s = this.checkpoint;
    for (const o of this.obstacles) if (o.s0 > s) { o.x = o.x0; o.s = o.s0; o.y = o.drop || 0; o.time = 0; o.passed = false; o.dead = false; this.place(o); }
    this.streak = 0; this.power = { magnet: 0, double: 0, shield: false };
    this.reset(s);
  }
  add(points, label) { const p = Math.round(points * this.level.mult * (this.power.double > 0 ? 2 : 1)); this.score += p; if (label) this.emit('bonus', { label, p }); return p; }
  /** dx in Metern (Finger), hold -1..1 (Tasten / Steuerflächen) */
  moveBy(dx) { this.tx += dx; }
  jump() { this.jumpBuf = 0.14; }
  crouch() { this.duck = P.duckTime; if (!this.grounded) this.vy = Math.min(this.vy, -16); this.emit('duck'); }
  place(o) { for (let i = 0; i < o.cols.length; i++) { o.cols[i].s = o.s + o.rel[i][0]; o.cols[i].x = o.x + o.rel[i][1]; if (o.drop) { o.cols[i].y0 = o.rel[i][2] + o.y; o.cols[i].y1 = o.rel[i][2] + 1 + o.y + 1.45; } } }

  step(dt) {
    const T = this.track, st = this.state; this.clock = (this.clock || 0) + dt; T.clock = this.clock;
    if (st === 'crash' || st === 'fall') { this.stepDead(dt); return; }
    this.time += st === 'run' ? dt : 0;
    const s0 = this.s, prog = clamp(this.s / this.def.finish, 0, 1), [v0, v1] = this.def.speed;
    // Tempo: Grundtempo steigt im Level, Gefälle beschleunigt
    let want = (v0 + (v1 - v0) * prog) * this.level.speed + (T.slope(this.s) - 0.1) * 34;
    if (st === 'finish') want = 4;
    this.speed = damp(this.speed, clamp(want, st === 'finish' ? 0 : Math.min(P.minSpeed, v0), P.maxSpeed), st === 'finish' ? 1.1 : 0.8, dt);
    this.s += this.speed * dt;

    // Lenken: der Pinguin folgt weich der Zielposition des Fingers
    const lim = T.tube(this.s) > 0.1 ? 8 : T.halfAt(this.s) + 1.3;
    this.tx += this.steer * 11 * dt;
    if (this.grounded) this.tx -= T.kappa(this.s) * this.speed * this.speed * 0.16 * dt;          // Fliehkraft
    if (T.tube(this.s) > 0.05) this.tx -= Math.sin(this.tx * T.tube(this.s)) * 2.4 * dt;             // rutscht von der Wand
    else if (Math.abs(this.tx) > T.halfAt(this.s) - 0.2) this.tx -= Math.sign(this.tx) * 3.2 * dt;           // Böschung schiebt zurück
    if (Math.abs(this.tx) > lim) { this.tx = clamp(this.tx, -lim, lim); if (this.bumped <= 0 && Math.abs(this.x) > lim - 0.4) { this.emit('edge'); this.bumped = 0.5; } }
    this.bumped -= dt;
    const wv = clamp((this.tx - this.x) * P.steerRate, -P.lateralMax, P.lateralMax);
    this.vx = damp(this.vx, wv, 24, dt);
    this.x += this.vx * dt;
    this.lean = damp(this.lean, clamp(this.vx / 11, -1, 1), 10, dt);

    // Höhe
    this.duck = Math.max(0, this.duck - dt); this.jumpBuf -= dt; this.invul -= dt;
    const fl = T.floor(this.s, this.x);
    if (this.grounded) {
      const rise = fl - this.y;
      if (rise < -0.35) {                                   // Kante: abheben
        const r = T.rampAt(s0, this.x) || T.rampAt(s0 - 0.6, this.x);
        this.grounded = false; this.air = 0; this.coyote = r ? 0 : 0.08;
        if (r) { this.vy = Math.max(this.vy, 0) * P.rampBoost + 1; this.launch = { r, centered: Math.abs(this.x - (r.x || 0)) < r.w * 0.22 }; this.emit('ramp'); } else this.vy = 0;
      } else { this.vy = clamp(rise / dt, -14, 14); this.y = fl; }
      if (this.grounded && this.jumpBuf > 0) { this.vy = P.jump + Math.max(0, this.vy) * 0.5; this.grounded = false; this.air = 0; this.launch = null; this.jumpBuf = 0; this.duck = 0; this.emit('jump'); }
    } else {
      if (this.coyote > 0 && this.jumpBuf > 0) { this.vy = P.jump; this.coyote = 0; this.jumpBuf = 0; this.emit('jump'); }
      this.coyote -= dt; this.air += dt; this.vy -= P.gravity * dt; this.y += this.vy * dt;
      if (this.y <= fl) {
        if (fl - this.y > 0.8) return this.die('fall');       // gegen die Schluchtwand
        const hard = -this.vy; this.y = fl; this.grounded = true; this.vy = 0; this.emit('land', { hard, air: this.air });
        if (this.launch) { if (this.launch.centered && this.air > 0.45) { this.add(SCORE.perfect, 'Perfekter Sprung'); this.emit('perfect'); } this.launch = null; }
      }
      if (T.hole(this.s, this.x) && this.y < -2.5) return this.die('fall');
    }

    this.moveObstacles(dt);
    if (st === 'run') { this.collide(); this.collect(dt); this.progress(s0); }
  }

  moveObstacles(dt) {
    for (const o of this.obstacles) {
      if (this.s - o.s > 40 || o.s0 - this.s > 200) continue;
      if (o.amp) { o.x = oscX(o, this.clock); this.place(o); continue; }
      if (!(o.v || o.vs || o.drop) || (!o.time && o.s0 - this.s > triggerDist(o))) continue;
      o.time += dt; if (o.v) o.x += o.v * dt; if (o.vs && o.s - o.s0 < 28) o.s += o.vs * dt * o.k; if (o.drop) o.y = Math.max(0, o.drop - 15 * o.time * o.time); this.place(o);
    }
  }
  collide() {
    // Strudel ziehen sanft an
    for (const o of this.obstacles) if (o.t === 'whirl' && Math.abs(o.s - this.s) < 7 && this.grounded) this.tx += clamp(o.x - this.tx, -1, 1) * 0.025;
    if (this.invul > 0) return;
    const h = this.duck > 0 ? P.duckHeight : P.height, base = this.y - (this.track.hole(this.s, this.x) ? 0 : this.track.surface(this.s, this.x));
    for (const o of this.obstacles) {
      if (o.dead || Math.abs(o.s - this.s) > 4) continue;
      for (const c of o.cols) if (hits(c, this.s, this.x, base, P.radius, h)) {
        if (this.power.shield) { this.power.shield = false; o.dead = true; this.invul = 0.8; this.emit('shieldbreak', o); return; }
        o.hit = true; this.die('crash', o); return;
      }
    }
  }
  progress(s0) {
    for (const o of this.obstacles) if (!o.passed && this.s > o.s + 1.6) {
      o.passed = true; if (o.dead) continue;
      this.streak++;
      let near = false;
      for (const c of o.cols) { const g = Math.abs(this.x - c.x) - (c.r ?? c.hx) - P.radius; if (g > 0 && g < 0.55) near = true; }
      if (o.t === 'elephant' && Math.abs(this.x - o.x) < 1) { this.add(SCORE.near * 3, 'Elefanten-Rutscher'); this.emit('elephant'); }
      else if (o.t === 'giraffe') this.add(SCORE.near, 'Durchgeduckt');
      else if (near) this.add(SCORE.near, 'Knapp vorbei');
      if (this.streak % 10 === 0) this.add(SCORE.streak, `${this.streak} Hindernisse in Serie`);
    }
    for (const c of this.def.checkpoints) if (s0 < c && this.s >= c && this.checkpoint < c) { this.checkpoint = c; this.emit('checkpoint'); }
    for (const [hs, id] of this.def.hints) if (s0 < hs && this.s >= hs) this.emit('hint', id);
    if (Math.floor(this.s / 10) > Math.floor(s0 / 10)) this.score += Math.round(10 * SCORE.meter * this.level.mult);
    if (this.s >= this.def.finish) this.finish();
  }
  collect(dt) {
    const mag = this.power.magnet > 0; this.power.magnet -= dt; this.power.double -= dt;
    const base = this.y - (this.track.hole(this.s, this.x) ? 0 : this.track.surface(this.s, this.x));
    for (const c of this.coins) {
      if (c.taken) continue; const ds = c.s - this.s; if (ds < -3 || ds > 12) continue;
      if (mag && ds < 11 && ds > -2) { c.x = damp(c.x, this.x, 9, dt); c.h = damp(c.h, base + 0.7, 9, dt); }
      if (Math.abs(ds) < 1.2 && Math.abs(c.x - this.x) < 1.25 && c.h > base - 0.8 && c.h < base + 2.4) { c.taken = true; this.coinCount++; this.add(SCORE.coin); this.emit('coin', c); }
    }
    for (const it of this.items) {
      if (it.taken) continue;
      if (it.elephant !== undefined) it.x = this.obstacles.filter((o) => o.t === 'elephant')[it.elephant]?.x ?? it.x;
      const ds = it.s - this.s;
      const star = it.t === 'star';   // Sterne sind Pflicht, daher großzügiger einzusammeln
      if (Math.abs(ds) < (star ? 1.9 : 1.5) && Math.abs(it.x - this.x) < (star ? 2.1 : 1.6) && it.h > base - 1.2 && it.h < base + 2.6) {
        it.taken = true;
        if (it.t === 'star') { this.stars++; this.add(SCORE.star, `Stern ${this.stars} von 3`); }
        else if (it.t === 'diamond') { this.diamonds++; this.add(SCORE.diamond, 'Diamant'); }
        else if (it.t === 'chest') { this.chest = true; this.add(SCORE.chest, 'Geheimer Schatz'); }
        else if (it.t === 'magnet') { this.power.magnet = 9; this.emit('bonus', { label: 'Münzmagnet', p: 0 }); }
        else if (it.t === 'double') { this.power.double = 12; this.emit('bonus', { label: 'Doppelte Punkte', p: 0 }); }
        else if (it.t === 'shield') { this.power.shield = true; this.emit('bonus', { label: 'Schutzblase', p: 0 }); }
        this.emit('item', it);
      }
    }
  }
  die(kind, o) {
    this.state = kind; this.crashes++; this.lives--; this.deadObs = o || null; this.streak = 0; this.deadTime = 0;
    if (kind === 'crash') { this.vy = 6; this.speed *= -0.16; this.vx = (this.x - o.x) * 1.5; } else this.speed *= 0.15;
    this.emit('die', { kind, o });
  }
  stepDead(dt) {
    this.deadTime += dt; this.moveObstacles(dt);
    if (this.lives > 0 && this.deadTime > 1.5) { this.revive(); return; }
    this.s += this.speed * dt; this.speed = damp(this.speed, 0, 3, dt); this.vy -= P.gravity * dt; this.y += this.vy * dt;
    if (this.state === 'crash') {
      this.x += this.vx * dt; this.vx = damp(this.vx, 0, 4, dt);
      const f = this.track.ground(this.s, this.x);
      if (this.y < f) { this.y = f; this.vy = this.vy < -3 ? -this.vy * 0.35 : 0; }
    } else this.y = Math.max(this.y, -13);
  }
  /** Nächstes Leben: gleich an Ort und Stelle weiter, kurz unverwundbar. Bei Schluchten mit genug Anlauf davor. */
  revive() {
    let s = this.s; for (const g of this.track.gaps) if (s > g.from - 42 && s < g.to + 4) s = g.from - 42;
    if (this.deadObs) this.deadObs.dead = true;
    for (const o of this.obstacles) if (o.s0 > s) o.passed = false;
    this.power = { magnet: 0, double: 0, shield: false }; this.reset(s); this.speed = 17 * this.level.speed; this.invul = 2.2; this.emit('revive');
  }
  finish() {
    this.state = 'finish'; this.tx = 0;
    const total = this.coins.length;
    this.bonuses = [];
    if (this.coinCount >= total * 0.8) { this.score += SCORE.allCoins; this.bonuses.push(['80 % der Münzen', SCORE.allCoins]); }
    if (!this.crashes) { this.score += SCORE.clean; this.bonuses.push(['Ohne Zusammenstoß', SCORE.clean]); }
    const tb = Math.max(0, Math.round((this.def.finish / 17 - this.time) * 20 * this.level.mult)); if (tb) { this.score += tb; this.bonuses.push(['Zeitbonus', tb]); }
    this.emit('finish');
  }
}
