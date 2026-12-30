// Baut eine komplette Welt aus Streckendaten + Thema: Gelände, Himmel, Licht, Bewuchs, Tunnel.
// Alles ist in 80-m-Abschnitte geteilt; nur die Abschnitte vor der Kamera werden gezeichnet.
import * as THREE from '../three/three.module.js';
import { EDGE } from './track.js';
import { mergeGeometries } from '../three/BufferGeometryUtils.js';
import { rng, noise2, noise3, fbm2, clamp, lerp, smooth } from '../util.js';
import { col } from '../models/sdf.js';
import * as P from '../models/props.js';
import * as P2 from '../models/props2.js';
import { themeOf, SKINS } from './themes.js';
import { buildCity } from './city.js';
export { themeOf };

const CH = 80;
const mix = (o, a, b, t) => { for (let i = 0; i < 3; i++) o[i] = a[i] + (b[i] - a[i]) * t; };

export class Env {
  constructor(track, def, quality) {
    this.track = track; this.def = def; this.T = themeOf(def); this.quality = quality;
    this.group = new THREE.Group(); this.chunks = []; this.disposables = []; this.reliefMats = []; this.animated = []; this.wind = { value: 0 }; this.time = 0;
    for (let i = 0; i < Math.ceil(def.length / CH); i++) { const g = new THREE.Group(); this.group.add(g); this.chunks.push(g); }
  }
  keep(o) { this.disposables.push(o); return o; }
  chunk(s) { return this.chunks[clamp(Math.floor(s / CH), 0, this.chunks.length - 1)]; }
  *build() {
    this.darks = []; this.sky(); yield .1;

    if (this.def.flat) { const [m, n] = P.groundTex('sand'); this.groundMap = [this.keep(m), this.keep(n)]; for (const _ of buildCity(this)) yield .3; }
    else for (const _ of this.terrain()) yield .3;
    for (const t of this.track.tunnels) this.tunnel(t); yield .5;
    if (!this.def.flat) this.vegetation(); this.zones(); if (this.def.channel) this.channel(); yield .7;
    for (const g of this.track.gaps) this.gorge(g);
    this.gates(); this.mergeStatic(); yield .75;
  }
  /** fasst feste Einzelteile je Abschnitt und Material zusammen – spart viele Zeichenaufrufe */
  mergeStatic() {
    for (const ch of this.chunks) {
      const by = new Map(); ch.updateMatrixWorld(true);
      ch.traverse((m) => { if (!m.isMesh || m.isInstancedMesh || m.userData.live) return; const k = m.material.uuid + Object.keys(m.geometry.attributes).sort().join() + m.castShadow; (by.get(k) || by.set(k, []).get(k)).push(m); });
      for (const l of by.values()) if (l.length > 1) { const g = mergeGeometries(l.map((m) => { const q = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()); return q.applyMatrix4(m.matrixWorld); }), false); if (!g) continue; const n = new THREE.Mesh(this.keep(g), l[0].material); n.castShadow = l[0].castShadow; n.receiveShadow = true; ch.add(n); for (const m of l) { m.removeFromParent(); } }
    }
  }
  sky() {
    const T = this.T, sd = new THREE.Vector3(...T.sunDir).normalize(); this.sunDir = sd;
    const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: new THREE.Color(T.sky[0]) }, b: { value: new THREE.Color(T.sky[1]) }, c: { value: new THREE.Color(T.sky[2]) }, f: { value: new THREE.Color(T.fog) }, sd: { value: T.skySun ? new THREE.Vector3(...T.skySun).normalize() : sd }, sc: { value: new THREE.Color(T.sunC || T.sun) }, t: this.wind, cl: { value: T.clouds }, su: { value: T.sunDisc } },
      vertexShader: 'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position=p.xyww; }',
      fragmentShader: `varying vec3 d; uniform vec3 a,b,c,f,sd,sc; uniform float t,cl,su;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float n(vec2 p){vec2 i=floor(p),q=fract(p);q=q*q*(3.-2.*q);return mix(mix(h(i),h(i+vec2(1,0)),q.x),mix(h(i+vec2(0,1)),h(i+1.),q.x),q.y);}
float fb(vec2 p){return n(p)*.5+n(p*2.1+3.)*.27+n(p*4.3+7.)*.15+n(p*8.7)*.08;}
void main(){ vec3 v=normalize(d); float y=max(v.y,0.), s=max(dot(v,sd),0.);
 vec3 k=mix(b,a,smoothstep(.03,.5,y)); k=mix(k,c,pow(s,5.)*(1.-smoothstep(.0,.6,y))*.85); k=mix(f,k,smoothstep(-.01,.16,v.y));
 k+=su*sc*(smoothstep(.9966,.9974,s)*1.15+pow(s,220.)*.55+pow(s,14.)*.34);
 if(v.y>.015&&cl>0.){ vec2 q=v.xz/(v.y+.14)*1.25+t*.006; float e=fb(q*vec2(1.,1.9)); float cc=smoothstep(.5-.16*(cl-1.),.74,e)*smoothstep(.015,.14,v.y)*.85; float lit=smoothstep(.5,.85,e-fb(q*vec2(1.,1.9)+sd.xz*.14)*.5+.22); k=mix(k,mix(mix(k,b,.5)*.86,vec3(1.,.95,.88)+sc*.25,lit),cc); }
 gl_FragColor=vec4(k,1.); 
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
    this.skyMesh = new THREE.Mesh(this.keep(new THREE.SphereGeometry(10, 64, 40)), this.keep(m)); this.skyLive = m; this.skyMesh.frustumCulled = false; this.skyMesh.renderOrder = 10; this.group.add(this.skyMesh);
    // Ferne Berge als echte Körper rund um den Horizont
    this.far = new THREE.Group(); this.group.add(this.far);
    if (T.ridge === 'none') return; if (T.ridge === 'skyline') return this.skyline();
    const winter = T.ridge === 'alps', R = rng(77), fog = col(T.fog), base = col(T.ridgeC[0]), top = col(T.ridgeC[1]), pos = [], clr = [], idx = [], N = 220, rows = 9;
    for (let ring = 0; ring < 2; ring++) {
      const o = pos.length / 3, rad = ring ? 520 : 390;
      for (let j = 0; j < rows; j++) for (let i = 0; i <= N; i++) {
        const a = i / N * 6.28318, f = j / (rows - 1), ca = Math.cos(a), sa = Math.sin(a);
        const ridge = (q) => { const v = noise2(ca * q + 9 + ring * 40, sa * q + 9); return 1 - Math.abs(v * 2 - 1); };
        let h = (winter ? 34 : 16) + (winter ? 95 : 34) * Math.pow(ridge(3.1) * .6 + ridge(7) * .28 + ridge(17) * .12, 2.2); if (ring) h *= winter ? 1.55 : 1.9;
        if (T.ridge === 'hills' && ring) { const q = Math.abs(((a - 4.05 + 9.42) % 6.283) - 3.1415); h = Math.max(h, 165 * Math.pow(clamp(1 - q / .62, 0, 1), 1.35) * (q < .085 ? .93 : 1)); }   // schneebedeckter Vulkankegel am Horizont
        const y = h * f - 20, r = rad - (1 - f) * -10 + (1 - f) * -70 + noise3(ca * 14, f * 5, sa * 14) * 16; pos.push(ca * r, y, sa * r);
        const c = [0, 0, 0]; mix(c, base, top, clamp(f * .9 + noise3(ca * 30, f * 9, sa * 30) * (winter ? 1.5 : .4) - (winter ? .75 : .3), 0, 1)); if (T.ridge === 'hills' && y > 98 + noise2(ca * 60, sa * 60) * 26) mix(c, c, [1, .96, .95], .9);
        mix(c, c, fog, (ring ? .62 : .5) * (winter ? .6 : 1) + (1 - f) * (winter ? .6 : .38)); clr.push(...c);
      }
      for (let j = 0; j < rows - 1; j++) for (let i = 0; i < N; i++) { const a = o + j * (N + 1) + i, b = a + N + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
    }
    const g = this.keep(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(clr, 3)); g.setIndex(idx); g.computeVertexNormals();
    const fm = this.keep(new THREE.MeshLambertMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide })); const M = new THREE.Mesh(g, fm); M.frustumCulled = false; M.renderOrder = 9; this.far.add(M); if (T.ridge === 'volcano') this.volcano();
  }
  skyline() {
    const T = this.T, R = rng(5), g = this.keep(new THREE.BoxGeometry(1, 1, 1)); g.translate(0, .5, 0); const c1 = col(T.ridgeC[0]), c2 = col(T.ridgeC[1]), fog = col(T.fog), n = 150, m = new THREE.InstancedMesh(g, this.keep(new THREE.MeshBasicMaterial({ fog: false })), n), M = new THREE.Matrix4(), q = new THREE.Quaternion(), C = new THREE.Color();
    for (let i = 0; i < n; i++) { const a = i / n * 6.283 + R() * .05, r = 300 + R() * 170, w = 14 + R() * 22, h = 30 + R() * R() * 150, k = [0, 0, 0]; mix(k, c1, c2, R()); mix(k, k, fog, .35 + (r - 300) / 400); q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), -a); M.compose(new THREE.Vector3(Math.cos(a) * r, -30, Math.sin(a) * r), q, new THREE.Vector3(w, h, w)); m.setMatrixAt(i, M); m.setColorAt(i, C.setRGB(...k)); }
    m.frustumCulled = false; m.renderOrder = 9; this.far.add(m);
  }
  /** Großer Vulkan mit Lavaströmen und Rauch */
  volcano() {
    const g = this.keep(new THREE.ConeGeometry(190, 230, 180, 60, true)), p = g.attributes.position, n = p.count, c = new Float32Array(n * 3), fog = col(this.T.fog), v = new THREE.Vector3();
    for (let i = 0; i < n; i++) { v.fromBufferAttribute(p, i); const a = Math.atan2(v.z, v.x), y = v.y + 115, f = y / 230; let r = 190 * Math.pow(1 - f, 1.35) + 22; r *= 1 + (noise3(Math.cos(a) * 4, f * 5, Math.sin(a) * 4) - .5) * .3; p.setXYZ(i, Math.cos(a) * r, Math.min(y, 205) - 30, Math.sin(a) * r); let st = 9; for (let q = 0; q < 9; q++) { const c0 = q * .698 + .3 * Math.sin(q * 7) + .11 * Math.sin(f * 8 + q * 2) + .05 * Math.sin(f * 21 + q), d = Math.abs(((a - c0 + 9.4248) % 6.2832) - 3.1416); if (f > .12 + .09 * (q % 5)) st = Math.min(st, d); } const hot = clamp(1.25 - st / (.025 + (1 - f) * .03), 0, 1) + smooth((f - .84) * 12), k = [.05 + f * .03, .03, .034]; mix(k, k, fog, .42 * (1 - f * .5)); mix(k, k, [1.6, .42, .06], clamp(hot, 0, 1)); c.set(k, i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); const m = new THREE.Mesh(g, this.keep(new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide }))); m.position.set(-90, 0, -330); m.frustumCulled = false; m.renderOrder = 8; this.far.add(m);
    const sg = this.keep(new THREE.SphereGeometry(1, 12, 9)), sm = this.keep(new THREE.MeshLambertMaterial({ color: '#4a3638', fog: false, emissive: '#5a1a08' })), S = new THREE.InstancedMesh(sg, sm, 22), M = new THREE.Matrix4(), R = rng(3), P0 = Array.from({ length: 22 }, (_, i) => [i / 22, R() * 6, .7 + R() * .6]);
    S.frustumCulled = false; S.renderOrder = 9; m.add(S); this.animated.push((t) => { P0.forEach(([o, a, k], i) => { const f = (o + t * .018) % 1, r = (14 + f * 58) * k; M.makeScale(r, r * .8, r); M.setPosition(f * 90 + Math.cos(a) * f * 34, 178 + f * 170, Math.sin(a) * f * 30); S.setMatrixAt(i, M); }); S.instanceMatrix.needsUpdate = true; });
  }
  /** Himmel einmalig in ein Bild rechnen: Wolken je Bildpunkt neu zu berechnen bremst ältere iPads stark. */
  bakeSky(r) {
    const rt = this.keep(new THREE.WebGLRenderTarget(2048, 1024, { depthBuffer: false })), m = this.skyLive.clone(); m.uniforms = this.skyLive.uniforms; m.side = THREE.DoubleSide; m.depthTest = false;
    m.vertexShader = 'varying vec3 d; void main(){ d=position; gl_Position=vec4(uv*2.-1.,0.,1.); }';
    m.fragmentShader = m.fragmentShader.replace(/gl_FragColor=vec4\(k,1\.\);[\s\S]*$/, 'gl_FragColor=vec4(sqrt(clamp(k*.25,0.,1.)),1.);\n}');
    const s = new THREE.Scene(), q = new THREE.Mesh(this.skyMesh.geometry, m); q.frustumCulled = false; s.add(q); const old = r.getRenderTarget(); r.setRenderTarget(rt); r.render(s, new THREE.Camera()); r.setRenderTarget(old); m.dispose();
    this.skyMesh.material = this.keep(new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { map: { value: rt.texture } }, vertexShader: 'varying vec2 u; void main(){ u=uv; vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position=p.xyww; }',
      fragmentShader: 'varying vec2 u; uniform sampler2D map; void main(){ vec3 c=texture2D(map,u).rgb; gl_FragColor=vec4(c*c*4.,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }));
  }
  *terrain() {
    const t = this.track, T = this.T, winter = !!this.T.snow;
    const under = this.def.theme === 'under', half = [0, 1.4, 2.8, 4.2, 5.4, 6.3, 7.2, 7.9, EDGE, 9.6, 11, 13, 15.5, 19, 23, 28, 35, 44, 56, 72, 94, 125].filter((v) => !under || v < 36), X = [...half.slice(1).map((v) => -v).reverse(), ...half];
    const [map, nm] = P.groundTex(winter ? 'snow' : 'sand'); this.keep(map); this.keep(nm);
    const mat = this.keep(new THREE.MeshLambertMaterial({ vertexColors: true, map, normalMap: nm, normalScale: new THREE.Vector2(.7, .7) }));
    this.groundMap = [map, nm]; this.reliefMats.push(mat);
    const c = { p: col(T.path), p2: col(T.path2), b: col(T.bank), g: col(T.grass), g2: col(T.grass2), cl: T.cliff.map(col) }, v = {}, a = {}, b = {}, d = {}, e = {}, q = [0, 0, 0], q2 = [0, 0, 0];
    for (let ci = 0; ci < this.chunks.length; ci++) {
      const s0 = ci * CH, s1 = Math.min(s0 + CH, this.def.length), S = []; for (let s = s0; s <= s1 + .01; s += 2) S.push([s, 0]);
      for (const g of t.gaps) if (g.to > s0 && g.from < s1) { for (let i = S.length - 1; i >= 0; i--) if (S[i][0] > g.from - 1 && S[i][0] < g.to + 1 && S[i][0] !== s0 && S[i][0] !== s1) S.splice(i, 1); for (const [s, w] of [[g.from, 1], [g.from + .25, .92], [g.from + .5, .55], [g.from + 1, 0]]) S.push([s, 3, w]); for (let s = g.from + 3; s < g.to - 2; s += 3) S.push([s, 3, 0]); for (const [s, w] of [[g.to - 1, 0], [g.to - .5, .55], [g.to - .25, .92], [g.to, 1]]) S.push([s, 3, w]); S.sort((x, y) => x[0] - y[0]); }
      const pos = [], nor = [], clr = [], uv = [], idx = [], H = (s, x, w) => w === undefined ? t.surface(s, x) : lerp(-t.depth(s, x), t.surface(s, x), w);
      for (const [s, gap, w] of S) for (const x of X) {
        const h = H(s, x, w); t.pos(s, x, h, v); pos.push(v.x, v.y, v.z);
        const E = gap ? .3 : 1; t.pos(s + E, x, gap ? H(s + E, x, t.gapAt(s + E) ? (s + E < (t.gapAt(s + E).from + t.gapAt(s + E).to) / 2 ? clamp(1 - (s + E - t.gapAt(s + E).from), 0, 1) : clamp(1 - (t.gapAt(s + E).to - s - E), 0, 1)) : 1) : h + (t.surface(s + E, x) - t.surface(s - E, x)) / 2, a); t.pos(s - E, x, gap ? H(s - E, x, t.gapAt(s - E) ? (s - E < (t.gapAt(s - E).from + t.gapAt(s - E).to) / 2 ? clamp(1 - (s - E - t.gapAt(s - E).from), 0, 1) : clamp(1 - (t.gapAt(s - E).to - s + E), 0, 1)) : 1) : h - (t.surface(s + E, x) - t.surface(s - E, x)) / 2, b);
        const dx = Math.abs(x) > 20 ? 2.5 : .5; t.pos(s, x + dx, H(s, x + dx, w), d); t.pos(s, x - dx, H(s, x - dx, w), e);
        const ax = d.x - e.x, ay = d.y - e.y, az = d.z - e.z, bx = a.x - b.x, by = a.y - b.y, bz = a.z - b.z; let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const l = Math.hypot(nx, ny, nz) || 1; nor.push(nx / l, ny / l, nz / l);
        const r = Math.abs(x), n1 = fbm2(v.x * .22, v.z * .22), n2 = noise2(v.x * .05, v.z * .05), wob = r + (n1 - .5) * 3.4;
        mix(q, c.p, c.p2, clamp(n1 * 1.5 - .3, 0, 1)); mix(q2, c.g, c.g2, clamp(n2 * 1.3 - .15, 0, 1));
        const ed = smooth((wob - 4.4) / 1.8); mix(q, q, c.b, ed); mix(q, q, q2, smooth((wob - 7) / 2.4));
        if (!winter && r < 5) { const rut = Math.exp(-(((r - 1.05) / .5) ** 2)) * .16; for (let i = 0; i < 3; i++) q[i] *= 1 - rut; }
        const tb = Math.min(1, t.tube(s) * 7); if (tb > .01 && r <= EDGE) { const sk = this.skinAt(s); mix(q2, sk.f0, sk.f1, n1); mix(q, q, q2, tb * .9); if (sk.brick && ((s % 4 < 2) !== (Math.floor(x / 1.4) % 2 === 0))) for (let i = 0; i < 3; i++) q[i] *= .86; }
        if (w !== undefined && w < .99) { const k = noise2(h * .9 + noise2(x * .2, s) * 2, x * .05), y = c.cl[k > .55 ? 1 : k > .3 ? 0 : 2]; mix(q, q, y, .95); const o = .45 + .55 * w; for (let i = 0; i < 3; i++) q[i] *= o; }
        clr.push(...q); uv.push(v.x * .16 + (w !== undefined ? h * .1 : 0), v.z * .16 + (w !== undefined ? h * .16 : 0));
      }
      const W = X.length; for (let i = 0; i < S.length - 1; i++) for (let j = 0; j < W - 1; j++) { const o = i * W + j; idx.push(o, o + 1, o + W, o + 1, o + W + 1, o + W); }
      const g = this.keep(new THREE.BufferGeometry()); for (const [k, ar, n] of [['position', pos, 3], ['normal', nor, 3], ['color', clr, 3], ['uv', uv, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(ar, n)); g.setIndex(idx);
      const m = new THREE.Mesh(g, mat); m.receiveShadow = true; this.chunks[ci].add(m); if (ci % 4 === 3) yield;
    }
  }
  skinAt(s) { let b = null, d = 1e9; for (const t of this.track.tunnels) { const e = Math.max(t.from - s, s - t.to, 0); if (e < d) { d = e; b = t; } } const k = SKINS[b?.skin || 'rock']; return (k.f0 ||= col(k.floor[0]), k.f1 ||= col(k.floor[1]), k); }
  /** Röhre: Decke innen, Felshügel außen, Portale, leuchtende Kristalle */
  tunnel(tn) {
    this.darks.push({ from: tn.from, to: tn.to, ...SKINS[tn.skin || 'rock'] }); const t = this.track, R = tn.r, a0 = EDGE / R, sk = SKINS[tn.skin || 'rock'], full = this.def.flat, smoothOut = sk.metal, rockA = col(sk.roof[0]), rockB = col(sk.roof[1]), v = {}, M = 20;
    const [map, nm] = this.groundMap, mat = this.keep(new THREE.MeshLambertMaterial({ vertexColors: true, map, normalMap: nm, side: THREE.DoubleSide })); this.reliefMats.push(mat); mat.userData.nm = nm;
    const ringPt = (s, ang, r) => { const th = t.theta(s), X = Math.sin(ang) * r, Y = R - Math.cos(ang) * r; return [t.at(t.px, s) + Math.cos(th) * X, t.baseY(s) + Y, t.at(t.pz, s) + Math.sin(th) * X]; };
    const build = (S, f, inner) => {
      const pos = [], clr = [], uv = [], idx = [], W = M + 1;
      S.forEach((s, i) => { for (let j = 0; j <= M; j++) { const u = j / M, [p, k] = f(s, u, i); pos.push(...p); const c = [0, 0, 0]; mix(c, rockA, rockB, k); clr.push(...c); uv.push(u * 5, s * .16); } });
      for (let i = 0; i < S.length - 1; i++) for (let j = 0; j < M; j++) { const o = i * W + j; inner ? idx.push(o, o + 1, o + W, o + 1, o + W + 1, o + W) : idx.push(o, o + W, o + 1, o + 1, o + W, o + W + 1); }
      const g = this.keep(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(clr, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
      const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; return m;
    };
    for (let s = tn.from; s < tn.to; s += CH / 2) {
      const S = [], e = Math.min(tn.to, s + CH / 2); for (let q = s; q < e - .1; q += 1.25) S.push(q); S.push(e);
      // Rillen im Fels betonen die Geschwindigkeit
      const roof = build(S, (q, u) => { const ang = a0 - .02 + (6.2832 - 2 * a0 + .04) * u, n = noise3(Math.cos(ang) * 3, q * .35, Math.sin(ang) * 3), rib = Math.abs((q / 2.5) % 2 - 1); return sk.metal ? [ringPt(q, ang, R + (rib > .86 ? -.14 : .04)), .25 + n * .25 + (rib > .86 ? .45 : 0)] : sk.brick ? [ringPt(q, ang, R + rib * .06), .1 + n * .3 + (((q % 2 < 1) !== (Math.floor(u * 26) % 2 === 0)) ? .45 : .1)] : [ringPt(q, ang, R + (n * .9 + rib * .25) * smooth(Math.min(u, 1 - u) * 6)), .15 + n * .5 + rib * .3]; }, true); this.chunk(s).add(roof);
      const hill = build(S, (q, u) => { const ang = a0 - .5 + (6.2832 - 2 * a0 + 1) * u, end = Math.min(q - tn.from, tn.to - q), n = noise3(Math.cos(ang) * 2, q * .12, Math.sin(ang) * 2) * 4 + noise3(Math.cos(ang) * 6, q * .5, Math.sin(ang) * 6) * 1.6; return [ringPt(q, ang, smoothOut || full ? R + .5 + (Math.abs((q / 5) % 2 - 1) > .9 ? .3 : 0) : R + 1.1 + (n + 1.5) * smooth(end / 8 + .16)), .35 + n * .1]; }, false); this.chunk(s).add(hill);
    }
    for (const [s, f] of [[tn.from, 1], [tn.to, 0]]) {   // Portalring
      const m = build([0, 1, 2, 3], (q, u) => { const ang = a0 - .5 + (6.2832 - 2 * a0 + 1) * u, r = R + q * .8, n = smoothOut || full ? 0 : noise3(Math.cos(ang) * 5, q, Math.sin(ang) * 5); return [ringPt(s + (f ? -1 : 1) * ([0, .7, .5, -1][q] + n * .6), ang, r + n * .5 * (q ? 1 : 0)), .5 + n * .5]; }, !f); this.chunk(s - (f ? 0 : 1)).add(m);
    }
    const cg = this.keep(new THREE.OctahedronGeometry(.32, 0)), RR = rng(4), cols = sk.cry, cry = cols.map((c) => this.keep(new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: .55, roughness: .1, flatShading: true })));
    if (sk.metal || sk.brick) { const lg = this.keep(new THREE.SphereGeometry(.28, 10, 8)), lm = this.keep(new THREE.MeshBasicMaterial({ color: cols[0] })); for (let s = tn.from + 5; s < tn.to; s += 10) for (const a of sk.metal ? [Math.PI] : [2.3, -2.3]) { const m = new THREE.Mesh(lg, lm); m.position.set(...ringPt(s, a, R - .2)); this.chunk(s).add(m); } return; }
    for (let s = tn.from + 5; s < tn.to; s += 11) for (const sd of [-1, 1]) for (let k = 0; k < 3; k++) {
      const ang = sd * (1.62 + RR() * .12 + k * .07), m = new THREE.Mesh(cg, cry[k % cry.length]); const p = ringPt(s + k * .45, ang, R + .3); m.position.set(...p); m.scale.set(.8 + RR() * .5, 2.4 + RR() * 2, .8 + RR() * .5); m.quaternion.setFromAxisAngle(new THREE.Vector3(0, 1, 0), -t.theta(s)); m.rotateZ(ang + (RR() - .5) * .9); m.rotateX((RR() - .5) * .9); this.chunk(s).add(m);
    }
  }
  /** fließende Lava / Wasser: gemeinsames Material mit bewegter Textur */
  liquid(kind, c) {
    if (this.liq?.[kind]) return this.liq[kind]; const lava = kind === 'lava';
    const tex = this.keep(P.paintTex(256, 256, (g, w, h) => { const I = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const W = (f, q) => { const u = x / w * q, v = y / h * q, i = Math.floor(u), j = Math.floor(v); let a = u - i, b = v - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); const s = (p, r) => noise3(p % q, r % q, f); return lerp(lerp(s(i, j), s(i + 1, j), a), lerp(s(i, j + 1), s(i + 1, j + 1), a), b); }; const n = W(1.5, 5) * .5 + W(3.5, 11) * .3 + W(7.5, 27) * .2, o = (y * w + x) * 4; let r, gg, b; if (lava) { const e = clamp(1 - Math.abs(n - .5) * 9, 0, 1); r = 90 + 165 * smooth(e * 1.4); gg = 14 + 190 * e * e; b = 4 + 60 * e * e * e; } else { const e = smooth((n - .56) * 9); r = 170 + 85 * e; gg = 185 + 70 * e; b = 195 + 60 * e; } I.data[o] = r; I.data[o + 1] = gg; I.data[o + 2] = b; I.data[o + 3] = 255; } g.putImageData(I, 0, 0); }));
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping; const m = this.keep(lava ? new THREE.MeshBasicMaterial({ map: tex }) : new THREE.MeshStandardMaterial({ map: tex, color: c || '#2b8f9c', roughness: .14, metalness: .1, envMapIntensity: 1.3 }));
    this.animated.push((q) => { tex.offset.set(q * (lava ? .012 : .03), q * (lava ? .03 : .09)); }); return ((this.liq ||= {})[kind] = m);
  }
  gorge(g) {   // Grund der Schlucht und Brücken
    const t = this.track, T = this.T, s = (g.from + g.to) / 2, L = g.to - g.from, y = -(g.depth || this.def.depth || 15) + 2.4;
    if (T.fill !== 'none') this.chunk(s).add(this.ribbon(g.from - .5, g.to + .5, Math.min(4, L / 3), T.far < 200 ? [-34, 34] : [-120, 120], y, this.liquid(T.fill === 'lava' ? 'lava' : 'water', T.fillC), .09));
    for (const p of g.plates || []) this.plate(g, p);
  }
  /** Streifen entlang der Strecke (Fluss, Lavastrom) */
  ribbon(a, b, ds, [x0, x1], h, mat, k = .12, nx = 6) {
    const t = this.track, pos = [], uv = [], idx = [], v = {}, n = Math.max(1, Math.round((b - a) / ds)); for (let i = 0; i <= n; i++) for (let j = 0; j <= nx; j++) { const s = a + (b - a) * i / n, x = lerp(x0, x1, j / nx); t.pos(s, x, typeof h === 'function' ? h(s, x) : h, v); pos.push(v.x, v.y, v.z); uv.push(x * k, s * k); }
    for (let i = 0; i < n; i++) for (let j = 0; j < nx; j++) { const o = i * (nx + 1) + j; idx.push(o, o + 1, o + nx + 1, o + 1, o + nx + 2, o + nx + 1); }
    const g = this.keep(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; return m;
  }
  /** Brückenteil. Bewegliche Teile werden in update() verschoben. */
  plate(g, p) {
    const t = this.track, st = g.style || 'rock', C = { rock: ['#8a6a52', '#c09a78'], ice: ['#8fd0f5', '#e6f7ff'], plank: ['#8a5a30', '#c98f55'], metal: ['#6a747e', '#aab4bd'], temple: ['#7a6e5a', '#b8aa8c'] }[st], a = col(C[0]), b = col(C[1]); if (this.def.theme === 'volcano' && st === 'rock') { mix(a, a, col('#3a2c2c'), .6); mix(b, b, col('#8a6a5c'), .7); } if (this.def.theme === 'under' && st === 'rock') { mix(a, a, col('#4a4248'), .6); mix(b, b, col('#a59490'), .7); }
    const pos = [], clr = [], idx = [], v = {}, n = Math.max(2, Math.round((p.b - p.a) / 1)), X = p.amp ? 0 : p.x, prof = [[-1, 0], [1, 0], [.92, -.55], [st === 'plank' || st === 'metal' ? .92 : .45, st === 'plank' || st === 'metal' ? -.6 : -1.6], [st === 'plank' || st === 'metal' ? -.92 : -.45, st === 'plank' || st === 'metal' ? -.6 : -1.6], [-.92, -.55]];
    const org = p.amp ? t.pos((p.a + p.b) / 2, p.x, 0, {}) : { x: 0, y: 0, z: 0 };
    for (let i = 0; i <= n; i++) { const s = lerp(p.a, p.b, i / n); prof.forEach(([u, y], j) => { const wob = st === 'rock' || st === 'ice' ? (noise3(s * .8, j * 3, p.a) - .5) * .35 : 0, x = (p.amp ? p.x : X) + u * (p.w / 2 + (j < 2 ? .12 : 0) + wob); t.pos(s, x, t.surface(s, p.x) + y + (j < 2 ? .02 : wob), v); pos.push(v.x - org.x, v.y - org.y, v.z - org.z); const c = [0, 0, 0]; let k = (j < 2 ? .75 : .15) + (noise3(s * 1.7, j * 2, 4) - .5) * .5; if (st === 'plank' || st === 'metal' || st === 'temple') k = (j < 2 ? .7 : .2) + (i % 2 ? .22 : 0); mix(c, a, b, clamp(k, 0, 1)); clr.push(...c); }); }
    const m6 = prof.length; for (let i = 0; i < n; i++) for (let j = 0; j < m6; j++) { const o = i * m6 + j, q = i * m6 + (j + 1) % m6; idx.push(o, q, o + m6, q, q + m6, o + m6); } for (const [o, f] of [[0, 1], [n * m6, 0]]) for (let j = 1; j < m6 - 1; j++) f ? idx.push(o, o + j + 1, o + j) : idx.push(o, o + j, o + j + 1);
    let geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(clr, 3)); geo.setIndex(idx); geo = this.keep(geo.toNonIndexed()); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, this.plateM ||= this.keep(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }))); m.castShadow = m.receiveShadow = true; m.position.copy(org); this.chunk(p.a).add(m);
    if (p.amp) { m.userData.live = true; const s = (p.a + p.b) / 2, th = t.theta(s), q = m.position.clone(); this.animated.push(() => { const d = t.plateX(p) - p.x; m.position.set(q.x + Math.cos(th) * d, q.y, q.z + Math.sin(th) * d); }); }
  }
  /** Lava- bzw. Wassergraben links und rechts der Bahn */
  channel() {
    const t = this.track, mat = this.liquid(this.def.channel === 'lava' ? 'lava' : 'water', this.T.fillC);
    for (let i = 0; i < this.chunks.length; i++) { const A = i * CH, B = Math.min(A + CH, this.def.length - 1), seg = []; let s0 = A; for (const g of t.gaps) if (g.to > A && g.from < B) { if (g.from > s0) seg.push([s0, g.from]); s0 = Math.max(s0, g.to); } if (s0 < B) seg.push([s0, B]); for (const [a, b] of seg) for (const sd of [-1, 1]) this.chunks[i].add(this.ribbon(a, b, 5, sd > 0 ? [9.4, 27] : [-27, -9.4], (s) => .55 - sd * EDGE * t.kappa(s) * 13 * (1 - t.tube(s) * 7), mat, .1, 3)); }
  }
  /** Bereiche: Tempel, Schatzkammer, Höhle */
  zones() {
    const t = this.track, v = {}; if (this.T.cave) this.cave();
    for (const z of this.def.zones || []) if (z.k === 'temple' || z.k === 'treasure') {
      const pg = this.keep(P2.pillarGeo()), pm = this.vc || (this.vc = this.keep(new THREE.MeshLambertMaterial({ vertexColors: true }))), roof = this.keep(P2.tint2('#7f7462')), G = [], by = {};
      for (let s = z.from + 3; s < z.to; s += 8) for (const sd of [-1, 1]) { t.pos(s, sd * 8, t.surface(s, sd * 8) - .2, v); (by[Math.floor(s / CH)] ||= []).push({ x: v.x, y: v.y, z: v.z, ry: -t.theta(s), s: 1.25 }); }
      for (const k in by) this.inst(this.chunks[k], pg, pm, by[k], true);
      if (z.k === 'temple') for (let s = z.from + 3; s < z.to - 8; s += 8) { const m = new THREE.Mesh(roof, pm); t.pos(s + 4, 0, 7.4, v); m.position.set(v.x, v.y, v.z); m.rotation.y = -t.theta(s + 4); m.scale.set(1, 1, 1); if (Math.floor(s / 8) % 4 !== 3) { m.castShadow = true; this.chunk(s).add(m); } }
      else { const R = rng(5), gg = this.keep(P.coinGeo()), gm = this.keep(new THREE.MeshStandardMaterial({ vertexColors: true, metalness: .7, roughness: .25, emissive: '#7a4300', emissiveIntensity: .7, envMapIntensity: 1.6 })), L = []; for (let i = 0; i < 520; i++) { const s = lerp(z.from, z.to, R()), sd = R() < .5 ? -1 : 1, x = sd * (7.6 + R() * 3.4); t.pos(s, x, t.surface(s, x) + .05 + R() * .2, v); L.push({ x: v.x, y: v.y, z: v.z, ry: R() * 6, rx: R() * 3, s: .8 }); } const c = {}; L.forEach((o, i) => { (c[i % 1] ||= []).push(o); }); this.inst(this.chunk((z.from + z.to) / 2), gg, gm, L, false); }
    }
  }
  cave() {   // Höhlengewölbe über der ganzen Strecke
    const t = this.track, [a, b] = this.T.cave.map(col), M = 22, v = {}, R = rng(8), mat = this.keep(new THREE.MeshLambertMaterial({ vertexColors: true, map: this.groundMap[0], normalMap: this.groundMap[1], side: THREE.DoubleSide })); this.reliefMats.push(mat);
    for (let i = 0; i < this.chunks.length; i++) {
      const pos = [], clr = [], uv = [], idx = [], N = 16; for (let k = 0; k <= N; k++) for (let j = 0; j <= M; j++) { const s = Math.min(i * CH + CH * k / N, this.def.length - 1), g = Math.PI * j / M, n = noise3(Math.cos(g) * 3 + 9, s * .06, Math.sin(g) * 3), n2 = noise3(Math.cos(g) * 9, s * .22, Math.sin(g) * 9), r = 1 + n * .32 + n2 * .1; t.pos(s, 0, 0, v); const th = t.theta(s), X = Math.cos(g) * 25 * r, Y = Math.sin(g) * 17 * r - 3; pos.push(v.x + Math.cos(th) * X, v.y + Y, v.z + Math.sin(th) * X); const c = [0, 0, 0]; mix(c, a, b, clamp(n2 * .9 + n * .3 - .1, 0, 1)); clr.push(...c); uv.push(j * .55, s * .1); }
      for (let k = 0; k < N; k++) for (let j = 0; j < M; j++) { const o = k * (M + 1) + j; idx.push(o, o + M + 1, o + 1, o + 1, o + M + 1, o + M + 2); }
      const g = this.keep(new THREE.BufferGeometry()); for (const [q, ar, n] of [['position', pos, 3], ['color', clr, 3], ['uv', uv, 2]]) g.setAttribute(q, new THREE.Float32BufferAttribute(ar, n)); g.setIndex(idx); g.computeVertexNormals(); this.chunks[i].add(new THREE.Mesh(g, mat));
    }
    // Wasserfälle an den Wänden der Schluchten
    for (const g of t.gaps) for (const sd of [-1, 1]) { const s = (g.from + g.to) / 2, m = new THREE.Mesh(this.keep(new THREE.PlaneGeometry(g.to - g.from, 26, 1, 1)), this.liquid('water', this.T.fillC)); t.pos(s, sd * 21, 2, v); m.position.set(v.x, v.y, v.z); m.rotation.y = -t.theta(s) - sd * Math.PI / 2; this.chunk(s).add(m); }
  }
  gates() {
    const t = this.track, v = {}, put = (s, g) => { t.pos(s, 0, t.surface(s, 0), v); g.position.set(v.x, v.y, v.z); g.rotation.y = -t.theta(s); this.chunk(s).add(g); };
    if (this.def.finish < 1e6) put(this.def.finish, P.gateMesh('ZIEL', 14, 5.6, true));
    for (const c of this.def.checkpoints) put(c, P.gateMesh('CHECKPOINT', 14, 5, false));
    this.def.ramps?.forEach((r) => this.chunk(r.s).add(P.rampMesh(r, t)));
  }
  inst(chunk, geo, mat, list, cast) {
    if (!list.length) return; const m = new THREE.InstancedMesh(geo, mat, list.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(), E = new THREE.Euler(), C = new THREE.Color();
    list.forEach((o, i) => { q.setFromEuler(E.set(o.rx || 0, o.ry, o.rz || 0)); M.compose(new THREE.Vector3(o.x, o.y, o.z), q, new THREE.Vector3(o.sx || o.s, o.sy || o.s, o.sx || o.s)); m.setMatrixAt(i, M); if (o.c) m.setColorAt(i, C.setRGB(...o.c)); });
    m.castShadow = !!cast; m.receiveShadow = !cast; m.computeBoundingSphere(); this.keep(m); chunk.add(m); return m;
  }
  sway(mat, amt, k) {
    mat.customProgramCacheKey = () => `wind-${amt}-${k}`;
    mat.onBeforeCompile = (s) => { s.uniforms.wt = this.wind; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float wt;').replace('#include <begin_vertex>', `#include <begin_vertex>\nvec3 ip=instanceMatrix[3].xyz; float sw=sin(wt*2.1+ip.x*.35+ip.z*.28)*${amt}*position.y*max(position.y,.0); transformed.xz+=vec2(sw,sw*.6);`); };
    return mat;
  }
  vegetation() {
    const t = this.track, D = this.def, winter = !!this.T.snow, R = rng(D.theme === 'safari' ? 21 : 8), v = {}, T = this.T, K = (g) => this.keep(g);
    const vc = K(new THREE.MeshLambertMaterial({ vertexColors: true })), leaf = K(P.leafTex());
    const at = (s, x) => { t.pos(s, x, t.surface(s, x), v); return { x: v.x, y: v.y, z: v.z, ry: R() * 6.283, s: 1 }; };
    const free = (s, x) => { for (const g of t.gaps) if (s > g.from - 2 && s < g.to + 2) return false; for (const q of t.tunnels) if (s > q.from - 6 && s < q.to + 6 && Math.abs(x) < 26) return false; return true; };
    const kind = D.theme, volc = kind === 'volcano', under = kind === 'under', rocks = [1, 2, 3].map((i) => K(P.rockGeo(i, T.rock[0], T.rock[1], winter)));
    const lava = volc ? K(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })) : null;
    const trees = winter ? [1, 2, 3].map((i) => ({ crown: K(P.pineGeo(i)), m: vc })) : volc ? [{ crown: K(P2.palmGeo(1)), m: lava }, { crown: K(P2.palmGeo(5)), m: lava }, { crown: K(P2.basaltGeo(2)), m: vc }] : under ? [{ crown: K(P2.stalGeo(1)), m: vc }, { crown: K(P2.stalGeo(4)), m: vc }, { crown: K(P2.mushroomGeo(1)), m: K(new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#1d6f6a', emissiveIntensity: .6 })) }] : [1, 2, 3].map((i) => { const a = P.acaciaGeo(i); K(a.trunk); K(a.crown); return a; });
    const shard = winter ? K(P2.shardGeo(3)) : null;
    const leafM = K(new THREE.MeshLambertMaterial({ vertexColors: true, map: leaf, alphaTest: .45, side: THREE.DoubleSide })); this.sway(leafM, winter ? 0 : .008, 1);
    const grass = K(P.grassGeo()), grassM = this.sway(K(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })), .18, 1), bush = K(T.jungle ? P.bushGeo(2, '#1f4a22', '#5fae44') : P.bushGeo(2));
    const g1 = col(T.grass), g2 = col(T.grassHi || '#e8c36a'), g3 = col(T.grassLo || '#8f7a35');
    this.grassMeshes = [];
    this.chunks.forEach((ch, i) => {
      const s0 = i * CH, L = [[], [], []], RK = [[], [], []], B = [], G = [];
      const nT = winter ? 20 : volc ? Math.round(9 * (T.jungle || 1)) : under ? 20 : 7, xr = under ? [11, 9] : winter ? [12, 60] : volc ? [26, 46] : [14, 62], SH = [];
      if (shard) for (let k = 0; k < 5; k++) { const s = s0 + R() * CH, x = (R() < .5 ? -1 : 1) * (10 + R() * 22); if (!free(s, x)) continue; const o = at(s, x); o.s = .8 + R() * 1.8; SH.push(o); }
      if (under) for (let k = 0; k < 12; k++) { const s = s0 + R() * CH, x = (R() - .5) * 30; if (!free(s, 40)) continue; t.pos(s, x, 0, v); v.y += 18.5 - Math.abs(x) * .3; L[k % 2].push({ x: v.x, y: v.y, z: v.z, ry: R() * 6, rx: Math.PI, s: 1 + R() * .9 }); }
      for (let k = 0; k < nT; k++) { const s = s0 + R() * CH, sd = R() < .5 ? -1 : 1, x = sd * (xr[0] + (winter ? R() * R() : R()) * xr[1]); if (!free(s, x)) continue; const o = at(s, x); o.y -= .15; o.s = winter ? .75 + R() * .7 : .8 + R() * .55; L[k % 3].push(o); }
      for (let k = 0; k < 13; k++) { const s = s0 + R() * CH, sd = R() < .5 ? -1 : 1, big = R() < .22 && !under, x = sd * (big ? 26 + R() * 55 : (volc || under) && R() < .8 ? 8.9 + R() * .9 : 9.4 + R() * 26); if (under && Math.abs(x) > 20) continue; if (!free(s, x)) continue; const o = at(s, x); o.s = big ? 3 + R() * 4 : .25 + R() * R() * 1.4; o.sy = o.s * (.7 + R() * .6); o.y -= o.s * .15; RK[k % 3].push(o); }
      for (const g of t.gaps) if (g.from >= s0 && g.from < s0 + CH) for (let k = 0; k < 26; k++) { const x = (R() - .5) * 90; if (Math.abs(x) < 7.5) continue; const o = at(k % 2 ? g.from - .4 : g.to + .5, x); o.s = .5 + R() * 1.2; o.y -= .3; RK[k % 3].push(o); }
      if (T.grassOn || T.jungle) {
        for (let k = 0; k < (T.jungle ? 34 : 20); k++) { const s = s0 + R() * CH, sd = R() < .5 ? -1 : 1, x = sd * (8.5 + R() * 34); if (!free(s, x)) continue; const o = at(s, x); o.s = .6 + R() * .9; B.push(o); }
        const n = T.grassOn ? 2100 : 0;
        for (let k = 0; k < n; k++) { const s = s0 + R() * CH, sd = R() < .5 ? -1 : 1, u = R(), x = sd * (6 + u * u * 40), nn = noise2(s * .13, x * .13 + 50); if (nn < .32 || !free(s, x) || (Math.abs(x) < 7.4 && nn < .55)) continue; const o = at(s, x); o.s = (.7 + R() * .7) * (Math.abs(x) < 8 ? .62 : 1); o.sy = o.s * (.7 + nn * .7); const c = [0, 0, 0], q = R(); mix(c, q < .25 ? g3 : g1, g2, R() * .8); o.c = c; G.push(o); }
      }
      trees.forEach((tr, k) => { if (tr.trunk) this.inst(ch, tr.trunk, vc, L[k], true); this.inst(ch, tr.crown, tr.m || leafM, L[k], true); });
      if (SH.length) this.inst(ch, shard, vc, SH, true);
      rocks.forEach((g, k) => this.inst(ch, g, vc, RK[k], true)); this.inst(ch, bush, leafM, B, false);
      const gm = this.inst(ch, grass, grassM, G, false); if (gm) { gm.userData.full = G.length; gm.userData.i = i; this.grassMeshes.push(gm); }
    });
    this.rocks = rocks; this.vc = vc; this.setQuality(this.quality);
  }
  setQuality(q) { this.quality = q; for (const m of this.reliefMats) { const n = q === 'fast' ? null : this.groundMap[1]; if (m.normalMap !== n) { m.normalMap = n; m.needsUpdate = true; } } }
  update(dt, s, camPos) {
    this.time += dt; this.wind.value = this.time; for (const f of this.animated) f(this.time); this.far.position.set(camPos.x, camPos.y - 24, camPos.z);
    const c = Math.floor(s / CH); this.chunks.forEach((g, i) => { g.visible = i >= c - (s % CH < 22 ? 1 : 0) && i <= c + (this.T.far < 220 || this.quality === 'fast' ? 3 : 4); });
    // Gras wird mit der Entfernung dünner (die Büschel liegen in zufälliger Reihenfolge)
    const f = s / CH, qf = this.quality === 'fast' ? .4 : 1; for (const g of this.grassMeshes || []) { const d = g.userData.i + .5 - f; g.count = Math.floor(g.userData.full * qf * (d < 1 ? 1 : d < 2 ? .5 : d < 3 ? .2 : .08)); }
  }
  dispose() { for (const d of this.disposables) d.dispose?.(); this.group.traverse((o) => { if (!o.isMesh) return; o.geometry.dispose(); o.material.map?.dispose(); o.material.dispose(); }); this.group.clear(); }
}
