/* رفيق حفظ السنة — service worker
   النسخة بتتبدّل كلها مرة واحدة: الكاش الجديد يتكوّن كامل (واجهة + مجلدات) قبل التفعيل،
   والقديم يفضل شغال لحد ما الجديد يخلص. لو التحميل قطع، القديم يفضل زي ما هو.
   زوّد VERSION مع كل نشرة، وزوّد PV_VERSION لما ملفات المجلدات نفسها تتغير. */
const VERSION = '2.7';
const PV_VERSION = 'v1';
const CACHE = 'rafiq-web-' + VERSION;   // واجهة التطبيق
const PV_CACHE = 'rafiq-pv-' + PV_VERSION; // ملفات المجلدات (٩ ميجا تقريبًا)
const SHELL = [
  './', 'index.html', 'styles.css', 'and.css', 'tokens.js', 'data.js', 'books.js', 'embedded.js',
  'core.js', 'screens-a.js', 'screens-b.js', 'manifest.webmanifest',
  'icon-180.png', 'icon-192.png', 'icon-32.png', 'icon-512.png', 'icon-512-maskable.png', 'apple-touch-icon.png',
  'fonts/naskh400.woff2', 'fonts/naskh700.woff2'
];
const PV = ['pv1.js','pv2.js','pv3.js','pv4.js','pv5.js','pv6.js','pv7.js','pv8.js','pv9.js','pv10.js','pv11.js','pv12.js'];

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

async function pvHave(c, f){ return !!(await c.match(f)); }

async function fillPv(report){
  const c = await caches.open(PV_CACHE);
  let done = 0;
  for(const f of PV){ if(await pvHave(c, f)) done++; }
  if(report) report(done, PV.length);
  // دفعات صغيرة (٣ مجلدات) عشان القارئ يبقى شغال بأول ما ينزل أول مجلد
  for(let i=0; i<PV.length; i+=3){
    const batch = PV.slice(i, i+3);
    for(const f of batch){
      if(await pvHave(c, f)) continue;
      try{ await c.add(new Request(f, {cache:'reload'})); }catch(_){ /* نكمل الباقي */ }
      done = 0;
      for(const g of PV){ if(await pvHave(c, g)) done++; }
      if(report) report(done, PV.length);
    }
    await new Promise(r=>setTimeout(r, 150));
  }
  return done;
}

async function fetchOne(n){
  const f = 'pv' + n + '.js';
  if(PV.indexOf(f) < 0) return;
  const c = await caches.open(PV_CACHE);
  if(await pvHave(c, f)) return;
  try{ await c.add(new Request(f, {cache:'reload'})); }catch(_){}
}

async function pvStatus(){
  let done = 0;
  try{
    const c = await caches.open(PV_CACHE);
    for(const f of PV){ if(await c.match(f)) done++; }
  }catch(_){}
  return {type:'status', version:VERSION, done, total:PV.length, cache:CACHE};
}

self.addEventListener('install', e => {
  e.waitUntil((async()=>{
    // الواجهة بس في الأول — لازم تنجح كلها، أي فشل يخلّي النسخة القديمة شغالة زي ما هي
    await fillShell();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async()=>{
    const keys = await caches.keys();
    // ممنوع نمسح غير نسخ الواجهة القديمة، وبعد ما الجديدة بقت كاملة
    await Promise.all(keys.filter(k => k.indexOf('rafiq-web-') === 0 && k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
    broadcast({type:'activated', version:VERSION});
    // بعد التفعيل: نزّل المجلدات في الخلفية على دفعات
    await fillPv((d,t)=> broadcast({type:'pv', done:d, total:t}));
  })());
});

self.addEventListener('message', e => {
  const d = e.data || {};
  const reply = m => { try{ e.source && e.source.postMessage(m); }catch(_){} };
  if(d.type === 'SKIP_WAITING'){ self.skipWaiting(); return; }
  if(d.type === 'status'){ e.waitUntil(pvStatus().then(reply)); return; }
  if(d.type === 'clear-pv'){ e.waitUntil(caches.delete(PV_CACHE).then(()=> reply({type:'pv', done:0, total:PV.length}))); return; }
  if(d.type === 'need'){ e.waitUntil(fetchOne(d.n|0).then(()=> pvStatus().then(reply))); return; }
  if(d.type === 'precache'){
    e.waitUntil(fillPv((done,total)=>{ broadcast({type:'pv', done, total}); }).then(()=> reply({type:'pv', done:PV.length, total:PV.length})).catch(()=> reply({type:'pv-error'})));
    return;
  }
});

function cacheFirst(cacheName, req){
  return caches.open(cacheName).then(c => c.match(req, {ignoreSearch:true}).then(hit => hit || fetch(req).then(res => {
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

  // ملفات المجلدات
  if(/\/pv\d+\.js$/.test(url.pathname)){
    e.respondWith(cacheFirst(PV_CACHE, req).catch(()=> caches.match(req,{ignoreSearch:true})));
    return;
  }

  // الصفحة والواجهة: من كاش النسخة الحالية — مفيش خلط بين نسختين
  if(req.mode === 'navigate'){
    e.respondWith(
      caches.open(CACHE).then(c => c.match(req, {ignoreSearch:true})
        .then(hit => hit || c.match('index.html'))
        .then(hit => hit || fetch(req))
      ).catch(()=> fetch(req))
    );
    return;
  }

  e.respondWith(cacheFirst(CACHE, req).catch(()=> caches.match(req,{ignoreSearch:true})));
});
