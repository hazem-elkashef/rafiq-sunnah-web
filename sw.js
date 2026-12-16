/* رفيق حفظ السنة — service worker
   النسخة بتتبدّل كلها مرة واحدة: الكاش الجديد يتكوّن كامل قبل التفعيل، والقديم يفضل شغال لحد ما الجديد يخلص. */
const VERSION = '4.5';
const SCOPE = (function(){
  try { return new URL(self.registration.scope).pathname.replace(/\//g, '_').replace(/^_$/, 'root'); }
  catch(_) { return 'root'; }
})();
const CACHE = 'rafiq-web-' + SCOPE + '-' + VERSION;
const SHELL = [
  './', 'index.html', 'styles.css', 'and.css', 'tokens.js', 'books.js', 'app.js',
  'manifest.webmanifest',
  'icon-180.png', 'icon-192.png', 'icon-32.png', 'icon-512.png', 'icon-512-maskable.png', 'apple-touch-icon.png',
  'fonts/Cairo-Variable.ttf', 'fonts/NotoKufiArabic-Regular.ttf', 'fonts/Amiri-Regular.ttf', 'fonts/NotoNaskhArabic-Regular.ttf', 'fonts/Tajawal-Bold.ttf', 'medals/rdi68.png', 'medals/rdi69.png', 'medals/rdi6a.png', 'medals/rdi6b.png', 'medals/rdi6c.png', 'medals/saw.png'
];
const DATA = ['data/qb1.js', 'data/qb2.js', 'data/qb3.js'];

async function broadcast(msg){
  try{
    const cs = await self.clients.matchAll({includeUncontrolled:true, type:'window'});
    cs.forEach(c => c.postMessage(msg));
  }catch(_){}
}
async function fillShell(){
  const c = await caches.open(CACHE);
  for(const u of SHELL){ await c.add(new Request(u, {cache:'reload'})); }
}
async function fillData(report){
  const c = await caches.open(CACHE);
  let done = 0;
  for(const f of DATA){
    if(await c.match(f)){ done++; if(report) report(done, DATA.length); continue; }
    try{ await c.add(new Request(f, {cache:'reload'})); done++; }catch(_){}
    if(report) report(done, DATA.length);
  }
  return done;
}
self.addEventListener('install', e => {
  e.waitUntil((async()=>{ await fillShell(); })());
});
self.addEventListener('activate', e => {
  e.waitUntil((async()=>{
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.indexOf('rafiq-web-' + SCOPE + '-') === 0 && k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
    broadcast({type:'activated', version:VERSION});
    await fillData((d,t)=> broadcast({type:'data', done:d, total:t}));
  })());
});
self.addEventListener('message', e => {
  const d = e.data || {};
  if(d.type === 'SKIP_WAITING') self.skipWaiting();
  if(d.type === 'status'){
    e.waitUntil(caches.open(CACHE).then(c => c.keys()).then(ks => {
      try{ e.source && e.source.postMessage({type:'status', version:VERSION, cached:ks.length}); }catch(_){}
    }));
  }
});
function cacheFirst(name, req){
  return caches.open(name).then(c => c.match(req, {ignoreSearch:true}).then(hit => hit || fetch(req).then(res => {
    if(res && res.ok && res.type !== 'opaque') c.put(req, res.clone()).catch(()=>{});
    return res;
  })));
}
self.addEventListener('fetch', e => {
  const req = e.request;
  if(req.method !== 'GET') return;
  let url;
  try { url = new URL(req.url); } catch(_) { return; }
  if(url.origin !== location.origin) return;
  // مسار المعاينة القديم /next/ بيحوّل للجذر: سيبه للشبكة بدل ما يخدمه من كاش التطبيق
  try {
    const scopePath = new URL(self.registration.scope).pathname;
    if(url.pathname.indexOf(scopePath + 'next/') === 0) return;
  } catch(_) {}
  if(req.mode === 'navigate'){
    e.respondWith(
      caches.open(CACHE).then(c => c.match(req, {ignoreSearch:true})
        .then(hit => hit || c.match('index.html'))
        .then(hit => hit || fetch(req))
      ).catch(()=> fetch(req))
    );
    return;
  }
  e.respondWith(cacheFirst(CACHE, req).catch(()=> caches.match(req, {ignoreSearch:true})));
});
