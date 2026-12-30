// Browser-Test (Chromium, Software-Grafik). Aufruf: node tests/browser.mjs <playwright-Pfad> [url]
import assert from 'node:assert/strict';
const { chromium } = await import(process.argv[2]); const url = process.argv[3] || 'http://localhost:8099/';
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const ctx = await b.newContext({ viewport: { width: 1024, height: 768 }, hasTouch: true }); const p = await ctx.newPage(); const errs = [];
p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); p.on('requestfailed', (r) => errs.push('Anfrage: ' + r.url()));
await p.addInitScript(() => { window.__test = 1; if (location.hash === '#sw') window.__sw = 1; });
const ok = (m) => console.log('ok  ' + m), mode = () => p.evaluate(() => __game.mode), snap = async (n) => { await p.waitForTimeout(350); await dark(false); await p.waitForTimeout(900); await p.screenshot({ path: `/tmp/ui_${n}.png`, timeout: 120000 }); await dark(true); };
const waitMode = (m, t = 240000) => p.waitForFunction((m) => window.__game?.mode === m, m, { timeout: t });
const dark = (on) => p.evaluate((on) => { const r = __game.stage.r; r.__o ||= r.render.bind(r); r.render = on ? () => {} : r.__o; }, on);   // Zeichnen abschalten: Tempo
await p.goto(url); await waitMode('menu'); await snap('menu'); ok('Start bis Hauptmenü');
await dark(true);
await p.click('[data-w]'); assert.equal(await p.locator('.world').count(), 5); await snap('worlds'); ok('Welt-Auswahl mit 5 Welten');
await p.locator('.world').nth(1).click(); await snap('ice'); await p.locator('.level').first().click(); assert.equal(await mode(), 'sub'); assert.equal(await p.locator('.dcard').count(), 0); ok('Gesperrte Level starten nicht');
await p.click('[data-back]'); await p.locator('.world').first().click(); await snap('levels'); await p.click('[data-back]'); await p.click('[data-back]');
await p.click('[data-s]'); await p.click('[data-k=control] button:nth-child(2)'); await snap('settings'); await p.click('[data-k=control] button:nth-child(1)'); await p.click('[data-back]'); ok('Einstellungen');
await dark(false); await p.click('[data-go]'); assert.equal(await p.locator('.dcard').count(), 3); await snap('diff'); await dark(false); await p.click('[data-d=hard]'); await waitMode('play'); await dark(true); ok('Level startet');
// echte Berührungen über das Browser-Protokoll
const c = await ctx.newCDPSession(p), touch = (type, x, y) => c.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] }), get = (k) => p.evaluate((k) => __game.stage.sim[k], k);
await touch('touchStart', 500, 500); for (let i = 1; i <= 8; i++) await touch('touchMove', 500 + i * 12, 500); const right = await get('tx'); assert.ok(right > .8, 'rechts ' + right); for (let i = 1; i <= 16; i++) await touch('touchMove', 596 - i * 12, 500); assert.ok(await get('tx') < right - 1.5); await touch('touchEnd'); ok('Touch: ziehen lenkt links und rechts');
await touch('touchStart', 500, 600); for (let i = 1; i <= 5; i++) await touch('touchMove', 500, 600 - i * 22); await touch('touchEnd'); await p.waitForFunction(() => !__game.stage.sim.grounded, null, { timeout: 3000 }); ok('Touch: hochwischen springt');
await p.waitForFunction(() => __game.stage.sim.grounded, null, { timeout: 5000 }); await touch('touchStart', 500, 300); for (let i = 1; i <= 5; i++) await touch('touchMove', 500, 300 + i * 22); await touch('touchEnd'); assert.ok(await get('duck') > 0); ok('Touch: runterwischen duckt');
await p.click('#h-pause'); assert.equal(await mode(), 'pause'); await snap('pause'); const s0 = await get('s'); await p.waitForTimeout(400); assert.equal(await get('s'), s0); await p.click('[data-c]'); await waitMode('play'); ok('Pause und Fortsetzen');
await waitMode('over', 60000); await snap('over'); ok('Schwer: ein Zusammenstoß → Game Over'); await p.click('[data-r]'); await waitMode('play'); assert.ok(await get('s') < 30); ok('Neustart');
await p.click('#h-pause'); await dark(false); await p.click('[data-m]'); await waitMode('menu'); await p.click('[data-go]'); await p.click('[data-d=easy]'); await waitMode('play'); await dark(true); assert.equal(await get('lives'), 3); await p.waitForFunction(() => __game.stage.sim.lives === 2 && __game.stage.sim.state === 'run', null, { timeout: 60000 }); await snap('life'); assert.equal(await mode(), 'play'); ok('Leicht: Leben verloren, Fahrt geht weiter'); await p.evaluate(() => { __game.stage.sim.reset(0); });
await p.evaluate(async () => { const { drive } = await import('./tests/bot.mjs').catch(() => ({})); __game.stage.bot = drive; }).catch(() => {});
if (await p.evaluate(() => !!__game.stage.bot)) {
  await p.waitForFunction(() => __game.stage.sim.s > 300, null, { timeout: 90000 }); await snap('ride');
  await waitMode('done', 200000); await snap('done'); ok('Komplettes Level im Browser bis zum Ziel');
  await p.reload(); await waitMode('menu'); const d = await p.evaluate(() => JSON.parse(localStorage.getItem('penguin-slide-adventure-v1'))); assert.ok(d.levels['safari-1'].done && d.levels['safari-1'].best > 0); await dark(true); await p.click('[data-h]'); await snap('scores'); ok('Spielstand nach Neuladen erhalten');
}
// alle 15 Level nacheinander laden und anfahren (auch: wächst der Speicher?)
const mem = await p.evaluate(async () => { const { ALL_LEVELS } = await import('./js/config.js').catch(() => ({})); if (!ALL_LEVELS) return null; const out = []; for (const l of [...ALL_LEVELS, ...ALL_LEVELS.slice(0, 3)]) { __game.play(l); await new Promise((r) => { const f = () => __game.mode === 'play' ? r() : setTimeout(f, 50); setTimeout(f, 700); }); const S = __game.stage; for (let i = 0; i < 20; i++) S.frame(1 / 60); const m = S.r.info.memory; out.push([l.id, m.geometries, m.textures]); } return out; });
if (mem) { console.log(mem.map((m) => m.join('/')).join(' ')); assert.equal(mem.length, 18); ok('Alle 15 Level laden und starten'); }
await p.setViewportSize({ width: 768, height: 1024 }); await p.reload(); await waitMode('menu'); await snap('portrait'); ok('Hochformat');
if (url.startsWith('http://localhost')) { await p.goto('about:blank'); await p.goto(url + '#sw'); await waitMode('menu'); await p.waitForFunction(() => navigator.serviceWorker.getRegistration().then((r) => !!r?.active), null, { timeout: 60000 }); await p.reload(); await waitMode('menu'); errs.push(...[]); await p.waitForFunction(() => document.querySelector('#off-m')?.textContent.includes('offline'), null, { timeout: 60000 }); const n = errs.length; await ctx.setOffline(true); await p.reload(); await waitMode('menu'); assert.equal(errs.length, n, errs.slice(n).join()); await p.click('[data-go]'); await p.click('[data-d=easy]'); await waitMode('play'); await p.waitForFunction(() => __game.stage.sim.s > 15, null, { timeout: 60000 }); assert.equal(errs.length, n, errs.slice(n).join()); ok('Offline: Start und Level ohne Internet'); }
assert.deepEqual(errs, []); ok('Keine Fehler in der Konsole'); await b.close();
