/* رفيق حفظ السنة — لوحة الألوان المشتقة من الخلفية (tokens.md) */
(function(){
  const DAY=['#FFFFFF','#F8F2E4','#F2F2F0','#EDF3ED'];
  const NIGHT=['#0E1A14','#08110C'];
  const h2r=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
  const r2h=c=>'#'+c.map(x=>Math.round(Math.min(255,Math.max(0,x))).toString(16).padStart(2,'0')).join('').toUpperCase();
  const mix=(a,b,t)=>[0,1,2].map(i=>a[i]+(b[i]-a[i])*t);
  const lighten=(c,t)=>mix(c,[255,255,255],t);
  const darken=(c,t)=>mix(c,[0,0,0],t);
  const luma=c=>(0.299*c[0]+0.587*c[1]+0.114*c[2])/255;
  const KEY='rafiq_theme_v1';
  const DEF={mode:'day', bgDay:1, bgNight:0, mem:'#498D3A', miss:'#D32F2F', none:'#555555'};
  function load(){ try{ return Object.assign({},DEF,JSON.parse(localStorage.getItem(KEY)||'{}')); }catch(e){ return Object.assign({},DEF); } }
  function save(t){ try{ localStorage.setItem(KEY,JSON.stringify(t)); }catch(e){} }
  function isNight(t){
    if(t.mode==='night') return true;
    if(t.mode==='system') return !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
    return false;
  }
  function pal(t){
    const night=isNight(t);
    const bgHex = night? NIGHT[t.bgNight|0] : DAY[t.bgDay|0];
    const bg=h2r(bgHex);
    let card,row,line,text,sub,subStrong,mem,miss,none;
    if(!night){
      const w=luma(bg)>0.985;
      card = w?[255,255,255]:lighten(bg,0.85);
      row  = w?darken(bg,0.05):lighten(bg,0.50);
      line = darken(bg,0.10);
      text=[0x21,0x21,0x21]; sub=[0x75,0x75,0x75]; subStrong=darken(sub,0.45);
      mem=h2r(t.mem); miss=h2r(t.miss); none=h2r(t.none);
    }else{
      card=lighten(bg,0.09); row=lighten(bg,0.15); line=lighten(bg,0.20);
      text=[0xF1,0xF6,0xF2]; sub=[0xB9,0xC6,0xBC]; subStrong=lighten(sub,0.45);
      mem = (String(t.mem).toUpperCase()==='#498D3A')? h2r('#A8DDB0') : lighten(h2r(t.mem),0.45);
      miss= lighten(h2r(t.miss),0.30);
      none= lighten(h2r(t.none),0.55);
    }
    return {
      night, bg:bgHex, card:r2h(card), row:r2h(row), line:r2h(line),
      text:r2h(text), sub:r2h(sub), subStrong:r2h(subStrong),
      mem:r2h(mem), miss:r2h(miss), none:r2h(none),
      mem12:r2h(mix(card,mem,0.12)), miss12:r2h(mix(card,miss,0.12)),
      mem16:r2h(mix(card,mem,0.16)), miss16:r2h(mix(card,miss,0.16)),
      mem2e:r2h(mix(card,mem,0.18)),
      onMem: r2h(mix(card,mem,0.12))
    };
  }
  function apply(){
    const t=load(), p=pal(t), r=document.documentElement.style;
    r.setProperty('--bg',p.bg); r.setProperty('--card',p.card); r.setProperty('--row',p.row); r.setProperty('--line',p.line);
    r.setProperty('--text',p.text); r.setProperty('--sub',p.sub); r.setProperty('--sub-strong',p.subStrong);
    r.setProperty('--mem',p.mem); r.setProperty('--miss',p.miss); r.setProperty('--none',p.none);
    r.setProperty('--mem12',p.mem12); r.setProperty('--miss12',p.miss12);
    r.setProperty('--mem16',p.mem16); r.setProperty('--miss16',p.miss16); r.setProperty('--mem2e',p.mem2e);
    r.setProperty('--on-mem',p.onMem);
    document.documentElement.setAttribute('data-night', p.night?'1':'0');
    const mt=document.querySelector('meta[name=theme-color]'); if(mt) mt.setAttribute('content',p.card);
  }
  window.T = {
    DEF, load, save, pal, apply, isNight,
    set(o){ const t=Object.assign(load(),o); save(t); apply(); return t; },
    current(){ return load(); }
  };
  apply();
  if(window.matchMedia){
    const mq=window.matchMedia('(prefers-color-scheme: dark)');
    const fn=()=>{ if(load().mode==='system') apply(); };
    if(mq.addEventListener) mq.addEventListener('change',fn); else if(mq.addListener) mq.addListener(fn);
  }
})();
