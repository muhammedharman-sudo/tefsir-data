/* 7c-kutuphane-duzenle.js — Kütüphane: kitap düzenleme modu (metin, paragraf, iç içe başlık) + GitHub'a kaydetme.
 *
 * İlkeler
 *  - Yalnız KULLANICININ yaptığı değişiklik dosyaya yazılır; dokunulmayan satırlar bayt bayt aynı kalır.
 *  - Başlıklar dosyada satır başında "#1 ", "#2 " … "#5 " (1 = ana başlık, 2 = alt başlık …) ile saklanır.
 *    Okuyucuda bu işaret görünmez (7a-kutuphane-parser.js başlık olarak okur).
 *  - Hızlı: değişiklik önce ekranda ve telefonda (taslak) uygulanır; yeniden ayrıştırma ve GitHub'a yükleme
 *    arka planda yapılır. Kayıttan sonra kitap yeniden indirilmez.
 *  - Yalnız "düzgün" satırlı kitaplar (her paragraf tek satır, aralarında boş satır) düzenlenir.
 * Gerekir: 7-kutuphane.js (window.KutIc), 5-tefsir-github-sync.js (_githubPathFromUrl, _tazeUrl)
 */
(function () {
  'use strict';

  const IC = () => window.KutIc;
  const $ = (id) => document.getElementById(id);
  function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined && text !== null) e.textContent = text; return e; }

  // ── Telefondaki taslak deposu (kitabın ham metni) ───────────
  let _db = null;
  function dbAc() {
    return new Promise((res, rej) => {
      if (_db) return res(_db);
      if (!window.indexedDB) return rej(new Error('IndexedDB yok'));
      const r = indexedDB.open('kutDuzenleDB', 1);
      r.onupgradeneeded = (e) => { const d = e.target.result; if (!d.objectStoreNames.contains('ham')) d.createObjectStore('ham', { keyPath: 'url' }); };
      r.onsuccess = (e) => { _db = e.target.result; res(_db); };
      r.onerror = (e) => rej(e.target.error);
    });
  }
  async function tGet(url) { try { const d = await dbAc(); return await new Promise((res) => { const q = d.transaction('ham', 'readonly').objectStore('ham').get(url); q.onsuccess = () => res(q.result); q.onerror = () => res(null); }); } catch (e) { return null; } }
  async function tPut(v) { try { const d = await dbAc(); await new Promise((res) => { const t = d.transaction('ham', 'readwrite'); t.objectStore('ham').put(v); t.oncomplete = res; t.onerror = res; t.onabort = res; }); } catch (e) {} }

  function bildir(m, uzun) {
    try {
      const t = el('div', 'kb-toast acik', m);
      document.body.appendChild(t);
      setTimeout(() => t.remove(), uzun ? 5200 : 2600);
    } catch (e) {}
  }

  // ── Durum ───────────────────────────────────────────────────
  // D: { url, ad, R:[ham satırlar], eol, map:[[r0,r1]…] (paras ile paralel), ayr, surum, kaydedilen, kaydediyor, sha, mod }
  let D = null;
  let tasZaman = null;

  const SHY = /­/g;
  const goruntu = (s) => s.replace(SHY, '').replace(/[ \t]+/g, ' ').trim();
  const HASH = /^#([1-5]) +(\S.*)$/;
  const PF = '%%paragraf-satirli';   // paragraf satırlı kitap işareti (7a-kutuphane-parser.js)

  function ayr() { return D.ayr; }
  function haritaKur() {
    const LR = [];
    D.R.forEach((l, i) => { if (l.trim() && l.trim() !== PF) LR.push(i); });
    D.map = D.ayr.paras.map((p) => (p.li ? [LR[p.li[0]], LR[p.li[1]]] : null));
  }
  function lvDoldur() {
    D.ayr.paras.forEach((p) => {
      if (p.k === 'h' && !p.lv) { const h = D.ayr.heads[p.hid]; p.lv = h ? h.lv : 2; p.sayfa = h ? h.sayfa : null; }
    });
  }
  function basliklariYenile() {
    const heads = [];
    D.ayr.paras.forEach((p, pi) => {
      if (p.k === 'h') { p.hid = heads.length; heads.push({ id: p.hid, pi, lv: p.lv || 2, t: p.t, sayfa: p.sayfa || null }); }
      else delete p.hid;
    });
    D.ayr.heads = heads;
  }
  function ham() { return D.R.join(D.eol); }
  function ham1(pi) { return D.R.slice(D.map[pi][0], D.map[pi][1] + 1).map((s) => s.trim()).join(' '); }
  function duzMetin(pi) { const s = ham1(pi); const m = /^#[1-5] +/.exec(s); return m ? s.slice(m[0].length) : s; }
  function kitapta_elle_baslik_var() { return D.ayr.paras.some((p) => p.mk); }

  // pi numaralı paragrafı verilen parçalarla değiştirir. parcalar boşsa paragraf silinir.
  // parça: { t: ham metin (işaretsiz), lv: 0 (düz) | 1..5 (başlık) }
  function uygula(pi, parcalar) {
    const m = D.map[pi];
    const eski = D.ayr.paras[pi];
    const yeniR = [];
    const yeniMap = [];
    parcalar.forEach((x, i) => {
      if (i > 0) yeniR.push('');
      const r = m[0] + yeniR.length;
      yeniMap.push([r, r]);
      yeniR.push((x.lv ? '#' + x.lv + ' ' : '') + x.t);
    });
    let bit = m[1];
    if (!parcalar.length && D.R[bit + 1] !== undefined && D.R[bit + 1].trim() === '') bit++;   // silince ardındaki boş satır da gider
    const eskiSay = bit - m[0] + 1;
    const delta = yeniR.length - eskiSay;
    D.R.splice(m[0], eskiSay, ...yeniR);
    const yp = parcalar.map((x) => ({ t: goruntu(x.t), k: x.lv ? 'h' : 'p', li: null, sg: eski.sg, at: [], fn: [], mk: x.lv ? 1 : 0, lv: x.lv || 0 }));
    D.ayr.paras.splice(pi, 1, ...yp);
    D.map.splice(pi, 1, ...yeniMap);
    for (let j = pi + yp.length; j < D.map.length; j++) if (D.map[j]) D.map[j] = [D.map[j][0] + delta, D.map[j][1] + delta];
    const fark = yp.length - 1;
    D.ayr.atifler = D.ayr.atifler.filter((a) => a.pi !== pi).map((a) => (a.pi !== null && a.pi !== undefined && a.pi > pi) ? Object.assign({}, a, { pi: a.pi + fark }) : a);
    basliklariYenile();
  }

  // Elle başlık işareti henüz yoksa, mevcut (içindekilerden bulunan) başlıkları '#n ' ile sabitler;
  // aksi halde ilk elle başlık eklenince otomatik bulunanlar kaybolurdu.
  function sabitle() {
    if (kitapta_elle_baslik_var()) return;
    for (let pi = 0; pi < D.ayr.paras.length; pi++) {
      const p = D.ayr.paras[pi];
      if (p.k !== 'h' || p.mk || !D.map[pi]) continue;
      uygula(pi, [{ t: ham1(pi), lv: p.lv || 2 }]);
    }
  }

  function degisti(pi) {
    D.surum++;
    taslakKaydetSoz();
    pilGuncelle();
    const n = D.ayr.paras.length;
    IC().okumaCiz(Math.max(0, Math.min(pi, n - 1)), false);
    pilGuncelle();
  }
  function taslakKaydetSoz() {
    clearTimeout(tasZaman);
    tasZaman = setTimeout(() => { if (D) tPut({ url: D.url, ham: ham(), sha: D.sha || null, kirli: D.surum !== D.kaydedilen ? 1 : 0, tarih: Date.now() }); }, 1200);
  }

  // ── İşlemler ────────────────────────────────────────────────
  function parcala(t, lv) {      // metindeki satır sonları paragraf ayırır
    const p = t.split(/\n+/).map((x) => x.replace(/\s+/g, ' ').trim()).filter(Boolean);
    return p.map((x, i) => ({ t: x, lv: i === 0 ? lv : 0 }));
  }
  function islemMetin(pi, ta) {
    const p = D.ayr.paras[pi];
    const yeni = ta.value;
    if (yeni.trim() === duzMetin(pi) && !/\n/.test(yeni.trim())) return false;
    const lv = p.k === 'h' ? (p.lv || 2) : 0;
    if (lv) sabitle();
    const parcalar = parcala(yeni, lv);
    uygula(pi, parcalar);
    return pi;
  }
  function islemBol(pi, ta) {
    const t = ta.value, a = ta.selectionStart;
    const once = t.slice(0, a).trim(), sonra = t.slice(a).trim();
    if (!once || !sonra) { bildir('Bölmek için imleci metnin içine koyun.'); return false; }
    const p = D.ayr.paras[pi];
    const lv = p.k === 'h' ? (p.lv || 2) : 0;
    if (lv) sabitle();
    uygula(pi, [{ t: once.replace(/\s+/g, ' '), lv }, { t: sonra.replace(/\s+/g, ' '), lv: 0 }]);
    return pi;
  }
  function islemBirlestir(pi) {
    if (pi < 1) { bildir('Üstte paragraf yok.'); return false; }
    const a = D.ayr.paras[pi - 1], b = D.ayr.paras[pi];
    if (a.k !== 'p' || b.k !== 'p') { bildir('Başlıkla birleştirilmez.'); return false; }
    if (!D.map[pi - 1] || !D.map[pi]) return false;
    const metin = ham1(pi - 1) + ' ' + ham1(pi);
    uygula(pi, []);
    uygula(pi - 1, [{ t: metin, lv: 0 }]);
    return pi - 1;
  }
  function islemSil(pi) {
    if (!confirm('Bu paragraf silinsin mi?')) return false;
    uygula(pi, []);
    return pi;
  }
  function islemBaslik(pi, ta, n) {
    sabitle();
    const t = ta.value, a = ta.selectionStart, b = ta.selectionEnd;
    const p = D.ayr.paras[pi];
    const eskiLv = p.k === 'h' ? (p.lv || 2) : 0;
    const sec = t.slice(a, b).replace(/\s+/g, ' ').trim();
    if (a !== b && sec) {
      const once = t.slice(0, a).replace(/\s+/g, ' ').trim(), sonra = t.slice(b).replace(/\s+/g, ' ').trim();
      const par = [];
      let basPi = pi;
      if (once) par.push({ t: once, lv: eskiLv });
      par.push({ t: sec, lv: n });
      if (sonra) par.push({ t: sonra, lv: eskiLv });
      uygula(pi, par);
      return basPi;
    }
    const tum = t.replace(/\s+/g, ' ').trim();
    if (!tum) return false;
    uygula(pi, [{ t: tum, lv: n }]);
    return pi;
  }
  function islemBaslikDegil(pi, ta) {
    sabitle();
    const tum = ta.value.replace(/\s+/g, ' ').trim();
    uygula(pi, [{ t: tum, lv: 0 }]);
    return pi;
  }

  // ── Paragraf düzenleyici ────────────────────────────────────
  function duzenleyiciAc(pi) {
    if (!D || !D.map[pi]) { bildir('Bu satır düzenlenemez.'); return; }
    const p = D.ayr.paras[pi];
    const kap = el('div', 'kd-ed');
    const bas = p.k === 'h' ? '🔖 Başlık (seviye ' + (p.lv || 2) + ')' : '¶ Paragraf ' + (pi + 1);
    kap.appendChild(el('div', 'kd-ed-ipucu', bas + ' — metni düzeltin; satır sonu = yeni paragraf'));
    const ta = el('textarea', 'kd-ta');
    ta.value = duzMetin(pi);
    ta.rows = Math.min(14, Math.max(5, Math.ceil(ta.value.length / 36)));
    ta.spellcheck = false;
    kap.appendChild(ta);

    const sat1 = el('div', 'kd-sat');
    const dugme = (yaz, cls, f) => { const b = el('button', 'kd-b ' + (cls || ''), yaz); b.type = 'button'; b.onclick = f; return b; };
    const bitir = (sonuc) => { if (sonuc === false) return; IC().sheetKapat(); degisti(sonuc); };
    sat1.appendChild(dugme('💾 Uygula', 'kd-ana', () => { const r = islemMetin(pi, ta); if (r === false) { IC().sheetKapat(); return; } bitir(r); }));
    sat1.appendChild(dugme('✂️ İmleçten böl', '', () => bitir(islemBol(pi, ta))));
    kap.appendChild(sat1);

    const sat2 = el('div', 'kd-sat');
    sat2.appendChild(dugme('⤴ Üsttekiyle birleştir', '', () => bitir(islemBirlestir(pi))));
    sat2.appendChild(dugme('🗑 Sil', 'kd-sil', () => bitir(islemSil(pi))));
    kap.appendChild(sat2);
    { const sat5 = el('div', 'kd-sat'); sat5.appendChild(dugme('📄 Bölümü düz metin olarak düzenle', '', () => { IC().sheetKapat(); duzMetinAc(pi); })); kap.appendChild(sat5); }

    kap.appendChild(el('div', 'kd-ed-ipucu', 'Başlık yap — metinde bir yer seçiliyse yalnız seçimi, değilse tüm paragrafı (1 = ana, 2 = alt …):'));
    const sat3 = el('div', 'kd-sat');
    for (let n = 1; n <= 5; n++) sat3.appendChild(dugme(String(n), 'kd-n' + (p.k === 'h' && p.lv === n ? ' kd-aktif' : ''), () => bitir(islemBaslik(pi, ta, n))));
    kap.appendChild(sat3);
    if (p.k === 'h') {
      const sat4 = el('div', 'kd-sat');
      sat4.appendChild(dugme('Başlık değil, düz metin yap', '', () => bitir(islemBaslikDegil(pi, ta))));
      kap.appendChild(sat4);
    }
    IC().sheetAc('Düzenle', kap);
  }

  // ── Bölümü düz metin olarak düzenle ─────────────────────────
  // Dokunulan paragrafın bölümü (başlıktan sonraki başlığa kadar, en çok ~60 paragraf) tek metin kutusunda açılır.
  // Paragraflar boş satırla ayrılır; başlıklar "#2 " gibi işaretle başlar. Yalnız DEĞİŞEN kısım dosyaya yazılır:
  // baştaki ve sondaki aynı kalan paragraflara dokunulmaz.
  function aralikBul(pi) {
    const P = D.ayr.paras; let bas = pi;
    while (bas > 0 && P[bas].k !== 'h') bas--;
    if (pi - bas > 40) bas = Math.max(0, pi - 5);
    let son = pi + 1;
    while (son < P.length && P[son].k !== 'h' && son - bas < 60) son++;
    let say = 0, e = bas;
    while (e < son) { say += (P[e].t || '').length; if (say > 20000 && e > pi) break; e++; }
    son = Math.min(son, e);
    for (let j = bas; j < son; j++) if (!D.map[j]) return null;
    return [bas, son];
  }
  const satirMetin = (pi) => { const p = D.ayr.paras[pi]; return (p.k === 'h' ? '#' + (p.lv || 2) + ' ' : '') + duzMetin(pi); };
  function duzMetinAc(pi) {
    const ar = aralikBul(pi); if (!ar) { bildir('Bu bölüm düz metin olarak düzenlenemez.'); return; }
    const [a, b] = ar; const eski = [];
    for (let j = a; j < b; j++) eski.push(satirMetin(j));
    const kap = el('div', 'kd-ed');
    kap.appendChild(el('div', 'kd-ed-ipucu', '📄 Düz metin — ' + (a + 1) + '–' + b + '. paragraflar. Paragraflar boş satırla ayrılır; satır başındaki #1…#5 başlık işaretidir (silersen düz metin olur).'));
    const ta = el('textarea', 'kd-ta'); ta.value = eski.join('\n\n'); ta.rows = 16; ta.spellcheck = false; ta.style.minHeight = '45vh';
    kap.appendChild(ta);
    const sat = el('div', 'kd-sat');
    const uyg = el('button', 'kd-b kd-ana', '💾 Uygula'); uyg.type = 'button';
    uyg.onclick = () => {
      const yeni = ta.value.split(/\n\s*\n+/).map((x) => x.replace(/\s*\n\s*/g, ' ').replace(/[ \t]+/g, ' ').trim()).filter(Boolean);
      // ortak baş ve son paragrafları at
      let i0 = 0; while (i0 < eski.length && i0 < yeni.length && eski[i0] === yeni[i0]) i0++;
      let e1 = eski.length, y1 = yeni.length; while (e1 > i0 && y1 > i0 && eski[e1 - 1] === yeni[y1 - 1]) { e1--; y1--; }
      if (i0 === e1 && i0 === y1) { IC().sheetKapat(); return; }
      sabitle();
      const parca = yeni.slice(i0, y1).map((x) => { const m = /^#([1-5]) +(\S[\s\S]*)$/.exec(x); return m ? { t: m[2], lv: +m[1] } : { t: x, lv: 0 }; });
      const bas = a + i0, say = e1 - i0;
      if (say === 0) {                    // yalnız ekleme: önceki paragrafın sonuna ekle
        if (bas === 0) { uygula(0, parca.concat([{ t: ham1(0).replace(/^#[1-5] +/, ''), lv: D.ayr.paras[0].k === 'h' ? (D.ayr.paras[0].lv || 2) : 0 }])); }
        else { const o = bas - 1; const p0 = D.ayr.paras[o]; uygula(o, [{ t: duzMetin(o), lv: p0.k === 'h' ? (p0.lv || 2) : 0 }].concat(parca)); }
      } else {
        uygula(bas, parca);                              // ilk eski paragraf yeni parçalarla değişir (parça yoksa silinir)
        const ilk = bas + parca.length;                  // kalan eski paragrafların yeni başlangıç indeksi
        for (let k = say - 2; k >= 0; k--) uygula(ilk + k, []);   // sondan başa sil
      }
      IC().sheetKapat(); degisti(Math.max(0, bas));
    };
    sat.appendChild(uyg);
    const gv = el('button', 'kd-b', 'Vazgeç'); gv.type = 'button'; gv.onclick = () => IC().sheetKapat(); sat.appendChild(gv);
    kap.appendChild(sat);
    IC().sheetAc('Düz metin düzenle', kap);
  }

  // ── Tıklama yakalama (düzenleme modu açıkken) ───────────────
  function tikla(ev) {
    if (!D || !D.mod || !IC().K.acik || IC().K.acik.url !== D.url) return;
    const e = ev.target.closest && ev.target.closest('.kut-p,.kut-h');
    if (!e || e.dataset.pi === undefined) return;
    ev.preventDefault(); ev.stopImmediatePropagation();
    duzenleyiciAc(parseInt(e.dataset.pi, 10));
  }

  // ── Alt şerit: durum + Kaydet ───────────────────────────────
  function pilKur() {
    let p = $('kd-pil');
    if (p) return p;
    p = el('div', 'kd-pil'); p.id = 'kd-pil';
    const durum = el('span', 'kd-durum'); durum.id = 'kd-durum'; p.appendChild(durum);
    const k = el('button', 'kd-b kd-ana', '💾 Kaydet'); k.id = 'kd-kaydet'; k.type = 'button'; k.onclick = () => kaydet();
    const b = el('button', 'kd-b', 'Bitir'); b.type = 'button'; b.onclick = () => kapat();
    p.appendChild(k); p.appendChild(b);
    document.body.appendChild(p);
    return p;
  }
  function pilGuncelle() {
    const p = $('kd-pil');
    if (!p) return;
    if (!D || !D.mod || !IC().K.acik || IC().K.acik.url !== D.url) { p.style.display = 'none'; return; }
    p.style.display = 'flex';
    const kirli = D.surum !== D.kaydedilen;
    $('kd-durum').textContent = D.kaydediyor ? '⏳ Kaydediliyor…' : (kirli ? '✏️ Kaydedilmedi' : '✅ Kayıtlı');
    $('kd-kaydet').disabled = !!D.kaydediyor || !kirli;
  }
  setInterval(() => { try { pilGuncelle(); } catch (e) {} }, 1000);

  // ── Aç / kapat ──────────────────────────────────────────────
  async function ac() {
    const K = IC().K;
    if (!K.acik) return;
    if (D && D.url === K.acik.url && D.mod) { kapat(); return; }
    if (D && D.url !== K.acik.url && D.surum !== D.kaydedilen && !confirm('Önceki kitapta kaydedilmemiş değişiklik var; telefonda taslak olarak duruyor. Devam edilsin mi?')) return;
    const sertti = !!(K.acik.ayr.rapor && K.acik.ayr.rapor.sertSatir);
    if (sertti && !confirm('Bu kitapta her satır sert kırılmış (paragraflar satır satır). Düzenleyebilmek için paragrafların tek satır olarak, aralarında boş satırla yazılması gerekir.\n\n• Hiçbir kelime/harf eklenmez ya da silinmez; yalnız satır sonları birleştirilir.\n• Okuma görünümü, başlıklar, dipnotlar ve notlarınızın yerleri aynı kalır.\n• Dosyanın ilk satırına görünmeyen bir işaret (%%paragraf-satirli) yazılır.\n• Değişiklik ancak “Kaydet”e basınca GitHub\'a gider; önceki hâli GitHub geçmişinde durur.\n\nDönüştürülüp düzenleme açılsın mı?')) return;
    const url = K.acik.url, ad = K.acik.ad;
    bildir('✏️ Düzenleme hazırlanıyor…');
    let metin = null, sha = null, taslak = await tGet(url);
    if (taslak && taslak.kirli && confirm('Bu kitapta kaydedilmemiş düzenlemeleriniz var.\n\nTamam: kaldığınız yerden devam\nİptal: GitHub\'daki güncel sürümle başla (taslak silinir)')) {
      metin = taslak.ham; sha = taslak.sha || null;
    } else {
      try {
        const r = await fetch(_tazeUrl(url), { cache: 'no-store' });
        if (!r.ok) throw new Error('HTTP ' + r.status);
        metin = await r.text();
      } catch (e) { bildir('❌ Kitap indirilemedi: ' + e.message, true); return; }
    }
    const eol = metin.indexOf('\r\n') >= 0 ? '\r\n' : '\n';
    const R = metin.replace(/\r\n?/g, '\n').split('\n');
    let a = K.acik.ayr;
    const bos = R.filter((l) => l.trim() && l.trim() !== PF).length;
    if (a.satirSayisi !== bos || (taslak && taslak.kirli && metin === taslak.ham)) {
      bildir('Kitap yeniden ayrıştırılıyor…');
      try { a = await IC().ayristir(metin); } catch (e) { bildir('❌ Ayrıştırılamadı: ' + e.message, true); return; }
      K.acik.ayr = a;
    }
    let donusturuldu = false;
    if (a.rapor && a.rapor.sertSatir) {
      // Sert satırlı kitabı paragraf satırlıya çevir; sonucu yeniden ayrıştırıp paragraf/başlık/dipnot AYNEN korunuyor mu doğrula
      bildir('Paragraflar birleştiriliyor…');
      try {
        const yeniR = window.KTP.paragrafliYap(R, a);
        const b = await IC().ayristir(yeniR.join('\n'));
        const ayni = (x, y) => JSON.stringify(x) === JSON.stringify(y);
        const guvenli = b && b.rapor && !b.rapor.sertSatir && b.rapor.paragrafSatirli
          && ayni(a.paras.map((q) => [q.k, q.t]), b.paras.map((q) => [q.k, q.t]))
          && ayni(a.heads.map((h) => [h.t, h.lv, h.pi]), b.heads.map((h) => [h.t, h.lv, h.pi]))
          && ayni(Object.keys(a.fns).sort().map((x) => [x, a.fns[x].t]), Object.keys(b.fns).sort().map((x) => [x, b.fns[x].t]))
          && a.atifler.length === b.atifler.length;
        if (!guvenli) { alert('Bu kitapta otomatik dönüştürme güvenli değil (paragraf yapısı birebir korunamadı). Kitapta hiçbir değişiklik yapılmadı.'); return; }
        R.length = 0; yeniR.forEach((x) => R.push(x)); a = b; K.acik.ayr = b; donusturuldu = true;
      } catch (e) { bildir('❌ Dönüştürülemedi: ' + e.message, true); return; }
    }
    if (a.rapor && a.rapor.sertSatir) { alert('Bu kitap satır satır sert kırılmış; düzenleme için uygun değil.'); return; }
    D = { url, ad, R, eol, ayr: a, map: [], surum: (donusturuldu || (taslak && taslak.kirli && metin === taslak.ham)) ? 1 : 0, kaydedilen: 0, kaydediyor: false, sha, mod: true };
    lvDoldur(); haritaKur();
    const ok = $('kut-okuma');
    ok.classList.add('kd-mod');
    if (!ok._kdDinleyici) { ok.addEventListener('click', tikla, true); ok._kdDinleyici = true; }
    IC().okumaCiz(K.acik.mevcutPi || 0, false);
    pilKur(); pilGuncelle();
    if (donusturuldu) { taslakKaydetSoz(); bildir('✅ Paragraf satırlı yapıldı (kaydedilmedi). Düzenleyip “Kaydet”e basın.', true); }
    else bildir('✏️ Düzenleme açık — bir paragrafa dokunun');
  }

  async function kapat() {
    if (!D) return;
    const ok = $('kut-okuma');
    if (ok) ok.classList.remove('kd-mod');
    D.mod = false;
    pilGuncelle();
    if (D.surum !== D.kaydedilen) {
      if (confirm('Kaydedilmemiş değişiklikler var. Şimdi GitHub\'a kaydedilsin mi?\n\n(İptal: telefonda taslak olarak kalır, sonra kaydedebilirsiniz.)')) kaydet();
      else { await tPut({ url: D.url, ham: ham(), sha: D.sha || null, kirli: 1, tarih: Date.now() }); bildir('Taslak telefonda saklandı.'); }
    }
  }

  // ── GitHub'a kaydet ─────────────────────────────────────────
  function b64(metin) {
    return new Promise((res, rej) => {
      const fr = new FileReader();
      fr.onload = () => res(String(fr.result).split(',')[1] || '');
      fr.onerror = () => rej(fr.error);
      fr.readAsDataURL(new Blob([metin]));
    });
  }
  const ZORLA = (yol) => yol.split('/').map(encodeURIComponent).join('/');
  async function shaBul(yol) {
    const token = localStorage.getItem('github_pat'), repo = localStorage.getItem('github_repo');
    const bas = { 'Authorization': 'token ' + token, 'Accept': 'application/vnd.github+json' };
    const i = yol.lastIndexOf('/');
    if (i > 0) {   // klasör listesi: dosya içeriğini indirmeden sha verir
      try {
        const r = await fetch('https://api.github.com/repos/' + repo + '/contents/' + ZORLA(yol.slice(0, i)) + '?_=' + Date.now(), { headers: bas });
        if (r.ok) { const l = await r.json(); const f = Array.isArray(l) && l.find((x) => x.path === yol); if (f) return f.sha; }
      } catch (e) {}
    }
    const r = await fetch('https://api.github.com/repos/' + repo + '/contents/' + ZORLA(yol) + '?_=' + Date.now(), { headers: bas });
    if (r.status === 404) return null;
    if (!r.ok) throw new Error('Dosya bilgisi alınamadı (' + r.status + ')');
    return (await r.json()).sha;
  }
  async function yukle(yol, icerik, sha) {
    const token = localStorage.getItem('github_pat'), repo = localStorage.getItem('github_repo');
    if (!token || !repo) throw new Error('GitHub token/repo ayarlı değil (Daha → GitHub Token Ayarla).');
    const govde = { message: 'Kitap düzenlendi: ' + yol.split('/').pop(), content: await b64(icerik) };
    if (sha) govde.sha = sha;
    return fetch('https://api.github.com/repos/' + repo + '/contents/' + ZORLA(yol), {
      method: 'PUT',
      headers: { 'Authorization': 'token ' + token, 'Accept': 'application/vnd.github+json', 'Content-Type': 'application/json' },
      body: JSON.stringify(govde)
    });
  }

  async function kaydet() {
    if (!D || D.kaydediyor || D.surum === D.kaydedilen) return;
    const d = D;
    d.kaydediyor = true; pilGuncelle();
    const surum = d.surum;
    const metin = ham();
    try {
      await tPut({ url: d.url, ham: metin, sha: d.sha || null, kirli: 1, tarih: Date.now() });   // önce telefona sağlama
      const yol = _githubPathFromUrl(d.url);
      if (!yol) throw new Error('Dosya yolu bağlantıdan çözülemedi.');
      // ayrıştırma (worker) ve sha bulma aynı anda
      const [yeniAyr, sha0] = await Promise.all([
        IC().hamIsle(d.url, d.ad, metin),
        d.sha ? Promise.resolve(d.sha) : shaBul(yol)
      ]);
      let r = await yukle(yol, metin, sha0);
      if (r.status === 409 || r.status === 422) { const sha1 = await shaBul(yol); r = await yukle(yol, metin, sha1); }
      if (!r.ok) { const e = await r.json().catch(() => ({})); throw new Error('GitHub (' + r.status + '): ' + (e.message || 'bilinmeyen hata')); }
      const j = await r.json();
      d.sha = j && j.content ? j.content.sha : null;
      d.kaydedilen = surum;
      await tPut({ url: d.url, ham: metin, sha: d.sha, kirli: d.surum !== d.kaydedilen ? 1 : 0, tarih: Date.now() });
      bildir('✅ GitHub\'a kaydedildi');
      // sessiz yenileme: sheet kapalı ve yeni değişiklik yoksa ayrıştırılmış sürüme geç (dipnot/atıf bağlantıları tazelenir)
      const K = IC().K;
      if (d.surum === surum && !$('kut-sheet') && K.acik && K.acik.url === d.url) {
        K.acik.ayr = yeniAyr; d.ayr = yeniAyr; lvDoldur(); haritaKur();
        const pi = K.acik.mevcutPi || 0;
        IC().okumaCiz(Math.min(pi, yeniAyr.paras.length - 1), false);
      }
    } catch (e) {
      bildir('❌ Kaydedilemedi: ' + (e.message || e) + ' — değişiklik telefonda duruyor, tekrar deneyin.', true);
    } finally {
      d.kaydediyor = false; pilGuncelle();
    }
  }
  window.addEventListener('online', () => { if (D && D.surum !== D.kaydedilen && !D.kaydediyor) bildir('İnternet geldi — "Kaydet"e basabilirsiniz.'); });

  // ── Biçim ───────────────────────────────────────────────────
  const st = document.createElement('style');
  st.textContent = `
  .kd-mod .kut-p,.kd-mod .kut-h{cursor:pointer;border-radius:6px;}
  .kd-mod .kut-p:active,.kd-mod .kut-h:active{background:color-mix(in srgb,var(--gold,#c9a24a) 18%,transparent);}
  .kd-mod .kut-p{outline:1px dashed color-mix(in srgb,var(--gold,#c9a24a) 35%,transparent);outline-offset:3px;}
  .kd-pil{position:fixed;left:50%;transform:translateX(-50%);bottom:16px;z-index:240;display:none;align-items:center;gap:8px;padding:8px 10px;border-radius:999px;background:var(--paper,#fff);border:1px solid var(--border,#ccc);box-shadow:0 4px 18px rgba(0,0,0,.25);}
  .kd-durum{font-size:13px;font-weight:600;color:var(--ink,#222);padding:0 4px;white-space:nowrap;}
  .kd-b{min-height:40px;padding:0 14px;border-radius:12px;border:1px solid var(--border,#ccc);background:var(--paper2,#f3f3f3);color:var(--ink,#222);font-size:15px;font-weight:600;cursor:pointer;}
  .kd-b:disabled{opacity:.45;}
  .kd-ana{background:var(--gold,#c9a24a);color:#fff;border-color:transparent;}
  .kd-sil{color:#b3261e;}
  .kd-aktif{outline:2px solid var(--gold,#c9a24a);}
  .kd-ed{display:flex;flex-direction:column;gap:10px;padding:2px 2px 12px;}
  .kd-ed-ipucu{font-size:13px;opacity:.75;}
  .kd-ta{width:100%;box-sizing:border-box;font-size:16px;line-height:1.5;padding:10px;border-radius:12px;border:1px solid var(--border,#ccc);background:var(--paper,#fff);color:var(--ink,#222);resize:vertical;}
  .kd-sat{display:flex;flex-wrap:wrap;gap:8px;}
  .kd-n{min-width:46px;}
  `;
  document.head.appendChild(st);

  window.KutDuzenle = {
    ac, kapat, kaydet,
    _test: () => D   // yalnız sınama için
  };
})();
