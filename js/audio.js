// Musik und Geräusche werden live erzeugt (Web Audio) – keine fremden Dateien, keine Lizenzen nötig.
let ac, master, musicBus, sfxBus, noiseBuf, windG, windF, slideG, slideF, timer, song = null, step = 0, next = 0;
export const opt = { music: true, sfx: true };
const hz = (n) => 440 * 2 ** ((n - 69) / 12);
export function unlock() {
  if (!ac) {
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ac = new A();
    master = ac.createDynamicsCompressor(); master.connect(ac.destination); musicBus = ac.createGain(); sfxBus = ac.createGain(); musicBus.connect(master); sfxBus.connect(master); apply();
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const loop = (type, f, q) => { const s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true; const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; const g = ac.createGain(); g.gain.value = 0; s.connect(b).connect(g).connect(sfxBus); s.start(); return [g, b]; };
    [windG, windF] = loop('bandpass', 500, .8); [slideG, slideF] = loop('lowpass', 420, .6);
    timer = setInterval(tick, 60);
  }
  if (ac.state !== 'running') ac.resume?.();
}
export function apply() { if (!ac) return; musicBus.gain.setTargetAtTime(opt.music ? .42 : 0, ac.currentTime, .05); sfxBus.gain.setTargetAtTime(opt.sfx ? .9 : 0, ac.currentTime, .03); }
export function suspend(on) { if (!ac) return; on ? ac.suspend?.() : ac.resume?.(); }
function tone(bus, f, t, d, { type = 'sine', g = .2, to, a = .004, pan = 0 } = {}) { const o = ac.createOscillator(), v = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g, t + a); v.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(v); if (pan && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = pan; v.connect(p).connect(bus); } else v.connect(bus); o.start(t); o.stop(t + d + .02); }
function hiss(bus, t, d, { f = 1000, to, q = 1, g = .3, type = 'bandpass' } = {}) { const s = ac.createBufferSource(); s.buffer = noiseBuf; const b = ac.createBiquadFilter(); b.type = type; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + d); b.Q.value = q; const v = ac.createGain(); v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(.0008, t + d); s.connect(b).connect(v).connect(bus); s.start(t, Math.random()); s.stop(t + d + .02); }
// ---- Musik: Holzstab-Muster, Bass und Trommeln
const mallet = (n, t, g = .2, pan = 0) => { tone(musicBus, hz(n), t, .42, { g, pan }); tone(musicBus, hz(n) * 3.98, t, .09, { g: g * .35, pan }); };
const bell = (n, t, g = .13, pan = 0) => { tone(musicBus, hz(n), t, 1.5, { g, pan }); tone(musicBus, hz(n) * 2.76, t, .7, { g: g * .3, pan }); };
const drum = (t, f, g) => tone(musicBus, f, t, .22, { to: f * .45, g });
const SONGS = {
  safari: { bpm: 116, div: 4, len: 128, play(i, t) {
    const bar = i >> 4, k = i & 15, root = [48, 53, 55, 48, 45, 53, 55, 55][bar & 7], ch = [[0, 4, 7, 12], [0, 4, 7, 12], [0, 4, 7, 10], [0, 4, 7, 12], [0, 3, 7, 12], [0, 4, 7, 12], [0, 4, 7, 10], [0, 5, 7, 12]][bar & 7];
    if ([0, 3, 6, 8, 11, 14].includes(k)) mallet(root + 12 + ch[[0, 2, 1, 3, 2, 1][[0, 3, 6, 8, 11, 14].indexOf(k)]], t, .12, -.3);
    const mel = ['7-9-c---9-7-5---', '5-7-9---7-5-4---', '7-9-b-c-b-9-7---', '4---7---c-------', '9-c-e---c-9-7---', '5-7-9-c-9---7---', '7-7-9-b-e-d-b---', 'c-----7---------'][bar & 7]; const c = mel[k]; if (c !== '-') mallet(60 + parseInt(c, 16) , t, .2, .25);
    if (k === 0 || k === 6 || k === 10) tone(musicBus, hz(root - 12), t, .32, { type: 'triangle', g: .3 });
    if (k === 0 || k === 10) drum(t, 110, .5); if (k === 4 || k === 12) drum(t, 220, .3); if ([3, 7, 14].includes(k)) drum(t, 300, .13); hiss(musicBus, t, .05, { f: 6500, g: k % 4 === 2 ? .1 : .045, type: 'highpass' });
  } },
  menu: { bpm: 92, div: 4, len: 128, play(i, t) {
    const bar = i >> 4, k = i & 15, r = [53, 60, 58, 53, 50, 58, 60, 53][bar & 7], m3 = (bar & 7) === 4 ? 3 : 4;
    if (k % 4 === 0) { const c = [0, 7, 12, 7][k / 4]; tone(musicBus, hz(r - 12 + c), t, .7, { type: 'triangle', g: .12 }); } if (k % 4 === 2) mallet(r + [m3, 7, 12, 7][k >> 2], t, .08, .3);
    const mel = ['c-0-5---4-5-7---', '7---4---0-------', '2-3-5---3-2-0---', '0-----------0---', '9-7-5---4-5-9---', 'a---9---7-5-----', '7-9-a---9-7-4---', '5---------------'][bar & 7], c = mel[k]; if (c !== '-') bell(72 + parseInt(c, 16) - (c === 'c' ? 0 : 0), t, .1, -.15);
    if (k % 4 === 0) hiss(musicBus, t, .12, { f: 8200, g: .05, type: 'highpass' }); if (k === 0) drum(t, 90, .22);
  } },
};
// Weitere Welten: gleiche Instrumente, eigene Tonleiter, Tempo und Stimmung
const world = (o) => ({ bpm: o.bpm, div: 4, len: 128, play(i, t) {
  const bar = i >> 4, k = i & 15, root = o.roots[bar & 7], sc = o.scale, n = (d) => root + 12 + sc[((d % sc.length) + sc.length) % sc.length] + 12 * Math.floor(d / sc.length);
  if (o.arp.includes(k)) o.lead(n([0, 2, 4, 2, 5, 4, 2, 1][(k + bar) & 7]), t, o.ag, k % 4 ? .3 : -.3);
  const m = o.mel[bar & 7][k]; if (m !== '-' && m !== undefined) o.sing(n(parseInt(m, 16)) + (o.up || 0), t, .17, .15);
  if (o.bass.includes(k)) tone(musicBus, hz(root - 12), t, o.bl || .34, { type: o.bt || 'triangle', g: .28 });
  if (o.kick.includes(k)) drum(t, 105, .45); if (o.snare?.includes(k)) hiss(musicBus, t, .12, { f: 1900, g: .16 }); if (o.hat) hiss(musicBus, t, .04, { f: 7600, g: k % 4 === 2 ? .09 : .035, type: 'highpass' });
} });
const pluck = (n, t, g, pan) => { tone(musicBus, hz(n), t, .3, { type: 'triangle', g, pan }); tone(musicBus, hz(n) * 2, t, .12, { g: g * .4, pan }); }, horn = (n, t, g, pan) => { tone(musicBus, hz(n), t, .38, { type: 'sawtooth', g: g * .32, a: .03, pan }); tone(musicBus, hz(n), t, .38, { type: 'triangle', g: g * .7, a: .02, pan }); };
Object.assign(SONGS, {
  ice: world({ bpm: 124, roots: [50, 50, 46, 48, 50, 53, 46, 48], scale: [0, 2, 3, 7, 10], arp: [0, 2, 4, 6, 8, 10, 12, 14], ag: .06, lead: bell, sing: bell, up: 12, bass: [0, 6, 8, 14], kick: [0, 8], snare: [4, 12], hat: 1, mel: ['4---3-2---0-----', '2-3-4---5-4-----', '5---4-2---3-----', '3-2-0-----2-----', '4---5-7---5-----', '7-5-4---3-2-----', '4-3-2---0-2-----', '0---------------'] }),
  city: world({ bpm: 108, roots: [48, 57, 53, 55, 52, 57, 50, 55], scale: [0, 2, 4, 7, 9, 11], arp: [2, 6, 10, 14], ag: .11, lead: pluck, sing: mallet, bass: [0, 3, 6, 8, 11, 14], bl: .2, kick: [0, 7, 10], snare: [4, 12], hat: 1, mel: ['0-2-3--4--3-2---', '4--3--2-0-------', '2-3-4--5--4-3---', '5--4--3-2-------', '4-4-5--4--3-2---', '3--2--0-2-------', '0-2-3--4--5-4---', '3---2---0-------'] }),
  volcano: world({ bpm: 132, roots: [45, 45, 46, 45, 48, 46, 43, 45], scale: [0, 1, 4, 5, 7, 8], arp: [0, 3, 6, 8, 11, 14], ag: .1, lead: pluck, sing: horn, bass: [0, 2, 6, 8, 10, 14], bl: .16, bt: 'sawtooth', kick: [0, 4, 6, 8, 12], snare: [3, 11, 15], mel: ['4---3-2-4-------', '5---4-2-0-------', '1-2-4---5-4-----', '4-----2---0-----', '4---5-7-5-4-----', '5-4-2-1-2-------', '0-1-2-4-5-7-----', '4---------------'] }),
  under: world({ bpm: 96, roots: [43, 46, 41, 43, 48, 46, 39, 43], scale: [0, 2, 3, 5, 7, 10], arp: [0, 4, 7, 10], ag: .1, lead: mallet, sing: bell, bass: [0, 8, 11], bl: .5, kick: [0, 10], snare: [12], mel: ['4-------2---3---', '4---5---7-------', '5---4---2-------', '3-2-----0-------', '7-------5---4---', '5---4---3-------', '2---3---4---5---', '4---------------'] }),
});
function tick() { if (!song || !opt.music || ac.state !== 'running') { next = 0; return; } const S = SONGS[song], d = 60 / S.bpm / S.div; if (next < ac.currentTime) next = ac.currentTime + .05; while (next < ac.currentTime + .22) { S.play(step % S.len, next); step++; next += d; } }
export function music(name) { if (song !== name) { song = name; step = 0; } }
/** Dauergeräusche passend zur Fahrt */
export function ride(speed, ground, tunnel, on) { if (!ac) return; const t = ac.currentTime, v = on ? Math.min(speed / 30, 1.2) : 0; windG.gain.setTargetAtTime(v * v * .13 * (ground ? 1 : 1.8), t, .1); windF.frequency.setTargetAtTime(350 + v * 700 - tunnel * 250, t, .1); slideG.gain.setTargetAtTime(ground ? v * .3 : 0, t, .04); slideF.frequency.setTargetAtTime(250 + v * 520 + tunnel * 250, t, .1); }
let coinN = 0, coinT = 0;
const squeak = (t, a, b, d, g = .16) => { tone(sfxBus, a, t, d, { to: b, g, type: 'triangle' }); tone(sfxBus, a * 1.5, t, d, { to: b * 1.5, g: g * .3 }); };
export function sfx(n, a) {
  if (!ac || !opt.sfx || ac.state !== 'running') return; const t = ac.currentTime + .005;
  switch (n) {
    case 'click': tone(sfxBus, 620, t, .07, { to: 900, g: .16 }); break;
    case 'coin': coinN = t - coinT < .55 ? Math.min(coinN + 1, 14) : 0; coinT = t; { const f = hz(84 + [0, 2, 4, 5, 7, 9, 11, 12][coinN % 8] * (coinN < 8 ? 1 : 1)); tone(sfxBus, f, t, .16, { g: .12 }); tone(sfxBus, f * 1.5, t + .045, .22, { g: .1 }); } break;
    case 'item': [72, 76, 79, 84, 88].forEach((m, i) => tone(sfxBus, hz(m), t + i * .055, .35, { g: .14, type: 'triangle' })); squeak(t + .1, 900, 1500, .16, .09); break;
    case 'jump': hiss(sfxBus, t, .22, { f: 500, to: 2400, g: .2 }); squeak(t, 620, 1150, .14); break;
    case 'ramp': hiss(sfxBus, t, .5, { f: 400, to: 3200, g: .28 }); squeak(t + .05, 700, 1700, .3); squeak(t + .36, 1500, 1200, .16, .1); break;
    case 'duck': hiss(sfxBus, t, .16, { f: 1400, to: 400, g: .14 }); break;
    case 'land': { const h = Math.min((a?.hard || 5) / 14, 1); if (h < .25) break; tone(sfxBus, 130, t, .18, { to: 50, g: .5 * h }); hiss(sfxBus, t, .2, { f: 700, to: 200, g: .35 * h, type: 'lowpass' }); if (h > .6) squeak(t + .04, 500, 380, .1, .1); } break;
    case 'edge': hiss(sfxBus, t, .25, { f: 900, to: 300, g: .22 }); break;
    case 'crash': tone(sfxBus, 180, t, .35, { to: 45, g: .7, type: 'triangle' }); hiss(sfxBus, t, .45, { f: 1600, to: 200, g: .5, type: 'lowpass' }); squeak(t + .08, 1300, 420, .4, .2); [0, .18, .36].forEach((q, i) => tone(sfxBus, 900 - i * 160, t + .6 + q, .16, { to: 700 - i * 160, g: .09 })); break;
    case 'fall': tone(sfxBus, 1300, t, 1.1, { to: 180, g: .2, type: 'triangle' }); hiss(sfxBus, t + 1, .5, { f: 900, to: 300, g: .35 }); break;
    case 'shield': hiss(sfxBus, t, .3, { f: 3000, to: 800, g: .3 }); tone(sfxBus, 1400, t, .25, { to: 300, g: .2 }); break;
    case 'checkpoint': [67, 72, 76].forEach((m, i) => tone(sfxBus, hz(m), t + i * .1, .4, { g: .16, type: 'triangle' })); break;
    case 'thud': tone(sfxBus, 90, t, .3, { to: 36, g: .5 }); hiss(sfxBus, t, .25, { f: 600, to: 150, g: .3, type: 'lowpass' }); break;
    case 'elephant': [0, .05].forEach((q) => tone(sfxBus, 210 + q * 900, t, .8, { to: 330, g: .1, type: 'sawtooth', a: .08 })); break;
    case 'win': [60, 64, 67, 72, 67, 72, 76].forEach((m, i) => { tone(sfxBus, hz(m + 12), t + i * .12, .5, { g: .15, type: 'triangle' }); }); [0, .3, .55, .8].forEach((q) => squeak(t + .9 + q, 800, 1500, .14, .13)); break;
    case 'star': tone(sfxBus, hz(84 + (a || 0) * 4), t, .5, { g: .2, type: 'triangle' }); tone(sfxBus, hz(91 + (a || 0) * 4), t + .07, .5, { g: .12 }); break;
  }
}
