// Touch-Steuerung: Finger ziehen = lenken (1:1, je weiter desto stärker), Wisch nach oben = springen, nach unten = ducken.
// Alternativ große Steuerflächen. Tastatur und Maus gehen am Computer auch.
export class Input {
  constructor(el, get) {
    this.el = el; this.get = get; this.mode = 'swipe'; this.sens = 1; this.keys = {}; this.t = new Map(); this.enabled = false;
    const o = { passive: false };
    el.addEventListener('pointerdown', (e) => this.down(e), o); el.addEventListener('pointermove', (e) => this.move(e), o);
    for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(k, (e) => this.t.delete(e.pointerId));
    // Browsergesten unterdrücken: Scrollen, Zoomen, Lupe, Kontextmenü
    el.addEventListener('touchstart', (e) => e.preventDefault(), o); el.addEventListener('touchmove', (e) => e.preventDefault(), o);
    for (const k of ['gesturestart', 'gesturechange', 'dblclick', 'contextmenu']) document.addEventListener(k, (e) => e.preventDefault(), o);
    addEventListener('keydown', (e) => { if (e.repeat) return; this.keys[e.code] = 1; if (!this.enabled) return; if (['ArrowUp', 'KeyW', 'Space'].includes(e.code)) { this.get()?.jump(); e.preventDefault(); } if (['ArrowDown', 'KeyS'].includes(e.code)) { this.get()?.crouch(); e.preventDefault(); } });
    addEventListener('keyup', (e) => { delete this.keys[e.code]; }); addEventListener('blur', () => { this.keys = {}; this.t.clear(); });
  }
  bindPads(root) {
    this.pad = 0; const hold = (b, on, off) => { b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.classList.add('on'); on(); }); for (const k of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(k, () => { b.classList.remove('on'); off?.(); }); b.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false }); };
    const q = (s) => root.querySelector(s); hold(q('.pl'), () => { this.pad = -1; }, () => { if (this.pad < 0) this.pad = 0; }); hold(q('.pr'), () => { this.pad = 1; }, () => { if (this.pad > 0) this.pad = 0; });
    hold(q('.pj'), () => this.get()?.jump()); hold(q('.pd'), () => this.get()?.crouch());
  }
  down(e) { if (!this.enabled) return; e.preventDefault(); try { this.el.setPointerCapture(e.pointerId); } catch { /* egal */ } this.t.set(e.pointerId, { x: e.clientX, y: e.clientY, ay: e.clientY, ax: e.clientX, at: e.timeStamp, used: 0 }); }
  move(e) {
    const p = this.t.get(e.pointerId), sim = this.get(); if (!p || !sim || !this.enabled) return; e.preventDefault();
    const list = e.getCoalescedEvents?.() || []; for (const q of list.length ? list : [e]) {
      const dx = q.clientX - p.x, dy = q.clientY - p.y; p.x = q.clientX; p.y = q.clientY;
      if (this.mode === 'swipe') sim.moveBy(dx / Math.min(innerWidth, innerHeight * 1.34) * 21 * this.sens);
      // Wischer nach oben/unten: mindestens 5 % der Bildhöhe in 0,22 s, deutlich senkrecht
      if (q.timeStamp - p.at > 220 || Math.sign(dy) === -Math.sign(q.clientY - p.ay)) { p.ax = q.clientX; p.ay = q.clientY; p.at = q.timeStamp; if (p.used && Math.abs(dy) < 2) p.used = 0; }
      const vy = q.clientY - p.ay, vx = q.clientX - p.ax, d = Math.sign(vy); if (d && p.used === -d) p.used = 0;
      if (!p.used && Math.abs(vy) > innerHeight * .05 && Math.abs(vy) > Math.abs(vx) * 1.2) { p.used = d; d < 0 ? sim.jump() : sim.crouch(); }
    }
  }
  update() { const s = this.get(); if (!s) return; const k = this.keys; let v = (k.ArrowRight || k.KeyD ? 1 : 0) - (k.ArrowLeft || k.KeyA ? 1 : 0); if (!v && this.mode === 'pads') v = this.pad || 0; s.steer = this.enabled ? v : 0; }
}
