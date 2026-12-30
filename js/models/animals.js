// Tiere der Savanne. Blickrichtung +X. Fellmuster entstehen im Shader und sind deshalb gestochen scharf.
import * as THREE from '../three/three.module.js';
import { ball, cap, mesh } from './sdf.js';

function furMat(kind) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  m.customProgramCacheKey = () => 'fell-' + kind;
  if (kind) m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vO;
vec3 hh(vec3 p){return fract(sin(vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6))))*43758.5453);}`)
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + (kind === 'gnu' ? 'float gs=smoothstep(.1,.9,sin(vO.x*20.)); diffuseColor.rgb*=mix(vec3(.3,.24,.22),vec3(.2,.17,.17),gs*smoothstep(1.,1.4,vO.y));' : kind === 'zebra'
        ? `float w=sin(vO.y*5.+vO.z*3.)*.35+sin(vO.x*3.)*.4; float legs=smoothstep(.95,.7,vO.y); float st=sin((mix(vO.x*24.+vO.y*3.,vO.y*34.,legs)+w*2.)); diffuseColor.rgb*=mix(vec3(.05,.05,.06),vec3(1.),smoothstep(-.12,.12,st));`
        : `vec3 gp=vO*2.3,ip=floor(gp),fp=fract(gp); float d1=9.,d2=9.; for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)for(int k=-1;k<=1;k++){vec3 g=vec3(float(i),float(j),float(k));vec3 r=g+hh(ip+g)-fp;float d=dot(r,r);if(d<d1){d2=d1;d1=d;}else if(d<d2)d2=d;} float e=sqrt(d2)-sqrt(d1); diffuseColor.rgb*=mix(vec3(1.),vec3(.62,.33,.16),smoothstep(.05,.14,e)*smoothstep(.55,1.3,vO.y));`));
  };
  return m;
}
let C;
function lib() {
  if (C) return C;
  const G = '#8d8078', D = '#6b5f58', PK = '#b08d82';
  // Elefant: Bauch auf 2 m Höhe – der Pinguin passt sitzend darunter durch
  const eBody = mesh([ball(-.35, 3.25, 0, [1.75, 1.22, 1.12], G), ball(1.1, 3.3, 0, [1.1, 1.15, 1.02], G), ball(2.45, 3.85, 0, [.82, .86, .72], G), ball(2.75, 4.2, 0, [.5, .45, .55], G),
    cap([2.95, 3.65, 0], [3.4, 2.85, 0], .42, .3, G), cap([3.4, 2.85, 0], [3.5, 1.7, 0], .3, .21, G), cap([3.5, 1.7, 0], [3.55, .9, 0], .21, .15, G), cap([3.55, .9, 0], [3.8, .62, 0], .15, .12, PK),
    cap([-2, 3.7, 0], [-2.25, 2.4, 0], .1, .05, D), ball(-2.27, 2.25, 0, .11, '#3c332f')], { blend: .45, cell: .16, displace: (x, y, z) => Math.sin(y * 17 + x * 3) * .006 });
  const leg = (h, r, c, c2, cell) => mesh([cap([0, 0, 0], [0, -h + r, 0], r * 1.25, r, c), ball(0, -h + r * .5, 0, [r * 1.12, r * .55, r * 1.12], c2)], { blend: .12, cell });
  const eLeg = leg(2.55, .37, G, D, .15);
  const ear = mesh([ball(0, -.35, 0, [.75, .85, .15], G), ball(-.2, -.8, 0, [.42, .45, .13], PK)], { blend: .2, cell: .1 });
  const tusk = mesh([cap([0, 0, 0], [.55, -.35, 0], .09, .065, '#f6efd9'), cap([.55, -.35, 0], [.95, -.25, 0], .065, .025, '#f6efd9')], { blend: .05, cell: .045 });
  // Zebra
  const W = '#f3ede2', K = '#22201f';
  const zBody = mesh([ball(-.25, 1.28, 0, [.72, .37, .33], W), ball(.32, 1.3, 0, [.42, .36, .3], W), ball(-.62, 1.33, 0, [.36, .36, .32], W), cap([.55, 1.42, 0], [.98, 1.98, 0], .24, .15, W), cap([.98, 2, 0], [1.38, 1.78, 0], .16, .1, W), ball(1.43, 1.74, 0, [.12, .1, .1], K),
    cap([.9, 2.12, .09], [.88, 2.3, .12], .05, .03, W), cap([.9, 2.12, -.09], [.88, 2.3, -.12], .05, .03, W), cap([-.95, 1.42, 0], [-1.1, .95, 0], .05, .04, W), ball(-1.11, .84, 0, [.06, .13, .06], K),
    cap([.42, 1.74, 0], [.92, 2.24, 0], .05, .05, K, { blend: .04 })], { blend: .16, cell: .058 });
  const zLeg = mesh([cap([0, 0, 0], [0, -.5, 0], .14, .075, W), cap([0, -.5, 0], [0, -.95, 0], .075, .06, W), ball(0, -1.02, 0, [.085, .07, .085], K)], { blend: .06, cell: .045 });
  // Giraffe mit quer über die Bahn gestrecktem Hals
  const Y = '#f2d9a4';
  const gBody = mesh([ball(-.3, 3, 0, [1.05, .68, .58], Y), ball(.45, 3.2, 0, [.72, .74, .54], Y), cap([.75, 3.5, 0], [2.6, 3.0, 0], .42, .32, Y), cap([2.6, 3.0, 0], [4.4, 1.62, 0], .32, .25, Y), cap([4.4, 1.62, 0], [9.6, 1.36, 0], .25, .2, Y), ball(10, 1.4, 0, [.36, .27, .24], Y), cap([10.1, 1.36, 0], [10.6, 1.26, 0], .2, .15, '#d9b98a'), ball(10.72, 1.25, 0, [.12, .12, .14], '#7b5a42'),
    cap([9.85, 1.6, .1], [9.75, 1.87, .12], .045, .04, '#6b4a33'), ball(9.75, 1.9, .12, .065, K), cap([9.85, 1.6, -.1], [9.75, 1.87, -.12], .045, .04, '#6b4a33'), ball(9.75, 1.9, -.12, .065, K),
    cap([9.75, 1.5, .18], [9.55, 1.57, .42], .07, .04, Y), cap([9.75, 1.5, -.18], [9.55, 1.57, -.42], .07, .04, Y), cap([1.2, 3.86, 0], [4.4, 1.88, 0], .06, .05, '#8b5a32', { blend: .06 }), cap([4.4, 1.88, 0], [9.5, 1.6, 0], .05, .04, '#8b5a32', { blend: .06 }), cap([-1.25, 3.1, 0], [-1.45, 2, 0], .06, .05, Y), ball(-1.46, 1.85, 0, [.09, .2, .09], K)], { blend: .2, cell: .115 });
  const gLeg = mesh([cap([0, 0, 0], [0, -1.35, 0], .26, .13, Y), cap([0, -1.35, 0], [0, -2.6, 0], .13, .1, Y), ball(0, -2.7, 0, [.15, .12, .15], '#4a3627')], { blend: .1, cell: .075 });
  // Erdmännchen am Streckenrand
  const B = '#c89a62';
  const meer = mesh([ball(0, .3, 0, [.15, .28, .14], B), ball(0, .68, .0, [.13, .12, .12], B), cap([.08, .67, 0], [.2, .64, 0], .06, .035, '#7d5a3a'), ball(.24, .645, 0, .03, K), ball(.1, .71, .075, [.045, .04, .035], K), ball(.1, .71, -.075, [.045, .04, .035], K), cap([.08, .45, .1], [.17, .3, .08], .04, .035, B), cap([.08, .45, -.1], [.17, .3, -.08], .04, .035, B), cap([0, .1, .09], [.12, .03, .1], .06, .05, B), cap([0, .1, -.09], [.12, .03, -.1], .06, .05, B), cap([-.1, .08, 0], [-.45, .04, .05], .045, .02, '#7d5a3a')], { blend: .06, cell: .048 });
  C = { eBody, eLeg, ear, tusk, zBody, zLeg, gBody, gLeg, meer, plain: furMat(), zebra: furMat('zebra'), gnu: furMat('gnu'), giraffe: furMat('giraffe'),
    eyeG: new THREE.SphereGeometry(1, 10, 8), eyeM: new THREE.MeshStandardMaterial({ color: '#181010', roughness: .1 }) };
  return C;
}
export const disposeAnimalsNever = true; // Tiere bleiben im Speicher, sie werden in mehreren Leveln gebraucht

function rig(body, legG, mat, legs) {
  // root wird von außen auf die Strecke gesetzt, g darin animiert – nie beides am selben Objekt (sonst kippt das Tier um)
  const root = new THREE.Group(), g = new THREE.Group(); root.add(g); const add = (geo, p) => { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; p.add(m); return m; };
  add(body, g);
  const L = legs.map(([x, y, z]) => { const m = add(legG, g); m.position.set(x, y, z); return m; });
  return { root, g, L, add };
}
const eye = (g, x, y, z, r) => { const l = lib(); for (const s of [-1, 1]) { const e = new THREE.Mesh(l.eyeG, l.eyeM); e.scale.setScalar(r); e.position.set(x, y, z * s); g.add(e); } };

export function elephant(scale = 1) {
  const l = lib(), r = rig(l.eBody, l.eLeg, l.plain, [[-1.45, 2.55, .5], [-1.45, 2.55, -.5], [1.45, 2.55, .5], [1.45, 2.55, -.5]]);
  const ears = [-1, 1].map((s) => { const p = new THREE.Group(); p.position.set(2.15, 4.25, s * .62); r.g.add(p); const e = r.add(l.ear, p); e.position.set(-.45, 0, 0); return { p, s }; });
  for (const s of [-1, 1]) { const t = new THREE.Mesh(l.tusk, l.eyeWhite || (l.eyeWhite = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .35 }))); t.position.set(2.9, 3.2, s * .36); t.castShadow = true; r.g.add(t); }
  eye(r.g, 2.95, 3.95, .6, .085); r.g.scale.setScalar(scale);
  return { g: r.root, update(t, moving) { const w = moving ? 1 : 0; r.L.forEach((m, i) => { m.rotation.z = Math.sin(t * 2.6 + (i === 0 || i === 3 ? 0 : 3.1)) * .1 * w; }); for (const { p, s } of ears) p.rotation.y = s * (.45 + Math.sin(t * 2.1) * .3); r.g.position.y = Math.abs(Math.sin(t * 2.6)) * .04 * w; } };
}
export const gnu = () => { const l = lib(), z = zebra(l.gnu), H = new THREE.MeshLambertMaterial({ color: '#2a2422' }); for (const s of [-1, 1]) { const h = new THREE.Mesh(new THREE.TorusGeometry(.2, .035, 6, 10, 2.6), H); h.position.set(1, 2.2, s * .2); h.rotation.set(0, Math.PI / 2, s * .3); z.g.children[0].add(h); } return z; };
export function zebra(mat) {
  const l = lib(), r = rig(l.zBody, l.zLeg, mat || l.zebra, [[-.68, 1.1, .17], [-.68, 1.1, -.17], [.42, 1.1, .16], [.42, 1.1, -.16]]); eye(r.g, 1.12, 1.97, .125, .035);
  return { g: r.root, update(t, moving) { const w = moving ? 1 : 0; r.L.forEach((m, i) => { m.rotation.z = Math.sin(t * 11 + [0, .6, 3.1, 3.7][i]) * .6 * w; }); r.g.position.y = Math.abs(Math.sin(t * 11)) * .13 * w; r.g.rotation.z = Math.sin(t * 11 + 1) * .05 * w; } };
}
export function giraffe() {
  const l = lib(), r = rig(l.gBody, l.gLeg, l.giraffe, [[-.85, 2.8, .3], [-.85, 2.8, -.3], [.7, 2.85, .28], [.7, 2.85, -.28]]); eye(r.g, 10.12, 1.48, .22, .055);
  return { g: r.root, update(t) { r.g.rotation.x = Math.sin(t * 1.1) * .004; } };
}
export function meerkat() { const l = lib(), m = new THREE.Mesh(l.meer, l.plain); m.castShadow = true; return m; }
