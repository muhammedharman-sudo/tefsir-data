/* 10b-kavram-duzenle.js — Kavram makalelerinde düzenleme: metin düzeltme, bölme/birleştirme, silme, iç içe başlık (#1…#5).
 * Gerekir: 10-kavram-kutuphanesi.js (window.KavramKutuphanesi._ic ve oku içindeki "✏️ Düzenle" düğmesi).
 *
 *  • Kalkan / Kavramlar / Yeni makaleleri: dosyanın kendisi (data/kavram/<klasör>/<dosya>.txt) güncellenir.
 *  • Ansiklopedi (paketli) makaleleri: paket değişmez; düzeltilmiş sürüm data/kavram/duzeltme/<id>.txt olarak yazılır
 *    ve okuyucu bu sürümü önce gösterir. Orijinal pakete dokunulmaz.
 *  • Değişiklik önce telefona yazılır (hemen görünür), "Kaydet" ile GitHub'a gönderilir.
 *  • Başlıklar dosyada satır başında "#1 ", "#2 " … işaretiyle durur; okuyucuda görünmez.
 */
(function () {
  'use strict';
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const KK = () => window.KavramKutuphanesi && window.KavramKutuphanesi._ic;
  let D = null;
  let _tz = null;

  function toast(m, uzun) {
    try { const t = el('div', 'kdz-toast', m); document.body.appendChild(t); setTimeout(() => t.remove(), uzun ? 5200 : 2600); } catch (e) {}
  }

  // ── Model: metin = [parça, ayraç, parça, …]; parça = boş satırla ayrılmış blok ───────
  function modelKur(t) {
    D.crlf = /\r\n/.test(t);
    D.parts = t.replace(/\r/g, '').split(/(\n[ \t]*\n)/);
    indeksle();
  }
  function indeksle() {
    D.dolu = [];
    D.parts.forEach((p, i) => { if (i % 2 === 0 && p.split('\n').some((l) => l.trim())) D.dolu.push(i); });
  }
  const metin = () => D.parts.join('');
  const HRE = /^#([1-5]) +(\S.*)$/;
  function chunkBilgi(r) {
    const ham = D.parts[D.dolu[r]];
    const satirlar = ham.split('\n').map((l) => l.trim()).filter(Boolean);
    if (satirlar.length === 1) { const q = HRE.exec(satirlar[0]); if (q) return { lv: +q[1], t: q[2], ham }; }
    return { lv: 0, t: satirlar.join('\n'), ham };
  }
  const yaz = (c) => (c.lv ? '#' + c.lv + ' ' : '') + c.t;
  function degistir(r, chunks) {
    const p = D.dolu[r];
    if (!chunks.length) {
      if (D.parts[p + 1] !== undefined) D.parts.splice(p, 2);
      else if (p > 0) D.parts.splice(p - 1, 2);
      else D.parts.splice(p, 1);
    } else {
      const yeni = [];
      chunks.forEach((c, i) => { if (i) yeni.push('\n\n'); yeni.push(yaz(c)); });
      D.parts.splice(p, 1, ...yeni);
    }
    indeksle();
  }
  // İlk elle başlıktan önce, otomatik bulunan başlıkları #1 ile sabitle (yoksa onlar kaybolurdu)
  function sabitle() {
    if (D.hash) return;
    (D.bas || []).slice().sort((a, b) => a - b).forEach((r) => {
      const c = chunkBilgi(r);
      if (c.lv) return;
      D.parts[D.dolu[r]] = '#1 ' + c.t.replace(/\n/g, ' ');
    });
    indeksle();
  }

  // ── Çizim + yerel kayıt ──────────────────────────────────────────
  function kaydirilanlar() {
    const l = []; let e = D.ctx.kutu;
    while (e) { if (e.scrollTop > 0) l.push([e, e.scrollTop]); e = e.parentElement; }
    return { l, wy: window.scrollY };
  }
  function geriYukle(s) { s.l.forEach(([e, v]) => { e.scrollTop = v; }); window.scrollTo(0, s.wy); }
  async function degisti() {
    D.surum++;
    const t = metin();
    const sc = kaydirilanlar();
    const sonuc = D.ctx.ciz(D.crlf ? t.replace(/\n/g, '\r\n') : t);
    D.hash = !!(sonuc && sonuc.hash); D.bas = (sonuc && sonuc.baslikRanklari) || [];
    geriYukle(sc);
    yerelYaz();
    pilGuncelle();
  }
  async function yerelYaz() {
    const ic = KK(); if (!ic) return;
    const t = D.crlf ? metin().replace(/\n/g, '\r\n') : metin();
    try {
      if (D.m.p) { await ic.dbSet('d:' + D.m.i, t); ic.duzeltmeEkle(D.m.i); }
      else await ic.dbSet('t:' + D.m.f, t);
      await ic.dbSet('k:' + D.m.i, 1);
    } catch (e) {}
  }

  // ── İşlemler ────────────────────────────────────────────────────
  const parcala = (v, lv) => v.split(/\n[ \t]*\n+/).map((x) => x.split('\n').map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean).join('\n')).filter(Boolean).map((x, i) => ({ t: x, lv: i === 0 ? lv : 0 }));
  function kapsa(r) { if (D.parts[D.dolu[r]].indexOf('@@DIPNOTLAR@@') >= 0) { toast('Bu blok dipnot bölümüne bağlı, düzenlenemez.'); return false; } return true; }
  function islemMetin(r, ta) {
    const c = chunkBilgi(r);
    if (ta.value.trim() === c.t) return null;
    if (c.lv) sabitle();
    degistir(r, parcala(ta.value, c.lv));
    return true;
  }
  function islemBol(r, ta) {
    const c = chunkBilgi(r); const a = ta.selectionStart;
    const once = ta.value.slice(0, a).trim(), sonra = ta.value.slice(a).trim();
    if (!once || !sonra) { toast('Bölmek için imleci metnin içine koyun.'); return false; }
    if (c.lv) sabitle();
    degistir(r, [{ t: once.replace(/[ \t]+/g, ' '), lv: c.lv }, { t: sonra.replace(/[ \t]+/g, ' '), lv: 0 }]);
    return true;
  }
  function islemBirlestir(r) {
    if (r < 1) { toast('Üstte paragraf yok.'); return false; }
    const a = chunkBilgi(r - 1), b = chunkBilgi(r);
    if (a.lv || b.lv) { toast('Başlıkla birleştirilmez.'); return false; }
    const p = D.dolu[r - 1], q = D.dolu[r];
    D.parts[p] = a.t.replace(/\n/g, ' ') + ' ' + b.t.replace(/\n/g, ' ');
    D.parts.splice(p + 1, q - p);          // aradaki ayraç ve ikinci blok
    indeksle();
    return true;
  }
  function islemSil(r) { if (!confirm('Bu paragraf silinsin mi?')) return false; degistir(r, []); return true; }
  function islemBaslik(r, ta, n) {
    sabitle();
    const c = chunkBilgi(r); const v = ta.value;
    const a = ta.selectionStart, b = ta.selectionEnd;
    const sec = v.slice(a, b).replace(/\s+/g, ' ').trim();
    if (a !== b && sec) {
      const once = v.slice(0, a).replace(/[ \t]+/g, ' ').trim(), sonra = v.slice(b).replace(/[ \t]+/g, ' ').trim();
      const par = [];
      if (once) par.push({ t: once, lv: c.lv });
      par.push({ t: sec, lv: n });
      if (sonra) par.push({ t: sonra, lv: c.lv });
      degistir(r, par); return true;
    }
    const tum = v.replace(/\s+/g, ' ').trim();
    if (!tum) return false;
    degistir(r, [{ t: tum, lv: n }]); return true;
  }
  function islemBaslikDegil(r, ta) { sabitle(); degistir(r, [{ t: ta.value.replace(/\s+/g, ' ').trim(), lv: 0 }]); return true; }

  // ── Düzenleyici penceresi ───────────────────────────────────────
  function penceKapat() { const o = document.getElementById('kdz-ov'); if (o) o.remove(); }
  function duzenleyici(r) {
    if (r >= D.dolu.length) return;
    if (!kapsa(r)) return;
    const c = chunkBilgi(r);
    penceKapat();
    const ov = el('div', 'kdz-ov'); ov.id = 'kdz-ov';
    ov.onclick = (e) => { if (e.target === ov) penceKapat(); };
    const kutu = el('div', 'kdz-kutu');
    kutu.appendChild(el('div', 'kdz-baslik', c.lv ? '🔖 Başlık (seviye ' + c.lv + ')' : '¶ Paragraf'));
    kutu.appendChild(el('div', 'kdz-ipucu', 'Metni düzeltin. Boş satır bırakırsanız yeni paragraf olur. Satır içi liste maddeleri aynen kalır.'));
    const ta = el('textarea', 'kdz-ta'); ta.value = c.t; ta.spellcheck = false;
    ta.rows = Math.min(14, Math.max(5, Math.ceil(c.t.length / 36) + (c.t.split('\n').length - 1)));
    kutu.appendChild(ta);
    const d = (yaz2, cls, f) => { const b = el('button', 'kdz-b ' + (cls || ''), yaz2); b.type = 'button'; b.onclick = f; return b; };
    const bitir = (ok) => { if (ok === false || ok === null) { if (ok === null) penceKapat(); return; } penceKapat(); degisti(); };
    const s1 = el('div', 'kdz-sat');
    s1.appendChild(d('💾 Uygula', 'kdz-ana', () => bitir(islemMetin(r, ta))));
    s1.appendChild(d('✂️ İmleçten böl', '', () => bitir(islemBol(r, ta))));
    kutu.appendChild(s1);
    const s2 = el('div', 'kdz-sat');
    s2.appendChild(d('⤴ Üsttekiyle birleştir', '', () => bitir(islemBirlestir(r))));
    s2.appendChild(d('🗑 Sil', 'kdz-sil', () => bitir(islemSil(r))));
    kutu.appendChild(s2);
    kutu.appendChild(el('div', 'kdz-ipucu', 'Başlık yap — metinde seçili yer varsa yalnız seçimi, yoksa tüm paragrafı (1 = ana, 2 = alt …):'));
    const s3 = el('div', 'kdz-sat');
    for (let n = 1; n <= 5; n++) s3.appendChild(d(String(n), 'kdz-n' + (c.lv === n ? ' kdz-aktif' : ''), () => bitir(islemBaslik(r, ta, n))));
    kutu.appendChild(s3);
    if (c.lv) { const s4 = el('div', 'kdz-sat'); s4.appendChild(d('Başlık değil, düz metin yap', '', () => bitir(islemBaslikDegil(r, ta)))); kutu.appendChild(s4); }
    kutu.appendChild(d('Kapat', 'kdz-kapat', penceKapat));
    ov.appendChild(kutu);
    document.body.appendChild(ov);
  }

  function tikla(ev) {
    if (!D || !D.mod) return;
    if (ev.target.closest && ev.target.closest('.kk-dn,.kk-yukari')) return;
    const e = ev.target.closest && ev.target.closest('[data-r]');
    if (!e || !D.ctx.kutu.contains(e)) return;
    ev.preventDefault(); ev.stopImmediatePropagation();
    duzenleyici(parseInt(e.dataset.r, 10));
  }

  // ── Alt şerit ───────────────────────────────────────────────────
  function pilKur() {
    let p = document.getElementById('kdz-pil'); if (p) return p;
    p = el('div', 'kdz-pil'); p.id = 'kdz-pil';
    p.appendChild(el('span', 'kdz-durum')).id = 'kdz-durum';
    const k = el('button', 'kdz-b kdz-ana', '💾 Kaydet'); k.id = 'kdz-kaydet'; k.type = 'button'; k.onclick = () => kaydet();
    const b = el('button', 'kdz-b', 'Bitir'); b.type = 'button'; b.onclick = () => kapat();
    p.appendChild(k); p.appendChild(b); document.body.appendChild(p); return p;
  }
  function pilGuncelle() {
    const p = document.getElementById('kdz-pil'); if (!p) return;
    if (!D || !D.mod || !document.body.contains(D.ctx.kutu)) { p.style.display = 'none'; return; }
    p.style.display = 'flex';
    const kirli = D.surum !== D.kaydedilen;
    document.getElementById('kdz-durum').textContent = D.kaydediyor ? '⏳ Kaydediliyor…' : (kirli ? '✏️ Kaydedilmedi' : '✅ Kayıtlı');
    document.getElementById('kdz-kaydet').disabled = !!D.kaydediyor || !kirli;
  }
  setInterval(() => { try { pilGuncelle(); } catch (e) {} }, 1000);

  async function ac(ctx) {
    if (D && D.mod && D.ctx.kutu === ctx.kutu) { kapat(); return; }
    const ic = KK(); if (!ic) return;
    // Önceki kaydedilmemiş düzenleme varsa yerel sürümden devam
    const bekleyen = await ic.dbGet('k:' + ctx.m.i);
    let t = ctx.t;
    try { const g = await ic.metinYukle(ctx.m); if (g) t = g; } catch (e) {}
    D = { m: ctx.m, ctx, mod: true, surum: bekleyen ? 1 : 0, kaydedilen: 0, kaydediyor: false, hash: false, bas: [] };
    modelKur(t);
    // mevcut çizimin durumunu öğren (otomatik başlıklar / elle başlık var mı)
    const sonuc = ctx.ciz(D.crlf ? t.replace(/\n/g, '\r\n') : t);
    D.hash = !!(sonuc && sonuc.hash); D.bas = (sonuc && sonuc.baslikRanklari) || [];
    if (!ctx.kutu._kdz) { ctx.kutu.addEventListener('click', tikla, true); ctx.kutu._kdz = true; }
    ctx.kutu.classList.add('kdz-mod');
    ctx.buton.textContent = '✏️ Düzenleme açık';
    pilKur(); pilGuncelle();
    toast('✏️ Düzenleme açık — bir paragrafa veya başlığa dokunun');
  }
  async function kapat() {
    if (!D) return;
    D.mod = false; D.ctx.kutu.classList.remove('kdz-mod'); D.ctx.buton.textContent = '✏️ Düzenle'; pilGuncelle();
    if (D.surum !== D.kaydedilen && confirm('Kaydedilmemiş değişiklik var. Şimdi GitHub\'a kaydedilsin mi?\n\n(İptal: telefonda kalır, sonra kaydedebilirsiniz.)')) kaydet();
  }
  function bekleyenKontrol(m, btn) {
    const ic = KK(); if (!ic) return;
    ic.dbGet('k:' + m.i).then((v) => { if (v) btn.textContent = '✏️ Düzenle (GitHub\'a kaydedilmemiş değişiklik var)'; });
  }

  // ── GitHub'a kaydet ─────────────────────────────────────────────
  const guv = (s) => { try { return decodeURIComponent(s); } catch (e) { return s; } };
  const yolKodla = (y) => y.split('/').map((s) => encodeURIComponent(guv(s))).join('/');
  function b64(m) { return new Promise((res, rej) => { const f = new FileReader(); f.onload = () => res(String(f.result).split(',')[1] || ''); f.onerror = () => rej(f.error); f.readAsDataURL(new Blob([m])); }); }
  async function kaydet() {
    if (!D || D.kaydediyor || D.surum === D.kaydedilen) return;
    const d = D; d.kaydediyor = true; pilGuncelle();
    const surum = d.surum;
    const icerik = d.crlf ? metin().replace(/\n/g, '\r\n') : metin();
    try {
      let repo = localStorage.getItem('github_repo') || 'muhammedharman-sudo/tefsir-data';
      const tok = localStorage.getItem('github_pat');
      if (!tok) throw new Error('GitHub token ayarlı değil (Daha → GitHub Token Ayarla).');
      const yol = d.m.p ? 'data/kavram/duzeltme/' + d.m.i + '.txt' : 'data/kavram/' + d.m.f;
      const url = 'https://api.github.com/repos/' + repo + '/contents/' + yolKodla(yol);
      const bas = { 'Authorization': 'token ' + tok, 'Accept': 'application/vnd.github+json' };
      const shaAl = async () => { const r = await fetch(url + '?_=' + Date.now(), { headers: bas }); if (r.status === 404) return null; if (!r.ok) throw new Error('Dosya bilgisi alınamadı (' + r.status + ')'); return (await r.json()).sha; };
      const gonder = async (sha) => fetch(url, { method: 'PUT', headers: Object.assign({ 'Content-Type': 'application/json' }, bas), body: JSON.stringify(Object.assign({ message: 'Makale düzenlendi: ' + d.m.b, content: await b64(icerik) }, sha ? { sha } : {})) });
      let r = await gonder(d.sha !== undefined ? d.sha : await shaAl());
      if (r.status === 409 || r.status === 422) r = await gonder(await shaAl());
      if (!r.ok) { const e = await r.json().catch(() => ({})); throw new Error('GitHub (' + r.status + '): ' + (e.message || 'bilinmeyen hata')); }
      const j = await r.json(); d.sha = j && j.content ? j.content.sha : undefined;
      d.kaydedilen = surum;
      const ic = KK(); if (d.surum === surum) { try { await ic.dbSet('k:' + d.m.i, 0); } catch (e) {} }
      toast('✅ GitHub\'a kaydedildi');
    } catch (e) {
      toast('❌ Kaydedilemedi: ' + (e.message || e) + ' — değişiklik telefonda duruyor, tekrar deneyin.', true);
    } finally { d.kaydediyor = false; pilGuncelle(); }
  }

  const st = document.createElement('style');
  st.textContent = `
  .kk-duzenle-b{margin-left:8px;min-height:32px;padding:0 12px;border-radius:10px;border:1px solid var(--border,#ccc);background:var(--paper2,#f3f3f3);color:var(--ink,#222);font-size:13px;font-weight:600;cursor:pointer;}
  .kdz-mod [data-r]{cursor:pointer;}
  .kdz-mod p[data-r],.kdz-mod div[data-r]{outline:1px dashed color-mix(in srgb,var(--gold,#c9a24a) 35%,transparent);outline-offset:3px;border-radius:6px;}
  .kdz-mod summary[data-r]{outline:1px dashed color-mix(in srgb,var(--gold,#c9a24a) 55%,transparent);outline-offset:2px;}
  .kdz-pil{position:fixed;left:50%;transform:translateX(-50%);bottom:16px;z-index:10001;display:none;align-items:center;gap:8px;padding:8px 10px;border-radius:999px;background:var(--paper,#fff);border:1px solid var(--border,#ccc);box-shadow:0 4px 18px rgba(0,0,0,.25);}
  .kdz-durum{font-size:13px;font-weight:600;color:var(--ink,#222);padding:0 4px;white-space:nowrap;}
  .kdz-b{min-height:40px;padding:0 14px;border-radius:12px;border:1px solid var(--border,#ccc);background:var(--paper2,#f3f3f3);color:var(--ink,#222);font-size:15px;font-weight:600;cursor:pointer;}
  .kdz-b:disabled{opacity:.45;}
  .kdz-ana{background:var(--gold,#c9a24a);color:#fff;border-color:transparent;}
  .kdz-sil{color:#b3261e;}
  .kdz-aktif{outline:2px solid var(--gold,#c9a24a);}
  .kdz-ov{position:fixed;inset:0;z-index:10002;background:rgba(0,0,0,.5);display:flex;align-items:flex-end;justify-content:center;}
  .kdz-kutu{background:var(--paper,#fff);color:var(--ink,#222);width:100%;max-width:560px;max-height:90vh;overflow:auto;border-radius:18px 18px 0 0;padding:16px;box-sizing:border-box;display:flex;flex-direction:column;gap:10px;}
  .kdz-baslik{font-weight:700;font-size:16px;}
  .kdz-ipucu{font-size:13px;opacity:.75;}
  .kdz-ta{width:100%;box-sizing:border-box;font-size:16px;line-height:1.5;padding:10px;border-radius:12px;border:1px solid var(--border,#ccc);background:var(--paper,#fff);color:var(--ink,#222);resize:vertical;}
  .kdz-sat{display:flex;flex-wrap:wrap;gap:8px;}
  .kdz-n{min-width:46px;}
  .kdz-kapat{align-self:stretch;}
  .kdz-toast{position:fixed;left:50%;transform:translateX(-50%);bottom:84px;z-index:10003;max-width:90%;padding:10px 16px;border-radius:12px;background:#222;color:#fff;font-size:14px;}
  `;
  document.head.appendChild(st);

  window.KavramDuzenle = { ac, kapat, kaydet, bekleyenKontrol, _test: () => D };
})();
