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
  return ar(d) + ' يومًا';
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
  chart:'M4 20h16v2H4zM7 10h3v8H7zM12 4h3v14h-3zM17 13h3v5h-3z'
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
  h.innerHTML = left + '<h1 id="title">' + esc(title) + '</h1>' +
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
    ['home', 'الرئيسية', 'home', 1],
    ['track', 'تسجيل ومتابعة الحفظ', 'check', 1],
    ['books', 'الكتب الثلاثة', 'book', 1],
    ['schedule', 'جدول المراجعة', 'clock', 0],
    ['rawi', 'من الراوي', 'people', 0],
    ['estimator', 'تقدير الختم', 'chart', 0],
    ['settings', 'الإعدادات', 'settings', 1]
  ];
  d.innerHTML = '<div class="dr-head">رفيق حفظ السُّنَّة</div>' + items.map(function(it){
    return '<button class="dr-i" ' + (it[3] ? 'data-go="#/' + it[0] + '"' : 'disabled style="opacity:.45"') + '>' +
      icon(it[2], 22) + '<span>' + it[1] + '</span>' +
      (it[3] ? '' : '<span style="margin-inline-start:auto;font-size:11px;color:var(--sub)">قريبًا</span>') + '</button>';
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
  BOOKS.forEach(function(bk){
    var rows = rowsOf(bk.v, S.unit, S.perPage);
    rows.forEach(function(row){
      var rec = row.rec;
      if(!rec) { gr++; return; }
      if(overdue(rec, t)) { r++; dues.push({v:bk.v, name:bk.name, sub:row.label, at:nextRev(rec), row:row}); }
      else g++;
      var a = Math.max(rec.m || 0, rec.r || 0);
      if(a > lastAct){ lastAct = a; lastTarget = {v:bk.v, n:row.hadiths[0]}; }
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
        '<button class="a-btn miss" data-review="' + list[0].v + ':' + list[0].row.hadiths[0] + '">مراجعة</button></div>';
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
var REC = {v:0, sel:{}, sec:-1, iv:null, rows:[]};
function recordScreen(v){
  if(REC.v !== v){ REC = {v:v, sel:{}, sec:-1, iv:null, rows:[]}; }
  var bk = bookName(v);
  var all = rowsOf(v, S.unit, S.perPage);
  var secs = SECS[String(v)] || [];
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
    '<div class="t">' + (S.unit === 'page' ? 'التسجيل بالصفحة · ' + ar(per) + ' أحاديث في الصفحة' : 'التسجيل بالحديث') + '</div>' +
    '<div class="s">' + ar(rows.length) + (S.unit === 'page' ? ' صفحة' : ' حديثًا') + '</div>' +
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
function settingsScreen(){
  var units = [['hadith', 'بالحديث'], ['page', 'بصفحة التطبيق']];
  return '<div class="asec"><div class="asec-t">وحدة الحفظ</div><div class="asec-body">' +
    units.map(function(u){
      return '<div class="arow" data-unit="' + u[0] + '"><div class="l">' + u[1] + '</div><div class="v">' + (S.unit === u[0] ? '✓' : '') + '</div></div>';
    }).join('') +
    '<div class="arow"><div class="l">عدد الأحاديث في صفحة التطبيق</div><div class="v">' + ar(S.perPage) + '</div></div>' +
    '</div></div>' +
    '<div class="asec"><div class="asec-t">اسمك</div><div class="asec-body">' +
    '<div class="arow" id="set-name"><div class="l">يظهر في التحية على الرئيسية</div><div class="v">' + (S.userName ? esc(S.userName) : 'غير محدد') + '</div></div>' +
    '</div></div>' +
    '<div class="asec"><div class="asec-t">مدة المراجعة الافتراضية</div><div class="asec-body">' +
    '<div class="arow" id="set-iv"><div class="l">تستخدم لما تسجّل من غير ما تختار</div><div class="v">' + ivLabel(S.interval) + '</div></div>' +
    '</div></div>';
}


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
  BOOKS.forEach(function(bk){
    rowsOf(bk.v, S.unit, S.perPage).forEach(function(row){
      if(!row.rec || row.rec.i <= 0) return;
      items.push({v:bk.v, name:bk.name, label:row.label, at:dayStart(nextRev(row.rec))});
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
    view.innerHTML = recordScreen(r.p.b);
    wireRecord(r.p.b);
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
  } else if(r.name === 'list'){
    var mode = +r.p.b || 0;
    var titles = ['المحفوظ', 'يحتاج مراجعة', 'غير المحفوظ'];
    appbar(titles[mode], {back:function(){ go('#/'); }});
    view.innerHTML = listScreen(mode);
    Array.prototype.forEach.call(view.querySelectorAll('[data-open]'), function(b){
      b.onclick = function(){ var p = b.getAttribute('data-open').split(':'); go('#/read/' + p[0] + '/' + p[1]); };
    });
  } else if(r.name === 'settings'){
    appbar('الإعدادات', {back:function(){ go('#/'); }});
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
      go('#/read/' + p[0] + '/' + p[1]);
    };
  });
  Array.prototype.forEach.call(view.querySelectorAll('[data-list]'), function(b){
    b.onclick = function(){ go('#/list/' + b.getAttribute('data-list')); };
  });
  var lb = view.querySelector('[data-last]');
  if(lb) lb.onclick = function(){
    var st = homeStats();
    if(st.lastTarget) go('#/read/' + st.lastTarget.v + '/' + st.lastTarget.n);
  };
}

function wireRecord(v){
  var view = el('view');
  Array.prototype.forEach.call(view.querySelectorAll('[data-row]'), function(rowEl){
    var idx = +rowEl.getAttribute('data-row');
    rowEl.onclick = function(){
      if(REC.sel[idx]) delete REC.sel[idx]; else REC.sel[idx] = 1;
      view.innerHTML = recordScreen(v);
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

function wireSettings(){
  var view = el('view');
  Array.prototype.forEach.call(view.querySelectorAll('[data-unit]'), function(b){
    b.onclick = function(){ S.unit = b.getAttribute('data-unit'); save(); render(); toast('اتغيرت وحدة الحفظ'); };
  });
  var sn = el('set-name');
  if(sn) sn.onclick = function(){
    openDlg('<div class="dlg-t">اسمك</div><div class="dlg-sub">يظهر في التحية على الرئيسية. سيبه فاضي لو مش عايزه.</div>' +
      '<input class="sd-in" id="name-in" value="' + esc(S.userName) + '">' +
      '<div class="dlg-a"><button class="btn ghost" data-close>إلغاء</button><button class="btn green" id="name-ok">حفظ</button></div>');
    el('name-ok').onclick = function(){ S.userName = el('name-in').value.trim(); save(); closeDlg(); render(); };
  };
  var si = el('set-iv');
  if(si) si.onclick = function(){ intervalDialog(function(d){ S.interval = d; save(); render(); }); };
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
