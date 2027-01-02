// ════════════════════════════════════════════════════════════════
//  KISSA ATLASI — sûre sûre tüm kıssalar   (window.Kissa, Atlas'ta "📜 Kıssa" sekmesi)
//  • Kaynak: uygulamadaki "Sûrelerin konu dağılımı" kümeleri (TEMATIK / kullanıcının düzenlediği kümeler). Küme başlığında geçen özel adlardan
//    (peygamber, Ashâb-ı Kehf, Zülkarneyn, Kârûn, Lokmân, Fîl, siyer olayları…) OTOMATİK TASLAK çıkarılır; hiçbir âyet aralığı uydurulmaz.
//  • Yanlış eşleşmeyi "Kıssa değil" ile gizleyebilir, adı değiştirebilir, kendi kıssanı (ad + âyet aralığı) ekleyebilirsin.
//  • Bir kıssaya dokununca o kıssanın bütün âyetleriyle Konu Dosyası açılır (kayıtlıysa senin düzenlediğin dosya).
//  Depo 'kissa_atlas_v1' (+ GitHub data/kissa-atlas.json). Gerekir: 33-konu-atlas.js, 32-konu-dosya.js
// ════════════════════════════════════════════════════════════════
(function () {
  'use strict';
  if (!window.Atlas || !window.KonuDosya) return;
  const KV = () => window.KutKavram, KA = () => window.KutAra;
  const H = () => (KV() && KV()._h) || {};
  function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined && text !== null) e.textContent = text; return e; }
  const toast = (m) => { try { KA().toast(m); } catch (e) {} };
  const yeniId = (p) => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  const soru = (m, ilk, cb) => { if (H().soru) H().soru(m, ilk, cb); else { const v = prompt(m, ilk || ''); if (v !== null) cb(v); } };
  const onay = (m, cb, ad) => { if (window.NotSayfa && window.NotSayfa.onay) window.NotSayfa.onay(m, cb, ad || 'Evet'); else if (confirm(m)) cb(); };
  const menu = (b, o) => { if (H().menuAc) H().menuAc(b, o); };
  const SUR = () => (typeof SURELER !== 'undefined' ? SURELER : []);
  const sureAd = (s) => (SUR()[s - 1] && SUR()[s - 1].isim) || String(s);
  const f1 = (t) => String(t || '').replace(/İ/g, 'i').replace(/I/g, 'ı').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i').replace(/[’`ʿʾ‘]/g, "'");
  const f2 = (t) => f1(t).replace(/'/g, ' ');

  // Anahtar sözcük tablosu (adlandırma yardımcısı): [grup, görünen ad, tür, regex(f2 üzerinde), arama kelimeleri]
  // tür: p = peygamber kıssası, d = diğer kıssa, s = siyer olayı. Eşleşme küme BAŞLIĞINDA (ve varsa tam metninde) aranır.
  const FIG = [
    ['adem', 'Âdem ve İblis', 'p', /\b(adem|iblis)\b/, ['Âdem', 'İblis']],
    ['nuh', 'Nûh ve tufan', 'p', /\bnuh\b/, ['Nûh', 'Tufan']],
    ['hud', 'Hûd ve Âd kavmi', 'p', /\b(hud|ad kavm\w*|ad halk\w*|ad ve)\b/, ['Hûd', 'Âd']],
    ['salih', 'Sâlih ve Semûd', 'p', /\bsemud\b/, ['Sâlih', 'Semûd']],
    ['ibrahim', 'İbrâhîm', 'p', /\b(ibrahim|ismail|ishak)\b/, ['İbrâhîm', 'İsmâîl']],
    ['lut', 'Lût ve kavmi', 'p', /\blut\b/, ['Lût']],
    ['yusuf', 'Yûsuf', 'p', /\b(yusuf|yakub)\b/, ['Yûsuf', 'Yâkûb']],
    ['eyyub', 'Eyyûb', 'p', /\beyyub\b/, ['Eyyûb']],
    ['suayb', 'Şuayb ve Medyen', 'p', /\b(suayb|medyen|eyke)\b/, ['Şuayb', 'Medyen']],
    ['musa', 'Mûsâ ve Firavun', 'p', /\b(musa|harun|firavun)\b/, ['Mûsâ', 'Firavun']],
    ['davud', 'Dâvûd', 'p', /\bdavud\b/, ['Dâvûd']],
    ['suleyman', 'Süleymân', 'p', /\bsuleyman\b/, ['Süleymân']],
    ['ilyas', 'İlyâs', 'p', /\bilyas\b/, ['İlyâs']],
    ['elyesa', 'Elyesa', 'p', /\belyesa\b/, ['Elyesa']],
    ['zulkifl', 'Zülkifl', 'p', /\bzulkifl\b/, ['Zülkifl']],
    ['yunus', 'Yûnus', 'p', /\byunus\b/, ['Yûnus']],
    ['zekeriyya', 'Zekeriyyâ ve Yahyâ', 'p', /\b(zekeriyya|yahya)\b/, ['Zekeriyyâ', 'Yahyâ']],
    ['isa', 'Îsâ ve Meryem', 'p', /\b(isa|meryem)\b/, ['Îsâ', 'Meryem']],
    ['talut', 'Tâlût ve Câlût', 'd', /\b(talut|calut)\b/, ['Tâlût', 'Câlût']],
    ['kehf', 'Ashâb-ı Kehf', 'd', /\bkehf\b|magara/, ['Ashâb-ı Kehf', 'Kehf']],
    ['zulkarneyn', 'Zülkarneyn', 'd', /\bzulkarneyn\b/, ['Zülkarneyn']],
    ['karun', 'Kârûn', 'd', /\bkarun\b/, ['Kârûn']],
    ['lokman', 'Lokmân', 'd', /\blokman\b/, ['Lokmân']],
    ['sebe', 'Sebe halkı', 'd', /\bsebe\b/, ['Sebe']],
    ['fil', 'Ashâb-ı Fîl', 'd', /\bfil\b/, ['Fîl']],
    ['uhdud', 'Ashâb-ı Uhdûd', 'd', /uhdud|hendek sahipleri/, ['Uhdûd']],
    ['bahce', 'Bahçe sahipleri', 'd', /bahce sahi[pb]|cennet sahipleri/, ['Bahçe sahipleri']],
    ['karye', 'Şehir halkı ve elçiler (Yâsîn)', 'd', /sehre gonderilen elciler|ashab i karye|karye halki/, ['Karye']],
    ['hizir', 'Mûsâ ve Hızır', 'd', /\bhizir\b/, ['Hızır']],
    ['tubba', 'Tubbaʿ kavmi', 'd', /\btubba\b/, ['Tubba']],
    ['bedir', 'Bedir', 's', /\bbedir\b/, ['Bedir']],
    ['uhud', 'Uhud', 's', /\buhud\b/, ['Uhud']],
    ['hendek', 'Hendek (Ahzâb)', 's', /\b(ahzab|hendek)\b(?! sahipleri)/, ['Hendek', 'Ahzâb']],
    ['hudeybiye', 'Hudeybiye ve Fetih', 's', /hudeybiye|\bfetih\b|fethi/, ['Hudeybiye', 'Fetih']],
    ['huneyn', 'Huneyn', 's', /\bhuneyn\b/, ['Huneyn']],
    ['tebuk', 'Tebûk', 's', /\btebuk\b/, ['Tebûk']],
    ['ifk', 'İfk hâdisesi', 's', /\bifk\b/, ['İfk']],
    ['mirac', 'İsrâ ve Mîrâc', 's', /\b(isra|mirac)\b/, ['İsrâ', 'Mîrâc']],
    ['mubahele', 'Mübâhele', 's', /mubahele/, ['Mübâhele']],
  ];
  const TUR = { p: ['Peygamber kıssaları', '#b5622a'], d: ['Diğer kıssalar', '#2f7d6d'], s: ['Siyer olayları', '#5b6fb0'] };

  const KS = window.Atlas._depoYap('kissa_atlas_v1', 'data/kissa-atlas.json', 'Kıssa atlası güncellendi', 'doc', { v: 1, g: 0, gizli: {}, ad: {}, ek: [] });
  const ksKaydet = () => { KS.get().g = Date.now(); KS.kaydet(); };
  const D = () => { const d = KS.get(); d.gizli = d.gizli || {}; d.ad = d.ad || {}; d.ek = d.ek || []; return d; };

  function kumeler(s) { try { return (typeof _kumeOzelAl === 'function' && _kumeOzelAl(s)) || (typeof TEMATIK !== 'undefined' && TEMATIK[s]) || []; } catch (e) { return []; } }

  // Otomatik taslak: her sûrede her kümeyi, başlığında ilk geçen anahtar sözcüğün grubuna koyar.
  function tespit() {
    const out = [];
    for (let s = 1; s <= 114; s++) {
      const grp = new Map();
      kumeler(s).forEach((c) => {
        const t1 = f1((c.konu || '') + ' ' + (c.tam || '')), t2 = f2((c.konu || '') + ' ' + (c.tam || '')); let best = null;
        FIG.forEach((F) => {
          let m = F[3].exec(t2);
          if (!m && F[0] === 'salih') m = /\bsalih'|\bsalih (kavm|peygamber|a\.s)/.exec(t1); // "salih amel" sıfatı ile karışmasın
          if (m && (!best || m.index < best.i)) best = { i: m.index, F };
        });
        if (best) { const F = best.F; if (!grp.has(F[0])) grp.set(F[0], { id: 'ks-' + s + '-' + F[0], s, g: F[0], ad: F[1], tur: F[2], kumeler: [], kel: F[4] }); grp.get(F[0]).kumeler.push({ bas: c.bas, bit: c.bit, konu: c.konu }); }
      });
      grp.forEach((v) => out.push(v));
    }
    return out;
  }
  // Senin düzenlemelerinle birleşik liste
  function liste(gizlileriDe) {
    const d = D(); const hepsi = tespit().map((e) => Object.assign(e, { ek: false }));
    d.ek.forEach((e) => hepsi.push({ id: e.id, s: e.s, g: 'ek-' + f2(e.ad), ad: e.ad, tur: e.tur || 'd', kumeler: e.kumeler || [], kel: [e.ad], ek: true }));
    hepsi.forEach((e) => { if (d.ad[e.id]) e.ad = d.ad[e.id]; e.gizli = !!d.gizli[e.id]; });
    hepsi.sort((a, b) => a.s - b.s || (a.kumeler[0] ? a.kumeler[0].bas : 0) - (b.kumeler[0] ? b.kumeler[0].bas : 0));
    return gizlileriDe ? hepsi : hepsi.filter((e) => !e.gizli);
  }
  const sureIcin = (s) => liste().filter((e) => e.s === s);

  const aralikMetni = (ks) => { const a = ks.slice().sort((x, y) => x.bas - y.bas); const r = []; a.forEach((c) => { const son = r[r.length - 1]; if (son && c.bas <= son[1] + 1) son[1] = Math.max(son[1], c.bit); else r.push([c.bas, c.bit]); }); return r.map((x) => (x[0] === x[1] ? x[0] : x[0] + '–' + x[1])).join(', '); };
  const ayetSay = (ks) => { const k = new Set(); ks.forEach((c) => { for (let a = c.bas; a <= c.bit; a++) k.add(a); }); return k.size; };
  const anahtarlar = (s, bas, bit) => { const n = (SUR()[s - 1] && SUR()[s - 1].ayet) || bit; const r = []; for (let a = bas; a <= Math.min(bit, n); a++) r.push(s + ':' + a); return r; };

  // ── Aç: Konu Dosyası ──
  function acGrup(girdiler, kissaId, ad, kel) {
    const bl = []; let i = 0;
    girdiler.forEach((e) => e.kumeler.slice().sort((x, y) => x.bas - y.bas).forEach((c) => { bl.push({ id: 'kb' + (i++), ad: (girdiler.length > 1 ? sureAd(e.s) + ' ' : '') + e.s + ':' + (c.bas === c.bit ? c.bas : c.bas + '–' + c.bit) + (c.konu ? ' · ' + c.konu : ''), ayetler: anahtarlar(e.s, c.bas, c.bit) }); }));
    const tekSure = girdiler.length === 1 ? girdiler[0].s : 0;
    const topA = girdiler.reduce((t, e) => t + ayetSay(e.kumeler), 0);
    const alt = (tekSure ? sureAd(tekSure) + ' sûresi · ' + aralikMetni(girdiler[0].kumeler) : girdiler.length + ' sûre') + ' · ' + topA + ' âyet';
    window.KonuDosya.acGecici({
      ad, emoji: girdiler[0].tur === 's' ? '⚔️' : girdiler[0].tur === 'd' ? '📜' : '🕋', kelimeler: kel || [ad], basliklar: bl, kissaId,
      baslik: tekSure ? ad + ' *· ' + sureAd(tekSure) + '*' : ad + ' *kıssası*', alt,
      ekKapak: (kap) => { const kt = el('div', 'ks-kanit'); kt.appendChild(el('div', 'kd-etk kd-etk-bakir', 'KONU DAĞILIMINDAN ALINAN KÜMELER'));
        girdiler.forEach((e) => e.kumeler.forEach((c) => kt.appendChild(el('div', 'ks-kanit-s', e.s + ':' + (c.bas === c.bit ? c.bas : c.bas + '–' + c.bit) + ' · ' + (c.konu || '')))));
        kt.appendChild(el('div', 'kd-ipucu', 'Bu liste otomatik taslaktır; yanlış bir küme varsa Konu Dosyası’nı yaparken ✕ ile çıkarabilirsin.')); kap.appendChild(kt); },
    });
  }
  const acTek = (e) => acGrup([e], e.id, e.ad, e.kel);

  // ── Yönetim menüsü ──
  function yonet(e, yenile) {
    const ogeler = [{ t: '📑 Aç', f: () => acTek(e) }, { t: '✎ Adı değiştir', f: () => soru('Kıssa adı:', e.ad, (v) => { v = String(v || '').trim(); if (!v) return; D().ad[e.id] = v; const x = D().ek.find((y) => y.id === e.id); if (x) x.ad = v; ksKaydet(); yenile(); }) }];
    if (e.ek) ogeler.push({ t: '🗑 Sil', sil: true, f: () => onay('“' + e.ad + '” silinsin mi?', () => { const d = D(); d.ek = d.ek.filter((y) => y.id !== e.id); ksKaydet(); yenile(); }, 'Sil') });
    else ogeler.push({ t: '🙈 Kıssa değil (gizle)', f: () => { D().gizli[e.id] = Date.now(); ksKaydet(); yenile(); toast('Gizlendi. Sekmenin altından geri alabilirsin.'); } });
    menu(e.ad + ' · ' + sureAd(e.s), ogeler);
  }
  function ekle(varsS, yenile) {
    soru('Kıssa adı:', '', (ad) => { ad = String(ad || '').trim(); if (!ad) return;
      soru('Âyet aralığı (ör. 11:50-60, 11:89' + (varsS ? ' veya yalnız 50-60' : '') + '):', '', (m) => {
        const bySure = new Map(); let hata = '';
        String(m || '').split(/[,;]/).map((x) => x.trim()).filter(Boolean).forEach((tk) => {
          const r = /^(?:(\d{1,3})\s*:\s*)?(\d{1,3})(?:\s*[-–]\s*(\d{1,3}))?$/.exec(tk); if (!r) { hata = tk; return; }
          const s = r[1] ? +r[1] : varsS; const b = +r[2], t = r[3] ? +r[3] : b; const sr = SUR()[s - 1];
          if (!sr || b < 1 || t < b || t > sr.ayet) { hata = tk; return; }
          if (!bySure.has(s)) bySure.set(s, []); bySure.get(s).push({ bas: b, bit: t, konu: '' });
        });
        if (hata || !bySure.size) { toast('Aralık anlaşılamadı: ' + (hata || m)); return; }
        menu('Türü nedir?', Object.keys(TUR).map((k) => ({ t: TUR[k][0], f: () => { bySure.forEach((ks, s) => D().ek.push({ id: yeniId('ke'), s, ad, tur: k, kumeler: ks, g: Date.now() })); ksKaydet(); yenile(); toast('Kıssa eklendi.'); } })));
      }); });
  }

  // ── Sekme ──
  const DURUM = { mod: 'sure', tur: '', q: '' };
  function sekme(g) {
    const w = el('div', 'kd-sayfa at-pad'); g.appendChild(w);
    w.appendChild(el('div', 'kd-etk kd-etk-bakir', '📜 KISSALAR'));
    const h = el('h1', 'kd-baslik'); h.appendChild(document.createTextNode('Sûre sûre ')); h.appendChild(el('em', 'kd-vur', 'kıssalar')); w.appendChild(h);
    const alt = el('p', 'kd-alt', ''); w.appendChild(alt);
    const ara = el('input', 'kd-sec-ara'); ara.type = 'search'; ara.placeholder = 'Kıssa, kişi veya sûre ara…'; ara.value = DURUM.q; w.appendChild(ara);
    const st = el('div', 'at-wrap at-filtre'); w.appendChild(st);
    const sayi = el('div', 'kd-ipucu'); w.appendChild(sayi); const kap = el('div', 'ks-kap'); w.appendChild(kap);
    const ekb = el('button', 'kd-btn kd-btn-vurgu', '＋ Kıssa ekle'); ekb.onclick = () => ekle(0, ciz); w.appendChild(ekb);
    const gz = el('div', 'ks-gizli'); w.appendChild(gz);
    const acikG = new Set();
    const cipler = () => { st.innerHTML = '';
      [['sure', 'Sûreye göre'], ['kissa', 'Kıssaya göre']].forEach(([v, t]) => { const b = el('button', 'at-cip' + (DURUM.mod === v ? ' on' : ''), t); b.onclick = () => { DURUM.mod = v; cipler(); ciz(); }; st.appendChild(b); });
      st.appendChild(el('span', 'at-ayir', '|'));
      [['', 'Tümü'], ['p', 'Peygamber'], ['d', 'Diğer'], ['s', 'Siyer']].forEach(([v, t]) => { const b = el('button', 'at-cip' + (DURUM.tur === v ? ' on' : ''), t); b.onclick = () => { DURUM.tur = v; cipler(); ciz(); }; st.appendChild(b); }); };
    const kel = (t, q) => (' ' + f2(t)).includes(' ' + q); // kelime başı eşleşmesi ("hud" → Uhud/Hudeybiye'yi getirmesin)
    const uyar = (e, q) => (!DURUM.tur || e.tur === DURUM.tur) && (!q || kel(e.ad, q) || kel(sureAd(e.s), q) || String(e.s) === q || e.kumeler.some((c) => kel(c.konu || '', q)));
    function satir(e) {
      const b = el('div', 'ks-satir'); b.style.setProperty('--kr', TUR[e.tur][1]);
      const t = el('button', 'ks-tik'); t.appendChild(el('span', 'ks-nokta')); const m = el('span', 'ks-m'); m.appendChild(el('span', 'ks-ad', e.ad));
      m.appendChild(el('span', 'ks-ara', e.s + ':' + aralikMetni(e.kumeler) + ' · ' + ayetSay(e.kumeler) + ' âyet' + (e.kumeler.length > 1 ? ' · ' + e.kumeler.length + ' küme' : '') + (e.ek ? ' · ✍ senin eklediğin' : ''))); t.appendChild(m); t.onclick = () => acTek(e); b.appendChild(t);
      const y = el('button', 'ks-yon', '⋯'); y.onclick = (ev) => { ev.stopPropagation(); yonet(e, ciz); }; b.appendChild(y); return b;
    }
    function ciz() {
      kap.innerHTML = ''; const q = f2(ara.value.trim()); DURUM.q = ara.value; const tum = liste(); const L = tum.filter((e) => uyar(e, q));
      const sS = new Set(tum.map((e) => e.s)).size;
      alt.textContent = 'Konu dağılımı kümelerinden otomatik çıkarılmış taslak: ' + tum.length + ' kıssa · ' + sS + ' sûre. Yanlış eşleşmeyi ⋯ ile gizle, eksik kıssayı ＋ ile ekle; dokununca Konu Dosyası açılır.';
      if (DURUM.mod === 'sure') {
        const by = new Map(); L.forEach((e) => { if (!by.has(e.s)) by.set(e.s, []); by.get(e.s).push(e); });
        sayi.textContent = by.size + ' sûrede ' + L.length + ' kıssa';
        by.forEach((es, s) => {
          const kt = el('article', 'at-sure ks-sure'); kt.style.setProperty('--ps', ['#d6dbee', '#ecd3dc', '#e6dfc3', '#d0dccf', '#e9d9c8', '#d5e3e6', '#e4d3ea', '#dde6c9'][(s - 1) % 8]);
          const ust = el('div', 'ks-sure-ust'); ust.appendChild(el('span', 'at-no', String(s))); const m = el('span', 'at-sure-m'); m.appendChild(el('span', 'kd-h at-sure-ad', sureAd(s))); m.appendChild(el('span', 'at-sure-alt', (SUR()[s - 1] ? SUR()[s - 1].tip + ' · ' + SUR()[s - 1].ayet + ' âyet · ' : '') + es.length + ' kıssa')); ust.appendChild(m);
          if (window.SureSayfa) { const sb = el('button', 'kd-mini', '🪪'); sb.title = 'Sûre sayfası'; sb.onclick = () => window.SureSayfa.ac(s); ust.appendChild(sb); }
          const pb = el('button', 'kd-mini', '＋'); pb.title = 'Bu sûreye kıssa ekle'; pb.onclick = () => ekle(s, ciz); ust.appendChild(pb);
          kt.appendChild(ust); es.forEach((e) => kt.appendChild(satir(e))); kap.appendChild(kt);
        });
      } else {
        const by = new Map(); L.forEach((e) => { if (!by.has(e.g)) by.set(e.g, []); by.get(e.g).push(e); });
        const sira = FIG.map((F) => F[0]); const gruplar = [...by.entries()].sort((a, b) => { const ia = sira.indexOf(a[0]), ib = sira.indexOf(b[0]); return (ia < 0 ? 999 : ia) - (ib < 0 ? 999 : ib); });
        sayi.textContent = gruplar.length + ' kıssa / kişi';
        gruplar.forEach(([gk, es]) => {
          const e0 = es[0]; const kt = el('article', 'ks-grup'); kt.style.setProperty('--kr', TUR[e0.tur][1]);
          const ust = el('button', 'ks-grup-ust'); const m = el('span', 'at-sure-m'); m.appendChild(el('span', 'kd-h at-sure-ad', e0.ad)); const top = es.reduce((t, e) => t + ayetSay(e.kumeler), 0);
          m.appendChild(el('span', 'at-sure-alt', TUR[e0.tur][0] + ' · ' + es.length + ' sûre · ' + top + ' âyet')); ust.appendChild(m); ust.appendChild(el('span', 'kd-ok', acikG.has(gk) ? '▾' : '▸'));
          ust.onclick = () => { if (acikG.has(gk)) acikG.delete(gk); else acikG.add(gk); ciz(); }; kt.appendChild(ust);
          if (acikG.has(gk)) {
            const ic = el('div', 'ks-grup-ic');
            es.forEach((e) => { const sr = el('div', 'ks-satir'); sr.style.setProperty('--kr', TUR[e.tur][1]); const t = el('button', 'ks-tik'); t.appendChild(el('span', 'ks-nokta')); const mm = el('span', 'ks-m'); mm.appendChild(el('span', 'ks-ad', sureAd(e.s) + ' ' + e.s)); mm.appendChild(el('span', 'ks-ara', e.s + ':' + aralikMetni(e.kumeler) + ' · ' + ayetSay(e.kumeler) + ' âyet')); t.appendChild(mm); t.onclick = () => acTek(e); sr.appendChild(t); const y = el('button', 'ks-yon', '⋯'); y.onclick = (ev) => { ev.stopPropagation(); yonet(e, ciz); }; sr.appendChild(y); ic.appendChild(sr); });
            if (es.length > 1) { const tb = el('button', 'kd-mini kd-mini-vurgu', '📑 Hepsini tek dosyada aç'); tb.onclick = () => acGrup(es, 'kg-' + gk, e0.ad, e0.kel); ic.appendChild(tb); }
            kt.appendChild(ic);
          }
          kap.appendChild(kt);
        });
      }
      // gizlenenler
      gz.innerHTML = ''; const gizli = liste(true).filter((e) => e.gizli);
      if (gizli.length) { const ub = el('button', 'kd-mini', (acikG.has('__g') ? '▾ ' : '▸ ') + '🙈 Gizlenenler (' + gizli.length + ')'); ub.onclick = () => { if (acikG.has('__g')) acikG.delete('__g'); else acikG.add('__g'); ciz(); }; gz.appendChild(ub);
        if (acikG.has('__g')) gizli.forEach((e) => { const r = el('div', 'ks-gizli-s'); r.appendChild(el('span', '', e.ad + ' · ' + sureAd(e.s) + ' ' + e.s + ':' + aralikMetni(e.kumeler))); const gb = el('button', 'kd-mini', '↩ Geri al'); gb.onclick = () => { delete D().gizli[e.id]; ksKaydet(); ciz(); }; r.appendChild(gb); gz.appendChild(r); }); }
    }
    ara.oninput = ciz; cipler(); ciz();
  }

  window.Atlas.sekmeEkle('kissa', '📜 Kıssa', (g) => sekme(g));
  window.Kissa = { liste, sureIcin, tespit, ac: acTek, aralikMetni, ayetSay, _kel: () => FIG.reduce((a, F) => a.concat(F[4]), []) };
})();
