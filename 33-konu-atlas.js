// ════════════════════════════════════════════════════════════════
//  ATLAS — Âyet Atlası · Konu Fihristi · Sûre Kimliği   (window.Atlas)
//  • Âyet Atlası: sûre + âyet no → o âyetle ilgili her şey tek sayfada (geçici Konu Dosyası görünümü; tefsirler, kitaplar, makaleler, kavramlar).
//  • Konu Fihristi: kavramları KENDİ belirlediğin bölümlere grupla ("n kavram · m âyet"). Depo 'konu_fihrist_v1' (+ GitHub data/konu-fihrist.json).
//  • Sûre Kimliği: 114 sûre — Mekkî/Medenî, nüzûl sırası, âyet sayısı, cüz (SURELER verisi), sûre tasnifi, konu dağılımı kümeleri,
//    ilgili kavramlar ve SENİN yazdığın ana tema ('sure_kimlik_v1' + GitHub data/sure-kimlik.json). Ana tema uydurulmaz; boşsa boş kalır.
//  Gerekir: 32-konu-dosya.js, 9d-kavram-tefsiri.js (KutKavram), 9-kitap-baglanti.js (KutAra)
// ════════════════════════════════════════════════════════════════
(function () {
  'use strict';
  const KV = () => window.KutKavram, KA = () => window.KutAra;
  const H = () => (KV() && KV()._h) || {};
  function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined && text !== null) e.textContent = text; return e; }
  const toast = (m) => { try { KA().toast(m); } catch (e) {} };
  const yeniId = (p) => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  const RENK = ['#b5622a', '#2f7d6d', '#5b6fb0', '#a8506a', '#7a5ea8', '#3f8f4f', '#c0663a', '#3a8aa8'];
  const PASTEL = ['#d6dbee', '#ecd3dc', '#e6dfc3', '#d0dccf', '#e9d9c8', '#d5e3e6', '#e4d3ea', '#dde6c9'];
  const soru = (m, ilk, cb) => { if (H().soru) H().soru(m, ilk, cb); else { const v = prompt(m, ilk || ''); if (v !== null) cb(v); } };
  const onay = (m, cb, ad) => { if (window.NotSayfa && window.NotSayfa.onay) window.NotSayfa.onay(m, cb, ad || 'Evet'); else if (confirm(m)) cb(); };
  const SUR = () => (typeof SURELER !== 'undefined' ? SURELER : []);
  const sureAd = (s) => (SUR()[s - 1] && SUR()[s - 1].isim) || String(s);
  const fold = (t) => { try { return KA().fold(t); } catch (e) { return String(t || '').toLocaleLowerCase('tr'); } };

  // ── Depo + GitHub eşitleme ──────────────────────────────────
  function depo(ls, dosya, mesaj, tur, bos) {
    let V; try { V = JSON.parse(localStorage.getItem(ls) || 'null'); } catch (e) { V = null; } if (!V || typeof V !== 'object') V = JSON.parse(JSON.stringify(bos));
    let zm = null, calisiyor = false;
    const yaz = () => { try { localStorage.setItem(ls, JSON.stringify(V)); } catch (e) {} };
    function birlestir(u) {
      if (!u || typeof u !== 'object') return false;
      if (tur === 'doc') { if ((u.g || 0) > (V.g || 0)) { V = u; return true; } return false; }
      let d = false; Object.keys(u).forEach((k) => { const x = u[k], y = V[k]; if (x && (!y || (x.g || 0) > (y.g || 0))) { V[k] = x; d = true; } }); return d;
    }
    const cek = async () => { try { const r = await fetch(_tazeUrl(_notlarGithubTabanUrlGetir() + dosya)); if (!r.ok) return null; return await r.json(); } catch (e) { return null; } };
    async function esitle() {
      if (calisiyor) return; calisiyor = true;
      try {
        if (typeof _githubHazirMi !== 'function' || !_githubHazirMi() || typeof _githubDosyaGuncelle !== 'function') return;
        const u = await cek(); if (u && birlestir(u)) yaz();
        await _githubDosyaGuncelle(dosya, JSON.stringify(V), mesaj);
      } catch (e) { console.warn(dosya + ' eşitleme:', e && e.message); } finally { calisiyor = false; }
    }
    setTimeout(async () => { try { if (typeof _githubHazirMi === 'function' && _githubHazirMi()) { const u = await cek(); if (u && birlestir(u)) yaz(); } } catch (e) {} }, 4500);
    return { get: () => V, kaydet: () => { yaz(); clearTimeout(zm); zm = setTimeout(esitle, 2500); }, yerel: yaz };
  }
  const FH = depo('konu_fihrist_v1', 'data/konu-fihrist.json', 'Konu fihristi güncellendi', 'doc', { v: 1, g: 0, bolumler: [] });
  const SK = depo('sure_kimlik_v1', 'data/sure-kimlik.json', 'Sûre kimliği notları güncellendi', 'kayit', {});
  const AY = depo('atlas_ayet_v1', 'data/atlas-ayet.json', 'Âyet atlası favorileri güncellendi', 'doc', { v: 1, g: 0, fav: [], son: [] });
  const fhKaydet = () => { FH.get().g = Date.now(); FH.kaydet(); };
  const ayKaydet = () => { AY.get().g = Date.now(); AY.kaydet(); };

  const kavramlar = () => (KV() && KV().canli ? KV().canli() : []);
  const ayetSayisi = (k) => { try { return KV().tumAyetler(k).length; } catch (e) { return 0; } };

  // ── Kabuk ───────────────────────────────────────────────────
  const EK_SEK = []; // dışarıdan eklenen sekmeler: {k, t, f(govde, o, ciz)}
  let S = null, SEK = 'ayet';
  function ac(sek, ops) {
    if (!KA() || !KV()) { toast('Modüller yüklenmedi.'); return; }
    if (S && S.ov && S.ov.isConnected) { try { S.kapat(); } catch (e) {} setTimeout(() => ac(sek, ops), 160); return; } // kapat+aç aynı anda olursa tarayıcı geçmişi kayar
    S = KA().sayfa('🧭 Atlas', true); S.ov.classList.add('kd-ov'); S.govde.classList.add('kd-root', 'at-root');
    S.baslikEl.textContent = '🧭 ATLAS';
    const seklr = el('div', 'at-sek'); const govde = el('div', 'at-icerik');
    const liste = [['ayet', '📖 Âyet'], ['fihrist', '🗂 Fihrist'], ['sure', '🪪 Sûre']].concat(EK_SEK.map((e) => [e.k, e.t]));
    const dugme = {};
    liste.forEach(([k, t]) => { const b = el('button', 'at-sek-b', t); b.onclick = () => ciz(k); seklr.appendChild(b); dugme[k] = b; });
    S.govde.appendChild(seklr); S.govde.appendChild(govde);
    function ciz(k, o) { SEK = k; Object.keys(dugme).forEach((x) => dugme[x].classList.toggle('on', x === k)); govde.innerHTML = ''; S.govde.scrollTop = 0; const F = { ayet: ayetSek, fihrist: fihristSek, sure: sureSek }; EK_SEK.forEach((e) => { F[e.k] = e.f; }); (F[k] || ayetSek)(govde, o || {}, ciz); }
    ciz(sek || SEK, ops);
  }

  // ════════ ÂYET ATLASI ════════
  function ayetAcGit(s, a) {
    const n = (SUR()[s - 1] && SUR()[s - 1].ayet) || 0; if (!s || s < 1 || s > 114 || !a || a < 1 || (n && a > n)) { toast('Geçerli bir âyet numarası gir.'); return; }
    const key = s + ':' + a; const v = AY.get(); v.son = [key, ...(v.son || []).filter((x) => x !== key)].slice(0, 12); ayKaydet();
    const fav = () => (AY.get().fav || []).includes(key);
    const dugmeler = [
      { t: '‹', f: (P) => { if (a > 1) { P.kapat(); setTimeout(() => ayetAcGit(s, a - 1), 160); } else if (s > 1) { P.kapat(); setTimeout(() => ayetAcGit(s - 1, SUR()[s - 2].ayet), 160); } } },
      { t: '›', f: (P) => { if (!n || a < n) { P.kapat(); setTimeout(() => ayetAcGit(s, a + 1), 160); } else if (s < 114) { P.kapat(); setTimeout(() => ayetAcGit(s + 1, 1), 160); } } },
      { t: fav() ? '★' : '☆', f: () => { const w = AY.get(); w.fav = fav() ? w.fav.filter((x) => x !== key) : [...(w.fav || []), key]; ayKaydet(); toast(fav() ? 'Favorilere eklendi.' : 'Favoriden çıkarıldı.'); } }
    ];
    const ekKapak = (kap) => {
      const b = el('div', 'kd-ic'); b.appendChild(el('div', 'kd-etk', 'BU ÂYET ŞU KAVRAMLARDA'));
      const sat = el('div', 'kd-ic-satir at-wrap');
      const lst = kavramlar().filter((k) => { try { return KV().tumAyetler(k).includes(key); } catch (e) { return false; } });
      if (!lst.length) sat.appendChild(el('span', 'kd-ipucu', 'Henüz hiçbir kavramda yok.'));
      lst.forEach((k) => { const c = el('button', 'kd-ic-cip'); c.appendChild(document.createTextNode((k.emoji || '🧩') + ' ' + k.ad)); c.onclick = () => { if (window.KonuDosya && k.dosya && k.dosya.v === 1) window.KonuDosya.ac(k.id); else KV().kavramAc(k.id); }; sat.appendChild(c); });
      b.appendChild(sat);
      const ap = el('button', 'kd-mini', 'Âyet penceresini aç (notlar, kavram, hadis) ›'); ap.onclick = () => { if (typeof ayetDetayAc === 'function') ayetDetayAc(s, a); }; b.appendChild(ap);
      kap.appendChild(b);
    };
    window.KonuDosya.acAyet(s, a, { dugmeler, ekKapak });
  }
  function ayetSek(g, o, ciz) {
    const w = el('div', 'kd-sayfa at-pad');
    w.appendChild(el('div', 'kd-etk kd-etk-bakir', '🧭 ÂYET ATLASI'));
    const h = el('h1', 'kd-baslik'); h.appendChild(document.createTextNode('Âyeti ')); h.appendChild(el('em', 'kd-vur', 'seç')); h.appendChild(document.createTextNode(', her şeyi gör')); w.appendChild(h);
    w.appendChild(el('p', 'kd-alt', 'Sûre ve âyet numarasını yaz: tefsirler, kitap ve makale pasajları, kavramların tek sayfada açılır.'));
    const f = el('div', 'at-form');
    const sel = el('select', 'at-girdi'); SUR().forEach((x, i) => { const op = el('option', '', (i + 1) + ' · ' + x.isim); op.value = String(i + 1); sel.appendChild(op); });
    const inp = el('input', 'at-girdi at-no'); inp.type = 'number'; inp.inputMode = 'numeric'; inp.min = '1'; inp.placeholder = 'Âyet no'; inp.value = (o && o.a) || '';
    if (o && o.s) sel.value = String(o.s);
    const git = el('button', 'kd-btn kd-btn-vurgu', 'Aç'); git.onclick = () => ayetAcGit(+sel.value, parseInt(inp.value, 10));
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') git.click(); });
    f.appendChild(sel); f.appendChild(inp); f.appendChild(git); w.appendChild(f);
    const bilgi = el('div', 'kd-ipucu'); const guncelle = () => { const n = (SUR()[(+sel.value) - 1] || {}).ayet; bilgi.textContent = n ? sureAd(+sel.value) + ' sûresi ' + n + ' âyettir.' : ''; }; sel.onchange = guncelle; guncelle(); w.appendChild(bilgi);
    const v = AY.get();
    const grup = (baslik, liste) => {
      if (!liste || !liste.length) return; w.appendChild(el('div', 'kd-alt-et', baslik));
      const sat = el('div', 'at-wrap'); liste.forEach((key) => { const [s, a] = key.split(':').map(Number); const c = el('button', 'kd-ic-cip', sureAd(s) + ' ' + s + ':' + a); c.onclick = () => ayetAcGit(s, a); sat.appendChild(c); }); w.appendChild(sat);
    };
    grup('⭐ Favori âyetlerin', v.fav); grup('🕘 Son baktıkların', (v.son || []).filter((x) => !(v.fav || []).includes(x)));
    if (!(v.fav || []).length && !(v.son || []).length) w.appendChild(el('div', 'kd-ipucu', 'Baktığın âyetler burada kısayol olarak birikir; ☆ ile favoriye alırsın.'));
    g.appendChild(w);
  }

  // ════════ KONU FİHRİSTİ ════════
  function kavramSecici(b, yenile) {
    const P = KA().sayfa('Kavram seç · ' + b.ad, true); P.ov.classList.add('kd-ov', 'kd-sec-ov');
    const tum = kavramlar().slice().sort((x, y) => x.ad.localeCompare(y.ad, 'tr'));
    const secili = new Set(b.k || []);
    const ara = el('input', 'kd-sec-ara'); ara.type = 'search'; ara.placeholder = 'Kavram ara…'; P.govde.appendChild(ara);
    const lst = el('div', 'at-sec-liste'); P.govde.appendChild(lst);
    const digerAd = (id) => { const o = FH.get().bolumler.find((z) => z.id !== b.id && (z.k || []).includes(id)); return o ? o.ad : ''; };
    const ciz = () => {
      lst.innerHTML = ''; const q = fold(ara.value.trim());
      tum.filter((k) => !q || fold(k.ad).includes(q)).forEach((k) => {
        const r = el('label', 'at-sec-sat'); const cb = el('input'); cb.type = 'checkbox'; cb.checked = secili.has(k.id);
        cb.onchange = () => { if (cb.checked) secili.add(k.id); else secili.delete(k.id); };
        r.appendChild(cb); r.appendChild(el('span', 'at-sec-ad', (k.emoji || '🧩') + ' ' + k.ad)); const d = digerAd(k.id); r.appendChild(el('span', 'at-sec-not', d ? '↪ ' + d : ayetSayisi(k) + ' âyet')); lst.appendChild(r);
      });
      if (!lst.children.length) lst.appendChild(el('div', 'kd-ipucu', 'Kavram bulunamadı.'));
    };
    ara.oninput = ciz; ciz();
    const bar = el('div', 'kd-sec-bar'); const kb = el('button', 'kd-btn kd-btn-vurgu', 'Kaydet');
    kb.onclick = () => { FH.get().bolumler.forEach((z) => { if (z.id !== b.id) z.k = (z.k || []).filter((id) => !secili.has(id)); }); b.k = [...secili]; fhKaydet(); P.kapat(); yenile(); };
    bar.appendChild(kb); P.ov.querySelector('.kb-panel').appendChild(bar);
  }
  const acikBolum = new Set();
  function fihristSek(g) {
    const w = el('div', 'kd-sayfa at-pad'); g.appendChild(w);
    const D = FH.get(); const cizYeni = () => { g.innerHTML = ''; fihristSek(g); };
    w.appendChild(el('div', 'kd-etk kd-etk-bakir', '🗂 KONU FİHRİSTİ'));
    const h = el('h1', 'kd-baslik'); h.appendChild(document.createTextNode('Kavramlar, ')); h.appendChild(el('em', 'kd-vur', 'bölümlere')); h.appendChild(document.createTextNode(' göre')); w.appendChild(h);
    const tum = kavramlar(); const atanan = new Set(); D.bolumler.forEach((b) => (b.k || []).forEach((id) => atanan.add(id)));
    const ayetTop = new Set(); tum.forEach((k) => { try { KV().tumAyetler(k).forEach((x) => ayetTop.add(x)); } catch (e) {} });
    w.appendChild(el('p', 'kd-alt', D.bolumler.length + ' bölüm · ' + tum.length + ' kavram · ' + ayetTop.size + ' âyet bağlantısı. Bölümleri sen belirlersin.'));
    const ara = el('input', 'kd-sec-ara'); ara.type = 'search'; ara.placeholder = 'Kavram ara (ör. sabır, tevbe)…'; w.appendChild(ara);
    const kap = el('div', 'at-bolumler'); w.appendChild(kap);
    const satir = (k) => {
      const r = el('div', 'at-kv'); const ad = el('button', 'at-kv-ad'); ad.appendChild(document.createTextNode((k.emoji || '🧩') + ' ' + k.ad)); ad.appendChild(el('span', 'at-kv-say', ayetSayisi(k) + ' âyet' + (k.dosya && k.dosya.v === 1 ? ' · 📑' : '')));
      ad.onclick = () => KV().kavramAc(k.id); r.appendChild(ad);
      const kd = el('button', 'kd-mini', '📑'); kd.title = 'Konu dosyası'; kd.onclick = () => window.KonuDosya.ac(k.id); r.appendChild(kd); return r;
    };
    function ciz() {
      kap.innerHTML = ''; const q = fold(ara.value.trim());
      D.bolumler.forEach((b, i) => {
        const ks = (b.k || []).map((id) => tum.find((k) => k.id === id)).filter(Boolean); const goster = ks.filter((k) => !q || fold(k.ad).includes(q));
        if (q && !goster.length) return;
        const kt = el('section', 'at-bolum'); kt.style.setProperty('--kr', b.renk || RENK[i % RENK.length]);
        const ayetler = new Set(); ks.forEach((k) => { try { KV().tumAyetler(k).forEach((x) => ayetler.add(x)); } catch (e) {} });
        const ust = el('div', 'at-bolum-ust'); ust.appendChild(el('div', 'kd-etk', 'BÖLÜM ' + (i + 1))); const ha = el('h2', 'kd-h', b.ad); ust.appendChild(ha);
        ust.appendChild(el('span', 'kd-pill', ks.length + ' kavram · ' + ayetler.size + ' âyet')); ust.appendChild(el('span', 'kd-ok', (acikBolum.has(b.id) || q) ? '▾' : '▸'));
        ust.onclick = () => { if (acikBolum.has(b.id)) acikBolum.delete(b.id); else acikBolum.add(b.id); ciz(); }; kt.appendChild(ust);
        if (acikBolum.has(b.id) || q) {
          const ic = el('div', 'at-bolum-ic'); if (!goster.length) ic.appendChild(el('div', 'kd-ipucu', 'Bu bölümde kavram yok: ＋ Kavram ile ekle.')); goster.forEach((k) => ic.appendChild(satir(k)));
          const ar = el('div', 'kd-arac');
          [['＋ Kavram', () => kavramSecici(b, cizYeni)], ['✎ Ad', () => soru('Bölüm adı:', b.ad, (v) => { v = String(v || '').trim(); if (v) { b.ad = v; fhKaydet(); ciz(); } })], ['▲', () => { if (i > 0) { const t = D.bolumler[i - 1]; D.bolumler[i - 1] = b; D.bolumler[i] = t; fhKaydet(); ciz(); } }], ['▼', () => { if (i < D.bolumler.length - 1) { const t = D.bolumler[i + 1]; D.bolumler[i + 1] = b; D.bolumler[i] = t; fhKaydet(); ciz(); } }], ['🗑', () => onay('“' + b.ad + '” bölümü silinsin mi? (Kavramlar silinmez, bölümsüz kalır.)', () => { D.bolumler = D.bolumler.filter((z) => z.id !== b.id); fhKaydet(); cizYeni(); }, 'Sil')]]
            .forEach(([t, f]) => { const bt = el('button', 'kd-mini' + (t === '🗑' ? ' kd-sil' : ''), t); bt.onclick = f; ar.appendChild(bt); });
          ic.appendChild(ar); kt.appendChild(ic);
        }
        kap.appendChild(kt);
      });
      const bos = tum.filter((k) => !atanan.has(k.id) && (!q || fold(k.ad).includes(q)));
      if (bos.length) { const kt = el('section', 'at-bolum at-bosta'); const ust = el('div', 'at-bolum-ust'); ust.appendChild(el('div', 'kd-etk', 'BÖLÜMSÜZ')); ust.appendChild(el('h2', 'kd-h', 'Henüz yerleştirilmeyenler')); ust.appendChild(el('span', 'kd-pill', bos.length + ' kavram')); ust.appendChild(el('span', 'kd-ok', (acikBolum.has('__bos') || q) ? '▾' : '▸')); ust.onclick = () => { if (acikBolum.has('__bos')) acikBolum.delete('__bos'); else acikBolum.add('__bos'); ciz(); }; kt.appendChild(ust);
        if (acikBolum.has('__bos') || q) { const ic = el('div', 'at-bolum-ic'); bos.forEach((k) => ic.appendChild(satir(k))); kt.appendChild(ic); } kap.appendChild(kt); }
      if (!D.bolumler.length && !bos.length) kap.appendChild(el('div', 'kut-yardim', 'Henüz kavram yok. Kavramlar ekranından kavram ekledikten sonra burada bölümlere ayırabilirsin.'));
    }
    ara.oninput = ciz; ciz();
    const ekle = el('button', 'kd-btn kd-btn-vurgu', '＋ Bölüm ekle'); ekle.onclick = () => soru('Bölüm adı (ör. Tevhid ve Akîde, Ahlâk, Kıssalar):', '', (v) => { v = String(v || '').trim(); if (!v) return; const b = { id: yeniId('fb'), ad: v, k: [] }; D.bolumler.push(b); acikBolum.add(b.id); fhKaydet(); cizYeni(); kavramSecici(b, cizYeni); });
    w.appendChild(ekle);
  }

  // ════════ SÛRE KİMLİĞİ ════════
  const sureDurum = { q: '', tip: '', sira: 'mushaf' };
  function tasnifEtiketleri(s) {
    const r = []; try { (typeof SURE_TASNIF !== 'undefined' ? SURE_TASNIF : []).forEach((t) => (t.alt || []).forEach((a) => { if ((a.s || []).includes(s)) r.push((t.ikon || '') + ' ' + (t.kisa || t.ad) + (a.ad ? ' · ' + a.ad : '')); })); } catch (e) {}
    return r;
  }
  function sureSek(g) {
    const w = el('div', 'kd-sayfa at-pad'); g.appendChild(w);
    w.appendChild(el('div', 'kd-etk kd-etk-bakir', '🪪 SÛRELERİN KİMLİĞİ'));
    const h = el('h1', 'kd-baslik'); h.appendChild(document.createTextNode('Sûrelerin ')); h.appendChild(el('em', 'kd-vur', 'Kimliği')); w.appendChild(h);
    w.appendChild(el('p', 'kd-alt', 'Mekkî/Medenî, nüzûl sırası, âyet sayısı, cüz; kendi yazdığın ana tema ve ilgili kavramlar.'));
    const ara = el('input', 'kd-sec-ara'); ara.type = 'search'; ara.placeholder = 'Sûre adı, numara veya konu ara…'; ara.value = sureDurum.q; w.appendChild(ara);
    const st = el('div', 'at-wrap at-filtre'); w.appendChild(st);
    const sayi = el('div', 'kd-ipucu'); w.appendChild(sayi); const kap = el('div', 'at-sureler'); w.appendChild(kap);
    const ftr = [['', 'Tümü'], ['Mekkî', 'Mekkî'], ['Medenî', 'Medenî']]; const srt = [['mushaf', 'Mushaf'], ['nuzul', 'Nüzûl'], ['alfa', 'A–Z']];
    const cipler = () => { st.innerHTML = ''; ftr.forEach(([v, t]) => { const b = el('button', 'at-cip' + (sureDurum.tip === v ? ' on' : ''), t); b.onclick = () => { sureDurum.tip = v; cipler(); ciz(); }; st.appendChild(b); }); st.appendChild(el('span', 'at-ayir', '|')); srt.forEach(([v, t]) => { const b = el('button', 'at-cip' + (sureDurum.sira === v ? ' on' : ''), t); b.onclick = () => { sureDurum.sira = v; cipler(); ciz(); }; st.appendChild(b); }); };
    const kavSay = (s) => kavramlar().filter((k) => { try { return KV().tumAyetler(k).some((x) => x.split(':')[0] === String(s)); } catch (e) { return false; } });
    const acik = new Set();
    function kart(x, s) {
      const i = s - 1; const kt = el('article', 'at-sure'); kt.style.setProperty('--ps', PASTEL[i % PASTEL.length]);
      const ust = el('button', 'at-sure-ust'); ust.appendChild(el('span', 'at-no', String(s)));
      const m = el('span', 'at-sure-m'); m.appendChild(el('span', 'kd-h at-sure-ad', x.isim));
      m.appendChild(el('span', 'at-sure-alt', x.tip + ' · ' + x.ayet + ' âyet · nüzûl ' + x.inis + '. · cüz ' + x.cuz)); ust.appendChild(m); ust.appendChild(el('span', 'kd-ok', window.SureSayfa ? '›' : (acik.has(s) ? '▾' : '▸')));
      ust.onclick = () => { if (window.SureSayfa) window.SureSayfa.ac(s); else { if (acik.has(s)) acik.delete(s); else acik.add(s); ciz(); } }; kt.appendChild(ust);
      const tema = (SK.get()[s] || {}).tema; if (tema && !acik.has(s)) { const tp = el('div', 'at-tema'); tp.textContent = tema; kt.appendChild(tp); }
      if (acik.has(s)) {
        const ic = el('div', 'at-sure-ic');
        const ar = el('div', 'at-sure-ar', x.ar); ar.dir = 'rtl'; ic.appendChild(ar);
        ic.appendChild(el('div', 'kd-alt-et', 'Ana tema (senin yazdığın)'));
        const tp = el('div', 'at-tema at-tema-b'); tp.textContent = tema || 'Henüz yazılmadı.'; if (!tema) tp.classList.add('bos'); ic.appendChild(tp);
        const tb = el('button', 'kd-mini', tema ? '✎ Düzenle' : '＋ Ana tema yaz'); tb.onclick = () => soru(x.isim + ' sûresinin ana teması:', tema || '', (v) => { v = String(v || '').trim(); const d = SK.get(); if (v) d[s] = { tema: v, g: Date.now() }; else d[s] = { tema: '', g: Date.now() }; SK.kaydet(); ciz(); }); ic.appendChild(tb);
        const tz = tasnifEtiketleri(s); if (tz.length) { ic.appendChild(el('div', 'kd-alt-et', 'Sûre tasnifi')); const wr = el('div', 'at-wrap'); tz.forEach((t) => wr.appendChild(el('span', 'kd-pill', t))); ic.appendChild(wr); }
        let km = []; try { km = (typeof _kumeOzelAl === 'function' && _kumeOzelAl(s)) || (typeof TEMATIK !== 'undefined' && TEMATIK[s]) || []; } catch (e) {}
        if (km.length) { ic.appendChild(el('div', 'kd-alt-et', 'Konu dağılımı · ' + km.length + ' küme')); const ul = el('div', 'at-kumeler'); km.slice(0, acik.has('t' + s) ? 999 : 6).forEach((c) => ul.appendChild(el('div', 'at-kume', (c.bas === c.bit ? c.bas : c.bas + '–' + c.bit) + ' · ' + c.konu))); ic.appendChild(ul);
          if (km.length > 6) { const dd = el('button', 'kd-mini', acik.has('t' + s) ? 'Daha az' : '＋ ' + (km.length - 6) + ' küme daha'); dd.onclick = () => { if (acik.has('t' + s)) acik.delete('t' + s); else acik.add('t' + s); ciz(); }; ic.appendChild(dd); } }
        const kl = kavSay(s); if (kl.length) { ic.appendChild(el('div', 'kd-alt-et', 'Bu sûredeki âyetleri içeren kavramlar · ' + kl.length)); const wr = el('div', 'at-wrap'); kl.forEach((k) => { const c = el('button', 'kd-ic-cip', (k.emoji || '🧩') + ' ' + k.ad); c.onclick = () => KV().kavramAc(k.id); wr.appendChild(c); }); ic.appendChild(wr); }
        const ar2 = el('div', 'kd-arac');
        const b1 = el('button', 'kd-mini kd-mini-vurgu', '📖 Sûreyi aç'); b1.onclick = () => { try { S.kapat(); } catch (e) {} setTimeout(() => tabGec('kuran'), 0); setTimeout(() => { const kk = document.getElementById('sure-kart-' + s); if (kk) { kk.scrollIntoView(); const hd = kk.querySelector('.sure-kart-header'); if (hd) hd.click(); } }, 350); };
        const b2 = el('button', 'kd-mini', '🧭 Âyet Atlası'); b2.onclick = () => { SEK = 'ayet'; ac('ayet', { s, a: 1 }); };
        ar2.appendChild(b1); ar2.appendChild(b2); ic.appendChild(ar2); kt.appendChild(ic);
      }
      return kt;
    }
    function ciz() {
      kap.innerHTML = ''; const q = fold(ara.value.trim()); sureDurum.q = ara.value;
      let L = SUR().map((x, i) => ({ x, s: i + 1 })).filter((o) => (!sureDurum.tip || o.x.tip === sureDurum.tip) && (!q || fold(o.x.isim).includes(q) || String(o.s) === q || fold((SK.get()[o.s] || {}).tema || '').includes(q)));
      if (sureDurum.sira === 'nuzul') L.sort((a, b) => a.x.inis - b.x.inis); else if (sureDurum.sira === 'alfa') L.sort((a, b) => a.x.isim.localeCompare(b.x.isim, 'tr'));
      sayi.textContent = L.length + ' sûre gösteriliyor'; L.forEach((o) => kap.appendChild(kart(o.x, o.s)));
    }
    ara.oninput = ciz; cipler(); ciz();
  }

  window.Atlas = { ac, ayet: ayetAcGit, sekmeEkle: (k, t, f) => { if (!EK_SEK.some((e) => e.k === k)) EK_SEK.push({ k, t, f }); }, _depoYap: depo, _depo: { FH, SK, AY } };
})();
