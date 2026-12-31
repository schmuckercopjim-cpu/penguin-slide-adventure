// Spielstand in localStorage mit Sicherungskopie. Fällt der Speicher aus, läuft das Spiel ohne Speichern weiter.
const KEY = 'penguin-slide-adventure-v1';
const fresh = () => ({ v: 1, levels: {}, coins: 0, achievements: [], settings: { music: true, sfx: true, control: 'swipe', sens: 1, quality: 'auto', fps: false, diff: 'easy' } });
const valid = (d) => d && typeof d === 'object' && d.v === 1 && d.levels && d.settings;
export let ok = true;
function read(k) { try { const d = JSON.parse(localStorage.getItem(k)); return valid(d) ? d : null; } catch { return null; } }
export const save = (() => { const f = fresh(), d = read(KEY) || read(KEY + '-backup') || f; d.settings = { ...f.settings, ...d.settings }; d.achievements ||= [];
  // Stände vor 0.5.0 kannten Sterne nur gesamt: der leichtesten gespielten Stufe gutschreiben
  for (const l of Object.values(d.levels)) { l.diff ||= {}; if (!Object.values(l.diff).some((q) => q.stars !== undefined)) { const k = ['easy', 'mid', 'hard'].find((q) => l.diff[q]) || 'easy'; l.diff[k] = { best: l.best, time: l.time, ...l.diff[k], stars: l.stars || 0 }; } }
  return d; })();
/** Sterne eines Levels auf einer Schwierigkeitsstufe (beste Fahrt) */
export const starsOf = (id, diff) => save.levels[id]?.diff?.[diff]?.stars || 0;
export function store() { try { const old = localStorage.getItem(KEY); if (old) localStorage.setItem(KEY + '-backup', old); localStorage.setItem(KEY, JSON.stringify(save)); ok = true; } catch { ok = false; } }
/** Ergebnis eintragen; liefert, was neu ist. */
export function record(id, r, diff) {
  const o = save.levels[id] || { best: 0, time: 0, stars: 0, coins: 0, done: false }, n = { score: r.score > o.best, time: !o.time || r.time < o.time, first: !o.done };
  const D = { ...o.diff }, q = D[diff] || { best: 0, time: 0 }; D[diff] = { stars: Math.max(q.stars || 0, r.stars), best: Math.max(q.best, r.score), time: q.time ? Math.min(q.time, r.time) : r.time }; n.score = r.score > q.best; n.time = !q.time || r.time < q.time;
  save.levels[id] = { diff: D, done: true, best: Math.max(o.best, r.score), time: o.time ? Math.min(o.time, r.time) : r.time, stars: Math.max(o.stars, r.stars), coins: Math.max(o.coins, r.coins), total: r.total };
  save.coins += r.coins; store(); return n;
}
export function achieve(id) { if (save.achievements.includes(id)) return false; save.achievements.push(id); store(); return true; }
export function reset() { const s = save.settings; Object.assign(save, fresh(), { settings: s }); try { localStorage.removeItem(KEY); localStorage.removeItem(KEY + '-backup'); } catch { /* egal */ } store(); }
