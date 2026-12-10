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

function dueList(){
  const t = todayISO(); const out=[];
  VOLS.forEach(v=>{
    for(let p=1;p<=v.pages;p++){
      const r=S.pages[key(v.num,p)];
      if(r && r.m && r.r && r.r<=t) out.push({v:v.num, p:p, date:r.r});
    }
  });
  out.sort((a,b)=> a.date<b.date?-1:(a.date>b.date?1:(a.v-b.v||a.p-b.p)));
  return out;
}
function nextPlan(){
  const t = todayISO(); let best='';
  VOLS.forEach(v=>{ for(let p=1;p<=v.pages;p++){ const r=S.pages[key(v.num,p)]; if(r&&r.m&&r.r&&r.r>t){ if(!best||r.r<best) best=r.r; } } });
  if(!best) return null;
  const groups=[];
  VOLS.forEach(v=>{
    const pages=[];
    for(let p=1;p<=v.pages;p++){ const r=S.pages[key(v.num,p)]; if(r&&r.m&&r.r===best) pages.push(p); }
    if(pages.length) groups.push({v:v.num, pages:pages});
  });
  return {date:best, groups:groups, count:groups.reduce((a,g)=>a+g.pages.length,0)};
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


/* ---------- أيقونات Material ---------- */
/* أيقونات SVG مدمجة — مفيش اعتماد على تحميل خط أيقونات */
const ICONS = {
  home:['M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z'],
  library_books:['M4 6H2v14a2 2 0 002 2h14v-2H4V6zm16-4H8a2 2 0 00-2 2v12a2 2 0 002 2h12a2 2 0 002-2V4a2 2 0 00-2-2zm-1 9H9V9h10v2zm-4 4H9v-2h6v2zm4-8H9V5h10v2z'],
  folder:['M10 4H4a2 2 0 00-2 2v12a2 2 0 002 2h16a2 2 0 002-2V8a2 2 0 00-2-2h-8l-2-2z'],
  settings:['M19.14 12.94c.04-.3.06-.61.06-.94s-.02-.64-.07-.94l2.03-1.58a.49.49 0 00.12-.61l-1.92-3.32a.49.49 0 00-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54a.48.48 0 00-.48-.41h-3.84a.48.48 0 00-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96a.49.49 0 00-.59.22L2.74 8.87a.49.49 0 00.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58a.49.49 0 00-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32a.49.49 0 00-.12-.61l-2.01-1.58zM12 15.6A3.6 3.6 0 1112 8.4a3.6 3.6 0 010 7.2z'],
  calendar_month:['M20 3h-1V1h-2v2H7V1H5v2H4a2 2 0 00-2 2v16a2 2 0 002 2h16a2 2 0 002-2V5a2 2 0 00-2-2zm0 18H4V8h16v13z'],
  menu_book:['M21 5c-1.11-.35-2.33-.5-3.5-.5-1.95 0-4.05.4-5.5 1.5-1.45-1.1-3.55-1.5-5.5-1.5S2.45 4.9 1 6v14.65c0 .25.25.5.5.5.1 0 .15-.05.25-.05C3.1 20.45 5.05 20 6.5 20c1.95 0 4.05.4 5.5 1.5 1.35-.85 3.8-1.5 5.5-1.5 1.65 0 3.35.3 4.75 1.05.1.05.15.05.25.05.25 0 .5-.25.5-.5V6c-.6-.45-1.25-.75-2-1zm0 13.5c-1.1-.35-2.3-.5-3.5-.5-1.7 0-4.15.65-5.5 1.5V8c1.35-.85 3.8-1.5 5.5-1.5 1.2 0 2.4.15 3.5.5v11.5z'],
  star:['M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z'],
  share:['M18 16.08c-.76 0-1.44.3-1.96.77L8.91 12.7c.05-.23.09-.46.09-.7s-.04-.47-.09-.7l7.05-4.11c.54.5 1.25.81 2.04.81a3 3 0 100-6 3 3 0 00-3 3c0 .24.04.47.09.7L8.04 9.81A3 3 0 106 15c.79 0 1.5-.31 2.04-.81l7.12 4.16c-.05.21-.08.43-.08.65a2.92 2.92 0 105.84 0A2.92 2.92 0 0018 16.08z'],
  person:['M12 12a4 4 0 100-8 4 4 0 000 8zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z'],
  edit:['M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a1 1 0 000-1.41l-2.34-2.34a1 1 0 00-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z'],
  date_range:['M9 11H7v2h2v-2zm4 0h-2v2h2v-2zm4 0h-2v2h2v-2zm2-7h-1V2h-2v2H8V2H6v2H5a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2V6a2 2 0 00-2-2zm0 16H5V9h14v11z'],
  update:['M21 10.12h-6.78l2.74-2.82A7.9 7.9 0 0012 5a8 8 0 00-7.9 7H2a10 10 0 0117.1-6.9L21 3v7.12zM3 13.88h6.78l-2.74 2.82A7.9 7.9 0 0012 19a8 8 0 007.9-7H22a10 10 0 01-17.1 6.9L3 21v-7.12z'],
  notifications:['M12 22a2 2 0 002-2h-4a2 2 0 002 2zm6-6v-5a6 6 0 00-5-5.91V4a1 1 0 00-2 0v1.09A6 6 0 006 11v5l-2 2v1h16v-1l-2-2z'],
  access_time:['M12 2a10 10 0 100 20 10 10 0 000-20zm0 18a8 8 0 110-16 8 8 0 010 16zm.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67V7z'],
  translate:['M12.87 15.07l-2.54-2.51.03-.03A17.5 17.5 0 0014.07 6H17V4h-7V2H8v2H1v2h11.17A15 15 0 019 11.35 15 15 0 016.69 8h-2A17 17 0 007.67 12.56L2.58 17.58 4 19l5-5 3.11 3.11.76-2.04zM18.5 10h-2L12 22h2l1.12-3h4.75L21 22h2l-4.5-12zm-2.62 7l1.62-4.33L19.12 17h-3.24z'],
  dark_mode:['M12 3a9 9 0 109 9c0-.46-.04-.92-.1-1.36A5.99 5.99 0 0112 3z'],
  light_mode:['M12 7a5 5 0 100 10 5 5 0 000-10zm0-5h.01M12 17v5M2 12h3M19 12h3M4.9 4.9L7 7M17 17l2.1 2.1M19.1 4.9L17 7M7 17l-2.1 2.1','stroke'],
  nights_stay:['M12.3 4.9a8 8 0 106.8 12.3 6.5 6.5 0 01-6.8-12.3z'],
  palette:['M12 3a9 9 0 000 18c1.1 0 2-.9 2-2 0-.5-.2-1-.5-1.3-.3-.4-.5-.8-.5-1.2 0-1.1.9-2 2-2h2.3c2.1 0 3.7-1.6 3.7-3.7C21 6.9 17 3 12 3zM6.5 12a1.5 1.5 0 110-3 1.5 1.5 0 010 3zm3-4a1.5 1.5 0 110-3 1.5 1.5 0 010 3zm5 0a1.5 1.5 0 110-3 1.5 1.5 0 010 3zm3 4a1.5 1.5 0 110-3 1.5 1.5 0 010 3z'],
  info:['M12 2a10 10 0 100 20 10 10 0 000-20zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z'],
  storage:['M4 4h16a1 1 0 011 1v5H3V5a1 1 0 011-1zm0 10h16a1 1 0 011 1v5a1 1 0 01-1 1H4a1 1 0 01-1-1v-5a1 1 0 011-1zm14 1.5a1.2 1.2 0 100 2.4 1.2 1.2 0 000-2.4zM7 6v2h2V6H7z'],
  verified:['M12 2l2.4 2.4 3.3-.5.5 3.3L21 9.6 19.4 12 21 14.4l-2.8 2.4-.5 3.3-3.3-.5L12 22l-2.4-2.4-3.3.5-.5-3.3L3 14.4 4.6 12 3 9.6l2.8-2.4.5-3.3 3.3.5L12 2zm-1.2 13.2l5-5-1.4-1.4-3.6 3.6-1.6-1.6-1.4 1.4 3 3z'],
  download:['M12 3v10l3.5-3.5 1.4 1.4L12 17l-4.9-6.1 1.4-1.4L12 13V3zM5 19h14v2H5z'],
  restart_alt:['M12 5V1L7 6l5 5V7a5 5 0 11-5 5H5a7 7 0 107-7z'],
  system_update:['M17 1H7a2 2 0 00-2 2v18a2 2 0 002 2h10a2 2 0 002-2V3a2 2 0 00-2-2zm-5 20a1 1 0 110-2 1 1 0 010 2zm1-5h-2V9h2v7zm0-9h-2V5h2v2z'],
  send:['M2 21l21-9L2 3v7l15 2-15 2v7z'],
  play_arrow:['M8 5v14l11-7z'],
  file_upload:['M9 16h6v-6h4l-7-7-7 7h4v6zm-4 2h14v2H5v-2z'],
  check_circle:['M12 2a10 10 0 100 20 10 10 0 000-20zm-2 15l-5-5 1.4-1.4L10 14.2l7.6-7.6L19 8l-9 9z'],
  check:['M9 16.2L4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z'],
  more_vert:['M12 8a2 2 0 100-4 2 2 0 000 4zm0 2a2 2 0 100 4 2 2 0 000-4zm0 6a2 2 0 100 4 2 2 0 000-4z'],
  arrow_drop_down:['M7 10l5 5 5-5z'],
  search:['M15.5 14h-.79l-.28-.27A6.47 6.47 0 0016 9.5 6.5 6.5 0 109.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0A4.5 4.5 0 1114 9.5 4.49 4.49 0 019.5 14z'],
  chevron_right:['M9 5l7 7-7 7','stroke'],
  chevron_left:['M15 5l-7 7 7 7','stroke'],
  menu:['M3 6h18M3 12h18M3 18h18','stroke'],
  close:['M6 6l12 12M18 6L6 18','stroke'],
  arrow_back:['M15 5l-7 7 7 7','stroke']
};
function icon(name, size, cls, color){
  if(cls && /^#|^var\(/.test(cls) && !color){ color = cls; cls = ''; }
  const it = ICONS[name];
  const s = size || 24;
  const st = color ? 'color:'+color+';' : '';
  if(!it) return `<span class="ico" style="width:${s}px;height:${s}px;${st}"></span>`;
  const stroke = it[1] === 'stroke';
  const body = it[0].split('M').filter(Boolean).map(d=>`<path d="M${d}"${stroke?' fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"':''}/>`).join('');
  return `<svg class="ico ${cls||''}" viewBox="0 0 24 24" width="${s}" height="${s}" style="${st}" aria-hidden="true"${stroke?'':' fill="currentColor"'}>${body}</svg>`;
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
function setHeader(title, back, onSearch){
  el('#title').textContent = title;
  el('#btn-back').classList.toggle('hidden', !back);
  el('#btn-menu').classList.toggle('hidden', !!back);
  el('#btn-back').onclick = ()=> back ? history.back() : go('#/');
  const sb = el('#btn-search');
  if(sb){ sb.classList.toggle('hidden', !onSearch); sb.onclick = onSearch || null; }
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
  setHeader(out.title || 'رفيق حفظ السنة', out.back || null, out.search || null);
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

function buildDrawer(){
  const d = el('#drawer');
  if(!d || d.getAttribute('data-built')) return;
  const items = [
    ['home','الرئيسية','#455A64','#/'],
    ['library_books','تصفح وقراءة المجلدات','#00695C','#/browse'],
    ['send','روابط مهمة (الصوتيات والشروح)','#229ED9','#/links'],
    ['check','تسجيل الحفظ أو المراجعة','mem','#/actions'],
    ['date_range','جدول المراجعة','sub','#/review'],
    ['folder','الملفات','#00695C','#/files'],
    ['settings','إعدادات','#6D4C41','#/settings'],
    ['calendar_month','تقدير تاريخ الختم','#C62828','#/khatm'],
    ['menu_book','فضل حفظ السنة','#5D4037','#/merits'],
    ['star','تقييم البرنامج','#F9A825','rate'],
    ['share','ارسال البرنامج','#C62828','share']
  ];
  d.innerHTML = '<div class="dr-head">رفيق حفظ السُّنَّة</div>' + items.map(([ic,label,tint,go])=>{
    const col = tint==='mem'? 'var(--mem)' : tint==='sub'? 'var(--sub)' : tint;
    return `<a class="dr-i" data-nav="${go}">${icon(ic,26,'',col)}<span>${label}</span></a>`;
  }).join('');
  d.setAttribute('data-built','1');
  d.addEventListener('click', e=>{
    const a = e.target.closest('[data-nav]'); if(!a) return;
    const go = a.getAttribute('data-nav');
    el('#drawer-wrap').hidden = true;
    if(go==='rate'){ window.open('https://play.google.com/store/apps/details?id=com.hazem.rafiqalsunnah','_blank'); return; }
    if(go==='share'){
      const data={title:'رفيق حفظ السنة', text:'رفيق حفظ السنة — حفظ ومراجعة السنة النبوية', url:location.href};
      if(navigator.share) navigator.share(data).catch(()=>{}); else { navigator.clipboard && navigator.clipboard.writeText(location.href); toast('اتنسخ اللينك'); }
      return;
    }
    setTimeout(()=>go_route(go),0);
  });
}
function go_route(h){ go(h); }
function initDrawer(){
  const wrap = el('#drawer-wrap');
  buildDrawer();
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



/* ---------------- offline والتحديثات (الشغل كله في الـservice worker) ---------------- */
const OFF = {version:'', done:0, total:VOLS.length, ready:false, waiting:false, checked:false};
function offBadge(){
  const n = OFF.done, t = OFF.total || VOLS.length, pct = Math.round(n/Math.max(1,t)*100);
  if(OFF.ready) return `<div class="off-badge ok" data-off-badge><span class="ic">✓</span><span>متاح أوفلاين — كل المجلدات محفوظة على جهازك</span></div>`;
  if(n > 0) return `<div class="off-badge run" data-off-badge><div class="tx"><span class="ic">↓</span><span>بيتحمّل للاستخدام أوفلاين… ${ar(n)} من ${ar(t)}</span></div><i style="width:${pct}%"></i></div>`;
  return `<div class="off-badge idle" data-off-badge><div class="tx"><span class="ic">↓</span><span>بيتجهّز للاستخدام أوفلاين… ${ar(n)} من ${ar(t)}</span></div><i style="width:0%"></i></div>`;
}
function refreshOffBadges(){
  document.querySelectorAll('[data-offline-slot]').forEach(el=>{ el.innerHTML = offBadge(); });
}
function applyOffMsg(m){
  if(!m || !m.type) return;
  if(m.type === 'pv'){ OFF.done = m.done|0; OFF.total = m.total|0; OFF.ready = OFF.done >= OFF.total; refreshOffBadges(); }
  else if(m.type === 'status'){ OFF.version = m.version || OFF.version; OFF.done = m.done|0; OFF.total = m.total|0; OFF.ready = OFF.done >= OFF.total; refreshOffBadges(); }
  else if(m.type === 'activated'){ OFF.version = m.version || OFF.version; }
}
if('serviceWorker' in navigator){
  navigator.serviceWorker.addEventListener('message', e=> applyOffMsg(e.data));
}
async function offRefresh(){
  try{
    const reg = await navigator.serviceWorker.getRegistration();
    if(reg){
      OFF.waiting = !!(reg.waiting && navigator.serviceWorker.controller);
      const sw = navigator.serviceWorker.controller || reg.active;
      if(sw){
        const ch = new MessageChannel();
        const got = new Promise(res=>{ ch.port1.onmessage = ev=>res(ev.data); setTimeout(()=>res(null), 2000); });
        sw.postMessage({type:'status'}, [ch.port2]);
        const d = await got; if(d) applyOffMsg(d);
      }
    }
  }catch(_){}
  OFF.checked = true;
  refreshOffBadges();
  return OFF;
}
function swHandle(){
  return navigator.serviceWorker.getRegistration().then(reg => navigator.serviceWorker.controller || (reg && reg.active)).catch(()=> null);
}
async function clearOffline(){
  const sw = await swHandle();
  if(sw) sw.postMessage({type:'clear-pv'});
  OFF.done = 0; OFF.ready = false; refreshOffBadges();
}
async function needVolume(n){
  const sw = await swHandle();
  if(sw) sw.postMessage({type:'need', n:+n});
}
async function precacheNow(){
  const sw = await swHandle();
  if(sw) sw.postMessage({type:'precache'});
  setTimeout(offRefresh, 500);
}
async function applyUpdate(){
  const reg = await navigator.serviceWorker.getRegistration().catch(()=> null);
  if(reg && reg.waiting){
    navigator.serviceWorker.addEventListener('controllerchange', ()=> location.reload(), {once:true});
    reg.waiting.postMessage({type:'SKIP_WAITING'});
  } else {
    location.reload();
  }
}

function bootShell(){
  if(window.__shellBooted) return;
  window.__shellBooted = true;
  initDrawer();
  document.addEventListener('click', e=>{
    const g = e.target.closest('[data-go]');
    if(g && !e.target.closest('.drawer')){ e.preventDefault(); go(g.getAttribute('data-go')); }
  });
  window.addEventListener('hashchange', render);
  if(!location.hash) location.hash = '#/';
  render();
}

window.R = {
  D, VOLS, TOTAL, S, save, get state(){ return S; },
  ar, pad2, isoOf, todayISO, addDays, fmtDate, daysBetween,
  key, rec, statusOf, markMem, markRev, stats, lastMemDate, dueItems, dueList, nextPlan, nextReview, kitabOf, babOf, volMap,
  el, esc, toast, confirmBox, idb, icon,
  docxParagraphs, splitWordToVolumes, norm,
  embedded, embeddedMeta, embeddedVolume, ensureVolume, wordVolumes, loadWord, loadScreensB,
  register, go, render, applyColors, setHeader,
  seedDemo, initDrawer, bootShell, REV_STEPS,
  offBadge, offRefresh, clearOffline, precacheNow, needVolume, applyUpdate, OFF
};
})();
