// Ablauf: Laden → Hauptmenü → Welt/Level wählen → Fahrt → Ergebnis. Menüs sind HTML über der 3D-Ansicht.
import { VERSION, WORLDS, ALL_LEVELS, ACHIEVEMENTS, DIFFS } from './config.js';
import { LEVELS, MENU_LEVEL } from './levels/index.js';
import { Stage } from './game/stage.js';
import { Input } from './game/input.js';
import * as au from './audio.js';
import { save, store, record, achieve, reset, starsOf, ok as storageOk } from './storage.js';

const $ = (s) => document.querySelector(s), ui = $('#ui'), hud = $('#hud');
const fmt = (n) => Math.round(n).toLocaleString('de-AT'), time = (t) => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0').replace('.', ',')}`;
const S = save.settings; au.opt.music = S.music; au.opt.sfx = S.sfx;
let stage, input, mode = 'load', current = null, busy = false, updateReady = null, resumeCount = 0, offline = window.PSA_SINGLE ? 'no' : 'wait';
const standalone = navigator.standalone === true || matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches;
const level = () => DIFFS.find((d) => d.id === S.diff) || DIFFS[0], hearts = (n, of = n) => `<span class="hearts" aria-label="${n} Leben">${'♥'.repeat(n)}<i>${'♥'.repeat(of - n)}</i></span>`;

// ---------------------------------------------------------------- Fortschritt
// Regel: Ein Level öffnet sich erst, wenn im Level davor alle 3 Sterne geholt sind – für jede Schwierigkeitsstufe getrennt.
const prevOf = (l) => ALL_LEVELS[ALL_LEVELS.findIndex((q) => q.id === l.id) - 1];
const unlocked = (l, d = S.diff) => { const p = prevOf(l); return !p || starsOf(p.id, d) >= 3; };
const worldOpen = (w) => unlocked(ALL_LEVELS.find((l) => l.world === w));
const nextFor = (d) => ALL_LEVELS.find((l) => starsOf(l.id, d) < 3) || ALL_LEVELS[ALL_LEVELS.length - 1];
const starRow = (n) => `<span class="srow">${'★'.repeat(n)}<i>${'★'.repeat(3 - n)}</i></span>`;
const shortW = (w) => (w.id === 'city' ? 'CITY' : w.name.split(' ')[0]);
const allStars = (d) => ALL_LEVELS.reduce((a, l) => a + starsOf(l.id, d), 0);
const diffTabs = () => `<div class="tabs dtabs">${DIFFS.map((d) => `<button class="${d.id === S.diff ? 'on' : ''}" data-diff="${d.id}">${hearts(d.lives)} ${d.name} · ${allStars(d.id)}/45 ★</button>`).join('')}</div>`;
const pic = (id, w) => LEVELS[id] ? `background-image:url(assets/preview/${id}.jpg)` : `background:${w.css}`;
const diff = (n) => `<span class="diff" aria-label="Schwierigkeit ${n} von 5">${'●'.repeat(n)}<i>${'●'.repeat(5 - n)}</i></span>`;

// ---------------------------------------------------------------- Bildschirme
function show(html, on = {}) {
  ui.innerHTML = html; for (const [k, f] of Object.entries(on)) ui.querySelectorAll(k).forEach((b) => b.addEventListener('click', () => { au.unlock(); au.sfx('click'); f(b); }));
}
function top(title, sum = '') { return `<div class="top"><button class="btn quiet" data-back>‹ Zurück</button><h2>${title}</h2><span class="sum">${sum}</span></div>`; }

function menu() {
  mode = 'menu'; hud.hidden = true; $('#pads').hidden = true; input.enabled = false;
  show(`<section class="screen menu"><h1 class="logo"><span>PENGUIN SLIDE</span><small>ADVENTURE</small></h1><nav>
    <button class="btn go" data-go>START GAME</button><button class="btn" data-w>WORLD SELECT</button><button class="btn" data-l>LEVEL SELECT</button><button class="btn" data-h>HIGH SCORE</button><button class="btn" data-s>SETTINGS</button>
    ${updateReady ? '<button class="btn quiet" data-u>Neue Version installieren</button>' : ''}</nav><div class="foot">Version ${VERSION} · ${fmt(save.coins)} Münzen gesammelt${storageOk ? '' : ' · Speichern ist hier nicht möglich'}<span id="off-m">${offline === 'yes' ? ' · offline bereit' : ''}</span></div></section>`,
  { '[data-go]': choose, '[data-w]': worlds, '[data-l]': () => levels(nextFor(S.diff).world), '[data-h]': scores, '[data-s]': () => settings(menu), '[data-u]': () => updateReady?.postMessage('SKIP_WAITING') });
}
function choose() {
  mode = 'sub';
  show(`<section class="screen veil center">${top('Schwierigkeit')}<div class="diffs">${DIFFS.map((d) => { const l = nextFor(d.id); return `<button class="dcard ${d.id === S.diff ? 'on' : ''}" data-d="${d.id}">${hearts(d.lives)}<b>${d.name}</b><em>${d.lives === 1 ? '1 Leben' : d.lives + ' Leben'}</em><p>${d.text}</p><small>Weiter mit ${shortW(l.world)} ${l.num}<br>${allStars(d.id)} von 45 Sternen</small></button>`; }).join('')}</div><p class="rule">Für das nächste Level brauchst du alle 3 Sterne – auf jeder Stufe extra.</p></section>`,
  { '[data-back]': menu, '.dcard': (b) => { S.diff = b.dataset.d; store(); play(nextFor(S.diff)); } });
}
const OFF = { wait: 'Wird gerade eingerichtet …', yes: 'Bereit. Das ganze Spiel ist auf diesem Gerät gespeichert.', no: 'Hier nicht möglich. Öffne das Spiel über die GitHub-Adresse.', fail: 'Noch nicht gespeichert. Bitte einmal mit Internet öffnen.' };
const offText = () => OFF[offline] + (offline === 'yes' && !standalone ? ' Am besten als App: Teilen → Zum Home-Bildschirm.' : '');
function setOffline(v) { offline = v; const e = $('#off-t'); if (e) e.textContent = offText(); const f = $('#off-m'); if (f) f.textContent = v === 'yes' ? ' · offline bereit' : ''; }
function worlds() {
  mode = 'sub';
  show(`<section class="screen veil">${top('WORLD SELECT')}<div class="scroll">${diffTabs()}<div class="worlds">${WORLDS.map((w, i) => { const o = worldOpen(w), n = w.levels.reduce((a, l) => a + starsOf(l.id, S.diff), 0);
    return `<button class="world ${o ? '' : 'off'}" data-i="${i}"><div class="pic" style="${pic(w.levels[0].id, w)}"></div><span class="tag ${o ? 'on' : ''}">${o ? `${n} von 9 ★` : 'Gesperrt'}</span><div><b>${w.name}</b><span>${o ? w.sub : `Erst alle 9 Sterne in ${WORLDS[i - 1].name}`}</span></div></button>`; }).join('')}</div></div></section>`,
  { '[data-back]': menu, '.dtabs button': (b) => { S.diff = b.dataset.diff; store(); worlds(); }, '.world': (b) => levels(WORLDS[+b.dataset.i]) });
}
function levels(w) {
  mode = 'sub';
  show(`<section class="screen veil">${top('LEVEL SELECT', w.name)}<div class="scroll">${diffTabs()}<div class="tabs wtabs">${WORLDS.map((q, i) => `<button class="${q === w ? 'on' : ''}" data-i="${i}">${q.icon} ${shortW(q)}</button>`).join('')}</div>
  <div class="levels">${ALL_LEVELS.filter((l) => l.world === w).map((l) => { const s = save.levels[l.id]?.diff?.[S.diff], o = unlocked(l), p = prevOf(l);
    return `<button class="level ${o ? '' : 'off'}" data-id="${l.id}"><div class="pic" style="${pic(l.id, w)}"></div><i class="num" style="font-style:normal">${l.num}</i><span class="tag ${o ? 'on' : ''}">${o ? 'Spielbar' : 'Gesperrt'}</span><div class="t"><b>${l.name}</b>${diff(l.diff)}<p>${!o ? `Hol zuerst alle 3 Sterne in „${p.name}“ (${starsOf(p.id, S.diff)} von 3).` : `${starRow(s?.stars || 0)}${s?.best ? `<br>${fmt(s.best)} Punkte · ${time(s.time)}` : '<br>Noch nicht geschafft'}`}</p></div></button>`; }).join('')}</div></div></section>`,
  { '[data-back]': worlds, '.dtabs button': (b) => { S.diff = b.dataset.diff; store(); levels(w); }, '.wtabs button': (b) => levels(WORLDS[+b.dataset.i]), '.level': (b) => { const l = ALL_LEVELS.find((q) => q.id === b.dataset.id); if (unlocked(l)) play(l); } });
}
function scores() {
  mode = 'sub'; const L = ALL_LEVELS.filter((l) => l.ready);
  show(`<section class="screen veil">${top('HIGH SCORE')}<div class="scroll"><div class="box"><table class="tbl"><tr><th>Level</th><th>Sterne</th><th>Münzen</th><th>Bestzeit</th><th>Punkte</th></tr>${L.map((l) => { const s = save.levels[l.id]; return `<tr><td>${l.world.icon} ${l.num} · ${l.name}</td><td>${s ? `${s.stars}/3` : '–'}</td><td>${s ? `${s.coins}/${s.total}` : '–'}</td><td>${s ? time(s.time) : '–'}</td><td>${s ? fmt(s.best) : '–'}</td></tr>${DIFFS.map((d) => { const q = s?.diff?.[d.id]; return `<tr class="sub"><td>${hearts(d.lives)} ${d.name}</td><td>${q ? starRow(q.stars || 0) : ''}</td><td></td><td>${q ? time(q.time) : '–'}</td><td>${q ? fmt(q.best) : '–'}</td></tr>`; }).join('')}`; }).join('')}</table>
  <div class="ach">${ACHIEVEMENTS.map((a) => `<div class="${save.achievements.includes(a.id) ? 'on' : ''}">${save.achievements.includes(a.id) ? '★' : '☆'} ${a.name}<small>${a.text}</small></div>`).join('')}</div></div></div></section>`, { '[data-back]': menu });
}
function settings(back) {
  const seg = (k, o) => `<div class="seg" data-k="${k}">${o.map(([v, t]) => `<button data-v='${JSON.stringify(v)}' class="${S[k] === v ? 'on' : ''}">${t}</button>`).join('')}</div>`, yn = [[true, 'An'], [false, 'Aus']];
  show(`<section class="screen veil">${top('SETTINGS')}<div class="scroll"><div class="box">
   <div class="set"><span>Musik</span>${seg('music', yn)}</div><div class="set"><span>Soundeffekte</span>${seg('sfx', yn)}</div>
   <div class="set"><span>Steuerung<small>Ziehen: Finger bewegen, hoch wischen = springen, runter = ducken</small></span>${seg('control', [['swipe', 'Ziehen'], ['pads', 'Tasten']])}</div>
   <div class="set"><span>Empfindlichkeit</span>${seg('sens', [[.75, 'Sanft'], [1, 'Normal'], [1.35, 'Flott']])}</div>
   <div class="set"><span>Grafik<small>Auto passt die Schärfe an, wenn das iPad nicht nachkommt</small></span>${seg('quality', [['auto', 'Auto'], ['sharp', 'Scharf'], ['fast', 'Schnell']])}</div>
   <div class="set"><span>Bildrate anzeigen</span>${seg('fps', yn)}</div>
   <div class="set"><span>Offline spielen<small id="off-t">${offText()}</small></span></div>
   ${back === menu ? '<div class="set"><span>Grafik-Test<small>Misst rund 15 Sekunden, was auf diesem Gerät bremst</small></span><button class="btn quiet" data-bench>Starten</button></div>' : ''}
   ${back === menu ? '<div class="set"><span>Spielstand</span><button class="btn quiet" data-reset>Löschen …</button></div>' : ''}</div></div></section>`,
  { '[data-back]': back, '.seg button': (b) => { S[b.parentNode.dataset.k] = JSON.parse(b.dataset.v); store(); applySettings(); settings(back); },
    '[data-bench]': bench,
    '[data-reset]': (b) => { if (b.dataset.sure) { reset(); menu(); } else { b.dataset.sure = 1; b.textContent = 'Wirklich alles löschen?'; b.style.background = '#c4182c'; } } });
}
async function bench() {
  if (busy) return; busy = true; mode = 'load'; ui.innerHTML = ''; $('#l-text').textContent = 'Grafik-Test: Welt wird geladen …'; loading(true, .05);
  stage.menu = false; await stage.load(LEVELS['safari-1'], () => {}, (p) => loading(true, p * .5), level()); stage.sim.reset(840); stage.snapCam(); for (let i = 0; i < 30; i++) stage.frame(1 / 60);
  loading(false); let k = 0; const r = await stage.benchmark((n) => { k++; $('#h-toast').parentNode.hidden = true; ui.innerHTML = `<section class="screen center"><div class="box"><h2>Grafik-Test</h2><p>${k} von 12: ${n}</p></div></section>`; }); busy = false; mode = 'sub';
  show(`<section class="screen center veil"><div class="box"><h2>Grafik-Test</h2><p>Version ${VERSION} · ${innerWidth} × ${innerHeight} · Millisekunden je Bild (unter 16 = flüssig)</p><table class="tbl bench">${r.map(([n, ms, t]) => `<tr><td>${n}</td><td>${Math.round(t / 1000)}k</td><td>${ms.toFixed(1).replace('.', ',')} ms</td></tr>`).join('')}</table><div class="row"><button class="btn go" data-m>Fertig</button></div></div></section>`, { '[data-m]': toMenu });
}
function fit() {   // Als App meldet iPadOS die Höhe ohne Statusleiste – das ergab unten einen blauen Streifen
  if (!standalone) return; const l = innerWidth > innerHeight, H = l ? Math.min(screen.width, screen.height) : Math.max(screen.width, screen.height); const ok = H >= innerHeight && H - innerHeight <= 60;
  document.documentElement.classList.toggle('app', ok); document.documentElement.style.setProperty('--full', H + 'px');
}
function applySettings() { au.opt.music = S.music; au.opt.sfx = S.sfx; au.apply(); input.mode = S.control; input.sens = S.sens; if (stage.quality !== S.quality) stage.setQuality(S.quality); $('#fps').hidden = !S.fps; $('#pads').hidden = !(S.control === 'pads' && mode === 'play'); }

// ---------------------------------------------------------------- Laden und Fahren
const loading = (on, p = 0) => { $('#load').classList.toggle('off', !on); $('#l-bar').style.width = p * 100 + '%'; };
async function toMenu() {
  if (busy) return; busy = true; mode = 'load'; ui.innerHTML = ''; hud.hidden = true; loading(true, .05); await new Promise((r) => setTimeout(r, 380));
  stage.menu = true; await stage.load(MENU_LEVEL, () => {}, (p) => loading(true, p)); stage.sim.reset(60); stage.snapCam(); au.music('menu'); busy = false; menu(); loading(false);
}
async function play(l) {
  if (busy) return; busy = true; current = l; mode = 'load'; ui.innerHTML = ''; hud.hidden = true; $('#l-text').textContent = `${l.world.name} · Level ${l.num}`; loading(true, .03); await new Promise((r) => setTimeout(r, 380));
  stage.menu = false; await stage.load(LEVELS[l.id], onGame, (p) => loading(true, p), level()); busy = false; au.music(LEVELS[l.id].theme); stage.thud = () => au.sfx('thud'); begin(); loading(false);
}
function restart() { stage.restart(onGame, level()); begin(); }
function begin() {
  ui.innerHTML = ''; hud.hidden = false; last = {}; $('#h-hint').className = ''; $('#h-toast').innerHTML = ''; mode = 'play'; input.enabled = true; input.pad = 0; $('#pads').hidden = S.control !== 'pads'; stage.winT = 0; countdown(stage.sim.s < 1 ? 'Los!' : 'Weiter!');
}
function countdown(t) { const c = $('#h-count'); c.innerHTML = `<span>${t}</span>`; const n = ++resumeCount; setTimeout(() => { if (n === resumeCount) c.innerHTML = ''; }, 700); }
function pause() {
  if (mode !== 'play' || stage.sim.state !== 'run') return; mode = 'pause'; input.enabled = false; au.ride(0, 1, 0, false);
  const scr = () => show(`<section class="screen center" style="background:rgba(10,35,80,.55)"><div class="box"><h2>Pause</h2><p>${current.name}</p><div class="row"><button class="btn go" data-c>Weiter</button></div><div class="row"><button class="btn" data-r>Neustart</button><button class="btn" data-s>Settings</button><button class="btn" data-m>Hauptmenü</button></div></div></section>`,
    { '[data-c]': () => { ui.innerHTML = ''; mode = 'count'; let n = 3; const id = ++resumeCount, f = () => { if (id !== resumeCount) return; if (n) { $('#h-count').textContent = n--; setTimeout(f, 550); } else { $('#h-count').textContent = ''; mode = 'play'; input.enabled = stage.sim.state === 'run'; } }; f(); }, '[data-r]': restart, '[data-s]': () => settings(scr), '[data-m]': toMenu });
  scr();
}
function toast(html) { const t = $('#h-toast'), s = document.createElement('span'); s.innerHTML = html; t.innerHTML = ''; t.append(s); }
const H = (d) => `<svg viewBox="0 0 48 48" fill="none" stroke="#ffc62e" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const HINTS = {
  steer: [H('<path d="M6 24h36M14 14 5 24l9 10M34 14l9 10-9 10"/>'), 'Finger nach links und rechts ziehen', 'Pfeiltasten unten links lenken'],
  jump: [H('<path d="M24 42V7M12 19 24 6l12 13"/>'), 'Baumstamm! Schnell nach oben wischen', 'Baumstamm! Auf SPRUNG tippen'],
  duck: [H('<path d="M24 6v35M12 29l12 13 12-13"/>'), 'Giraffenhals! Nach unten wischen', 'Giraffenhals! Auf DUCKEN tippen'],
  elephants: [H('<path d="M8 40V22a16 16 0 0 1 32 0v18M18 40V28h12v12"/>'), 'Elefanten! Zwischen den Beinen passt du durch'],
  bridge: [H('<path d="M8 40 18 8M40 40 30 8M12 28h24M15 17h18"/>'), 'Schmale Brücke! Bleib in der Mitte'],
  platform: [H('<path d="M10 30h28M4 18h12M4 18l5-5M4 18l5 5M44 18H32M44 18l-5-5M44 18l-5 5"/>'), 'Die Plattformen bewegen sich! Fahr mit'],
  ring: [H('<circle cx="24" cy="24" r="17"/><path d="M24 24 15 40M24 24l9 16"/>'), 'Ziel auf die Öffnung im Rad'],
  indoor: [H('<path d="M6 24 24 8l18 16M12 20v20h24V20"/>'), 'Durchs Fenster in die Wohnung! Über Sofas springen, unter Tischen ducken'],
  vent: [H('<path d="M8 10h32v28H8zM8 19h32M8 29h32"/>'), 'Im Lüftungsschacht ist es eng'],
  street: [H('<path d="M8 30h32v-8l-6-10H14L8 22zM14 34v4M34 34v4"/>'), 'Achtung, Autos queren die Straße'],
  lava: [H('<path d="M24 6c6 10 12 14 12 23a12 12 0 0 1-24 0c0-6 5-8 6-14"/>'), 'Lavarisse überspringen, Feuersäulen ausweichen'],
  swing: [H('<path d="M24 6v36M8 24h10M8 24l5-5M8 24l5 5M40 24H30M40 24l-5-5M40 24l-5 5"/>'), 'Die Säulen wandern hin und her'],
  eruption: [H('<path d="M6 42 18 16h12l12 26zM20 10l-3-6M28 10l3-6"/>'), 'Der Vulkan bricht aus! Achte auf fallende Brocken'],
  avalanche: [H('<path d="M4 40 20 12l8 12 6-7 10 23z"/>'), 'Lawine! Weich den Schneekugeln aus'],
  lion: [H('<path d="M24 42V7M12 19 24 6l12 13"/>'), 'Pst, schlafende Löwen. Leise drüberspringen!'],
  fall: [H('<path d="M8 8v32M20 8v32M32 8v32M42 8v32"/>'), 'Über den Wasserfall springen'],
  whirl: [H('<path d="M24 24a4 4 0 1 1 4 5 9 9 0 1 1 6-9 15 15 0 1 1-15-14"/>'), 'Strudel ziehen dich an. Spring drüber'],
  tunnel: [H('<path d="M6 26a18 18 0 0 0 36 0M36 14l6 11 5-9"/>'), 'Im Tunnel kannst du die Wände hinauffahren'],
};
let hintT = 0;
function onGame(e, a) {
  const sim = stage.sim;
  switch (e) {
    case 'coin': au.sfx('coin'); break;
    case 'item': au.sfx('item'); if (a.t === 'chest') achieve('chest'); break;
    case 'bonus': toast(`${a.label}${a.p ? ` <em>+${a.p}</em>` : ''}`); break;
    case 'jump': case 'ramp': case 'land': case 'duck': case 'edge': case 'checkpoint': au.sfx(e, a); if (e === 'checkpoint') toast('Checkpoint!'); break;
    case 'shieldbreak': au.sfx('shield'); toast('Blase geplatzt!'); break;
    case 'elephant': au.sfx('elephant'); achieve('elephant'); break;
    case 'hint': { const h = HINTS[a]; $('#h-hint').innerHTML = `${h[0]}<span>${S.control === 'pads' && h[2] || h[1]}</span>`; $('#h-hint').className = 'on'; hintT = 3.2; break; }
    case 'die': au.sfx(a.kind); input.enabled = false; if (sim.lives > 0) { toast(`${OUCH[a.o?.t] || 'Abgestürzt!'}<br><small>${sim.lives === 1 ? 'Noch 1 Leben' : `Noch ${sim.lives} Leben`}</small>`); break; } setTimeout(() => { if (mode === 'play' && stage.sim === sim && (sim.state === 'crash' || sim.state === 'fall')) gameOver(a); }, 1500); break;
    case 'revive': au.sfx('checkpoint'); input.enabled = mode === 'play'; toast('Weiter geht’s!'); break;
    case 'finish': au.sfx('win'); input.enabled = false; $('#h-hint').className = ''; setTimeout(() => { if (mode === 'play' && stage.sim === sim) complete(); }, 2600); break;
  }
}
const OUCH = { rock: 'Der Fels war härter.', mound: 'Termitenhügel gerammt!', log: 'Der Baumstamm lag im Weg.', weed: 'Vom Dornenbusch überrollt!', zebra: 'Zebrastreifen übersehen!', giraffe: 'Hals nicht gesehen!', elephant: 'Der Elefant hat gewonnen.', calf: 'Baby-Elefant hatte Vorfahrt.', spire: 'Tropfstein erwischt!', shard: 'Eiszacken gerammt!', snowman: 'Der Schneemann war im Weg.', drift: 'In der Schneewehe gelandet.', icicles: 'Kopf an Eiszapfen!', icicleDrop: 'Ein Eiszapfen ist heruntergefallen!', snowball: 'Von der Schneekugel überrollt!', boulder: 'Vom Felsbrocken überrollt!', gnu: 'Die Gnus haben Vorfahrt.', lion: 'Den Löwen geweckt!', dropRock: 'Steinschlag!', bomb: 'Vulkanbrocken abbekommen!', chimney: 'Kamin gerammt!', tank: 'Der Wassertank steht fest.', cabinet: 'Der Schrank war zu.', plant: 'Die arme Zimmerpflanze!', barrel: 'Rums, ein Fass!', valve: 'Am Ventil hängengeblieben.', sofa: 'Nicht zum Hinsetzen gedacht.', barrier: 'Hier war abgesperrt.', crates: 'Kisten gestapelt, Pinguin gestoppt.', pipelow: 'Über das Rohr gestolpert.', pipebar: 'Kopf am Rohr!', beam: 'Kopf am Steinbalken!', table: 'Kopf am Tisch!', car: 'Das Auto war schneller.', pillar: 'Säule getroffen!', idol: 'Die Statue schaut böse.', geyser: 'Heiß, heiß, heiß!', crack: 'Am Lavariss verbrannt!', rubble: 'Über Trümmer gestolpert.', mushroom: 'Pilz gerammt!', whirl: 'Vom Strudel verschluckt!', ring: 'Am Rad hängengeblieben!' };
function gameOver({ kind, o }) {
  mode = 'over'; hud.hidden = true; $('#pads').hidden = true; const s = stage.sim, cp = s.level.checkpoint && s.checkpoint;
  show(`<section class="screen center"><div class="box"><h2>GAME OVER</h2><p>${kind === 'fall' ? 'Abgestürzt!' : OUCH[o?.t] || 'Autsch!'}</p><table class="tbl"><tr class="big"><td>Punkte</td><td>${fmt(s.score)}</td></tr><tr><td>Strecke</td><td>${Math.min(99, Math.floor(s.s / s.def.finish * 100))} %</td></tr><tr><td>Münzen</td><td>${s.coinCount}</td></tr></table>
   <div class="row">${cp ? '<button class="btn go" data-c>Ab Checkpoint</button><button class="btn" data-r>Von vorne</button>' : '<button class="btn go" data-r>Nochmal</button>'}<button class="btn" data-m>Hauptmenü</button></div></div></section>`,
  { '[data-c]': () => { s.resume(); stage.trailPts = []; stage.snapCam(); begin(); }, '[data-r]': restart, '[data-m]': toMenu });
}
function complete() {
  mode = 'done'; hud.hidden = true; $('#pads').hidden = true; const s = stage.sim, total = s.coins.length, n = record(current.id, { score: s.score, time: s.time, stars: s.stars, coins: s.coinCount, total }, s.level.id);
  const got = [achieve('first') && 'first', !s.crashes && achieve('clean') && 'clean', s.coinCount >= total * .8 && achieve('allcoins') && 'allcoins', s.stars === 3 && achieve('stars') && 'stars'].filter(Boolean).map((i) => ACHIEVEMENTS.find((a) => a.id === i).name);
  const nx = ALL_LEVELS[ALL_LEVELS.findIndex((l) => l.id === current.id) + 1], open = nx && unlocked(nx, s.level.id), fresh = open && s.stars === 3, miss = 3 - s.stars, tag = '<span class="new">Rekord</span>';
  show(`<section class="screen center"><div class="box"><h2>Geschafft!</h2><p>${s.level.name} · ${hearts(s.lives, s.level.lives)}</p><div class="stars">${[0, 1, 2].map((i) => `<i class="${i < s.stars ? 'on' : ''}" style="animation-delay:${.25 + i * .3}s">★</i>`).join('')}</div>
   <table class="tbl"><tr><td>Münzen</td><td>${s.coinCount} von ${total}</td></tr><tr><td>Zeit${n.time ? tag : ''}</td><td>${time(s.time)}</td></tr>${s.bonuses.map(([a, b]) => `<tr><td>${a}</td><td>+${fmt(b)}</td></tr>`).join('')}<tr class="big"><td>Punkte${n.score ? tag : ''}</td><td>${fmt(s.score)}</td></tr></table>
   ${got.length ? `<p>Neuer Erfolg: ${got.join(', ')}</p>` : ''}${nx && !open ? `<p class="need">${miss === 1 ? 'Dir fehlt noch 1 Stern.' : `Dir fehlen noch ${miss} Sterne.`} Hol alle 3 in einer Fahrt, dann öffnet sich ${nx.world !== current.world ? `die Welt ${nx.world.name}` : `„${nx.name}“`} auf ${s.level.name}.</p>` : ''}${fresh ? `<p>${nx.world !== current.world ? `Neue Welt auf ${s.level.name}: ${nx.world.name}!` : `Freigeschaltet auf ${s.level.name}: „${nx.name}“`}</p>` : ''}${!nx && s.stars === 3 ? `<p>Letztes Level auf ${s.level.name} mit 3 Sternen geschafft. Pinguin-Champion!</p>` : ''}
   <div class="row">${open ? '<button class="btn go" data-n>Nächstes Level</button>' : ''}<button class="btn ${open ? '' : 'go'}" data-r>Nochmal</button><button class="btn" data-m>Hauptmenü</button></div></div></section>`,
  { '[data-n]': () => play(nx), '[data-r]': restart, '[data-m]': toMenu });
  for (let i = 0; i < s.stars; i++) setTimeout(() => au.sfx('star', i), 350 + i * 300);
}
let last = {};
function updateHud(dt) {
  const s = stage.sim, put = (k, v, f) => { if (last[k] !== v) { last[k] = v; f(v); } };
  put('sc', s.score, (v) => { $('#h-score').textContent = fmt(v); }); put('c', s.coinCount, (v) => { $('#h-coins').innerHTML = `<i class="ci"></i>${v}`; });
  put('lv', s.lives, (v) => { $('#h-lives').innerHTML = hearts(Math.max(0, v), s.level.lives); });
  put('st', s.stars, (v) => { $('#h-stars').innerHTML = `<span class="st">${'★'.repeat(v)}<i>${'★'.repeat(3 - v)}</i></span>`; });
  put('p', Math.round(Math.min(s.s / s.def.finish, 1) * 400) / 4, (v) => { $('#h-fill').style.width = v + '%'; $('#h-pin').style.left = v + '%'; });
  const pw = [['Magnet', s.power.magnet / 9], ['Punkte × 2', s.power.double / 12], ['Schutzblase', s.power.shield ? 1 : 0]].filter((q) => q[1] > 0); put('pw', pw.map((q) => q[0] + Math.ceil(q[1] * 30)).join(), () => { $('#h-pow').innerHTML = pw.map((q) => `<div>${q[0]}<i style="width:${q[1] * 100}%"></i></div>`).join(''); });
  if (hintT > 0 && (hintT -= dt) <= 0) $('#h-hint').className = '';
}
let cpu = 0, lastT = 0, fpsN = 0, fpsT = 0;
function loop(t) {
  requestAnimationFrame(loop); const ms = t - lastT; if (ms < 4) return; lastT = t; if (busy || !stage.env) return; const dt = Math.min(ms / 1000, .05);
  const running = !['pause', 'count', 'load'].includes(mode); if (running && !document.hidden) stage.adapt(ms);
  const c0 = performance.now(); if (mode === 'play') input.update(); stage.frame(dt, running); cpu += performance.now() - c0;
  if (mode === 'play') { updateHud(dt); const s = stage.sim; au.ride(s.speed, s.grounded, stage.dark || 0, s.state === 'run' || s.state === 'finish'); } else au.ride(0, 1, 0, false);
  if (S.fps) { fpsN++; fpsT += ms; if (fpsT > 500) { $('#fps').textContent = `${Math.round(fpsN * 1000 / fpsT)} B/s · Rechnen ${(cpu / fpsN).toFixed(1)} ms · Schärfe ${stage.pr.toFixed(2)} · ${Math.round(stage.r.info.render.triangles / 1000)}k · ${stage.r.info.render.calls} Aufrufe${stage.lite ? ' · leicht' : ''}`; fpsN = fpsT = cpu = 0; } }
}
async function start() {
  fit();
  try { stage = new Stage($('#gl')); } catch { $('#l-text').textContent = 'Dieses Gerät kann die 3D-Grafik (WebGL 2) nicht anzeigen. Benötigt wird iPadOS 15 oder neuer.'; return; }
  input = new Input($('#touch'), () => (mode === 'play' && stage.sim?.state === 'run' ? stage.sim : null)); input.bindPads($('#pads')); applySettings();
  $('#h-pause').addEventListener('click', pause); const rs = () => { fit(); stage.resize(); }; addEventListener('resize', rs); addEventListener('orientationchange', () => { setTimeout(rs, 250); setTimeout(rs, 900); });
  if (S.tuned?.v === VERSION && S.quality === 'auto') { stage.pr = S.tuned.pr; stage.setLite(S.tuned.lite); stage.resize(); }   // gelernte Einstellung vom letzten Mal
  stage.onTune = () => { S.tuned = { v: VERSION, pr: stage.pr, lite: stage.lite }; store(); };
  for (const k of ['pointerup', 'touchend', 'keydown']) addEventListener(k, au.unlock, { passive: true });
  addEventListener('keydown', (e) => { if (e.code === 'Escape' || e.code === 'KeyP') pause(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); au.suspend(true); } else au.suspend(false); });
  $('#gl').addEventListener('webglcontextlost', (e) => { e.preventDefault(); location.reload(); });
  await toMenu(); requestAnimationFrame(loop); if (window.__test) window.__game = { stage, play, get mode() { return mode; } };
  navigator.storage?.persist?.().catch(() => {});
  if (!('serviceWorker' in navigator) || window.PSA_SINGLE || !(location.protocol === 'https:' || window.__sw)) { setOffline('no'); return; }
  navigator.serviceWorker.ready.then(async () => { const n = await caches.keys(); setOffline(n.some((k) => k.startsWith('penguin-slide-')) ? 'yes' : 'fail'); }).catch(() => setOffline('fail'));
  try {
    let had = !!navigator.serviceWorker.controller; const r = await navigator.serviceWorker.register('sw.js'); const chk = (w) => w && w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) { updateReady = w; if (mode === 'menu') menu(); } });
    if (r.waiting && had) { updateReady = r.waiting; if (mode === 'menu') menu(); } r.addEventListener('updatefound', () => chk(r.installing)); navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) location.reload(); had = true; });
  } catch { setOffline(navigator.serviceWorker.controller ? 'yes' : location.hostname.endsWith('.github.io') || window.__sw ? 'fail' : 'no'); }
}
start();
