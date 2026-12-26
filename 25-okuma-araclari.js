/* 25-okuma-araclari.js — Kütüphane, Tefsir ve Kavram makaleleri için ortak okuma araçları.
 *   🎯 Odak modu  : metin kesintisiz akar; ekranın ortasındaki paragraf parlak, diğerleri soluk.
 *   ＋ Karta çevir : seçili metin (veya ortadaki paragraf) karta dönüşür. Kartlar düz ya da boşluk doldurma olur.
 *   🗂 Kartlar     : kartları listele, düzenle (metin, not, kaynak, gizli kelimeler, tür), sil, çalış.
 *   Aa             : tema ve yazı ayarları (18-tefsir-tema.js).
 * Metne dokunmaz: yalnız görünüm ve ayrı bir kart deposu (oa_kartlar_v1 + GitHub data/kartlar.json). */
(function () {
  'use strict';
  const AYAR = 'oa_v1', KART = 'oa_kartlar_v1', KIRLI = 'oa_kirli', DOSYA = 'data/kartlar.json';
  const OAGE = '#kut-metin .kut-p,#kut-metin .kut-h,.kk-metin .kk-p,.kk-metin .kk-madde,#tefsirler-ic .tk-metin p';
  const BAGLAM = '#kut-metin,.kk-metin,#tefsirler-ic .tk-metin,#tefsirler-ic .tk-meal';
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const lsO = (k, v) => { try { const x = localStorage.getItem(k); return x === null ? v : x; } catch (e) { return v; } };
  const lsY = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  const yeniId = () => 'k' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const gorunur = (e) => !!(e && e.getClientRects().length);

  /* ───────── stil ───────── */
  const st = document.createElement('style');
  st.textContent = `
  #oa-fab{position:fixed;right:0;bottom:96px;z-index:9000;display:none;flex-direction:row-reverse;align-items:center;gap:8px;transition:opacity .25s,transform .25s}
  #oa-fab.kay{opacity:0;pointer-events:none;transform:translateX(30px)}
  #oa-fab .oa-tg{width:30px;height:38px;border-radius:19px 0 0 19px;border:1px solid var(--border,#ccc);border-right:0;background:var(--paper,#fff);color:var(--ink,#222);font-size:16px;line-height:1;cursor:pointer;padding:0;opacity:.5;box-shadow:0 2px 8px rgba(0,0,0,.18)}
  #oa-fab.acik .oa-tg{opacity:1}
  #oa-fab .oa-alt{display:none;flex-direction:row;gap:8px;padding-right:2px}
  #oa-fab.acik .oa-alt{display:flex}
  #oa-fab .oa-alt button{width:44px;height:44px;border-radius:50%;border:1px solid var(--border,#ccc);background:var(--paper,#fff);color:var(--ink,#222);font-size:19px;line-height:1;cursor:pointer;box-shadow:0 2px 10px rgba(0,0,0,.22);padding:0;font-family:"Source Serif 4",serif;font-weight:700}
  #oa-fab .oa-alt button.on{background:var(--gold,#b8902f);color:#fff;border-color:transparent}
  #oa-sec{position:fixed;top:64px;left:50%;transform:translateX(-50%);z-index:9999;display:none}
  #oa-sec button{border:0;border-radius:999px;background:var(--ink,#222);color:var(--paper,#fff);font:600 14px "Source Serif 4",serif;padding:10px 16px;box-shadow:0 3px 14px rgba(0,0,0,.35);cursor:pointer}
  html.oa-odak :is(${OAGE}):not(.oa-cur){opacity:.3;transition:opacity .22s}
  html.oa-odak :is(${OAGE}).oa-cur{opacity:1;transition:opacity .22s}
  html.oa-odak :is(#kut-metin .kut-h):not(.oa-cur){opacity:.5}
  .oa-md{position:fixed;inset:0;z-index:10001;background:rgba(0,0,0,.5);display:flex;align-items:flex-end;justify-content:center}
  .oa-md>div{background:var(--paper2,#fff);color:var(--ink,#222);width:100%;max-width:600px;border-radius:18px 18px 0 0;padding:16px 16px 22px;box-sizing:border-box;font-family:"Source Serif 4",serif;max-height:90vh;overflow:auto}
  .oa-md h4{margin:0 0 12px;font:700 17px "Playfair Display","Source Serif 4",serif;display:flex;justify-content:space-between;align-items:center;gap:8px}
  .oa-md h4 button{border:0;background:none;color:var(--muted,#777);font-size:20px;cursor:pointer}
  .oa-md label{display:block;font-size:12.5px;color:var(--muted,#777);margin:12px 0 5px;letter-spacing:.03em}
  .oa-md textarea,.oa-md input[type=text]{width:100%;box-sizing:border-box;padding:10px 12px;border:1px solid var(--border,#ccc);border-radius:12px;background:var(--paper,#fff);color:var(--ink,#222);font:16px/1.5 "Source Serif 4",serif;resize:vertical}
  .oa-seg{display:flex;gap:8px}.oa-seg button,.oa-ch{padding:9px 14px;border-radius:999px;border:1px solid var(--border,#ccc);background:var(--paper,#fff);color:var(--ink,#222);font:600 13.5px "Source Serif 4",serif;cursor:pointer}
  .oa-seg button.on,.oa-ch.on{background:var(--ink,#222);color:var(--paper,#fff);border-color:var(--ink,#222)}
  .oa-sat{display:flex;gap:8px;margin-top:16px;flex-wrap:wrap}.oa-sat button{flex:1;min-width:90px;padding:12px;border-radius:12px;border:1px solid var(--border,#ccc);background:var(--paper,#fff);color:var(--ink,#222);font:700 15px "Source Serif 4",serif;cursor:pointer}
  .oa-sat button.ana{background:var(--gold,#b8902f);color:#fff;border-color:transparent}.oa-sat button.tehlike{color:#b84a42}
  .oa-kel{display:flex;flex-wrap:wrap;gap:6px;padding:10px;border:1px dashed var(--border,#ccc);border-radius:12px;max-height:38vh;overflow:auto;line-height:1.2}
  .oa-w{padding:6px 9px;border-radius:8px;background:var(--paper,#fff);border:1px solid var(--border,#ccc);font-size:15px;cursor:pointer;user-select:none;-webkit-user-select:none}
  .oa-w.on{background:var(--gold,#b8902f);color:#fff;border-color:transparent}
  .oa-ipucu{font-size:12.5px;color:var(--muted,#777);margin:2px 0 6px}
  .oa-liste{display:flex;flex-direction:column;gap:10px;margin-top:10px}
  .oa-kart{border:1px solid var(--border,#ddd);border-radius:14px;padding:12px 14px;background:var(--paper,#fff)}
  .oa-kart .oa-m{font-size:16px;line-height:1.65;white-space:pre-wrap}
  .oa-kart .oa-gz{display:inline-block;min-width:2.2em;border-radius:6px;background:var(--gold,#b8902f);color:transparent;cursor:pointer;vertical-align:baseline;user-select:none;-webkit-user-select:none}
  .oa-kart .oa-gz.ac{background:rgba(184,144,47,.2);color:inherit}
  .oa-kart .oa-nt{margin-top:8px;font-size:14px;color:var(--muted,#777);font-style:italic;white-space:pre-wrap}
  .oa-kart .oa-alt{display:flex;align-items:center;gap:6px;margin-top:10px;font-size:12px;color:var(--muted,#777)}
  .oa-kart .oa-alt span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .oa-kart .oa-alt button{border:1px solid var(--border,#ccc);background:none;border-radius:9px;width:34px;height:34px;font-size:15px;cursor:pointer;color:var(--ink,#222)}
  .oa-tur{display:inline-block;font-size:11px;font-weight:700;letter-spacing:.06em;color:var(--gold,#b8902f);margin-bottom:5px}
  .oa-toast{position:fixed;left:50%;transform:translateX(-50%);bottom:150px;z-index:10002;background:var(--ink,#222);color:var(--paper,#fff);padding:10px 14px;border-radius:14px;font-size:14px;display:flex;gap:12px;align-items:center;box-shadow:0 4px 16px rgba(0,0,0,.35)}
  .oa-toast button{border:0;background:none;color:var(--gold2,#f1d9a0);font-weight:700;font-size:14px;cursor:pointer}
  /* tema: kütüphane ve kavram makaleleri */
  html[data-tt] #kut-okuma{background:var(--tt-bg);color:var(--ink)}
  html[data-tt] #kut-metin{color:var(--ink)}html[data-tt] #kut-metin .kut-p{line-height:var(--tt-lh)}
  html[data-tt] .kk-metin{background:var(--tt-bg);color:var(--ink);font-size:var(--tt-fs);line-height:var(--tt-lh);border-radius:12px;padding:10px 12px}
  html[data-tt] .kk-metin .kk-p,html[data-tt] .kk-metin .kk-madde{font-size:inherit;line-height:inherit}
  /* Nadiri teması: krem zemin, beyaz kâğıt, kahverengi başlıklar */
  html[data-tt="nadiri"] #kut-kaydir{background:var(--tt-bg);padding:8px;box-sizing:border-box}
  html[data-tt="nadiri"] #kut-metin{background:var(--paper2);border:1px solid var(--border);border-radius:18px;box-sizing:border-box;box-shadow:var(--tt-gol)}
  html[data-tt="nadiri"] #kut-metin .kut-h,html[data-tt="nadiri"] .kk-metin .kk-h,html[data-tt="nadiri"] .kk-metin .kk-sec>summary{color:var(--gold)}
  html[data-tt="nadiri"] .kk-metin{background:var(--paper2);border:1px solid var(--border);border-radius:18px;padding:14px 16px;box-shadow:var(--tt-gol)}
  `;
  document.head.appendChild(st);

  /* ───────── ayarlar ───────── */
  let A = { odak: 0 }; try { A = Object.assign(A, JSON.parse(lsO(AYAR, '{}'))); } catch (e) {}
  const ayarYaz = () => lsY(AYAR, JSON.stringify(A));

  /* ───────── kart deposu + GitHub yedeği ───────── */
  let S = { v: 1, kartlar: {} };
  try { const x = JSON.parse(lsO(KART, 'null')); if (x && x.kartlar) S = x; } catch (e) {}
  let zaman = null, calisiyor = false;
  const canli = () => Object.values(S.kartlar).filter((k) => !k.sil).sort((a, b) => (b.t || 0) - (a.t || 0));
  const yerelYaz = () => lsY(KART, JSON.stringify(S));
  function degisti() { yerelYaz(); lsY(KIRLI, '1'); clearTimeout(zaman); zaman = setTimeout(senkron, 4000); }
  function birlestir(a, b) {
    const s = { v: 1, kartlar: {} };
    [a, b].forEach((k) => Object.values((k && k.kartlar) || {}).forEach((n) => { const m = s.kartlar[n.id]; if (!m || (n.g || 0) > (m.g || 0)) s.kartlar[n.id] = n; }));
    return s;
  }
  async function senkron() {
    if (calisiyor) return;
    if (typeof _githubHazirMi !== 'function' || !_githubHazirMi()) return;
    calisiyor = true;
    try {
      const { icerik } = await _githubDosyaOku(DOSYA);
      let uzak = null; if (icerik) { try { uzak = JSON.parse(icerik); } catch (e) {} }
      const b = birlestir(S, uzak), uM = uzak ? JSON.stringify(birlestir(uzak, null)) : '', yM = JSON.stringify(b);
      S = b; yerelYaz();
      if (yM !== uM) await _githubDosyaGuncelle(DOSYA, yM, 'Kartlar güncellendi');
      lsY(KIRLI, '');
    } catch (e) { console.warn('Kart yedeği başarısız:', e); clearTimeout(zaman); zaman = setTimeout(senkron, 60000); }
    calisiyor = false;
  }
  window.addEventListener('online', () => { if (lsO(KIRLI, '')) senkron(); });
  setTimeout(senkron, 4000);

  const toast = (m, geri) => {
    const e0 = document.getElementById('oa-toast'); if (e0) e0.remove();
    const t = el('div', 'oa-toast'); t.id = 'oa-toast'; t.appendChild(el('span', null, m));
    if (geri) { const b = el('button', null, 'Geri al'); b.onclick = () => { t.remove(); geri(); }; t.appendChild(b); }
    document.body.appendChild(t); setTimeout(() => { if (t.parentNode) t.remove(); }, geri ? 7000 : 2200);
  };

  /* ───────── kaynak etiketi ───────── */
  function kaynakBul(n) {
    const e = n && (n.nodeType === 1 ? n : n.parentElement); if (!e) return '';
    try {
      const kk = e.closest('.kk-metin'); if (kk) return '🧩 ' + (kk.dataset.vb || 'Kavram makalesi');
      if (e.closest('#kut-metin')) { const ad = window.KutIc && window.KutIc().K && window.KutIc().K.acik && window.KutIc().K.acik.ad; return '📚 ' + (ad || 'Kütüphane'); }
      if (e.closest('#tefsirler-ic')) {
        const kok = e.closest('.tk-kok[data-vk]'); let alim, sure, grup;
        if (kok) { const p = kok.getAttribute('data-vk').split('|'); alim = p[0]; sure = +p[1]; grup = p[2]; }
        else if (typeof _tefsirlerSecimi2 !== 'undefined') { alim = _tefsirlerSecimi2.alim; sure = _tefsirlerSecimi2.sureNo; grup = _tefsirlerSecimi2.grup; }
        if (alim) {
          if (alim === 'Tefsir') alim = 'İslamoğlu';
          const sn = (typeof SURELER !== 'undefined' && SURELER[sure - 1]) ? SURELER[sure - 1].isim : 'Sûre ' + sure;
          const g = String(grup || '').split(','); return '📖 ' + alim + ' · ' + sn + ' ' + (g.length > 1 ? g[0] + '-' + g[g.length - 1] : g[0]);
        }
      }
    } catch (x) {}
    return '';
  }

  /* ───────── pencere ───────── */
  function pencere(baslik, kur) {
    const ov = el('div', 'oa-md'); const k = el('div'); ov.appendChild(k);
    const kapat = () => ov.remove();
    ov.addEventListener('click', (e) => { if (e.target === ov) kapat(); });
    const h = el('h4'); h.appendChild(el('span', null, baslik)); const x = el('button', null, '✕'); x.onclick = kapat; h.appendChild(x); k.appendChild(h);
    kur(k, kapat); document.body.appendChild(ov); return kapat;
  }

  /* ───────── kart düzenleyici ───────── */
  const kelimeler = (m) => String(m || '').split(/(\s+)/).filter((x) => x !== '');
  const norm = (w) => w.toLocaleLowerCase('tr').replace(/[^\p{L}\p{N}]/gu, '');
  const kelimeDizisi = (m) => kelimeler(m).filter((x) => !/^\s+$/.test(x));
  // metin değişince, daha önce gizlenen kelimeler yazılışına göre gizli kalır
  function gizliTasi(eskiMetin, eskiGizli, yeniMetin) {
    const eski = kelimeDizisi(eskiMetin), secili = new Set();
    eskiGizli.forEach((i) => { if (eski[i] != null && norm(eski[i])) secili.add(norm(eski[i])); });
    const y = new Set(); kelimeDizisi(yeniMetin).forEach((w, i) => { if (secili.has(norm(w))) y.add(i); });
    return y;
  }

  function duzenle(kart, bitti) {
    const yeni = !kart.id;
    let tur = kart.tur || 'duz', metin = kart.metin || '', gizli = new Set(kart.gizli || []);
    pencere(yeni ? 'Yeni kart' : 'Kartı düzenle', (k, kapat) => {
      const seg = el('div', 'oa-seg'); const bD = el('button', null, '📄 Düz'); const bB = el('button', null, '🔲 Boşluk doldurma'); seg.appendChild(bD); seg.appendChild(bB); k.appendChild(seg);
      k.appendChild(el('label', null, 'KART METNİ'));
      const ta = el('textarea'); ta.rows = 6; ta.value = metin; k.appendChild(ta);
      const bolum = el('div'); k.appendChild(bolum);
      bolum.appendChild(el('label', null, 'GİZLENECEK KELİMELER'));
      bolum.appendChild(el('div', 'oa-ipucu', 'Çalışırken saklanmasını istediğin kelimelere dokun.'));
      const kel = el('div', 'oa-kel'); bolum.appendChild(kel);
      k.appendChild(el('label', null, 'NOTUM'));
      const nt = el('textarea'); nt.rows = 2; nt.value = kart.not || ''; k.appendChild(nt);
      k.appendChild(el('label', null, 'KAYNAK'));
      const ky = el('input'); ky.type = 'text'; ky.value = kart.kaynak || ''; k.appendChild(ky);
      const esitle = () => { if (ta.value !== metin) { gizli = gizliTasi(metin, gizli, ta.value); metin = ta.value; } };
      const cizKel = () => {
        kel.innerHTML = '';
        kelimeDizisi(metin).forEach((w, i) => { const c = el('span', 'oa-w' + (gizli.has(i) ? ' on' : ''), w); c.onclick = () => { if (gizli.has(i)) gizli.delete(i); else gizli.add(i); c.classList.toggle('on'); }; kel.appendChild(c); });
      };
      const turGuncel = () => { bD.classList.toggle('on', tur === 'duz'); bB.classList.toggle('on', tur === 'bosluk'); bolum.style.display = tur === 'bosluk' ? '' : 'none'; if (tur === 'bosluk') { esitle(); cizKel(); } };
      bD.onclick = () => { tur = 'duz'; turGuncel(); }; bB.onclick = () => { tur = 'bosluk'; turGuncel(); };
      let tz = null;
      ta.addEventListener('input', () => { clearTimeout(tz); tz = setTimeout(() => { esitle(); if (tur === 'bosluk') cizKel(); }, 350); });
      const sat = el('div', 'oa-sat');
      const ks = el('button', 'ana', 'Kaydet');
      ks.onclick = () => {
        esitle();
        const m = metin.replace(/^\s+|\s+$/g, ''); if (!m) { toast('Kart metni boş'); return; }
        if (m !== metin) { gizli = gizliTasi(metin, gizli, m); metin = m; }
        if (tur === 'bosluk' && !gizli.size) { toast('Boşluk doldurma için en az bir kelime seç'); return; }
        const o = Object.assign({}, kart, { id: kart.id || yeniId(), tur, metin: m, gizli: tur === 'bosluk' ? Array.from(gizli).sort((a, b) => a - b) : [], not: nt.value.trim(), kaynak: ky.value.trim(), t: kart.t || Date.now(), g: Date.now() });
        delete o.sil; S.kartlar[o.id] = o; degisti(); kapat(); toast(yeni ? '🗂 Kart eklendi' : 'Kart güncellendi'); if (bitti) bitti(o);
      };
      const vz = el('button', null, 'Vazgeç'); vz.onclick = kapat;
      sat.appendChild(ks); sat.appendChild(vz);
      if (!yeni) { const sl = el('button', 'tehlike', 'Sil'); sl.onclick = () => { kapat(); sil(kart.id, bitti); }; sat.appendChild(sl); }
      k.appendChild(sat); turGuncel();
    });
  }
  function sil(id, bitti) {
    const k = S.kartlar[id]; if (!k) return; const eski = Object.assign({}, k);
    S.kartlar[id] = { id, sil: 1, g: Date.now(), t: k.t }; degisti();
    toast('Kart silindi', () => { S.kartlar[id] = Object.assign(eski, { g: Date.now() }); degisti(); if (bitti) bitti(); });
    if (bitti) bitti();
  }
  const kartaCevir = (metin, kaynak) => duzenle({ tur: 'duz', metin: String(metin || '').replace(/\s*\n\s*/g, '\n').trim(), kaynak: kaynak || '' }, null);

  /* ───────── kart listesi ───────── */
  let filtre = 'hepsi', ara = '';
  function listeAc() {
    pencere('🗂 Kartlarım', (k) => {
      const sg = el('input'); sg.type = 'text'; sg.placeholder = 'Kartlarda ara…'; sg.value = ara; k.appendChild(sg);
      const fl = el('div', 'oa-seg'); fl.style.marginTop = '10px'; fl.style.flexWrap = 'wrap'; k.appendChild(fl);
      const kap = el('div', 'oa-liste'); k.appendChild(kap);
      const ciz = () => {
        fl.innerHTML = '';
        const hep = canli();
        [['hepsi', 'Hepsi', hep.length], ['duz', 'Düz', hep.filter((x) => x.tur !== 'bosluk').length], ['bosluk', 'Boşluk', hep.filter((x) => x.tur === 'bosluk').length]].forEach(([id, ad, n]) => {
          const b = el('button', 'oa-ch' + (filtre === id ? ' on' : ''), ad + ' ' + n); b.onclick = () => { filtre = id; ciz(); }; fl.appendChild(b);
        });
        const nb = el('button', 'oa-ch', '＋ Yeni'); nb.onclick = () => duzenle({ tur: 'duz' }, ciz); fl.appendChild(nb);
        kap.innerHTML = '';
        const q = ara.trim().toLocaleLowerCase('tr');
        const l = hep.filter((x) => (filtre === 'hepsi' || (filtre === 'bosluk') === (x.tur === 'bosluk')) && (!q || (x.metin + ' ' + (x.not || '') + ' ' + (x.kaynak || '')).toLocaleLowerCase('tr').indexOf(q) >= 0));
        if (!l.length) { kap.appendChild(el('div', 'oa-ipucu', hep.length ? 'Eşleşen kart yok.' : 'Henüz kart yok. Okurken bir metni seçip “Karta çevir”e dokun ya da sağdaki ＋ düğmesiyle ortadaki paragrafı karta çevir.')); return; }
        l.forEach((c) => kap.appendChild(kartOge(c, ciz)));
      };
      sg.addEventListener('input', () => { ara = sg.value; ciz(); });
      ciz();
    });
  }
  function kartOge(c, yenile) {
    const d = el('div', 'oa-kart');
    d.appendChild(el('div', 'oa-tur', c.tur === 'bosluk' ? 'BOŞLUK DOLDURMA' : 'KART'));
    const m = el('div', 'oa-m');
    if (c.tur === 'bosluk') {
      const gz = new Set(c.gizli || []); let i = 0;
      kelimeler(c.metin).forEach((p) => {
        if (/^\s+$/.test(p)) { m.appendChild(document.createTextNode(p)); return; }
        if (gz.has(i)) { const s = el('span', 'oa-gz', p); s.onclick = () => s.classList.toggle('ac'); m.appendChild(s); } else m.appendChild(document.createTextNode(p));
        i++;
      });
    } else m.textContent = c.metin;
    d.appendChild(m);
    if (c.not) d.appendChild(el('div', 'oa-nt', c.not));
    const alt = el('div', 'oa-alt'); alt.appendChild(el('span', null, c.kaynak || ''));
    if (c.tur === 'bosluk') { const g = el('button', null, '👁'); g.title = 'Hepsini göster/gizle'; g.onclick = () => { const h = m.querySelectorAll('.oa-gz'); const ac = Array.from(h).some((x) => !x.classList.contains('ac')); h.forEach((x) => x.classList.toggle('ac', ac)); }; alt.appendChild(g); }
    const ed = el('button', null, '✏️'); ed.title = 'Düzenle'; ed.onclick = () => duzenle(c, yenile); alt.appendChild(ed);
    const sl = el('button', null, '🗑'); sl.title = 'Sil'; sl.onclick = () => sil(c.id, yenile); alt.appendChild(sl);
    d.appendChild(alt); return d;
  }

  /* ───────── odak modu ───────── */
  let cur = null, raf = 0;
  function ortadaki() {
    const x = Math.round(window.innerWidth / 2), y0 = Math.round(window.innerHeight * 0.42);
    for (const dy of [0, -14, 14, -28, 28, -46, 46, -70, 70, -100, 100]) {
      const e = document.elementFromPoint(x, y0 + dy); const p = e && e.closest && e.closest(OAGE); if (p) return p;
    }
    return null;
  }
  function odakGuncelle() {
    raf = 0; if (!A.odak) return;
    const p = ortadaki(); if (p === cur) return;
    if (cur) cur.classList.remove('oa-cur'); cur = p; if (cur) cur.classList.add('oa-cur');
  }
  function odakKur() {
    document.documentElement.classList.toggle('oa-odak', !!A.odak);
    if (!A.odak && cur) { cur.classList.remove('oa-cur'); cur = null; }
    if (A.odak) odakGuncelle();
    const b = document.getElementById('oa-b-odak'); if (b) b.classList.toggle('on', !!A.odak);
  }
  document.addEventListener('scroll', () => { if (A.odak && !raf) raf = requestAnimationFrame(odakGuncelle); }, { capture: true, passive: true });
  window.addEventListener('resize', () => { if (A.odak) odakGuncelle(); });

  /* ───────── yüzen düğmeler ───────── */
  const fab = el('div'); fab.id = 'oa-fab';
  const tg = el('button', 'oa-tg', '⚙'); tg.title = 'Okuma araçları'; fab.appendChild(tg);
  const altK = el('div', 'oa-alt'); fab.appendChild(altK);
  let kapZ = null;
  const fabKapat = () => { clearTimeout(kapZ); fab.classList.remove('acik'); tg.textContent = '⚙'; };
  const fabZamanla = () => { clearTimeout(kapZ); kapZ = setTimeout(fabKapat, 3000); };
  tg.addEventListener('click', () => { if (fab.classList.contains('acik')) fabKapat(); else { fab.classList.add('acik'); tg.textContent = '›'; fabZamanla(); } });
  let kayZ = null;
  document.addEventListener('scroll', () => { fab.classList.add('kay'); fabKapat(); clearTimeout(kayZ); kayZ = setTimeout(() => fab.classList.remove('kay'), 700); }, { capture: true, passive: true });
  const dg = (id, t, ip, f) => { const b = el('button', null, t); if (id) b.id = id; b.title = ip; b.addEventListener('click', () => { fabKapat(); f(); }); altK.appendChild(b); return b; };
  dg('oa-b-odak', '🎯', 'Odak modu', () => { A.odak = A.odak ? 0 : 1; ayarYaz(); odakKur(); toast(A.odak ? '🎯 Odak modu açık' : 'Odak modu kapalı'); });
  dg('oa-b-yeni', '＋', 'Ortadaki paragrafı karta çevir', () => {
    const p = (A.odak && cur) || ortadaki(); if (!p) { toast('Önce bir paragrafa getir'); return; }
    kartaCevir(p.innerText || p.textContent, kaynakBul(p));
  });
  dg('oa-b-kart', '🗂', 'Kartlarım', listeAc);
  dg('oa-b-aa', 'Aa', 'Okuma ayarları', () => { if (window.TefsirTema && window.TefsirTema.ac) window.TefsirTema.ac(); });
  document.body.appendChild(fab);

  const sec = el('div'); sec.id = 'oa-sec'; const sb = el('button', null, '🗂 Karta çevir'); sec.appendChild(sb); document.body.appendChild(sec);
  let secMetin = '', secKaynak = '';
  sb.addEventListener('pointerdown', (e) => {
    e.preventDefault(); const m = secMetin, k = secKaynak; sec.style.display = 'none';
    try { window.getSelection().removeAllRanges(); } catch (x) {}
    kartaCevir(m, k);
  });
  let sz = null;
  document.addEventListener('selectionchange', () => {
    clearTimeout(sz); sz = setTimeout(() => {
      const s = window.getSelection(); const t = s && !s.isCollapsed ? s.toString().trim() : '';
      const e = s && s.anchorNode && (s.anchorNode.nodeType === 1 ? s.anchorNode : s.anchorNode.parentElement);
      if (t.length >= 3 && e && e.closest(BAGLAM) && !e.closest('textarea,input')) { secMetin = t; secKaynak = kaynakBul(e); sec.style.display = 'block'; }
      else sec.style.display = 'none';
    }, 250);
  });

  function gorunurluk() {
    const var1 = gorunur(document.getElementById('kut-metin')) || gorunur(document.querySelector('.kk-metin')) || gorunur(document.querySelector('#tefsirler-ic .tk-metin, #tefsirler-ic .tk-meal'));
    fab.style.display = var1 ? 'flex' : 'none';
    if (!var1) sec.style.display = 'none';
    if (A.odak) { if (cur && !document.contains(cur)) cur = null; if (!raf) raf = requestAnimationFrame(odakGuncelle); }
  }
  let gz = 0;
  new MutationObserver(() => { if (!gz) gz = setTimeout(() => { gz = 0; try { gorunurluk(); } catch (e) {} }, 200); }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['style'] });
  odakKur(); gorunurluk();

  window.OkumaAraclari = { kartlar: canli, listeAc, kartaCevir, odak: (v) => { A.odak = v ? 1 : 0; ayarYaz(); odakKur(); }, senkron };
})();
