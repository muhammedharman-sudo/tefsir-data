/* 26-not-sayfa.js — Tam sayfa modern not sistemi (Kütüphane + Kavram makaleleri)
   - NotSayfa.ac(o)    → tam sayfa not okuma/yazma (Sûre notlarıyla aynı yazım dili: **kalın**, > alıntı, >> vurgu, # başlık, ## alt başlık, --- ayraç, [[2:255]] atıf, {{2:255}} âyet kutusu)
   - NotSayfa.liste(o) → tam sayfa, 2 sütunlu kare kartlı not listesi (arama + süzgeç + “＋ Yeni not”)
   Veri modeli bu modülde YOK: kaydetme/silme işini çağıran modül (7b, Kavram) yapar. */
(function () {
  const $ = (id) => document.getElementById(id);
  function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined && text !== null) e.textContent = text; return e; }
  function lsOku(k, v) { try { const x = localStorage.getItem(k); return x === null ? v : x; } catch (e) { return v; } }
  function lsYaz(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

  const CSS = `
  .nsy{position:fixed;inset:0;z-index:10050;background:var(--paper,#fff);color:var(--ink,#222);display:flex;flex-direction:column;font-family:'Source Serif 4',Georgia,serif}
  .nsy-bas{display:flex;align-items:center;gap:8px;padding:10px 12px;border-bottom:1px solid var(--border,#ddd);flex:0 0 auto;background:var(--paper,#fff)}
  .nsy-bas b{flex:1;font-size:16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .nsy-ib{border:1px solid var(--border,#ddd);background:var(--paper2,#f6f3ec);color:var(--ink,#222);border-radius:10px;min-width:38px;height:38px;font-size:16px;cursor:pointer;padding:0 8px;font-family:inherit}
  .nsy-ib:active{transform:scale(.95)}
  .nsy-gov{flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:14px 16px 24px}
  .nsy-alinti{border-left:4px solid var(--gold,#b8892b);background:var(--paper2,#f6f3ec);border-radius:10px;padding:10px 12px;font-size:14px;line-height:1.7;margin-bottom:12px;max-height:180px;overflow:auto}
  .nsy-rozet{display:inline-block;font-size:12px;padding:2px 9px;border-radius:999px;background:var(--paper2,#f6f3ec);border:1px solid var(--border,#ddd);margin:0 6px 8px 0}
  .nsy-turler{display:flex;gap:6px;overflow-x:auto;padding:2px 0 10px;scrollbar-width:none}
  .nsy-turler::-webkit-scrollbar{display:none}
  .nsy-tur{flex:0 0 auto;border:1px solid var(--border,#ddd);background:transparent;color:var(--ink,#222);border-radius:999px;padding:6px 12px;font-size:13px;cursor:pointer;font-family:inherit;white-space:nowrap}
  .nsy-tur.sec{background:var(--gold,#b8892b);color:#fff;border-color:var(--gold,#b8892b)}
  .nsy-oku{font-size:var(--nsy-fs,17px);line-height:1.9;min-height:120px;padding:2px 0}
  .nsy-bos{color:var(--muted,#888);font-style:italic}
  .nsy-ta{width:100%;box-sizing:border-box;min-height:46vh;border:1px solid var(--border,#ddd);border-radius:12px;background:var(--paper,#fff);color:var(--ink,#222);padding:12px;font-size:var(--nsy-fs,17px);line-height:1.8;font-family:inherit;resize:none;outline:none}
  .nsy-ta:focus{border-color:var(--gold,#b8892b)}
  .nsy-det{margin-top:14px;border:1px solid var(--border,#ddd);border-radius:12px;padding:8px 12px}
  .nsy-det summary{cursor:pointer;font-size:14px;color:var(--muted,#888);padding:4px 0}
  .nsy-in{width:100%;box-sizing:border-box;border:1px solid var(--border,#ddd);border-radius:10px;background:var(--paper,#fff);color:var(--ink,#222);padding:9px 10px;font-size:14px;margin:6px 0;font-family:inherit}
  .nsy-yardim{font-size:12px;color:var(--muted,#888);line-height:1.5}
  .nsy-arac{display:flex;gap:6px;overflow-x:auto;padding:8px 10px;border-top:1px solid var(--border,#ddd);background:var(--paper2,#f6f3ec);flex:0 0 auto;scrollbar-width:none}
  .nsy-arac::-webkit-scrollbar{display:none}
  .nsy-arac button{flex:0 0 auto;min-width:42px;height:40px;border:1px solid var(--border,#ddd);border-radius:10px;background:var(--paper,#fff);color:var(--ink,#222);font-size:15px;font-weight:700;cursor:pointer;font-family:inherit}
  .nsy-arac button:active{background:var(--gold,#b8892b);color:#fff}
  .nsy-alt{display:flex;gap:8px;padding:10px 12px calc(10px + env(safe-area-inset-bottom,0px));border-top:1px solid var(--border,#ddd);flex:0 0 auto;background:var(--paper,#fff)}
  .nsy-alt button{flex:1;height:44px;border-radius:12px;border:1px solid var(--border,#ddd);background:var(--paper2,#f6f3ec);color:var(--ink,#222);font-size:15px;cursor:pointer;font-family:inherit}
  .nsy-alt button.ana{flex:2;background:var(--gold,#b8892b);border-color:var(--gold,#b8892b);color:#fff;font-weight:700}
  .nsy-alt button.tehlike{flex:0 0 52px}
  /* liste */
  .nsy-ara{display:flex;gap:8px;padding:10px 12px 0}
  .nsy-ara input{flex:1;box-sizing:border-box;border:1px solid var(--border,#ddd);border-radius:12px;background:var(--paper,#fff);color:var(--ink,#222);padding:10px 12px;font-size:15px;font-family:inherit}
  .nsy-chip-sat{display:flex;gap:6px;overflow-x:auto;padding:8px 12px 4px;scrollbar-width:none;flex:0 0 auto}
  .nsy-chip-sat::-webkit-scrollbar{display:none}
  .nsy-chip{flex:0 0 auto;border:1px solid var(--border,#ddd);background:transparent;color:var(--ink,#222);border-radius:999px;padding:5px 11px;font-size:13px;cursor:pointer;font-family:inherit;white-space:nowrap}
  .nsy-chip.sec{background:var(--gold,#b8892b);color:#fff;border-color:var(--gold,#b8892b)}
  .nsy-izgara{display:grid;grid-template-columns:1fr 1fr;gap:10px;padding:8px 12px 90px}
  .nsy-kare{position:relative;display:flex;flex-direction:column;gap:5px;text-align:left;min-height:132px;border:1px solid var(--border,#ddd);border-left:5px solid var(--gold,#b8892b);border-radius:14px;background:var(--paper2,#f6f3ec);color:var(--ink,#222);padding:10px 10px 8px;cursor:pointer;font-family:inherit;overflow:hidden}
  .nsy-kare:active{transform:scale(.98)}
  .nsy-kare-r{font-size:11px;color:var(--muted,#888);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .nsy-kare-b{font-size:14px;font-weight:700;line-height:1.3;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
  .nsy-kare-o{font-size:12.5px;line-height:1.5;color:var(--ink,#222);opacity:.85;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;flex:1}
  .nsy-kare-a{font-size:11px;color:var(--muted,#888);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .nsy-kare-e{font-size:11px;color:var(--gold,#b8892b);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .nsy-fab{position:absolute;right:16px;bottom:calc(18px + env(safe-area-inset-bottom,0px));height:50px;padding:0 20px;border-radius:999px;border:none;background:var(--gold,#b8892b);color:#fff;font-size:16px;font-weight:700;box-shadow:0 6px 18px rgba(0,0,0,.3);cursor:pointer;font-family:inherit}
  .nsy-bosmsj{padding:30px 20px;text-align:center;color:var(--muted,#888);font-size:14px;line-height:1.6;grid-column:1/-1}
  .nsy-sari{border-left-color:#e0b400}.nsy-yesil{border-left-color:#3f9b5b}.nsy-mavi{border-left-color:#3d7dca}.nsy-pembe{border-left-color:#d4558a}.nsy-turuncu{border-left-color:#e07a2a}.nsy-mor{border-left-color:#8a5bc2}
  `;
  (function stil() { if ($('nsy-css')) return; const s = document.createElement('style'); s.id = 'nsy-css'; s.textContent = CSS; document.head.appendChild(s); })();

  const listeler = []; // açık listeler (tazele için)
  function tazele() { listeler.slice().forEach((l) => { if (l.ov.parentNode) l.ciz(); else listeler.splice(listeler.indexOf(l), 1); }); }

  function yaziBoyu(d) {
    let f = parseInt(lsOku('nsy_fs', '17'), 10) || 17;
    f = Math.max(13, Math.min(28, f + (d || 0)));
    if (d) lsYaz('nsy_fs', String(f));
    document.documentElement.style.setProperty('--nsy-fs', f + 'px');
  }

  function ekle(ta, bas, son) { // geri alınabilir ekleme
    ta.focus();
    let ok = false;
    try { ta.setSelectionRange(bas[0], bas[1]); ok = document.execCommand('insertText', false, son); } catch (e) {}
    if (!ok) { ta.value = ta.value.slice(0, bas[0]) + son + ta.value.slice(bas[1]); }
    ta.dispatchEvent(new Event('input'));
  }
  function araEkle(ta, tip) {
    const b = ta.selectionStart, e = ta.selectionEnd, sec = ta.value.slice(b, e);
    const satirBasi = b === 0 || ta.value[b - 1] === '\n' ? '' : '\n';
    let t = '', imlec = null;
    switch (tip) {
      case 'bold': t = '**' + (sec || 'metin') + '**'; break;
      case 'alinti': t = satirBasi + '> ' + (sec || 'alıntı'); break;
      case 'vurgu': t = satirBasi + '>> ' + (sec || 'vurgu'); break;
      case 'baslik': t = satirBasi + '# ' + (sec || 'Başlık'); break;
      case 'alt': t = satirBasi + '## ' + (sec || 'Alt başlık'); break;
      case 'ayrac': t = satirBasi + '---\n'; break;
      case 'atif': { const v = window.prompt('Âyet atfı (örn. 2:255 veya 3:42-43):', ''); if (!v) return; t = '[[' + v.trim() + ']]'; break; }
      case 'ayet': { const v = window.prompt('Metne eklenecek âyet (örn. 2:255 veya 3:42-43):', ''); if (!v) return; t = satirBasi + '{{' + v.trim() + '}}\n'; break; }
      case 'geri': ta.focus(); try { document.execCommand('undo'); } catch (x) {} ta.dispatchEvent(new Event('input')); return;
      case 'ileri': ta.focus(); try { document.execCommand('redo'); } catch (x) {} ta.dispatchEvent(new Event('input')); return;
    }
    ekle(ta, [b, e], t);
    if (!sec && (tip === 'bold' || tip === 'alinti' || tip === 'vurgu' || tip === 'baslik' || tip === 'alt')) {
      // yer tutucuyu seçili bırak: yazınca üzerine yazılsın
      const yt = { bold: 'metin', alinti: 'alıntı', vurgu: 'vurgu', baslik: 'Başlık', alt: 'Alt başlık' }[tip];
      const bitis = ta.selectionStart; const basla = bitis - yt.length - (tip === 'bold' ? 2 : 0);
      try { ta.setSelectionRange(basla, basla + yt.length); } catch (x) {}
    }
  }
  const ARACLAR = [['geri', '↶', 'Geri al'], ['ileri', '↷', 'Yinele'], ['bold', 'B', 'Kalın'], ['alinti', '❝', 'Alıntı'], ['vurgu', '✨', 'Vurgu kartı'], ['baslik', 'H1', 'Başlık'], ['alt', 'H2', 'Alt başlık'], ['ayrac', '—', 'Ayraç'], ['atif', '[2:255]', 'Âyet atfı'], ['ayet', '﴾ ﴿', 'Âyet kutusu']];

  /* ═══ Tam sayfa not ═══
     o: { baslik, rozet, alinti, alintiSinif, metin, tur, turler:[[kod,em,ad]], etiket:'#a #b', etiketOner:['a','b'], ayet:'3:42', ayetBaslangic:fn,
          yeni:boolean, onKaydet(v)→false ise açık kalır, onSil(), onGit(), gitAd, onKapat() }  v = {metin,tur,etiket,ayet} */
  function ac(o) {
    o = o || {}; yaziBoyu(0);
    const ov = el('div', 'nsy'); ov.setAttribute('role', 'dialog');
    let duzenle = !!o.yeni || !String(o.metin || '').trim();
    let tur = o.tur || ''; let kirli = false;
    const kapat = (sor) => {
      if (sor && kirli && !confirm('Kaydedilmemiş değişiklikler var. Kapatılsın mı?')) return;
      ov.remove(); if (o.onKapat) { try { o.onKapat(); } catch (e) {} } tazele();
    };
    // başlık
    const bas = el('div', 'nsy-bas');
    const geri = el('button', 'nsy-ib', '‹'); geri.setAttribute('aria-label', 'Geri'); geri.onclick = () => kapat(true);
    const bsl = el('b', null, o.baslik || 'Not');
    const kucult = el('button', 'nsy-ib', 'A−'); kucult.onclick = () => yaziBoyu(-1);
    const buyut = el('button', 'nsy-ib', 'A+'); buyut.onclick = () => yaziBoyu(1);
    bas.appendChild(geri); bas.appendChild(bsl); bas.appendChild(kucult); bas.appendChild(buyut);
    ov.appendChild(bas);
    // gövde
    const gov = el('div', 'nsy-gov'); ov.appendChild(gov);
    if (o.rozet) gov.appendChild(el('span', 'nsy-rozet', o.rozet));
    if (o.alinti) { const q = el('div', 'nsy-alinti ' + (o.alintiSinif || ''), o.alinti); gov.appendChild(q); }
    if (o.turler && o.turler.length) {
      const tr = el('div', 'nsy-turler');
      const dugmeler = [];
      o.turler.forEach(([kod, em, ad]) => {
        const b = el('button', 'nsy-tur' + (tur === kod ? ' sec' : ''), em + ' ' + ad);
        b.onclick = () => { tur = tur === kod ? '' : kod; kirli = true; dugmeler.forEach(([k2, b2]) => b2.classList.toggle('sec', k2 === tur)); };
        dugmeler.push([kod, b]); tr.appendChild(b);
      });
      gov.appendChild(tr);
    }
    const oku = el('div', 'nsy-oku'); gov.appendChild(oku);
    const ta = el('textarea', 'nsy-ta'); ta.placeholder = o.yer || 'Notunuzu yazın…  (alttaki araçlarla biçimlendirin)'; ta.value = o.metin || '';
    gov.appendChild(ta);
    ta.addEventListener('input', () => { kirli = true; });
    // ayrıntılar
    const det = el('details', 'nsy-det'); det.appendChild(el('summary', null, 'Ayrıntılar: etiket ve âyet bağı'));
    const et = el('input', 'nsy-in'); et.placeholder = 'Etiketler: #sabır #peygamberler/hz_meryem'; et.value = o.etiket || '';
    if (o.etiketOner && o.etiketOner.length) { const dl = el('datalist'); dl.id = 'nsy-dl'; o.etiketOner.forEach((t) => { const x = el('option'); x.value = '#' + t; dl.appendChild(x); }); et.setAttribute('list', 'nsy-dl'); det.appendChild(dl); }
    et.addEventListener('input', () => { kirli = true; });
    const ay = el('input', 'nsy-in'); ay.placeholder = 'Âyet bağı: 3:42-43, 19:16'; ay.value = o.ayet || '';
    let ayDokunuldu = !!ay.value; ay.addEventListener('input', () => { ayDokunuldu = true; kirli = true; });
    let renk = o.renk || '';
    if (o.renkler && o.renkler.length) {
      const rs = el('div', 'nsy-renkler'); rs.style.cssText = 'display:flex;gap:8px;align-items:center;margin:8px 0 2px;flex-wrap:wrap';
      rs.appendChild(el('span', 'nsy-yardim', 'Renk:'));
      o.renkler.forEach(([kod, sinif, ad]) => {
        const b = el('button', sinif, kod === 'yok' ? '∅' : ''); b.title = ad; b.type = 'button';
        b.style.cssText = 'width:30px;height:30px;border-radius:50%;border:2px solid ' + (renk === kod ? 'var(--ink,#222)' : 'transparent') + ';cursor:pointer;padding:0';
        b.onclick = () => { renk = kod; kirli = true; rs.querySelectorAll('button').forEach((x) => { x.style.borderColor = 'transparent'; }); b.style.borderColor = 'var(--ink,#222)'; };
        rs.appendChild(b);
      });
      det.appendChild(rs);
    }
    det.appendChild(et); det.appendChild(ay);
    det.appendChild(el('div', 'nsy-yardim', 'Âyet bağı, metindeki atıflardan önerilir; düzeltebilirsiniz. Bağlı not, o âyetin ilgili konular listesinde de görünür.'));
    gov.appendChild(det);
    if (o.ekBilgi) gov.appendChild(el('div', 'nsy-yardim', o.ekBilgi));
    // araç çubuğu
    const arac = el('div', 'nsy-arac');
    ARACLAR.forEach(([tip, yazi, ad]) => { const b = el('button', null, yazi); b.title = ad; b.setAttribute('aria-label', ad); b.onmousedown = (e) => e.preventDefault(); b.ontouchstart = (e) => { e.preventDefault(); b.click(); }; b.onclick = () => araEkle(ta, tip); arac.appendChild(b); });
    ov.appendChild(arac);
    // alt düğmeler
    const alt = el('div', 'nsy-alt'); ov.appendChild(alt);
    const kaydetB = el('button', 'ana', '✓ Kaydet');
    const duzB = el('button', null, '✏️ Düzenle');
    const gitB = o.onGit ? el('button', null, o.gitAd || 'Kitapta göster') : null;
    const silB = (!o.yeni && o.onSil) ? el('button', 'tehlike', '🗑') : null;
    function rozetCiz() { // okuma görünümü
      oku.innerHTML = '';
      const m = ta.value.trim();
      if (!m) { oku.appendChild(el('div', 'nsy-bos', 'Henüz yazı yok. “✏️ Düzenle” ile not yazabilirsiniz.')); return; }
      if (typeof notMarkdownRender === 'function') notMarkdownRender(m, oku);
      else m.split(/\n+/).forEach((s) => oku.appendChild(el('p', null, s)));
    }
    function gorunum() {
      oku.style.display = duzenle ? 'none' : ''; ta.style.display = duzenle ? '' : 'none'; arac.style.display = duzenle ? '' : 'none';
      kaydetB.style.display = duzenle ? '' : 'none'; duzB.style.display = duzenle ? 'none' : '';
      if (duzenle) { setTimeout(() => { try { ta.focus(); } catch (e) {} }, 60); } else rozetCiz();
    }
    duzB.onclick = () => { duzenle = true; gorunum(); };
    oku.addEventListener('dblclick', () => { duzenle = true; gorunum(); });
    kaydetB.onclick = () => {
      const v = { metin: ta.value.trim(), tur, etiket: et.value, ayet: ay.value, renk };
      if (!ayDokunuldu && !v.ayet && o.ayetOner) { try { v.ayet = o.ayetOner(v.metin) || ''; } catch (e) {} }
      let r; try { r = o.onKaydet && o.onKaydet(v); } catch (e) { alert('Kaydedilemedi: ' + e.message); return; }
      if (r === false) return;
      kirli = false; kapat(false);
    };
    alt.appendChild(kaydetB); alt.appendChild(duzB);
    if (gitB) { gitB.onclick = () => { kirli = false; kapat(false); o.onGit(); }; alt.appendChild(gitB); }
    if (silB) { silB.onclick = () => { if (!confirm('Bu not silinsin mi?')) return; try { o.onSil(); } catch (e) {} kirli = false; kapat(false); }; alt.appendChild(silB); }
    document.body.appendChild(ov);
    gorunum();
    return { kapat: () => kapat(false), ov };
  }

  /* ═══ Tam sayfa kare kartlı liste ═══
     o: { baslik, getir()→[{id,rozet,baslik,ozet,alt,renk,etiketler:[],tur,ayet}], onAc(id), onYeni(), ek:[{ad,f}], bos, onKapat }  */
  function liste(o) {
    o = o || {};
    const ov = el('div', 'nsy');
    const bas = el('div', 'nsy-bas');
    const geri = el('button', 'nsy-ib', '‹'); geri.onclick = () => { ov.remove(); const i = listeler.findIndex((l) => l.ov === ov); if (i >= 0) listeler.splice(i, 1); if (o.onKapat) { try { o.onKapat(); } catch (e) {} } };
    bas.appendChild(geri); bas.appendChild(el('b', null, o.baslik || 'Notlar'));
    (o.ek || []).forEach((x) => { const b = el('button', 'nsy-ib', x.ad); b.onclick = () => x.f(); bas.appendChild(b); });
    ov.appendChild(bas);
    const ara = el('div', 'nsy-ara'); const inp = el('input'); inp.type = 'search'; inp.placeholder = '🔎 Notlarda ara…'; ara.appendChild(inp); ov.appendChild(ara);
    const chips = el('div', 'nsy-chip-sat'); ov.appendChild(chips);
    const sc = el('div', 'nsy-gov'); sc.style.padding = '0'; const iz = el('div', 'nsy-izgara'); sc.appendChild(iz); ov.appendChild(sc);
    if (o.onYeni) { const f = el('button', 'nsy-fab', '＋ Yeni not'); f.onclick = () => o.onYeni(); ov.appendChild(f); }
    let secEt = null;
    function ciz() {
      const hepsi = (o.getir ? o.getir() : []) || [];
      const q = inp.value.trim().toLocaleLowerCase('tr');
      // süzgeç çipleri: türler + etiketler
      const say = {};
      hepsi.forEach((n) => { (n.etiketler || []).forEach((t) => { say[t] = (say[t] || 0) + 1; }); });
      chips.innerHTML = '';
      const tum = el('button', 'nsy-chip' + (!secEt ? ' sec' : ''), 'Tümü (' + hepsi.length + ')'); tum.onclick = () => { secEt = null; ciz(); }; chips.appendChild(tum);
      Object.entries(say).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'tr')).slice(0, 40).forEach(([t, c]) => { const b = el('button', 'nsy-chip' + (secEt === t ? ' sec' : ''), '#' + t + ' ' + c); b.onclick = () => { secEt = secEt === t ? null : t; ciz(); }; chips.appendChild(b); });
      chips.style.display = Object.keys(say).length ? '' : 'none';
      const ns = hepsi.filter((n) => (!secEt || (n.etiketler || []).includes(secEt)) && (!q || [n.baslik, n.ozet, n.alt, n.rozet, (n.etiketler || []).join(' ')].join(' ').toLocaleLowerCase('tr').includes(q)));
      iz.innerHTML = '';
      if (!ns.length) iz.appendChild(el('div', 'nsy-bosmsj', hepsi.length ? 'Bu aramaya uyan not yok.' : (o.bos || 'Henüz not yok. “＋ Yeni not” ile başlayın.')));
      ns.slice(0, 200).forEach((n) => {
        const k = el('button', 'nsy-kare' + (n.renk ? ' nsy-' + n.renk : ''));
        if (n.rozet) k.appendChild(el('div', 'nsy-kare-r', n.rozet));
        k.appendChild(el('div', 'nsy-kare-b', n.baslik || '(başlıksız)'));
        if (n.ozet) k.appendChild(el('div', 'nsy-kare-o', n.ozet));
        if (n.ayet) k.appendChild(el('div', 'nsy-kare-e', n.ayet));
        if (n.etiketler && n.etiketler.length) k.appendChild(el('div', 'nsy-kare-e', n.etiketler.slice(0, 3).map((t) => '#' + t).join(' ')));
        if (n.alt) k.appendChild(el('div', 'nsy-kare-a', n.alt));
        k.onclick = () => o.onAc && o.onAc(n.id);
        iz.appendChild(k);
      });
    }
    inp.oninput = ciz;
    document.body.appendChild(ov);
    const L = { ov, ciz, kapat: () => { ov.remove(); const i = listeler.indexOf(L); if (i >= 0) listeler.splice(i, 1); } }; listeler.push(L); ciz();
    return L;
  }

  function kapatListeler() { listeler.slice().forEach((l) => { try { l.ov.remove(); } catch (e) {} }); listeler.length = 0; }
  window.NotSayfa = { ac, liste, tazele, kapatListeler };
})();
