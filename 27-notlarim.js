/* 27-notlarim.js — "Daha → Notlarım" merkezi: tüm not türleri tek ızgarada, tıklayınca ilgili kitap / makale / konu.
   Veriyi kendisi tutmaz; yalnız ilgili modüllerin API'lerini okur (KutNot, KavramKutuphanesi, Vurgu, NotDefteri). */
(function () {
  'use strict';
  const kisalt = (t, n) => { t = String(t || ''); return t.length > n ? t.slice(0, n).trimEnd() + '…' : t; };

  function ayetNotSayisi() {
    let n = 0;
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (/^an_\d+_\d+$/.test(k)) { try { n += (JSON.parse(localStorage.getItem(k)) || []).length; } catch (e) {} }
        else if (/^[td]_\d+_\d+$/.test(k) && (localStorage.getItem(k) || '').trim()) n++;
      }
    } catch (e) {}
    return n;
  }
  const tefsirNotlari = () => (window.Vurgu ? window.Vurgu.notlar('T|') : []);

  /* Tefsir metninden alınan notu tam sayfa aç (Notlarım ve Tefsir Defteri ortak kullanır) */
  function tefsirNotAc(key, g, sonra) {
    const x = tefsirNotlari().map((v) => ({ v, k: window.Vurgu.kaynakAdi(v.key) })).find((y) => y.k && y.v.key === key && y.v.g === g); if (!x) return;
    const yen = () => { try { window.NotSayfa.tazele(); } catch (e) {} try { if (sonra) sonra(); } catch (e) {} };
    window.NotSayfa.ac({ baslik: '📝 Not', rozet: x.k.alim + ' · ' + x.k.sure + ' ' + x.k.grup, adAlani: true, ad: x.v.b || '', metin: x.v.n, detay: false, gitAd: 'Tefsirde göster',
      onKaydet: (r) => { window.Vurgu.notYaz(key, g, r.metin, r.ad); yen(); }, onSil: () => { window.Vurgu.notYaz(key, g, ''); yen(); },
      onGit: () => { window.NotSayfa.kapatListeler(); if (window.AlintiNot) window.AlintiNot.kaynagiAc(x.k.kaynak); } });
  }

  function tefsirGrubuAc(alim) {
    const hepsi = () => tefsirNotlari().map((v) => ({ v, k: window.Vurgu.kaynakAdi(v.key) })).filter((x) => x.k && x.k.alim === alim);
    window.NotSayfa.liste({
      baslik: '📜 ' + kisalt(alim, 24), bos: 'Bu tefsirde not yok.', anahtar: 'tefsirnot',
      gorunumler: [{ kod: 'sure', ad: '📖 Sûreye göre', grup: (c) => c.sure }, { kod: 'tarih', ad: '🕒 Tarihe göre' }],
      getir: () => hepsi().map((x) => ({ id: x.v.key + '#' + x.v.g, sure: x.k.sure, rozet: x.k.sure + ' · ' + x.k.grup, baslik: x.v.b || kisalt(x.v.q, 90), ozet: x.v.n.replace(/[#>*\-{}\[\]]+/g, ' ').replace(/\s+/g, ' ').trim(), alt: new Date(x.v.t).toLocaleDateString('tr-TR'), etiketler: [] })),
      onAc: (id) => { const i = id.lastIndexOf('#'); tefsirNotAc(id.slice(0, i), id.slice(i + 1)); },
    });
  }

  function ac() {
    if (!window.NotSayfa) { if (typeof tabGec === 'function') tabGec('notlar'); return; }
    window.NotSayfa.izgara({
      baslik: '✏️ Notlarım', hub: true, ara: false,
      getir: async () => {
        const o = [];
        o.push({ ikon: '📖', ad: 'Âyet notlarım', alt: 'Sûre ve âyetlere yazdıklarım', say: ayetNotSayisi(), f: () => { window.NotSayfa.kapatListeler(); if (typeof tabGec === 'function') tabGec('notlar'); } });
        const nd = (window.NotDefteri ? window.NotDefteri.notlar().length : 0) + tefsirNotlari().length;
        o.push({ ikon: '📔', ad: 'Tefsir defterim', alt: 'Kıyas, yapay zekâ ve kendi notlarım', say: nd, f: () => { window.NotSayfa.kapatListeler(); if (window.NotDefteri) window.NotDefteri.ac(); } });
        const tn = tefsirNotlari();
        o.push({ ikon: '📜', ad: 'Tefsir notlarım', alt: 'Tefsir metninde seçip yazdıklarım', say: tn.length, f: () => {
          const m = new Map(); tn.forEach((v) => { const k = window.Vurgu.kaynakAdi(v.key); if (k) m.set(k.alim, (m.get(k.alim) || 0) + 1); });
          window.NotSayfa.izgara({ baslik: '📜 Tefsir notlarım', bos: 'Henüz tefsir notu yok. Tefsir metninde bir yeri seçip 📝’ye dokunun.', araYer: '🔎 Tefsir ara…',
            getir: () => Array.from(window.Vurgu.notlar('T|').reduce((mm, v) => { const k = window.Vurgu.kaynakAdi(v.key); if (k) mm.set(k.alim, (mm.get(k.alim) || 0) + 1); return mm; }, new Map())).sort((a, b) => a[0].localeCompare(b[0], 'tr')).map(([alim, say]) => ({ ikon: '📜', ad: alim, say, f: () => tefsirGrubuAc(alim) })) });
        } });
        const kg = window.KutNot ? window.KutNot.kitapGruplari() : [];
        o.push({ ikon: '📚', ad: 'Kütüphane notlarım', alt: 'Kitaplardan aldığım notlar', say: kg.reduce((a, b) => a + b.say, 0), f: () => {
          window.NotSayfa.izgara({ baslik: '📚 Kütüphane notlarım', bos: 'Henüz kitap notu yok.', araYer: '🔎 Kitap ara…',
            getir: () => (window.KutNot ? window.KutNot.kitapGruplari() : []).map((g) => ({ ikon: '📘', ad: g.ad, say: g.say, f: () => window.KutNot.kitabinNotlariAc(g.url, g.ad) })) });
        } });
        let kv = []; try { kv = window.KavramKutuphanesi ? await window.KavramKutuphanesi.notGruplari() : []; } catch (e) {}
        o.push({ ikon: '🧩', ad: 'Kavram notlarım', alt: 'Kavram makalelerine notlarım', say: kv.reduce((a, b) => a + b.say, 0), f: () => {
          window.NotSayfa.izgara({ baslik: '🧩 Kavram notlarım', bos: 'Henüz kavram notu yok. Bir makaleyi açıp “＋ Not”a dokunun.', araYer: '🔎 Makale ara…',
            getir: async () => ((window.KavramKutuphanesi ? await window.KavramKutuphanesi.notGruplari() : [])).map((g) => ({ ikon: '🧩', ad: g.ad, alt: g.kaynak, say: g.say, f: () => window.KavramKutuphanesi.notGrubuAc(g.id) })) });
        } });
        return o;
      },
    });
  }
  window.Notlarim = { ac, tefsirNotAc };
})();
