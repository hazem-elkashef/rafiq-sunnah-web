/* رفيق حفظ السنة — نسخة الويب 1.4.66
   ثلاث كتب (الأربعون النووية · رياض الصالحين · عمدة الأحكام) ووحدة حفظ: حديث أو صفحة تطبيق. */
(function(){
'use strict';

var B = window.RAFIQ_BOOKS || {books:[], ns:{}, sections:{}};
var BOOKS = B.books, NS = B.ns, SECS = B.sections;
var QB = {};
var DAY = 86400000;
function normAr(x){
  return String(x || '')
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
    .replace(/\s+/g, ' ').trim();
}
var ARD = ['٠','١','٢','٣','٤','٥','٦','٧','٨','٩'];
var MONTHS = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
var WD = ['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];

function arN(x){
  var v = String(Math.round(x)).replace(/\B(?=(\d{3})+(?!\d))/g, '٬');
  return ar(v);
}
function ar(x){ return String(x).replace(/[0-9]/g, function(d){ return ARD[+d]; }); }
function dayStart(ms){ var d = new Date(ms); d.setHours(0,0,0,0); return d.getTime(); }
function today(){ return dayStart(Date.now()); }
function fmtDate(ms){
  if(ms === Infinity || !isFinite(ms)) return '—';
  var d = new Date(ms);
  return ar(d.getDate()) + ' ' + MONTHS[d.getMonth()] + ' ' + ar(d.getFullYear());
}
function fmtDayDate(ms){
  var d = new Date(ms);
  return WD[d.getDay()] + ' ' + ar(d.getDate()) + ' ' + MONTHS[d.getMonth()];
}

/* ---------- الحالة ---------- */
var KEY = 'rafiq_web_v2';
var DEF = {
  unit:'hadith', perPage:10, userName:'', interval:7,
  fontSize:19, paper:0, ink:0,
  recs:{}, last:{}, mark:{},
  rawi:{a:0, c:0, la:0, lc:0},
  folders:[], settings:{}, filter:''
};
var S = load();
function load(){
  var o = {};
  try { o = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch(e){ o = {}; }
  var out = {};
  for(var k in DEF) out[k] = DEF[k];
  for(var k2 in o) out[k2] = o[k2];
  return out;
}
function save(){ try { localStorage.setItem(KEY, JSON.stringify(S)); } catch(e){ toast('مساحة التخزين في المتصفح اتملّت'); } }

/* ---------- السجلات ---------- */
function bkey(b, n){ return 900000000 + b * 100000 + n; }
function recOf(b, n){ return S.recs[bkey(b, n)] || null; }
function putRec(b, n, r){ if(r) S.recs[bkey(b, n)] = r; else delete S.recs[bkey(b, n)]; }
function nextRev(r){ return (!r || r.i <= 0) ? Infinity : r.r + r.i * DAY; }
function overdue(r, t){ return !!(r && r.i > 0 && dayStart(nextRev(r)) <= t); }
function bookName(v){ for(var i=0;i<BOOKS.length;i++) if(BOOKS[i].v === v) return BOOKS[i].name; return ''; }
function bookCount(v){ var a = NS[String(v)] || []; return a.length; }


/* ---------- المصادر: الكتب الثلاثة + مجلدات المستخدم ---------- */
function sources(){
  var out = BOOKS.map(function(b){ return {kind:'book', id:b.v, name:b.name}; });
  (S.folders || []).forEach(function(f){ out.push({kind:'folder', id:f.id, name:f.name}); });
  return out;
}
function unitFor(kind){
  if(kind === 'folder') return 'page';
  return S.unit === 'page' ? 'page' : 'hadith';
}
function folderRows(f){
  var out = [];
  if(f && f.texts && f.texts.length){
    var per = S.perPage || 10;
    var maxPage = 1;
    f.texts.forEach(function(t){ if(t.page > maxPage) maxPage = t.page; });
    var total = Math.max(f.pages || 0, maxPage);
    for(var p2 = 1; p2 <= total; p2++){
      var rec2 = recOf(f.id, p2);
      out.push({label:'صفحة ' + ar(p2), sub:'', hadiths:[p2], rec:rec2, partial:false, recorded:rec2?1:0, total:1});
    }
    return out;
  }
  for(var p = 1; p <= f.pages; p++){
    var r = recOf(f.id, p);
    out.push({label:'صفحة ' + ar(p), sub:'', hadiths:[p], rec:r, partial:false, recorded:r?1:0, total:1});
  }
  return out;
}
function rowsFor(kind, id, unit, per){
  if(kind === 'folder'){
    var f = (S.folders || []).filter(function(x){ return x.id === id; })[0];
    return f ? folderRows(f) : [];
  }
  return rowsOf(id, unit, per);
}
function sourceName(kind, id){
  if(kind === 'folder'){
    var f = (S.folders || []).filter(function(x){ return x.id === id; })[0];
    return f ? f.name : 'مجلد';
  }
  return bookName(id);
}

/* ---------- الصفوف حسب الوحدة ---------- */
function rowsOf(v, unit, per){
  var ns = NS[String(v)] || [];
  var out = [], i, p;
  if(unit !== 'page'){
    for(i = 0; i < ns.length; i++){
      var n = ns[i];
      var r = recOf(v, n);
      out.push({label:'الحديث ' + ar(n), sub:'', hadiths:[n], rec:r, partial:false, recorded:r?1:0, total:1});
    }
    return out;
  }
  for(i = 0, p = 1; i < ns.length; i += per, p++){
    var nums = ns.slice(i, i + per);
    var recs = [];
    for(var j = 0; j < nums.length; j++){ var rr = recOf(v, nums[j]); if(rr) recs.push(rr); }
    var rec = null;
    if(recs.length){
      var mem = 0, lastRev = Infinity, live = [];
      for(var k = 0; k < recs.length; k++){
        if(recs[k].m > mem) mem = recs[k].m;
        if(recs[k].i > 0) live.push(recs[k]);
      }
      if(live.length){
        for(var z = 0; z < live.length; z++) if(live[z].r < lastRev) lastRev = live[z].r;
        rec = {m:mem, r:lastRev, i:live[0].i};
      } else {
        rec = {m:mem, r:mem, i:0};
      }
    }
    out.push({
      label:'صفحة التطبيق ' + ar(p),
      sub:'الأحاديث ' + ar(nums[0]) + '–' + ar(nums[nums.length - 1]),
      hadiths:nums, rec:rec,
      partial: recs.length > 0 && recs.length < nums.length,
      recorded: recs.length, total: nums.length
    });
  }
  return out;
}

/* ---------- القراءة والتسجيل ---------- */
function markMem(v, nums, iv){
  var now = Date.now(), d = iv || S.interval;
  for(var i = 0; i < nums.length; i++) putRec(v, nums[i], {m:now, r:now, i:d});
  save(); render();
}
function markRev(v, nums, iv){
  var now = Date.now(), d = iv || S.interval;
  for(var i = 0; i < nums.length; i++){
    var old = recOf(v, nums[i]);
    putRec(v, nums[i], {m:(old && old.m) || now, r:now, i:d});
  }
  save(); render();
}
function clearRecs(v, nums){
  for(var i = 0; i < nums.length; i++) putRec(v, nums[i], null);
  save(); render();
}

/* ---------- أدوات واجهة ---------- */
function el(id){ return document.getElementById(id); }
function esc(s){ return String(s == null ? '' : s).replace(/[&<>"]/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
var toastT = null;
function toast(msg){
  var t = el('toast'); if(!t) return;
  t.textContent = msg; t.classList.add('on');
  clearTimeout(toastT); toastT = setTimeout(function(){ t.classList.remove('on'); }, 2600);
}

function fitDlgList(){
  var box = el('dlg') ? el('dlg').querySelector('.sd-res') : null;
  if(!box) return;
  var row = box.firstElementChild;
  if(!row) return;
  var rh = row.getBoundingClientRect().height;
  if(!rh) return;
  var avail = box.clientHeight;
  var rows = Math.max(3, Math.floor(avail / rh));
  box.style.maxHeight = (rows * rh) + 'px';
}
function closeDlg(){ el('dlg-bg').hidden = true; el('dlg').innerHTML = ''; }
function openDlg(html){ el('dlg').innerHTML = html; el('dlg-bg').hidden = false; }
function confirmBox(title, text, okLabel, cb, danger){
  openDlg('<div class="dlg-t">' + esc(title) + '</div>' +
    (text ? '<div class="dlg-sub">' + esc(text) + '</div>' : '') +
    '<div class="dlg-a"><button class="btn ghost" data-close>إلغاء</button>' +
    '<button class="btn ' + (danger ? 'danger' : 'green') + '" id="dlg-ok">' + esc(okLabel || 'تأكيد') + '</button></div>');
  el('dlg-ok').onclick = function(){ closeDlg(); cb(); };
}
function ivLabel(d){
  if(d <= 0) return 'المراجعة منتهية';
  if(d === 1) return 'يوم واحد';
  if(d === 2) return 'يومان';
  if(d >= 3 && d <= 10) return ar(d) + ' أيام';
  return ar(d) + ' يوم';
}

var ICON = {
  menu:'M3 6h18M3 12h18M3 18h18',
  back:'M15 5l-7 7 7 7',
  home:'M12 3l9 8h-3v10h-6v-6H9v6H6V11H3z',
  check:'M9 16.2L4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z',
  circle:'M12 2a10 10 0 100 20 10 10 0 000-20zm0 2a8 8 0 110 16 8 8 0 010-16z',
  book:'M4 4h7a3 3 0 013 3v13a3 3 0 00-3-3H4zM20 4h-7a3 3 0 00-3 3v13a3 3 0 013-3h7z',
  list:'M4 6h16M4 12h16M4 18h16',
  search:'M15.5 14h-.79l-.28-.27A6.47 6.47 0 0016 9.5 6.5 6.5 0 109.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0A4.5 4.5 0 1114 9.5 4.49 4.49 0 019.5 14z',
  palette:'M12 3a9 9 0 000 18c1.1 0 2-.9 2-2 0-.5-.2-1-.5-1.3-.3-.4-.5-.8-.5-1.2 0-1.1.9-2 2-2h2.3c2.1 0 3.7-1.6 3.7-3.7C21 6.9 17 3 12 3z',
  settings:'M12 8a4 4 0 100 8 4 4 0 000-8zm8.4 4c0-.5 0-.9-.1-1.4l2-1.6-2-3.4-2.4 1a8 8 0 00-2.4-1.4L15.2 2h-4l-.3 2.6c-.9.3-1.7.8-2.4 1.4l-2.4-1-2 3.4 2 1.6a8 8 0 000 2.8l-2 1.6 2 3.4 2.4-1c.7.6 1.5 1.1 2.4 1.4l.3 2.6h4l.3-2.6c.9-.3 1.7-.8 2.4-1.4l2.4 1 2-3.4-2-1.6c.1-.5.1-.9.1-1.4z',
  folder:'M10 4H4a2 2 0 00-2 2v12a2 2 0 002 2h16a2 2 0 002-2V8a2 2 0 00-2-2h-8z',
  clock:'M12 2a10 10 0 100 20 10 10 0 000-20zm0 18a8 8 0 110-16 8 8 0 010 16zm.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67V7z',
  people:'M12 12a4 4 0 100-8 4 4 0 000 8zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z',
  chart:'M4 20h16v2H4zM7 10h3v8H7zM12 4h3v14h-3zM17 13h3v5h-3z',
  calendar:'M19 4h-1V2h-2v2H8V2H6v2H5a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2V6a2 2 0 00-2-2zm0 16H5V9h14v11z',
  edit:'M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a1 1 0 000-1.41l-2.34-2.34a1 1 0 00-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z',
  bell:'M12 22a2 2 0 002-2h-4a2 2 0 002 2zm6-6v-5a6 6 0 00-5-5.91V4a1 1 0 00-2 0v1.09A6 6 0 006 11v5l-2 2v1h16v-1l-2-2z',
  battery:'M16 4h-2V2h-4v2H8a2 2 0 00-2 2v14a2 2 0 002 2h8a2 2 0 002-2V6a2 2 0 00-2-2zm-1 6l-4 6v-4H9l3-5v3h3z',
  moon:'M12 3a9 9 0 109 9c0-.46-.04-.92-.1-1.36A5.99 5.99 0 0112 3z',
  share:'M18 16a3 3 0 00-2.2 1l-6.1-3.6a3 3 0 000-1.6l6.1-3.6A3 3 0 1014 6l-6 3.6a3 3 0 100 4.8l6 3.6A3 3 0 1018 16z',
  copy:'<rect x="9" y="9" width="11" height="11" rx="2" stroke="currentColor" stroke-width="1.8" fill="none"/><path d="M5 15V5a2 2 0 012-2h8" stroke="currentColor" stroke-width="1.8" fill="none"/>',
  close:'<path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/>',
  bookmark:'M17 3H7a2 2 0 00-2 2v16l7-4 7 4V5a2 2 0 00-2-2z'
};
var STROKE = {menu:1, back:1, list:1};
function icon(name, size, cls){
  var d = ICON[name] || ICON.circle;
  var s = size || 24;
  if(STROKE[name]){
    return '<svg class="ico ' + (cls || '') + '" viewBox="0 0 24 24" width="' + s + '" height="' + s +
      '" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + d + '"/></svg>';
  }
  return '<svg class="ico ' + (cls || '') + '" viewBox="0 0 24 24" width="' + s + '" height="' + s + '" fill="currentColor" aria-hidden="true"><path d="' + d + '"/></svg>';
}

/* ---------- الهيكل ---------- */
var ROUTE = {name:'home', p:{}};
/* ---------- الرجوع: يرجع للمكان اللي جاء منه فعلاً ---------- */
var NAV = {depth: 0, internal: false, cur: ''};
function navInit(){
  NAV.cur = location.hash || '#/';
}
function goBack(fallback){
  if(NAV.depth > 0){ history.back(); return; }
  go(fallback || '#/');
}
function go(hash){
  if(location.hash === hash){ render(); return; }
  NAV.internal = true;
  location.hash = hash;
}
function navTrack(){
  var cur = location.hash || '#/';
  if(cur === NAV.cur) return;
  if(NAV.internal){ NAV.internal = false; NAV.depth++; }
  else { NAV.depth = Math.max(0, NAV.depth - 1); }
  NAV.cur = cur;
}

function parseHash(){
  var h = (location.hash || '#/').replace(/^#/, '');
  var parts = h.split('/').filter(function(x){ return x !== ''; });
  if(!parts.length) return {name:'home', p:{}};
  var name = parts[0];
  return {name:name, p:{b:+parts[1] || 0, n:+parts[2] || 0, tab:parts[3] || '', s1:parts[1] || '', s2:parts[2] || ''}};
}
function appbar(title, opts){
  opts = opts || {};
  var h = el('hdr');
  var left = opts.back
    ? '<button class="ibtn" id="btn-back" aria-label="رجوع">' + icon('back', 24) + '</button>'
    : '<button class="ibtn" id="btn-menu" aria-label="القائمة">' + icon('menu', 26) + '</button>';
  var tt = '<span class="ttl-wrap">' +
    (opts.icon ? '<span class="ttl-ic" style="color:' + (opts.iconTint || 'var(--mem)') + '">' + icon(opts.icon, 24) + '</span>' : '') +
    '<h1 id="title">' + esc(title) + '</h1></span>';
  h.innerHTML = left + tt +
    '<button class="ibtn' + (opts.action ? '' : ' hidden') + '" id="btn-act" aria-label="' + esc(opts.actionLabel || '') + '">' +
    (opts.action ? icon(opts.action, 24) : '') + '</button>';
  var mb = el('btn-menu');
  if(mb) mb.onclick = openDrawer;
  var bb = el('btn-back');
  if(bb) bb.onclick = opts.back;
  var ab = el('btn-act');
  if(ab && opts.action) ab.onclick = opts.onAction;
}
function checkUpdates(){
  openDlg('<div class="dlg-t">التحقق من التحديثات</div><div class="dlg-sub">بينزّل نسخة التطبيق من الشبكة ويشيل الكاش القديم.</div>' +
    '<div class="dlg-a"><button class="btn ghost" data-close>إغلاق</button></div>');
  var go2 = function(){
    var jobs = [];
    if(window.caches && caches.keys){
      jobs.push(caches.keys().then(function(ks){ return Promise.all(ks.map(function(k){ return caches.delete(k); })); }));
    }
    if(navigator.serviceWorker && navigator.serviceWorker.getRegistrations){
      jobs.push(navigator.serviceWorker.getRegistrations().then(function(rs){ return Promise.all(rs.map(function(r){ return r.unregister(); })); }));
    }
    Promise.all(jobs).catch(function(){}).then(function(){
      location.reload();
    });
  };
  setTimeout(go2, 700);
}
function openDrawer(){
  var d = el('drawer');
  var items = [
    ['home', 'الرئيسية', 'home', '#455A64'],
    ['readpick', 'القراءة والحفظ', 'book', '#5D4037'],
    ['track', 'تسجيل حفظ أو مراجعة', 'check', 'var(--mem)'],
    ['rawi', 'من الراوي', 'people', '#6A1B9A'],
    ['books', 'كتبي', 'folder', 'var(--mem)'],
    ['schedule', 'جدول المراجعة', 'calendar', '#37474F'],
    ['estimator', 'تقدير تاريخ الختم', 'calendar', '#C62828'],
    ['settings', 'الإعدادات', 'settings', '#6D4C41'],
    ['update', 'التحقق من التحديثات', 'share', '#2E7D32'],
    ['share', 'مشاركة التطبيق', 'share', '#C62828']
  ];
  d.innerHTML = '<div class="dr-head">رفيق حفظ السُّنَّة</div>' + items.map(function(it){
    return '<button class="dr-i" data-go="#/' + it[0] + '">' +
      '<span class="dr-ic" style="color:' + it[3] + '">' + icon(it[2], 26) + '</span>' +
      '<span class="dr-t2">' + it[1] + '</span></button>';
  }).join('');
  el('drawer-wrap').hidden = false;
  Array.prototype.forEach.call(d.querySelectorAll('[data-go]'), function(b){
    b.onclick = function(){
      closeDrawer();
      var tgt = b.getAttribute('data-go');
      if(tgt === '#/update'){ checkUpdates(); return; }
      go(tgt);
    };
  });
}
function closeDrawer(){ el('drawer-wrap').hidden = true; }

/* ---------- الرئيسية ---------- */
function homeStats(){
  var t = today();
  var g = 0, r = 0, gr = 0;
  var dues = [], nextDue = Infinity, lastAct = 0, lastTarget = null;
  sources().forEach(function(src){
    var rows = rowsFor(src.kind, src.id, S.unit, S.perPage);
    rows.forEach(function(row){
      var rec = row.rec;
      if(!rec) { gr++; return; }
      if(overdue(rec, t)) { r++; dues.push({v:src.id, kind:src.kind, name:src.name, sub:row.label, at:nextRev(rec), row:row}); }
      else g++;
      var a = Math.max(rec.m || 0, rec.r || 0);
      if(a > lastAct){ lastAct = a; lastTarget = {v:src.id, kind:src.kind, n:row.hadiths[0]}; }
      if(rec.i > 0 && nextRev(rec) >= t && nextRev(rec) < nextDue) nextDue = nextRev(rec);
    });
  });
  dues.sort(function(a, b){ return a.at - b.at; });
  return {g:g, r:r, n:gr, total:g + r + gr, dues:dues, nextDue:nextDue, lastAct:lastAct, lastTarget:lastTarget};
}

function donutHTML(g, r, n, total){
  var sum = Math.max(1, g + r + n);
  var R = 54, C = 2 * Math.PI * R;
  var segs = [[g, 'var(--mem)'], [r, 'var(--miss)'], [n, 'var(--none)']];
  var off = 0, out = '';
  segs.forEach(function(sg){
    if(sg[0] <= 0) return;
    var len = C * sg[0] / sum;
    out += '<circle cx="68" cy="68" r="' + R + '" stroke="' + sg[1] + '" stroke-dasharray="' + Math.max(0, len - 1.2) + ' ' + (C - len + 1.2) + '" stroke-dashoffset="' + (-off) + '"/>';
    off += len;
  });
  var pct = total ? Math.round((g + r) * 100 / total) : 0;
  return '<div class="a-donut"><svg viewBox="0 0 136 136">' + out + '</svg>' +
    '<div class="mid"><div class="pct">' + ar(pct) + ' %</div><div class="cnt">' + ar(g + r) + ' / ' + ar(total) + '</div></div></div>';
}

function homeScreen(){
  var st = homeStats();
  var t = today();
  var unitWord = S.unit === 'page' ? 'صفحة' : 'حديثًا';
  var h = '';
  if(S.userName){
    h += '<div style="font-size:17px;font-weight:700;color:#1B5E20;padding:4px 16px 2px">السلام عليكم، ' + esc(S.userName) + '</div>';
  }
  h += '<div class="a-stats"><div class="lgd">' +
    '<div class="lg" data-list="0"><div class="sq" style="background:var(--mem)"></div><div><div class="lgl" style="color:var(--mem)">محفوظ</div><div class="lgv" style="color:var(--mem)">' + ar(st.g) + ' ' + unitWord + '</div></div></div>' +
    '<div class="lg" data-list="1"><div class="sq" style="background:var(--miss)"></div><div><div class="lgl" style="color:var(--miss)">يحتاج مراجعة</div><div class="lgv" style="color:var(--miss)">' + ar(st.r) + ' ' + unitWord + '</div></div></div>' +
    '<div class="lg" data-list="2"><div class="sq" style="background:#424242"></div><div><div class="lgl" style="color:#424242">غير محفوظ</div><div class="lgv" style="color:#424242">' + ar(st.n) + ' ' + unitWord + '</div></div></div>' +
    '</div>' + donutHTML(st.g, st.r, st.n, st.total) + '</div>';

  if(st.total === 0 || !st.lastAct){
    h += '<div class="a-line" style="background:var(--mem12);padding:11px 12px">' +
      '<div style="font-size:14px;color:var(--text);line-height:1.6">ابدأ من قائمة ☰: «تسجيل ومتابعة الحفظ» لتسجيل أول حديث، و«الكتب الثلاثة» للقراءة.</div></div>';
  }
  if(st.lastAct){
    var isToday = dayStart(st.lastAct) === t;
    var isYest = dayStart(st.lastAct) === dayStart(t - DAY);
    var revLast = false;
    if(st.lastTarget){
      var lr = recOf(st.lastTarget.v, st.lastTarget.n);
      if(lr) revLast = (lr.r || 0) > (lr.m || 0);
    }
    var word = revLast ? 'آخر مراجعة' : 'آخر حفظ';
    var day = (isYest ? 'أمس ' : '') + fmtDayDate(st.lastAct);
    h += '<div class="a-line ok" data-last="1" style="' + (isToday ? '' : 'background:var(--row)') + '">' +
      '<svg viewBox="0 0 24 24" width="20" height="20" fill="' + (isToday ? 'var(--mem)' : '#757575') + '"><path d="M12 2a10 10 0 100 20 10 10 0 000-20zm-2 15l-5-5 1.4-1.4L10 14.2l7.6-7.6L19 8l-9 9z"/></svg>' +
      '<div class="tx" style="' + (isToday ? '' : 'color:var(--text)') + '">' + word + '</div>' +
      '<div style="font-size:14px;font-weight:700;color:' + (isToday ? 'var(--mem)' : '#424242') + '">' + day + '</div></div>';
  }
  var late = st.dues.filter(function(d){ return dayStart(d.at) < t; }).length;
  h += '<div class="a-line due" data-go="#/schedule">' +
    '<div class="h">مراجعات اليوم: ' + (st.dues.length ? ar(st.dues.length) : 'لا يوجد') +
    (late > 0 ? ' (منها ' + ar(late) + ' متأخرة)' : '') + '</div>' +
    st.dues.slice(0, 3).map(function(d){
      return '<div class="l">' + (dayStart(d.at) < t ? '⚠ ' : '') + esc(d.name) + ' · ' + esc(d.sub) + ' · ' + fmtDate(d.at) + '</div>';
    }).join('') + '</div>';

  var byName = {};
  st.dues.forEach(function(d){ (byName[d.name] = byName[d.name] || []).push(d); });
  h += '<div class="a-line next" data-go="#/schedule">' +
    '<div class="h">المراجعة القادمة: ' + (st.nextDue !== Infinity ? fmtDate(st.nextDue)
      : (late > 0 ? 'مفيش مراجعة قادمة — عندك ' + ar(late) + ' متأخرة' : 'لا توجد مراجعات مجدولة')) + '</div>' +
    Object.keys(byName).slice(0, 3).map(function(nm){
      var list = byName[nm];
      return '<div class="body"><div class="l">' + esc(nm) + ' : ' + list.map(function(x){ return esc(x.sub); }).join('، ') + '</div>' +
        '<button class="a-btn miss" data-review="' + list[0].kind + ':' + list[0].v + ':' + list[0].row.hadiths[0] + '">مراجعة</button></div>';
    }).join('') + '</div>';

  var ra = S.rawi || {a:0, c:0, la:0, lc:0};
  var pctR = ra.a ? Math.round(ra.c * 100 / ra.a) : 0;
  h += '<div class="a-narr" data-go="#/rawi">' +
    '<div class="row"><div class="t">من الراوي</div><div class="s">الإجمالي في الكتب الثلاثة</div></div>' +
    (ra.la >= 10
      ? '<div class="bar"><i style="width:' + Math.max(4, pctR) + '%"></i><b>' + ar(Math.round((ra.lc || 0) * 100 / ra.la)) + ' %</b></div>'
      : '') +
    (ra.a === 0
      ? '<div class="foot">لم تُختبر بعد — اختبر نفسك في الرواة</div>'
      : (ra.la < 10
        ? '<div class="foot" style="font-weight:700;color:var(--text)">جاوبت ' + ar(ra.la) + ' — كمّل ١٠ عشان تشوف نسبتك</div>' +
          '<div class="foot">الإجمالي من الأول: ' + ar(ra.c) + ' من ' + ar(ra.a) + '</div>'
        : '<div class="foot" style="display:flex;justify-content:space-between"><span>آخر جلسة: ' + ar(ra.lc) + ' من ' + ar(ra.la) + '</span><span>الإجمالي: ' + ar(ra.c) + ' من ' + ar(ra.a) + '</span></div>')) +
    '</div>';
  return h;
}

/* ---------- تسجيل ومتابعة الحفظ ---------- */
function trackScreen(){
  var cards = [
    ['#/books', 'check', 'الكتب الثلاثة', 'سجّل الحفظ والمراجعة في الأربعين ورياض الصالحين وعمدة الأحكام', 'var(--mem)'],
    ['#/schedule', 'clock', 'جدول المراجعة', 'مراجعات اليوم والأسبوع والكل', 'var(--miss)'],
    ['#/estimator', 'chart', 'تقدير الختم', 'احسب إيقاعك وموعد إتمام الكتب', '#00695C'],
    ['#/folders', 'folder', 'مجلداتي', 'مجلداتك الخاصة: اسم وعدد صفحات، وملف اختياري', '#00695C'],
    ['#/rawi', 'people', 'من الراوي', 'اختبر حفظك في أسماء الرواة، لكل كتاب ولكل باب', '#6A1B9A']
  ];
  return '<div class="a-cards">' + cards.map(function(c){
    return '<button class="a-big" data-go="' + c[0] + '">' +
      '<div class="ic" style="background:' + c[4] + '1f;color:' + c[4] + '">' + icon(c[1], 22) + '</div>' +
      '<div class="tx"><div class="tt">' + c[2] + '</div><div class="ss">' + c[3] + '</div></div>' +
      '<div class="ar">‹</div></button>';
  }).join('') + '</div>';
}

/* ---------- الكتب الثلاثة ---------- */
function filterBarHTML(){
  return '<div class="fbox">' +
    '<input class="f-in" id="f-in" placeholder="فلتر الكتب الثلاثة: اسم راوٍ أو كلمة" value="' + esc(S.filter || '') + '">' +
    (S.filter ? '<button class="f-clr" id="f-clr">مسح</button>' : '') + '</div>' +
    '<div class="f-hint">' + (S.filter
      ? 'الفلتر شغّال: كل كتاب هيتفتح على الأحاديث اللي فيها «' + esc(S.filter) + '» بس. امسحه عشان ترجع للكتاب كامل.'
      : 'اختَر كتابًا لتقرأه. آخر موضع وصلت إليه محفوظ لكل كتاب على حدة.') + '</div>';
}
function wireFilter(){
  var i = el('f-in');
  if(i){
    var tm = null;
    i.oninput = function(){
      clearTimeout(tm);
      tm = setTimeout(function(){ S.filter = i.value; save(); render(); var f = el('f-in'); if(f){ f.focus(); f.setSelectionRange(f.value.length, f.value.length); } }, 350);
    };
  }
  var c = el('f-clr');
  if(c) c.onclick = function(){ S.filter = ''; save(); render(); };
}
function booksScreen(){
  var t = today();
  var h = filterBarHTML();
  h += '<div class="a-cards" style="padding-top:2px">';
  BOOKS.forEach(function(bk){
    var rows = rowsOf(bk.v, S.unit, S.perPage);
    var match = S.filter ? poolOf(bk.v).length : 0;
    var g = 0, r = 0, n = 0;
    rows.forEach(function(row){
      if(!row.rec) n++;
      else if(overdue(row.rec, t)) r++;
      else g++;
    });
    var last = S.last[String(bk.v)] || 0;
    var pct = rows.length ? Math.round(g * 100 / rows.length) : 0;
    h += '<button class="a-big" data-rec="' + bk.v + '" style="align-items:flex-start;flex-direction:column;gap:8px">' +
      '<div style="display:flex;align-items:center;gap:10px;width:100%">' +
      '<div class="ic" style="background:var(--mem12);color:var(--mem)">' + icon('book', 22) + '</div>' +
      '<div class="tx"><div class="tt" style="color:var(--mem)">' + esc(bk.name) + '</div>' +
      '<div class="ss">' + (S.filter
        ? (match ? ar(match) + ' نتيجة للفلتر من ' + ar(bk.n) + ' حديثًا' : 'مفيش نتائج للفلتر في الكتاب ده')
        : (ar(bk.n) + ' حديثًا' + (last ? ' · آخر موضع: الحديث ' + ar(last) : ''))) + '</div></div>' +
      '<div class="ar">‹</div></div>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;width:100%">' +
      '<span class="v-chip g">' + ar(g) + ' محفوظ</span>' +
      '<span class="v-chip r">' + ar(r) + ' للمراجعة</span>' +
      '<span class="v-chip" style="background:var(--row);color:var(--sub)">' + ar(n) + ' غير محفوظ</span>' +
      '<span class="v-chip" style="background:var(--mem12);color:var(--mem)">' + ar(pct) + ' %</span>' +
      '</div></button>';
  });
  h += '</div>';
  return h;
}

/* ---------- شاشة التسجيل على كتاب ---------- */
var REC = {v:0, kind:'book', sel:{}, sec:-1, iv:null, rows:[]};
function recordScreen(kind, v){
  if(REC.v !== v || REC.kind !== kind){ REC = {v:v, kind:kind, sel:{}, sec:-1, iv:null, rows:[]}; }
  var bk = sourceName(kind, v);
  var all = rowsFor(kind, v, S.unit, S.perPage);
  if(kind === 'book' && S.filter){
    var keepN = {};
    poolOf(v).forEach(function(h){ keepN[h.n] = 1; });
    all = all.filter(function(row){ return row.hadiths.some(function(n){ return keepN[n]; }); });
  }
  var secs = kind === 'folder' ? [] : (SECS[String(v)] || []);
  var rows = all;
  if(REC.sec >= 0 && secs[REC.sec]){
    var sec = secs[REC.sec];
    var ns = NS[String(v)] || [];
    var start = ns.indexOf(sec.first);
    var slice = ns.slice(start, start + sec.count);
    var keep = {};
    slice.forEach(function(n){ keep[n] = 1; });
    rows = all.filter(function(row){ return row.hadiths.some(function(n){ return keep[n]; }); });
    rows.forEach(function(row, i){ row.idx = i; });
  } else {
    rows.forEach(function(row, i){ row.idx = i; });
  }
  REC.rows = rows;
  var t = today();
  var selCount = Object.keys(REC.sel).length;
  var per = S.perPage;
  var lastAll = 0;
  (kind === 'book' ? poolOf(v) : []).forEach(function(h){
    var rr = recOf(v, h.n); if(rr && (rr.m || 0) > lastAll) lastAll = rr.m || 0;
  });
  var head = (kind === 'book' ? filterBarHTML() : '') + '<div class="v-head">' +
    '<div class="t">' + (kind === 'folder' ? 'التسجيل في المجلد' : (S.unit === 'page' ? 'التسجيل بالصفحة · ' + ar(per) + ' أحاديث في الصفحة' : 'التسجيل بالحديث')) + '</div>' +
    '<div class="s">' + ar(rows.length) + (kind === 'folder' ? ' صفحة' : (S.unit === 'page' ? ' صفحة' : ' حديثًا')) + '</div>' +
    (secs.length > 1
      ? '<div class="sel" id="sec-row" style="margin-top:8px;background:var(--line);border-radius:9px;padding:9px 10px;color:var(--text);display:flex;align-items:center;gap:8px">' +
        icon('list', 18) + '<div style="flex:1"><div style="font-size:12px;color:var(--sub)">نطاق التسجيل</div><div style="font-size:13px;font-weight:700">' +
        (REC.sec < 0 ? 'الكتاب كله · ' + ar(NS[String(v)].length) + ' حديثًا'
                     : esc((secs[REC.sec].b || secs[REC.sec].k)) + ' · ' + ar(secs[REC.sec].count) + ' حديثًا') +
        '</div></div><div style="font-size:12px;font-weight:700;color:var(--mem)">تغيير</div></div>' +
        '<div style="font-size:11px;color:var(--sub);margin-top:4px">اختر بابًا واحدًا لتسجّل فيه وحده، أو اتركه على الكتاب كله.</div>'
      : '') +
    (kind === 'book' && lastAll && !selCount
      ? '<div class="sel" style="color:var(--sub)">تاريخ التسجيل: ' + fmtDate(lastAll) + ' (الكتاب كله)</div>'
      : '') +
    (selCount
      ? '<div class="sel" style="color:#1565C0">محدَّد: ' + ar(selCount) + (S.unit === 'page' ? ' صفحة' : ' حديثًا') + '</div>'
      : '<div class="sel" style="color:var(--sub)">اضغط على صف لتحديده، واضغط مطوّلًا ثم اسحب لتحديد عدة صفوف</div>') +
    '</div>';
  var body = '<div class="v-list">' + rows.map(function(row){
    var isSel = !!REC.sel[row.idx];
    var rec = row.rec;
    var dot = isSel
      ? '<span class="ds" style="width:22px;height:22px;background:#1565C0;display:flex;align-items:center;justify-content:center;color:#fff;border-radius:3px">' + icon('check', 15) + '</span>'
      : (rec ? (overdue(rec, t) ? '<i class="d18 rev"></i>' : '<i class="d18 mem"></i>') : '<i class="d18 unm"></i>');
    var chips = '';
    if(rec){
      chips = '<div class="v-chips" style="margin-top:5px">' +
        '<span class="v-chip g">تسجيل: ' + fmtDate(rec.m) + '</span>' +
        '<span class="v-chip r">' + (rec.i <= 0 ? 'المراجعة منتهية' : (overdue(rec, t) ? 'مستحق: ' : 'قادم: ') + fmtDate(nextRev(rec))) + '</span>' +
        (row.partial ? '<span class="v-chip" style="background:var(--row);color:var(--sub)">' + ar(row.recorded) + ' من ' + ar(row.total) + '</span>' : '') +
        '</div>';
    }
    return '<div class="v-row' + (isSel ? ' sel' : '') + '" data-row="' + row.idx + '">' +
      '<span class="v-dot">' + dot + '</span>' +
      '<div style="flex:1;min-width:0"><div class="v-pn">' + esc(row.label) + '</div>' +
      (row.sub ? '<div style="font-size:12px;color:var(--sub);margin-top:2px">' + esc(row.sub) + '</div>' : '') +
      chips + '</div></div>';
  }).join('') + '</div>';

  var sel = Object.keys(REC.sel).map(function(k){ return REC.rows[+k]; }).filter(Boolean);
  var nums = [];
  sel.forEach(function(r){ nums = nums.concat(r.hadiths); });
  var bar = '<div class="v-bar"><div class="top">' +
    '<div class="per">' + (sel.length ? ar(sel.length) + ' محدَّد' : 'اختر صفوفًا للتسجيل') + '</div>' +
    '<button class="chip" id="btn-iv">' + icon('clock', 15) + ' ' + ivLabel(REC.iv || S.interval) + '</button>' +
    '</div>' +
    '<div class="btns">' +
    '<button class="mem" id="btn-mem" ' + (sel.length ? '' : 'disabled style="opacity:.45"') + '>حفظ</button>' +
    '<button class="rev" id="btn-rev" ' + (sel.length ? '' : 'disabled style="opacity:.45"') + '>مراجعة</button>' +
    '<button class="rm" id="btn-rm" ' + (sel.length ? '' : 'disabled style="opacity:.45"') + '>مسح</button>' +
    '</div></div>';
  return head + body + bar;
}

/* ---------- تحميل بيانات كتاب ---------- */
function poolOf(v){
  var all = QB[v] || [];
  var q = (S.filter || '').trim();
  if(!q) return all;
  var nq = normAr(q);
  return all.filter(function(h){
    return normAr([h.m, h.h, h.k, h.b, h.s, h.sf].join(' ')).indexOf(nq) >= 0;
  });
}
function loadBook(v){
  if(QB[v]) return Promise.resolve(QB[v]);
  return new Promise(function(res, rej){
    var s = document.createElement('script');
    s.src = 'data/qb' + v + '.js?v=1';
    s.onload = function(){
      QB[v] = (window.RAFIQ_QB && window.RAFIQ_QB[v]) || [];
      res(QB[v]);
    };
    s.onerror = function(){ rej(new Error('load')); };
    document.head.appendChild(s);
  });
}

/* ---------- القارئ ---------- */
var RD = {v:0, n:0, fs:0, page:0, cur:null};
function shareText(hd, bk){
  return hd.m + '\n\n— ' + bk + ' · الحديث ' + ar(hd.n);
}
function copyHadith(hd, bk){
  var t = shareText(hd, bk);
  if(navigator.clipboard && navigator.clipboard.writeText){
    navigator.clipboard.writeText(t).then(function(){ toast('اتنسخ الحديث ' + ar(hd.n)); }).catch(function(){ toast('مش قادر أنسخ'); });
  } else { toast('النسخ مش متاح في المتصفح ده'); }
}
function shareHadith(hd, bk){
  var t = shareText(hd, bk);
  if(navigator.share){ navigator.share({text:t}).catch(function(){}); }
  else copyHadith(hd, bk);
}
function markPos(v, n){
  S.mark[String(v)] = n;
  save(); render();
  toast('اتعلّم موضعك على الحديث ' + ar(n));
}
function hadithActionsHTML(hd, bk, marked){
  var on = hd.n === marked;
  return '<div class="h-act">' +
    '<button class="h-btn" data-copy="' + hd.n + '">' + icon('copy', 16) + '<span>انسخ</span></button>' +
    '<button class="h-btn" data-share="' + hd.n + '">' + icon('share', 16) + '<span>شارك</span></button>' +
    '<button class="h-btn mk' + (on ? ' on' : '') + '" data-mark="' + hd.n + '">' + icon('bookmark', 16) +
      '<span>' + (on ? 'موضعي' : 'علّم') + '</span></button>' +
    '</div>';
}
function readScreen(v, n){
  var bk = bookName(v);
  if(!QB[v]) return '<div class="empty">بنجهّز الكتاب…</div>';
  var pool = poolOf(v);
  if(!pool.length){
    return '<div class="empty" style="margin:16px">' +
      (S.filter ? 'مفيش حديث في الكتاب ده فيه «' + esc(S.filter) + '»' : 'الكتاب مش موجود') +
      (S.filter ? '<div style="margin-top:12px"><button class="pbtn" id="rd-clear">مسح الفلتر</button></div>' : '') + '</div>';
  }
  var idx = 0;
  for(var i = 0; i < pool.length; i++) if(pool[i].n === n){ idx = i; break; }
  var fs = S.fontSize || 19;
  var per = S.perPage || 10;
  var pageMode = S.unit === 'page';
  var marked = S.mark[String(v)] || 0;
  var ink = ['#212121','#3E2723','#0D47A1','#1B5E20'][S.ink|0] || '#212121';
  var paperBg = ['', '#FFFFFF', '#14100C'][S.paper|0] || '';

  var h = '<div class="rd-wrap"><div class="rd-top">';
  if(S.filter){
    h += '<div class="fbar">' + icon('search', 16) + '<div class="tx">فلتر: ' + esc(S.filter) + ' · ' + ar(pool.length) + ' حديثًا</div>' +
      '<button class="clr" id="rd-clear">مسح</button></div>';
  }
  h += '<div class="rtools">' +
    '<button class="navbtn" id="fs-plus">+</button>' +
    '<button class="navbtn" id="fs-minus">−</button>' +
    '<div class="fs-prev" id="fs-prev" style="background:' + (paperBg || 'var(--card)') + ';color:' + ink + '">أ<small>' + ar(fs) + '</small></div>' +
    '<button class="navbtn" id="btn-colors">' + icon('palette', 20) + '</button>' +
    '<button class="navbtn" id="btn-index">' + icon('list', 20) + '</button>' +
    '<button class="navbtn" id="btn-jump">' + icon('search', 20) + '</button>' +
    '<button class="navbtn" id="btn-rec">' + icon('check', 20) + '</button>' +
    '</div>';
  h += '<div class="rtools" style="padding-top:0">' +
    '<button class="mk-btn ghost" id="btn-gomark" ' + (marked > 0 ? '' : 'disabled style="opacity:.4"') + '>' +
      icon('back', 17) + '<span>الرجوع لموضع الحفظ' + (marked > 0 ? ' · ' + ar(marked) : '') + '</span></button>' +
    '</div>';

  h += '<div class="bab-bar" id="bab-bar">' + esc(pageMode ? '' : babLabel(pool[idx])) + '</div>';
  h += '</div>';
  var body = '<div class="rd-scroll" id="reader-body">';
  if(pageMode){
    var pages = [];
    for(var q = 0; q < pool.length; q += per) pages.push(pool.slice(q, q + per));
    var pIdx = Math.floor(idx / per);
    var pageRows = pages[pIdx] || [];
    body += '<div class="pnav"><button class="pbtn" id="p-next"' + (pIdx < pages.length - 1 ? '' : ' disabled') + '>التالي</button>' +
      '<div class="pmid"><div class="pn">صفحة التطبيق ' + ar(pIdx + 1) + ' من ' + ar(pages.length) + '</div>' +
      (marked && Math.floor(pool.findIndex(function(x){ return x.n === marked; }) / per) === pIdx ? '<div class="pmk">موضعي</div>' : '') + '</div>' +
      '<button class="pbtn" id="p-prev"' + (pIdx > 0 ? '' : ' disabled') + '>السابق</button></div>';
    body += pageRows.map(function(hd){
      return hadithHTML(hd, bk, fs, ink, paperBg, marked, hd.n === n);
    }).join('');
  } else {
    var end2 = Math.min(pool.length, idx + 30);
    RD.count = end2;
    body += pool.slice(idx, end2).map(function(hd){
      return hadithHTML(hd, bk, fs, ink, paperBg, marked, hd.n === n);
    }).join('');
    if(end2 < pool.length) body += '<button class="btn ghost" id="more" style="width:calc(100% - 24px);margin:10px 12px">المزيد · ' + ar(pool.length - end2) + ' حديثًا</button>';
  }
  body += '</div>';
  // بار الباب جوه الجزء الثابت، تحت الأدوات مباشرة
  return h + body + '</div>';
}
function babLabel(hd){
  if(!hd) return '';
  var k = hd.k || '', b = hd.b || '';
  if(k && b && k !== b) return k + ' · ' + b;
  return b || k;
}
function babBarHTML(kitab){
  if(!kitab) return '';
  return '<div class="bab-bar" id="bab-bar">' + esc(kitab) + '</div>';
}
function hadithHTML(hd, bk, fs, ink, paperBg, marked, here){
  if(hd.n <= 0){
    return '<div class="hitem2"' + (paperBg ? ' style="background:' + paperBg + '"' : '') + '>' +
      (hd.b ? '<div class="h-bab">' + esc(hd.b) + '</div>' : '') +
      '<div class="h-matn2" style="font-size:' + fs + 'px;line-height:' + Math.round(fs * 2.1) + 'px;color:' + ink + '">' + matnHTML(hd.m || '', fs) + '</div>' +
      '</div>';
  }
  var sub = hd.b || '';
  return '<div class="hitem2" data-hn="' + hd.n + '" data-lab="' + esc(babLabel(hd)) + '"' + (paperBg ? ' style="background:' + paperBg + '"' : '') + '>' +
    (here ? '<div class="here-chip">هنا</div>' : '') +
    '<div class="h-head"><span class="h-bn">الحديث ' + ar(hd.n) + '</span>' +
    (hd.n === marked ? '<span class="mk-chip">' + icon('bookmark', 14) + ' موضعي</span>' : '') + '</div>' +
    (sub ? '<div class="h-sub">' + esc(sub) + '</div>' : '') +
    '<div class="h-matn2" style="font-size:' + fs + 'px;line-height:' + Math.round(fs * 2.1) + 'px;color:' + ink + '">' + matnHTML(hd.m || hd.h, fs) + '</div>' +
    hadithActionsHTML(hd, bk, marked) +
    '</div>';
}
var PRIVACY_HTML = "  <p>سياسة الخصوصية — رفيق حفظ السنة</p>\n  <p>آخر تحديث: ١٣ ديسمبر ٢٠٢٦</p>\n  <p>باختصار: التطبيق لا يجمع عنك أي بيانات ولا يرسلها إلى أي جهة. لا حساب، ولا إعلانات، ولا تحليلات، ولا تتبّع، ولا مكتبات خارجية. وكل ما تكتبه أو تضيفه يبقى على جهازك.</p>\n  <p>١) ما يخزّنه التطبيق، وكلّه على جهازك</p>\n  <p>• تقدّمك في الحفظ والمراجعة: ما سجّلته لكل حديث أو صفحة، وتواريخ الحفظ والمراجعة، والدورية، وإجاباتك في «من الراوي» والأسئلة التي أخطأت فيها.</p>\n  <p>• الملفات التي تضيفها أنت: إذا أضفت كتابًا واخترت ملفًا من جهازك (PDF أو Word أو صورة)، ينسخ التطبيق الملف إلى مساحته الخاصة على هاتفك ليقرأه في المرة القادمة. ملفك الأصلي يبقى في مكانه، ولا يُرسل شيء إلى أي جهة.</p>\n  <p>• إعداداتك: الألوان، وحجم الخط، ووحدة الحفظ، ووقت التنبيه، واسم المستخدم إن كتبته.</p>\n  <p>• النسخة الاحتياطية: تقدر تصدّر نسخة من تقدّمك كملف على جهازك، وتسترجعها من شاشة «الملفات والنسخ الاحتياطي». الملف بيفضل عندك، ومفيش نسخة بتترفع لأي مكان.</p>\n  <p>لا يخرج شيء من هذه البيانات من جهازك. التطبيق صفحة ثابتة مستضافة على GitHub Pages، مفيش سيرفر بيستقبل بيانات، ومفيش أي إرسال. والبيانات محفوظة في مساحة التخزين الخاصة بالمتصفح على جهازك.</p>\n  <p>٢) المحتوى ومصدره</p>\n  <p>الكتب الثلاثة في التطبيق — الأربعون النووية، ورياض الصالحين، وعمدة الأحكام — نصوصها من دار الإسلام (islamhouse.com)، تُستعمل وتُنشر بمختلف الوسائل دون تغيير في المحتوى العلمي، مع الإشارة إلى المصدر. النصوص مضمّنة داخل التطبيق وتُعرض كما هي، وتعمل دون إنترنت. وخط العناوين Cairo برخصة SIL Open Font License 1.1، ونصّ الرخصة مرفق داخل التطبيق مع بقية المصادر في «المصادر والرخص».</p>\n  <p>٣) الاتصال بالإنترنت</p>\n  <p>• نسخة جوجل بلاي: لا تتصل بالإنترنت إطلاقًا. لا يطلب التطبيق شيئًا من الشبكة ولا يرسل شيئًا.</p>\n  <p>• نسخة APK التي تُوزَّع خارج المتجر: تتصل بالإنترنت لأمر واحد فقط، هو التحقق من وجود إصدار أحدث. تطلب ملفًا صغيرًا واحدًا (version.json) من صفحة إصدارات التطبيق العامة على GitHub، وفيه رقم آخر إصدار، ورابط ملف التحديث، وبصمة الملف (SHA-256)، وملاحظات الإصدار. فإن وُجد إصدار أحدث، يعرض التطبيق تنزيل ملف التحديث من الرابط نفسه، ويتحقق من بصمته قبل التثبيت، ولك أن ترفض.</p>\n  <p>• هذا الطلب لا يحمل أي بيانات عنك: لا اسم، ولا بريد، ولا معرّف جهاز، ولا موقع، ولا سجل استخدام. ومثل أي طلب على الشبكة، يرى الخادم عنوان الشبكة (IP) الذي جاء منه الطلب، ولا نخزّنه ولا نستخدمه.</p>\n  <p>• لا شيء غير ذلك: لا يتصل التطبيق بأي خادم آخر، ولا يرسل تقارير، ولا يرفع ملفاتك.</p>\n  <p>٤) الأذونات ولماذا</p>\n  <p>• الإنترنت: للتحقق من التحديث في نسخة APK فقط.</p>\n  <p>• الإشعارات: لتنبيه المراجعة الذي تحدده أنت. التنبيه يُجدوَل داخل جهازك ولا يأتي من خادم.</p>\n  <p>• المنبهات الدقيقة وإعادة التشغيل: ليبقى موعد التنبيه مضبوطًا بعد إغلاق الهاتف أو إعادة تشغيله.</p>\n  <p>• تحسين البطارية (اختياري): لكي لا يؤخّر النظام تنبيهك.</p>\n  <p>• تثبيت التطبيقات: في نسخة APK وحدها، ومسحوب من نسخة جوجل بلاي؛ لتثبيت التحديث الذي نزّلته بنفسك.</p>\n  <p>• التخزين (أندرويد ٩ وأقدم): لحفظ النسخة الاحتياطية في مجلد على جهازك.</p>\n  <p>٥) ما لا يفعله التطبيق</p>\n  <p>لا حساب ولا تسجيل دخول. لا إعلانات. لا تحليلات ولا إحصاءات استخدام. لا تتبّع ولا معرّفات إعلانية. لا مكتبات خارجية (SDK) من طرف ثالث. لا يبيع بياناتك ولا يشاركها ولا يعرضها لأي جهة. لا يجمع بيانات عن الأطفال. ولا يستضيف كتبًا ولا يوفّر روابط لتحميلها.</p>\n  <p>٦) التواصل</p>\n  <p>لأي سؤال عن الخصوصية أو عن التطبيق:</p>\n  <p>واتساب: https://wa.me/Dr.HazemElkashef</p>\n  <p>البريد الإلكتروني: hazem.elkashef@gmail.com</p>\n  <p>٧) تغييرات هذه السياسة</p>\n  <p>إن تغيّرت هذه السياسة، يُنشر النص المحدّث في هذه الصفحة وفي داخل التطبيق (الإعدادات ← سياسة الخصوصية)، ويُذكر تاريخ آخر تحديث في أعلاها.</p>";
/* ---------- الإعدادات: نفس شاشة التطبيق ---------- */
var VERSION = '1.4.88';
function gv(k, d){ return (S[k] === undefined || S[k] === null) ? d : S[k]; }
function sv(k, v){ S[k] = v; save(); render(); }
function rowHTML(o){
  return '<div class="arow"' + (o.act ? ' data-act="' + o.act + '"' : '') + '>' +
    (o.icon ? '<span class="ic" style="color:' + o.tint + '">' + icon(o.icon, 17) + '</span>' : '') +
    '<span class="l">' + esc(o.label) + '</span>' +
    (o.value != null ? '<span class="v">' + o.value + '</span>' : '') +
    (o.lead || '') + (o.trail || '') + '</div>';
}
function chk(on){ return '<span class="chk' + (on ? ' on' : '') + '">' + (on ? '✓' : '') + '</span>'; }
function dotsHTML(colors, sel, act){
  return '<span class="dots">' + colors.map(function(c, i){
    return '<button data-' + act + '="' + i + '" style="width:22px;height:22px;border-radius:50%;border:2px solid ' + (i === sel ? 'var(--text)' : 'var(--line)') + ';background:' + c + '"></button>';
  }).join('') + '</span>';
}
var DAYBG = ['#FFFFFF','#F8F2E4','#F2F2F0','#EDF3ED'];
var DAYNAMES = ['أبيض','كريمي','رمادي','أخضر فاتح'];
var NIGHTBG = ['#0E1A14','#08110C'];
var NIGHTNAMES = ['أخضر ليلي','غامق'];
function settingsScreen(){
  var T = window.T ? window.T.current() : {mode:'day', bgDay:1, bgNight:0, mem:'#498D3A', miss:'#D32F2F', none:'#555555'};
  var modeLabel = T.mode === 'night' ? 'ليلي' : (T.mode === 'system' ? 'حسب النظام' : 'نهاري');
  var h = '';
  h += '<div class="asec"><div class="asec-t">الملف الشخصي</div><div class="asec-body">' +
    rowHTML({label:'اسم المستخدم', value: S.userName ? esc(S.userName) : 'لم يُحدَّد', icon:'people', tint:'#455A64', act:'name'}) +
    '</div></div>';

  h += '<div class="asec"><div class="asec-t">إعدادات</div><div class="asec-body">' +
    rowHTML({label:'نمط التسجيل', value: gv('mode','المجلد'), icon:'edit', tint:'#00695C', act:'mode'}) +
    rowHTML({label:'مدة المراجعة', value: ivLabel(S.interval), icon:'calendar', tint:'#1565C0', act:'iv'}) +
    rowHTML({label:'وحدة الحفظ', value: (S.unit === 'page' ? 'الصفحة' : 'الحديث'), icon:'book', tint:'#00695C', act:'unit'}) +
    rowHTML({label:'سطور صفحة الوورد', value: ar(gv('lines',25)) + ' سطر', icon:'list', tint:'#5D4037', act:'lines'}) +
    rowHTML({label:'قبل الميعاد بيوم', icon:'clock', tint:'#6D4C41', act:'rembefore', trail: chk(!!gv('remBefore',false))}) +
    '</div></div>';

  var notifOn = !!gv('reminderOn', false);
  h += '<div class="asec"><div class="asec-t">تنبيهات</div><div class="asec-body">' +
    rowHTML({label:'تفعيل التنبيهات', icon:'bell', tint:'#F9A825', act:'notif', trail: chk(notifOn)}) +
    rowHTML({label:'وقت التنبيه', icon:'clock', tint:'#1565C0', act:'hour',
      trail:'<span class="v" style="font-size:22px;font-weight:700;color:var(--mem)">' + hourLabel(gv('hour',8)) + '</span>'}) +
    rowHTML({label:'استثناء من تحسين البطارية', value: 'غير مُستثنى', icon:'battery', tint:'#2E7D32', act:'battery'}) +
    '</div><div class="hint" style="text-align:right;margin:6px 18px 0">المتصفح مايضمنش تنبيه في الخلفية زي التطبيق: التنبيه بيوصل لما الصفحة تكون مفتوحة أو التطبيق مضاف للشاشة الرئيسية ومسموح له. جدول المراجعة جوه التطبيق بيوريك المستحق دايمًا.</div></div>';

  h += '<div class="asec"><div class="asec-t">اللغة</div><div class="asec-body">' +
    rowHTML({label:'لغة الإظهار', value:'العربية', icon:'translate', tint:'#00695C'}) +
    '</div></div>';

  h += '<div class="asec"><div class="asec-t">المظهر</div><div class="asec-body">' +
    rowHTML({label:'الوضع', value: modeLabel, icon:'moon', tint:'#6A1B9A', act:'theme'}) +
    rowHTML({label:'خلفية النهاري', value: DAYNAMES[T.bgDay|0], icon:'palette', tint:'#F39C12', trail: dotsHTML(DAYBG, T.bgDay|0, 'bgday')}) +
    rowHTML({label:'خلفية الليلي', value: NIGHTNAMES[T.bgNight|0], icon:'settings', tint:'#283593', trail: dotsHTML(NIGHTBG, T.bgNight|0, 'bgnight')}) +
    rowHTML({label:'حجم خط التطبيق', value: ar(gv('appFont',100)) + '٪', icon:'list', tint:'#00695C', act:'appfont'}) +
    rowHTML({label:'لون خط التطبيق', value: ['أسود','بني','أزرق','أخضر'][gv('appInk',0)|0], icon:'palette', tint:'#5D4037', act:'appink'}) +
    '</div></div>';

  h += '<div class="asec"><div class="asec-t">تعديل الألوان</div><div class="asec-body">' +
    rowHTML({label:'لون المحفوظ', icon:'palette', tint:'var(--mem)', lead:'<button data-cpick="mem" style="width:22px;height:22px;border-radius:50%;border:0;background:' + T.mem + '"></button>'}) +
    rowHTML({label:'لون يحتاج مراجعة', icon:'palette', tint:'var(--miss)', lead:'<button data-cpick="miss" style="width:22px;height:22px;border-radius:50%;border:0;background:' + T.miss + '"></button>'}) +
    rowHTML({label:'لون غير المحفوظ', icon:'palette', tint:'var(--none)', lead:'<button data-cpick="none" style="width:22px;height:22px;border-radius:50%;border:0;background:' + T.none + '"></button>'}) +
    '</div></div>';

  h += '<div class="asec"><div class="asec-t">عرض ملف الوورد</div><div class="asec-body">' +
    rowHTML({label:'حجم خط الملف', value: ar(S.fontSize) + ' · ' + ['ورقي','أبيض','ليلي'][S.paper|0], icon:'book', tint:'#5D4037', act:'wordstyle'}) +
    '</div></div>';

  h += '<div class="asec"><div class="asec-t">المزيد</div><div class="asec-body">' +
    rowHTML({label:'الملفات والنسخ الاحتياطي', value:'استيراد، نسخة احتياطية، استرجاع', icon:'folder', tint:'#00695C', act:'files'}) +
    rowHTML({label:'تقييم البرنامج', value:'افتح صفحة المتجر', icon:'check', tint:'#F9A825', act:'rate'}) +
    '</div></div>';

  h += '<div class="asec"><div class="asec-t">حول التطبيق</div><div class="asec-body">' +
    rowHTML({label:'إصدار التطبيق', value: VERSION + ' (' + ar(83) + ')', icon:'settings', tint:'#5D4037'}) +
    rowHTML({label:'التواصل مع المطور', value:'واتساب · البريد', icon:'people', tint:'#1565C0', act:'contact'}) +
    rowHTML({label:'المصادر والرخص', icon:'book', tint:'#6D4C41', act:'sources'}) +
    rowHTML({label:'سياسة الخصوصية', icon:'check', tint:'#37474F', act:'privacy'}) +
    '</div></div>';
  return h;
}
function hourLabel(h){ var s = h < 12 ? 'ص' : 'م'; var x = h % 12; if(x === 0) x = 12; return ar(x) + ':٠٠ ' + s; }




/* ---------- ميداليات ألقاب التبجيل داخل المتن ---------- */
var HONOR = [
  ['رضي الله عنهما', 'rdi6b', 1.2007],
  ['رضي الله عنهم', 'rdi6a', 1.4589],
  ['رضي الله عنهن', 'rdi6c', 1.4211],
  ['رضي الله عنها', 'rdi69', 1.1908],
  ['رضي الله عنه', 'rdi68', 1.2056],
  ['صلى الله عليه وسلم', 'saw', 0.9671],
  ['ﷺ', 'saw', 0.9671]
];
function matnHTML(txt, fs){
  var t = String(txt || '');
  var out = '';
  var i = 0;
  while(i < t.length){
    var hit = null;
    for(var k = 0; k < HONOR.length; k++){
      var word = HONOR[k][0];
      if(t.substr(i, word.length) === word){ hit = HONOR[k]; break; }
    }
    if(hit){
      var h = Math.round(fs * 1.05);
      var w = Math.round(h * hit[2]);
      out += '<img class="mdl" src="medals/' + hit[1] + '.png" alt="' + esc(hit[0]) + '" style="height:' + h + 'px;width:' + w + 'px">';
      i += hit[0].length;
    } else {
      out += esc(t.charAt(i));
      i++;
    }
  }
  return out;
}
/* ---------- القراءة والحفظ ---------- */
function readPickScreen(){
  var h = '<div class="a-cards" style="padding-top:6px">';
  BOOKS.forEach(function(bk){
    var last = S.last[String(bk.v)] || 0;
    h += '<button class="a-big" data-read="' + bk.v + '">' +
      '<div class="ic" style="background:var(--mem12);color:var(--mem)">' + icon('book', 22) + '</div>' +
      '<div class="tx"><div class="tt" style="color:var(--mem)">' + esc(bk.name) + '</div>' +
      '<div class="ss">' + ar(bk.n) + ' حديثًا' + (last ? ' · آخر موضع: الحديث ' + ar(last) : '') + '</div></div>' +
      '<div class="ar">‹</div></button>';
  });
  h += '</div>';
  return h;
}
function shareApp(){
  var txt = 'رفيق حفظ السُّنَّة — تطبيق لمتابعة حفظك ومراجعتك للحديث، ومعه ثلاثة كتب مشكولة: الأربعون النووية، ورياض الصالحين، وعمدة الأحكام.\n' +
    'للتحميل: https://rafiq-sunnah-apk.hazem-elkashef.workers.dev/rafiq.apk';
  if(navigator.share){ navigator.share({text:txt}).catch(function(){}); return; }
  if(navigator.clipboard){ navigator.clipboard.writeText(txt).then(function(){ toast('اتنسخ النص'); }); return; }
  toast('المشاركة مش متاحة هنا');
}





/* ---------- التنبيهات ---------- */
var remTimer = null;
function nextReminderMs(){
  var h = gv('hour', 8);
  var now = new Date();
  var at = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, 0, 0, 0);
  if(at.getTime() <= now.getTime()) at = new Date(at.getTime() + DAY);
  return at.getTime() - now.getTime();
}
function fireReminder(){
  if(!gv('reminderOn', false)) return;
  if(!window.Notification || Notification.permission !== 'granted') return;
  var t = today();
  var due = 0;
  sources().forEach(function(src){
    rowsFor(src.kind, src.id, S.unit, S.perPage).forEach(function(row){
      if(row.rec && overdue(row.rec, t)) due++;
    });
  });
  var body = due ? ('عندك ' + ar(due) + ' صف مستحق للمراجعة النهارده') : 'مفيش مراجعة مستحقة النهارده — افتح التطبيق وزوّد حفظك';
  try { new Notification('رفيق حفظ السنة', {body:body, icon:'icons/icon-192.png', tag:'rafiq-daily'}); } catch(e){}
}
function scheduleReminder(){
  if(remTimer) { clearTimeout(remTimer); remTimer = null; }
  if(!gv('reminderOn', false)) return;
  var ms = nextReminderMs();
  if(ms > 0 && ms < 2147483000){
    remTimer = setTimeout(function(){ fireReminder(); scheduleReminder(); }, ms);
  }
}
/* ---------- جدول المراجعة ---------- */
var SCH = {tab:0};
function scheduleScreen(){
  var t = today();
  var week = t + 7 * DAY;
  var items = [];
  sources().forEach(function(src){
    rowsFor(src.kind, src.id, S.unit, S.perPage).forEach(function(row){
      if(!row.rec) return;
      var due = nextRev(row.rec);
      if(due === Infinity) return;
      items.push({src:src, row:row, due:dayStart(due), late:overdue(row.rec, t)});
    });
  });
  var list = items.filter(function(it){
    if(SCH.tab === 0) return it.late || it.due <= t;
    if(SCH.tab === 1) return it.due <= week;
    return true;
  }).sort(function(a, b){ return a.due - b.due; });
  var tabs = ['اليوم', 'الأسبوع', 'الكل'];
  var h = '<div class="a-tabs">' + tabs.map(function(nm, i){
    return '<button class="a-tab' + (SCH.tab === i ? ' on' : '') + '" data-tab="' + i + '">' + nm + '</button>';
  }).join('') + '</div>';
  if(!list.length){
    h += '<div class="empty" style="margin:20px">' + (SCH.tab === 0 ? 'مفيش مراجعة مستحقة النهارده.' : 'مفيش حاجة في المدى ده.') + '</div>';
    return h;
  }
  var groups = {}, order = [];
  list.forEach(function(it){
    var k = String(it.due);
    if(!groups[k]){ groups[k] = {due:it.due, late:it.late, items:[]}; order.push(k); }
    groups[k].items.push(it);
  });
  h += '<div class="sched">';
  order.forEach(function(k){
    var g = groups[k];
    var byName = {}, names = [];
    var count = 0;
    g.items.forEach(function(it){
      if(!byName[it.src.name]){ byName[it.src.name] = {name:it.src.name, kind:it.src.kind, v:it.src.id, first:it.row.hadiths[0], rows:[]}; names.push(it.src.name); }
      byName[it.src.name].rows.push(it.row);
      count += it.row.hadiths.length;
    });
    h += '<div class="sc-card' + (g.late ? ' late' : '') + '">' +
      '<div class="sc-h">' + (g.late ? 'متأخرة · ' : '') + fmtDate(g.due) + ' · ' + ar(count) + ' حديثًا</div>' +
      names.map(function(nm){
        var it = byName[nm];
        return '<div class="sc-row"><div class="tx"><div class="nm">' + esc(nm) + '</div>' +
          '<div class="sub">' + ar(it.rows.length) + ' صف · ' + ar(it.rows.reduce(function(a, r){ return a + r.hadiths.length; }, 0)) + ' حديثًا</div></div>' +
          '<button class="a-btn ' + (g.late ? 'miss' : 'green') + '" data-open="' + it.v + ':' + it.first + '">مراجعة</button></div>';
      }).join('') + '</div>';
  });
  h += '</div>';
  return h;
}

/* ---------- من الراوي: اختيار الكتاب ---------- */
function rawiScreen(){
  var t = today();
  var rw = S.rawi || {a:0, c:0, la:0, lc:0};
  var pct = rw.a ? Math.round(rw.c * 100 / rw.a) : 0;
  var h = '<div class="a-line" style="padding:12px;margin:8px 10px 4px">' +
    '<div style="display:flex;align-items:center"><div style="font-size:15px;font-weight:700;color:var(--mem)">من الراوي</div>' +
    '<div style="flex:1"></div><div style="font-size:12px;color:var(--sub)">الإجمالي في الكتب الثلاثة</div></div>' +
    '<div style="height:20px;background:var(--row);border-radius:10px;overflow:hidden;margin:14px 0 6px">' +
    '<div style="height:100%;width:' + pct + '%;background:var(--mem)"></div></div>' +
    (rw.a === 0
      ? '<div style="font-size:13px;color:var(--sub);text-align:center">لم تُختبر بعد — اختبر نفسك في الرواة</div>'
      : '<div style="display:flex;font-size:12px;color:var(--text)"><div>آخر جلسة: ' + ar(rw.lc) + ' من ' + ar(rw.la) + '</div>' +
        '<div style="flex:1"></div><div style="color:var(--sub);font-size:13px">الإجمالي: ' + ar(rw.c) + ' من ' + ar(rw.a) + '</div></div>') +
    '</div>';
  h += '<div class="a-cards" style="padding-top:6px">';
  BOOKS.forEach(function(bk){
    var rows = rowsOf(bk.v, S.unit, S.perPage);
    var g = 0, r = 0, n = 0;
    rows.forEach(function(row){
      if(!row.rec) n++;
      else if(overdue(row.rec, t)) r++;
      else g++;
    });
    h += '<button class="a-big" data-quiz="' + bk.v + '" style="align-items:flex-start;flex-direction:column;gap:6px">' +
      '<div style="display:flex;align-items:center;gap:10px;width:100%">' +
      '<div class="ic" style="background:var(--mem12);color:var(--mem)">' + icon('people', 22) + '</div>' +
      '<div class="tx"><div class="tt" style="color:var(--mem)">' + esc(bk.name) + '</div>' +
      '<div class="ss">اختبر نفسك في رواته</div></div><div class="ar">‹</div></div>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;width:100%">' +
      '<span class="v-chip g">' + ar(g) + ' محفوظ</span>' +
      '<span class="v-chip r">' + ar(r) + ' للمراجعة</span>' +
      '<span class="v-chip" style="background:var(--row);color:var(--sub)">' + ar(n) + ' غير محفوظ</span>' +
      '</div></button>';
  });
  h += '</div>';
  return h;
}

/* ---------- قوائم المحفوظ / للمراجعة / غير المحفوظ ---------- */
function listScreen(mode){
  var t = today();
  var out = [];
  sources().forEach(function(src){
    rowsFor(src.kind, src.id, S.unit, S.perPage).forEach(function(row){
      var st = !row.rec ? 2 : (overdue(row.rec, t) ? 1 : 0);
      if(st === mode) out.push({src:src, row:row});
    });
  });
  if(!out.length) return '<div class="empty" style="margin:20px">مفيش حاجة هنا لسه.</div>';
  var h = '<div class="v-list">';
  out.slice(0, 400).forEach(function(it){
    var nm = it.row.hadiths.length > 1 ? ('حديث ' + ar(it.row.hadiths[0]) + '–' + ar(it.row.hadiths[it.row.hadiths.length - 1])) : it.row.label;
    h += '<div class="v-row" data-open="' + it.src.id + ':' + it.row.hadiths[0] + '">' +
      '<span class="v-dot"><i class="d18 ' + (mode === 0 ? '' : mode === 1 ? '' : 'unm') + '" style="background:' + (mode === 0 ? 'var(--mem)' : mode === 1 ? 'var(--miss)' : 'var(--line)') + '"></i></span>' +
      '<div style="flex:1"><div class="v-pn">' + esc(it.src.name) + '</div>' +
      '<div style="font-size:12px;color:var(--sub)">' + esc(nm) + '</div></div><div class="ar">‹</div></div>';
  });
  h += '</div>';
  if(out.length > 400) h += '<div class="empty" style="margin:12px">معروض أول ٤٠٠ صف.</div>';
  return h;
}


/* ---------- استيراد ملف وورد لمجلد ---------- */
function unzipDocx(buf){
  var dv = new DataView(buf);
  var u8 = new Uint8Array(buf);
  // نهاية الفهرس المركزي
  var eocd = -1;
  for(var i = u8.length - 22; i >= 0 && i > u8.length - 66000; i--){
    if(dv.getUint32(i, true) === 0x06054b50){ eocd = i; break; }
  }
  if(eocd < 0) return Promise.reject(new Error('zip'));
  var count = dv.getUint16(eocd + 10, true);
  var off = dv.getUint32(eocd + 16, true);
  var jobs = [];
  for(var n = 0; n < count; n++){
    if(dv.getUint32(off, true) !== 0x02014b50) break;
    var method = dv.getUint16(off + 10, true);
    var csize = dv.getUint32(off + 20, true);
    var nameLen = dv.getUint16(off + 28, true);
    var extraLen = dv.getUint16(off + 30, true);
    var cmtLen = dv.getUint16(off + 32, true);
    var local = dv.getUint32(off + 42, true);
    var name = new TextDecoder().decode(u8.subarray(off + 46, off + 46 + nameLen));
    if(name === 'word/document.xml'){
      var lName = dv.getUint16(local + 26, true);
      var lExtra = dv.getUint16(local + 28, true);
      var start = local + 30 + lName + lExtra;
      var data = u8.subarray(start, start + csize);
      jobs.push((method === 0 ? Promise.resolve(data) : inflateRaw(data)));
    }
    off += 46 + nameLen + extraLen + cmtLen;
  }
  return jobs.length ? jobs[0].then(function(bytes){ return new TextDecoder().decode(bytes); })
                     : Promise.reject(new Error('nodoc'));
}
function inflateRaw(bytes){
  if(typeof DecompressionStream === 'undefined') return Promise.reject(new Error('nodeflate'));
  var ds = new DecompressionStream('deflate-raw');
  var stream = new Blob([bytes]).stream().pipeThrough(ds);
  return new Response(stream).arrayBuffer().then(function(b){ return new Uint8Array(b); });
}
function docxParagraphs(xml){
  var out = [];
  var pre = /<w:p[ >][\s\S]*?<\/w:p>|<w:p\/>/g, m;
  while((m = pre.exec(xml))){
    var t = '', tre = /<w:t(?: [^>]*)?>([\s\S]*?)<\/w:t>/g, tm;
    while((tm = tre.exec(m[0]))) t += xmlUnescape(tm[1]);
    out.push(t);
  }
  return out;
}
function xmlUnescape(s){
  return s.replace(/&(#x?[0-9a-fA-F]+|amp|lt|gt|quot|apos);/g, function(_, e){
    if(e === 'amp') return '&';
    if(e === 'lt') return '<';
    if(e === 'gt') return '>';
    if(e === 'quot') return '"';
    if(e === 'apos') return "'";
    if(e.charAt(0) === '#'){
      var code = e.charAt(1).toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      try { return String.fromCodePoint(code); } catch(_) { return ''; }
    }
    return '';
  });
}
var NUM_LINE = /^[\s]*[\(\[]?[0-9٠-٩]{1,4}[\s]*[-–.)\]]\s*/;
var PAGE_LINE = /^\[\[\s*صفحة\s*([0-9٠-٩]+)\s*\]\]$/;
function parseDocxHadiths(paras){
  var items = [], cur = null, page = 1;
  paras.forEach(function(raw){
    var line = (raw || '').trim();
    if(!line) return;
    var pm = PAGE_LINE.exec(line);
    if(pm){
      page = parseInt(pm[1].replace(/[٠-٩]/g, function(d){ return ARD.indexOf(d); }), 10) || page;
      if(cur){ cur.page = page; }
      return;
    }
    if(NUM_LINE.test(line)){
      if(cur) items.push(cur);
      cur = {n: items.length + 1, page: page, text: line.replace(NUM_LINE, '')};
    } else if(cur){
      cur.text += '\n' + line;
    } else {
      cur = {n: 1, page: page, text: line};
    }
  });
  if(cur) items.push(cur);
  items.forEach(function(it, i){ it.n = i + 1; });
  return items;
}
function importDocx(){
  var inp = document.createElement('input');
  inp.type = 'file';
  inp.accept = '.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  inp.onchange = function(){
    var f = inp.files && inp.files[0];
    if(!f) return;
    toast('بيقرا الملف…');
    f.arrayBuffer().then(unzipDocx).then(function(xml){
      var items = parseDocxHadiths(docxParagraphs(xml));
      if(!items.length){ toast('مفيش أحاديث في الملف'); return; }
      var pages = items[items.length - 1].page || Math.ceil(items.length / (S.perPage || 10));
      var name = f.name.replace(/\.docx$/i, '');
      openDlg('<div class="dlg-t">استيراد ملف وورد</div>' +
        '<div class="dlg-sub">' + esc(name) + ' · ' + ar(items.length) + ' حديثًا · ' + ar(pages) + ' صفحة</div>' +
        '<div class="dlg-a"><button class="btn ghost" data-close>إلغاء</button><button class="btn green" id="dx-ok">أضف مجلدًا</button></div>');
      el('dx-ok').onclick = function(){
        S.folders = S.folders || [];
        S.folders.push({id:'f' + Date.now().toString(36), name:name, pages:pages, file:{name:f.name, type:f.type, size:f.size}, texts:items});
        idbPut('file_' + S.folders[S.folders.length - 1].id, f).catch(function(){});
        save(); closeDlg(); render();
        toast('اتضاف المجلد · ' + ar(items.length) + ' حديثًا');
      };
    }).catch(function(){
      toast('مش قادر أقرا الملف — لازم يكون .docx');
    });
  };
  inp.click();
}

/* ---------- قراءة مجلد مستورد ---------- */
function folderReader(id, page){
  var f = (S.folders || []).filter(function(x){ return x.id === id; })[0];
  if(!f || !f.texts || !f.texts.length) return '<div class="empty">المجلد ده مفيهوش أحاديث مستوردة.</div>';
  var maxPage = 1;
  f.texts.forEach(function(t){ if(t.page > maxPage) maxPage = t.page; });
  var pg = Math.min(Math.max(1, page || 1), maxPage);
  var fs = S.fontSize || 19;
  var ink = ['#212121','#3E2723','#0D47A1','#1B5E20'][S.ink|0] || '#212121';
  var paperBg = ['', '#FFFFFF', '#14100C'][S.paper|0] || '';
  var items = f.texts.filter(function(t){ return t.page === pg; });
  var h = '<div class="pnav"><button class="pbtn" id="fr-next"' + (pg < maxPage ? '' : ' disabled') + '>التالي</button>' +
    '<div class="pmid"><div class="pn">صفحة ' + ar(pg) + ' من ' + ar(maxPage) + '</div></div>' +
    '<button class="pbtn" id="fr-prev"' + (pg > 1 ? '' : ' disabled') + '>السابق</button></div>';
  h += items.map(function(it){
    return '<div class="hitem2"' + (paperBg ? ' style="background:' + paperBg + '"' : '') + '>' +
      '<div class="h-head"><span class="h-bn">الحديث ' + ar(it.n) + '</span></div>' +
      '<div class="h-matn2" style="font-size:' + fs + 'px;line-height:' + Math.round(fs * 2.1) + 'px;color:' + ink + '">' + matnHTML(it.text, fs) + '</div>' +
      '</div>';
  }).join('');
  return h;
}
/* ---------- مجلداتي ---------- */
function idb(){
  return new Promise(function(res, rej){
    var rq = indexedDB.open('rafiq_files', 1);
    rq.onupgradeneeded = function(){ rq.result.createObjectStore('f'); };
    rq.onsuccess = function(){ res(rq.result); };
    rq.onerror = function(){ rej(rq.error); };
  });
}
function idbPut(key, blob){
  return idb().then(function(db){
    return new Promise(function(res, rej){
      var tx = db.transaction('f', 'readwrite');
      tx.objectStore('f').put(blob, key);
      tx.oncomplete = function(){ res(1); };
      tx.onerror = function(){ rej(tx.error); };
    });
  });
}
function idbGet(key){
  return idb().then(function(db){
    return new Promise(function(res, rej){
      var tx = db.transaction('f', 'readonly');
      var rq = tx.objectStore('f').get(key);
      rq.onsuccess = function(){ res(rq.result || null); };
      rq.onerror = function(){ rej(rq.error); };
    });
  });
}
function idbDel(key){
  return idb().then(function(db){
    return new Promise(function(res){
      var tx = db.transaction('f', 'readwrite');
      tx.objectStore('f').delete(key);
      tx.oncomplete = function(){ res(1); };
    });
  });
}
function foldersScreen(){
  var t = today();
  var fs = S.folders || [];
  var h = '<div class="a-cards" style="padding-top:4px">';
  if(!fs.length){
    h += '<div class="empty" style="margin:14px">لسه مفيش مجلدات. ضيف مجلد باسمه وعدد صفحاته، ولو عايز اربط بيه ملف PDF أو وورد تقراه من هنا.</div>';
  }
  fs.forEach(function(f){
    var rows = folderRows(f);
    var done = rows.filter(function(r){ return r.rec; }).length;
    var pct = rows.length ? Math.round(done * 100 / rows.length) : 0;
    h += '<div class="a-big" style="align-items:flex-start;flex-direction:column;gap:6px">' +
      '<div style="display:flex;align-items:center;gap:10px;width:100%">' +
      '<div class="ic" style="background:var(--mem12);color:var(--mem)">' + icon('folder', 22) + '</div>' +
      '<div class="tx" data-folder="' + f.id + '"><div class="tt" style="color:var(--mem)">' + esc(f.name) + '</div>' +
      '<div class="ss">' + ar(f.pages) + ' صفحة · ' + ar(pct) + '٪</div></div>' +
      '<button class="navbtn" data-edit="' + f.id + '" style="margin-inline-start:auto">' + icon('edit', 18) + '</button></div>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;width:100%">' +
      '<button class="pbtn" data-file="' + f.id + '" style="height:34px;font-size:12px">' + (f.file ? 'الملف: ' + esc(f.file.name.slice(0, 18)) : 'اربط ملف PDF/وورد') + '</button>' +
      (f.texts && f.texts.length ? '<button class="pbtn" data-read="' + f.id + '" style="height:34px;font-size:12px">اقرأ</button>' : '') +
      (f.file ? '<button class="pbtn" data-openfile="' + f.id + '" style="height:34px;font-size:12px">افتح الملف</button>' : '') +
      '<button class="pbtn" data-del="' + f.id + '" style="height:34px;font-size:12px;color:var(--miss);border-color:var(--miss)">حذف</button>' +
      '</div></div>';
  });
  h += '</div>';
  h += '<div style="padding:12px"><button class="q-main" id="f-add">مجلد جديد</button>' +
    '<button class="q-out" id="f-docx" style="margin-top:8px">استيراد ملف وورد</button></div>';
  return h;
}
function wireFolders(){
  var view = el('view');
  Array.prototype.forEach.call(view.querySelectorAll('[data-folder]'), function(b){
    b.onclick = function(){ go('#/rec/folder/' + b.getAttribute('data-folder')); };
  });
  Array.prototype.forEach.call(view.querySelectorAll('[data-edit]'), function(b){
    b.onclick = function(e){ e.stopPropagation(); folderDialog(b.getAttribute('data-edit')); };
  });
  Array.prototype.forEach.call(view.querySelectorAll('[data-del]'), function(b){
    b.onclick = function(e){
      e.stopPropagation();
      var id = b.getAttribute('data-del');
      var f = (S.folders || []).filter(function(x){ return x.id === id; })[0];
      confirmBox('حذف المجلد', 'هتحذف «' + (f ? f.name : '') + '» وسجلاته. مش هينفع نرجّعها.', 'حذف', function(){
        S.folders = (S.folders || []).filter(function(x){ return x.id !== id; });
        folderRowsCacheClear(id);
        idbDel('file_' + id).catch(function(){});
        save(); render();
      }, true);
    };
  });
  Array.prototype.forEach.call(view.querySelectorAll('[data-read]'), function(b){
    b.onclick = function(e){ e.stopPropagation(); go('#/fread/' + b.getAttribute('data-read') + '/1'); };
  });
  Array.prototype.forEach.call(view.querySelectorAll('[data-file]'), function(b){
    b.onclick = function(e){ e.stopPropagation(); pickFile(b.getAttribute('data-file')); };
  });
  Array.prototype.forEach.call(view.querySelectorAll('[data-openfile]'), function(b){
    b.onclick = function(e){
      e.stopPropagation();
      var id = b.getAttribute('data-openfile');
      idbGet('file_' + id).then(function(blob){
        if(!blob){ toast('الملف مش موجود على الجهاز ده'); return; }
        var u = URL.createObjectURL(blob);
        window.open(u, '_blank');
      }).catch(function(){ toast('مش قادر أفتح الملف'); });
    };
  });
  var ad = el('f-add');
  if(ad) ad.onclick = function(){ folderDialog(''); };
  var dx = el('f-docx');
  if(dx) dx.onclick = importDocx;
}
function folderRowsCacheClear(){}
function pickFile(id){
  var inp = document.createElement('input');
  inp.type = 'file';
  inp.accept = '.pdf,.doc,.docx,.txt,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  inp.onchange = function(){
    var fl = inp.files && inp.files[0];
    if(!fl) return;
    var f = (S.folders || []).filter(function(x){ return x.id === id; })[0];
    if(!f) return;
    idbPut('file_' + id, fl).then(function(){
      f.file = {name: fl.name, type: fl.type, size: fl.size};
      save(); render();
      toast('الملف اتربط بالمجلد');
    }).catch(function(){ toast('مش قادر أحفظ الملف'); });
  };
  inp.click();
}
function folderDialog(id){
  var f = id ? (S.folders || []).filter(function(x){ return x.id === id; })[0] : null;
  var nm = f ? f.name : '';
  var pg = f ? f.pages : 20;
  openDlg('<div class="dlg-t">' + (f ? 'تعديل المجلد' : 'مجلد جديد') + '</div>' +
    '<div class="dlg-sub">اسم المجلد وعدد صفحاته. الوحدة هتكون صفحة صفحة.</div>' +
    '<input class="sd-in" id="f-nm" placeholder="اسم المجلد" value="' + esc(nm) + '">' +
    '<input class="sd-in" id="f-pg" type="number" min="1" max="2000" value="' + pg + '" style="margin-top:8px">' +
    '<div class="dlg-btns"><button class="dlg-ok" id="f-save">حفظ</button>' +
    '<button class="dlg-no" id="f-cancel">إغلاق</button></div>');
  var sv = el('f-save'), cn = el('f-cancel');
  if(cn) cn.onclick = closeDlg;
  if(sv) sv.onclick = function(){
    var name = (el('f-nm').value || '').trim();
    var pages = Math.max(1, Math.min(2000, parseInt(el('f-pg').value, 10) || 1));
    if(!name){ toast('اكتب اسم المجلد'); return; }
    if(f){ f.name = name; f.pages = pages; }
    else { S.folders = S.folders || []; S.folders.push({id:'f' + Date.now().toString(36), name:name, pages:pages, file:null}); }
    save(); closeDlg(); render();
  };
}
/* ---------- من الراوي: الاختبار ---------- */
var QZ = {v:0, label:'', pool:[], i:0, chosen:-1, cor:0, ans:0, done:false};
function seedShuffle(arr, seed){
  var a = arr.slice();
  var x = seed % 2147483647; if(x <= 0) x += 2147483646;
  function rnd(){ x = (x * 16807) % 2147483647; return (x - 1) / 2147483646; }
  for(var i = a.length - 1; i > 0; i--){ var j = Math.floor(rnd() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
  return a;
}
function qOptions(h){
  var list = [h.s];
  (h.d || []).forEach(function(d){ if(d && d.trim() && list.indexOf(d) < 0) list.push(d); });
  return seedShuffle(list, h.v * 100003 + (h.p || 0) * 1009 + h.n);
}
function startQuiz(v, groups){
  var pool = quizPoolOf(v);
  if(groups && groups.length){
    pool = pool.filter(function(h){
      return groups.some(function(g){ return g && g.test && g.test(h); });
    });
  }
  if(!pool.length){ toast('مفيش أسئلة في النطاق ده'); return; }
  QZ = {v:v, label:bookName(v), pool:pool, i:0, chosen:-1, cor:0, ans:0, done:false};
  go('#/quiz');
}
function quizScreen(){
  var h;
  if(QZ.done){
    var pct = QZ.ans ? Math.round(QZ.cor * 100 / QZ.ans) : 0;
    h = '<div style="padding:16px;text-align:center">' +
      '<div class="q-card" style="padding:14px">' +
      '<div style="font-size:15px;font-weight:700;color:var(--text)">' + esc(QZ.label) + '</div>' +
      '<div style="height:12px;background:var(--row);border-radius:6px;overflow:hidden;margin:12px 0">' +
      '<div style="height:100%;width:' + pct + '%;background:var(--mem)"></div></div>' +
      '<div style="font-size:15px;font-weight:700;color:var(--text)">أجبت ' + ar(QZ.cor) + ' من ' + ar(QZ.ans) + ' صحيحًا</div>' +
      '<div style="font-size:12px;color:var(--sub);margin-top:4px">' + ar(pct) + '٪</div></div>' +
      '<button class="q-main" id="q-again" style="margin-top:14px">أعد الاختبار</button>' +
      '<button class="q-out" id="q-back" style="margin-top:8px">رجوع</button></div>';
    return h;
  }
  h = QZ.pool[QZ.i];
  if(!h) return '<div class="empty">لا يوجد اختبار مفتوح</div>';
  var opts = qOptions(h);
  var answered = QZ.chosen >= 0;
  var stem = h.h || '';
  var sep = stem.indexOf(': ');
  var hasBab = sep > 0 && sep < 90 && (stem.indexOf('في باب') === 0 || stem.indexOf('في كتاب') === 0);
  var out = '<div style="padding:0 10px 12px">';
  out += '<div style="font-size:13px;color:var(--sub);padding:6px 4px">سؤال ' + ar(QZ.i + 1) + ' من ' + ar(QZ.pool.length) + '</div>';
  out += '<div class="q-card"><div style="padding:12px">' +
    '<div style="font-size:12px;color:var(--sub);text-align:right">' + esc(h.k && h.k !== bookName(h.v) ? bookName(h.v) + ' · ' + h.k : bookName(h.v)) + (h.b ? ' · ' + esc(h.b) : '') + '</div>';
  if(hasBab){
    out += '<div style="font-size:13px;font-weight:700;color:var(--mem);text-align:center;line-height:1.7;margin-top:6px">' + esc(stem.slice(0, sep)) + '</div>';
    out += '<div class="h-matn2" style="font-size:19px;line-height:2.1;text-align:center">' + esc(stem.slice(sep + 2)) + '</div>';
  } else {
    out += '<div class="h-matn2" style="font-size:19px;line-height:2.1;text-align:center">' + esc(stem) + '</div>';
  }
  out += '<div style="font-size:15px;font-weight:700;color:#1565C0;text-align:center;margin-top:10px">مَن راوي هذا الحديث؟</div>' +
    '</div></div>';
  opts.forEach(function(name, idx){
    var isC = name === h.s;
    var mine = answered && QZ.chosen === idx;
    var cls = 'q-opt';
    if(answered){ if(isC) cls += ' ok'; else if(mine) cls += ' no'; }
    out += '<div class="' + cls + '" data-opt="' + idx + '">' +
      '<div style="flex:1"><div style="font-size:16px;' + (answered && isC ? 'font-weight:700;' : '') + '">' + esc(name) + '</div>' +
      (answered && (isC || mine) ? '<div style="font-size:11px;margin-top:2px;color:' + (isC ? 'var(--mem)' : 'var(--miss)') + '">' + (isC ? 'الإجابة الصحيحة' : 'إجابتك') + '</div>' : '') +
      '</div>' +
      (answered && isC ? '<span style="color:var(--mem)">' + icon('check', 18) + '</span>' : '') +
      (answered && mine && !isC ? '<span style="color:var(--miss)">' + icon('close', 18) + '</span>' : '') +
      '</div>';
  });
  if(answered){
    out += '<div class="q-card" style="margin-top:10px"><div style="padding:12px">' +
      '<div style="font-size:13px;font-weight:700;color:var(--mem)">' + esc(bookName(h.v)) + ' · الحديث ' + ar(h.n) + '</div>' +
      '<div style="font-size:13px;color:var(--sub);margin-top:4px">الراوي: ' + esc(h.sf || h.s) + '</div>' +
      '<div class="h-matn2" style="font-size:19px;line-height:2.15;margin-top:10px">' + esc(h.m || '') + '</div></div></div>';
    out += '<button class="q-out" id="q-open" style="margin-top:8px">افتح في الكتاب · الحديث ' + ar(h.n) + '</button>';
    out += '<button class="q-main" id="q-next" style="margin-top:6px">' + (QZ.i + 1 >= QZ.pool.length ? 'أظهر النتيجة' : 'التالي') + '</button>';
  }
  out += '</div>';
  return out;
}
function quizAnswer(idx){
  if(QZ.chosen >= 0 || QZ.done) return;
  var h = QZ.pool[QZ.i];
  var opts = qOptions(h);
  QZ.chosen = idx;
  QZ.ans++;
  if(opts[idx] === h.s) QZ.cor++;
  if(!S.rawi) S.rawi = {a:0, c:0, la:0, lc:0};
  S.rawi.a = (S.rawi.a || 0) + 1;
  if(opts[idx] === h.s) S.rawi.c = (S.rawi.c || 0) + 1;
  S.rawi.la = QZ.ans; S.rawi.lc = QZ.cor;
  save();
  render();
  var nx = el('q-next');
  if(nx) nx.onclick = quizNext;
  var op = el('q-open');
  if(op) op.onclick = function(){ go('#/read/' + h.v + '/' + h.n); };
}
function quizNext(){
  if(QZ.i + 1 >= QZ.pool.length){ QZ.done = true; }
  else { QZ.i++; QZ.chosen = -1; }
  render();
  if(!QZ.done){
    var nx = el('q-next'); if(nx) nx.onclick = quizNext;
  } else {
    var ag = el('q-again'); if(ag) ag.onclick = function(){ startQuiz(QZ.v, []); };
    var bk = el('q-back'); if(bk) bk.onclick = function(){ go('#/rawi'); };
  }
}
/* ---------- من الراوي: اختيار الأبواب ---------- */
var RB = {v:0, sel:{}};
function quizPoolOf(v){
  return (QB[v] || []).filter(function(h){ return !h.x && h.s && h.h; });
}
function babsOf(v){
  var pool = quizPoolOf(v);
  var secs = SECS[String(v)] || [];
  var real = secs.filter(function(sc){ return (sc.b || '').trim() !== ''; });
  var groups = [];
  if(real.length > 1){
    secs.forEach(function(sc){
      if((sc.b || '').trim() === '' && secs.length > 1) return;
      var cnt = pool.filter(function(h){ return h.k === sc.k && h.b === sc.b; }).length;
      if(!cnt) return;
      groups.push({
        key: sc.k + '|' + sc.b,
        label: (sc.k && sc.b) ? (sc.k + ' · ' + sc.b) : (sc.b || sc.k || bookName(v)),
        sub: ar(cnt) + ' حديثًا',
        count: cnt,
        test: (function(k, bb){ return function(h){ return h.k === k && h.b === bb; }; })(sc.k, sc.b)
      });
    });
  }
  if(!groups.length){
    // كتاب مش متقسم أبواب: مجموعات كل عشرة أحاديث، والأرقام بتتحسب من عدد أحاديث الكتاب
    var sorted = pool.slice().sort(function(x, y){ return x.n - y.n; });
    var total = sorted.length;
    for(var i = 0; i < total; i += 10){
      var chunk = sorted.slice(i, i + 10);
      var from = i + 1, to = i + chunk.length;
      var keys = {};
      chunk.forEach(function(h){ keys[h.v + ':' + (h.p || 0) + ':' + h.n] = 1; });
      groups.push({
        key: 'range:' + from + '-' + to,
        label: from === to ? ('الحديث ' + ar(from)) : ('الحديث ' + ar(from) + '–' + ar(to)),
        sub: ar(chunk.length) + ' حديثًا',
        count: chunk.length,
        test: (function(kk){ return function(h){ return !!kk[h.v + ':' + (h.p || 0) + ':' + h.n]; }; })(keys)
      });
    }
  }
  return {pool:pool, groups:groups};
}
function rawiBabsScreen(v){
  if(RB.v !== v){ RB = {v:v, sel:{}}; }
  if(!QB[v]) return '<div class="empty">بنجهّز الكتاب…</div>';
  var bk = bookName(v);
  var d = babsOf(v);
  var pool = d.pool, groups = d.groups;
  var selN = Object.keys(RB.sel).length;
  var whole = selN === 0;
  var picked = whole ? pool : pool.filter(function(h){
    return Object.keys(RB.sel).some(function(i){ return groups[+i] && groups[+i].test(h); });
  });
  var h = '<div style="display:flex;flex-direction:column;min-height:calc(100vh - 62px)">';
  h += '<div class="v-head" style="padding:12px;background:var(--card);box-shadow:var(--sh1)">' +
    '<div style="font-size:13px;color:var(--sub)">' + ar(pool.length) + ' سؤالًا في الكتاب · ' + ar(groups.length) + ' مجموعات</div>' +
    '<div style="font-size:12px;color:var(--sub);margin-top:4px">اختر بابًا أو أكتر، أو اختبر الكتاب كله.</div></div>';
  h += '<div class="v-list" style="flex:1;padding-bottom:12px">';
  h += '<div class="v-row" data-sec="-1">' + chkBox(whole) +
    '<div style="flex:1"><div class="v-pn">الكتاب كله</div><div style="font-size:12px;color:var(--sub)">' + ar(pool.length) + ' حديثًا</div></div></div>';
  groups.forEach(function(g, i){
    var on = !!RB.sel[i];
    h += '<div class="v-row" data-sec="' + i + '">' + chkBox(on) +
      '<div style="flex:1"><div class="v-pn">' + esc(g.label) + '</div>' +
      '<div style="font-size:12px;color:var(--sub)">' + g.sub + '</div></div></div>';
  });
  h += '</div>';
  var barText = whole ? ('الكتاب كله · ' + ar(picked.length) + ' حديثًا')
    : (ar(selN) + (selN === 1 ? ' باب · ' : ' أبواب · ') + ar(picked.length) + ' حديثًا');
  h += '<div class="v-bar" style="margin-top:auto"><div class="top"><div class="per">' + barText + '</div></div>' +
    '<div class="btns"><button class="mem" id="rb-start">ابدأ الاختبار</button></div></div>';
  h += '</div>';
  return h;
}
function chkBox(on){
  return '<span class="v-dot">' + (on
    ? '<span class="cbx on">' + icon('check', 14) + '</span>'
    : '<span class="cbx"></span>') + '</span>';
}
function wireRawiBabs(v){
  var view = el('view');
  Array.prototype.forEach.call(view.querySelectorAll('[data-sec]'), function(row){
    row.onclick = function(){
      var i = +row.getAttribute('data-sec');
      var gs = babsOf(v).groups;
      if(i < 0){ RB.sel = {}; }
      else {
        if(RB.sel[i]) delete RB.sel[i]; else RB.sel[i] = 1;
        if(Object.keys(RB.sel).length === gs.length) RB.sel = {};
      }
      view.innerHTML = rawiBabsScreen(v);
      wireRawiBabs(v);
      wireCommon();
    };
  });
  var st = el('rb-start');
  if(st) st.onclick = function(){
    var gs = babsOf(v).groups;
    var chosen = Object.keys(RB.sel).map(Number).map(function(i){ return gs[i]; }).filter(Boolean);
    if(!QB[v]){ loadBook(v).then(function(){ startQuiz(v, chosen); }); return; }
    startQuiz(v, chosen);
  };
}

/* ---------- تقدير تاريخ الختم (ماكيت 1.4.89) ---------- */
var EST = {per:1, unit:0, includeMem:false, scope:{}};
function estUnitWord(){ return S.unit === 'page' ? 'صفحة' : 'حديث'; }
function estUnitName(){ return ['يوم','أسبوع','شهر'][EST.unit]; }
function estScopeKeys(v){ return EST.scope[v] || []; }
function estScopeNames(){
  var any = BOOKS.some(function(bk){ return estScopeKeys(bk.v).length; });
  if(!any) return 'كل الكتب الثلاثة';
  var parts = [];
  BOOKS.forEach(function(bk){
    var ks = estScopeKeys(bk.v);
    if(ks.length) parts.push(bk.name + ' · ' + ar(ks.length) + ' بابًا');
  });
  return parts.join('، ');
}
function estPool(bk){
  var pool = QB[bk.v] || [];
  var ks = estScopeKeys(bk.v);
  if(ks.length) pool = pool.filter(function(h){ return ks.indexOf((h.k || '') + '|' + (h.b || '')) >= 0; });
  return pool;
}
function estNumbers(){
  var per = S.perPage || 10;
  var total = 0, done = 0;
  BOOKS.forEach(function(bk){
    var pool = estPool(bk);
    if(!pool.length) return;
    if(S.unit === 'page'){
      for(var i = 0; i < pool.length; i += per){
        total++;
        if(recOf(bk.v, pool[i].n)) done++;
      }
    } else {
      pool.forEach(function(h){ total++; if(recOf(bk.v, h.n)) done++; });
    }
  });
  (S.folders || []).forEach(function(f){
    var rows = folderRows(f);
    total += rows.length;
    done += rows.filter(function(r){ return !!r.rec; }).length;
  });
  var remaining = EST.includeMem ? total : Math.max(0, total - done);
  var perDayExact = EST.unit === 1 ? EST.per / 7 : (EST.unit === 2 ? EST.per / 30 : EST.per);
  var days = perDayExact <= 0 ? 0 : Math.ceil(remaining / perDayExact);
  var pct = total ? Math.floor(done * 100 / total) : 0;
  return {total:total, done:done, remaining:remaining, days:days, pct:pct, end:today() + days * DAY};
}
function wheelHTML(){
  var opts = '';
  for(var i = 1; i <= 30; i++){
    opts += '<div class="ewh-i' + (i === EST.per ? ' sel' : '') + '" data-v="' + i + '">' + arN(i) + '</div>';
  }
  return '<div class="ewh" id="ewh"><div class="ewh-pad"></div>' + opts + '<div class="ewh-pad"></div></div>' +
    '<div class="ewh-frame"></div>';
}
function estimatorScreen(){
  var n = estNumbers();
  var uw = estUnitWord();
  var h = '<div class="est">';
  h += '<div class="est-top">' +
    '<div class="ewh-wrap">' +
      '<div class="ewh-col">' + wheelHTML() + '<div class="ewh-fade t"></div><div class="ewh-fade b"></div></div>' +
      '<div class="ewh-side"><div>' + uw + '</div><div>في ' + estUnitName() + '</div></div>' +
    '</div>' +
    '<div class="est-units">' + ['يوم','أسبوع','شهر'].map(function(u, i){
      return '<button class="est-chip' + (EST.unit === i ? ' on' : '') + '" data-unit="' + i + '">' + u + '</button>';
    }).join('') + '</div>' +
    '<button class="est-scope" id="est-scope"><span class="ic">' + icon('list', 18) + '</span>' +
      '<span class="tx"><span class="lb">نطاق التقدير</span><span class="vl">' + esc(estScopeNames()) + '</span></span>' +
      '<span class="ch">تغيير</span></button>' +
    '<div class="est-rem"><span class="lb">العمل المتبقي</span>' +
      '<button class="est-chip' + (!EST.includeMem ? ' on' : '') + '" data-rem="0">الباقي من النطاق</button>' +
      '<button class="est-chip' + (EST.includeMem ? ' on' : '') + '" data-rem="1">النطاق كاملًا</button></div>' +
    '</div>';
  var R = 169, sw = 19, r = (R - sw) / 2, C = 2 * Math.PI * r;
  h += '<div class="est-donut"><svg viewBox="0 0 ' + R + ' ' + R + '" width="' + R + '" height="' + R + '">' +
    '<circle cx="' + R/2 + '" cy="' + R/2 + '" r="' + r + '" fill="none" stroke="var(--line)" stroke-width="' + sw + '"/>' +
    (n.pct > 0 ? '<circle cx="' + R/2 + '" cy="' + R/2 + '" r="' + r + '" fill="none" stroke="var(--mem)" stroke-width="' + sw + '" stroke-linecap="round" stroke-dasharray="' + (C * n.pct / 100) + ' ' + C + '" transform="rotate(-90 ' + R/2 + ' ' + R/2 + ')"/>' : '') +
    '</svg><div class="mid"><div class="pc">' + arN(n.pct) + ' %</div><div class="lb">محفوظ</div></div></div>';
  h += '<div class="est-res">' +
    '<div class="lb">تاريخ الختم المتوقع</div>' +
    '<div class="dt">' + fmtDate(n.end) + '</div>' +
    '<div class="l1">' + arCount(n.days, 'يوم واحد', 'يومان', 'أيام', 'يومًا') + ' · ' + arN(n.remaining) + ' ' + (S.unit === 'page' ? 'صفحة' : 'حديثًا') + ' متبقية</div>' +
    '<div class="l2">بمعدل ' + arN(EST.per) + ' ' + uw + ' في ' + estUnitName() + '</div>' +
    '</div>';
  h += '</div>';
  return h;
}
function arCount(n, one, two, few, many){
  if(n === 1) return one;
  if(n === 2) return two;
  if(n >= 3 && n <= 10) return arN(n) + ' ' + few;
  return arN(n) + ' ' + many;
}
function wireEstimator(){
  var wh = el('ewh');
  var apply = function(){
    var items = wh.querySelectorAll('.ewh-i');
    var mid = wh.scrollTop + wh.clientHeight / 2;
    var best = 1, bd = 1e9;
    Array.prototype.forEach.call(items, function(it){
      var c = it.offsetTop + it.offsetHeight / 2;
      var d = Math.abs(c - mid);
      if(d < bd){ bd = d; best = +it.getAttribute('data-v'); }
    });
    Array.prototype.forEach.call(items, function(it){
      it.className = 'ewh-i' + (+it.getAttribute('data-v') === best ? ' sel' : '');
    });
    if(best !== EST.per){
      EST.per = best;
      var r = estNumbers();
      var dt = document.querySelector('.est-res .dt');
      var l1 = document.querySelector('.est-res .l1');
      if(dt) dt.textContent = fmtDate(r.end);
      if(l1) l1.textContent = arCount(r.days, 'يوم واحد', 'يومان', 'أيام', 'يومًا') + ' · ' + arN(r.remaining) + ' ' + (S.unit === 'page' ? 'صفحة' : 'حديثًا') + ' متبقية';
    }
  };
  if(wh){
    var idx = EST.per - 1;
    wh.scrollTop = idx * 38;
    wh.addEventListener('scroll', function(){ clearTimeout(wh._t); wh._t = setTimeout(apply, 90); }, {passive:true});
    apply();
  }
  Array.prototype.forEach.call(document.querySelectorAll('[data-unit]'), function(b){
    b.onclick = function(){ EST.unit = +b.getAttribute('data-unit'); render(); };
  });
  Array.prototype.forEach.call(document.querySelectorAll('[data-rem]'), function(b){
    b.onclick = function(){ EST.includeMem = b.getAttribute('data-rem') === '1'; render(); };
  });
  var sc = el('est-scope');
  if(sc) sc.onclick = function(){
    var html = '<div class="dlg-t">نطاق التقدير</div><div class="sd-res" id="sc-res">';
    BOOKS.forEach(function(bk){
      var groups = babsOf(bk.v).groups;
      html += '<div class="sc-book">' + esc(bk.name) + '</div>';
      groups.forEach(function(g, gi){
        var key = g.key || ('g' + gi);
        var on = estScopeKeys(bk.v).indexOf(key) >= 0;
        html += '<div class="sd-r' + (on ? ' on' : '') + '" data-scope="' + bk.v + '|' + esc(key) + '">' +
          '<div class="n">' + esc(g.label) + '</div>' +
          (on ? '<span style="color:var(--mem);display:flex">' + icon('check', 18) + '</span>' : '') + '</div>';
      });
    });
    html += '</div><div class="dlg-a"><button class="btn ghost" id="sc-all">كل الكتب</button>' +
      '<button class="btn green" id="sc-ok">تم</button></div>';
    openDlg(html);
    fitDlgList();
    Array.prototype.forEach.call(el('dlg').querySelectorAll('[data-scope]'), function(b){
      b.onclick = function(){
        var parts = b.getAttribute('data-scope').split('|');
        var v = +parts[0], key = parts.slice(1).join('|');
        var cur = (EST.scope[v] || []).slice();
        var i = cur.indexOf(key);
        if(i >= 0) cur.splice(i, 1); else cur.push(key);
        if(cur.length) EST.scope[v] = cur; else delete EST.scope[v];
        closeDlg(); render();
        var sc3 = el('est-scope');
        if(sc3) sc3.click();
      };
    });
    var all = el('sc-all'); if(all) all.onclick = function(){ EST.scope = {}; closeDlg(); render(); };
    var ok = el('sc-ok'); if(ok) ok.onclick = closeDlg;
  };
}
/* ---------- الرجوع: يرجع للمكان اللي جاء منه فعلاً ---------- */
var NAV = {depth: 0, internal: false, cur: ''};
function navInit(){
  NAV.cur = location.hash || '#/';
}
function goBack(fallback){
  if(NAV.depth > 0){ history.back(); return; }
  go(fallback || '#/');
}
function go(hash){
  if(location.hash === hash){ render(); return; }
  NAV.internal = true;
  location.hash = hash;
}
function navTrack(){
  var cur = location.hash || '#/';
  if(cur === NAV.cur) return;
  if(NAV.internal){ NAV.internal = false; NAV.depth++; }
  else { NAV.depth = Math.max(0, NAV.depth - 1); }
  NAV.cur = cur;
}

function parseHash(){
  var h = (location.hash || '#/').replace(/^#/, '');
  var parts = h.split('/').filter(function(x){ return x !== ''; });
  if(!parts.length) return {name:'home', p:{}};
  var name = parts[0];
  return {name:name, p:{b:+parts[1] || 0, n:+parts[2] || 0, tab:parts[3] || '', s1:parts[1] || '', s2:parts[2] || ''}};
}
function appbar(title, opts){
  opts = opts || {};
  var h = el('hdr');
  var left = opts.back
    ? '<button class="ibtn" id="btn-back" aria-label="رجوع">' + icon('back', 24) + '</button>'
    : '<button class="ibtn" id="btn-menu" aria-label="القائمة">' + icon('menu', 26) + '</button>';
  var tt = '<span class="ttl-wrap">' +
    (opts.icon ? '<span class="ttl-ic" style="color:' + (opts.iconTint || 'var(--mem)') + '">' + icon(opts.icon, 24) + '</span>' : '') +
    '<h1 id="title">' + esc(title) + '</h1></span>';
  h.innerHTML = left + tt +
    '<button class="ibtn' + (opts.action ? '' : ' hidden') + '" id="btn-act" aria-label="' + esc(opts.actionLabel || '') + '">' +
    (opts.action ? icon(opts.action, 24) : '') + '</button>';
  var mb = el('btn-menu');
  if(mb) mb.onclick = openDrawer;
  var bb = el('btn-back');
  if(bb) bb.onclick = opts.back;
  var ab = el('btn-act');
  if(ab && opts.action) ab.onclick = opts.onAction;
}
function checkUpdates(){
  openDlg('<div class="dlg-t">التحقق من التحديثات</div><div class="dlg-sub">بينزّل نسخة التطبيق من الشبكة ويشيل الكاش القديم.</div>' +
    '<div class="dlg-a"><button class="btn ghost" data-close>إغلاق</button></div>');
  var go2 = function(){
    var jobs = [];
    if(window.caches && caches.keys){
      jobs.push(caches.keys().then(function(ks){ return Promise.all(ks.map(function(k){ return caches.delete(k); })); }));
    }
    if(navigator.serviceWorker && navigator.serviceWorker.getRegistrations){
      jobs.push(navigator.serviceWorker.getRegistrations().then(function(rs){ return Promise.all(rs.map(function(r){ return r.unregister(); })); }));
    }
    Promise.all(jobs).catch(function(){}).then(function(){
      location.reload();
    });
  };
  setTimeout(go2, 700);
}
function openDrawer(){
  var d = el('drawer');
  var items = [
    ['home', 'الرئيسية', 'home', '#455A64'],
    ['readpick', 'القراءة والحفظ', 'book', '#5D4037'],
    ['track', 'تسجيل حفظ أو مراجعة', 'check', 'var(--mem)'],
    ['rawi', 'من الراوي', 'people', '#6A1B9A'],
    ['books', 'كتبي', 'folder', 'var(--mem)'],
    ['schedule', 'جدول المراجعة', 'calendar', '#37474F'],
    ['estimator', 'تقدير تاريخ الختم', 'calendar', '#C62828'],
    ['settings', 'الإعدادات', 'settings', '#6D4C41'],
    ['update', 'التحقق من التحديثات', 'share', '#2E7D32'],
    ['share', 'مشاركة التطبيق', 'share', '#C62828']
  ];
  d.innerHTML = '<div class="dr-head">رفيق حفظ السُّنَّة</div>' + items.map(function(it){
    return '<button class="dr-i" data-go="#/' + it[0] + '">' +
      '<span class="dr-ic" style="color:' + it[3] + '">' + icon(it[2], 26) + '</span>' +
      '<span class="dr-t2">' + it[1] + '</span></button>';
  }).join('');
  el('drawer-wrap').hidden = false;
  Array.prototype.forEach.call(d.querySelectorAll('[data-go]'), function(b){
    b.onclick = function(){
      closeDrawer();
      var tgt = b.getAttribute('data-go');
      if(tgt === '#/update'){ checkUpdates(); return; }
      go(tgt);
    };
  });
}
function closeDrawer(){ el('drawer-wrap').hidden = true; }

/* ---------- الرئيسية ---------- */
function homeStats(){
  var t = today();
  var g = 0, r = 0, gr = 0;
  var dues = [], nextDue = Infinity, lastAct = 0, lastTarget = null;
  sources().forEach(function(src){
    var rows = rowsFor(src.kind, src.id, S.unit, S.perPage);
    rows.forEach(function(row){
      var rec = row.rec;
      if(!rec) { gr++; return; }
      if(overdue(rec, t)) { r++; dues.push({v:src.id, kind:src.kind, name:src.name, sub:row.label, at:nextRev(rec), row:row}); }
      else g++;
      var a = Math.max(rec.m || 0, rec.r || 0);
      if(a > lastAct){ lastAct = a; lastTarget = {v:src.id, kind:src.kind, n:row.hadiths[0]}; }
      if(rec.i > 0 && nextRev(rec) >= t && nextRev(rec) < nextDue) nextDue = nextRev(rec);
    });
  });
  dues.sort(function(a, b){ return a.at - b.at; });
  return {g:g, r:r, n:gr, total:g + r + gr, dues:dues, nextDue:nextDue, lastAct:lastAct, lastTarget:lastTarget};
}

function donutHTML(g, r, n, total){
  var sum = Math.max(1, g + r + n);
  var R = 54, C = 2 * Math.PI * R;
  var segs = [[g, 'var(--mem)'], [r, 'var(--miss)'], [n, 'var(--none)']];
  var off = 0, out = '';
  segs.forEach(function(sg){
    if(sg[0] <= 0) return;
    var len = C * sg[0] / sum;
    out += '<circle cx="68" cy="68" r="' + R + '" stroke="' + sg[1] + '" stroke-dasharray="' + Math.max(0, len - 1.2) + ' ' + (C - len + 1.2) + '" stroke-dashoffset="' + (-off) + '"/>';
    off += len;
  });
  var pct = total ? Math.round((g + r) * 100 / total) : 0;
  return '<div class="a-donut"><svg viewBox="0 0 136 136">' + out + '</svg>' +
    '<div class="mid"><div class="pct">' + ar(pct) + ' %</div><div class="cnt">' + ar(g + r) + ' / ' + ar(total) + '</div></div></div>';
}

function homeScreen(){
  var st = homeStats();
  var t = today();
  var unitWord = S.unit === 'page' ? 'صفحة' : 'حديثًا';
  var h = '';
  if(S.userName){
    h += '<div style="font-size:17px;font-weight:700;color:#1B5E20;padding:4px 16px 2px">السلام عليكم، ' + esc(S.userName) + '</div>';
  }
  h += '<div class="a-stats"><div class="lgd">' +
    '<div class="lg" data-list="0"><div class="sq" style="background:var(--mem)"></div><div><div class="lgl" style="color:var(--mem)">محفوظ</div><div class="lgv" style="color:var(--mem)">' + ar(st.g) + ' ' + unitWord + '</div></div></div>' +
    '<div class="lg" data-list="1"><div class="sq" style="background:var(--miss)"></div><div><div class="lgl" style="color:var(--miss)">يحتاج مراجعة</div><div class="lgv" style="color:var(--miss)">' + ar(st.r) + ' ' + unitWord + '</div></div></div>' +
    '<div class="lg" data-list="2"><div class="sq" style="background:#424242"></div><div><div class="lgl" style="color:#424242">غير محفوظ</div><div class="lgv" style="color:#424242">' + ar(st.n) + ' ' + unitWord + '</div></div></div>' +
    '</div>' + donutHTML(st.g, st.r, st.n, st.total) + '</div>';

  if(st.total === 0 || !st.lastAct){
    h += '<div class="a-line" style="background:var(--mem12);padding:11px 12px">' +
      '<div style="font-size:14px;color:var(--text);line-height:1.6">ابدأ من قائمة ☰: «تسجيل ومتابعة الحفظ» لتسجيل أول حديث، و«الكتب الثلاثة» للقراءة.</div></div>';
  }
  if(st.lastAct){
    var isToday = dayStart(st.lastAct) === t;
    var isYest = dayStart(st.lastAct) === dayStart(t - DAY);
    var revLast = false;
    if(st.lastTarget){
      var lr = recOf(st.lastTarget.v, st.lastTarget.n);
      if(lr) revLast = (lr.r || 0) > (lr.m || 0);
    }
    var word = revLast ? 'آخر مراجعة' : 'آخر حفظ';
    var day = (isYest ? 'أمس ' : '') + fmtDayDate(st.lastAct);
    h += '<div class="a-line ok" data-last="1" style="' + (isToday ? '' : 'background:var(--row)') + '">' +
      '<svg viewBox="0 0 24 24" width="20" height="20" fill="' + (isToday ? 'var(--mem)' : '#757575') + '"><path d="M12 2a10 10 0 100 20 10 10 0 000-20zm-2 15l-5-5 1.4-1.4L10 14.2l7.6-7.6L19 8l-9 9z"/></svg>' +
      '<div class="tx" style="' + (isToday ? '' : 'color:var(--text)') + '">' + word + '</div>' +
      '<div style="font-size:14px;font-weight:700;color:' + (isToday ? 'var(--mem)' : '#424242') + '">' + day + '</div></div>';
  }
  var late = st.dues.filter(function(d){ return dayStart(d.at) < t; }).length;
  h += '<div class="a-line due" data-go="#/schedule">' +
    '<div class="h">مراجعات اليوم: ' + (st.dues.length ? ar(st.dues.length) : 'لا يوجد') +
    (late > 0 ? ' (منها ' + ar(late) + ' متأخرة)' : '') + '</div>' +
    st.dues.slice(0, 3).map(function(d){
      return '<div class="l">' + (dayStart(d.at) < t ? '⚠ ' : '') + esc(d.name) + ' · ' + esc(d.sub) + ' · ' + fmtDate(d.at) + '</div>';
    }).join('') + '</div>';

  var byName = {};
  st.dues.forEach(function(d){ (byName[d.name] = byName[d.name] || []).push(d); });
  h += '<div class="a-line next" data-go="#/schedule">' +
    '<div class="h">المراجعة القادمة: ' + (st.nextDue !== Infinity ? fmtDate(st.nextDue)
      : (late > 0 ? 'مفيش مراجعة قادمة — عندك ' + ar(late) + ' متأخرة' : 'لا توجد مراجعات مجدولة')) + '</div>' +
    Object.keys(byName).slice(0, 3).map(function(nm){
      var list = byName[nm];
      return '<div class="body"><div class="l">' + esc(nm) + ' : ' + list.map(function(x){ return esc(x.sub); }).join('، ') + '</div>' +
        '<button class="a-btn miss" data-review="' + list[0].kind + ':' + list[0].v + ':' + list[0].row.hadiths[0] + '">مراجعة</button></div>';
    }).join('') + '</div>';

  var ra = S.rawi || {a:0, c:0, la:0, lc:0};
  var pctR = ra.a ? Math.round(ra.c * 100 / ra.a) : 0;
  h += '<div class="a-narr" data-go="#/rawi">' +
    '<div class="row"><div class="t">من الراوي</div><div class="s">الإجمالي في الكتب الثلاثة</div></div>' +
    (ra.la >= 10
      ? '<div class="bar"><i style="width:' + Math.max(4, pctR) + '%"></i><b>' + ar(Math.round((ra.lc || 0) * 100 / ra.la)) + ' %</b></div>'
      : '') +
    (ra.a === 0
      ? '<div class="foot">لم تُختبر بعد — اختبر نفسك في الرواة</div>'
      : (ra.la < 10
        ? '<div class="foot" style="font-weight:700;color:var(--text)">جاوبت ' + ar(ra.la) + ' — كمّل ١٠ عشان تشوف نسبتك</div>' +
          '<div class="foot">الإجمالي من الأول: ' + ar(ra.c) + ' من ' + ar(ra.a) + '</div>'
        : '<div class="foot" style="display:flex;justify-content:space-between"><span>آخر جلسة: ' + ar(ra.lc) + ' من ' + ar(ra.la) + '</span><span>الإجمالي: ' + ar(ra.c) + ' من ' + ar(ra.a) + '</span></div>')) +
    '</div>';
  return h;
}

/* ---------- تسجيل ومتابعة الحفظ ---------- */
function trackScreen(){
  var cards = [
    ['#/books', 'check', 'الكتب الثلاثة', 'سجّل الحفظ والمراجعة في الأربعين ورياض الصالحين وعمدة الأحكام', 'var(--mem)'],
    ['#/schedule', 'clock', 'جدول المراجعة', 'مراجعات اليوم والأسبوع والكل', 'var(--miss)'],
    ['#/estimator', 'chart', 'تقدير الختم', 'احسب إيقاعك وموعد إتمام الكتب', '#00695C'],
    ['#/folders', 'folder', 'مجلداتي', 'مجلداتك الخاصة: اسم وعدد صفحات، وملف اختياري', '#00695C'],
    ['#/rawi', 'people', 'من الراوي', 'اختبر حفظك في أسماء الرواة، لكل كتاب ولكل باب', '#6A1B9A']
  ];
  return '<div class="a-cards">' + cards.map(function(c){
    return '<button class="a-big" data-go="' + c[0] + '">' +
      '<div class="ic" style="background:' + c[4] + '1f;color:' + c[4] + '">' + icon(c[1], 22) + '</div>' +
      '<div class="tx"><div class="tt">' + c[2] + '</div><div class="ss">' + c[3] + '</div></div>' +
      '<div class="ar">‹</div></button>';
  }).join('') + '</div>';
}

/* ---------- الكتب الثلاثة ---------- */
function filterBarHTML(){
  return '<div class="fbox">' +
    '<input class="f-in" id="f-in" placeholder="فلتر الكتب الثلاثة: اسم راوٍ أو كلمة" value="' + esc(S.filter || '') + '">' +
    (S.filter ? '<button class="f-clr" id="f-clr">مسح</button>' : '') + '</div>' +
    '<div class="f-hint">' + (S.filter
      ? 'الفلتر شغّال: كل كتاب هيتفتح على الأحاديث اللي فيها «' + esc(S.filter) + '» بس. امسحه عشان ترجع للكتاب كامل.'
      : 'اختَر كتابًا لتقرأه. آخر موضع وصلت إليه محفوظ لكل كتاب على حدة.') + '</div>';
}
function wireFilter(){
  var i = el('f-in');
  if(i){
    var tm = null;
    i.oninput = function(){
      clearTimeout(tm);
      tm = setTimeout(function(){ S.filter = i.value; save(); render(); var f = el('f-in'); if(f){ f.focus(); f.setSelectionRange(f.value.length, f.value.length); } }, 350);
    };
  }
  var c = el('f-clr');
  if(c) c.onclick = function(){ S.filter = ''; save(); render(); };
}
function booksScreen(){
  var t = today();
  var h = filterBarHTML();
  h += '<div class="a-cards" style="padding-top:2px">';
  BOOKS.forEach(function(bk){
    var rows = rowsOf(bk.v, S.unit, S.perPage);
    var match = S.filter ? poolOf(bk.v).length : 0;
    var g = 0, r = 0, n = 0;
    rows.forEach(function(row){
      if(!row.rec) n++;
      else if(overdue(row.rec, t)) r++;
      else g++;
    });
    var last = S.last[String(bk.v)] || 0;
    var pct = rows.length ? Math.round(g * 100 / rows.length) : 0;
    h += '<button class="a-big" data-rec="' + bk.v + '" style="align-items:flex-start;flex-direction:column;gap:8px">' +
      '<div style="display:flex;align-items:center;gap:10px;width:100%">' +
      '<div class="ic" style="background:var(--mem12);color:var(--mem)">' + icon('book', 22) + '</div>' +
      '<div class="tx"><div class="tt" style="color:var(--mem)">' + esc(bk.name) + '</div>' +
      '<div class="ss">' + (S.filter
        ? (match ? ar(match) + ' نتيجة للفلتر من ' + ar(bk.n) + ' حديثًا' : 'مفيش نتائج للفلتر في الكتاب ده')
        : (ar(bk.n) + ' حديثًا' + (last ? ' · آخر موضع: الحديث ' + ar(last) : ''))) + '</div></div>' +
      '<div class="ar">‹</div></div>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;width:100%">' +
      '<span class="v-chip g">' + ar(g) + ' محفوظ</span>' +
      '<span class="v-chip r">' + ar(r) + ' للمراجعة</span>' +
      '<span class="v-chip" style="background:var(--row);color:var(--sub)">' + ar(n) + ' غير محفوظ</span>' +
      '<span class="v-chip" style="background:var(--mem12);color:var(--mem)">' + ar(pct) + ' %</span>' +
      '</div></button>';
  });
  h += '</div>';
  return h;
}

/* ---------- شاشة التسجيل على كتاب ---------- */
var REC = {v:0, kind:'book', sel:{}, sec:-1, iv:null, rows:[]};
function recordScreen(kind, v){
  if(REC.v !== v || REC.kind !== kind){ REC = {v:v, kind:kind, sel:{}, sec:-1, iv:null, rows:[]}; }
  var bk = sourceName(kind, v);
  var all = rowsFor(kind, v, S.unit, S.perPage);
  if(kind === 'book' && S.filter){
    var keepN = {};
    poolOf(v).forEach(function(h){ keepN[h.n] = 1; });
    all = all.filter(function(row){ return row.hadiths.some(function(n){ return keepN[n]; }); });
  }
  var secs = kind === 'folder' ? [] : (SECS[String(v)] || []);
  var rows = all;
  if(REC.sec >= 0 && secs[REC.sec]){
    var sec = secs[REC.sec];
    var ns = NS[String(v)] || [];
    var start = ns.indexOf(sec.first);
    var slice = ns.slice(start, start + sec.count);
    var keep = {};
    slice.forEach(function(n){ keep[n] = 1; });
    rows = all.filter(function(row){ return row.hadiths.some(function(n){ return keep[n]; }); });
    rows.forEach(function(row, i){ row.idx = i; });
  } else {
    rows.forEach(function(row, i){ row.idx = i; });
  }
  REC.rows = rows;
  var t = today();
  var selCount = Object.keys(REC.sel).length;
  var per = S.perPage;
  var lastAll = 0;
  (kind === 'book' ? poolOf(v) : []).forEach(function(h){
    var rr = recOf(v, h.n); if(rr && (rr.m || 0) > lastAll) lastAll = rr.m || 0;
  });
  var head = (kind === 'book' ? filterBarHTML() : '') + '<div class="v-head">' +
    '<div class="t">' + (kind === 'folder' ? 'التسجيل في المجلد' : (S.unit === 'page' ? 'التسجيل بالصفحة · ' + ar(per) + ' أحاديث في الصفحة' : 'التسجيل بالحديث')) + '</div>' +
    '<div class="s">' + ar(rows.length) + (kind === 'folder' ? ' صفحة' : (S.unit === 'page' ? ' صفحة' : ' حديثًا')) + '</div>' +
    (secs.length > 1
      ? '<div class="sel" id="sec-row" style="margin-top:8px;background:var(--line);border-radius:9px;padding:9px 10px;color:var(--text);display:flex;align-items:center;gap:8px">' +
        icon('list', 18) + '<div style="flex:1"><div style="font-size:12px;color:var(--sub)">نطاق التسجيل</div><div style="font-size:13px;font-weight:700">' +
        (REC.sec < 0 ? 'الكتاب كله · ' + ar(NS[String(v)].length) + ' حديثًا'
                     : esc((secs[REC.sec].b || secs[REC.sec].k)) + ' · ' + ar(secs[REC.sec].count) + ' حديثًا') +
        '</div></div><div style="font-size:12px;font-weight:700;color:var(--mem)">تغيير</div></div>' +
        '<div style="font-size:11px;color:var(--sub);margin-top:4px">اختر بابًا واحدًا لتسجّل فيه وحده، أو اتركه على الكتاب كله.</div>'
      : '') +
    (kind === 'book' && lastAll && !selCount
      ? '<div class="sel" style="color:var(--sub)">تاريخ التسجيل: ' + fmtDate(lastAll) + ' (الكتاب كله)</div>'
      : '') +
    (selCount
      ? '<div class="sel" style="color:#1565C0">محدَّد: ' + ar(selCount) + (S.unit === 'page' ? ' صفحة' : ' حديثًا') + '</div>'
      : '<div class="sel" style="color:var(--sub)">اضغط على صف لتحديده، واضغط مطوّلًا ثم اسحب لتحديد عدة صفوف</div>') +
    '</div>';
  var body = '<div class="v-list">' + rows.map(function(row){
    var isSel = !!REC.sel[row.idx];
    var rec = row.rec;
    var dot = isSel
      ? '<span class="ds" style="width:22px;height:22px;background:#1565C0;display:flex;align-items:center;justify-content:center;color:#fff;border-radius:3px">' + icon('check', 15) + '</span>'
      : (rec ? (overdue(rec, t) ? '<i class="d18 rev"></i>' : '<i class="d18 mem"></i>') : '<i class="d18 unm"></i>');
    var chips = '';
    if(rec){
      chips = '<div class="v-chips" style="margin-top:5px">' +
        '<span class="v-chip g">تسجيل: ' + fmtDate(rec.m) + '</span>' +
        '<span class="v-chip r">' + (rec.i <= 0 ? 'المراجعة منتهية' : (overdue(rec, t) ? 'مستحق: ' : 'قادم: ') + fmtDate(nextRev(rec))) + '</span>' +
        (row.partial ? '<span class="v-chip" style="background:var(--row);color:var(--sub)">' + ar(row.recorded) + ' من ' + ar(row.total) + '</span>' : '') +
        '</div>';
    }
    return '<div class="v-row' + (isSel ? ' sel' : '') + '" data-row="' + row.idx + '">' +
      '<span class="v-dot">' + dot + '</span>' +
      '<div style="flex:1;min-width:0"><div class="v-pn">' + esc(row.label) + '</div>' +
      (row.sub ? '<div style="font-size:12px;color:var(--sub);margin-top:2px">' + esc(row.sub) + '</div>' : '') +
      chips + '</div></div>';
  }).join('') + '</div>';

  var sel = Object.keys(REC.sel).map(function(k){ return REC.rows[+k]; }).filter(Boolean);
  var nums = [];
  sel.forEach(function(r){ nums = nums.concat(r.hadiths); });
  var bar = '<div class="v-bar"><div class="top">' +
    '<div class="per">' + (sel.length ? ar(sel.length) + ' محدَّد' : 'اختر صفوفًا للتسجيل') + '</div>' +
    '<button class="chip" id="btn-iv">' + icon('clock', 15) + ' ' + ivLabel(REC.iv || S.interval) + '</button>' +
    '</div>' +
    '<div class="btns">' +
    '<button class="mem" id="btn-mem" ' + (sel.length ? '' : 'disabled style="opacity:.45"') + '>حفظ</button>' +
    '<button class="rev" id="btn-rev" ' + (sel.length ? '' : 'disabled style="opacity:.45"') + '>مراجعة</button>' +
    '<button class="rm" id="btn-rm" ' + (sel.length ? '' : 'disabled style="opacity:.45"') + '>مسح</button>' +
    '</div></div>';
  return head + body + bar;
}

/* ---------- تحميل بيانات كتاب ---------- */
function poolOf(v){
  var all = QB[v] || [];
  var q = (S.filter || '').trim();
  if(!q) return all;
  var nq = normAr(q);
  return all.filter(function(h){
    return normAr([h.m, h.h, h.k, h.b, h.s, h.sf].join(' ')).indexOf(nq) >= 0;
  });
}
function loadBook(v){
  if(QB[v]) return Promise.resolve(QB[v]);
  return new Promise(function(res, rej){
    var s = document.createElement('script');
    s.src = 'data/qb' + v + '.js?v=1';
    s.onload = function(){
      QB[v] = (window.RAFIQ_QB && window.RAFIQ_QB[v]) || [];
      res(QB[v]);
    };
    s.onerror = function(){ rej(new Error('load')); };
    document.head.appendChild(s);
  });
}

/* ---------- القارئ ---------- */
var RD = {v:0, n:0, fs:0, page:0, cur:null};
function shareText(hd, bk){
  return hd.m + '\n\n— ' + bk + ' · الحديث ' + ar(hd.n);
}
function copyHadith(hd, bk){
  var t = shareText(hd, bk);
  if(navigator.clipboard && navigator.clipboard.writeText){
    navigator.clipboard.writeText(t).then(function(){ toast('اتنسخ الحديث ' + ar(hd.n)); }).catch(function(){ toast('مش قادر أنسخ'); });
  } else { toast('النسخ مش متاح في المتصفح ده'); }
}
function shareHadith(hd, bk){
  var t = shareText(hd, bk);
  if(navigator.share){ navigator.share({text:t}).catch(function(){}); }
  else copyHadith(hd, bk);
}
function markPos(v, n){
  S.mark[String(v)] = n;
  save(); render();
  toast('اتعلّم موضعك على الحديث ' + ar(n));
}
function hadithActionsHTML(hd, bk, marked){
  var on = hd.n === marked;
  return '<div class="h-act">' +
    '<button class="h-btn" data-copy="' + hd.n + '">' + icon('copy', 16) + '<span>انسخ</span></button>' +
    '<button class="h-btn" data-share="' + hd.n + '">' + icon('share', 16) + '<span>شارك</span></button>' +
    '<button class="h-btn mk' + (on ? ' on' : '') + '" data-mark="' + hd.n + '">' + icon('bookmark', 16) +
      '<span>' + (on ? 'موضعي' : 'علّم') + '</span></button>' +
    '</div>';
}
function readScreen(v, n){
  var bk = bookName(v);
  if(!QB[v]) return '<div class="empty">بنجهّز الكتاب…</div>';
  var pool = poolOf(v);
  if(!pool.length){
    return '<div class="empty" style="margin:16px">' +
      (S.filter ? 'مفيش حديث في الكتاب ده فيه «' + esc(S.filter) + '»' : 'الكتاب مش موجود') +
      (S.filter ? '<div style="margin-top:12px"><button class="pbtn" id="rd-clear">مسح الفلتر</button></div>' : '') + '</div>';
  }
  var idx = 0;
  for(var i = 0; i < pool.length; i++) if(pool[i].n === n){ idx = i; break; }
  var fs = S.fontSize || 19;
  var per = S.perPage || 10;
  var pageMode = S.unit === 'page';
  var marked = S.mark[String(v)] || 0;
  var ink = ['#212121','#3E2723','#0D47A1','#1B5E20'][S.ink|0] || '#212121';
  var paperBg = ['', '#FFFFFF', '#14100C'][S.paper|0] || '';

  var h = '<div class="rd-wrap"><div class="rd-top">';
  if(S.filter){
    h += '<div class="fbar">' + icon('search', 16) + '<div class="tx">فلتر: ' + esc(S.filter) + ' · ' + ar(pool.length) + ' حديثًا</div>' +
      '<button class="clr" id="rd-clear">مسح</button></div>';
  }
  h += '<div class="rtools">' +
    '<button class="navbtn" id="fs-plus">+</button>' +
    '<button class="navbtn" id="fs-minus">−</button>' +
    '<div class="fs-prev" id="fs-prev" style="background:' + (paperBg || 'var(--card)') + ';color:' + ink + '">أ<small>' + ar(fs) + '</small></div>' +
    '<button class="navbtn" id="btn-colors">' + icon('palette', 20) + '</button>' +
    '<button class="navbtn" id="btn-index">' + icon('list', 20) + '</button>' +
    '<button class="navbtn" id="btn-jump">' + icon('search', 20) + '</button>' +
    '<button class="navbtn" id="btn-rec">' + icon('check', 20) + '</button>' +
    '</div>';
  h += '<div class="rtools" style="padding-top:0">' +
    '<button class="mk-btn ghost" id="btn-gomark" ' + (marked > 0 ? '' : 'disabled style="opacity:.4"') + '>' +
      icon('back', 17) + '<span>الرجوع لموضع الحفظ' + (marked > 0 ? ' · ' + ar(marked) : '') + '</span></button>' +
    '</div>';

  h += '<div class="bab-bar" id="bab-bar">' + esc(pageMode ? '' : babLabel(pool[idx])) + '</div>';
  h += '</div>';
  var body = '<div class="rd-scroll" id="reader-body">';
  if(pageMode){
    var pages = [];
    for(var q = 0; q < pool.length; q += per) pages.push(pool.slice(q, q + per));
    var pIdx = Math.floor(idx / per);
    var pageRows = pages[pIdx] || [];
    body += '<div class="pnav"><button class="pbtn" id="p-next"' + (pIdx < pages.length - 1 ? '' : ' disabled') + '>التالي</button>' +
      '<div class="pmid"><div class="pn">صفحة التطبيق ' + ar(pIdx + 1) + ' من ' + ar(pages.length) + '</div>' +
      (marked && Math.floor(pool.findIndex(function(x){ return x.n === marked; }) / per) === pIdx ? '<div class="pmk">موضعي</div>' : '') + '</div>' +
      '<button class="pbtn" id="p-prev"' + (pIdx > 0 ? '' : ' disabled') + '>السابق</button></div>';
    body += pageRows.map(function(hd){
      return hadithHTML(hd, bk, fs, ink, paperBg, marked, hd.n === n);
    }).join('');
  } else {
    var end2 = Math.min(pool.length, idx + 30);
    RD.count = end2;
    body += pool.slice(idx, end2).map(function(hd){
      return hadithHTML(hd, bk, fs, ink, paperBg, marked, hd.n === n);
    }).join('');
    if(end2 < pool.length) body += '<button class="btn ghost" id="more" style="width:calc(100% - 24px);margin:10px 12px">المزيد · ' + ar(pool.length - end2) + ' حديثًا</button>';
  }
  body += '</div>';
  // بار الباب جوه الجزء الثابت، تحت الأدوات مباشرة
  return h + body + '</div>';
}
function babLabel(hd){
  if(!hd) return '';
  var k = hd.k || '', b = hd.b || '';
  if(k && b && k !== b) return k + ' · ' + b;
  return b || k;
}
function babBarHTML(kitab){
  if(!kitab) return '';
  return '<div class="bab-bar" id="bab-bar">' + esc(kitab) + '</div>';
}
function hadithHTML(hd, bk, fs, ink, paperBg, marked, here){
  if(hd.n <= 0){
    return '<div class="hitem2"' + (paperBg ? ' style="background:' + paperBg + '"' : '') + '>' +
      (hd.b ? '<div class="h-bab">' + esc(hd.b) + '</div>' : '') +
      '<div class="h-matn2" style="font-size:' + fs + 'px;line-height:' + Math.round(fs * 2.1) + 'px;color:' + ink + '">' + matnHTML(hd.m || '', fs) + '</div>' +
      '</div>';
  }
  var sub = hd.b || '';
  return '<div class="hitem2" data-hn="' + hd.n + '" data-lab="' + esc(babLabel(hd)) + '"' + (paperBg ? ' style="background:' + paperBg + '"' : '') + '>' +
    (here ? '<div class="here-chip">هنا</div>' : '') +
    '<div class="h-head"><span class="h-bn">الحديث ' + ar(hd.n) + '</span>' +
    (hd.n === marked ? '<span class="mk-chip">' + icon('bookmark', 14) + ' موضعي</span>' : '') + '</div>' +
    (sub ? '<div class="h-sub">' + esc(sub) + '</div>' : '') +
    '<div class="h-matn2" style="font-size:' + fs + 'px;line-height:' + Math.round(fs * 2.1) + 'px;color:' + ink + '">' + matnHTML(hd.m || hd.h, fs) + '</div>' +
    hadithActionsHTML(hd, bk, marked) +
    '</div>';
}
var PRIVACY_HTML = "  <p>سياسة الخصوصية — رفيق حفظ السنة</p>\n  <p>آخر تحديث: ١٣ ديسمبر ٢٠٢٦</p>\n  <p>باختصار: التطبيق لا يجمع عنك أي بيانات ولا يرسلها إلى أي جهة. لا حساب، ولا إعلانات، ولا تحليلات، ولا تتبّع، ولا مكتبات خارجية. وكل ما تكتبه أو تضيفه يبقى على جهازك.</p>\n  <p>١) ما يخزّنه التطبيق، وكلّه على جهازك</p>\n  <p>• تقدّمك في الحفظ والمراجعة: ما سجّلته لكل حديث أو صفحة، وتواريخ الحفظ والمراجعة، والدورية، وإجاباتك في «من الراوي» والأسئلة التي أخطأت فيها.</p>\n  <p>• الملفات التي تضيفها أنت: إذا أضفت كتابًا واخترت ملفًا من جهازك (PDF أو Word أو صورة)، ينسخ التطبيق الملف إلى مساحته الخاصة على هاتفك ليقرأه في المرة القادمة. ملفك الأصلي يبقى في مكانه، ولا يُرسل شيء إلى أي جهة.</p>\n  <p>• إعداداتك: الألوان، وحجم الخط، ووحدة الحفظ، ووقت التنبيه، واسم المستخدم إن كتبته.</p>\n  <p>• النسخة الاحتياطية: تقدر تصدّر نسخة من تقدّمك كملف على جهازك، وتسترجعها من شاشة «الملفات والنسخ الاحتياطي». الملف بيفضل عندك، ومفيش نسخة بتترفع لأي مكان.</p>\n  <p>لا يخرج شيء من هذه البيانات من جهازك. التطبيق صفحة ثابتة مستضافة على GitHub Pages، مفيش سيرفر بيستقبل بيانات، ومفيش أي إرسال. والبيانات محفوظة في مساحة التخزين الخاصة بالمتصفح على جهازك.</p>\n  <p>٢) المحتوى ومصدره</p>\n  <p>الكتب الثلاثة في التطبيق — الأربعون النووية، ورياض الصالحين، وعمدة الأحكام — نصوصها من دار الإسلام (islamhouse.com)، تُستعمل وتُنشر بمختلف الوسائل دون تغيير في المحتوى العلمي، مع الإشارة إلى المصدر. النصوص مضمّنة داخل التطبيق وتُعرض كما هي، وتعمل دون إنترنت. وخط العناوين Cairo برخصة SIL Open Font License 1.1، ونصّ الرخصة مرفق داخل التطبيق مع بقية المصادر في «المصادر والرخص».</p>\n  <p>٣) الاتصال بالإنترنت</p>\n  <p>• نسخة جوجل بلاي: لا تتصل بالإنترنت إطلاقًا. لا يطلب التطبيق شيئًا من الشبكة ولا يرسل شيئًا.</p>\n  <p>• نسخة APK التي تُوزَّع خارج المتجر: تتصل بالإنترنت لأمر واحد فقط، هو التحقق من وجود إصدار أحدث. تطلب ملفًا صغيرًا واحدًا (version.json) من صفحة إصدارات التطبيق العامة على GitHub، وفيه رقم آخر إصدار، ورابط ملف التحديث، وبصمة الملف (SHA-256)، وملاحظات الإصدار. فإن وُجد إصدار أحدث، يعرض التطبيق تنزيل ملف التحديث من الرابط نفسه، ويتحقق من بصمته قبل التثبيت، ولك أن ترفض.</p>\n  <p>• هذا الطلب لا يحمل أي بيانات عنك: لا اسم، ولا بريد، ولا معرّف جهاز، ولا موقع، ولا سجل استخدام. ومثل أي طلب على الشبكة، يرى الخادم عنوان الشبكة (IP) الذي جاء منه الطلب، ولا نخزّنه ولا نستخدمه.</p>\n  <p>• لا شيء غير ذلك: لا يتصل التطبيق بأي خادم آخر، ولا يرسل تقارير، ولا يرفع ملفاتك.</p>\n  <p>٤) الأذونات ولماذا</p>\n  <p>• الإنترنت: للتحقق من التحديث في نسخة APK فقط.</p>\n  <p>• الإشعارات: لتنبيه المراجعة الذي تحدده أنت. التنبيه يُجدوَل داخل جهازك ولا يأتي من خادم.</p>\n  <p>• المنبهات الدقيقة وإعادة التشغيل: ليبقى موعد التنبيه مضبوطًا بعد إغلاق الهاتف أو إعادة تشغيله.</p>\n  <p>• تحسين البطارية (اختياري): لكي لا يؤخّر النظام تنبيهك.</p>\n  <p>• تثبيت التطبيقات: في نسخة APK وحدها، ومسحوب من نسخة جوجل بلاي؛ لتثبيت التحديث الذي نزّلته بنفسك.</p>\n  <p>• التخزين (أندرويد ٩ وأقدم): لحفظ النسخة الاحتياطية في مجلد على جهازك.</p>\n  <p>٥) ما لا يفعله التطبيق</p>\n  <p>لا حساب ولا تسجيل دخول. لا إعلانات. لا تحليلات ولا إحصاءات استخدام. لا تتبّع ولا معرّفات إعلانية. لا مكتبات خارجية (SDK) من طرف ثالث. لا يبيع بياناتك ولا يشاركها ولا يعرضها لأي جهة. لا يجمع بيانات عن الأطفال. ولا يستضيف كتبًا ولا يوفّر روابط لتحميلها.</p>\n  <p>٦) التواصل</p>\n  <p>لأي سؤال عن الخصوصية أو عن التطبيق:</p>\n  <p>واتساب: https://wa.me/Dr.HazemElkashef</p>\n  <p>البريد الإلكتروني: hazem.elkashef@gmail.com</p>\n  <p>٧) تغييرات هذه السياسة</p>\n  <p>إن تغيّرت هذه السياسة، يُنشر النص المحدّث في هذه الصفحة وفي داخل التطبيق (الإعدادات ← سياسة الخصوصية)، ويُذكر تاريخ آخر تحديث في أعلاها.</p>";
/* ---------- الإعدادات: نفس شاشة التطبيق ---------- */
var VERSION = '1.4.88';
function gv(k, d){ return (S[k] === undefined || S[k] === null) ? d : S[k]; }
function sv(k, v){ S[k] = v; save(); render(); }
function rowHTML(o){
  return '<div class="arow"' + (o.act ? ' data-act="' + o.act + '"' : '') + '>' +
    (o.icon ? '<span class="ic" style="color:' + o.tint + '">' + icon(o.icon, 17) + '</span>' : '') +
    '<span class="l">' + esc(o.label) + '</span>' +
    (o.value != null ? '<span class="v">' + o.value + '</span>' : '') +
    (o.lead || '') + (o.trail || '') + '</div>';
}
function chk(on){ return '<span class="chk' + (on ? ' on' : '') + '">' + (on ? '✓' : '') + '</span>'; }
function dotsHTML(colors, sel, act){
  return '<span class="dots">' + colors.map(function(c, i){
    return '<button data-' + act + '="' + i + '" style="width:22px;height:22px;border-radius:50%;border:2px solid ' + (i === sel ? 'var(--text)' : 'var(--line)') + ';background:' + c + '"></button>';
  }).join('') + '</span>';
}
var DAYBG = ['#FFFFFF','#F8F2E4','#F2F2F0','#EDF3ED'];
var DAYNAMES = ['أبيض','كريمي','رمادي','أخضر فاتح'];
var NIGHTBG = ['#0E1A14','#08110C'];
var NIGHTNAMES = ['أخضر ليلي','غامق'];
function settingsScreen(){
  var T = window.T ? window.T.current() : {mode:'day', bgDay:1, bgNight:0, mem:'#498D3A', miss:'#D32F2F', none:'#555555'};
  var modeLabel = T.mode === 'night' ? 'ليلي' : (T.mode === 'system' ? 'حسب النظام' : 'نهاري');
  var h = '';
  h += '<div class="asec"><div class="asec-t">الملف الشخصي</div><div class="asec-body">' +
    rowHTML({label:'اسم المستخدم', value: S.userName ? esc(S.userName) : 'لم يُحدَّد', icon:'people', tint:'#455A64', act:'name'}) +
    '</div></div>';

  h += '<div class="asec"><div class="asec-t">إعدادات</div><div class="asec-body">' +
    rowHTML({label:'نمط التسجيل', value: gv('mode','المجلد'), icon:'edit', tint:'#00695C', act:'mode'}) +
    rowHTML({label:'مدة المراجعة', value: ivLabel(S.interval), icon:'calendar', tint:'#1565C0', act:'iv'}) +
    rowHTML({label:'وحدة الحفظ', value: (S.unit === 'page' ? 'الصفحة' : 'الحديث'), icon:'book', tint:'#00695C', act:'unit'}) +
    rowHTML({label:'سطور صفحة الوورد', value: ar(gv('lines',25)) + ' سطر', icon:'list', tint:'#5D4037', act:'lines'}) +
    rowHTML({label:'قبل الميعاد بيوم', icon:'clock', tint:'#6D4C41', act:'rembefore', trail: chk(!!gv('remBefore',false))}) +
    '</div></div>';

  var notifOn = !!gv('reminderOn', false);
  h += '<div class="asec"><div class="asec-t">تنبيهات</div><div class="asec-body">' +
    rowHTML({label:'تفعيل التنبيهات', icon:'bell', tint:'#F9A825', act:'notif', trail: chk(notifOn)}) +
    rowHTML({label:'وقت التنبيه', icon:'clock', tint:'#1565C0', act:'hour',
      trail:'<span class="v" style="font-size:22px;font-weight:700;color:var(--mem)">' + hourLabel(gv('hour',8)) + '</span>'}) +
    rowHTML({label:'استثناء من تحسين البطارية', value: 'غير مُستثنى', icon:'battery', tint:'#2E7D32', act:'battery'}) +
    '</div><div class="hint" style="text-align:right;margin:6px 18px 0">المتصفح مايضمنش تنبيه في الخلفية زي التطبيق: التنبيه بيوصل لما الصفحة تكون مفتوحة أو التطبيق مضاف للشاشة الرئيسية ومسموح له. جدول المراجعة جوه التطبيق بيوريك المستحق دايمًا.</div></div>';

  h += '<div class="asec"><div class="asec-t">اللغة</div><div class="asec-body">' +
    rowHTML({label:'لغة الإظهار', value:'العربية', icon:'translate', tint:'#00695C'}) +
    '</div></div>';

  h += '<div class="asec"><div class="asec-t">المظهر</div><div class="asec-body">' +
    rowHTML({label:'الوضع', value: modeLabel, icon:'moon', tint:'#6A1B9A', act:'theme'}) +
    rowHTML({label:'خلفية النهاري', value: DAYNAMES[T.bgDay|0], icon:'palette', tint:'#F39C12', trail: dotsHTML(DAYBG, T.bgDay|0, 'bgday')}) +
    rowHTML({label:'خلفية الليلي', value: NIGHTNAMES[T.bgNight|0], icon:'settings', tint:'#283593', trail: dotsHTML(NIGHTBG, T.bgNight|0, 'bgnight')}) +
    rowHTML({label:'حجم خط التطبيق', value: ar(gv('appFont',100)) + '٪', icon:'list', tint:'#00695C', act:'appfont'}) +
    rowHTML({label:'لون خط التطبيق', value: ['أسود','بني','أزرق','أخضر'][gv('appInk',0)|0], icon:'palette', tint:'#5D4037', act:'appink'}) +
    '</div></div>';

  h += '<div class="asec"><div class="asec-t">تعديل الألوان</div><div class="asec-body">' +
    rowHTML({label:'لون المحفوظ', icon:'palette', tint:'var(--mem)', lead:'<button data-cpick="mem" style="width:22px;height:22px;border-radius:50%;border:0;background:' + T.mem + '"></button>'}) +
    rowHTML({label:'لون يحتاج مراجعة', icon:'palette', tint:'var(--miss)', lead:'<button data-cpick="miss" style="width:22px;height:22px;border-radius:50%;border:0;background:' + T.miss + '"></button>'}) +
    rowHTML({label:'لون غير المحفوظ', icon:'palette', tint:'var(--none)', lead:'<button data-cpick="none" style="width:22px;height:22px;border-radius:50%;border:0;background:' + T.none + '"></button>'}) +
    '</div></div>';

  h += '<div class="asec"><div class="asec-t">عرض ملف الوورد</div><div class="asec-body">' +
    rowHTML({label:'حجم خط الملف', value: ar(S.fontSize) + ' · ' + ['ورقي','أبيض','ليلي'][S.paper|0], icon:'book', tint:'#5D4037', act:'wordstyle'}) +
    '</div></div>';

  h += '<div class="asec"><div class="asec-t">المزيد</div><div class="asec-body">' +
    rowHTML({label:'الملفات والنسخ الاحتياطي', value:'استيراد، نسخة احتياطية، استرجاع', icon:'folder', tint:'#00695C', act:'files'}) +
    rowHTML({label:'تقييم البرنامج', value:'افتح صفحة المتجر', icon:'check', tint:'#F9A825', act:'rate'}) +
    '</div></div>';

  h += '<div class="asec"><div class="asec-t">حول التطبيق</div><div class="asec-body">' +
    rowHTML({label:'إصدار التطبيق', value: VERSION + ' (' + ar(83) + ')', icon:'settings', tint:'#5D4037'}) +
    rowHTML({label:'التواصل مع المطور', value:'واتساب · البريد', icon:'people', tint:'#1565C0', act:'contact'}) +
    rowHTML({label:'المصادر والرخص', icon:'book', tint:'#6D4C41', act:'sources'}) +
    rowHTML({label:'سياسة الخصوصية', icon:'check', tint:'#37474F', act:'privacy'}) +
    '</div></div>';
  return h;
}
function hourLabel(h){ var s = h < 12 ? 'ص' : 'م'; var x = h % 12; if(x === 0) x = 12; return ar(x) + ':٠٠ ' + s; }




/* ---------- ميداليات ألقاب التبجيل داخل المتن ---------- */
var HONOR = [
  ['رضي الله عنهما', 'rdi6b', 1.2007],
  ['رضي الله عنهم', 'rdi6a', 1.4589],
  ['رضي الله عنهن', 'rdi6c', 1.4211],
  ['رضي الله عنها', 'rdi69', 1.1908],
  ['رضي الله عنه', 'rdi68', 1.2056],
  ['صلى الله عليه وسلم', 'saw', 0.9671],
  ['ﷺ', 'saw', 0.9671]
];
function matnHTML(txt, fs){
  var t = String(txt || '');
  var out = '';
  var i = 0;
  while(i < t.length){
    var hit = null;
    for(var k = 0; k < HONOR.length; k++){
      var word = HONOR[k][0];
      if(t.substr(i, word.length) === word){ hit = HONOR[k]; break; }
    }
    if(hit){
      var h = Math.round(fs * 1.05);
      var w = Math.round(h * hit[2]);
      out += '<img class="mdl" src="medals/' + hit[1] + '.png" alt="' + esc(hit[0]) + '" style="height:' + h + 'px;width:' + w + 'px">';
      i += hit[0].length;
    } else {
      out += esc(t.charAt(i));
      i++;
    }
  }
  return out;
}
/* ---------- القراءة والحفظ ---------- */
function readPickScreen(){
  var h = '<div class="a-cards" style="padding-top:6px">';
  BOOKS.forEach(function(bk){
    var last = S.last[String(bk.v)] || 0;
    h += '<button class="a-big" data-read="' + bk.v + '">' +
      '<div class="ic" style="background:var(--mem12);color:var(--mem)">' + icon('book', 22) + '</div>' +
      '<div class="tx"><div class="tt" style="color:var(--mem)">' + esc(bk.name) + '</div>' +
      '<div class="ss">' + ar(bk.n) + ' حديثًا' + (last ? ' · آخر موضع: الحديث ' + ar(last) : '') + '</div></div>' +
      '<div class="ar">‹</div></button>';
  });
  h += '</div>';
  return h;
}
function shareApp(){
  var txt = 'رفيق حفظ السُّنَّة — تطبيق لمتابعة حفظك ومراجعتك للحديث، ومعه ثلاثة كتب مشكولة: الأربعون النووية، ورياض الصالحين، وعمدة الأحكام.\n' +
    'للتحميل: https://rafiq-sunnah-apk.hazem-elkashef.workers.dev/rafiq.apk';
  if(navigator.share){ navigator.share({text:txt}).catch(function(){}); return; }
  if(navigator.clipboard){ navigator.clipboard.writeText(txt).then(function(){ toast('اتنسخ النص'); }); return; }
  toast('المشاركة مش متاحة هنا');
}





/* ---------- التنبيهات ---------- */
var remTimer = null;
function nextReminderMs(){
  var h = gv('hour', 8);
  var now = new Date();
  var at = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, 0, 0, 0);
  if(at.getTime() <= now.getTime()) at = new Date(at.getTime() + DAY);
  return at.getTime() - now.getTime();
}
function fireReminder(){
  if(!gv('reminderOn', false)) return;
  if(!window.Notification || Notification.permission !== 'granted') return;
  var t = today();
  var due = 0;
  sources().forEach(function(src){
    rowsFor(src.kind, src.id, S.unit, S.perPage).forEach(function(row){
      if(row.rec && overdue(row.rec, t)) due++;
    });
  });
  var body = due ? ('عندك ' + ar(due) + ' صف مستحق للمراجعة النهارده') : 'مفيش مراجعة مستحقة النهارده — افتح التطبيق وزوّد حفظك';
  try { new Notification('رفيق حفظ السنة', {body:body, icon:'icons/icon-192.png', tag:'rafiq-daily'}); } catch(e){}
}
function scheduleReminder(){
  if(remTimer) { clearTimeout(remTimer); remTimer = null; }
  if(!gv('reminderOn', false)) return;
  var ms = nextReminderMs();
  if(ms > 0 && ms < 2147483000){
    remTimer = setTimeout(function(){ fireReminder(); scheduleReminder(); }, ms);
  }
}
/* ---------- جدول المراجعة ---------- */
var SCH = {tab:0};
function scheduleScreen(){
  var t = today();
  var week = t + 7 * DAY;
  var items = [];
  sources().forEach(function(src){
    rowsFor(src.kind, src.id, S.unit, S.perPage).forEach(function(row){
      if(!row.rec) return;
      var due = nextRev(row.rec);
      if(due === Infinity) return;
      items.push({src:src, row:row, due:dayStart(due), late:overdue(row.rec, t)});
    });
  });
  var list = items.filter(function(it){
    if(SCH.tab === 0) return it.late || it.due <= t;
    if(SCH.tab === 1) return it.due <= week;
    return true;
  }).sort(function(a, b){ return a.due - b.due; });
  var tabs = ['اليوم', 'الأسبوع', 'الكل'];
  var h = '<div class="a-tabs">' + tabs.map(function(nm, i){
    return '<button class="a-tab' + (SCH.tab === i ? ' on' : '') + '" data-tab="' + i + '">' + nm + '</button>';
  }).join('') + '</div>';
  if(!list.length){
    h += '<div class="empty" style="margin:20px">' + (SCH.tab === 0 ? 'مفيش مراجعة مستحقة النهارده.' : 'مفيش حاجة في المدى ده.') + '</div>';
    return h;
  }
  var groups = {}, order = [];
  list.forEach(function(it){
    var k = String(it.due);
    if(!groups[k]){ groups[k] = {due:it.due, late:it.late, items:[]}; order.push(k); }
    groups[k].items.push(it);
  });
  h += '<div class="sched">';
  order.forEach(function(k){
    var g = groups[k];
    var byName = {}, names = [];
    var count = 0;
    g.items.forEach(function(it){
      if(!byName[it.src.name]){ byName[it.src.name] = {name:it.src.name, kind:it.src.kind, v:it.src.id, first:it.row.hadiths[0], rows:[]}; names.push(it.src.name); }
      byName[it.src.name].rows.push(it.row);
      count += it.row.hadiths.length;
    });
    h += '<div class="sc-card' + (g.late ? ' late' : '') + '">' +
      '<div class="sc-h">' + (g.late ? 'متأخرة · ' : '') + fmtDate(g.due) + ' · ' + ar(count) + ' حديثًا</div>' +
      names.map(function(nm){
        var it = byName[nm];
        return '<div class="sc-row"><div class="tx"><div class="nm">' + esc(nm) + '</div>' +
          '<div class="sub">' + ar(it.rows.length) + ' صف · ' + ar(it.rows.reduce(function(a, r){ return a + r.hadiths.length; }, 0)) + ' حديثًا</div></div>' +
          '<button class="a-btn ' + (g.late ? 'miss' : 'green') + '" data-open="' + it.v + ':' + it.first + '">مراجعة</button></div>';
      }).join('') + '</div>';
  });
  h += '</div>';
  return h;
}

/* ---------- من الراوي: اختيار الكتاب ---------- */
function rawiScreen(){
  var t = today();
  var rw = S.rawi || {a:0, c:0, la:0, lc:0};
  var pct = rw.a ? Math.round(rw.c * 100 / rw.a) : 0;
  var h = '<div class="a-line" style="padding:12px;margin:8px 10px 4px">' +
    '<div style="display:flex;align-items:center"><div style="font-size:15px;font-weight:700;color:var(--mem)">من الراوي</div>' +
    '<div style="flex:1"></div><div style="font-size:12px;color:var(--sub)">الإجمالي في الكتب الثلاثة</div></div>' +
    '<div style="height:20px;background:var(--row);border-radius:10px;overflow:hidden;margin:14px 0 6px">' +
    '<div style="height:100%;width:' + pct + '%;background:var(--mem)"></div></div>' +
    (rw.a === 0
      ? '<div style="font-size:13px;color:var(--sub);text-align:center">لم تُختبر بعد — اختبر نفسك في الرواة</div>'
      : '<div style="display:flex;font-size:12px;color:var(--text)"><div>آخر جلسة: ' + ar(rw.lc) + ' من ' + ar(rw.la) + '</div>' +
        '<div style="flex:1"></div><div style="color:var(--sub);font-size:13px">الإجمالي: ' + ar(rw.c) + ' من ' + ar(rw.a) + '</div></div>') +
    '</div>';
  h += '<div class="a-cards" style="padding-top:6px">';
  BOOKS.forEach(function(bk){
    var rows = rowsOf(bk.v, S.unit, S.perPage);
    var g = 0, r = 0, n = 0;
    rows.forEach(function(row){
      if(!row.rec) n++;
      else if(overdue(row.rec, t)) r++;
      else g++;
    });
    h += '<button class="a-big" data-quiz="' + bk.v + '" style="align-items:flex-start;flex-direction:column;gap:6px">' +
      '<div style="display:flex;align-items:center;gap:10px;width:100%">' +
      '<div class="ic" style="background:var(--mem12);color:var(--mem)">' + icon('people', 22) + '</div>' +
      '<div class="tx"><div class="tt" style="color:var(--mem)">' + esc(bk.name) + '</div>' +
      '<div class="ss">اختبر نفسك في رواته</div></div><div class="ar">‹</div></div>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;width:100%">' +
      '<span class="v-chip g">' + ar(g) + ' محفوظ</span>' +
      '<span class="v-chip r">' + ar(r) + ' للمراجعة</span>' +
      '<span class="v-chip" style="background:var(--row);color:var(--sub)">' + ar(n) + ' غير محفوظ</span>' +
      '</div></button>';
  });
  h += '</div>';
  return h;
}

/* ---------- قوائم المحفوظ / للمراجعة / غير المحفوظ ---------- */
function listScreen(mode){
  var t = today();
  var out = [];
  sources().forEach(function(src){
    rowsFor(src.kind, src.id, S.unit, S.perPage).forEach(function(row){
      var st = !row.rec ? 2 : (overdue(row.rec, t) ? 1 : 0);
      if(st === mode) out.push({src:src, row:row});
    });
  });
  if(!out.length) return '<div class="empty" style="margin:20px">مفيش حاجة هنا لسه.</div>';
  var h = '<div class="v-list">';
  out.slice(0, 400).forEach(function(it){
    var nm = it.row.hadiths.length > 1 ? ('حديث ' + ar(it.row.hadiths[0]) + '–' + ar(it.row.hadiths[it.row.hadiths.length - 1])) : it.row.label;
    h += '<div class="v-row" data-open="' + it.src.id + ':' + it.row.hadiths[0] + '">' +
      '<span class="v-dot"><i class="d18 ' + (mode === 0 ? '' : mode === 1 ? '' : 'unm') + '" style="background:' + (mode === 0 ? 'var(--mem)' : mode === 1 ? 'var(--miss)' : 'var(--line)') + '"></i></span>' +
      '<div style="flex:1"><div class="v-pn">' + esc(it.src.name) + '</div>' +
      '<div style="font-size:12px;color:var(--sub)">' + esc(nm) + '</div></div><div class="ar">‹</div></div>';
  });
  h += '</div>';
  if(out.length > 400) h += '<div class="empty" style="margin:12px">معروض أول ٤٠٠ صف.</div>';
  return h;
}


/* ---------- استيراد ملف وورد لمجلد ---------- */
function unzipDocx(buf){
  var dv = new DataView(buf);
  var u8 = new Uint8Array(buf);
  // نهاية الفهرس المركزي
  var eocd = -1;
  for(var i = u8.length - 22; i >= 0 && i > u8.length - 66000; i--){
    if(dv.getUint32(i, true) === 0x06054b50){ eocd = i; break; }
  }
  if(eocd < 0) return Promise.reject(new Error('zip'));
  var count = dv.getUint16(eocd + 10, true);
  var off = dv.getUint32(eocd + 16, true);
  var jobs = [];
  for(var n = 0; n < count; n++){
    if(dv.getUint32(off, true) !== 0x02014b50) break;
    var method = dv.getUint16(off + 10, true);
    var csize = dv.getUint32(off + 20, true);
    var nameLen = dv.getUint16(off + 28, true);
    var extraLen = dv.getUint16(off + 30, true);
    var cmtLen = dv.getUint16(off + 32, true);
    var local = dv.getUint32(off + 42, true);
    var name = new TextDecoder().decode(u8.subarray(off + 46, off + 46 + nameLen));
    if(name === 'word/document.xml'){
      var lName = dv.getUint16(local + 26, true);
      var lExtra = dv.getUint16(local + 28, true);
      var start = local + 30 + lName + lExtra;
      var data = u8.subarray(start, start + csize);
      jobs.push((method === 0 ? Promise.resolve(data) : inflateRaw(data)));
    }
    off += 46 + nameLen + extraLen + cmtLen;
  }
  return jobs.length ? jobs[0].then(function(bytes){ return new TextDecoder().decode(bytes); })
                     : Promise.reject(new Error('nodoc'));
}
function inflateRaw(bytes){
  if(typeof DecompressionStream === 'undefined') return Promise.reject(new Error('nodeflate'));
  var ds = new DecompressionStream('deflate-raw');
  var stream = new Blob([bytes]).stream().pipeThrough(ds);
  return new Response(stream).arrayBuffer().then(function(b){ return new Uint8Array(b); });
}
function docxParagraphs(xml){
  var out = [];
  var pre = /<w:p[ >][\s\S]*?<\/w:p>|<w:p\/>/g, m;
  while((m = pre.exec(xml))){
    var t = '', tre = /<w:t(?: [^>]*)?>([\s\S]*?)<\/w:t>/g, tm;
    while((tm = tre.exec(m[0]))) t += xmlUnescape(tm[1]);
    out.push(t);
  }
  return out;
}
function xmlUnescape(s){
  return s.replace(/&(#x?[0-9a-fA-F]+|amp|lt|gt|quot|apos);/g, function(_, e){
    if(e === 'amp') return '&';
    if(e === 'lt') return '<';
    if(e === 'gt') return '>';
    if(e === 'quot') return '"';
    if(e === 'apos') return "'";
    if(e.charAt(0) === '#'){
      var code = e.charAt(1).toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      try { return String.fromCodePoint(code); } catch(_) { return ''; }
    }
    return '';
  });
}
var NUM_LINE = /^[\s]*[\(\[]?[0-9٠-٩]{1,4}[\s]*[-–.)\]]\s*/;
var PAGE_LINE = /^\[\[\s*صفحة\s*([0-9٠-٩]+)\s*\]\]$/;
function parseDocxHadiths(paras){
  var items = [], cur = null, page = 1;
  paras.forEach(function(raw){
    var line = (raw || '').trim();
    if(!line) return;
    var pm = PAGE_LINE.exec(line);
    if(pm){
      page = parseInt(pm[1].replace(/[٠-٩]/g, function(d){ return ARD.indexOf(d); }), 10) || page;
      if(cur){ cur.page = page; }
      return;
    }
    if(NUM_LINE.test(line)){
      if(cur) items.push(cur);
      cur = {n: items.length + 1, page: page, text: line.replace(NUM_LINE, '')};
    } else if(cur){
      cur.text += '\n' + line;
    } else {
      cur = {n: 1, page: page, text: line};
    }
  });
  if(cur) items.push(cur);
  items.forEach(function(it, i){ it.n = i + 1; });
  return items;
}
function importDocx(){
  var inp = document.createElement('input');
  inp.type = 'file';
  inp.accept = '.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  inp.onchange = function(){
    var f = inp.files && inp.files[0];
    if(!f) return;
    toast('بيقرا الملف…');
    f.arrayBuffer().then(unzipDocx).then(function(xml){
      var items = parseDocxHadiths(docxParagraphs(xml));
      if(!items.length){ toast('مفيش أحاديث في الملف'); return; }
      var pages = items[items.length - 1].page || Math.ceil(items.length / (S.perPage || 10));
      var name = f.name.replace(/\.docx$/i, '');
      openDlg('<div class="dlg-t">استيراد ملف وورد</div>' +
        '<div class="dlg-sub">' + esc(name) + ' · ' + ar(items.length) + ' حديثًا · ' + ar(pages) + ' صفحة</div>' +
        '<div class="dlg-a"><button class="btn ghost" data-close>إلغاء</button><button class="btn green" id="dx-ok">أضف مجلدًا</button></div>');
      el('dx-ok').onclick = function(){
        S.folders = S.folders || [];
        S.folders.push({id:'f' + Date.now().toString(36), name:name, pages:pages, file:{name:f.name, type:f.type, size:f.size}, texts:items});
        idbPut('file_' + S.folders[S.folders.length - 1].id, f).catch(function(){});
        save(); closeDlg(); render();
        toast('اتضاف المجلد · ' + ar(items.length) + ' حديثًا');
      };
    }).catch(function(){
      toast('مش قادر أقرا الملف — لازم يكون .docx');
    });
  };
  inp.click();
}

/* ---------- قراءة مجلد مستورد ---------- */
function folderReader(id, page){
  var f = (S.folders || []).filter(function(x){ return x.id === id; })[0];
  if(!f || !f.texts || !f.texts.length) return '<div class="empty">المجلد ده مفيهوش أحاديث مستوردة.</div>';
  var maxPage = 1;
  f.texts.forEach(function(t){ if(t.page > maxPage) maxPage = t.page; });
  var pg = Math.min(Math.max(1, page || 1), maxPage);
  var fs = S.fontSize || 19;
  var ink = ['#212121','#3E2723','#0D47A1','#1B5E20'][S.ink|0] || '#212121';
  var paperBg = ['', '#FFFFFF', '#14100C'][S.paper|0] || '';
  var items = f.texts.filter(function(t){ return t.page === pg; });
  var h = '<div class="pnav"><button class="pbtn" id="fr-next"' + (pg < maxPage ? '' : ' disabled') + '>التالي</button>' +
    '<div class="pmid"><div class="pn">صفحة ' + ar(pg) + ' من ' + ar(maxPage) + '</div></div>' +
    '<button class="pbtn" id="fr-prev"' + (pg > 1 ? '' : ' disabled') + '>السابق</button></div>';
  h += items.map(function(it){
    return '<div class="hitem2"' + (paperBg ? ' style="background:' + paperBg + '"' : '') + '>' +
      '<div class="h-head"><span class="h-bn">الحديث ' + ar(it.n) + '</span></div>' +
      '<div class="h-matn2" style="font-size:' + fs + 'px;line-height:' + Math.round(fs * 2.1) + 'px;color:' + ink + '">' + matnHTML(it.text, fs) + '</div>' +
      '</div>';
  }).join('');
  return h;
}
/* ---------- مجلداتي ---------- */
function idb(){
  return new Promise(function(res, rej){
    var rq = indexedDB.open('rafiq_files', 1);
    rq.onupgradeneeded = function(){ rq.result.createObjectStore('f'); };
    rq.onsuccess = function(){ res(rq.result); };
    rq.onerror = function(){ rej(rq.error); };
  });
}
function idbPut(key, blob){
  return idb().then(function(db){
    return new Promise(function(res, rej){
      var tx = db.transaction('f', 'readwrite');
      tx.objectStore('f').put(blob, key);
      tx.oncomplete = function(){ res(1); };
      tx.onerror = function(){ rej(tx.error); };
    });
  });
}
function idbGet(key){
  return idb().then(function(db){
    return new Promise(function(res, rej){
      var tx = db.transaction('f', 'readonly');
      var rq = tx.objectStore('f').get(key);
      rq.onsuccess = function(){ res(rq.result || null); };
      rq.onerror = function(){ rej(rq.error); };
    });
  });
}
function idbDel(key){
  return idb().then(function(db){
    return new Promise(function(res){
      var tx = db.transaction('f', 'readwrite');
      tx.objectStore('f').delete(key);
      tx.oncomplete = function(){ res(1); };
    });
  });
}
function foldersScreen(){
  var t = today();
  var fs = S.folders || [];
  var h = '<div class="a-cards" style="padding-top:4px">';
  if(!fs.length){
    h += '<div class="empty" style="margin:14px">لسه مفيش مجلدات. ضيف مجلد باسمه وعدد صفحاته، ولو عايز اربط بيه ملف PDF أو وورد تقراه من هنا.</div>';
  }
  fs.forEach(function(f){
    var rows = folderRows(f);
    var done = rows.filter(function(r){ return r.rec; }).length;
    var pct = rows.length ? Math.round(done * 100 / rows.length) : 0;
    h += '<div class="a-big" style="align-items:flex-start;flex-direction:column;gap:6px">' +
      '<div style="display:flex;align-items:center;gap:10px;width:100%">' +
      '<div class="ic" style="background:var(--mem12);color:var(--mem)">' + icon('folder', 22) + '</div>' +
      '<div class="tx" data-folder="' + f.id + '"><div class="tt" style="color:var(--mem)">' + esc(f.name) + '</div>' +
      '<div class="ss">' + ar(f.pages) + ' صفحة · ' + ar(pct) + '٪</div></div>' +
      '<button class="navbtn" data-edit="' + f.id + '" style="margin-inline-start:auto">' + icon('edit', 18) + '</button></div>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;width:100%">' +
      '<button class="pbtn" data-file="' + f.id + '" style="height:34px;font-size:12px">' + (f.file ? 'الملف: ' + esc(f.file.name.slice(0, 18)) : 'اربط ملف PDF/وورد') + '</button>' +
      (f.texts && f.texts.length ? '<button class="pbtn" data-read="' + f.id + '" style="height:34px;font-size:12px">اقرأ</button>' : '') +
      (f.file ? '<button class="pbtn" data-openfile="' + f.id + '" style="height:34px;font-size:12px">افتح الملف</button>' : '') +
      '<button class="pbtn" data-del="' + f.id + '" style="height:34px;font-size:12px;color:var(--miss);border-color:var(--miss)">حذف</button>' +
      '</div></div>';
  });
  h += '</div>';
  h += '<div style="padding:12px"><button class="q-main" id="f-add">مجلد جديد</button>' +
    '<button class="q-out" id="f-docx" style="margin-top:8px">استيراد ملف وورد</button></div>';
  return h;
}
function wireFolders(){
  var view = el('view');
  Array.prototype.forEach.call(view.querySelectorAll('[data-folder]'), function(b){
    b.onclick = function(){ go('#/rec/folder/' + b.getAttribute('data-folder')); };
  });
  Array.prototype.forEach.call(view.querySelectorAll('[data-edit]'), function(b){
    b.onclick = function(e){ e.stopPropagation(); folderDialog(b.getAttribute('data-edit')); };
  });
  Array.prototype.forEach.call(view.querySelectorAll('[data-del]'), function(b){
    b.onclick = function(e){
      e.stopPropagation();
      var id = b.getAttribute('data-del');
      var f = (S.folders || []).filter(function(x){ return x.id === id; })[0];
      confirmBox('حذف المجلد', 'هتحذف «' + (f ? f.name : '') + '» وسجلاته. مش هينفع نرجّعها.', 'حذف', function(){
        S.folders = (S.folders || []).filter(function(x){ return x.id !== id; });
        folderRowsCacheClear(id);
        idbDel('file_' + id).catch(function(){});
        save(); render();
      }, true);
    };
  });
  Array.prototype.forEach.call(view.querySelectorAll('[data-read]'), function(b){
    b.onclick = function(e){ e.stopPropagation(); go('#/fread/' + b.getAttribute('data-read') + '/1'); };
  });
  Array.prototype.forEach.call(view.querySelectorAll('[data-file]'), function(b){
    b.onclick = function(e){ e.stopPropagation(); pickFile(b.getAttribute('data-file')); };
  });
  Array.prototype.forEach.call(view.querySelectorAll('[data-openfile]'), function(b){
    b.onclick = function(e){
      e.stopPropagation();
      var id = b.getAttribute('data-openfile');
      idbGet('file_' + id).then(function(blob){
        if(!blob){ toast('الملف مش موجود على الجهاز ده'); return; }
        var u = URL.createObjectURL(blob);
        window.open(u, '_blank');
      }).catch(function(){ toast('مش قادر أفتح الملف'); });
    };
  });
  var ad = el('f-add');
  if(ad) ad.onclick = function(){ folderDialog(''); };
  var dx = el('f-docx');
  if(dx) dx.onclick = importDocx;
}
function folderRowsCacheClear(){}
function pickFile(id){
  var inp = document.createElement('input');
  inp.type = 'file';
  inp.accept = '.pdf,.doc,.docx,.txt,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  inp.onchange = function(){
    var fl = inp.files && inp.files[0];
    if(!fl) return;
    var f = (S.folders || []).filter(function(x){ return x.id === id; })[0];
    if(!f) return;
    idbPut('file_' + id, fl).then(function(){
      f.file = {name: fl.name, type: fl.type, size: fl.size};
      save(); render();
      toast('الملف اتربط بالمجلد');
    }).catch(function(){ toast('مش قادر أحفظ الملف'); });
  };
  inp.click();
}
function folderDialog(id){
  var f = id ? (S.folders || []).filter(function(x){ return x.id === id; })[0] : null;
  var nm = f ? f.name : '';
  var pg = f ? f.pages : 20;
  openDlg('<div class="dlg-t">' + (f ? 'تعديل المجلد' : 'مجلد جديد') + '</div>' +
    '<div class="dlg-sub">اسم المجلد وعدد صفحاته. الوحدة هتكون صفحة صفحة.</div>' +
    '<input class="sd-in" id="f-nm" placeholder="اسم المجلد" value="' + esc(nm) + '">' +
    '<input class="sd-in" id="f-pg" type="number" min="1" max="2000" value="' + pg + '" style="margin-top:8px">' +
    '<div class="dlg-btns"><button class="dlg-ok" id="f-save">حفظ</button>' +
    '<button class="dlg-no" id="f-cancel">إغلاق</button></div>');
  var sv = el('f-save'), cn = el('f-cancel');
  if(cn) cn.onclick = closeDlg;
  if(sv) sv.onclick = function(){
    var name = (el('f-nm').value || '').trim();
    var pages = Math.max(1, Math.min(2000, parseInt(el('f-pg').value, 10) || 1));
    if(!name){ toast('اكتب اسم المجلد'); return; }
    if(f){ f.name = name; f.pages = pages; }
    else { S.folders = S.folders || []; S.folders.push({id:'f' + Date.now().toString(36), name:name, pages:pages, file:null}); }
    save(); closeDlg(); render();
  };
}
/* ---------- من الراوي: الاختبار ---------- */
var QZ = {v:0, label:'', pool:[], i:0, chosen:-1, cor:0, ans:0, done:false};
function seedShuffle(arr, seed){
  var a = arr.slice();
  var x = seed % 2147483647; if(x <= 0) x += 2147483646;
  function rnd(){ x = (x * 16807) % 2147483647; return (x - 1) / 2147483646; }
  for(var i = a.length - 1; i > 0; i--){ var j = Math.floor(rnd() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
  return a;
}
function qOptions(h){
  var list = [h.s];
  (h.d || []).forEach(function(d){ if(d && d.trim() && list.indexOf(d) < 0) list.push(d); });
  return seedShuffle(list, h.v * 100003 + (h.p || 0) * 1009 + h.n);
}
function startQuiz(v, groups){
  var pool = quizPoolOf(v);
  if(groups && groups.length){
    pool = pool.filter(function(h){
      return groups.some(function(g){ return g && g.test && g.test(h); });
    });
  }
  if(!pool.length){ toast('مفيش أسئلة في النطاق ده'); return; }
  QZ = {v:v, label:bookName(v), pool:pool, i:0, chosen:-1, cor:0, ans:0, done:false};
  go('#/quiz');
}
function quizScreen(){
  var h;
  if(QZ.done){
    var pct = QZ.ans ? Math.round(QZ.cor * 100 / QZ.ans) : 0;
    h = '<div style="padding:16px;text-align:center">' +
      '<div class="q-card" style="padding:14px">' +
      '<div style="font-size:15px;font-weight:700;color:var(--text)">' + esc(QZ.label) + '</div>' +
      '<div style="height:12px;background:var(--row);border-radius:6px;overflow:hidden;margin:12px 0">' +
      '<div style="height:100%;width:' + pct + '%;background:var(--mem)"></div></div>' +
      '<div style="font-size:15px;font-weight:700;color:var(--text)">أجبت ' + ar(QZ.cor) + ' من ' + ar(QZ.ans) + ' صحيحًا</div>' +
      '<div style="font-size:12px;color:var(--sub);margin-top:4px">' + ar(pct) + '٪</div></div>' +
      '<button class="q-main" id="q-again" style="margin-top:14px">أعد الاختبار</button>' +
      '<button class="q-out" id="q-back" style="margin-top:8px">رجوع</button></div>';
    return h;
  }
  h = QZ.pool[QZ.i];
  if(!h) return '<div class="empty">لا يوجد اختبار مفتوح</div>';
  var opts = qOptions(h);
  var answered = QZ.chosen >= 0;
  var stem = h.h || '';
  var sep = stem.indexOf(': ');
  var hasBab = sep > 0 && sep < 90 && (stem.indexOf('في باب') === 0 || stem.indexOf('في كتاب') === 0);
  var out = '<div style="padding:0 10px 12px">';
  out += '<div style="font-size:13px;color:var(--sub);padding:6px 4px">سؤال ' + ar(QZ.i + 1) + ' من ' + ar(QZ.pool.length) + '</div>';
  out += '<div class="q-card"><div style="padding:12px">' +
    '<div style="font-size:12px;color:var(--sub);text-align:right">' + esc(h.k && h.k !== bookName(h.v) ? bookName(h.v) + ' · ' + h.k : bookName(h.v)) + (h.b ? ' · ' + esc(h.b) : '') + '</div>';
  if(hasBab){
    out += '<div style="font-size:13px;font-weight:700;color:var(--mem);text-align:center;line-height:1.7;margin-top:6px">' + esc(stem.slice(0, sep)) + '</div>';
    out += '<div class="h-matn2" style="font-size:19px;line-height:2.1;text-align:center">' + esc(stem.slice(sep + 2)) + '</div>';
  } else {
    out += '<div class="h-matn2" style="font-size:19px;line-height:2.1;text-align:center">' + esc(stem) + '</div>';
  }
  out += '<div style="font-size:15px;font-weight:700;color:#1565C0;text-align:center;margin-top:10px">مَن راوي هذا الحديث؟</div>' +
    '</div></div>';
  opts.forEach(function(name, idx){
    var isC = name === h.s;
    var mine = answered && QZ.chosen === idx;
    var cls = 'q-opt';
    if(answered){ if(isC) cls += ' ok'; else if(mine) cls += ' no'; }
    out += '<div class="' + cls + '" data-opt="' + idx + '">' +
      '<div style="flex:1"><div style="font-size:16px;' + (answered && isC ? 'font-weight:700;' : '') + '">' + esc(name) + '</div>' +
      (answered && (isC || mine) ? '<div style="font-size:11px;margin-top:2px;color:' + (isC ? 'var(--mem)' : 'var(--miss)') + '">' + (isC ? 'الإجابة الصحيحة' : 'إجابتك') + '</div>' : '') +
      '</div>' +
      (answered && isC ? '<span style="color:var(--mem)">' + icon('check', 18) + '</span>' : '') +
      (answered && mine && !isC ? '<span style="color:var(--miss)">' + icon('close', 18) + '</span>' : '') +
      '</div>';
  });
  if(answered){
    out += '<div class="q-card" style="margin-top:10px"><div style="padding:12px">' +
      '<div style="font-size:13px;font-weight:700;color:var(--mem)">' + esc(bookName(h.v)) + ' · الحديث ' + ar(h.n) + '</div>' +
      '<div style="font-size:13px;color:var(--sub);margin-top:4px">الراوي: ' + esc(h.sf || h.s) + '</div>' +
      '<div class="h-matn2" style="font-size:19px;line-height:2.15;margin-top:10px">' + esc(h.m || '') + '</div></div></div>';
    out += '<button class="q-out" id="q-open" style="margin-top:8px">افتح في الكتاب · الحديث ' + ar(h.n) + '</button>';
    out += '<button class="q-main" id="q-next" style="margin-top:6px">' + (QZ.i + 1 >= QZ.pool.length ? 'أظهر النتيجة' : 'التالي') + '</button>';
  }
  out += '</div>';
  return out;
}
function quizAnswer(idx){
  if(QZ.chosen >= 0 || QZ.done) return;
  var h = QZ.pool[QZ.i];
  var opts = qOptions(h);
  QZ.chosen = idx;
  QZ.ans++;
  if(opts[idx] === h.s) QZ.cor++;
  if(!S.rawi) S.rawi = {a:0, c:0, la:0, lc:0};
  S.rawi.a = (S.rawi.a || 0) + 1;
  if(opts[idx] === h.s) S.rawi.c = (S.rawi.c || 0) + 1;
  S.rawi.la = QZ.ans; S.rawi.lc = QZ.cor;
  save();
  render();
  var nx = el('q-next');
  if(nx) nx.onclick = quizNext;
  var op = el('q-open');
  if(op) op.onclick = function(){ go('#/read/' + h.v + '/' + h.n); };
}
function quizNext(){
  if(QZ.i + 1 >= QZ.pool.length){ QZ.done = true; }
  else { QZ.i++; QZ.chosen = -1; }
  render();
  if(!QZ.done){
    var nx = el('q-next'); if(nx) nx.onclick = quizNext;
  } else {
    var ag = el('q-again'); if(ag) ag.onclick = function(){ startQuiz(QZ.v, []); };
    var bk = el('q-back'); if(bk) bk.onclick = function(){ go('#/rawi'); };
  }
}
/* ---------- من الراوي: اختيار الأبواب ---------- */
var RB = {v:0, sel:{}};
function quizPoolOf(v){
  return (QB[v] || []).filter(function(h){ return !h.x && h.s && h.h; });
}
function babsOf(v){
  var pool = quizPoolOf(v);
  var secs = SECS[String(v)] || [];
  var real = secs.filter(function(sc){ return (sc.b || '').trim() !== ''; });
  var groups = [];
  if(real.length > 1){
    secs.forEach(function(sc){
      if((sc.b || '').trim() === '' && secs.length > 1) return;
      var cnt = pool.filter(function(h){ return h.k === sc.k && h.b === sc.b; }).length;
      if(!cnt) return;
      groups.push({
        label: (sc.k && sc.b) ? (sc.k + ' · ' + sc.b) : (sc.b || sc.k || bookName(v)),
        sub: ar(cnt) + ' حديثًا',
        count: cnt,
        test: (function(k, bb){ return function(h){ return h.k === k && h.b === bb; }; })(sc.k, sc.b)
      });
    });
  }
  if(!groups.length){
    // كتاب مش متقسم أبواب: مجموعات كل عشرة أحاديث، والأرقام بتتحسب من عدد أحاديث الكتاب
    var sorted = pool.slice().sort(function(x, y){ return x.n - y.n; });
    var total = sorted.length;
    for(var i = 0; i < total; i += 10){
      var chunk = sorted.slice(i, i + 10);
      var from = i + 1, to = i + chunk.length;
      var keys = {};
      chunk.forEach(function(h){ keys[h.v + ':' + (h.p || 0) + ':' + h.n] = 1; });
      groups.push({
        label: from === to ? ('الحديث ' + ar(from)) : ('الحديث ' + ar(from) + '–' + ar(to)),
        sub: ar(chunk.length) + ' حديثًا',
        count: chunk.length,
        test: (function(kk){ return function(h){ return !!kk[h.v + ':' + (h.p || 0) + ':' + h.n]; }; })(keys)
      });
    }
  }
  return {pool:pool, groups:groups};
}
function rawiBabsScreen(v){
  if(RB.v !== v){ RB = {v:v, sel:{}}; }
  if(!QB[v]) return '<div class="empty">بنجهّز الكتاب…</div>';
  var bk = bookName(v);
  var d = babsOf(v);
  var pool = d.pool, groups = d.groups;
  var selN = Object.keys(RB.sel).length;
  var whole = selN === 0;
  var picked = whole ? pool : pool.filter(function(h){
    return Object.keys(RB.sel).some(function(i){ return groups[+i] && groups[+i].test(h); });
  });
  var h = '<div style="display:flex;flex-direction:column;min-height:calc(100vh - 62px)">';
  h += '<div class="v-head" style="padding:12px;background:var(--card);box-shadow:var(--sh1)">' +
    '<div style="font-size:13px;color:var(--sub)">' + ar(pool.length) + ' سؤالًا في الكتاب · ' + ar(groups.length) + ' مجموعات</div>' +
    '<div style="font-size:12px;color:var(--sub);margin-top:4px">اختر بابًا أو أكتر، أو اختبر الكتاب كله.</div></div>';
  h += '<div class="v-list" style="flex:1;padding-bottom:12px">';
  h += '<div class="v-row" data-sec="-1">' + chkBox(whole) +
    '<div style="flex:1"><div class="v-pn">الكتاب كله</div><div style="font-size:12px;color:var(--sub)">' + ar(pool.length) + ' حديثًا</div></div></div>';
  groups.forEach(function(g, i){
    var on = !!RB.sel[i];
    h += '<div class="v-row" data-sec="' + i + '">' + chkBox(on) +
      '<div style="flex:1"><div class="v-pn">' + esc(g.label) + '</div>' +
      '<div style="font-size:12px;color:var(--sub)">' + g.sub + '</div></div></div>';
  });
  h += '</div>';
  var barText = whole ? ('الكتاب كله · ' + ar(picked.length) + ' حديثًا')
    : (ar(selN) + (selN === 1 ? ' باب · ' : ' أبواب · ') + ar(picked.length) + ' حديثًا');
  h += '<div class="v-bar" style="margin-top:auto"><div class="top"><div class="per">' + barText + '</div></div>' +
    '<div class="btns"><button class="mem" id="rb-start">ابدأ الاختبار</button></div></div>';
  h += '</div>';
  return h;
}
function chkBox(on){
  return '<span class="v-dot">' + (on
    ? '<span class="cbx on">' + icon('check', 14) + '</span>'
    : '<span class="cbx"></span>') + '</span>';
}
function wireRawiBabs(v){
  var view = el('view');
  Array.prototype.forEach.call(view.querySelectorAll('[data-sec]'), function(row){
    row.onclick = function(){
      var i = +row.getAttribute('data-sec');
      var gs = babsOf(v).groups;
      if(i < 0){ RB.sel = {}; }
      else {
        if(RB.sel[i]) delete RB.sel[i]; else RB.sel[i] = 1;
        if(Object.keys(RB.sel).length === gs.length) RB.sel = {};
      }
      view.innerHTML = rawiBabsScreen(v);
      wireRawiBabs(v);
      wireCommon();
    };
  });
  var st = el('rb-start');
  if(st) st.onclick = function(){
    var gs = babsOf(v).groups;
    var chosen = Object.keys(RB.sel).map(Number).map(function(i){ return gs[i]; }).filter(Boolean);
    if(!QB[v]){ loadBook(v).then(function(){ startQuiz(v, chosen); }); return; }
    startQuiz(v, chosen);
  };
}

/* ---------- تقدير تاريخ الختم ---------- */
/* ---------- التوجيه ---------- */
function render(){
  navTrack();
  var r = parseHash();
  closeDrawer();
  var view = el('view');
  if(r.name === 'home'){
    appbar('رفيق حفظ السُّنَّة');
    view.innerHTML = homeScreen();
  } else if(r.name === 'track'){
    appbar('تسجيل ومتابعة الحفظ', {back:function(){ goBack('#/'); }});
    view.innerHTML = trackScreen();
  } else if(r.name === 'books'){
    appbar('القراءة والحفظ', {back:function(){ goBack('#/'); }, icon:'book'});
    view.innerHTML = booksScreen();
    wireFilter();
  } else if(r.name === 'rec'){
    appbar(bookName(r.p.b), {back:function(){ goBack('#/books'); }});
    view.innerHTML = recordScreen('book', r.p.b);
    wireRecord(r.p.b);
  } else if(r.name === 'frec'){
    appbar(sourceName('folder', r.p.b), {back:function(){ goBack('#/folders'); }});
    view.innerHTML = recordScreen('folder', r.p.b);
    wireRecord(r.p.b);
  } else if(r.name === 'folders'){
    appbar('مجلداتي', {back:function(){ goBack('#/'); }});
    view.innerHTML = foldersScreen();
    wireFolders();
  } else if(r.name === 'fread'){
    var fid = r.p.s1;
    appbar(sourceName('folder', fid), {back:function(){ goBack('#/folders'); }});
    view.innerHTML = folderReader(fid, r.p.n);
    var fp2 = el('fr-next'), fv2 = el('fr-prev');
    if(fp2) fp2.onclick = function(){ go('#/fread/' + fid + '/' + (r.p.n + 1)); };
    if(fv2) fv2.onclick = function(){ go('#/fread/' + fid + '/' + (r.p.n - 1)); };
  } else if(r.name === 'read'){
    appbar(bookName(r.p.b), {back:function(){ goBack('#/books'); }});
    view.innerHTML = readScreen(r.p.b, r.p.n);
    if(!QB[r.p.b]){
      loadBook(r.p.b).then(function(){ render(); }).catch(function(){ toast('الكتاب مش محمّل'); });
    } else wireRead(r.p.b, r.p.n);
  } else if(r.name === 'schedule'){
    appbar('جدول المراجعة', {back:function(){ goBack('#/'); }});
    view.innerHTML = scheduleScreen();
    Array.prototype.forEach.call(view.querySelectorAll('[data-tab]'), function(b){
      b.onclick = function(){ SCH.tab = +b.getAttribute('data-tab'); render(); };
    });
  } else if(r.name === 'rawi'){
    appbar('من الراوي', {back:function(){ goBack('#/'); }});
    view.innerHTML = rawiScreen();
    Array.prototype.forEach.call(view.querySelectorAll('[data-quiz]'), function(b){
      b.onclick = function(){ go('#/rawibabs/' + b.getAttribute('data-quiz')); };
    });
  } else if(r.name === 'quiz'){
    appbar(QZ ? ('من الراوي · ' + QZ.label) : 'من الراوي', {back:function(){ QZ = null; goBack('#/rawi'); }});
    view.innerHTML = quizScreen();
    Array.prototype.forEach.call(view.querySelectorAll('[data-opt]'), function(b){
      b.onclick = function(){ quizAnswer(+b.getAttribute('data-opt')); };
    });
    if(QZ && QZ.done){
      var ag0 = el('q-again');
      if(ag0) ag0.onclick = function(){ startQuiz(QZ.v, []); };
      var bk0 = el('q-back');
      if(bk0) bk0.onclick = function(){ QZ = null; go('#/rawi'); };
    }
  } else if(r.name === 'readpick'){
    appbar('القراءة والحفظ', {back:function(){ goBack('#/'); }});
    view.innerHTML = readPickScreen();
    Array.prototype.forEach.call(view.querySelectorAll('[data-read]'), function(b){
      b.onclick = function(){ go('#/read/' + b.getAttribute('data-read') + '/1'); };
    });
  } else if(r.name === 'rawibabs'){
    appbar('من الراوي · ' + bookName(r.p.b), {back:function(){ goBack('#/rawi'); }});
    view.innerHTML = rawiBabsScreen(r.p.b);
    if(!QB[r.p.b]) loadBook(r.p.b).then(function(){ render(); });
    else wireRawiBabs(r.p.b);
  } else if(r.name === 'estimator'){
    appbar('تقدير تاريخ الختم', {back:function(){ goBack('#/'); }});
    view.innerHTML = estimatorScreen();
    wireEstimator();
    if(!QB[1] || !QB[2] || !QB[3]){
      Promise.all(BOOKS.map(function(bk){ return QB[bk.v] ? null : loadBook(bk.v); })).then(function(){ render(); }).catch(function(){});
    }
  } else if(r.name === 'share'){
    appbar('مشاركة التطبيق', {back:function(){ goBack('#/'); }});
    shareApp();
    view.innerHTML = '<div class="empty" style="margin:16px">اختار طريقة المشاركة من نافذة المشاركة.</div>';
  } else if(r.name === 'list'){
    var mode = +r.p.b || 0;
    var titles = ['المحفوظ', 'يحتاج مراجعة', 'غير المحفوظ'];
    appbar(titles[mode], {back:function(){ goBack('#/'); }});
    view.innerHTML = listScreen(mode);
    Array.prototype.forEach.call(view.querySelectorAll('[data-open]'), function(b){
      b.onclick = function(){ var p = b.getAttribute('data-open').split(':'); go('#/read/' + p[0] + '/' + p[1]); };
    });
  } else if(r.name === 'settings'){
    appbar('إعدادات', {back:function(){ goBack('#/'); }, icon:'settings', iconTint:'#6D4C41'});
    view.innerHTML = settingsScreen();
    wireSettings();
  } else {
    appbar('رفيق حفظ السُّنَّة');
    view.innerHTML = '<div class="empty">الصفحة دي في المرحلة الجاية.</div>';
  }
  wireCommon();
  view.scrollTop = 0;
}

/* ---------- الأحداث ---------- */


function wireSettings(){
  var view = el('view');
  function on(act, fn){ Array.prototype.forEach.call(view.querySelectorAll('[data-act="' + act + '"]'), function(b){ b.onclick = fn; }); }
  on('name', function(){
    openDlg('<div class="dlg-t">اسم المستخدم</div><input class="sd-in" id="name-in" value="' + esc(S.userName) + '">' +
      '<div class="dlg-a"><button class="btn ghost" data-close>إلغاء</button><button class="btn green" id="name-ok">حفظ</button></div>');
    el('name-ok').onclick = function(){ S.userName = el('name-in').value.trim(); save(); closeDlg(); render(); };
  });
  on('mode', function(){
    chooseDialog('نمط التسجيل', [['المجلد','المجلد'],['الكتاب','الكتاب']], gv('mode','المجلد'), function(v){ sv('mode', v); });
  });
  on('iv', function(){ intervalDialog(function(d){ S.interval = d; save(); render(); }); });
  on('unit', function(){
    chooseDialog('وحدة الحفظ', [['hadith','الحديث'],['page','صفحة التطبيق (١٠ أحاديث)']], S.unit === 'page' ? 'page' : 'hadith', function(v){ S.unit = v; save(); render(); });
  });
  on('lines', function(){
    var presets = [15,20,25,30,35,40,50], cur = gv('lines',25), i = presets.indexOf(cur);
    sv('lines', presets[(i < 0 ? 2 : (i + 1) % presets.length)]);
  });
  on('rembefore', function(){ sv('remBefore', !gv('remBefore', false)); });
  on('notif', function(){
    var on2 = !gv('reminderOn', false);
    if(on2 && window.Notification && Notification.permission === 'default'){
      Notification.requestPermission().then(function(){ S.reminderOn = true; save(); render(); });
      return;
    }
    sv('reminderOn', on2);
    scheduleReminder();
  });
  on('hour', function(){
    var hours = [];
    for(var i = 0; i < 24; i++) hours.push([String(i), hourLabel(i)]);
    chooseDialog('وقت التنبيه', hours, String(gv('hour',8)), function(v){ sv('hour', +v); scheduleReminder(); });
  });
  on('battery', function(){
    openDlg('<div class="dlg-t">تحسين البطارية</div><div class="dlg-sub">ده إعداد بتاع أندرويد. على الآيفون التنبيهات بتوصل من النظام من غير استثناء، فالصف ده مالوش معنى في المتصفح.</div>' +
      '<div class="dlg-a"><button class="btn ghost" data-close>إغلاق</button></div>');
  });
  on('theme', function(){
    chooseDialog('الوضع', [['day','نهاري'],['night','ليلي'],['system','حسب النظام']], (window.T ? window.T.current().mode : 'day'), function(v){
      if(window.T) window.T.set({mode:v}); render();
    });
  });
  Array.prototype.forEach.call(view.querySelectorAll('[data-bgday]'), function(b){
    b.onclick = function(){ if(window.T) window.T.set({bgDay:+b.getAttribute('data-bgday')}); render(); };
  });
  Array.prototype.forEach.call(view.querySelectorAll('[data-bgnight]'), function(b){
    b.onclick = function(){ if(window.T) window.T.set({bgNight:+b.getAttribute('data-bgnight')}); render(); };
  });
  on('appfont', function(){
    var steps = [85,100,110,120,130,140], cur = gv('appFont',100), i = steps.indexOf(cur);
    var next = steps[i < 0 ? 1 : (i + 1) % steps.length];
    S.appFont = next; save();
    document.documentElement.style.fontSize = (next / 100 * 16) + 'px';
    render();
  });
  on('appink', function(){
    var cur = gv('appInk',0), next = (cur + 1) % 4;
    S.appInk = next; save();
    var inks = ['#212121','#3E2723','#0D47A1','#1B5E20'];
    document.documentElement.style.setProperty('--text', inks[next]);
    render();
  });
  Array.prototype.forEach.call(view.querySelectorAll('[data-cpick]'), function(b){
    b.onclick = function(){
      var which = b.getAttribute('data-cpick');
      var opts = which === 'mem' ? ['#498D3A','#2E7D32','#00695C','#1565C0']
        : which === 'miss' ? ['#D32F2F','#C62828','#E65100','#AD1457']
        : ['#555555','#424242','#616161','#757575'];
      openDlg('<div class="dlg-t">اختر اللون</div><div class="dots" style="justify-content:center;margin-top:12px">' +
        opts.map(function(c){ return '<button data-setcol="' + which + '|' + c + '" style="width:34px;height:34px;border-radius:50%;border:2px solid var(--line);background:' + c + '"></button>'; }).join('') +
        '</div><div class="dlg-a"><button class="btn ghost" data-close>إلغاء</button></div>');
      Array.prototype.forEach.call(el('dlg').querySelectorAll('[data-setcol]'), function(x){
        x.onclick = function(){
          var parts = x.getAttribute('data-setcol').split('|');
          var o = {}; o[parts[0]] = parts[1];
          if(window.T) window.T.set(o);
          closeDlg(); render();
        };
      });
    };
  });
  on('wordstyle', function(){ go('#/read/' + (BOOKS[0] ? BOOKS[0].v : 1) + '/1'); });
  on('files', function(){ filesDialog(); });
  on('rate', function(){ window.open('https://play.google.com/store/apps/details?id=com.hazem.rafiqalsunnah', '_blank'); });
  on('contact', function(){
    openDlg('<div class="dlg-t">التواصل مع المطور</div><div class="dlg-sub">واتساب · البريد</div>' +
      '<div class="dlg-a"><button class="btn ghost" data-close>إغلاق</button></div>');
  });
  on('sources', function(){
    openDlg('<div class="dlg-t">المصادر والرخص</div><div class="dlg-sub">الأربعون النووية · رياض الصالحين · عمدة الأحكام — من دار الإسلام. خط Cairo برخصة SIL OFL 1.1، وخطا Amiri وNoto بترخيص Apache/OFL.</div>' +
      '<div class="dlg-a"><button class="btn ghost" data-close>إغلاق</button></div>');
  });
  on('privacy', function(){
    openDlg('<div class="dlg-t">سياسة الخصوصية</div><div class="sd-res" style="max-height:56vh;text-align:right">' +
      PRIVACY_HTML + '</div>' +
      '<div class="dlg-a"><button class="btn ghost" data-close>إغلاق</button></div>');
  });
}
function chooseDialog(title, pairs, current, cb){
  openDlg('<div class="dlg-t">' + esc(title) + '</div>' +
    pairs.map(function(pr){
      var on = String(pr[0]) === String(current);
      return '<div class="sd-r' + (on ? ' on' : '') + '" data-choice="' + pr[0] + '">' +
        '<div class="n" style="' + (on ? 'color:var(--mem);font-weight:700' : '') + '">' + esc(pr[1]) + '</div>' +
        (on ? '<span style="color:var(--mem);display:flex">' + icon('check', 18) + '</span>' : '') + '</div>';
    }).join('') + '<div class="dlg-a"><button class="btn ghost" data-close>إغلاق</button></div>');
  fitDlgList();
  Array.prototype.forEach.call(el('dlg').querySelectorAll('[data-choice]'), function(b){
    b.onclick = function(){ closeDlg(); cb(b.getAttribute('data-choice')); };
  });
}
function filesDialog(){
  openDlg('<div class="dlg-t">الملفات والنسخ الاحتياطي</div>' +
    '<div class="sd-r" id="f-exp"><div class="n">تصدير نسخة احتياطية</div><div class="m">ملف JSON فيه الحفظ والمراجعة والمجلدات</div></div>' +
    '<div class="sd-r" id="f-imp"><div class="n">استرجاع من ملف</div><div class="m">اختار ملف النسخة</div></div>' +
    '<div class="dlg-a"><button class="btn ghost" data-close>إغلاق</button></div>');
  el('f-exp').onclick = function(){
    toast('بيجهّز النسخة…');
    var folders = (S.folders || []);
    Promise.all(folders.map(function(f){
      return idbGet('file_' + f.id).then(function(blob){
        if(!blob) return null;
        return new Promise(function(res){
          var fr = new FileReader();
          fr.onload = function(){ res({id:f.id, name:(f.file && f.file.name) || 'file', type:(f.file && f.file.type) || '', data:String(fr.result).split(',')[1] || ''}); };
          fr.onerror = function(){ res(null); };
          fr.readAsDataURL(blob);
        });
      }).catch(function(){ return null; });
    })).then(function(files){
      var pack = {app:'rafiq', version:VERSION, at:Date.now(), state:S, files:files.filter(Boolean)};
      var blob = new Blob([JSON.stringify(pack)], {type:'application/json'});
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'rafiq-backup-' + new Date().toISOString().slice(0,10) + '.json';
      a.click(); closeDlg();
      toast('اتنزل ملف النسخة' + (pack.files.length ? ' · معاه ' + ar(pack.files.length) + ' ملف' : ''));
    }).catch(function(){ toast('مش قادر أجهّز النسخة'); });
  };
  el('f-imp').onclick = function(){
    var inp = document.createElement('input');
    inp.type = 'file'; inp.accept = '.json,application/json';
    inp.onchange = function(){
      var f = inp.files[0]; if(!f) return;
      var rd = new FileReader();
      rd.onload = function(){
        try{
          var d = JSON.parse(rd.result), st = d.state || d;
          if(!st || !st.recs) throw new Error('bad');
          S.recs = st.recs; if(st.folders) S.folders = st.folders;
          if(st.quiz) S.quiz = st.quiz; if(st.rawi) S.rawi = st.rawi;
          if(st.mark) S.mark = st.mark;
          if(st.filter !== undefined) S.filter = st.filter;
          // الملفات المربوطة بترجع لمساحة المتصفح
          var files = d.files || [];
          var jobs = files.map(function(fl){
            try{
              var bin = atob(fl.data || '');
              var arr = new Uint8Array(bin.length);
              for(var i2 = 0; i2 < bin.length; i2++) arr[i2] = bin.charCodeAt(i2);
              return idbPut('file_' + fl.id, new Blob([arr], {type: fl.type || 'application/octet-stream'}));
            }catch(e){ return Promise.resolve(); }
          });
          Promise.all(jobs).catch(function(){}).then(function(){
            save(); closeDlg(); render();
            toast('اتستعادت النسخة' + (files.length ? ' · معاها ' + ar(files.length) + ' ملف' : ''));
          });
        }catch(e){ toast('الملف مش نسخة صحيحة'); }
      };
      rd.readAsText(f);
    };
    inp.click();
  };
}


/* ---------- الأحداث ---------- */
function wireCommon(){
  var view = el('view');
  Array.prototype.forEach.call(view.querySelectorAll('[data-go]'), function(b){
    b.onclick = function(){ go(b.getAttribute('data-go')); };
  });
  Array.prototype.forEach.call(view.querySelectorAll('[data-rec]'), function(b){
    b.onclick = function(){ go('#/rec/' + b.getAttribute('data-rec')); };
  });
  Array.prototype.forEach.call(view.querySelectorAll('[data-review]'), function(b){
    b.onclick = function(ev){
      ev.stopPropagation();
      var p = b.getAttribute('data-review').split(':');
      if(p[0] === 'folder') go('#/frec/' + p[1]);
      else go('#/read/' + p[1] + '/' + p[2]);
    };
  });
  Array.prototype.forEach.call(view.querySelectorAll('[data-list]'), function(b){
    b.onclick = function(){ go('#/list/' + b.getAttribute('data-list')); };
  });
  var lb = view.querySelector('[data-last]');
  if(lb) lb.onclick = function(){
    var st = homeStats();
    if(st.lastTarget){
      if(st.lastTarget.kind === 'folder') go('#/frec/' + st.lastTarget.v);
      else go('#/read/' + st.lastTarget.v + '/' + st.lastTarget.n);
    }
  };
}

function wireRecord(v){
  var view = el('view');
  Array.prototype.forEach.call(view.querySelectorAll('[data-row]'), function(rowEl){
    var idx = +rowEl.getAttribute('data-row');
    rowEl.onclick = function(){
      if(REC.sel[idx]) delete REC.sel[idx]; else REC.sel[idx] = 1;
      view.innerHTML = recordScreen(REC.kind, v);
      wireRecord(v);
      wireCommon();
    };
  });
  var secRow = el('sec-row');
  if(secRow) secRow.onclick = function(){ sectionDialog(v); };
  var btnIv = el('btn-iv');
  if(btnIv) btnIv.onclick = function(){ intervalDialog(function(days){ REC.iv = days; render(); }); };
  function selNums(){
    var out = [];
    Object.keys(REC.sel).forEach(function(k){
      var r = REC.rows[+k];
      if(r) out = out.concat(r.hadiths);
    });
    return out;
  }
  var bm = el('btn-mem');
  if(bm) bm.onclick = function(){
    var nums = selNums(); if(!nums.length) return;
    markMem(v, nums, REC.iv); REC.sel = {};
    toast('تم تسجيل الحفظ');
  };
  var br = el('btn-rev');
  if(br) br.onclick = function(){
    var nums = selNums(); if(!nums.length) return;
    markRev(v, nums, REC.iv); REC.sel = {};
    toast('تم تسجيل المراجعة');
  };
  var bx = el('btn-rm');
  if(bx) bx.onclick = function(){
    var nums = selNums(); if(!nums.length) return;
    confirmBox('مسح التسجيل', 'هيتشال تسجيل ' + ar(nums.length) + ' حديثًا من غير ما تتأثر أي حاجة تانية.', 'امسح', function(){
      clearRecs(v, nums); REC.sel = {};
    }, true);
  };
}

function wireRead(v, n){
  var view = el('view');
  var bk = bookName(v);
  var pool = poolOf(v);
  var fp = el('fs-plus'), fm = el('fs-minus');
  if(fp) fp.onclick = function(){ S.fontSize = Math.min(40, (S.fontSize || 19) + 1); save(); render(); };
  if(fm) fm.onclick = function(){ S.fontSize = Math.max(15, (S.fontSize || 19) - 1); save(); render(); };
  var bc = el('btn-colors'); if(bc) bc.onclick = colorsDialog;
  var bi = el('btn-index'); if(bi) bi.onclick = function(){ indexDialog(v, n); };
  var bj = el('btn-jump'); if(bj) bj.onclick = function(){ jumpDialog(v, n); };
  var br = el('btn-rec'); if(br) br.onclick = function(){ go('#/rec/' + v); };
  var cl = el('rd-clear');
  if(cl) cl.onclick = function(){ S.filter = ''; save(); render(); };
  var gm = el('btn-gomark');
  if(gm) gm.onclick = function(){ var m = S.mark[String(v)] || 0; if(m) go('#/read/' + v + '/' + m); };
  // أزرار الحديث: انسخ / شارك / علّم
  Array.prototype.forEach.call(view.querySelectorAll('[data-copy]'), function(b){
    b.onclick = function(){ var hd = byNum(pool, +b.getAttribute('data-copy')); if(hd) copyHadith(hd, bk); };
  });
  Array.prototype.forEach.call(view.querySelectorAll('[data-share]'), function(b){
    b.onclick = function(){ var hd = byNum(pool, +b.getAttribute('data-share')); if(hd) shareHadith(hd, bk); };
  });
  Array.prototype.forEach.call(view.querySelectorAll('[data-mark]'), function(b){
    b.onclick = function(){ markPos(v, +b.getAttribute('data-mark')); };
  });
  var more = el('more');
  if(more) more.onclick = function(){
    var end = Math.min(pool.length, RD.count + 30);
    var html = '';
    for(var k = RD.count; k < end; k++){
      html += hadithHTML(pool[k], bk, S.fontSize || 19,
        ['#212121','#3E2723','#0D47A1','#1B5E20'][S.ink|0] || '#212121',
        ['', '#FFFFFF', '#14100C'][S.paper|0] || '', S.mark[String(v)] || 0, false);
    }
    RD.count = end;
    var body = el('reader-body');
    if(body) body.insertAdjacentHTML('beforeend', html);
    wireRead(v, n);
    RD.loading = false;
    if(end >= pool.length) more.remove();
    else more.textContent = 'المزيد · ' + ar(pool.length - end) + ' حديثًا';
  };
  // الموضع = أول حديث ظاهر بالكامل، والبار المثبّت يتبعه
  var body = el('reader-body');
  var barEl = el('bab-bar');
  var scroller = el('view');
  var topEl = document.querySelector('.rd-top');
  if(body && topEl) body.style.paddingTop = (topEl.offsetHeight + 8) + 'px';
  if(body && scroller){
    var onScroll = function(){
      var top = barEl ? barEl.getBoundingClientRect().bottom : 120;
      var items = body.querySelectorAll('.hitem2[data-hn]');
      var cur = null;
      for(var i = 0; i < items.length; i++){
        var r = items[i].getBoundingClientRect();
        if(r.bottom > top + 2){ cur = items[i]; break; }
      }
      if(!cur && items.length) cur = items[items.length - 1];
      if(cur){
        RD.cur = +cur.getAttribute('data-hn');
        if(barEl){
          var lab = cur.getAttribute('data-lab') || '';
          if(barEl.textContent !== lab) barEl.textContent = lab;
        }
      }
      // تحميل تلقائي لما يقرب من آخر المحتوى
      if(!RD.loading && scroller.scrollTop + scroller.clientHeight > scroller.scrollHeight - 700){
        RD.loading = true;
        var m = el('more');
        if(m){ m.click(); } else { RD.loading = false; }
      }
    };
    if(!RD.scrollWired){
      RD.scrollWired = true;
      scroller.addEventListener('scroll', onScroll, {passive:true});
    }
    onScroll();
  }
  if(pool.length && n){ S.last[String(v)] = n; save(); }
}
function byNum(pool, n){
  for(var i = 0; i < pool.length; i++) if(pool[i].n === n) return pool[i];
  return null;
}
function colorsDialog(){
  var papers = ['ورقي', 'أبيض', 'ليلي'];
  var inks = ['أسود', 'بني', 'أزرق', 'أخضر'];
  openDlg('<div class="dlg-t">الألوان</div>' +
    '<div class="dlg-sub">لون الورق</div><div class="dots" id="papers">' + papers.map(function(p, i){
      return '<button class="btn ' + (S.paper === i ? 'green' : 'ghost') + ' small" data-p="' + i + '">' + p + '</button>';
    }).join('') + '</div>' +
    '<div class="dlg-sub" style="margin-top:14px">لون الخط</div><div class="dots" id="inks">' + inks.map(function(p, i){
      return '<button class="btn ' + (S.ink === i ? 'green' : 'ghost') + ' small" data-i="' + i + '">' + p + '</button>';
    }).join('') + '</div>' +
    '<div class="dlg-a"><button class="btn ghost" data-close>تم</button></div>');
  Array.prototype.forEach.call(el('dlg').querySelectorAll('[data-p]'), function(b){
    b.onclick = function(){ S.paper = +b.getAttribute('data-p'); save(); closeDlg(); render(); };
  });
  Array.prototype.forEach.call(el('dlg').querySelectorAll('[data-i]'), function(b){
    b.onclick = function(){ S.ink = +b.getAttribute('data-i'); save(); closeDlg(); render(); };
  });
}

function indexDialog(v, n){
  var pool = poolOf(v);
  var rows = [];
  var lastKey = '';
  pool.forEach(function(h){
    if(h.n <= 0) return;
    var key = (h.k || '') + '|' + (h.b || '');
    if(key !== lastKey){ rows.push({label:(h.b || h.k || bookName(v)), sub:(h.k && h.b ? h.k + ' · ' : '') + 'الحديث ' + ar(h.n), n:h.n}); lastKey = key; }
  });
  if(rows.length <= 1){
    rows = [];
    for(var i = 0; i < pool.length; i += 10){
      var g = pool.slice(i, i + 10).filter(function(x){ return x.n > 0; });
      if(!g.length) continue;
      rows.push({label:(g[0].h || '').slice(0, 70) + (g[0].h && g[0].h.length > 70 ? '…' : ''), sub:'الحديث ' + ar(g[0].n) + ' – ' + ar(g[g.length - 1].n), n:g[0].n});
    }
  }
  var list = rows.map(function(r){
    return '<div class="sd-r" data-n="' + r.n + '"><div class="n">' + esc(r.label) + '</div><div class="m">' + esc(r.sub) + '</div></div>';
  }).join('');
  openDlg('<div class="dlg-t">فهرس الكتاب · ' + ar(rows.length) + '</div>' +
    '<div class="sd-res" id="idx-res">' + (list || '<div class="sd-none">مفيش فهرس للكتاب ده</div>') + '</div>' +
    '<div class="dlg-a"><button class="btn ghost" data-close>إغلاق</button></div>');
  var box = el('idx-res');
  if(box){
    var ind = document.createElement('div');
    ind.className = 'idx-ind';
    ind.innerHTML = '<i></i>';
    box.parentNode.style.position = 'relative';
    box.parentNode.appendChild(ind);
    var upd = function(){
      var thumb = ind.firstChild;
      var frac = Math.min(1, box.clientHeight / Math.max(1, box.scrollHeight));
      var max = box.scrollHeight - box.clientHeight;
      thumb.style.height = Math.max(24, Math.round(frac * box.clientHeight)) + 'px';
      thumb.style.top = Math.round((max > 0 ? box.scrollTop / max : 0) * (box.clientHeight - thumb.offsetHeight)) + 'px';
      ind.style.opacity = max > 4 ? '1' : '0';
    };
    box.addEventListener('scroll', upd, {passive:true});
    setTimeout(upd, 30);
  }
  fitDlgList();
  Array.prototype.forEach.call(el('dlg').querySelectorAll('[data-n]'), function(b){
    b.onclick = function(){ closeDlg(); go('#/read/' + v + '/' + b.getAttribute('data-n')); };
  });
}

function jumpDialog(v, n){
  var pool = poolOf(v);
  openDlg('<div class="dlg-t">بحث في الكتاب</div>' +
    '<input class="sd-in" id="jump-in" placeholder="رقم الحديث أو كلمة في الحديث">' +
    '<div id="jump-res" class="sd-res" style="max-height:46vh"></div>' +
    '<div class="dlg-a"><button class="btn ghost" data-close>إغلاق</button></div>');
  var inp = el('jump-in');
  var box = el('jump-res');
  var run = function(){
    var q = (inp.value || '').trim();
    if(!q){ box.innerHTML = ''; return; }
    var digits = q.replace(/[٠-٩]/g, function(d){ return String(ARD.indexOf(d)); });
    var res;
    if(/^[0-9]+$/.test(digits)){
      res = pool.filter(function(h){ return h.n > 0 && String(h.n).indexOf(digits) === 0; }).slice(0, 60);
    } else {
      var nq = normAr(q);
      res = pool.filter(function(h){
        return h.n > 0 && normAr([h.m, h.h, h.k, h.b, h.s, h.sf].join(' ')).indexOf(nq) >= 0;
      }).slice(0, 60);
    }
    box.innerHTML = '<div class="sd-sub">' + (res.length ? ar(res.length) + ' نتيجة' : 'مفيش نتائج') + '</div>' +
      res.map(function(h){
        return '<div class="sd-r" data-go-n="' + h.n + '"><div class="n">الحديث ' + ar(h.n) + (h.b ? ' · ' + esc(h.b) : '') + '</div>' +
          '<div class="m">' + esc((h.m || '').slice(0, 90)) + '</div></div>';
      }).join('');
    Array.prototype.forEach.call(box.querySelectorAll('[data-go-n]'), function(b){
      b.onclick = function(){ closeDlg(); go('#/read/' + v + '/' + b.getAttribute('data-go-n')); };
    });
    fitDlgList();
  };
  inp.oninput = run;
  inp.focus();
}

/* ---------- التشغيل ---------- */
function boot(){
  document.addEventListener('click', function(e){
    if(e.target.closest && e.target.closest('[data-close]')) closeDlg();
    if(e.target.closest && e.target.closest('[data-close-drawer]')) closeDrawer();
  });
  window.addEventListener('hashchange', render);
  if(!location.hash) location.hash = '#/';
  navInit();
  render();
  scheduleReminder();
}

window.R = {
  boot: boot,
  render: render,
  onUpdate: function(){
    toast('فيه نسخة جديدة — اقفل التطبيق وافتحه تاني');
  }
};
})();
