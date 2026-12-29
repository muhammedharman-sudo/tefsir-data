/* 29-alim-profil.js — Âlim profilleri: avatar, öz geçmiş (yaz / dosyadan yükle / toplu yükle), âlime not, seçici.
   Depo: localStorage `alim_profil_v1` + GitHub `data/alim-profilleri.json` (kayıt başına en yeni `g` kazanır, notlar id ile birleşir).
   Tefsir kaynak metinlerine dokunmaz; yalnız kullanıcının kendi yazdığı/yüklediği öz geçmiş ve notları saklar. */
(function () {
  'use strict';
  const ANAHTAR = 'alim_profil_v1', DOSYA = 'data/alim-profilleri.json';
  const RENK = ['#b8862e', '#2f7d6d', '#5b6fb0', '#a8506a', '#7a5ea8', '#3f8f4f', '#c0663a', '#3a8aa8'];
  const KA = () => window.KutAra;
  function el(t, c, x) { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined && x !== null) e.textContent = x; return e; }
  const toast = (m) => { try { KA().toast(m); } catch (e) { /* sessiz */ } };
  const yeniId = () => 'n' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  const fold = (s) => String(s || '').toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’'`´ʿʾ]/g, '').replace(/[^a-z0-9ıçğöşü\s]/g, ' ').replace(/\s+/g, ' ').trim();

  // ── Depo ──
  let D = (() => { try { const v = JSON.parse(localStorage.getItem(ANAHTAR) || 'null'); return v && v.v === 1 ? { v: 1, alim: v.alim || {} } : { v: 1, alim: {} }; } catch (e) { return { v: 1, alim: {} }; } })();
  let zaman = null, mesgul = false;
  function yaz() { try { localStorage.setItem(ANAHTAR, JSON.stringify(D)); } catch (e) { /* dolu */ } clearTimeout(zaman); zaman = setTimeout(() => senkron(true), 3000); }
  const kayit = (a, olustur) => { let r = D.alim[a]; if (!r && olustur) { r = D.alim[a] = { ozet: '', bio: '', notlar: [], g: Date.now() }; } return r || null; };
  const canliNot = (r) => (r && r.notlar ? r.notlar.filter((n) => !n.sil) : []);
  function birlestir(a, b) {
    const s = { v: 1, alim: {} }; const adlar = new Set([...Object.keys(a.alim || {}), ...Object.keys(b.alim || {})]);
    adlar.forEach((ad) => {
      const x = (a.alim || {})[ad], y = (b.alim || {})[ad]; if (!x || !y) { s.alim[ad] = x || y; return; }
      const yeni = (x.g || 0) >= (y.g || 0) ? x : y, eski = yeni === x ? y : x; const m = new Map();
      [...(eski.notlar || []), ...(yeni.notlar || [])].forEach((n) => { const o = m.get(n.id); if (!o || (n.ts || 0) >= (o.ts || 0)) m.set(n.id, n); });
      s.alim[ad] = Object.assign({}, yeni, { notlar: [...m.values()] });
    });
    return s;
  }
  async function senkron(sessiz) {
    if (mesgul) return;
    if (typeof _githubHazirMi === 'function' && !_githubHazirMi()) { if (!sessiz) toast('GitHub ayarlı değil — profiller yalnız bu cihazda'); return; }
    mesgul = true;
    try {
      const { icerik } = await _githubDosyaOku(DOSYA); let uzak = { v: 1, alim: {} }; try { if (icerik) uzak = JSON.parse(icerik); } catch (e) { /* bozuk uzak */ }
      const b = birlestir(D, uzak); D = b; localStorage.setItem(ANAHTAR, JSON.stringify(D));
      if (JSON.stringify(b) !== JSON.stringify(birlestir(uzak, uzak))) await _githubDosyaGuncelle(DOSYA, JSON.stringify(b), 'Âlim profilleri güncellendi');
      if (!sessiz) toast('☁ Âlim profilleri eşitlendi');
    } catch (e) { if (!sessiz) toast('Eşitlenemedi: ' + e.message); }
    mesgul = false;
  }

  // ── Görünüm yardımcıları ──
  function ad(a) { let t = a; try { if (typeof _notIsimGoster === 'function') t = _notIsimGoster(a); } catch (e) { /* ham ad */ } return String(t).replace(/^🔗\s*/, '').replace(/(^|[\s(])(\p{L})/gu, (m, p, c) => p + c.toLocaleUpperCase('tr')); }
  function renk(a) { let h = 0; String(a).split('').forEach((c) => { h = (h * 31 + c.charCodeAt(0)) >>> 0; }); return RENK[h % RENK.length]; }
  function bas(a) { const k = ad(a).replace(/\(.*?\)/g, ' ').split(/\s+/).filter((w) => w && !/^(bn|b\.|el-|el|ve)$/i.test(w) && /\p{L}/u.test(w)); return ((k[0] || '?')[0] + (k[1] ? k[1][0] : '')).toLocaleUpperCase('tr'); }
  function avatar(a, boy) { const e = el('span', 'alim-av', bas(a)); e.style.background = renk(a); if (boy) { e.style.width = e.style.height = boy + 'px'; e.style.fontSize = Math.round(boy * 0.38) + 'px'; } return e; }
  function rozet(a) { const r = kayit(a, false); return { bio: !!(r && (r.bio || '').trim()), not: canliNot(r).length, ozet: r ? r.ozet || '' : '' }; }

  // ── Profil sayfası ──
  function dosyadanOku(cb) {
    const i = document.createElement('input'); i.type = 'file'; i.accept = '.txt,.md,.markdown,text/plain,text/markdown';
    i.onchange = () => { const f = i.files && i.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => cb(String(r.result || ''), f.name); r.onerror = () => toast('Dosya okunamadı'); r.readAsText(f, 'utf-8'); };
    i.click();
  }
  function bioYaz(a, metin) { const r = kayit(a, true); r.bio = metin; r.g = Date.now(); yaz(); }
  function bioDuzenle(a, bitti) {
    const r = kayit(a, false);
    NotSayfa.ac({ baslik: ad(a) + ' — öz geçmiş', rozet: '👤 Öz geçmiş', metin: r ? r.bio || '' : '', yeni: !(r && r.bio),
      onKaydet: (v) => { bioYaz(a, v.metin); toast('Öz geçmiş kaydedildi'); }, onKapat: () => { if (bitti) bitti(); } });
  }
  function notDuzenle(a, n, bitti) {
    NotSayfa.ac({ baslik: ad(a) + ' — not', rozet: '📝 ' + ad(a), adAlani: true, ad: n ? n.b || '' : '', metin: n ? n.m || '' : '', yeni: !n,
      onKaydet: (v) => { if (!v.metin && !v.ad) return false; const r = kayit(a, true); if (n) { n.b = v.ad; n.m = v.metin; n.ts = Date.now(); } else r.notlar.push({ id: yeniId(), b: v.ad, m: v.metin, ts: Date.now() }); r.g = Date.now(); yaz(); toast('Not kaydedildi'); },
      onSil: n ? () => { n.sil = true; n.ts = Date.now(); kayit(a, true).g = Date.now(); yaz(); } : null, onKapat: () => { if (bitti) bitti(); } });
  }
  function ac(a, ayar) {
    ayar = ayar || {}; const S = KA().sayfa('👤 ' + ad(a), true); const g = S.govde; const ciz = () => {
      g.innerHTML = ''; const r = kayit(a, false); const rz = rozet(a);
      const ust = el('div', 'alim-pf-ust'); ust.appendChild(avatar(a, 64)); const m = el('div', 'alim-pf-met'); m.appendChild(el('div', 'alim-pf-ad', ad(a)));
      const oz = el('button', 'alim-pf-oz', rz.ozet || '＋ Kısa tanıtım (ör. 1903–1987, Mısırlı müfessir)'); oz.onclick = () => NotSayfa.sor('Kısa tanıtım:', rz.ozet, (v) => { const k = kayit(a, true); k.ozet = String(v || '').trim(); k.g = Date.now(); yaz(); ciz(); }); m.appendChild(oz);
      const rs = el('div', 'alim-pf-rz'); rs.appendChild(el('span', 'alim-rzc', rz.bio ? '📖 Öz geçmiş var' : '📖 Öz geçmiş yok')); rs.appendChild(el('span', 'alim-rzc', '📝 ' + rz.not + ' not')); m.appendChild(rs);
      ust.appendChild(m); g.appendChild(ust);
      const eylem = el('div', 'alim-pf-eylem');
      const e1 = el('button', 'kv-btn kv-btn-vurgu', rz.bio ? '✎ Öz geçmişi aç / düzenle' : '✍️ Öz geçmişi yaz'); e1.onclick = () => bioDuzenle(a, ciz); eylem.appendChild(e1);
      const e2 = el('button', 'kv-btn', '📄 Dosyadan yükle (.txt / .md)');
      e2.onclick = () => dosyadanOku((t, f) => { t = t.replace(/^\uFEFF/, '').trim(); if (!t) { toast('Dosya boş'); return; } const yap = () => { bioYaz(a, t); toast('“' + f + '” öz geçmiş olarak yüklendi'); ciz(); };
        if (rz.bio) NotSayfa.onay('Mevcut öz geçmişin üzerine yazılsın mı?', yap, 'Üzerine yaz'); else yap(); });
      eylem.appendChild(e2);
      if (ayar.tefsirGit) { const e3 = el('button', 'kv-btn', '📚 Tefsirini aç'); e3.onclick = () => { S.kapat(); ayar.tefsirGit(); }; eylem.appendChild(e3); }
      g.appendChild(eylem);
      if (rz.bio) { g.appendChild(el('div', 'kv-bolum', '📖 Öz geçmiş')); const k = el('div', 'alim-pf-bio', (r.bio || '').replace(/[#>*]+\s?/g, '').slice(0, 900) + ((r.bio || '').length > 900 ? '…' : '')); k.onclick = () => bioDuzenle(a, ciz); g.appendChild(k); }
      const nb = el('div', 'kv-bolum', '📝 Notlarım (' + rz.not + ')'); g.appendChild(nb);
      const nt = el('button', 'kv-btn', '＋ Not ekle'); nt.onclick = () => notDuzenle(a, null, ciz); g.appendChild(nt);
      canliNot(r).sort((x, y) => (y.ts || 0) - (x.ts || 0)).forEach((n) => {
        const k = el('button', 'alim-not'); k.appendChild(el('b', null, n.b || (n.m || '').split('\n')[0].slice(0, 50) || 'Not')); k.appendChild(el('span', null, (n.m || '').replace(/[#>*]+\s?/g, '').slice(0, 140)));
        k.appendChild(el('small', null, new Date(n.ts || Date.now()).toLocaleDateString('tr-TR'))); k.onclick = () => notDuzenle(a, n, ciz); g.appendChild(k);
      });
    };
    ciz(); return S;
  }

  // ── Toplu öz geçmiş yükleme: "# Âlim adı" başlıklı tek .txt/.md ──
  function topluYukle(adlar) {
    dosyadanOku((t) => {
      t = t.replace(/^\uFEFF/, ''); const bloklar = []; let cur = null;
      t.split(/\r?\n/).forEach((s) => { const m = /^#{1,2}\s+(.+?)\s*$/.exec(s); if (m) { cur = { ad: m[1], satir: [] }; bloklar.push(cur); } else if (cur) cur.satir.push(s); });
      if (!bloklar.length) { toast('Dosyada “# Âlim adı” başlığı bulunamadı'); return; }
      const harita = new Map(); adlar.forEach((x) => { harita.set(fold(x), x); harita.set(fold(ad(x)), x); });
      const tamam = [], yok = [];
      bloklar.forEach((b) => { const hedef = harita.get(fold(b.ad)); const metin = b.satir.join('\n').trim(); if (hedef && metin) tamam.push([hedef, metin]); else yok.push(b.ad); });
      const msg = tamam.length + ' âlim eşleşti' + (yok.length ? '; eşleşmeyen: ' + yok.slice(0, 6).join(', ') + (yok.length > 6 ? ' …' : '') : '') + '. Eşleşenlerin öz geçmişi yazılsın mı? (mevcut öz geçmişin üzerine yazılır)';
      if (!tamam.length) { NotSayfa.onay(msg, () => {}, 'Tamam'); return; }
      NotSayfa.onay(msg, () => { tamam.forEach(([a, m]) => bioYaz(a, m)); toast(tamam.length + ' öz geçmiş yüklendi'); }, 'Yaz');
    });
  }

  // ── Seçici (alt sayfa): arama + avatarlı kartlar + ℹ ──
  // o: { baslik, liste:[{alim, sayi}], secili:[...], coklu, max, sayiAd, onTamam(list), tefsirGit(alim) }
  function secici(o) {
    const S = KA().sayfa(o.baslik || '👥 Âlimler', true); const g = S.govde; let sec = new Set(o.secili || []);
    const ara = el('input', 'kb-input'); ara.placeholder = 'Âlim ara…'; g.appendChild(ara);
    const ust = el('div', 'kv-form-satir');
    if (o.coklu && !o.max) { const h = el('button', 'kv-mini', 'Tümünü seç'); h.onclick = () => { sec = new Set(o.liste.map((x) => x.alim)); ciz(); }; ust.appendChild(h); }
    if (o.coklu) { const t = el('button', 'kv-mini', 'Seçimi temizle'); t.onclick = () => { sec = new Set(); ciz(); }; ust.appendChild(t); }
    const tb = el('button', 'kv-mini', '📥 Toplu öz geçmiş yükle'); tb.onclick = () => topluYukle(o.liste.map((x) => x.alim)); ust.appendChild(tb); g.appendChild(ust);
    if (o.max) g.appendChild(el('div', 'kut-yardim', 'En çok ' + o.max + ' âlim seçilebilir.'));
    const kap = el('div'); g.appendChild(kap); const alt = el('div', 'alim-alt'); S.ov.querySelector('.kb-panel').appendChild(alt);
    let bosAcik = false;
    const kart = (x) => {
      const w = el('div', 'alim-sat'); const b = el('button', 'alim-sat-ana' + (sec.has(x.alim) ? ' sec' : '')); b.appendChild(avatar(x.alim, 38));
      const m = el('span', 'alim-sat-met'); m.appendChild(el('span', 'alim-ad', ad(x.alim)));
      const rz = rozet(x.alim); const alt2 = []; if (x.sayi !== undefined) alt2.push(x.sayi + ' ' + (o.sayiAd || 'âyette')); if (rz.bio) alt2.push('ℹ️ öz geçmiş'); if (rz.not) alt2.push('📝 ' + rz.not);
      if (alt2.length) m.appendChild(el('span', 'alim-rz', alt2.join(' · '))); b.appendChild(m); b.appendChild(el('span', 'alim-tik', sec.has(x.alim) ? '✓' : ''));
      b.onclick = () => { if (o.coklu) { if (sec.has(x.alim)) sec.delete(x.alim); else { sec.add(x.alim); if (o.max && sec.size > o.max) sec.delete([...sec][0]); } ciz(); } else { o.onTamam([x.alim]); S.kapat(); } };
      const i = el('button', 'alim-sat-i', '👤'); i.title = 'Öz geçmiş ve notlar'; i.onclick = () => ac(x.alim, o.tefsirGit ? { tefsirGit: () => o.tefsirGit(x.alim) } : {}); 
      w.appendChild(b); w.appendChild(i); return w;
    };
    function ciz() {
      kap.innerHTML = ''; const q = fold(ara.value); const l = o.liste.filter((x) => !q || fold(ad(x.alim)).includes(q));
      const dolu = l.filter((x) => x.sayi === undefined || x.sayi > 0), bos = l.filter((x) => x.sayi === 0);
      dolu.forEach((x) => kap.appendChild(kart(x)));
      if (bos.length) { const h = el('button', 'alim-bos-bas', (bosAcik || q ? '▾ ' : '▸ ') + 'Bu âyetlerde metni olmayanlar (' + bos.length + ')'); h.onclick = () => { bosAcik = !bosAcik; ciz(); }; kap.appendChild(h); if (bosAcik || q) bos.forEach((x) => kap.appendChild(kart(x))); }
      if (!l.length) kap.appendChild(el('div', 'kut-yardim', 'Eşleşen âlim yok.'));
      alt.innerHTML = ''; if (o.coklu) { const u = el('button', 'kv-btn kv-btn-vurgu', 'Uygula · ' + (sec.size ? sec.size + ' seçili' : 'hepsi')); u.onclick = () => { o.onTamam([...sec]); S.kapat(); }; alt.appendChild(u); }
    }
    ara.oninput = ciz; ciz(); return S;
  }

  setTimeout(() => senkron(true), 5000);
  window.AlimProfil = { ad, avatar, rozet, ac, secici, topluYukle, senkron: () => senkron(false), kayit: () => D };
})();
