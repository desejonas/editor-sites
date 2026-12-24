/* Service worker do Studio — cacheia a casca do programa para
   abrir instalado (PWA) e funcionar com conexão fraca. Os RASCUNHOS moram
   no localStorage; o service worker só cuida dos arquivos do programa. */
const CACHE = 'editor-sites-v8';
const CASCA = [
  './', './index.html', './manifest.webmanifest', './favicon.svg',
  './css/editor.css',
  './js/gate.js', './js/app.js', './js/gerador.js', './js/presets.js',
  './js/estado.js', './js/intermediario.js'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CASCA)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(chaves =>
    Promise.all(chaves.filter(k => k !== CACHE).map(k => caches.delete(k)))
  ).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    caches.match(e.request).then(hit =>
      hit || fetch(e.request).then(resp => {
        const copia = resp.clone();
        caches.open(CACHE).then(c => c.put(e.request, copia));
        return resp;
      }).catch(() => hit)
    )
  );
});
