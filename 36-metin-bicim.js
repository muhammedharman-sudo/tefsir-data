// ════════════════════════════════════════════════════════════════
//  METİN BİÇİMİ — alıntıya / yapıştırılan metne şekil-şema biçimi verir   (window.MetinBicim)
//  İLKE: Metnin kelimeleri ASLA değişmez. Gösterim katmanıdır; oluşturulan DOM'un yazısı özgün metinle (boşluklar hariç) birebir
//  karşılaştırılır, uyuşmazsa düz metne düşer. Yapay zekâ YOK; kurallar:
//   • tırnak içi ifadeler → bakır italik   • "Etiket:" ile başlayan cümle başları → bakır italik etiket
//   • •, -, – satırları → madde listesi   • (1) … (2) … / 1) / (a) → soldan çizgili numaralı bloklar
//   • kısa, noktasız, tek satırlık paragraf → alt başlık   • "Dikkat:/Önemli:/Not:/Sonuç:" ile başlayan paragraf → renkli kutu
//   • 11/50, 25:38-40 gibi âyet atıfları → dokunulabilir çip   • Arapça → yeşil, sağa yaslı   • İbn/Ebû/Hz./İmam… ve yüklü âlim adları → kalın
//   • Paragraf başına elle Düz/Başlık/Kutu/Madde seçilebilir (q.bc).
//  markup(): aynı kurallarla Sûre Sayfası'nın metin biçimini ("## ", "- ", "**", "*") üretir (düzenleyicide görülüp düzeltilir).
// ════════════════════════════════════════════════════════════════
(function () {
  'use strict';
  const H = () => (window.KutKavram && window.KutKavram._h) || {};
  function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined && text !== null) e.textContent = text; return e; }
  const SUR = () => (typeof SURELER !== 'undefined' ? SURELER : []);
  const AR = '\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF';
  const AR_SRC = '[' + AR + '][' + AR + '\u064B-\u065F\u0670\\s]*[' + AR + '\u064B-\u065F\u0670]|[' + AR + ']';
  const BUYUK = 'A-ZÂÎÛÇŞĞİÖÜ';
  const esc = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  // ── Paragraflar ──
  const SON = /[.!?;:”"»)\u2026]$/;
  function paragraflar(metin) {
    const out = [];
    String(metin || '').replace(/\r/g, '').split(/\n[ \t]*\n/).forEach((grp) => {
      const L = grp.split('\n').map((x) => x.trim()).filter(Boolean); let cur = '';
      L.forEach((ln) => {
        if (!cur) { cur = ln; return; }
        const liste = /^([•\-–*]|\(?\d{1,2}[.)]|\([a-zçğıöşü]\))\s/.test(ln);
        // sert satır kırılması: önceki satır cümle sonu değil ve bu satır küçük harfle başlıyorsa aynı paragraf
        if (liste || SON.test(cur) || !/^[a-zçğıöşüâîû]/.test(ln)) { out.push(cur); cur = ln; } else cur += ' ' + ln;
      });
      if (cur) out.push(cur);
    });
    return out;
  }
  const MADDE = /^([•\-–*])\s+(?=\S)/, NO = /^(\(\d{1,2}\)|\d{1,2}[.)]|\([a-zçğıöşü]\))\s+(?=\S)/;
  const KUTU = /^(Dikkat|Uyarı|Önemli|Not|Hatırlatma|Sonuç|Özet|Netice)\s*:\s*(?=\S)/;
  const TON = { dikkat: 'dikkat', uyarı: 'dikkat', önemli: 'onemli', not: 'bilgi', hatırlatma: 'bilgi', sonuç: 'hatirlat', özet: 'hatirlat', netice: 'hatirlat' };
  function turBul(p, i, n) {
    if (MADDE.test(p)) return 'madde';
    if (NO.test(p)) return 'no';
    if (KUTU.test(p)) return 'kutu';
    const w = p.split(/\s+/).length;
    if (w <= 6 && p.length <= 60 && /:$/.test(p) && p.indexOf(':') === p.length - 1) return 'etiket';
    if (i < n - 1 && w <= 9 && p.length <= 80 && !/[.!?;,”"»:]$/.test(p) && new RegExp('^[' + BUYUK + '0-9"“(]').test(p)) return 'baslik';
    return 'p';
  }
  function etiketAyir(p) {
    const m = new RegExp('^([' + BUYUK + '][^.:;!?“"«\\n]{2,58}?):\\s+(?=\\S)').exec(p);
    if (!m || m[1].split(/\s+/).length > 7) return null;
    return { et: m[1] + ':' };
  }

  // ── Adlar ──
  let _adRx = null, _adl = null;
  function adlarListe() {
    if (_adl) return _adl; const l = new Set();
    try { const ids = window._alimTefsirListesiGetir ? window._alimTefsirListesiGetir() : []; (ids || []).forEach((id) => { const ad = String((H().alimAd ? H().alimAd(id) : id) || '').trim(); if (ad.length < 3) return; l.add(ad); const t = ad.replace(/\s*\([^)]*\)\s*/g, ' ').trim(); if (t.length > 2) l.add(t); const ic = /\(([^)]+)\)/.exec(ad); if (ic && ic[1].length > 2) l.add(ic[1]); }); } catch (e) {}
    _adl = [...l].sort((a, b) => b.length - a.length); return _adl;
  }
  function adRx() {
    const L = adlarListe(); const genel = '(?:İbn|Ebû|Ebu|Ebî|Hz\\.|İmam|Şeyh|Hazreti)\\s+[' + BUYUK + '][\\p{L}’\'\\-]+(?:\\s+(?:el-|er-|es-|en-|b\\.|Bn\\.?\\s)?[' + BUYUK + '][\\p{L}’\'\\-]+)?';
    const bilinen = L.length ? '(?<![\\p{L}])(?:' + L.map(esc).join('|') + ')(?![\\p{L}])' : '';
    return new RegExp((bilinen ? bilinen + '|' : '') + genel, 'gu');
  }
  const kelimeler = () => { try { return (window.Kissa && window.Kissa._kel) ? window.Kissa._kel() : []; } catch (e) { return []; } };

  // ── Satır içi parçalama: [{k, s}] ──
  function parcala(t, derin) {
    t = String(t); const out = []; let pos = 0;
    const R = [];
    if (!derin) R.push(['tirnak', /“[^”\n]{2,500}”|"[^"\n]{2,500}"|«[^»\n]{2,500}»/g]);
    R.push(['atif', /\b(\d{1,3})\s*[\/:]\s*(\d{1,3})(?:\s*[-–]\s*\d{1,3})?\b/g]);
    R.push(['ar', new RegExp(AR_SRC, 'g')]); R.push(['ad', adRx()]);
    while (pos < t.length) {
      let best = null;
      for (const [k, rx] of R) { rx.lastIndex = pos; const m = rx.exec(t); if (m && m[0].length && (!best || m.index < best.m.index)) best = { k, m }; }
      if (!best) { out.push({ k: 't', s: t.slice(pos) }); break; }
      if (best.m.index > pos) out.push({ k: 't', s: t.slice(pos, best.m.index) });
      let k = best.k;
      if (k === 'atif') { const s = +best.m[1], a = +best.m[2]; const sr = SUR()[s - 1]; if (!sr || a < 1 || a > sr.ayet) k = 't'; }
      out.push({ k, s: best.m[0], sa: k === 'atif' ? [+best.m[1], +best.m[2]] : null });
      pos = best.m.index + best.m[0].length;
    }
    // ardışık düz parçaları birleştir
    const b = []; out.forEach((x) => { const son = b[b.length - 1]; if (son && son.k === 't' && x.k === 't') son.s += x.s; else b.push(x); }); return b;
  }
  function tokDom(kap, tk, derin) {
    tk.forEach((x) => {
      if (x.k === 't') kap.appendChild(document.createTextNode(x.s));
      else if (x.k === 'tirnak') { const e = el('em', 'mb-t'); tokDom(e, parcala(x.s, true), true); kap.appendChild(e); }
      else if (x.k === 'atif') { const e = el('span', 'mb-atif', x.s); e.dataset.sa = x.sa.join(':'); e.onclick = (ev) => { ev.stopPropagation(); try { H().ayetAc(x.sa[0] + ':' + x.sa[1]); } catch (er) {} }; kap.appendChild(e); }
      else if (x.k === 'ar') { const e = el('span', 'ks-ar', x.s); e.dir = 'rtl'; kap.appendChild(e); }
      else if (x.k === 'ad') kap.appendChild(el('strong', 'mb-ad', x.s));
    });
  }
  function ici(kap, t, etiketli) {
    t = String(t);
    if (etiketli) { const e = etiketAyir(t); if (e) { kap.appendChild(el('em', 'mb-et', e.et)); t = t.slice(e.et.length); } }
    tokDom(kap, parcala(t, false), false);
  }

  // ── DOM üretimi ──
  const norm = (s) => String(s || '').replace(/\s+/g, '');
  function dom(kap, metin, ops) {
    ops = ops || {}; const bc = ops.bc || {}; const P = paragraflar(metin), n = P.length;
    const tmp = el('div', 'mb-kap'); const ogeler = []; let ul = null;
    P.forEach((p, i) => {
      let t = turBul(p, i, n); const o = bc[i];
      if (o === 'duz') t = 'p'; else if (o === 'baslik') t = 'baslik'; else if (o === 'kutu') t = 'kutu'; else if (o === 'madde') t = 'madde';
      let e;
      if (t === 'madde') {
        if (!ul) { ul = el('ul', 'mb-ul'); tmp.appendChild(ul); }
        const li = el('li', 'mb-li'); const m = MADDE.exec(p); let govde = p; if (m) { li.appendChild(el('span', 'mb-mk', m[0])); govde = p.slice(m[0].length); } ici(li, govde, true); ul.appendChild(li); e = li;
      } else {
        ul = null;
        if (t === 'no') { const m = NO.exec(p); e = el('div', 'mb-no'); if (m) { e.appendChild(el('span', 'mb-nr', m[0])); } const c = el('div', 'mb-no-t'); ici(c, m ? p.slice(m[0].length) : p, true); e.appendChild(c); }
        else if (t === 'kutu') { const m = KUTU.exec(p); const ton = m ? TON[m[1].toLowerCase()] || 'bilgi' : 'bilgi'; e = el('div', 'mb-kutu mb-ton-' + ton); const c = el('div', 'mb-kutu-t'); ici(c, p, !!m); e.appendChild(c); }
        else if (t === 'baslik') { e = el('h4', 'mb-h'); const w = p.split(/(\s+)/); const son = w.length > 2 ? w.pop() : ''; if (son) { e.appendChild(document.createTextNode(w.join(''))); e.appendChild(el('em', 'mb-h-v', son)); } else e.textContent = p; }
        else if (t === 'etiket') { e = el('div', 'mb-eti'); e.textContent = p; }
        else { e = el('p', 'mb-p'); e.dir = 'auto'; ici(e, p, true); }
        tmp.appendChild(e);
      }
      ogeler.push({ e, t, i });
    });
    const ok = norm(tmp.textContent) === norm(metin);
    const adlar = []; try { const rx = adRx(); let m; const s = String(metin); while ((m = rx.exec(s)) && adlar.length < 12) { const a = m[0].trim(); if (!adlar.includes(a)) adlar.push(a); } kelimeler().forEach((w) => { if (adlar.length < 12 && new RegExp('(?<![\\p{L}])' + esc(w) + '(?![\\p{L}])', 'u').test(s) && !adlar.includes(w)) adlar.push(w); }); } catch (e) {}
    if (!ok) { // güvenlik: özgün metni düz göster
      if (window.console) console.warn('MetinBicim: metin doğrulanamadı, düz gösteriliyor');
      String(metin || '').split(/\n[ \t]*\n/).forEach((g) => { const p = el('p', 'mb-p', g.trim()); kap.appendChild(p); }); return { ok: false, adlar: [] };
    }
    if (ops.duzen) { // paragraf başına elle biçim seçici
      ogeler.forEach(({ e, t, i }) => {
        const s = el('div', 'mb-sec'); [['duz', 'Düz'], ['baslik', 'Başlık'], ['kutu', 'Kutu'], ['madde', 'Madde']].forEach(([k, a]) => { const mevcut = bc[i] ? bc[i] === k : (k === 'duz' ? !['baslik', 'kutu', 'madde'].includes(t) : k === t); const b = el('button', 'mb-sec-b' + (mevcut ? ' on' : ''), a); b.onclick = () => ops.onbc && ops.onbc(i, k); s.appendChild(b); });
        if (e.parentNode) e.parentNode.insertBefore(s, e.nextSibling);
      });
    }
    while (tmp.firstChild) kap.appendChild(tmp.firstChild);
    return { ok: true, adlar };
  }

  // ── Sûre Sayfası metin biçimi (markup) ──
  function mkIci(t) {
    const e = etiketAyir(t); let on = ''; if (e) { on = '*' + e.et + '*'; t = t.slice(e.et.length); }
    const s = parcala(t, false).map((x) => { if (x.k === 'tirnak') return x.s.includes('*') ? x.s : '*' + x.s + '*'; if (x.k === 'ad') return '**' + x.s + '**'; return x.s; }).join('');
    return on + s;
  }
  function markup(metin) {
    const P = paragraflar(metin), n = P.length; const r = [];
    P.forEach((p, i) => {
      const t = turBul(p, i, n); let s;
      if (t === 'baslik') s = '## ' + p;
      else if (t === 'etiket') s = '**' + p + '**';
      else if (t === 'madde') s = '- ' + mkIci(p.replace(MADDE, ''));
      else if (t === 'no') { const m = NO.exec(p); s = '**' + m[1] + '** ' + mkIci(p.slice(m[0].length)); }
      else if (t === 'kutu') s = '> ' + mkIci(p);
      else s = mkIci(p);
      r.push({ t, s });
    });
    return r.map((x, i) => (i ? (x.t === 'madde' && r[i - 1].t === 'madde' ? '\n' : '\n\n') : '') + x.s).join('');
  }

  window.MetinBicim = { dom, markup, paragraflar, _turBul: turBul };
})();
