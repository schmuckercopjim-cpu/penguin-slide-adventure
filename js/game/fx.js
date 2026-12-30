// Partikel (Staub, Funken, Schnee, Pollen) in einem einzigen Zeichenaufruf.
import * as THREE from '../three/three.module.js';
export class Particles {
  constructor(max = 420) {
    this.max = max; this.i = 0; this.p = []; const g = this.geo = new THREE.BufferGeometry();
    this.pos = new Float32Array(max * 3); this.clr = new Float32Array(max * 4); this.siz = new Float32Array(max);
    for (let i = 0; i < max; i++) this.p.push({ life: 0 });
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('aC', new THREE.BufferAttribute(this.clr, 4)); g.setAttribute('aS', new THREE.BufferAttribute(this.siz, 1));
    this.mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { h: { value: 700 } },
      vertexShader: 'attribute vec4 aC; attribute float aS; uniform float h; varying vec4 c; void main(){ c=aC; vec4 m=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*m; gl_PointSize=min(aS*h/max(-m.z,.1),h*.16); }',
      fragmentShader: 'varying vec4 c; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=smoothstep(1.,.15,d)*c.a; if(a<.01) discard; gl_FragColor=vec4(c.rgb,a); \n#include <colorspace_fragment>\n}' });
    this.mesh = new THREE.Points(g, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 5;
  }
  add(x, y, z, vx, vy, vz, life, s0, s1, r, g, b, a = 1, grav = 0, drag = 1) { Object.assign(this.p[this.i = (this.i + 1) % this.max], { x, y, z, vx, vy, vz, life, max: life, s0, s1, r, g, b, a, grav, drag }); }
  burst(v, n, speed, color, o = {}) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, u = Math.random() * 2 - 1, q = Math.sqrt(1 - u * u), k = speed * (.4 + Math.random() * .6); this.add(v.x, v.y + (o.up || 0), v.z, Math.cos(a) * q * k + (o.vx || 0), Math.abs(u) * k * (o.rise || 1), Math.sin(a) * q * k + (o.vz || 0), (o.life || .6) * (.6 + Math.random() * .6), o.s0 || .18, o.s1 || .02, ...color, o.a || 1, o.grav ?? 9, o.drag ?? 1.5); } }
  update(dt) {
    for (let i = 0; i < this.max; i++) {
      const p = this.p[i]; if (p.life <= 0) { this.siz[i] = 0; this.clr[i * 4 + 3] = 0; continue; }
      p.life -= dt; const k = Math.exp(-p.drag * dt); p.vx *= k; p.vz *= k; p.vy = p.vy * k - p.grav * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      const t = 1 - Math.max(p.life, 0) / p.max; this.pos.set([p.x, p.y, p.z], i * 3); this.siz[i] = p.s0 + (p.s1 - p.s0) * t; this.clr.set([p.r, p.g, p.b, p.a * (1 - t) * Math.min(1, t * 8 + .3)], i * 4);
    }
    for (const k of ['position', 'aC', 'aS']) this.geo.attributes[k].needsUpdate = true;
  }
}
