// ════════════════════════════════════════════════════════════════
//  SÛRE SAYFASI — her sûre için zengin, aşağı kayan bilgi sayfası   (window.SureSayfa)
//  • Kapak (ad, Arapça, Mekkî/Medenî, âyet, nüzûl, cüz) · Ana tema (senin yazdığın) · Sûre tasnifi · Bu sûredeki kıssalar (Kıssa Atlası)
//  • Konu dağılımı: sûre şeridi (kümeler orantılı renkli) + zaman çizgisi; her kümenin altına KENDİ notunu yazabilirsin.
//  • Bilgi akışı: kendi bloklarını ekle — Başlık · Metin (yapıştır) · Kutu · Alıntı · Liste · Tablo · Âyet kartı; ▲▼ ✎ 🗑 ile düzenle.
//  • Metin biçimi: "## Alt başlık", "- madde", "1. madde", "> alıntı", "**kalın**", "*italik*", "==vurgu==", "a | b" (tablo); Arapça kendiliğinden sağa yaslanır.
//  Depo: Atlas'ın 'sure_kimlik_v1' kaydı (+ GitHub data/sure-kimlik.json): {tema, g, bl:[…], kn:{"bas-bit":{m,g}}}. Hiçbir bilgi uydurulmaz.
// ════════════════════════════════════════════════════════════════
(function () {
  'use strict';
  if (!window.Atlas || !window.KutAra) return;
  const KA = () => window.KutAra, KV = () => window.KutKavram;
  const H = () => (KV() && KV()._h) || {};
  function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined && text !== null) e.textContent = text; return e; }
  const toast = (m) => { try { KA().toast(m); } catch (e) {} };
  const yeniId = (p) => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  const onay = (m, cb, ad) => { if (window.NotSayfa && window.NotSayfa.onay) window.NotSayfa.onay(m, cb, ad || 'Evet'); else if (confirm(m)) cb(); };
  const menu = (b, o) => { if (H().menuAc) H().menuAc(b, o); };
  const SUR = () => (typeof SURELER !== 'undefined' ? SURELER : []);
  const SK = () => window.Atlas._depo.SK;
  const RENK = ['#b5622a', '#2f7d6d', '#5b6fb0', '#a8506a', '#7a5ea8', '#3f8f4f', '#c0663a', '#3a8aa8'];

  function rec(s) { const d = SK().get(); if (!d[s] || typeof d[s] !== 'object') d[s] = { tema: '', g: 0 }; const r = d[s]; if (!Array.isArray(r.bl)) r.bl = []; if (!r.kn || typeof r.kn !== 'object') r.kn = {}; return r; }
  function kaydet(s) { rec(s).g = Date.now(); SK().kaydet(); }

  // ── Zengin metin → DOM ──────────────────────────────────────
  const AR = '\\u0600-\\u06FF\\u0750-\\u077F\\uFB50-\\uFDFF\\uFE70-\\uFEFF';
  const INL = new RegExp('(\\*\\*[^*]+\\*\\*|==[^=]+==|\\*[^*\\s][^*]*\\*|[' + AR + '][' + AR + '\\u064B-\\u065F\\u0670\\s]*[' + AR + '\\u064B-\\u065F\\u0670]|[' + AR + '])', 'g');
  function satirIci(kap, t) {
    String(t).split(INL).forEach((p) => {
      if (!p) return;
      if (/^\*\*[^*]+\*\*$/.test(p)) kap.appendChild(el('strong', '', p.slice(2, -2)));
      else if (/^==[^=]+==$/.test(p)) kap.appendChild(el('mark', 'ks-mark', p.slice(2, -2)));
      else if (/^\*[^*]+\*$/.test(p)) kap.appendChild(el('em', 'kd-vur', p.slice(1, -1)));
      else if (new RegExp('^[' + AR + ']').test(p)) { const a = el('span', 'ks-ar', p); a.dir = 'rtl'; kap.appendChild(a); }
      else kap.appendChild(document.createTextNode(p));
    });
  }
  function tabloYap(satirlar) {
    const kap = el('div', 'kd-tablo-kap'); const t = el('table', 'kd-tablo'); kap.appendChild(t);
    satirlar.forEach((ln, i) => { const hucre = ln.replace(/^\s*\|/, '').replace(/\|\s*$/, '').split('|').map((x) => x.trim()); if (i === 1 && hucre.every((x) => /^:?-{2,}:?$/.test(x))) return; const tr = el('tr'); hucre.forEach((x) => { const c = el(i === 0 ? 'th' : 'td'); satirIci(c, x); tr.appendChild(c); }); t.appendChild(tr); });
    return kap;
  }
  function zengin(kap, metin) {
    const gruplar = String(metin || '').replace(/\r/g, '').split(/\n[ \t]*\n/);
    gruplar.forEach((g) => {
      const L = g.split('\n').map((x) => x.replace(/\s+$/, '')).filter((x) => x.trim() !== ''); if (!L.length) return;
      if (L.length >= 2 && L.every((x) => x.includes('|'))) { kap.appendChild(tabloYap(L)); return; }
      let i = 0;
      while (i < L.length) {
        const ln = L[i]; let m;
        if ((m = /^(#{1,3})\s+(.+)$/.exec(ln))) { const h = el(m[1].length === 1 ? 'h3' : m[1].length === 2 ? 'h4' : 'h5', 'ks-ah ks-ah' + m[1].length); satirIci(h, m[2]); kap.appendChild(h); i++; continue; }
        if (/^\s*([-•–]|\d+[.)])\s+/.test(ln)) { const sirali = /^\s*\d+[.)]/.test(ln); const ul = el(sirali ? 'ol' : 'ul', 'ks-liste'); while (i < L.length && /^\s*([-•–]|\d+[.)])\s+/.test(L[i])) { const li = el('li'); satirIci(li, L[i].replace(/^\s*([-•–]|\d+[.)])\s+/, '')); ul.appendChild(li); i++; } kap.appendChild(ul); continue; }
        if (/^>\s?/.test(ln)) { const bq = el('blockquote', 'ks-bq'); const ic = []; while (i < L.length && /^>\s?/.test(L[i])) { ic.push(L[i].replace(/^>\s?/, '')); i++; } satirIci(bq, ic.join('\n')); kap.appendChild(bq); continue; }
        const ps = []; while (i < L.length && !/^(#{1,3}\s|\s*([-•–]|\d+[.)])\s+|>\s?)/.test(L[i])) { ps.push(L[i]); i++; }
        const p = el('p', 'ks-p'); p.dir = 'auto'; satirIci(p, ps.join('\n')); kap.appendChild(p);
      }
    });
  }

  // ── Genel düzenleyici sayfa ─────────────────────────────────
  // alanlar: [{k, et, tur:'input'|'metin'|'secim'|'onay', secenek:[[v,t]], ipucu, araclar}]
  function duzenleyici(baslik, alanlar, deger, cb, kaydetMetni) {
    const P = KA().sayfa(baslik, true); P.ov.classList.add('kd-ov', 'kd-sec-ov', 'ks-duz-ov'); const v = Object.assign({}, deger); const ref = {};
    alanlar.forEach((a) => {
      P.govde.appendChild(el('div', 'kd-alt-et', a.et));
      if (a.tur === 'secim') { const w = el('div', 'at-wrap'); (a.secenek || []).forEach(([val, t]) => { const b = el('button', 'at-cip' + (v[a.k] === val ? ' on' : ''), t); b.onclick = () => { v[a.k] = val; w.querySelectorAll('.at-cip').forEach((x) => x.classList.remove('on')); b.classList.add('on'); }; w.appendChild(b); }); P.govde.appendChild(w); return; }
      if (a.tur === 'onay') { const l = el('label', 'ks-onay'); const c = document.createElement('input'); c.type = 'checkbox'; c.checked = !!v[a.k]; c.onchange = () => { v[a.k] = c.checked; }; l.appendChild(c); l.appendChild(document.createTextNode(' ' + (a.yazi || ''))); P.govde.appendChild(l); return; }
      const inp = a.tur === 'metin' ? document.createElement('textarea') : document.createElement('input'); inp.className = 'ks-girdi' + (a.tur === 'metin' ? ' ks-alan' : ''); if (a.tur === 'metin') inp.rows = a.satir || 14; else inp.type = 'text';
      inp.value = v[a.k] || ''; inp.placeholder = a.yer || ''; inp.oninput = () => { v[a.k] = inp.value; }; ref[a.k] = inp;
      if (a.araclar) {
        const ar = el('div', 'kd-arac ks-araclar');
        const ekle = (on, son) => { const t = inp; const b = t.selectionStart || 0, e = t.selectionEnd || 0; const sec = t.value.slice(b, e); t.value = t.value.slice(0, b) + on + sec + (son || '') + t.value.slice(e); t.focus(); t.selectionStart = b + on.length; t.selectionEnd = b + on.length + sec.length; v[a.k] = t.value; };
        [['## Başlık', () => ekle('\n## ')], ['• Madde', () => ekle('\n- ')], ['1. No', () => ekle('\n1. ')], ['> Alıntı', () => ekle('\n> ')], ['B', () => ekle('**', '**')], ['İ', () => ekle('*', '*')], ['▰ Vurgu', () => ekle('==', '==')], ['▦ Tablo', () => ekle('\nsütun 1 | sütun 2\nA | B\n')]].forEach(([t, f]) => { const b = el('button', 'kd-mini', t); b.onclick = f; ar.appendChild(b); });
        if (window.MetinBicim) { let onceki = null; const ob = el('button', 'kd-mini kd-mini-vurgu', '✨ Otomatik biçimle'); ob.onclick = () => { if (onceki === null) { const x = window.MetinBicim.markup(inp.value); if (x === inp.value) { toast('Biçimlenecek bir şey bulunamadı.'); return; } onceki = inp.value; inp.value = x; v[a.k] = x; ob.textContent = '↩ Önceki hâl'; toast('Biçim işaretleri eklendi; metnin kelimeleri aynı.'); } else { inp.value = onceki; v[a.k] = onceki; onceki = null; ob.textContent = '✨ Otomatik biçimle'; } }; ar.appendChild(ob); }
        if (navigator.clipboard && navigator.clipboard.readText) { const pb = el('button', 'kd-mini kd-mini-vurgu', '📋 Panodan yapıştır'); pb.onclick = () => navigator.clipboard.readText().then((x) => { if (!x) return; const t = inp; const b = t.selectionStart || t.value.length; t.value = t.value.slice(0, b) + x + t.value.slice(t.selectionEnd || b); v[a.k] = t.value; toast('Yapıştırıldı.'); }).catch(() => toast('Pano okunamadı; kutuya uzun basıp yapıştır.')); ar.appendChild(pb); }
        P.govde.appendChild(ar);
      }
      P.govde.appendChild(inp);
      if (a.ipucu) P.govde.appendChild(el('div', 'kd-ipucu', a.ipucu));
    });
    const bar = el('div', 'kd-sec-bar'); const kb = el('button', 'kd-btn kd-btn-vurgu', kaydetMetni || '💾 Kaydet');
    kb.onclick = () => { if (cb(v) !== false) P.kapat(); }; bar.appendChild(kb); P.ov.querySelector('.kb-panel').appendChild(bar);
    return P;
  }
  const BICIM = 'Biçim: ## Alt başlık · - madde · 1. madde · > alıntı · **kalın** · *italik* · ==vurgu== · satırlarda “a | b” = tablo. Boş satır yeni paragraf açar.';
  const TONLAR = [['bilgi', '💡 Bilgi'], ['onemli', '⭐ Önemli'], ['dikkat', '⚠️ Dikkat'], ['hatirlat', '🔖 Hatırla']];
  const TIPLER = [['baslik', '🔤 Başlık'], ['metin', '📝 Metin (yapıştır)'], ['kutu', '🟧 Kutu'], ['alinti', '❝ Alıntı'], ['liste', '☰ Liste'], ['tablo', '▦ Tablo'], ['ayet', '📖 Âyet kartı']];

  // Genel blok formu (Sûre Sayfası ve Konu Dosyası ortak kullanır): cb(blok, yeni) → true ise kapanır
  function blokFormu(b, tip, cb) {
    const yeni = !b; b = b || { id: yeniId('sb'), tip };
    const F = {
      baslik: [{ k: 'baslik', et: 'Başlık', tur: 'input', yer: 'ör. Sûrenin iniş ortamı' }, { k: 'sev', et: 'Boyut', tur: 'secim', secenek: [['b', 'Büyük'], ['o', 'Orta'], ['k', 'Küçük etiket']] }],
      metin: [{ k: 'baslik', et: 'Küçük başlık (isteğe bağlı)', tur: 'input' }, { k: 'metin', et: 'Metin — buraya istediğin kadar yapıştır', tur: 'metin', araclar: true, satir: 16, ipucu: BICIM }],
      kutu: [{ k: 'ton', et: 'Kutu türü', tur: 'secim', secenek: TONLAR }, { k: 'baslik', et: 'Kutu başlığı', tur: 'input' }, { k: 'metin', et: 'İçerik', tur: 'metin', araclar: true, satir: 10, ipucu: BICIM }],
      alinti: [{ k: 'metin', et: 'Alıntı metni', tur: 'metin', araclar: true, satir: 9 }, { k: 'kaynak', et: 'Kaynak (kitap, sayfa, âlim…)', tur: 'input' }],
      liste: [{ k: 'baslik', et: 'Liste başlığı (isteğe bağlı)', tur: 'input' }, { k: 'metin', et: 'Her satır bir madde', tur: 'metin', satir: 10, ipucu: 'Her satır ayrı madde olur. Yapıştırdığın “- ” veya “1. ” işaretleri otomatik temizlenir.' }, { k: 'sirali', et: '', tur: 'onay', yazi: 'Numaralı liste' }],
      tablo: [{ k: 'baslik', et: 'Tablo başlığı (isteğe bağlı)', tur: 'input' }, { k: 'metin', et: 'Satırlar — sütunlar | ile ayrılır, ilk satır başlıktır', tur: 'metin', satir: 10, yer: 'Konu | Âyetler | Not\nTevhid | 1–10 | …' }],
      ayet: [{ k: 'aralik', et: 'Âyet(ler)', tur: 'input', yer: 'ör. 11:50-52, 11:61', ipucu: 'Arapça ve meal uygulamadaki seçili kaynaklardan gelir.' }, { k: 'not', et: 'Kısa not (isteğe bağlı)', tur: 'input' }],
    }[tip || b.tip];
    const ilk = Object.assign({ ton: 'bilgi', sev: 'o' }, b);
    duzenleyici((yeni ? '＋ ' : '✎ ') + (TIPLER.find((x) => x[0] === (tip || b.tip)) || [0, ''])[1].replace(/^\S+\s/, ''), F, ilk, (v) => {
      const t = tip || b.tip;
      if (t === 'baslik' && !String(v.baslik || '').trim()) { toast('Başlık boş olamaz.'); return false; }
      if (t === 'ayet') { const k = H().ayetCoz ? H().ayetCoz(v.aralik) : []; if (!k.length) { toast('Âyet aralığı anlaşılamadı (ör. 11:50-52).'); return false; } v.aralik = String(v.aralik).trim(); }
      if (['metin', 'alinti', 'liste', 'tablo'].includes(t) && !String(v.metin || '').trim()) { toast('Metin boş olamaz.'); return false; }
      Object.assign(b, v, { tip: t }); return cb(b, yeni);
    });
  }
  function blokDuzenle(s, b, tip, idx, yenile) {
    blokFormu(b, tip, (bb, yeni) => { const r = rec(s);
      if (yeni) { if (idx === undefined || idx < 0 || idx >= r.bl.length) r.bl.push(bb); else r.bl.splice(idx + 1, 0, bb); }
      kaydet(s); yenile(); return true;
    });
  }

  function blokCiz(kap, b) {
    const t = b.tip;
    if (t === 'baslik') { const h = el(b.sev === 'b' ? 'h2' : b.sev === 'k' ? 'div' : 'h3', 'ks-bas ks-bas-' + (b.sev || 'o'), b.baslik); kap.appendChild(h); return; }
    if (t === 'metin') { const w = el('div', 'ks-metin'); if (b.baslik) w.appendChild(el('h4', 'ks-mb', b.baslik)); zengin(w, b.metin); kap.appendChild(w); return; }
    if (t === 'kutu') { const tn = b.ton || 'bilgi'; const w = el('div', 'ks-kutu ks-ton-' + tn); const ic = (TONLAR.find((x) => x[0] === tn) || [0, '💡'])[1].split(' ')[0]; const ust = el('div', 'ks-kutu-ust'); ust.appendChild(el('span', 'ks-kutu-ik', ic)); ust.appendChild(el('span', 'ks-kutu-b', b.baslik || (TONLAR.find((x) => x[0] === tn) || [0, ''])[1].replace(/^\S+\s/, ''))); w.appendChild(ust); zengin(w, b.metin); kap.appendChild(w); return; }
    if (t === 'alinti') { const w = el('blockquote', 'kd-alinti ks-alinti'); if (b.kaynak) w.appendChild(el('div', 'kd-alinti-et', b.kaynak)); const x = el('div', 'kd-alinti-t'); x.dir = 'auto'; x.textContent = '“' + String(b.metin || '').trim() + '”'; w.appendChild(x); kap.appendChild(w); return; }
    if (t === 'liste') { const w = el('div', 'ks-metin'); if (b.baslik) w.appendChild(el('h4', 'ks-mb', b.baslik)); const ul = el(b.sirali ? 'ol' : 'ul', 'ks-liste'); String(b.metin || '').split('\n').map((x) => x.replace(/^\s*([-•–*]|\d+[.)])\s+/, '').trim()).filter(Boolean).forEach((x) => { const li = el('li'); satirIci(li, x); ul.appendChild(li); }); w.appendChild(ul); kap.appendChild(w); return; }
    if (t === 'tablo') { const w = el('div', 'ks-metin'); if (b.baslik) w.appendChild(el('h4', 'ks-mb', b.baslik)); const L = String(b.metin || '').split('\n').filter((x) => x.trim()); w.appendChild(tabloYap(L.map((x) => (x.includes('|') ? x : x + ' |')))); kap.appendChild(w); return; }
    if (t === 'ayet') {
      const w = el('div', 'ks-ayetler'); const keys = H().ayetCoz ? H().ayetCoz(b.aralik) : [];
      keys.slice(0, 40).forEach((x) => { const [s, a] = H().parca(x); const m = H().ayetMetni(s, a); const c = el('div', 'kd-ayet ks-ayet'); const u = el('div', 'kd-ayet-ust'); const no = el('button', 'kd-ayet-no', H().ayetAd(x)); no.onclick = () => H().ayetAc(x); u.appendChild(no); c.appendChild(u);
        if (m.ar) { const ar = el('div', 'kd-ar', m.ar); c.appendChild(ar); } if (m.meal) c.appendChild(el('div', 'kd-meal', m.meal)); w.appendChild(c); });
      if (keys.length > 40) w.appendChild(el('div', 'kd-ipucu', '… ilk 40 âyet gösteriliyor.'));
      if (b.not) w.appendChild(el('div', 'kd-not', b.not)); kap.appendChild(w);
    }
  }

  // ── Sayfa ───────────────────────────────────────────────────
  let P = null;
  function ac(s) {
    if (!KA() || !SUR()[s - 1]) return;
    if (P && P.ov && P.ov.isConnected) { render(s); return; }
    P = KA().sayfa('🪪 Sûre', true); P.ov.classList.add('kd-ov'); P.govde.classList.add('kd-root', 'at-root', 'ks-root');
    render(s);
  }
  function render(s) {
    const G = P.govde; G.innerHTML = ''; if (P.ek) P.ek.innerHTML = ''; const sr = SUR()[s - 1]; const r0 = rec(s); const state = { duzen: false, acik: new Set() };
    P.baslikEl.textContent = '🪪 SÛRE ' + s;
    const gez = (d) => { const n = s + d; if (n >= 1 && n <= 114) render(n); };
    if (P.ek) { [['‹', -1], ['›', 1]].forEach(([t, d]) => { const b = el('button', 'kb-mini', t); b.onclick = () => gez(d); P.ek.appendChild(b); }); const du = el('button', 'kb-mini', '✏️'); du.title = 'Blokları düzenle'; du.onclick = () => { state.duzen = !state.duzen; du.classList.toggle('kd-mini-vurgu', state.duzen); akis(); toast(state.duzen ? 'Düzenleme açık: bloklarda ▲▼ ✎ 🗑 çıktı.' : 'Düzenleme kapalı.'); }; P.ek.appendChild(du); }
    const w = el('div', 'kd-sayfa at-pad'); G.appendChild(w);

    // Kapak
    w.appendChild(el('div', 'kd-etk kd-etk-bakir', 'SÛRE ' + s + ' / 114'));
    const h = el('h1', 'kd-baslik'); h.appendChild(document.createTextNode(sr.isim + ' ')); h.appendChild(el('em', 'kd-vur', 'sûresi')); w.appendChild(h);
    const ar = el('div', 'at-sure-ar ks-ar-b', sr.ar); ar.dir = 'rtl'; w.appendChild(ar);
    const pw = el('div', 'at-wrap'); [sr.tip, sr.ayet + ' âyet', 'nüzûl ' + sr.inis + '.', 'cüz ' + sr.cuz].forEach((t) => pw.appendChild(el('span', 'kd-pill', t))); w.appendChild(pw);
    const ab = el('div', 'kd-arac'); const b1 = el('button', 'kd-mini kd-mini-vurgu', '📖 Sûreyi aç'); b1.onclick = () => { try { P.kapat(); } catch (e) {} setTimeout(() => tabGec('kuran'), 0); setTimeout(() => { const kk = document.getElementById('sure-kart-' + s); if (kk) { kk.scrollIntoView(); const hd = kk.querySelector('.sure-kart-header'); if (hd) hd.click(); } }, 350); };
    const b2 = el('button', 'kd-mini', '🧭 Âyet Atlası'); b2.onclick = () => { try { P.kapat(); } catch (e) {} setTimeout(() => window.Atlas.ac('ayet', { s, a: 1 }), 200); };
    ab.appendChild(b1); ab.appendChild(b2); w.appendChild(ab);
    const toc = el('div', 'kd-ic ks-toc'); w.appendChild(toc); const bolum = {};
    const bolumAc = (id, ad) => { const b = el('section', 'ks-bolum'); b.appendChild(el('div', 'kd-alt-bas')).appendChild(el('span', 'kd-etk', ad)); w.appendChild(b); bolum[id] = b; const c = el('button', 'kd-ic-cip', ad); c.onclick = () => b.scrollIntoView({ behavior: 'smooth', block: 'start' }); toc.appendChild(c); return b; };

    // Ana tema
    { const b = bolumAc('tema', 'Ana tema'); const t = el('div', 'at-tema at-tema-b ks-tema'); const tx = r0.tema; if (tx) zengin(t, tx); else { t.textContent = 'Henüz yazılmadı. Kendi cümlelerinle yaz; ben bir şey uydurmam.'; t.classList.add('bos'); } b.appendChild(t);
      const eb = el('button', 'kd-mini', tx ? '✎ Düzenle' : '＋ Ana tema yaz'); eb.onclick = () => duzenleyici('Ana tema — ' + sr.isim, [{ k: 'tema', et: 'Ana tema', tur: 'metin', araclar: true, satir: 10, ipucu: BICIM }], { tema: r0.tema || '' }, (v) => { rec(s).tema = String(v.tema || '').trim(); kaydet(s); render(s); return true; }); b.appendChild(eb);
      let tz = []; try { (typeof SURE_TASNIF !== 'undefined' ? SURE_TASNIF : []).forEach((x) => (x.alt || []).forEach((a) => { if ((a.s || []).includes(s)) tz.push((x.ikon || '') + ' ' + (x.kisa || x.ad) + (a.ad ? ' · ' + a.ad : '')); })); } catch (e) {}
      if (tz.length) { const tw = el('div', 'at-wrap ks-tasnif'); tz.forEach((x) => tw.appendChild(el('span', 'kd-pill', x))); b.appendChild(tw); } }

    // Kıssalar
    const K = window.Kissa ? window.Kissa.sureIcin(s) : [];
    if (K.length) { const b = bolumAc('kissa', 'Bu sûredeki kıssalar'); const kl = el('div', 'ks-kl'); K.forEach((e) => { const c = el('button', 'ks-kc'); c.appendChild(el('span', 'ks-kc-ad', e.ad)); c.appendChild(el('span', 'ks-kc-ar', s + ':' + window.Kissa.aralikMetni(e.kumeler))); c.onclick = () => window.Kissa.ac(e); kl.appendChild(c); }); b.appendChild(kl); b.appendChild(el('div', 'kd-ipucu', 'Dokununca kıssanın bütün âyetleriyle Konu Dosyası açılır. (Otomatik taslak — Atlas › Kıssa’dan düzenlenir.)')); }

    // Konu dağılımı
    let km = []; try { km = (typeof _kumeOzelAl === 'function' && _kumeOzelAl(s)) || (typeof TEMATIK !== 'undefined' && TEMATIK[s]) || []; } catch (e) {}
    if (km.length) {
      const b = bolumAc('konu', 'Konu dağılımı · ' + km.length + ' küme'); const n = sr.ayet;
      const serit = el('div', 'ks-serit'); const satirlar = [];
      km.forEach((c, i) => { const sg = el('button', 'ks-sg'); sg.style.flex = Math.max(1, c.bit - c.bas + 1) + ' 1 0'; sg.style.background = RENK[i % RENK.length]; sg.title = c.bas + '–' + c.bit + ' · ' + c.konu; sg.onclick = () => { const sa = satirlar[i]; if (sa) { state.acik.add(i); kumeCiz(); const ns = satirlar[i]; if (ns) { ns.scrollIntoView({ behavior: 'smooth', block: 'center' }); ns.classList.add('ks-flas'); setTimeout(() => ns.classList.remove('ks-flas'), 1200); } } }; serit.appendChild(sg); });
      b.appendChild(serit); const cet = el('div', 'ks-serit-et'); cet.appendChild(el('span', '', '1')); cet.appendChild(el('span', '', 'renkli parçalara dokun'));  cet.appendChild(el('span', '', String(n))); b.appendChild(cet);
      const zc = el('div', 'ks-zc'); b.appendChild(zc);
      const kumeCiz = () => {
        zc.innerHTML = ''; satirlar.length = 0;
        km.forEach((c, i) => {
          const key = c.bas + '-' + c.bit; const nt = r0.kn[key]; const acik = state.acik.has(i); const renk = RENK[i % RENK.length];
          const sat = el('div', 'ks-k' + (acik ? ' acik' : '')); sat.style.setProperty('--kr', renk); satirlar[i] = sat;
          const ust = el('button', 'ks-k-ust'); ust.appendChild(el('span', 'ks-k-nr', c.bas === c.bit ? String(c.bas) : c.bas + '–' + c.bit));
          const m = el('span', 'ks-k-m'); m.appendChild(el('span', 'ks-k-ad', c.konu)); const iz = el('span', 'ks-k-iz'); const ic = el('span', 'ks-k-izi'); ic.style.left = ((c.bas - 1) / n * 100) + '%'; ic.style.width = Math.max(1.5, (c.bit - c.bas + 1) / n * 100) + '%'; iz.appendChild(ic); m.appendChild(iz);
          ust.appendChild(m); if (nt && nt.m) ust.appendChild(el('span', 'ks-k-not', '✎')); ust.onclick = () => { if (state.acik.has(i)) state.acik.delete(i); else state.acik.add(i); kumeCiz(); }; sat.appendChild(ust);
          if (nt && nt.m) { const nb = el('div', 'ks-k-notu'); zengin(nb, nt.m); sat.appendChild(nb); }
          if (acik) {
            const d = el('div', 'ks-k-d'); if (c.tam && c.tam !== c.konu) d.appendChild(el('p', 'ks-p ks-k-tam', c.tam));
            const ar2 = el('div', 'kd-arac'); const ay = el('button', 'kd-mini kd-mini-vurgu', '📖 ' + c.bas + '. âyeti aç'); ay.onclick = () => { try { P.kapat(); } catch (e) {} setTimeout(() => window.Atlas.ac('ayet', { s, a: c.bas }), 200); };
            const nb2 = el('button', 'kd-mini', nt && nt.m ? '✎ Notu düzenle' : '＋ Not ekle'); nb2.onclick = () => duzenleyici('Küme notu · ' + s + ':' + key, [{ k: 'm', et: c.konu, tur: 'metin', araclar: true, satir: 12, ipucu: BICIM }], { m: (nt && nt.m) || '' }, (v) => { const t = String(v.m || '').trim(); const rr = rec(s); if (t) rr.kn[key] = { m: t, g: Date.now() }; else delete rr.kn[key]; kaydet(s); kumeCiz(); return true; });
            ar2.appendChild(ay); ar2.appendChild(nb2); if (nt && nt.m) { const sb = el('button', 'kd-mini kd-sil', '🗑 Notu sil'); sb.onclick = () => onay('Bu küme notu silinsin mi?', () => { delete rec(s).kn[key]; kaydet(s); kumeCiz(); }, 'Sil'); ar2.appendChild(sb); }
            d.appendChild(ar2); sat.appendChild(d);
          }
          zc.appendChild(sat);
        });
        // eşleşmeyen notlar
        const anahtar = new Set(km.map((c) => c.bas + '-' + c.bit)); const yetim = Object.keys(rec(s).kn).filter((k) => !anahtar.has(k) && rec(s).kn[k] && rec(s).kn[k].m);
        if (yetim.length) { const yb = el('div', 'ks-yetim'); yb.appendChild(el('div', 'kd-alt-et', 'Başka aralıklara ait notların')); yetim.forEach((k) => { const nb = el('div', 'ks-k-notu'); nb.appendChild(el('strong', '', s + ':' + k + ' — ')); zengin(nb, rec(s).kn[k].m); yb.appendChild(nb); }); zc.appendChild(yb); }
      };
      kumeCiz();
    }

    // Kavramlar
    let kl = []; try { kl = (KV().canli() || []).filter((k) => KV().tumAyetler(k).some((x) => x.split(':')[0] === String(s))); } catch (e) {}
    if (kl.length) { const b = bolumAc('kavram', 'İlgili kavramlar · ' + kl.length); const wr = el('div', 'at-wrap'); kl.forEach((k) => { const c = el('button', 'kd-ic-cip', (k.emoji || '🧩') + ' ' + k.ad); c.onclick = () => KV().kavramAc(k.id); wr.appendChild(c); }); b.appendChild(wr); }

    // Bilgi akışı
    const bA = bolumAc('akis', 'Bilgi akışı'); const akisKap = el('div', 'ks-akis'); bA.appendChild(akisKap);
    function ekleBar(idx) { const bar = el('div', 'ks-ekle'); bar.appendChild(el('div', 'kd-alt-et', idx === undefined ? '＋ Yeni blok ekle' : '＋ Bu bloğun altına ekle')); const wr = el('div', 'at-wrap'); TIPLER.forEach(([tp, t]) => { const x = el('button', 'kd-mini', t); x.onclick = () => blokDuzenle(s, null, tp, idx, akis); wr.appendChild(x); }); bar.appendChild(wr); return bar; }
    function akis() {
      akisKap.innerHTML = ''; const bl = rec(s).bl;
      if (!bl.length) { const bos = el('div', 'ks-bos'); bos.appendChild(el('div', 'ks-bos-b', 'Bu sûre için henüz bilgi eklemedin.')); bos.appendChild(el('div', 'kd-ipucu', 'Aşağıdan başlık, metin (yapıştır), kutu, alıntı, liste, tablo veya âyet kartı ekleyerek sayfayı kendin kurarsın. Bloklar yukarı–aşağı taşınabilir.')); akisKap.appendChild(bos); }
      bl.forEach((b, i) => {
        const kt = el('div', 'ks-blok' + (state.duzen ? ' duz' : '')); blokCiz(kt, b);
        if (state.duzen) { const tb = el('div', 'kd-arac ks-tb');
          const mk = (t, f, sil) => { const x = el('button', 'kd-mini' + (sil ? ' kd-sil' : ''), t); x.onclick = f; tb.appendChild(x); };
          mk('▲', () => { if (i > 0) { [bl[i - 1], bl[i]] = [bl[i], bl[i - 1]]; kaydet(s); akis(); } }); mk('▼', () => { if (i < bl.length - 1) { [bl[i + 1], bl[i]] = [bl[i], bl[i + 1]]; kaydet(s); akis(); } });
          mk('✎ Düzenle', () => blokDuzenle(s, b, b.tip, i, akis)); mk('＋ Altına', () => menu('Altına ne eklensin?', TIPLER.map(([tp, t]) => ({ t, f: () => blokDuzenle(s, null, tp, i, akis) }))));
          mk('🗑', () => onay('Bu blok silinsin mi?', () => { bl.splice(i, 1); kaydet(s); akis(); }, 'Sil'), true); kt.appendChild(tb); }
        akisKap.appendChild(kt);
      });
      akisKap.appendChild(ekleBar());
    }
    akis();
    const son = el('div', 'kd-son', '— ' + sr.isim + ' sûresi —'); w.appendChild(son);
    G.scrollTop = 0;
  }

  window.SureSayfa = { ac, _zengin: zengin };
  // Konu Dosyası da aynı blok tiplerini kullanır
  window.BilgiBlok = { TIPLER, ciz: blokCiz, formu: blokFormu };
})();
