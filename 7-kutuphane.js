// ════════════════════════════════════════
//  KÜTÜPHANEM — KİTAP OKUMA EKRANI (Aşama 1: sadece okuma)
//  Kitaplar GitHub'daki düz .txt dosyalarıdır. Bu dosyalara ASLA yazılmaz, metin değiştirilmez.
//  Ayrıştırma sonucu (başlıklar, dipnotlar, âyet atıfları) telefonda IndexedDB'de saklanır.
//  Gerekir: 7a-kutuphane-parser.js (KTP), SURELER, ayetDetayAc, _tazeUrl
// ════════════════════════════════════════
(function () {
  'use strict';

  const KAYNAK_ANAHTAR = 'kutuphane_kaynaklar';
  const FS_ANAHTAR = 'kut_fs';
  const KONUM_ONEK = 'kut_konum_';

  const K = {
    liste: [],          // [{ad, url}]
    meta: {},           // url -> meta kaydı
    acik: null,         // {url, ad, ayr, els:[], hedefAyet}
    kokAcik: false,
    gorunum: 'liste',   // 'liste' | 'okuma'
    metaYuklendi: false,
    durum: {}           // url -> 'indiriliyor' | hata metni
  };

  // ── Küçük yardımcılar ───────────────────────────────────────
  const $ = (id) => document.getElementById(id);
  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined && text !== null) e.textContent = text;
    return e;
  }
  function lsOku(k, v) { try { const x = localStorage.getItem(k); return x === null ? v : x; } catch (e) { return v; } }
  function lsYaz(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function sureAdi(n) { return (SURELER[n - 1] && SURELER[n - 1].isim) || String(n); }

  // ── IndexedDB (ayrı veritabanı; mevcut tefsir veritabanına dokunmaz) ─────
  let _db = null;
  function dbAc() {
    return new Promise((res, rej) => {
      if (_db) return res(_db);
      if (!window.indexedDB) return rej(new Error('Bu tarayıcı IndexedDB desteklemiyor.'));
      const r = indexedDB.open('kutuphaneDB', 1);
      r.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains('meta')) db.createObjectStore('meta', { keyPath: 'url' });
        if (!db.objectStoreNames.contains('kitap')) db.createObjectStore('kitap', { keyPath: 'url' });
      };
      r.onsuccess = (e) => { _db = e.target.result; res(_db); };
      r.onerror = (e) => rej(e.target.error);
    });
  }
  async function dbIstek(store, mod, fn) {
    const db = await dbAc();
    return new Promise((res, rej) => {
      const tx = db.transaction(store, mod);
      const istek = fn(tx.objectStore(store));
      tx.oncomplete = () => res(istek ? istek.result : undefined);
      tx.onerror = (e) => rej(e.target.error);
      tx.onabort = (e) => rej(e.target.error || new Error('İşlem iptal edildi'));
    });
  }
  const dbHepsi = (s) => dbIstek(s, 'readonly', (st) => st.getAll());
  const dbGet = (s, k) => dbIstek(s, 'readonly', (st) => st.get(k));
  const dbPut = (s, v) => dbIstek(s, 'readwrite', (st) => st.put(v));
  const dbSil = (s, k) => dbIstek(s, 'readwrite', (st) => st.delete(k));

  async function metaYukle() {
    if (K.metaYuklendi) return;
    try {
      (await dbHepsi('meta')).forEach((m) => { K.meta[m.url] = m; });
    } catch (e) { console.warn('Kütüphane meta okunamadı:', e.message); }
    K.metaYuklendi = true;
  }

  // ── Kaynak listesi ──────────────────────────────────────────
  function urlCozumle(s) {
    s = s.trim();
    if (/^https?:\/\//i.test(s)) {
      if (/^https?:\/\/github\.com\//i.test(s) && !/raw\.githubusercontent/i.test(s)) {
        s = s.replace('github.com', 'raw.githubusercontent.com').replace('/blob/', '/');
      }
      return s;
    }
    const repo = lsOku('github_repo', '') || 'muhammedharman-sudo/tefsir-data';
    return 'https://raw.githubusercontent.com/' + repo + '/main/kitaplar/' + encodeURIComponent(s);
  }
  function adTuret(url) {
    let a = url.split('?')[0].split('/').pop() || url;
    try { a = decodeURIComponent(a); } catch (e) {}
    return a.replace(/\.txt$/i, '').replace(/[_]+/g, ' ').trim() || url;
  }
  function kaynakSatirlariniCozumle(metin) {
    const cikti = [];
    const gorulen = new Set();
    metin.split(/\r?\n/).forEach((satir) => {
      satir = satir.trim();
      if (!satir || satir.startsWith('#')) return;
      let ad = '', yol = satir;
      const bolum = satir.indexOf('|');
      if (bolum > 0) { ad = satir.slice(0, bolum).trim(); yol = satir.slice(bolum + 1).trim(); }
      if (!yol) return;
      const url = urlCozumle(yol);
      if (gorulen.has(url)) return;
      gorulen.add(url);
      cikti.push({ ad: ad || adTuret(url), url });
    });
    return cikti;
  }
  function kaynaklariOku() {
    try { const x = JSON.parse(lsOku(KAYNAK_ANAHTAR, '[]')); return Array.isArray(x) ? x : []; } catch (e) { return []; }
  }

  // ── Ayrıştırma (mümkünse arka plan işçisinde) ──────────────
  let _parserKod = null;
  async function ayristir(ham) {
    try {
      if (!window.Worker) throw new Error('worker yok');
      if (!_parserKod) {
        const sc = document.querySelector('script[src*="7a-kutuphane-parser"]');
        _parserKod = await (await fetch(sc.src)).text();
      }
      const kod = _parserKod + '\nself.onmessage=function(e){try{var r=KTP.ayristir(e.data.ham,e.data.sureler);self.postMessage({ok:r});}catch(x){self.postMessage({hata:String(x&&x.message||x)});}};';
      const blobUrl = URL.createObjectURL(new Blob([kod], { type: 'text/javascript' }));
      return await new Promise((res, rej) => {
        const w = new Worker(blobUrl);
        const bitir = () => { w.terminate(); URL.revokeObjectURL(blobUrl); };
        w.onmessage = (e) => { bitir(); e.data.ok ? res(e.data.ok) : rej(new Error(e.data.hata)); };
        w.onerror = () => { bitir(); rej(new Error('worker')); };
        w.postMessage({ ham, sureler: SURELER });
      });
    } catch (e) {
      await new Promise((r) => setTimeout(r, 50)); // ekran "hazırlanıyor" yazısını çizsin
      return KTP.ayristir(ham, SURELER);
    }
  }

  // ── Kitap indirme + kaydetme ────────────────────────────────
  async function kitapIndir(kayit) {
    const url = kayit.url;
    K.durum[url] = 'indiriliyor';
    listeCiz();
    try {
      let res;
      try { res = await fetch(_tazeUrl(url), { cache: 'no-store' }); }
      catch (e) { throw new Error('İnternet bağlantısı yok ya da GitHub\'a ulaşılamadı.'); }
      if (!res.ok) {
        throw new Error(res.status === 404
          ? 'Dosya bulunamadı (404). Dosya adı/yolu doğru mu? Depo özelse bu bağlantı çalışmaz.'
          : 'İndirilemedi (HTTP ' + res.status + ').');
      }
      let ham = await res.text();
      if (!ham.trim()) throw new Error('Dosya boş.');
      const bozuk = (ham.match(/�/g) || []).length;
      const t0 = Date.now();
      K.durum[url] = 'hazirlaniyor';
      listeCiz();
      const ayr = await ayristir(ham);
      const ters = {};
      const t = KTP.tersIndeks(ayr);
      Object.keys(t).forEach((k) => { ters[k] = t[k].map((x) => [x.pi, x.hid]); });
      const meta = {
        url, ad: kayit.ad, boyut: ham.length, guncellendi: Date.now(), ayristirmaMs: Date.now() - t0,
        baslikSay: ayr.heads.length, paraSay: ayr.paras.length, atifSay: ayr.atifler.length,
        rapor: ayr.rapor, bozuk, ters, surum: ayr.v
      };
      await dbPut('kitap', { url, ayr });
      await dbPut('meta', meta);
      K.meta[url] = meta;
      delete K.durum[url];
      ilgiliOnbellekTemizle();
      listeCiz();
      return true;
    } catch (e) {
      K.durum[url] = e.message || String(e);
      listeCiz();
      return false;
    }
  }

  // ── Yerleşim: ana kabuk ────────────────────────────────────
  function kabukKur() {
    if ($('kut-kok')) return;
    const kok = el('div'); kok.id = 'kut-kok';
    kok.innerHTML =
      '<div class="kut-ust">' +
        '<button class="kut-ikon" id="kut-geri" aria-label="Geri">←</button>' +
        '<div class="kut-baslik-kutu"><div class="kut-baslik" id="kut-baslik">📚 Kütüphanem</div>' +
        '<div class="kut-altbaslik" id="kut-altbaslik"></div></div>' +
        '<div class="kut-ust-sag" id="kut-ust-sag"></div>' +
      '</div>' +
      '<div class="kut-icerik" id="kut-liste"></div>' +
      '<div class="kut-okuma" id="kut-okuma" style="display:none;"></div>';
    document.body.appendChild(kok);
    $('kut-geri').onclick = geriTusu;
  }

  function ustSagKur(dugmeler) {
    const k = $('kut-ust-sag');
    k.innerHTML = '';
    dugmeler.forEach((d) => {
      const b = el('button', 'kut-ikon', d.t);
      b.title = d.ipucu || '';
      b.onclick = () => d.f(b);
      k.appendChild(b);
    });
  }

  // geri sistemi: mevcut _navPush/_navGeriGit ile uyumlu
  function navIt() { try { _navPush('kutuphane', null); } catch (e) {} }
  function geriTusu() {
    const son = (typeof _navGecmis !== 'undefined' && _navGecmis.length) ? _navGecmis[_navGecmis.length - 1] : null;
    if (son && son.tip === 'kutuphane') history.back(); else geriIc();
  }
  // Kütüphane tamamen kapanır: açık alt sayfalar da kapanır, kitaba gitmek için gizlenen sayfalar geri gelir
  function kokKapat() {
    sheetKapat();
    $('kut-kok').style.display = 'none'; K.kokAcik = false;
    const d = K.donus; K.donus = null; (d || []).forEach((o) => o.classList.remove('kb-gizli'));
    let n = 0; // kitapAc'in koyduğu fazladan geçmiş kayıtları temizle
    try { while (_navGecmis.length && _navGecmis[_navGecmis.length - 1].tip === 'kutuphane') { _navGecmis.pop(); n++; } if (n) { window._navAtlaArttir(1); history.go(-n); } } catch (e) {}
  }
  function geriIc() {
    if (!K.kokAcik) return;
    if (K.gorunum === 'okuma' && K.donus && K.donus.length) { okumaKapat(); kokKapat(); return; }
    if (K.gorunum === 'okuma') { okumaKapat(); }
    else kokKapat();
  }
  window.kutGeriIc = geriIc;

  // ── Kütüphane ana ekranı ───────────────────────────────────
  async function kutuphaneAc() {
    kabukKur();
    await metaYukle();
    if (!K.kokAcik) { K.kokAcik = true; navIt(); }
    $('kut-kok').style.display = 'flex';
    listeGoster();
    if (!K.liste.length) K.liste = kaynaklariOku();
    listeCiz();
  }
  window.kutuphaneAc = kutuphaneAc;

  function listeGoster() {
    K.gorunum = 'liste';
    $('kut-liste').style.display = 'block';
    $('kut-okuma').style.display = 'none';
    $('kut-baslik').textContent = '📚 Kütüphanem';
    $('kut-altbaslik').textContent = '';
    ustSagKur([
      { t: '📝', ipucu: 'Not Defterim', f: () => window.KutNot && window.KutNot.defterAc() },
      { t: '⟳', ipucu: 'Hepsini güncelle', f: hepsiniGuncelle },
      { t: '⚙', ipucu: 'Kitap kaynakları', f: kaynakEkraniAc }
    ]);
  }

  async function hepsiniGuncelle() {
    for (const k of K.liste) { await kitapIndir(k); }
  }

  function boyutYaz(n) { return n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB'; }

  function listeCiz() {
    const kap = $('kut-liste');
    if (!kap) return;
    if (!K.liste.length) K.liste = kaynaklariOku();
    if (!K.liste.length) {
      kap.innerHTML = '';
      const bos = el('div', 'kut-bos');
      bos.appendChild(el('div', 'kut-bos-ikon', '📚'));
      bos.appendChild(el('div', 'kut-bos-baslik', 'Henüz kitap eklenmedi'));
      bos.appendChild(el('div', 'kut-bos-yazi', 'Kitaplarını GitHub\'a .txt olarak yükle, sonra ⚙ düğmesinden dosya adlarını veya bağlantılarını ekle.'));
      const b = el('button', 'kut-btn', 'Kitap kaynaklarını düzenle');
      b.onclick = kaynakEkraniAc;
      bos.appendChild(b);
      kap.appendChild(bos);
      return;
    }
    araciKur(kap);
    const kartKap = $('kut-kartlar');
    kartKap.innerHTML = '';
    kartListesi().forEach((k) => {
      const m = K.meta[k.url];
      const d = K.durum[k.url];
      const mesgul = d === 'indiriliyor' || d === 'hazirlaniyor';
      const kart = el('div', 'kut-kare');
      const ust = el('div', 'kut-kare-ust');
      ust.appendChild(el('span', 'kut-kare-kat', kategoriOf(k)));
      if (favHepsi()[k.url]) ust.appendChild(el('span', 'kut-kare-fav', '⭐'));
      const mn = el('button', 'kut-kare-menu', '⋯'); mn.title = 'Seçenekler';
      mn.onclick = (e) => { e.stopPropagation(); kartMenu(k); };
      ust.appendChild(mn);
      kart.appendChild(ust);
      kart.appendChild(el('div', 'kut-kare-ad', k.ad));
      const yz = yazarOf(k);
      if (yz) kart.appendChild(el('div', 'kut-kare-yazar', yz));
      let alt = '';
      if (d === 'indiriliyor') alt = '⏳ İndiriliyor…';
      else if (d === 'hazirlaniyor') alt = '⚙ Hazırlanıyor…';
      else if (d) alt = '⚠ ' + d;
      else if (m) {
        const konum = konumOku(k.url);
        const yuzde = konum && m.paraSay ? Math.min(100, Math.round((konum.pi / m.paraSay) * 100)) : 0;
        alt = m.baslikSay + ' başlık' + (yuzde && !okunduMu(k.url) ? ' · %' + yuzde : '');
      } else alt = 'İndirmek için dokun';
      kart.appendChild(el('div', 'kut-kare-alt' + (d && !mesgul ? ' kut-hata' : ''), alt));
      if (m && !d) {
        const okundu = okunduMu(k.url);
        const kn = konumOku(k.url);
        const oran = okundu ? 100 : (kn && m.paraSay ? Math.min(100, Math.round((kn.pi / m.paraSay) * 100)) : 0);
        if (oran > 0) { const cubuk = el('div', 'kut-ilerleme'); const dolu = el('div', 'kut-ilerleme-dolu' + (okundu ? ' tam' : '')); dolu.style.width = oran + '%'; cubuk.appendChild(dolu); kart.appendChild(cubuk); }
        if (okundu) ust.insertBefore(el('span', 'kut-kare-ok', '✅'), mn);
      }
      kart.onclick = () => { if (mesgul) return; kitapAc(k); };
      kartKap.appendChild(kart);
    });
    if (!kartKap.children.length) kartKap.appendChild(el('div', 'kut-bos-yazi', 'Bu filtreyle kitap bulunamadı.'));
  }

  // ── Kart menüsü (⋯) ──
  function kartMenu(k) {
    const m = K.meta[k.url];
    const kap = el('div', 'kut-menu');
    const oge = (ik, t, f) => { const b = el('button', 'kut-menu-oge'); b.appendChild(el('span', 'kut-menu-ik', ik)); b.appendChild(el('span', null, t)); b.onclick = () => { sheetKapat(); f(); }; kap.appendChild(b); };
    oge(favHepsi()[k.url] ? '⭐' : '☆', favHepsi()[k.url] ? 'Favoriden çıkar' : 'Favoriye ekle', () => { favToggle(k.url); listeCiz(); });
    if (m) oge(okunduMu(k.url) ? '✅' : '☑', okunduMu(k.url) ? 'Okundu işaretini kaldır' : 'Okundu olarak işaretle', () => { okunduToggle(k.url); listeCiz(); });
    oge('🏷', 'Kategori: ' + kategoriOf(k), () => kategoriSec(k));
    oge('✍', yazarOf(k) ? 'Yazar: ' + yazarOf(k) : 'Yazar adı ekle', () => yazarDuzenle(k));
    if (m) oge('ⓘ', 'Kitap sağlık raporu', () => saglikAc(k));
    oge('⟳', m ? 'GitHub\'dan güncelle' : 'İndir', () => kitapIndir(k));
    sheetAc(k.ad, kap);
  }

  // ── Yazar adı (kitap başına, kullanıcı girer; yedeğe dahil) ──
  const YAZAR_ANAHTAR = 'kut_yazar_v1';
  const yazarHepsi = () => jsonOku(YAZAR_ANAHTAR, {});
  const yazarOf = (k) => String(yazarHepsi()[k.url] || '').trim();
  function yazarYaz(k, v) { const h = yazarHepsi(); v = String(v || '').trim(); if (v) h[k.url] = v; else delete h[k.url]; lsYaz(YAZAR_ANAHTAR, JSON.stringify(h)); }
  function yazarDuzenle(k) {
    const v = window.prompt('Yazar adı (boş bırakırsan silinir):', yazarOf(k));
    if (v === null) return;
    yazarYaz(k, v); listeCiz();
  }
  // Tüm kitaplar için toplu yazar girişi
  function yazarlarAc() {
    const kap = el('div', 'kut-yazarlar');
    kap.appendChild(el('div', 'kut-yardim', 'Her kitabın yazarını yaz; yazdıkça kendiliğinden kaydedilir. Kartlarda kitap adının altında görünür, aramada da bulunur.'));
    const ara = el('input', 'kut-ara-kutu'); ara.type = 'search'; ara.placeholder = '🔎 Kitap ara…'; kap.appendChild(ara);
    const liste = el('div', 'kut-yazar-liste'); kap.appendChild(liste);
    const satirlar = K.liste.slice().sort((a, b) => String(a.ad).localeCompare(String(b.ad), 'tr', { sensitivity: 'base', numeric: true })).map((k) => {
      const sat = el('label', 'kut-yazar-sat');
      sat.appendChild(el('span', 'kut-yazar-ad', k.ad));
      const inp = el('input', 'kut-yazar-inp'); inp.type = 'text'; inp.placeholder = 'Yazar adı'; inp.value = yazarOf(k);
      inp.onchange = () => { yazarYaz(k, inp.value); listeCiz(); };
      sat.appendChild(inp); liste.appendChild(sat);
      return { k, sat };
    });
    ara.oninput = () => { const q = kucuk(ara.value.trim()); satirlar.forEach((x) => { x.sat.style.display = !q || kucuk(x.k.ad).indexOf(q) >= 0 ? '' : 'none'; }); };
    sheetAc('✍ Kitap yazarları', kap);
  }

  // ── Liste araçları: arama, sıralama, kategori, favori, "okumaya devam" ──
  const FAV_ANAHTAR = 'kut_fav_v1', KATSEC_ANAHTAR = 'kut_kat_v1', LISTE_AYAR = 'kut_liste_ayar_v1';
  const KATAD_ANAHTAR = 'kut_katad_v1', KATEK_ANAHTAR = 'kut_katek_v1';
  // Kategori adı değişikliği (varsayılan ad → yeni ad) ve kullanıcının eklediği kategoriler
  const katAd = (c) => { const m = jsonOku(KATAD_ANAHTAR, {}); let x = c, n = 0; while (m[x] && m[x] !== x && n++ < 10) x = m[x]; return x; };
  const KAT_SIRA = () => { const t = []; (window.KUT_KATEGORI_SIRA || []).concat(jsonOku(KATEK_ANAHTAR, [])).forEach((c) => { c = katAd(c); if (t.indexOf(c) < 0) t.push(c); }); return t; };
  function jsonOku(a, v) { try { const x = JSON.parse(lsOku(a, '')); return x === null || x === undefined ? v : x; } catch (e) { return v; } }
  const favHepsi = () => jsonOku(FAV_ANAHTAR, {});
  function favToggle(url) { const h = favHepsi(); if (h[url]) delete h[url]; else h[url] = Date.now(); lsYaz(FAV_ANAHTAR, JSON.stringify(h)); }
  function kategoriOf(k) {
    const sec = jsonOku(KATSEC_ANAHTAR, {});
    if (sec[k.url]) return sec[k.url];
    const t = window.KUT_KATEGORI || {};
    const ad = String(k.ad || '').toLowerCase().replace(/\.txt$/, '');
    return katAd(t[ad] || t[k.ad] || 'Diğer');
  }
  const ayarOku = () => Object.assign({ sira: 'ad', kat: 'Tümü' }, jsonOku(LISTE_AYAR, {}));
  function ayarYaz(p) { lsYaz(LISTE_AYAR, JSON.stringify(Object.assign(ayarOku(), p))); }
  let _arama = '';
  const kucuk = (s) => String(s || '').toLocaleLowerCase('tr');

  function kartListesi() {
    const ay = ayarOku(), fav = favHepsi();
    let l = K.liste.slice();
    if (_arama.trim()) { const q = kucuk(_arama.trim()); l = l.filter((k) => kucuk(k.ad).indexOf(q) >= 0 || kucuk(kategoriOf(k)).indexOf(q) >= 0 || kucuk(yazarOf(k)).indexOf(q) >= 0); }
    if (ay.kat === '⭐ Favoriler') l = l.filter((k) => fav[k.url]);
    else if (ay.kat !== 'Tümü') l = l.filter((k) => kategoriOf(k) === ay.kat);
    const ilerleme = (k) => { const kn = konumOku(k.url), m = K.meta[k.url]; return kn && m && m.paraSay ? kn.pi / m.paraSay : -1; };
    const sonOkunan = (k) => { const kn = konumOku(k.url); return kn && kn.t ? kn.t : 0; };
    if (ay.sira === 'ad') l.sort((a, b) => String(a.ad).localeCompare(String(b.ad), 'tr', { sensitivity: 'base', numeric: true }));
    else if (ay.sira === 'ad-ters') l.sort((a, b) => String(b.ad).localeCompare(String(a.ad), 'tr', { sensitivity: 'base', numeric: true }));
    else if (ay.sira === 'yazar') l.sort((a, b) => { const x = yazarOf(a), y = yazarOf(b); if (!x !== !y) return x ? -1 : 1; return x.localeCompare(y, 'tr', { sensitivity: 'base' }) || String(a.ad).localeCompare(String(b.ad), 'tr', { sensitivity: 'base', numeric: true }); });
    else if (ay.sira === 'son') l.sort((a, b) => sonOkunan(b) - sonOkunan(a));
    else if (ay.sira === 'ilerleme') l.sort((a, b) => ilerleme(b) - ilerleme(a));
    else if (ay.sira === 'boyut') l.sort((a, b) => ((K.meta[b.url] || {}).boyut || 0) - ((K.meta[a.url] || {}).boyut || 0));
    // 'eklenme' = kaynak listesindeki sıra (olduğu gibi)
    // Favoriler her sıralamada üstte
    if (ay.kat === 'Tümü' && !_arama.trim()) l.sort((a, b) => (fav[b.url] ? 1 : 0) - (fav[a.url] ? 1 : 0));
    return l;
  }

  function araciKur(kap) {
    let arac = $('kut-arac');
    const ay = ayarOku();
    if (!arac) {
      arac = el('div', 'kut-arac'); arac.id = 'kut-arac';
      const ara = el('input', 'kut-ara-kutu'); ara.type = 'search'; ara.id = 'kut-ara-kutu'; ara.placeholder = '🔎 Kitap veya yazar ara…'; ara.value = _arama;
      ara.oninput = () => { _arama = ara.value; listeCiz(); };
      const sec = el('select', 'kut-sira-sec'); sec.id = 'kut-sira-sec';
      [['ad', 'A → Z'], ['ad-ters', 'Z → A'], ['yazar', 'Yazara göre'], ['son', 'Son okunan'], ['ilerleme', 'İlerleme'], ['boyut', 'Boyut'], ['eklenme', 'Ekleme sırası']].forEach(([v, t]) => { const o = el('option', '', t); o.value = v; sec.appendChild(o); });
      sec.onchange = () => { ayarYaz({ sira: sec.value }); listeCiz(); };
      const ust = el('div', 'kut-arac-ust'); ust.appendChild(ara); ust.appendChild(sec);
      arac.appendChild(ust);
      const cip = el('div', 'kut-cipler'); cip.id = 'kut-cipler'; arac.appendChild(cip);
      const devam = el('div', 'kut-devam'); devam.id = 'kut-devam'; arac.appendChild(devam);
      const kk = el('div', 'kut-kartlar'); kk.id = 'kut-kartlar';
      kap.innerHTML = ''; kap.appendChild(arac); kap.appendChild(kk);
    }
    $('kut-sira-sec').value = ay.sira;
    // kategori çipleri (sayılarla)
    const sayi = {}; K.liste.forEach((k) => { const c = kategoriOf(k); sayi[c] = (sayi[c] || 0) + 1; });
    const fav = favHepsi(); const favSay = K.liste.filter((k) => fav[k.url]).length;
    const cip = $('kut-cipler'); cip.innerHTML = '';
    const sira = ['Tümü'].concat(favSay ? ['⭐ Favoriler'] : [], KAT_SIRA().filter((c) => sayi[c]), Object.keys(sayi).filter((c) => KAT_SIRA().indexOf(c) < 0));
    sira.forEach((c) => {
      const n = c === 'Tümü' ? K.liste.length : (c === '⭐ Favoriler' ? favSay : sayi[c]);
      const b = el('button', 'kut-cip' + (ay.kat === c ? ' kut-cip-aktif' : ''), c + ' ' + n);
      b.onclick = () => { ayarYaz({ kat: c }); listeCiz(); };
      cip.appendChild(b);
    });
    { const yz = el('button', 'kut-cip', '✍'); yz.title = 'Yazar adlarını gir'; yz.onclick = yazarlarAc; cip.appendChild(yz); }
    { const yn = el('button', 'kut-cip', '⚙️'); yn.title = 'Kategorileri düzenle'; yn.onclick = kategoriYonet; cip.appendChild(yn); }
    // "Okumaya devam" — son açılan 3 kitap (arama/filtre yokken)
    const dv = $('kut-devam'); dv.innerHTML = '';
    if (ay.kat === 'Tümü' && !_arama.trim()) {
      const son = K.liste.map((k) => ({ k, kn: konumOku(k.url), m: K.meta[k.url] })).filter((x) => x.kn && x.kn.t && x.m && !okunduMu(x.k.url))
        .sort((a, b) => b.kn.t - a.kn.t).slice(0, 3);
      if (son.length) {
        dv.appendChild(el('div', 'kut-devam-baslik', '▶ Okumaya devam'));
        son.forEach((x) => {
          const yuzde = x.m.paraSay ? Math.min(100, Math.round((x.kn.pi / x.m.paraSay) * 100)) : 0;
          const b = el('button', 'kut-devam-kart');
          b.appendChild(el('span', 'kut-devam-ad', x.k.ad));
          b.appendChild(el('span', 'kut-devam-yuzde', '%' + yuzde));
          b.onclick = () => kitapAc(x.k);
          dv.appendChild(b);
        });
      }
    }
  }

  function kategoriSec(k) {
    const kap = el('div', 'kut-kat-sec');
    const mevcut = kategoriOf(k);
    const dg = katAd('Diğer'); const tum = KAT_SIRA().filter((x) => x !== dg).concat([dg]);
    tum.forEach((c) => {
      const b = el('button', 'kut-cip' + (c === mevcut ? ' kut-cip-aktif' : ''), c);
      b.onclick = () => { const h = jsonOku(KATSEC_ANAHTAR, {}); h[k.url] = c; lsYaz(KATSEC_ANAHTAR, JSON.stringify(h)); sheetKapat(); listeCiz(); };
      kap.appendChild(b);
    });
    const yeni = el('button', 'kut-cip', '➕ Yeni kategori');
    yeni.onclick = () => {
      const ad = (window.prompt('Yeni kategorinin adı:', '') || '').trim(); if (!ad) return;
      const ek = jsonOku(KATEK_ANAHTAR, []); if (KAT_SIRA().indexOf(ad) < 0 && ad !== dg) { ek.push(ad); lsYaz(KATEK_ANAHTAR, JSON.stringify(ek)); }
      const h = jsonOku(KATSEC_ANAHTAR, {}); h[k.url] = ad; lsYaz(KATSEC_ANAHTAR, JSON.stringify(h)); sheetKapat(); listeCiz();
    };
    kap.appendChild(yeni);
    sheetAc('Kategori: ' + k.ad, kap);
  }

  // Kategorileri adlandır / ekle / sil
  function kategoriYonet() {
    const kap = el('div', 'kut-kat-yon');
    const ciz = () => {
      kap.innerHTML = '';
      const dg = katAd('Diğer'); const ek = jsonOku(KATEK_ANAHTAR, []);
      const sayi = {}; K.liste.forEach((k) => { const c = kategoriOf(k); sayi[c] = (sayi[c] || 0) + 1; });
      const liste = KAT_SIRA().filter((x) => x !== dg).concat([dg]);
      liste.forEach((c) => {
        const sat = el('div', 'kut-kat-sat');
        sat.appendChild(el('span', 'kut-kat-ad', c + '  ·  ' + (sayi[c] || 0)));
        const ed = el('button', 'kut-mini', '✏️'); ed.title = 'Adını değiştir';
        ed.onclick = () => kategoriAdiDegistir(c, ciz);
        sat.appendChild(ed);
        if (ek.indexOf(c) >= 0 && !sayi[c]) { const sl = el('button', 'kut-mini', '🗑'); sl.title = 'Boş kategoriyi sil'; sl.onclick = () => { lsYaz(KATEK_ANAHTAR, JSON.stringify(ek.filter((x) => x !== c))); listeCiz(); ciz(); }; sat.appendChild(sl); }
        kap.appendChild(sat);
      });
      const yeni = el('button', 'kut-cip kut-cip-aktif', '➕ Kategori ekle'); yeni.style.marginTop = '10px';
      yeni.onclick = () => {
        const ad = (window.prompt('Yeni kategorinin adı:', '') || '').trim(); if (!ad) return;
        if (KAT_SIRA().indexOf(ad) >= 0 || ad === dg) { alert('Bu adda bir kategori zaten var.'); return; }
        const e2 = jsonOku(KATEK_ANAHTAR, []); e2.push(ad); lsYaz(KATEK_ANAHTAR, JSON.stringify(e2)); listeCiz(); ciz();
      };
      kap.appendChild(yeni);
      kap.appendChild(el('div', 'kut-yardim', 'Adı değiştirince o kategorideki tüm kitaplar yeni ada geçer. Bir kitabı başka kategoriye almak için kitap kartındaki 🏷 düğmesini kullan.'));
    };
    ciz(); sheetAc('Kategoriler', kap);
  }
  function kategoriAdiDegistir(eski, yenile) {
    const yeni = (window.prompt('“' + eski + '” için yeni ad:', eski) || '').trim(); if (!yeni || yeni === eski) return;
    const m = jsonOku(KATAD_ANAHTAR, {}); const ek = jsonOku(KATEK_ANAHTAR, []);
    // varsayılan tablodaki ve daha önce adı değişmiş tüm kökler
    const kok = {}; (window.KUT_KATEGORI_SIRA || []).concat(['Diğer'], Object.keys(m)).forEach((x) => { kok[x] = 1; });
    Object.keys(kok).forEach((x) => { if (katAd(x) === eski) m[x] = yeni; });
    lsYaz(KATAD_ANAHTAR, JSON.stringify(m));
    const ek2 = ek.map((x) => (x === eski ? yeni : x)).filter((x, i, a) => a.indexOf(x) === i); lsYaz(KATEK_ANAHTAR, JSON.stringify(ek2));
    const h = jsonOku(KATSEC_ANAHTAR, {}); Object.keys(h).forEach((u) => { if (h[u] === eski) h[u] = yeni; }); lsYaz(KATSEC_ANAHTAR, JSON.stringify(h));
    const ay = ayarOku(); if (ay.kat === eski) ayarYaz({ kat: yeni });
    listeCiz(); if (yenile) yenile();
  }

  // ── Kaynak ekranı ──────────────────────────────────────────
  function kaynakEkraniAc() {
    const ic = el('div', 'kut-form');
    ic.appendChild(el('div', 'kut-yardim',
      'Her satıra bir kitap yaz. Üç biçim de olur:\n' +
      '• dosya_adi.txt  (GitHub deponun "kitaplar" klasöründe aranır)\n' +
      '• Kitap Adı | dosya_adi.txt\n' +
      '• Kitap Adı | https://raw.githubusercontent.com/…/dosya.txt'));
    const ta = el('textarea', 'kut-ta');
    ta.rows = 9;
    ta.spellcheck = false;
    ta.value = K.liste.map((k) => k.ad + ' | ' + k.url).join('\n');
    ic.appendChild(ta);
    const b = el('button', 'kut-btn', 'Kaydet');
    b.onclick = async () => {
      const yeni = kaynakSatirlariniCozumle(ta.value);
      lsYaz(KAYNAK_ANAHTAR, JSON.stringify(yeni));
      K.liste = yeni;
      sheetKapat();
      listeCiz();
      // listede olmayan kitapların kaydını telefondan temizle (GitHub'a dokunulmaz)
      const kalan = new Set(yeni.map((x) => x.url));
      for (const url of Object.keys(K.meta)) {
        if (!kalan.has(url)) { try { await dbSil('meta', url); await dbSil('kitap', url); } catch (e) {} delete K.meta[url]; }
      }
      ilgiliOnbellekTemizle();
      listeCiz();
    };
    ic.appendChild(b);
    sheetAc('Kitap Kaynakları', ic);
  }

  // ── Sağlık raporu ──────────────────────────────────────────
  function saglikAc(k) {
    const m = K.meta[k.url];
    if (!m) return;
    const r = m.rapor || {};
    const ic = el('div', 'kut-form');
    const satir = (a, b, kotu) => {
      const s = el('div', 'kut-rapor-satir' + (kotu ? ' kut-hata' : ''));
      s.appendChild(el('span', '', a)); s.appendChild(el('b', '', String(b)));
      ic.appendChild(s);
    };
    const toplamBaslik = (r.icindekiGiris || 0);
    satir('İçindekiler girişi', toplamBaslik);
    satir('Metinde bulunan başlık', r.eslesenBaslik + ' / ' + toplamBaslik, (r.eslesmeyenBaslik || []).length > 0);
    satir('Paragraf', r.paragraf);
    satir('Dipnot (tanımlı / metinde kullanılan)', r.dipnotTanimli + ' / ' + r.dipnotKullanilan);
    satir('Tanımı eksik dipnot', r.eksikDipnotTanimi || 0, (r.eksikDipnotTanimi || 0) > 0);
    satir('Âyet atfı (metin / dipnot)', (r.atifGovde || 0) + ' / ' + (r.atifDipnot || 0));
    satir('Sûre adı yaklaşık eşleşen atıf', r.atifBulanik || 0);
    satir('Şüpheli atıf (bağlanmadı)', (r.supheli || []).length, (r.supheli || []).length > 0);
    satir('Bozuk karakter (�)', m.bozuk || 0, (m.bozuk || 0) > 0);
    satir('Ayrıştırma süresi', m.ayristirmaMs + ' ms');
    const liste = (baslik, dizi, f) => {
      if (!dizi || !dizi.length) return;
      ic.appendChild(el('div', 'kut-rapor-baslik', baslik));
      dizi.slice(0, 80).forEach((x) => ic.appendChild(el('div', 'kut-rapor-oge', f(x))));
      if (dizi.length > 80) ic.appendChild(el('div', 'kut-rapor-oge', '… ve ' + (dizi.length - 80) + ' tane daha'));
    };
    liste('İçindekilerde olup metinde bulunamayan başlıklar', r.eslesmeyenBaslik, (x) => x);
    liste('Şüpheli atıflar (yanlış bağlamamak için bağlanmadı)', r.supheli, (x) => '“' + x.metin + '” — ' + x.neden);
    ic.appendChild(el('div', 'kut-yardim', 'Not: Kitap metni hiçbir zaman değiştirilmez. Bu rapor yalnızca ayrıştırmanın neleri bulduğunu gösterir.'));
    sheetAc('ⓘ ' + k.ad, ic);
  }

  // ── Alt sayfa (sheet) ──────────────────────────────────────
  function sheetAc(baslik, icerik) {
    sheetKapat();
    const ov = el('div', 'kut-sheet-ov'); ov.id = 'kut-sheet';
    ov.onclick = (e) => { if (e.target === ov) sheetKapat(); };
    const sh = el('div', 'kut-sheet');
    const ust = el('div', 'kut-sheet-ust');
    ust.appendChild(el('div', 'kut-sheet-baslik', baslik));
    const x = el('button', 'kut-ikon', '✕'); x.onclick = sheetKapat;
    ust.appendChild(x);
    sh.appendChild(ust);
    const g = el('div', 'kut-sheet-govde');
    g.appendChild(icerik);
    sh.appendChild(g);
    ov.appendChild(sh);
    document.body.appendChild(ov);
    return g;
  }
  function sheetKapat() { const s = $('kut-sheet'); if (s) s.remove(); }

  // ── Okuma ekranı ───────────────────────────────────────────
  function konumOku(url) {
    try { return JSON.parse(lsOku(KONUM_ONEK + url, 'null')); } catch (e) { return null; }
  }
  // ── Okundu işareti (cihazda saklanır): d = 'el' | 'oto' | 'kapali' ──
  const OKUNDU_ANAHTAR = 'kut_okundu_v1';
  function okunduHepsi() { try { return JSON.parse(lsOku(OKUNDU_ANAHTAR, '{}')) || {}; } catch (e) { return {}; } }
  function okunduMu(url) { const o = okunduHepsi()[url]; return !!o && (o.d === 'el' || o.d === 'oto'); }
  function okunduYaz(url, d) { const h = okunduHepsi(); h[url] = { d, ts: Date.now() }; lsYaz(OKUNDU_ANAHTAR, JSON.stringify(h)); }
  function okunduToggle(url) { const yeni = !okunduMu(url); okunduYaz(url, yeni ? 'el' : 'kapali'); return yeni; }
  function bildir(m) { try { if (window.KutAra && 0) return; const t = el('div', 'kb-toast acik', m); document.body.appendChild(t); setTimeout(() => t.remove(), 2400); } catch (e) {} }

  function konumYaz(url, pi) { lsYaz(KONUM_ONEK + url, JSON.stringify({ pi, t: Date.now() })); }

  const FS_KITAP = 'kut_fs_kitap_v1';
  function fsOku() {
    let n = NaN;
    try { if (K.acik) { const h = JSON.parse(lsOku(FS_KITAP, '{}')) || {}; n = parseInt(h[K.acik.url], 10); } } catch (e) {}
    if (!(n >= 13 && n <= 30)) n = parseInt(lsOku(FS_ANAHTAR, '18'), 10);
    return n >= 13 && n <= 30 ? n : 18;
  }
  function fsKitapYaz(n) {
    lsYaz(FS_ANAHTAR, String(n));   // yeni açılan kitaplar son seçimle başlar
    try { if (K.acik) { const h = JSON.parse(lsOku(FS_KITAP, '{}')) || {}; h[K.acik.url] = n; lsYaz(FS_KITAP, JSON.stringify(h)); } } catch (e) {}
  }

  async function kitapAc(kayit, hedefPi, hedefAyet) {
    kabukKur();
    await metaYukle();
    if (!K.kokAcik) { K.kokAcik = true; navIt(); }
    $('kut-kok').style.display = 'flex';
    if (!K.meta[kayit.url]) {
      const tamam = await kitapIndir(kayit);
      if (!tamam) return;
    }
    let kayitDb = null;
    try { kayitDb = await dbGet('kitap', kayit.url); } catch (e) {}
    if (!kayitDb || !kayitDb.ayr || kayitDb.ayr.v !== 1) {
      const tamam = await kitapIndir(kayit);
      if (!tamam) return;
      kayitDb = await dbGet('kitap', kayit.url);
    }
    const ayr = kayitDb.ayr;
    navIt();
    K.gorunum = 'okuma';
    K.acik = { url: kayit.url, ad: kayit.ad, ayr, els: [], mevcutPi: 0 };
    $('kut-liste').style.display = 'none';
    const ok = $('kut-okuma');
    ok.style.display = 'flex';
    $('kut-baslik').textContent = kayit.ad;
    ustSagKur([
      { t: 'A−', ipucu: 'Yazıyı küçült', f: () => fsDegistir(-1) },
      { t: 'A+', ipucu: 'Yazıyı büyüt', f: () => fsDegistir(1) },
      { t: '✨', ipucu: 'Otomatik biçim (alıntı, Arapça, madde) aç/kapat', f: () => { const g = $('kut-metin'); if (!g) return; const a = g.classList.toggle('kut-oto'); lsYaz('kut_otobicim', a ? '1' : '0'); bildir(a ? '✨ Otomatik biçim açık' : 'Otomatik biçim kapalı'); } },
      { t: okunduMu(kayit.url) ? '✅' : '☑', ipucu: 'Okundu olarak işaretle', f: (b) => { const v = okunduToggle(kayit.url); b.textContent = v ? '✅' : '☑'; bildir(v ? '✅ Kitap okundu olarak işaretlendi' : 'Okundu işareti kaldırıldı'); } },
      { t: '🤖', ipucu: 'Yapay zekâ: bölüm özeti, soru, analiz', f: () => window.KutYZ && window.KutYZ.kitapAc && window.KutYZ.kitapAc() },
      { t: '📝', ipucu: 'Bu kitabın notları', f: () => window.KutNot && window.KutNot.kitapNotlariAc() },
      { t: '✏️', ipucu: 'Düzenle: metin, paragraf, başlık', f: () => window.KutDuzenle && window.KutDuzenle.ac() },
      { t: '☰', ipucu: 'İçindekiler', f: icindekilerAc }
    ]);
    okumaCiz(hedefPi, hedefAyet);
  }

  function okumaKapat() {
    if (K.acik) { konumuKaydet(); }
    K.acik = null;
    $('kut-okuma').innerHTML = '';
    listeGoster();
    listeCiz();
  }

  function fsDegistir(d) {
    const n = Math.max(13, Math.min(30, fsOku() + d * 2));
    fsKitapYaz(n);
    const g = $('kut-metin');
    if (!g || !K.acik) return;
    const pi = K.acik.mevcutPi;
    g.style.fontSize = n + 'px';
    konumaGit(pi, false);
  }

  // Metni; âyet atıfı ve dipnot işaretleriyle DOM parçalarına çevirir. Metin birebir korunur.
  function isaretli(t, atList, fnList, baglam) {
    const ev = [];
    (atList || []).forEach((a) => ev.push({ b: a.bas, e: a.bit, tip: 'a', v: a }));
    (fnList || []).forEach((f) => ev.push({ b: f.bas, e: f.bit, tip: 'f', v: f }));
    ev.sort((x, y) => x.b - y.b || y.e - x.e);
    const frag = document.createDocumentFragment();
    let son = 0;
    ev.forEach((o) => {
      if (o.b < son || o.e > t.length) return;
      if (o.b > son) frag.appendChild(document.createTextNode(t.slice(son, o.b)));
      const metin = t.slice(o.b, o.e);
      if (o.tip === 'a') {
        const s = el('span', 'kut-at' + (o.v.bulanik ? ' kut-bulanik' : ''), metin);
        s.dataset.s = o.v.s;
        s.dataset.p = JSON.stringify(o.v.parcalar);
        s.title = sureAdi(o.v.s) + ' ' + o.v.s + ':' + o.v.parcalar.map((p) => p[0] === p[1] ? p[0] : p[0] + '-' + p[1]).join(',');
        frag.appendChild(s);
      } else {
        const sup = el('sup', 'kut-fnsup');
        const b = el('span', 'kut-fn', metin);
        b.dataset.fk = o.v.anahtar;
        sup.appendChild(b);
        frag.appendChild(sup);
      }
      son = o.e;
    });
    if (son < t.length) frag.appendChild(document.createTextNode(t.slice(son)));
    return frag;
  }

  // ── Otomatik okuma biçimi: metin değişmez; yalnız tırnak içi, Arapça, kaynak parantezi ve madde başları
  //    ek <span> ile sarılır (textContent aynı kalır → not/vurgu konumları bozulmaz). Görünüm .kut-oto sınıfıyla açılıp kapanır.
  const AR = '\\u0600-\\u06FF\\u0750-\\u077F\\uFB50-\\uFDFF\\uFE70-\\uFEFF';
  const OTO_RE = new RegExp('([' + AR + ']+(?:[\\s\\u060C\\u061B.:()\\-]+[' + AR + ']+)*)|(\\u201C[^\\u201D\\n]{3,}\\u201D|\\u00AB[^\\u00BB\\n]{3,}\\u00BB|"[^"\\n]{3,}")|(\\((?:[^()\\n]{3,90})\\))', 'g');
  const AR_TEST = new RegExp('[' + AR + ']', 'g');
  const KAYNAK_RE = /Buh[âa]r[îi]|Müslim|Muslim|Tirmiz[îi]|Eb[ûu] D[âa]v[ûu]d|Nes[âa][îi]|[İI]bn M[âa]ce|Ahmed|D[âa]rim[îi]|Beyhak[îi]|Taber[âa]n[îi]|H[âa]kim|Muvatta|Sahih|Sünen|Müsned|\bbk\.|\bs\.\s?\d|c\.\s?\d|\bs\.\d/i;
  const MADDE_RE = /^(\s*)((?:\d{1,2}|[a-zçğıöşü])[.)]\s|[-–—•·]\s)/i;
  function otoBicim(d, t) {
    if (!t || t.length < 4) return;
    const harf = (t.match(/[A-Za-zÇĞİÖŞÜÂÎÛçğıöşüâîû]/g) || []).length, ar = (t.match(AR_TEST) || []).length;
    if (ar && ar / (ar + harf) > 0.6) { d.classList.add('kut-p-ar'); }
    let q = 0;
    const w = document.createTreeWalker(d, NodeFilter.SHOW_TEXT, { acceptNode: (n) => n.parentElement.closest('.kut-at,.kut-fn') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT });
    const dugumler = []; let n; while ((n = w.nextNode())) dugumler.push(n);
    dugumler.forEach((tn) => {
      const s = tn.nodeValue; OTO_RE.lastIndex = 0; let m, son = 0, frag = null;
      while ((m = OTO_RE.exec(s)) !== null) {
        let cls = null;
        if (m[1]) cls = 'kut-ar'; else if (m[2]) cls = 'kut-q'; else if (m[3] && KAYNAK_RE.test(m[3]) && !AR_TEST.test(m[3])) cls = 'kut-kay';
        AR_TEST.lastIndex = 0;
        if (!cls) continue;
        if (!frag) frag = document.createDocumentFragment();
        if (m.index > son) frag.appendChild(document.createTextNode(s.slice(son, m.index)));
        frag.appendChild(el('span', cls, m[0])); son = m.index + m[0].length;
        if (cls === 'kut-q') q += m[0].length;
      }
      if (frag) { if (son < s.length) frag.appendChild(document.createTextNode(s.slice(son))); tn.parentNode.replaceChild(frag, tn); }
    });
    if (q / t.length > 0.6 && /^\s*[\u201C\u00AB"]/.test(t)) d.classList.add('kut-p-alinti');
    const mm = t.match(MADDE_RE);
    if (mm && !d.classList.contains('kut-p-ar')) {
      d.classList.add('kut-p-madde');
      const ilk = d.firstChild;
      if (ilk && ilk.nodeType === 3 && ilk.nodeValue.startsWith(mm[0])) {
        const rest = ilk.splitText(mm[1].length + mm[2].length);
        const sp = el('span', 'kut-mad', ilk.nodeValue); ilk.parentNode.replaceChild(sp, ilk); void rest;
      }
    }
  }
  const otoAcik = () => lsOku('kut_otobicim', '1') !== '0';

  function okumaCiz(hedefPi, hedefAyet) {
    const ok = $('kut-okuma');
    ok.innerHTML = '';
    const ayr = K.acik.ayr;

    const bant = el('div', 'kut-bant'); bant.id = 'kut-bant';
    ok.appendChild(bant);

    const kaydir = el('div', 'kut-kaydir'); kaydir.id = 'kut-kaydir';
    const metin = el('div', 'kut-metin'); metin.id = 'kut-metin';
    metin.style.fontSize = fsOku() + 'px';
    if (otoAcik()) metin.classList.add('kut-oto');
    const frag = document.createDocumentFragment();
    ayr.paras.forEach((p, pi) => {
      let d;
      if (p.k === 'h') {
        const hd = ayr.heads[p.hid];
        d = el('div', 'kut-h kut-h' + Math.min(5, Math.max(1, hd.lv)));
        d.textContent = p.t;
      } else {
        d = el('p', 'kut-p');
        d.appendChild(isaretli(p.t, p.at, p.fn));
        try { otoBicim(d, p.t); } catch (e) {}
      }
      d.dataset.pi = pi;
      d.id = 'kp-' + pi;
      K.acik.els[pi] = d;
      frag.appendChild(d);
    });
    metin.appendChild(frag);
    kaydir.appendChild(metin);
    ok.appendChild(kaydir);

    metin.addEventListener('click', metinTikla);
    let zaman = null;
    kaydir.addEventListener('scroll', () => {
      clearTimeout(zaman);
      zaman = setTimeout(konumuKaydet, 350);
    }, { passive: true });

    if (window.KutNot) { try { window.KutNot.okumaHazir(); } catch (e) { console.warn('Not kancası:', e); } }

    let pi = 0;
    if (hedefPi !== undefined && hedefPi !== null) pi = hedefPi;
    else { const kn = konumOku(K.acik.url); if (kn && kn.pi < ayr.paras.length) pi = kn.pi; }
    konumaGit(pi, hedefPi !== undefined && hedefPi !== null, hedefAyet);
  }

  function ilkGorunenPi() {
    const kaydir = $('kut-kaydir');
    const els = K.acik.els;
    const ust = kaydir.getBoundingClientRect().top + 4;
    let lo = 0, hi = els.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (els[mid].getBoundingClientRect().bottom > ust) hi = mid; else lo = mid + 1;
    }
    return lo;
  }

  function bantiGuncelle(pi) {
    const ayr = K.acik.ayr;
    const baslar = ayr.heads;
    let lo = 0, hi = baslar.length - 1, bul = -1;
    while (lo <= hi) { const mid = (lo + hi) >> 1; if (baslar[mid].pi <= pi) { bul = mid; lo = mid + 1; } else hi = mid - 1; }
    const b = $('kut-bant');
    if (b) b.textContent = bul >= 0 ? baslar[bul].t : '';
  }

  function konumuKaydet() {
    if (!K.acik || !$('kut-kaydir')) return;
    const pi = ilkGorunenPi();
    K.acik.mevcutPi = pi;
    konumYaz(K.acik.url, pi);
    bantiGuncelle(pi);
    // Kitabın %95'inden sonrasına gelindiyse (ve kullanıcı elle kapatmadıysa) otomatik "okundu"
    const n = K.acik.ayr.paras.length;
    if (n > 20 && pi >= Math.floor(n * 0.95)) {
      const o = okunduHepsi()[K.acik.url];
      if (!o) { okunduYaz(K.acik.url, 'oto'); bildir('📗 Kitabı bitirdin — okundu olarak işaretlendi'); const b = [...document.querySelectorAll('#kut-ust-sag .kut-ikon')].find((x) => x.title === 'Okundu olarak işaretle'); if (b) b.textContent = '✅'; }
    }
  }

  function konumaGit(pi, vurgula, hedefAyet) {
    const kaydir = $('kut-kaydir');
    const e = K.acik && K.acik.els[pi];
    if (!kaydir || !e) return;
    const yap = () => {
      kaydir.scrollTop += e.getBoundingClientRect().top - kaydir.getBoundingClientRect().top - 8;
      K.acik.mevcutPi = pi;
      bantiGuncelle(pi);
    };
    yap();
    requestAnimationFrame(yap); // yerleşim oturduktan sonra bir kez daha
    if (vurgula) {
      e.classList.add('kut-flash');
      setTimeout(() => e.classList.remove('kut-flash'), 2600);
      if (hedefAyet) {
        const [s, a] = hedefAyet;
        e.querySelectorAll('.kut-at').forEach((x) => {
          if (+x.dataset.s !== s) return;
          if (JSON.parse(x.dataset.p).some((p) => a >= p[0] && a <= p[1])) x.classList.add('kut-hedef');
        });
      }
    }
  }

  // ── Tıklamalar ─────────────────────────────────────────────
  function metinTikla(ev) {
    const at = ev.target.closest('.kut-at');
    if (at) return atifTikla(at);
    const fn = ev.target.closest('.kut-fn');
    if (fn) return dipnotAc(fn.dataset.fk);
    const vur = ev.target.closest('.kut-vur');
    if (vur && window.KutNot && !String(window.getSelection && window.getSelection()).length) {
      // Yalnız vurgu / işaret / biçim varsa not açılmaz (küçük, kendiliğinden kaybolan menü çıkar); metinli not tam sayfa açılır
      if (window.KutNot.notluMu && !window.KutNot.notluMu(vur.dataset.nid)) return window.KutNot.vurguMenu(vur, ev);
      return window.KutNot.notAc(vur.dataset.nid);
    }
  }

  function atifTikla(x) {
    const s = parseInt(x.dataset.s, 10);
    const parcalar = JSON.parse(x.dataset.p);
    const ayetler = [];
    parcalar.forEach(([a, b]) => { for (let i = a; i <= Math.min(b, a + 60); i++) ayetler.push(i); });
    // Kelime işareti için bağlam: hangi kitap + hangi paragraf (veya dipnot)
    const bagKur = () => {
      try {
        const pe = x.closest('[data-pi]'); const dn = x.closest('.kut-dipnot');
        const yer = dn && dn.dataset.fk ? 'F' + dn.dataset.fk : (pe && pe.dataset.pi !== undefined ? 'P' + pe.dataset.pi : null);
        if (window.AyetKelime && K.acik && yer) window.AyetKelime.baglamKur({ url: K.acik.url, yer });
      } catch (e) {}
    };
    if (ayetler.length === 1) { sheetKapat(); bagKur(); ayetAc(s, ayetler[0]); return; }
    if (window.AyetGezgin) { sheetKapat(); bagKur(); window.AyetGezgin.ac(s, ayetler); return; }   // birden çok âyet: kaydırmalı gezgin
    const ic = el('div', 'kut-form');
    ic.appendChild(el('div', 'kut-yardim', sureAdi(s) + ' sûresinde hangi âyeti açalım?'));
    const sar = el('div', 'kut-ayet-liste');
    ayetler.forEach((a) => {
      const b = el('button', 'kut-btn kut-btn-ince', sureAdi(s) + ' ' + s + ':' + a);
      b.onclick = () => { sheetKapat(); bagKur(); ayetAc(s, a); };
      sar.appendChild(b);
    });
    ic.appendChild(sar);
    sheetAc('Âyet seç', ic);
  }

  function ayetAc(s, a) {
    if (typeof ayetDetayAc === 'function') ayetDetayAc(s, a);
  }

  function dipnotAc(fk) {
    const f = K.acik && K.acik.ayr.fns[fk];
    if (!f) return;
    const no = fk.split(':')[1];
    const ic = el('div', 'kut-dipnot'); ic.dataset.fk = fk;
    ic.appendChild(el('b', 'kut-dipnot-no', '[' + no + '] '));
    ic.appendChild(isaretli(f.t, f.at, null));
    ic.addEventListener('click', (ev) => { const at = ev.target.closest('.kut-at'); if (at) atifTikla(at); });
    sheetAc('Dipnot ' + no, ic);
  }

  // ── İçindekiler ────────────────────────────────────────────
  // ── Yer imleri (kitap başına; paragraf kayarsa metin parçasından yeniden bulunur) ──
  const YERIMI_ANAHTAR = 'kut_yerimi_v1';
  function yerimiHepsi() { try { return JSON.parse(lsOku(YERIMI_ANAHTAR, '{}')) || {}; } catch (e) { return {}; } }
  function yerimiListe() { return K.acik ? (yerimiHepsi()[K.acik.url] || []) : []; }
  function yerimiYaz(l) { const h = yerimiHepsi(); h[K.acik.url] = l; lsYaz(YERIMI_ANAHTAR, JSON.stringify(h)); }
  function yerimiPi(y) {
    const P = K.acik.ayr.paras;
    if (P[y.pi] && P[y.pi].t.slice(0, 50) === y.s) return y.pi;
    let en = -1, fark = 1e9;
    for (let i = 0; i < P.length; i++) { if (P[i].t.slice(0, 50) === y.s && Math.abs(i - y.pi) < fark) { en = i; fark = Math.abs(i - y.pi); } }
    return en >= 0 ? en : Math.min(y.pi, P.length - 1);
  }
  function yerimiCiz(kap, sekmeDugme) {
    kap.innerHTML = '';
    const ekle = el('button', 'kut-btn', '➕ Şu an okunan yere yer imi koy');
    ekle.onclick = () => {
      const pi = ilkGorunenPi(); const P = K.acik.ayr.paras; const p = P[pi];
      if (!p) return;
      let bas = ''; K.acik.ayr.heads.forEach((h) => { if (h.pi <= pi) bas = h.t; });
      const l = yerimiListe().filter((y) => y.pi !== pi);
      l.push({ pi, s: p.t.slice(0, 50), ad: bas, ts: Date.now() });
      l.sort((a, b) => a.pi - b.pi);
      yerimiYaz(l); bildir('🔖 Yer imi eklendi');
      yerimiCiz(kap, sekmeDugme);
    };
    kap.appendChild(ekle);
    const l = yerimiListe();
    if (sekmeDugme) sekmeDugme.textContent = '🔖 Yer imleri (' + l.length + ')';
    if (!l.length) kap.appendChild(el('div', 'kut-yardim', 'Henüz yer imi yok. Okurken bu ekrandan ekleyebilirsiniz.'));
    l.forEach((y, i) => {
      const sat = el('div', 'kut-yerimi-sat');
      const b = el('button', 'kut-ic-oge', (y.ad ? y.ad + ' — ' : '') + y.s + (y.s.length >= 50 ? '…' : ''));
      b.onclick = () => { const pi = yerimiPi(y); sheetKapat(); konumaGit(pi, true); konumuKaydet(); };
      const sil = el('button', 'kut-mini', '✕'); sil.title = 'Yer imini sil';
      sil.onclick = () => { const x = yerimiListe(); x.splice(i, 1); yerimiYaz(x); yerimiCiz(kap, sekmeDugme); };
      sat.appendChild(b); sat.appendChild(sil); kap.appendChild(sat);
    });
  }

  function icindekilerAc() {
    if (!K.acik) return;
    const heads = K.acik.ayr.heads;
    const ic = el('div', 'kut-ic');
    const sekme = el('div', 'kut-sekme');
    const sB = el('button', 'kut-cip kut-cip-aktif', 'İçindekiler'), sY = el('button', 'kut-cip', '🔖 Yer imleri (' + yerimiListe().length + ')');
    sekme.appendChild(sB); sekme.appendChild(sY);
    ic.appendChild(sekme);
    const yerimiKap = el('div', 'kut-yerimi'); yerimiKap.style.display = 'none';
    ic.appendChild(yerimiKap);
    const baslikKap = el('div', 'kut-ic-kap');
    ic.appendChild(baslikKap);
    sB.onclick = () => { yerimiKap.style.display = 'none'; baslikKap.style.display = ''; sB.classList.add('kut-cip-aktif'); sY.classList.remove('kut-cip-aktif'); };
    sY.onclick = () => { baslikKap.style.display = 'none'; yerimiKap.style.display = ''; sY.classList.add('kut-cip-aktif'); sB.classList.remove('kut-cip-aktif'); yerimiCiz(yerimiKap, sY); };
    const ara = el('input', 'kut-ara');
    ara.type = 'search'; ara.placeholder = 'Başlıklarda ara…';
    baslikKap.appendChild(ara);
    const liste = el('div', 'kut-ic-liste');
    baslikKap.appendChild(liste);
    const mevcutPi = K.acik.mevcutPi;
    let aktifId = -1;
    heads.forEach((h) => { if (h.pi <= mevcutPi) aktifId = h.id; });
    const N = typeof KTP !== 'undefined' ? KTP.norm : (s) => s.toLowerCase();
    const cizliste = (sorgu) => {
      liste.innerHTML = '';
      const q = sorgu ? N(sorgu) : '';
      heads.forEach((h) => {
        if (q && !N(h.t).includes(q)) return;
        const b = el('button', 'kut-ic-oge kut-ic-l' + Math.min(5, h.lv) + (h.id === aktifId ? ' kut-aktif' : ''), h.t);
        b.onclick = () => { sheetKapat(); konumaGit(h.pi, true); konumuKaydet(); };
        if (!window.KutNot || !window.KutNot.baslikNotuAc) { liste.appendChild(b); return; }
        const sat = el('div', 'kut-ic-sat'); const say = window.KutNot.baslikNotSay(h.pi);
        const nb = el('button', 'kut-ic-not' + (say ? ' var' : ''), say ? '📝 ' + say : '＋📝'); nb.title = say ? 'Başlık notunu aç' : 'Bu başlığa not ekle';
        nb.onclick = (e) => { e.stopPropagation(); window.KutNot.baslikNotuAc(h.pi); };
        sat.appendChild(b); sat.appendChild(nb); liste.appendChild(sat);
      });
      if (!liste.children.length) liste.appendChild(el('div', 'kut-yardim', 'Eşleşen başlık yok.'));
    };
    ara.oninput = () => cizliste(ara.value);
    cizliste('');
    const yenile = () => { if (!liste.isConnected) { document.removeEventListener('kutnot:degisti', yenile); return; } cizliste(ara.value); };
    document.addEventListener('kutnot:degisti', yenile);
    const g = sheetAc('İçindekiler (' + heads.length + ')', ic);
    setTimeout(() => { const a = liste.querySelector('.kut-aktif'); if (a) a.scrollIntoView({ block: 'center' }); }, 30);
  }

  // ── Âyet ekranındaki "İlgili Konular" ──────────────────────
  let _tersOnbellek = null; // [{kayit, ters}]
  function ilgiliOnbellekTemizle() { _tersOnbellek = null; }

  async function tersYukle() {
    if (_tersOnbellek) return _tersOnbellek;
    await metaYukle();
    const kaynak = K.liste.length ? K.liste : kaynaklariOku();
    const sirali = [];
    kaynak.forEach((k) => { const m = K.meta[k.url]; if (m && m.ters) sirali.push({ kayit: k, ters: m.ters }); });
    _tersOnbellek = sirali;
    return sirali;
  }

  async function ilgiliSayisi(s, a) {
    const t = await tersYukle();
    const anahtar = s + ':' + a;
    let n = 0;
    t.forEach((x) => { if (x.ters[anahtar]) n += x.ters[anahtar].length; });
    if (window.KutNot) n += window.KutNot.ayetNotlari(s, a).length;
    return n;
  }

  window.kutIlgiliButonuEkle = function (satir, sNo, aNo) {
    // Yalnızca ilgili konu varsa görünür; yoksa ekranda hiçbir şey eklemez.
    const hizli = lsOku(KAYNAK_ANAHTAR, '[]');
    if (!hizli || hizli === '[]') return;
    const b = el('button', 'ayet-ekstra-btn');
    b.dataset.goster = 'derinlik';
    b.style.display = 'none';
    b.onclick = () => ilgiliAc(sNo, aNo);
    satir.appendChild(b);
    ilgiliSayisi(sNo, aNo).then((n) => {
      if (n > 0) {
        b.textContent = '📚 İlgili Konular (' + n + ')';
        b.style.display = '';
        b.style.borderColor = 'var(--gold)';
        b.style.color = 'var(--gold)';
        b.style.borderStyle = 'solid';
      }
    }).catch(() => {});
  };

  function yol(ayr, hid) {
    const h = ayr.heads;
    if (hid === null || hid === undefined || !h[hid]) return [];
    const p = [h[hid].t];
    let lv = h[hid].lv;
    for (let j = hid - 1; j >= 0 && lv > 1; j--) {
      if (h[j].lv < lv) { p.unshift(h[j].t); lv = h[j].lv; }
    }
    return p.slice(-3);
  }

  async function ilgiliAc(s, a) {
    const t = await tersYukle();
    const anahtar = s + ':' + a;
    const ic = el('div', 'kut-form');
    const hedef = [];
    t.forEach((x) => { (x.ters[anahtar] || []).forEach(([pi, hid]) => hedef.push({ kayit: x.kayit, pi, hid })); });
    const notlarim = window.KutNot ? window.KutNot.ayetNotlari(s, a) : [];
    if (!hedef.length && !notlarim.length) { ic.appendChild(el('div', 'kut-yardim', 'Bu âyete bağlı konu bulunamadı.')); sheetAc('İlgili Konular', ic); return; }
    if (notlarim.length) {
      ic.appendChild(el('div', 'kut-yardim', 'Notlarım'));
      notlarim.forEach((n) => ic.appendChild(window.KutNot.notKarti(n, () => { sheetKapat(); try { modalKapat(); } catch (e) {} })));
    }
    const kitaplar = {};
    for (const h of hedef) {
      if (!kitaplar[h.kayit.url]) {
        try { const r = await dbGet('kitap', h.kayit.url); kitaplar[h.kayit.url] = r ? r.ayr : null; } catch (e) { kitaplar[h.kayit.url] = null; }
      }
    }
    ic.appendChild(el('div', 'kut-yardim', sureAdi(s) + ' ' + s + ':' + a + ' âyetine atıf yapılan konular. Dokununca kitapta o yere gidilir.'));
    hedef.forEach((h) => {
      const ayr = kitaplar[h.kayit.url];
      if (!ayr) return;
      const p = ayr.paras[h.pi];
      const kart = el('button', 'kut-ilgili');
      kart.appendChild(el('div', 'kut-ilgili-kitap', h.kayit.ad));
      const y = yol(ayr, h.hid);
      kart.appendChild(el('div', 'kut-ilgili-yol', y.length ? y.join(' › ') : '(başlık öncesi)'));
      if (p && p.t) kart.appendChild(el('div', 'kut-ilgili-ozet', p.t.length > 160 ? p.t.slice(0, 160) + '…' : p.t));
      kart.onclick = () => {
        sheetKapat();
        try { modalKapat(); } catch (e) {}
        if (K.kokAcik && K.gorunum === 'okuma' && K.acik && K.acik.url === h.kayit.url) {
          konumaGit(h.pi, true, [s, a]);
        } else {
          kitapAc(h.kayit, h.pi, [s, a]);
        }
      };
      ic.appendChild(kart);
    });
    sheetAc('📚 İlgili Konular (' + (hedef.length + notlarim.length) + ')', ic);
  }
  window.kutIlgiliAc = ilgiliAc;

  // Not defteri modülü (7b-kutuphane-notlar.js) için iç API
  // Hazır ham metni ayrıştırıp telefona kaydeder (indirmeden). Düzenleme modu kullanır.
  async function hamIsle(url, ad, ham) {
    const t0 = Date.now();
    const ayr = await ayristir(ham);
    const ters = {};
    const t = KTP.tersIndeks(ayr);
    Object.keys(t).forEach((k) => { ters[k] = t[k].map((x) => [x.pi, x.hid]); });
    const eski = K.meta[url] || {};
    const meta = Object.assign({}, eski, {
      url, ad, boyut: ham.length, guncellendi: Date.now(), ayristirmaMs: Date.now() - t0,
      baslikSay: ayr.heads.length, paraSay: ayr.paras.length, atifSay: ayr.atifler.length,
      rapor: ayr.rapor, bozuk: (ham.match(/\uFFFD/g) || []).length, ters, surum: ayr.v
    });
    await dbPut('kitap', { url, ayr });
    await dbPut('meta', meta);
    K.meta[url] = meta;
    ilgiliOnbellekTemizle();
    return ayr;
  }

  window.KutIc = {
    ayristir, hamIsle, okumaCiz, konumuKaydet,
    K, el, sheetAc, sheetKapat, konumaGit, kitapAc, ayetAc, sureAdi, kutuphaneAc,
    meta: () => K.meta, metaYukle,
    kaynaklar: () => (K.liste.length ? K.liste : kaynaklariOku()),
    kitapGetir: async (url) => { try { const r = await dbGet('kitap', url); return r ? r.ayr : null; } catch (e) { return null; } }
  };
})();
