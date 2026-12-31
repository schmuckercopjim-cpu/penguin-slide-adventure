// Service Worker: speichert das ganze Spiel, damit es offline läuft. Updates warten, bis im Menü
// „Neue Version installieren“ getippt wird – nie mitten in einer Fahrt.
// WICHTIG bei jeder Änderung: VERSION erhöhen (gleich wie in js/config.js) und neue Dateien in FILES eintragen.
const VERSION = '0.5.0';
const CACHE = 'penguin-slide-' + VERSION;
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'css/style.css',
  ...['main', 'config', 'util', 'storage', 'audio', 'levels/index', 'levels/safari1', 'levels/compose', 'levels/more', 'world/track', 'world/env', 'world/themes', 'world/city', 'models/sdf', 'models/penguin', 'models/animals', 'models/props', 'models/props2',
    'game/sim', 'game/colliders', 'game/stage', 'game/fx', 'game/input', 'three/three.module', 'three/three.core', 'three/BufferGeometryUtils'].map((f) => `js/${f}.js`),
  ...['safari', 'ice', 'city', 'volcano', 'under'].flatMap((w) => [1, 2, 3].map((n) => `assets/preview/${w}-${n}.jpg`)), ...['icon-180', 'icon-192', 'icon-512', 'maskable-512', 'favicon-32'].map((f) => `assets/icons/${f}.png`), 'assets/icons/splash-2048x1536.jpg'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' }))))); });
self.addEventListener('activate', (e) => { e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith('penguin-slide-') && k !== CACHE) await caches.delete(k); await self.clients.claim(); })()); });
self.addEventListener('message', (e) => { if (e.data === 'SKIP_WAITING') self.skipWaiting(); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url), scope = new URL(self.registration.scope);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith(scope.pathname)) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE), hit = await c.match(e.request.mode === 'navigate' ? 'index.html' : e.request, { ignoreSearch: true });
    return hit || fetch(e.request);
  })());
});
