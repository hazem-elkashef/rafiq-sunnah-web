/* شاشات: من الراوي، الروابط، الإعدادات، تحميل الملفات، القراءة + تشغيل التطبيق */
(function(){
const R = window.R;
const {ar, esc, fmtDate, todayISO, key, statusOf} = R;
const VOLS = R.VOLS;

/* ---------------- من الراوي (Android) ---------------- */
const QS = {vol:null, order:[], i:0, right:0, done:false, sel:null, kitab:null, bab:null, hist:[]};
const SESSION = 20;
function shuffle(a){ for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); const t=a[i]; a[i]=a[j]; a[j]=t; } return a; }
function shortText(t){
  const s = String(t||'').replace(/\s+/g,' ').trim();
  return s.length > 300 ? s.slice(0,300).replace(/\s+\S*$/,'') + ' …' : s;
}
function volPool(ev){
  const out = [];
  if(!ev) return out;
  ev.pages.forEach(p=>(p.h||[]).forEach(h=>{
    if(!h.x && h.s && (h.h || h.t)) out.push({page:p.n, num:h.n, s:h.s, head:h.h||h.t, matn:h.t||h.h, b:h.b});
  }));
  return out;
}
function histOf(){ R.S.quizHist = R.S.quizHist || {}; return R.S.quizHist; }
function hkey(v, q){ return v+':'+q.page+':'+q.num; }

R.register(/^\/narrator$/, async ()=>{
  const st = R.S.quiz || {};
  const last = R.S.quizLast;
  const wrong = Object.keys(histOf()).filter(k=>histOf()[k]==='bad').length;
  const tiles = VOLS.map(v=>{
    const h = histOf();
    let ok=0, bad=0;
    Object.keys(h).forEach(k=>{ if(k.indexOf(v.num+':')===0){ if(h[k]==='ok') ok++; else bad++; } });
    const tot = Math.max(1, (v.quiz_count||1));
    const memPct = Math.round(ok/Math.max(1,ok+bad+ (v.quiz_count||0)-ok-bad )*100) || 0;
    const bars = Array.from({length:14},(_,i)=>{
      const cls = i < Math.round((ok/Math.max(1,ok+bad))*14) ? 'mem' : (i < Math.round(((ok+bad)/Math.max(1,v.quiz_count||1))*14) ? 'miss' : 'none');
      return `<i class="${cls}"></i>`;
    }).join('');
    return `<button class="q-tile" data-vol="${v.num}">
      <span class="bars">${bars}</span>
      <span class="num">${ar(v.num)}</span>
    </button>`;
  }).join('');
  return {
    title:'من الراوي',
    back:'#/',
    html:`
      <div class="q-top">
        ${last ? `<button class="q-card" data-go="#/narrator/${last.vol}">
          <span class="q-circ">${R.icon('play_arrow',20,'','var(--mem)')}</span>
          <span class="tx"><span class="t">أكمل الاختبار السابق</span>
          <span class="s">توقفت عند سؤال ${ar(last.i+1)} من ${ar(last.total)}${last.kitab?' · كتاب '+esc(last.kitab):''}</span></span>
        </button>` : `<div class="q-card static"><span class="q-circ">${R.icon('play_arrow',20,'','var(--mem)')}</span>
          <span class="tx"><span class="t">ابدأ اختبار جديد</span><span class="s">اختار مجلد وابدأ من كتاب أو باب</span></span></div>`}
      </div>
      <div class="q-grid">${tiles}</div>
      <div class="q-bottom">
        <button class="q-card miss" id="wrong-card">
          <span class="q-circ miss">${R.icon('restart_alt',20,'','var(--miss)')}</span>
          <span class="tx"><span class="t">الإجابات الخاطئة</span>
          <span class="s">${wrong? `${ar(wrong)} حديثًا أخطأت في راويها · أعد الاختبار عليها` : 'مفيش إجابات خاطئة مسجّلة'}</span></span>
        </button>
      </div>`,
    mount(view){
      view.addEventListener('click', e=>{
        const t = e.target.closest('[data-vol]');
        if(t){ R.go('#/narrator/'+t.getAttribute('data-vol')); return; }
        const w = e.target.closest('#wrong-card');
        if(w){ R.go('#/narrator/wrong'); }
      });
    }
  };
});

/* إعادة اختبار الأخطاء */
R.register(/^\/narrator\/wrong$/, async ()=>{
  const h = histOf();
  const keys = Object.keys(h).filter(k=>h[k]==='bad');
  if(!keys.length) return {title:'الإجابات الخاطئة', back:'#/narrator', html:'<div class="empty">مفيش إجابات خاطئة مسجّلة. اختبر نفسك الأول.</div>'};
  const byVol = {};
  keys.forEach(k=>{ const v = +k.split(':')[0]; (byVol[v]=byVol[v]||[]).push(k); });
  const rows = Object.keys(byVol).map(v=>`<div class="q-row" data-wrong="${v}">
      <span class="q-row-t">المجلد ${ar(v)}</span>
      <span class="q-row-s">${ar(byVol[v].length)} حديثًا</span>
      <span class="q-arrow">${R.icon('chevron_left',16,'','var(--sub)')}</span>
    </div>`).join('');
  return {title:'الإجابات الخاطئة', back:'#/narrator', html:`<div class="q-list">${rows}</div>`,
    mount(view){ view.addEventListener('click', e=>{ const r=e.target.closest('[data-wrong]'); if(r) R.go('#/narrator/'+r.getAttribute('data-wrong')+'/wrong'); }); }};
});

R.register(/^\/narrator\/(\d+)(?:\/(wrong))?$/, async (n, wrong)=>{
  const num = +n;
  const v = VOLS[num-1];
  if(!v) return {title:'مجلد غير موجود', back:'#/narrator', html:'<div class="empty">المجلد غير موجود</div>'};
  const ev = await R.ensureVolume(num);
  let pool = volPool(ev);
  if(wrong){ const h = histOf(); pool = pool.filter(q=>h[hkey(num,q)]==='bad'); }
  if(!pool.length) return {title:'من الراوي · المجلد '+ar(num), back:'#/narrator', html:'<div class="empty">مفيش أسئلة متاحة دلوقتي.<br><button class="btn ghost" data-go="#/narrator">رجوع</button></div>'};

  const groups = {};
  pool.forEach(q=>{
    const k = R.kitabOf(num, q.page);
    const name = k ? k.name : 'بدون كتاب';
    (groups[name] = groups[name] || []).push(q);
  });
  const names = Object.keys(groups);
  QS.vol = num; QS.kitab = null; QS.bab = null;
  QS.sel = new Set(names);
  const h = histOf();
  const rows = names.map(name=>{
    const qs = groups[name];
    let ok=0, bad=0;
    qs.forEach(q=>{ const s=h[hkey(num,q)]; if(s==='ok') ok++; else if(s==='bad') bad++; });
    const rest = qs.length - ok - bad;
    return `<div class="q-row" data-kitab="${esc(name)}">
      <span class="q-check${QS.sel.has(name)?' on':''}"></span>
      <span class="q-tx"><span class="q-t">${esc(name)}</span>
      <span class="q-s">حديثًا ${qz(qs.length)} · صحيح ${qz(ok)} · خطأ ${qz(bad)} · لم يُختبر ${qz(rest)}</span></span>
      <span class="q-arrow">${R.icon('chevron_left',16,'','var(--sub)')}</span>
    </div>`;
  }).join('');

  const count = ()=> pool.filter(q=>QS.sel.has((R.kitabOf(num,q.page)||{}).name || 'بدون كتاب')).length;

  return {
    title:'من الراوي · المجلد '+ar(num),
    back:'#/narrator',
    html:`
      <div class="q-list">${rows}</div>
      <div class="q-bar">
        <div class="q-bar-t" id="qsel">محدد: المجلد كله · اضغط للاختيار</div>
        <button class="q-start" id="qstart">ابدأ الاختبار (${ar(count())})</button>
      </div>`,
    mount(view){
      const sel = view.querySelector('#qsel');
      const btn = view.querySelector('#qstart');
      const sync = ()=>{
        const n2 = count();
        sel.textContent = QS.sel.size === names.length ? 'محدد: المجلد كله · اضغط للاختيار'
          : QS.sel.size === 1 ? 'محدد: كتاب واحد · اضغط للاختيار' : `محدد: ${ar(QS.sel.size)} كتب`;
        btn.textContent = `ابدأ الاختبار (${ar(n2)})`;
        view.querySelectorAll('[data-kitab]').forEach(r=>{
          r.querySelector('.q-check').classList.toggle('on', QS.sel.has(r.getAttribute('data-kitab')));
        });
      };
      view.addEventListener('click', e=>{
        const r = e.target.closest('[data-kitab]');
        if(!r) return;
        const name = r.getAttribute('data-kitab');
        if(e.target.closest('.q-tx')){ R.go('#/narrator/'+num+'/k/'+encodeURIComponent(name)); return; }
        if(QS.sel.has(name)) QS.sel.delete(name); else QS.sel.add(name);
        if(!QS.sel.size) QS.sel = new Set(names);
        sync();
      });
      btn.onclick = ()=>{
        QS.kitab = QS.sel.size === names.length ? null : [...QS.sel];
        startQuiz(num, pool.filter(q=>!QS.kitab || QS.kitab.indexOf((R.kitabOf(num,q.page)||{}).name) >= 0));
        R.go('#/quiz');
      };
    }
  };
});

/* الأبواب */
R.register(/^\/narrator\/(\d+)\/k\/(.+)$/, async (n, kname)=>{
  const num = +n, name = decodeURIComponent(kname);
  const ev = await R.ensureVolume(num);
  const pool = volPool(ev).filter(q=>((R.kitabOf(num,q.page)||{}).name || 'بدون كتاب') === name);
  const groups = {};
  pool.forEach(q=>{
    const b = q.b!=null ? R.babOf(num, q.page, q.b) : R.babOf(num, q.page);
    const bn = b ? b.name : 'بدون باب';
    (groups[bn] = groups[bn] || []).push(q);
  });
  const bnames = Object.keys(groups);
  QS.bab = null; QS.kitab = [name]; QS.sel = new Set(bnames);
  const h = histOf();
  const rows = bnames.map(bn=>{
    const qs = groups[bn];
    let ok=0, bad=0;
    qs.forEach(q=>{ const s=h[hkey(num,q)]; if(s==='ok') ok++; else if(s==='bad') bad++; });
    return `<div class="q-row light" data-bab="${esc(bn)}">
      <span class="q-check${QS.sel.has(bn)?' on':''}"></span>
      <span class="q-tx"><span class="q-bt">${esc(bn)}</span>
      <span class="q-s">حديثًا ${qz(qs.length)} · صحيح ${qz(ok)} · خطأ ${qz(bad)} · لم يُختبر ${qz(qs.length-ok-bad)}</span></span>
    </div>`;
  }).join('');
  const count = ()=> pool.filter(q=>{
    const b = q.b!=null ? R.babOf(num,q.page,q.b) : R.babOf(num,q.page);
    return QS.sel.has(b ? b.name : 'بدون باب');
  }).length;

  return {
    title:name,
    back:'#/narrator/'+num,
    html:`
      <div class="q-list">${rows}</div>
      <div class="q-bar">
        <div class="q-bar-t" id="qsel">محدد: باب واحد · امسح التحديد</div>
        <button class="q-start" id="qstart">ابدأ الاختبار (${ar(count())})</button>
      </div>`,
    mount(view){
      const sel = view.querySelector('#qsel'), btn = view.querySelector('#qstart');
      const sync = ()=>{
        sel.textContent = QS.sel.size === bnames.length ? 'محدد: الكتاب كله · اضغط للاختيار'
          : QS.sel.size === 1 ? 'محدد: باب واحد · امسح التحديد' : `محدد: ${ar(QS.sel.size)} أبواب`;
        btn.textContent = `ابدأ الاختبار (${ar(count())})`;
        view.querySelectorAll('[data-bab]').forEach(r=>r.querySelector('.q-check').classList.toggle('on', QS.sel.has(r.getAttribute('data-bab'))));
      };
      view.addEventListener('click', e=>{
        const r = e.target.closest('[data-bab]'); if(!r) return;
        const bn = r.getAttribute('data-bab');
        if(QS.sel.has(bn)) QS.sel.delete(bn); else QS.sel.add(bn);
        if(!QS.sel.size) QS.sel = new Set(bnames);
        sync();
      });
      btn.onclick = ()=>{
        const chosen = pool.filter(q=>{
          const b = q.b!=null ? R.babOf(num,q.page,q.b) : R.babOf(num,q.page);
          return QS.sel.has(b ? b.name : 'بدون باب');
        });
        startQuiz(num, chosen);
        R.go('#/quiz');
      };
    }
  };
});

function qz(n){ return n ? ar(n) : 'لا يوجد'; }
function startQuiz(num, pool){
  QS.vol = num; QS.right = 0; QS.i = 0; QS.done = false;
  QS.order = shuffle(pool.slice()).slice(0, Math.min(SESSION, pool.length));
  QS.hist = [];
  R.S.quizLast = {vol:num, i:0, total:QS.order.length, kitab: QS.kitab && QS.kitab.length===1 ? QS.kitab[0] : null};
  R.save();
}

R.register(/^\/quiz$/, ()=>{
  const num = QS.vol, v = VOLS[num-1];
  if(!num || !QS.order.length) return {title:'من الراوي', back:'#/narrator', html:'<div class="empty">مفيش اختبار شغال. اختار مجلد من «من الراوي».</div>'};
  const cap = QS.order.length;
  const kitabName = QS.kitab && QS.kitab.length ? QS.kitab[0] : 'المجلد '+ar(num);
  return {
    title:'من الراوي · '+kitabName,
    back:'#/narrator/'+num,
    html:`<div class="q-prog" id="qprog"></div><div id="qwrap"></div>`,
    mount(view){
      const wrap = view.querySelector('#qwrap'), prog = view.querySelector('#qprog');
      const paint = ()=>{
        if(QS.i >= cap){ paintResult(wrap, prog, num); return; }
        const q = QS.order[QS.i];
        prog.textContent = `سؤال ${ar(QS.i+1)} من ${ar(cap)}`;
        const k = R.kitabOf(num, q.page), b = q.b!=null ? R.babOf(num,q.page,q.b) : R.babOf(num,q.page);
        const names = [...new Set(QS.order.map(x=>x.s).filter(s=>s && s!==q.s))];
        const opts = shuffle([q.s].concat(shuffle(names).slice(0,3)));
        wrap.innerHTML = `
          <div class="qq-card">
            <div class="qq-meta">${esc(k?k.name:'')}${b?' · '+esc(b.name):''}</div>
            <div class="qq-head">${esc(shortText(q.head))}</div>
            <div class="qq-ask">مَن راوي هذا الحديث؟</div>
          </div>
          <div class="qq-opts">${opts.map((o,i)=>`<button class="qq-opt" data-o="${i}"><span class="nm">${esc(o)}</span></button>`).join('')}</div>
          <div id="qfb"></div>`;
        let answered = false;
        wrap.querySelectorAll('[data-o]').forEach(btn=>{
          btn.onclick = ()=>{
            if(answered) return; answered = true;
            const chosen = opts[+btn.getAttribute('data-o')];
            const ok = chosen === q.s;
            if(ok) QS.right++;
            histOf()[hkey(num,q)] = ok ? 'ok' : 'bad';
            R.S.quiz.answered = (R.S.quiz.answered||0)+1;
            R.S.quizLast = {vol:num, i:QS.i, total:cap, kitab: QS.kitab && QS.kitab.length===1?QS.kitab[0]:null};
            R.save();
            wrap.querySelectorAll('[data-o]').forEach(x=>{
              const o = opts[+x.getAttribute('data-o')];
              if(o===q.s){ x.classList.add('ok'); x.insertAdjacentHTML('beforeend', `<span class="tag ok">الإجابة الصحيحة ${R.icon('check',18,'','var(--mem)')}</span>`); }
              else if(o===chosen){ x.classList.add('bad'); x.insertAdjacentHTML('beforeend', `<span class="tag bad">إجابتك ${R.icon('close',18,'','var(--miss)')}</span>`); }
              x.disabled = true;
            });
            wrap.querySelector('#qfb').innerHTML = `
              <button class="qq-ghost" id="qfull">اعرض الحديث كاملًا</button>
              <button class="qq-next" id="qnext">${QS.i+1>=cap ? 'النتيجة' : 'التالي'}</button>`;
            wrap.querySelector('#qfull').onclick = ()=>{ R.S.openHadith = {vol:num, page:q.page, num:q.num}; R.go('#/hadith'); };
            wrap.querySelector('#qnext').onclick = ()=>{ QS.i++; paint(); };
          };
        });
      };
      paint();
    }
  };
});

function paintResult(wrap, prog, num){
  QS.done = true;
  const tt = document.querySelector('#title'); if(tt) tt.textContent = 'نتيجة الاختبار';
  const cap = QS.order.length, pct = Math.round(QS.right/Math.max(1,cap)*100);
  R.S.quiz.last = QS.right; R.S.quiz.lastTotal = cap; R.save();
  prog.textContent = '';
  wrap.innerHTML = `
    <div class="qr-card">
      <div class="qr-k">${esc(QS.kitab && QS.kitab.length ? QS.kitab[0] : 'المجلد '+ar(num))}</div>
      <div class="qr-bar"><i style="width:${pct}%"></i><span>${ar(pct)}٪</span></div>
      <div class="qr-t">أجبت ${ar(QS.right)} من ${ar(cap)} صحيحًا</div>
    </div>
    <button class="qq-next" id="qagain" style="margin-top:14px">أعد الاختبار</button>
    <button class="qq-ghost" id="qback" style="margin-top:8px">رجوع</button>`;
  wrap.querySelector('#qagain').onclick = ()=>{ QS.i=0; QS.right=0; QS.order = shuffle(QS.order.slice()); R.render(); };
  wrap.querySelector('#qback').onclick = ()=>{ R.go('#/narrator'); };
}

/* الحديث كاملًا */
R.register(/^\/hadith$/, async ()=>{
  const o = R.S.openHadith;
  if(!o) return {title:'الحديث', back:'#/narrator', html:'<div class="empty">مفيش حديث محدد.</div>'};
  const ev = await R.ensureVolume(o.vol);
  const page = ev && ev.pages[o.page-1];
  const q = page ? (page.h||[]).find(x=>x.n===o.num) : null;
  if(!q) return {title:'الحديث', back:'#/narrator', html:'<div class="empty">الحديث مش موجود.</div>'};
  const k = R.kitabOf(o.vol, o.page), b = q.b!=null ? R.babOf(o.vol,o.page,q.b) : R.babOf(o.vol,o.page);
  const paras = String(q.t||q.h||'').split(/\n+/).filter(Boolean);
  return {
    title:'الحديث '+ar(q.n),
    back:'#/quiz',
    html:`
      <div class="h-meta">${esc(k?k.name:'')}${b?' · '+esc(b.name):''}</div>
      <div class="h-rawi">الراوي: ${esc(q.s)}</div>
      <div class="h-matn">${paras.map(p=>`<p>${esc(p)}</p>`).join('')}</div>
      <button class="qq-next" id="hopen" style="margin-top:14px">افتح في المجلد</button>
      <div style="height:16px"></div>`,
    mount(view){ view.querySelector('#hopen').onclick = ()=> R.go('#/read/'+o.vol+'/'+o.page); }
  };
});

/* ---------------- settings ---------------- */
/* ---------------- settings ---------------- */
R.register(/^\/settings$/, ()=>{
  const t = T.load();
  const S = R.S;
  const f = S.font || {size:19, color:'#2b2b2b'};
  const modeLabel = t.mode==='night' ? 'ليلي' : t.mode==='system' ? 'حسب النظام' : 'نهاري';
  const DAY = ['#FFFFFF','#F8F2E4','#F2F2F0','#EDF3ED'];
  const NIGHT = ['#0E1A14','#08110C'];
  const dot = (hex, on, kind, i)=>`<button class="bgdot${on?' on':''}" data-bg="${kind}" data-i="${i}" style="background:${hex}"></button>`;
  const chk = (on)=>`<span class="chk${on?' on':''}">${on?'✓':''}</span>`;
  const row = (ic, color, label, value, id, tail)=>`
    <div class="arow"${id?` id="${id}"`:''}>
      ${R.icon(ic,17,'',color)}
      <span class="l">${label}</span>
      ${value!==undefined?`<span class="v">${value}</span>`:''}${tail||''}
    </div>`;

  return {
    title:'الإعدادات',
    back:'#/',
    html:`
      <div class="asec"><div class="asec-t">الملف الشخصي</div><div class="asec-body">
        ${row('person','#455A64','اسم المستخدم', esc((S.profile && S.profile.name) || 'لم يُحدَّد'), 'set-name')}
      </div></div>

      <div class="asec"><div class="asec-t">إعدادات</div><div class="asec-body">
        ${row('edit','#00695C','نمط التسجيل','المجلد')}
        ${row('date_range','#1565C0','مدة المراجعة', esc(S.revLabel || 'أسبوع'), 'set-interval')}
        ${row('update','#6D4C41','قبل الميعاد بيوم','', 'set-early', chk(!!S.earlyOne))}
      </div></div>

      <div class="asec"><div class="asec-t">تنبيهات</div><div class="asec-body">
        ${row('notifications','#F9A825','تفعيل التنبيهات','', 'set-alerts', chk(!!S.alerts))}
        ${row('access_time','#1565C0','وقت التنبيه', `<span class="v big">${esc(S.alertTime || '٨:٠٠ ص')}</span>`)}
      </div></div>
      <div class="ahint">الإشعارات في الويب بتوصل لما التطبيق مفتوح أو متثبّت على الشاشة الرئيسية. لو مش مسموح بيها، المتصفح هيطلب الإذن أول مرة.</div>

      <div class="asec"><div class="asec-t">اللغة</div><div class="asec-body">
        ${row('translate','#00695C','لغة الإظهار','العربية')}
      </div></div>

      <div class="asec"><div class="asec-t">المظهر</div><div class="asec-body">
        ${row('dark_mode','#6A1B9A','الوضع', modeLabel, 'set-theme')}
        ${row('light_mode','#F39C12','خلفية النهاري','', null, `<span class="dots">${DAY.map((h,i)=>dot(h,(t.bgDay|0)===i,'day',i)).join('')}</span>`)}
        ${row('nights_stay','#283593','خلفية الليلي','', null, `<span class="dots">${NIGHT.map((h,i)=>dot(h,(t.bgNight|0)===i,'night',i)).join('')}</span>`)}
      </div></div>

      <div class="asec"><div class="asec-t">تعديل الألوان</div><div class="asec-body">
        ${['mem','miss','none'].map((k,i)=>row('palette', 'var(--'+k+')', ['لون المحفوظ','لون يحتاج مراجعة','لون غير المحفوظ'][i], '',
          null, `<span class="colorpick" style="background:${t[k]}"><input type="color" data-color="${k}" value="${t[k]}"></span>`)).join('')}
      </div></div>

      <div class="asec"><div class="asec-t">عرض ملف الوورد</div><div class="asec-body" style="padding:12px 14px">
        <div class="wl">حجم الخط</div>
        <div class="fontctl" id="wfont">
          ${[15,17,19,22,25].map((s,i)=>`<button class="fsz ${s===f.size?'on':''}" data-fs="${s}" style="font-size:${11+i*3}px">أ</button>`).join('')}
        </div>
        <div class="wl" style="margin-top:12px">لون الخط</div>
        <div class="fontctl" id="wcolor">
          ${['#2b2b2b','#1c5c25','#7a2f22','#1f4e79','#5b3a8c','#8a6a1f'].map(c=>`<span class="swatch ${c===f.color?'on':''}" data-fc="${c}" style="background:${c}"></span>`).join('')}
        </div>
        <div class="wprev" id="wprev" style="font-size:${f.size}px;color:${f.color}">بَابُ الْإِيمَانِ — قَالَ رَسُولُ اللهِ ﷺ: «مَنْ حَفِظَ …»</div>
      </div></div>

      <div class="asec"><div class="asec-t">الاستخدام أوفلاين</div><div class="asec-body">
        <div style="padding:12px 14px"><div data-offline-slot>${R.offBadge()}</div>
          <div class="ss" style="margin-top:6px">المجلدات الـ١٢ بتتحمّل في الخلفية على دفعات، وأول ما ينزل مجلد تقدر تقرأه أوفلاين.</div></div>
        <div class="arow" id="off-now">${R.icon('download',20,'','#00695C')}<span class="l">حدّث المحمّل أوفلاين</span><span class="v">↓</span></div>
        <div class="arow" id="off-clear">${R.icon('restart_alt',20,'','#C62828')}<span class="l" style="color:#C62828">امسح الملفات المحمّلة</span><span class="v" style="color:#C62828">↺</span></div>
        <div class="arow" id="off-upd" style="display:none">${R.icon('system_update',20,'','var(--mem)')}<span class="l">تحديث جاهز</span><span class="v" id="off-upd-t">هيتفعّل لما تفتح التطبيق تاني</span></div>
      </div></div>

      <div class="asec"><div class="asec-t">حول التطبيق</div><div class="asec-body">
        ${row('info','#5D4037','إصدار التطبيق', `ويب <span id="ver-line">${R.OFF.version || '1.2'}</span> · أندرويد ١٫٤٫٣٢`)}
        ${row('storage','#546E7A','التخزين','على جهازك')}
        ${row('verified','#2E7D32','الحالة', `<span id="off-state">${R.OFF.ready?'متاح أوفلاين':'بيتجهّز أوفلاين'}</span>`)}
      </div></div>

      <div class="ahint">كل بياناتك (الحفظ والمراجعات وموضع القراءة) محفوظة على جهازك ومش بتخرج منه.</div>
      <div id="dlg-slot"></div>`,
    mount(view){
      const redraw = ()=> R.render();
      view.addEventListener('input', e=>{
        const inp = e.target.closest('input[type=color]'); if(!inp) return;
        const k = inp.getAttribute('data-color');
        T.set({[k]: inp.value});
        inp.closest('.colorpick').style.background = inp.value;
      });
      view.addEventListener('click', e=>{
        const d = e.target.closest('[data-bg]');
        if(d){
          const kind = d.getAttribute('data-bg'), i = +d.getAttribute('data-i');
          T.set(kind==='day' ? {bgDay:i} : {bgNight:i});
          return;
        }
        const fs = e.target.closest('[data-fs]');
        if(fs){ R.S.font.size = +fs.getAttribute('data-fs'); R.save();
          view.querySelectorAll('[data-fs]').forEach(x=>x.classList.toggle('on', x===fs));
          const pv = view.querySelector('#wprev'); if(pv) pv.style.fontSize = R.S.font.size+'px'; return; }
        const fc = e.target.closest('[data-fc]');
        if(fc){ R.S.font.color = fc.getAttribute('data-fc'); R.save();
          view.querySelectorAll('[data-fc]').forEach(x=>x.classList.toggle('on', x===fc));
          const pv = view.querySelector('#wprev'); if(pv) pv.style.color = R.S.font.color; return; }
      });
      const nameRow = view.querySelector('#set-name');
      if(nameRow) nameRow.onclick = ()=>{
        const cur = (R.S.profile && R.S.profile.name) || '';
        const v = prompt('اسم المستخدم', cur);
        if(v !== null){ R.S.profile = Object.assign({}, R.S.profile, {name: v.trim()}); R.save(); R.render(); }
      };
      view.querySelector('#set-early').onclick = ()=>{ R.S.earlyOne = !R.S.earlyOne; R.save(); R.render(); };
      view.querySelector('#set-alerts').onclick = ()=>{
        if(!R.S.alerts && 'Notification' in window && Notification.permission === 'default'){
          Notification.requestPermission().catch(()=>{});
        }
        R.S.alerts = !R.S.alerts; R.save(); R.render();
      };
      view.querySelector('#set-theme').onclick = ()=>{
        const modes = [['day','نهاري'],['night','ليلي'],['system','حسب النظام']];
        const cur = T.load().mode;
        view.querySelector('#dlg-slot').innerHTML = `<div class="dlg-bg" data-close>
          <div class="dlg"><div class="dlg-t">الوضع</div>
          ${modes.map(([k,l])=>`<div class="opt" data-mode="${k}"><span class="radio${cur===k?' on':''}"></span><span class="ot">${l}</span></div>`).join('')}
          <div class="dlg-a"><button class="tbtn" data-close>إغلاق</button></div></div></div>`;
      };
      view.querySelector('#set-interval').onclick = ()=>{
        const days = +(R.S.revDays || 7);
        const label = days===7?'أسبوع': days===30?'شهر': days===1?'يوم': days===14?'أسبوعين': ar(days)+' يوم';
        view.querySelector('#dlg-slot').innerHTML = `<div class="dlg-bg" data-close>
          <div class="dlg"><div class="dlg-t">مدة المراجعة</div>
            <div class="dlg-sub">دورية المراجعة بالأيام</div>
            <div class="wh-wrap" style="margin:6px auto 0"><div class="wh" id="whdays">${Array.from({length:91},(_,i)=>`<div class="it" data-n="${i}">${ar(i)}</div>`).join('')}</div><div class="wh-frame"></div></div>
            <div class="dlg-val" id="dlg-val">${label}</div>
            <div class="dlg-a"><button class="tbtn" data-close>إلغاء</button><button class="tbtn b" id="dlg-ok">موافق</button></div>
          </div></div>`;
        const wh = view.querySelector('#whdays');
        const items = [...wh.querySelectorAll('.it')];
        const mark = ()=>{ const i=Math.round(wh.scrollTop/40); items.forEach((x,k)=>x.classList.toggle('on',k===i));
          const d = +items[Math.max(0,Math.min(items.length-1,i))].getAttribute('data-n');
          view.querySelector('#dlg-val').textContent = d===7?'أسبوع': d===30?'شهر': d===1?'يوم': d===14?'أسبوعين': ar(d)+' يوم'; };
        requestAnimationFrame(()=>{ wh.scrollTop = Math.min(90,days)*40; mark(); });
        let tm=null;
        wh.addEventListener('scroll', ()=>{ mark(); clearTimeout(tm); tm=setTimeout(()=>{
          const i = Math.max(0,Math.min(items.length-1,Math.round(wh.scrollTop/40)));
          wh.scrollTo({top:i*40, behavior:'smooth'}); mark(); }, 220); });
        view.querySelector('#dlg-ok').onclick = ()=>{
          const i = Math.max(0,Math.min(items.length-1,Math.round(wh.scrollTop/40)));
          const d = +items[i].getAttribute('data-n');
          R.S.revDays = d;
          R.S.revLabel = d===7?'أسبوع': d===30?'شهر': d===1?'يوم': d===14?'أسبوعين': ar(d)+' يوم';
          R.save(); R.render();
        };
      };
      view.addEventListener('click', e=>{
        const m = e.target.closest('[data-mode]');
        if(m){ T.set({mode: m.getAttribute('data-mode')}); R.render(); return; }
        if(e.target.closest('[data-close]') && !e.target.closest('.dlg .opt')) { const s=view.querySelector('#dlg-slot'); if(s) s.innerHTML=''; }
      });
      view.querySelector('#off-now').onclick = ()=>{ R.precacheNow(); R.toast('بيتحمّل في الخلفية…'); };
      view.querySelector('#off-clear').onclick = ()=>{ R.clearOffline(); R.toast('اتمسح الكاش — هيتحمّل تاني لما تحتاجه'); };
      const upd = view.querySelector('#off-upd');
      if(upd) upd.onclick = ()=>{ if(R.OFF && R.OFF.waiting) R.applyUpdate(); };
      R.offRefresh().then(o=>{
        if(o && o.waiting && upd) upd.style.display = '';
        const ver = view.querySelector('#ver-line'); if(ver && o && o.version) ver.textContent = o.version;
        const st = view.querySelector('#off-state'); if(st && o) st.textContent = o.ready ? 'متاح أوفلاين' : 'بيتجهّز أوفلاين';
      });
    }
  };
});

/* ---------------- files (Android) ---------------- */
function pickFile(accept){
  return new Promise(res=>{
    const inp = document.getElementById('file-in');
    inp.accept = accept; inp.value = '';
    inp.onchange = ()=> res(inp.files && inp.files[0] ? inp.files[0] : null);
    inp.click();
  });
}
function hasEmbedded(){ return !!R.embedded(); }

R.register(/^\/files$/, async ()=>{
  const meta = R.S.filesMeta || {};
  const word = await R.loadWord();
  const wInfo = word ? `${ar(word.volumes.length)} مجلد · ${ar(word.totalPages||0)} صفحة` : '';
  const lastBk = R.S.lastBackup ? fmtDate(R.S.lastBackup) : 'لم تُعمل بعد';

  return {
    title:'الملفات',
    back:'#/settings',
    html:`
      <div class="asec-t">ملفات المجلدات</div>
      <div class="fcard">
        <button class="fbtn" id="open-import">${R.icon('file_upload',18,'','#fff')}<span>تحميل الملفات</span></button>
        <div class="fsub">وورد و PDF لكل مجلد${word?` · ${wInfo}`:''}</div>
        ${hasEmbedded()? `<div class="fsub" style="color:var(--mem)">الملف المدمج متاح جوه النسخة — مش محتاج استيراد</div>`:''}
      </div>

      <div class="asec-t">النسخة الاحتياطية</div>
      <div class="fcard">
        <div class="frow">${R.icon('storage',18,'','#00695C')}<span class="fs">مكان النسخة: </span><span class="fv">على جهازك (ملف JSON)</span></div>
        <div class="frow2">
          <button class="fbtn" id="bk-now">نسخ احتياطي</button>
          <button class="fbtn ghost" id="bk-restore">استعادة</button>
        </div>
        <div class="fnote">آخر نسخة: ${esc(lastBk)}<br>النسخة بتحتوي على الحفظ والمراجعات ومواضع القراءة، وبتنزل كملف على جهازك.</div>
      </div>

      <div class="asec-t" style="color:#C62828">خطر</div>
      <div class="fcard">
        <button class="fbtn danger" id="reset-all">تصفير كل بيانات المتابعة</button>
        <div class="fnote">يمسح كل ما سجّلته من حفظ ومراجعة، ولا يمسّ موضع القراءة ولا العلامات.</div>
      </div>

      <div id="imp-slot"></div><div id="wv-slot"></div>`,
    mount(view){
      const pdfRow = (v)=>{
        const f = (R.S.filesMeta||{})['pdf:'+v.num];
        return `<div class="imp-row">
          <span class="imp-n">المجلد ${ar(v.num)}</span>
          ${f? `<span class="imp-ok">مرفوع ✓</span>`: `<span class="imp-no">لسه —</span>`}
          <button class="imp-btn" data-pdf="${v.num}">${f?'استبدال':'رفع'}</button>
        </div>`;
      };
      const devRow = (v)=>{
        const w = !!(word && word.volumes[v.num-1]);
        const p = !!(R.S.filesMeta||{})['pdf:'+v.num];
        return `<div class="imp-row dev">
          <span class="imp-n">المجلد ${ar(v.num)} · وورد ${w?'✓':'—'} · PDF ${p?'✓':'—'}</span>
          ${w?`<button class="imp-btn" data-word="${v.num}">عرض</button>`:''}
        </div>`;
      };
      const openWordView = async (n)=>{
        const w = await R.loadWord();
        const vol = w && w.volumes[n-1];
        const pages = (vol && vol.pages) || [];
        const txt = pages.map(pg=>`— صفحة ${ar(pg.n)} —\n${(pg.text||'').trim()}`).join('\n');
        const f = R.S.font || {size:19, color:'#2b2b2b'};
        const v = VOLS[n-1];
        const slot = view.querySelector('#wv-slot');
        const draw = ()=>{
          const ff = R.S.font || {size:19, color:'#2b2b2b'};
          slot.innerHTML = `<div class="dlg-bg wv">
            <div class="dlg wvd">
              <div class="wv-t">المجلد ${ar(n)} · ملف الوورد · ${ar(v.pages)} صفحة</div>
              <div class="wl">حجم الخط</div>
              <div class="fontctl">${[15,17,19,22,25].map((sz,i)=>`<button class="fsz ${sz===ff.size?'on':''}" data-wfs="${sz}" style="font-size:${11+i*3}px">أ</button>`).join('')}</div>
              <div class="wl" style="margin-top:10px">لون الخط</div>
              <div class="fontctl">${['#2b2b2b','#1c5c25','#7a2f22','#1f4e79','#5b3a8c','#8a6a1f'].map(c=>`<span class="swatch ${c===ff.color?'on':''}" data-wfc="${c}" style="background:${c}"></span>`).join('')}</div>
              <div class="wv-box" style="font-size:${ff.size}px;line-height:${(ff.size*1.9).toFixed(1)}px;color:${ff.color}">${txt? esc(txt) : 'مافيش ملف وورد محفوظ للمجلد ده.'}</div>
              <div class="dlg-a"><button class="tbtn" data-close>إغلاق</button></div>
            </div></div>`;
        };
        draw();
        slot.onclick = (e)=>{
          const sz = e.target.closest('[data-wfs]');
          if(sz){ R.S.font = Object.assign({size:19,color:'#2b2b2b'}, R.S.font, {size:+sz.getAttribute('data-wfs')}); R.save(); draw(); return; }
          const cl = e.target.closest('[data-wfc]');
          if(cl){ R.S.font = Object.assign({size:19,color:'#2b2b2b'}, R.S.font, {color:cl.getAttribute('data-wfc')}); R.save(); draw(); return; }
          if(e.target.closest('[data-close]')) slot.innerHTML = '';
        };
      };
      const openImport = ()=>{
        view.querySelector('#imp-slot').innerHTML = `<div class="dlg-bg" data-close>
          <div class="dlg imp">
            <div class="dlg-t">تحميل الملفات</div>
            <div class="imp-sub">استورد ملفات المجلدات. أي ملف متعدَّل أو ناقص بيترفض كله، وكل صفحة لازم يكون آخرها سطر علامة [[صفحة رقم]]، وعدد الصفحات لازم يطابق المجلد.</div>
            <button class="fbtn" id="imp-word" style="margin-top:14px">استيراد ملف وورد</button>
            <div class="imp-h">ملفات PDF — كل مجلد على حدة</div>
            <div class="imp-sub2">دوس «رفع» جانب المجلد اللي عايزه. اسم الملف مش مهم، المجلد بيتحدد بالخانة.</div>
            <div class="imp-list">${VOLS.map(pdfRow).join('')}</div>
            <div class="imp-h">المجلدات على الجهاز</div>
            <div class="imp-list">${VOLS.map(devRow).join('')}</div>
            <div class="dlg-a"><button class="tbtn" data-close>إغلاق</button></div>
          </div></div>`;
      };
      view.querySelector('#open-import').onclick = openImport;

      view.addEventListener('click', async e=>{
        const wb = e.target.closest('[data-word]');
        if(wb){ openWordView(+wb.getAttribute('data-word')); return; }
        const b = e.target.closest('[data-pdf]'); if(!b) return;
        const n = b.getAttribute('data-pdf');
        const f = await pickFile('.pdf,application/pdf');
        if(!f) return;
        await R.idb.put('pdf:'+n, f);
        R.S.filesMeta['pdf:'+n] = {name:f.name, size:f.size, at:todayISO()};
        R.save(); R.toast('اتحفظ ملف المجلد '+ar(n)); R.render(); openImport();
      });

      view.addEventListener('click', async e=>{
        if(!e.target.closest('#imp-word')) return;
        const f = await pickFile('.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document');
        if(!f) return;
        R.toast('جاري قراءة الملف وتوزيعه على المجلدات…');
        try{
          const paras = await R.docxParagraphs(f);
          const res = R.splitWordToVolumes(paras);
          if(!res.ok){ R.confirmBox('الملف مرفوض', res.error, 'تمام', ()=>{}, false, true); return; }
          const payload = {name:f.name, at:todayISO(), totalPages:res.totalPages, volumes:res.volumes};
          await R.idb.put('word', payload);
          window.__wordVolumes = payload;
          R.S.filesMeta.word = {name:f.name, size:f.size, at:todayISO()};
          R.save();
          R.confirmBox('تم استيراد ملف الوورد', `اتقسم على ${ar(res.volumes.length)} مجلد و${ar(res.totalPages)} صفحة.`, 'تمام', ()=>{ R.render(); }, false, true);
        }catch(err){
          R.confirmBox('مش قادر أقرأ الملف', 'السبب: '+((err&&err.message)||'غير معروف')+'. الملف لازم يكون .docx.', 'تمام', ()=>{});
        }
      });

      view.querySelector('#bk-now').onclick = ()=>{
        const blob = new Blob([JSON.stringify({app:'rafiq-web', exported:new Date().toISOString(), state:R.S}, null, 1)], {type:'application/json'});
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob); a.download = 'rafiq-backup.json'; a.click();
        setTimeout(()=>URL.revokeObjectURL(a.href), 4000);
        R.S.lastBackup = todayISO(); R.save(); R.toast('اتعملت نسخة احتياطية');
      };
      view.querySelector('#bk-restore').onclick = async ()=>{
        const f = await pickFile('.json,application/json');
        if(!f) return;
        try{
          const txt = await f.text();
          const obj = JSON.parse(txt);
          if(!obj || !obj.state) throw new Error('الملف مش نسخة رفيق');
          R.confirmBox('استعادة نسخة', 'هيتم استبدال بيانات المتابعة الحالية باللي في الملف. متأكد؟', 'استعيد', ()=>{
            R.S = Object.assign(R.S, obj.state); R.save(); R.toast('اترجعت النسخة'); R.render();
          }, true);
        }catch(err){ R.confirmBox('ملف غير صالح', String(err.message||err), 'تمام', ()=>{}); }
      };
      view.querySelector('#reset-all').onclick = ()=>{
        R.confirmBox('تصفير كل بيانات المتابعة', 'هيتشال كل المحفوظ والمراجعات. متأكد؟', 'امسح الكل', ()=>{
          R.S.pages = {}; R.save(); R.toast('اتصفّرت بيانات المتابعة'); R.render();
        }, true);
      };
      view.addEventListener('click', e=>{
        if(e.target.closest('[data-close]') && !e.target.closest('.imp-btn')) {
          const s = view.querySelector('#imp-slot'); if(s) s.innerHTML='';
        }
      });
    }
  };
});

/* ---------------- reader ---------------- */
async function sourcesFor(n){
  const out = [];
  if(R.embeddedMeta(n)) out.push('embedded');
  const w = await R.loadWord();
  if(w && w.volumes[n-1]) out.push('word');
  if(R.S.filesMeta['pdf:'+n]) out.push('pdf');
  return out;
}
async function pageText(n, page){
  const w = await R.loadWord();
  if(w && w.volumes[n-1]){
    const p = w.volumes[n-1].pages.find(x=>x.n===page) || w.volumes[n-1].pages[page-1];
    if(p && p.text) return p.text;
  }
  const ev = R.embeddedVolume(n);
  if(ev && ev.pages){
    const p = ev.pages.find(x=>x.n===page) || ev.pages[page-1];
    if(p && p.text) return p.text;
  }
  return null;
}
function wordPageCount(n){
  const w = window.__wordVolumes;
  if(w && w.volumes[n-1]) return w.volumes[n-1].pages.length;
  return 0;
}

function fontBar(f){
  return `<div class="fontctl">
        ${[15,17,19,22,25].map((s,i)=>`<button class="fsz ${s===f.size?'on':''}" data-fs="${s}" style="font-size:${11+i*3}px">أ</button>`).join('')}
        <span style="flex:1"></span>
        ${['#2b2b2b','#1c5c25','#7a2f22','#1f4e79','#5b3a8c','#8a6a1f'].map(c=>`<span class="swatch ${c===f.color?'on':''}" data-fc="${c}" style="background:${c}"></span>`).join('')}
      </div>`;
}
function embeddedPageHtml(ev, num, page){
  const pg = ev.pages[page-1] || {n:page, h:[]};
  const hs = pg.h || [];
  const k = R.kitabOf(num, page);
  let head = '';
  if(k){
    const b = hs.length ? R.babOf(num, page, hs[0].b) : R.babOf(num, page);
    head = `<div class="pagehead"><span class="pk">${esc(k.name)}</span>${b?`<span class="pb">${esc(b.name)}</span>`:''}</div>`;
  }
  if(!hs.length){
    const kd = (ev.kinds && ev.kinds[String(page)]) || '';
    const isMissing = (ev.missing||[]).indexOf(page) >= 0;
    let msg = '', btn = '';
    if(isMissing){
      msg = 'صفحة ناقصة في النسخة المطبوعة — الصفحة موجودة في العدّاد بس ملهاش محتوى في المسح.';
    } else if(kd === 't'){
      msg = 'صفحة عنوان — بداية كتاب جديد.';
    } else if(kd === 'b'){
      msg = 'صفحة بيضاء.';
    } else if(kd === 'e'){
      msg = 'نهاية كتاب.';
    } else if(kd.indexOf('c:') === 0){
      const hn = kd.slice(2);
      let hp = 0;
      for(let i=0;i<ev.pages.length;i++){ const hs2 = ev.pages[i].h||[]; if(hs2.some(x=>String(x.n)===String(hn))){ hp = i+1; break; } }
      msg = 'استكمال حديث رقم ' + ar(hn) + (hp ? ' — اللي بيبدأ في صفحة ' + ar(hp) : '') + '.';
      if(hp) btn = `<button class="btn ghost small" data-go="#/read/${num}/${hp}" style="margin-top:10px">افتح صفحة الحديث: ${ar(hp)}</button>`;
    } else {
      msg = 'مفيش حديث بيبدأ في الصفحة دي.';
    }
    if(!btn){
      let prev = 0;
      for(let p=page-1; p>=1; p--){ const x = ev.pages[p-1]; if(x && x.h && x.h.length){ prev = p; break; } }
      if(prev) btn = `<button class="btn ghost small" data-go="#/read/${num}/${prev}" style="margin-top:10px">آخر صفحة فيها حديث: ${ar(prev)}</button>`;
    }
    return `${head}<div class="empty" style="background:transparent">${msg}${btn?'<br>'+btn:''}</div>`;
  }
  return head + hs.map(h=>`
    <div class="hitem">
      <div class="hnum">${h.n!=='' && h.n!=null ? ar(h.n) : '•'}</div>
      <div class="hbody">
        <div class="htext">${esc(h.t)}</div>
        ${h.q?`<div class="hq">${esc(h.q)}</div>`:''}
        ${h.x?`<div class="hx">مستبعد من أسئلة «من الراوي»</div>`:''}
      </div>
    </div>`).join('');
}

R.register(/^\/read\/(\d+)(?:\/(\d+))?$/, async (n, pageStr)=>{
  const num = +n;
  const v = VOLS[num-1];
  if(!v) return {title:'مجلد غير موجود', back:'#/browse', html:'<div class="empty">المجلد غير موجود</div>'};
  const avail = await sourcesFor(num);
  if(!avail.length){
    return {
      title:`المجلد ${ar(num)}`,
      back:'#/browse',
      html:`<div class="empty">مفيش ملف للمجلد ده لسه.<br><br>
        <button class="btn green" data-go="#/files" style="margin-top:8px">تحميل الملفات</button></div>`
    };
  }
  const pref = R.S.pref.source;
  let src = avail.indexOf(pref)>=0 ? pref : (avail[0]||'pdf');
  let ev = null, total = v.pages;
  if(src === 'pdf') total = v.pages;
  else if(src === 'word') total = wordPageCount(num) || v.pages;
  else { ev = await R.ensureVolume(num); total = ev ? ev.pages.length : v.pages; }
  let page = +pageStr || R.S.reading[num] || 1;
  if(!+pageStr && !R.S.reading[num] && ev){
    for(let p=1; p<=total; p++){ const x = ev.pages[p-1]; if(x && x.h && x.h.length){ page = p; break; } }
  }
  page = Math.min(Math.max(1,page), Math.max(1,total));
  R.S.reading[num] = page; R.save();

  const chips = avail.map(s=>`<button class="tab ${s===src?'on':''}" data-src="${s}">${s==='word'?'وورد':s==='pdf'?'PDF':'مدمج'}</button>`).join('');
  const f = R.S.font;
  let body = '';
  if(src === 'pdf'){
    const blob = await R.idb.get('pdf:'+num);
    if(blob){
      const url = URL.createObjectURL(blob);
      body = `<iframe id="pdfv" class="pdfframe" src="${url}#page=${page}&zoom=page-width" style="min-height:calc(100dvh - 240px)"></iframe>
        <div class="note" style="margin-top:10px">لو المتصفح مش بينقلك للصفحة لوحدها، استخدم تمرير الملف. الأرقام هنا هي أرقام صفحات المجلد المطبوعة.</div>`;
    } else {
      body = `<div class="empty">ملف الـPDF مش موجود في المتصفح. <button class="btn green" data-go="#/files" style="margin-top:8px">استيراد</button></div>`;
    }
  } else if(src === 'word'){
    const txt = await pageText(num, page);
    body = fontBar(f) + `<div class="docbox" id="docbox" style="font-size:${f.size}px;color:${f.color}">${txt? esc(txt) : 'الصفحة دي مش موجودة في الملف المستورد. جرّب صفحة تانية أو استورد الملف كامل.'}</div>`;
  } else {
    body = fontBar(f) + `<div class="docbox rich" id="docbox" style="font-size:${f.size}px;color:${f.color}">${ev ? embeddedPageHtml(ev, num, page) : '<div class="empty">نص المجلد مش متاح دلوقتي.</div>'}</div>`;
  }

  return {
    title:`المجلد ${ar(num)} · صفحة ${ar(page)}`,
    back:'#/browse',
    html:`
      <div class="rtools">
        <div class="rnav">
          <button class="navbtn ${page<=1?'off':''}" id="prev" aria-label="الصفحة السابقة">
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </button>
          <input type="number" id="pg" min="1" max="${total}" value="${page}">
          <span class="rp">من ${ar(total)}</span>
          <button class="navbtn ${page>=total?'off':''}" id="next" aria-label="الصفحة التالية">
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </button>
        </div>
        <div class="rsrc">${chips}</div>
      </div>
      ${body}`,
    mount(view){
      if(R.needVolume) R.needVolume(num);
      const goPage = (p)=>{ R.go('#/read/'+num+'/'+Math.min(Math.max(1,p),total)); };
      view.querySelector('#prev').onclick = ()=> goPage(page-1);
      view.querySelector('#next').onclick = ()=> goPage(page+1);
      // سحب: شمال = الصفحة اللي بعدها، يمين = اللي قبلها (زي اتجاه الأسهم في RTL)
      const zone = view.querySelector('#docbox') || view;
      let sx=0, sy=0, tracking=false;
      zone.addEventListener('touchstart', e=>{
        if(e.touches.length!==1) return;
        sx = e.touches[0].clientX; sy = e.touches[0].clientY; tracking = true;
      }, {passive:true});
      zone.addEventListener('touchend', e=>{
        if(!tracking) return; tracking = false;
        const t = e.changedTouches[0]; if(!t) return;
        const dx = t.clientX - sx, dy = t.clientY - sy;
        if(Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy)*1.6){ goPage(dx < 0 ? page+1 : page-1); }
      }, {passive:true});
      view.addEventListener('keydown', e=>{
        if(e.key==='ArrowLeft') goPage(page+1);
        else if(e.key==='ArrowRight') goPage(page-1);
      });
      view.querySelector('#pg').onchange = (e)=> goPage(+e.target.value||1);
      view.querySelectorAll('[data-src]').forEach(c=>{
        c.onclick = ()=>{ R.S.pref.source = c.getAttribute('data-src'); R.save(); R.go('#/read/'+num+'/'+page); };
      });
      const box = view.querySelector('#docbox');
      if(box){
        view.querySelectorAll('[data-fs]').forEach(b=>{
          b.onclick = ()=>{ R.S.font.size = +b.getAttribute('data-fs'); R.save(); box.style.fontSize = R.S.font.size+'px';
            view.querySelectorAll('[data-fs]').forEach(x=>x.classList.toggle('on', x===b)); };
        });
        view.querySelectorAll('[data-fc]').forEach(s=>{
          s.onclick = ()=>{ R.S.font.color = s.getAttribute('data-fc'); R.save(); box.style.color = R.S.font.color;
            view.querySelectorAll('[data-fc]').forEach(x=>x.classList.toggle('on', x===s)); };
        });
      }
    }
  };
});

/* ---------------- library (تصفح وقراءة المجلدات) ---------------- */
R.register(/^\/browse$/, async ()=>{
  const meta = R.S.filesMeta || {};
  const w = await R.loadWord();
  const lastV = Object.keys(R.S.reading).sort((a,b)=>(R.S.reading[b]||0)-(R.S.reading[a]||0))[0];
  const lv = lastV ? VOLS[+lastV-1] : VOLS[0];
  const lp = lastV ? (R.S.reading[lastV]||1) : 1;
  const availCount = VOLS.filter(v=> meta['pdf:'+v.num] || (w && w.volumes[v.num-1]) || R.embeddedMeta(v.num)).length;
  const bmCount = Object.keys(R.S.bookmarks || {}).length;

  const cards = VOLS.map(v=>{
    const page = R.S.reading[v.num] || 0;
    const bm = (R.S.bookmarks && R.S.bookmarks[v.num] && R.S.bookmarks[v.num].length) || 0;
    const sub = page ? `وصلت إلى صفحة ${ar(page)}${bm?` • ${ar(bm)} علامة`:''}` : 'لم تبدأ بعد';
    return `<div class="lib-card" data-open="${v.num}">
      <div class="lib-badge">${ar(v.num)}</div>
      <div class="lib-tx"><div class="lib-t">${esc(v.title)}</div><div class="lib-s">${sub}</div></div>
      ${R.icon('file_upload',24,'lib-ic','var(--sub)')}
    </div>`;
  }).join('');

  return {
    title:'تصفح وقراءة المجلدات',
    back:'#/',
    html:`
      <button class="lib-cont" data-open="${lv.num}">
        ${R.icon('play_arrow',24,'play','#fff')}
        <span class="tx"><span class="t">أكمل القراءة</span>
        <span class="s">${esc(lv.title)} — صفحة ${ar(lp)}</span></span>
      </button>
      <div class="lib-meta">نسخة الويب ${(window.R && R.OFF && R.OFF.version) || '1.2'} • المجلدات المتاحة: ${ar(availCount)} من ${ar(VOLS.length)}${bmCount?` • ${ar(bmCount)} علامة مرجعية`:''}</div>
      <div class="lib-list">${cards}</div>`,
    mount(view){
      view.addEventListener('click', e=>{
        const b = e.target.closest('[data-open]'); if(!b) return;
        R.go('#/read/' + b.getAttribute('data-open'));
      });
    }
  };
});

/* ---------------- links (روابط مهمة) ---------------- */
const TELEGRAM = 'https://t.me/sawtiaat7';
function linkCard(){
  return `<a class="lnk" href="${TELEGRAM}" target="_blank" rel="noopener">
      ${R.icon('send',28,'li','#229ED9')}
      <span class="tx"><span class="t">صوتيات الجمع بين الصحيحين وملحقاته (تيليجرام)</span>
      <span class="u">${TELEGRAM}</span></span>
    </a>`;
}
R.register(/^\/links$/, ()=>({
  title:'روابط مهمة',
  back:'#/',
  html:`
    <div class="asec-t">الصوتيات والشروح وروابط أخرى</div>
    ${linkCard()}
    <div class="ahint" style="padding:10px 18px">هذه الروابط ثابتة من إعداد التطبيق، ولا يمكن إضافتها أو تعديلها أو حذفها.</div>`
}));

/* ---------------- merits (فضل حفظ السنة) ---------------- */
R.register(/^\/merits$/, ()=>({
  title:'فضل حفظ السنة',
  back:'#/',
  html:`
    <div class="mcard intro">برنامج دواوين السنة يجمع زوائد كتب السنة على الصحيحين مرتبة على الأبواب، وهو أنفع ما يعين على الإحاطة بالسنة بعد كتاب الله.</div>
    <div class="mcard">«مَنْ سَلَكَ طَرِيقًا يَبْتَغِي فِيهِ عِلْمًا سَهَّلَ اللهُ لَهُ طَرِيقًا إِلَى الْجَنَّةِ»<span class="src">رواه مسلم</span></div>
    <div class="mcard">«نَضَّرَ اللهُ امْرَأً سَمِعَ مِنِّي شَيْئًا فَبَلَّغَهُ كَمَا سَمِعَهُ»<span class="src">رواه الترمذي وقال: حسن صحيح</span></div>
    <div class="mcard">«بَلِّغُوا عَنِّي وَلَوْ آيَةً»<span class="src">رواه البخاري</span></div>
    <div class="mcard">«خَيْرُكُمْ مَنْ تَعَلَّمَ الْقُرْآنَ وَعَلَّمَهُ»<span class="src">رواه البخاري</span></div>
    <div class="mcard">«مَنْ حَفِظَ عَلَى أُمَّتِي أَرْبَعِينَ حَدِيثًا مِنْ أَمْرِ دِينِهَا بُعِثَ يَوْمَ الْقِيَامَةِ فَقِيهًا عَالِمًا»<span class="src">رواه ابن عبد البر وحسّنه جمع من أهل العلم</span></div>
    <div class="asec-t">روابط مهمة</div>
    ${linkCard()}
    <div style="height:20px"></div>`
}));

})();
