// Приложение открывается без интернета, а модели скачиваются один раз. Адрес общий с другими сайтами: чужие кэши не трогаем.
const CACHE = 'lumina-1';
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(['./', 'app.js', 'ocr.js', 'texts.js', 'translate.js', 'icon-180.png', 'manifest.json'])).then(() => skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(all => Promise.all(all.filter(k => k.startsWith('lumina-') && k !== CACHE).map(k => caches.delete(k)))).then(() => clients.claim())));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return; // запросы к переводчику не трогаем и не храним
  const keep = async answer => {
    if (answer.ok) await (await caches.open(CACHE)).put(e.request, answer.clone());
    return answer;
  };
  const heavy = /\.(onnx|wasm|txt)$|ort[.-]wasm/.test(url.pathname);
  e.respondWith(heavy ? caches.match(e.request).then(hit => hit ?? fetch(e.request).then(keep))
    : fetch(e.request).then(keep).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
