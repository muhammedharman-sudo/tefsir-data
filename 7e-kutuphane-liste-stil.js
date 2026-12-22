/* 7e-kutuphane-liste-stil.js — Kütüphane liste araçlarının (arama, sıralama, kategori çipleri, favori) biçimi. */
(function () {
  'use strict';
  const st = document.createElement('style');
  st.textContent = `
  .kut-arac{position:sticky;top:0;z-index:5;background:var(--paper,#fff);padding:6px 0 8px;margin-bottom:6px;}
  .kut-arac-ust{display:flex;gap:8px;}
  .kut-ara-kutu{flex:1;min-width:0;height:42px;padding:0 12px;font-size:16px;border-radius:12px;border:1px solid var(--border,#ccc);background:var(--paper2,#f3f3f3);color:var(--ink,#222);}
  .kut-sira-sec{height:42px;max-width:42%;padding:0 8px;font-size:15px;border-radius:12px;border:1px solid var(--border,#ccc);background:var(--paper2,#f3f3f3);color:var(--ink,#222);}
  .kut-cipler{display:flex;gap:6px;overflow-x:auto;padding:8px 0 2px;scrollbar-width:none;}
  .kut-cipler::-webkit-scrollbar{display:none;}
  .kut-cip{flex:0 0 auto;min-height:34px;padding:0 12px;border-radius:999px;border:1px solid var(--border,#ccc);background:var(--paper2,#f3f3f3);color:var(--ink,#222);font-size:14px;cursor:pointer;white-space:nowrap;}
  .kut-cip-aktif{background:var(--gold,#c9a24a);color:#fff;border-color:transparent;font-weight:700;}
  .kut-devam{display:flex;flex-direction:column;gap:6px;margin-top:8px;}
  .kut-devam:empty{display:none;}
  .kut-devam-baslik{font-size:13px;font-weight:700;opacity:.7;}
  .kut-devam-kart{display:flex;justify-content:space-between;gap:10px;align-items:center;text-align:left;min-height:42px;padding:6px 12px;border-radius:12px;border:1px solid var(--border,#ccc);background:var(--paper2,#f3f3f3);color:var(--ink,#222);font-size:15px;cursor:pointer;}
  .kut-devam-ad{font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
  .kut-devam-yuzde{opacity:.75;flex:0 0 auto;}
  .kut-kart-kat{font-size:12px;opacity:.6;margin-top:2px;}
  .kut-sekme{display:flex;gap:8px;margin-bottom:8px;}
  .kut-yerimi{display:flex;flex-direction:column;gap:6px;padding-bottom:12px;}
  .kut-yerimi-sat{display:flex;gap:6px;align-items:stretch;}
  .kut-yerimi-sat .kut-ic-oge{flex:1;}
  .kut-kat-yon{display:flex;flex-direction:column;gap:6px;padding:4px 0 12px;}
  .kut-kat-sat{display:flex;gap:8px;align-items:center;padding:6px 0;border-bottom:1px solid var(--border,#ddd);}
  .kut-kat-ad{flex:1;min-width:0;font-size:16px;}
  .kut-kat-sec{display:flex;flex-wrap:wrap;gap:8px;padding:4px 0 12px;}
  `;
  document.head.appendChild(st);
})();
