// Offline cache for Gumli Rush (GitHub Pages / installed app)
const CACHE = 'gumli-v12';
const FILES = ['./', 'index.html', 'js/main.js', 'js/sim.js', 'js/tune.js', 'js/fx.js', 'js/castle.js', 'js/meta.js', 'js/i18n.js', 'js/iap.js', 'js/ads.js', 'js/config.js', 'js/analytics.js', 'js/keys.js', 'js/event.js', 'js/evtable.js', 'lib/GameAnalytics.min.js', 'audio/pop.mp3', 'audio/squish.mp3', 'audio/gate.mp3', 'audio/trap.mp3', 'audio/blade.mp3', 'audio/coin.mp3', 'audio/hit.mp3', 'audio/boom.mp3', 'audio/boom_s.mp3', 'audio/shot.mp3', 'audio/champ.mp3', 'audio/stomp.mp3', 'audio/merge.mp3', 'audio/star.mp3', 'audio/praise.mp3', 'audio/click.mp3', 'audio/whoosh.mp3', 'audio/win.mp3', 'audio/lose.mp3', 'audio/music.mp3', 'lib/three.module.min.js', 'privacy.html', 'icon.svg', 'icon-192.png', 'icon-512.png', 'manifest.webmanifest'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request).then((r) => { const c = r.clone(); caches.open(CACHE).then((ca) => ca.put(e.request, c)); return r; }).catch(() => caches.match(e.request)));
});
