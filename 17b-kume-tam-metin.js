/* 17b-kume-tam-metin.js — Sûre küme kartlarına "⋯ ayrıntı": kısaltılmış başlığın tam metnini açar/kapatır.
   2-ekranlar.js değişmez (sarmalanır). 17-sure-kume-tefsirde.js'ten sonra yüklenir. */
(function () {
  'use strict';
  const orij = window._skKumeKartiCiz;
  if (typeof orij !== 'function') return;
  try {
    const css = document.createElement('style');
    css.textContent = '.sk-kart-tamdugme{display:inline-block;margin-top:6px;margin-right:6px;padding:3px 9px;border-radius:12px;border:1px solid var(--border);background:var(--paper2);color:var(--muted);font:600 11.5px "Source Serif 4",serif;cursor:pointer}.sk-kart-tam{margin-top:6px;margin-bottom:44px;padding:7px 9px;border-left:3px solid var(--sk-renk,var(--border));background:var(--paper2);border-radius:6px;color:var(--ink);font:13px/1.5 "Source Serif 4",serif}.sk-kart-tam[hidden]{display:none}';
    document.head.appendChild(css);
  } catch (e) {}
  window._skKumeKartiCiz = function (sNo, k) {
    const kart = orij.apply(this, arguments);
    try {
      if (k && k.tam) {
        const alt = kart.querySelector('.sk-kart-metin');
        if (alt) {
          const b = document.createElement('button'); b.className = 'sk-kart-tamdugme'; b.textContent = '⋯ ayrıntı';
          const t = document.createElement('div'); t.className = 'sk-kart-tam'; t.hidden = true; t.textContent = k.tam;
          b.onclick = (e) => { e.stopPropagation(); t.hidden = !t.hidden; b.textContent = t.hidden ? '⋯ ayrıntı' : '▴ gizle'; };
          t.onclick = (e) => e.stopPropagation();
          alt.appendChild(b); alt.appendChild(t);
        }
      }
    } catch (e) {}
    return kart;
  };
})();
