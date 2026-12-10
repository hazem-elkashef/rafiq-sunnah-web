/* رفيق حفظ السنة — service worker
   مهم: زوّد رقم CACHE مع كل نشرة جديدة (v3, v4, …) عشان الكاش القديم يتمسح. */
const CACHE = 'rafiq-web-v3';
const SHELL = [
  './', 'index.html', 'styles.css', 'data.js', 'embedded.js',
  'core.js', 'screens-a.js', 'screens-b.js', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png'
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => Promise.all(SHELL.map(u => c.add(new Request(u, {cache:'reload'})).catch(() => {}))))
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

function put(req, res){
  if(res && res.ok && res.type !== 'opaque'){
    const copy = res.clone();
    caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {});
  }
  return res;
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  let url;
  try { url = new URL(req.url); } catch(_) { return; }
  if (url.origin !== location.origin) return;

  // صفحات: من الشبكة الأول، والكاش لو النت وقع
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then(res => put(req, res))
        .catch(() => caches.match(req).then(hit => hit || caches.match('index.html')))
    );
    return;
  }

  // ملفات المجلدات الكبيرة: كاش فوري + تحديث في الخلفية
  if (/\/pv\d+\.js$/.test(url.pathname)) {
    e.respondWith(
      caches.match(req).then(hit => {
        const net = fetch(req).then(res => put(req, res)).catch(() => hit);
        return hit || net;
      })
    );
    return;
  }

  // باقي الأصول (js/css/data): من الشبكة الأول عشان أي نشر جديد يوصل من أول زيارة
  e.respondWith(
    fetch(req).then(res => put(req, res))
      .catch(() => caches.match(req).then(hit => hit || caches.match('index.html')))
  );
});
