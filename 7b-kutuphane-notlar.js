/* 7b-kutuphane-notlar.js — Kütüphane not defteri: vurgu, not, etiket, âyet bağı, otomatik GitHub yedeği.
 * İlke: kitap metnine (txt) ASLA yazılmaz. Not, kitap + paragraf sırası + seçilen metnin kendisini (alıntı) tutar;
 * metin değişirse alıntı yeniden aranır, bulunamazsa not "bağlantısı koptu" diye işaretlenir (silinmez).
 * Veri: localStorage 'kut_notlar_v1' + GitHub 'data/kutuphane-notlari.json' (otomatik, birleştirmeli).
 */
(function () {
  'use strict';
  const ANAHTAR = 'kut_notlar_v1';
  const KIRLI = 'kut_notlar_kirli';
  const DOSYA = 'data/kutuphane-notlari.json';
  const RENKLER = ['sari', 'yesil', 'mavi', 'pembe'];
  const RENK_AD = { sari: 'Sarı', yesil: 'Yeşil', mavi: 'Mavi', pembe: 'Pembe' };
  // Metne konan işaretler. Metin değişmez: simge CSS ile (::before) gösterilir, seçilip kopyalanamaz.
  const ISARETLER = [['unlem', '!', 'Önemli'], ['tire', '—', 'Tire'], ['nokta', '●', 'Madde'], ['soru', '?', 'Soru / araştır'], ['yildiz', '★', 'Yıldız'], ['ok', '➜', 'Ok']];
  // Elle biçim (kalın, italik…): metne konan görünüm katmanı; yalnız biçim yapılınca not listesine girmez.
  const BICIMLER = [['kalin', 'B', 'Kalın'], ['italik', 'I', 'İtalik'], ['alti', 'U', 'Altı çizili'], ['ust', 'S', 'Üstü çizili'], ['kutu', '▢', 'Kutu içine al'], ['kirmizi', 'A', 'Kırmızı yazı'], ['mavi', 'A', 'Mavi yazı'], ['yesil', 'A', 'Yeşil yazı'], ['buyuk', 'A⁺', 'Büyük yazı']];
  // Not türleri: notu amacına göre ayırır (konu sayfasında ve defterde süzülür)
  const TURLER = [['fikir', '💡', 'Fikir'], ['soru', '❓', 'Soru'], ['onemli', '📌', 'Önemli'], ['tanim', '📖', 'Tanım'], ['karsilastirma', '⚖️', 'Karşılaştırma'], ['yapilacak', '✅', 'Yapılacak']];
  const TUR = {}; TURLER.forEach(([k, e, a]) => { TUR[k] = { e, a }; });
  const ISARET_SIMGE = {}; ISARETLER.forEach(([k, g]) => { ISARET_SIMGE[k] = g; });
  const $ = (id) => document.getElementById(id);
  const IC = () => window.KutIc;
  function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined && text !== null) e.textContent = text; return e; }
  function lsOku(k, v) { try { const x = localStorage.getItem(k); return x === null ? v : x; } catch (e) { return v; } }
  function lsYaz(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

  // ── Veri ───────────────────────────────────────────────────
  let S = { v: 1, notlar: {} };
  try { const x = JSON.parse(lsOku(ANAHTAR, 'null')); if (x && x.notlar) S = x; } catch (e) {}
  let durum = lsOku(KIRLI, '') ? 'bekliyor' : 'hazir';
  let zamanSenk = null, senkCalisiyor = false;

  const yeniId = () => 'n' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const canli = () => Object.values(S.notlar).filter((n) => !n.sil);
  // Yalnız vurgu/işaret (metin, etiket, âyet bağlantısı yok): metinde renklenir ama not listelerinde görünmez
  const salt = (n) => !n.tur && !(n.metin || '').trim() && !(n.etiket || []).length && !(n.ayet || []).length;
  const notlar = () => canli().filter((n) => !salt(n));
  function yerelYaz() { lsYaz(ANAHTAR, JSON.stringify(S)); }
  function degisti() {
    yerelYaz(); lsYaz(KIRLI, '1'); durum = 'bekliyor'; durumYaz(); try { document.dispatchEvent(new Event('kutnot:degisti')); } catch (e) { /* sessiz */ }
    clearTimeout(zamanSenk); zamanSenk = setTimeout(senkron, 4000);
  }

  // ── GitHub'la birleştirmeli otomatik yedek ─────────────────
  function birlestir(a, b) { // id başına en yeni 'g' kazanır
    const s = { v: 1, notlar: {} };
    [a, b].forEach((kaynak) => Object.values((kaynak && kaynak.notlar) || {}).forEach((n) => {
      const m = s.notlar[n.id];
      if (!m || (n.g || 0) > (m.g || 0)) s.notlar[n.id] = n;
    }));
    return s;
  }
  async function senkron() {
    if (senkCalisiyor) return;
    if (typeof _githubHazirMi !== 'function' || !_githubHazirMi()) { durum = lsOku(KIRLI, '') ? 'bekliyor' : 'hazir'; durumYaz(); return; }
    senkCalisiyor = true; durum = 'yukleniyor'; durumYaz();
    try {
      const { icerik } = await _githubDosyaOku(DOSYA);
      let uzak = null;
      if (icerik) { try { uzak = JSON.parse(icerik); } catch (e) { uzak = null; } }
      const birlesik = birlestir(S, uzak);
      const uzakMetin = uzak ? JSON.stringify(birlestir(uzak, null)) : '';
      const yeniMetin = JSON.stringify(birlesik);
      S = birlesik; yerelYaz();
      if (yeniMetin !== uzakMetin) await _githubDosyaGuncelle(DOSYA, JSON.stringify(birlesik), 'Kütüphane notları güncellendi');
      lsYaz(KIRLI, ''); durum = 'hazir';
      if (window.KutIc && window.KutIc.K.acik && window.KutIc.K.gorunum === 'okuma') { /* açık kitabı tazelemeyiz; bir sonraki açılışta uygulanır */ }
    } catch (e) {
      console.warn('Not yedeği başarısız:', e); durum = 'hata';
      clearTimeout(zamanSenk); zamanSenk = setTimeout(senkron, 60000); // 1 dk sonra yeniden dene
    }
    senkCalisiyor = false; durumYaz();
  }
  function durumMetni() {
    if (typeof _githubHazirMi === 'function' && !_githubHazirMi()) return '⚠ GitHub ayarlı değil — notlar yalnız bu cihazda';
    return { hazir: '☁ Yedeklendi', bekliyor: '⏳ Yedek bekliyor…', yukleniyor: '⏳ Yedekleniyor…', hata: '⚠ Yedeklenemedi, yeniden denenecek' }[durum] || '';
  }
  function durumYaz() { document.querySelectorAll('.kutn-durum').forEach((e) => { e.textContent = durumMetni(); }); }
  window.addEventListener('online', () => { if (lsOku(KIRLI, '')) senkron(); });
  setTimeout(senkron, 3000); // açılışta uzak notları çek, birleştir

  // ── Yardımcılar ────────────────────────────────────────────
  function etiketTemizle(str) {
    const k = [];
    String(str || '').split(/[\s,;]+/).forEach((t) => {
      t = t.replace(/^#+/, '').replace(/\/+/g, '/').replace(/^\/|\/$/g, '').toLocaleLowerCase('tr');
      if (t && !k.includes(t)) k.push(t);
    });
    return k;
  }
  function ayetCoz(str) {
    const o = [];
    String(str || '').replace(/(\d{1,3})\s*[:.\/]\s*(\d{1,3})(?:\s*[-–]\s*(\d{1,3}))?/g, (m, s, a, b) => {
      s = +s; a = +a; b = b ? +b : a;
      if (s >= 1 && s <= 114 && a >= 1 && b >= a) o.push([s, a, b]);
      return m;
    });
    return o;
  }
  const ayetYaz = (l) => (l || []).map(([s, a, b]) => s + ':' + (b && b !== a ? a + '-' + b : a)).join(', ');
  // Öneri: kitap alıntısındaki ve notundaki adlı atıflar (ör. "Bakara 2/255") + kullanıcının kendi notuna yazdığı açık "2:255" kalıpları
  function ayetOner(alintiMetni, notMetni) {
    const o = [];
    const ekle = (l) => l.forEach((x) => { if (!o.some((y) => y[0] === x[0] && y[1] === x[1] && y[2] === x[2])) o.push(x); });
    try {
      if (window.KTP && typeof SURELER !== 'undefined') {
        const r = window.KTP.atifBul((alintiMetni || '') + ' ' + (notMetni || ''), SURELER);
        ekle((r.atifler || []).flatMap((x) => (x.parcalar || []).map((p) => [x.s, p[0], p[1]])));
      }
    } catch (e) {}
    ekle(ayetCoz(notMetni || ''));
    return ayetYaz(o);
  }
  const kisalt = (t, n) => (t.length > n ? t.slice(0, n).trimEnd() + '…' : t);
  const tarih = (ts) => { try { return new Date(ts).toLocaleDateString('tr-TR'); } catch (e) { return ''; } };
  const alinti = (n) => n.seg.map((s) => s.q).join(' … ');
  const ayetAd = (s) => (typeof SURELER !== 'undefined' && SURELER[s - 1] && SURELER[s - 1].isim) || String(s);

  // ── Vurguların kitaba uygulanması ──────────────────────────
  function sar(elem, o, e, nid, renk, son, isaret, bicim) {
    const w = document.createTreeWalker(elem, NodeFilter.SHOW_TEXT);
    let pos = 0, n; const isler = [];
    while ((n = w.nextNode())) {
      const len = n.nodeValue.length;
      const b = Math.max(o, pos), c = Math.min(e, pos + len);
      if (b < c) isler.push([n, b - pos, c - pos]);
      pos += len; if (pos >= e) break;
    }
    let sonMark = null;
    isler.forEach(([n, b, c]) => {
      let mid = n;
      if (b > 0) mid = n.splitText(b);
      if (c - b < mid.nodeValue.length) mid.splitText(c - b);
      const m = document.createElement('mark');
      m.className = 'kut-vur kut-vur-' + renk; m.dataset.nid = nid;
      if (isaret && ISARET_SIMGE[isaret] && !sar._is) { m.classList.add('kut-is', 'kut-is-' + isaret); m.dataset.is = ISARET_SIMGE[isaret]; sar._is = true; }
      (bicim || []).forEach((b) => m.classList.add('kut-b-' + b));
      mid.parentNode.replaceChild(m, mid); m.appendChild(mid); sonMark = m;
    });
    sar._is = false;
    if (son && sonMark) sonMark.classList.add('kut-vur-not');
  }
  function kopar(nid) {
    document.querySelectorAll('mark.kut-vur[data-nid="' + nid + '"]').forEach((m) => {
      const ata = m.parentNode; while (m.firstChild) ata.insertBefore(m.firstChild, m); ata.removeChild(m); ata.normalize();
    });
  }
  function konumDogrula(n, ayr) { // seg'leri metne karşı doğrular; kayma varsa yeniden bulur
    const sonuc = []; let kopuk = false;
    n.seg.forEach((sg) => {
      let p = ayr.paras[sg.pi];
      if (p && p.t && p.t.slice(sg.o, sg.o + sg.q.length) === sg.q) { sonuc.push(sg); return; }
      let bul = null;
      for (let d = 0; d <= 40 && !bul; d++) {
        for (const pi of d ? [sg.pi - d, sg.pi + d] : [sg.pi]) {
          const pp = ayr.paras[pi];
          if (pp && pp.t) { const ix = pp.t.indexOf(sg.q); if (ix >= 0) { bul = { pi, o: ix, q: sg.q }; break; } }
        }
      }
      if (bul) sonuc.push(bul); else kopuk = true;
    });
    return { seg: sonuc, kopuk };
  }
  function notuUygula(n, ayr) {
    const k = IC().K; if (!k.acik) return;
    const d = ayr ? konumDogrula(n, ayr) : { seg: n.seg, kopuk: false };
    d.seg.forEach((sg, i) => {
      const e = k.acik.els[sg.pi]; if (!e) return;
      sar(e, sg.o, sg.o + sg.q.length, n.id, n.renk || 'sari', i === d.seg.length - 1 && !!n.metin, i === 0 ? n.isaret : null, n.bicim);
    });
  }
  function okumaHazir() {
    const k = IC().K; if (!k.acik) return;
    canli().filter((n) => n.kitap === k.acik.url).forEach((n) => notuUygula(n, k.acik.ayr));
    barGizle();
  }

  // ── Seçim çubuğu ───────────────────────────────────────────
  let bekleyen = null, secZaman = null;
  function barKur() {
    if ($('kutn-bar')) return $('kutn-bar');
    const b = el('div'); b.id = 'kutn-bar'; b.style.display = 'none';
    const dugme = (t, ip, f) => { const x = el('button', 'kutn-bar-btn', t); x.title = ip; x.addEventListener('pointerdown', (ev) => { ev.preventDefault(); f(); }); b.appendChild(x); };
    dugme('🖍 Vurgula', 'Vurgula', () => { if (bekleyen) { const n = yeniNot(bekleyen); n.renk = 'sari'; secimiTemizle(); n.metin = ''; notuUygula(n); degisti(); } });
    dugme('📝 Not', 'Not yaz', () => { if (bekleyen) { const seg = bekleyen; secimiTemizle(); notFormu(taslak(seg)); } });
    dugme('🔖 İşaret', 'Metne işaret koy', () => { const r = $('kutn-isaret-satir'); const r2 = $('kutn-bicim-satir'); if (r2) r2.style.display = 'none'; if (r) r.style.display = r.style.display === 'flex' ? 'none' : 'flex'; });
    dugme('🤖 Sor', 'Seçili metni yapay zekâya sor', () => { if (bekleyen && window.KutYZ && window.KutYZ.kitapAc) { const m = bekleyen.map((s) => s.q).join(' '); secimiTemizle(); window.KutYZ.kitapAc({ secim: m }); } });
    dugme('🧩 Kavram', 'Seçili metni bir kavram tefsirine ekle', () => { if (bekleyen && window.KutKavram && window.KutKavram.secimEkle) { const seg = bekleyen; secimiTemizle(); window.KutKavram.secimEkle(seg); } });
    dugme('📂 Kümeye', 'Seçilen âyet atfını (ör. Kehf 18/94) kümeye ekle', () => { if (!bekleyen) return; const m = bekleyen.map((x) => x.q).join(' '); secimiTemizle(); if (window.KumeyeEkle) window.KumeyeEkle.metinleAc(m); else alert('Kümeye ekleme modülü yüklenmedi.'); });
    dugme('📥 Nota', 'Seçili metni küme / sûre / âyet notuna alıntı olarak ekle', () => {
      if (!bekleyen || !window.AlintiNot) return; const seg = bekleyen; const k = IC().K; if (!k.acik) return; secimiTemizle();
      const ref = window.KutAra.refYap(k.acik.url, k.acik.ad, k.acik.ayr, seg[0].pi);
      window.AlintiNot.ekle({ metin: seg.map((x) => x.q).join('\n'), kaynak: { tur: 'kitap', ref, etiket: '📚 ' + k.acik.ad + (ref.yol ? ' › ' + ref.yol : '') } });
    });
    dugme('¶', 'Paragrafın tamamı', () => paragrafSec());
    dugme('✕', 'Kapat', () => secimiTemizle());
    dugme('✎ Biçim', 'Kalın, italik, kutu…', () => { const r = $('kutn-bicim-satir'); if (r) r.style.display = r.style.display === 'flex' ? 'none' : 'flex'; });
    const bs = el('div', 'kutn-isaret-satir kutn-bicim-satir'); bs.id = 'kutn-bicim-satir';
    BICIMLER.forEach(([kod, glif, ad]) => {
      const x = el('button', 'kutn-isaret-btn kutn-bicim-btn kut-b-' + kod, glif); x.title = ad;
      x.addEventListener('pointerdown', (ev) => { ev.preventDefault(); if (!bekleyen) return; const n = yeniNot(bekleyen); n.metin = ''; n.renk = 'yok'; n.bicim = [kod]; secimiTemizle(); notuUygula(n); degisti(); listeleriTazele(); });
      bs.appendChild(x);
    });
    b.appendChild(bs);
    const is = el('div', 'kutn-isaret-satir'); is.id = 'kutn-isaret-satir';
    ISARETLER.forEach(([kod, glif, ad]) => {
      const x = el('button', 'kutn-isaret-btn kut-is-' + kod, glif); x.title = ad;
      x.addEventListener('pointerdown', (ev) => { ev.preventDefault(); if (!bekleyen) return; const n = yeniNot(bekleyen); n.metin = ''; n.renk = 'yok'; n.isaret = kod; secimiTemizle(); notuUygula(n); degisti(); listeleriTazele(); });
      is.appendChild(x);
    });
    b.appendChild(is);
    document.body.appendChild(b); return b;
  }
  function barGizle() { const b = $('kutn-bar'); if (b) b.style.display = 'none'; const r = $('kutn-isaret-satir'); if (r) r.style.display = 'none'; const r2 = $('kutn-bicim-satir'); if (r2) r2.style.display = 'none'; bekleyen = null; }
  function secimiTemizle() { try { window.getSelection().removeAllRanges(); } catch (e) {} barGizle(); }
  function ofs(elem, node, off) { const r = document.createRange(); r.selectNodeContents(elem); r.setEnd(node, off); return r.toString().length; }
  function ustPara(node) { let x = node.nodeType === 1 ? node : node.parentElement; return x ? x.closest('[data-pi]') : null; }
  function segmentler(r) {
    const metin = $('kut-metin'); if (!metin) return [];
    const k = IC().K; const els = k.acik.els;
    let bas = ustPara(r.startContainer), bit = ustPara(r.endContainer);
    if (!bas && r.startContainer === metin) bas = els[Math.min(els.length - 1, r.startOffset)];
    if (!bit && r.endContainer === metin) bit = els[Math.max(0, r.endOffset - 1)];
    if (!bas || !bit) return [];
    const a = +bas.dataset.pi, b = +bit.dataset.pi;
    if (b - a > 40) return [];
    const seg = [];
    for (let pi = a; pi <= b; pi++) {
      const e = els[pi]; if (!e) continue;
      const tam = e.textContent;
      let o = pi === a && bas.contains(r.startContainer) ? ofs(e, r.startContainer, r.startOffset) : 0;
      let z = pi === b && bit.contains(r.endContainer) ? ofs(e, r.endContainer, r.endOffset) : tam.length;
      while (o < z && /\s/.test(tam[o])) o++;
      while (z > o && /\s/.test(tam[z - 1])) z--;
      if (z > o) seg.push({ pi, o, q: tam.slice(o, z) });
    }
    return seg;
  }
  function secimiOku() {
    const k = IC() && IC().K;
    if (!k || !k.kokAcik || k.gorunum !== 'okuma' || !k.acik || $('kut-sheet')) { barGizle(); return; }
    const sel = window.getSelection();
    if (!sel || !sel.rangeCount || sel.isCollapsed) { barGizle(); return; }
    const r = sel.getRangeAt(0), metin = $('kut-metin');
    // Seçim okuma metninin dışından (üst çubuk, başlık bandı) başlıyorsa iptal et: yalnız metnin içinden seçilebilir
    if (metin && !metin.contains(r.startContainer) && r.intersectsNode(metin)) { try { sel.removeAllRanges(); } catch (e) {} barGizle(); return; }
    if (!metin || !metin.contains(r.commonAncestorContainer)) { barGizle(); return; }
    const seg = segmentler(r);
    if (!seg.length) { barGizle(); return; }
    bekleyen = seg; barKur().style.display = 'flex';
  }
  function paragrafSec() {
    if (!bekleyen) return;
    const els = IC().K.acik.els;
    const a = els[bekleyen[0].pi], b = els[bekleyen[bekleyen.length - 1].pi];
    const r = document.createRange(); r.setStartBefore(a.firstChild || a); r.setEndAfter(b.lastChild || b);
    const sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(r);
  }
  document.addEventListener('selectionchange', () => { clearTimeout(secZaman); secZaman = setTimeout(secimiOku, 220); });

  // ── Not oluşturma / düzenleme ──────────────────────────────
  function taslak(seg) {
    const k = IC().K.acik;
    return { id: yeniId(), kitap: k.url, kad: k.ad, seg, renk: 'yok', metin: '', etiket: [], ayet: [], ts: Date.now(), g: Date.now(), yeni: true };
  }
  // ── İçindekiler: başlığa not (özet çalışma) ──
  function baslikSeg(pi) {
    const k = IC() && IC().K.acik; const e = k && k.els[pi]; if (!e) return null;
    const tam = e.textContent; let o = 0, z = tam.length; while (o < z && /\s/.test(tam[o])) o++; while (z > o && /\s/.test(tam[z - 1])) z--;
    return z > o ? [{ pi, o, q: tam.slice(o, z) }] : null;
  }
  function baslikNotlari(pi) { const k = IC() && IC().K.acik; if (!k) return []; return notlar().filter((n) => n.kitap === k.url && n.seg && n.seg[0] && n.seg[0].pi === pi).sort((a, b) => b.ts - a.ts); }
  // Başlığın altındaki konu metni: bir sonraki başlığa kadar; hiç metin yoksa (alt başlığa geçiyorsa) aynı/üst seviyeli başlığa kadar
  function bolumMetni(pi, sinir) {
    const ayr = IC().K.acik.ayr, P = ayr.paras, H = ayr.heads; const h = H.find((x) => x.pi === pi); if (!h) return { p: [], kesik: false };
    const topla = (bit) => { const o = []; for (let i = pi + 1; i < bit && i < P.length; i++) { const q = P[i]; if (q && q.t && q.t.trim()) o.push(q.k === 'h' ? '**' + q.t.trim() + '**' : q.t.trim()); } return o; };
    const sonraki = H.find((x) => x.pi > pi); let o = topla(sonraki ? sonraki.pi : P.length);
    if (!o.length) { const ust = H.find((x) => x.pi > pi && x.lv <= h.lv); o = topla(ust ? ust.pi : P.length); }
    let n = 0, kesik = false; const out = [];
    for (const t of o) { if (n + t.length > sinir) { kesik = true; if (!out.length) out.push(t.slice(0, sinir)); break; } out.push(t); n += t.length; }
    return { p: out, kesik };
  }
  function baslikNotuAc(pi) {
    const l = baslikNotlari(pi); if (l.length) { notAc(l[0].id); return true; }
    const seg = baslikSeg(pi); if (!seg) return false; const n = taslak(seg);
    const b = bolumMetni(pi, 6000);
    if (b.p.length) n.metin = '> ' + seg[0].q + '\n>\n' + b.p.map((x) => '> ' + x).join('\n>\n') + (b.kesik ? '\n>\n> …(devamı kitapta)' : '') + '\n\n';
    notFormu(n); return true;
  }
  function yeniNot(seg) { const n = taslak(seg); delete n.yeni; S.notlar[n.id] = n; return n; }

  function notFormuEski(n) {
    const ic = IC(); barGizle();
    const f = el('div', 'kut-form');
    const q = el('div', 'kutn-alinti', kisalt(alinti(n), 400)); f.appendChild(q);
    // renk
    const rs = el('div', 'kutn-renkler'); let renk = n.renk || 'sari';
    RENKLER.forEach((r) => {
      const b = el('button', 'kutn-renk kut-vur-' + r); b.title = RENK_AD[r];
      if (r === renk) b.classList.add('kutn-secili');
      b.onclick = () => { renk = r; rs.querySelectorAll('.kutn-renk').forEach((x) => x.classList.remove('kutn-secili')); b.classList.add('kutn-secili'); };
      rs.appendChild(b);
    });
    const yokB = el('button', 'kutn-renk kut-vur-yok', '∅'); yokB.title = 'Renk yok (yalnız işaret)';
    if (renk === 'yok') yokB.classList.add('kutn-secili');
    yokB.onclick = () => { renk = 'yok'; rs.querySelectorAll('.kutn-renk').forEach((x) => x.classList.remove('kutn-secili')); yokB.classList.add('kutn-secili'); };
    rs.appendChild(yokB);
    f.appendChild(rs);
    // işaret
    let isaret = n.isaret || '';
    const isS = el('div', 'kutn-isaret-form');
    const isBtn = [];
    const isGuncel = () => isBtn.forEach(([k, b]) => b.classList.toggle('kutn-secili', k === isaret));
    const hic = el('button', 'kutn-isaret-btn', 'İşaret yok'); hic.style.width = 'auto'; hic.style.padding = '0 10px'; hic.onclick = () => { isaret = ''; isGuncel(); }; isBtn.push(['', hic]); isS.appendChild(hic);
    ISARETLER.forEach(([kod, glif, ad]) => { const b = el('button', 'kutn-isaret-btn kut-is-' + kod, glif); b.title = ad; b.onclick = () => { isaret = kod; isGuncel(); }; isBtn.push([kod, b]); isS.appendChild(b); });
    isGuncel(); f.appendChild(isS);
    let bicim = (n.bicim || []).slice();
    const bS = el('div', 'kutn-isaret-form');
    BICIMLER.forEach(([kod, glif, ad]) => { const b = el('button', 'kutn-isaret-btn kutn-bicim-btn kut-b-' + kod + (bicim.includes(kod) ? ' kutn-secili' : ''), glif); b.title = ad; b.onclick = () => { const i = bicim.indexOf(kod); if (i >= 0) bicim.splice(i, 1); else bicim.push(kod); b.classList.toggle('kutn-secili', bicim.includes(kod)); }; bS.appendChild(b); });
    f.appendChild(bS);
    let tur = n.tur || '';
    const tS = el('div', 'kutn-tur-satir');
    const turBtn = [];
    TURLER.forEach(([kod, em, ad]) => { const b = el('button', 'kutn-tur' + (tur === kod ? ' sec' : ''), em + ' ' + ad); b.onclick = () => { tur = tur === kod ? '' : kod; turBtn.forEach(([k2, b2]) => b2.classList.toggle('sec', k2 === tur)); }; turBtn.push([kod, b]); tS.appendChild(b); });
    f.appendChild(tS);
    const ta = el('textarea', 'kutn-input'); ta.rows = 5; ta.placeholder = 'Notunuz…'; ta.value = n.metin || ''; f.appendChild(ta);
    // etiket
    const et = el('input', 'kutn-input'); et.placeholder = 'Etiketler: #peygamberler/hz_meryem #huşu'; et.value = (n.etiket || []).map((t) => '#' + t).join(' ');
    const dl = el('datalist'); dl.id = 'kutn-etiket-dl';
    tumEtiketler().forEach(([t]) => { const o = el('option'); o.value = '#' + t; dl.appendChild(o); });
    et.setAttribute('list', 'kutn-etiket-dl'); f.appendChild(et); f.appendChild(dl);
    // âyet
    const ay = el('input', 'kutn-input'); ay.placeholder = 'Âyet bağı: 3:42-43, 19:16'; ay.value = ayetYaz(n.ayet);
    let ayDokunuldu = n.ayet.length > 0;
    if (!ayDokunuldu) ay.value = ayetOner(alinti(n), n.metin);
    ay.oninput = () => { ayDokunuldu = true; };
    ta.onblur = () => { if (!ayDokunuldu) ay.value = ayetOner(alinti(n), ta.value); };
    f.appendChild(ay);
    f.appendChild(el('div', 'kut-yardim', 'Âyet bağı, metindeki atıflardan önerildi; düzeltebilirsiniz. Bu not, o âyetin “📚 İlgili Konular” listesinde de görünür.'));
    const alt = el('div', 'kutn-butonlar');
    const kaydet = el('button', 'kut-btn', n.yeni ? 'Kaydet' : 'Güncelle');
    kaydet.onclick = () => {
      n.metin = ta.value.trim(); n.etiket = etiketTemizle(et.value); n.renk = renk; if (isaret) n.isaret = isaret; else delete n.isaret; if (bicim.length) n.bicim = bicim; else delete n.bicim; if (tur) n.tur = tur; else delete n.tur;
      if (!ayDokunuldu && !ay.value) ay.value = ayetOner(alinti(n), ta.value);
      const yz = ayetCoz(ay.value); n.ayet = yz; n.g = Date.now();
      if (!n.metin && !n.etiket.length && !n.ayet.length && n.yeni) { /* boş taslak: yine de vurgu olarak kaydedilir */ }
      const yeniMi = !!n.yeni; delete n.yeni; S.notlar[n.id] = n;
      kopar(n.id); notuUygula(n, IC().K.acik && IC().K.acik.url === n.kitap ? IC().K.acik.ayr : null);
      degisti(); ic.sheetKapat(); if (yeniMi) secimiTemizle();
      listeleriTazele();
    };
    alt.appendChild(kaydet);
    if (!n.yeni) {
      const git = el('button', 'kut-btn kut-btn-ince', 'Kitapta göster');
      git.onclick = () => { ic.sheetKapat(); notaGit(n); };
      alt.appendChild(git);
      const sil = el('button', 'kut-btn kut-btn-ince', '🗑 Sil');
      sil.onclick = () => {
        if (!confirm('Bu not silinsin mi?')) return;
        n.sil = true; n.g = Date.now(); kopar(n.id); degisti(); ic.sheetKapat(); listeleriTazele();
      };
      alt.appendChild(sil);
    }
    f.appendChild(alt);
    const d = el('div', 'kutn-durum kut-yardim'); d.textContent = durumMetni(); f.appendChild(d);
    ic.sheetAc(n.yeni ? '📝 Yeni not' : '📝 Not', f);
  }
  function notAc(id) { const n = S.notlar[id]; if (n && !n.sil) notFormu(n); }
  // Not metni / adı / etiketi / âyet bağı olan not "notlu" sayılır; yalnız vurgu-işaret-biçim değildir
  function notluMu(id) { const n = S.notlar[id]; return !!(n && !n.sil && ((n.metin && n.metin.trim()) || n.baslik || (n.etiket && n.etiket.length) || (n.ayet && n.ayet.length))); }
  let miniZ = null;
  function miniKapat() { clearTimeout(miniZ); const m = $('kutn-mini'); if (m) m.remove(); }
  function vurguMenu(mark, ev) {
    const id = mark.dataset.nid; const n = S.notlar[id]; if (!n || n.sil) return;
    miniKapat();
    const m = el('div'); m.id = 'kutn-mini';
    const kaldir = el('button', 'kutn-mini-b', '🗑 Kaldır');
    kaldir.onclick = (e) => { e.stopPropagation(); n.sil = true; n.g = Date.now(); kopar(n.id); degisti(); listeleriTazele(); miniKapat(); };
    const yaz = el('button', 'kutn-mini-b', '📝 Not yaz');
    yaz.onclick = (e) => { e.stopPropagation(); miniKapat(); notAc(id); };
    m.appendChild(kaldir); m.appendChild(yaz); document.body.appendChild(m);
    const r = mark.getBoundingClientRect(); const w = m.offsetWidth || 200;
    const x = Math.max(8, Math.min(window.innerWidth - w - 8, (ev && ev.clientX ? ev.clientX : r.left) - w / 2));
    let y = r.top - m.offsetHeight - 8; if (y < 60) y = r.bottom + 8;
    m.style.left = x + 'px'; m.style.top = y + 'px';
    miniZ = setTimeout(miniKapat, 3500);
    setTimeout(() => { document.addEventListener('pointerdown', function f(e2) { if (e2.target.closest && e2.target.closest('#kutn-mini')) return; miniKapat(); document.removeEventListener('pointerdown', f, true); }, true); }, 0);
  }

  function notaGit(n) {
    const ic = IC(); const sg = n.seg[0];
    const k = ic.K;
    if (k.kokAcik && k.gorunum === 'okuma' && k.acik && k.acik.url === n.kitap) { ic.konumaGit(sg.pi, true); return; }
    const kayit = (ic.kaynaklar().find((x) => x.url === n.kitap)) || { url: n.kitap, ad: n.kad };
    ic.kitapAc(kayit, sg.pi);
  }

  // ── Etiketler ──────────────────────────────────────────────
  function tumEtiketler() { // [[etiket, sayı]]: üst etiketler de sayılır ("a/b" → "a" ve "a/b")
    const m = {};
    canli().forEach((n) => { const gor = new Set(); (n.etiket || []).forEach((t) => { const p = t.split('/'); for (let i = 1; i <= p.length; i++) gor.add(p.slice(0, i).join('/')); }); gor.forEach((t) => { m[t] = (m[t] || 0) + 1; }); });
    return Object.entries(m).sort((a, b) => a[0].localeCompare(b[0], 'tr'));
  }
  const etiketUyar = (n, t) => (n.etiket || []).some((x) => x === t || x.startsWith(t + '/'));

  // ── Kartlar ve listeler ────────────────────────────────────
  function notKarti(n, onGit) {
    const kart = el('div', 'kutn-kart');
    const ust = el('div', 'kutn-kart-ust');
    if (n.tur && TUR[n.tur]) ust.appendChild(el('span', 'kutn-tur-rozet', TUR[n.tur].e + ' ' + TUR[n.tur].a));
    ust.appendChild(el('span', 'kutn-kart-kitap', n.kad));
    ust.appendChild(el('span', 'kutn-kart-tarih', tarih(n.ts)));
    kart.appendChild(ust);
    const q = el('div', 'kutn-alinti kut-vur-' + (n.renk || 'sari'), (n.isaret && ISARET_SIMGE[n.isaret] ? ISARET_SIMGE[n.isaret] + '  ' : '') + kisalt(alinti(n), 220)); kart.appendChild(q);
    if (n.metin) kart.appendChild(el('div', 'kutn-kart-metin', n.metin));
    const etk = el('div', 'kutn-chipler');
    (n.etiket || []).forEach((t) => { const c = el('button', 'kutn-chip', '#' + t); c.title = 'Konu sayfası'; c.onclick = (ev) => { ev.stopPropagation(); konuSayfasi(t); }; etk.appendChild(c); });
    (n.ayet || []).forEach(([s, a, b]) => {
      const c = el('button', 'kutn-chip kutn-chip-ayet', ayetAd(s) + ' ' + s + ':' + (b !== a ? a + '-' + b : a));
      c.onclick = (ev) => { ev.stopPropagation(); if (onGit) onGit(); if (IC()) IC().ayetAc(s, a); };
      etk.appendChild(c);
    });
    if (etk.children.length) kart.appendChild(etk);
    const islem = el('div', 'kutn-kart-islem');
    const git = el('button', 'kut-btn kut-btn-ince', 'Kitapta aç'); git.onclick = (ev) => { ev.stopPropagation(); if (onGit) onGit(); notaGit(n); };
    const duz = el('button', 'kut-btn kut-btn-ince', 'Düzenle'); duz.onclick = (ev) => { ev.stopPropagation(); notFormu(n); };
    islem.appendChild(git); islem.appendChild(duz); kart.appendChild(islem);
    return kart;
  }
  function ayetNotlari(s, a) {
    return canli().filter((n) => (n.ayet || []).some(([ss, a1, a2]) => ss === s && a >= a1 && a <= (a2 || a1))).sort((x, y) => y.ts - x.ts);
  }

  let tazele = null;
  function listeleriTazele() { if (tazele) tazele(); }

  function kitapNotlariEski() {
    const ic = IC(); const k = ic.K.acik; if (!k) return; barGizle();
    const kap = el('div', 'kut-form');
    const liste = el('div', 'kutn-liste');
    const ara = el('input', 'kutn-input'); ara.placeholder = 'Bu kitapta notlarda ara…';
    kap.appendChild(ara); kap.appendChild(liste);
    const d = el('div', 'kutn-durum kut-yardim'); d.textContent = durumMetni(); kap.appendChild(d);
    const ciz = () => {
      liste.innerHTML = '';
      const q = ara.value.trim().toLocaleLowerCase('tr');
      const ns = notlar().filter((n) => n.kitap === k.url).filter((n) => !q || (alinti(n) + ' ' + (n.metin || '') + ' ' + (n.etiket || []).join(' ')).toLocaleLowerCase('tr').includes(q)).sort((a, b) => a.seg[0].pi - b.seg[0].pi || a.seg[0].o - b.seg[0].o);
      if (!ns.length) liste.appendChild(el('div', 'kut-yardim', 'Bu kitapta henüz not yok. (Yalnız vurgu/işaret yaptıkların burada listelenmez, metinde renkli görünür.) Bir metni seçip “📝 Not”a dokununca not eklenir.'));
      ns.forEach((n) => liste.appendChild(notKarti(n, () => ic.sheetKapat())));
    };
    ara.oninput = ciz; ciz(); tazele = () => { if ($('kut-sheet')) ciz(); };
    ic.sheetAc('📝 Bu kitabın notları (' + notlar().filter((n) => n.kitap === k.url).length + ')', kap);
  }

  function defterEski() {
    const ic = IC(); barGizle();
    const kap = el('div', 'kut-form');
    const ara = el('input', 'kutn-input'); ara.placeholder = 'Tüm notlarda ara…'; kap.appendChild(ara);
    const chipKutu = el('div', 'kutn-chipler kutn-chipler-kaydir'); kap.appendChild(chipKutu);
    const kitapSec = el('select', 'kutn-input'); kap.appendChild(kitapSec);
    const ayetAra = el('input', 'kutn-input'); ayetAra.placeholder = 'Âyete göre süz: 3:42'; kap.appendChild(ayetAra);
    const liste = el('div', 'kutn-liste'); kap.appendChild(liste);
    const ustB = el('div', 'kn-ust-btn');
    const kb = el('button', 'kn-ust-b', '📚 Konular'); kb.onclick = () => konularAc();
    const tb = el('button', 'kn-ust-b', '🧠 Tekrar (' + tekrarSayisi() + ')'); tb.onclick = () => tekrarAc();
    ustB.appendChild(kb); ustB.appendChild(tb); kap.insertBefore(ustB, kap.firstChild);
    const alt = el('div', 'kutn-butonlar');
    const md = el('button', 'kut-btn kut-btn-ince', '⬇ Markdown olarak indir'); alt.appendChild(md);
    const yd = el('button', 'kut-btn kut-btn-ince', '☁ Şimdi yedekle'); yd.onclick = () => senkron(); alt.appendChild(yd);
    kap.appendChild(alt);
    const d = el('div', 'kutn-durum kut-yardim'); d.textContent = durumMetni(); kap.appendChild(d);
    let etiket = null;

    const sureler = () => [...new Set(notlar().map((n) => n.kitap))].map((u) => [u, (notlar().find((n) => n.kitap === u) || {}).kad]);
    function suzulen() {
      const q = ara.value.trim().toLocaleLowerCase('tr'); const ky = kitapSec.value; const ay = ayetCoz(ayetAra.value)[0];
      return notlar().filter((n) => (!etiket || etiketUyar(n, etiket)) && (!ky || n.kitap === ky) &&
        (!ay || (n.ayet || []).some(([s, a1, a2]) => s === ay[0] && ay[1] <= (a2 || a1) && a1 <= ay[2])) &&
        (!q || (alinti(n) + ' ' + (n.metin || '') + ' ' + (n.etiket || []).join(' ') + ' ' + n.kad).toLocaleLowerCase('tr').includes(q)))
        .sort((a, b) => b.ts - a.ts);
    }
    function ciz() {
      chipKutu.innerHTML = '';
      const tum = el('button', 'kutn-chip' + (!etiket ? ' kutn-chip-sec' : ''), 'Tümü (' + notlar().length + ')'); tum.onclick = () => { etiket = null; ciz(); }; chipKutu.appendChild(tum);
      tumEtiketler().forEach(([t, c]) => { const b = el('button', 'kutn-chip' + (etiket === t ? ' kutn-chip-sec' : ''), '#' + t + ' ' + c); b.onclick = () => { etiket = etiket === t ? null : t; ciz(); }; chipKutu.appendChild(b); });
      const secili = kitapSec.value; kitapSec.innerHTML = '';
      const o0 = el('option', '', 'Tüm kitaplar'); o0.value = ''; kitapSec.appendChild(o0);
      sureler().forEach(([u, ad]) => { const o = el('option', '', ad); o.value = u; kitapSec.appendChild(o); });
      kitapSec.value = secili;
      liste.innerHTML = '';
      const ns = suzulen();
      if (!ns.length) liste.appendChild(el('div', 'kut-yardim', notlar().length ? 'Bu süzgece uyan not yok.' : 'Henüz not yok. Kitap okurken bir metni seçip “🖍 Vurgula” veya “📝 Not”a dokunun.'));
      ns.slice(0, 150).forEach((n) => liste.appendChild(notKarti(n, () => ic.sheetKapat())));
      if (ns.length > 150) liste.appendChild(el('div', 'kut-yardim', 'İlk 150 not gösteriliyor; süzgeçle daraltın.'));
    }
    ara.oninput = ciz; kitapSec.onchange = ciz; ayetAra.oninput = ciz;
    md.onclick = () => markdownIndir(suzulen());
    ciz(); tazele = () => { if ($('kut-sheet')) ciz(); };
    ic.sheetAc('📝 Not Defterim', kap);
  }


  // ── Tam sayfa not sistemi (26-not-sayfa.js) ────────────────
  function notFormu(n) {
    if (!window.NotSayfa) return notFormuEski(n);
    barGizle();
    const yeniMi = !!n.yeni;
    NotSayfa.ac({
      baslik: yeniMi ? '📝 Yeni not' : '📝 Not', rozet: n.kad,
      
      adAlani: true, ad: n.baslik || '', adYer: 'Not adı (isteğe bağlı)',
      metin: yeniMi && !n.metin ? '> ' + alinti(n).replace(/\s*\n+\s*/g, ' ') + '\n\n' : (n.metin || ''), kirli: yeniMi, tur: n.tur || '', turler: TURLER,
      renk: n.renk || 'yok', renkler: RENKLER.map((r) => [r, 'kut-vur-' + r, RENK_AD[r]]).concat([['yok', 'kut-vur-yok', 'Renk yok (yalnız işaret)']]),
      etiket: (n.etiket || []).map((t) => '#' + t).join(' '), etiketOner: tumEtiketler().map((x) => x[0]),
      ayet: ayetYaz(n.ayet) || ayetOner(alinti(n), n.metin), ayetOner: (m) => ayetOner(alinti(n), m),
      yeni: yeniMi, gitAd: 'Kitapta göster',
      onKaydet: (v) => {
        n.metin = v.metin; n.baslik = v.ad || ''; n.etiket = etiketTemizle(v.etiket); if (v.renk) n.renk = v.renk; if (v.tur) n.tur = v.tur; else delete n.tur;
        n.ayet = ayetCoz(v.ayet); n.g = Date.now();
        delete n.yeni; S.notlar[n.id] = n;
        kopar(n.id); notuUygula(n, IC().K.acik && IC().K.acik.url === n.kitap ? IC().K.acik.ayr : null);
        degisti(); if (yeniMi) secimiTemizle();
      },
      onSil: yeniMi ? null : () => { n.sil = true; n.g = Date.now(); kopar(n.id); degisti(); },
      onGit: yeniMi ? null : () => { NotSayfa.kapatListeler(); IC().sheetKapat(); notaGit(n); },
    });
  }
  function kartVeri(n) {
    const t = n.tur && TUR[n.tur] ? TUR[n.tur].e + ' ' + TUR[n.tur].a : '';
    const a = (n.ayet || [])[0];
    return { id: n.id, kitap: n.kad || '', rozet: [t, n.kad].filter(Boolean).join(' · '), baslik: n.baslik || kisalt(alinti(n), 90), ozet: n.metin ? n.metin.replace(/[#>*\-{}\[\]]+/g, ' ').replace(/\s+/g, ' ').trim() : '', alt: tarih(n.ts), renk: n.renk && n.renk !== 'yok' ? n.renk : '', etiketler: n.etiket || [], ayet: a ? ayetAd(a[0]) + ' ' + a[0] + ':' + (a[2] !== a[1] ? a[1] + '-' + a[2] : a[1]) + ((n.ayet || []).length > 1 ? ' +' + ((n.ayet || []).length - 1) : '') : '' };
  }
  function kitapNotlariAc() {
    if (!window.NotSayfa) return kitapNotlariEski();
    const ic = IC(); const k = ic.K.acik; if (!k) return; barGizle();
    NotSayfa.liste({
      baslik: '📝 Bu kitabın notları', bos: 'Bu kitapta henüz not yok. Metni seçip “📝 Not”a dokununca not eklenir. (Yalnız vurgu/işaret yaptıkların burada listelenmez; metinde renkli görünür.)',
      getir: () => notlar().filter((n) => n.kitap === k.url).sort((a, b) => a.seg[0].pi - b.seg[0].pi || a.seg[0].o - b.seg[0].o).map(kartVeri),
      onAc: (id) => notAc(id),
    });
  }
  function defterAc() {
    if (!window.NotSayfa) return defterEski();
    barGizle();
    let L = null;
    const kapatAc = (f) => () => { if (L) L.kapat(); f(); };
    L = NotSayfa.liste({
      baslik: '📝 Not Defterim', bos: 'Henüz not yok. Kitap okurken bir metni seçip “🖍 Vurgula” veya “📝 Not”a dokunun.',
      getir: () => notlar().sort((a, b) => b.ts - a.ts).map(kartVeri),
      onAc: (id) => notAc(id), anahtar: 'kutdefter',
      gorunumler: [{ kod: 'kitap', ad: '📚 Kitaba göre', grup: (c) => c.kitap }, { kod: 'tarih', ad: '🕒 Tarihe göre' }],
      ek: [{ ad: '📚', f: kapatAc(() => konularAc()) }, { ad: '🧠', f: kapatAc(() => tekrarAc()) }, { ad: '⬇', f: () => markdownIndir(notlar().sort((a, b) => b.ts - a.ts)) }, { ad: '☁', f: () => senkron() }],
    });
  }


  function kitapGruplari() { // [{url, ad, say}]
    const m = new Map();
    notlar().forEach((n) => { const o = m.get(n.kitap) || { url: n.kitap, ad: n.kad || n.kitap, say: 0 }; o.say++; m.set(n.kitap, o); });
    return Array.from(m.values()).sort((a, b) => a.ad.localeCompare(b.ad, 'tr'));
  }
  function kitabinNotlariAc(url, ad) {
    if (!window.NotSayfa) return;
    NotSayfa.liste({
      baslik: '📚 ' + kisalt(ad || 'Kitap', 26), bos: 'Bu kitapta not yok.',
      getir: () => notlar().filter((n) => n.kitap === url).sort((a, b) => b.ts - a.ts).map(kartVeri),
      onAc: (id) => notAc(id),
    });
  }

  // ── Konular (etiket sayfaları) ─────────────────────────────
  function sirala(ns) { return ns.slice().sort((a, b) => (a.kad || '').localeCompare(b.kad || '', 'tr') || a.seg[0].pi - b.seg[0].pi || a.seg[0].o - b.seg[0].o); }
  function konularAc() {
    const ic = IC(); barGizle();
    const kap = el('div', 'kut-form');
    const geri = el('button', 'kn-geri', '← Not defteri'); geri.onclick = () => defterAc(); kap.appendChild(geri);
    const et = tumEtiketler();
    if (!et.length) { kap.appendChild(el('div', 'kut-yardim', 'Henüz etiketli not yok. Bir nota #sabır gibi etiket yazınca burada konu sayfası oluşur.')); ic.sheetAc('📚 Konular', kap); return; }
    const ara = el('input', 'kutn-input'); ara.placeholder = 'Konularda ara…'; kap.appendChild(ara);
    const liste = el('div', 'kn-konu-liste'); kap.appendChild(liste);
    const ciz = () => {
      liste.innerHTML = ''; const q = ara.value.trim().toLocaleLowerCase('tr');
      et.filter(([t]) => !q || t.includes(q)).forEach(([t, c]) => {
        const ad = t.split('/'); const k = el('button', 'kn-konu-kart'); k.style.paddingLeft = (12 + (ad.length - 1) * 16) + 'px';
        k.appendChild(el('span', 'kn-konu-ad', '#' + ad[ad.length - 1])); if (ad.length > 1) k.appendChild(el('span', 'kn-konu-yol', ad.slice(0, -1).join(' › ')));
        k.appendChild(el('span', 'kn-konu-say', String(c))); k.onclick = () => konuSayfasi(t); liste.appendChild(k);
      });
    };
    ara.oninput = ciz; ciz(); ic.sheetAc('📚 Konular (' + et.length + ')', kap);
  }
  function akisKarti(n, onGit) {
    const k = el('div', 'kn-akis'); const r = n.renk && n.renk !== 'yok' ? n.renk : 'sari'; k.classList.add('kn-r-' + r);
    const ust = el('div', 'kn-akis-ust');
    if (n.tur && TUR[n.tur]) ust.appendChild(el('span', 'kutn-tur-rozet', TUR[n.tur].e + ' ' + TUR[n.tur].a));
    ust.appendChild(el('span', 'kn-akis-kitap', n.kad)); ust.appendChild(el('span', 'kutn-kart-tarih', tarih(n.ts))); k.appendChild(ust);
    k.appendChild(el('blockquote', 'kn-alinti', (n.isaret && ISARET_SIMGE[n.isaret] ? ISARET_SIMGE[n.isaret] + ' ' : '') + kisalt(alinti(n), 600)));
    if (n.metin) k.appendChild(el('div', 'kn-not', n.metin));
    const ay = el('div', 'kutn-chipler');
    (n.ayet || []).forEach(([s, a, b]) => { const c = el('button', 'kutn-chip kutn-chip-ayet', ayetAd(s) + ' ' + s + ':' + (b !== a ? a + '-' + b : a)); c.onclick = () => { if (onGit) onGit(); if (IC()) IC().ayetAc(s, a); }; ay.appendChild(c); });
    if (ay.children.length) k.appendChild(ay);
    const is = el('div', 'kutn-kart-islem');
    const git = el('button', 'kut-btn kut-btn-ince', 'Kitapta aç'); git.onclick = () => { if (onGit) onGit(); notaGit(n); };
    const duz = el('button', 'kut-btn kut-btn-ince', 'Düzenle'); duz.onclick = () => notFormu(n);
    is.appendChild(git); is.appendChild(duz); k.appendChild(is);
    return k;
  }
  function konuSayfasi(et) {
    const ic = IC(); barGizle();
    const kap = el('div', 'kut-form kn-sayfa');
    const geri = el('button', 'kn-geri', '← Konular'); geri.onclick = () => konularAc(); kap.appendChild(geri);
    const tumu = notlar().filter((n) => etiketUyar(n, et));
    const bas = el('div', 'kn-baslik'); bas.appendChild(el('div', 'kn-baslik-ad', '#' + et.split('/').pop()));
    if (et.includes('/')) bas.appendChild(el('div', 'kn-konu-yol', et.split('/').slice(0, -1).join(' › ')));
    const kitaplar = new Set(tumu.map((n) => n.kitap));
    bas.appendChild(el('div', 'kn-baslik-alt', tumu.length + ' not · ' + kitaplar.size + ' kitap')); kap.appendChild(bas);
    const alt = tumEtiketler().filter(([t]) => t.startsWith(et + '/') && t.split('/').length === et.split('/').length + 1);
    if (alt.length) { const w = el('div', 'kutn-chipler'); alt.forEach(([t, c]) => { const b = el('button', 'kutn-chip', '#' + t.split('/').pop() + ' ' + c); b.onclick = () => konuSayfasi(t); w.appendChild(b); }); kap.appendChild(w); }
    const sayac = {}; tumu.forEach((n) => (n.ayet || []).forEach(([s, a1]) => { const k = s + ':' + a1; sayac[k] = (sayac[k] || 0) + 1; }));
    const ayetler = Object.keys(sayac).sort((x, y) => sayac[y] - sayac[x]).slice(0, 12);
    if (ayetler.length) { kap.appendChild(el('div', 'kn-bolum', '📖 İlgili âyetler')); const w = el('div', 'kutn-chipler'); ayetler.forEach((k) => { const [s, a] = k.split(':').map(Number); const b = el('button', 'kutn-chip kutn-chip-ayet', ayetAd(s) + ' ' + k); b.onclick = () => { ic.sheetKapat(); ic.ayetAc(s, a); }; w.appendChild(b); }); kap.appendChild(w); }
    let tfil = '';
    const turSat = el('div', 'kutn-chipler kutn-chipler-kaydir'); kap.appendChild(turSat);
    const akis = el('div', 'kn-akis-liste'); kap.appendChild(akis);
    const ciz = () => {
      turSat.innerHTML = '';
      const tl = [['', 'Hepsi ' + tumu.length]].concat(TURLER.filter(([k]) => tumu.some((n) => n.tur === k)).map(([k, e, a]) => [k, e + ' ' + a + ' ' + tumu.filter((n) => n.tur === k).length]));
      if (tl.length > 1) tl.forEach(([k, ad]) => { const b = el('button', 'kutn-chip' + (tfil === k ? ' kutn-chip-sec' : ''), ad); b.onclick = () => { tfil = k; ciz(); }; turSat.appendChild(b); });
      akis.innerHTML = ''; let sonKitap = null;
      sirala(tumu.filter((n) => !tfil || n.tur === tfil)).forEach((n) => {
        if (n.kad !== sonKitap) { sonKitap = n.kad; akis.appendChild(el('div', 'kn-kitap-etiket', '📚 ' + n.kad)); }
        akis.appendChild(akisKarti(n, () => ic.sheetKapat()));
      });
    };
    ciz();
    const al = el('div', 'kutn-butonlar');
    const md = el('button', 'kut-btn kut-btn-ince', '⬇ Markdown'); md.onclick = () => markdownIndir(tumu, '#' + et); al.appendChild(md);
    const tk = el('button', 'kut-btn kut-btn-ince', '🧠 Bu konuyu tekrar et'); tk.onclick = () => tekrarAc(et); al.appendChild(tk);
    if (window.KutYZ && window.KutYZ.notSentez) { const yz = el('button', 'kut-btn', '🤖 Yapay zekâ ile sentezle'); yz.onclick = () => window.KutYZ.notSentez(et, tumu); al.appendChild(yz); }
    kap.appendChild(al);
    ic.sheetAc('#' + et, kap);
  }

  // ── Tekrar kartları (aralıklı tekrar) ──────────────────────
  const ARALIK = [1, 3, 7, 16, 35, 90]; // gün
  const tekrarHavuzu = (et) => notlar().filter((n) => (!et || etiketUyar(n, et)) && !(n.renk === 'yok' && !n.metin && !n.tur && !n.isaret)).concat(canli().filter((n) => salt(n) && n.renk && n.renk !== 'yok' && (!et)));
  const vadeli = (n) => !n.tk || (n.tk.d || 0) <= Date.now();
  function tekrarSayisi() { return tekrarHavuzu().filter(vadeli).length; }
  function tekrarAc(et) {
    const ic = IC(); barGizle();
    const kap = el('div', 'kut-form tk-kap');
    let kuyruk = tekrarHavuzu(et).filter(vadeli).sort((a, b) => (b.metin ? 1 : 0) - (a.metin ? 1 : 0) || ((a.tk && a.tk.d) || 0) - ((b.tk && b.tk.d) || 0)).slice(0, 20);
    const toplam = kuyruk.length; let yapilan = 0;
    const ciz = () => {
      kap.innerHTML = '';
      if (!kuyruk.length) {
        const b = el('div', 'tk-bitti'); b.appendChild(el('div', 'tk-bitti-e', toplam ? '🎉' : '✨'));
        b.appendChild(el('div', 'tk-bitti-t', toplam ? 'Bugünlük bu kadar!' : 'Tekrar edilecek kart yok'));
        b.appendChild(el('div', 'kut-yardim', toplam ? yapilan + ' kart tekrar edildi. Yarın yeni kartlar vadesi gelince burada olur.' : 'Not ve vurgu ekledikçe kartlar buraya gelir; her kartın tekrar günü kendiliğinden planlanır.'));
        kap.appendChild(b); return;
      }
      const n = kuyruk[0]; let acik = false;
      const ust = el('div', 'tk-ust'); ust.appendChild(el('span', '', 'Kart ' + Math.min(yapilan + 1, toplam) + ' / ' + toplam));
      const cub = el('div', 'tk-cubuk'); const d = el('div', 'tk-cubuk-dolu'); d.style.width = Math.round(yapilan * 100 / toplam) + '%'; cub.appendChild(d); ust.appendChild(cub); kap.appendChild(ust);
      const kart = el('div', 'tk-kart');
      const on = el('div', 'tk-on');
      if (n.tur && TUR[n.tur]) on.appendChild(el('span', 'kutn-tur-rozet', TUR[n.tur].e + ' ' + TUR[n.tur].a));
      on.appendChild(el('div', 'tk-kitap', '📚 ' + n.kad));
      if ((n.etiket || []).length) { const e = el('div', 'kutn-chipler'); n.etiket.forEach((x) => e.appendChild(el('span', 'kutn-chip', '#' + x))); on.appendChild(e); }
      const soruMu = n.tur === 'soru' && n.metin;
      if (soruMu) on.appendChild(el('div', 'tk-soru', n.metin));
      else { const ilk = alinti(n).split(/\s+/).slice(0, 6).join(' '); on.appendChild(el('div', 'tk-ipucu', '“' + ilk + ' …”')); on.appendChild(el('div', 'kut-yardim', 'Bu pasajda ne vurgulamıştın? Önce hatırlamaya çalış.')); }
      kart.appendChild(on);
      const arka = el('div', 'tk-arka'); arka.style.display = 'none';
      arka.appendChild(el('blockquote', 'kn-alinti', kisalt(alinti(n), 700)));
      if (n.metin && !soruMu) arka.appendChild(el('div', 'kn-not', n.metin));
      const ay = el('div', 'kutn-chipler'); (n.ayet || []).forEach(([s, a, b]) => { const c = el('button', 'kutn-chip kutn-chip-ayet', ayetAd(s) + ' ' + s + ':' + (b !== a ? a + '-' + b : a)); c.onclick = () => { ic.sheetKapat(); ic.ayetAc(s, a); }; ay.appendChild(c); });
      if (ay.children.length) arka.appendChild(ay);
      const git = el('button', 'kut-btn kut-btn-ince', 'Kitapta aç'); git.onclick = () => { ic.sheetKapat(); notaGit(n); }; arka.appendChild(git);
      kart.appendChild(arka); kap.appendChild(kart);
      const goster = el('button', 'kut-btn tk-goster', 'Cevabı göster');
      const dugmeler = el('div', 'tk-dugmeler'); dugmeler.style.display = 'none';
      goster.onclick = () => { acik = true; arka.style.display = 'block'; goster.style.display = 'none'; dugmeler.style.display = 'flex'; };
      const sonuc = (tip) => {
        const b = (n.tk && n.tk.b) || 0; let yb = b, gun;
        if (tip === 'unuttum') { yb = 0; gun = 0; } else if (tip === 'zor') { gun = 1; } else { yb = Math.min(ARALIK.length - 1, b + 1); gun = ARALIK[yb]; }
        n.tk = { b: yb, d: tip === 'unuttum' ? Date.now() + 10 * 60000 : Date.now() + gun * 86400000 }; n.g = Date.now(); degisti();
        kuyruk.shift(); if (tip === 'unuttum') kuyruk.push(n); else yapilan++;
        ciz();
      };
      [['unuttum', '😵 Unuttum'], ['zor', '😐 Zordu'], ['kolay', '✅ Kolaydı']].forEach(([k, ad]) => { const x = el('button', 'tk-btn tk-' + k, ad); x.onclick = () => sonuc(k); dugmeler.appendChild(x); });
      kap.appendChild(goster); kap.appendChild(dugmeler); void acik;
    };
    ciz(); ic.sheetAc('🧠 Tekrar kartları' + (et ? ' · #' + et : ''), kap);
  }

  function markdownIndir(ns, baslik) {
    const kitaplar = {};
    ns.slice().sort((a, b) => a.seg[0].pi - b.seg[0].pi).forEach((n) => { (kitaplar[n.kad] = kitaplar[n.kad] || []).push(n); });
    let t = '# ' + (baslik || 'Kütüphane notlarım') + '\n\n';
    Object.keys(kitaplar).forEach((ad) => {
      t += '## ' + ad + '\n\n';
      kitaplar[ad].forEach((n) => {
        t += n.seg.map((s) => '> ' + (n.isaret && ISARET_SIMGE[n.isaret] ? ISARET_SIMGE[n.isaret] + ' ' : '') + s.q.replace(/\n+/g, ' ')).join('\n>\n') + '\n\n';
        if (n.tur && TUR[n.tur]) t += '**' + TUR[n.tur].e + ' ' + TUR[n.tur].a + '**\n\n';
        if (n.metin) t += n.metin + '\n\n';
        const bilgi = [];
        if ((n.etiket || []).length) bilgi.push(n.etiket.map((x) => '#' + x).join(' '));
        if ((n.ayet || []).length) bilgi.push('Âyet: ' + ayetYaz(n.ayet));
        if (bilgi.length) t += '*' + bilgi.join(' · ') + '*\n\n';
      });
    });
    const blob = new Blob([t], { type: 'text/markdown;charset=utf-8' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
    a.download = 'kutuphane-notlarim-' + new Date().toISOString().slice(0, 10) + '.md';
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }

  // Genel arama (Ara sekmesi için): alıntı, not metni, etiket ve kitap adında geçenler
  function ara(q) {
    const t = String(q || '').trim().toLocaleLowerCase('tr'); if (t.length < 2) return [];
    return notlar().filter((n) => (alinti(n) + ' ' + (n.metin || '') + ' ' + (n.etiket || []).join(' ') + ' ' + n.kad).toLocaleLowerCase('tr').includes(t)).sort((a, b) => b.ts - a.ts);
  }

  function etiketNotlari(et) { return notlar().filter((n) => etiketUyar(n, et)); }
  function kitapNotlari(url) { return notlar().filter((n) => n.kitap === url); }
  function yzNotuEkle(url, kad, pi, metin, etiket) { // yapay zekâ cevabını, bölüm başlığına bağlı nota kaydeder
    const ayr = IC() && IC().K.acik && IC().K.acik.url === url ? IC().K.acik.ayr : null;
    const par = ayr && ayr.paras[pi]; const q = par ? par.t.slice(0, 70).trim() : kad;
    const n = { id: yeniId(), kitap: url, kad, seg: [{ pi, o: 0, q }], renk: 'yok', metin: String(metin || '').trim(), etiket: etiket || [], ayet: [], ts: Date.now(), g: Date.now() };
    S.notlar[n.id] = n; degisti(); if (ayr) { notuUygula(n, ayr); } listeleriTazele(); return n;
  }
  window.KutNot = { notluMu, vurguMenu, baslikNotuAc, baslikNotSay: (pi) => baslikNotlari(pi).length, kitapGruplari, kitabinNotlariAc, etiketNotlari, konuSayfasi, kitapNotlari, yzNotuEkle, konularAc, tekrarAc, TURLER, okumaHazir, notAc, kitapNotlariAc, defterAc, ayetNotlari, notKarti, senkron, ara, _durum: () => ({ S, durum }) };
})();
