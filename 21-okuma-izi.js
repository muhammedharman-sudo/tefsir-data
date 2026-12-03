/* 21-okuma-izi.js — Okuma izi: Tefsir ekranında bir âyet belli süre açık kalınca "okundu" sayılır.
 * • Elle ekle/çıkar (✓ Okudum / çıkar), gün gün liste, sûre ve küme/klasör ilerlemesi, "kaldığım yer".
 * • Süre ayarlanabilir (varsayılan 10 sn; 0 = yalnız elle).  • Veri: localStorage 'oi_v1' + GitHub 'data/okuma-izi.json' (birleştirmeli).
 * Mevcut kümelerdeki "okundu" işaretine dokunmaz; yalnız bilgi olarak yanında gösterir. */
(function () {
  'use strict';
  const ANAHTAR = 'oi_v1', KIRLI = 'oi_kirli', DOSYA = 'data/okuma-izi.json', SURE_AYAR = 'oi_sure';
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const lsO = (k, v) => { try { const x = localStorage.getItem(k); return x === null ? v : x; } catch (e) { return v; } };
  const lsY = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  const sureAd = (n) => (typeof SURELER !== 'undefined' && SURELER[n - 1]) ? SURELER[n - 1].isim : 'Sûre ' + n;
  const sureMax = (n) => (typeof SURELER !== 'undefined' && SURELER[n - 1]) ? SURELER[n - 1].ayet : 0;
  const UI = () => window.DefterUI;
  const toast = (m, g) => { try { UI().toast(m, g); } catch (e) {} };
  const anahtar = (s, a) => s + ':' + a;
  const gunAnahtar = (t) => { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };

  /* ── veri ── */
  let S = { v: 1, a: {}, son: null };
  try { const x = JSON.parse(lsO(ANAHTAR, 'null')); if (x && x.a) S = x; } catch (e) {}
  let zaman = null, calisiyor = false;
  const yerelYaz = () => lsY(ANAHTAR, JSON.stringify(S));
  function degisti() { yerelYaz(); lsY(KIRLI, '1'); clearTimeout(zaman); zaman = setTimeout(senkron, 5000); }
  function birlestir(a, b) {
    const s = { v: 1, a: {}, son: null };
    [a, b].forEach((k) => {
      Object.keys((k && k.a) || {}).forEach((key) => { const n = k.a[key], m = s.a[key]; if (!m || (n.g || 0) > (m.g || 0)) s.a[key] = n; });
      if (k && k.son && (!s.son || k.son.t > s.son.t)) s.son = k.son;
    });
    return s;
  }
  async function senkron() {
    if (calisiyor || typeof _githubHazirMi !== 'function' || !_githubHazirMi()) return;
    calisiyor = true;
    try {
      const { icerik } = await _githubDosyaOku(DOSYA);
      let uzak = null; if (icerik) { try { uzak = JSON.parse(icerik); } catch (e) {} }
      const b = birlestir(S, uzak), uM = uzak ? JSON.stringify(birlestir(uzak, null)) : '', yM = JSON.stringify(b);
      S = b; yerelYaz();
      if (yM !== uM) await _githubDosyaGuncelle(DOSYA, yM, 'Okuma izi güncellendi');
      lsY(KIRLI, '');
    } catch (e) { console.warn('Okuma izi yedeği başarısız:', e); clearTimeout(zaman); zaman = setTimeout(senkron, 90000); }
    calisiyor = false;
  }
  window.addEventListener('online', () => { if (lsO(KIRLI, '')) senkron(); });
  setTimeout(senkron, 4000);

  const okundu = (s, a) => { const x = S.a[anahtar(s, a)]; return !!(x && !x.sil); };
  function isaretle(s, a, elle) {
    const k = anahtar(s, a), x = S.a[k], t = Date.now();
    if (x && !x.sil) { x.t = t; x.n = (x.n || 1) + 1; x.g = t; } else S.a[k] = { t, n: 1, e: elle ? 1 : 0, g: t };
    S.son = { s, a, t }; degisti();
  }
  function kaldir(s, a) { const k = anahtar(s, a); if (S.a[k]) { S.a[k] = { sil: 1, g: Date.now(), t: S.a[k].t }; degisti(); } }
  const liste = () => Object.keys(S.a).filter((k) => !S.a[k].sil).map((k) => { const p = k.split(':'); return { s: +p[0], a: +p[1], t: S.a[k].t, n: S.a[k].n || 1, e: S.a[k].e }; });
  function ilerleme(items) {
    const gor = {}; let n = 0, tp = 0, ilk = -1;
    items.forEach((x, i) => { const k = x.s + ':' + x.a; if (gor[k]) return; gor[k] = 1; tp++; if (okundu(x.s, x.a)) n++; else if (ilk < 0) ilk = i; });
    return { n, tp, yuzde: tp ? Math.round(100 * n / tp) : 0, ilkOkunmayan: ilk };
  }

  /* ── süre sayacı ── */
  const sureSn = () => { const v = parseInt(lsO(SURE_AYAR, '10'), 10); return isNaN(v) ? 10 : v; };
  let cur = null, tik = null;
  function gor(s, a) {
    if (!s || !a) return;
    if (cur && cur.s === s && cur.a === a) return;
    cur = { s, a, sn: 0, sayildi: okundu(s, a) };
    clearInterval(tik); tik = setInterval(() => {
      if (!cur) return;
      const ekran = document.getElementById('tefsirler-ic');
      if (!ekran || !ekran.offsetParent || document.visibilityState !== 'visible') return;
      cur.sn++;
      const hedef = sureSn();
      if (hedef > 0 && !cur.sayildi && cur.sn >= hedef) { cur.sayildi = true; if (!okundu(cur.s, cur.a)) isaretle(cur.s, cur.a, false); else { S.son = { s: cur.s, a: cur.a, t: Date.now() }; degisti(); } }
      chipTazele();
    }, 1000);
  }
  function chipTazele() {
    document.querySelectorAll('.oi-chip').forEach((c) => {
      const s = +c.dataset.s, a = +c.dataset.a, ok = okundu(s, a), hedef = sureSn();
      if (ok) { c.className = 'oi-chip ok'; c.textContent = '✓ Okundu · çıkar'; c.title = 'Okundu işaretini kaldır'; }
      else if (hedef > 0 && cur && cur.s === s && cur.a === a && !cur.sayildi) { c.className = 'oi-chip'; c.textContent = '○ Okunuyor… ' + Math.max(0, hedef - cur.sn) + ' sn · şimdi işaretle'; c.title = 'Hemen okundu işaretle'; }
      else { c.className = 'oi-chip'; c.textContent = '○ Okudum olarak işaretle'; c.title = 'Okundu işaretle'; }
    });
  }
  function chip(s, a) {
    const c = el('button', 'oi-chip'); c.dataset.s = s; c.dataset.a = a;
    c.onclick = () => { if (okundu(s, a)) { kaldir(s, a); toast('Okuma işareti kaldırıldı', () => { isaretle(s, a, true); chipTazele(); }); } else { isaretle(s, a, true); if (cur && cur.s === s && cur.a === a) cur.sayildi = true; } chipTazele(); };
    gor(s, a); setTimeout(chipTazele, 0); return c;
  }

  /* ── CSS ── */
  const css = document.createElement('style');
  css.textContent =
    '.oi-chip{border:1px solid var(--border,#ddd);background:var(--paper,#fbf9f3);color:var(--ink,#25232b);border-radius:12px;padding:10px 12px;font:600 13.5px "Source Serif 4",serif;cursor:pointer;text-align:center}.oi-chip.ok{background:rgba(76,154,107,.16);border-color:#4c9a6b}' +
    '.oi-sek{display:flex;gap:6px;margin:0 0 10px}.oi-sek button{flex:1;padding:9px 6px;border-radius:12px;border:1px solid var(--border,#ddd);background:none;color:var(--ink);font:600 13.5px "Source Serif 4",serif;cursor:pointer}.oi-sek button.on{background:var(--ink,#25232b);color:var(--paper,#fff);border-color:transparent}' +
    '.oi-kaldi{border:1px solid color-mix(in srgb,var(--gold,#9c7424) 45%,transparent);background:var(--tt-soft,rgba(156,116,36,.1));border-radius:14px;padding:11px 13px;margin-bottom:10px;display:flex;align-items:center;gap:10px}.oi-kaldi b{flex:1;font-size:15px}' +
    '.oi-gun{font:700 12px "Source Serif 4",serif;letter-spacing:.05em;color:var(--gold,#9c7424);text-transform:uppercase;margin:12px 0 5px;display:flex;justify-content:space-between;align-items:center}.oi-gun button{border:0;background:none;color:var(--muted,#777);font:600 12px "Source Serif 4",serif;cursor:pointer;text-transform:none;letter-spacing:0}' +
    '.oi-sat{display:flex;align-items:center;gap:8px;padding:9px 4px;border-bottom:1px solid var(--border,#ddd)}.oi-sat .g{flex:1;min-width:0;cursor:pointer}.oi-sat .r{font-weight:700;font-size:15px}.oi-sat .z{font-size:12px;color:var(--muted,#777)}.oi-sat .x{border:0;background:none;color:var(--muted,#777);font-size:17px;cursor:pointer;padding:4px 8px}' +
    '.oi-bar{height:7px;border-radius:5px;background:var(--border,#ddd);overflow:hidden;margin-top:5px}.oi-bar i{display:block;height:100%;background:#4c9a6b}.oi-kr{padding:10px 2px;border-bottom:1px solid var(--border,#ddd)}.oi-kr .a{display:flex;gap:8px;align-items:center}.oi-kr .a b{flex:1;font-size:15px}.oi-kr button{border:1px solid var(--border,#ddd);background:none;color:var(--ink);border-radius:10px;padding:5px 9px;font:600 12px "Source Serif 4",serif;cursor:pointer}';
  document.head.appendChild(css);

  /* ── pencere ── */
  let sekme = 'gun';
  function ac(s0) {
    if (s0) sekme = s0;
    const P = UI().pencere('👁 Okuduklarım'); const k = P.k;
    const govde = el('div');
    const ciz = () => {
      govde.innerHTML = '';
      if (S.son && !S.son.sil) {
        const d = el('div', 'oi-kaldi'); d.appendChild(el('b', null, '📍 Kaldığım yer: ' + sureAd(S.son.s) + ' ' + S.son.s + ':' + S.son.a));
        const git = el('button', 'df-btn ana', 'Devam et ›'); git.onclick = () => { P.kapat(); try { window.TefsirKarsilastir.ac(S.son.s, S.son.a); } catch (e) {} }; d.appendChild(git); govde.appendChild(d);
      }
      const sk = el('div', 'oi-sek');
      [['gun', 'Gün gün'], ['sure', 'Sûreler'], ['kume', 'Küme / klasör']].forEach(([id, ad]) => { const b = el('button', sekme === id ? 'on' : '', ad); b.onclick = () => { sekme = id; ciz(); }; sk.appendChild(b); });
      govde.appendChild(sk);
      const icerik = el('div'); govde.appendChild(icerik);
      if (sekme === 'gun') gunCiz(icerik, ciz); else if (sekme === 'sure') sureCiz(icerik, P); else kumeCiz(icerik, P, ciz);
      // ayar
      const ay = el('div', 'nd-arac'); ay.style.marginTop = '16px';
      ay.appendChild(el('span', 'nd-et', 'Okundu sayma süresi:'));
      const sel = el('select', 'nd-in'); sel.style.width = 'auto'; [[0, 'Yalnız elle'], [5, '5 sn'], [10, '10 sn'], [20, '20 sn'], [30, '30 sn'], [60, '60 sn']].forEach(([v, ad]) => { const o = el('option', null, ad); o.value = v; if (sureSn() === v) o.selected = true; sel.appendChild(o); });
      sel.onchange = () => { lsY(SURE_AYAR, sel.value); chipTazele(); toast('Süre kaydedildi'); }; ay.appendChild(sel);
      const hepsi = el('button', 'df-btn kirmizi', 'Tüm izi temizle'); hepsi.onclick = () => { if (!confirm('Bütün okuma izi silinsin mi?')) return; const yedek = JSON.stringify(S); const t = Date.now(); Object.keys(S.a).forEach((key) => { S.a[key] = { sil: 1, g: t, t: S.a[key].t }; }); S.son = null; degisti(); ciz(); chipTazele(); toast('Okuma izi temizlendi', () => { S = JSON.parse(yedek); degisti(); chipTazele(); }); }; ay.appendChild(hepsi);
      govde.appendChild(ay);
    };
    k.appendChild(govde); ciz();
  }
  function gunCiz(kap, yenile) {
    const l = liste().sort((x, y) => y.t - x.t);
    if (!l.length) { kap.appendChild(el('div', 'nd-bos', 'Henüz okunan âyet yok. Tefsir ekranında bir âyet açık kalınca burada görünür; “Okudum” ile elle de ekleyebilirsiniz.')); return; }
    const gunler = {}; l.forEach((x) => { (gunler[gunAnahtar(x.t)] = gunler[gunAnahtar(x.t)] || []).push(x); });
    Object.keys(gunler).sort().reverse().slice(0, 30).forEach((g) => {
      const bas = el('div', 'oi-gun'); const bugun = gunAnahtar(Date.now()) === g;
      bas.appendChild(el('span', null, (bugun ? 'Bugün' : new Date(g).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })) + ' · ' + gunler[g].length + ' âyet'));
      const tem = el('button', null, 'Günü temizle'); tem.onclick = () => { const kopya = gunler[g].slice(); kopya.forEach((x) => kaldir(x.s, x.a)); yenile(); chipTazele(); toast(kopya.length + ' âyet izden çıkarıldı', () => { kopya.forEach((x) => { S.a[anahtar(x.s, x.a)] = { t: x.t, n: x.n, e: x.e, g: Date.now() }; }); degisti(); chipTazele(); }); }; bas.appendChild(tem);
      kap.appendChild(bas);
      gunler[g].forEach((x) => {
        const sat = el('div', 'oi-sat'); const gg = el('div', 'g'); gg.appendChild(el('div', 'r', sureAd(x.s) + ' ' + x.s + ':' + x.a));
        gg.appendChild(el('div', 'z', new Date(x.t).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }) + (x.e ? ' · elle' : '') + (x.n > 1 ? ' · ' + x.n + ' kez' : '')));
        gg.onclick = () => { try { window.TefsirKarsilastir.ac(x.s, x.a); } catch (e) {} const o = document.querySelector('.df-md'); if (o) o.remove(); };
        const c = el('button', 'x', '✕'); c.title = 'İzden çıkar'; c.onclick = () => { kaldir(x.s, x.a); yenile(); chipTazele(); toast('İzden çıkarıldı', () => { S.a[anahtar(x.s, x.a)] = { t: x.t, n: x.n, e: x.e, g: Date.now() }; degisti(); chipTazele(); }); };
        sat.appendChild(gg); sat.appendChild(c); kap.appendChild(sat);
      });
    });
  }
  function sureCiz(kap, P) {
    const bySure = {}; liste().forEach((x) => { (bySure[x.s] = bySure[x.s] || []).push(x.a); });
    const ks = Object.keys(bySure).map(Number).sort((a, b) => a - b);
    if (!ks.length) { kap.appendChild(el('div', 'nd-bos', 'Henüz okunan sûre yok.')); return; }
    ks.forEach((s) => {
      const mx = sureMax(s), n = bySure[s].length, yz = mx ? Math.round(100 * n / mx) : 0;
      const r = el('div', 'oi-kr'); const a = el('div', 'a'); a.appendChild(el('b', null, s + '. ' + sureAd(s))); a.appendChild(el('span', 'nd-et', n + ' / ' + (mx || '?') + ' · %' + yz));
      const ilk = (() => { for (let i = 1; i <= mx; i++) if (!okundu(s, i)) return i; return 0; })();
      if (ilk) { const b = el('button', null, 'İlk okunmayan: ' + ilk); b.onclick = () => { P.kapat(); try { window.TefsirKarsilastir.ac(s, ilk); } catch (e) {} }; a.appendChild(b); } else a.appendChild(el('span', 'nd-et', '✓ tamam'));
      r.appendChild(a); const bar = el('div', 'oi-bar'); const i = el('i'); i.style.width = yz + '%'; bar.appendChild(i); r.appendChild(bar); kap.appendChild(r);
    });
  }
  function kumeCiz(kap, P, yenile) {
    const KK = window.KutKume; if (!KK || !KK.tumKumeler) { kap.appendChild(el('div', 'nd-bos', 'Küme Merkezi yüklenmedi.')); return; }
    const satirlar = [];
    try {
      (KK.tefsir && KK.tefsir.konular ? KK.tefsir.konular() : []).forEach((k) => { const it = KK.tefsir.konuAyet ? KK.tefsir.konuAyet(k.id) : []; if (it.length) satirlar.push({ ad: k.emoji + ' ' + k.ad, items: it, ac: (i0) => window.TefsirKarsilastir.klasorAc(it, k.emoji + ' ' + k.ad, i0), tip: 'Klasör' }); });
      KK.tumKumeler().filter((c) => !(c.ham && (c.ham.kayitli || c.ham.klasorde))).forEach((c) => { const it = []; (c.ayetler || []).forEach((r) => { for (let a = r.bas; a <= r.bit && a - r.bas < 500; a++) it.push({ s: r.sure, a }); }); if (it.length) satirlar.push({ ad: c.baslik, items: it, ac: (i0) => window.TefsirKarsilastir.klasorAc(it, c.baslik, i0), tip: 'Küme', c }); });
    } catch (e) {}
    if (!satirlar.length) { kap.appendChild(el('div', 'nd-bos', 'Henüz küme ya da klasör yok.')); return; }
    satirlar.map((x) => Object.assign(x, { p: ilerleme(x.items) })).sort((a, b) => a.p.yuzde - b.p.yuzde).forEach((x) => {
      const r = el('div', 'oi-kr'); const a = el('div', 'a'); a.appendChild(el('b', null, x.ad)); a.appendChild(el('span', 'nd-et', x.p.n + ' / ' + x.p.tp + ' · %' + x.p.yuzde));
      if (x.p.ilkOkunmayan >= 0) { const b = el('button', null, 'Okunmayanı aç'); b.onclick = () => { P.kapat(); x.ac(x.p.ilkOkunmayan); }; a.appendChild(b); } else a.appendChild(el('span', 'nd-et', '✓ tamam'));
      if (x.p.n) { const t = el('button', null, 'Sıfırla'); t.title = 'Bu kümenin okuma izini temizle'; t.onclick = () => { const eski = x.items.filter((i) => okundu(i.s, i.a)).map((i) => [i.s, i.a, JSON.parse(JSON.stringify(S.a[anahtar(i.s, i.a)]))]); eski.forEach(([s, ay]) => kaldir(s, ay)); yenile(); chipTazele(); toast(eski.length + ' âyetin izi silindi', () => { eski.forEach(([s, ay, v]) => { S.a[anahtar(s, ay)] = Object.assign(v, { g: Date.now() }); }); degisti(); chipTazele(); }); }; a.appendChild(t); }
      r.appendChild(a); const bar = el('div', 'oi-bar'); const i = el('i'); i.style.width = x.p.yuzde + '%'; bar.appendChild(i); r.appendChild(bar); kap.appendChild(r);
    });
  }

  window.OkumaIzi = { gor, chip, ac, okundu, isaretle, kaldir, liste, ilerleme, senkron, veri: () => JSON.parse(JSON.stringify(S)), yukle: (v, mod) => { if (!v || !v.a) return 0; S = mod === 'degistir' ? { v: 1, a: v.a, son: v.son || null } : birlestir(S, v); degisti(); chipTazele(); return Object.keys(S.a).length; } };
})();
