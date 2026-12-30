// Die Bühne: Renderer, Licht, Kamera und Darstellung einer Fahrt (Sim).
import * as THREE from '../three/three.module.js';
import { Env, themeOf } from '../world/env.js';
import { SKINS } from '../world/themes.js';
import * as P2 from '../models/props2.js';
import { Track } from '../world/track.js';
import { Sim } from './sim.js';
import { Particles } from './fx.js';
import { Penguin } from '../models/penguin.js';
import * as A from '../models/animals.js';
import * as P from '../models/props.js';
import { PHYS } from '../config.js';
import { clamp, damp, lerp, smooth, rng } from '../util.js';

const V = () => new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
const t2c = new THREE.Color(), t1 = V(), t2 = V(), t3 = V(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();

export class Stage {
  constructor(canvas) {
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    r.toneMapping = THREE.ACESFilmicToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(60, 4 / 3, .2, 900);
    this.sun = new THREE.DirectionalLight('#fff', 3); this.sun.castShadow = true; const sc = this.sun.shadow; sc.mapSize.set(1024, 1024); sc.bias = -.0012; sc.normalBias = .05; Object.assign(sc.camera, { left: -26, right: 26, top: 34, bottom: -26, near: 1, far: 130 });
    this.hemi = new THREE.HemisphereLight('#fff', '#888', 1);
    this.scene.add(this.sun, this.sun.target, this.hemi);
    this.fx = new Particles(); this.scene.add(this.fx.mesh);
    this.penguin = new Penguin(); this.scene.add(this.penguin.root);
    const bc = document.createElement('canvas'); bc.width = bc.height = 64; const g = bc.getContext('2d'), gr = g.createRadialGradient(32, 32, 4, 32, 32, 31); gr.addColorStop(0, 'rgba(20,10,5,.62)'); gr.addColorStop(1, 'rgba(20,10,5,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    this.blob = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 2.3).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(bc), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); this.scene.add(this.blob);
    // Spur im Boden
    this.trailN = 46; const tg = this.trailG = new THREE.BufferGeometry(); this.trailP = new Float32Array(this.trailN * 6); const ta = new Float32Array(this.trailN * 8), ti = [];
    for (let i = 0; i < this.trailN; i++) { for (let k = 0; k < 2; k++) ta.set([.045, .02, .01, .3 * (1 - i / this.trailN)], (i * 2 + k) * 4); if (i < this.trailN - 1) { const o = i * 2; ti.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); } }
    tg.setAttribute('position', new THREE.BufferAttribute(this.trailP, 3)); tg.setAttribute('color', new THREE.BufferAttribute(ta, 4)); tg.setIndex(ti);
    this.trail = new THREE.Mesh(tg, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1 })); this.trail.frustumCulled = false; this.scene.add(this.trail); this.trailPts = [];
    this.quality = 'auto'; this.pr = 1.5; this.ft = 16; this.slow = 0; this.t = 0; this.shake = 0; this.events = {};
    this.resize();
  }
  setQuality(q) { this.quality = q; this.pr = q === 'fast' ? 1 : q === 'sharp' ? 2 : 1.5; this.r.shadowMap.autoUpdate = true; this.auto = null; this.setLite(q === 'fast'); this.resize(); }
  resize() {
    const c = this.r.domElement, w = c.clientWidth || innerWidth, h = c.clientHeight || innerHeight; this.r.setPixelRatio(Math.min(devicePixelRatio || 1, this.pr)); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.portrait = w < h; this.cam.updateProjectionMatrix();
    this.fx.mat.uniforms.h.value = h * this.r.getPixelRatio() * .9;
  }
  fogRange() { const f = this.scene.fog; if (f) { f.near = this.theme.near * (this.lite ? .8 : 1); f.far = this.lite ? 235 : this.theme.far; } }
  setLite(on) { this.lite = on; this.sun.castShadow = !on && this.quality !== 'fast'; this.env?.setQuality(on ? 'fast' : this.quality); this.fogRange(); }
  /** Automatik: Stufe für Stufe leichter, und jede Stufe wird überprüft. Bringt weniger Schärfe nichts, wird sie zurückgenommen. */
  adapt(ms) {
    if (ms > 100) return; const a = this.auto ||= { n: 0, sum: 0, skip: 60 };
    if (this.quality !== 'auto') return; if (a.skip-- > 0) return;
    a.sum += ms; if (++a.n < 80) return; const avg = a.sum / a.n; a.n = a.sum = 0;
    if (a.test) { const gain = 1 - avg / a.before; if (gain < .07 && avg > 18.5) { this.pr = a.test; this.resize(); a.prUseless = true; } a.test = 0; a.skip = 20; this.onTune?.(); return; }
    if (avg < 18.5) return;
    a.skip = 30;
    if (this.pr > 1.3 && !a.prUseless) { a.before = avg; a.test = this.pr; this.pr -= .25; this.resize(); }
    else if (!this.lite) { this.setLite(true); a.prUseless = false; }
    else if (this.pr > .95 && !a.prUseless) { a.before = avg; a.test = this.pr; this.pr = Math.max(.9, this.pr - .2); this.resize(); }
    this.onTune?.();
  }
  /** Misst auf dem Gerät, was wie viel Zeit kostet (Millisekunden je Bild, inkl. Grafikkarte). */
  async benchmark(progress) {
    const gl = this.r.getContext(), px = new Uint8Array(4), out = [], keep = { pr: this.pr, lite: this.lite, shadow: this.sun.castShadow }, E0 = this.env;
    const wait = () => new Promise((r) => requestAnimationFrame(r)), shot = () => { this.r.render(this.scene, this.cam); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); };
    const run = async (name, on, off) => { progress(name); this.env.update(0, this.sim.s, this.cam.position); on?.(); if (/Schatten/.test(name)) this.env.update(0, this.sim.s, this.cam.position); shot(); await wait(); shot(); const T = []; for (let i = 0; i < 24; i++) { const t = performance.now(); shot(); T.push(performance.now() - t); if (i % 6 === 5) await wait(); } off?.(); T.sort((a, b) => a - b); out.push([name, T[12], this.r.info.render.triangles]); };
    const hide = (f) => { const l = []; return [() => this.scene.traverse((o) => { if (o.visible && f(o)) { l.push(o); o.visible = false; } }), () => l.forEach((o) => { o.visible = true; })]; }, pr = (v) => () => { this.pr = v; this.resize(); };
    this.setLite(true); pr(1)(); const grass = E0.grassMeshes, veg = new Set(); E0.group.traverse((o) => { if (o.isInstancedMesh && !grass.includes(o)) veg.add(o); });
    await run('Alles (ohne Schatten)'); await run('Mit Schatten', () => this.setLite(false), () => this.setLite(true));
    await run('Ohne Gras', ...hide((o) => grass.includes(o))); await run('Ohne Bäume/Felsen', ...hide((o) => veg.has(o))); await run('Ohne Himmel/Berge', ...hide((o) => o === E0.skyMesh || o === E0.far));
    await run('Ohne Boden', ...hide((o) => o.isMesh && !o.isInstancedMesh && E0.chunks.includes(o.parent))); await run('Ohne Partikel', ...hide((o) => o === this.fx.mesh)); await run('Ohne Figur/Objekte', ...hide((o) => o === this.penguin.root || o === this.things)); await run('Leeres Bild', ...hide((o) => o !== this.scene && o.parent === this.scene && !o.isLight));
    await run('Schärfe 0,5', pr(.5)); await run('Schärfe 1,5', pr(1.5)); await run('Schärfe 2', pr(2));
    this.pr = keep.pr; this.setLite(keep.lite); this.sun.castShadow = keep.shadow; this.resize(); return out;
  }
  async load(def, emit, progress = () => {}, level) { this.level = level;
    this.unload(); const T = themeOf(def); this.def = def; this.theme = T;
    this.track = new Track(def); this.sim = new Sim(this.track, def, (e, a) => { this.onEvent(e, a); emit(e, a); }, level);
    this.env = new Env(this.track, def, this.lite ? 'fast' : this.quality); this.scene.add(this.env.group);
    for (const p of this.env.build()) { progress(p); await new Promise((r) => setTimeout(r)); }
    this.scene.fog = new THREE.Fog(T.fog, T.near, T.far); this.fogRange(); this.r.toneMappingExposure = T.exposure;
    this.sun.color.set(T.sun); this.hemi.color.set(T.hemi[0]); this.hemi.groundColor.set(T.hemi[1]);
    const es = new THREE.Scene(); const sk = new THREE.Mesh(this.env.skyMesh.geometry, this.env.skyMesh.material); es.add(sk); const fl = new THREE.Mesh(new THREE.CircleGeometry(9, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: T.path, side: 2 })); fl.position.y = -1.2; es.add(fl);
    const pm = new THREE.PMREMGenerator(this.r); this.envRT = pm.fromScene(es, .03, .1, 40); pm.dispose(); this.env.bakeSky(this.r);
    { const c = T.trail, a = this.trailG.attributes.color; for (let i = 0; i < a.count; i++) a.setXYZ(i, ...c); a.needsUpdate = true; }
    this.buildThings();
    // Spiegelungen nur für glänzende Dinge (Pinguin, Münzen, Wasser) – auf dem Boden wären sie teuer und unsichtbar
    this.scene.traverse((o) => { const m = o.material; if (m?.isMeshStandardMaterial) { m.userData.ei ??= m.envMapIntensity; m.envMap = this.envRT.texture; m.envMapIntensity = m.userData.ei * .75; } });
    this.env.group.traverse((o) => { if (o !== this.env.far && o !== this.env.group && !o.isGroup) { o.updateMatrix(); o.matrixAutoUpdate = false; } });
    progress(.92); await new Promise((r) => setTimeout(r));
    this.trailPts = []; this.camPos = null; this.snapCam(); this.place(0); this.r.compile(this.scene, this.cam); progress(1);
  }
  /** Neustart ohne die Welt neu zu bauen */
  restart(emit, level = this.level) { this.level = level;
    this.sim = new Sim(this.track, this.def, (e, a) => { this.onEvent(e, a); emit(e, a); }, level);
    this.obs.forEach((v, i) => { if (v) v.o = this.sim.obstacles[i]; });
    this.trailPts = []; this.winT = 0; this.confT = 0; this.fx.p.forEach((p) => { p.life = 0; }); this.snapCam(); this.place(0);
  }
  unload() { this.lastK = -1; if (!this.env) return; this.scene.remove(this.env.group, this.things); this.env.dispose(); this.things.traverse((o) => { if (o.isInstancedMesh) o.dispose(); o.geometry?.dispose(); }); this.envRT?.dispose(); this.env = null; }
  buildThings() {
    const G = this.things = new THREE.Group(); this.scene.add(G); const sim = this.sim, R = rng(3);
    this.obs = sim.obstacles.map((o) => { const v = this.makeObstacle(o); if (v) { G.add(v.g); v.o = o; } return v; });
    const n = sim.coins.length;
    const gold = this.gold ||= new THREE.MeshStandardMaterial({ vertexColors: true, metalness: .72, roughness: .24, emissive: '#7a4300', emissiveIntensity: .55, envMapIntensity: 1.7 });
    this.coinM = n ? new THREE.InstancedMesh(this.coinG ||= P.coinGeo(), gold, n) : null; if (this.coinM) { this.coinM.frustumCulled = false; this.coinM.castShadow = true; G.add(this.coinM); }
    this.itemV = sim.items.map((it) => {
      const g = new THREE.Group(); let m;
      if (it.t === 'star') { m = new THREE.Mesh(this.starG ||= P.starGeo(), this.starM ||= new THREE.MeshStandardMaterial({ color: '#ffdb3a', emissive: '#ff9d00', emissiveIntensity: .5, metalness: .3, roughness: .25 })); m.scale.setScalar(1.15); }
      else if (it.t === 'diamond') m = new THREE.Mesh(this.gemG ||= P.gemGeo(), this.gemM ||= new THREE.MeshStandardMaterial({ color: '#46d5ff', emissive: '#0a6fd0', emissiveIntensity: .45, metalness: .25, roughness: .06, envMapIntensity: 2.2, flatShading: true }));
      else if (it.t === 'chest') { m = P.chestMesh(); m.scale.setScalar(.95); }
      else { m = it.t === 'magnet' ? P.magnetMesh() : it.t === 'shield' ? new THREE.Mesh(new THREE.IcosahedronGeometry(.3, 1), new THREE.MeshStandardMaterial({ color: '#58c8ff', roughness: .1, metalness: .3 })) : new THREE.Mesh(P.starGeo().scale(.55, .55, .8), new THREE.MeshStandardMaterial({ color: '#ff5fa2', emissive: '#c0246b', emissiveIntensity: .4, roughness: .2 })); const b = new THREE.Mesh(new THREE.SphereGeometry(.68, 20, 14), this.bubM ||= new THREE.MeshStandardMaterial({ color: '#fff', transparent: true, opacity: .2, roughness: .02, envMapIntensity: 2.4, depthWrite: false })); g.add(b); }
      m.castShadow = true; g.add(m); g.userData.m = m; G.add(g); return g;
    });
    // Zuschauer am Rand
    this.watch = []; const wm = this.def.theme === 'safari' ? A.meerkat : this.theme.snow && !this.def.flat ? () => { const m = new THREE.Mesh(this.bpG ||= P2.birdPenguinGeo(), this.env.vc); m.castShadow = true; return m; } : null; if (wm) for (let s = 50; s < Math.min(this.def.finish, this.def.length - 20); s += 62 + R() * 50) { if (this.track.inTunnel(s) || this.track.gapAt(s) || this.track.tube(s) > 0) continue; for (let k = 0; k < 2 + R() * 2; k++) { const m = wm(), x = (R() < .5 ? -1 : 1) * (8.8 + R() * 1.5), q = s + k * .8; this.track.pos(q, x, this.track.surface(q, x), m.position); m.scale.setScalar(1.1 + R() * .5); m.userData = { s: q, x, p: R() * 6, y: m.position.y }; G.add(m); this.watch.push(m); } }
    // Vogelschwarm
    const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -.35, 0, 0, .35, -1.3, 0, .1, 0, 0, -.35, 1.3, 0, .1, 0, 0, .35], 3)); this.birds = new THREE.InstancedMesh(bg, new THREE.MeshBasicMaterial({ color: this.def.theme === 'under' ? '#0a0f14' : this.theme.snow ? '#4a5a74' : '#3a2420', side: 2 }), 14); this.birds.frustumCulled = false; G.add(this.birds);
  }
  makeObstacle(o) {
    const S = (g, m = this.env.vc) => { const q = new THREE.Mesh(g, m); q.castShadow = q.receiveShadow = true; return q; };
    this.geo ||= {}; const N = (k, f) => this.geo[k] ||= f();
    switch (o.t) {
      case 'dropRock': case 'bomb': case 'rock': { const T = this.theme, key = this.def.theme + (this.def.look || ''), m = S(N('rock' + key + o.id % 3, () => P.rockGeo(1 + o.id % 3, T.rock[0], T.rock[1], T.snow))), r = (o.r || 1); m.scale.set(r * 1.08, r * 1.12, r * 1.08); m.userData.ry = o.id * 1.7; if (o.t === 'bomb') { const h = new THREE.Mesh(N('halo', () => new THREE.SphereGeometry(1.08, 12, 9)), this.fireM()); h.position.y = .5; m.add(h); return { g: m, fall: true, halo: h }; } return { g: m, fall: !!o.drop }; }
      case 'mound': return { g: S(N('mound', P.moundGeo)) };
      case 'spire': return { g: S(N('spire', P.spireGeo)) };
      case 'log': return { g: S(N('log' + o.w, () => P.logGeo(o.w))) };
      case 'weed': { const g = new THREE.Group(), m = S(N('weed', P.weedGeo)); m.position.y = .82; g.add(m); return { g, roll: m }; }
      case 'shard': return { g: S(N('shard' + o.id % 2, () => P2.shardGeo(1 + o.id % 2))) };
      case 'icicleDrop': return { g: S(N('icic', P2.icicleGeo)), fall: true };
      case 'snowball': case 'boulder': { const g = new THREE.Group(), m = S(N(o.t, () => P2.ballGeo(o.t === 'snowball'))); m.position.y = 1.05; g.add(m); return { g, roll: m, R: 1.05 }; }
      case 'drift': case 'lion': case 'sofa': case 'crates': case 'pipelow': case 'rubble': case 'barrier': case 'icicles': case 'beam': case 'table': case 'pipebar': return { g: S(N(o.t + o.w, () => P2[o.t + 'Geo'](o.w))) };
      case 'chimney': case 'tank': case 'cabinet': case 'plant': case 'snowman': case 'barrel': case 'valve': case 'pillar': case 'idol': return { g: S(N(o.t, P2[o.t + 'Geo'])) };
      case 'mushroom': return { g: S(N('mush' + o.id % 3, () => P2.mushroomGeo(o.id % 3)), this.mushM ||= new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#3a8f8a', emissiveIntensity: .35 })) };
      case 'car': return { g: S(N('car' + o.id % 3, () => P2.carGeo(['#e2a13a', '#c4452f', '#3f7fbf'][o.id % 3]))), face: true };
      case 'crack': { const g = new THREE.Group(); g.add(S(N('crk' + o.w, () => P2.crackGeo(o.w)))); const m = new THREE.Mesh(N('glow' + o.w, () => P2.glowStrip(o.w, 1.5)), this.env.liquid('lava')); g.add(m); return { g }; }
      case 'geyser': { const g = new THREE.Group(); g.add(S(N('ventg', P2.ventGeo))); const f = new THREE.Mesh(N('flame', P2.flameGeo), this.fireM()); g.add(f); return { g, flame: f }; }
      case 'whirl': { const m = new THREE.Mesh(N('whirl', () => new THREE.CircleGeometry(1.75, 28).rotateX(-Math.PI / 2)), this.whirlM ||= new THREE.MeshBasicMaterial({ map: P2.whirlTex(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 })), g = new THREE.Group(); m.position.y = .08; g.add(m); const r = S(N('whr', () => P2.rubbleRing())); g.add(r); return { g, spin: m }; }
      case 'ring': return this.makeRing(o);
      case 'gnu': return A.gnu(); case 'zebra': return A.zebra(); case 'giraffe': return A.giraffe(); case 'elephant': return A.elephant(1); case 'calf': return A.elephant(.46);
    }
  }
  fireM() { return this.fireMat ||= new THREE.MeshBasicMaterial({ vertexColors: false, color: '#ff7a1c', transparent: true, opacity: .62, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }); }
  /** Schott in der Röhre: Scheibe mit Öffnung, dreht sich um die Röhrenachse */
  makeRing(o) {
    const k = this.track.tube(o.s), R = 1 / k, a0 = o.open / 2 / R, n = 40, pos = [], clr = [], idx = [], inR = .9, C = [[.95, .62, .1], [.12, .14, .18]];
    for (const z of [-.18, .18]) for (let i = 0; i <= n; i++) { const a = a0 + (6.2832 - 2 * a0) * i / n; for (const r of [inR, R + .1]) { pos.push(Math.sin(a) * r, R - Math.cos(a) * r, z); clr.push(...C[Math.floor(i / 2) % 2].map((c) => c * (r < 2 ? .5 : 1))); } }
    const W = (n + 1) * 2; for (const f of [0, 1]) for (let i = 0; i < n; i++) { const p = f * W + i * 2; f ? idx.push(p, p + 2, p + 1, p + 1, p + 2, p + 3) : idx.push(p, p + 1, p + 2, p + 1, p + 3, p + 2); }
    for (const i of [0, n]) { const p = i * 2; idx.push(p, p + 1, p + W, p + 1, p + W + 1, p + W); } for (let i = 0; i < n; i++) { const p = i * 2; idx.push(p, p + 2, p + W, p + 2, p + W + 2, p + W); }
    let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(clr, 3)); g.setIndex(idx); g = g.toNonIndexed(); g.computeVertexNormals();
    const m = new THREE.Mesh(g, this.ringM ||= new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: '#7a4a10', emissiveIntensity: .35 })), q = new THREE.Group(), piv = new THREE.Group(); m.position.y = -R; piv.position.y = R; piv.add(m); q.add(piv); m.castShadow = true; return { g: q, ring: piv, R };
  }
  /** setzt ein Objekt auf die Strecke; dir=±1 dreht Tiere quer zur Bahn */
  put(g, s, x, h, ry = 0) { const t = this.track; t.pos(s, x, t.surface(s, x) + h, g.position); g.quaternion.setFromEuler(E.set(0, -t.theta(s), 0, 'YXZ')); Q.setFromAxisAngle(t1.set(0, 0, 1), t.rollAt(s, x)); g.quaternion.multiply(Q); if (ry) { Q.setFromAxisAngle(UP, ry); g.quaternion.multiply(Q); } }
  place(dt) {
    const sim = this.sim, t = this.t, s = sim.s, trk = this.track;
    for (const v of this.obs) {
      if (!v) continue; const o = v.o, near = o.s > s - 14 && o.s < s + (v.update ? 170 : 230) && !o.dead; v.g.visible = near; if (!near) continue;
      const d = o.dir || (o.v < 0 ? -1 : 1), animal = v.update; this.put(v.g, o.s, v.ring ? 0 : o.x, o.drop ? o.y : 0, animal || v.face ? (d < 0 ? Math.PI : 0) : v.g.userData.ry || 0);
      if (v.ring) { v.ring.rotation.z = o.x / v.R; if (o.s < s - .4) v.g.visible = false; }   // hinter dem Pinguin würde es die Kamera verdecken
      if (o.drop) { v.g.visible = o.time > 0 || o.s0 - s < 75; if (!o.landed && o.y <= 0 && o.time > 0) { o.landed = true; if (dt) this.onEvent('thud', o); } if (v.halo) v.halo.scale.set(1, o.y > 0 ? 1.35 : .8 + Math.sin(t * 9) * .1, 1); }
      if (v.flame) { const k = smooth((62 - (o.s - s)) / 26); v.flame.scale.set(.75 + k * .35 + Math.sin(t * 17 + o.id) * .1, Math.max(.06, k * (.92 + Math.sin(t * 23 + o.id * 3) * .1)), .75 + k * .35); v.flame.rotation.y = t * 3; }
      if (v.spin) v.spin.rotation.y = -t * 3;
      if (o.t === 'giraffe') { const w = trk.rollAt(o.s, 0); trk.pos(o.s, o.x, trk.surface(o.s, 0) + o.x * Math.tan(w), v.g.position); v.g.quaternion.setFromEuler(E.set(0, -trk.theta(o.s), w, 'YXZ')); if (d < 0) { Q.setFromAxisAngle(UP, Math.PI); v.g.quaternion.multiply(Q); } }   // Hals bleibt parallel zur geneigten Bahn
      if (!animal && o.s < s - 2.2 && Math.abs(o.x - sim.x) < 2.6 && sim.state === 'run') v.g.visible = false;   // nichts darf die Kamera verdecken
      const moving = o.time > 0; if (v.update) v.update(t + o.id, moving);
      if (v.roll) { if (v.R) { if (o.vs) v.roll.rotation.x = -(o.s - o.s0) / v.R; else v.roll.rotation.z = -o.x / v.R; } else { v.roll.rotation.z = -o.x * 1.2; v.roll.position.y = .82 + Math.abs(Math.sin(o.x * 1.1)) * .28; } }
    }
    if (this.coinM) {
      let ch = true, n = 0; sim.coins.forEach((c, i) => {
        const vis = !c.taken && c.s > s - 6 && c.s < s + 130; if (!vis) return;
        trk.pos(c.s, c.x, trk.surface(c.s, c.x) + c.h, t1); Q.setFromAxisAngle(UP, t * 3.4 - c.s * .25); M.compose(t1, Q, t2.setScalar(1)); this.coinM.setMatrixAt(n++, M);
      }); this.coinM.count = n; if (ch) this.coinM.instanceMatrix.needsUpdate = true;
    }
    sim.items.forEach((it, i) => { const g = this.itemV[i]; g.visible = !it.taken && it.s > s - 8 && it.s < s + 170; if (!g.visible) return; this.put(g, it.s, it.x, it.h + (it.t === 'chest' ? 0 : Math.sin(t * 2.5 + i) * .12), it.t === 'chest' ? -Math.sign(it.x) * .8 : 0); g.userData.m.rotation.y = it.t === 'chest' ? 0 : t * 2.2; });
    for (const m of this.watch) { const d = m.userData.s - s; m.visible = d > -10 && d < 75; if (m.visible) { const k = smooth((40 - Math.abs(d)) / 12); m.position.y = m.userData.y - .55 * (1 - k) * m.scale.x; trk.pos(s, sim.x, 0, t1); m.rotation.y = Math.atan2(-(t1.z - m.position.z), t1.x - m.position.x) + Math.sin(t * 3 + m.userData.p) * .15; } }
    // Pinguin
    const root = this.penguin.root, h = sim.y; trk.pos(s, sim.x, h + trk.tube(s) * .6, root.position);
    const e = .6, sl = -trk.slope(s) + (sim.grounded && !trk.hole(s, sim.x) && !trk.hole(s + e, sim.x) && !trk.hole(s - e, sim.x) ? clamp((trk.floor(s + e, sim.x) - trk.floor(s - e, sim.x)) / (2 * e), -.8, .8) : 0), dead = sim.state === 'crash' || sim.state === 'fall';
    this.pitch = damp(this.pitch || 0, Math.atan(sl), 14, dt || 1); this.roll = damp(this.roll || 0, trk.rollAt(s, sim.x), 14, dt || 1);
    root.quaternion.setFromEuler(E.set(this.pitch, -trk.theta(s) - clamp(sim.vx * .02, -.3, .3), this.roll, 'YXZ'));
    if (sim.state === 'fall') root.rotateX(-sim.deadTime * 2.5);
    root.visible = !(sim.invul > 0 && !dead && s > 1 && Math.sin(t * 40) > .3 && sim.state === 'run');
    this.penguin.update(dt, t, { state: sim.state, lean: sim.lean, vy: sim.vy, grounded: sim.grounded, duck: sim.duck > 0, speed: sim.speed, deadTime: sim.deadTime || 0, winTime: this.winT || 0, shield: sim.power.shield, wave: this.menu, look: this.menuLook });
    const f = trk.hole(s, sim.x) ? null : trk.floor(s, sim.x), air = f === null ? 9 : h - f; this.blob.visible = f !== null && air > -.3; if (f !== null) { trk.pos(s, sim.x, f + .04, this.blob.position); this.blob.quaternion.setFromEuler(E.set(Math.atan(sl), -trk.theta(s), this.roll, 'YXZ')); this.blob.scale.setScalar(clamp(1 - air * .12, .35, 1)); this.blob.material.opacity = this.sun.castShadow ? .55 : 1; }
    // Spur
    if (dt && sim.grounded && !dead && !trk.gapAt(s) && !trk.rampAt(s, sim.x)) { const l = this.trailPts[0]; if (!l || Math.abs(l.s - s) > .5) this.trailPts.unshift({ s, x: sim.x }); } else if (dt && !dead) this.trailPts.unshift(null);
    if (this.trailPts.length > this.trailN) this.trailPts.length = this.trailN;
    let last = null; for (let i = 0; i < this.trailN; i++) { const p = this.trailPts[i]; if (p) for (const k of [0, 1]) { const X = p.x + (k ? .42 : -.42); trk.pos(p.s, X, trk.surface(p.s, X) + .035, t1); this.trailP.set([t1.x, t1.y, t1.z], i * 6 + k * 3); last = t1; } else { const j = Math.max(0, i - 1) * 6; const a = this.trailP; for (let q = 0; q < 6; q++) a[i * 6 + q] = a[j + (q % 3)]; } } this.trailG.attributes.position.needsUpdate = true;
    // Vögel
    trk.pos(s, 0, 0, t1); for (let i = 0; i < 14; i++) { const a = t * .06 + i * .02 + 4.4, r = this.def.theme === 'under' ? 40 : 95; t2.set(t1.x + Math.cos(a) * r + Math.abs(i - 7) * 2.2, t1.y + (this.def.theme === 'under' ? 9 : 30) + Math.sin(t + i) * .8, t1.z + Math.sin(a) * r + (i - 7) * 2.4); Q.setFromAxisAngle(UP, -a); M.compose(t2, Q, t3.set(1.1, 1, 1.1)); const f = Math.sin(t * 6 + i * 1.7) * .5; M.elements[0] *= Math.cos(f); this.birds.setMatrixAt(i, M); } this.birds.instanceMatrix.needsUpdate = true;
  }
  snapCam() { this.camPos = null; this.updateCam(1); }
  updateCam(dt) {
    const sim = this.sim, trk = this.track, s = sim.s, k = trk.tube(s) * 7;
    if (this.menu) {
      const a = Math.sin(this.t * .13) * .35 + (this.portrait ? 0 : .28); this.menuLook = clamp(a, -.6, .6) * -1;
      const S = s + (this.portrait ? 7 : 4.6); trk.pos(S, sim.x + Math.sin(a) * 4.2, trk.surface(S, 0) + (this.portrait ? 1.6 : 1.35), t1); trk.pos(s, sim.x + (this.portrait ? 0 : 1.15), trk.floor(s, 0) + (this.portrait ? .25 : .95), t2);
      this.cam.position.copy(t1); this.cam.up.set(0, 1, 0); this.cam.lookAt(t2); if (this.cam.fov !== 46) { this.cam.fov = 46; this.cam.updateProjectionMatrix(); } return;
    }
    const win = sim.state === 'finish' ? smooth((this.winT || 0) / 1.6) : 0, air = Math.max(0, sim.y - (trk.gapAt(s) ? 0 : trk.surface(s, sim.x)));
    let back = (this.portrait ? 8.6 : 6.9) + clamp((sim.speed - 18) * .05, -.4, 1) + air * .35, up = (this.portrait ? 4.3 : 3.25) + air * .3 - k * .7;
    const cs = Math.max(0, s - back * (1 - win * 1.75)), cx = sim.x * lerp(.8, .62, k);
    trk.pos(cs, cx, lerp(trk.gapAt(cs) ? 0 : Math.max(0, trk.surface(cs, cx) * .8), 0, k) + up - win * 1.4 + (sim.state === 'fall' ? 1.2 : Math.max(sim.y * .35, 0) * (sim.state === 'run' ? 1 : 0)), t1);
    const la = 7 + win * -7; trk.pos(Math.min(s + la, trk.length), sim.x * .78, 1.05 + air * .45 + win * -.2, t2);
    if (sim.state === 'fall') { t2.copy(this.penguin.root.position); }
    if (!this.camPos) { this.camPos = t1.clone(); this.camLook = t2.clone(); this.camRoll = 0; }
    const f = dt >= 1 ? 1 : 1 - Math.exp(-dt * 15); this.camPos.lerp(t1, f); this.camLook.lerp(t2, f);
    // entlang der Fahrtrichtung nicht nachhängen
    t3.set(Math.sin(trk.theta(s)), 0, -Math.cos(trk.theta(s))); const lag = t2.copy(t1).sub(this.camPos).dot(t3); this.camPos.addScaledVector(t3, lag * .85); this.camPos.y += (t1.y - this.camPos.y) * f; 
    this.shake = Math.max(0, this.shake - dt * 2.2); const q = this.shake * this.shake * .5; this.cam.position.copy(this.camPos).add(t2.set((Math.random() - .5) * q, (Math.random() - .5) * q, (Math.random() - .5) * q));
    this.camRoll = damp(this.camRoll, -sim.lean * .05 - trk.kappa(s) * 5 + this.roll * k * .35, 6, dt); this.cam.up.set(Math.sin(-this.camRoll) * Math.cos(trk.theta(s)), Math.cos(this.camRoll), Math.sin(-this.camRoll) * Math.sin(trk.theta(s)));
    this.cam.lookAt(this.camLook); const fov = (this.portrait ? 72 : 60) + clamp((sim.speed - 16) * .85, 0, 17); if (Math.abs(this.cam.fov - fov) > .05) { this.cam.fov = damp(this.cam.fov, fov, 4, dt); this.cam.updateProjectionMatrix(); }
  }
  light(dt) {
    const trk = this.track, s = this.sim.s; let k = 0, z = null; for (const t of this.env.darks) { const q = smooth((s - t.from + 3) / 8) * smooth((t.to - 2 - s) / 8); if (q >= k && q > 0) { k = q; z = t; } } this.dark = k; if (z) this.dz = z; z = this.dz;
    const T = this.theme; this.sun.intensity = T.sunI * (1 - k * .96); this.hemi.intensity = lerp(T.hemi[2], (z?.I || 1.7) * 2.3, k); if (k !== this.lastK || z !== this.lastZ) { this.lastK = k; this.lastZ = z; this.hemi.color.set(T.hemi[0]).lerp(t2c.set(z?.sky || '#fff'), k); this.hemi.groundColor.set(T.hemi[1]).lerp(t2c.set(z?.ground || '#aaa'), k); }
    if (this.sun.castShadow) { trk.pos(s + 13, 0, 0, t1); this.sun.target.position.copy(t1); const step = 52 / 1024; t1.set(Math.round(t1.x / step) * step, t1.y, Math.round(t1.z / step) * step); this.sun.position.copy(t1).addScaledVector(this.env.sunDir, 60); } else { this.sun.position.copy(this.env.sunDir).multiplyScalar(60); this.sun.target.position.set(0, 0, 0); } this.sun.target.updateMatrixWorld();
  }
  ambient(dt) {
    const sim = this.sim, trk = this.track, s = sim.s, fx = this.fx, T = this.theme, c = T.dust, safari = !T.snow;
    trk.pos(s, sim.x, sim.y, t1); const th = trk.theta(s), fwd = [Math.sin(th), -Math.cos(th)], rt = [Math.cos(th), Math.sin(th)], v = sim.speed;
    if (sim.grounded && sim.state === 'run' && !trk.rampAt(s, sim.x)) { this.dustT = (this.dustT || 0) + dt * (12 + v * .9 + Math.abs(sim.vx) * 5); while (this.dustT > 1) { this.dustT--; const sd = Math.random() < .5 ? -1 : 1, sl = -Math.sign(sim.vx) * Math.min(Math.abs(sim.vx) * .5, 5); fx.add(t1.x + rt[0] * sd * .6 - fwd[0] * .5, t1.y + .1, t1.z + rt[1] * sd * .6 - fwd[1] * .5, fwd[0] * v * .35 + rt[0] * (sd * 1.4 + sl), .8 + Math.random() * 1.5, fwd[1] * v * .35 + rt[1] * (sd * 1.4 + sl), .5 + Math.random() * .5, .22, 1.05, ...c, safari ? .3 : .5, safari ? .5 : 4, 2.2); } }
    // schwebende Pollen / Schneeflocken
    const air = this.dark > .5 ? 'none' : T.air; this.airT = (this.airT || 0) + dt * ({ pollen: 22, snow: 90, snowlight: 60, storm: 170, ember: 34, emberstorm: 80, spores: 26, none: 0 }[air]); while (this.airT > 1) { this.airT--; const d = this.menu ? 1 + Math.random() * 16 : 8 + Math.random() * 40, x = (Math.random() - .5) * (this.menu ? 18 : 36); trk.pos(clamp(s + d * (this.menu && Math.random() < .3 ? -1 : 1), 0, trk.length - 1), x, .5 + Math.random() * (safari ? 7 : 9), t2); if (air === 'ember' || air === 'emberstorm') { Math.random() < .5 ? fx.add(t2.x, t2.y, t2.z, .8, 1.2, .4, 2, .07, .03, 2, .55, .12, .95, -.4, .2) : fx.add(t2.x, t2.y + 3, t2.z, .6, -.9, .4, 2.4, .08, .08, .3, .28, .28, .7, 0, 0); continue; } if (air === 'spores') { fx.add(t2.x, t2.y, t2.z, .2, .25, .1, 2.4, .06, .03, .45, 1, .9, .6, 0, 0); continue; }
      safari ? fx.add(t2.x, t2.y, t2.z, 1.2, .2, .6, 1.6, .05, .05, 1, .86, .55, .75, 0, 0) : fx.add(t2.x, t2.y, t2.z, air === 'storm' ? 9 : .7, air === 'storm' ? -2.5 : -1.1, .5, air === 'storm' ? 1.3 : 3.2, .07, .07, 1, 1, 1, .95, 0, 0); }
    // Lawine / Ausbruch: Bodenbeben und Wolken neben der Bahn
    const zn = trk.zoneAt(s); if (zn?.k === 'chase' && sim.state === 'run') { this.shake = Math.max(this.shake, .24); this.chT = (this.chT || 0) + dt * 26; while (this.chT > 1) { this.chT--; const sd = Math.random() < .5 ? -1 : 1; trk.pos(Math.min(s + 6 + Math.random() * 34, trk.length - 1), sd * (8 + Math.random() * 8), 1 + Math.random() * 3, t2); T.snow ? fx.add(t2.x, t2.y, t2.z, fwd[0] * v * .7 - rt[0] * sd * 2, 1, fwd[1] * v * .7 - rt[1] * sd * 2, 1.1, 1.2, 3.6, 1, 1, 1, .5, 0, .6) : fx.add(t2.x, t2.y, t2.z, 0, 3, 0, 1.1, .8, 2.6, .9, .3, .08, .32, 0, .6); } }
    if (v > 24 && sim.state === 'run') { this.lineT = (this.lineT || 0) + dt * (v - 22) * 2; while (this.lineT > 1) { this.lineT--; trk.pos(Math.min(s + 22, trk.length - 1), (Math.random() < .5 ? -1 : 1) * (3 + Math.random() * 6), .4 + Math.random() * 4.5, t2); fx.add(t2.x, t2.y, t2.z, -fwd[0] * 16, 0, -fwd[1] * 16, .6, .09, .09, 1, .95, .8, .5, 0, 0); } }
  }
  onEvent(e, a) {
    const fx = this.fx, p = this.penguin.root.position, dust = this.theme.dust;
    if (e === 'thud') { this.track.pos(a.s, a.x, .2, t3); fx.burst(t3, 16, 5, a.t === 'bomb' ? [1, .5, .15] : dust, { life: .6, s0: .35, s1: 1.1, a: .55, grav: 2, drag: 2.5 }); this.shake = Math.max(this.shake, .45); this.thud?.(a); }
    if (e === 'coin' || e === 'item') { const it = a; this.track.pos(it.s, it.x, this.track.surface(it.s, it.x) + it.h, t3); fx.burst(t3, e === 'coin' ? 7 : 26, e === 'coin' ? 3.5 : 7, it.t === 'diamond' ? [.4, .85, 1] : [1, .82, .25], { life: .45, s0: .22, grav: 6, vx: 0 }); const th = this.track.theta(it.s), v = this.sim.speed * .8; for (let i = 0; i < (e === 'coin' ? 7 : 26); i++) { const q = fx.p[(fx.i - i + fx.max) % fx.max]; q.vx += Math.sin(th) * v; q.vz -= Math.cos(th) * v; } }
    if (e === 'land') { this.penguin.land(a.hard); if (a.hard > 7) { fx.burst(p, 20, 5, dust, { life: .7, s0: .4, s1: 1.4, a: .45, grav: 1, drag: 3 }); this.shake = Math.min(1, a.hard * .045); } }
    if (e === 'die') { this.shake = 1.1; if (a.kind === 'crash') { fx.burst(p, 34, 8, dust, { life: .9, s0: .5, s1: 1.6, a: .55, grav: 2, drag: 3 }); fx.burst(p, 16, 9, [1, .9, .3], { life: .8, s0: .3, up: 1 }); } }
    if (e === 'shieldbreak') { this.shake = .7; fx.burst(p, 40, 9, [.5, .85, 1], { life: .7, s0: .3, up: .7 }); this.track.pos(a.s, a.x, 1, t3); fx.burst(t3, 30, 7, dust, { life: .8, s0: .6, s1: 1.5, a: .6, grav: 3 }); }
    if (e === 'revive') { this.trailPts = []; this.snapCam(); }
    if (e === 'finish') { this.winT = 0; this.confT = 1.8; }
    if (e === 'edge') fx.burst(p, 12, 4, dust, { life: .5, s0: .3, s1: 1, a: .5 });
  }
  /** ein Bild: Physik in festen Schritten, dann zeichnen */
  frame(dt, running = true) {
    if (!this.env) return; dt = Math.min(dt, .05);
    if (running) {
      this.t += dt; this.acc = (this.acc || 0) + dt; while (this.acc >= PHYS.step) { this.acc -= PHYS.step; if (this.bot) this.bot(this.sim, this.botI = (this.botI || 0) + 1); this.sim.step(PHYS.step); }
      if (this.menu && this.sim.s > this.def.length - 60) { this.sim.s = 40; this.trailPts = []; }
      if (this.sim.state === 'finish') { this.winT += dt; if (this.confT > 0) { this.confT -= dt; const c = [[1, .25, .3], [1, .85, .2], [.2, .65, 1], [.3, .9, .5]]; for (let i = 0; i < 4; i++) { t3.copy(this.penguin.root.position); t3.x += (Math.random() - .5) * 6; t3.y += 3 + Math.random() * 2; this.fx.burst(t3, 1, 4, c[Math.random() * 4 | 0], { life: 1.8, s0: .2, s1: .16, grav: 3 }); } } }
      this.place(dt); this.updateCam(dt); this.light(dt); this.ambient(dt); this.fx.update(dt); this.env.update(dt, this.sim.s, this.cam.position);
    }
    this.r.render(this.scene, this.cam);
  }
}
