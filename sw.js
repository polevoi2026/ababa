// Service Worker для PWA "Счётчики" — v2
// ПРАВИЛО ОБНОВЛЕНИЯ: каждый раз, когда меняете index.html или другие файлы,
// поднимайте номер версии кэша ниже (v2 -> v3 -> v4 ...).
const CACHE = 'ababa-v2';
const ASSETS = ['./', './index.html', './manifest.json'];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => c.addAll(ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;

  const url = new URL(e.request.url);

  // Страница приложения: сначала СЕТЬ, при отсутствии интернета — кэш.
  // Благодаря этому после обновления файлов телефон сразу получает свежую версию.
  const isPage = e.request.mode === 'navigate' ||
                 url.pathname.endsWith('/') ||
                 url.pathname.endsWith('index.html');

  if (isPage) {
    e.respondWith(
      fetch(e.request).then(resp => {
        const copy = resp.clone();
        caches.open(CACHE).then(c => c.put(e.request, copy));
        return resp;
      }).catch(() =>
        caches.match(e.request).then(hit => hit || caches.match('./index.html'))
      )
    );
    return;
  }

  // Остальные файлы (иконки, манифест): из кэша, с обновлением из сети.
  e.respondWith(
    caches.match(e.request).then(hit => {
      const fresh = fetch(e.request).then(resp => {
        if (resp && resp.ok) {
          const copy = resp.clone();
          caches.open(CACHE).then(c => c.put(e.request, copy));
        }
        return resp;
      }).catch(() => hit);
      return hit || fresh;
    })
  );
});
