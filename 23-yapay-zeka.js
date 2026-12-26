/* 23-yapay-zeka.js — Tefsir ekranı yapay zekâ yardımcısı (Gemini).
 * • "Âyeti anlat / soru sor": butona basınca hemen cevaplamaz; sen soruyu yazarsın. İsteğe bağlı internet araması ve açık tefsirler bağlam olur.
 * • "Tefsirleri karşılaştır": YALNIZ ekrandaki açık tefsir metinlerine dayanır (internet yok); ortak/farklı noktaları, kaynak adıyla gösterir.
 * • Kaynağa sadakat kuralları sistem talimatındadır; internet kaynakları cevabın altında listelenir. Cevap tek dokunuşla Not Defteri'ne kaydedilir.
 * Anahtar: uygulamadaki mevcut 'gemini_api_key' (yalnız bu cihazda; yedeğe/GitHub'a yazılmaz). Model: gemini-2.5-flash. */
(function () {
  'use strict';
  const MODEL = 'gemini-2.5-flash';
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const sureAd = (n) => (typeof SURELER !== 'undefined' && SURELER[n - 1]) ? SURELER[n - 1].isim : 'Sûre ' + n;
  const kisalt = (t, n) => { t = String(t || ''); return t.length > n ? t.slice(0, n) + ' …(metin kısaltıldı)' : t; };
  const toast = (m, g) => { try { window.DefterUI.toast(m, g); } catch (e) { alert(m); } };

  const TEMEL = [
    'Sen Kur’ân tefsiri konusunda dikkatli, dürüst ve kaynağa sadık bir yardımcısın. Türkçe yaz; sade, anlaşılır ve düzenli yaz.',
    'KURALLAR:',
    '1) Bir görüşü yalnız gerçekten o kaynakta (sana verilen metinde ya da bulduğun web sayfasında) geçiyorsa o kaynağa atfet. Atıf yaparken kaynağın adını köşeli parantezle yaz, örn. [İbn Kesir].',
    '2) Kendi çıkarımını ve yorumunu kaynak görüşlerinden ayır; kendi yorumunu “Yorum:” ile başlat ve kısa tut.',
    '3) Emin olmadığın, verilen metinde ya da kaynaklarda bulunmayan bir şeyi uydurma; “bu kaynakta bulunamadı” veya “emin değilim” de.',
    '4) Âyet, hadis ya da alıntı metnini hafızadan uydurma; sana verilmişse onu kullan.',
    '5) Fıkhî hüküm/fetva verme; görüş ayrılığı varsa görüşleri ayrı ayrı, taraf tutmadan ver.',
    '6) Cevabı kısa başlıklar ve maddelerle düzenle; gereksiz uzatma.'
  ].join('\n');
  const KIYAS = TEMEL + '\nBU GÖREVDE: YALNIZ aşağıda verilen tefsir metinlerine dayan. Hiçbir ek bilgi, internet bilgisi ya da kendi bilgini ekleme. Çıktı başlıkları: “Ortak noktalar”, “Ayrışan noktalar”, “Her tefsirin öne çıkan vurgusu”, “Metinlerde bulunmayanlar”. Her cümlede hangi tefsire dayandığını [Ad] ile belirt. Bir tefsirde konuyla ilgili bir şey yoksa bunu açıkça yaz.';

  const anahtarVar = () => !!localStorage.getItem('gemini_api_key');
  async function cagir(sistem, mesajlar, web) {
    const key = localStorage.getItem('gemini_api_key');
    if (!key) throw new Error('ANAHTAR_YOK');
    const govde = { contents: mesajlar.map((m) => ({ role: m.rol === 'model' ? 'model' : 'user', parts: [{ text: m.metin }] })), systemInstruction: { parts: [{ text: sistem }] }, generationConfig: { temperature: 0.3 } };
    if (web) govde.tools = [{ google_search: {} }];
    let r;
    try { r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + MODEL + ':generateContent?key=' + encodeURIComponent(key), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(govde) }); }
    catch (e) { throw new Error('İnternet bağlantısı kurulamadı.'); }
    if (!r.ok) {
      let m = 'HTTP ' + r.status; try { const j = await r.json(); if (j.error && j.error.message) m = j.error.message; } catch (e) {}
      if (r.status === 400 && /API key/i.test(m)) m = 'API anahtarı geçersiz. Daha → Gemini API Anahtarı’ndan kontrol edin.';
      else if (r.status === 429) m = 'İstek kotası doldu. Biraz bekleyip yeniden deneyin.';
      else if (r.status === 503) m = 'Gemini şu an yoğun. Birazdan yeniden deneyin.';
      throw new Error(m);
    }
    const j = await r.json(); const c = j.candidates && j.candidates[0];
    if (!c) throw new Error((j.promptFeedback && j.promptFeedback.blockReason) ? 'İstek güvenlik nedeniyle engellendi (' + j.promptFeedback.blockReason + ').' : 'Boş cevap döndü.');
    const metin = ((c.content && c.content.parts) || []).map((p) => p.text || '').join('').trim();
    const kaynaklar = []; const gm = c.groundingMetadata;
    if (gm && gm.groundingChunks) gm.groundingChunks.forEach((g) => { if (g.web && g.web.uri && !kaynaklar.some((k) => k.url === g.web.uri)) kaynaklar.push({ ad: g.web.title || g.web.uri, url: g.web.uri }); });
    if (!metin) throw new Error('Cevap boş geldi' + (c.finishReason ? ' (' + c.finishReason + ')' : '') + '.');
    return { metin, kaynaklar, arama: !!(gm && (gm.webSearchQueries || []).length), sorgular: (gm && gm.webSearchQueries) || [] };
  }

  /* ── basit, güvenli biçimlendirme (innerHTML yok) ── */
  function yaziCiz(kap, metin) {
    kap.innerHTML = '';
    let liste = null;
    const satirEkle = (parent, t) => {
      String(t).split(/(\*\*[^*]+\*\*)/g).forEach((p) => { if (/^\*\*[^*]+\*\*$/.test(p)) parent.appendChild(el('b', null, p.slice(2, -2))); else if (p) parent.appendChild(document.createTextNode(p)); });
    };
    String(metin).split('\n').forEach((satir) => {
      const l = satir.replace(/\s+$/, '');
      if (!l.trim()) { liste = null; return; }
      let m;
      if ((m = /^#{1,4}\s+(.*)$/.exec(l))) { liste = null; const h = el('div', 'yz-h'); satirEkle(h, m[1]); kap.appendChild(h); }
      else if ((m = /^\s*[*\-•]\s+(.*)$/.exec(l)) || (m = /^\s*\d+[.)]\s+(.*)$/.exec(l))) { if (!liste) { liste = el('ul', 'yz-ul'); kap.appendChild(liste); } const li = el('li'); satirEkle(li, m[1]); liste.appendChild(li); }
      else { liste = null; const p = el('p'); satirEkle(p, l); kap.appendChild(p); }
    });
  }

  const css = document.createElement('style');
  css.textContent =
    '.yz-sek{display:flex;gap:6px;margin:0 0 10px}.yz-sek button{flex:1;padding:9px 6px;border-radius:12px;border:1px solid var(--border,#ddd);background:none;color:var(--ink);font:600 13.5px "Source Serif 4",serif;cursor:pointer}.yz-sek button.on{background:var(--ink,#25232b);color:var(--paper,#fff);border-color:transparent}' +
    '.yz-ayet{border-left:3px solid var(--gold,#9c7424);background:var(--tt-soft,rgba(156,116,36,.1));border-radius:0 12px 12px 0;padding:8px 12px;font-size:13.5px;line-height:1.5;margin-bottom:8px}.yz-sec{display:flex;flex-direction:column;gap:6px;margin:6px 0 10px}.yz-sec label{display:flex;gap:8px;align-items:center;font-size:14px}' +
    '.yz-soru{width:100%;box-sizing:border-box;min-height:84px;border:1px solid var(--border,#ddd);border-radius:14px;background:var(--paper,#fbf9f3);color:var(--ink);font:16px/1.6 "Source Serif 4",serif;padding:11px 12px;resize:vertical;outline:none}.yz-oner{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0}.yz-oner button{border:1px solid var(--border,#ddd);background:none;color:var(--ink);border-radius:999px;padding:6px 11px;font:600 12.5px "Source Serif 4",serif;cursor:pointer}' +
    '.yz-ben{align-self:flex-end;background:var(--ink,#25232b);color:var(--paper,#fff);border-radius:14px 14px 4px 14px;padding:9px 13px;margin:10px 0 6px;font-size:14.5px;line-height:1.5;max-width:92%;margin-left:auto;white-space:pre-wrap}.yz-o{border:1px solid var(--border,#ddd);background:var(--paper,#fbf9f3);border-radius:14px 14px 14px 4px;padding:11px 14px;margin:6px 0;font-size:15px;line-height:1.65}' +
    '.yz-o p{margin:0 0 .6em}.yz-h{font:700 15px "Playfair Display","Source Serif 4",serif;color:var(--gold,#9c7424);margin:.8em 0 .3em}.yz-ul{margin:.2em 0 .6em;padding-left:1.2em}.yz-ul li{margin:.2em 0}' +
    '.yz-kay{margin-top:8px;padding-top:8px;border-top:1px dashed var(--border,#ddd);font-size:12.5px;color:var(--muted,#777);line-height:1.6}.yz-kay a{color:var(--gold,#9c7424);display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.yz-not{font-size:11.5px;color:var(--muted,#777);margin:6px 0}.yz-bekle{color:var(--muted,#777);font-size:14px;padding:10px 2px}';
  document.head.appendChild(css);

  function ac(s, a, modBas) {
    const d0 = (window.TefsirKarsilastir && window.TefsirKarsilastir.durum) ? window.TefsirKarsilastir.durum() : {};
    s = s || d0.sNo; a = a || d0.aNo;
    if (!s) { toast('Önce bir âyet açın'); return; }
    const P = window.DefterUI.pencere('🤖 Yapay zekâ · ' + sureAd(s) + ' ' + s + ':' + a); const k = P.k;
    let mod = modBas || 'sor', gecmis = [], mesgul = false;
    let ayetMetni = null;
    const ayKutu = el('div', 'yz-ayet', 'Âyet yükleniyor…'); k.appendChild(ayKutu);
    if (typeof _ayetEmbedGetir === 'function') _ayetEmbedGetir(s, a).then((r) => { ayetMetni = { ar: r.ar || '', meal: String(r.meal || '').replace(/\[\d+\]/g, '') }; ayKutu.textContent = (ayetMetni.meal || '').slice(0, 220) + ((ayetMetni.meal || '').length > 220 ? '…' : ''); ayKutu.style.display = ayetMetni.meal ? '' : 'none'; }).catch(() => { ayKutu.style.display = 'none'; });
    else ayKutu.style.display = 'none';
    const sek = el('div', 'yz-sek'); k.appendChild(sek);
    const alan = el('div'); k.appendChild(alan);
    const sohbet = el('div'); k.appendChild(sohbet);
    const metinler = () => { try { return window.TefsirKarsilastir.metinler(); } catch (e) { return []; } };
    const secili = {}; metinler().forEach((m) => { secili[m.alim] = true; });
    let web = true, ayetDahil = true;
    const onerSor = ['Bu âyetin ana mesajı nedir?', 'Âyetin iniş sebebi var mı, varsa nedir?', 'Bu âyetle ilişkili diğer âyetler hangileridir?', 'Âyette geçen kavramları açıkla.', 'Yorumcular arasında farklı anlayışlar var mı?'];
    function ciz() {
      sek.innerHTML = ''; alan.innerHTML = '';
      [['sor', '💬 Soru sor'], ['kiyas', '⚖ Tefsirleri karşılaştır']].forEach(([id, ad]) => { const b = el('button', mod === id ? 'on' : '', ad); b.onclick = () => { mod = id; gecmis = []; sohbet.innerHTML = ''; ciz(); }; sek.appendChild(b); });
      const ms = metinler();
      const sec = el('div', 'yz-sec');
      if (mod === 'sor') {
        const l1 = el('label'); const c1 = el('input'); c1.type = 'checkbox'; c1.checked = ayetDahil; c1.onchange = () => { ayetDahil = c1.checked; }; l1.appendChild(c1); l1.appendChild(document.createTextNode('Âyeti (Arapça + meâl) bağlama ekle')); sec.appendChild(l1);
        const l2 = el('label'); const c2 = el('input'); c2.type = 'checkbox'; c2.checked = web; c2.onchange = () => { web = c2.checked; }; l2.appendChild(c2); l2.appendChild(document.createTextNode('İnternette ara (kaynaklar altta listelenir)')); sec.appendChild(l2);
      }
      if (ms.length) {
        sec.appendChild(el('div', 'yz-not', mod === 'kiyas' ? 'Karşılaştırılacak tefsirler (ekranda açık olanlar):' : 'Bağlama eklenecek tefsirler (isteğe bağlı):'));
        ms.forEach((m) => { const l = el('label'); const c = el('input'); c.type = 'checkbox'; c.checked = mod === 'kiyas' ? secili[m.alim] !== false : !!secili[m.alim] && mod === 'sor' && secili[m.alim] === 'sor'; if (mod === 'sor') c.checked = secili['_sor_' + m.alim] === true; else c.checked = secili[m.alim] !== false; c.onchange = () => { if (mod === 'sor') secili['_sor_' + m.alim] = c.checked; else secili[m.alim] = c.checked; }; l.appendChild(c); l.appendChild(document.createTextNode(m.ad)); sec.appendChild(l); });
      } else sec.appendChild(el('div', 'yz-not', 'Bu âyette açık tefsir metni yok. 👥 Âlimler’den tefsir açabilirsiniz.'));
      alan.appendChild(sec);
      const ta = el('textarea', 'yz-soru'); ta.placeholder = mod === 'kiyas' ? 'İsteğe bağlı odak: ör. “özellikle iniş sebebi ve hükümler üzerinden karşılaştır”. Boş bırakırsanız genel karşılaştırma yapılır.' : 'Sorunuzu yazın…'; alan.appendChild(ta);
      if (mod === 'sor') { const o = el('div', 'yz-oner'); onerSor.forEach((q) => { const b = el('button', null, q); b.onclick = () => { ta.value = q; ta.focus(); }; o.appendChild(b); }); alan.appendChild(o); }
      const sat = el('div', 'nd-arac'); const gonder = el('button', 'df-btn ana', mod === 'kiyas' ? '⚖ Karşılaştır' : '➤ Sor'); sat.appendChild(gonder);
      if (!anahtarVar()) { const g = el('button', 'df-btn', '🔑 Gemini anahtarı gir'); g.onclick = () => { if (typeof geminiAyarlariAc === 'function') geminiAyarlariAc(); else { const v = prompt('Gemini API anahtarı:'); if (v) localStorage.setItem('gemini_api_key', v.trim()); } }; sat.appendChild(g); }
      alan.appendChild(sat);
      gonder.onclick = () => gonderSoru(ta, gonder);
      ta.addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) gonderSoru(ta, gonder); });
    }
    function baglam() {
      const par = []; par.push('ÂYET: ' + sureAd(s) + ' sûresi, ' + s + ':' + a);
      if (mod === 'sor' && ayetDahil && ayetMetni) { if (ayetMetni.ar) par.push('Arapça: ' + ayetMetni.ar); if (ayetMetni.meal) par.push('Meâl: ' + ayetMetni.meal); }
      const ms = metinler().filter((m) => mod === 'kiyas' ? secili[m.alim] !== false : secili['_sor_' + m.alim] === true);
      if (ms.length) {
        par.push('\nTEFSİR METİNLERİ (bu âyetin ilgili bölümleri):');
        let toplam = 0;
        ms.forEach((m) => { const t = kisalt((m.meal ? m.meal + '\n' : '') + (m.tefsir || ''), 7000); toplam += t.length; if (toplam <= 48000) par.push('[' + m.ad + ']\n' + t + '\n'); });
      }
      return { metin: par.join('\n'), n: ms.length };
    }
    async function gonderSoru(ta, btn) {
      if (mesgul) return;
      const soru = ta.value.trim();
      if (mod === 'sor' && !soru) { toast('Önce sorunuzu yazın'); return; }
      const b = baglam();
      if (mod === 'kiyas' && b.n < 2) { toast('Karşılaştırmak için en az 2 tefsir seçili ve metinli olmalı'); return; }
      mesgul = true; btn.disabled = true; btn.textContent = '⏳ Düşünüyor…';
      const ben = el('div', 'yz-ben', mod === 'kiyas' ? '⚖ Karşılaştır' + (soru ? ': ' + soru : '') : soru); sohbet.appendChild(ben);
      const bek = el('div', 'yz-bekle', mod === 'kiyas' ? 'Tefsirler karşılaştırılıyor…' : (web ? 'Kaynaklar ve internet taranıyor…' : 'Cevap hazırlanıyor…')); sohbet.appendChild(bek);
      try { bek.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (e) {}
      const kullanici = (gecmis.length ? '' : b.metin + '\n\n') + (mod === 'kiyas' ? 'GÖREV: Seçili tefsirleri karşılaştır.' + (soru ? ' Odak: ' + soru : '') : 'SORU: ' + soru);
      const mesajlar = gecmis.concat([{ rol: 'user', metin: kullanici }]);
      try {
        const c = await cagir(mod === 'kiyas' ? KIYAS : TEMEL, mesajlar, mod === 'sor' && web);
        bek.remove(); gecmis = mesajlar.concat([{ rol: 'model', metin: c.metin }]).slice(-8);
        const o = el('div', 'yz-o'); const g = el('div'); yaziCiz(g, c.metin); o.appendChild(g);
        if (c.kaynaklar.length) { const kk = el('div', 'yz-kay'); kk.appendChild(el('div', null, '🔗 İnternet kaynakları:')); c.kaynaklar.slice(0, 8).forEach((x) => { const aa = el('a', null, x.ad); aa.href = x.url; aa.target = '_blank'; aa.rel = 'noopener'; kk.appendChild(aa); }); o.appendChild(kk); }
        else if (mod === 'sor' && web) o.appendChild(el('div', 'yz-kay', 'Bu cevap için internet kaynağı bulunamadı ya da kullanılmadı; cevap modelin genel bilgisine ve verdiğiniz metinlere dayanır.'));
        o.appendChild(el('div', 'yz-not', '⚠ Yapay zekâ hata yapabilir; önemli bilgileri kaynağından doğrulayın.'));
        const sat = el('div', 'nd-arac');
        const kaydet = el('button', 'df-btn', '📔 Nota kaydet'); kaydet.onclick = () => { if (!window.NotDefteri) return; const kay = [{ ad: 'Gemini ' + (mod === 'kiyas' ? '(tefsir karşılaştırması)' : '(soru-cevap)'), metin: mod === 'kiyas' ? 'Yalnız ekranda açık tefsir metinlerine dayanır.' : 'Soru: ' + soru }].concat(c.kaynaklar.map((x) => ({ ad: x.ad, metin: '', url: x.url }))); window.NotDefteri.konuSor((konu) => { window.NotDefteri.yeni({ etiket: konu ? [konu] : [], tur: 'yz', baslik: (mod === 'kiyas' ? '⚖ ' : '❓ ') + (soru ? kisalt(soru, 50) : sureAd(s) + ' ' + s + ':' + a + ' tefsir karşılaştırması'), govde: c.metin, ayet: [{ sure: s, bas: a, bit: a }], kaynaklar: kay, renk: 'mor' }); kaydet.disabled = true; kaydet.textContent = '✓ Notlara kaydedildi'; toast('Not Defteri’ne kaydedildi'); }); };
        const kopya = el('button', 'df-btn', '📋 Kopyala'); kopya.onclick = () => { try { navigator.clipboard.writeText(c.metin); toast('Kopyalandı'); } catch (e) { toast('Kopyalanamadı'); } };
        sat.appendChild(kaydet); sat.appendChild(kopya); o.appendChild(sat); sohbet.appendChild(o);
        ta.value = ''; try { o.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (e) {}
      } catch (e) {
        bek.remove(); ben.remove();
        if (e.message === 'ANAHTAR_YOK') { toast('Önce Gemini API anahtarını girin'); }
        else { const h = el('div', 'yz-o'); h.style.borderColor = '#b84a42'; h.textContent = '⚠ ' + e.message; sohbet.appendChild(h); }
      }
      mesgul = false; btn.disabled = false; btn.textContent = mod === 'kiyas' ? '⚖ Karşılaştır' : '➤ Sor';
    }
    ciz();
    return P;
  }

  window.YapayZeka = { ac, cagir, TEMEL, KIYAS, anahtarVar };
})();
