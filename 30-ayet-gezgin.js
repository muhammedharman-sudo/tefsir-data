/* 30-ayet-gezgin.js — Âyet aralığı gezgini
 *
 * Metinde "2:3-6" gibi bir ARALIK atfına dokunulunca tek âyet yerine, o âyetler arasında kaydırarak
 * (parmağı sağa/sola sürükleyerek) gezilebilen âyet penceresi açılır. Üstte ‹ 3 4 5 6 › şeridi de vardır.
 *
 * Kullanım:  AyetGezgin.ac(sureNo, ilkAyet, sonAyet)   veya   AyetGezgin.ac(sureNo, [3,4,5,8])
 * Mevcut ayetDetayAc / modalIcDoldur (2-ekranlar.js) sarılır; başka yerden tek âyet açılırsa gezgin kendiliğinden kapanır.
 * Gerekir: 2-ekranlar.js (ayetDetayAc, modalIcDoldur, modalSNo, modalANo, SURELER)
 */
(function () {
  'use strict';

  let st = null;          // { s, list:[...] }
  let ic = false;         // gezgin kendi gezintisini yapıyor mu (durumu sıfırlama)
  let kurulu = false;

  function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined && text !== null) e.textContent = text; return e; }
  const sureAd = (s) => { try { return SURELER[s - 1].isim; } catch (e) { return String(s); } };

  function listeYap(s, a, b) {
    if (Array.isArray(a)) return Array.from(new Set(a.map((x) => parseInt(x, 10)).filter((x) => x > 0))).sort((x, y) => x - y).slice(0, 300);
    a = parseInt(a, 10); b = b === undefined || b === null ? a : parseInt(b, 10);
    if (!(a > 0)) return [];
    if (b < a) b = a;
    const out = []; for (let i = a; i <= Math.min(b, a + 299); i++) out.push(i);
    return out;
  }

  function git(i) {
    if (!st || i < 0 || i >= st.list.length) return;
    const yon = st.list.indexOf(modalANo) < i ? 1 : -1;
    ic = true;
    try { window.ayetDetayAc(st.s, st.list[i]); } finally { ic = false; }
    const g = document.getElementById('modal-ic');
    if (g) {
      g.scrollTop = 0;
      try { g.animate([{ transform: 'translateX(' + (yon * 36) + 'px)', opacity: 0.2 }, { transform: 'none', opacity: 1 }], { duration: 200, easing: 'ease-out' }); } catch (e) {}
    }
  }

  function serit() {
    const eski = document.getElementById('ag-serit'); if (eski) eski.remove();
    if (!st) return;
    const g = document.getElementById('modal-ic'); if (!g) return;
    const i = st.list.indexOf(modalANo);
    if (i < 0 || modalSNo !== st.s) { st = null; return; }
    const bar = el('div', 'ag-serit'); bar.id = 'ag-serit';
    const geri = el('button', 'ag-ok', '‹'); geri.type = 'button'; geri.disabled = i === 0; geri.setAttribute('aria-label', 'Önceki âyet'); geri.onclick = () => git(i - 1);
    const ileri = el('button', 'ag-ok', '›'); ileri.type = 'button'; ileri.disabled = i === st.list.length - 1; ileri.setAttribute('aria-label', 'Sonraki âyet'); ileri.onclick = () => git(i + 1);
    const orta = el('div', 'ag-orta');
    orta.appendChild(el('div', 'ag-baslik', sureAd(st.s) + ' ' + st.s + ':' + st.list[0] + (st.list.length > 1 ? '–' + st.list[st.list.length - 1] : '') + '  ·  ' + (i + 1) + '/' + st.list.length));
    const ch = el('div', 'ag-cipler');
    st.list.forEach((a, k) => { const c = el('button', 'ag-cip' + (k === i ? ' ag-akt' : ''), String(a)); c.type = 'button'; c.onclick = () => git(k); ch.appendChild(c); });
    orta.appendChild(ch);
    bar.appendChild(geri); bar.appendChild(orta); bar.appendChild(ileri);
    bar.appendChild(el('div', 'ag-ipucu', '← parmağınızı sağa/sola kaydırarak âyetler arasında gezin →'));
    g.insertBefore(bar, g.firstChild);
    const akt = ch.querySelector('.ag-akt'); if (akt) { try { ch.scrollLeft = akt.offsetLeft - ch.clientWidth / 2 + akt.clientWidth / 2; } catch (e) {} }
  }

  function kur() {
    if (kurulu) return; kurulu = true;
    const orijDetay = window.ayetDetayAc, orijDoldur = window.modalIcDoldur;
    window.ayetDetayAc = function (s, a) {
      if (!ic) st = null;
      const r = orijDetay.apply(this, arguments);
      serit();
      return r;
    };
    window.modalIcDoldur = function () {
      const r = orijDoldur.apply(this, arguments);
      serit();
      return r;
    };
    // Kaydırma: yatay sürükleme
    const sheet = document.getElementById('modal-sheet');
    if (sheet) {
      let x0 = 0, y0 = 0, t0 = 0, izle = false;
      sheet.addEventListener('touchstart', (e) => {
        if (!st || e.touches.length !== 1) { izle = false; return; }
        const hedef = e.target;
        if (hedef.closest && hedef.closest('textarea,input,select,.ag-cipler,[contenteditable="true"]')) { izle = false; return; }
        x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; t0 = Date.now(); izle = true;
      }, { passive: true });
      sheet.addEventListener('touchend', (e) => {
        if (!izle || !st) return; izle = false;
        const t = e.changedTouches[0]; const dx = t.clientX - x0, dy = t.clientY - y0;
        if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.6 || Date.now() - t0 > 900) return;
        const sel = window.getSelection && String(window.getSelection()); if (sel && sel.length) return;   // metin seçiliyorsa gezinme
        const i = st.list.indexOf(modalANo);
        git(dx < 0 ? i + 1 : i - 1);
      }, { passive: true });
    }
  }

  function ac(s, a, b) {
    s = parseInt(s, 10);
    const list = listeYap(s, a, b);
    if (!list.length) return;
    kur();
    if (list.length === 1) { st = null; window.ayetDetayAc(s, list[0]); return; }
    st = { s, list };
    ic = true;
    try { window.ayetDetayAc(s, list[0]); } finally { ic = false; }
  }

  // sarmalayıcılar hemen kurulur (başka kodlar ayetDetayAc'ı doğrudan çağırabilir)
  kur();

  window.AyetGezgin = { ac, gezintide: () => ic };

  const css = '' +
    '.ag-serit{position:sticky;top:0;z-index:5;display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding:8px 10px;background:var(--paper2,#f6f3ec);border-bottom:1px solid var(--border,#ddd);}' +
    '.ag-ok{flex:0 0 auto;width:40px;height:40px;border-radius:12px;border:1px solid var(--border,#ccc);background:var(--paper,#fff);color:var(--ink,#222);font-size:24px;line-height:1;cursor:pointer;}' +
    '.ag-ok:disabled{opacity:.35;}' +
    '.ag-orta{flex:1 1 0;min-width:0;}' +
    '.ag-baslik{font:700 13px "Playfair Display",serif;color:var(--ink,#222);margin-bottom:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}' +
    '.ag-cipler{display:flex;gap:6px;overflow-x:auto;padding-bottom:2px;scrollbar-width:none;}' +
    '.ag-cipler::-webkit-scrollbar{display:none;}' +
    '.ag-cip{flex:0 0 auto;min-width:34px;height:30px;padding:0 8px;border-radius:15px;border:1px solid var(--border,#ccc);background:var(--paper,#fff);color:var(--ink,#222);font:600 13px "Source Serif 4",serif;cursor:pointer;}' +
    '.ag-cip.ag-akt{background:var(--gold,#b8862e);border-color:var(--gold,#b8862e);color:#fff;}' +
    '.ag-ipucu{flex:1 0 100%;font-size:11px;color:var(--muted,#777);text-align:center;}';
  const stl = document.createElement('style'); stl.textContent = css; document.head.appendChild(stl);
})();
