/* رفيق حفظ السنة — نسخة الويب 1.4.66
   ثلاث كتب (الأربعون النووية · رياض الصالحين · عمدة الأحكام) ووحدة حفظ: حديث أو صفحة تطبيق. */
(function(){
'use strict';

var B = window.RAFIQ_BOOKS || {books:[], ns:{}, sections:{}};
var BOOKS = B.books, NS = B.ns, SECS = B.sections;
var QB = {};
var DAY = 86400000;
var ARD = ['٠','١','٢','٣','٤','٥','٦','٧','٨','٩'];
var MONTHS = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
var WD = ['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];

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
  folders:[], settings:{}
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
function folderRows(f){
  var out = [];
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
  share:'M18 16a3 3 0 00-2.2 1l-6.1-3.6a3 3 0 000-1.6l6.1-3.6A3 3 0 1014 6l-6 3.6a3 3 0 100 4.8l6 3.6A3 3 0 1018 16z'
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
function go(hash){ if(location.hash === hash) render(); else location.hash = hash; }
function parseHash(){
  var h = (location.hash || '#/').replace(/^#/, '');
  var parts = h.split('/').filter(function(x){ return x !== ''; });
  if(!parts.length) return {name:'home', p:{}};
  var name = parts[0];
  return {name:name, p:{b:+parts[1] || 0, n:+parts[2] || 0, tab:parts[3] || ''}};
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
    ['share', 'مشاركة التطبيق', 'share', '#C62828']
  ];
  d.innerHTML = '<div class="dr-head">رفيق حفظ السُّنَّة</div>' + items.map(function(it){
    return '<button class="dr-i" data-go="#/' + it[0] + '">' +
      '<span class="dr-ic" style="color:' + it[3] + '">' + icon(it[2], 26) + '</span>' +
      '<span class="dr-t2">' + it[1] + '</span></button>';
  }).join('');
  el('drawer-wrap').hidden = false;
  Array.prototype.forEach.call(d.querySelectorAll('[data-go]'), function(b){
    b.onclick = function(){ closeDrawer(); go(b.getAttribute('data-go')); };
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
      if(rec.i > 0 && nextRev(rec) < nextDue) nextDue = nextRev(rec);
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
  var pct = total ? Math.round(g * 100 / total) : 0;
  return '<div class="a-donut"><svg viewBox="0 0 136 136">' + out + '</svg>' +
    '<div class="mid"><div class="pct">' + ar(pct) + ' %</div><div class="cnt">' + ar(g + r) + ' / ' + ar(total) + '</div></div></div>';
}

function homeScreen(){
  var st = homeStats();
  var t = today();
  var unitWord = S.unit === 'page' ? 'صفحة' : 'حديث';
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
    '<div class="h">المراجعة القادمة: ' + (st.nextDue === Infinity ? 'لا توجد مراجعات مجدولة' : fmtDate(st.nextDue)) + '</div>' +
    Object.keys(byName).slice(0, 3).map(function(nm){
      var list = byName[nm];
      return '<div class="body"><div class="l">' + esc(nm) + ' : ' + list.map(function(x){ return esc(x.sub); }).join('، ') + '</div>' +
        '<button class="a-btn miss" data-review="' + list[0].kind + ':' + list[0].v + ':' + list[0].row.hadiths[0] + '">مراجعة</button></div>';
    }).join('') + '</div>';

  var ra = S.rawi || {a:0, c:0, la:0, lc:0};
  var pctR = ra.a ? Math.round(ra.c * 100 / ra.a) : 0;
  h += '<div class="a-narr" data-go="#/rawi">' +
    '<div class="row"><div class="t">من الراوي</div><div class="s">الإجمالي في الكتب الثلاثة</div></div>' +
    '<div class="bar"><i style="width:' + (ra.a ? Math.max(4, pctR) : 0) + '%"></i><b>' + (ra.a ? ar(pctR) + ' %' : '') + '</b></div>' +
    (ra.a === 0
      ? '<div class="foot">لم تُختبر بعد — اختبر نفسك في الرواة</div>'
      : '<div class="foot" style="display:flex;justify-content:space-between"><span>آخر جلسة: ' + ar(ra.lc) + ' من ' + ar(ra.la) + '</span><span>الإجمالي: ' + ar(ra.c) + ' من ' + ar(ra.a) + '</span></div>') +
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
function booksScreen(){
  var t = today();
  var h = '<div class="a-cards" style="padding-top:2px">';
  BOOKS.forEach(function(bk){
    var rows = rowsOf(bk.v, S.unit, S.perPage);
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
      '<div class="ss">' + ar(bk.n) + ' حديثًا' + (last ? ' · آخر موضع: الحديث ' + ar(last) : '') + '</div></div>' +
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
  var head = '<div class="v-head">' +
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
var RD = {v:0, n:0, list:[], start:0, count:0, fs:0};
function readScreen(v, n){
  if(RD.v !== v || RD.n !== n){ RD = {v:v, n:n, list:[], start:0, count:0, fs:0}; }
  var bk = bookName(v);
  if(!QB[v]){
    return '<div class="empty">بنجهّز الكتاب…</div>';
  }
  var pool = QB[v];
  var idx = 0;
  for(var i = 0; i < pool.length; i++) if(pool[i].n === n){ idx = i; break; }
  var fs = RD.fs || S.fontSize;
  var paper = S.paper || 0;
  var start = Math.max(0, Math.min(idx, pool.length - 1));
  var end = Math.min(pool.length, start + 30);
  var html = '';
  var lastKey = '';
  for(var k = start; k < end; k++){
    var hd = pool[k];
    var key = hd.k + '|' + hd.b;
    if(key !== lastKey && (hd.k || hd.b)){
      html += '<div class="bookh"><span>' + esc(hd.k || bk) + '</span><span>' + esc(hd.b || '') + '</span></div>';
      lastKey = key;
    }
    html += '<div class="hitem"><div class="hnum">' + ar(hd.n) + '</div><div class="hbody">' +
      '<div class="h-rawi">' + esc(hd.sf || hd.s) + '</div>' +
      '<div class="h-matn" style="font-size:' + fs + 'px;line-height:' + (fs * 2.05) + 'px">' + esc(hd.m || hd.h) + '</div>' +
      '</div></div>';
  }
  RD.start = start; RD.count = end;
  return '<div class="rtools" style="display:flex;gap:6px;padding:6px 8px;background:var(--card);box-shadow:var(--sh1);flex-wrap:wrap">' +
    '<button class="navbtn" id="fs-plus" aria-label="أكبر">+</button>' +
    '<button class="navbtn" id="fs-minus" aria-label="أصغر">−</button>' +
    '<button class="navbtn" id="btn-colors" aria-label="الألوان">' + icon('palette', 20) + '</button>' +
    '<button class="navbtn" id="btn-index" aria-label="الفهرس">' + icon('list', 20) + '</button>' +
    '<button class="navbtn" id="btn-jump" aria-label="انتقل">' + icon('search', 20) + '</button>' +
    '<button class="navbtn" id="btn-rec" aria-label="تسجيل">' + icon('check', 20) + '</button>' +
    '<div style="flex:1"></div><div style="font-size:12px;color:var(--sub);align-self:center">الحديث ' + ar(pool[start].n) + ' · ' + ar(pool.length) + '</div>' +
    '</div>' +
    '<div id="reader-body">' + html + '</div>' +
    (end < pool.length ? '<button class="btn ghost" id="more" style="width:calc(100% - 24px);margin:10px 12px">المزيد · ' + ar(pool.length - end) + ' حديثًا</button>' : '');
}

/* ---------- المصادر: الكتب الثلاثة + مجلدات المستخدم ---------- */
function sources(){
  var out = BOOKS.map(function(b){ return {kind:'book', id:b.v, name:b.name}; });
  (S.folders || []).forEach(function(f){ out.push({kind:'folder', id:f.id, name:f.name}); });
  return out;
}
function folderRows(f){
  var out = [];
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
  share:'M18 16a3 3 0 00-2.2 1l-6.1-3.6a3 3 0 000-1.6l6.1-3.6A3 3 0 1014 6l-6 3.6a3 3 0 100 4.8l6 3.6A3 3 0 1018 16z'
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
function go(hash){ if(location.hash === hash) render(); else location.hash = hash; }
function parseHash(){
  var h = (location.hash || '#/').replace(/^#/, '');
  var parts = h.split('/').filter(function(x){ return x !== ''; });
  if(!parts.length) return {name:'home', p:{}};
  var name = parts[0];
  return {name:name, p:{b:+parts[1] || 0, n:+parts[2] || 0, tab:parts[3] || ''}};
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
      if(rec.i > 0 && nextRev(rec) < nextDue) nextDue = nextRev(rec);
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
  var pct = total ? Math.round(g * 100 / total) : 0;
  return '<div class="a-donut"><svg viewBox="0 0 136 136">' + out + '</svg>' +
    '<div class="mid"><div class="pct">' + ar(pct) + ' %</div><div class="cnt">' + ar(g + r) + ' / ' + ar(total) + '</div></div></div>';
}

function homeScreen(){
  var st = homeStats();
  var t = today();
  var unitWord = S.unit === 'page' ? 'صفحة' : 'حديث';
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
    '<div class="h">المراجعة القادمة: ' + (st.nextDue === Infinity ? 'لا توجد مراجعات مجدولة' : fmtDate(st.nextDue)) + '</div>' +
    Object.keys(byName).slice(0, 3).map(function(nm){
      var list = byName[nm];
      return '<div class="body"><div class="l">' + esc(nm) + ' : ' + list.map(function(x){ return esc(x.sub); }).join('، ') + '</div>' +
        '<button class="a-btn miss" data-review="' + list[0].kind + ':' + list[0].v + ':' + list[0].row.hadiths[0] + '">مراجعة</button></div>';
    }).join('') + '</div>';

  var ra = S.rawi || {a:0, c:0, la:0, lc:0};
  var pctR = ra.a ? Math.round(ra.c * 100 / ra.a) : 0;
  h += '<div class="a-narr" data-go="#/rawi">' +
    '<div class="row"><div class="t">من الراوي</div><div class="s">الإجمالي في الكتب الثلاثة</div></div>' +
    '<div class="bar"><i style="width:' + (ra.a ? Math.max(4, pctR) : 0) + '%"></i><b>' + (ra.a ? ar(pctR) + ' %' : '') + '</b></div>' +
    (ra.a === 0
      ? '<div class="foot">لم تُختبر بعد — اختبر نفسك في الرواة</div>'
      : '<div class="foot" style="display:flex;justify-content:space-between"><span>آخر جلسة: ' + ar(ra.lc) + ' من ' + ar(ra.la) + '</span><span>الإجمالي: ' + ar(ra.c) + ' من ' + ar(ra.a) + '</span></div>') +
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
function booksScreen(){
  var t = today();
  var h = '<div class="a-cards" style="padding-top:2px">';
  BOOKS.forEach(function(bk){
    var rows = rowsOf(bk.v, S.unit, S.perPage);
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
      '<div class="ss">' + ar(bk.n) + ' حديثًا' + (last ? ' · آخر موضع: الحديث ' + ar(last) : '') + '</div></div>' +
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
  var head = '<div class="v-head">' +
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
var RD = {v:0, n:0, list:[], start:0, count:0, fs:0};
function readScreen(v, n){
  if(RD.v !== v || RD.n !== n){ RD = {v:v, n:n, list:[], start:0, count:0, fs:0}; }
  var bk = bookName(v);
  if(!QB[v]){
    return '<div class="empty">بنجهّز الكتاب…</div>';
  }
  var pool = QB[v];
  var idx = 0;
  for(var i = 0; i < pool.length; i++) if(pool[i].n === n){ idx = i; break; }
  var fs = RD.fs || S.fontSize;
  var paper = S.paper || 0;
  var start = Math.max(0, Math.min(idx, pool.length - 1));
  var end = Math.min(pool.length, start + 30);
  var html = '';
  var lastKey = '';
  for(var k = start; k < end; k++){
    var hd = pool[k];
    var key = hd.k + '|' + hd.b;
    if(key !== lastKey && (hd.k || hd.b)){
      html += '<div class="bookh"><span>' + esc(hd.k || bk) + '</span><span>' + esc(hd.b || '') + '</span></div>';
      lastKey = key;
    }
    html += '<div class="hitem"><div class="hnum">' + ar(hd.n) + '</div><div class="hbody">' +
      '<div class="h-rawi">' + esc(hd.sf || hd.s) + '</div>' +
      '<div class="h-matn" style="font-size:' + fs + 'px;line-height:' + (fs * 2.05) + 'px">' + esc(hd.m || hd.h) + '</div>' +
      '</div></div>';
  }
  RD.start = start; RD.count = end;
  return '<div class="rtools" style="display:flex;gap:6px;padding:6px 8px;background:var(--card);box-shadow:var(--sh1);flex-wrap:wrap">' +
    '<button class="navbtn" id="fs-plus" aria-label="أكبر">+</button>' +
    '<button class="navbtn" id="fs-minus" aria-label="أصغر">−</button>' +
    '<button class="navbtn" id="btn-colors" aria-label="الألوان">' + icon('palette', 20) + '</button>' +
    '<button class="navbtn" id="btn-index" aria-label="الفهرس">' + icon('list', 20) + '</button>' +
    '<button class="navbtn" id="btn-jump" aria-label="انتقل">' + icon('search', 20) + '</button>' +
    '<button class="navbtn" id="btn-rec" aria-label="تسجيل">' + icon('check', 20) + '</button>' +
    '<div style="flex:1"></div><div style="font-size:12px;color:var(--sub);align-self:center">الحديث ' + ar(pool[start].n) + ' · ' + ar(pool.length) + '</div>' +
    '</div>' +
    '<div id="reader-body">' + html + '</div>' +
    (end < pool.length ? '<button class="btn ghost" id="more" style="width:calc(100% - 24px);margin:10px 12px">المزيد · ' + ar(pool.length - end) + ' حديثًا</button>' : '');
}

/* ---------- الإعدادات (أساسية) ---------- */



/* ---------- قائمة حسب الحالة ---------- */
function listScreen(mode){
  var t = today();
  var titles = ['المحفوظ', 'يحتاج مراجعة', 'غير المحفوظ'];
  var out = [];
  BOOKS.forEach(function(bk){
    rowsOf(bk.v, S.unit, S.perPage).forEach(function(row){
      var stt = !row.rec ? 2 : (overdue(row.rec, t) ? 1 : 0);
      if(stt === mode) out.push({bk:bk, row:row});
    });
  });
  var unitWord = S.unit === 'page' ? 'صفحة' : 'حديث';
  var h = '<div class="v-head"><div class="t">' + titles[mode] + '</div><div class="s">' + ar(out.length) + ' ' + unitWord + '</div></div>';
  if(!out.length) return h + '<div class="empty" style="margin:12px">مفيش حاجة هنا لسه.</div>';
  var lastBook = '';
  out.forEach(function(x){
    if(x.bk.name !== lastBook){
      h += '<div class="v-book">' + esc(x.bk.name) + '</div>';
      lastBook = x.bk.name;
    }
    var info = '';
    if(x.row.rec){
      info = x.row.rec.i <= 0 ? 'المراجعة منتهية'
        : (overdue(x.row.rec, t) ? '⚠ مستحق ' : 'قادم ') + fmtDate(nextRev(x.row.rec));
    } else info = 'غير محفوظ';
    h += '<div class="v-row" data-open="' + x.bk.v + ':' + x.row.hadiths[0] + '">' +
      '<span class="v-dot">' + (mode === 0 ? '<i class="d18 mem"></i>' : mode === 1 ? '<i class="d18 rev"></i>' : '<i class="d18 unm"></i>') + '</span>' +
      '<div style="flex:1;min-width:0"><div class="v-pn">' + esc(x.row.label) + '</div>' +
      (x.row.sub ? '<div style="font-size:12px;color:var(--sub);margin-top:2px">' + esc(x.row.sub) + '</div>' : '') + '</div>' +
      '<div style="font-size:12px;color:' + (mode === 1 ? 'var(--miss)' : 'var(--sub)') + '">' + info + '</div></div>';
  });
  return h;
}


/* ---------- جدول المراجعة ---------- */
var SCH = {tab:0};
function arCount(n, one, two, few, many){
  if(n === 1) return one;
  if(n === 2) return two;
  if(n >= 3 && n <= 10) return ar(n) + ' ' + few;
  return ar(n) + ' ' + many;
}
function scheduleScreen(){
  var t = today();
  var tomorrow = dayStart(t + DAY), weekEnd = dayStart(t + 7 * DAY);
  var items = [];
  sources().forEach(function(src){
    rowsFor(src.kind, src.id, S.unit, S.perPage).forEach(function(row){
      if(!row.rec || row.rec.i <= 0) return;
      items.push({v:src.id, kind:src.kind, name:src.name, label:row.label, at:dayStart(nextRev(row.rec))});
    });
  });
  var rows = items.filter(function(it){
    if(SCH.tab === 0) return it.at <= t;
    if(SCH.tab === 1) return it.at === tomorrow;
    if(SCH.tab === 2) return it.at > tomorrow && it.at <= weekEnd;
    return true;
  }).sort(function(a, b){ return a.at - b.at || a.v - b.v; });

  var tabs = ['اليوم', 'بكرة', 'هذا الأسبوع', 'الكل'];
  var h = '<div class="a-tabs" style="justify-content:center">' + tabs.map(function(lb, i){
    return '<button class="t' + (SCH.tab === i ? ' on' : '') + '" data-tab="' + i + '">' + lb + '</button>';
  }).join('') + '</div>';

  if(!rows.length){
    return h + '<div class="empty" style="margin:16px;text-align:center">' +
      '<div style="font-size:40px;color:var(--miss)">✓</div>' +
      '<div style="font-size:16px;font-weight:700;color:var(--miss);margin-top:6px">لا توجد مراجعات مستحقة</div>' +
      '<div style="font-size:14px;margin-top:4px">سجّل حفظك أولًا من «تسجيل ومتابعة الحفظ»</div></div>';
  }

  var byDay = {};
  rows.forEach(function(it){ (byDay[it.at] = byDay[it.at] || []).push(it); });
  Object.keys(byDay).map(Number).sort(function(a, b){ return a - b; }).forEach(function(day){
    var late = day < t;
    h += '<div class="s-day">' + (late ? '⚠ ' : '') + fmtDate(day) + '</div>';
    var byBook = {};
    byDay[day].forEach(function(it){ (byBook[it.v] = byBook[it.v] || []).push(it); });
    Object.keys(byBook).forEach(function(v){
      var list = byBook[v];
      var word = S.unit === 'page'
        ? arCount(list.length, 'صفحة واحدة', 'صفحتان', 'صفحات', 'صفحة')
        : arCount(list.length, 'حديث واحد', 'حديثان', 'أحاديث', 'حديثًا');
      h += '<div class="s-card"><div style="flex:1;min-width:0">' +
        '<div class="t" style="font-weight:700">' + esc(list[0].name) + ' · ' + word + '</div>' +
        '<div style="font-size:12px;color:var(--sub);margin-top:2px">' + fmtDate(day) + '</div></div>' +
        '<button class="a-btn miss" data-rec="' + v + '">مراجعة</button></div>';
    });
  });
  return h;
}


/* ---------- من الراوي ---------- */
var QZ = null;
function rawiStats(){
  var out = {};
  BOOKS.forEach(function(bk){ out[bk.v] = {a:0, c:0}; });
  var q = S.quiz || {};
  Object.keys(q).forEach(function(k){
    var v = +k.split(':')[0];
    if(!out[v]) return;
    out[v].a++; if(q[k].c) out[v].c++;
  });
  return out;
}
function rawiScreen(){
  var st = rawiStats();
  var ra = S.rawi || {a:0,c:0,la:0,lc:0};
  var pct = ra.a ? Math.round(ra.c * 100 / ra.a) : 0;
  var h = '<div class="a-line" style="padding:12px">' +
    '<div style="display:flex;justify-content:space-between;align-items:baseline"><div style="font-size:15px;font-weight:700;color:var(--mem)">الإجمالي في الكتب الثلاثة</div>' +
    '<div style="font-size:13px;color:var(--sub)">' + (ra.a ? ar(pct) + ' %' : 'لم تُختبر بعد') + '</div></div>' +
    '<div class="bar" style="height:20px;border-radius:10px;background:var(--none);overflow:hidden;margin-top:8px;position:relative">' +
    '<i style="position:absolute;right:0;top:0;bottom:0;background:var(--mem);width:' + (ra.a ? Math.max(4, pct) : 0) + '%"></i></div>' +
    (ra.a ? '<div style="display:flex;justify-content:space-between;font-size:12px;color:var(--sub);margin-top:6px"><span>آخر جلسة: ' + ar(ra.lc) + ' من ' + ar(ra.la) + '</span><span>الإجمالي: ' + ar(ra.c) + ' من ' + ar(ra.a) + '</span></div>' : '') +
    '</div>';
  h += '<div class="a-cards" style="padding-top:10px">';
  BOOKS.forEach(function(bk){
    var s2 = st[bk.v] || {a:0,c:0};
    var p2 = s2.a ? Math.round(s2.c * 100 / s2.a) : 0;
    h += '<button class="a-big" data-quiz="' + bk.v + '" style="align-items:flex-start;flex-direction:column;gap:6px">' +
      '<div style="display:flex;align-items:center;gap:10px;width:100%">' +
      '<div class="ic" style="background:var(--mem12);color:var(--mem)">' + icon('people', 22) + '</div>' +
      '<div class="tx"><div class="tt" style="color:var(--mem)">' + esc(bk.name) + '</div>' +
      '<div class="ss">' + (s2.a ? ar(s2.c) + ' من ' + ar(s2.a) + ' صحيح · ' + ar(p2) + ' %' : 'لم تُختبر بعد · ' + ar(bk.n) + ' سؤالًا') + '</div></div>' +
      '<div class="ar">‹</div></div></button>';
  });
  h += '</div><div class="hint" style="margin:10px 14px">كل سؤال: طرف الحديث، واختيار من أربعة أسماء رواته من نفس الكتاب. عشرة أسئلة في الجلسة.</div>';
  return h;
}

function startQuiz(v, sectionIdx){
  var pool = (QB[v] || []).slice();
  if(sectionIdx >= 0 && sectionIdx !== null && sectionIdx !== undefined){
    var secs = SECS[String(v)] || [];
    var sec = secs[sectionIdx];
    if(sec) pool = pool.filter(function(hd){ return hd.k === sec.k && hd.b === sec.b; });
  }
  pool = pool.filter(function(hd){ return hd.s && hd.h; });
  if(!pool.length){ toast('مفيش أسئلة'); return; }
  for(var i = pool.length - 1; i > 0; i--){ var j = Math.floor(Math.random() * (i + 1)); var t = pool[i]; pool[i] = pool[j]; pool[j] = t; }
  var n = Math.min(10, pool.length);
  QZ = {v:v, label:bookName(v), pool:pool.slice(0, n), i:0, chosen:-1, correct:0, answered:0, done:false, opts:null};
  go('#/quiz');
}

function quizScreen(){
  if(!QZ) return '<div class="empty">لا يوجد اختبار مفتوح</div>';
  if(QZ.done){
    var pct = QZ.answered ? Math.round(QZ.correct * 100 / QZ.answered) : 0;
    return '<div style="padding:16px"><div class="a-line" style="padding:14px;text-align:center">' +
      '<div style="font-size:15px;font-weight:700;color:var(--text)">' + esc(QZ.label) + '</div>' +
      '<div style="font-size:34px;font-weight:800;color:var(--mem);margin:8px 0">' + ar(pct) + ' %</div>' +
      '<div style="font-size:15px;font-weight:700;color:var(--text)">أجبت ' + ar(QZ.correct) + ' من ' + ar(QZ.answered) + ' صحيحًا</div>' +
      '</div><button class="a-btn mem" id="qz-again" style="width:100%;height:46px;margin-top:14px;font-size:16px">أعد الاختبار</button>' +
      '<button class="a-btn ghost" id="qz-back" style="width:100%;height:46px;margin-top:8px;font-size:16px">رجوع</button></div>';
  }
  var h = QZ.pool[QZ.i];
  var opts = QZ.opts;
  if(!opts){
    var set = [h.s];
    (h.d || []).forEach(function(x){ if(x && set.indexOf(x) < 0 && set.length < 4) set.push(x); });
    while(set.length < 4 && set.length < (h.d || []).length + 1) set.push('');
    for(var i = set.length - 1; i > 0; i--){ var j = Math.floor(Math.random() * (i + 1)); var t = set[i]; set[i] = set[j]; set[j] = t; }
    opts = set.filter(Boolean);
    QZ.opts = opts;
  }
  var answered = QZ.chosen >= 0;
  var stem = h.h || '';
  var sep = stem.indexOf(': ');
  var hasPrefix = sep > 0 && sep < 90 && (stem.indexOf('في باب') === 0 || stem.indexOf('في كتاب') === 0);
  var body = hasPrefix ? stem.slice(sep + 2) : stem;
  var meta = bookName(QZ.v) + (h.k && h.k !== bookName(QZ.v) ? ' · ' + h.k : '') + (h.b ? ' · ' + h.b : '');
  var html = '<div style="padding:8px 10px 0"><div style="font-size:13px;color:var(--sub);padding:0 4px 6px">سؤال ' + ar(QZ.i + 1) + ' من ' + ar(QZ.pool.length) + '</div>' +
    '<div class="card" style="padding:12px">' +
    '<div style="font-size:12px;color:var(--sub)">' + esc(meta) + '</div>' +
    (hasPrefix ? '<div style="font-size:13px;font-weight:700;color:var(--mem);text-align:center;margin:6px 0">' + esc(stem.slice(0, sep)) + '</div>' : '') +
    '<div class="h-matn" style="text-align:center;padding:8px 2px;font-size:19px;line-height:40px">' + esc(body) + '</div>' +
    '<div style="font-size:15px;font-weight:700;color:#1565C0;text-align:center;margin-top:8px">مَن راوي هذا الحديث؟</div>' +
    '</div>';
  html += '<div style="margin-top:10px">' + opts.map(function(name, idx){
    var isCorrect = name === h.s;
    var mine = answered && QZ.chosen === idx;
    var cls = 'qopt';
    if(answered){ if(isCorrect) cls += ' ok'; else if(mine) cls += ' bad'; else cls += ' dim'; }
    return '<button class="' + cls + '" data-opt="' + idx + '" style="display:block;width:100%;margin-bottom:9px">' + esc(name) + '</button>';
  }).join('') + '</div>';
  if(answered){
    html += '<div style="margin:10px 2px 0;font-size:14px;font-weight:700;color:' + (opts[QZ.chosen] === h.s ? '#2f6b32' : '#a3341f') + '">' +
      (opts[QZ.chosen] === h.s ? 'إجابة صحيحة' : 'الصحيح: ' + esc(h.s)) + '</div>' +
      '<button class="a-btn mem" id="qz-next" style="width:100%;height:46px;margin-top:12px;font-size:16px">' +
      (QZ.i + 1 >= QZ.pool.length ? 'النتيجة' : 'السؤال التالي') + '</button>';
  }
  html += '</div>';
  return html;
}

function quizAnswer(idx){
  if(!QZ || QZ.chosen >= 0) return;
  var h = QZ.pool[QZ.i];
  var picked = QZ.opts[idx];
  var ok = picked === h.s;
  QZ.chosen = idx; QZ.answered++;
  if(ok) QZ.correct++;
  S.quiz = S.quiz || {};
  S.quiz[QZ.v + ':0:' + h.n] = {a:1, c:ok ? 1 : 0};
  S.rawi = S.rawi || {a:0,c:0,la:0,lc:0};
  S.rawi.a++; if(ok) S.rawi.c++;
  save();
  render();
}


/* ---------- مجلداتي ---------- */
function foldersScreen(){
  var fs = S.folders || [];
  var t = today();
  var h = '<div class="a-cards" style="padding-top:4px">' +
    '<button class="a-big" id="add-folder" style="justify-content:center;background:var(--mem);color:#fff">' +
    '<div class="tx" style="text-align:center"><div class="tt" style="color:#fff">إضافة مجلد</div></div></button>' +
    '<div class="hint" style="margin:2px 4px 10px">اسم من اختيارك وعدد صفحات. التتبع شغال عادي من غير أي ملف.</div>';
  if(!fs.length){
    h += '<div class="empty">مفيش مجلدات لسه. أضف مجلد باسم الكتاب اللي بتحفظه وعدد صفحاته.</div>';
  }
  fs.forEach(function(f){
    var rows = folderRows(f);
    var g = 0, r = 0, n = 0;
    rows.forEach(function(row){ if(!row.rec) n++; else if(overdue(row.rec, t)) r++; else g++; });
    var pct = rows.length ? Math.round(g * 100 / rows.length) : 0;
    h += '<button class="a-big" data-frec="' + f.id + '" style="align-items:flex-start;flex-direction:column;gap:6px">' +
      '<div style="display:flex;align-items:center;gap:10px;width:100%">' +
      '<div class="ic" style="background:var(--mem12);color:var(--mem)">' + icon('folder', 22) + '</div>' +
      '<div class="tx"><div class="tt">' + esc(f.name) + '</div><div class="ss">' + ar(f.pages) + ' صفحة</div></div>' +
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
function wireFolders(){
  var view = el('view');
  var add = el('add-folder');
  if(add) add.onclick = function(){
    openDlg('<div class="dlg-t">مجلد جديد</div><div class="dlg-sub">اسم المجلد وعدد صفحاته.</div>' +
      '<input class="sd-in" id="f-name" placeholder="اسم المجلد">' +
      '<input class="sd-in" id="f-pages" inputmode="numeric" placeholder="عدد الصفحات">' +
      '<div class="dlg-a"><button class="btn ghost" data-close>إلغاء</button><button class="btn green" id="f-ok">إضافة</button></div>');
    el('f-ok').onclick = function(){
      var nm = (el('f-name').value || '').trim();
      var pg = parseInt(String(el('f-pages').value).replace(/[٠-٩]/g, function(d){ return ARD.indexOf(d); }), 10);
      if(!nm){ toast('اكتب اسم المجلد'); return; }
      if(!pg || pg < 1 || pg > 3000){ toast('عدد الصفحات غير صحيح'); return; }
      S.folders = S.folders || [];
      var id = 1000 + (S.folders.length ? Math.max.apply(null, S.folders.map(function(f){ return f.id; })) - 999 : 0);
      S.folders.push({id:id, name:nm, pages:pg});
      save(); closeDlg(); render();
      toast('اتضاف المجلد');
    };
  };
  Array.prototype.forEach.call(view.querySelectorAll('[data-frec]'), function(b){
    b.onclick = function(){ go('#/frec/' + b.getAttribute('data-frec')); };
  });
}

/* ---------- الإعدادات: نفس شاشة التطبيق ---------- */
var VERSION = '1.4.66';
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
    '</div><div class="hint" style="text-align:right;margin:6px 18px 0">بعض الأجهزة تؤخّر التنبيهات لتوفير البطارية؛ الاستثناء يجعلها تصل في وقتها. اختياري.</div></div>';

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
  });
  on('hour', function(){
    var hours = [];
    for(var i = 0; i < 24; i++) hours.push([String(i), hourLabel(i)]);
    chooseDialog('وقت التنبيه', hours, String(gv('hour',8)), function(v){ sv('hour', +v); });
  });
  on('battery', function(){
    openDlg('<div class="dlg-t">تحسين البطارية</div><div class="dlg-sub">ده إعداد بتاع أندرويد. على الآيفون التنبيهات بتوصل من النظام من غير استثناء، فالصف ده مالوش معنى في المتصفح.</div>' +
      '<div class="dlg-a"><button class="btn ghost" data-close>تمام</button></div>');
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
    openDlg('<div class="dlg-t">سياسة الخصوصية</div><div class="dlg-sub">كل بياناتك (الحفظ والمراجعة والمجلدات) محفوظة على جهازك وحده. مفيش حساب ولا سيرفر ولا إرسال لأي بيانات.</div>' +
      '<div class="dlg-a"><button class="btn ghost" data-close>إغلاق</button></div>');
  });
}
function chooseDialog(title, pairs, current, cb){
  openDlg('<div class="dlg-t">' + esc(title) + '</div>' +
    pairs.map(function(pr){
      return '<div class="sd-r" data-choice="' + pr[0] + '"><div class="n">' + esc(pr[1]) + (String(pr[0]) === String(current) ? ' ✓' : '') + '</div></div>';
    }).join('') + '<div class="dlg-a"><button class="btn ghost" data-close>إغلاق</button></div>');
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
    var blob = new Blob([JSON.stringify({app:'rafiq', version:VERSION, at:Date.now(), state:S})], {type:'application/json'});
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'rafiq-backup-' + new Date().toISOString().slice(0,10) + '.json';
    a.click(); closeDlg(); toast('اتنزل ملف النسخة');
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
          save(); closeDlg(); render(); toast('اتستعادت النسخة');
        }catch(e){ toast('الملف مش نسخة صحيحة'); }
      };
      rd.readAsText(f);
    };
    inp.click();
  };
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

/* ---------- التوجيه ---------- */
function render(){
  var r = parseHash();
  closeDrawer();
  var view = el('view');
  if(r.name === 'home'){
    appbar('رفيق حفظ السُّنَّة');
    view.innerHTML = homeScreen();
  } else if(r.name === 'track'){
    appbar('تسجيل ومتابعة الحفظ', {back:function(){ go('#/'); }});
    view.innerHTML = trackScreen();
  } else if(r.name === 'books'){
    appbar('الكتب الثلاثة', {back:function(){ go('#/'); }});
    view.innerHTML = booksScreen();
  } else if(r.name === 'rec'){
    appbar(bookName(r.p.b), {back:function(){ go('#/books'); }});
    view.innerHTML = recordScreen('book', r.p.b);
    wireRecord(r.p.b);
  } else if(r.name === 'frec'){
    appbar(sourceName('folder', r.p.b), {back:function(){ go('#/folders'); }});
    view.innerHTML = recordScreen('folder', r.p.b);
    wireRecord(r.p.b);
  } else if(r.name === 'folders'){
    appbar('مجلداتي', {back:function(){ go('#/'); }});
    view.innerHTML = foldersScreen();
    wireFolders();
  } else if(r.name === 'read'){
    appbar(bookName(r.p.b), {back:function(){ go('#/rec/' + r.p.b); }});
    view.innerHTML = readScreen(r.p.b, r.p.n);
    if(!QB[r.p.b]){
      loadBook(r.p.b).then(function(){ render(); }).catch(function(){ toast('الكتاب مش محمّل'); });
    } else wireRead(r.p.b, r.p.n);
  } else if(r.name === 'schedule'){
    appbar('جدول المراجعة', {back:function(){ go('#/'); }});
    view.innerHTML = scheduleScreen();
    Array.prototype.forEach.call(view.querySelectorAll('[data-tab]'), function(b){
      b.onclick = function(){ SCH.tab = +b.getAttribute('data-tab'); render(); };
    });
  } else if(r.name === 'rawi'){
    appbar('من الراوي', {back:function(){ go('#/'); }});
    view.innerHTML = rawiScreen();
    Array.prototype.forEach.call(view.querySelectorAll('[data-quiz]'), function(b){
      b.onclick = function(){
        var v = +b.getAttribute('data-quiz');
        if(!QB[v]){ loadBook(v).then(function(){ startQuiz(v, -1); }).catch(function(){ toast('الكتاب مش محمّل'); }); return; }
        startQuiz(v, -1);
      };
    });
  } else if(r.name === 'quiz'){
    appbar(QZ ? ('من الراوي · ' + QZ.label) : 'من الراوي', {back:function(){ QZ = null; go('#/rawi'); }});
    view.innerHTML = quizScreen();
    Array.prototype.forEach.call(view.querySelectorAll('[data-opt]'), function(b){
      b.onclick = function(){ quizAnswer(+b.getAttribute('data-opt')); };
    });
    var nx = el('qz-next');
    if(nx) nx.onclick = function(){
      if(QZ.i + 1 >= QZ.pool.length){ QZ.done = true; }
      else { QZ.i++; QZ.chosen = -1; QZ.opts = null; }
      S.rawi.la = QZ.answered; S.rawi.lc = QZ.correct; save();
      render();
    };
    var ag = el('qz-again');
    if(ag) ag.onclick = function(){ startQuiz(QZ.v, -1); };
    var bk = el('qz-back');
    if(bk) bk.onclick = function(){ QZ = null; go('#/rawi'); };
  } else if(r.name === 'readpick'){
    appbar('القراءة والحفظ', {back:function(){ go('#/'); }});
    view.innerHTML = readPickScreen();
    Array.prototype.forEach.call(view.querySelectorAll('[data-read]'), function(b){
      b.onclick = function(){ go('#/read/' + b.getAttribute('data-read') + '/1'); };
    });
  } else if(r.name === 'estimator'){
    appbar('تقدير تاريخ الختم', {back:function(){ go('#/'); }});
    view.innerHTML = '<div class="empty" style="margin:16px">تقدير تاريخ الختم جاي في المرحلة الجاية.</div>';
  } else if(r.name === 'share'){
    appbar('مشاركة التطبيق', {back:function(){ go('#/'); }});
    shareApp();
    view.innerHTML = '<div class="empty" style="margin:16px">اختار طريقة المشاركة من نافذة المشاركة.</div>';
  } else if(r.name === 'list'){
    var mode = +r.p.b || 0;
    var titles = ['المحفوظ', 'يحتاج مراجعة', 'غير المحفوظ'];
    appbar(titles[mode], {back:function(){ go('#/'); }});
    view.innerHTML = listScreen(mode);
    Array.prototype.forEach.call(view.querySelectorAll('[data-open]'), function(b){
      b.onclick = function(){ var p = b.getAttribute('data-open').split(':'); go('#/read/' + p[0] + '/' + p[1]); };
    });
  } else if(r.name === 'settings'){
    appbar('إعدادات', {back:function(){ go('#/'); }, icon:'settings', iconTint:'#6D4C41'});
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
  var fp = el('fs-plus'), fm = el('fs-minus');
  if(fp) fp.onclick = function(){ RD.fs = Math.min(40, (RD.fs || S.fontSize) + 1); S.fontSize = RD.fs; save(); render(); };
  if(fm) fm.onclick = function(){ RD.fs = Math.max(15, (RD.fs || S.fontSize) - 1); S.fontSize = RD.fs; save(); render(); };
  var bc = el('btn-colors');
  if(bc) bc.onclick = function(){ colorsDialog(); };
  var bi = el('btn-index');
  if(bi) bi.onclick = function(){ indexDialog(v, n); };
  var bj = el('btn-jump');
  if(bj) bj.onclick = function(){ jumpDialog(v, n); };
  var br = el('btn-rec');
  if(br) br.onclick = function(){ go('#/rec/' + v); };
  var more = el('more');
  if(more) more.onclick = function(){
    var pool = QB[v] || [];
    var end = Math.min(pool.length, RD.count + 40);
    var html = '';
    var lastKey = '';
    for(var k = RD.count; k < end; k++){
      var hd = pool[k];
      var key = hd.k + '|' + hd.b;
      if(key !== lastKey && (hd.k || hd.b)){
        html += '<div class="bookh"><span>' + esc(hd.k) + '</span><span>' + esc(hd.b) + '</span></div>';
        lastKey = key;
      }
      var fs = RD.fs || S.fontSize;
      html += '<div class="hitem"><div class="hnum">' + ar(hd.n) + '</div><div class="hbody">' +
        '<div class="h-rawi">' + esc(hd.sf || hd.s) + '</div>' +
        '<div class="h-matn" style="font-size:' + fs + 'px;line-height:' + (fs * 2.05) + 'px">' + esc(hd.m || hd.h) + '</div></div></div>';
    }
    RD.count = end;
    var body = el('reader-body');
    if(body) body.insertAdjacentHTML('beforeend', html);
    if(end >= pool.length){ more.remove(); }
    else { more.textContent = 'المزيد · ' + ar(pool.length - end) + ' حديثًا'; }
  };
  S.last[String(v)] = n; save();
}



/* ---------- النوافذ ---------- */
function intervalDialog(cb){
  var opts = [1, 2, 3, 5, 7, 10, 14, 21, 30, 45, 60, 90, 0];
  openDlg('<div class="dlg-t">مدة المراجعة</div><div class="dlg-sub">بعد التسجيل، المراجعة القادمة بعد كام يوم؟</div>' +
    '<div class="sd-res" style="max-height:300px">' + opts.map(function(d){
      return '<div class="sd-r" data-d="' + d + '"><div class="n">' + ivLabel(d) + '</div></div>';
    }).join('') + '</div><div class="dlg-a"><button class="btn ghost" data-close>إلغاء</button></div>');
  Array.prototype.forEach.call(el('dlg').querySelectorAll('[data-d]'), function(b){
    b.onclick = function(){ closeDlg(); cb(+b.getAttribute('data-d')); };
  });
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
  var secs = SECS[String(v)] || [];
  var rows = secs.map(function(s){
    return '<div class="sd-r" data-n="' + s.first + '"><div class="n">' + esc(s.b || s.k || bookName(v)) + '</div>' +
      '<div class="m">' + (s.k && s.k !== s.b ? esc(s.k) + ' · ' : '') + 'الحديث ' + ar(s.first) + ' · ' + ar(s.count) + ' حديثًا</div></div>';
  }).join('');
  openDlg('<div class="dlg-t">الفهرس</div><div class="sd-res" style="max-height:60vh">' + (rows || '<div class="sd-none">مفيش فهرس</div>') + '</div>' +
    '<div class="dlg-a"><button class="btn ghost" data-close>إغلاق</button></div>');
  Array.prototype.forEach.call(el('dlg').querySelectorAll('[data-n]'), function(b){
    b.onclick = function(){ closeDlg(); go('#/read/' + v + '/' + b.getAttribute('data-n')); };
  });
}

function jumpDialog(v, n){
  openDlg('<div class="dlg-t">انتقل إلى حديث</div><div class="dlg-sub">اكتب رقم الحديث</div>' +
    '<input class="sd-in" id="jump-in" inputmode="numeric" value="">' +
    '<div class="dlg-a"><button class="btn ghost" data-close>إلغاء</button><button class="btn green" id="jump-ok">انتقل</button></div>');
  el('jump-ok').onclick = function(){
    var x = parseInt(el('jump-in').value.replace(/[٠-٩]/g, function(d){ return ARD.indexOf(d); }), 10);
    if(!x || x < 1) { toast('رقم غير صحيح'); return; }
    closeDlg(); go('#/read/' + v + '/' + x);
  };
}

function sectionDialog(v){
  var secs = SECS[String(v)] || [];
  var html = '<div class="dlg-t">نطاق التسجيل</div><div class="sd-res" style="max-height:60vh">' +
    '<div class="sd-r" data-s="-1"><div class="n">الكتاب كله</div><div class="m">' + ar(NS[String(v)].length) + ' حديثًا</div></div>' +
    secs.map(function(s, i){
      return '<div class="sd-r" data-s="' + i + '"><div class="n">' + esc(s.b || s.k) + '</div>' +
        '<div class="m">' + (s.k && s.k !== s.b ? esc(s.k) + ' · ' : '') + ar(s.count) + ' حديثًا</div></div>';
    }).join('') + '</div><div class="dlg-a"><button class="btn ghost" data-close>إلغاء</button></div>';
  openDlg(html);
  Array.prototype.forEach.call(el('dlg').querySelectorAll('[data-s]'), function(b){
    b.onclick = function(){
      REC.sec = +b.getAttribute('data-s'); REC.sel = {};
      closeDlg(); render();
    };
  });
}

/* ---------- التشغيل ---------- */
function boot(){
  document.addEventListener('click', function(e){
    if(e.target.closest && e.target.closest('[data-close]')) closeDlg();
    if(e.target.closest && e.target.closest('[data-close-drawer]')) closeDrawer();
  });
  window.addEventListener('hashchange', render);
  if(!location.hash) location.hash = '#/';
  render();
}

window.R = {
  boot: boot,
  render: render,
  onUpdate: function(){
    toast('فيه نسخة جديدة — اقفل التطبيق وافتحه تاني');
  }
};
})();
