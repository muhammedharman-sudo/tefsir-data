// ════════════════════════════════════════════════════════════════
//  KONU DOSYASI — bir kavramı (veya kıssayı) tek, aşağı kayan, düzenlenebilir sayfada toplar.
//  Otomatik taslak: kavramın başlıkları → bloklar; her blokta âyet kartları (Arapça + meal), âlim görüşleri (tablo + özet),
//  kitaplardan pasajlar (ters indeks), kavram makaleleri, anahtar kelime kartları, kendi kutuların.
//  Düzen kavramın içinde saklanır (kavram.dosya) → mevcut 'kavramlar_v1' + GitHub 'data/kavramlar.json' senkronu geçerli.
//  Kaynak metinlere (kitap/tefsir/meal) DOKUNMAZ; alıntılar yalnız seçilen metnin kopyasıdır.
//  Gerekir: 9d-kavram-tefsiri.js (window.KutKavram._h), 9-kitap-baglanti.js (KutAra)
// ════════════════════════════════════════════════════════════════
(function () {
  'use strict';
  const KV = () => window.KutKavram;
  const KA = () => window.KutAra;
  const H = () => (KV() && KV()._h) || {};

  function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined && text !== null) e.textContent = text; return e; }
  const toast = (m) => { try { KA().toast(m); } catch (e) {} };
  const kisalt = (t, n) => { t = String(t || ''); return t.length > n ? t.slice(0, n).trimEnd() + '…' : t; };
  const lsOku = (k, v) => { try { const x = localStorage.getItem(k); return x === null ? v : JSON.parse(x); } catch (e) { return v; } };
  const lsYaz = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const yeniId = (p) => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  const sureAd = (s) => (typeof SURELER !== 'undefined' && SURELER[s - 1]) ? SURELER[s - 1].isim : String(s);
  const soru = (m, ilk, cb) => { if (H().soru) H().soru(m, ilk, cb); else { const v = prompt(m, ilk || ''); if (v !== null) cb(v); } };
  const onay = (m, cb, ad) => { if (window.NotSayfa && window.NotSayfa.onay) window.NotSayfa.onay(m, cb, ad || 'Evet'); else if (confirm(m)) cb(); };
  const roman = (n) => { let s = ''; [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']].forEach(([v, r]) => { while (n >= v) { s += r; n -= v; } }); return s || String(n); };
  const RENK = ['#b5622a', '#2f7d6d', '#5b6fb0', '#a8506a', '#7a5ea8', '#3f8f4f', '#c0663a', '#3a8aa8'];

  // *vurgu* → bakır kalın italik
  function zengin(kap, t) {
    String(t || '').split(/(\*[^*]+\*)/).forEach((p) => {
      if (!p) return;
      if (/^\*[^*]+\*$/.test(p)) kap.appendChild(el('em', 'kd-vur', p.slice(1, -1))); else kap.appendChild(document.createTextNode(p));
    });
    return kap;
  }

  // ── Düzen verisi ────────────────────────────────────────────
  function kos(liste) { // sıralı âyet anahtarlarını ardışık parçalara böl
    const runs = [];
    liste.forEach((x) => {
      const [s, a] = H().parca(x); const son = runs[runs.length - 1];
      if (son && son.s === s && a === son.b + 1) { son.b = a; son.l.push(x); } else runs.push({ s, a, b: a, l: [x] });
    });
    return runs;
  }
  const runAd = (r) => sureAd(r.s) + ' ' + r.s + ':' + r.a + (r.b > r.a ? '–' + r.b : '');

  function dosyaKur(k) {
    const h = H(); let D = k.dosya; let degisti = false;
    if (!D || D.v !== 1) {
      degisti = true;
      D = k.dosya = { v: 1, baslik: k.ad, alt: '', bolumler: [], kirmizi: {}, kartlar: [], alintilar: [], gizliAyet: [] };
      const sr = lsOku('kv_sira', 'mushaf') === 'nuzul' ? h.nuzulSirala : h.sirala;
      k.basliklar.forEach((b) => {
        if (!b.ayetler.length) return;
        if (b.id === 'genel') kos(h.sirala(b.ayetler)).forEach((r, i) => D.bolumler.push({ id: 'bl-genel-' + i, tip: 'blok', baslik: runAd(r), ayetler: r.l, bid: 'genel' }));
        else D.bolumler.push({ id: 'bl-' + b.id, tip: 'blok', baslik: b.ad, ayetler: sr(b.ayetler), bid: b.id });
      });
    }
    D.kirmizi = D.kirmizi || {}; D.kartlar = D.kartlar || []; D.alintilar = D.alintilar || []; D.gizliAyet = D.gizliAyet || [];
    // kavrama sonradan eklenen âyetler → "Yeni eklenenler" bloğu
    const tum = new Set(KV().tumAyetler(k)); const var_ = new Set();
    D.bolumler.forEach((b) => { if (b.tip === 'blok') b.ayetler.forEach((x) => var_.add(x)); });
    const giz = new Set(D.gizliAyet);
    const eksik = h.sirala([...tum].filter((x) => !var_.has(x) && !giz.has(x)));
    if (eksik.length) {
      let y = D.bolumler.find((b) => b.id === 'bl-yeni');
      if (!y) { y = { id: 'bl-yeni', tip: 'blok', baslik: 'Yeni eklenenler', ayetler: [], bid: 'genel' }; D.bolumler.push(y); }
      y.ayetler = h.sirala([...y.ayetler, ...eksik]); degisti = true;
    }
    return { D, degisti };
  }

  // ════════════════════════════════════════════════════════════
  //  SAYFA
  // ════════════════════════════════════════════════════════════
  function ac(id, opts) {
    const gecici = !!(opts && opts.k);
    const k = gecici ? opts.k : (KV() && KV().canli().find((x) => x.id === id));
    if (!k) { toast('Kavram bulunamadı.'); return; }
    if (!KA() || !H().parca) { toast('Gerekli modüller yüklenmedi.'); return; }
    const kur = dosyaKur(k); const D = kur.D;
    if (gecici) { if (opts.baslik) D.baslik = opts.baslik; if (opts.alt) D.alt = opts.alt; if (opts.blokBaslik && D.bolumler[0]) D.bolumler[0].baslik = opts.blokBaslik; }
    const S = KA().sayfa('📑 Konu Dosyası', true); S.ov.classList.add('kd-ov');
    const g = S.govde; g.classList.add('kd-root');
    const ctx = { k, D, duzen: false, io: null, TC: {}, hazir: null, acikAlim: new Set(), bolAcik: new Set(), secAlim: {}, fs: Math.min(1.5, Math.max(0.85, +lsOku('kd_fs', 1) || 1)) };
    const degis = () => { if (!gecici) KV().kaydet(k); };
    const kapaliTum = lsOku('kd_kapali', {}); const kapali = new Set(kapaliTum[k.id] || []);
    const kapaliYaz = () => { kapaliTum[k.id] = [...kapali]; lsYaz('kd_kapali', kapaliTum); };

    const tef = (s, a) => ctx.TC[s + ':' + a] || (ctx.TC[s + ':' + a] = (function () { try { return H().tefsirMetinleri(s, a); } catch (e) { return []; } })());
    ctx.tef = tef;
    ctx.tefHazir = () => {
      if (ctx.hazir) return ctx.hazir;
      ctx.hazir = (async () => {
        const sures = [...new Set(KV().tumAyetler(k).map((x) => H().parca(x)[0]))];
        try { await H().kaynaklarBekle(); await H().tefsirHazirla(sures); } catch (e) {}
      })();
      return ctx.hazir;
    };

    // Üst çubuk düğmeleri
    const duzB = el('button', 'kb-mini', '✏️ Düzenle'); duzB.onclick = () => { ctx.duzen = !ctx.duzen; duzB.textContent = ctx.duzen ? '✓ Bitti' : '✏️ Düzenle'; duzB.classList.toggle('kb-mini-vurgu', ctx.duzen); ciz(); };
    if (!gecici) S.ek.appendChild(duzB);
    if (gecici && opts.dugmeler) opts.dugmeler.forEach((d) => { const b = el('button', 'kb-mini', d.t); b.onclick = () => d.f(S); S.ek.appendChild(b); });
    S.baslikEl.textContent = '📑 ' + kisalt(k.ad, 28);

    // Yüzen A− A+ ↑
    const yuzen = el('div', 'kd-yuzen');
    const fsUyg = () => { g.style.setProperty('--kd-fs', String(ctx.fs)); lsYaz('kd_fs', ctx.fs); };
    const kucult = el('button', 'kd-yz-b', 'A−'); kucult.onclick = () => { ctx.fs = Math.max(0.85, +(ctx.fs - 0.1).toFixed(2)); fsUyg(); };
    const buyut = el('button', 'kd-yz-b', 'A+'); buyut.onclick = () => { ctx.fs = Math.min(1.5, +(ctx.fs + 0.1).toFixed(2)); fsUyg(); };
    const yukari = el('button', 'kd-yz-b kd-yz-yukari', '↑'); yukari.onclick = () => g.scrollTo({ top: 0, behavior: 'smooth' });
    yuzen.appendChild(kucult); yuzen.appendChild(buyut); yuzen.appendChild(yukari); S.ov.appendChild(yuzen); fsUyg();

    // Bölüm başlığı (ÂLİM GÖRÜŞLERİ / KİTAPLARDAN / MAKALELER) açılır-kapanır olur; KAPALI başlar.
    // Kullanıcının seçtiği alıntılar (.kd-qgrup) kapalıyken de görünür kalır.
    function sarmala(kap, key) {
      const bas = kap.querySelector(':scope > .kd-alt-bas'); if (!bas) return;
      const qg = kap.querySelector(':scope > .kd-qgrup');
      const ic = el('div', 'kd-bol-ic'); [...kap.children].forEach((c) => { if (c !== bas && c !== qg && c !== ic) ic.appendChild(c); });
      if (!ic.children.length) return;
      kap.appendChild(ic);
      const ok = el('span', 'kd-bol-ok'); bas.appendChild(ok); bas.classList.add('kd-alt-tik');
      const goster = () => { const a = ctx.bolAcik.has(key); ic.hidden = !a; ok.textContent = a ? '▾ kapat' : '▸ aç'; };
      bas.onclick = () => { if (ctx.bolAcik.has(key)) ctx.bolAcik.delete(key); else ctx.bolAcik.add(key); goster(); };
      goster();
    }
    function tembel(kap, yap) {
      const ph = el('div', 'kd-yukleniyor', '…'); kap.appendChild(ph);
      kap._yap = () => { kap._yap = null; ph.remove(); Promise.resolve().then(() => yap(kap)).then(() => { if (kap._sar) sarmala(kap, kap._sar); }).catch((e) => { kap.appendChild(el('div', 'kut-yardim', 'Yüklenemedi: ' + (e && e.message ? e.message : e))); }); };
      if (ctx.io) ctx.io.observe(kap); else kap._yap();
    }

    // ── Kapak ──
    function kapakCiz(w) {
      const ayetSay = new Set(); D.bolumler.forEach((b) => { if (b.tip === 'blok') b.ayetler.forEach((x) => ayetSay.add(x)); });
      const bloklar = D.bolumler.filter((b) => b.tip === 'blok');
      const kap = el('header', 'kd-kapak');
      kap.appendChild(el('div', 'kd-etk kd-etk-bakir', (k.emoji || '🧩') + ' KONU DOSYASI'));
      const h1 = el('h1', 'kd-baslik'); zengin(h1, D.baslik || k.ad); kap.appendChild(h1);
      const alt = el('p', 'kd-alt'); alt.textContent = D.alt || ''; if (!D.alt) alt.style.display = ctx.duzen ? '' : 'none'; if (!D.alt && ctx.duzen) alt.textContent = '（alt başlık yazmak için ✎）'; kap.appendChild(alt);
      if (ctx.duzen) {
        const bd = el('div', 'kd-arac');
        const b1 = el('button', 'kd-mini', '✎ Başlık'); b1.onclick = () => soru('Başlık (bir kelimeyi *yıldız* içine alırsan bakır italik olur):', D.baslik || k.ad, (v) => { D.baslik = String(v || '').trim() || k.ad; degis(); ciz(); });
        const b2 = el('button', 'kd-mini', '✎ Alt başlık'); b2.onclick = () => soru('Alt başlık / kısa tanıtım:', D.alt || '', (v) => { D.alt = String(v || '').trim(); degis(); ciz(); });
        bd.appendChild(b1); bd.appendChild(b2); kap.appendChild(bd);
      }
      const st = el('div', 'kd-stat');
      const pill = (t, id) => { const p = el('span', 'kd-pill', t); if (id) p.id = id; st.appendChild(p); return p; };
      pill(ayetSay.size + ' âyet'); pill(bloklar.length + ' blok');
      const kitapSay = (k.kitapRefs || []).length + (k.makaleRefs || []).length; if (kitapSay) pill(kitapSay + ' pasaj');
      if (D.alintilar.length) pill(D.alintilar.length + ' alıntı'); if (D.kartlar.length) pill(D.kartlar.length + ' kelime kartı');
      const alimPil = pill('', 'kd-alim-say'); alimPil.style.display = 'none';
      kap.appendChild(st);
      ctx.tefHazir().then(() => {
        const al = new Set(); ayetSay.forEach((x) => { const [s, a] = H().parca(x); tef(s, a).forEach((t) => al.add(t.alim)); });
        if (al.size && alimPil.isConnected) { alimPil.textContent = al.size + ' âlim'; alimPil.style.display = ''; }
      });
      if (bloklar.length > 1) {
        const ic = el('nav', 'kd-ic'); ic.appendChild(el('div', 'kd-etk', 'İÇİNDEKİLER'));
        const sat = el('div', 'kd-ic-satir');
        bloklar.forEach((b, i) => { const c = el('button', 'kd-ic-cip'); c.appendChild(el('b', '', roman(i + 1))); c.appendChild(document.createTextNode(' ' + kisalt(String(b.baslik).replace(/\*/g, ''), 26))); c.onclick = () => { const e = g.querySelector('[data-bl="' + b.id + '"]'); if (e) g.scrollTo({ top: e.offsetTop - 8, behavior: 'smooth' }); }; sat.appendChild(c); });
        ic.appendChild(sat); kap.appendChild(ic);
      }
      if (opts && opts.ekKapak) { try { opts.ekKapak(kap, ctx); } catch (e) {} }
      kap.appendChild(el('div', 'kd-ipucu', gecici ? 'Geçici görünüm: kırmızı kelime ve alıntılar kaydedilmez. Kalıcı olsun dersen 📑 Konu dosyası yap.' : 'İpucu: Arapça kelimeye dokununca kırmızı olur; 🔑 ile kelime kartına dönüşür. ✂ ile tefsirden istediğin yeri alıntılarsın.'));
      w.appendChild(kap);
    }

    // ── Ayet kartı ──
    function ayetKarti(blok, x) {
      const [s, a] = H().parca(x); const m = H().ayetMetni(s, a);
      const c = el('div', 'kd-ayet'); const ust = el('div', 'kd-ayet-ust');
      const no = el('button', 'kd-ayet-no', H().ayetAd(x)); no.onclick = () => H().ayetAc(x); ust.appendChild(no);
      if (ctx.duzen) { const sil = el('button', 'kd-mini kd-sil', '✕'); sil.title = 'Âyeti çıkar'; sil.onclick = () => ayetCikar(blok, x); ust.appendChild(sil); }
      c.appendChild(ust);
      const alt = el('div', 'kd-ayet-alt');
      const altCiz = () => {
        alt.innerHTML = '';
        if ((D.kirmizi[x] || []).length) { const kb = el('button', 'kd-mini kd-kart-yap', '🔑 Kelime kartı yap'); kb.onclick = () => kartYap(blok, x); alt.appendChild(kb); }
      };
      if (m.ar) {
        const ar = el('div', 'kd-ar'); ar.dir = 'rtl'; ar.lang = 'ar';
        const isr = new Set(D.kirmizi[x] || []); let i = 0;
        m.ar.split(/(\s+)/).forEach((tok) => {
          if (!tok) return;
          if (/^\s+$/.test(tok)) { ar.appendChild(document.createTextNode(tok)); return; }
          const sp = el('span', 'kd-w' + (isr.has(i) ? ' kd-kirmizi' : ''), tok); sp.dataset.i = String(i); ar.appendChild(sp); i++;
        });
        ar.addEventListener('click', (e) => {
          const w = e.target.closest('.kd-w'); if (!w) return;
          try { if (String(window.getSelection && window.getSelection()).length) return; } catch (er) {}
          const n = +w.dataset.i; const set = new Set(D.kirmizi[x] || []);
          if (set.has(n)) set.delete(n); else set.add(n);
          if (set.size) D.kirmizi[x] = [...set].sort((p, q) => p - q); else delete D.kirmizi[x];
          w.classList.toggle('kd-kirmizi'); degis(); altCiz();
        });
        c.appendChild(ar);
      }
      if (m.meal) { const mv = el('div', 'kd-meal'); if (H().mealYaz) H().mealYaz(mv, m.meal, H().dnGizli()); else mv.textContent = m.meal; c.appendChild(mv); }
      else if (!m.ar) c.appendChild(el('div', 'kd-meal', 'Meal/Arapça yüklenmemiş; âyet ekranından açabilirsin.'));
      altCiz(); c.appendChild(alt);
      return c;
    }
    function kartYap(blok, x) {
      const [s, a] = H().parca(x); const m = H().ayetMetni(s, a); const idx = D.kirmizi[x] || []; if (!idx.length || !m.ar) return;
      const toks = m.ar.split(/\s+/).filter(Boolean); const sec = idx.map((i) => toks[i]).filter(Boolean); if (!sec.length) return;
      const ar = sec.join(' ');
      if (D.kartlar.some((z) => z.blok === blok.id && z.x === x && z.ar === ar)) { toast('Bu kelime kartı zaten var.'); return; }
      const veri = (typeof KELIME_MEALI_VERI !== 'undefined' && KELIME_MEALI_VERI[x]) || [];
      const anlam = [], kok = [], kokAnlam = [];
      sec.forEach((t) => { const e = veri.find((y) => y.a && H().arSade(y.a) === H().arSade(t)); if (!e) return; if (e.m && !anlam.includes(e.m)) anlam.push(e.m); if (e.rr && !kok.includes(e.rr)) { kok.push(e.rr); if (e.rm) kokAnlam.push(e.rm); } });
      D.kartlar.push({ id: yeniId('kk'), blok: blok.id, x, ar, anlam: anlam.join(' · '), kok: kok.join(' · '), kokAnlam: kokAnlam.join(' · '), veri: !!(anlam.length || kok.length), not: '', ts: Date.now() });
      degis(); toast('Kelime kartı eklendi.'); ciz();
    }
    function kelimeKarti(z) {
      const c = el('div', 'kd-kk'); const ar = el('div', 'kd-kk-ar', z.ar); ar.dir = 'rtl'; ar.lang = 'ar'; c.appendChild(ar);
      const et = []; if (z.kok) et.push('Kök: ' + z.kok); if (z.kokAnlam) et.push('“' + z.kokAnlam + '”'); et.push(H().ayetAd(z.x));
      c.appendChild(el('div', 'kd-kk-et', et.join(' · ')));
      if (z.anlam) c.appendChild(el('div', 'kd-kk-an', z.anlam + (z.veri ? '' : '')));
      if (z.not) { const n = el('div', 'kd-kk-not'); zengin(n, z.not); c.appendChild(n); }
      if (z.veri) c.appendChild(el('div', 'kd-kk-kay', 'anlam ve kök: uygulamadaki kelime meali verisinden'));
      const is = el('div', 'kd-arac');
      const e1 = el('button', 'kd-mini', '✎ Anlam'); e1.onclick = () => soru('Kelimenin anlamı:', z.anlam || '', (v) => { z.anlam = String(v || '').trim(); z.veri = false; degis(); ciz(); });
      const e2 = el('button', 'kd-mini', '✎ Not'); e2.onclick = () => soru('Kelime notu (*vurgu* kullanabilirsin):', z.not || '', (v) => { z.not = String(v || '').trim(); degis(); ciz(); });
      const e3 = el('button', 'kd-mini kd-sil', '🗑'); e3.onclick = () => onay('Bu kelime kartı silinsin mi?', () => { D.kartlar = D.kartlar.filter((y) => y.id !== z.id); degis(); ciz(); }, 'Sil');
      is.appendChild(e1); is.appendChild(e2); is.appendChild(e3); c.appendChild(is);
      return c;
    }

    // ── Âlim görüşleri ──
    function altBas(t, say) { const b = el('div', 'kd-alt-bas'); b.appendChild(el('span', 'kd-etk', t)); if (say !== undefined) b.appendChild(el('span', 'kd-sayi', String(say))); return b; }
    const qEt = (q) => {
      if (q.tur === 'kitap') return '📘 ' + (q.kad || 'Kitap') + (q.yol ? ' · ' + q.yol : '');
      if (q.tur === 'makale') return '📰 ' + (q.kad || 'Makale') + (q.yol ? ' · ' + q.yol : '');
      return (H().alimAd ? H().alimAd(q.alim) : q.alim) + ' · ' + H().ayetAd(q.s + ':' + q.a);
    };
    function alintiKarti(q) {
      const c = el('blockquote', 'kd-alinti' + (q.tur === 'makale' ? ' kd-makale' : q.tur === 'kitap' ? ' kd-kitap' : ''));
      c.appendChild(el('div', 'kd-alinti-et', qEt(q)));
      const adl = el('div', 'mb-adlar'); c.appendChild(adl);
      const govde = el('div', 'kd-alinti-t'); c.appendChild(govde);
      const MB = window.MetinBicim; let bicimModu = false;
      const is = el('div', 'kd-arac'); c.appendChild(is);
      function yaz() {
        govde.innerHTML = ''; adl.innerHTML = ''; is.innerHTML = '';
        if (MB && !q.ham) {
          govde.classList.add('mb-duzenli');
          const r = MB.dom(govde, q.sel, { bc: q.bc || {}, duzen: bicimModu, onbc: (i, k) => { q.bc = q.bc || {}; q.bc[i] = k; degis(); yaz(); } });
          if (r.adlar && r.adlar.length) { adl.appendChild(el('span', 'mb-adlar-et', 'GEÇEN ADLAR')); r.adlar.slice(0, 8).forEach((x) => adl.appendChild(el('span', 'mb-adlar-c', x))); }
        } else { govde.classList.remove('mb-duzenli'); govde.textContent = '“' + q.sel + '”'; }
        if (MB) { const hb = el('button', 'kd-mini', q.ham ? '✨ Düzenli görünüm' : '📄 Ham metin'); hb.onclick = () => { q.ham = !q.ham; bicimModu = false; degis(); yaz(); }; is.appendChild(hb);
          if (!q.ham) { const bb = el('button', 'kd-mini' + (bicimModu ? ' kd-mini-vurgu' : ''), bicimModu ? '✓ Biçim bitti' : '🎨 Biçim'); bb.onclick = () => { bicimModu = !bicimModu; yaz(); }; is.appendChild(bb); } }
        const du = el('button', 'kd-mini', '✎ Düzenle'); du.onclick = () => alintiDuzenle(q); is.appendChild(du);
        const x = el('button', 'kd-mini kd-sil', '✕ Çıkar'); x.onclick = () => onay('Bu alıntı çıkarılsın mı?', () => { D.alintilar = D.alintilar.filter((y) => y.id !== q.id); degis(); ciz(); }, 'Çıkar'); is.appendChild(x);
      }
      yaz(); return c;
    }
    // Kendi alıntını düzenle (kaynak kitaptaki metne dokunulmaz; yalnız senin seçtiğin alıntı değişir, ilk hali q.orj'de saklanır)
    function alintiDuzenle(q) {
      const P = KA().sayfa('✎ Alıntıyı düzenle', true); P.ov.classList.add('kd-ov', 'kd-sec-ov');
      P.govde.appendChild(el('div', 'kd-etk kd-etk-bakir', qEt(q)));
      const ta = document.createElement('textarea'); ta.className = 'ks-girdi ks-alan'; ta.rows = 14; ta.value = q.sel; P.govde.appendChild(ta);
      P.govde.appendChild(el('div', 'kd-ipucu', 'Alıntının fazlasını/eksiğini düzeltebilirsin. İlk hâli saklanır; kaynak metin değişmez.'));
      const bar = el('div', 'kd-sec-bar'); const kb = el('button', 'kd-btn kd-btn-vurgu', '💾 Kaydet');
      kb.onclick = () => { const t = ta.value.trim(); if (!t) { toast('Alıntı boş olamaz.'); return; } if (t !== q.sel) { if (q.orj === undefined) q.orj = q.sel; q.sel = t; q.dz = Date.now(); q.bc = {}; degis(); } P.kapat(); ciz(); };
      bar.appendChild(kb); if (q.orj !== undefined && q.orj !== q.sel) { const gb = el('button', 'kd-btn', '↩ İlk hâline dön'); gb.onclick = () => { ta.value = q.orj; }; bar.appendChild(gb); }
      P.ov.querySelector('.kb-panel').appendChild(bar);
    }
    function alintiEkleyici(blok, bilgi, P) {
      return (t) => { t = String(t || '').trim(); if (!t) { toast('Önce metinden bir yer seç.'); return false; }
        const q = { id: yeniId('aq'), blok: blok.id, sel: t, ts: Date.now() };
        ['tur', 'alim', 's', 'a', 'kad', 'yol', 'url', 'pi', 'mid'].forEach((f) => { if (bilgi[f] !== undefined) q[f] = bilgi[f]; });
        D.alintilar.push(q); ctx.bolAcik.add(blok.id + '|' + (q.tur === 'kitap' ? 'kitap' : q.tur === 'makale' ? 'makale' : 'alim')); degis(); P.kapat(); toast('Alıntı eklendi.'); ciz(); return true; };
    }
    // Kitap için: âyetin geçtiği KONU (başlık bölümü) açılır; üst konulara ve kitabın tamamına genişletilebilir.
    function kapsamlar(ayr, pi) {
      const hs = ayr.heads || [], n = ayr.paras.length, liste = [];
      let h = null; for (let i = 0; i < hs.length; i++) { if (hs[i].pi <= pi) h = hs[i]; else break; }
      let lv = h ? h.lv : 0, cur = h;
      while (cur) {
        let bit = n - 1; for (const x of hs) { if (x.pi > cur.pi && x.lv <= cur.lv) { bit = x.pi - 1; break; } }
        liste.push({ ad: cur.t, bas: cur.pi, bit });
        let ust = null; for (let j = hs.indexOf(cur) - 1; j >= 0; j--) { if (hs[j].lv < cur.lv) { ust = hs[j]; break; } }
        cur = ust;
      }
      liste.push({ ad: 'Kitabın tamamı', bas: 0, bit: n - 1, tam: true });
      return liste;
    }
    function kitapSecimPaneli(blok, ref, ayr) {
      const P = KA().sayfa('✂ Alıntı seç', true); P.ov.classList.add('kd-ov', 'kd-sec-ov');
      const bilgi = { tur: 'kitap', kad: ref.kad, yol: ref.yol || '', url: ref.url, pi: ref.pi, et: '📘 ' + ref.kad + (ref.yol ? ' · ' + ref.yol : '') };
      P.govde.appendChild(el('div', 'kd-etk kd-etk-bakir', bilgi.et));
      const KP = kapsamlar(ayr, ref.pi); let ks = 0, lo = 0, hi = 0, q = '';
      const kapBar = el('div', 'kd-sec-kap'); P.govde.appendChild(kapBar);
      const ara = el('input', 'kd-sec-ara'); ara.type = 'search'; ara.placeholder = 'Bu kapsamda ara…'; P.govde.appendChild(ara);
      const say = el('div', 'kd-ipucu'); P.govde.appendChild(say);
      const m = el('div', 'kd-sec-metin'); P.govde.appendChild(m);
      P.govde.appendChild(el('div', 'kd-ipucu', 'Metinde istediğin yeri parmağınla seç, sonra alttaki düğmeye bas. Sarı çizgili paragraf, âyete atıf yapılan yerdir.'));
      const P_ = ayr.paras, PEN = 60;
      function kapsamKur(i) { ks = i; const k = KP[i]; const ilk = Math.max(k.bas, ref.pi - 30), bit = Math.min(k.bit, ref.pi + 90); // çok uzun kapsamlarda âyetin çevresinden başla
        if (k.bit - k.bas <= 400) { lo = k.bas; hi = k.bit; } else { lo = ilk; hi = bit; } ciz(true); }
      function ciz(kay) {
        kapBar.innerHTML = '';
        KP.forEach((k, i) => { const b = el('button', 'kd-mini' + (i === ks ? ' kd-mini-vurgu' : ''), (i === 0 && !k.tam ? '📍 Bu konu: ' : k.tam ? '📖 ' : '▲ ') + (k.ad.length > 34 ? k.ad.slice(0, 33) + '…' : k.ad)); b.onclick = () => kapsamKur(i); kapBar.appendChild(b); });
        m.innerHTML = ''; const k = KP[ks]; let hedefEl = null;
        if (q) {
          let say_ = 0; for (let i = k.bas; i <= k.bit && say_ < 150; i++) { const p = P_[i]; if (p.k === 'p' && kkFold(p.t).includes(q)) { m.appendChild(el('p', 'kd-sec-p' + (i === ref.pi ? ' kd-sec-hedef' : ''), p.t)); say_++; } }
          say.textContent = say_ + ' paragraf bulundu' + (say_ >= 150 ? ' (ilk 150)' : '');
        } else {
          if (lo > k.bas) { const u = el('button', 'kd-mini', '▲ öncesini göster'); u.onclick = () => { lo = Math.max(k.bas, lo - PEN); ciz(); }; m.appendChild(u); }
          for (let i = lo; i <= hi; i++) { const p = P_[i]; if (!p) continue;
            const e = el(p.k === 'h' ? 'h4' : 'p', p.k === 'h' ? 'kd-sec-h' : 'kd-sec-p' + (i === ref.pi ? ' kd-sec-hedef' : ''), p.t); if (i === ref.pi) hedefEl = e; m.appendChild(e); }
          if (hi < k.bit) { const d = el('button', 'kd-mini', '▼ devamını göster'); d.onclick = () => { hi = Math.min(k.bit, hi + PEN); ciz(); }; m.appendChild(d); }
          say.textContent = (k.bit - k.bas + 1) + ' paragraf · ' + (k.tam ? 'kitabın tamamı' : 'konu: ' + k.ad);
        }
        if (kay && hedefEl) setTimeout(() => { try { hedefEl.scrollIntoView({ block: 'center' }); } catch (e) {} }, 60);
      }
      ara.oninput = () => { q = kkFold(ara.value.trim()); ciz(); };
      kapsamKur(0);
      const bar = el('div', 'kd-sec-bar'); const ekle = alintiEkleyici(blok, bilgi, P);
      const b1 = el('button', 'kd-btn kd-btn-vurgu', '📌 Seçili yeri ekle'); b1.onclick = () => { let t = ''; try { const sl = window.getSelection(); if (sl && sl.rangeCount && m.contains(sl.anchorNode)) t = String(sl); } catch (e) {} ekle(t); };
      bar.appendChild(b1); P.ov.querySelector('.kb-panel').appendChild(bar);
    }
    // bilgi: {tur:'tefsir'|'kitap'|'makale', et, alim?, s?, a?, kad?, yol?, url?, pi?, mid?}; uzun metinde parça parça + arama
    function secimPaneli(blok, bilgi, metin, ilkAra) {
      const P = KA().sayfa('✂ Alıntı seç', true); P.ov.classList.add('kd-ov', 'kd-sec-ov');
      P.govde.appendChild(el('div', 'kd-etk kd-etk-bakir', bilgi.et || ''));
      const m = el('div', 'kd-sec-metin'); const UZUN = String(metin).length > 5000;
      const parcalar = String(metin).split(/\n[ \t]*\n/).map((b) => b.replace(/\s*\n\s*/g, ' ').trim()).filter(Boolean);
      if (UZUN && parcalar.length > 1) {
        const fold = (t) => { try { return KA().fold(t); } catch (e) { return String(t).toLocaleLowerCase('tr'); } };
        const ara = el('input', 'kd-sec-ara'); ara.type = 'search'; ara.placeholder = 'Metinde ara (ör. Âd, Hûd)…'; ara.value = ilkAra || '';
        P.govde.appendChild(ara);
        const say = el('div', 'kd-ipucu'); P.govde.appendChild(say);
        let limit = 40;
        const doldur = () => {
          m.innerHTML = ''; const q = fold(ara.value.trim());
          const list = parcalar.filter((x) => !q || fold(x).includes(q));
          list.slice(0, limit).forEach((x) => m.appendChild(el('p', 'kd-sec-p', x)));
          say.textContent = list.length + ' / ' + parcalar.length + ' paragraf' + (list.length > limit ? ' (ilk ' + limit + ' gösteriliyor)' : '');
          if (list.length > limit) { const d = el('button', 'kd-mini', '＋ daha fazla'); d.onclick = () => { limit += 40; doldur(); }; m.appendChild(d); }
        };
        ara.oninput = () => { limit = 40; doldur(); }; doldur();
      } else { m.textContent = metin; }
      P.govde.appendChild(m);
      P.govde.appendChild(el('div', 'kd-ipucu', 'Metinde istediğin yeri parmağınla seç, sonra alttaki düğmeye bas.'));
      const bar = el('div', 'kd-sec-bar');
      const ekle = alintiEkleyici(blok, bilgi, P);
      const b1 = el('button', 'kd-btn kd-btn-vurgu', '📌 Seçili yeri ekle'); b1.onclick = () => { let t = ''; try { const sl = window.getSelection(); if (sl && sl.rangeCount && m.contains(sl.anchorNode)) t = String(sl); } catch (e) {} ekle(t); };
      bar.appendChild(b1);
      if (!UZUN) { const b2 = el('button', 'kd-btn', 'Tamamını ekle'); b2.onclick = () => ekle(metin); bar.appendChild(b2); }
      P.ov.querySelector('.kb-panel').appendChild(bar);
    }
    async function alimBolumu(kap, blok, ayetler) {
      await ctx.tefHazir(); kap.innerHTML = '';
      const M = new Map();
      ayetler.forEach((x) => {
        const [s, a] = H().parca(x);
        tef(s, a).forEach((t) => {
          let o = M.get(t.alim); if (!o) { o = { alim: t.alim, og: new Map() }; M.set(t.alim, o); }
          const kk = s + '|' + t.grup; let gg = o.og.get(kk); if (!gg) { gg = { s, a0: a, grup: t.grup, metin: t.metin, ay: [] }; o.og.set(kk, gg); }
          gg.ay.push(a);
        });
      });
      const Q = D.alintilar.filter((q) => q.blok === blok.id && (!q.tur || q.tur === 'tefsir'));
      if (!M.size && !Q.length) { kap.appendChild(altBas('ÂLİM GÖRÜŞLERİ', 0)); kap.appendChild(el('div', 'kut-yardim', 'Bu âyetler için yüklü tefsirlerde yorum bulunamadı.')); return; }
      kap.appendChild(altBas('ÂLİM GÖRÜŞLERİ', M.size));
      if (Q.length) {
        const qg = el('div', 'kd-qgrup'); kap.appendChild(qg);
        qg.appendChild(el('div', 'kd-alt-et', 'Seçtiğin alıntılar'));
        Q.forEach((q) => qg.appendChild(alintiKarti(q)));
        if (new Set(Q.filter((q) => q.alim).map((q) => q.alim)).size > 1) { // karşılaştırma tablosu (seçilen alıntılardan)
          qg.appendChild(el('div', 'kd-alt-et', 'Görüş karşılaştırması'));
          const tw = el('div', 'kd-tablo-kap'); const tb = el('table', 'kd-tablo');
          const th = el('tr'); th.appendChild(el('th', '', 'Âlim')); th.appendChild(el('th', '', 'Seçilen görüş')); tb.appendChild(th);
          const grup = new Map(); Q.filter((q) => q.alim).forEach((q) => { if (!grup.has(q.alim)) grup.set(q.alim, []); grup.get(q.alim).push(q); });
          grup.forEach((l, alim) => { const tr = el('tr'); tr.appendChild(el('td', 'kd-td-alim', H().alimAd ? H().alimAd(alim) : alim)); const td = el('td'); l.forEach((q) => td.appendChild(el('div', 'kd-td-metin', kisalt(q.sel, 220)))); tr.appendChild(td); tb.appendChild(tr); });
          tw.appendChild(tb); qg.appendChild(tw);
        }
      }
      if (!M.size) return;
      // âlim × âyet tablosu: noktaya dokun → o âlimin o âyetteki yorumu altta açılır; başka noktaya dokunursan o gelir
      kap.appendChild(el('div', 'kd-alt-et', 'Hangi âlim hangi âyeti yorumlamış? Noktaya dokun.'));
      const tw = el('div', 'kd-tablo-kap'); const tb = el('table', 'kd-tablo kd-tablo-ay'); const th = el('tr'); th.appendChild(el('th', '', ''));
      const coklu = new Set(ayetler.map((x) => H().parca(x)[0])).size > 1;
      ayetler.forEach((x) => { const [s2, a2] = H().parca(x); th.appendChild(el('th', '', coklu ? s2 + ':' + a2 : String(a2))); }); tb.appendChild(th);
      const hucre = new Map(); const det = el('div', 'kd-alim-det');
      const gorus = (o, s2, a2) => [...o.og.values()].filter((y) => y.s === s2 && y.ay.includes(a2));
      function goster() {
        hucre.forEach((td, kk) => td.classList.toggle('sec', ctx.secAlim[blok.id] === kk));
        det.innerHTML = ''; const sc = ctx.secAlim[blok.id]; if (!sc) return;
        const [alim, x] = sc.split('§'); const o = M.get(alim); if (!o) return; const [s2, a2] = H().parca(x);
        const kart = el('div', 'kd-alim acik kd-alim-sec'); const ust = el('div', 'kd-alim-ust');
        try { if (window.AlimProfil) ust.appendChild(window.AlimProfil.avatar(alim, 24)); } catch (e) {}
        ust.appendChild(el('span', 'kd-alim-ad', (H().alimAd ? H().alimAd(alim) : alim) + ' · ' + sureAd(s2) + ' ' + s2 + ':' + a2));
        const kp = el('button', 'kd-mini', '✕'); kp.onclick = () => { delete ctx.secAlim[blok.id]; goster(); }; ust.appendChild(kp); kart.appendChild(ust);
        const ic = el('div', 'kd-alim-ic');
        gorus(o, s2, a2).forEach((gg) => {
          const kun = gg.ay.length > 1 ? sureAd(gg.s) + ' ' + gg.s + ':' + Math.min(...gg.ay) + '–' + Math.max(...gg.ay) : sureAd(gg.s) + ' ' + gg.s + ':' + gg.ay[0];
          const bl = el('div', 'kd-tef'); bl.appendChild(el('div', 'kd-tef-kun', kun));
          const KIS = 900; const t = el('div', 'kd-tef-metin', kisalt(gg.metin, KIS)); bl.appendChild(t);
          const is = el('div', 'kd-arac');
          if (gg.metin.length > KIS) { const dd = el('button', 'kd-mini', 'Tamamı'); dd.onclick = () => { t.textContent = gg.metin; dd.remove(); }; is.appendChild(dd); }
          const sb = el('button', 'kd-mini kd-mini-vurgu', '✂ Alıntı seç'); sb.onclick = () => secimPaneli(blok, { tur: 'tefsir', alim, s: gg.s, a: gg.a0, et: (H().alimAd ? H().alimAd(alim) : alim) + ' · ' + kun }, gg.metin); is.appendChild(sb);
          bl.appendChild(is); ic.appendChild(bl);
        });
        kart.appendChild(ic); det.appendChild(kart);
      }
      M.forEach((o, alim) => {
        const tr = el('tr'); const td0 = el('td', 'kd-td-alim', H().alimAd ? H().alimAd(alim) : alim); tr.appendChild(td0);
        const ilk = ayetler.find((x) => { const [s2, a2] = H().parca(x); return gorus(o, s2, a2).length; });
        td0.onclick = () => { if (ilk) { ctx.secAlim[blok.id] = alim + '§' + ilk; goster(); det.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } };
        ayetler.forEach((x) => { const [s2, a2] = H().parca(x); const var_ = gorus(o, s2, a2).length > 0; const td = el('td', 'kd-td-nokta' + (var_ ? ' var' : ''), var_ ? '●' : '·');
          if (var_) { const kk = alim + '§' + x; hucre.set(kk, td); td.onclick = () => { if (ctx.secAlim[blok.id] === kk) delete ctx.secAlim[blok.id]; else ctx.secAlim[blok.id] = kk; goster(); if (ctx.secAlim[blok.id]) det.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }; }
          tr.appendChild(td); });
        tb.appendChild(tr);
      });
      tw.appendChild(tb); kap.appendChild(tw); kap.appendChild(det); goster();
    }

    // ── Kitap / makale pasajları ──
    function makaleKarti(r, islem) {
      const c = el('div', 'kd-alinti kd-makale'); c.appendChild(el('div', 'kd-alinti-et', '📰 ' + (r.b || 'Kavram makalesi') + (r.bs ? ' · 🏷 ' + r.bs : '')));
      c.appendChild(el('div', 'kd-alinti-t', '“' + kisalt(r.sel, 420) + '”'));
      const is = el('div', 'kd-arac');
      if (window.KavramMakalePasaj && window.KavramMakalePasaj.makaleAc) { const a = el('button', 'kd-mini', 'Makalede aç ›'); a.onclick = () => window.KavramMakalePasaj.makaleAc(r); is.appendChild(a); }
      (islem || []).forEach((i) => { const b = el('button', 'kd-mini' + (i.sinif ? ' ' + i.sinif : ''), i.t); b.onclick = i.f; is.appendChild(b); });
      c.appendChild(is); return c;
    }
    async function kitapBolumu(kap, blok, ayetler) {
      kap.innerHTML = '';
      const pinli = (k.kitapRefs || []).filter((r) => r.dbl === blok.id);
      const mak = (k.makaleRefs || []).filter((r) => r.dbl === blok.id);
      // ters indeks: bu âyetlere atıf yapan paragraflar
      let otomatik = [];
      try {
        if (window.KutIc && window.KutIc.metaYukle) await window.KutIc.metaYukle();
        const toplu = new Map();
        kos(ayetler).forEach((r) => { KA().tersBul(r.s, r.a, r.b).forEach((h) => { const an = h.url + '#' + h.pi; const o = toplu.get(an); if (o) h.ayetler.forEach((z) => o.ayetler.add(z)); else toplu.set(an, { url: h.url, kad: h.kad, pi: h.pi, ayetler: new Set(h.ayetler), sure: r.s }); }); });
        otomatik = [...toplu.values()].filter((h) => !pinli.some((p) => p.url === h.url && p.pi === h.pi)).sort((x, y) => y.ayetler.size - x.ayetler.size || x.kad.localeCompare(y.kad, 'tr') || x.pi - y.pi);
      } catch (e) {}
      const KQ = D.alintilar.filter((q) => q.blok === blok.id && q.tur === 'kitap');
      kap.appendChild(altBas('KİTAPLARDAN', pinli.length + mak.length + otomatik.length + KQ.length));
      if (KQ.length) { const qg = el('div', 'kd-qgrup'); kap.appendChild(qg); qg.appendChild(el('div', 'kd-alt-et', 'Seçtiğin alıntılar')); KQ.forEach((q) => qg.appendChild(alintiKarti(q))); }
      pinli.forEach((r) => { const isl = [{ t: '✕ Bloktan çıkar', f: () => { delete r.dbl; degis(); ciz(); } }]; if (!r.serbest && r.url && r.pi !== undefined) isl.unshift({ t: '✂ Alıntı seç', sinif: 'kb-mini-vurgu', f: () => kitapAlinti(blok, r) }); kap.appendChild(KA().refKarti(r, isl)); });
      mak.forEach((r) => kap.appendChild(makaleKarti(r, [{ t: '✕ Bloktan çıkar', f: () => { delete r.dbl; degis(); ciz(); } }])));
      if (!pinli.length && !mak.length && !otomatik.length && !KQ.length) { kap.appendChild(el('div', 'kut-yardim', 'Bu âyetlere atıf yapan kitap paragrafı bulunamadı. (Kitaplar Kütüphane’de açılıp dizinlenince burada görünür.)')); return; }
      if (otomatik.length) {
        kap.appendChild(el('div', 'kd-alt-et', 'Öneriler · âyetlere atıf yapan paragraflar'));
        const kutu = el('div', 'kd-oneri'); kap.appendChild(kutu);
        let gosterilen = 0;
        const dahaB = el('button', 'kd-mini', '');
        const yukle = async (n) => {
          const dilim = otomatik.slice(gosterilen, gosterilen + n); gosterilen += dilim.length;
          for (const h of dilim) {
            const v = await KA().kitapYukle(h.url).catch(() => null); if (!v) continue;
            const p = v.ayr.paras[h.pi]; if (!p) continue;
            const ref = KA().refYap(h.url, h.kad, v.ayr, h.pi);
            const c = KA().refKarti(ref, [{ t: '✂ Alıntı seç', sinif: 'kb-mini-vurgu', f: () => kitapAlinti(blok, ref) }, { t: '📌 Bloğa al', f: (b) => { k.kitapRefs = k.kitapRefs || []; if (!k.kitapRefs.some((z) => z.url === ref.url && z.pi === ref.pi && !z.sel)) { ref.dbl = blok.id; k.kitapRefs.push(ref); degis(); } ciz(); } }], [...h.ayetler].sort((a, b) => a - b).map((a) => h.sure + ':' + a).slice(0, 4).join(', '));
            const oz = c.querySelector('.kb-ozet'); if (oz) oz.textContent = kisalt(p.t, 340); else { const d = el('div', 'kb-ozet', kisalt(p.t, 340)); c.querySelector('.kb-kart-ana').appendChild(d); }
            kutu.appendChild(c);
          }
          dahaB.textContent = gosterilen < otomatik.length ? '＋ ' + Math.min(5, otomatik.length - gosterilen) + ' öneri daha (' + (otomatik.length - gosterilen) + ' kaldı)' : '';
          dahaB.style.display = gosterilen < otomatik.length ? '' : 'none';
        };
        dahaB.onclick = () => yukle(5); kap.appendChild(dahaB);
        await yukle(4);
      }
    }

    async function kitapAlinti(blok, ref) {
      const v = await KA().kitapYukle(ref.url).catch(() => null); if (!v) { toast('Kitap açılamadı.'); return; }
      kitapSecimPaneli(blok, ref, v.ayr);
    }
    // ── Kavram makaleleri (ayete bağlı maddeler + konu adıyla eşleşenler) ──
    const kkFold = (t) => { try { return KA().fold(t); } catch (e) { return String(t).toLocaleLowerCase('tr'); } };
    async function makaleIndex() { const KK = window.KavramKutuphanesi; if (!KK || !KK.indexYukle) return null; try { return await KK.indexYukle(); } catch (e) { return null; } }
    const mKaynak = (idx, m) => { const z = (idx.kaynaklar || []).find((y) => y.id === m.k); return z ? z.ad : m.k; };
    const mAyet = (m) => m.s ? sureAd(m.s) + ' ' + m.s + (m.a ? ':' + m.a + (m.z && m.z !== m.a ? '–' + m.z : '') : '') : '';
    function makaleMaddeKarti(idx, blok, m) {
      const c = el('div', 'kd-alinti kd-makale'); c.appendChild(el('div', 'kd-alinti-et', '📰 ' + mKaynak(idx, m) + (mAyet(m) ? ' · ' + mAyet(m) : '')));
      c.appendChild(el('div', 'kd-mad-b', m.b));
      const is = el('div', 'kd-arac');
      const a = el('button', 'kd-mini', 'Makaleyi aç ›'); a.onclick = () => window.KavramKutuphanesi.oku(m); is.appendChild(a);
      const b = el('button', 'kd-mini kd-mini-vurgu', '✂ Alıntı seç');
      b.onclick = async () => { try { let t = await window.KavramKutuphanesi._ic.metinYukle(m); t = String(t).split('@@DIPNOTLAR@@')[0]; secimPaneli(blok, { tur: 'makale', kad: m.b, yol: mAyet(m), mid: m.i, et: '📰 ' + m.b + ' · ' + mKaynak(idx, m) }, t, (k.kelimeler && k.kelimeler[0]) || ''); } catch (e) { toast('Makale metni yüklenemedi.'); } };
      is.appendChild(b); c.appendChild(is); return c;
    }
    function maddeListe(kap, idx, blok, liste) {
      const kutu = el('div', 'kd-oneri'); kap.appendChild(kutu); let n = 0;
      const daha = el('button', 'kd-mini', '');
      const goster = (k2) => { liste.slice(n, n + k2).forEach((m) => kutu.appendChild(makaleMaddeKarti(idx, blok, m))); n = Math.min(liste.length, n + k2); daha.textContent = '＋ daha fazla (' + (liste.length - n) + ' kaldı)'; daha.style.display = n < liste.length ? '' : 'none'; };
      daha.onclick = () => goster(8); kap.appendChild(daha); goster(6);
    }
    async function makaleBolumu(kap, blok, ayetler) {
      kap.innerHTML = ''; const idx = await makaleIndex(); if (!idx) return;
      const set = ayetler.map((x) => H().parca(x));
      const es = idx.maddeler.filter((m) => m.s && set.some(([s, a]) => s === m.s && a >= (m.a || 1) && a <= (m.z || m.a || 9999)));
      const MQ = D.alintilar.filter((q) => q.blok === blok.id && q.tur === 'makale');
      if (!es.length && !MQ.length) return;
      kap.appendChild(altBas('KAVRAM MAKALELERİNDEN', es.length + MQ.length));
      if (MQ.length) { const qg = el('div', 'kd-qgrup'); kap.appendChild(qg); qg.appendChild(el('div', 'kd-alt-et', 'Seçtiğin alıntılar')); MQ.forEach((q) => qg.appendChild(alintiKarti(q))); }
      if (es.length) { kap.appendChild(el('div', 'kd-alt-et', 'Bu âyetlere bağlı makaleler')); maddeListe(kap, idx, blok, es); }
    }
    async function konuMakale(kap) {
      kap.innerHTML = ''; const idx = await makaleIndex(); if (!idx) return;
      const kw = [...new Set([...(k.kelimeler || []), String(D.baslik || '').replace(/\*/g, ''), k.ad].map((x) => kkFold(String(x || '').trim())).filter((x) => x.length >= 3))];
      const es = idx.maddeler.filter((m) => { const f = ' ' + (m._f || kkFold(m.b)).replace(/[^a-z0-9]+/g, ' ') + ' '; return kw.some((w) => f.includes(' ' + w.replace(/[^a-z0-9]+/g, ' ').trim() + ' ')); });
      if (!es.length) return;
      const blok = D.bolumler.find((b) => b.tip === 'blok'); if (!blok) return;
      kap.appendChild(altBas('KONU ADIYLA EŞLEŞEN MAKALELER', es.length));
      kap.appendChild(el('div', 'kd-ipucu', 'Alıntıyı ilk bloğa ekler; sonra ✏️ Düzenle ile taşıyabilirsin.'));
      maddeListe(kap, idx, blok, es);
    }

    // ── Düzenleme işlemleri ──
    function tasi(i, d) { const j = i + d; if (j < 0 || j >= D.bolumler.length) return; const t = D.bolumler[i]; D.bolumler[i] = D.bolumler[j]; D.bolumler[j] = t; degis(); ciz(); }
    function ayetEkle(blok) {
      soru('Âyet ekle (ör. 11:50-60, 7:65):', '', (v) => {
        if (!v || !v.trim()) return; const l = H().ayetCoz(v); if (!l.length) { toast('Geçerli âyet bulunamadı.'); return; }
        const var_ = new Set(blok.ayetler); const tum = new Set(KV().tumAyetler(k)); let n = 0;
        const hb = k.basliklar.find((b) => b.id === blok.bid) || k.basliklar[0];
        l.forEach((x) => { if (!var_.has(x)) { blok.ayetler.push(x); n++; } if (!tum.has(x) && hb) { hb.ayetler.push(x); tum.add(x); } D.gizliAyet = D.gizliAyet.filter((y) => y !== x); });
        blok.ayetler = H().sirala(blok.ayetler); degis(); toast(n + ' âyet eklendi'); ciz();
      });
    }
    function ayetCikar(blok, x) {
      onay(H().ayetAd(x) + ' kavramdan çıkarılsın mı?', () => { blok.ayetler = blok.ayetler.filter((y) => y !== x); k.basliklar.forEach((b) => { b.ayetler = b.ayetler.filter((y) => y !== x); }); degis(); ciz(); }, 'Çıkar');
    }
    function blokSil(blok) {
      onay('“' + String(blok.baslik).replace(/\*/g, '') + '” bloğu sayfadan kaldırılsın mı? (Âyetler kavramda durur.)', () => {
        D.gizliAyet = [...new Set([...D.gizliAyet, ...blok.ayetler])]; D.bolumler = D.bolumler.filter((b) => b.id !== blok.id); degis(); ciz();
      }, 'Kaldır');
    }
    function blokEkle() { soru('Yeni blok başlığı:', '', (v) => { v = String(v || '').trim(); if (!v) return; const b = { id: yeniId('bl-'), tip: 'blok', baslik: v, ayetler: [], bid: 'genel' }; D.bolumler.push(b); degis(); ciz(); ayetEkle(b); }); }
    function kutuEkle() { soru('Kutu metni (önemli not, özet, hatırlatma):', '', (v) => { v = String(v || '').trim(); if (!v) return; D.bolumler.push({ id: yeniId('kt-'), tip: 'kutu', baslik: 'Önemli', metin: v }); degis(); ciz(); }); }

    // ── Blok ──
    function blokCiz(w, blok, i, no) {
      const ayetler = blok.ayetler.filter((x) => KV().tumAyetler(k).includes(x));
      const sec = el('section', 'kd-blok'); sec.dataset.bl = blok.id; sec.style.setProperty('--kr', RENK[(no - 1) % RENK.length]);
      const ust = el('div', 'kd-blok-ust'); ust.appendChild(el('div', 'kd-roman', roman(no)));
      const ba = el('div', 'kd-blok-bas'); ba.appendChild(el('div', 'kd-etk', 'BLOK ' + String(no).padStart(2, '0') + ' · ' + ayetler.length + ' ÂYET'));
      const h2 = el('h2', 'kd-h'); zengin(h2, blok.baslik); ba.appendChild(h2); ust.appendChild(ba);
      const kapaliMi = kapali.has(blok.id) && !ctx.duzen;
      ust.appendChild(el('span', 'kd-ok', kapaliMi ? '▸' : '▾'));
      ust.onclick = () => { if (ctx.duzen) return; if (kapali.has(blok.id)) kapali.delete(blok.id); else kapali.add(blok.id); kapaliYaz(); ciz(); };
      sec.appendChild(ust);
      if (ctx.duzen) {
        const ar = el('div', 'kd-arac kd-arac-duzen');
        [['▲', () => tasi(i, -1)], ['▼', () => tasi(i, 1)], ['✎ Başlık', () => soru('Blok başlığı (*vurgu* kullanabilirsin):', blok.baslik, (v) => { v = String(v || '').trim(); if (v) { blok.baslik = v; degis(); ciz(); } })],
          ['✎ Not', () => soru('Blok notu (boş bırakırsan silinir):', blok.not || '', (v) => { v = String(v || '').trim(); if (v) blok.not = v; else delete blok.not; degis(); ciz(); })], ['＋ Âyet', () => ayetEkle(blok)], ['🗑 Kaldır', () => blokSil(blok)]]
          .forEach(([t, f]) => { const b = el('button', 'kd-mini' + (t.startsWith('🗑') ? ' kd-sil' : ''), t); b.onclick = (e) => { e.stopPropagation(); f(); }; ar.appendChild(b); });
        sec.appendChild(ar);
      }
      if (blok.not) { const n = el('p', 'kd-not'); zengin(n, blok.not); sec.appendChild(n); }
      if (kapaliMi) { w.appendChild(sec); return; }
      if (!ayetler.length) sec.appendChild(el('div', 'kut-yardim', 'Bu blokta âyet yok. ✏️ Düzenle → ＋ Âyet ile ekleyebilirsin.'));
      const ay = el('div', 'kd-ayetler'); ayetler.forEach((x) => ay.appendChild(ayetKarti(blok, x))); sec.appendChild(ay);
      const kartlar = D.kartlar.filter((z) => z.blok === blok.id);
      if (kartlar.length) { const kk = el('div', 'kd-kk-kap'); kk.appendChild(altBas('ANAHTAR KELİMELER', kartlar.length)); kartlar.forEach((z) => kk.appendChild(kelimeKarti(z))); sec.appendChild(kk); }
      if (ayetler.length) {
        const a1 = el('div', 'kd-bolum'); a1._sar = blok.id + '|alim'; sec.appendChild(a1); tembel(a1, (kap) => alimBolumu(kap, blok, ayetler));
        const a2 = el('div', 'kd-bolum'); a2._sar = blok.id + '|kitap'; sec.appendChild(a2); tembel(a2, (kap) => kitapBolumu(kap, blok, ayetler));
        const a3 = el('div', 'kd-bolum'); a3._sar = blok.id + '|makale'; sec.appendChild(a3); tembel(a3, (kap) => makaleBolumu(kap, blok, ayetler));
      }
      w.appendChild(sec);
    }
    function kutuCiz(w, b, i) {
      const c = el('aside', 'kd-kutu'); c.appendChild(el('div', 'kd-etk kd-etk-bakir', String(b.baslik || 'Önemli').toUpperCase()));
      const t = el('div', 'kd-kutu-t'); zengin(t, b.metin); c.appendChild(t);
      if (ctx.duzen) {
        const ar = el('div', 'kd-arac kd-arac-duzen');
        [['▲', () => tasi(i, -1)], ['▼', () => tasi(i, 1)], ['✎ Metin', () => soru('Kutu metni:', b.metin, (v) => { v = String(v || '').trim(); if (v) { b.metin = v; degis(); ciz(); } })], ['✎ Etiket', () => soru('Kutu etiketi (ör. Önemli, Özet):', b.baslik, (v) => { v = String(v || '').trim(); if (v) { b.baslik = v; degis(); ciz(); } })], ['🗑', () => onay('Kutu silinsin mi?', () => { D.bolumler = D.bolumler.filter((y) => y.id !== b.id); degis(); ciz(); }, 'Sil')]]
          .forEach(([tt, f]) => { const bt = el('button', 'kd-mini' + (tt === '🗑' ? ' kd-sil' : ''), tt); bt.onclick = f; ar.appendChild(bt); });
        c.appendChild(ar);
      }
      w.appendChild(c);
    }
    // Bilgi akışı bloğu (Sûre Sayfası ile aynı tipler): D.bolumler içinde {tip:'bb', bt:'metin'|'baslik'|'kutu'|'alinti'|'liste'|'tablo'|'ayet', …}
    function bbCiz(w, b, i) {
      const BB = window.BilgiBlok; if (!BB) return;
      const kt = el('div', 'ks-blok kd-bb' + (ctx.duzen ? ' duz' : ''));
      BB.ciz(kt, Object.assign({}, b, { tip: b.bt }));
      if (ctx.duzen) {
        const tb = el('div', 'kd-arac ks-tb');
        const mk = (t, f, sil) => { const x = el('button', 'kd-mini' + (sil ? ' kd-sil' : ''), t); x.onclick = f; tb.appendChild(x); };
        mk('▲', () => tasi(i, -1)); mk('▼', () => tasi(i, 1));
        mk('✎ Düzenle', () => BB.formu(Object.assign({}, b, { tip: b.bt }), b.bt, (r) => { const { tip, ...rest } = r; Object.assign(b, rest, { tip: 'bb', bt: tip }); degis(); ciz(); return true; }));
        mk('＋ Altına', () => bbEkleMenu(i));
        mk('🗑', () => onay('Bu blok silinsin mi?', () => { D.bolumler.splice(i, 1); degis(); ciz(); }, 'Sil'), true);
        kt.appendChild(tb);
      }
      w.appendChild(kt);
    }
    function bbEkle(bt, idx) {
      const BB = window.BilgiBlok; if (!BB) { toast('Blok modülü yüklenmedi.'); return; }
      BB.formu(null, bt, (r) => { const { tip, ...rest } = r; const nb = Object.assign({}, rest, { tip: 'bb', bt: tip }); if (idx === undefined || idx < 0 || idx >= D.bolumler.length) D.bolumler.push(nb); else D.bolumler.splice(idx + 1, 0, nb); degis(); ciz(); return true; });
    }
    function bbEkleMenu(idx) { const BB = window.BilgiBlok; if (!BB) return; H().menuAc('Altına ne eklensin?', BB.TIPLER.map(([bt, t]) => ({ t, f: () => bbEkle(bt, idx) }))); }
    function bbBar(w) {
      const BB = window.BilgiBlok; if (!BB || gecici) return;
      const bar = el('div', 'ks-ekle kd-bb-ekle'); bar.appendChild(el('div', 'kd-alt-et', '＋ Yeni blok ekle (kendi bilgin, notun, tablon)'));
      const wr = el('div', 'at-wrap'); BB.TIPLER.forEach(([bt, t]) => { const x = el('button', 'kd-mini', t); x.onclick = () => bbEkle(bt); wr.appendChild(x); }); bar.appendChild(wr); w.appendChild(bar);
    }
    function atanmamis(w) {
      const kb = (k.kitapRefs || []).filter((r) => !r.dbl); const mk = (k.makaleRefs || []).filter((r) => !r.dbl);
      if (!kb.length && !mk.length) return;
      const bloklar = D.bolumler.filter((b) => b.tip === 'blok'); if (!bloklar.length) return;
      const d = el('details', 'kd-atanmamis'); d.appendChild(el('summary', '', '📌 Kavrama eklediğin pasajlar · bloğa atanmamış (' + (kb.length + mk.length) + ')'));
      const sec = (r, yap) => ({ t: '📌 Bloğa al', sinif: 'kb-mini-vurgu', f: () => H().menuAc('Hangi bloğa?', bloklar.map((b, i) => ({ t: roman(i + 1) + ' · ' + kisalt(String(b.baslik).replace(/\*/g, ''), 40), f: () => { r.dbl = b.id; degis(); ciz(); } }))) });
      kb.forEach((r) => d.appendChild(KA().refKarti(r, [sec(r)])));
      mk.forEach((r) => d.appendChild(makaleKarti(r, [sec(r)])));
      w.appendChild(d);
    }

    function ciz() {
      const sk = g.scrollTop; if (ctx.io) { try { ctx.io.disconnect(); } catch (e) {} ctx.io = null; }
      if ('IntersectionObserver' in window) ctx.io = new IntersectionObserver((es) => { es.forEach((e) => { if (e.isIntersecting) { const t = e.target; ctx.io.unobserve(t); if (t._yap) t._yap(); } }); }, { root: g, rootMargin: '700px 0px' });
      g.innerHTML = ''; const w = el('div', 'kd-sayfa'); g.appendChild(w);
      kapakCiz(w);
      let no = 0;
      D.bolumler.forEach((b, i) => { if (b.tip === 'kutu') kutuCiz(w, b, i); else if (b.tip === 'bb') bbCiz(w, b, i); else { no++; blokCiz(w, b, i, no); } });
      bbBar(w);
      if (!D.bolumler.length) w.appendChild(el('div', 'kut-yardim', 'Bu kavramda henüz âyet yok. Kavram sayfasında “Âyet ekle” ya da “Kök taraması” ile âyet ekle, sonra buraya dön.'));
      if (ctx.duzen) {
        const ek = el('div', 'kd-ekle-satir');
        const b1 = el('button', 'kd-btn', '＋ Blok ekle'); b1.onclick = blokEkle; const b2 = el('button', 'kd-btn', '＋ Kutu ekle'); b2.onclick = kutuEkle; ek.appendChild(b1); ek.appendChild(b2); w.appendChild(ek);
        if (!gecici) { const sb = el('button', 'kd-btn kd-sil', '🗑 Bu konu dosyasını sil'); sb.style.marginTop = '10px'; sb.onclick = () => dosyaSil(k, S); w.appendChild(sb); }
      }
      if (D.bolumler.some((b) => b.tip === 'blok')) { const gk = el('section', 'kd-bolum kd-genel'); gk._sar = 'genel|makale'; w.appendChild(gk); tembel(gk, (kap) => konuMakale(kap)); }
      atanmamis(w);
      w.appendChild(el('div', 'kd-son', '— ' + (D.baslik ? String(D.baslik).replace(/\*/g, '') : k.ad) + ' —'));
      g.scrollTop = sk;
    }
    if (kur.degisti && !gecici) { try { KV().kaydet(k); } catch (e) {} }
    ciz();
    return ctx;
  }

  // ── Hûd Kavmi pilotu ────────────────────────────────────────
  // Âyet numaraları kullanıcının Arapça Kur'ân verisinde “Âd”/“Hûd” geçen yerler taranarak doğrulanmıştır.
  const HUD_BLOKLAR = ['7:65-72', '11:50-60', '26:123-140', '41:13-16', '46:21-26', '51:41-42', '54:18-22', '69:4-8', '89:6-8'];
  const HUD_KISA = '7:74, 9:70, 11:89, 14:9, 22:42, 25:38, 29:38, 38:12, 40:31, 50:13, 53:50';
  function hudAc() {
    if (!KV() || !H().ayetCoz) { toast('Kavram modülü yüklenmedi.'); return; }
    const ID = 'kv-hud-kavmi'; let k = KV().canli().find((x) => x.id === ID);
    if (!k) {
      k = KV().yeniKavram('Hûd Kavmi', '🏜️'); k.id = ID; k.kelimeler = ['Âd kavmi', 'Hûd'];
      k.basliklar = [{ id: 'genel', ad: 'Genel', ayetler: [] }];
      HUD_BLOKLAR.forEach((s, i) => { const l = H().ayetCoz(s); if (!l.length) return; const r = kos(l)[0]; k.basliklar.push({ id: 'hud' + i, ad: runAd(r), ayetler: l }); });
      const kisa = H().ayetCoz(HUD_KISA); if (kisa.length) k.basliklar.push({ id: 'hudkisa', ad: 'Kısa anmalar', ayetler: kisa });
      const kur = dosyaKur(k); kur.D.baslik = 'Hûd *Kavmi*'; kur.D.alt = 'Âd kavmine gönderilen Hûd (a.s.) ile ilgili âyetler. Başlıkları, sırayı ve içeriği ✏️ Düzenle ile değiştirebilirsin.';
      KV().kaydet(k);
    }
    ac(k.id);
  }

  // ── Yeni konu dosyası / liste ───────────────────────────────
  function yeni() {
    if (!KV() || !H().ayetCoz) { toast('Kavram modülü yüklenmedi.'); return; }
    soru('Konu dosyası adı (ör. Sâlih Kavmi, Yûsuf Kıssası):', '', (ad) => {
      ad = String(ad || '').trim(); if (!ad) return;
      soru('Âyetler (ör. 7:73-79, 11:61-68, 26:141-159). Boş bırakıp sonra ✏️ Düzenle ile de ekleyebilirsin:', '', (v) => {
        const l = String(v || '').trim() ? H().ayetCoz(v) : [];
        if (String(v || '').trim() && !l.length) { toast('Geçerli âyet bulunamadı.'); return; }
        const k = KV().yeniKavram(ad, '📑'); k.kelimeler = [ad];
        const genel = k.basliklar.find((b) => b.id === 'genel') || k.basliklar[0]; if (genel) genel.ayetler = l.slice();
        dosyaKur(k); KV().kaydet(k); ac(k.id);
        if (!l.length) toast('Boş dosya açıldı: ✏️ Düzenle → ＋ Blok ekle');
      });
    });
  }
  // Konu dosyası silme: (1) yalnız dosya katmanı (kavram, âyetler ve notlar kalır) (2) kavramla birlikte. İkisi de onaylıdır; kaynak kitap/tefsir metnine dokunulmaz.
  function dosyaSil(kv, S) {
    const ad = String((kv.dosya && kv.dosya.baslik) || kv.ad).replace(/\*/g, '');
    H().menuAc('“' + kisalt(ad, 30) + '” nasıl silinsin?', [
      { t: '🗑 Yalnız konu dosyasını sil (kavram kalır)', sil: true, f: () => onay('“' + ad + '” konu dosyası silinsin mi? Kavram ve âyetleri kalır; alıntılar, kırmızı kelimeler ve düzen gider.', () => { delete kv.dosya; KV().kaydet(kv); if (S && S.kapat) S.kapat(); toast('Konu dosyası silindi.'); }, 'Sil') },
      { t: '🗑 Kavramla birlikte sil', sil: true, f: () => onay('“' + ad + '” kavramı ve konu dosyası silinsin mi? (Kaynak kitap ve notlara dokunulmaz.)', () => { kv.sil = true; KV().kaydet(kv); if (S && S.kapat) S.kapat(); toast('Silindi.'); }, 'Sil') },
    ]);
  }
  function hub() {
    if (!KV() || !H().menuAc) { toast('Kavram modülü yüklenmedi.'); return; }
    const liste = KV().canli().filter((k) => k.dosya && k.dosya.v === 1);
    const ogeler = liste.map((k) => ({ t: '📑 ' + kisalt(String(k.dosya.baslik || k.ad).replace(/\*/g, ''), 34), f: () => ac(k.id) }));
    if (!liste.some((k) => k.id === 'kv-hud-kavmi')) ogeler.push({ t: '🏜️ Hûd Kavmi (pilot)', f: hudAc });
    ogeler.push({ t: '＋ Yeni konu dosyası', f: yeni });
    if (liste.length) ogeler.push({ t: '🗑 Konu dosyası sil…', sil: true, f: () => H().menuAc('Hangisi silinsin?', liste.map((k) => ({ t: '🗑 ' + kisalt(String(k.dosya.baslik || k.ad).replace(/\*/g, ''), 34), sil: true, f: () => dosyaSil(k, null) }))) });
    H().menuAc('📑 Konu Dosyaları', ogeler);
  }

  // Âyet Atlası: tek âyet için geçici (kaydedilmeyen) konu dosyası
  function acAyet(s, a, opts) {
    opts = opts || {}; const key = s + ':' + a;
    const sr = (typeof SURELER !== 'undefined' && SURELER[s - 1]) || {};
    const k = { id: 'gecici-ayet', ad: H().ayetAd(key), emoji: '📖', kelimeler: [], kitapRefs: [], makaleRefs: [], basliklar: [{ id: 'genel', ad: 'Genel', ayetler: [key] }] };
    const alt = [sr.tip, sr.ayet ? sr.ayet + ' âyet' : '', sr.inis ? 'nüzûl sırası ' + sr.inis : '', sr.cuz ? 'cüz ' + sr.cuz : ''].filter(Boolean).join(' · ');
    const dug = (opts.dugmeler || []).slice();
    dug.push({ t: '📑 Konu dosyası yap', f: (S) => soru('Konu dosyası adı:', H().ayetAd(key), (ad) => { ad = String(ad || '').trim(); if (!ad) return; const kv = KV().yeniKavram(ad, '📑'); kv.kelimeler = [ad]; const g = kv.basliklar.find((b) => b.id === 'genel') || kv.basliklar[0]; g.ayetler = [key]; dosyaKur(kv); KV().kaydet(kv); if (S && S.kapat) S.kapat(); setTimeout(() => ac(kv.id), 160); }) });
    return ac('gecici-ayet', { k, gecici: true, baslik: sr.isim ? sr.isim + ' *' + a + '. âyet*' : H().ayetAd(key), alt, blokBaslik: 'Âyet *ve görüşler*', dugmeler: dug, ekKapak: opts.ekKapak });
  }

  // Geçici (kaydolmayan) konu dosyası: opts = {ad, emoji, kelimeler, basliklar:[{id,ad,ayetler}], baslik, alt, blokBaslik, kissaId, dugmeler, ekKapak}
  // Aynı kissaId ile kalıcı konu dosyası varsa (kullanıcının düzenlemeleri) onu açar.
  function acGecici(opts) {
    opts = opts || {};
    if (opts.kissaId) { const var_ = (KV().canli() || []).find((x) => x.kissaId === opts.kissaId); if (var_) return ac(var_.id); }
    const k = { id: 'gecici-konu', ad: opts.ad || 'Konu', emoji: opts.emoji || '📑', kelimeler: (opts.kelimeler || []).slice(), kitapRefs: [], makaleRefs: [], basliklar: JSON.parse(JSON.stringify(opts.basliklar || [])) };
    const dug = (opts.dugmeler || []).slice();
    dug.push({ t: '📑 Konu dosyası yap', f: (S) => soru('Konu dosyası adı:', k.ad, (ad) => { ad = String(ad || '').trim(); if (!ad) return; const kv = KV().yeniKavram(ad, k.emoji); kv.kelimeler = k.kelimeler.length ? k.kelimeler.slice() : [ad]; kv.basliklar = JSON.parse(JSON.stringify(k.basliklar)); if (opts.kissaId) kv.kissaId = opts.kissaId; dosyaKur(kv); KV().kaydet(kv); if (S && S.kapat) S.kapat(); setTimeout(() => ac(kv.id), 160); }) });
    return ac('gecici-konu', { k, gecici: true, baslik: opts.baslik || k.ad, alt: opts.alt || '', blokBaslik: opts.blokBaslik, dugmeler: dug, ekKapak: opts.ekKapak });
  }

  window.KonuDosya = { ac, hudAc, yeni, hub, acAyet, acGecici, _dosyaKur: dosyaKur };
})();
