/* 5b-tefsir-duzelt.js — Tefsir düzeltme katmanı: metin düzeltme, bölme/birleştirme, silme, "## Başlık" ekleme.
 *
 *  • Orijinal tefsir dosyaları (51.txt, islamoglu-tumm-sure.txt …) HİÇ değişmez.
 *  • Düzeltmeler ayrı bir küçük dosyada durur: data/tefsir-duzeltme.json (ve telefonda).
 *  • Tefsir metni gösterilirken orijinalin üstüne bu düzeltme uygulanır (_alimTefsirMetniGetir2 sarılır).
 *  • "Orijinale dön" düzeltmeyi kaldırır; orijinal metin geri görünür.
 *  • Başlık = "## " ile başlayan satır (uygulamanın mevcut başlık düzeni; 8c-tefsir-baslik.js açılır başlık yapar).
 *
 * Yükleme sırası: 5-tefsir-github-sync.js'ten HEMEN SONRA (8d-tefsir-liste.js'ten önce).
 * Âyet düzeltme penceresi: her tefsir kutusunun başındaki "✏️ Düzenle" düğmesi (13 ve 5 içindeki .tdz-yer yer tutucusu).
 */
(function () {
  'use strict';
  const LS = 'tefsir_duzeltme_v1';
  const DOSYA = 'data/tefsir-duzeltme.json';
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };

  // ── Veri: { d: { alim: { sNo: { grup: { tefsir?, meal?, ts } } } } } ──
  let V = { d: {} };
  try { const x = JSON.parse(localStorage.getItem(LS)); if (x && x.d) V = x; } catch (e) {}
  const yerelYaz = () => { try { localStorage.setItem(LS, JSON.stringify(V)); } catch (e) {} };
  const bul = (alim, s, g) => (V.d[alim] && V.d[alim][s] && V.d[alim][s][g]) || null;
  function koy(alim, s, g, v) {
    if (!v) {
      if (V.d[alim] && V.d[alim][s]) { delete V.d[alim][s][g]; if (!Object.keys(V.d[alim][s]).length) delete V.d[alim][s]; if (!Object.keys(V.d[alim]).length) delete V.d[alim]; }
      return;
    }
    (V.d[alim] = V.d[alim] || {}); (V.d[alim][s] = V.d[alim][s] || {}); V.d[alim][s][g] = v;
  }

  // ── Orijinalin üstüne uygula ──
  const orij = window._alimTefsirMetniGetir2;
  if (typeof orij !== 'function') return;
  window._alimTefsirMetniGetir2 = function (alim, sureNo) {
    const v = orij.apply(this, arguments);
    const o = V.d[alim] && V.d[alim][sureNo];
    if (!o || !v || typeof v !== 'object') return v;
    const c = Object.assign({}, v);
    Object.keys(o).forEach((g) => {
      if (!(g in c)) return;
      const x = c[g], d = o[g];
      if (x && typeof x === 'object') c[g] = Object.assign({}, x, d.tefsir != null ? { tefsir: d.tefsir } : {}, d.meal != null ? { meal: d.meal } : {});
      else if (d.meal != null) c[g] = d.meal;
    });
    return c;
  };
  const orijVeri = (alim, s) => orij(alim, s) || {};

  // ── GitHub: başlangıçta birleştir, kayıtta yaz ──
  const repo = () => { try { return localStorage.getItem('github_repo') || 'muhammedharman-sudo/tefsir-data'; } catch (e) { return 'muhammedharman-sudo/tefsir-data'; } };
  const token = () => { try { return localStorage.getItem('github_pat') || ''; } catch (e) { return ''; } };
  function birlestir(uzak) {
    if (!uzak || !uzak.d) return false;
    let degisti = false;
    Object.keys(uzak.d).forEach((a) => Object.keys(uzak.d[a]).forEach((s) => Object.keys(uzak.d[a][s]).forEach((g) => {
      const u = uzak.d[a][s][g], y = bul(a, s, g);
      if (!y || (u.ts || 0) > (y.ts || 0)) { koy(a, s, g, u); degisti = true; }
    })));
    return degisti;
  }
  async function uzaktanAl() {
    try {
      const r = await fetch('https://raw.githubusercontent.com/' + repo() + '/main/' + DOSYA + '?_=' + Date.now(), { cache: 'no-store' });
      if (!r.ok) return;
      if (birlestir(await r.json())) { yerelYaz(); }
    } catch (e) {}
  }
  setTimeout(uzaktanAl, 1500);

  function b64(m) { return new Promise((res, rej) => { const f = new FileReader(); f.onload = () => res(String(f.result).split(',')[1] || ''); f.onerror = () => rej(f.error); f.readAsDataURL(new Blob([m])); }); }
  let sha = undefined, yukleniyor = false, tekrar = false;
  async function uzakYaz() {
    if (yukleniyor) { tekrar = true; return false; }
    yukleniyor = true;
    try {
      const tok = token(); if (!tok) throw new Error('GitHub token ayarlı değil (Daha → GitHub Token Ayarla).');
      const url = 'https://api.github.com/repos/' + repo() + '/contents/' + DOSYA;
      const bas = { Authorization: 'token ' + tok, Accept: 'application/vnd.github+json' };
      const shaAl = async () => { const r = await fetch(url + '?_=' + Date.now(), { headers: bas }); if (r.status === 404) return null; if (!r.ok) throw new Error('Dosya bilgisi alınamadı (' + r.status + ')'); return (await r.json()).sha; };
      const gonder = async (s) => fetch(url, { method: 'PUT', headers: Object.assign({ 'Content-Type': 'application/json' }, bas), body: JSON.stringify(Object.assign({ message: 'Tefsir düzeltmeleri güncellendi', content: await b64(JSON.stringify(V)) }, s ? { sha: s } : {})) });
      let r = await gonder(sha !== undefined ? sha : await shaAl());
      if (r.status === 409 || r.status === 422) {
        // başka cihazdaki düzeltmeleri kaybetmemek için önce birleştir
        try { const g = await fetch('https://raw.githubusercontent.com/' + repo() + '/main/' + DOSYA + '?_=' + Date.now(), { cache: 'no-store' }); if (g.ok) { birlestir(await g.json()); yerelYaz(); } } catch (e) {}
        r = await gonder(await shaAl());
      }
      if (!r.ok) { const e = await r.json().catch(() => ({})); throw new Error('GitHub (' + r.status + '): ' + (e.message || 'bilinmeyen hata')); }
      const j = await r.json(); sha = j && j.content ? j.content.sha : undefined;
      return true;
    } finally { yukleniyor = false; if (tekrar) { tekrar = false; uzakYaz().catch(() => {}); } }
  }

  function toast(m, uzun) { try { const t = el('div', 'tdz-toast', m); document.body.appendChild(t); setTimeout(() => t.remove(), uzun ? 5200 : 2600); } catch (e) {} }
  const sureAdi = (n) => (typeof SURELER !== 'undefined' && SURELER[n - 1]) ? SURELER[n - 1].isim : 'Sûre ' + n;
  const alimAd = (a) => (a === 'Tefsir' ? (typeof TEFSIR_GORUNEN_AD !== 'undefined' ? TEFSIR_GORUNEN_AD : 'İslamoğlu') : a);
  const grupEtiket = (g) => { const p = String(g).split(','); return p.length > 1 ? p[0] + '–' + p[p.length - 1] + '. âyetler' : p[0] + '. âyet'; };

  // ── Düzenleyici penceresi ──
  const HB = /^##\s+/;
  let E = null;   // { alim, s, g, alanlar:{tefsir,meal}, orijAlanlar, alan, satirlar, acik, surum, kaydedilen }
  const satirlaraBol = (t) => String(t || '').split('\n').map((x) => x.trim()).filter(Boolean);

  function ac(alim, s, g) {
    const v = orijVeri(alim, s);
    const x = v[g];
    if (x === undefined) { toast('Bu âyet için metin bulunamadı.'); return; }
    // orijinal alanlar (düzeltmesiz): orijVeri zaten orij() çıktısı = düzeltmesiz
    const o = (x && typeof x === 'object') ? { tefsir: String(x.tefsir || ''), meal: String(x.meal || '') } : { tefsir: '', meal: String(x || '') };
    const d = bul(alim, s, g) || {};
    const cur = { tefsir: d.tefsir != null ? d.tefsir : o.tefsir, meal: d.meal != null ? d.meal : o.meal };
    const alan = (cur.tefsir || o.tefsir) ? 'tefsir' : 'meal';
    E = { alim, s, g, orij: o, cur, alan, satirlar: satirlaraBol(cur[alan]), acik: -1, surum: 0 };
    ciz();
  }
  function alanDegistir(a) { E.cur[E.alan] = E.satirlar.join('\n'); E.alan = a; E.satirlar = satirlaraBol(E.cur[a]); E.acik = -1; ciz(); }
  function kapat() { const o = document.getElementById('tdz-ov'); if (o) o.remove(); E = null; }

  function ciz() {
    const eskiOv = document.getElementById('tdz-ov'); const kay = eskiOv ? eskiOv.querySelector('.tdz-govde') : null; const st = kay ? kay.scrollTop : 0;
    if (eskiOv) eskiOv.remove();
    const ov = el('div', 'tdz-ov'); ov.id = 'tdz-ov';
    const kutu = el('div', 'tdz-kutu'); ov.appendChild(kutu);
    const ust = el('div', 'tdz-ust');
    ust.appendChild(el('div', 'tdz-baslik', alimAd(E.alim) + ' · ' + sureAdi(E.s) + ' · ' + grupEtiket(E.g)));
    const kapatB = el('button', 'tdz-b', '✕'); kapatB.onclick = () => { if (E.surum && !confirm('Kaydedilmemiş değişiklikler silinecek. Kapatılsın mı?')) return; kapat(); }; ust.appendChild(kapatB);
    kutu.appendChild(ust);
    if (E.orij.tefsir && E.orij.meal !== undefined && (E.cur.meal || E.orij.meal) && (E.cur.tefsir || E.orij.tefsir)) {
      const sek = el('div', 'tdz-sat');
      [['tefsir', 'Tefsir metni'], ['meal', 'Meal / giriş metni']].forEach(([k, ad]) => { const b = el('button', 'tdz-cip' + (E.alan === k ? ' tdz-aktif' : ''), ad); b.onclick = () => alanDegistir(k); sek.appendChild(b); });
      kutu.appendChild(sek);
    }
    kutu.appendChild(el('div', 'tdz-ipucu', 'Bir satıra dokunup düzeltin. Başlık, "## " ile başlayan satırdır; metinde açılır başlık olur. Orijinal dosya değişmez, düzeltmeleriniz üstüne uygulanır.'));
    const govde = el('div', 'tdz-govde'); kutu.appendChild(govde);
    E.satirlar.forEach((t, i) => {
      const bas = HB.test(t);
      const satir = el('div', 'tdz-satir' + (bas ? ' tdz-bas' : '') + (E.acik === i ? ' tdz-acik' : ''));
      if (E.acik !== i) {
        satir.appendChild(el('div', 'tdz-metin', bas ? '▸ ' + t.replace(HB, '') : (t.length > 220 ? t.slice(0, 220) + '…' : t)));
        satir.onclick = () => { E.acik = i; ciz(); };
      } else {
        const ta = el('textarea', 'tdz-ta'); ta.value = t; ta.spellcheck = false; ta.rows = Math.min(14, Math.max(4, Math.ceil(t.length / 34)));
        satir.appendChild(ta);
        const dg = (yaz, cls, f) => { const b = el('button', 'tdz-b ' + (cls || ''), yaz); b.type = 'button'; b.onclick = f; return b; };
        const s1 = el('div', 'tdz-sat'), s2 = el('div', 'tdz-sat');
        s1.appendChild(dg('💾 Uygula', 'tdz-ana', () => { const v = ta.value.split('\n').map((q) => q.replace(/\s+/g, ' ').trim()).filter(Boolean); if (v.join('\n') !== t) { E.satirlar.splice(i, 1, ...v); E.surum++; } E.acik = -1; ciz(); }));
        s1.appendChild(dg('✂️ İmleçten böl', '', () => { const a = ta.selectionStart; const o = ta.value.slice(0, a).trim(), so = ta.value.slice(a).trim(); if (!o || !so) { toast('Bölmek için imleci metnin içine koyun.'); return; } E.satirlar.splice(i, 1, o, so); E.surum++; E.acik = -1; ciz(); }));
        s1.appendChild(dg('⤴ Üsttekiyle birleştir', '', () => { if (i < 1) { toast('Üstte paragraf yok.'); return; } if (HB.test(E.satirlar[i - 1]) || bas) { toast('Başlıkla birleştirilmez.'); return; } E.satirlar.splice(i - 1, 2, E.satirlar[i - 1] + ' ' + t); E.surum++; E.acik = -1; ciz(); }));
        s2.appendChild(dg(bas ? '## Başlık değil yap' : '## Başlık yap', '', () => {
          const sec = ta.value.slice(ta.selectionStart, ta.selectionEnd).replace(/\s+/g, ' ').trim();
          if (bas) { E.satirlar[i] = ta.value.replace(HB, '').trim(); }
          else if (sec && ta.selectionStart !== ta.selectionEnd) {
            const o = ta.value.slice(0, ta.selectionStart).replace(/\s+/g, ' ').trim(), so = ta.value.slice(ta.selectionEnd).replace(/\s+/g, ' ').trim();
            const par = []; if (o) par.push(o); par.push('## ' + sec); if (so) par.push(so);
            E.satirlar.splice(i, 1, ...par);
          } else { E.satirlar[i] = '## ' + ta.value.replace(/\s+/g, ' ').trim(); }
          E.surum++; E.acik = -1; ciz();
        }));
        s2.appendChild(dg('➕ Altına paragraf', '', () => { E.satirlar.splice(i, 1, ta.value.replace(/\s+/g, ' ').trim(), 'Yeni paragraf'); E.surum++; E.acik = i + 1; ciz(); }));
        s2.appendChild(dg('🗑 Sil', 'tdz-sil', () => { if (!confirm('Bu satır silinsin mi?')) return; E.satirlar.splice(i, 1); E.surum++; E.acik = -1; ciz(); }));
        satir.appendChild(s1); satir.appendChild(s2);
      }
      govde.appendChild(satir);
    });
    if (!E.satirlar.length) govde.appendChild(el('div', 'tdz-ipucu', 'Bu alan boş.'));
    const alt = el('div', 'tdz-alt');
    const kaydetB = el('button', 'tdz-b tdz-ana', '💾 Kaydet'); kaydetB.onclick = kaydet;
    const geriB = el('button', 'tdz-b', '↩ Orijinale dön'); geriB.onclick = orijinaleDon;
    alt.appendChild(kaydetB);
    if (bul(E.alim, E.s, E.g)) alt.appendChild(geriB);
    kutu.appendChild(alt);
    document.body.appendChild(ov);
    const yg = ov.querySelector('.tdz-govde'); if (yg) yg.scrollTop = st;
  }

  function yenile() { try { if (typeof tefsirlerEkraniRender === 'function') tefsirlerEkraniRender(); } catch (e) {} }
  async function kaydet() {
    E.cur[E.alan] = E.satirlar.join('\n');
    const kayit = {};
    ['tefsir', 'meal'].forEach((k) => { if (satirlaraBol(E.cur[k]).join('\n') !== satirlaraBol(E.orij[k]).join('\n')) kayit[k] = satirlaraBol(E.cur[k]).join('\n'); });
    const alim = E.alim, s = E.s, g = E.g;
    if (Object.keys(kayit).length) { kayit.ts = Date.now(); koy(alim, s, g, kayit); } else koy(alim, s, g, null);
    yerelYaz(); kapat(); yenile();
    toast('Kaydediliyor…');
    try { await uzakYaz(); toast('✅ GitHub\'a kaydedildi'); }
    catch (e) { toast('❌ GitHub\'a gönderilemedi: ' + (e.message || e) + ' — düzeltme telefonda duruyor, tekrar kaydedin.', true); }
  }
  async function orijinaleDon() {
    if (!confirm('Bu âyetin düzeltmesi kaldırılsın, orijinal metin geri gelsin mi?')) return;
    const alim = E.alim, s = E.s, g = E.g;
    koy(alim, s, g, null); yerelYaz(); kapat(); yenile();
    try { await uzakYaz(); toast('↩ Orijinal metne dönüldü'); } catch (e) { toast('❌ GitHub\'a gönderilemedi: ' + (e.message || e), true); }
  }

  // ── "✏️ Düzenle" düğmelerini yer tutuculara koy ──
  function tara(kok) {
    (kok || document).querySelectorAll('.tdz-yer:not([data-tdz])').forEach((y) => {
      y.setAttribute('data-tdz', '1');
      const p = (y.getAttribute('data-vk') || '').split('|');
      if (p.length < 3) return;
      const b = el('button', 'tdz-duzenle' + (bul(p[0], +p[1], p.slice(2).join('|')) ? ' tdz-var' : ''));   // yazı CSS ile: metin düğümü eklenmez, vurgu konumları kaymaz
      b.type = 'button';
      b.onclick = (e) => { e.preventDefault(); e.stopPropagation(); ac(p[0], +p[1], p.slice(2).join('|')); };
      y.appendChild(b);
    });
  }
  let z = null;
  const gozle = new MutationObserver(() => { clearTimeout(z); z = setTimeout(() => { gozle.disconnect(); try { tara(document.body); } finally { gozle.observe(document.body, { childList: true, subtree: true }); } }, 80); });
  function basla() { gozle.observe(document.body, { childList: true, subtree: true }); tara(document.body); }
  if (document.body) basla(); else document.addEventListener('DOMContentLoaded', basla);

  const st = document.createElement('style');
  st.textContent = `
  .tdz-yer{display:flex;justify-content:flex-end;margin:0 0 8px;}
  .tdz-duzenle{min-height:32px;padding:0 12px;border-radius:10px;border:1px solid var(--border,#ccc);background:var(--paper,#fff);color:var(--ink,#222);font-size:13px;font-weight:600;cursor:pointer;}
  .tdz-duzenle::before{content:'✏️ Düzenle';}
  .tdz-duzenle.tdz-var::before{content:'✏️ Düzenle (düzeltilmiş)';}
  .tdz-ov{position:fixed;inset:0;z-index:10002;background:rgba(0,0,0,.5);display:flex;align-items:flex-end;justify-content:center;}
  .tdz-kutu{background:var(--paper,#fff);color:var(--ink,#222);width:100%;max-width:640px;height:92vh;border-radius:18px 18px 0 0;padding:14px;box-sizing:border-box;display:flex;flex-direction:column;gap:8px;}
  .tdz-ust{display:flex;align-items:center;justify-content:space-between;gap:8px;}
  .tdz-baslik{font-weight:700;font-size:15px;}
  .tdz-ipucu{font-size:12.5px;opacity:.75;line-height:1.5;}
  .tdz-govde{flex:1;overflow:auto;display:flex;flex-direction:column;gap:6px;padding:2px 0;}
  .tdz-satir{border:1px solid var(--border,#ddd);border-radius:12px;padding:10px 12px;background:var(--paper2,#f6f3ee);cursor:pointer;}
  .tdz-satir.tdz-acik{cursor:default;border-color:var(--gold,#c9a24a);}
  .tdz-bas{border-left:3px solid var(--gold,#c9a24a);}
  .tdz-bas .tdz-metin{font-weight:700;color:var(--gold,#b8902f);}
  .tdz-metin{font-size:15px;line-height:1.6;white-space:pre-wrap;}
  .tdz-ta{width:100%;box-sizing:border-box;font-size:16px;line-height:1.5;padding:10px;border-radius:12px;border:1px solid var(--border,#ccc);background:var(--paper,#fff);color:var(--ink,#222);resize:vertical;}
  .tdz-sat{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px;}
  .tdz-b{min-height:40px;padding:0 14px;border-radius:12px;border:1px solid var(--border,#ccc);background:var(--paper2,#f3f3f3);color:var(--ink,#222);font-size:15px;font-weight:600;cursor:pointer;}
  .tdz-ana{background:var(--gold,#c9a24a);color:#fff;border-color:transparent;}
  .tdz-sil{color:#b3261e;}
  .tdz-cip{min-height:34px;padding:0 14px;border-radius:999px;border:1px solid var(--border,#ccc);background:var(--paper2,#f3f3f3);color:var(--ink,#222);font-size:14px;cursor:pointer;}
  .tdz-aktif{background:var(--gold,#c9a24a);color:#fff;border-color:transparent;font-weight:700;}
  .tdz-alt{display:flex;gap:8px;}
  .tdz-toast{position:fixed;left:50%;transform:translateX(-50%);bottom:84px;z-index:10003;max-width:90%;padding:10px 16px;border-radius:12px;background:#222;color:#fff;font-size:14px;}
  `;
  document.head.appendChild(st);

  window.TefsirDuzelt = { ac, _veri: () => V, _kaydet: kaydet };
})();
