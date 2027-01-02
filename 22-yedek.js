/* 22-yedek.js — Yedek ve geri yükleme: notlar, kümeler, klasörler, kayıtlı âyetler, okuma izi, ayarlar tek JSON dosyasında.
 * • Dışa aktar: dosya olarak indirir (varsa paylaş menüsü).  • İçe aktar: önce özet gösterir; "Birleştir" veya "Üzerine yaz".
 * • GİZLİ ANAHTARLAR YEDEĞE GİRMEZ (Gemini anahtarı, GitHub belirteci/depo adı).  • Geri yüklemeden önce mevcut durumun
 *   güvenlik kopyası alınır; "Geri yüklemeyi geri al" ile dönülür.  • Kütüphane kitap dosyaları dahil değildir (GitHub'dan gelir). */
(function () {
  'use strict';
  const SIFIR = /(token|pat$|api[_-]?key|gemini|github_|sifre|parola|secret)/i;
  const AD = [
    'kumeler', 'okunanlar', 'favori_ayetler', 'kume_merkezi_v1', 'kut_notlar_v1', 'kavramlar_v1', 'bolum_hedefleri', 'kisitel_temalar',
    'nd_v1', 'oa_v1', 'oa_kartlar_v1', 'kut_kat_v1', 'kut_katad_v1', 'kut_katek_v1', 'kut_fav_v1', 'kut_yazar_v1', 'kk_yazar_v1', 'oi_v1', 'vurgular_v1', 'ayet_kelime_v1', 'konu_fihrist_v1', 'sure_kimlik_v1', 'atlas_ayet_v1', 'kissa_atlas_v1', 'kutuphane_kaynaklar', 'tefsir_kaynaklar', 'alim_tefsir_kaynaklari2', 'ozel_ceviri_kaynaklari', 'ozel_arapca_kaynaklari',
    'secili_meal_yazari', 'tt_ayar_v1', 'tt_meal_yazari', 'tk_mod', 'tk_gorunum', 'tk_sira', 'tk_acik', 'tk_klasor', 'oi_sure', 'ka_son_klasor',
    'kut_fs', 'kv_sira', 'kv_oku_sec', 'kb_yz_kaynak', 'okumaMod', 'fontBoyut', 'arFontBoyut', 'yaziBoyut', 'tema', 'notlarYaziBoyut', 'notOkumaFs', 'notOkumaFont', 'notOkumaArFs', 'notBgRenk'
  ];
  const ONEK = ['kumeOzel_', 'an_', 'ia_', 'sn_'];
  const KATEGORI = [
    ['Not Defteri', ['nd_v1']], ['Kartlar ve okuma ayarı', ['oa_kartlar_v1', 'oa_v1']], ['Kütüphane düzeni', ['kut_kat_v1', 'kut_katad_v1', 'kut_katek_v1', 'kut_fav_v1', 'kut_yazar_v1', 'kk_yazar_v1']], ['Kitap notları ve vurgular', ['kut_notlar_v1', 'vurgular_v1', 'ayet_kelime_v1', 'konu_fihrist_v1', 'sure_kimlik_v1', 'atlas_ayet_v1', 'kissa_atlas_v1']], ['Küme ve klasörler', ['kume_merkezi_v1', 'kumeler', 'kumeOzel_', 'bolum_hedefleri', 'okunanlar']],
    ['Kayıtlı âyetler', ['favori_ayetler', 'ka_son_klasor']], ['Okuma izi', ['oi_v1', 'oi_sure']], ['Kavramlar', ['kavramlar_v1']], ['Âyet ve sûre notları', ['an_', 'ia_', 'sn_']],
  ];
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const toast = (m, g) => { try { window.DefterUI.toast(m, g); } catch (e) { alert(m); } };
  const izinli = (k) => !SIFIR.test(k) && (AD.indexOf(k) >= 0 || ONEK.some((p) => k.indexOf(p) === 0));
  const tumAnahtarlar = () => { const o = []; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (izinli(k)) o.push(k); } } catch (e) {} return o; };

  function topla() {
    const veri = {};
    tumAnahtarlar().forEach((k) => { try { veri[k] = localStorage.getItem(k); } catch (e) {} });
    return { uygulama: 'tefsir-defteri', surum: 1, tarih: new Date().toISOString(), veri };
  }
  function ozet(paket) {
    const k = Object.keys(paket.veri || {}); const sayi = (a) => k.filter((x) => a.some((p) => x === p || (p.endsWith('_') && x.indexOf(p) === 0))).length;
    const satirlar = [];
    KATEGORI.forEach(([ad, a]) => {
      const n = sayi(a); if (!n) return;
      let ek = '';
      try {
        if (a[0] === 'nd_v1') { const v = JSON.parse(paket.veri.nd_v1); ek = Object.values(v.notlar || {}).filter((x) => !x.sil).length + ' not'; }
        else if (a[0] === 'oi_v1') { const v = JSON.parse(paket.veri.oi_v1); ek = Object.values(v.a || {}).filter((x) => !x.sil).length + ' okunan âyet'; }
        else if (a[0] === 'kume_merkezi_v1') { const v = JSON.parse(paket.veri.kume_merkezi_v1); ek = ((v.konular || []).filter((x) => !x.sil).length) + ' klasör'; }
      } catch (e) {}
      satirlar.push([ad, ek || (n + ' kayıt')]);
    });
    const dig = k.length - satirlar.length; return { satirlar, toplam: k.length };
  }
  function guvenlikKopyasi() { try { localStorage.setItem('yedek_oncesi', JSON.stringify(topla())); return true; } catch (e) { return false; } }

  function disaAktar() {
    const paket = topla(); const json = JSON.stringify(paket);
    const ad = 'tefsir-defteri-yedek-' + new Date().toISOString().slice(0, 10) + '.json';
    const blob = new Blob([json], { type: 'application/json' });
    try {
      const f = new File([blob], ad, { type: 'application/json' });
      if (navigator.canShare && navigator.canShare({ files: [f] }) && /Android|iPhone|iPad/i.test(navigator.userAgent)) {
        navigator.share({ files: [f], title: 'Tefsir Defteri yedeği' }).then(() => toast('Yedek paylaşıldı')).catch(() => indir(blob, ad));
        return;
      }
    } catch (e) {}
    indir(blob, ad);
  }
  function indir(blob, ad) {
    const a = el('a'); a.href = URL.createObjectURL(blob); a.download = ad; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); toast('Yedek dosyası indirildi: ' + ad);
  }

  function uygula(paket, mod) {
    guvenlikKopyasi();
    let n = 0;
    Object.keys(paket.veri).forEach((k) => {
      if (!izinli(k)) return;
      const v = paket.veri[k];
      try {
        if (mod === 'birlestir') {
          if (k === 'nd_v1' && window.NotDefteri) { window.NotDefteri.yukle(JSON.parse(v), 'birlestir'); n++; return; }
          if (k === 'oi_v1' && window.OkumaIzi) { window.OkumaIzi.yukle(JSON.parse(v), 'birlestir'); n++; return; }
          if (localStorage.getItem(k) !== null) return; // bilinmeyen yapıları bozmamak için yalnız eksikleri ekle
        }
        if (k === 'nd_v1' && window.NotDefteri) { window.NotDefteri.yukle(JSON.parse(v), 'degistir'); n++; return; }
        if (k === 'oi_v1' && window.OkumaIzi) { window.OkumaIzi.yukle(JSON.parse(v), 'degistir'); n++; return; }
        localStorage.setItem(k, v); n++;
      } catch (e) { console.warn('Geri yükleme atlandı:', k, e); }
    });
    return n;
  }

  function ac() {
    const P = window.DefterUI.pencere('💾 Yedek ve geri yükleme'); const k = P.k;
    const bilgi = el('div', 'nd-bos'); bilgi.style.textAlign = 'left'; bilgi.style.padding = '0 2px 8px';
    bilgi.textContent = 'Notlar, kümeler, klasörler, kayıtlı âyetler, okuma izi ve ayarlar tek dosyaya yazılır. Gemini anahtarı ve GitHub belirteci yedeğe girmez. Kitap dosyaları yedeğe dahil değildir.';
    k.appendChild(bilgi);
    const o = ozet(topla());
    const kutu = el('div'); o.satirlar.forEach(([a, b]) => { const s = el('div', 'oi-sat'); s.appendChild(el('div', 'g', a)); s.appendChild(el('span', 'nd-et', b)); kutu.appendChild(s); });
    if (!o.satirlar.length) kutu.appendChild(el('div', 'nd-bos', 'Yedeklenecek veri bulunamadı.'));
    k.appendChild(kutu);
    const sat = el('div', 'nd-arac'); sat.style.marginTop = '14px';
    const dis = el('button', 'df-btn ana', '⬇ Yedeği indir'); dis.onclick = disaAktar; sat.appendChild(dis);
    const ic = el('button', 'df-btn', '⬆ Yedekten geri yükle'); const inp = el('input'); inp.type = 'file'; inp.accept = '.json,application/json'; inp.style.display = 'none';
    ic.onclick = () => inp.click(); inp.onchange = () => { const f = inp.files && inp.files[0]; inp.value = ''; if (f) f.text().then((t) => onizle(t, P)).catch(() => toast('Dosya okunamadı')); };
    sat.appendChild(ic); sat.appendChild(inp);
    k.appendChild(sat);
    if (localStorage.getItem('yedek_oncesi')) {
      const g = el('button', 'df-btn', '↩ Son geri yüklemeyi geri al'); g.style.marginTop = '10px';
      g.onclick = () => { try { const p = JSON.parse(localStorage.getItem('yedek_oncesi')); if (!confirm('Son geri yükleme geri alınsın mı? Şu anki durum, geri yüklemeden önceki hâle döner.')) return; const n = uygula(p, 'degistir'); localStorage.removeItem('yedek_oncesi'); toast(n + ' kayıt eski hâline döndü; sayfa yenileniyor…'); setTimeout(() => location.reload(), 1200); } catch (e) { toast('Geri alınamadı'); } };
      k.appendChild(g);
    }
  }
  function onizle(metin, P) {
    let paket; try { paket = JSON.parse(metin); } catch (e) { toast('Bu bir yedek dosyası değil'); return; }
    if (!paket || paket.uygulama !== 'tefsir-defteri' || !paket.veri) { toast('Bu dosya Tefsir Defteri yedeği değil'); return; }
    const Q = window.DefterUI.pencere('Yedek özeti'); const k = Q.k; const o = ozet(paket);
    k.appendChild(el('div', 'nd-bos', 'Yedek tarihi: ' + new Date(paket.tarih).toLocaleString('tr-TR'))).style.padding = '0 0 8px';
    o.satirlar.forEach(([a, b]) => { const s = el('div', 'oi-sat'); s.appendChild(el('div', 'g', a)); s.appendChild(el('span', 'nd-et', b)); k.appendChild(s); });
    const yaz = (t) => { const d = el('div', 'nd-bos'); d.style.textAlign = 'left'; d.textContent = t; return d; };
    k.appendChild(yaz('Birleştir: mevcut verinizi korur; yedekteki notlar ve okuma izi eklenir, çakışmada en yeni değişiklik kazanır. Diğer kayıtlardan yalnız sizde olmayanlar eklenir.'));
    k.appendChild(yaz('Üzerine yaz: yedekteki kayıtlar mevcut olanların yerine geçer. (Önce güvenlik kopyası alınır.)'));
    const sat = el('div', 'nd-arac');
    const b1 = el('button', 'df-btn ana', 'Birleştir'); b1.onclick = () => bitir('birlestir');
    const b2 = el('button', 'df-btn kirmizi', 'Üzerine yaz'); b2.onclick = () => { if (confirm('Mevcut kayıtların üzerine yazılsın mı?')) bitir('degistir'); };
    sat.appendChild(b1); sat.appendChild(b2); k.appendChild(sat);
    function bitir(mod) { const n = uygula(paket, mod); Q.kapat(); P.kapat(); toast(n + ' kayıt geri yüklendi; sayfa yenileniyor…'); setTimeout(() => location.reload(), 1300); }
  }

  const css = document.createElement('style');
  css.textContent = '';
  window.Yedek = { ac, disaAktar, topla, uygula, ozet, izinli };
})();
