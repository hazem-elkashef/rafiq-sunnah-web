/* رفيق حفظ السنة — مصدر القراءة المدمج (تحميل مجلد بمجلد) */
window.RAFIQ_EMBEDDED = {
  version: 2,
  built: '2026-12-10',
  volumes: {"1":{"num":1,"pages":188,"hadiths":373,"quiz":368},"2":{"num":2,"pages":192,"hadiths":387,"quiz":387},"3":{"num":3,"pages":211,"hadiths":393,"quiz":376},"4":{"num":4,"pages":175,"hadiths":337,"quiz":335},"5":{"num":5,"pages":176,"hadiths":418,"quiz":378},"6":{"num":6,"pages":214,"hadiths":550,"quiz":532},"7":{"num":7,"pages":271,"hadiths":659,"quiz":619},"8":{"num":8,"pages":275,"hadiths":634,"quiz":601},"9":{"num":9,"pages":225,"hadiths":491,"quiz":484},"10":{"num":10,"pages":142,"hadiths":255,"quiz":244},"11":{"num":11,"pages":319,"hadiths":572,"quiz":536},"12":{"num":12,"pages":138,"hadiths":236,"quiz":233}},
  _loaded: {},
  load: function(n){
    var self = this;
    if(self._loaded[n]) return Promise.resolve(self._loaded[n]);
    return new Promise(function(res, rej){
      var s = document.createElement('script');
      s.src = 'pv' + n + '.js';
      s.onload = function(){ self._loaded[n] ? res(self._loaded[n]) : rej(new Error('ملف المجلد مش متاح')); };
      s.onerror = function(){ rej(new Error('مش قادر أحمّل نص المجلد ' + n)); };
      document.head.appendChild(s);
    });
  }
};
