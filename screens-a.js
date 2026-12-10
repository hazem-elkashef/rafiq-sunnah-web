/* شاشات: الرئيسية، الأربع خيارات، الشبكة، المجلد، جدول المراجعة، تاريخ الختم */
(function(){
const R = window.R;
const {ar, esc, fmtDate, todayISO, addDays, statusOf, rec, key, stats, dueItems} = R;
const VOLS = R.VOLS;

/* ---------------- home ---------------- */
const CHK = '<svg viewBox="0 0 24 24" width="12" height="12"><path d="M4 12.5l5.2 5.2L20 6.5" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
R.register(/^\/$/, ()=>{
  const st = stats();
  const last = R.lastMemDate();
  const due = dueItems();
  const t = todayISO();
  const dueToday = due.filter(d=>d.date<=t);
  const dueCount = dueToday.reduce((a,d)=>a+d.count,0);
  const nx = R.nextReview();
  const q = R.S.quiz;
  const qpct = q.answered ? Math.min(100, Math.round((q.last||0)/Math.max(q.answered,1)*100)) : 0;

  const GAP = 0.1667;
  const frac = [st.total? st.mem/st.total : 0, st.total? st.rev/st.total : 0, st.total? st.unm/st.total : 0];
  let off = 0;
  const segs = ['mem','rev','unm'].map((cls,i)=>{
    const f = frac[i];
    if(f <= 0) return '';
    const len = Math.max(0.2, f*100 - GAP);
    const s = `<circle class="seg ${cls}" cx="50" cy="50" r="41.9" pathLength="100" stroke-dasharray="${len.toFixed(3)} 100" stroke-dashoffset="${(-off).toFixed(3)}"></circle>`;
    off += f*100;
    return s;
  }).join('');

  const statusLine = last
    ? `<div class="home-line ok"><span class="chk">${CHK}</span><span class="tx">آخر حفظ: ${fmtDate(last)}</span></div>`
    : `<div class="home-line ok"><span class="chk">${CHK}</span><span class="tx">لم يتم التسجيل بعد</span></div>`;
  const dueLine = dueCount
    ? `<div class="home-line due" data-go="#/review"><span class="tx">مراجعات اليوم: ${ar(dueCount)} صفحة</span></div>`
    : `<div class="home-line due"><span class="tx">مراجعات اليوم: لا يوجد</span></div>`;
  const nextLine = nx
    ? `<div class="home-line next" data-go="#/review"><span class="tx">المراجعة القادمة: ${fmtDate(nx.date)} · ${ar(nx.count)} صفحة</span></div>`
    : `<div class="home-line next"><span class="tx">المراجعة القادمة: لا توجد مراجعات مجدولة</span></div>`;

  return {
    title:'رفيق حفظ السُّنَّة',
    html:`
      <button class="home-cta" data-go="#/actions">
        <div class="t">تسجيل حفظ أو مراجعة</div>
        <div class="s">سجّل ما حفظته أو راجعته، أو تصفح المجلدات والروابط</div>
        <span class="a">←</span>
      </button>

      <div class="home-stats">
        <div class="lgd">
          <div class="lg"><span class="sq mem"></span><div><div class="lgl">محفوظ</div><div class="lgv">${ar(st.mem)} صفحة</div></div></div>
          <div class="lg"><span class="sq rev"></span><div><div class="lgl">يحتاج مراجعة</div><div class="lgv">${ar(st.rev)} صفحة</div></div></div>
          <div class="lg"><span class="sq unm"></span><div><div class="lgl">غير محفوظ</div><div class="lgv">${ar(st.unm)} صفحة</div></div></div>
        </div>
        <div class="donut">
          <svg viewBox="0 0 100 100">${segs}</svg>
          <div class="mid">
            <div class="pct">${ar(st.pct)} %</div>
            <div class="cnt">${ar(st.mem+st.rev)} / ${ar(st.total)}</div>
          </div>
        </div>
      </div>

      <button class="home-narr" data-go="#/narrator">
        <div class="row"><span class="t">من الراوي</span><span class="s">اختبر حفظك للرواة</span></div>
        <div class="bar"><i style="width:${qpct}%"></i></div>
        <div class="foot">${q.answered ? `آخر جلسة: ${ar(q.last||0)} من ${ar(q.lastTotal||0)}` : 'لسه ما اختبرتش'}</div>
      </button>

      ${statusLine}
      ${dueLine}
      ${nextLine}
    `
  };
});

/* ---------------- four actions ---------------- */
R.register(/^\/actions$/, ()=>({
  title:'تسجيل حفظ أو مراجعة',
  back:'#/',
  html:`
  <div class="acard" data-go="#/grid">
    <span class="bubble b-green">✓</span>
    <div class="txt"><div class="at">تسجيل مراجعة أو حفظ</div><div class="as">اختر المجلد الذي حفظت أو راجعت فيه</div></div>
    <span class="ar">‹</span>
  </div>
  <div class="acard" data-go="#/browse">
    <span class="bubble b-teal">▤</span>
    <div class="txt"><div class="at">تصفح المجلدات</div><div class="as">افتح المجلد واقرأ صفحاته</div></div>
    <span class="ar">‹</span>
  </div>
  <div class="acard" data-go="#/narrator">
    <span class="bubble b-purple">☺</span>
    <div class="txt"><div class="at">من الراوي</div><div class="as">اختبر حفظك لأسماء رواة الأحاديث</div></div>
    <span class="ar">‹</span>
  </div>
  <div class="acard" data-go="#/links">
    <span class="bubble b-blue">➤</span>
    <div class="txt"><div class="at">روابط مهمة (الصوتيات والشرح)</div><div class="as">صوتيات وشرح المجلدات وروابط أخرى</div></div>
    <span class="ar">‹</span>
  </div>`
}));

/* ---------------- volumes grid ---------------- */
R.register(/^\/grid$/, ()=>{
  const tiles = VOLS.map(v=>{
    let mem=0; for(let p=1;p<=v.pages;p++){ if(statusOf(v.num,p)==='mem') mem++; }
    const pct = Math.round(mem/v.pages*100);
    return `<button class="tile" data-vol="${v.num}" aria-label="المجلد ${ar(v.num)}">
      <span class="fill" style="height:${pct}%"></span>
      <span class="num">${ar(v.num)}</span>
      <span class="badge">${ar(mem)}/${ar(v.pages)}</span>
    </button>`;
  }).join('');
  return {
    title:'شبكة المجلدات',
    back:'#/actions',
    html:`<div class="hint">اضغط على المجلد لتسجيل ما حفظته فيه، وكل مجلد بيتلوّن على قد حفظك.</div>
    <div class="grid">${tiles}</div>
    <div class="card" style="margin-top:14px">
      <div class="spread small muted"><span>الأخضر: محفوظ</span><span>الأحمر: يحتاج مراجعة</span><span>الرمادي: غير محفوظ</span></div>
    </div>`
  };
});

/* ---------------- volume pages ---------------- */
let sel = new Set();
let lastVol = null;
R.register(/^\/volume\/(\d+)$/, async (n)=>{
  const v = VOLS[+n-1];
  if(!v) return {title:'مجلد غير موجود', html:'<div class="empty">المجلد غير موجود</div>'};
  if(lastVol !== v.num){ sel = new Set(); lastVol = v.num; }
  const st = stats();
  const ev = await R.ensureVolume(v.num);
  const kitabs = (ev && ev.kitabs) || [];
  if(!kitabs.length){
    return {title:`المجلد ${ar(v.num)}`, back:'#/grid',
      html:`<div class="empty">نص المجلد ده لسه بيتحمّل أو مش متاح.<br><br><button class="btn green" data-go="#/volume/${v.num}" style="margin-top:8px">إعادة المحاولة</button></div>`};
  }
  const books = kitabs.map(b=>{
    const rows = [];
    for(let p=b.start_page; p<=b.end_page; p++){
      const r = rec(v.num, p);
      const cls = statusOf(v.num, p);
      const pills = r ? `<span class="pill r">${r.r? 'المراجعة الجاية: '+fmtDate(r.r) : 'مراجعة غير محددة'}</span><span class="pill g">تسجيل: ${fmtDate(r.m)}</span>` : '';
      rows.push(`<div class="prow ${sel.has(key(v.num,p))?'sel':''}" data-k="${key(v.num,p)}">
        <span class="dot ${cls==='unm'?'':cls}"></span>
        <span class="pn">صفحة ${ar(p)}</span>
        <span class="pills">${pills}</span>
      </div>`);
    }
    const babs = b.babs.map((x,i)=>`<button class="babchip" data-bab="${x.start_page}">${esc(x.name)} <i>${ar(x.start_page)}</i></button>`).join('');
    return `<div class="bookh"><span>${esc(b.name)}</span><span>(${ar(b.start_page)} - ${ar(b.end_page)})</span></div>
      <details class="babbox"><summary>${ar(b.babs.length)} بابًا</summary><div class="bablist">${babs}</div></details>
      ${rows.join('')}`;
  }).join('');

  return {
    title:`المجلد ${ar(v.num)}`,
    back:'#/grid',
    html:`
      <div class="vhead">
        <div class="vt">${esc(v.title)}</div>
        <div class="vs">${esc(v.sub)} · ${ar(v.pages)} صفحة · ${ar(v.kitab_count)} كتابًا · ${ar(v.bab_count)} بابًا</div>
        <div class="vh">اضغط مطولًا على صفحة ثم اسحب لتحديد عدة صفحات</div>
      </div>
      ${books}
      <div id="selbar"></div>`,
    mount(view){
      const bar = view.querySelector('#selbar');
      const paint = ()=>{
        view.querySelectorAll('.prow').forEach(row=>{
          row.classList.toggle('sel', sel.has(row.getAttribute('data-k')));
        });
        view.classList.toggle('with-sel', sel.size>0);
        if(!sel.size){ bar.innerHTML=''; return; }
        bar.innerHTML = `<div class="selbar">
          <span class="sc">${ar(sel.size)} صفحة</span>
          <button class="btn ghost small" data-sact="clear">إلغاء</button>
          <button class="btn green small" data-sact="mem">حفظ</button>
          <button class="btn dark small" data-sact="rev">مراجعة</button>
        </div>`;
      };
      paint();

      let holdTimer=null, dragging=false, moved=false, anchorK=null, sx=0, sy=0;
      const rowAt = (x,y)=>{ const e=document.elementFromPoint(x,y); return e ? e.closest('.prow') : null; };
      const setRange = (row)=>{
        if(!anchorK || !row) return;
        const keys=[...view.querySelectorAll('.prow')].map(r=>r.getAttribute('data-k'));
        const a=keys.indexOf(anchorK), b=keys.indexOf(row.getAttribute('data-k'));
        if(a<0||b<0) return;
        const [s,e]=a<b?[a,b]:[b,a];
        sel=new Set(keys.slice(s,e+1)); paint();
      };
      view.addEventListener('pointerdown', e=>{
        const row = e.target.closest('.prow'); if(!row) return;
        moved=false; sx=e.clientX; sy=e.clientY; anchorK = row.getAttribute('data-k');
        holdTimer = setTimeout(()=>{
          dragging=true; view.style.touchAction='none';
          sel = new Set([anchorK]); paint();
          R.toast('اسحب لتحديد نطاق من الصفحات');
        }, 420);
      });
      view.addEventListener('pointermove', e=>{
        if(Math.abs(e.clientX-sx)>8 || Math.abs(e.clientY-sy)>8) moved=true;
        if(!dragging) return;
        e.preventDefault();
        setRange(rowAt(e.clientX, e.clientY));
      }, {passive:false});
      view.addEventListener('pointerup', e=>{
        clearTimeout(holdTimer);
        if(dragging){ dragging=false; view.style.touchAction=''; anchorK=null; return; }
        const row = e.target.closest('.prow'); if(!row || moved) return;
        const k = row.getAttribute('data-k');
        if(sel.has(k)) sel.delete(k); else sel.add(k);
        paint();
      });
      view.addEventListener('pointercancel', ()=>{ clearTimeout(holdTimer); dragging=false; view.style.touchAction=''; });

      view.addEventListener('click', e=>{
        const c = e.target.closest('[data-bab]'); if(!c) return;
        e.preventDefault();
        R.go('#/read/'+v.num+'/'+c.getAttribute('data-bab'));
      });

      bar.addEventListener('click', e=>{
        const b = e.target.closest('[data-sact]'); if(!b) return;
        const act = b.getAttribute('data-sact');
        const list = [...sel];
        if(act==='clear'){ sel=new Set(); paint(); return; }
        if(!list.length) return;
        if(act==='mem'){ R.markMem(list); R.toast(`اتسجل حفظ ${ar(list.length)} صفحة`); }
        if(act==='rev'){ R.markRev(list); R.toast(`اتسجلت مراجعة ${ar(list.length)} صفحة`); }
        sel = new Set();
        R.render();
      });
    }
  };
});

/* ---------------- review schedule ---------------- */
R.register(/^\/review$/, ()=>{
  const due = dueItems();
  const t = todayISO();
  const tomorrow = addDays(t,1);
  const week = addDays(t,7);
  const tabs = [
    {k:'today', l:'اليوم'},
    {k:'tomorrow', l:'بكرة'},
    {k:'week', l:'هذا الأسبوع'},
    {k:'all', l:'الكل'}
  ];
  const pick = (k)=>{
    if(k==='today') return due.filter(d=>d.date<=t);
    if(k==='tomorrow') return due.filter(d=>d.date===tomorrow);
    if(k==='week') return due.filter(d=>d.date>tomorrow && d.date<=week);
    return due;
  };
  const listFor = (items)=> items.length ? items.map(d=>`
    <div class="rrow">
      <div style="flex:1">
        <div class="rt">مراجعة | المجلد ${ar(d.v)}</div>
        <div class="rs">${ar(d.count)} صفحة · ${fmtDate(d.date)}</div>
      </div>
      <button class="pillbtn" data-due="${d.v}|${d.pages.join(',')}">مراجعة</button>
    </div>`).join('') : `<div class="empty">مفيش صفحات مستحقة في الفترة دي.<br>ربنا يوفقك 🤍</div>`;

  return {
    title:'جدول المراجعة',
    back:'#/',
    html:`<div class="tabs">${tabs.map((x,i)=>`<button class="tab ${i===0?'on':''}" data-tab="${x.k}">${x.l}</button>`).join('')}</div>
      <div id="rlist">${listFor(pick('today'))}</div>`,
    mount(view){
      view.addEventListener('click', e=>{
        const tab = e.target.closest('[data-tab]');
        if(tab){
          view.querySelectorAll('.tab').forEach(x=>x.classList.toggle('on', x===tab));
          view.querySelector('#rlist').innerHTML = listFor(pick(tab.getAttribute('data-tab')));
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
  const cfg = Object.assign({perDay:5, pattern:'rest', skipMem:false}, JSON.parse(localStorage.getItem('rafiq_khatm')||'{}'));
  const compute = (c)=>{
    const remain = c.skipMem ? st.total - st.mem : st.total;
    const perDay = Math.max(1, c.perDay|0);
    const days = Math.ceil(remain/perDay);
    return {remain, days, date: addDays(todayISO(), days)};
  };
  const r0 = compute(cfg);
  const filled = Math.round(st.mem/st.total*30);
  const segs = Array.from({length:30}, (_,i)=>`<circle cx="50" cy="50" r="42" pathLength="30" stroke-dasharray="1.7 28.3" stroke-dashoffset="${-i}" style="stroke:${i<filled?'var(--c-mem)':'#dcd8ca'}"></circle>`).join('');

  return {
    title:'تقدير تاريخ الختم',
    back:'#/',
    html:`
      <div class="frow"><span class="fl">حفظ</span><span class="fv"><input type="number" id="perDay" min="1" max="200" value="${cfg.perDay}"> صفحة</span></div>
      <div class="frow"><span class="fl">في</span><span class="fv">يوم</span></div>
      <div class="frow"><span class="fl">نمط</span><span class="fv">
        <select id="pattern">
          <option value="rest" ${cfg.pattern==='rest'?'selected':''}>الباقي</option>
          <option value="all" ${cfg.pattern==='all'?'selected':''}>الكل</option>
        </select></span></div>
      <label class="chk"><input type="checkbox" id="skipMem" ${cfg.skipMem?'checked':''}> أخذ بعين الاعتبار المحفوظ مسبقًا</label>
      <div class="ringwrap"><div class="ring">
        <svg viewBox="0 0 100 100">${segs}</svg>
        <div class="rmid"><div class="rd" id="kdate">${fmtDate(r0.date)}</div><div class="rn" id="kdays">بعد ${ar(r0.days)} يوم · ${ar(r0.remain)} صفحة باقية</div></div>
      </div></div>
      <div class="note">الحساب تقديري: ${ar(st.mem)} صفحة محفوظة من ${ar(st.total)}، والوتيرة اللي تحددها هي اللي بتحدد التاريخ. ولو غيّرت الوتيرة بيتغيّر التاريخ فورًا.</div>`,
    mount(view){
      const update = ()=>{
        const c = {
          perDay: Math.max(1, +view.querySelector('#perDay').value || 1),
          pattern: view.querySelector('#pattern').value,
          skipMem: view.querySelector('#skipMem').checked
        };
        localStorage.setItem('rafiq_khatm', JSON.stringify(c));
        const r = compute(c);
        view.querySelector('#kdate').textContent = fmtDate(r.date);
        view.querySelector('#kdays').textContent = `بعد ${ar(r.days)} يوم · ${ar(r.remain)} صفحة باقية`;
      };
      view.addEventListener('input', update);
      view.addEventListener('change', update);
    }
  };
});
})();
