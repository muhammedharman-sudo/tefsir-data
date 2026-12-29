/* 10-kavram-kutuphanesi.js — Kavram makaleleri kütüphanesi
   Kalkan / Kavramlar / Kur'ân Ansiklopedisi: index.json + madde başına txt (tembel yükleme, IndexedDB önbellek) */
(function () {
  'use strict';
  function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined && text !== null) e.textContent = text; return e; }
  const KA = () => window.KutAra;
  const ALF = 'A B C Ç D E F G Ğ H I İ J K L M N O Ö P R S Ş T U Ü V Y Z #'.split(' ');
  const KAYNAK_KISA = { kalkan: 'Kalkan', kavramlar: 'Kavramlar', ansiklopedi: 'Ansiklopedi', yeni: 'Yeni eklenenler' };
  const LIMIT = 150;
  let INDEX = null, yukleniyor = null;
  const durum = { q: '', harf: '', kaynak: '' };

  function taban() {
    try { return _notlarGithubTabanUrlGetir() + 'data/kavram/'; } catch (e) { return ''; }
  }
  const tr = (s) => (s || '').toLocaleLowerCase('tr');
  const fold = (s) => tr(s).replace(/[âäà]/g, 'a').replace(/[îïì]/g, 'i').replace(/[ûüù]/g, 'u').replace(/[ôöò]/g, 'o').replace(/ç/g, 'c').replace(/ş/g, 's').replace(/ğ/g, 'g').replace(/ı/g, 'i').replace(/[’'`ʿʾ]/g, '');

  // ── IndexedDB önbellek ──
  let dbP = null;
  function db() {
    if (dbP) return dbP;
    dbP = new Promise((res) => {
      try {
        const r = indexedDB.open('kavram_kutuphane_v1', 1);
        r.onupgradeneeded = () => r.result.createObjectStore('m');
        r.onsuccess = () => res(r.result); r.onerror = () => res(null);
      } catch (e) { res(null); }
    });
    return dbP;
  }
  async function dbGet(k) { const d = await db(); if (!d) return null; return new Promise((res) => { try { const q = d.transaction('m').objectStore('m').get(k); q.onsuccess = () => res(q.result || null); q.onerror = () => res(null); } catch (e) { res(null); } }); }
  async function dbSet(k, v) { const d = await db(); if (!d) return; return new Promise((res) => { try { const t = d.transaction('m', 'readwrite'); t.objectStore('m').put(v, k); t.oncomplete = () => res(); t.onerror = () => res(); } catch (e) { res(); } }); }

  async function getir(dosya, json) {
    const r = await fetch(taban() + dosya, { cache: 'no-cache' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return json ? r.json() : r.text();
  }
  // ── GitHub'a sonradan yüklenen yeni .txt dosyalarını otomatik listeye ekle ──
  // data/kavram/yeni/ (ve kalkan/, kavramlar/) klasörlerindeki, index.json'da olmayan her .txt bir madde olur.
  async function yeniDosyalariEkle(d) {
    let repo = ''; try { repo = localStorage.getItem('github_repo') || ''; } catch (e) {}
    if (!repo) repo = 'muhammedharman-sudo/tefsir-data';
    const bilinen = new Set(d.maddeler.map((m) => m.f).filter(Boolean));
    let tok = ''; try { tok = localStorage.getItem('github_pat') || ''; } catch (e) {}
    let bulunan = null;
    try {
      bulunan = [];
      for (const kl of ['yeni', 'kalkan', 'kavramlar']) {
        const r = await fetch('https://api.github.com/repos/' + repo + '/contents/data/kavram/' + kl, { headers: tok ? { Authorization: 'token ' + tok } : {}, cache: 'no-cache' });
        if (r.status === 404) continue;
        if (!r.ok) throw new Error('API ' + r.status);
        (await r.json()).forEach((x) => { if (x.type === 'file' && /\.txt$/i.test(x.name)) bulunan.push({ kl, ad: x.name, boyut: x.size || 0 }); });
      }
      await dbSet('yeniListe', bulunan);
    } catch (e) { bulunan = await dbGet('yeniListe') || []; }
    if (!d.kaynaklar.some((k) => k.id === 'yeni')) d.kaynaklar = d.kaynaklar.concat([{ id: 'yeni', ad: 'Yeni eklenenler' }]);
    let eklenen = 0;
    bulunan.forEach((x) => {
      const f = x.kl + '/' + x.ad; if (bilinen.has(f)) return;
      const baslik = decodeURIComponent(x.ad).replace(/\.txt$/i, '').replace(/[_]+/g, ' ').trim();
      const h = fold(baslik.replace(/^[^A-Za-zÇĞİÖŞÜÂÎÛçğıöşüâîû]+/, '')).charAt(0).toLocaleUpperCase('tr') || '#';
      d.maddeler.push({ i: 'y-' + f, k: x.kl === 'yeni' ? 'yeni' : x.kl, b: baslik, h, n: x.boyut, f }); eklenen++;
    });
    if (!eklenen) d.kaynaklar = d.kaynaklar.filter((k) => k.id !== 'yeni');
  }
  function indexYukle() {
    if (INDEX) return Promise.resolve(INDEX);
    if (yukleniyor) return yukleniyor;
    yukleniyor = (async () => {
      let d = null;
      try { d = await getir('index.json', true); await dbSet('index', d); }
      catch (e) { d = await dbGet('index'); if (!d) throw e; }
      try { await yeniDosyalariEkle(d); } catch (e) {}
      try { await duzeltmeListeYukle(); } catch (e) {}
      d.maddeler.forEach((m) => { m._f = fold(m.b); });
      INDEX = d; return d;
    })();
    yukleniyor.catch(() => { yukleniyor = null; });
    return yukleniyor;
  }
  const bellek = {};
  async function paketYukle(yol) {
    if (bellek[yol]) return bellek[yol];
    let p = await dbGet('p:' + yol);
    if (!p) { p = await getir(yol, true); await dbSet('p:' + yol, p); }
    bellek[yol] = p; return p;
  }
  // Ansiklopedi gibi paketli maddeler paket içinde değiştirilmez; düzeltilmiş sürümü data/kavram/duzeltme/<id>.txt olarak durur.
  let DUZ = new Set();
  async function duzeltmeListeYukle() {
    try { const x = await dbGet('duzListe'); if (Array.isArray(x)) DUZ = new Set(x); } catch (e) {}
    let repo = ''; try { repo = localStorage.getItem('github_repo') || ''; } catch (e) {}
    if (!repo) repo = 'muhammedharman-sudo/tefsir-data';
    let tok = ''; try { tok = localStorage.getItem('github_pat') || ''; } catch (e) {}
    try {
      const r = await fetch('https://api.github.com/repos/' + repo + '/contents/data/kavram/duzeltme', { headers: tok ? { Authorization: 'token ' + tok } : {}, cache: 'no-cache' });
      if (r.status === 404) { return; }
      if (!r.ok) throw new Error('API ' + r.status);
      const l = (await r.json()).filter((x) => x.type === 'file' && /\.txt$/i.test(x.name)).map((x) => decodeURIComponent(x.name).replace(/\.txt$/i, ''));
      l.forEach((i) => DUZ.add(i));
      await dbSet('duzListe', Array.from(DUZ));
    } catch (e) {}
  }
  async function metinYukle(m) {
    if (m.p) {
      const yerel = await dbGet('d:' + m.i); if (yerel) return yerel;
      if (DUZ.has(m.i)) { try { const dt = await getir('duzeltme/' + m.i + '.txt', false); await dbSet('d:' + m.i, dt); return dt; } catch (e) {} } const pk = await paketYukle(m.p); if (pk[m.i] == null) throw new Error('paket'); return pk[m.i]; }
    let t = await dbGet('t:' + m.f);
    if (t) return t;
    t = await getir(m.f, false);
    await dbSet('t:' + m.f, t); return t;
  }

  function boyut(n) { return n >= 1000 ? Math.round(n / 1000) + ' bin harf' : n + ' harf'; }
  function ayetEtiket(m) {
    if (!m.s) return '';
    let sure = ''; try { const x = SURELER[m.s - 1]; sure = Array.isArray(x) ? x[0] : (x && x.ad) || ''; } catch (e) {}
    return (sure || ('Sûre ' + m.s)) + (m.a ? ' ' + m.a + (m.z && m.z !== m.a ? '-' + m.z : '') : '');
  }


  // ── Metin düzeni: satır kırıklarını birleştir, içindekileri tıklanabilir yap ──
  const sayiSonu = /[\s:.)]\d{1,4}\s*$/;
  const bosHarf = (x) => fold(x).replace(/[^a-z0-9]/g, '');
  function bloklar(t) {
    return t.replace(/\r/g, '').split(/\n[ \t]*\n/).map((b) => b.split('\n').map((x) => x.trim()).filter(Boolean));
  }
  // Dipnotlar: Ansiklopedi → "@@DIPNOTLAR@@" bölümü ([n] metin); Kalkan/Kavramlar → sondaki "n. metin" listesi
  function dipnotAyir(t) {
    const notlar = {}; let tip = '';
    const i = t.indexOf('@@DIPNOTLAR@@');
    if (i >= 0) {
      tip = '[]';
      t.slice(i + 13).split(/\n\s*\n/).forEach((b) => { const q = b.trim().match(/^\[(\d+)\]\s+([\s\S]*)$/); if (q) notlar[q[1]] = q[2].replace(/\s*\n\s*/g, ' ').trim(); });
      return { govde: t.slice(0, i).trimEnd(), notlar, tip };
    }
    // sondaki "1. … 2. …" listesi: son "1. " başlayan bloğu bul
    const blok = t.replace(/\r/g, '').split(/\n[ \t]*\n/);
    let bas = -1;
    for (let k = blok.length - 1; k >= 0; k--) {
      if (/^\s*1\.\s/.test(blok[k]) && /^\s*2\.\s/.test(blok[k + 1] || '')) { bas = k; break; }
    }
    if (bas >= 0 && blok.length - bas >= 2) {
      let son = null;
      for (let k = bas; k < blok.length; k++) {
        const q = blok[k].trim().match(/^(\d{1,3})\.\s+([\s\S]*)$/);
        if (q && (!son || (+q[1] > +son && +q[1] <= +son + 3))) { notlar[q[1]] = q[2].replace(/\s*\n\s*/g, ' ').trim(); son = q[1]; }
        else if (son && !/^\d{1,4}$/.test(blok[k].trim())) notlar[son] += ' ' + blok[k].replace(/\s*\n\s*/g, ' ').trim();
      }
      if (Object.keys(notlar).length >= 2) return { govde: blok.slice(0, bas).join('\n\n').trimEnd(), notlar, tip: '()' };
    }
    return { govde: t, notlar: {}, tip: '' };
  }
  const secKip = () => { try { return localStorage.getItem('kk_sec_kip') || 'ac'; } catch (e) { return 'ac'; } };
  function metinCiz(kutu, t0, baslik, kaydir) {
    const DN = dipnotAyir(t0); const t = DN.govde; const notlar = DN.notlar;
    const markRe = DN.tip === '[]' ? /\[(\d{1,4})\]/g : DN.tip === '()' ? /\((\d{1,3})\)/g : null;
    const paraEl = (cls, metin) => {
      const p = el('p', cls);
      if (!markRe) { p.textContent = metin; return p; }
      let son = 0, m, kutuAc = null; markRe.lastIndex = 0;
      while ((m = markRe.exec(metin))) {
        if (!notlar[m[1]]) continue;
        p.appendChild(document.createTextNode(metin.slice(son, m.index)));
        const n = m[1]; const b = el('button', 'kk-dn', n); b.title = 'Dipnot ' + n;
        b.onclick = () => {
          if (kutuAc && kutuAc.isConnected) { kutuAc.remove(); kutuAc = null; return; }
          kutuAc = el('div', 'kk-dn-kutu'); kutuAc.appendChild(el('b', null, n + '. ')); kutuAc.appendChild(document.createTextNode(notlar[n]));
          p.after(kutuAc);
        };
        p.appendChild(b); son = m.index + m[0].length;
      }
      p.appendChild(document.createTextNode(metin.slice(son)));
      return p;
    };
    const HRE = /^#([1-5]) +(\S.*)$/;   // elle konan başlık: satır başında "#1 ", "#2 " … (okuyucuda görünmez)
    const B = bloklar(t).filter((l) => l.length).map((l, r) => {
      let s = l.join(' ').replace(/\s+/g, ' ').trim(); let h = 0;
      const q = l.length === 1 && HRE.exec(s);
      if (q) { h = +q[1]; s = q[2]; l = [s]; }
      return { l, s, r, h };
    });
    const tb = bosHarf(baslik);
    if (B.some((x) => x.h)) return hashCiz(kutu, B, tb, paraEl, notlar, kaydir);
    // 1) içindekiler adayı: baştaki kısa bloklar
    let n = 0; while (n < B.length && B[n].s.length < 170) n++;
    const on = B.slice(0, n), govde = B.slice(n);
    const govAnahtar = govde.map((x) => bosHarf(x.s));
    // ön bloklardan, gövdede başlık olarak geçenleri bul
    const eslesen = []; // {metin, gi}
    const eslesmis = new Set(); const kullan = new Set(); let konum = 0;
    on.forEach((x, i) => {
      const ham = x.s.replace(sayiSonu, '').replace(/[.:\s]+$/, '');
      const k = bosHarf(ham); if (!k || k === tb) return;
      const uy = (j) => { const g = govAnahtar[j]; if (kullan.has(j)) return false; if (g === k) return true; return govde[j].s.length < 120 && k.length >= 8 && g.length >= 8 && (k.startsWith(g) || g.startsWith(k)); };
      let bul = -1;
      for (let j = konum; j < govde.length && bul < 0; j++) if (uy(j)) bul = j;
      if (bul < 0) for (let j = 0; j < konum && bul < 0; j++) if (uy(j)) bul = j;
      if (bul >= 0) { eslesen.push({ metin: ham, gi: bul }); eslesmis.add(i); kullan.add(bul); if (bul >= konum) konum = bul + 1; }
    });
    const icindeVar = eslesen.length >= 3;
    const bas = new Map(); // gövde index -> heading id
    if (icindeVar) eslesen.forEach((e, i) => bas.set(e.gi, 'kk-h' + i));
    const frag = document.createDocumentFragment(); let cur = frag;
    const baslikMi = (x) => x.length < 90 && !/[.!?;,”"’)»]$/.test(x) && !/^[•\-–(\d\[]/.test(x) && /[A-Za-zÇĞİÖŞÜçğıöşüÂâÎîÛû]{3}/.test(x);
    const ekle = (x) => {
      const bul = x.l.length > 1 && x.l.every((q) => /^[•\-–]\s+/.test(q));
      const koy = (n) => { n.dataset.r = x.r; cur.appendChild(n); };
      if (bul) { x.l.forEach((q) => koy(el('div', 'kk-madde', q.replace(/^[•\-–]\s+/, '')))); return; }
      if (/^[•\-–]\s+/.test(x.s)) { koy(el('div', 'kk-madde', x.s.replace(/^[•\-–]\s+/, ''))); return; }
      koy(paraEl('kk-p', x.s));
    };
    let tocEl = null;
    if (icindeVar) {
      // eşleşmeyen ön bloklar (alt başlık/giriş) önce gelir; sonra içindekiler
      on.forEach((x, i) => { if (!eslesmis.has(i) && bosHarf(x.s.replace(sayiSonu, '')) !== tb) { const ne = el(baslikMi(x.s) ? 'div' : 'p', baslikMi(x.s) ? 'kk-alt-baslik' : 'kk-p', x.s); ne.dataset.r = x.r; frag.appendChild(ne); } });
      const d = el('details', 'kk-toc'); d.open = true; d.appendChild(el('summary', null, '📑 İçindekiler (' + eslesen.length + ')'));
      const hepsi = el('button', 'kk-toc-b', '⇅ Tüm başlıkları aç / kapat'); hepsi.style.fontWeight = '600';
      hepsi.onclick = () => { const l = Array.from(kutu.querySelectorAll('details.kk-sec')); const ac = l.some((x) => !x.open); l.forEach((x) => { x.open = ac; }); try { localStorage.setItem('kk_sec_kip', ac ? 'ac' : 'kapat'); } catch (e) {} };
      d.appendChild(hepsi);
      eslesen.forEach((e, i) => { const b = el('button', 'kk-toc-b', e.metin); b.onclick = () => { const h = kutu.querySelector('#kk-h' + i); if (h) { if (h.tagName === 'DETAILS') h.open = true; h.scrollIntoView({ behavior: 'smooth', block: 'start' }); } }; d.appendChild(tocSatir(b, kutu, () => kutu.querySelector('#kk-h' + i + ' > summary'))); });
      tocEl = d; frag.appendChild(d);
    } else { on.forEach(ekle); }
    govde.forEach((x, j) => {
      if (j < 3 && bosHarf(x.s) === tb) return;
      if (bas.has(j)) {
        const det = el('details', 'kk-sec'); det.id = bas.get(j); det.open = secKip() !== 'kapat';
        const sm = el('summary', 'kk-sec-b'); sm.dataset.r = x.r; sm.appendChild(el('span', 'kk-sec-ok', det.open ? '▾ ' : '▸ ')); sm.appendChild(document.createTextNode(x.s));
        det.addEventListener('toggle', () => { sm.firstChild.textContent = det.open ? '▾ ' : '▸ '; });
        if (tocEl) { const u = el('button', 'kk-yukari', '↑'); u.title = 'İçindekiler'; u.onclick = (e) => { e.preventDefault(); e.stopPropagation(); tocEl.scrollIntoView({ behavior: 'smooth', block: 'start' }); }; sm.appendChild(u); }
        det.appendChild(sm); frag.appendChild(det); cur = det; return;
      }
      if (baslikMi(x.s) && x.l.length <= 2) { const ab = el('div', 'kk-alt-baslik', x.s); ab.dataset.r = x.r; cur.appendChild(ab); return; }
      ekle(x);
    });
    const nk = Object.keys(notlar).sort((a, b) => a - b);
    if (nk.length) {
      const d = el('details', 'kk-dnlist'); d.appendChild(el('summary', null, '📌 Dipnotlar (' + nk.length + ')'));
      nk.forEach((n) => { const r = el('div', 'kk-dn-satir'); r.appendChild(el('b', null, n + '. ')); r.appendChild(document.createTextNode(notlar[n])); d.appendChild(r); });
      frag.appendChild(d);
    }
    kutu.appendChild(frag);
    return { hash: false, baslikRanklari: Array.from(bas.keys()).map((j) => govde[j].r) };
  }

  // İçindekiler satırı: başlık düğmesi + 📝 not (başlığa bağlı özet notu)
  // Başlığın altındaki konu metni: önce kendi paragrafları; yoksa alt başlıklarıyla birlikte (en çok ~6000 karakter)
  function bolumGovde(sm) {
    const det = sm && sm.parentElement; if (!det || det.tagName !== 'DETAILS') return [];
    const al = (kap, derin) => { const o = []; Array.from(kap.children).forEach((c) => {
      if (c.tagName === 'SUMMARY') return;
      if (c.tagName === 'DETAILS') { if (derin) { const s2 = c.querySelector(':scope > summary'); if (s2) o.push('**' + s2.textContent.replace(/[▾▸↑]/g, '').trim() + '**'); o.push(...al(c, true)); } return; }
      const t = (c.textContent || '').replace(/\s+/g, ' ').trim(); if (!t) return; o.push(c.classList.contains('kk-madde') ? '• ' + t : t); }); return o; };
    let o = al(det, false); if (!o.length) o = al(det, true);
    const out = []; let n = 0; for (const t of o) { if (n + t.length > 6000) { out.push('…(devamı makalede)'); break; } out.push(t); n += t.length; }
    return out;
  }
  function tocSatir(b, kutu, hedef) {
    if (!window.Vurgu || !window.Vurgu.baslikNotu) return b;
    const w = el('div', 'kk-toc-sat'); const n = el('button', 'kk-toc-not');
    const yaz = () => { const h = hedef(); const v = h && window.Vurgu.baslikNotuVar(kutu, h); n.textContent = v ? '📝' : '＋📝'; n.classList.toggle('var', !!v); n.title = v ? 'Başlık notunu aç' : 'Bu başlığa not ekle'; };
    n.onclick = (e) => { e.stopPropagation(); const h = hedef(); if (h) window.Vurgu.baslikNotu(kutu, h, yaz, () => bolumGovde(h)); };
    w.appendChild(b); w.appendChild(n); setTimeout(yaz, 0); return w;
  }

  // Elle işaretli (#n) başlıklı makale: iç içe açılır bölümler + girintili içindekiler
  function hashCiz(kutu, B, tb, paraEl, notlar, kaydir) {
    const ilkH = B.find((x) => x.h);
    const anahtar = new Set(B.filter((x) => x.h).map((x) => bosHarf(x.s)));
    const gizle = new Set();   // eski içindekiler: ilk başlıktan önceki, başlık metniyle aynı olan kısa bloklar
    B.forEach((x) => {
      if (x.h || x.r >= ilkH.r || x.s.length >= 170) return;
      const k = bosHarf(x.s.replace(sayiSonu, '').replace(/[.:\s]+$/, ''));
      if (k && anahtar.has(k)) gizle.add(x.r);
    });
    const frag = document.createDocumentFragment();
    const basliklar = [];
    B.forEach((x) => { if (x.h) basliklar.push(x); });
    let tocEl = null;
    if (basliklar.length >= 2) {
      const d = el('details', 'kk-toc'); d.open = true; d.appendChild(el('summary', null, '📑 İçindekiler (' + basliklar.length + ')'));
      const hepsi = el('button', 'kk-toc-b', '⇅ Tüm başlıkları aç / kapat'); hepsi.style.fontWeight = '600';
      hepsi.onclick = () => { const l = Array.from(kutu.querySelectorAll('details.kk-sec')); const ac = l.some((q) => !q.open); l.forEach((q) => { q.open = ac; }); try { localStorage.setItem('kk_sec_kip', ac ? 'ac' : 'kapat'); } catch (e) {} };
      d.appendChild(hepsi);
      basliklar.forEach((h, i) => {
        const b = el('button', 'kk-toc-b', h.s); b.style.paddingLeft = (4 + (h.h - 1) * 16) + 'px';
        b.onclick = () => { const q = kutu.querySelector('#kk-h' + i); if (q) { let u = q; while (u && u !== kutu) { if (u.tagName === 'DETAILS') u.open = true; u = u.parentElement; } q.scrollIntoView({ behavior: 'smooth', block: 'start' }); } };
        d.appendChild(tocSatir(b, kutu, () => kutu.querySelector('#kk-h' + i + ' > summary')));
      });
      tocEl = d;
    }
    let tocKondu = false;
    const yigin = []; let cur = frag; let hi = 0;
    const koy = (x, n) => { n.dataset.r = x.r; cur.appendChild(n); };
    B.forEach((x) => {
      if (gizle.has(x.r)) return;
      if (!x.h && x.r < 3 && bosHarf(x.s) === tb) return;
      if (tocEl && !tocKondu && (x.h || x.r >= ilkH.r)) { frag.appendChild(tocEl); tocKondu = true; }
      if (x.h) {
        while (yigin.length && yigin[yigin.length - 1].lv >= x.h) yigin.pop();
        const ata = yigin.length ? yigin[yigin.length - 1].det : frag;
        const det = el('details', 'kk-sec kk-sec-l' + x.h); det.id = 'kk-h' + hi++; det.open = secKip() !== 'kapat';
        const sm = el('summary', 'kk-sec-b'); sm.dataset.r = x.r;
        sm.appendChild(el('span', 'kk-sec-ok', det.open ? '▾ ' : '▸ ')); sm.appendChild(document.createTextNode(x.s));
        if (x.h > 1) sm.style.fontSize = Math.max(14, 17 - (x.h - 1)) + 'px';
        det.addEventListener('toggle', () => { sm.firstChild.textContent = det.open ? '▾ ' : '▸ '; });
        if (tocEl) { const u = el('button', 'kk-yukari', '↑'); u.title = 'İçindekiler'; u.onclick = (e) => { e.preventDefault(); e.stopPropagation(); tocEl.scrollIntoView({ behavior: 'smooth', block: 'start' }); }; sm.appendChild(u); }
        det.appendChild(sm); ata.appendChild(det); yigin.push({ lv: x.h, det }); cur = det; return;
      }
      const bul = x.l.length > 1 && x.l.every((q) => /^[•\-–]\s+/.test(q));
      if (bul) { x.l.forEach((q) => koy(x, el('div', 'kk-madde', q.replace(/^[•\-–]\s+/, '')))); return; }
      if (/^[•\-–]\s+/.test(x.s)) { koy(x, el('div', 'kk-madde', x.s.replace(/^[•\-–]\s+/, ''))); return; }
      koy(x, paraEl('kk-p', x.s));
    });
    if (tocEl && !tocKondu) frag.appendChild(tocEl);
    const nk = Object.keys(notlar).sort((a, b) => a - b);
    if (nk.length) {
      const d = el('details', 'kk-dnlist'); d.appendChild(el('summary', null, '📌 Dipnotlar (' + nk.length + ')'));
      nk.forEach((n) => { const r = el('div', 'kk-dn-satir'); r.appendChild(el('b', null, n + '. ')); r.appendChild(document.createTextNode(notlar[n])); d.appendChild(r); });
      frag.appendChild(d);
    }
    kutu.appendChild(frag);
    return { hash: true, baslikRanklari: [] };
  }

  // ── Okuyucu ──

  // ── Makale notları (tam sayfa; veri Not Defteri'nde, kaynak = 'kavram:<id>') ──
  const NURL = (m) => 'kavram:' + m.i;
  const ND = () => window.NotDefteri;
  const kisalt = (t, n) => (t.length > n ? t.slice(0, n).trimEnd() + '…' : t);
  function makaleNotlari(m) { return ND() ? ND().kavramNotlari().filter((n) => (n.kaynaklar || []).some((k) => k.url === NURL(m))).sort((a, b) => b.ts - a.ts) : []; }
  function tumKavramNotlari() { return ND() ? ND().kavramNotlari().sort((a, b) => b.ts - a.ts) : []; }
  const makaleSay = (m) => makaleNotlari(m).length + (window.Vurgu ? window.Vurgu.notlar('K|').filter((v) => v.key === 'K|' + m.i).length : 0);
  function kartVeri(n) {
    const k = (n.kaynaklar || []).find((x) => String(x.url || '').startsWith('kavram:'));
    const a = (n.ayet || [])[0];
    return { id: n.id, rozet: '🧩 ' + (k ? k.ad : 'Kavram'), baslik: n.baslik || kisalt(String(n.govde || '').trim(), 60), ozet: String(n.govde || '').replace(/[#>*\-{}\[\]]+/g, ' ').replace(/\s+/g, ' ').trim(), alt: new Date(n.ts).toLocaleDateString('tr-TR'), renk: '', etiketler: n.etiket || [], ayet: a ? ND().ayetYaz([a]) : '' };
  }
  let sayacGuncelle = null;
  function notEditoru(m, n, ilkMetin) {
    if (!window.NotSayfa || !ND()) { alert('Not modülü yüklenmedi.'); return; }
    const yeni = !n;
    const oner = m.s ? [{ sure: m.s, bas: m.a || 1, bit: m.z || m.a || 1 }] : [];
    window.NotSayfa.ac({
      baslik: yeni ? '📝 Yeni not' : '📝 Not', rozet: '🧩 ' + m.b,
      adAlani: true, ad: n && n.baslik && n.baslik !== m.b ? n.baslik : '', kirli: !n && !!ilkMetin,
      metin: n ? n.govde : (ilkMetin || ''), yeni,
      etiket: n ? (n.etiket || []).map((t) => '#' + t).join(' ') : '', ayet: n ? ND().ayetYaz(n.ayet) : (m.s && m.a ? ND().ayetYaz(oner) : ''),
      gitAd: 'Makaleyi aç',
      onKaydet: (v) => {
        const et = Array.from(new Set(String(v.etiket || '').split(/[\s,;]+/).map((t) => t.replace(/^#+/, '').toLocaleLowerCase('tr')).filter(Boolean)));
        const ay = ND().ayetCoz(v.ayet);
        if (!v.metin && !et.length && !ay.length) return false;
        if (n) ND().guncelle(n.id, { baslik: v.ad || m.b, govde: v.metin, etiket: et, ayet: ay });
        else ND().yeni({ baslik: v.ad || m.b, govde: v.metin, etiket: et, ayet: ay, tur: 'not', kaynaklar: [{ ad: m.b + ' (' + (KAYNAK_KISA[m.k] || m.k) + ')', metin: '', url: NURL(m) }] });
      },
      onSil: n ? () => ND().sil(n.id) : null,
      onGit: n ? () => { window.NotSayfa.kapatListeler(); oku(m); } : null,
      onKapat: () => { if (sayacGuncelle) sayacGuncelle(); },
    });
  }
  async function notListesi(m) { // m verilirse o makalenin, verilmezse tüm kavram notları
    if (!window.NotSayfa || !ND()) { alert('Not modülü yüklenmedi.'); return; }
    let idx = null; try { idx = await indexYukle(); } catch (e) {}
    const bul = (n) => { const k = (n.kaynaklar || []).find((x) => String(x.url || '').startsWith('kavram:')); return k && idx ? idx.maddeler.find((x) => String(x.i) === k.url.slice(7)) : null; };
    window.NotSayfa.liste({
      baslik: m ? '📝 ' + kisalt(m.b, 28) + ' notları' : '📝 Kavram notlarım',
      bos: m ? 'Bu makalede henüz not yok. “＋ Yeni not” ile başlayın.' : 'Henüz kavram notu yok. Bir makaleyi açıp “＋ Not” ile not ekleyin.',
      getir: () => (m ? makaleNotlari(m) : tumKavramNotlari()).map(kartVeri),
      onAc: (id) => { const n = ND().kavramNotlari().find((x) => x.id === id); const mm = m || (n && bul(n)); if (n && mm) notEditoru(mm, n); else if (n) { window.NotSayfa.kapatListeler(); ND().duzenle(id); } },
      onYeni: m ? () => notEditoru(m, null) : null,
      onKapat: () => { if (sayacGuncelle) sayacGuncelle(); },
    });
  }


  // ── Notlarım merkezi için: makale bazında notlar (makale notları + seçili metne bağlı notlar) ──
  async function notGruplari() {
    let idx = null; try { idx = await indexYukle(); } catch (e) {}
    const h = new Map();
    const g = (id) => { if (!h.has(id)) { const m = idx ? idx.maddeler.find((x) => String(x.i) === String(id)) : null; h.set(id, { id, m, ad: m ? m.b : 'Makale ' + id, kaynak: m ? (KAYNAK_KISA[m.k] || m.k) : '', say: 0 }); } return h.get(id); };
    tumKavramNotlari().forEach((n) => { const k = (n.kaynaklar || []).find((x) => String(x.url || '').startsWith('kavram:')); if (k) g(k.url.slice(7)).say++; });
    if (window.Vurgu) window.Vurgu.notlar('K|').forEach((v) => { g(v.key.slice(2)).say++; });
    return Array.from(h.values()).sort((a, b) => a.ad.localeCompare(b.ad, 'tr'));
  }
  async function notGrubuAc(id) {
    if (!window.NotSayfa) return;
    let idx = null; try { idx = await indexYukle(); } catch (e) {}
    const m = idx ? idx.maddeler.find((x) => String(x.i) === String(id)) : null;
    const veriler = () => {
      const o = tumKavramNotlari().filter((n) => (n.kaynaklar || []).some((k) => k.url === 'kavram:' + id)).map(kartVeri);
      if (window.Vurgu) window.Vurgu.notlar('K|').filter((v) => v.key === 'K|' + id).forEach((v) => o.push({ id: 'v:' + v.g, rozet: '✂ Seçili metin', baslik: v.b || kisalt(v.q, 90), ozet: v.n.replace(/[#>*\-{}\[\]]+/g, ' ').replace(/\s+/g, ' ').trim(), alt: new Date(v.t).toLocaleDateString('tr-TR'), etiketler: [] }));
      return o;
    };
    window.NotSayfa.liste({
      baslik: '🧩 ' + kisalt(m ? m.b : 'Makale', 26), bos: 'Bu makalede not yok.',
      getir: veriler,
      onAc: (nid) => {
        if (String(nid).slice(0, 2) === 'v:') {
          const g = nid.slice(2); const v = window.Vurgu.notlar('K|').find((x) => x.key === 'K|' + id && x.g === g); if (!v) return;
          window.NotSayfa.ac({ baslik: '📝 Not', rozet: '🧩 ' + (m ? m.b : ''), adAlani: true, ad: v.b || '', metin: v.n, detay: false, gitAd: 'Makalede göster',
            onKaydet: (x) => { window.Vurgu.notYaz(v.key, v.g, x.metin, x.ad); }, onSil: () => window.Vurgu.notYaz(v.key, v.g, ''),
            onGit: m ? () => { window.NotSayfa.kapatListeler(); oku(m); } : null });
        } else { const n = ND().kavramNotlari().find((x) => x.id === nid); if (n && m) notEditoru(m, n); }
      },
      onYeni: m ? () => notEditoru(m, null) : null,
    });
  }

  async function oku(m) {
    const S = KA().sayfa(m.b, true);
    S.govde.innerHTML = '';
    const ust = el('div', 'kk-meta', (KAYNAK_KISA[m.k] || m.k) + (ayetEtiket(m) ? ' · ' + ayetEtiket(m) : '') + ' · ' + boyut(m.n));
    { const nb = el('button', 'kk-duzenle-b', '📝 Notlar (' + makaleSay(m) + ')'); nb.title = 'Bu makalenin notları'; sayacGuncelle = () => { nb.textContent = '📝 Notlar (' + makaleSay(m) + ')'; }; nb.onclick = () => notGrubuAc(m.i); ust.appendChild(nb);
      const yb = el('button', 'kk-duzenle-b', '＋ Not'); yb.title = 'Yeni not (metin seçiliyse alıntı olarak eklenir)'; yb.onclick = () => { let sel = ''; try { sel = String(window.getSelection()).trim(); } catch (e) {} notEditoru(m, null, sel ? '> ' + sel + '\n\n' : ''); }; ust.appendChild(yb); }
    S.govde.appendChild(ust);
    const kutu = el('div', 'kk-metin'); kutu.dataset.vk = m.i; kutu.dataset.vb = m.b; S.govde.appendChild(kutu);
    kutu.appendChild(el('div', 'kut-yardim', 'Yükleniyor…'));
    try {
      const t = await metinYukle(m);
      kutu.innerHTML = '';
      metinCiz(kutu, t, m.b, S.govde);
      if (window.KavramDuzenle) {
        const eb = el('button', 'kk-duzenle-b', '✏️ Düzenle'); eb.title = 'Metni düzelt, başlık ekle, sil';
        eb.onclick = () => window.KavramDuzenle.ac({ m, kutu, govde: S.govde, t, ciz: (yeni) => { kutu.innerHTML = ''; return metinCiz(kutu, yeni, m.b, S.govde); }, buton: eb });
        ust.appendChild(eb);
        window.KavramDuzenle.bekleyenKontrol && window.KavramDuzenle.bekleyenKontrol(m, eb);
      }
    } catch (e) {
      kutu.innerHTML = '';
      kutu.appendChild(el('div', 'kut-yardim', 'Makale yüklenemedi. İnternet bağlantısını ve GitHub’da data/kavram klasörünün yüklü olduğunu kontrol et.'));
    }
  }

  // ── Kaynak yazarı (Kalkan'da kaynak adından; diğerlerinde kullanıcı girer, yedeğe dahil) ──
  const YAZ_ANAHTAR = 'kk_yazar_v1';
  function yazHepsi() { try { return JSON.parse(localStorage.getItem(YAZ_ANAHTAR) || '{}') || {}; } catch (e) { return {}; } }
  function yazarKaynak(idx, id) {
    const o = String(yazHepsi()[id] || '').trim(); if (o) return o;
    const k = idx && idx.kaynaklar.find((x) => x.id === id);
    const mt = k && /^(.+?)\s+[—–-]\s+/.exec(k.ad || '');
    return mt ? mt[1].trim() : '';
  }
  function yazarlariDuzenle(idx, bitti) {
    ['kalkan', 'kavramlar', 'ansiklopedi'].forEach((id) => {
      const k = idx.kaynaklar.find((x) => x.id === id); if (!k) return;
      const v = window.prompt((KAYNAK_KISA[id] || k.ad) + ' — yazar adı (boş bırakırsan silinir):', yazarKaynak(idx, id));
      if (v === null) return;
      const h = yazHepsi(); const t = String(v).trim(); if (t) h[id] = t; else delete h[id];
      try { localStorage.setItem(YAZ_ANAHTAR, JSON.stringify(h)); } catch (e) {}
    });
    bitti();
  }

  // ── Liste ekranı ──
  async function ac() {
    const S = KA().sayfa('📚 Kavram makaleleri', true);
    const g = S.govde; g.innerHTML = '';
    const ara = el('input', 'kb-input'); ara.placeholder = '🔍 Başlıkta ara…'; ara.value = durum.q; g.appendChild(ara);
    const kay = el('div', 'kv-chip-satir'); g.appendChild(kay);
    const har = el('div', 'kv-chip-satir kk-harf'); g.appendChild(har);
    const say = el('div', 'kut-yardim'); g.appendChild(say);
    const liste = el('div', 'kk-liste kk-izgara'); g.appendChild(liste);
    liste.appendChild(el('div', 'kut-yardim', 'İndeks yükleniyor…'));
    let idx;
    try { idx = await indexYukle(); }
    catch (e) { liste.innerHTML = ''; liste.appendChild(el('div', 'kut-yardim', 'İndeks yüklenemedi. data/kavram/index.json GitHub’da var mı? (Ayarlardaki depo adını da kontrol et.)')); return; }

    const chip = (t, sec, fn) => { const b = el('button', 'kv-chip' + (sec ? ' sec' : ''), t); b.onclick = fn; return b; };
    let limit = LIMIT;
    function ciz() {
      kay.innerHTML = ''; har.innerHTML = '';
      kay.appendChild(chip('Hepsi', !durum.kaynak, () => { durum.kaynak = ''; limit = LIMIT; ciz(); }));
      idx.kaynaklar.forEach((k) => kay.appendChild(chip(KAYNAK_KISA[k.id] || k.ad, durum.kaynak === k.id, () => { durum.kaynak = k.id; limit = LIMIT; ciz(); })));
      { const nb = chip('📝 Notlarım (' + tumKavramNotlari().length + ')', false, () => notListesi(null)); kay.appendChild(nb); }
      { const yb = chip('✍ Yazarlar', false, () => yazarlariDuzenle(idx, ciz)); yb.title = 'Kaynakların yazar adlarını gir'; kay.appendChild(yb); }
      har.appendChild(chip('Tümü', !durum.harf, () => { durum.harf = ''; limit = LIMIT; ciz(); }));
      ALF.forEach((h) => har.appendChild(chip(h, durum.harf === h, () => { durum.harf = h; limit = LIMIT; ciz(); })));
      const q = fold(durum.q.trim());
      const l = idx.maddeler.filter((m) => {
        if (durum.kaynak && m.k !== durum.kaynak) return false;
        if (durum.harf) { const h = (m.h || '#'); if (durum.harf === '#' ? ALF.includes(h) && h !== '#' : h !== durum.harf) return false; }
        if (q && !m._f.includes(q)) return false;
        return true;
      }).sort((a, b) => a.b.localeCompare(b.b, 'tr'));
      say.textContent = l.length + ' makale';
      liste.innerHTML = '';
      const frag = document.createDocumentFragment();
      l.slice(0, limit).forEach((m) => {
        const r = el('button', 'kk-kare');
        r.appendChild(el('div', 'kk-kare-kat', KAYNAK_KISA[m.k] || m.k));
        r.appendChild(el('div', 'kk-kare-ad', m.b));
        const yz = yazarKaynak(idx, m.k);
        if (yz) r.appendChild(el('div', 'kk-kare-yazar', yz));
        const ae = ayetEtiket(m);
        if (ae) r.appendChild(el('div', 'kk-kare-ayet', ae));
        r.onclick = () => oku(m); frag.appendChild(r);
      });
      liste.appendChild(frag);
      if (l.length > limit) { const b = el('button', 'kv-btn', 'Daha fazla göster (' + (l.length - limit) + ')'); b.onclick = () => { limit += LIMIT; ciz(); }; liste.appendChild(b); }
    }
    ara.oninput = () => { durum.q = ara.value; limit = LIMIT; ciz(); };
    ciz();
  }

  function duzeltmeEkle(id) { DUZ.add(id); dbSet('duzListe', Array.from(DUZ)); }
  window.KavramKutuphanesi = { ac, indexYukle, oku, notGruplari, notGrubuAc, _ic: { dbGet, dbSet, getir, duzeltmeEkle, taban, metinYukle } };
})();
