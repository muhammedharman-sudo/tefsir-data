/* 20-not-defteri.js — Modern Not Defteri (serbest notlar).
 * • Renkli kartlar, sabitleme, etiket, arama/süzme.  • Âyet bağlama (not ↔ âyet; âyetten nota, nottan âyete).
 * • Metin içinde geri al / yinele (↶ ↷) + "Eski sürümler" (silinen metin geri getirilir). Ayrı çöp kutusu yok;
 *   silinen not 8 sn içinde "Geri al" ile döner.  • Tür: not / kıyas / yz (yapay zekâ cevabı).
 * • Veri: localStorage 'nd_v1' + GitHub 'data/not-defteri.json' (otomatik, id başına en yeni kazanır).
 * Kaynak metinlere dokunmaz. Mevcut kitap-notu sistemi (7b KutNot) değişmez, ayrıdır. */
(function () {
  'use strict';
  const ANAHTAR = 'nd_v1', KIRLI = 'nd_kirli', DOSYA = 'data/not-defteri.json';
  const RENKLER = [['', 'Yok', '#c9c2b2'], ['sari', 'Sarı', '#e3b934'], ['yesil', 'Yeşil', '#4c9a6b'], ['mavi', 'Mavi', '#4a7fb5'], ['pembe', 'Pembe', '#c9658f'], ['mor', 'Mor', '#8062b0'], ['turuncu', 'Turuncu', '#d9822b'], ['kirmizi', 'Kırmızı', '#b84a42'], ['gri', 'Gri', '#7b8794']];
  const RENK = {}; RENKLER.forEach(([k, a, h]) => { RENK[k] = { a, h }; });
  const TURLER = { not: ['📝', 'Not'], kiyas: ['⚖️', 'Kıyas'], yz: ['🤖', 'Yapay zekâ'] };
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const lsO = (k, v) => { try { const x = localStorage.getItem(k); return x === null ? v : x; } catch (e) { return v; } };
  const lsY = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  const sureAd = (n) => (typeof SURELER !== 'undefined' && SURELER[n - 1]) ? SURELER[n - 1].isim : 'Sûre ' + n;
  const sureMax = (n) => (typeof SURELER !== 'undefined' && SURELER[n - 1]) ? SURELER[n - 1].ayet : 999;
  const yeniId = () => 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const kisalt = (t, n) => { t = String(t || ''); return t.length > n ? t.slice(0, n).trimEnd() + '…' : t; };
  const toast = (m, geri) => {
    const eski = document.getElementById('nd-toast'); if (eski) eski.remove();
    const t = el('div', 'nd-toast'); t.id = 'nd-toast'; t.appendChild(el('span', null, m));
    if (geri) { const b = el('button', null, 'Geri al'); b.onclick = () => { t.remove(); geri(); }; t.appendChild(b); }
    document.body.appendChild(t); setTimeout(() => { if (t.parentNode) t.remove(); }, geri ? 8000 : 2200);
  };

  /* ── veri ── */
  let S = { v: 1, notlar: {} };
  try { const x = JSON.parse(lsO(ANAHTAR, 'null')); if (x && x.notlar) S = x; } catch (e) {}
  let durum = lsO(KIRLI, '') ? 'bekliyor' : 'hazir', zaman = null, calisiyor = false;
  const canliHepsi = () => Object.values(S.notlar).filter((n) => !n.sil);
  // Kavram makalelerine yazılan notlar ('kavram:<id>') Tefsir Defteri'nde görünmez; Kavram bölümünde/Notlarım'da görünür.
  const kavramMi = (n) => (n.kaynaklar || []).some((k) => String(k.url || '').indexOf('kavram:') === 0);
  const canli = () => canliHepsi().filter((n) => !kavramMi(n));
  const yerelYaz = () => lsY(ANAHTAR, JSON.stringify(S));
  function degisti() { yerelYaz(); lsY(KIRLI, '1'); durum = 'bekliyor'; durumYaz(); clearTimeout(zaman); zaman = setTimeout(senkron, 4000); }
  function birlestir(a, b) {
    const s = { v: 1, notlar: {} };
    [a, b].forEach((k) => Object.values((k && k.notlar) || {}).forEach((n) => { const m = s.notlar[n.id]; if (!m || (n.g || 0) > (m.g || 0)) s.notlar[n.id] = n; }));
    return s;
  }
  async function senkron() {
    if (calisiyor) return;
    if (typeof _githubHazirMi !== 'function' || !_githubHazirMi()) { durumYaz(); return; }
    calisiyor = true; durum = 'yukleniyor'; durumYaz();
    try {
      const { icerik } = await _githubDosyaOku(DOSYA);
      let uzak = null; if (icerik) { try { uzak = JSON.parse(icerik); } catch (e) {} }
      const b = birlestir(S, uzak), uM = uzak ? JSON.stringify(birlestir(uzak, null)) : '', yM = JSON.stringify(b);
      S = b; yerelYaz();
      if (yM !== uM) await _githubDosyaGuncelle(DOSYA, yM, 'Not defteri güncellendi');
      lsY(KIRLI, ''); durum = 'hazir';
    } catch (e) { console.warn('Not defteri yedeği başarısız:', e); durum = 'hata'; clearTimeout(zaman); zaman = setTimeout(senkron, 60000); }
    calisiyor = false; durumYaz();
  }
  function durumMetni() {
    if (typeof _githubHazirMi === 'function' && !_githubHazirMi()) return '⚠ GitHub ayarlı değil — yalnız bu cihazda';
    return { hazir: '☁ Yedeklendi', bekliyor: '⏳ Yedek bekliyor…', yukleniyor: '⏳ Yedekleniyor…', hata: '⚠ Yedeklenemedi, yeniden denenecek' }[durum] || '';
  }
  function durumYaz() { document.querySelectorAll('.nd-durum').forEach((e) => { e.textContent = durumMetni(); }); }
  window.addEventListener('online', () => { if (lsO(KIRLI, '')) senkron(); });
  setTimeout(senkron, 3500);

  /* ── âyet yardımcıları ── */
  function ayetCoz(str) {
    const o = [];
    String(str || '').replace(/(\d{1,3})\s*[:.\/]\s*(\d{1,3})(?:\s*[-–]\s*(\d{1,3}))?/g, (m, s, a, b) => {
      s = +s; a = +a; b = b ? +b : a;
      if (s >= 1 && s <= 114 && a >= 1 && b >= a && b <= sureMax(s)) o.push({ sure: s, bas: a, bit: b });
      return m;
    });
    return o;
  }
  const ayetYaz = (l) => (l || []).map((r) => r.sure + ':' + (r.bit !== r.bas ? r.bas + '-' + r.bit : r.bas)).join(', ');
  const ayetEtiket = (r) => sureAd(r.sure) + ' ' + r.sure + ':' + r.bas + (r.bit !== r.bas ? '–' + r.bit : '');
  const ayetAc = (s, a) => { try { if (window.TefsirKarsilastir) window.TefsirKarsilastir.ac(s, a); } catch (e) {} };

  /* ── CSS ── */
  const css = document.createElement('style');
  css.textContent =
    '.df-md{position:fixed;inset:0;z-index:10040;background:rgba(0,0,0,.5);display:flex;align-items:flex-end;justify-content:center}' +
    '.df-md>.df-k{background:var(--paper2,#fffefa);color:var(--ink,#25232b);width:100%;max-width:600px;border-radius:20px 20px 0 0;padding:14px 16px 20px;box-sizing:border-box;max-height:92vh;overflow:auto;font-family:"Source Serif 4",serif;overscroll-behavior:contain}' +
    '.df-md.df-tam{align-items:stretch}.df-md.df-tam>.df-k{max-width:none;height:100vh;height:100dvh;max-height:none;border-radius:0;padding-top:max(14px,env(safe-area-inset-top))}.df-tam .nd-govde{min-height:52vh;font-size:17px}' +
    '.df-bas{display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;gap:8px}.df-bas b{font:700 18px "Playfair Display","Source Serif 4",serif}.df-x{border:0;background:none;color:var(--muted,#777);font-size:22px;cursor:pointer;padding:2px 8px}' +
    '.df-btn{border:1px solid var(--border,#ddd);background:var(--paper,#fbf9f3);color:var(--ink,#25232b);border-radius:12px;padding:9px 13px;font:600 14px "Source Serif 4",serif;cursor:pointer}.df-btn.ana{background:var(--ink,#25232b);color:var(--paper,#fff);border-color:transparent}.df-btn.kirmizi{color:#b84a42;border-color:#b84a42}.df-btn:disabled{opacity:.4}' +
    '.df-ara{width:100%;box-sizing:border-box;padding:11px 13px;border:1px solid var(--border,#ddd);border-radius:13px;background:var(--paper,#fbf9f3);color:var(--ink);font:16px "Source Serif 4",serif;margin-bottom:8px}' +
    '.df-cip{display:flex;gap:6px;overflow-x:auto;padding:2px 0 8px;scrollbar-width:none}.df-cip::-webkit-scrollbar{display:none}.df-c{flex:none;display:flex;align-items:center;gap:5px;border:1px solid var(--border,#ddd);background:none;color:var(--ink);border-radius:999px;padding:6px 12px;font:600 13px "Source Serif 4",serif;cursor:pointer;white-space:nowrap}.df-c.on{background:var(--ink,#25232b);color:var(--paper,#fff);border-color:var(--ink,#25232b)}.df-c i{width:11px;height:11px;border-radius:50%;display:inline-block}' +
    '.nd-kart{position:relative;border:1px solid var(--border,#ddd);border-left:5px solid var(--nd-r,#c9c2b2);border-radius:16px;padding:12px 14px 11px;margin:0 0 10px;background:linear-gradient(0deg,color-mix(in srgb,var(--nd-r,#c9c2b2) 9%,transparent),transparent),var(--paper,#fbf9f3);cursor:pointer;box-shadow:var(--tt-gol,0 1px 3px rgba(60,45,20,.07))}' +
    '.nd-kart h5{margin:0 0 4px;font:700 16px "Playfair Display","Source Serif 4",serif;padding-right:26px}.nd-kart p{margin:0;font-size:14.5px;line-height:1.55;color:var(--ink);opacity:.88;white-space:pre-wrap;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}' +
    '.nd-pin{position:absolute;top:8px;right:10px;font-size:15px;opacity:.9}.nd-alt{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px;align-items:center}.nd-ay{border:1px solid color-mix(in srgb,var(--nd-r,#c9c2b2) 55%,transparent);background:color-mix(in srgb,var(--nd-r,#c9c2b2) 14%,transparent);color:var(--ink);border-radius:999px;padding:3px 10px;font:600 12px "Source Serif 4",serif;cursor:pointer}.nd-et{font-size:12px;color:var(--muted,#777)}.nd-tarih{margin-left:auto;font-size:11.5px;color:var(--muted,#777)}' +
    '.nd-renkler{display:flex;gap:9px;flex-wrap:wrap;margin:6px 0 10px}.nd-rb{width:30px;height:30px;border-radius:50%;border:2px solid transparent;cursor:pointer;padding:0}.nd-rb.on{border-color:var(--ink,#25232b);box-shadow:0 0 0 2px var(--paper2,#fff) inset}' +
    '.nd-baslik{width:100%;box-sizing:border-box;border:0;border-bottom:1px solid var(--border,#ddd);background:none;color:var(--ink);font:700 19px "Playfair Display","Source Serif 4",serif;padding:6px 2px 8px;outline:none}' +
    '.nd-govde{width:100%;box-sizing:border-box;min-height:200px;border:1px solid var(--border,#ddd);border-radius:14px;background:var(--paper,#fbf9f3);color:var(--ink);font:16.5px/1.7 "Source Serif 4",serif;padding:12px 13px;resize:vertical;outline:none;margin-top:8px}' +
    '.nd-arac{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px;align-items:center}.nd-arac .df-btn{padding:7px 11px;font-size:13px}.nd-l{font-size:12px;font-weight:700;letter-spacing:.05em;color:var(--gold,#9c7424);margin:14px 0 5px;text-transform:uppercase}' +
    '.nd-in{width:100%;box-sizing:border-box;border:1px solid var(--border,#ddd);border-radius:12px;background:var(--paper,#fbf9f3);color:var(--ink);font:15px "Source Serif 4",serif;padding:10px 12px}' +
    '.nd-kaynak{border-left:3px solid var(--gold,#9c7424);background:var(--tt-soft,rgba(156,116,36,.1));border-radius:0 12px 12px 0;padding:8px 12px;margin:6px 0;font-size:14px;line-height:1.55}.nd-kaynak b{display:block;font-size:12px;color:var(--gold,#9c7424);margin-bottom:2px}.nd-kaynak button{float:right;border:0;background:none;color:var(--muted);cursor:pointer;font-size:15px}' +
    '.nd-surum{border:1px solid var(--border,#ddd);border-radius:12px;padding:9px 12px;margin:6px 0;background:var(--paper,#fbf9f3);font-size:13.5px;line-height:1.5;cursor:pointer}.nd-surum small{display:block;color:var(--muted,#777);margin-bottom:3px}' +
    '.nd-toast{position:fixed;left:50%;bottom:26px;transform:translateX(-50%);z-index:10100;background:var(--ink,#25232b);color:var(--paper,#fff);border-radius:14px;padding:11px 14px;font:600 14px "Source Serif 4",serif;display:flex;gap:14px;align-items:center;box-shadow:0 6px 22px rgba(0,0,0,.3);max-width:90vw}.nd-toast button{border:0;background:none;color:var(--gold2,#f1d9a0);font:700 14px "Source Serif 4",serif;cursor:pointer}' +
    '.nd-durum{font-size:11.5px;color:var(--muted,#777);margin-top:8px}.nd-bos{color:var(--muted,#777);font-size:14px;line-height:1.6;padding:18px 4px;text-align:center}';
  document.head.appendChild(css);
  const css2 = document.createElement('style');
  css2.textContent = '.nd-gor{padding-top:0}.nd-gor .df-c{font-size:12.5px}.nd-grup{display:block;width:100%;text-align:left;margin:14px 0 6px;padding:10px 12px;border:0;border-radius:12px;background:var(--gold,#9c7424);color:#fff;font:700 15px "Playfair Display","Source Serif 4",serif;cursor:pointer}.nd-grup.kapali{opacity:.75}' +
    '.nd-alt-grup{margin:10px 0 6px 4px;font:700 13px "Source Serif 4",serif;color:var(--gold,#9c7424);letter-spacing:.03em;border-bottom:1px dashed var(--border,#ddd);padding-bottom:3px}' +
    '.nd-rozet-sat{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 5px;padding-right:24px}.nd-rozet{font-size:11.5px;font-weight:700;padding:2px 8px;border-radius:999px;border:1px solid var(--border,#ddd);background:var(--paper,#fbf9f3);color:var(--ink,#25232b)}' +
    '.nd-rozet-kiyas{background:rgba(217,130,43,.16);border-color:rgba(217,130,43,.5)}.nd-rozet-yz{background:rgba(128,98,176,.16);border-color:rgba(128,98,176,.5)}.nd-rozet-not{background:rgba(76,154,107,.15);border-color:rgba(76,154,107,.45)}.nd-konu{background:rgba(74,127,181,.14);border-color:rgba(74,127,181,.45)}';
  css2.textContent += '.nd-rozet-tef{background:rgba(74,127,181,.16);border-color:rgba(74,127,181,.5)}.nd-izg{display:grid;grid-template-columns:1fr 1fr;gap:10px;align-items:stretch}.nd-izg .nd-grup,.nd-izg .nd-alt-grup{grid-column:1/-1;margin-bottom:0}.nd-izg .nd-grup{margin-top:10px}.nd-izg .nd-kart{margin:0;min-height:150px;display:flex;flex-direction:column;padding:10px 10px 9px 11px;min-width:0}.nd-izg .nd-kart h5{font-size:14.5px;line-height:1.25;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;padding-right:18px}.nd-izg .nd-kart p{font-size:12.5px;line-height:1.4;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}.nd-izg .nd-alt{margin-top:auto;padding-top:6px}.nd-izg .nd-rozet-sat{padding-right:16px}.nd-izg .nd-rozet{font-size:10.5px;padding:1px 6px}.nd-izg .nd-tarih{font-size:10.5px}.nd-izg-btn{margin-left:auto}';
  document.head.appendChild(css2);

  /* ── ortak pencere ── */
  function pencere(baslik, kapaninca, tam) {
    const ov = el('div', 'df-md tt-md' + (tam ? ' df-tam' : '')); const k = el('div', 'df-k'); ov.appendChild(k);
    const bas = el('div', 'df-bas'); bas.appendChild(el('b', null, baslik)); const x = el('button', 'df-x', '✕'); bas.appendChild(x); k.appendChild(bas);
    const kapat = () => { try { if (kapaninca) kapaninca(); } catch (e) {} ov.remove(); };
    x.onclick = kapat; ov.addEventListener('click', (e) => { if (e.target === ov) kapat(); });
    document.body.appendChild(ov); return { ov, k, kapat, bas };
  }
  window.DefterUI = { pencere, el, toast };

  /* ── API ── */
  function ekle(o) {
    const n = { id: yeniId(), baslik: String(o.baslik || '').trim(), govde: String(o.govde || ''), renk: o.renk || '', ayet: o.ayet || [], etiket: o.etiket || [], sabit: !!o.sabit, tur: o.tur || 'not', kaynaklar: o.kaynaklar || [], surum: [], ts: Date.now(), g: Date.now() };
    S.notlar[n.id] = n; degisti(); return n.id;
  }
  function sil(id) {
    const n = S.notlar[id]; if (!n) return;
    n.sil = true; n.g = Date.now(); degisti();
    toast('Not silindi', () => { n.sil = false; n.g = Date.now(); degisti(); yenileListe(); });
  }


  /* ── gruplama: Sûre › Âyet › Konu / Konu / Tür ── */
  function grupla(l, mod) {
    const sirKonu = (a, b) => { const x = konuOf(a), y = konuOf(b); return (x ? 0 : 1) - (y ? 0 : 1) || x.localeCompare(y, 'tr') || (b.g || 0) - (a.g || 0); };
    const harita = new Map();
    const koy = (anahtar, baslik, sira, n, altAnahtar, altBaslik, altSira) => {
      if (!harita.has(anahtar)) harita.set(anahtar, { anahtar, baslik, sira, say: 0, altlar: new Map() });
      const g = harita.get(anahtar); g.say++;
      if (!g.altlar.has(altAnahtar)) g.altlar.set(altAnahtar, { baslik: altBaslik, sira: altSira, notlar: [] });
      g.altlar.get(altAnahtar).notlar.push(n);
    };
    l.forEach((n) => {
      if (mod === 'sure') {
        const r = (n.ayet || [])[0];
        if (r) koy('s' + r.sure, sureAd(r.sure), r.sure, n, r.sure + ':' + r.bas + '-' + r.bit, r.sure + ':' + r.bas + (r.bit !== r.bas ? '–' + r.bit : ''), r.bas * 1000 + r.bit);
        else koy('s999', 'Âyetsiz notlar', 999, n, '', '', 0);
      } else if (mod === 'konu') {
        const k = konuOf(n);
        koy('k' + k, konuAd(k), k ? 0 : 1, n, '', '', 0);
      } else {
        const t = turAnahtar(n);
        koy('t' + t, TUR_ROZET[t], { kiyas: 0, yz: 1, tef: 2, not: 3 }[t], n, '', '', 0);
      }
    });
    const gruplar = Array.from(harita.values()).sort((a, b) => a.sira - b.sira || a.baslik.localeCompare(b.baslik, 'tr'));
    return gruplar.map((g) => {
      const alt = Array.from(g.altlar.values()).sort((a, b) => a.sira - b.sira);
      alt.forEach((a) => a.notlar.sort(mod === 'sure' ? sirKonu : (x, y) => (y.sabit ? 1 : 0) - (x.sabit ? 1 : 0) || (y.g || 0) - (x.g || 0)));
      if (mod === 'sure' && g.anahtar !== 's999' && alt.length === 1) alt[0].baslik = alt[0].baslik; // tek âyet de başlıklı kalır
      return { anahtar: g.anahtar, baslik: g.baslik, say: g.say, alt };
    });
  }

  /* ── konu sorusu (kıyas / yapay zekâ notu kaydedilirken) ── */
  function konuOnerileri() {
    const m = {}; canli().forEach((n) => { const k = konuOf(n); if (k) m[k] = (m[k] || 0) + 1; });
    return Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, 10).map((x) => x[0]);
  }
  const konuSlug = (t) => String(t || '').trim().replace(/^#+/, '').toLocaleLowerCase('tr').replace(/\s+/g, '_');
  function konuSor(tamam, baslangic) {
    if (baslangic) { tamam(konuSlug(baslangic)); return; }
    const P = pencere('🏷 Bu not hangi konuda?', null, false); const k = P.k;
    k.appendChild(el('div', 'nd-bos', 'Not Defteri’nde Sûre › Âyet › Konu düzeniyle görünsün. Boş bırakabilirsiniz.'));
    const inp = el('input', 'nd-in'); inp.placeholder = 'Konu: örn. şefaat, kader, sabır'; k.appendChild(inp);
    const oner = konuOnerileri();
    if (oner.length) { const cs = el('div', 'df-cip'); oner.forEach((o) => { const b = el('button', 'df-c', konuAd(o)); b.onclick = () => { inp.value = konuAd(o); }; cs.appendChild(b); }); k.appendChild(cs); }
    const sat = el('div', 'nd-arac'); sat.style.marginTop = '12px';
    const bTamam = el('button', 'df-btn ana', '✓ Kaydet'); bTamam.onclick = () => { const v = konuSlug(inp.value); P.ov.remove(); tamam(v); };
    const bAtla = el('button', 'df-btn', 'Konusuz kaydet'); bAtla.onclick = () => { P.ov.remove(); tamam(''); };
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') bTamam.click(); });
    sat.appendChild(bTamam); sat.appendChild(bAtla); k.appendChild(sat);
    setTimeout(() => { try { inp.focus(); } catch (e) {} }, 80);
  }

  /* ── liste ── */
  let listeP = null, listeDurum = { ara: '', f: 'tumu' };
  const GORUNUM_AD = [['sure', 'Sûre › Âyet › Konu'], ['konu', 'Konuya göre'], ['tur', 'Türe göre'], ['duz', 'Düz liste']];
  const TUR_ROZET = { kiyas: '⚖ Kıyas', yz: '🤖 Yapay zekâ', not: '✍ Kendi notum', tef: '📜 Tefsir notu' };
  const turAnahtar = (n) => (n.tur === 'kiyas' || n.tur === 'yz' || n.tur === 'tef') ? n.tur : 'not';
  const kisaltV = (t, m) => { t = String(t || '').replace(/\s+/g, ' ').trim(); return t.length > m ? t.slice(0, m - 1) + '…' : t; };
  /* Tefsir metninde seçilip alınan notlar (Vurgu) Defter'de de görünsün — kopya yok, canlı okunur */
  function vurguNotlari() {
    if (!window.Vurgu || !window.Vurgu.notlar) return [];
    return window.Vurgu.notlar('T|').map((v) => {
      const p = v.key.split('|'); const gr = (p[3] || '').split(',').map(Number).filter((x) => x > 0); const sure = +p[2];
      return { id: 'v|' + v.key + '#' + v.g, _v: { key: v.key, g: v.g }, baslik: v.b || kisaltV(v.q, 60), govde: v.b ? v.n : v.n, tur: 'tef', renk: '', ayet: (sure && gr.length) ? [{ sure, bas: Math.min.apply(null, gr), bit: Math.max.apply(null, gr) }] : [], etiket: [], sabit: false, kaynaklar: [], g: v.t, ts: v.t };
    });
  }
  const izgaraMi = () => lsO('nd_izgara', '1') !== '0';
  const konuOf = (n) => (n.etiket || [])[0] || '';
  const konuAd = (k) => k ? k.replace(/_/g, ' ').replace(/^./u, (c) => c.toLocaleUpperCase('tr')) : 'Konusuz';
  const gorunumOku = () => { const g = lsO('nd_gorunum', 'sure'); return GORUNUM_AD.some((x) => x[0] === g) ? g : 'sure'; };
  const kapaliGrup = new Set();
  function yenileListe() { if (listeP && listeP.ov.parentNode) listeCiz(); }
  function ac(baslangic) {
    if (listeP && listeP.ov.parentNode) listeP.ov.remove();
    listeDurum = { ara: '', f: 'tumu' };
    kapaliGrup.clear();
    listeP = pencere('📔 Not Defteri', () => { listeP = null; }, true);
    if (baslangic && baslangic.ayet) listeDurum.ayet = baslangic.ayet;
    listeCiz();
  }
  function listeCiz() {
    const P = listeP; const k = P.k; Array.from(k.children).slice(1).forEach((c) => c.remove());
    const ust = el('div', 'nd-arac'); ust.style.marginTop = '0';
    const yeni = el('button', 'df-btn ana', '＋ Yeni not'); yeni.onclick = () => duzenle(null, listeDurum.ayet ? { ayet: listeDurum.ayet } : null);
    ust.appendChild(yeni); const ib = el('button', 'df-btn', ''); ib.onclick = () => { lsY('nd_izgara', izgaraMi() ? '0' : '1'); cizL(); }; ust.appendChild(ib); k.appendChild(ust);
    const ara = el('input', 'df-ara'); ara.type = 'search'; ara.placeholder = '🔍 Not, etiket ya da âyet ara…'; ara.value = listeDurum.ara; ara.style.marginTop = '10px'; k.appendChild(ara);
    const cip = el('div', 'df-cip'); k.appendChild(cip);
    const gor = el('div', 'df-cip nd-gor'); k.appendChild(gor);
    const liste = el('div'); k.appendChild(liste);
    const fold = (x) => String(x || '').toLocaleLowerCase('tr');
    const cizL = () => {
      const hepsi = canli().concat(vurguNotlari());
      cip.innerHTML = '';
      const c = (id, ad, renk) => { const b = el('button', 'df-c' + (listeDurum.f === id ? ' on' : '')); if (renk) { const i = el('i'); i.style.background = renk; b.appendChild(i); } b.appendChild(document.createTextNode(ad)); b.onclick = () => { listeDurum.f = id; cizL(); }; cip.appendChild(b); };
      c('tumu', 'Tümü (' + hepsi.length + ')'); c('sabit', '📌 Sabit'); c('kiyas', '⚖️ Kıyas'); c('yz', '🤖 Yapay zekâ'); if (hepsi.some((n) => n.tur === 'tef')) c('tef', '📜 Tefsir notu');
      RENKLER.slice(1).forEach(([kod, ad, hex]) => { if (hepsi.some((n) => n.renk === kod)) c('r:' + kod, ad, hex); });
      if (listeDurum.ayet) { const b = el('button', 'df-c on', '📖 ' + ayetYaz(listeDurum.ayet) + ' ✕'); b.onclick = () => { delete listeDurum.ayet; cizL(); }; cip.insertBefore(b, cip.firstChild); }
      const q = fold(listeDurum.ara).trim(); const f = listeDurum.f;
      let l = hepsi.filter((n) => (f === 'tumu') || (f === 'sabit' && n.sabit) || (f === 'kiyas' && n.tur === 'kiyas') || (f === 'yz' && n.tur === 'yz') || (f === 'tef' && n.tur === 'tef') || (f.indexOf('r:') === 0 && n.renk === f.slice(2)));
      if (listeDurum.ayet) l = l.filter((n) => (n.ayet || []).some((r) => listeDurum.ayet.some((a) => a.sure === r.sure && a.bas <= r.bit && a.bit >= r.bas)));
      if (q) l = l.filter((n) => fold([n.baslik, n.govde, (n.etiket || []).join(' '), ayetYaz(n.ayet), (n.ayet || []).map(ayetEtiket).join(' ')].join(' ')).indexOf(q) >= 0);
      l.sort((a, b) => (b.sabit ? 1 : 0) - (a.sabit ? 1 : 0) || (b.g || 0) - (a.g || 0));
      liste.innerHTML = '';
      gor.innerHTML = '';
      GORUNUM_AD.forEach(([kod, ad]) => { const b = el('button', 'df-c' + (gorunumOku() === kod ? ' on' : ''), ad); b.onclick = () => { lsY('nd_gorunum', kod); kapaliGrup.clear(); cizL(); }; gor.appendChild(b); });
      ib.textContent = izgaraMi() ? '☰ Liste' : '▦ Izgara';
      liste.className = izgaraMi() ? 'nd-izg' : '';
      if (!l.length) { liste.appendChild(el('div', 'nd-bos', hepsi.length ? 'Bu süzgeçte not yok.' : 'Henüz not yok. “＋ Yeni not” ile başlayın; âyet ve renk ekleyebilirsiniz.')); return; }
      const mod = gorunumOku();
      if (mod === 'duz') { l.forEach((n) => liste.appendChild(kart(n))); return; }
      grupla(l, mod).forEach((g) => {
        const gk = mod + '|' + g.anahtar; const kapali = kapaliGrup.has(gk);
        const b = el('button', 'nd-grup' + (kapali ? ' kapali' : ''), (kapali ? '▸ ' : '▾ ') + g.baslik + ' · ' + g.say + ' not');
        b.onclick = () => { if (kapaliGrup.has(gk)) kapaliGrup.delete(gk); else kapaliGrup.add(gk); cizL(); };
        liste.appendChild(b);
        if (kapali) return;
        g.alt.forEach((a) => {
          if (a.baslik) liste.appendChild(el('div', 'nd-alt-grup', a.baslik + ' · ' + a.notlar.length));
          a.notlar.forEach((n) => liste.appendChild(kart(n)));
        });
      });
    };
    ara.oninput = () => { listeDurum.ara = ara.value; cizL(); };
    cizL();
    k.appendChild(el('div', 'nd-durum', durumMetni()));
  }
  function kart(n) {
    const c = el('div', 'nd-kart'); c.style.setProperty('--nd-r', (RENK[n.renk] || RENK['']).h);
    if (n.sabit) c.appendChild(el('span', 'nd-pin', '📌'));
    const rz = el('div', 'nd-rozet-sat'); rz.appendChild(el('span', 'nd-rozet nd-rozet-' + turAnahtar(n), TUR_ROZET[turAnahtar(n)]));
    if (konuOf(n)) rz.appendChild(el('span', 'nd-rozet nd-konu', '🏷 ' + konuAd(konuOf(n)))); c.appendChild(rz);
    c.appendChild(el('h5', null, n.baslik || kisalt(n.govde, 40) || 'Başlıksız not'));
    const duz = (t) => String(t || '').replace(/\[\[([^\]|]+)(?:\|[^\]]*)?\]\]/g, '$1').replace(/\{\{([^}]+)\}\}/g, '$1').replace(/^\s*(#{1,3}|>{1,2}|-{3,})\s*/gm, '').replace(/\*\*|__/g, '').replace(/\s+/g, ' ').trim();
    if (n.govde && n.baslik) c.appendChild(el('p', null, duz(n.govde))); else if (!n.baslik && n.govde.length > 40) c.appendChild(el('p', null, duz(n.govde.slice(40))));
    const alt = el('div', 'nd-alt');
    (n.ayet || []).slice(0, 4).forEach((r) => { const b = el('button', 'nd-ay', ayetEtiket(r)); b.onclick = (e) => { e.stopPropagation(); ayetAc(r.sure, r.bas); if (listeP) listeP.kapat(); }; alt.appendChild(b); });
    if ((n.ayet || []).length > 4) alt.appendChild(el('span', 'nd-et', '+' + (n.ayet.length - 4)));
    (n.etiket || []).slice(0, 3).forEach((e) => alt.appendChild(el('span', 'nd-et', '#' + e)));
    alt.appendChild(el('span', 'nd-tarih', new Date(n.g || n.ts).toLocaleDateString('tr-TR')));
    c.appendChild(alt); c.onclick = () => { if (n._v) { if (window.Notlarim && window.Notlarim.tefsirNotAc) window.Notlarim.tefsirNotAc(n._v.key, n._v.g, yenileListe); } else duzenle(n.id); }; return c;
  }

  /* ── düzenleyici ── */

  /* ── Not düzenleyici: Kütüphane'deki tam sayfa not sistemi (not araçları, ad alanı) ── */
  function duzenle(id, ilk) {
    if (!window.NotSayfa) return duzenleEski(id, ilk);
    let n = id ? S.notlar[id] : null; const yeniMi = !n;
    if (!n) n = { id: yeniId(), baslik: '', govde: '', renk: '', ayet: (ilk && ilk.ayet) || [], etiket: [], sabit: false, tur: (ilk && ilk.tur) || 'not', kaynaklar: (ilk && ilk.kaynaklar) || [], surum: [], ts: Date.now(), g: Date.now() };
    if (ilk) Object.assign(n, ilk);
    const kayitliGovde = n.govde; let sonSurum = 0;
    const tur = n.tur === 'kiyas' ? '⚖ Kıyas notu' : n.tur === 'yz' ? '🤖 Yapay zekâ notu' : '✍ Kendi notum';
    return window.NotSayfa.ac({
      baslik: yeniMi ? '📝 Yeni not' : '📝 Not', rozet: tur,
      adAlani: true, ad: n.baslik || '', adYer: 'Not adı',
      metin: n.govde || '', yeni: yeniMi, otoKaydet: true, kirli: yeniMi && !!(n.govde || n.baslik),
      renk: n.renk || '', renkler: RENKLER.map(([kod, ad, hex]) => [kod, '', ad, hex]),
      sabit: !!n.sabit, kaynaklar: n.kaynaklar || [],
      etiket: (n.etiket || []).map((t) => '#' + t).join(' '), etiketOner: konuOnerileri(),
      ayet: ayetYaz(n.ayet || []),
      onKaydet: (v) => {
        const et = Array.from(new Set(String(v.etiket || '').split(/[\s,;]+/).map((t) => t.replace(/^#+/, '').toLocaleLowerCase('tr')).filter(Boolean)));
        const ay = ayetCoz(v.ayet);
        const bos = !v.ad && !v.metin.trim() && !ay.length && !(v.kaynaklar || []).length;
        if (bos && !S.notlar[n.id]) return;
        if (kayitliGovde !== v.metin && kayitliGovde && String(kayitliGovde).trim()) { (n.surum = n.surum || []).push({ t: kayitliGovde, g: Date.now() }); if (n.surum.length > 20) n.surum.shift(); }
        n.baslik = v.ad; n.govde = v.metin; n.etiket = et; n.ayet = ay; n.renk = v.renk || ''; n.sabit = !!v.sabit; n.kaynaklar = v.kaynaklar || [];
        n.g = Date.now(); n.sil = false; S.notlar[n.id] = n; degisti();
      },
      onSil: yeniMi ? null : () => { sil(n.id); },
      onKapat: () => { yenileListe(); },
    });
  }

  function duzenleEski(id, ilk) {
    let n = id ? S.notlar[id] : null; const yeniMi = !n;
    if (!n) n = { id: yeniId(), baslik: '', govde: '', renk: '', ayet: (ilk && ilk.ayet) || [], etiket: [], sabit: false, tur: (ilk && ilk.tur) || 'not', kaynaklar: (ilk && ilk.kaynaklar) || [], surum: [], ts: Date.now(), g: Date.now() };
    if (ilk) Object.assign(n, ilk);
    let kayitliGovde = n.govde, sonSurumTs = 0;
    const P = pencere(yeniMi ? '📝 Yeni not' : '📝 Not', () => { flush(); yenileListe(); }, true);
    const k = P.k;
    const renkSat = el('div', 'nd-renkler'); k.appendChild(renkSat);
    const bas = el('input', 'nd-baslik'); bas.placeholder = 'Başlık'; bas.value = n.baslik; k.appendChild(bas);
    const pin = el('button', 'df-btn', n.sabit ? '📌 Sabit' : '📍 Sabitle'); pin.onclick = () => { n.sabit = !n.sabit; pin.textContent = n.sabit ? '📌 Sabit' : '📍 Sabitle'; kaydet(true); };
    const renkCiz = () => { renkSat.innerHTML = ''; RENKLER.forEach(([kod, ad, hex]) => { const b = el('button', 'nd-rb' + (n.renk === kod ? ' on' : '')); b.style.background = hex; b.title = ad; b.onclick = () => { n.renk = kod; renkCiz(); kaydet(true); }; renkSat.appendChild(b); }); };
    renkCiz();
    // kaynaklar (kıyas / yz)
    const kaynakKap = el('div'); k.appendChild(kaynakKap);
    const kaynakCiz = () => {
      kaynakKap.innerHTML = '';
      (n.kaynaklar || []).forEach((s, i) => {
        const d = el('div', 'nd-kaynak'); const x = el('button', null, '✕'); x.title = 'Kaynağı çıkar'; x.onclick = () => { n.kaynaklar.splice(i, 1); kaynakCiz(); kaydet(true); };
        d.appendChild(x); d.appendChild(el('b', null, s.ad || 'Kaynak')); d.appendChild(document.createTextNode(s.metin || '')); if (s.url) { const a = el('a', null, ' ↗'); a.href = s.url; a.target = '_blank'; a.rel = 'noopener'; d.appendChild(a); } kaynakKap.appendChild(d);
      });
    };
    kaynakCiz();
    const ta = el('textarea', 'nd-govde'); ta.placeholder = 'Notunuzu yazın…'; ta.value = n.govde; k.appendChild(ta);
    // geri al / yinele (metin içi)
    const geri = [], ileri = []; let cur = ta.value, tz = null;
    const arac = el('div', 'nd-arac'); k.appendChild(arac);
    const bGeri = el('button', 'df-btn', '↶ Geri al'), bIleri = el('button', 'df-btn', '↷ Yinele'), bSurum = el('button', 'df-btn', '🕘 Eski sürümler');
    const dugmeGuncel = () => { bGeri.disabled = !geri.length && ta.value === cur; bIleri.disabled = !ileri.length; };
    const commit = () => { clearTimeout(tz); if (ta.value !== cur) { geri.push(cur); if (geri.length > 200) geri.shift(); cur = ta.value; ileri.length = 0; } dugmeGuncel(); };
    ta.addEventListener('input', () => { clearTimeout(tz); tz = setTimeout(() => { commit(); kaydet(); }, 450); dugmeGuncel(); });
    bGeri.onclick = () => { commit(); if (!geri.length) return; ileri.push(cur); cur = geri.pop(); ta.value = cur; dugmeGuncel(); kaydet(); };
    bIleri.onclick = () => { if (!ileri.length) return; geri.push(cur); cur = ileri.pop(); ta.value = cur; dugmeGuncel(); kaydet(); };
    bSurum.onclick = () => surumler();
    arac.appendChild(bGeri); arac.appendChild(bIleri); arac.appendChild(bSurum); arac.appendChild(pin); dugmeGuncel();
    function surumler() {
      const Q = pencere('🕘 Eski sürümler'); const l = (n.surum || []).slice().reverse();
      if (!l.length) Q.k.appendChild(el('div', 'nd-bos', 'Henüz eski sürüm yok. Notu değiştirdikçe önceki hâller burada saklanır.'));
      l.forEach((s) => { const d = el('div', 'nd-surum'); d.appendChild(el('small', null, new Date(s.g).toLocaleString('tr-TR'))); d.appendChild(document.createTextNode(kisalt(s.t, 260))); d.onclick = () => { commit(); geri.push(cur); cur = s.t; ta.value = s.t; ileri.length = 0; dugmeGuncel(); kaydet(true); Q.kapat(); toast('Eski sürüm geri getirildi (↶ ile geri alınabilir)'); }; Q.k.appendChild(d); });
    }
    // âyet bağı
    k.appendChild(el('div', 'nd-l', 'Âyet bağı'));
    const ayKap = el('div', 'nd-alt'); k.appendChild(ayKap);
    const ay = el('input', 'nd-in'); ay.placeholder = 'Âyet ekle: 18:83-98, 2:255'; k.appendChild(ay);
    const ayCiz = () => {
      ayKap.innerHTML = '';
      (n.ayet || []).forEach((r, i) => { const b = el('button', 'nd-ay', ayetEtiket(r) + ' ✕'); b.title = 'Bağı kaldır'; b.onclick = () => { n.ayet.splice(i, 1); ayCiz(); kaydet(true); }; ayKap.appendChild(b); });
      if (!(n.ayet || []).length) ayKap.appendChild(el('span', 'nd-et', 'Bağlı âyet yok'));
    };
    const ayEkle = () => { const l = ayetCoz(ay.value); if (!l.length) { if (ay.value.trim()) toast('Âyet biçimi anlaşılmadı (ör. 18:83-98)'); return; } l.forEach((r) => { if (!(n.ayet || []).some((x) => x.sure === r.sure && x.bas === r.bas && x.bit === r.bit)) (n.ayet = n.ayet || []).push(r); }); ay.value = ''; ayCiz(); kaydet(true); };
    ay.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); ayEkle(); } }); ay.addEventListener('blur', ayEkle);
    const simdi = el('button', 'df-btn', '＋ Şu an açık âyeti bağla'); simdi.style.marginTop = '6px';
    simdi.onclick = () => { const d = window.TefsirKarsilastir && window.TefsirKarsilastir.durum ? window.TefsirKarsilastir.durum() : null; if (!d || !d.sNo) { toast('Açık âyet yok'); return; } ay.value = d.sNo + ':' + d.aNo; ayEkle(); };
    k.appendChild(simdi); ayCiz();
    k.appendChild(el('div', 'nd-l', 'Etiket'));
    const et = el('input', 'nd-in'); et.placeholder = '#konu  (ilk etiket = notun konusu)  #diğer'; et.value = (n.etiket || []).map((t) => '#' + t).join(' '); k.appendChild(et);
    const sat = el('div', 'nd-arac'); sat.style.marginTop = '16px';
    const bBitti = el('button', 'df-btn ana', 'Bitti'); bBitti.onclick = () => P.kapat();
    sat.appendChild(bBitti);
    if (!yeniMi || S.notlar[n.id]) { const bSil = el('button', 'df-btn kirmizi', '🗑 Sil'); bSil.onclick = () => { clearTimeout(tz); P.ov.remove(); listeP && yenileListe(); sil(n.id); }; sat.appendChild(bSil); }
    k.appendChild(sat); k.appendChild(el('div', 'nd-durum', durumMetni()));
    function etiketler() { return Array.from(new Set(String(et.value || '').split(/[\s,;]+/).map((t) => t.replace(/^#+/, '').toLocaleLowerCase('tr')).filter(Boolean))); }
    function kaydet(zorla) {
      n.baslik = bas.value.trim(); n.govde = ta.value; n.etiket = etiketler();
      const bos = !n.baslik && !n.govde.trim() && !(n.ayet || []).length && !(n.kaynaklar || []).length;
      if (bos && !S.notlar[n.id]) return;
      if (kayitliGovde !== n.govde && kayitliGovde && kayitliGovde.trim() && Date.now() - sonSurumTs > 45000) { (n.surum = n.surum || []).push({ t: kayitliGovde, g: Date.now() }); if (n.surum.length > 20) n.surum.shift(); sonSurumTs = Date.now(); }
      kayitliGovde = n.govde; n.g = Date.now(); n.sil = false; S.notlar[n.id] = n; degisti();
    }
    function flush() { commit(); kaydet(); }
    bas.addEventListener('input', () => kaydet()); et.addEventListener('input', () => kaydet());
    setTimeout(() => { try { (yeniMi ? bas : ta).focus(); } catch (e) {} }, 60);
    return P;
  }

  window.NotDefteri = {
    ac, duzenle, ekle, sil, senkron, konuSor, yenile: yenileListe,
    guncelle: (id, a) => { const n = S.notlar[id]; if (!n) return false; Object.assign(n, a || {}); n.g = Date.now(); n.sil = false; degisti(); return true; },
    yeni: (o) => { const id = ekle(o || {}); return id; },
    notlar: (hepsi) => (hepsi ? canliHepsi() : canli()),
    kavramNotlari: () => canliHepsi().filter(kavramMi),
    ayetNotlari: (s, a) => canli().filter((n) => (n.ayet || []).some((r) => r.sure === s && r.bas <= a && r.bit >= a)),
    ayetCoz, ayetYaz,
    veri: () => JSON.parse(JSON.stringify(S)),
    yukle: (v, mod) => { if (!v || !v.notlar) return 0; const once = Object.keys(S.notlar).length; S = (mod === 'degistir') ? { v: 1, notlar: v.notlar } : birlestir(S, v); degisti(); return Object.keys(S.notlar).length - (mod === 'degistir' ? 0 : once); },
    kiyasNotu: (kaynaklar, s, a) => duzenle(null, { tur: 'kiyas', ayet: s ? [{ sure: s, bas: a, bit: a }] : [], kaynaklar }),
    _durum: () => S,
  };
})();
