/* 28-ana-ekran.js — Izgara ana ekran + ince üst çubuk (🏠 Ana · başlık · 🔍 · ⋯)
   Sekme çubuğunun yerine geçer; tabGec ekranı değiştirince çubuğu günceller. */
(function () {
  'use strict';
  const BASLIK = { kuran: 'Sûreler', kumeler: 'Kümeler', tefsirler: 'Tefsir', temalar: 'Kavramlar', arama: 'Ara', okunanlar: 'Okunanlar', notlar: 'Notlarım', yedek: 'Yedek', konuagi: 'Konu ağı', bolumokuma: 'Bölüm okuma', kronoloji: 'Kronolojik okuma', isi: 'Isı haritası', pdfkutuphane: 'PDF', kokler: 'Kökler', okuma: 'Okuma', 'sure-klasor': 'Sûre' };
  const FN = (f) => () => { try { f(); } catch (e) { console.error(e); } };
  const KARELER = [
    ['📖', 'Sûreler', '114 sûre', () => tabGec('kuran')],
    ['📂', 'Kümeler', 'Konu grupları', () => tabGec('kumeler')],
    ['📚', 'Tefsir', 'Kaynaklar', () => tabGec('tefsirler')],
    ['🧩', 'Kavramlar', 'Konu makaleleri', () => tabGec('temalar')],
    ['🏛️', 'Kütüphanem', 'Kitaplar', () => kutuphaneAc()],
    ['📝', 'Notlarım', 'Not ve vurgular', () => (window.Notlarim ? Notlarim.ac() : tabGec('notlar'))],
    ['✅', 'Okunanlar', 'İlerleme', () => tabGec('okunanlar')],
    ['🔍', 'Ara', 'Âyet ve kelime', () => tabGec('arama')],
    ['🧭', 'Âyet Atlası', 'Âyetin her şeyi', () => (window.Atlas ? Atlas.ac('ayet') : null)],
    ['🗂️', 'Konu Fihristi', 'Bölümlere göre', () => (window.Atlas ? Atlas.ac('fihrist') : null)],
    ['🪪', 'Sûre Kimliği', 'Mekkî · nüzûl · tema', () => (window.Atlas ? Atlas.ac('sure') : null)],
    ['📜', 'Kıssa Atlası', 'Sûre sûre tüm kıssalar', () => (window.Atlas ? Atlas.ac('kissa') : null)],
    ['📑', 'Konu Dosyaları', 'Hûd, Sâlih, kendi konuların', () => (window.KonuDosya ? KonuDosya.hub() : null)],
    ['⋯', 'Menü', 'Ayarlar · yedek', () => dahaFazlaAc()]
  ];
  function el(t, c, x) { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; }

  function anaKur() {
    let s = document.getElementById('screen-ana');
    if (!s) { s = el('div', 'screen'); s.id = 'screen-ana'; const k = document.getElementById('screen-kuran'); k.parentNode.insertBefore(s, k); }
    s.innerHTML = '';
    const w = el('div', 'ana-wrap');
    const ust = el('div', 'ana-ust'); ust.appendChild(el('div', 'ana-bism', 'بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيمِ')); ust.appendChild(el('div', 'ana-ad', 'Kur’ân Tefsir Defteri')); w.appendChild(ust);
    const g = el('div', 'ana-izgara');
    KARELER.forEach(([ik, ad, alt, f]) => {
      const b = el('button', 'ana-kare'); b.appendChild(el('span', 'ana-ik', ik)); b.appendChild(el('span', 'ana-kad', ad)); b.appendChild(el('span', 'ana-kalt', alt)); b.onclick = FN(f); g.appendChild(b);
    });
    w.appendChild(g); s.appendChild(w);
  }

  function cubukKur() {
    const nav = document.querySelector('.bottom-nav'); if (!nav || nav.querySelector('.ana-cubuk')) return;
    const c = el('div', 'ana-cubuk');
    const ev = el('button', 'ana-cb ana-ev', '🏠'); ev.title = 'Ana ekran'; ev.onclick = FN(() => tabGec('ana'));
    const bs = el('div', 'ana-cb-baslik', ''); bs.id = 'ana-cb-baslik';
    const ara = el('button', 'ana-cb', '🔍'); ara.title = 'Ara'; ara.onclick = FN(() => tabGec('arama'));
    const mn = el('button', 'ana-cb', '⋯'); mn.title = 'Menü'; mn.onclick = FN(() => dahaFazlaAc());
    c.appendChild(ev); c.appendChild(bs); c.appendChild(ara); c.appendChild(mn); nav.appendChild(c);
  }

  function guncelle(ad) {
    document.body.classList.toggle('ana-acik', ad === 'ana');
    const b = document.getElementById('ana-cb-baslik'); if (b) b.textContent = BASLIK[ad] || '';
  }

  const eski = window.tabGec;
  window.tabGec = function (ad, gecmiseEkle) { const r = eski.call(this, ad, gecmiseEkle); guncelle(ad); return r; };

  anaKur(); cubukKur();
  try { window.tabGec('ana', false); } catch (e) { console.error(e); }
  window.AnaEkran = { yenile: anaKur };
})();
