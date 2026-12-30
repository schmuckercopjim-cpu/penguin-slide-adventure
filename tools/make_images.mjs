// Erzeugt App-Symbol, Startbild und Level-Vorschau aus dem echten Spiel. Aufruf: node tools/make_images.mjs <playwright-Pfad> (Server auf :8099, tools/dev.html)
import { execFileSync } from 'node:child_process';
const { chromium } = await import(process.argv[2]);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const shot = async (url, w, h, code, file) => { const p = await b.newPage({ viewport: { width: w, height: h } }); await p.goto('http://localhost:8099/tools/dev.html' + url); await p.waitForFunction('window.ok', null, { timeout: 240000 }); await p.evaluate(code); await p.screenshot({ path: file, timeout: 120000 }); await p.close(); };
await shot('', 960, 540, 'goto_(868,1)', '/tmp/prev.png');
// Symbol: Kamera nah am Pinguin
await shot('?menu=1', 512, 512, `goto_(200,.6); { const S=window.S,p=S.penguin.root.position,q=S.sim.s; S.track.pos(q+3.1,S.sim.x+1.1,1.2,S.cam.position); S.cam.fov=39; S.cam.updateProjectionMatrix(); S.fx.p.forEach(x=>x.life=0); S.fx.update(0); const l=p.clone(); l.y+=.78; S.cam.lookAt(l); S.r.render(S.scene,S.cam); }`, '/tmp/icon.png');
await shot('?menu=1', 1024, 768, 'goto_(200,.6)', '/tmp/splash.png');
await b.close();
const ff = (...a) => execFileSync('ffmpeg', ['-loglevel', 'error', '-y', ...a]);
ff('-i', '/tmp/prev.png', '-q:v', '4', 'assets/preview/safari-1.jpg');
for (const [n, s] of [['icon-512', 512], ['icon-192', 192], ['icon-180', 180], ['favicon-32', 32], ['maskable-512', 512]]) ff('-i', '/tmp/icon.png', '-vf', `scale=${s}:${s}:flags=lanczos`, `assets/icons/${n}.png`);
ff('-i', '/tmp/splash.png', '-vf', 'scale=2048:1536:flags=lanczos', '-q:v', '5', 'assets/icons/splash-2048x1536.jpg');
