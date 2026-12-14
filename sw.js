// Jam Room offline cache. Bump VERSION when files change.
const VERSION = 'jam-room-v1';
const FILES = [
  './',
  'index.html',
  'manifest.webmanifest',
  'icons/icon-180.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/maskable-512.png',
  'samples/bass/Ab1.mp3',
  'samples/bass/Ab2.mp3',
  'samples/bass/Ab3.mp3',
  'samples/bass/C2.mp3',
  'samples/bass/C3.mp3',
  'samples/bass/E1.mp3',
  'samples/bass/E2.mp3',
  'samples/bass/E3.mp3',
  'samples/clav/Ab3.mp3',
  'samples/clav/Ab4.mp3',
  'samples/clav/Ab5.mp3',
  'samples/clav/C4.mp3',
  'samples/clav/C5.mp3',
  'samples/clav/E3.mp3',
  'samples/clav/E4.mp3',
  'samples/clav/E5.mp3',
  'samples/clean/Ab2.mp3',
  'samples/clean/Ab3.mp3',
  'samples/clean/Ab4.mp3',
  'samples/clean/Ab5.mp3',
  'samples/clean/C3.mp3',
  'samples/clean/C4.mp3',
  'samples/clean/C5.mp3',
  'samples/clean/E2.mp3',
  'samples/clean/E3.mp3',
  'samples/clean/E4.mp3',
  'samples/clean/E5.mp3',
  'samples/dist/Ab2.mp3',
  'samples/dist/Ab3.mp3',
  'samples/dist/Ab4.mp3',
  'samples/dist/C3.mp3',
  'samples/dist/C4.mp3',
  'samples/dist/E2.mp3',
  'samples/dist/E3.mp3',
  'samples/dist/E4.mp3',
  'samples/epiano/Ab3.mp3',
  'samples/epiano/Ab4.mp3',
  'samples/epiano/Ab5.mp3',
  'samples/epiano/C4.mp3',
  'samples/epiano/C5.mp3',
  'samples/epiano/E3.mp3',
  'samples/epiano/E4.mp3',
  'samples/epiano/E5.mp3',
  'samples/kit/crash.mp3',
  'samples/kit/hat.mp3',
  'samples/kit/kick.mp3',
  'samples/kit/ohat.mp3',
  'samples/kit/ride.mp3',
  'samples/kit/rim.mp3',
  'samples/kit/snare.mp3',
  'samples/od/Ab2.mp3',
  'samples/od/Ab3.mp3',
  'samples/od/Ab4.mp3',
  'samples/od/C3.mp3',
  'samples/od/C4.mp3',
  'samples/od/E2.mp3',
  'samples/od/E3.mp3',
  'samples/od/E4.mp3',
  'samples/organ/Ab3.mp3',
  'samples/organ/Ab4.mp3',
  'samples/organ/Ab5.mp3',
  'samples/organ/C4.mp3',
  'samples/organ/C5.mp3',
  'samples/organ/E3.mp3',
  'samples/organ/E4.mp3',
  'samples/organ/E5.mp3',
  'samples/piano/Ab3.mp3',
  'samples/piano/Ab4.mp3',
  'samples/piano/Ab5.mp3',
  'samples/piano/C4.mp3',
  'samples/piano/C5.mp3',
  'samples/piano/C6.mp3',
  'samples/piano/E3.mp3',
  'samples/piano/E4.mp3',
  'samples/piano/E5.mp3',
  'samples/piano/E6.mp3',
  'samples/steel/Ab2.mp3',
  'samples/steel/Ab3.mp3',
  'samples/steel/Ab4.mp3',
  'samples/steel/C3.mp3',
  'samples/steel/C4.mp3',
  'samples/steel/C5.mp3',
  'samples/steel/E2.mp3',
  'samples/steel/E3.mp3',
  'samples/steel/E4.mp3',
  'samples/steel/E5.mp3',
  'samples/ubass/Ab1.mp3',
  'samples/ubass/Ab2.mp3',
  'samples/ubass/Ab3.mp3',
  'samples/ubass/C2.mp3',
  'samples/ubass/C3.mp3',
  'samples/ubass/E1.mp3',
  'samples/ubass/E2.mp3',
  'samples/ubass/E3.mp3'
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  const page = r.mode === 'navigate' || u.pathname.endsWith('/index.html');
  if (page) {
    // the page: network first so updates arrive, cache when offline
    e.respondWith(fetch(r).then(res => { if (res.ok) { const c = res.clone(); caches.open(VERSION).then(x => x.put('index.html', c)); } return res; })
      .catch(() => caches.match('index.html')));
    return;
  }
  const font = u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com';
  if (u.origin !== location.origin && !font) return;
  // samples, icons and fonts: cache first
  e.respondWith(caches.match(r).then(hit => hit || fetch(r).then(res => {
    if (res.ok || res.type === 'opaque') { const c = res.clone(); caches.open(VERSION).then(x => x.put(r, c)); }
    return res;
  })));
});
