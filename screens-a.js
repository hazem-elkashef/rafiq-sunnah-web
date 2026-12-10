/* شاشات: الرئيسية، الأربع خيارات، الشبكة، المجلد، جدول المراجعة، تاريخ الختم */
(function(){
const R = window.R;
const {ar, esc, fmtDate, todayISO, addDays, statusOf, rec, key, stats, dueItems} = R;
const VOLS = R.VOLS;

/* ---------------- home ---------------- */
const I = R.icon;
R.register(/^\/$/, ()=>{
  const st = stats();
  const t = todayISO();
  const due = R.dueList();
  const overdue = due.filter(d=>d.date<t).length;
  const nx = R.nextPlan();
  const last = R.lastMemDate();
  const q = R.S.quiz;
  const qpct = q.lastTotal ? Math.min(100, Math.round((q.last||0)/q.lastTotal*100)) : 0;

  const segsIn = [['mem',st.mem],['miss',st.rev],['none',st.unm]].filter(x=>x[1]>0 && st.total);
  let off = 0;
  const segs = segsIn.map(([cls,n],i)=>{
    const f = n/st.total;
    const len = f*100 - (i<segsIn.length-1 ? 0.1667 : 0);
    const out = `<circle class="${cls}" cx="50" cy="50" r="41.9" pathLength="100" stroke-dasharray="${Math.max(0.2,len).toFixed(3)} 100" stroke-dashoffset="${(-off).toFixed(3)}" style="stroke:var(--${cls})"></circle>`;
    off += f*100;
    return out;
  }).join('');

  const dueLines = due.slice(0,3).map(d=>`<div class="l">⚠ المجلد ${ar(d.v)} · صفحة ${ar(d.p)} · ${fmtDate(d.date)}</div>`).join('');
  const dueHead = due.length
    ? `مراجعات اليوم: ${ar(due.length)}${overdue? ' (منها '+ar(overdue)+' متأخرة)' : ''}`
    : 'مراجعات اليوم: لا يوجد';

  const nxBody = nx
    ? `<div class="body"><button class="a-btn miss" data-go="#/review">مراجعة</button><div class="l">${nx.groups.slice(0,2).map(g=>`الجزء ${ar(g.v)} : الصفحات ${g.pages.slice(0,6) .map(ar).join('، ')}`).join('<br>')}</div></div>`
    : '';

  return {
    title:'رفيق حفظ السُّنَّة',
    html:`
      <button class="a-cta" data-go="#/actions">
        <div class="t">تسجيل حفظ أو مراجعة</div>
        <div class="s">سجّل ما حفظته أو راجعته، أو تصفّح المجلدات والروابط</div>
        <span class="a">←</span>
      </button>

      <div data-offline-slot>${R.offBadge()}</div>

      <div class="a-stats">
        <div class="lgd">
          <div class="lg"><span class="sq" style="background:var(--mem)"></span><div><div class="lgl">محفوظ</div><div class="lgv">${ar(st.mem)} صفحة</div></div></div>
          <div class="lg"><span class="sq" style="background:var(--miss)"></span><div><div class="lgl">يحتاج مراجعة</div><div class="lgv">${ar(st.rev)} صفحة</div></div></div>
          <div class="lg last"><span class="sq" style="background:var(--none)"></span><div><div class="lgl">غير محفوظ</div><div class="lgv">${ar(st.unm)} صفحة</div></div></div>
        </div>
        <div class="a-donut">
          <svg viewBox="0 0 100 100">${segs}</svg>
          <div class="mid"><div class="pct">${ar(st.pct)} %</div><div class="cnt">${ar(st.mem+st.rev)} / ${ar(st.total)}</div></div>
        </div>
      </div>

      <button class="a-narr" data-go="#/narrator">
        <div class="row"><span class="t">من الراوي</span><span class="s">اختبر حفظك للرواة</span></div>
        <div class="bar"><i style="width:${qpct}%"></i>${qpct?`<b>${ar(qpct)} %</b>`:''}</div>
        <div class="foot">${q.answered ? `آخر جلسة: ${ar(q.last||0)} من ${ar(q.lastTotal||0)}` : 'لسه ما اختبرتش'}</div>
      </button>

      ${last
        ? `<div class="a-line ok">${I('check_circle',20,'','var(--mem)')}<span class="tx">آخر حفظ: ${fmtDate(last)}</span></div>`
        : `<div class="a-line ok">${I('check_circle',20,'','var(--mem)')}<span class="tx">لم يتم التسجيل بعد</span></div>`}

      <div class="a-line due" ${due.length?'data-go="#/review" style="cursor:pointer"':''}>
        <div class="h">${dueHead}</div>${dueLines}
      </div>

      <div class="a-line next">
        <div class="h">المراجعة القادمة: ${nx? fmtDate(nx.date) : 'لا توجد مراجعات مجدولة'}</div>${nxBody}
      </div>
    `,
    mount(){ R.offRefresh(); }
  };
});

/* ---------------- four actions ---------------- */
R.register(/^\/actions$/, ()=>({
  title:'تسجيل حفظ أو مراجعة',
  back:'#/',
  html:`<div class="a-cards">${[
    ['check','تسجيل مراجعة أو حفظ','اختَر المجلد اللي حفظت أو راجعت فيه','var(--mem)','#/grid'],
    ['library_books','تصفح المجلدات','افتح المجلد واقرأ صفحاته','#00695C','#/browse'],
    ['person','من الراوي','اختبر حفظك لأسماء رواة الأحاديث','#6A1B9A','#/narrator'],
    ['send','روابط مهمة (الصوتيات والشروح)','صوتيات الجمع بين الصحيحين وروابط أخرى','#229ED9','#/links']
  ].map(([ic,tt,ss,col,go])=>`
    <button class="a-big" data-go="${go}">
      <span class="ic" style="background:${col.indexOf('var(')===0?'var(--mem16)':col+'1F'};color:${col}">${R.icon(ic,22)}</span>
      <span class="tx"><span class="tt">${tt}</span><span class="ss">${ss}</span></span>
      <span class="ar">←</span>
    </button>`).join('')}</div>`
}));
/* ---------------- volumes grid ---------------- */
/* ---------------- search dialog (screen 17) ---------------- */
let gridSlot = null;
function stripAr(s){
  return (s||'').replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g,'')
    .replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/\s+/g,' ').trim();
}
function openSearch(){
  if(!gridSlot || !gridSlot.isConnected) return;
  gridSlot.innerHTML = `<div class="dlg-bg" data-close>
    <div class="dlg sd">
      <div class="dlg-t">بحث عن كتاب</div>
      <input class="sd-in" id="sd-in" placeholder="اسم الكتاب" autocomplete="off" spellcheck="false" inputmode="search">
      <div class="sd-res" id="sd-res"></div>
      <div class="dlg-a"><button class="tbtn" data-close>إغلاق</button></div>
    </div></div>`;
  const inp = gridSlot.querySelector('#sd-in');
  const res = gridSlot.querySelector('#sd-res');
  const BOOKS = window.RAFIQ_BOOKS || {};
  const all = [];
  Object.keys(BOOKS).forEach(v=>{ (BOOKS[v]||[]).forEach(b=>all.push({v:+v, n:b.n, p:b.p, s:stripAr(b.n)})); });
  function paint(){
    const q = stripAr(inp.value);
    if(!q){ res.innerHTML=''; return; }
    const hits = all.filter(b=>b.s.indexOf(q)>=0).slice(0,30);
    res.innerHTML = hits.length
      ? hits.map(h=>`<div class="sd-r" data-v="${h.v}" data-p="${h.p}"><div class="n">${esc(h.n)}</div><div class="m">المجلد ${ar(h.v)} · ص ${ar(h.p)}</div></div>`).join('')
      : `<div class="sd-none">مفيش كتاب بالاسم ده</div>`;
  }
  inp.addEventListener('input', paint);
  setTimeout(()=>inp.focus(),60);
  gridSlot.onclick = (e)=>{
    const r = e.target.closest('.sd-r');
    if(!r){ if(e.target.closest('[data-close]')) gridSlot.innerHTML=''; return; }
    const v = r.getAttribute('data-v'), pg = r.getAttribute('data-p');
    gridSlot.innerHTML='';
    R.go('#/volume/'+v);
    let tries = 0;
    (function seek(){
      const row = document.querySelector('.v-row[data-k="'+v+':'+pg+'"]');
      if(row){ row.scrollIntoView({block:'center'}); return; }
      if(++tries < 25) setTimeout(seek, 150);
    })();
  };
}

R.register(/^\/grid$/, ()=>{
  const tiles = VOLS.map(v=>{
    let mem=0, miss=0;
    for(let p=1;p<=v.pages;p++){ const s=statusOf(v.num,p); if(s==='mem') mem++; else if(s==='rev') miss++; }
    let mb = Math.round(miss/v.pages*14), nb = Math.round(mem/v.pages*14);
    if(miss>0 && mb===0) mb=1;
    if(mem>0 && nb===0) nb=1;
    if(mb+nb>14) nb = 14-mb;
    const rest = 14-mb-nb;
    const bars = '<i style="background:var(--miss)"></i>'.repeat(mb) + '<i style="background:var(--mem)"></i>'.repeat(nb) + '<i style="background:var(--none)"></i>'.repeat(Math.max(0,rest));
    return `<button class="a-tile" data-go="#/volume/${v.num}" aria-label="المجلد ${ar(v.num)}">
      <span class="bars">${bars}</span><span class="num">${ar(v.num)}</span></button>`;
  }).join('');
  return {title:'تسجيل الحفظ أو المراجعة', back:'#/actions', search:()=>openSearch(),
    html:`<div class="a-gridwrap"><div class="a-grid">${tiles}</div></div><div id="dlg-slot"></div>`,
    mount:(root)=>{ gridSlot = root.querySelector('#dlg-slot'); }};
});
let sel = new Set();
let lastVol = null;
R.register(/^\/volume\/(\d+)$/, async (n)=>{
  const v = VOLS[+n-1];
  if(!v) return {title:'مجلد غير موجود', html:'<div class="empty">المجلد غير موجود</div>'};
  if(lastVol !== v.num){ sel = new Set(); lastVol = v.num; }
  const ev = await R.ensureVolume(v.num);
  const kitabs = (ev && ev.kitabs) || [];
  if(!kitabs.length){
    return {title:`المجلد ${ar(v.num)}`, back:'#/grid',
      html:`<div class="empty">نص المجلد ده لسه بيتحمّل أو مش متاح.<br><br><button class="btn green" data-go="#/volume/${v.num}" style="margin-top:8px">إعادة المحاولة</button></div>`};
  }
  const t = todayISO();
  const books = kitabs.map(k=>{
    const rows=[];
    for(let p=k.start_page;p<=k.end_page;p++){
      const r = rec(v.num,p);
      const cls = statusOf(v.num,p);
      const overdue = !!(r && r.r && r.r<=t);
      const chips = r ? `${r.r?`<span class="v-chip r">مستحق مراجعة: ${fmtDate(r.r)}</span>`:''}${r.m?`<span class="v-chip g">تسجيل: ${fmtDate(r.m)}</span>`:''}` : '';
      rows.push(`<div class="v-row" data-k="${key(v.num,p)}">
        <span class="v-dot"><i class="d18 ${cls}"></i></span>
        <span class="v-pn">${overdue?'⚠ ':''}صفحة ${ar(p)}</span>
        <span class="v-chips">${chips}</span></div>`);
    }
    return `<div class="v-book">${esc(k.name)}  (${ar(k.start_page)} - ${ar(k.end_page)})</div>${rows.join('')}`;
  }).join('');
  const regDate = R.lastMemDate();

  return {
    title:`المجلد ${ar(v.num)}`,
    back:'#/grid',
    html:`
      <div class="v-head">
        <div class="t">${esc(v.title)}</div>
        <div class="s">${esc(v.sub)} · ${ar(v.pages)} صفحة · ${ar(v.kitab_count)} كتابًا</div>
        <div class="sel" id="selcount"></div>
        <span class="more">${R.icon('more_vert',24)}</span>
      </div>
      <div class="v-list" id="vlist">${books}</div>
      <div class="v-bar">
        <div class="top">
          <div><span class="per">دورية المراجعة: </span><span class="chip">أسبوع ${R.icon('arrow_drop_down',20)}</span></div>
          <div class="reg">تاريخ التسجيل:<br>${regDate? fmtDate(regDate) : '—'}</div>
        </div>
        <div class="btns">
          <button class="mem" data-act="mem">حفظ</button>
          <button class="rev" data-act="rev">مراجعة</button>
          <button class="rm" data-act="rm">إزالة</button>
        </div>
      </div>`,
    mount(view){
      const list = view.querySelector('#vlist');
      const cnt = view.querySelector('#selcount');
      const paint = ()=>{
        list.querySelectorAll('.v-row').forEach(row=>{
          const k = row.getAttribute('data-k');
          const on = sel.has(k);
          row.classList.toggle('sel', on);
          const dot = row.querySelector('.v-dot');
          if(on){ dot.innerHTML = `<i class="ds">${R.icon('check',15)}</i>`; }
          else {
            const p = +k.split(':')[1];
            const cls = statusOf(v.num, p);
            dot.innerHTML = `<i class="d18 ${cls}"></i>`;
          }
        });
        cnt.textContent = sel.size ? `محدَّد: ${ar(sel.size)} صفحة` : '';
      };
      list.addEventListener('click', e=>{
        const row = e.target.closest('.v-row'); if(!row) return;
        const k = row.getAttribute('data-k');
        if(sel.has(k)) sel.delete(k); else sel.add(k);
        paint();
      });
      view.querySelector('.v-bar').addEventListener('click', e=>{
        const b = e.target.closest('[data-act]'); if(!b) return;
        if(!sel.size){ R.toast('اختَر صفحة أو أكتر الأول'); return; }
        const keys = [...sel];
        const act = b.getAttribute('data-act');
        if(act==='mem') R.markMem(keys);
        else if(act==='rev') R.markRev(keys);
        else { keys.forEach(k=>{ delete R.S.pages[k]; }); R.save(); }
        R.toast(act==='mem'?'اتسجل حفظ':act==='rev'?'اتسجلت مراجعة':'اتشالت العلامات');
        sel = new Set();
        R.render();
      });
      paint();
    }
  };
});

/* ---------------- review schedule ---------------- */
R.register(/^\/review$/, ()=>{
  const t = todayISO();
  const tomorrow = addDays(t,1), week = addDays(t,7);
  const all = [];
  VOLS.forEach(v=>{ for(let p=1;p<=v.pages;p++){ const r=rec(v.num,p); if(r && r.m && r.r) all.push({v:v.num,p:p,date:r.r}); } });
  all.sort((a,b)=> a.date<b.date?-1:(a.date>b.date?1:(a.v-b.v||a.p-b.p)));
  const tabs = [{k:'today',l:'اليوم'},{k:'tomorrow',l:'بكرة'},{k:'week',l:'هذا الأسبوع'},{k:'all',l:'الكل'}];
  const pick = k => k==='today'? all.filter(d=>d.date<=t)
    : k==='tomorrow'? all.filter(d=>d.date===tomorrow)
    : k==='week'? all.filter(d=>d.date>tomorrow && d.date<=week) : all;

  const render1 = (k)=>{
    const items = pick(k);
    if(!items.length) return `<div class="empty">مفيش صفحات مستحقة في الفترة دي.<br>ربنا يوفقك 🤍</div>`;
    const byDate = {};
    items.forEach(d=>{ (byDate[d.date] = byDate[d.date] || []).push(d); });
    return Object.keys(byDate).sort().map(date=>{
      const list = byDate[date];
      const byVol = {};
      list.forEach(d=>{ (byVol[d.v] = byVol[d.v] || []).push(d.p); });
      const cards = Object.keys(byVol).map(vn=>`
        <div class="s-card">
          <div class="t">الجزء ${ar(vn)} : الصفحات ${byVol[vn].map(ar).join('، ')}</div>
          <button class="a-btn miss" data-due="${vn}|${byVol[vn].join(',')}">مراجعة</button>
        </div>`).join('');
      return `<div class="s-day">${date<t?'⚠ ':''}${fmtDate(date)}</div>${cards}`;
    }).join('');
  };

  return {
    title:'جدول المراجعة',
    back:'#/',
    html:`<div class="a-tabs">${tabs.map((x,i)=>`<button class="t ${i===0?'on':''}" data-tab="${x.k}">${x.l}</button>`).join('')}</div>
      <div id="rlist">${render1('today')}</div>`,
    mount(view){
      view.addEventListener('click', e=>{
        const tab = e.target.closest('[data-tab]');
        if(tab){
          view.querySelectorAll('.t').forEach(x=>x.classList.toggle('on', x===tab));
          view.querySelector('#rlist').innerHTML = render1(tab.getAttribute('data-tab'));
          return;
        }
        const b = e.target.closest('[data-due]');
        if(b){
          const [v, ps] = b.getAttribute('data-due').split('|');
          const keys = ps.split(',').map(p=>key(v,p));
          R.markRev(keys);
          R.toast(`اتسجلت مراجعة ${ar(keys.length)} صفحة`);
          R.render();
        }
      });
    }
  };
});

/* ---------------- khatm estimate ---------------- */
R.register(/^\/khatm$/, ()=>{
  const st = stats();
  const cfg = Object.assign({perDay:5, unit:'day', scope:'remain'}, JSON.parse(localStorage.getItem('rafiq_khatm')||'{}'));
  const mult = cfg.unit==='week'?7:cfg.unit==='month'?30:1;
  const perDay = cfg.perDay*mult;
  const remain = cfg.scope==='all'? st.total : (st.total - st.mem - st.rev);
  const days = Math.max(1, Math.ceil(remain/Math.max(1,perDay)));
  const finish = addDays(todayISO(), days);
  const pct = Math.round(st.mem/Math.max(1,st.total)*100);
  const C = 2*Math.PI*118;
  const units=[['day','يوم'],['week','أسبوع'],['month','شهر']];
  const nums = Array.from({length:30},(_,i)=>i+1);

  return {
    title:'تقدير تاريخ الختم',
    back:'#/',
    html:`
      <div class="est-card">
        <div class="est-wheels">
          <div class="wh-wrap"><div class="wh" id="wh1">${nums.map(n=>`<div class="it" data-n="${n}">${ar(n)}</div>`).join('')}</div><div class="wh-frame"></div></div>
          <div class="est-mid">صفحة<br>في</div>
          <div class="wh-wrap"><div class="wh unit" id="wh2">${units.map(([k,l])=>`<div class="it" data-u="${k}">${l}</div>`).join('')}</div><div class="wh-frame"></div></div>
        </div>
        <div class="est-scope">
          <div class="l">النطاق</div>
          <button class="c ${cfg.scope==='remain'?'on':''}" data-scope="remain">الباقي</button>
          <button class="c ${cfg.scope==='all'?'on':''}" data-scope="all">المجلد كاملًا</button>
        </div>
      </div>

      <div class="est-donut">
        <svg viewBox="0 0 260 260">
          <circle cx="130" cy="130" r="118" stroke="var(--line)" stroke-width="24"></circle>
          <circle cx="130" cy="130" r="118" stroke="var(--mem)" stroke-width="24" stroke-linecap="round"
            stroke-dasharray="${(C*pct/100).toFixed(1)} ${C.toFixed(1)}"></circle>
        </svg>
        <div class="pct">${ar(pct)} %</div>
        <div class="lab">محفوظ</div>
      </div>

      <div class="est-out">
        <div class="a">تاريخ الختم المتوقع</div>
        <div class="b">${fmtDate(finish)}</div>
        <div class="c">${ar(days)} يومًا · ${ar(remain)} صفحة متبقية</div>
        <div class="d">بمعدل ${ar(perDay)} صفحة في ${cfg.unit==='day'?'يوم':cfg.unit==='week'?'أسبوع':'شهر'}</div>
      </div>`,
    mount(view){
      const save = ()=>{ localStorage.setItem('rafiq_khatm', JSON.stringify(cfg)); R.render(); };
      const setup = (wh, cur, onPick, isUnit)=>{
        const items = [...wh.querySelectorAll('.it')];
        const idx = Math.max(0, items.findIndex(x=> (isUnit? x.getAttribute('data-u') : +x.getAttribute('data-n')) == cur));
        const mark = ()=>{
          const i = Math.round(wh.scrollTop/40);
          items.forEach((it,k)=>it.classList.toggle('on', k===i));
        };
        requestAnimationFrame(()=>{ wh.scrollTop = idx*40; mark(); });
        let tm=null;
        wh.addEventListener('scroll', ()=>{ mark(); clearTimeout(tm); tm=setTimeout(()=>{
          const i = Math.max(0, Math.min(items.length-1, Math.round(wh.scrollTop/40)));
          wh.scrollTo({top:i*40, behavior:'smooth'});
          const val = isUnit? items[i].getAttribute('data-u') : +items[i].getAttribute('data-n');
          if(val!=cur){ onPick(val); }
        }, 260); });
      };
      setup(view.querySelector('#wh1'), cfg.perDay, (v)=>{ cfg.perDay=v; save(); }, false);
      setup(view.querySelector('#wh2'), cfg.unit, (v)=>{ cfg.unit=v; save(); }, true);
      view.addEventListener('click', e=>{
        const b=e.target.closest('[data-scope]'); if(!b) return;
        cfg.scope = b.getAttribute('data-scope'); save();
      });
    }
  };
});


})();

if(window.R && R.bootShell) R.bootShell();
