/* 31-ayet-kelime.js — Kütüphane kitaplarındaki âyet atfından açılan âyet penceresinde Arapça kelimeyi kırmızılama
 *
 * Kütüphane'de bir kitabın metnindeki (veya dipnotundaki) âyet atfına dokununca açılan âyet penceresinde,
 * Arapça metindeki bir KELİMEYE dokunmak onu kırmızı yapar (tekrar dokunmak geri alır). Yalnız dokunulan kelime işaretlenir.
 * İşaretler "kitap + paragraf (veya dipnot) + âyet" bazında saklanır; yani aynı âyet başka kitapta ya da başka yerde
 * (Kavram, Tefsir, Sûreler…) açıldığında işaret görünmez, kitaptaki o atıfta yeniden açılınca görünür.
 *
 * Depo: localStorage 'ayet_kelime_v1' = { "<kitapUrl>|P<pi>|<s>:<a>": { k:[kelimeNo…], g:zaman } }  (+ GitHub data/ayet-kelime.json)
 * Kullanım (7-kutuphane.js): AyetKelime.baglamKur({ url, yer:'P12' | 'F1:3' }) → hemen ardından ayet penceresini aç.
 * Gerekir: 2-ekranlar.js (ayetDetayAc, modalIcDoldur, modalSNo, modalANo)
 */
(function () {
  'use strict';
  const LS = 'ayet_kelime_v1';
  const DOSYA = 'data/ayet-kelime.json';
  let VERI = {};
  try { VERI = JSON.parse(localStorage.getItem(LS) || '{}') || {}; } catch (e) { VERI = {}; }
  let bekleyen = null, aktif = null, zE = null, esitleniyor = false;

  function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined && text !== null) e.textContent = text; return e; }
  const kaydetLS = () => { try { localStorage.setItem(LS, JSON.stringify(VERI)); } catch (e) {} };
  const anahtar = () => aktif ? (aktif.url + '|' + aktif.yer + '|' + modalSNo + ':' + modalANo) : null;

  // ── GitHub eşitleme (küçük JSON; kayıt başına en yeni 'g' kazanır) ──
  function birlestir(uzak) {
    let degisti = false;
    Object.keys(uzak || {}).forEach((k) => { const u = uzak[k]; if (!u) return; const y = VERI[k]; if (!y || (u.g || 0) > (y.g || 0)) { VERI[k] = u; degisti = true; } });
    return degisti;
  }
  async function cek() {
    try { const r = await fetch(_tazeUrl(_notlarGithubTabanUrlGetir() + DOSYA)); if (!r.ok) return null; return await r.json(); } catch (e) { return null; }
  }
  async function esitle() {
    if (esitleniyor) return; esitleniyor = true;
    try {
      if (typeof _githubHazirMi !== 'function' || !_githubHazirMi() || typeof _githubDosyaGuncelle !== 'function') return;
      const u = await cek(); if (u && birlestir(u)) { kaydetLS(); isle(true); }
      await _githubDosyaGuncelle(DOSYA, JSON.stringify(VERI), 'Âyet kelime işaretleri güncellendi');
    } catch (e) { console.warn('Âyet kelime eşitleme:', e && e.message); } finally { esitleniyor = false; }
  }
  const esitleZamanla = () => { clearTimeout(zE); zE = setTimeout(esitle, 2500); };
  setTimeout(async () => { try { if (typeof _githubHazirMi === 'function' && _githubHazirMi()) { const u = await cek(); if (u && birlestir(u)) kaydetLS(); } } catch (e) {} }, 4000);

  // ── Arapça kelimeleri dokunulur yap ──
  function isle(zorla) {
    if (!aktif) return;
    const m = document.querySelector('#modal-ic .arapca-metin'); if (!m) return;
    const key = anahtar(); if (!key) return;
    if (m.dataset.ak === key && !zorla) return;
    const metin = m.dataset.akMetin || m.textContent; m.dataset.akMetin = metin; m.dataset.ak = key;
    const isaretli = new Set((VERI[key] && VERI[key].k) || []);
    m.textContent = '';
    let i = 0;
    String(metin).split(/(\s+)/).forEach((tok) => {
      if (tok === '') return;
      if (/^\s+$/.test(tok)) { m.appendChild(document.createTextNode(tok)); return; }
      const sp = el('span', 'ak-k' + (isaretli.has(i) ? ' ak-kirmizi' : ''), tok); sp.dataset.i = String(i); m.appendChild(sp); i++;
    });
    if (!m._akDinleyici) {
      m._akDinleyici = true;
      m.addEventListener('click', (e) => {
        const k = e.target.closest && e.target.closest('.ak-k'); if (!k || !aktif) return;
        e.stopPropagation();
        const ky = anahtar(); if (!ky) return;
        const no = parseInt(k.dataset.i, 10); const kayit = VERI[ky] || (VERI[ky] = { k: [], g: 0 });
        const j = kayit.k.indexOf(no);
        if (j >= 0) kayit.k.splice(j, 1); else kayit.k.push(no);
        kayit.k.sort((x, y) => x - y); kayit.g = Date.now();
        if (!kayit.k.length) kayit.k = [];            // boş kayıt da kalır (silme bilgisi eşitlenebilsin)
        k.classList.toggle('ak-kirmizi', j < 0);
        kaydetLS(); esitleZamanla(); ipucu();
      });
    }
    ipucu();
  }
  function ipucu() {
    const eski = document.getElementById('ak-ipucu'); if (eski) eski.remove();
    if (!aktif) return;
    const kutu = document.querySelector('#modal-ic .arapca-kutu'); if (!kutu) return;
    const key = anahtar(); const var_ = key && VERI[key] && VERI[key].k && VERI[key].k.length;
    const s = el('div', 'ak-ipucu'); s.id = 'ak-ipucu';
    s.appendChild(el('span', null, '🔴 Kırmızı yapmak için Arapça kelimeye dokunun (tekrar dokunun: geri alır).'));
    if (var_) {
      const t = el('button', 'ak-temizle', 'Hepsini temizle'); t.type = 'button';
      t.onclick = () => { VERI[key] = { k: [], g: Date.now() }; kaydetLS(); esitleZamanla(); document.querySelectorAll('#modal-ic .ak-kirmizi').forEach((x) => x.classList.remove('ak-kirmizi')); ipucu(); };
      s.appendChild(t);
    }
    kutu.parentNode.insertBefore(s, kutu.nextSibling);
  }

  // ── ayet penceresine bağlan ──
  function kur() {
    const orijDetay = window.ayetDetayAc, orijDoldur = window.modalIcDoldur;
    if (typeof orijDetay !== 'function' || typeof orijDoldur !== 'function') return;
    window.ayetDetayAc = function () {
      if (bekleyen && Date.now() - bekleyen.t < 8000) { aktif = bekleyen.b; bekleyen = null; }
      else if (!(window.AyetGezgin && window.AyetGezgin.gezintide && window.AyetGezgin.gezintide())) aktif = null;
      const r = orijDetay.apply(this, arguments);
      isle();
      return r;
    };
    window.modalIcDoldur = function () {
      const r = orijDoldur.apply(this, arguments);
      isle(true);
      return r;
    };
  }
  kur();

  window.AyetKelime = {
    baglamKur(b) { bekleyen = (b && b.url) ? { b: { url: String(b.url), yer: String(b.yer || 'P0') }, t: Date.now() } : null; },
    say() { return Object.keys(VERI).filter((k) => VERI[k] && VERI[k].k && VERI[k].k.length).length; }
  };

  const css = '' +
    '#modal-ic .arapca-metin .ak-k{cursor:pointer;border-radius:6px;padding:0 1px;-webkit-tap-highlight-color:rgba(200,30,30,.18);}' +
    '#modal-ic .arapca-metin .ak-kirmizi{color:#d32f2f !important;text-shadow:0 0 0 #d32f2f;}' +
    '.ak-ipucu{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:-6px 16px 10px;font:12px "Source Serif 4",serif;color:var(--muted,#777);}' +
    '.ak-temizle{border:1px solid var(--border,#ccc);background:var(--paper,#fff);color:var(--ink,#222);border-radius:10px;padding:6px 10px;font:600 12px "Source Serif 4",serif;cursor:pointer;white-space:nowrap;}';
  const stl = document.createElement('style'); stl.textContent = css; document.head.appendChild(stl);
})();
