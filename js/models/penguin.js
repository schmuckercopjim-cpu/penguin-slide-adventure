// Der Hauptcharakter: eigener Pinguin mit gestreiftem Schal auf blauem Rodelteller.
// Blickrichtung ist -Z. Alle Teile sind einzeln beweglich.
import * as THREE from '../three/three.module.js';
import { ball, cap, mesh, col } from './sdf.js';
import { damp, clamp, smooth } from '../util.js';

const INK = '#15171f', WHITE = '#fbfaf5', ORANGE = '#ff8a1f';
let cache;
function geos() {
  if (cache) return cache;
  const white = col(WHITE), blush = col('#ffb09a');
  const body = mesh([ball(0, .46, 0, [.40, .47, .37], INK), ball(0, .24, .02, [.44, .30, .42], INK), cap([0, .16, .34], [0, .2, .58], .13, .05, INK)], {
    blend: .16, cell: .042, paint(x, y, z, c) {
      const e = Math.hypot(x / .31, (y - .42) / .42); const t = z < -.1 ? smooth((1.04 - e) / .1) : 0; for (let i = 0; i < 3; i++) c[i] += (white[i] - c[i]) * t;
    } });
  const head = mesh([ball(0, .26, 0, [.35, .33, .34], INK), cap([0, .56, .03], [.02, .66, .1], .055, .018, INK), cap([0, .56, .06], [-.05, .64, .15], .045, .015, INK)], {
    blend: .1, cell: .036, paint(x, y, z, c) {
      // herzförmige weiße Gesichtsmaske
      const f = Math.min(Math.hypot((Math.abs(x) - .13) / .17, (y - .3) / .17), Math.hypot(x / .23, (y - .15) / .15));
      const t = z < -.08 ? smooth((1.06 - f) / .12) : 0; for (let i = 0; i < 3; i++) c[i] += (white[i] - c[i]) * t;
      const b = z < -.1 ? smooth((1 - Math.hypot((Math.abs(x) - .235) / .075, (y - .15) / .055)) / .5) * .75 : 0; for (let i = 0; i < 3; i++) c[i] += (blush[i] - c[i]) * b;
    } });
  const wing = mesh([ball(0, -.2, 0, [.075, .27, .15], INK, { rx: .1 }), ball(0, -.38, .03, [.05, .11, .09], INK)], { blend: .08, cell: .034 });
  const foot = mesh([ball(0, .05, 0, [.13, .06, .12], ORANGE), cap([0, .05, -.05], [-.1, .045, -.2], .055, .045, ORANGE), cap([0, .05, -.05], [0, .045, -.23], .055, .045, ORANGE), cap([0, .05, -.05], [.1, .045, -.2], .055, .045, ORANGE)], { blend: .05, cell: .028 });
  const beak = mesh([ball(0, 0, -.06, [.1, .05, .12], ORANGE), ball(0, .03, -.02, [.08, .05, .08], ORANGE)], { blend: .05, cell: .022 });
  const jaw = mesh([ball(0, -.02, -.04, [.075, .028, .085], '#e2661a')], { cell: .02 });
  // Rodelteller: flache Schale mit dickem Rand und Rillen
  const pts = [[0, .02], [.3, .025], [.33, .045], [.36, .028], [.5, .035], [.62, .07], [.74, .14], [.80, .185], [.85, .19], [.875, .165], [.86, .13], [.78, .08], [.64, .01], [.45, -.035], [.2, -.05], [0, -.05]].map((p) => new THREE.Vector2(p[0], p[1]));
  const disc = new THREE.LatheGeometry(pts.reverse(), 44);
  const n = disc.attributes.position.count, dc = new Float32Array(n * 3), a = col('#0c56d8'), b = col('#3f9dff');
  for (let i = 0; i < n; i++) { const x = disc.attributes.position.getX(i), z = disc.attributes.position.getZ(i), y = disc.attributes.position.getY(i), r = Math.hypot(x, z); const t = r > .79 && y > .12 ? 1 : 0; for (let k = 0; k < 3; k++) dc[i * 3 + k] = t ? b[k] : a[k]; }
  disc.setAttribute('color', new THREE.BufferAttribute(dc, 3));
  return (cache = { body, head, wing, foot, beak, jaw, disc });
}
function scarfTex() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 16; const g = c.getContext('2d');
  for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#ffd23c' : '#e8364a'; g.fillRect(i * 16, 0, 16, 16); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; return t;
}

export class Penguin {
  constructor() {
    const G = geos();
    const gloss = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .42, metalness: 0, envMapIntensity: .9 });
    const plastic = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .34, metalness: 0, envMapIntensity: .6, side: THREE.DoubleSide });
    const M = (g, m = gloss, p) => { const o = new THREE.Mesh(g, m); o.castShadow = true; p && p.add(o); return o; };
    this.root = new THREE.Group();
    this.tilt = new THREE.Group(); this.root.add(this.tilt);
    this.disc = M(G.disc, plastic, this.tilt); this.disc.position.y = .1;
    for (const s of [-1, 1]) { const h = new THREE.Mesh(new THREE.TorusGeometry(.12, .025, 6, 12, Math.PI), new THREE.MeshStandardMaterial({ color: '#ffd23c', roughness: .5 })); h.position.set(s * .66, .1, 0); h.rotation.set(0, Math.PI / 2, 0); this.disc.add(h); }
    this.pin = new THREE.Group(); this.pin.position.y = .13; this.tilt.add(this.pin);
    this.body = new THREE.Group(); this.pin.add(this.body); M(G.body, gloss, this.body).receiveShadow = true;
    this.head = new THREE.Group(); this.head.position.set(0, .8, -.03); this.body.add(this.head); M(G.head, gloss, this.head);
    const eyeW = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .15 }), dark = new THREE.MeshStandardMaterial({ color: '#1b1420', roughness: .08 }), glint = new THREE.MeshBasicMaterial({ color: '#ffffff' });
    this.eyes = [-1, 1].map((s) => {
      const e = new THREE.Group(); e.position.set(s * .135, .315, -.275);
      const w = new THREE.Mesh(new THREE.SphereGeometry(.088, 14, 12), eyeW); w.scale.set(.95, 1.15, .6); e.add(w);
      const p = new THREE.Group(); p.position.z = -.034; e.add(p);
      const i = new THREE.Mesh(new THREE.SphereGeometry(.06, 12, 10), dark); i.scale.set(.95, 1.1, .5); p.add(i);
      const l = new THREE.Mesh(new THREE.SphereGeometry(.02, 6, 6), glint); l.position.set(.02, .028, -.026); p.add(l);
      const brow = new THREE.Mesh(new THREE.CapsuleGeometry(.014, .07, 3, 6), dark); brow.rotation.z = Math.PI / 2 - s * .22; brow.position.set(0, .125, -.02); e.add(brow);
      this.head.add(e); return { e, p, brow, s };
    });
    this.beak = new THREE.Group(); this.beak.position.set(0, .2, -.3); this.head.add(this.beak); M(G.beak, gloss, this.beak); this.jaw = M(G.jaw, gloss, this.beak); this.jaw.position.y = -.02;
    this.wings = [-1, 1].map((s) => { const w = new THREE.Group(); w.position.set(s * .37, .66, 0); this.body.add(w); M(G.wing, gloss, w); w.userData.s = s; return w; });
    this.feet = [-1, 1].map((s) => { const f = M(G.foot, gloss, this.pin); f.position.set(s * .21, .07, -.43); f.rotation.set(.45, -s * .25, 0); return f; });
    // Schal: Ring + zwei wehende Enden
    const tex = scarfTex(), sm = new THREE.MeshStandardMaterial({ map: tex, roughness: .85, side: THREE.DoubleSide });
    const ring = M(new THREE.TorusGeometry(.3, .075, 8, 24), sm, this.body); ring.rotation.x = Math.PI / 2; ring.position.y = .83; ring.scale.set(1, 1, 1.05);
    ring.geometry.attributes.uv.array.forEach((v, i, a) => { if (i % 2 === 0) a[i] = v * 2; });
    this.tails = [0, 1].map((k) => { const g = new THREE.PlaneGeometry(.15, .62, 1, 7); const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getY(i) * .75, u.getX(i)); const m = M(g, sm, this.body); m.position.set(k ? .1 : -.02, .82, .3); m.frustumCulled = false; return m; });
    // Schutzblase
    this.bubble = new THREE.Mesh(new THREE.SphereGeometry(1.05, 24, 16), new THREE.MeshStandardMaterial({ color: '#7fd8ff', transparent: true, opacity: .22, roughness: .05, envMapIntensity: 2, depthWrite: false }));
    this.bubble.position.y = .7; this.bubble.visible = false; this.root.add(this.bubble);
    // Sterne nach dem Zusammenstoß
    this.dizzy = new THREE.Group(); const sm2 = new THREE.MeshBasicMaterial({ color: '#ffe14a' });
    for (let i = 0; i < 5; i++) { const s = new THREE.Mesh(new THREE.OctahedronGeometry(.07), sm2); const a = i / 5 * 6.283; s.position.set(Math.cos(a) * .5, 0, Math.sin(a) * .5); this.dizzy.add(s); }
    this.dizzy.position.y = 1.62; this.dizzy.visible = false; this.pin.add(this.dizzy);
    this.q = { lean: 0, squash: 0, sv: 0, duck: 0, air: 0, look: 0, spin: 0, blink: 2, mood: 0 };
  }
  land(hard) { this.q.sv -= clamp(hard, 2, 16) * .32; }
  /** p: {state, lean, vy, grounded, duck, speed, deadTime, winTime} */
  update(dt, t, p) {
    const q = this.q, sp = clamp(p.speed / 30, 0, 1);
    q.lean = damp(q.lean, p.lean, 12, dt); q.duck = damp(q.duck, p.duck ? 1 : 0, 18, dt); q.air = damp(q.air, p.grounded ? 0 : 1, 12, dt);
    q.sv += (-q.squash * 260 - q.sv * 17) * dt; q.squash += q.sv * dt;                     // Federung
    const sq = clamp(q.squash, -.32, .25), bob = Math.sin(t * 21) * .012 * sp * (1 - q.air);
    this.tilt.position.y = bob - .045;
    this.tilt.rotation.set(q.air * clamp(p.vy * .028, -.3, .34), 0, -q.lean * .42 + Math.sin(t * 9) * .012 * sp);
    this.disc.rotation.y -= (q.lean * 2.4 + .15) * dt * (1 + sp);
    this.disc.scale.set(1 - sq * .12, 1 + sq * .4, 1 - sq * .12);
    this.pin.scale.set(1 - sq * .35 + q.duck * .1, 1 + sq * .7 - q.duck * .33, 1 - sq * .35 + q.duck * .16);
    this.body.rotation.set(-.06 - q.duck * .62 + q.air * .1, -q.lean * .3, q.lean * .2);
    q.blink -= dt; if (q.blink < -.12) q.blink = 1.5 + Math.random() * 3;
    let hx = .02 + q.duck * .4, hy = -q.lean * .5 + Math.sin(t * .9) * .1, hz = -q.lean * .16 + Math.sin(t * 5) * .02, open = q.air > .5 ? .5 : 0;
    let wa = .5 + Math.abs(q.lean) * .15 + q.air * (1.15 + Math.sin(t * 26) * .35) - q.duck * .35;
    this.pin.rotation.set(0, 0, 0); this.pin.position.y = .13; this.dizzy.visible = false;
    if (p.state === 'crash' || p.state === 'fall') {
      const d = p.deadTime, k = smooth(d / .55);
      this.pin.rotation.x = p.state === 'crash' ? Math.sin(k * Math.PI) * .9 : -k * 1.2; this.pin.position.y = .13 + Math.sin(k * Math.PI) * .7;
      this.disc.rotation.z = Math.sin(k * Math.PI) * 1.2; wa = 1.5 + Math.sin(t * 20) * .7 * (1 - smooth(d - .4) * .7); open = 1;
      this.dizzy.visible = d > .35 && p.state === 'crash'; this.dizzy.rotation.y = t * 4; hz = Math.sin(t * 4) * .3; hx = .1;
    } else this.disc.rotation.z = 0;
    if (p.state === 'finish') {
      const w = p.winTime, h = Math.abs(Math.sin(w * 6)); this.pin.position.y = .13 + h * .32; this.pin.rotation.y = 6.283 * smooth(w / .9) + Math.sin(w * 3) * .3; wa = 2.1 + Math.sin(w * 14) * .5; open = .7; hx = -.1; hz = Math.sin(w * 6) * .15;
    }
    if (p.wave) { wa = .5; hy += p.look ?? 0; }
    this.head.rotation.set(hx, hy, hz); this.jaw.rotation.x = -open * .5; this.jaw.position.y = -.02 - open * .025;
    for (const w of this.wings) { const s = w.userData.s; let a = wa + s * q.lean * .5; if (p.wave && s === 1) a = 2.2 + Math.sin(t * 9) * .35; w.rotation.set(q.air * -.3, 0, s * a); }
    for (const { e, p: pu, brow } of this.eyes) { const c = q.blink < 0 ? .1 : open > .4 ? 1.18 : 1; e.scale.y = damp(e.scale.y, c, 40, dt); pu.position.x = clamp(q.lean * .03, -.025, .025); brow.position.y = .125 + open * .03; }
    this.feet.forEach((f, i) => { f.rotation.x = .45 + q.air * .4 + Math.sin(t * 8 + i * 2) * .05; });
    this.tails.forEach((m, k) => {
      const a = m.geometry.attributes.position, w = .55 + sp;
      for (let i = 0; i < a.count; i++) { const r = Math.floor(i / 2) / 7, side = i % 2 ? .075 : -.075, L = r * .62; const wv = Math.sin(t * (9 + sp * 9) - r * 5 + k * 1.7) * .09 * r * w; a.setXYZ(i, side + q.lean * -.2 * r + wv * .7, -L * (.55 - .45 * sp) + wv + r * r * .05, L * (.45 + .6 * sp)); }
      a.needsUpdate = true; m.geometry.computeVertexNormals();
    });
    this.bubble.visible = !!p.shield; this.bubble.scale.setScalar(1 + Math.sin(t * 4) * .03);
  }
}
