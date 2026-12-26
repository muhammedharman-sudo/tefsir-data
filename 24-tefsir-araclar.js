/* 24-tefsir-araclar.js — Tefsir ekranındaki araç satırı + Kıyaslama tepsisi.
 * Düğmeler: 📝 Not (âyetin notları) · 🤖 Yapay zekâ · ✓ Okudum (süreli otomatik) · 📔 Defter · 👁 Okuduklarım · 💾 Yedek.
 * Kıyaslama notu: tefsir metninde cümle seç → "⚖ Kıyasa ekle" → iki/çok alıntı tepside birikir → "Kıyas notu" ile Not Defteri'ne kaydedilir
 * (istersen yapay zekâ yalnız bu alıntılardan taslak karşılaştırma cümlesi önerir).
 * 13-tefsir-karsilastir.js her çizimde TefsirAraclar.cubuk(sNo, aNo) çağırır. */
(function () {
  'use strict';
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const sureAd = (n) => (typeof SURELER !== 'undefined' && SURELER[n - 1]) ? SURELER[n - 1].isim : 'Sûre ' + n;
  const toast = (m, g) => { try { window.DefterUI.toast(m, g); } catch (e) {} };
  const durum = () => (window.TefsirKarsilastir && window.TefsirKarsilastir.durum) ? window.TefsirKarsilastir.durum() : {};

  const css = document.createElement('style');
  css.textContent =
    '.ta-cubuk{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:0 0 10px}.ta-cubuk button{padding:10px 6px;border-radius:12px;border:1px solid var(--border,#ddd);background:var(--paper,#fbf9f3);color:var(--ink,#25232b);font:600 13px "Source Serif 4",serif;cursor:pointer;box-shadow:var(--tt-gol,none);line-height:1.25}' +
    '.ta-cubuk button.oi-chip{font-size:12.5px}.ta-cubuk button.yz{background:linear-gradient(135deg,rgba(128,98,176,.18),rgba(74,127,181,.14));border-color:rgba(128,98,176,.5)}' +
    '#ta-ust{position:fixed;top:92px;left:8px;right:8px;z-index:9001;display:none;flex-direction:column;gap:8px;font-family:"Source Serif 4",serif;pointer-events:none}#ta-ust>*{pointer-events:auto}' +
    '#ta-kiyasekle{align-self:flex-end;background:var(--gold,#9c7424);color:#fff;border:0;border-radius:999px;padding:11px 20px;font:700 14.5px "Source Serif 4",serif;box-shadow:0 6px 20px rgba(0,0,0,.3)}' +
    '#ta-tepsi{background:var(--ink,#25232b);color:var(--paper,#fff);border-radius:16px;padding:10px 12px;box-shadow:0 8px 28px rgba(0,0,0,.35)}' +
    '#ta-tepsi .t{display:flex;align-items:center;gap:8px;font:700 14px "Source Serif 4",serif}#ta-tepsi .t span{flex:1}#ta-tepsi button{border:1px solid rgba(255,255,255,.35);background:none;color:inherit;border-radius:10px;padding:6px 10px;font:600 13px "Source Serif 4",serif;cursor:pointer}#ta-tepsi button.ana{background:var(--gold2,#f1d9a0);color:#2a2208;border-color:transparent}' +
    '#ta-tepsi .l{max-height:120px;overflow:auto;margin-top:6px;font-size:12.5px;line-height:1.4;opacity:.92}#ta-tepsi .l div{padding:3px 0;border-top:1px solid rgba(255,255,255,.18)}#ta-tepsi .l b{color:var(--gold2,#f1d9a0)}';
  document.head.appendChild(css);

  function cubuk(s, a) {
    const w = el('div', 'ta-cubuk');
    const nSay = window.NotDefteri ? window.NotDefteri.ayetNotlari(s, a).length : 0;
    const bNot = el('button', null, '📝 Not' + (nSay ? ' (' + nSay + ')' : ''));
    bNot.onclick = () => { if (!window.NotDefteri) return; const ay = [{ sure: s, bas: a, bit: a }]; if (nSay) window.NotDefteri.ac({ ayet: ay }); else window.NotDefteri.duzenle(null, { ayet: ay }); };
    const bYz = el('button', 'yz', '🤖 Yapay zekâ'); bYz.onclick = () => { if (window.YapayZeka) window.YapayZeka.ac(s, a); };
    w.appendChild(bNot); w.appendChild(bYz);
    w.appendChild(window.OkumaIzi ? window.OkumaIzi.chip(s, a) : el('span'));
    const bDef = el('button', null, '📔 Defter'); bDef.onclick = () => { if (window.NotDefteri) window.NotDefteri.ac(); };
    const bOk = el('button', null, '👁 Okuduklarım'); bOk.onclick = () => { if (window.OkumaIzi) window.OkumaIzi.ac(); };
    const bYe = el('button', null, '💾 Yedek'); bYe.onclick = () => { if (window.Yedek) window.Yedek.ac(); };
    w.appendChild(bDef); w.appendChild(bOk); w.appendChild(bYe);
    return w;
  }

  /* ── Kıyaslama tepsisi (üstte; seçim çubuğu ve alt gezinmeyle çakışmaz) ── */
  let kiyas = []; let secimMetin = null;
  const ust = () => { let t = document.getElementById('ta-ust'); if (t) return t; t = el('div'); t.id = 'ta-ust'; document.body.appendChild(t); return t; };
  function ciz() {
    const u = ust(); u.innerHTML = '';
    if (!secimMetin && !kiyas.length) { u.style.display = 'none'; return; }
    u.style.display = 'flex';
    if (secimMetin) {
      const b = el('button', null, '⚖ Kıyasa ekle'); b.id = 'ta-kiyasekle';
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); kiyasaEkle(); }); b.addEventListener('mousedown', (e) => e.preventDefault()); b.addEventListener('touchstart', (e) => { e.preventDefault(); kiyasaEkle(); }, { passive: false });
      u.appendChild(b);
    }
    if (kiyas.length) tepsiYap(u);
  }
  function kaynakAdi(node) {
    let n = node && (node.nodeType === 1 ? node : node.parentElement);
    const kap = n && n.closest('.tk-kart, .tk-kutu');
    if (!kap) return 'Tefsir';
    const bas = kap.querySelector('.tk-bas, summary');
    if (bas) { const t = bas.textContent.replace(/\s+/g, ' ').trim(); return t.split(/\s[·•]\s|\s\d+(?:[-–,]\d+)*\.?\s*âyet/)[0].trim() || 'Tefsir'; }
    return 'Tefsir';
  }
  function secimOku() {
    const sel = window.getSelection();
    const kapat = () => { if (secimMetin) { secimMetin = null; ciz(); } };
    if (!sel || !sel.rangeCount || sel.isCollapsed) { kapat(); return; }
    const r = sel.getRangeAt(0); const kok = document.getElementById('tefsirler-ic');
    const n = r.commonAncestorContainer; const nn = n.nodeType === 1 ? n : n.parentElement;
    if (!kok || !nn || !kok.contains(nn) || !nn.closest('.tk-kart, .tk-kutu') || nn.closest('.ta-cubuk, .tt-ayet, .ka-cubuk, #ta-ust')) { kapat(); return; }
    const m = sel.toString().replace(/\s+/g, ' ').trim();
    if (m.length < 8) { kapat(); return; }
    secimMetin = { metin: m, ad: kaynakAdi(r.startContainer) }; ciz();
  }
  let zaman = null;
  document.addEventListener('selectionchange', () => { clearTimeout(zaman); zaman = setTimeout(secimOku, 250); });
  function kiyasaEkle() {
    if (!secimMetin) return; const d = durum();
    if (kiyas.length && (kiyas[0].s !== d.sNo || kiyas[0].a !== d.aNo)) { kiyas = []; }
    if (!kiyas.some((x) => x.metin === secimMetin.metin)) kiyas.push({ ad: secimMetin.ad, metin: secimMetin.metin, s: d.sNo, a: d.aNo });
    try { window.getSelection().removeAllRanges(); } catch (e) {}
    secimMetin = null; ciz();
    if (kiyas.length === 1) toast('1. alıntı eklendi — şimdi başka bir tefsirden seçin');
  }
  function tepsiYap(u) {
    const t = el('div'); t.id = 'ta-tepsi'; u.appendChild(t);
    const ustS = el('div', 't'); ustS.appendChild(el('span', null, '⚖ Kıyas (' + kiyas.length + ') · ' + sureAd(kiyas[0].s) + ' ' + kiyas[0].s + ':' + kiyas[0].a));
    const not = el('button', 'ana', 'Kıyas notu'); not.onclick = () => notla(false);
    const tas = el('button', null, '🤖 Taslak'); tas.onclick = () => notla(true);
    const tem = el('button', null, '✕'); tem.onclick = () => { kiyas = []; ciz(); };
    ustS.appendChild(not); ustS.appendChild(tas); ustS.appendChild(tem); t.appendChild(ustS);
    const l = el('div', 'l'); kiyas.forEach((x, i) => { const d = el('div'); d.appendChild(el('b', null, x.ad + ': ')); d.appendChild(document.createTextNode(x.metin.length > 110 ? x.metin.slice(0, 110) + '…' : x.metin)); const c = el('button', null, '✕'); c.style.cssText = 'float:right;padding:0 6px;font-size:12px'; c.onclick = () => { kiyas.splice(i, 1); ciz(); }; d.appendChild(c); l.appendChild(d); }); t.appendChild(l);
  }
  async function notla(taslak) {
    if (!window.NotDefteri || !kiyas.length) return;
    const kay = kiyas.map((x) => ({ ad: x.ad, metin: x.metin })); const s = kiyas[0].s, a = kiyas[0].a;
    let govde = '';
    if (taslak) {
      if (kiyas.length < 2) { toast('Taslak için en az 2 alıntı ekleyin'); return; }
      if (!window.YapayZeka || !window.YapayZeka.anahtarVar()) { toast('Önce Gemini API anahtarını girin (Daha → Gemini API Anahtarı)'); return; }
      toast('Taslak hazırlanıyor…');
      try {
        const sis = window.YapayZeka.KIYAS + '\nBu görevde yalnız aşağıdaki seçili alıntılar var; başlıkları kullanma, 2-4 cümlelik kısa bir karşılaştırma notu yaz.';
        const c = await window.YapayZeka.cagir(sis, [{ rol: 'user', metin: kay.map((x) => '[' + x.ad + '] ' + x.metin).join('\n\n') + '\n\nGÖREV: Bu alıntıları karşılaştır.' }], false);
        govde = 'Yapay zekâ taslağı (düzeltin):\n' + c.metin;
      } catch (e) { toast('Taslak yazılamadı: ' + e.message); }
    }
    window.NotDefteri.konuSor((konu) => {
      window.NotDefteri.duzenle(null, { tur: 'kiyas', ayet: [{ sure: s, bas: a, bit: a }], kaynaklar: kay, renk: 'turuncu', baslik: '⚖ ' + sureAd(s) + ' ' + s + ':' + a + ' — kıyas', govde, etiket: konu ? [konu] : [] });
      kiyas = []; ciz();
    });
  }

  window.TefsirAraclar = { cubuk, kiyasTepsisi: () => kiyas.slice() };
})();
