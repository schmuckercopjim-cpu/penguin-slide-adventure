// Baut eine komplette Welt aus Streckendaten + Thema: Gelände, Himmel, Licht, Bewuchs, Tunnel.
// Alles ist in 80-m-Abschnitte geteilt; nur die Abschnitte vor der Kamera werden gezeichnet.
import * as THREE from '../three/three.module.js';
import { EDGE } from './track.js';
import { rng, noise2, noise3, fbm2, clamp, lerp, smooth } from '../util.js';
import { col } from '../models/sdf.js';
import * as P from '../models/props.js';

export const THEMES = {
  safari: { sky: ['#3a74b8', '#ffc98c', '#ff7a35'], fog: '#f2b27c', sun: '#ffcf92', sunC: '#ff9c45', sunI: 3.4, sunDir: [.42, .42, -1], skySun: [.24, .155, -1], hemi: ['#ffd9b0', '#a87a4e', 2.35], near: 45, far: 330, exposure: 1.02, music: 'safari',
    path: '#cda377', path2: '#a97e55', bank: '#bd9355', grass: '#c79a45', grass2: '#a97a32', cliff: ['#9a6347', '#c99a70', '#74483a'] },
  winter: { sky: ['#2d74c9', '#bfe2ff', '#ffe9d2'], fog: '#cfe5fa', sun: '#fff0d8', sunI: 3, sunDir: [.6, .6, -.5], hemi: ['#dcecff', '#b4c8e6', 2.3], near: 50, far: 340, exposure: .95, music: 'menu',
    path: '#d5e8fb', path2: '#b9d6f2', bank: '#f2f8ff', grass: '#f6faff', grass2: '#dfecfa', cliff: ['#7f9cc0', '#cfe3f7', '#5a7aa5'] },
};
const CH = 80;
const mix = (o, a, b, t) => { for (let i = 0; i < 3; i++) o[i] = a[i] + (b[i] - a[i]) * t; };

export class Env {
  constructor(track, def, quality) {
    this.track = track; this.def = def; this.T = THEMES[def.theme]; this.quality = quality;
    this.group = new THREE.Group(); this.chunks = []; this.disposables = []; this.wind = { value: 0 }; this.time = 0;
    for (let i = 0; i < Math.ceil(def.length / CH); i++) { const g = new THREE.Group(); this.group.add(g); this.chunks.push(g); }
  }
  keep(o) { this.disposables.push(o); return o; }
  chunk(s) { return this.chunks[clamp(Math.floor(s / CH), 0, this.chunks.length - 1)]; }
  *build() {
    this.sky(); yield .1;
    for (const _ of this.terrain()) yield .3;
    for (const t of this.track.tunnels) this.tunnel(t); yield .5;
    this.vegetation(); yield .7;
    for (const g of this.track.gaps) this.gorge(g);
    this.gates(); yield .75;
  }
  sky() {
    const T = this.T, sd = new THREE.Vector3(...T.sunDir).normalize(); this.sunDir = sd;
    const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: new THREE.Color(T.sky[0]) }, b: { value: new THREE.Color(T.sky[1]) }, c: { value: new THREE.Color(T.sky[2]) }, f: { value: new THREE.Color(T.fog) }, sd: { value: T.skySun ? new THREE.Vector3(...T.skySun).normalize() : sd }, sc: { value: new THREE.Color(T.sunC || T.sun) }, t: this.wind },
      vertexShader: 'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position=p.xyww; }',
      fragmentShader: `varying vec3 d; uniform vec3 a,b,c,f,sd,sc; uniform float t;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float n(vec2 p){vec2 i=floor(p),q=fract(p);q=q*q*(3.-2.*q);return mix(mix(h(i),h(i+vec2(1,0)),q.x),mix(h(i+vec2(0,1)),h(i+1.),q.x),q.y);}
float fb(vec2 p){return n(p)*.5+n(p*2.1+3.)*.27+n(p*4.3+7.)*.15+n(p*8.7)*.08;}
void main(){ vec3 v=normalize(d); float y=max(v.y,0.), s=max(dot(v,sd),0.);
 vec3 k=mix(b,a,smoothstep(.03,.5,y)); k=mix(k,c,pow(s,5.)*(1.-smoothstep(.0,.6,y))*.85); k=mix(f,k,smoothstep(-.01,.16,v.y));
 k+=sc*(smoothstep(.9966,.9974,s)*1.15+pow(s,220.)*.55+pow(s,14.)*.34);
 if(v.y>.015){ vec2 q=v.xz/(v.y+.14)*1.25+t*.006; float e=fb(q*vec2(1.,1.9)); float cl=smoothstep(.5,.74,e)*smoothstep(.015,.14,v.y)*.85; float lit=smoothstep(.5,.85,e-fb(q*vec2(1.,1.9)+sd.xz*.14)*.5+.22); k=mix(k,mix(mix(k,b,.5)*.86,vec3(1.,.95,.88)+sc*.25,lit),cl); }
 gl_FragColor=vec4(k,1.); 
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
    this.skyMesh = new THREE.Mesh(this.keep(new THREE.SphereGeometry(10, 64, 40)), this.keep(m)); this.skyLive = m; this.skyMesh.frustumCulled = false; this.skyMesh.renderOrder = 10; this.group.add(this.skyMesh);
    // Ferne Berge als echte Körper rund um den Horizont
    this.far = new THREE.Group(); this.group.add(this.far);
    const winter = this.def.theme === 'winter', R = rng(77), fog = col(T.fog), base = col(winter ? '#3f65a0' : '#9a6a6a'), top = col(winter ? '#ffffff' : '#c08a72'), pos = [], clr = [], idx = [], N = 220, rows = 9;
    for (let ring = 0; ring < 2; ring++) {
      const o = pos.length / 3, rad = ring ? 520 : 390;
      for (let j = 0; j < rows; j++) for (let i = 0; i <= N; i++) {
        const a = i / N * 6.28318, f = j / (rows - 1), ca = Math.cos(a), sa = Math.sin(a);
        const ridge = (q) => { const v = noise2(ca * q + 9 + ring * 40, sa * q + 9); return 1 - Math.abs(v * 2 - 1); };
        let h = (winter ? 60 : 16) + (winter ? 120 : 34) * Math.pow(ridge(3.1) * .6 + ridge(7) * .28 + ridge(17) * .12, 2.2); if (ring) h *= winter ? 1.55 : 1.9;
        if (!winter && ring) { const q = Math.abs(((a - 4.05 + 9.42) % 6.283) - 3.1415); h = Math.max(h, 165 * Math.pow(clamp(1 - q / .62, 0, 1), 1.35) * (q < .085 ? .93 : 1)); }   // schneebedeckter Vulkankegel am Horizont
        const y = h * f - 20, r = rad - (1 - f) * -10 + (1 - f) * -70 + noise3(ca * 14, f * 5, sa * 14) * 16; pos.push(ca * r, y, sa * r);
        const c = [0, 0, 0]; mix(c, base, top, clamp(f * .9 + noise3(ca * 30, f * 9, sa * 30) * (winter ? 1.5 : .4) - (winter ? .75 : .3), 0, 1)); if (!winter && y > 98 + noise2(ca * 60, sa * 60) * 26) mix(c, c, [1, .96, .95], .9);
        mix(c, c, fog, (ring ? .62 : .5) * (winter ? .6 : 1) + (1 - f) * (winter ? .6 : .38)); clr.push(...c);
      }
      for (let j = 0; j < rows - 1; j++) for (let i = 0; i < N; i++) { const a = o + j * (N + 1) + i, b = a + N + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
    }
    const g = this.keep(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(clr, 3)); g.setIndex(idx); g.computeVertexNormals();
    const fm = this.keep(new THREE.MeshLambertMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide })); const M = new THREE.Mesh(g, fm); M.frustumCulled = false; M.renderOrder = 9; this.far.add(M);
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
    const t = this.track, T = this.T, winter = this.def.theme === 'winter';
    const half = [0, 1.4, 2.8, 4.2, 5.4, 6.3, 7.2, 7.9, EDGE, 9.6, 11, 13, 15.5, 19, 23, 28, 35, 44, 56, 72, 94, 125], X = [...half.slice(1).map((v) => -v).reverse(), ...half];
    const [map, nm] = P.groundTex(winter ? 'snow' : 'sand'); this.keep(map); this.keep(nm);
    const mat = this.keep(new THREE.MeshLambertMaterial({ vertexColors: true, map, normalMap: nm, normalScale: new THREE.Vector2(.7, .7) }));
    this.groundMap = [map, nm]; this.reliefMats = [mat];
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
        const tb = t.tube(s) * 7; if (tb > .01 && r <= EDGE) { mix(q2, c.cl[2], c.cl[0], n1); mix(q, q, q2, tb * .85); }
        if (w !== undefined && w < .99) { const k = noise2(h * .9 + noise2(x * .2, s) * 2, x * .05), y = c.cl[k > .55 ? 1 : k > .3 ? 0 : 2]; mix(q, q, y, .95); const o = .45 + .55 * w; for (let i = 0; i < 3; i++) q[i] *= o; }
        clr.push(...q); uv.push(v.x * .16 + (w !== undefined ? h * .1 : 0), v.z * .16 + (w !== undefined ? h * .16 : 0));
      }
      const W = X.length; for (let i = 0; i < S.length - 1; i++) for (let j = 0; j < W - 1; j++) { const o = i * W + j; idx.push(o, o + 1, o + W, o + 1, o + W + 1, o + W); }
      const g = this.keep(new THREE.BufferGeometry()); for (const [k, ar, n] of [['position', pos, 3], ['normal', nor, 3], ['color', clr, 3], ['uv', uv, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(ar, n)); g.setIndex(idx);
      const m = new THREE.Mesh(g, mat); m.receiveShadow = true; this.chunks[ci].add(m); if (ci % 4 === 3) yield;
    }
  }
  /** Röhre: Decke innen, Felshügel außen, Portale, leuchtende Kristalle */
  tunnel(tn) {
    const t = this.track, R = tn.r, a0 = EDGE / R, rockA = col(this.T.cliff[2]).map((v) => v * .72), rockB = col(this.T.cliff[0]), v = {}, M = 20;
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
      const roof = build(S, (q, u) => { const ang = a0 - .02 + (6.2832 - 2 * a0 + .04) * u, n = noise3(Math.cos(ang) * 3, q * .35, Math.sin(ang) * 3), rib = Math.abs((q / 2.5) % 2 - 1); return [ringPt(q, ang, R + (n * .9 + rib * .25) * smooth(Math.min(u, 1 - u) * 6)), .15 + n * .5 + rib * .3]; }, true); this.chunk(s).add(roof);
      const hill = build(S, (q, u) => { const ang = a0 - .5 + (6.2832 - 2 * a0 + 1) * u, end = Math.min(q - tn.from, tn.to - q), n = noise3(Math.cos(ang) * 2, q * .12, Math.sin(ang) * 2) * 4 + noise3(Math.cos(ang) * 6, q * .5, Math.sin(ang) * 6) * 1.6; return [ringPt(q, ang, R + 1.1 + (n + 1.5) * smooth(end / 8 + .16)), .35 + n * .1]; }, false); this.chunk(s).add(hill);
    }
    for (const [s, f] of [[tn.from, 1], [tn.to, 0]]) {   // Portalring
      const m = build([0, 1, 2, 3], (q, u) => { const ang = a0 - .5 + (6.2832 - 2 * a0 + 1) * u, r = R + q * .8, n = noise3(Math.cos(ang) * 5, q, Math.sin(ang) * 5); return [ringPt(s + (f ? -1 : 1) * ([0, .7, .5, -1][q] + n * .6), ang, r + n * .5 * (q ? 1 : 0)), .5 + n * .5]; }, !f); this.chunk(s - (f ? 0 : 1)).add(m);
    }
    const cg = this.keep(new THREE.OctahedronGeometry(.32, 0)), RR = rng(4), cols = ['#5fe3ff', '#ffb84d', '#b78bff'];
    for (let s = tn.from + 5; s < tn.to; s += 11) for (const sd of [-1, 1]) for (let k = 0; k < 3; k++) {
      const ang = sd * (1.62 + RR() * .12 + k * .07), m = new THREE.Mesh(cg, this.crys?.[k] || ((this.crys ||= cols.map((c) => this.keep(new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: .55, roughness: .1, flatShading: true })))) && this.crys[k])); const p = ringPt(s + k * .45, ang, R + .3); m.position.set(...p); m.scale.set(.8 + RR() * .5, 2.4 + RR() * 2, .8 + RR() * .5); m.quaternion.setFromAxisAngle(new THREE.Vector3(0, 1, 0), -t.theta(s)); m.rotateZ(ang + (RR() - .5) * .9); m.rotateX((RR() - .5) * .9); this.chunk(s).add(m);
    }
  }
  gorge(g) {   // Fluss am Schluchtgrund
    const t = this.track, s = (g.from + g.to) / 2, v = {}; t.pos(s, 0, 0, v);
    const m = new THREE.Mesh(this.keep(new THREE.PlaneGeometry(250, g.to - g.from, 60, 4)), this.keep(new THREE.MeshStandardMaterial({ color: '#2b8f9c', roughness: .12, metalness: .1, envMapIntensity: 1.4 }))); m.rotation.set(-Math.PI / 2, 0, 0); const h = new THREE.Group(); h.add(m); h.position.set(v.x, v.y - 12.6, v.z); h.rotation.y = -t.theta(s); this.chunk(s).add(h);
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
    const t = this.track, D = this.def, winter = D.theme === 'winter', R = rng(D.theme === 'safari' ? 21 : 8), v = {}, T = this.T, K = (g) => this.keep(g);
    const vc = K(new THREE.MeshLambertMaterial({ vertexColors: true })), leaf = K(P.leafTex());
    const at = (s, x) => { t.pos(s, x, t.surface(s, x), v); return { x: v.x, y: v.y, z: v.z, ry: R() * 6.283, s: 1 }; };
    const free = (s, x) => { for (const g of t.gaps) if (s > g.from - 2 && s < g.to + 2) return false; for (const q of t.tunnels) if (s > q.from - 6 && s < q.to + 6 && Math.abs(x) < 26) return false; return true; };
    const rocks = [1, 2, 3].map((i) => K(P.rockGeo(i, winter ? '#5f7391' : '#8a5a41', winter ? '#a9bfd8' : '#cf9a6c', winter)));
    const trees = winter ? [1, 2, 3].map((i) => ({ crown: K(P.pineGeo(i)) })) : [1, 2, 3].map((i) => { const a = P.acaciaGeo(i); K(a.trunk); K(a.crown); return a; });
    const leafM = K(new THREE.MeshLambertMaterial({ vertexColors: true, map: leaf, alphaTest: .45, side: THREE.DoubleSide })); this.sway(leafM, winter ? 0 : .008, 1);
    const grass = K(P.grassGeo()), grassM = this.sway(K(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })), .18, 1), bush = K(P.bushGeo(2));
    const g1 = col(T.grass), g2 = col('#e8c36a'), g3 = col('#8f7a35');
    this.grassMeshes = [];
    this.chunks.forEach((ch, i) => {
      const s0 = i * CH, L = [[], [], []], RK = [[], [], []], B = [], G = [];
      const nT = winter ? 22 : 7;
      for (let k = 0; k < nT; k++) { const s = s0 + R() * CH, sd = R() < .5 ? -1 : 1, x = sd * (winter ? 12 + R() * R() * 60 : 14 + R() * 62); if (!free(s, x)) continue; const o = at(s, x); o.y -= .15; o.s = winter ? .75 + R() * .7 : .8 + R() * .55; L[k % 3].push(o); }
      for (let k = 0; k < 13; k++) { const s = s0 + R() * CH, sd = R() < .5 ? -1 : 1, big = R() < .22, x = sd * (big ? 24 + R() * 55 : 9.4 + R() * 26); if (!free(s, x)) continue; const o = at(s, x); o.s = big ? 3 + R() * 4 : .25 + R() * R() * 1.4; o.sy = o.s * (.7 + R() * .6); o.y -= o.s * .15; RK[k % 3].push(o); }
      for (const g of t.gaps) if (g.from >= s0 && g.from < s0 + CH) for (let k = 0; k < 26; k++) { const x = (R() - .5) * 90; if (Math.abs(x) < 7.5) continue; const o = at(k % 2 ? g.from - .4 : g.to + .5, x); o.s = .5 + R() * 1.2; o.y -= .3; RK[k % 3].push(o); }
      if (!winter) {
        for (let k = 0; k < 20; k++) { const s = s0 + R() * CH, sd = R() < .5 ? -1 : 1, x = sd * (8.5 + R() * 34); if (!free(s, x)) continue; const o = at(s, x); o.s = .6 + R() * .9; B.push(o); }
        const n = 2100;
        for (let k = 0; k < n; k++) { const s = s0 + R() * CH, sd = R() < .5 ? -1 : 1, u = R(), x = sd * (6 + u * u * 40), nn = noise2(s * .13, x * .13 + 50); if (nn < .32 || !free(s, x) || (Math.abs(x) < 7.4 && nn < .55)) continue; const o = at(s, x); o.s = (.7 + R() * .7) * (Math.abs(x) < 8 ? .62 : 1); o.sy = o.s * (.7 + nn * .7); const c = [0, 0, 0], q = R(); mix(c, q < .25 ? g3 : g1, g2, R() * .8); o.c = c; G.push(o); }
      }
      trees.forEach((tr, k) => { if (tr.trunk) this.inst(ch, tr.trunk, vc, L[k], true); this.inst(ch, tr.crown, winter ? vc : leafM, L[k], true); });
      rocks.forEach((g, k) => this.inst(ch, g, vc, RK[k], true)); this.inst(ch, bush, leafM, B, false);
      const gm = this.inst(ch, grass, grassM, G, false); if (gm) { gm.userData.full = G.length; gm.userData.i = i; this.grassMeshes.push(gm); }
    });
    this.rocks = rocks; this.vc = vc; this.setQuality(this.quality);
  }
  setQuality(q) { this.quality = q; for (const m of this.reliefMats) { const n = q === 'fast' ? null : this.groundMap[1]; if (m.normalMap !== n) { m.normalMap = n; m.needsUpdate = true; } } }
  update(dt, s, camPos) {
    this.time += dt; this.wind.value = this.time; this.far.position.set(camPos.x, camPos.y - 24, camPos.z);
    const c = Math.floor(s / CH); this.chunks.forEach((g, i) => { g.visible = i >= c - (s % CH < 22 ? 1 : 0) && i <= c + (this.quality === 'fast' ? 3 : 4); });
    // Gras wird mit der Entfernung dünner (die Büschel liegen in zufälliger Reihenfolge)
    const f = s / CH, qf = this.quality === 'fast' ? .4 : 1; for (const g of this.grassMeshes || []) { const d = g.userData.i + .5 - f; g.count = Math.floor(g.userData.full * qf * (d < 1 ? 1 : d < 2 ? .5 : d < 3 ? .2 : .08)); }
  }
  dispose() { for (const d of this.disposables) d.dispose?.(); this.group.traverse((o) => { if (o.isMesh && !this.disposables.includes(o.geometry)) o.geometry.dispose(); }); this.group.clear(); }
}
