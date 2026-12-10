/* رفيق حفظ السنة — نواة نسخة الويب */
(function(){
const D = window.RAFIQ_DATA;
const VOLS = D.volumes;
const TOTAL = D.total_pages;
const KEY = 'rafiq_web_v1';
const DEF = {
  pages:{}, reading:{}, quiz:{answered:0,last:0},
  colors:{mem:'#498D3A', rev:'#D32F2F', unm:'#555555'},
  pref:{source:'auto'}, filesMeta:{}, font:{size:17, color:'#2b2b2b'}
};
let S = loadState();

function loadState(){
  try{
    const raw = JSON.parse(localStorage.getItem(KEY)||'{}');
    return Object.assign({}, DEF, raw, {
      colors:Object.assign({}, DEF.colors, raw.colors||{}),
      pref:Object.assign({}, DEF.pref, raw.pref||{}),
      font:Object.assign({}, DEF.font, raw.font||{}),
      pages:raw.pages||{}, reading:raw.reading||{}, filesMeta:raw.filesMeta||{},
      quiz:Object.assign({}, DEF.quiz, raw.quiz||{})
    });
  }catch(e){ return JSON.parse(JSON.stringify(DEF)); }
}
function save(){ try{ localStorage.setItem(KEY, JSON.stringify(S)); }catch(e){ toast('مساحة التخزين في المتصفح اتملّت'); } }

/* ---------- digits & dates ---------- */
const ARD = ['٠','١','٢','٣','٤','٥','٦','٧','٨','٩'];
const MONTHS = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
function ar(x){ return String(x).replace(/[0-9]/g, d => ARD[+d]); }
function pad2(n){ return String(n).padStart(2,'0'); }
function isoOf(d){ return d.getFullYear()+'-'+pad2(d.getMonth()+1)+'-'+pad2(d.getDate()); }
function todayISO(){ return isoOf(new Date()); }
function addDays(iso, n){ const p=iso.split('-').map(Number); const d=new Date(p[0],p[1]-1,p[2]); d.setDate(d.getDate()+n); return isoOf(d); }
function fmtDate(iso){
  if(!iso) return '';
  const p=iso.split('-').map(Number);
  return ar(p[2])+' '+MONTHS[p[1]-1]+' '+ar(p[0]);
}
function daysBetween(a,b){ const A=a.split('-').map(Number), B=b.split('-').map(Number); return Math.round((new Date(B[0],B[1]-1,B[2])-new Date(A[0],A[1]-1,A[2]))/86400000); }

/* ---------- progress model ---------- */
const REV_STEPS = [7,14,30,60,90];
function key(v,p){ return v+':'+p; }
function rec(v,p){ return S.pages[key(v,p)] || null; }
function statusOf(v,p){
  const r = rec(v,p);
  if(!r || !r.m) return 'unm';
  if(r.r && r.r <= todayISO()) return 'rev';
  return 'mem';
}
function markMem(list){
  const t = todayISO();
  list.forEach(k=>{
    const cur = S.pages[k] || {};
    S.pages[k] = {m: cur.m || t, r: t ? addDays(t, REV_STEPS[0]) : addDays(cur.m,7), n: cur.n||0};
  });
  save();
}
function markRev(list){
  const t = todayISO();
  list.forEach(k=>{
    const cur = S.pages[k] || {};
    const n = (cur.n||0)+1;
    S.pages[k] = {m: cur.m || t, r: addDays(t, REV_STEPS[Math.min(n, REV_STEPS.length-1)]), n:n};
  });
  save();
}
function stats(){
  let mem=0, rev=0;
  const t = todayISO();
  VOLS.forEach(v=>{
    for(let p=1;p<=v.pages;p++){
      const r = S.pages[key(v.num,p)];
      if(!r || !r.m) continue;
      if(r.r && r.r<=t) rev++; else mem++;
    }
  });
  return {mem, rev, unm: TOTAL-mem-rev, total:TOTAL, pct: Math.round((mem/TOTAL)*100)};
}
function lastMemDate(){
  let best='';
  for(const k in S.pages){ const r=S.pages[k]; if(r && r.m && r.m>best) best=r.m; }
  return best;
}
function dueItems(){
  const t = todayISO(); const out=[];
  VOLS.forEach(v=>{
    const pages=[];
    for(let p=1;p<=v.pages;p++){
      const r=S.pages[key(v.num,p)];
      if(r && r.m && r.r && r.r<=t) pages.push({p, r:r.r});
    }
    if(pages.length){
      const earliest = pages.map(x=>x.r).sort()[0];
      out.push({v:v.num, count:pages.length, date:earliest, pages:pages.map(x=>x.p)});
    }
  });
  out.sort((a,b)=> a.date<b.date?-1:1);
  return out;
}
function volMap(vnum){
  const ev = embeddedVolume(vnum);
  if(ev && ev.kitabs) return ev.kitabs;
  const v = VOLS[vnum-1];
  return (v && v.kitabs) || null;
}
function nextReview(){
  const t = todayISO(); let best='', count=0;
  VOLS.forEach(v=>{
    for(let p=1;p<=v.pages;p++){
      const r = S.pages[key(v.num,p)];
      if(!r || !r.m || !r.r || r.r<=t) continue;
      if(!best || r.r<best){ best=r.r; count=1; }
      else if(r.r===best) count++;
    }
  });
  return best ? {date:best, count:count} : null;
}
function kitabOf(vnum, page){
  const ks = volMap(vnum);
  if(!ks) return null;
  for(const k of ks){ if(page>=k.start_page && page<=k.end_page) return k; }
  return null;
}
function babOf(vnum, page, bi){
  const k = kitabOf(vnum, page);
  if(!k || !k.babs) return null;
  if(typeof bi === 'number' && k.babs[bi]) return k.babs[bi];
  for(const b of k.babs){ if(page>=b.start_page && page<=b.end_page) return b; }
  return k.babs[0] || null;
}

/* ---------- tiny utils ---------- */
function el(sel, root){ return (root||document).querySelector(sel); }
function esc(s){ return String(s).replace(/[&<>"]/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])); }
let toastT=null;
function toast(msg){
  const t = el('#toast'); t.textContent = msg; t.classList.add('on');
  clearTimeout(toastT); toastT = setTimeout(()=>t.classList.remove('on'), 2400);
}
function confirmBox(title, text, okLabel, cb, danger, hideCancel){
  const w = el('#modal'); el('#m-title').textContent = title; el('#m-text').textContent = text;
  el('#m-yes').textContent = okLabel || 'تأكيد';
  el('#m-yes').className = 'btn ' + (danger ? 'danger' : 'green');
  el('#m-no').style.display = hideCancel ? 'none' : '';
  w.hidden = false;
  const close = ()=>{ w.hidden = true; el('#m-yes').onclick=null; el('#m-no').onclick=null; };
  el('#m-no').onclick = close;
  el('#m-yes').onclick = ()=>{ close(); cb(); };
}

/* ---------- storage of files (IndexedDB) ---------- */
const idb = {
  db:null,
  open(){
    if(this.db) return Promise.resolve(this.db);
    return new Promise((res,rej)=>{
      const q = indexedDB.open('rafiq_files',1);
      q.onupgradeneeded = ()=>{ const db=q.result; if(!db.objectStoreNames.contains('files')) db.createObjectStore('files'); };
      q.onsuccess = ()=>{ this.db=q.result; res(q.result); };
      q.onerror = ()=>rej(q.error);
    });
  },
  async put(k,v){ const db=await this.open(); return new Promise((res,rej)=>{ const t=db.transaction('files','readwrite'); t.objectStore('files').put(v,k); t.oncomplete=()=>res(true); t.onerror=()=>rej(t.error); }); },
  async get(k){ const db=await this.open(); return new Promise((res,rej)=>{ const t=db.transaction('files','readonly'); const r=t.objectStore('files').get(k); r.onsuccess=()=>res(r.result); r.onerror=()=>rej(r.error); }); },
  async del(k){ const db=await this.open(); return new Promise((res,rej)=>{ const t=db.transaction('files','readwrite'); t.objectStore('files').delete(k); t.oncomplete=()=>res(true); t.onerror=()=>rej(t.error); }); },
  async keys(){ const db=await this.open(); return new Promise((res,rej)=>{ const t=db.transaction('files','readonly'); const r=t.objectStore('files').getAllKeys(); r.onsuccess=()=>res(r.result); r.onerror=()=>rej(r.error); }); }
};

/* ---------- docx (zip) text extraction ---------- */
function u16(dv,o){ return dv.getUint16(o,true); }
function u32(dv,o){ return dv.getUint32(o,true); }
async function inflateRaw(bytes){
  if(typeof DecompressionStream === 'undefined') throw new Error('no-inflate');
  const ds = new DecompressionStream('deflate-raw');
  const src = new Blob([bytes]).stream();
  const reader = src.pipeThrough(ds).getReader();
  const chunks = []; let total = 0;
  for(;;){
    const {done, value} = await reader.read();
    if(done) break;
    chunks.push(value); total += value.length;
  }
  const out = new Uint8Array(total);
  let at = 0;
  chunks.forEach(c=>{ out.set(c, at); at += c.length; });
  return out;
}
async function docxParagraphs(file){
  const buf = new Uint8Array(await file.arrayBuffer());
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  let eocd = -1;
  for(let i=buf.length-22; i>=0 && i>buf.length-70000; i--){ if(u32(dv,i)===0x06054b50){ eocd=i; break; } }
  if(eocd<0) throw new Error('not-zip');
  const count = u16(dv, eocd+10);
  let off = u32(dv, eocd+16);
  let target=null;
  for(let i=0;i<count;i++){
    if(u32(dv,off)!==0x02014b50) break;
    const method=u16(dv,off+10), csize=u32(dv,off+20);
    const nl=u16(dv,off+28), xl=u16(dv,off+30), cl=u16(dv,off+32), lho=u32(dv,off+42);
    const name = new TextDecoder().decode(buf.subarray(off+46, off+46+nl));
    if(name==='word/document.xml') target={method, lho, csize};
    off += 46+nl+xl+cl;
  }
  if(!target) throw new Error('no-document-xml');
  const nl = u16(dv, target.lho+26), xl = u16(dv, target.lho+28);
  const start = target.lho+30+nl+xl;
  let data = buf.subarray(start, start + target.csize);
  if(target.method===8) data = await inflateRaw(data);
  else if(target.method!==0) throw new Error('zip-method');
  const xml = new TextDecoder('utf-8').decode(data);
  return xmlToParagraphs(xml);
}
function xmlToParagraphs(xml){
  const out=[];
  const parts = xml.split(/<w:p[ >]/);
  for(let i=1;i<parts.length;i++){
    let seg = parts[i];
    const end = seg.indexOf('</w:p>');
    if(end>=0) seg = seg.slice(0,end);
    if(/<w:tab\/>/.test(seg)) seg = seg.replace(/<w:tab\/>/g,' ');
    const texts = [...seg.matchAll(/<w:t[^>]*>([\s\S]*?)<\/w:t>/g)].map(m=>m[1]);
    out.push(texts.join('')
      .replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>')
      .replace(/&quot;/g,'"').replace(/&apos;/g,"'"));
  }
  return out;
}

/* ---------- تقسيم صارم بعلامة [[صفحة N]] ---------- */
function norm(s){
  return String(s||'')
    .replace(/[\u064B-\u0652\u0670\u0640]/g,'')
    .replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه')
    .replace(/[^\u0621-\u064A0-9]/g,' ')
    .replace(/\s+/g,' ').trim();
}
function toNum(s){
  return +String(s).replace(/[\u0660-\u0669]/g, d=>String(d.charCodeAt(0)-0x0660));
}
const MARK_AR = /^\[\[\s*صفحة\s*([\u0660-\u0669]{1,4})\s*\]\]$/;
const MARK_EN = /^\[\[\s*صفحة\s*([0-9]{1,4})\s*\]\]$/;
function paginateStrict(paras, expected){
  const marks=[]; let latin=0;
  paras.forEach((t,i)=>{
    const s = String(t).trim();
    if(!s) return;
    const m = s.match(MARK_AR);
    if(m){ marks.push({i, n: toNum(m[1])}); return; }
    if(MARK_EN.test(s)) latin++;
  });
  if(!marks.length){
    if(latin) return {error:'العلامات مكتوبة بأرقام إنجليزية. المطلوب [[صفحة ١٢]] بالأرقام العربية.'};
    return {error:`مفيش علامة صفحة. المطلوب ${ar(expected)} علامة بالشكل [[صفحة ١]] لحد [[صفحة ${ar(expected)}]]، في آخر كل صفحة.`};
  }
  if(marks.length !== expected){
    return {error:`لقيت ${ar(marks.length)} علامة والمطلوب ${ar(expected)}.`};
  }
  for(let k=0;k<marks.length;k++){
    if(marks[k].n !== k+1){
      return {error:`أرقام العلامات مش متسلسلة من ١ لـ${ar(expected)}: العلامة رقم ${ar(k+1)} مكتوب فيها ${ar(marks[k].n)}.`};
    }
  }
  const pages=[]; let start=0;
  marks.forEach((m,k)=>{
    pages.push({n:k+1, text: paras.slice(start, m.i).join('\n').trim()});
    start = m.i+1;
  });
  const tail = paras.slice(start).join('\n').trim();
  if(tail) return {error:`في نص بعد آخر علامة (${ar(expected)}) مش تابع لصفحة.`};
  const empty = pages.find(p=>!p.text);
  if(empty) return {error:`صفحة ${ar(empty.n)} فاضية في الملف.`};
  return {pages};
}
function findVolumeStart(texts, v){
  const want = norm(v.title), alt = norm('المجلد '+v.num);
  for(let i=0;i<texts.length;i++){
    const t = texts[i].trim();
    if(!t || t.length>90) continue;
    const n = norm(t);
    if(n && (n===want || n.indexOf(want)===0)) return i;
  }
  for(let i=0;i<texts.length;i++){ if(norm(texts[i])===alt) return i; }
  return -1;
}
function splitWordToVolumes(paras){
  const texts = paras.map(p=>String(p).trim());
  const starts = VOLS.map(v=>findVolumeStart(texts, v));
  const missing = [];
  starts.forEach((s,i)=>{ if(s<0) missing.push(VOLS[i].num); });
  if(missing.length){
    return {ok:false, error:`مش لاقي عنوان ${missing.length>1?'المجلدات':'المجلد'} ${missing.map(n=>ar(n)).join('، ')} في الملف. العنوان لازم يكون زي «المتفق عليه — الجزء الأول» أو سطر «المجلد ١».`};
  }
  for(let i=1;i<starts.length;i++){
    if(starts[i] <= starts[i-1]) return {ok:false, error:`ترتيب المجلدات مش صح: المجلد ${ar(VOLS[i].num)} جاي قبل المجلد ${ar(VOLS[i-1].num)}.`};
  }
  const volumes=[], problems=[];
  starts.forEach((s,i)=>{
    const v = VOLS[i];
    const end = (i+1<starts.length)? starts[i+1] : texts.length;
    const chunk = texts.slice(s+1, end);
    while(chunk.length && !chunk[chunk.length-1]) chunk.pop();
    const res = paginateStrict(chunk, v.pages);
    if(res.error) problems.push(`المجلد ${ar(v.num)} (${ar(v.pages)} صفحة): ${res.error}`);
    else volumes.push({num:v.num, pages:res.pages});
  });
  if(problems.length){
    const shown = problems.slice(0,3).join('\n');
    const rest = problems.length>3 ? `\n…ونفس المشكلة في ${ar(problems.length-3)} مجلد تاني.` : '';
    return {ok:false, error: shown + rest};
  }
  const total = volumes.reduce((a,v)=>a+v.pages.length,0);
  if(total !== TOTAL) return {ok:false, error:`مجموع الصفحات ${ar(total)} والمطلوب ${ar(TOTAL)}.`};
  return {ok:true, volumes, totalPages: total};
}

/* ---------- embedded (bundled) source ---------- */
function embedded(){ return window.RAFIQ_EMBEDDED || null; }
function embeddedMeta(n){
  const E = embedded();
  if(!E || !E.volumes) return null;
  return E.volumes[String(n)] || E.volumes[n] || null;
}
function embeddedVolume(n){
  const E = embedded();
  if(!E || !E._loaded) return null;
  return E._loaded[n] || E._loaded[String(n)] || null;
}
async function ensureVolume(n){
  const have = embeddedVolume(n);
  if(have) return have;
  const E = embedded();
  if(!E || typeof E.load !== 'function') return null;
  return await E.load(n);
}
function wordVolumes(){ return window.__wordVolumes || null; }
async function loadWord(){
  if(window.__wordVolumes) return window.__wordVolumes;
  const saved = await idb.get('word');
  if(saved && saved.volumes){ window.__wordVolumes = saved; return saved; }
  return null;
}

/* ---------- router ---------- */
const routes=[];
function register(re, fn){ routes.push({re, fn}); }
let current = null;
function parse(hash){
  const h = (hash||'').replace(/^#/,'') || '/';
  const parts = h.split('?')[0].split('/').filter(Boolean);
  const q = {}; const qi = h.indexOf('?');
  if(qi>=0) h.slice(qi+1).split('&').forEach(kv=>{ const [k,v]=kv.split('='); q[k]=decodeURIComponent(v||''); });
  return {parts, q, hash:h};
}
function go(hash){
  if(location.hash === hash) render(); else location.hash = hash;
}
function setHeader(title, back){
  el('#title').textContent = title;
  el('#btn-back').classList.toggle('hidden', !back);
  el('#btn-menu').classList.toggle('hidden', !!back);
  el('#btn-back').onclick = ()=> back ? history.back() : go('#/');
}
function loadScreensB(){
  if(window.__screensBLoaded) return Promise.resolve();
  if(window.__screensBP) return window.__screensBP;
  window.__screensBP = new Promise((res, rej)=>{
    const s = document.createElement('script');
    s.src = 'screens-b.js?v=3';
    s.onload = ()=>{ window.__screensBLoaded = true; res(); };
    s.onerror = ()=>{ window.__screensBP = null; rej(new Error('مش قادر أحمّل باقي الشاشات')); };
    document.head.appendChild(s);
  });
  return window.__screensBP;
}
function findRoute(hash){
  for(const r of routes){
    const m = hash.split('?')[0].match(r.re);
    if(m) return {r, params:m.slice(1)};
  }
  return null;
}
async function render(){
  const ctx = parse(location.hash);
  let found = findRoute(ctx.hash);
  if(!found && !window.__screensBLoaded){
    try{ await loadScreensB(); found = findRoute(ctx.hash); }catch(e){}
  }
  if(!found){ go('#/'); return; }
  const match = found.r, params = found.params;
  current = {ctx, params};
  const view = el('#view');
  view.scrollTop = 0;
  let out;
  try{ out = await match.fn(...params); }
  catch(err){ out = {title:'خطأ', html:'<div class="empty">حصل خطأ في الشاشة: '+esc(err.message)+'</div>'}; }
  if(!out) return;
  setHeader(out.title || 'رفيق حفظ السنة', out.back || null);
  view.innerHTML = '<div class="rwrap">'+out.html+'</div>';
  const root = view.firstElementChild;
  if(out.mount) out.mount(root);
  applyColors();
}

/* ---------- colors ---------- */
function applyColors(){
  const r = document.documentElement.style;
  r.setProperty('--c-mem', S.colors.mem);
  r.setProperty('--c-rev', S.colors.rev);
  r.setProperty('--c-unm', S.colors.unm);
}

/* ---------- drawer ---------- */
function initDrawer(){
  const wrap = el('#drawer-wrap');
  el('#btn-menu').onclick = ()=>{ wrap.hidden = false; };
  wrap.addEventListener('click', e=>{
    if(e.target.closest('[data-close-drawer]') || e.target.closest('[data-go]')){
      wrap.hidden = true;
      const g = e.target.closest('[data-go]');
      if(g){ const h = g.getAttribute('data-go'); setTimeout(()=>go(h),0); }
    }
  });
}

/* ---------- demo seed (?demo=1) ---------- */
function seedDemo(){
  const t = todayISO();
  const plan = {1:48, 2:22, 3:14, 5:9, 7:6, 8:4, 9:3, 10:2, 11:2, 12:1};
  Object.keys(plan).forEach(v=>{
    for(let p=1; p<=plan[v]; p++){
      const mem = addDays(t, -((p%12)+1));
      const due = (p%4===0) ? addDays(t, -(p%3)) : addDays(mem, 7);
      S.pages[key(+v,p)] = {m:mem, r:due, n: p%9===0?1:0};
    }
  });
  S.reading = {1:48, 2:22, 7:6};
  S.quiz = {answered:36, last:12};
  save();
}

window.R = {
  D, VOLS, TOTAL, S, save, get state(){ return S; },
  ar, pad2, isoOf, todayISO, addDays, fmtDate, daysBetween,
  key, rec, statusOf, markMem, markRev, stats, lastMemDate, dueItems, nextReview, kitabOf, babOf, volMap,
  el, esc, toast, confirmBox, idb,
  docxParagraphs, splitWordToVolumes, norm,
  embedded, embeddedMeta, embeddedVolume, ensureVolume, wordVolumes, loadWord, loadScreensB,
  register, go, render, applyColors, setHeader,
  seedDemo, initDrawer, REV_STEPS
};
})();
