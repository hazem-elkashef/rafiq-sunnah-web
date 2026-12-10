/* شاشات: من الراوي، الروابط، الإعدادات، تحميل الملفات، القراءة + تشغيل التطبيق */
(function(){
const R = window.R;
const {ar, esc, fmtDate, todayISO, key, statusOf} = R;
const VOLS = R.VOLS;

/* ---------------- narrator ---------------- */
R.register(/^\/narrator$/, ()=>{
  const tiles = VOLS.map(v=>`<button class="tile" data-vol="${v.num}">
      <span class="num">${ar(v.num)}</span>
      <span class="badge">${ar(v.quiz_count||0)} سؤال</span>
    </button>`).join('');
  const q = R.S.quiz;
  const tot = q.lastTotal||0;
  const pct = tot ? Math.min(100, Math.round((q.last||0)/tot*100)) : 0;
  return {
    title:'من الراوي',
    back:'#/',
    html:`
      <div class="note">اقرأ نص الحديث من غير سنده، واختار اسم الراوي الصح من أربع اختيارات. الأحاديث المستبعدة من الاختبار مش بتظهر هنا، لكنها موجودة زي ما هي في القراءة.</div>
      <div class="hint">اختر المجلد اللي عايز تتختبر فيه.</div>
      <div class="grid">${tiles}</div>
      <div class="card" style="margin-top:14px">
        <div class="spread"><div><div style="font-weight:700;font-size:14px;color:#2f3d2b">آخر جلسة</div>
        <div class="small muted" style="margin-top:4px">${ar(q.last||0)} صح من ${ar(tot)} سؤال</div></div>
        <span style="color:#b3bdb0;font-size:20px">‹</span></div>
        <div class="bar"><i style="width:${pct}%"></i></div>
      </div>`,
    mount(view){
      view.addEventListener('click', e=>{
        const t = e.target.closest('[data-vol]'); if(!t) return;
        R.go('#/narrator/'+t.getAttribute('data-vol'));
      });
    }
  };
});

/* ---------------- narrator quiz ---------------- */
const QS = {vol:null, order:[], i:0, right:0, done:false};
const SESSION = 10;
function shuffle(a){ for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); const t=a[i]; a[i]=a[j]; a[j]=t; } return a; }
function shortText(t){
  const s = String(t||'').replace(/\s+/g,' ').trim();
  return s.length > 300 ? s.slice(0,300).replace(/\s+\S*$/,'') + ' …' : s;
}

R.register(/^\/narrator\/(\d+)$/, async (n)=>{
  const num = +n;
  const v = VOLS[num-1];
  if(!v) return {title:'مجلد غير موجود', back:'#/narrator', html:'<div class="empty">المجلد غير موجود</div>'};
  const ev = await R.ensureVolume(num);
  const pool = [];
  if(ev){
    ev.pages.forEach(p=>{
      (p.h||[]).forEach(h=>{
        if(!h.x && h.s && (h.h || h.t)) pool.push({page:p.n, num:h.n, s:h.s, h:h.h||h.t, t:h.t});
      });
    });
  }
  if(!pool.length){
    return {title:'من الراوي · المجلد '+ar(num), back:'#/narrator',
      html:`<div class="empty">أسئلة المجلد ده مش متاحة دلوقتي.<br><button class="btn green" data-go="#/narrator" style="margin-top:8px">رجوع</button></div>`};
  }
  if(QS.vol !== num || QS.done){
    QS.vol = num; QS.order = shuffle(pool.map((_,i)=>i)); QS.i = 0; QS.right = 0; QS.done = false;
  }
  const cap = Math.min(SESSION, pool.length);

  return {
    title:'من الراوي · المجلد '+ar(num),
    back:'#/narrator',
    html:`<div class="qhead"><span>${esc(v.title)}</span><span id="qprog"></span></div><div id="qwrap"></div>`,
    mount(view){
      const wrap = view.querySelector('#qwrap');
      const prog = view.querySelector('#qprog');

      const finish = ()=>{
        if(QS.done) return;
        QS.done = true;
        R.S.quiz.last = QS.right;
        R.S.quiz.lastTotal = cap;
        R.save();
        prog.textContent = '';
        const pct = Math.round(QS.right/cap*100);
        wrap.innerHTML = `<div class="card" style="text-align:center">
          <div class="qdone">خلصت الجلسة</div>
          <div class="qscore">${ar(QS.right)} / ${ar(cap)}</div>
          <div class="small muted">${pct===100 ? 'ما شاء الله، كلهم صح' : pct>=60 ? 'تمام، وكمّل مراجعة' : 'الحفظ بالتكرار، جرّب تاني'}</div>
          <button class="btn green" id="again" style="margin-top:14px;width:100%">جلسة جديدة</button>
        </div>`;
        wrap.querySelector('#again').onclick = ()=>{ QS.done = true; R.render(); };
      };

      const paint = ()=>{
        if(QS.i >= cap){ finish(); return; }
        const q = pool[QS.order[QS.i]];
        const names = [...new Set(pool.map(x=>x.s).filter(n2=>n2 && n2!==q.s))];
        shuffle(names);
        const opts = shuffle([q.s].concat(names.slice(0,3)));
        prog.textContent = `سؤال ${ar(QS.i+1)} من ${ar(cap)}`;
        wrap.innerHTML = `
          <div class="qcard">
            <div class="qmeta">صفحة ${ar(q.page)}${q.num!=='' && q.num!=null ? ' · حديث '+ar(q.num) : ''}</div>
            <div class="qtext">${esc(shortText(q.h))}</div>
          </div>
          <div class="qopts">${opts.map((o,i)=>`<button class="qopt" data-o="${i}">${esc(o)}</button>`).join('')}</div>
          <div id="qfb"></div>`;
        let answered = false;
        wrap.querySelectorAll('[data-o]').forEach(b=>{
          b.onclick = ()=>{
            if(answered) return;
            answered = true;
            const chosen = opts[+b.getAttribute('data-o')];
            const ok = chosen === q.s;
            if(ok) QS.right++;
            R.S.quiz.answered = (R.S.quiz.answered||0) + 1;
            R.save();
            wrap.querySelectorAll('[data-o]').forEach(x=>{
              const o = opts[+x.getAttribute('data-o')];
              x.classList.add(o===q.s ? 'ok' : (o===chosen ? 'bad' : 'dim'));
              x.disabled = true;
            });
            const fb = wrap.querySelector('#qfb');
            fb.innerHTML = `<div class="qfb ${ok?'ok':'bad'}">${ok ? 'صح: ' : 'الراوي الصح: '}${esc(q.s)}</div>
              <button class="btn green" id="qnext" style="width:100%">${QS.i+1>=cap ? 'النتيجة' : 'السؤال اللي بعده'}</button>`;
            fb.querySelector('#qnext').onclick = ()=>{ QS.i++; paint(); };
          };
        });
      };
      paint();
    }
  };
});

/* ---------------- links ---------------- */
R.register(/^\/links$/, ()=>({
  title:'روابط مهمة',
  back:'#/',
  html:`
    <a class="linkrow" href="https://t.me/sawtiaat7" target="_blank" rel="noopener">
      <div><div class="lt">الصوتيات والشرح</div><div class="ls">t.me/sawtiaat7</div></div><span style="color:#b3bdb0">↗</span>
    </a>
    <a class="linkrow" href="https://rafiq-sunnah-apk.hazem-elkashef.workers.dev/rafiq.apk" target="_blank" rel="noopener">
      <div><div class="lt">تطبيق أندرويد</div><div class="ls">rafiq-sunnah-apk.hazem-elkashef.workers.dev</div></div><span style="color:#b3bdb0">↗</span>
    </a>
    <div class="note">الروابط دي بتتحدّث من ملف واحد في الكود، فبتتغيّر من غير ما حد ينزّل نسخة جديدة.</div>`
}));

/* ---------------- settings ---------------- */
R.register(/^\/settings$/, ()=>({
  title:'الإعدادات',
  back:'#/',
  html:`
    <div class="sect-t">تعديل الألوان</div>
    <div style="background:var(--card);border-radius:12px;overflow:hidden;margin-bottom:14px">
      <div class="srow"><div class="sl">لون المحفوظ</div><div class="si"><span class="colorpick" style="background:${R.S.colors.mem}"><input type="color" data-color="mem" value="${R.S.colors.mem}"></span></div></div>
      <div class="srow"><div class="sl">لون يحتاج مراجعة</div><div class="si"><span class="colorpick" style="background:${R.S.colors.rev}"><input type="color" data-color="rev" value="${R.S.colors.rev}"></span></div></div>
      <div class="srow"><div class="sl">لون غير المحفوظ</div><div class="si"><span class="colorpick" style="background:${R.S.colors.unm}"><input type="color" data-color="unm" value="${R.S.colors.unm}"></span></div></div>
    </div>

    <div class="sect-t">البيانات</div>
    <div style="background:var(--card);border-radius:12px;overflow:hidden;margin-bottom:14px">
      <div class="srow" data-go="#/files"><div><div class="sl">تحميل الملفات</div><div class="ss">ملف وورد واحد للـ١٢ مجلد، أو PDF لكل مجلد</div></div><div class="si">↓</div></div>
      <div class="srow" id="export"><div><div class="sl">تصدير بيانات المتابعة</div><div class="ss">ملف JSON بكل المحفوظ والمراجعات</div></div><div class="si">⇩</div></div>
      <div class="srow" id="reset"><div><div class="sl" style="color:var(--red)">تصفير كل بيانات المتابعة</div><div class="ss">مسح المحفوظ والمراجعات والقراءة</div></div><div class="si" style="color:var(--red)">↺</div></div>
    </div>

    <div class="sect-t">التنبيهات</div>
    <div style="background:var(--card);border-radius:12px;overflow:hidden;margin-bottom:14px">
      <div class="srow" style="opacity:.55;cursor:default"><div><div class="sl">تذكير يومي</div><div class="ss">مكانه محجوز — هيتفعّل في مرحلة تانية</div></div><div class="si"><span style="background:#e7e4d9;border-radius:12px;width:34px;height:20px;display:inline-block"></span></div></div>
    </div>

    <div class="sect-t">عن التطبيق</div>
    <div style="background:var(--card);border-radius:12px;overflow:hidden">
      <div class="srow"><div class="sl">النسخة</div><div class="si small muted">ويب v1.1</div></div>
      <div class="srow"><div class="sl">التخزين</div><div class="si small muted">على جهازك</div></div>
    </div>
    <div class="note">الآيفون مش بيسمح للموقع إنه يخزّن ٢٧٠ ميجا أوفلاين زي التطبيق، فملفات المجلدات بتتحمّل على جهازك مرة واحدة وبتفضل محفوظة في المتصفح. الحفظ والمراجعات كلها محفوظة على جهازك ومش بتخرج منه.</div>`,
  mount(view){
    view.addEventListener('input', e=>{
      const inp = e.target.closest('input[type=color]'); if(!inp) return;
      const k = inp.getAttribute('data-color');
      R.S.colors[k] = inp.value;
      inp.closest('.colorpick').style.background = inp.value;
      R.save(); R.applyColors();
    });
    view.querySelector('#export').onclick = ()=>{
      const blob = new Blob([JSON.stringify({app:'rafiq-web', exported:new Date().toISOString(), state:R.S}, null, 1)], {type:'application/json'});
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = 'rafiq-backup.json'; a.click();
      setTimeout(()=>URL.revokeObjectURL(a.href), 4000);
    };
    view.querySelector('#reset').onclick = ()=>{
      R.confirmBox('تصفير كل بيانات المتابعة', 'هيتشال كل المحفوظ والمراجعات ومواضع القراءة. الملفات المستوردة مش هتتشال. متأكد؟', 'امسح الكل', ()=>{
        R.S.pages = {}; R.S.reading = {}; R.S.quiz = {answered:0,last:0}; R.save();
        R.toast('اتصفّرت بيانات المتابعة'); R.render();
      }, true);
    };
  }
}));

/* ---------------- files (import) ---------------- */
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
  const wordInfo = word ? `<div class="small muted" style="margin-top:6px">${ar(word.volumes.length)} مجلد · ${ar(word.totalPages||0)} صفحة (مطابقة للفهرس)</div>` : '';
  const rows = VOLS.map(v=>{
    const f = meta['pdf:'+v.num];
    return `<div class="frowv">
      <div class="vbadge ${f?'on':'off'}">${ar(v.num)}</div>
      <div style="flex:1">
        <div class="ft">${esc(v.title)}</div>
        <div class="fs">${f? esc(f.name)+' · '+ar(v.pages)+' صفحة' : 'لم يُستورد بعد — اضغط واختر ملف PDF للمجلد ده'}</div>
      </div>
      <button class="icobtn ${f?'g':''}" data-pdf="${v.num}">${f?'☰':'↑'}</button>
    </div>`;
  }).join('');

  return {
    title:'تحميل الملفات',
    back:'#/settings',
    html:`
      <div class="note">في نسختنا في اختيارين: <b>ملف وورد واحد</b> بنعمله إحنا وبيتوزّع لوحده على الـ١٢ مجلد بالترتيب، أو <b>PDF لكل مجلد</b> بترفعه انت بالترتيب. وتقدر تحدد تقرأ وتراجع من أنهي مصدر.<br><br>شرط ملف الوورد: كل صفحة لازم تنتهي بعلامة <b>[[صفحة ١٢]]</b> بالأرقام العربية (رقم الصفحة نفسه)، وكل مجلد بعدد صفحاته في الفهرس (٢٤٠٧ صفحة في الـ١٢ مجلد). أي ملف علاماته ناقصة أو عدده مش مطابق بيترفض، ومفيش تقدير ولا تقسيم بالنِسب.</div>

      <div class="sect-t">ملف الوورد</div>
      <div style="background:var(--card);border-radius:12px;overflow:hidden;margin-bottom:14px">
        <div class="srow" id="word-btn">
          <div><div class="sl">${word? 'ملف الوورد مستورد' : 'استيراد ملف الوورد'}</div>
          <div class="ss">${word? esc(meta.word?meta.word.name:'ملف الوورد') : 'ملف واحد يتوزّع على الـ١٢ مجلد بالترتيب'}${wordInfo}</div></div>
          <div class="si">${word?'↺':'↑'}</div>
        </div>
        ${hasEmbedded()? `<div class="srow"><div><div class="sl">الملف المدمج</div><div class="ss">متاح جوه النسخة — مش محتاج استيراد</div></div><div class="si" style="color:var(--green)">✓</div></div>`:''}
        ${word? `<div class="srow" id="word-del"><div><div class="sl" style="color:var(--red)">حذف ملف الوورد</div><div class="ss">يمسح النص المستورد فقط</div></div><div class="si" style="color:var(--red)">✕</div></div>`:''}
      </div>

      <div class="sect-t">مصدر القراءة والمراجعة</div>
      <div style="background:var(--card);border-radius:12px;overflow:hidden;margin-bottom:14px">
        <div class="srow"><div class="sl">أقرأ وأراجع من</div><div class="si">
          <select id="src" style="border:0;background:#f1efe6;border-radius:8px;padding:8px;font-family:inherit;font-size:13px;color:#2f3d2b;font-weight:700">
            <option value="auto" ${R.S.pref.source==='auto'?'selected':''}>تلقائي (الأول المتاح)</option>
            <option value="embedded" ${R.S.pref.source==='embedded'?'selected':''}>الملف المدمج</option>
            <option value="word" ${R.S.pref.source==='word'?'selected':''}>ملف الوورد</option>
            <option value="pdf" ${R.S.pref.source==='pdf'?'selected':''}>ملفات PDF</option>
          </select></div></div>
      </div>

      <div class="sect-t">ملفات PDF لكل مجلد</div>
      ${rows}
      <div class="note">الملفات بتتحفظ في متصفحك على جهازك، ومش بتترفع لأي مكان. لو مسحت بيانات المتصفح بتروح معاها.</div>`,
    mount(view){
      view.querySelector('#word-btn').onclick = async ()=>{
        const f = await pickFile('.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document');
        if(!f) return;
        R.toast('جاري قراءة الملف وتوزيعه على المجلدات…');
        try{
          const paras = await R.docxParagraphs(f);
          const res = R.splitWordToVolumes(paras);
          if(!res.ok){
            R.confirmBox('الملف مرفوض', res.error, 'تمام', ()=>{}, false, true);
            return;
          }
          const payload = {name:f.name, at:todayISO(), totalPages:res.totalPages, volumes:res.volumes};
          await R.idb.put('word', payload);
          window.__wordVolumes = payload;
          R.S.filesMeta.word = {name:f.name, size:f.size, at:todayISO()};
          R.save();
          R.confirmBox('تم استيراد ملف الوورد',
            `اتقسم على ${ar(res.volumes.length)} مجلد و${ar(res.totalPages)} صفحة، وكل مجلد بعدد صفحاته في الفهرس.`,
            'تمام', ()=>{ R.render(); }, false, true);
        }catch(err){
          R.confirmBox('مش قادر أقرأ الملف', 'السبب: '+((err&&err.message)||'غير معروف')+'. الملف لازم يكون .docx (وورد ٢٠٠٧ أو أحدث).', 'تمام', ()=>{});
        }
      };
      const del = view.querySelector('#word-del');
      if(del) del.onclick = ()=>{
        R.confirmBox('حذف ملف الوورد','هيتشال النص المستورد من المتصفح. بيانات الحفظ والمراجعة مش هتتأثر.','احذف', async ()=>{
          await R.idb.del('word'); window.__wordVolumes = null;
          delete R.S.filesMeta.word; R.save(); R.toast('اتحذف ملف الوورد'); R.render();
        }, true);
      };
      view.querySelector('#src').onchange = (e)=>{ R.S.pref.source = e.target.value; R.save(); R.toast('اتحفظ مصدر القراءة'); };
      view.addEventListener('click', async e=>{
        const b = e.target.closest('[data-pdf]'); if(!b) return;
        const n = b.getAttribute('data-pdf');
        if(R.S.filesMeta['pdf:'+n]){ R.go('#/read/'+n); return; }
        const f = await pickFile('.pdf,application/pdf');
        if(!f) return;
        await R.idb.put('pdf:'+n, f);
        R.S.filesMeta['pdf:'+n] = {name:f.name, size:f.size, at:todayISO()};
        R.save(); R.toast('اتحفظ ملف المجلد '+ar(n)); R.render();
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
        ${[15,17,19,22,25].map(s=>`<button class="fsz ${s===f.size?'on':''}" data-fs="${s}">أ</button>`).join('')}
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
    let prev = 0;
    for(let p=page-1; p>=1; p--){ const x = ev.pages[p-1]; if(x && x.h && x.h.length){ prev = p; break; } }
    return `${head}<div class="empty" style="background:transparent">مفيش حديث بيبدأ في الصفحة دي — بتكون استكمال حديث من صفحة قبلها أو صفحة فاصلة.${prev?`<br><button class="btn ghost small" data-go="#/read/${num}/${prev}" style="margin-top:10px">آخر صفحة فيها حديث: ${ar(prev)}</button>`:''}</div>`;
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
        <button class="icobtn" id="prev">›</button>
        <input type="number" id="pg" min="1" max="${total}" value="${page}">
        <span class="rp">من ${ar(total)}</span>
        <button class="icobtn" id="next">‹</button>
        <span style="flex:1"></span>
        ${chips}
      </div>
      ${body}`,
    mount(view){
      const goPage = (p)=>{ R.go('#/read/'+num+'/'+Math.min(Math.max(1,p),total)); };
      view.querySelector('#prev').onclick = ()=> goPage(page-1);
      view.querySelector('#next').onclick = ()=> goPage(page+1);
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

/* ---------------- browse (volumes list) ---------------- */
R.register(/^\/browse$/, async ()=>{
  const meta = R.S.filesMeta || {};
  const w = await R.loadWord();
  const lastV = Object.keys(R.S.reading).sort((a,b)=>(R.S.reading[b]||0)-(R.S.reading[a]||0))[0];
  const lastTxt = lastV ? `${esc(VOLS[+lastV-1].title)} — صفحة ${ar(R.S.reading[lastV]||1)}` : 'ابدأ من المجلد الأول';
  const availCount = VOLS.filter(v=> meta['pdf:'+v.num] || (w && w.volumes[v.num-1]) || R.embeddedMeta(v.num)).length;
  const rows = VOLS.map(v=>{
    const pdf = meta['pdf:'+v.num];
    const word = w && w.volumes[v.num-1];
    const emb = R.embeddedMeta(v.num);
    const on = !!(pdf||word||emb);
    const sub = pdf ? `PDF مستورد · وصلت إلى صفحة ${ar(R.S.reading[v.num]||1)}`
      : word ? `من ملف الوورد · وصلت إلى صفحة ${ar(R.S.reading[v.num]||1)}`
      : emb ? `الملف المدمج · وصلت إلى صفحة ${ar(R.S.reading[v.num]||1)}`
      : 'لم يُستورد بعد — اضغط واختر ملف المجلد من هاتفك';
    return `<div class="frowv">
      <div class="vbadge ${on?'on':'off'}">${ar(v.num)}</div>
      <div style="flex:1">
        <div class="ft">${esc(v.title)}</div>
        <div class="fs">${sub}</div>
      </div>
      <button class="icobtn ${on?'g':''}" data-open="${v.num}">${on?'▶':'↑'}</button>
    </div>`;
  }).join('');
  return {
    title:'تصفح وقراءة المجلدات',
    back:'#/',
    html:`
      <button class="cta" data-open="${lastV||1}">
        <div class="cta-t">أكمل القراءة</div>
        <div class="cta-s">${lastTxt}</div>
        <span class="cta-a">▶</span>
      </button>
      <div class="hint" style="margin-top:12px">المجلدات المتاحة: ${ar(availCount)} من ${ar(VOLS.length)}<br>النسخة الخفيفة: اضغط على أي مجلد لاستيراد ملفه من هاتفك مرة واحدة، وبيتحفظ في المتصفح.</div>
      ${rows}`,
    mount(view){
      view.addEventListener('click', e=>{
        const b = e.target.closest('[data-open]'); if(!b) return;
        const n = b.getAttribute('data-open');
        const has = (R.S.filesMeta['pdf:'+n]) || (window.__wordVolumes && window.__wordVolumes.volumes[+n-1]) || R.embeddedMeta(n);
        if(has) R.go('#/read/'+n);
        else R.go('#/files');
      });
    }
  };
});

/* ---------------- boot ---------------- */
function boot(){
  R.initDrawer();
  R.applyColors();
  window.addEventListener('hashchange', ()=>R.render());
  if(!location.hash) location.hash = '#/';
  document.addEventListener('click', e=>{
    const g = e.target.closest('[data-go]');
    if(g && !e.target.closest('.drawer')){ e.preventDefault(); R.go(g.getAttribute('data-go')); }
  });
  if(/[?&]demo=1/.test(location.search) && !R.S.__demo){
    R.seedDemo(); R.S.__demo = true; R.save();
  }
  R.render();
  if('serviceWorker' in navigator && location.protocol.startsWith('http')){
    navigator.serviceWorker.register('sw.js').catch(()=>{});
  }
}
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
