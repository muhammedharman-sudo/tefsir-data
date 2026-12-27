// ════════════════════════════════════════
function iliskiliAyetleriGetir(sNo, aNo) {
  try { return JSON.parse(localStorage.getItem('ia_' + sNo + '_' + aNo) || '[]'); } catch(e) { return []; }
}

function iliskiliAyetleriKaydet(sNo, aNo, liste) {
  if (liste.length === 0) localStorage.removeItem('ia_' + sNo + '_' + aNo);
  else localStorage.setItem('ia_' + sNo + '_' + aNo, JSON.stringify(liste));
}

function _iliskiliBtnGuncelle(sNo, aNo) {
  const btn = document.getElementById('iliskili-btn-' + sNo + '-' + aNo);
  if (!btn) return;
  const sayisi = iliskiliAyetleriGetir(sNo, aNo).length;
  btn.textContent = sayisi > 0 ? '🔗 İlişkili (' + sayisi + ')' : '🔗 İlişkili Âyet';
  if (sayisi > 0) { btn.style.borderColor = 'var(--teal)'; btn.style.color = 'var(--teal)'; btn.style.borderStyle = 'solid'; }
  else { btn.style.borderColor = ''; btn.style.color = ''; btn.style.borderStyle = ''; }
}

function iliskiliAyetModalAc(sNo, aNo) {
  const sure = SURELER[sNo - 1];
  const modal = document.getElementById('iliskili-modal');
  document.getElementById('iliskili-modal-baslik').textContent = '🔗 ' + sure.isim + ' ' + sNo + ':' + aNo + ' — İlişkili Âyetler';
  _iliskiliModalRender(sNo, aNo);
  modal.classList.add('open');
  document.body.style.overflow = 'hidden';
}

function iliskiliModalKapat(e) {
  const modal = document.getElementById('iliskili-modal');
  if (e && e.target !== modal) return;
  modal.classList.remove('open');
  document.body.style.overflow = '';
}

function _iliskiliModalRender(sNo, aNo) {
  const body = document.getElementById('iliskili-modal-body');
  body.innerHTML = '';

  const liste = iliskiliAyetleriGetir(sNo, aNo);

  // Mevcut ilişkili ayetler
  if (liste.length > 0) {
    const baslik = document.createElement('div');
    baslik.style.cssText = 'font-size:11px;font-weight:700;color:var(--muted);letter-spacing:0.8px;text-transform:uppercase;margin-bottom:8px;';
    baslik.textContent = 'İlişkili Âyetler (' + liste.length + ')';
    body.appendChild(baslik);

    liste.forEach((item, idx) => {
      const ref = SURELER[item.sNo - 1];
      const kart = document.createElement('div');
      kart.style.cssText = 'display:flex;align-items:center;gap:10px;padding:12px 14px;background:var(--paper);border:1px solid var(--border);border-radius:10px;margin-bottom:8px;cursor:pointer;transition:background 0.1s;';

      const sol = document.createElement('div');
      sol.style.cssText = 'flex:1;';

      const refEl = document.createElement('div');
      refEl.style.cssText = 'font-size:11px;font-weight:700;color:var(--gold);margin-bottom:3px;';
      refEl.textContent = (ref ? ref.isim : item.sNo) + ' ' + item.sNo + ':' + item.aNo;

      const arEl = document.createElement('div');
      arEl.style.cssText = 'font-family:var(--ar-font);font-size:16px;color:var(--ink);direction:rtl;text-align:right;line-height:1.8;';
      const ck = item.sNo + ':' + item.aNo;
      arEl.textContent = onizlemeCache[ck] ? onizlemeCache[ck].ar.substring(0, 50) + '…' : '﴿ ' + item.sNo + ':' + item.aNo + ' ﴾';

      sol.appendChild(refEl);
      sol.appendChild(arEl);

      const silBtn = document.createElement('button');
      silBtn.style.cssText = 'padding:5px 10px;background:none;border:1px solid #f0c0b8;border-radius:7px;color:var(--rust);font-size:11px;font-weight:700;cursor:pointer;flex-shrink:0;';
      silBtn.textContent = 'Sil';
      silBtn.onclick = (e) => {
        e.stopPropagation();
        if (!confirm(refEl.textContent + ' silinsin mi?')) return;
        const arr = iliskiliAyetleriGetir(sNo, aNo);
        arr.splice(idx, 1);
        iliskiliAyetleriKaydet(sNo, aNo, arr);
        _iliskiliBtnGuncelle(sNo, aNo);
        _iliskiliModalRender(sNo, aNo);
      };

      kart.appendChild(sol);
      kart.appendChild(silBtn);

      kart.onclick = (e) => {
        if (e.target === silBtn || silBtn.contains(e.target)) return;
        iliskiliModalKapat({ target: null });
        document.body.style.overflow = '';
        setTimeout(() => ayetDetayAc(item.sNo, item.aNo), 150);
      };

      kart.addEventListener('mouseenter', () => kart.style.background = 'var(--paper2)');
      kart.addEventListener('mouseleave', () => kart.style.background = 'var(--paper)');

      body.appendChild(kart);
    });
  } else {
    const bos = document.createElement('div');
    bos.style.cssText = 'text-align:center;padding:16px;color:var(--muted);font-size:13px;';
    bos.textContent = 'Henüz ilişkili âyet eklenmedi.';
    body.appendChild(bos);
  }

  // Yeni ilişkili ayet ekleme formu
  const sep = document.createElement('div');
  sep.style.cssText = 'border-top:1px solid var(--border);padding-top:14px;margin-top:12px;';

  const formBaslik = document.createElement('div');
  formBaslik.style.cssText = 'font-size:11px;font-weight:700;color:var(--muted);letter-spacing:0.8px;text-transform:uppercase;margin-bottom:10px;';
  formBaslik.textContent = '+ İlişkili Âyet Ekle';
  sep.appendChild(formBaslik);

  const row = document.createElement('div');
  row.style.cssText = 'display:flex;gap:8px;margin-bottom:10px;';

  const sureSelect = document.createElement('select');
  sureSelect.style.cssText = 'flex:1.5;padding:8px 10px;border:1px solid var(--border);border-radius:8px;background:var(--paper2);font-family:"Source Serif 4",serif;font-size:13px;color:var(--text);outline:none;';
  SURELER.forEach((s, i) => {
    const opt = document.createElement('option');
    opt.value = i + 1;
    opt.textContent = (i + 1) + '. ' + s.isim;
    sureSelect.appendChild(opt);
  });
  sureSelect.value = sNo; // Varsayılan olarak mevcut sure

  const ayetInp = document.createElement('input');
  ayetInp.type = 'number';
  ayetInp.min = '1';
  ayetInp.placeholder = 'Âyet No';
  ayetInp.style.cssText = 'flex:0.8;padding:8px 10px;border:1px solid var(--border);border-radius:8px;background:var(--paper2);font-family:"Source Serif 4",serif;font-size:13px;color:var(--text);outline:none;';

  row.appendChild(sureSelect);
  row.appendChild(ayetInp);
  sep.appendChild(row);

  const ekleBtn = document.createElement('button');
  ekleBtn.style.cssText = 'width:100%;padding:10px;background:var(--ink);border:none;border-radius:8px;color:var(--gold2);font-family:"Source Serif 4",serif;font-size:13px;font-weight:600;cursor:pointer;';
  ekleBtn.textContent = '🔗 Âyeti Ekle';
  ekleBtn.onclick = () => {
    const yeniSNo = parseInt(sureSelect.value);
    const yeniANo = parseInt(ayetInp.value);
    if (!yeniSNo || !yeniANo || yeniANo < 1) { ayetInp.style.borderColor = 'var(--rust)'; return; }
    const maxAyet = SURELER[yeniSNo - 1] ? SURELER[yeniSNo - 1].ayet : 9999;
    if (yeniANo > maxAyet) { ayetInp.style.borderColor = 'var(--rust)'; return; }
    ayetInp.style.borderColor = '';

    const arr = iliskiliAyetleriGetir(sNo, aNo);
    // Aynı ayet zaten ekliyse ekleme
    if (arr.some(x => x.sNo === yeniSNo && x.aNo === yeniANo)) {
      alert('Bu âyet zaten ekli.');
      return;
    }
    arr.push({ sNo: yeniSNo, aNo: yeniANo });
    iliskiliAyetleriKaydet(sNo, aNo, arr);
    _iliskiliBtnGuncelle(sNo, aNo);
    ayetInp.value = '';
    _iliskiliModalRender(sNo, aNo);
  };
  sep.appendChild(ekleBtn);
  body.appendChild(sep);
}

// ════════════════════════════════════════
//  DURUM
// ════════════════════════════════════════
let aktifCuz = 0;
let aramaStr = '';
let aktifTipFiltre = '';
let aktifTasnif = ''; // 1c-sure-tasnif-data.js: başlangıç tasnifi kodu
const onizlemeCache = {};

// ════════════════════════════════════════
//  YARDIMCILAR
// ════════════════════════════════════════
function notKey(s,a,tip){ return `${tip}_${s}_${a}`; }
function notVarMi(s,a){
  return !!(localStorage.getItem(notKey(s,a,'t')) || localStorage.getItem(notKey(s,a,'d')) || (ayetNotlariniGetir(s,a).length > 0));
}
function sureNotVarMi(sNo){
  const sure = SURELER[sNo-1];
  if(!sure) return false;
  for(let i=1; i<=sure.ayet; i++) if(notVarMi(sNo,i)) return true;
  return sureNotlariniGetir(sNo).length > 0;
}
function statGuncelle(){
  let n=0, k=0;
  // localStorage anahtarlarını Object.keys ile al (for...in bazı ortamlarda eksik sayar)
  const keys = [];
  try {
    for(let i=0; i<localStorage.length; i++){
      const k2 = localStorage.key(i);
      if(k2) keys.push(k2);
    }
  } catch(e) {}
  keys.forEach(key => {
    if(key.startsWith('t_')) n++;
    if(key.startsWith('d_')) n++;
    if(key.startsWith('sn_')){ try{ n+=(JSON.parse(localStorage.getItem(key))||[]).length; }catch(e){} }
    if(key.startsWith('an_')){ try{ n+=(JSON.parse(localStorage.getItem(key))||[]).length; }catch(e){} }
    if(key==='kumeler'){
      try{ k=(JSON.parse(localStorage.getItem('kumeler'))||[]).length; }catch(e){}
    }
  });
  const en = document.getElementById('stat-not');
  const ek = document.getElementById('stat-kume');
  if(en) en.textContent = n;
  if(ek) ek.textContent = k;
}

// ════════════════════════════════════════
//  TAB YÖNETİMİ
// ════════════════════════════════════════
let _aktifTab = 'kuran';
function tabGec(ad, gecmiseEkle){
  const eskiTab = _aktifTab;
  _aktifTab = ad;
  document.querySelectorAll('.screen').forEach(s=>s.classList.remove('active'));
  document.querySelectorAll('.tbar-btn').forEach(b=>b.classList.remove('active'));
  document.getElementById('screen-'+ad).classList.add('active');
  const tbtn = document.getElementById('tbtn-'+ad);
  if(tbtn) tbtn.classList.add('active');
  window.scrollTo(0,0);
  if(ad === 'notlar') notlarEkraniRender();
  if(ad === 'okunanlar') okunanlarRender();
  if(ad === 'yedek') yedekEkraniRender();
  if(ad === 'kokler') koklerEkraniYukle();
  if(ad === 'isi') isiHaritasiRender();
  if(ad === 'pdfkutuphane') pdfKutuphaneRender();
  if(ad === 'konuagi') konuAgiRender();
  if(ad === 'temalar') temalarEkraniRender();
  if(ad === 'bolumokuma') bolumOkumaRender();
  if(ad === 'kronoloji') kronolojikOkumaRender();
  if(ad === 'tefsirler') tefsirlerEkraniRender();
  // Geçmişe ekle (false geçilirse ekleme — geri tuşundan çağrılınca)
  if (gecmiseEkle !== false && eskiTab !== ad) {
    _navPush('tab', eskiTab);
  }
}

// ════════════════════════════════════════
//  CÜZ + ARAMA
// ════════════════════════════════════════
function cuzBarOlustur(){
  const sel = document.getElementById('cuz-select');
  for(let c=1; c<=30; c++){
    const opt = document.createElement('option');
    opt.value = c;
    opt.textContent = c + '. Cüz';
    sel.appendChild(opt);
  }
}
function cuzSecDropdown(sel){
  aktifCuz = parseInt(sel.value);
  sureListesiRender();
}
function tipSecDropdown(sel){
  if (String(sel.value).indexOf('t:') === 0) { aktifTasnif = sel.value.slice(2); aktifTipFiltre = ''; }
  else { aktifTasnif = ''; aktifTipFiltre = sel.value; }
  sureListesiRender();
}
function aramaYap(val){
  aramaStr = val.trim().toLowerCase();
  _aramaAyetHedefKontrol(aramaStr);
  sureListesiRender();
}

let _aramaAyetHedef = null;

function _normalizeTR(s) {
  return s.toLowerCase().replace(/î/g,'i').replace(/â/g,'a').replace(/û/g,'u')
    .replace(/ı/g,'i').replace(/ö/g,'o').replace(/ü/g,'u')
    .replace(/ş/g,'s').replace(/ğ/g,'g').replace(/ç/g,'c');
}

function _aramaAyetHedefKontrol(q) {
  _aramaAyetHedef = null;
  const m = q.match(/^(.+?)\s+(\d+)$/);
  if (!m) return;
  const sureAdi = m[1].trim();
  const aNo = parseInt(m[2]);
  const idx = SURELER.findIndex(s =>
    _normalizeTR(s.isim).includes(_normalizeTR(sureAdi)) ||
    s.isim.toLowerCase().includes(sureAdi)
  );
  if (idx >= 0) {
    const sNo = idx + 1;
    if (aNo >= 1 && aNo <= SURELER[idx].ayet) _aramaAyetHedef = { sNo, aNo };
  }
}

// ════════════════════════════════════════
//  SURE LİSTESİ
// ════════════════════════════════════════
let aktifSiralama = 'mushaf'; // 'mushaf' | 'inis' | 'yil' | 'alfa'

// Nüzul yılına göre sûre grupları (Mekkî 1-13. yıl, Medenî 14-23. yıl).
// Değerler: yıl -> [sûre_no, ...] sırasıyla o yılda inen sûreler.
// Not: mevcut `inis` alanından (SURELER içinde) farklı bir nüzul-sırası geleneğini esas alır.
const NUZUL_YIL_GRUPLARI = {1:[96,68,73,74,1,111,81,87,92,89,93,94,103,100,108,102,107,109,105,113,114,112,53,80,97,91],2:[85,95,106,101,75,104,77,50,90,86,54,38,7],3:[72,36,25,35,19,20,56,26],4:[27,28,17,10,11,12,15],5:[6,37,31,34],6:[39,40,41,42],7:[43,44,45,46,51],8:[88,18,16,71],9:[14,21,23],10:[32,52,67],11:[69,70,78,79],12:[82,84,30],13:[29,83],14:[2,8,3,33,62],15:[60,99,57],16:[47,13],17:[55,76],18:[65,98],19:[59,4,24],20:[22,63,58],21:[49,66,48],22:[64,61,5],23:[9,110]};
// Sûre no -> yıl bilgisini hızlı okumak için ters tablo
const NUZUL_YIL_TERS = {};
Object.keys(NUZUL_YIL_GRUPLARI).forEach(yil => {
  NUZUL_YIL_GRUPLARI[yil].forEach(sNo => { NUZUL_YIL_TERS[sNo] = parseInt(yil); });
});
function nuzulYiliBasligi(yil) {
  return (yil <= 13 ? 'Mekkî' : 'Medenî') + ' — H-' + yil + '. Yıl';
}


function siralamaDdToggle() {
  document.getElementById('siralama-dropdown-menu').classList.toggle('open');
}
function siralamaDdSec(tip, label) {
  aktifSiralama = tip;
  document.getElementById('siralama-aktif-label').textContent = label;
  document.getElementById('siralama-dropdown-menu').classList.remove('open');
  if (tip === 'inis' || tip === 'alfa' || tip === 'yil') {
    aktifCuz = 0;
    const sel = document.getElementById('cuz-select');
    if (sel) sel.value = 0;
  }
  sureListesiRender();
}
// Dışarı tıklayınca kapat
document.addEventListener('click', function(e) {
  const wrap = document.querySelector('.siralama-dropdown-wrap');
  if (wrap && !wrap.contains(e.target)) {
    const menu = document.getElementById('siralama-dropdown-menu');
    if (menu) menu.classList.remove('open');
  }
});

function siralamaSec(tip, btn) {
  aktifSiralama = tip;
  document.querySelectorAll('.siralama-btn').forEach(b => b.classList.remove('aktif'));
  btn.classList.add('aktif');
  // İniş sırası / Nüzul yılı seçilince cüz filtresi devre dışı
  if (tip === 'inis' || tip === 'yil') {
    aktifCuz = 0;
    const sel = document.getElementById('cuz-select');
    if (sel) sel.value = 0;
  }
  sureListesiRender();
}

function sureListesiRender(){
  const list = document.getElementById('sure-list');
  list.innerHTML = '';

  let kaynakListe = SURELER.map((s, i) => ({...s, mushafNo: i+1}));

  // Sıralama
  if (aktifSiralama === 'inis') {
    kaynakListe = kaynakListe.slice().sort((a,b) => (a.inis||999) - (b.inis||999));
  } else if (aktifSiralama === 'yil') {
    kaynakListe = kaynakListe.slice().sort((a,b) => {
      const ya = NUZUL_YIL_TERS[a.mushafNo] || 999, yb = NUZUL_YIL_TERS[b.mushafNo] || 999;
      if (ya !== yb) return ya - yb;
      // Aynı yıl içinde NUZUL_YIL_GRUPLARI dizisindeki sırayı koru
      const dizi = NUZUL_YIL_GRUPLARI[ya] || [];
      return dizi.indexOf(a.mushafNo) - dizi.indexOf(b.mushafNo);
    });
  } else if (aktifSiralama === 'alfa') {
    kaynakListe = kaynakListe.slice().sort((a,b) => a.isim.localeCompare(b.isim, 'tr'));
  }

  const tasnifK = aktifTasnif && typeof SURE_TASNIF !== 'undefined' ? SURE_TASNIF.find((t) => t.kod === aktifTasnif) : null;
  let filtreli = kaynakListe.filter((s)=>{
    const sNo = s.mushafNo;
    const cuzOk = aktifCuz===0 || s.cuz===aktifCuz;
    const tipOk = (!aktifTipFiltre || s.tip===aktifTipFiltre) && (!tasnifK || tasnifK.set.has(sNo));
    if (_aramaAyetHedef) return cuzOk && tipOk && sNo === _aramaAyetHedef.sNo;
    const araOk = !aramaStr ||
      s.isim.toLowerCase().includes(aramaStr) ||
      s.ar.includes(aramaStr) ||
      String(sNo).includes(aramaStr);
    return cuzOk && tipOk && araOk;
  });

  // Başlangıç tasnifi seçiliyse: bilgi kutusu, mushaf sırasında alt gruplar
  let altGrupNo = null;
  if (tasnifK) {
    const kutu = document.createElement('div');
    kutu.style.cssText = 'margin:0 0 10px;padding:10px 12px;border-left:3px solid var(--gold);background:rgba(184,144,47,.09);border-radius:0 10px 10px 0;font-family:"Source Serif 4",serif;';
    kutu.innerHTML = '<div style="font-weight:700;font-size:14px;color:var(--ink)"></div><div style="font-size:12.5px;line-height:1.5;opacity:.8;margin-top:3px"></div>';
    kutu.children[0].textContent = tasnifK.ikon + ' ' + tasnifK.ad + ' sûreler · ' + tasnifK.hepsi.length;
    kutu.children[1].textContent = tasnifK.ozet + (tasnifK.not ? ' Not: ' + tasnifK.not : '');
    list.appendChild(kutu);
    if (aktifSiralama === 'mushaf' && tasnifK.alt.length > 1) {
      const gi = (n) => tasnifK.alt.findIndex((a) => a.s.indexOf(n) >= 0);
      filtreli = filtreli.slice().sort((a, b) => (gi(a.mushafNo) - gi(b.mushafNo)) || (a.mushafNo - b.mushafNo));
      altGrupNo = gi;
    }
  }

  if(filtreli.length===0){
    list.innerHTML = '<div class="bos-durum"><div class="ic">🔍</div>Sonuç bulunamadı</div>';
    return;
  }

  // Alfabetik modda harf grubu, Nüzul Yılı modunda yıl grubu başlıkları
  let oncekiHarf = '';
  let oncekiYil = null;

  let oncekiAlt = -2;
  filtreli.forEach(s=>{
    const sNo = s.mushafNo || (SURELER.indexOf(s)+1);

    if (altGrupNo) {
      const g = altGrupNo(sNo);
      if (g !== oncekiAlt) {
        oncekiAlt = g;
        const ab = document.createElement('div');
        ab.style.cssText = 'padding:10px 4px 4px;font-family:"Playfair Display",serif;font-size:15px;font-weight:700;color:var(--gold2);border-bottom:1px solid var(--border);margin-bottom:6px;';
        ab.textContent = (tasnifK.alt[g] || {}).ad || '';
        if (ab.textContent) { if (/[\u0600-\u06FF]/.test(ab.textContent)) ab.style.direction = 'rtl'; list.appendChild(ab); }
      }
    }

    if (aktifSiralama === 'alfa') {
      const harf = s.isim.charAt(0).toLocaleUpperCase('tr');
      if (harf !== oncekiHarf) {
        oncekiHarf = harf;
        const harfBaslik = document.createElement('div');
        harfBaslik.style.cssText = 'padding:10px 4px 4px;font-family:"Playfair Display",serif;font-size:18px;font-weight:700;color:var(--gold2);border-bottom:1px solid var(--border);margin-bottom:6px;';
        harfBaslik.textContent = harf;
        list.appendChild(harfBaslik);
      }
    } else if (aktifSiralama === 'yil') {
      const yil = NUZUL_YIL_TERS[sNo] || null;
      if (yil !== oncekiYil) {
        oncekiYil = yil;
        const yilBaslik = document.createElement('div');
        yilBaslik.style.cssText = 'padding:10px 4px 4px;font-family:"Playfair Display",serif;font-size:15px;font-weight:700;color:var(--gold2);border-bottom:1px solid var(--border);margin-bottom:6px;';
        yilBaslik.textContent = yil ? nuzulYiliBasligi(yil) : 'Yıl bilgisi yok';
        list.appendChild(yilBaslik);
      }
    }

    const kart = document.createElement('div');
    kart.className = 'sure-kart';
    kart.id = 'sure-kart-'+sNo;

    const hdr = document.createElement('div');
    hdr.className = 'sure-kart-header';
    hdr.onclick = () => sureToggle(sNo, kart);

    const noDiv = document.createElement('div');
    noDiv.className = 'sure-no';
    noDiv.textContent = sNo;
    noDiv.title = 'Sure hakkinda bilgi';
    noDiv.style.cursor = 'pointer';
    noDiv.onclick = (e) => { e.stopPropagation(); sureBilgiModalAc(sNo); };

    const info = document.createElement('div');
    info.className = 'sure-info';

    const isimDiv = document.createElement('div');
    isimDiv.className = 'sure-isim';
    isimDiv.textContent = s.isim;
    
    

    const meta = document.createElement('div');
    meta.className = 'sure-meta';

    const tip = document.createElement('span');
    tip.className = 'tip-badge ' + (s.tip==='Mekkî'?'mekki':'medeni');
    tip.textContent = s.tip;

    const ayetSay = document.createElement('span');
    ayetSay.textContent = s.ayet + ' âyet';

    const cuzSay = document.createElement('span');
    cuzSay.textContent = s.cuz + '. Cüz';

    meta.appendChild(tip); meta.appendChild(ayetSay); meta.appendChild(cuzSay);
    info.appendChild(isimDiv); info.appendChild(meta);

    const arDiv = document.createElement('div');
    arDiv.className = 'sure-ar';
    arDiv.textContent = s.ar;

    const dot = document.createElement('div');
    dot.className = 'sure-not-dot' + (sureNotVarMi(sNo) ? ' var' : '');
    dot.id = 'sdot-'+sNo;

    const sureNotBtn = document.createElement('button');
    sureNotBtn.className = 'sure-not-acma-btn' + (sureNotlariniGetir(sNo).length>0 ? ' var' : '');
    sureNotBtn.title = 'Sûre hakkında not';
    sureNotBtn.innerHTML = '✏️';
    sureNotBtn.onclick = (e) => { e.stopPropagation(); sureNotModalAc(sNo); };

    const chev = document.createElement('span');
    chev.className = 'sure-chevron';
    chev.textContent = '▾';

    hdr.appendChild(noDiv); hdr.appendChild(info);
    hdr.appendChild(dot); hdr.appendChild(sureNotBtn); hdr.appendChild(chev);
    kart.appendChild(hdr);

    const ic = document.createElement('div');
    ic.className = 'sure-ic';
    ic.id = 'sure-ic-'+sNo;
    kart.appendChild(ic);

    list.appendChild(kart);
  });

  if (_aramaAyetHedef) {
    const { sNo, aNo } = _aramaAyetHedef;
    setTimeout(() => {
      const k = document.getElementById('sure-kart-' + sNo);
      if (k && !k.classList.contains('open')) {
        k.classList.add('open');
        const ic = document.getElementById('sure-ic-' + sNo);
        if (ic && ic.children.length === 0) sureIcDoldur(sNo, ic);
      }
      setTimeout(() => ayetDetayAc(sNo, aNo), 500);
    }, 200);
  }
}

function sureToggle(sNo, kart){
  const ic = document.getElementById('sure-ic-'+sNo);
  const acik = kart.classList.toggle('open');
  if(acik && ic.children.length===0) sureIcDoldur(sNo, ic);
}

// ════════════════════════════════════════
//  TEMATİK KLASÖR YAPISI
// ════════════════════════════════════════

// ════════════════════════════════════════
//  SÛRE ÖZETİ — quran.com v4
// ════════════════════════════════════════
const sureOzetiCache = {};

async function _sureOzetiYukle(sNo, ic) {
  if (sureOzetiCache[sNo] === null) return; // Veri yok
  if (sureOzetiCache[sNo]) {
    _sureOzetiRender(sureOzetiCache[sNo], ic, sNo);
    return;
  }
  try {
    const r = await fetch('https://api.quran.com/api/v4/chapters/' + sNo + '?language=tr');
    const d = await r.json();
    const chapter = d.chapter;
    if (!chapter) { sureOzetiCache[sNo] = null; return; }
    const veri = {
      name_meaning: chapter.translated_name?.name || '',
      revelation_place: chapter.revelation_place || '',
      verses_count: chapter.verses_count || 0,
      pages: chapter.pages || [],
    };
    sureOzetiCache[sNo] = veri;
    _sureOzetiRender(veri, ic, sNo);
  } catch(e) {
    sureOzetiCache[sNo] = null;
  }
}

function _sureOzetiRender(veri, ic, sNo) {
  // Zaten eklendiyse atla
  if (ic.querySelector('.sure-ozet-kutu')) return;
  const sure = SURELER[sNo-1];
  const kutu = document.createElement('div');
  kutu.className = 'sure-ozet-kutu';
  const yer = veri.revelation_place === 'makkah' ? '🕋 Mekkî' : veri.revelation_place === 'madinah' ? '🕌 Medenî' : sure.tip;
  kutu.innerHTML = `
    <div class="sure-ozet-satir">
      <span class="sure-ozet-tag">${yer}</span>
      <span class="sure-ozet-tag">${veri.verses_count} Âyet</span>
      ${veri.name_meaning ? '<span class="sure-ozet-tag">Anlam: ' + veri.name_meaning + '</span>' : ''}
    </div>`;
  // ic'in başına ekle
  ic.insertBefore(kutu, ic.firstChild);
}

function sureIcDoldur(sNo, ic){
  // Bu sure için GitHub kaynaklı tefsir varsa arka planda çek (localStorage'a yazmadan, sadece bellek)
  if (typeof _bellekTefsirSureHazirla === 'function') {
    _bellekTefsirSureHazirla(sNo, () => {
      // Çekim bitince ekranı sessizce tazele (kullanıcı akışını bozmadan)
      if (document.getElementById('screen-kuran') && document.getElementById('screen-kuran').classList.contains('active')) {
        ic.innerHTML = '';
        sureIcDoldur(sNo, ic);
      }
    });
  }

  const tematikler = _tematikAl(sNo);

  // TEMATIK yoksa → tüm sûreyi tek klasör olarak aç
  if(!tematikler || tematikler.length===0){
    const sure = SURELER[sNo-1];
    if(!sure) return;
    const klasorWrap = document.createElement('div');
    klasorWrap.className = 'klasor-list';

    const klasor = document.createElement('div');
    klasor.className = 'klasor';
    klasor.id = 'kl-'+sNo+'-0';

    const kh = document.createElement('div');
    kh.className = 'klasor-header';
    kh.onclick = () => klasorToggle(sNo, 0, 1, sure.ayet, klasor);

    const kIcon = document.createElement('span');
    kIcon.className = 'klasor-icon';
    kIcon.textContent = '📁';

    const kLabel = document.createElement('span');
    kLabel.className = 'klasor-label';
    kLabel.textContent = sure.isim + ' Sûresi';

    const kBadge = document.createElement('span');
    kBadge.className = 'klasor-badge';
    kBadge.textContent = '1–' + sure.ayet + '. â. (' + sure.ayet + ')';

    const kChev = document.createElement('span');
    kChev.className = 'klasor-chevron';
    kChev.textContent = '▾';

    const kOk = document.createElement('span');
    kOk.style.cssText = 'color:var(--muted);font-size:13px;margin-left:4px;';
    kOk.textContent = '›';
    kh.appendChild(kIcon); kh.appendChild(kLabel);
    kh.appendChild(kBadge); kh.appendChild(kOk);
    klasor.appendChild(kh);

    const ki = document.createElement('div');
    ki.className = 'klasor-ic';
    ki.id = 'ki-'+sNo+'-0';
    klasor.appendChild(ki);

    klasorWrap.appendChild(klasor);
    ic.appendChild(klasorWrap);
    return;
  }

  const klasorWrap = document.createElement('div');
  klasorWrap.className = 'klasor-list';

  // Sûre Klasörleri butonu (tam ekran) — "Kümeleri Düzenle" ve ayet grupları
  // artık burada, "📖 Ayetler" klasörünün içinde (bkz. sureKlasorEkraniAc).
  const klasorBtnSatiri = document.createElement('div');
  klasorBtnSatiri.style.cssText = 'display:flex;gap:8px;margin:4px 12px 8px;flex-wrap:wrap;';

  const bilgiBtn = document.createElement('button');
  bilgiBtn.style.cssText = 'display:flex;align-items:center;gap:6px;padding:7px 14px;background:none;border:1px solid var(--border);border-radius:9px;font-family:"Source Serif 4",serif;font-size:12px;font-weight:600;color:var(--muted);cursor:pointer;';
  bilgiBtn.innerHTML = '📁 Klasörler';
  bilgiBtn.onclick = (e) => { e.stopPropagation(); sureKlasorEkraniAc(sNo); };
  klasorBtnSatiri.appendChild(bilgiBtn);

  const onizlemeKutu = document.createElement('div');
  onizlemeKutu.id = 'sk-onizleme-' + sNo;
  onizlemeKutu.className = 'sk-onizleme-kutu';

  const klasorOlusturBtn = document.createElement('button');
  klasorOlusturBtn.style.cssText = 'display:flex;align-items:center;gap:6px;padding:7px 14px;background:none;border:1.5px dashed var(--gold);border-radius:9px;font-family:"Source Serif 4",serif;font-size:12px;font-weight:700;color:var(--gold2);cursor:pointer;';
  klasorOlusturBtn.innerHTML = '📁+ Klasör Oluştur';
  klasorOlusturBtn.onclick = async (e) => {
    e.stopPropagation();
    const ad = prompt('Yeni klasör adı:');
    if (!ad || !ad.trim()) return;
    if (typeof _githubHazirMi === 'function' && !_githubHazirMi()) {
      alert('Bu özellik için önce Daha → GitHub Token Ayarla ekranından giriş yapın.');
      return;
    }
    klasorOlusturBtn.disabled = true;
    klasorOlusturBtn.innerHTML = 'Ekleniyor…';
    try {
      if (!_hizliKlasorCache) await _hizliKlasorYukle();
      const liste = _hizliKlasorGetir(sNo).slice();
      liste.push({ id: _sbYeniId(), baslik: ad.trim(), renk: SB_VARSAYILAN_RENK, ikon: '📁', html: '' });
      await _hizliKlasorKaydet(sNo, liste);
      await _sureOnizlemeKlasorleriCiz(sNo, onizlemeKutu);
    } catch (err) {
      alert('Eklenemedi: ' + err.message);
    }
    klasorOlusturBtn.disabled = false;
    klasorOlusturBtn.innerHTML = '📁+ Klasör Oluştur';
  };
  klasorBtnSatiri.appendChild(klasorOlusturBtn);

  klasorWrap.appendChild(klasorBtnSatiri);
  klasorWrap.appendChild(onizlemeKutu);

  ic.appendChild(klasorWrap);

  _sureOnizlemeKlasorleriCiz(sNo, onizlemeKutu);
}

// Sûre kartının altında, tam ekrana girmeden hızlı klasörlerin kare önizlemesi.
// Bu veri "Klasörler" (tam ekran) sisteminden tamamen ayrıdır.
async function _sureOnizlemeKlasorleriCiz(sNo, kutu) {
  if (typeof _githubHazirMi === 'function' && !_githubHazirMi()) { kutu.innerHTML = ''; return; }
  if (!_hizliKlasorCache) {
    try { await _hizliKlasorYukle(); } catch (e) { kutu.innerHTML = ''; return; }
  }
  const liste = _hizliKlasorGetir(sNo);
  kutu.innerHTML = '';
  if (!liste || liste.length === 0) return;
  const grid = document.createElement('div');
  grid.className = 'sk-grid sk-onizleme-grid';
  liste.forEach(d => {
    const kart = document.createElement('div');
    kart.className = 'sk-kart';
    kart.style.setProperty('--sk-renk', d.renk || SB_VARSAYILAN_RENK);
    kart.innerHTML = `<div class="sk-kart-ikon">${d.ikon || '📁'}</div><div class="sk-kart-metin"><div class="sk-kart-baslik">${d.baslik}</div></div>`;
    kart.onclick = () => _hizliKlasorModalAc(sNo, d.id, kutu);
    grid.appendChild(kart);
  });
  kutu.appendChild(grid);
}

// Hızlı klasörün içeriğini (tek başlık + zengin metin) açan basit, bağımsız modal
function _hizliKlasorModalAc(sNo, klasorId, onizlemeKutu) {
  const liste = _hizliKlasorGetir(sNo);
  const d = liste.find(x => x.id === klasorId);
  if (!d) return;

  let modal = document.getElementById('hizli-klasor-modal');
  if (modal) modal.remove();
  modal = document.createElement('div');
  modal.id = 'hizli-klasor-modal';
  modal.className = 'modal-overlay';
  modal.onclick = (e) => { if (e.target === modal) { modal.remove(); document.body.style.overflow = ''; } };
  document.body.appendChild(modal);

  modal.innerHTML = `
    <div class="modal-sheet" style="max-height:92vh;">
      <div class="modal-handle"></div>
      <div class="modal-header">
        <div class="modal-title">📁 ${d.baslik}</div>
        <button class="modal-close" onclick="document.getElementById('hizli-klasor-modal').remove();document.body.style.overflow='';">✕</button>
      </div>
      <div class="modal-body" id="hizli-klasor-body" style="padding:10px 14px 16px;"></div>
    </div>`;
  modal.classList.add('open');
  document.body.style.overflow = 'hidden';

  const body = document.getElementById('hizli-klasor-body');

  const baslikInput = document.createElement('input');
  baslikInput.type = 'text';
  baslikInput.className = 'sk-form-input';
  baslikInput.value = d.baslik;

  const rte = rteOlustur('Not metninizi buraya yazın…', d.html || '');
  rte.classList.add('sk-rte-buyuk');

  const btnRow = document.createElement('div');
  btnRow.className = 'sk-form-btn-row';

  const silBtn = document.createElement('button');
  silBtn.className = 'sk-btn sk-btn-ikincil';
  silBtn.style.color = 'var(--rust)';
  silBtn.textContent = '🗑️ Sil';
  silBtn.onclick = async () => {
    if (!confirm('"' + d.baslik + '" klasörü silinsin mi?')) return;
    silBtn.disabled = true;
    try {
      const yeni = _hizliKlasorGetir(sNo).filter(x => x.id !== klasorId);
      await _hizliKlasorKaydet(sNo, yeni);
      modal.remove(); document.body.style.overflow = '';
      await _sureOnizlemeKlasorleriCiz(sNo, onizlemeKutu);
    } catch (e) { alert('Silinemedi: ' + e.message); silBtn.disabled = false; }
  };

  const kaydetBtn = document.createElement('button');
  kaydetBtn.className = 'sk-btn sk-btn-birincil';
  kaydetBtn.textContent = '💾 Kaydet';
  kaydetBtn.onclick = async () => {
    const baslik = baslikInput.value.trim();
    if (!baslik) { alert('Başlık boş olamaz.'); return; }
    kaydetBtn.disabled = true; kaydetBtn.textContent = 'Kaydediliyor…';
    try {
      const guncelListe = _hizliKlasorGetir(sNo).map(x => x.id === klasorId ? { ...x, baslik, html: rte.getRTEHtml().trim() } : x);
      await _hizliKlasorKaydet(sNo, guncelListe);
      modal.remove(); document.body.style.overflow = '';
      await _sureOnizlemeKlasorleriCiz(sNo, onizlemeKutu);
    } catch (e) {
      alert('Kaydedilemedi: ' + e.message);
      kaydetBtn.disabled = false; kaydetBtn.textContent = '💾 Kaydet';
    }
  };

  btnRow.appendChild(silBtn); btnRow.appendChild(kaydetBtn);
  body.appendChild(baslikInput);
  body.appendChild(rte);
  body.appendChild(btnRow);
}

// ── Küme Özelleştirme Sistemi ──
function _kumeOzelAl(sNo) {
  try {
    const v = localStorage.getItem('kumeOzel_' + sNo);
    return v ? JSON.parse(v) : null;
  } catch(e) { return null; }
}
function _kumeOzelKaydet(sNo, arr) {
  localStorage.setItem('kumeOzel_' + sNo, JSON.stringify(arr));
}
function _kumeOzelSifirla(sNo) {
  localStorage.removeItem('kumeOzel_' + sNo);
}
function _tematikAl(sNo) {
  return _kumeOzelAl(sNo) || TEMATIK[sNo] || [];
}
// Kümelerin kalıcı kimliği: aralık değişse de küme notları kaybolmasın.
// Hazır (TEMATIK) kümelerde 'b-bas-bit', sonradan eklenenlerde rastgele 'k-…' kullanılır.
// Kimlik, "Kümeleri Düzenle" kaydedilince listeyle birlikte kalıcı olur.
function _kumeIdYap(b) { return b.id || ('b-' + b.bas + '-' + b.bit); }
function _kumeYeniId() { return 'k-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
function _kumeListesiIdli(sNo) {
  return _tematikAl(sNo).map(b => Object.assign({}, b, { id: _kumeIdYap(b) }));
}
// Küme notlarının tutulduğu gizli kök düğüm ve küme düğümleri (Sûre Bilgi Bankası ağacında)
const KUME_KAP_ID = '__kume_veri__';
function _kumeKapGetir(sNo, olustur) {
  let kokler = _sureBilgiGetir(sNo);
  let kap = kokler.find(d => d.id === KUME_KAP_ID);
  if (!kap && olustur) {
    kap = { id: KUME_KAP_ID, baslik: 'Küme verisi', altlar: [], notlar: [] };
    kokler = kokler.concat([kap]);
    _sureBilgiCache = _sureBilgiCache || {};
    _sureBilgiCache[sNo] = kokler;
  }
  return kap || null;
}
function _kumeDugumuBul(sNo, kumeId) {
  const kap = _kumeKapGetir(sNo, false);
  return kap ? (kap.altlar || []).find(x => x.id === kumeId) || null : null;
}
function _kumeDugumuGaranti(sNo, k) {
  const kap = _kumeKapGetir(sNo, true);
  let d = kap.altlar.find(x => x.id === k.id);
  if (!d) {
    d = { id: k.id, baslik: k.konu, renk: SB_VARSAYILAN_RENK, ayetBas: k.bas, ayetBit: k.bit, altlar: [], notlar: [], kume: true };
    kap.altlar.push(d);
  } else { d.baslik = k.konu; d.ayetBas = k.bas; d.ayetBit = k.bit; d.kume = true; }
  return d;
}

function kumeDuzenleModalAc(sNo) {
  const sure = SURELER[sNo - 1];
  // Deep copy — orijinali bozma
  let liste = JSON.parse(JSON.stringify(_tematikAl(sNo)));
  liste.forEach(b => { if (!b.id) b.id = _kumeIdYap(b); });

  let modal = document.getElementById('kume-duzenle-modal');
  if (modal) modal.remove();
  modal = document.createElement('div');
  modal.id = 'kume-duzenle-modal';
  modal.className = 'modal-overlay';
  modal.onclick = (e) => { if (e.target === modal) modal.remove(); };
  document.body.appendChild(modal);

  modal.innerHTML = `
    <div class="modal-sheet" style="max-height:90vh;">
      <div class="modal-handle"></div>
      <div class="modal-header">
        <div class="modal-title">✏️ ${sure.isim} — Kümeleri Düzenle</div>
        <button class="modal-close" onclick="document.getElementById('kume-duzenle-modal').remove()">✕</button>
      </div>
      <div class="modal-body" id="kume-duzenle-body" style="padding:8px 0 16px;"></div>
    </div>`;

  modal.classList.add('open');
  document.body.style.overflow = 'hidden';

  _kumeDuzenleListeRender(sNo, liste, sure);
}

function _kumeDuzenleListeRender(sNo, liste, sure) {
  const body = document.getElementById('kume-duzenle-body');
  if (!body) return;
  body.innerHTML = '';

  liste.forEach((bolum, idx) => {
    const satirDiv = document.createElement('div');
    satirDiv.dataset.satiridx = idx;
    satirDiv.style.cssText = 'display:flex;align-items:flex-start;gap:8px;padding:10px 14px;border-bottom:1px solid var(--border);transition:border 0.1s;';

    const siraEl = document.createElement('div');
    siraEl.style.cssText = 'color:var(--muted);font-size:20px;flex-shrink:0;padding:6px 4px;user-select:none;touch-action:none;cursor:grab;';
    siraEl.textContent = '⠿';
    siraEl.dataset.idx = idx;

    // Dokunmatik sürükle-bırak
    siraEl.addEventListener('touchstart', (e) => {
      e.preventDefault();
      const body = document.getElementById('kume-duzenle-body');
      const satirlar = Array.from(body.querySelectorAll('[data-satiridx]'));
      const baslangicIdx = parseInt(satirDiv.dataset.satiridx);
      let mevcutIdx = baslangicIdx;

      satirDiv.style.opacity = '0.5';
      satirDiv.style.background = 'var(--gold3)';

      const startY = e.touches[0].clientY;
      const satirH = satirDiv.offsetHeight;

      const onMove = (ev) => {
        const dy = ev.touches[0].clientY - startY;
        const adim = Math.round(dy / satirH);
        const yeniIdx = Math.max(0, Math.min(liste.length - 1, baslangicIdx + adim));
        if (yeniIdx !== mevcutIdx) {
          mevcutIdx = yeniIdx;
          // Görsel ipucu
          satirlar.forEach((s, i) => { s.style.borderTop = ''; });
          if (satirlar[mevcutIdx]) {
            satirlar[mevcutIdx].style.borderTop = yeniIdx < baslangicIdx ? '3px solid var(--gold)' : '';
            satirlar[mevcutIdx].style.borderBottom = yeniIdx > baslangicIdx ? '3px solid var(--gold)' : '';
          }
        }
      };

      const onEnd = () => {
        document.removeEventListener('touchmove', onMove);
        document.removeEventListener('touchend', onEnd);
        satirDiv.style.opacity = '';
        satirDiv.style.background = '';
        satirlar.forEach(s => { s.style.borderTop = ''; s.style.borderBottom = ''; });

        if (mevcutIdx !== baslangicIdx) {
          // Listedeki sırayı değiştir
          const [item] = liste.splice(baslangicIdx, 1);
          liste.splice(mevcutIdx, 0, item);
          _kumeDuzenleListeRender(sNo, liste, sure);
        }
      };

      document.addEventListener('touchmove', onMove, { passive: false });
      document.addEventListener('touchend', onEnd);
    }, { passive: false });

    const bilgiDiv = document.createElement('div');
    bilgiDiv.style.cssText = 'flex:1;min-width:0;display:flex;flex-direction:column;gap:6px;';

    const konuInp = document.createElement('input');
    konuInp.value = bolum.konu;
    konuInp.placeholder = 'Konu adı';
    konuInp.style.cssText = 'width:100%;padding:7px 10px;border:1px solid var(--border);border-radius:8px;font-family:"Source Serif 4",serif;font-size:13px;color:var(--ink);background:var(--paper2);outline:none;box-sizing:border-box;';
    konuInp.addEventListener('change', () => { liste[idx].konu = konuInp.value; });

    const ayetRow = document.createElement('div');
    ayetRow.style.cssText = 'display:flex;align-items:center;gap:6px;';

    const basInp = document.createElement('input');
    basInp.type = 'number';
    basInp.value = bolum.bas;
    basInp.min = 1; basInp.max = sure.ayet;
    basInp.style.cssText = 'width:58px;padding:5px 6px;border:1px solid var(--border);border-radius:7px;font-size:13px;color:var(--ink);background:var(--paper2);outline:none;text-align:center;';
    basInp.addEventListener('change', () => { liste[idx].bas = parseInt(basInp.value) || 1; });

    const ayraç = document.createElement('span');
    ayraç.style.cssText = 'color:var(--muted);';
    ayraç.textContent = '–';

    const bitInp = document.createElement('input');
    bitInp.type = 'number';
    bitInp.value = bolum.bit;
    bitInp.min = 1; bitInp.max = sure.ayet;
    bitInp.style.cssText = 'width:58px;padding:5px 6px;border:1px solid var(--border);border-radius:7px;font-size:13px;color:var(--ink);background:var(--paper2);outline:none;text-align:center;';
    bitInp.addEventListener('change', () => { liste[idx].bit = parseInt(bitInp.value) || 1; });

    const ayLabel = document.createElement('span');
    ayLabel.style.cssText = 'font-size:11px;color:var(--muted);';
    ayLabel.textContent = '. âyet';

    ayetRow.appendChild(basInp); ayetRow.appendChild(ayraç);
    ayetRow.appendChild(bitInp); ayetRow.appendChild(ayLabel);
    bilgiDiv.appendChild(konuInp); bilgiDiv.appendChild(ayetRow);

    const silBtn = document.createElement('button');
    silBtn.style.cssText = 'padding:6px 8px;border:1px solid var(--rust);border-radius:7px;background:none;color:var(--rust);font-size:14px;cursor:pointer;flex-shrink:0;margin-top:4px;';
    silBtn.textContent = '🗑';
    silBtn.onclick = () => {
      if (!confirm('"' + bolum.konu + '" silinsin mi?')) return;
      liste.splice(idx, 1);
      _kumeDuzenleListeRender(sNo, liste, sure);
    };

    satirDiv.appendChild(siraEl); satirDiv.appendChild(bilgiDiv); satirDiv.appendChild(silBtn);
    body.appendChild(satirDiv);
  });

  // Yeni küme ekle
  const ekleDiv = document.createElement('div');
  ekleDiv.style.cssText = 'padding:10px 14px;';
  const ekleBtn = document.createElement('button');
  ekleBtn.style.cssText = 'width:100%;padding:10px;border:1.5px dashed var(--gold);border-radius:10px;background:none;color:var(--gold);font-family:"Source Serif 4",serif;font-size:13px;font-weight:700;cursor:pointer;';
  ekleBtn.textContent = '+ Yeni Küme Ekle';
  ekleBtn.onclick = () => {
    const sonBit = liste.length > 0 ? liste[liste.length-1].bit : 0;
    liste.push({ id: _kumeYeniId(), konu: '', bas: Math.min(sonBit+1, sure.ayet), bit: Math.min(sonBit+5, sure.ayet) });
    _kumeDuzenleListeRender(sNo, liste, sure);
    setTimeout(() => body.scrollTop = body.scrollHeight, 50);
  };
  ekleDiv.appendChild(ekleBtn);
  body.appendChild(ekleDiv);

  // Alt butonlar
  const altDiv = document.createElement('div');
  altDiv.style.cssText = 'display:flex;gap:8px;padding:10px 14px 0;border-top:1px solid var(--border);margin-top:4px;';

  const sifirlaBtn = document.createElement('button');
  sifirlaBtn.style.cssText = 'flex:1;padding:10px;border:1px solid var(--border);border-radius:9px;background:var(--paper2);color:var(--muted);font-size:13px;cursor:pointer;font-family:"Source Serif 4",serif;';
  sifirlaBtn.textContent = '↺ Orijinale Dön';
  sifirlaBtn.onclick = () => {
    if (!confirm('Tüm değişiklikler silinecek, orijinal kümeler geri gelecek. Emin misin?')) return;
    _kumeOzelSifirla(sNo);
    document.getElementById('kume-duzenle-modal').remove();
    document.body.style.overflow = '';
    const ic = document.getElementById('sure-ic-' + sNo);
    if (ic) { ic.innerHTML = ''; sureIcDoldur(sNo, ic); }
  };

  const kaydetBtn = document.createElement('button');
  kaydetBtn.style.cssText = 'flex:2;padding:10px;border:none;border-radius:9px;background:var(--ink);color:var(--gold2);font-size:14px;font-weight:700;cursor:pointer;font-family:"Source Serif 4",serif;';
  kaydetBtn.textContent = '✓ Kaydet';
  kaydetBtn.onclick = () => {
    // Input değerlerini güncelle (change event tetiklenmediyse)
    body.querySelectorAll('[data-idx]').forEach(el => {});
    const gecersiz = liste.find(b => !b.konu.trim() || b.bas < 1 || b.bit < b.bas || b.bit > sure.ayet);
    if (gecersiz) { alert('Konu adı ve ayet aralığını kontrol edin.'); return; }
    _kumeOzelKaydet(sNo, liste);
    document.getElementById('kume-duzenle-modal').remove();
    document.body.style.overflow = '';
    const ic = document.getElementById('sure-ic-' + sNo);
    if (ic) { ic.innerHTML = ''; sureIcDoldur(sNo, ic); }
  };

  altDiv.appendChild(sifirlaBtn); altDiv.appendChild(kaydetBtn);
  body.appendChild(altDiv);
}

// ════════════════════════════════════════
//  SÛRE KLASÖRLERİ — tam ekran, sınırsız iç içe klasör + zengin metinli notlar
// ════════════════════════════════════════
let _skYol = [];                  // [sNo, klasorId, klasorId, ...] — gezinme yolu
let _skDuzenlenenKlasorId = null; // klasör ekleme/düzenleme formu açıksa id'si ('YENI:ebeveynId' olabilir)
let _skAcikNot = null;            // {klasorId, notId|null} — not editörü açıksa

const SK_IKON_PALETI = ['📁','📖','🕌','✨','📝','🗺️','🧭','💎','🌙','⭐','🔖','📚'];

function sureKlasorEkraniAc(sNo, dogrudanFormAc) {
  _skYol = [sNo];
  _skDuzenlenenKlasorId = dogrudanFormAc ? 'YENI:kok' : null;
  _skAcikNot = null;
  tabGec('sure-klasor', true);
  _skCiz();
}

function _skGeri() {
  if (_skAcikNot !== null) { _skAcikNot = null; _skCiz(); return; }
  if (_skDuzenlenenKlasorId !== null) { _skDuzenlenenKlasorId = null; _skCiz(); return; }
  if (_skYol.length > 1) { _skYol.pop(); _skCiz(); return; }
  tabGec('kumeler', false);
}

function _skGuncelKlasorListesi() {
  const sNo = _skYol[0];
  const kokler = _sureBilgiGetir(sNo);
  if (_skYol.length === 1) {
    // Eski sürümlerden kalan, içi boş "küme gibi" (ayet aralıklı) kök klasörler gizlenir; içinde not/alt klasör olan hiçbir şey gizlenmez.
    return kokler.filter(d => d.id !== KUME_KAP_ID &&
      !(d.ayetBas && d.ayetBit && !d.kume && !(d.notlar || []).length && !(d.altlar || []).length));
  }
  const sonId = _skYol[_skYol.length - 1];
  const bulunan = _sbDugumBul(kokler, sonId);
  return bulunan ? (bulunan.dugum.altlar || []) : [];
}

function _skGuncelKlasor() {
  if (_skYol.length === 1) return null;
  const sonId = _skYol[_skYol.length - 1];
  if (sonId === '__AYETLER__') return { baslik: 'Ayetler', __ayetler: true };
  const sNo = _skYol[0];
  const kokler = _sureBilgiGetir(sNo);
  const bulunan = _sbDugumBul(kokler, sonId);
  return bulunan ? bulunan.dugum : null;
}

function _skCiz() {
  const ic = document.getElementById('sure-klasor-ic');
  if (!ic) return;
  ic.innerHTML = '';
  // Bu tam ekrana geçerken bir modal (ör. Ayetler) açık kalıp body kaydırmasını
  // kilitlemiş olabilir — burada her zaman serbest bırak.
  document.body.style.overflow = '';
  document.querySelectorAll('.modal-overlay.open').forEach(m => m.classList.remove('open'));

  try {
    _skCizIcerik(ic);
  } catch (e) {
    console.error('Sûre Klasörleri çizim hatası:', e);
    ic.innerHTML = `
      <div class="sk-header"><button class="sk-geri" onclick="_skGeri()">←</button><div class="sk-baslik">Klasörler</div></div>
      <div style="padding:30px 20px;color:var(--rust);font-size:13px;line-height:1.8;text-align:center;">
        Bir hata oluştu: ${e.message}<br><br>
        <button onclick="_skCiz()" style="padding:8px 16px;border:1px solid var(--border);border-radius:8px;background:none;color:var(--ink);">Tekrar dene</button>
      </div>`;
  }
}

function _skCizIcerik(ic) {

  if (typeof _githubHazirMi === 'function' && !_githubHazirMi()) {
    ic.innerHTML = `
      <div class="sk-header"><button class="sk-geri" onclick="_skGeri()">←</button><div class="sk-baslik">Klasörler</div></div>
      <div style="padding:30px 20px;color:var(--muted);font-size:13px;line-height:1.8;text-align:center;">
        Bu özellik GitHub'a doğrudan yazdığı için önce token/repo ayarlanmalı.<br><br>
        <b>Daha → GitHub Token Ayarla</b> ekranından girip buraya dönün.
      </div>`;
    return;
  }

  const sNo = _skYol[0];
  const sure = SURELER[sNo - 1];

  if (!_sureBilgiCache) {
    ic.innerHTML = `<div class="sk-header"><button class="sk-geri" onclick="_skGeri()">←</button><div class="sk-baslik">${sure.isim}</div></div><div class="km-yukleniyor-mini">Yükleniyor…</div>`;
    _sureBilgiYukle().then(() => _skCiz());
    return;
  }

  const guncelKlasor = _skGuncelKlasor();
  const baslik = guncelKlasor ? guncelKlasor.baslik : sure.isim;

  const header = document.createElement('div');
  header.className = 'sk-header';
  header.innerHTML = `<button class="sk-geri" onclick="_skGeri()">←</button><div class="sk-baslik">${baslik}</div>`;
  ic.appendChild(header);

  const body = document.createElement('div');
  body.className = 'sk-body';
  ic.appendChild(body);

  if (_skAcikNot !== null) {
    body.appendChild(_skNotEditoruCiz());
    return;
  }
  if (_skDuzenlenenKlasorId !== null) {
    body.appendChild(_skKlasorFormuCiz());
    return;
  }

  if (_skYol.length === 1) {
    const grid = document.createElement('div');
    grid.className = 'sk-grid';
    const ayetlerKart = document.createElement('div');
    ayetlerKart.className = 'sk-kart sk-kart-sabit';
    ayetlerKart.style.setProperty('--sk-renk', '#2c4870');
    ayetlerKart.innerHTML = `
      <div class="sk-kart-ikon">📖</div>
      <div class="sk-kart-metin">
        <div class="sk-kart-baslik">Ayetler</div>
        <div class="sk-kart-alt">Ayet grupları ve kümeler</div>
      </div>
      <div class="sk-kart-ok">›</div>`;
    ayetlerKart.onclick = () => { _skYol.push('__AYETLER__'); _navPush('skGeri', null); _skCiz(); };
    grid.appendChild(ayetlerKart);
    _skGuncelKlasorListesi().forEach(d => grid.appendChild(_skKlasorKartiCiz(d)));
    body.appendChild(grid);
  } else if (guncelKlasor && guncelKlasor.__ayetler) {
    // "Ayetler" sabit klasörü: mevcut ayet grupları (kümeler) + düzenleme butonu
    const duzenleBtn = document.createElement('button');
    duzenleBtn.className = 'sk-eylem-btn';
    duzenleBtn.style.cssText = 'margin-bottom:12px;';
    const ozelVar = !!_kumeOzelAl(sNo);
    duzenleBtn.innerHTML = ozelVar ? '✏️ Kümeler Düzenlendi' : '✏️ Kümeleri Düzenle';
    duzenleBtn.onclick = () => kumeDuzenleModalAc(sNo);
    body.appendChild(duzenleBtn);

    const kumeler = _kumeListesiIdli(sNo);
    if (kumeler.length === 0) {
      const bos = document.createElement('div');
      bos.style.cssText = 'padding:24px 4px;color:var(--muted);font-size:13px;text-align:center;';
      bos.textContent = 'Henüz ayet grubu yok. "Kümeleri Düzenle"ye dokunarak ekleyebilirsiniz.';
      body.appendChild(bos);
    } else {
      const kumeGrid = document.createElement('div');
      kumeGrid.className = 'sk-grid';
      kumeler.forEach(k => kumeGrid.appendChild(_skKumeKartiCiz(sNo, k)));
      body.appendChild(kumeGrid);
    }
    // Silinmiş/eşleşmeyen kümelerden kalan notlar (hiçbir şey otomatik silinmez)
    const kap = _kumeKapGetir(sNo, false);
    const gecerli = new Set(kumeler.map(k => k.id));
    const yetim = kap ? (kap.altlar || []).filter(d => !gecerli.has(d.id) && ((d.altlar || []).length || (d.notlar || []).length)) : [];
    if (yetim.length) {
      const bas = document.createElement('div');
      bas.style.cssText = 'margin:18px 2px 8px;font-size:12px;font-weight:700;color:var(--muted);';
      bas.textContent = 'Eşleşmeyen küme notları';
      body.appendChild(bas);
      const yg = document.createElement('div'); yg.className = 'sk-grid';
      yetim.forEach(d => yg.appendChild(_skKlasorKartiCiz(d)));
      body.appendChild(yg);
    }
    ic.appendChild(body);
    return; // Bu özel görünümde +Klasör/+Not çubuğu gösterilmez
  } else {
    if (guncelKlasor && guncelKlasor.kume && guncelKlasor.ayetBas) {
      const gitBtn = document.createElement('button');
      gitBtn.className = 'sk-eylem-btn'; gitBtn.style.cssText = 'margin-bottom:12px;';
      gitBtn.innerHTML = '📖 Âyetlere git (' + (guncelKlasor.ayetBas === guncelKlasor.ayetBit ? guncelKlasor.ayetBas : guncelKlasor.ayetBas + '–' + guncelKlasor.ayetBit) + ')';
      gitBtn.onclick = () => kumeOkuDirekt({ konu: guncelKlasor.baslik, sure: sNo, bas: guncelKlasor.ayetBas, bit: guncelKlasor.ayetBit });
      body.appendChild(gitBtn);
      const yzBtn = document.createElement('button');
      yzBtn.className = 'sk-eylem-btn'; yzBtn.style.cssText = 'margin-bottom:12px;';
      yzBtn.innerHTML = '🤖 Yapay Zekâ — özet, soru, karşılaştırma';
      yzBtn.onclick = () => { if (window.kumeYapayZekaAc) window.kumeYapayZekaAc({ sNo, kumeId: guncelKlasor.id, konu: guncelKlasor.baslik, bas: guncelKlasor.ayetBas, bit: guncelKlasor.ayetBit }); };
      body.appendChild(yzBtn);
    }
    if (guncelKlasor && guncelKlasor.notlar && guncelKlasor.notlar.length > 0) {
      const notBolum = document.createElement('div');
      notBolum.className = 'sk-not-bolum';
      guncelKlasor.notlar.forEach(n => notBolum.appendChild(_skNotKartiCiz(n)));
      body.appendChild(notBolum);
    }
    const altListe = _skGuncelKlasorListesi();
    if (altListe.length > 0) {
      const grid = document.createElement('div');
      grid.className = 'sk-grid';
      altListe.forEach(d => grid.appendChild(_skKlasorKartiCiz(d)));
      body.appendChild(grid);
    } else if (!guncelKlasor || !guncelKlasor.notlar || guncelKlasor.notlar.length === 0) {
      const bos = document.createElement('div');
      bos.style.cssText = 'padding:24px 4px;color:var(--muted);font-size:13px;text-align:center;';
      bos.textContent = 'Bu klasör henüz boş.';
      body.appendChild(bos);
    }
  }

  const eylemCubugu = document.createElement('div');
  eylemCubugu.className = 'sk-eylem-cubugu';
  const klasorEkleBtn = document.createElement('button');
  klasorEkleBtn.className = 'sk-eylem-btn';
  klasorEkleBtn.innerHTML = '📁+ Klasör Oluştur';
  klasorEkleBtn.onclick = () => { _skDuzenlenenKlasorId = 'YENI:' + (_skYol.length > 1 ? _skYol[_skYol.length-1] : 'kok'); _navPush('skGeri', null); _skCiz(); };
  eylemCubugu.appendChild(klasorEkleBtn);
  if (_skYol.length > 1) {
    const notEkleBtn = document.createElement('button');
    notEkleBtn.className = 'sk-eylem-btn sk-eylem-btn-vurgulu';
    notEkleBtn.innerHTML = '📝+ Not Ekle';
    notEkleBtn.onclick = () => { _skAcikNot = { klasorId: _skYol[_skYol.length-1], notId: null }; _navPush('skGeri', null); _skCiz(); };
    eylemCubugu.appendChild(notEkleBtn);
  }
  body.appendChild(eylemCubugu);
}

function _skKumeKartiCiz(sNo, k) {
  const d = _kumeDugumuBul(sNo, k.id);
  const notSayi = d ? (d.notlar || []).length : 0;
  const altSayi = d ? (d.altlar || []).length : 0;
  const altMetin = [notSayi ? notSayi + ' not' : null, altSayi ? altSayi + ' klasör' : null].filter(Boolean).join(' · ') || 'Not ve klasör ekle';
  const kart = document.createElement('div');
  kart.className = 'sk-kart';
  kart.style.setProperty('--sk-renk', (d && d.renk) || SB_VARSAYILAN_RENK);
  const aralik = k.bas === k.bit ? k.bas : k.bas + '–' + k.bit;
  kart.innerHTML = `
    <button class="sk-kart-git" title="Âyetlere git">📖 ${aralik}. â.</button>
    <button class="sk-kart-yz" title="Yapay zekâ">🤖</button>
    <div class="sk-kart-ikon">${(d && d.ikon) || '📁'}</div>
    <div class="sk-kart-metin">
      <div class="sk-kart-baslik">${k.konu}</div>
      <div class="sk-kart-alt">${altMetin}</div>
    </div>`;
  kart.querySelector('.sk-kart-git').onclick = (e) => {
    e.stopPropagation();
    kumeOkuDirekt({ konu: k.konu, sure: sNo, bas: k.bas, bit: k.bit });
  };
  kart.querySelector('.sk-kart-yz').onclick = (e) => {
    e.stopPropagation();
    _kumeDugumuGaranti(sNo, k);
    if (window.kumeYapayZekaAc) window.kumeYapayZekaAc({ sNo, kumeId: k.id, konu: k.konu, bas: k.bas, bit: k.bit });
  };
  kart.onclick = () => {
    _kumeDugumuGaranti(sNo, k);
    _skYol.push(k.id); _navPush('skGeri', null); _skCiz();
  };
  return kart;
}

function _skKlasorKartiCiz(d) {
  const renk = d.renk || SB_VARSAYILAN_RENK;
  const altSayi = (d.altlar || []).length;
  const notSayi = (d.notlar || []).length;
  const altMetin = [notSayi ? notSayi + ' not' : null, altSayi ? altSayi + ' alt klasör' : null].filter(Boolean).join(' · ') || 'Boş';
  const kart = document.createElement('div');
  kart.className = 'sk-kart';
  kart.style.setProperty('--sk-renk', renk);
  kart.innerHTML = `
    <div class="sk-kart-ikon">${d.ikon || '📁'}</div>
    <div class="sk-kart-menu">⋯</div>
    <div class="sk-kart-metin">
      <div class="sk-kart-baslik">${d.baslik}</div>
      <div class="sk-kart-alt">${altMetin}</div>
    </div>
    ${(d.ayetBas && d.ayetBit) ? `<div class="sk-kart-badge">${d.ayetBas}-${d.ayetBit}. â.</div>` : ''}`;
  kart.querySelector('.sk-kart-menu').onclick = (e) => { e.stopPropagation(); _skKlasorMenuAc(d.id, e.currentTarget); };
  kart.onclick = () => { _skYol.push(d.id); _navPush('skGeri', null); _skCiz(); };
  return kart;
}

function _skKlasorMenuAc(id, el) {
  document.querySelectorAll('.sk-mini-menu').forEach(m => m.remove());
  const menu = document.createElement('div');
  menu.className = 'sk-mini-menu';
  const duzenleB = document.createElement('button');
  duzenleB.textContent = '✏️ Düzenle';
  duzenleB.onclick = (e) => { e.stopPropagation(); menu.remove(); _skDuzenlenenKlasorId = id; _navPush('skGeri', null); _skCiz(); };
  const silB = document.createElement('button');
  silB.className = 'sk-mini-menu-sil';
  silB.textContent = '🗑️ Sil';
  silB.onclick = (e) => { e.stopPropagation(); menu.remove(); _skKlasorSilOnay(id); };
  menu.appendChild(duzenleB); menu.appendChild(silB);
  el.appendChild(menu);
  setTimeout(() => {
    document.addEventListener('click', function kapat() { menu.remove(); document.removeEventListener('click', kapat); }, { once: true });
  }, 0);
}

async function _skKlasorSilOnay(id) {
  const sNo = _skYol[0];
  const kokler = _sureBilgiGetir(sNo);
  const bulunan = _sbDugumBul(kokler, id);
  if (!bulunan) return;
  const altSayi = (bulunan.dugum.altlar || []).length;
  const notSayi = (bulunan.dugum.notlar || []).length;
  let uyari = '';
  if (altSayi || notSayi) {
    const parcalar = [altSayi ? altSayi + ' alt klasör' : null, notSayi ? notSayi + ' not' : null].filter(Boolean).join(' ve ');
    uyari = ' (içindeki ' + parcalar + ' de silinecek!)';
  }
  if (!confirm('"' + bulunan.dugum.baslik + '" silinsin mi?' + uyari)) return;
  _sbAktifSureNo = sNo;
  await _sbKokSil(id);
  _skCiz();
}

function _skKlasorFormuCiz() {
  const yeniMi = _skDuzenlenenKlasorId.startsWith('YENI:');
  const ebeveynId = yeniMi ? (_skDuzenlenenKlasorId.slice(5) === 'kok' ? null : _skDuzenlenenKlasorId.slice(5)) : null;
  const sNo = _skYol[0];
  const kokler = _sureBilgiGetir(sNo);
  const bulunanKayit = yeniMi ? null : _sbDugumBul(kokler, _skDuzenlenenKlasorId);
  const mevcutDugum = bulunanKayit ? bulunanKayit.dugum : null;

  const wrap = document.createElement('div');
  wrap.className = 'sk-form';

  const baslikInput = document.createElement('input');
  baslikInput.type = 'text';
  baslikInput.placeholder = 'Klasör adı';
  baslikInput.value = mevcutDugum ? mevcutDugum.baslik : '';
  baslikInput.className = 'sk-form-input';

  const ikonBaslik = document.createElement('div');
  ikonBaslik.className = 'sk-form-label';
  ikonBaslik.textContent = 'Simge';
  const ikonSatir = document.createElement('div');
  ikonSatir.className = 'sk-secim-satir';
  let seciliIkon = mevcutDugum ? (mevcutDugum.ikon || SK_IKON_PALETI[0]) : SK_IKON_PALETI[0];
  SK_IKON_PALETI.forEach(ik => {
    const el = document.createElement('div');
    el.className = 'sk-ikon-sec' + (ik === seciliIkon ? ' sec' : '');
    el.textContent = ik;
    el.onclick = () => {
      seciliIkon = ik;
      ikonSatir.querySelectorAll('.sk-ikon-sec').forEach(x => x.classList.remove('sec'));
      el.classList.add('sec');
    };
    ikonSatir.appendChild(el);
  });

  const renkBaslik = document.createElement('div');
  renkBaslik.className = 'sk-form-label';
  renkBaslik.textContent = 'Renk';
  const renkSatir = document.createElement('div');
  renkSatir.className = 'sk-secim-satir';
  let seciliRenk = mevcutDugum ? (mevcutDugum.renk || SB_VARSAYILAN_RENK) : SB_VARSAYILAN_RENK;
  SB_RENK_PALETI.forEach(r => {
    const el = document.createElement('div');
    el.className = 'sk-renk-sec' + (r.hex === seciliRenk ? ' sec' : '');
    el.style.background = r.hex;
    el.title = r.ad;
    el.onclick = () => {
      seciliRenk = r.hex;
      renkSatir.querySelectorAll('.sk-renk-sec').forEach(x => x.classList.remove('sec'));
      el.classList.add('sec');
    };
    renkSatir.appendChild(el);
  });

  const ayetSatir = document.createElement('div');
  ayetSatir.className = 'sk-ayet-satir';
  const ayetCheckbox = document.createElement('input');
  ayetCheckbox.type = 'checkbox';
  ayetCheckbox.checked = !!(mevcutDugum && mevcutDugum.ayetBas);
  const ayetBasInput = document.createElement('input');
  ayetBasInput.type = 'number'; ayetBasInput.placeholder = 'baş.'; ayetBasInput.className = 'sk-ayet-input';
  ayetBasInput.value = (mevcutDugum && mevcutDugum.ayetBas) || '';
  const ayetBitInput = document.createElement('input');
  ayetBitInput.type = 'number'; ayetBitInput.placeholder = 'bit.'; ayetBitInput.className = 'sk-ayet-input';
  ayetBitInput.value = (mevcutDugum && mevcutDugum.ayetBit) || '';
  function ayetGuncelle() { ayetBasInput.disabled = ayetBitInput.disabled = !ayetCheckbox.checked; }
  ayetCheckbox.onchange = ayetGuncelle;
  const ayetLabel = document.createElement('label');
  ayetLabel.className = 'sk-ayet-label';
  ayetLabel.appendChild(ayetCheckbox);
  ayetLabel.appendChild(document.createTextNode(' Ayet aralığına bağla'));
  ayetSatir.appendChild(ayetLabel); ayetSatir.appendChild(ayetBasInput); ayetSatir.appendChild(document.createTextNode('–')); ayetSatir.appendChild(ayetBitInput);
  ayetGuncelle();

  const btnRow = document.createElement('div');
  btnRow.className = 'sk-form-btn-row';
  const vazgecBtn = document.createElement('button');
  vazgecBtn.className = 'sk-btn sk-btn-ikincil';
  vazgecBtn.textContent = 'Vazgeç';
  vazgecBtn.onclick = () => { _skDuzenlenenKlasorId = null; _skCiz(); };
  const kaydetBtn = document.createElement('button');
  kaydetBtn.className = 'sk-btn sk-btn-birincil';
  kaydetBtn.textContent = "💾 Kaydet";
  kaydetBtn.onclick = async () => {
    const baslik = baslikInput.value.trim();
    if (!baslik) { alert('Klasör adı boş olamaz.'); return; }
    const veri = { baslik, renk: seciliRenk, ikon: seciliIkon };
    if (ayetCheckbox.checked && ayetBasInput.value && ayetBitInput.value) {
      veri.ayetBas = parseInt(ayetBasInput.value);
      veri.ayetBit = parseInt(ayetBitInput.value);
    }
    kaydetBtn.textContent = 'Kaydediliyor…'; kaydetBtn.disabled = true; vazgecBtn.disabled = true;
    _sbAktifSureNo = sNo;
    try {
      if (mevcutDugum) {
        await _sbDugumGuncelle(mevcutDugum.id, veri);
      } else {
        veri.id = _sbYeniId(); veri.altlar = []; veri.notlar = [];
        await _sbKaydet(ebeveynId, veri);
      }
      _skDuzenlenenKlasorId = null;
      _skCiz();
    } catch (e) {
      alert('Kaydedilemedi: ' + e.message);
      kaydetBtn.textContent = "💾 Kaydet"; kaydetBtn.disabled = false; vazgecBtn.disabled = false;
    }
  };
  btnRow.appendChild(vazgecBtn); btnRow.appendChild(kaydetBtn);

  wrap.appendChild(baslikInput);
  wrap.appendChild(ikonBaslik); wrap.appendChild(ikonSatir);
  wrap.appendChild(renkBaslik); wrap.appendChild(renkSatir);
  wrap.appendChild(ayetSatir);
  wrap.appendChild(btnRow);
  return wrap;
}

// ── Notlar ──
function _skAyetLinkTikla(e) {
  const a = e.target.closest('.not-ayet-link');
  if (!a) return;
  e.preventDefault(); e.stopPropagation();
  const s = parseInt(a.dataset.s), ay = parseInt(a.dataset.a);
  if (s && ay) ayetDetayAc(s, ay);
}

function _skNotKartiCiz(n) {
  const kart = document.createElement('div');
  kart.className = 'sk-not-kart';
  const baslikEl = document.createElement('div');
  baslikEl.className = 'sk-not-baslik';
  baslikEl.textContent = n.baslik || '(Başlıksız not)';
  const onizleme = document.createElement('div');
  onizleme.className = 'sk-not-onizleme';
  onizleme.innerHTML = n.html || '';
  const silBtn = document.createElement('button');
  silBtn.className = 'sk-not-sil';
  silBtn.textContent = '🗑️';
  silBtn.onclick = async (e) => {
    e.stopPropagation();
    if (!confirm('Bu not silinsin mi?')) return;
    await _skNotSil(_skYol[_skYol.length-1], n.id);
    _skCiz();
  };
  kart.appendChild(baslikEl); kart.appendChild(onizleme); kart.appendChild(silBtn);
  kart.onclick = () => { _skAcikNot = { klasorId: _skYol[_skYol.length-1], notId: n.id }; _navPush('skGeri', null); _skCiz(); };
  onizleme.addEventListener('click', _skAyetLinkTikla);
  return kart;
}

async function _skNotEkle(klasorId, not) {
  const sNo = _skYol[0];
  _sbAktifSureNo = sNo;
  const kokler = _sureBilgiGetir(sNo).slice();
  const bulunan = _sbDugumBul(kokler, klasorId);
  if (!bulunan) throw new Error('Klasör bulunamadı');
  bulunan.dugum.notlar = bulunan.dugum.notlar || [];
  bulunan.dugum.notlar.push(not);
  await _sureBilgiKaydet(sNo, kokler);
}
async function _skNotGuncelle(klasorId, notId, veri) {
  const sNo = _skYol[0];
  _sbAktifSureNo = sNo;
  const kokler = _sureBilgiGetir(sNo).slice();
  const bulunan = _sbDugumBul(kokler, klasorId);
  if (!bulunan) throw new Error('Klasör bulunamadı');
  const not = (bulunan.dugum.notlar || []).find(n => n.id === notId);
  if (!not) throw new Error('Not bulunamadı');
  Object.assign(not, veri);
  await _sureBilgiKaydet(sNo, kokler);
}
async function _skNotSil(klasorId, notId) {
  const sNo = _skYol[0];
  _sbAktifSureNo = sNo;
  const kokler = _sureBilgiGetir(sNo).slice();
  const bulunan = _sbDugumBul(kokler, klasorId);
  if (!bulunan) return;
  bulunan.dugum.notlar = (bulunan.dugum.notlar || []).filter(n => n.id !== notId);
  await _sureBilgiKaydet(sNo, kokler);
}

// ── Zengin metin editörü (Samsung Notes tarzı araç çubuğu) ──
function _skNotEditoruCiz() {
  const { klasorId, notId } = _skAcikNot;
  const sNo = _skYol[0];
  const kokler = _sureBilgiGetir(sNo);
  const bulunan = _sbDugumBul(kokler, klasorId);
  const mevcutNot = (notId && bulunan) ? (bulunan.dugum.notlar || []).find(n => n.id === notId) : null;

  const wrap = document.createElement('div');
  wrap.className = 'sk-editor';

  const baslikInput = document.createElement('input');
  baslikInput.type = 'text';
  baslikInput.placeholder = 'Not başlığı';
  baslikInput.value = mevcutNot ? (mevcutNot.baslik || '') : '';
  baslikInput.className = 'sk-form-input';

  // Paylaşılan zengin metin editörü (ayet altı notlarla aynı bileşen) — her zaman
  // doğrudan aktif, büyük ekran; "önce önizle" ara katmanı kaldırıldı (araç
  // çubuğunun seçimi kaybetmesine sebep oluyordu).
  const rte = rteOlustur('Not metninizi buraya yazın…', mevcutNot ? (mevcutNot.html || '') : '');
  rte.classList.add('sk-rte-buyuk');

  const btnRow = document.createElement('div');
  btnRow.className = 'sk-form-btn-row';
  const vazgecBtn = document.createElement('button');
  vazgecBtn.className = 'sk-btn sk-btn-ikincil';
  vazgecBtn.textContent = 'Vazgeç';
  vazgecBtn.onclick = () => { _skAcikNot = null; _skCiz(); };
  const kaydetBtn = document.createElement('button');
  kaydetBtn.className = 'sk-btn sk-btn-birincil';
  kaydetBtn.textContent = "💾 Kaydet";
  kaydetBtn.onclick = async () => {
    const baslik = baslikInput.value.trim();
    const html = rte.getRTEHtml().trim();
    if (!baslik) { alert('Başlık boş olamaz.'); return; }
    kaydetBtn.textContent = 'Kaydediliyor…'; kaydetBtn.disabled = true; vazgecBtn.disabled = true;
    try {
      if (mevcutNot) {
        await _skNotGuncelle(klasorId, mevcutNot.id, { baslik, html });
      } else {
        await _skNotEkle(klasorId, { id: _sbYeniId(), baslik, html });
      }
      _skAcikNot = null;
      _skCiz();
    } catch (e) {
      alert('Kaydedilemedi: ' + e.message);
      kaydetBtn.textContent = "💾 Kaydet"; kaydetBtn.disabled = false; vazgecBtn.disabled = false;
    }
  };
  btnRow.appendChild(vazgecBtn); btnRow.appendChild(kaydetBtn);

  wrap.appendChild(baslikInput);
  wrap.appendChild(rte);
  wrap.appendChild(btnRow);
  return wrap;
}

function klasorToggle(sNo, idx, bas, bit, klasor){
  const ic = document.getElementById('ki-'+sNo+'-'+idx);
  const acik = klasor.classList.toggle('open');
  const icon = klasor.querySelector('.klasor-icon');
  if(icon) icon.textContent = acik ? '📂' : '📁';
  if(acik && ic.children.length===0){
    ayetleriInlineYukle(sNo, bas, bit, ic);
  }
}

function ayetleriInlineYukle(sNo, bas, bit, ic){
  const yukEl = document.createElement('div');
  yukEl.className = 'yukleniyor';
  yukEl.innerHTML = '<div class="spin"></div>Âyetler yükleniyor…';
  ic.appendChild(yukEl);

  // Cache'de varsa direkt render et
  let hepsiCachede = true;
  for(let a=bas; a<=bit; a++){
    if(!onizlemeCache[sNo+':'+a]){ hepsiCachede=false; break; }
  }
  if(hepsiCachede){
    ic.removeChild(yukEl);
    _ayetleriInlineRender(sNo, bas, bit, ic);
    return;
  }

  // Sadece sizin GitHub'dan yüklediğiniz meal + Arapça — dış API'ye ASLA gidilmez.
  Promise.all([
    _okuyanSureAl(sNo),
    _kurancilarArAl(sNo)
  ]).then(([mealData, arData]) => {
    ic.removeChild(yukEl);

    if (mealData && mealData.length > 0) {
      mealData.forEach((ay, i) => {
        const aNo = ay.verse_number || (i + 1);
        const ck = sNo + ':' + aNo;
        const arAyet = arData ? arData.find(x => x.verse === aNo) : null;
        onizlemeCache[ck] = {
          ar:        arAyet ? arAyet.arabic : (ay.verse || ''),
          meal:      ay.translation ? ay.translation.text || '' : '',
          dipnotlar: ay.translation ? (ay.translation.footnotes || []) : []
        };
      });
      _ayetleriInlineRender(sNo, bas, bit, ic);
    } else {
      ic.innerHTML = '<div style="text-align:center;padding:20px;color:var(--muted)">Meal/Arapça yüklenmedi.</div>';
    }
  }).catch(() => {
    ic.removeChild(yukEl);
    ic.innerHTML = '<div style="text-align:center;padding:20px;color:var(--muted)">Meal/Arapça yüklenmedi.</div>';
  });
}

function _ayetleriInlineRender(sNo, bas, bit, ic){
  const arapcaRakam = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);

  // Besmele: sadece 1. âyet bu grupta VE Tevbe değilse, SADECE sûre açıldığında bir kez göster
  // Âyetin içine gömülü değil, bağımsız bir kutu olarak
  if(bas === 1 && sNo !== 9){
    const bsmWrap = document.createElement('div');
    bsmWrap.className = 'besmele-kutu besmele-bagimsiz';
    bsmWrap.textContent = 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ';
    ic.appendChild(bsmWrap);
  }

  for(let a=bas; a<=bit; a++){
    const data = onizlemeCache[sNo+':'+a];
    if(!data) continue;

    const blok = document.createElement('div');
    blok.className = 'inline-ayet-blok';

    const arWrap = document.createElement('div');
    arWrap.className = 'inline-arapca';

    const arText = document.createElement('div');
    arText.className = 'inline-arapca-metin';
    arText.textContent = data.ar;

    const noDekor = document.createElement('div');
    noDekor.style.cssText = 'text-align:center;margin-top:8px;';
    const noSpan = document.createElement('span');
    noSpan.style.cssText = 'font-family:var(--ar-font);font-size:15px;color:var(--gold2);padding:2px 10px;border:1px solid var(--gold2);border-radius:20px;';
    noSpan.textContent = arapcaRakam(a);
    noDekor.appendChild(noSpan);
    arWrap.appendChild(arText);
    arWrap.appendChild(noDekor);
    blok.appendChild(arWrap);

    const mealDiv = document.createElement('div');
    mealDiv.className = 'inline-meal';
    const noLabel = document.createElement('span');
    noLabel.style.cssText = 'font-size:11px;font-weight:700;color:var(--gold);margin-right:4px;';
    noLabel.textContent = a+'.';
    mealDiv.appendChild(noLabel);

    // Meal metni — dipnot numaralarını linkleştir + atıf zinciri
    const dipnotlar = data.dipnotlar || [];
    if (dipnotlar.length > 0) {
      const mealMetni = data.meal || '';
      const parcalar = _dipnotParcalariniAyir(mealMetni);
      parcalar.forEach(p => {
        if (p.tip === 'dipnot') {
          const dipNo = p.no;
          const link = document.createElement('button');
          link.className = 'dipnot-ref-btn';
          link.textContent = '[' + dipNo + ']';
          link.dataset.dipno = dipNo;
          link.dataset.ayetKey = sNo + '_' + a;
          link.onclick = (e) => { e.stopPropagation(); _dipnotToggle(sNo, a, dipNo); };
          mealDiv.appendChild(link);
        } else if (p.deger) {
          mealDiv.appendChild(atifMetniParsele(p.deger));
        }
      });
    } else {
      mealDiv.appendChild(atifMetniParsele(data.meal || ''));
    }

    // Okuyan etiketi
    const okuyanEtiket = document.createElement('div');
    okuyanEtiket.style.cssText = 'font-size:10px;color:var(--muted);margin-top:5px;font-style:italic;';
    okuyanEtiket.textContent = '— Mehmet Okuyan';
    mealDiv.appendChild(okuyanEtiket);

    blok.appendChild(mealDiv);

    // Dipnot accordion kutuları
    if (dipnotlar.length > 0) {
      const dipnotWrap = document.createElement('div');
      dipnotWrap.id = 'dipnot-wrap-' + sNo + '_' + a;
      dipnotWrap.style.cssText = 'margin:0 0 0 0;';
      dipnotlar.forEach(dn => {
        const kutu = document.createElement('div');
        kutu.className = 'dipnot-kutu';
        kutu.id = 'dipnot-' + sNo + '_' + a + '_' + dn.number;
        kutu.style.cssText = 'display:none;background:var(--paper2);border-left:3px solid var(--gold);border-radius:0 8px 8px 0;padding:10px 12px;margin:4px 0;font-size:12px;color:var(--ink);line-height:1.7;animation:fadeIn 0.15s ease;';
        const dipNumEl = document.createElement('span');
        dipNumEl.style.cssText = 'font-weight:700;color:var(--gold);margin-right:6px;';
        dipNumEl.textContent = '[' + dn.number + ']';
        kutu.appendChild(dipNumEl);
        kutu.appendChild(atifMetniParsele(dn.text || ''));
        dipnotWrap.appendChild(kutu);
      });
      blok.appendChild(dipnotWrap);
    }

    // Buton satırı: Not | Kelime | Çeviriler
    blok.appendChild(ayetButonSatiri(sNo, a));

    // Not alanı — atıf destekli
    blok.appendChild(notAlaniOlustur(sNo, a, 'inline'));

    ic.appendChild(blok);
  }
}

// ════════════════════════════════════════
//  EVRENSEL NOT ALANI (Atıf destekli)
// ════════════════════════════════════════
/**
 * mod: 'inline' | 'modal' | 'okuma'
 * tip: 't' (tefsir) | 'd' (dipnot)
 */
function notAlaniOlustur(sNo, aNo, mod, tip) {
  const wrap = document.createElement('div');
  wrap.style.cssText = 'display:flex;flex-direction:column;align-items:flex-start;gap:4px;';

  const notBtn = document.createElement('button');
  notBtn.className = 'inline-not-btn';
  notBtn.id = 'an-btn-' + sNo + '-' + aNo;
  _ayetNotBtnGuncelle(notBtn, sNo, aNo);
  notBtn.onclick = () => notlarModalAc(sNo, aNo);
  wrap.appendChild(notBtn);

  return wrap;
}

function _ayetNotBtnGuncelle(btn, sNo, aNo) {
  const notlar = ayetNotlariniGetir(sNo, aNo);
  const n = notlar.length;
  btn.className = 'inline-not-btn' + (n > 0 ? ' var' : '');
  btn.innerHTML = n > 0 ? '📂 Notlar (' + n + ')' : '📁 Not Ekle';
  // Notlar modal butonunu da güncelle
  const modalBtn = document.getElementById('notlar-modal-btn-' + sNo + '-' + aNo);
  if (modalBtn) modalBtn.textContent = n > 0 ? '📂 Notlar (' + n + ')' : '📁 Notlar';
}

function _cokluNotPanelRender(sNo, aNo, panelIc, notBtn) {
  panelIc.innerHTML = '';
  const notlar = ayetNotlariniGetir(sNo, aNo);

  // Mevcut notlar — her biri klasör kartı
  notlar.forEach((n, idx) => {
    const kart = document.createElement('div');
    kart.style.cssText = 'border-bottom:1px solid var(--border);';

    const hdr = document.createElement('div');
    hdr.style.cssText = 'display:flex;align-items:center;padding:9px 12px;gap:8px;cursor:pointer;background:var(--paper2);user-select:none;';

    const klasorIkon = document.createElement('span');
    klasorIkon.style.cssText = 'font-size:16px;flex-shrink:0;';
    klasorIkon.textContent = '📁';

    const isimEl = document.createElement('div');
    isimEl.style.cssText = 'flex:1;font-family:"Playfair Display",serif;font-size:13px;font-weight:600;color:var(--ink);';
    isimEl.textContent = n.isim || ('Klasör ' + (idx + 1));

    const onizEl = document.createElement('div');
    onizEl.style.cssText = 'font-size:11px;color:var(--muted);max-width:100px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;';
    onizEl.textContent = (n.icerik || '').substring(0, 28) + ((n.icerik||'').length > 28 ? '…' : '');

    const silBtn = document.createElement('button');
    silBtn.style.cssText = 'padding:2px 8px;background:none;border:1px solid #f0c0b8;border-radius:5px;color:var(--rust);font-size:11px;cursor:pointer;flex-shrink:0;';
    silBtn.textContent = 'Sil';
    silBtn.onclick = (e) => {
      e.stopPropagation();
      if (!confirm('"' + (n.isim || 'Klasör') + '" silinsin mi?')) return;
      const arr = ayetNotlariniGetir(sNo, aNo);
      arr.splice(idx, 1);
      if (arr.length === 0) localStorage.removeItem('an_' + sNo + '_' + aNo);
      else localStorage.setItem('an_' + sNo + '_' + aNo, JSON.stringify(arr));
      statGuncelle();
      _cokluNotPanelRender(sNo, aNo, panelIc, notBtn);
      _ayetNotBtnGuncelle(notBtn, sNo, aNo);
      const sdot = document.getElementById('sdot-' + sNo);
      if (sdot) sdot.classList.toggle('var', sureNotVarMi(sNo));
    };

    hdr.appendChild(klasorIkon);
    hdr.appendChild(isimEl);
    hdr.appendChild(onizEl);
    hdr.appendChild(silBtn);
    kart.appendChild(hdr);

    const ic = document.createElement('div');
    ic.style.cssText = 'display:none;padding:12px 14px;border-top:1px solid var(--border);background:var(--paper);';

    hdr.onclick = () => {
      const acik = ic.style.display === 'none';
      ic.style.display = acik ? 'block' : 'none';
      klasorIkon.textContent = acik ? '📂' : '📁';
      onizEl.style.display = acik ? 'none' : '';

      if (acik && ic.children.length === 0) {
        const isimDuz = document.createElement('input');
        isimDuz.style.cssText = 'width:100%;padding:7px 10px;border:1px solid var(--border);border-radius:7px;background:var(--paper2);font-family:"Source Serif 4",serif;font-size:13px;color:var(--text);outline:none;box-sizing:border-box;margin-bottom:8px;';
        isimDuz.placeholder = 'Klasör adı';
        isimDuz.value = n.isim || '';

        // OKUMA MODU — büyük yazı, tıklayınca düzenleme açılır
        const okumaMeyinIC = document.createElement('div');
        okumaMeyinIC.className = 'not-okuma-metin';
        okumaMeyinIC.style.cssText = 'padding:6px 0 12px;border-bottom:1px solid var(--border);margin-bottom:8px;cursor:text;min-height:40px;';
        okumaMeyinIC.title = 'Düzenlemek için tıkla';
        if (n.icerik && n.icerik.trim()) {
          okumaMeyinIC.appendChild(atifMetniParsele(n.icerik));
        } else {
          okumaMeyinIC.innerHTML = '<span style="color:var(--muted);font-style:italic;font-size:13px;">Not içeriği yok…</span>';
        }

        const ta = document.createElement('textarea');
        ta.className = 'inline-not-textarea';
        ta.placeholder = 'Not içeriği… [[2:255]] ile âyet atıfı ekleyebilirsiniz';
        ta.value = n.icerik || '';
        ta.style.marginBottom = '6px';
        ta.style.display = 'none';

        let icDuzenlemeAcik = false;
        okumaMeyinIC.addEventListener('click', (e) => {
          if (e.target.classList.contains('atif-link')) return;
          if (!icDuzenlemeAcik) {
            icDuzenlemeAcik = true;
            okumaMeyinIC.style.display = 'none';
            ta.style.display = 'block';
            ta.style.height = 'auto';
            ta.style.height = Math.max(70, ta.scrollHeight) + 'px';
            ta.focus();
            icDuzenleBtn.textContent = '👁 Önizle';
          }
        });

        ta.addEventListener('input', () => {
          ta.style.height = 'auto';
          ta.style.height = Math.max(70, ta.scrollHeight) + 'px';
        });

        const icDuzenleBtn = document.createElement('button');
        icDuzenleBtn.className = 'cnot-yeni-btn';
        icDuzenleBtn.style.cssText = 'background:none;border:1.5px solid var(--border);color:var(--text);margin-top:0;margin-bottom:6px;';
        icDuzenleBtn.textContent = '✏️ Düzenle';
        icDuzenleBtn.onclick = () => {
          icDuzenlemeAcik = !icDuzenlemeAcik;
          if (icDuzenlemeAcik) {
            okumaMeyinIC.style.display = 'none';
            ta.style.display = 'block';
            ta.style.height = 'auto';
            ta.style.height = Math.max(70, ta.scrollHeight) + 'px';
            ta.focus();
            icDuzenleBtn.textContent = '👁 Önizle';
          } else {
            ta.style.display = 'none';
            okumaMeyinIC.style.display = 'block';
            okumaMeyinIC.innerHTML = '';
            if (ta.value.trim()) okumaMeyinIC.appendChild(atifMetniParsele(ta.value));
            else okumaMeyinIC.innerHTML = '<span style="color:var(--muted);font-style:italic;font-size:13px;">Not içeriği yok…</span>';
            icDuzenleBtn.textContent = '✏️ Düzenle';
          }
        };

        const prev = document.createElement('div');
        prev.style.display = 'none';

        const kaydet = document.createElement('button');
        kaydet.className = 'cnot-yeni-btn';
        kaydet.style.marginTop = '6px';
        kaydet.textContent = '✓ Kaydet';
        kaydet.onclick = () => {
          const yeniIcerik = ta.value.trim();
          const arr2 = ayetNotlariniGetir(sNo, aNo);
          arr2[idx].icerik = yeniIcerik;
          arr2[idx].isim = isimDuz.value.trim() || arr2[idx].isim || ('Klasör ' + (idx + 1));
          localStorage.setItem('an_' + sNo + '_' + aNo, JSON.stringify(arr2));
          statGuncelle();
          // Okuma moduna dön
          icDuzenlemeAcik = false;
          ta.style.display = 'none';
          okumaMeyinIC.style.display = 'block';
          okumaMeyinIC.innerHTML = '';
          if (yeniIcerik) okumaMeyinIC.appendChild(atifMetniParsele(yeniIcerik));
          else okumaMeyinIC.innerHTML = '<span style="color:var(--muted);font-style:italic;font-size:13px;">Not içeriği yok…</span>';
          icDuzenleBtn.textContent = '✏️ Düzenle';
          _cokluNotPanelRender(sNo, aNo, panelIc, notBtn);
          _ayetNotBtnGuncelle(notBtn, sNo, aNo);
          if (document.getElementById('notlar-modal').classList.contains('open')) {
            notlarModalIcDoldur(sNo, aNo);
          }
        };

        ic.appendChild(isimDuz);
        ic.appendChild(okumaMeyinIC);
        ic.appendChild(ta);
        ic.appendChild(prev);
        ic.appendChild(icDuzenleBtn);
        ic.appendChild(kaydet);
      }
    };

    kart.appendChild(ic);
    panelIc.appendChild(kart);
  });

  // Yeni klasör formu
  const form = document.createElement('div');
  form.style.cssText = 'padding:10px 12px;' + (notlar.length > 0 ? 'border-top:1px solid var(--border);' : '');

  const formBaslik = document.createElement('div');
  formBaslik.style.cssText = 'display:flex;align-items:center;gap:6px;font-size:11px;font-weight:700;color:var(--muted);letter-spacing:0.8px;text-transform:uppercase;margin-bottom:8px;';
  formBaslik.innerHTML = '<span style="font-size:14px;">📁</span>' + (notlar.length === 0 ? 'Yeni Klasör' : '+ Yeni Klasör');
  form.appendChild(formBaslik);

  const isimInp = document.createElement('input');
  isimInp.style.cssText = 'width:100%;padding:7px 10px;border:1px solid var(--border);border-radius:7px;background:var(--paper2);font-family:"Source Serif 4",serif;font-size:13px;color:var(--text);outline:none;box-sizing:border-box;margin-bottom:8px;';
  isimInp.placeholder = 'Klasör adı (ör: Kişisel, Tefsir, Hadis…)';
  form.appendChild(isimInp);

  const ta2 = document.createElement('textarea');
  ta2.className = 'inline-not-textarea';
  ta2.placeholder = 'Notunuzu yazın… [[2:255]] ile âyet atıfı ekleyebilirsiniz';
  ta2.style.marginBottom = '6px';
  ta2.addEventListener('input', () => {
    ta2.style.height = 'auto';
    ta2.style.height = Math.max(70, ta2.scrollHeight) + 'px';
    onizlemeGuncelle(ta2.value, prev2);
  });
  form.appendChild(ta2);

  const prev2 = document.createElement('div');
  prev2.className = 'not-onizleme-wrap';
  prev2.style.display = 'none';
  form.appendChild(prev2);

  const kaydetBtn = document.createElement('button');
  kaydetBtn.className = 'cnot-yeni-btn';
  kaydetBtn.style.marginTop = '4px';
  kaydetBtn.textContent = '📁 Klasörü Kaydet';
  kaydetBtn.onclick = () => {
    const icerik = ta2.value.trim();
    if (!icerik) { ta2.style.borderColor = 'var(--rust)'; ta2.focus(); return; }
    ta2.style.borderColor = '';
    const arr = ayetNotlariniGetir(sNo, aNo);
    arr.push({ isim: isimInp.value.trim() || ('Klasör ' + (arr.length + 1)), icerik, tarih: new Date().toLocaleDateString('tr-TR') });
    localStorage.setItem('an_' + sNo + '_' + aNo, JSON.stringify(arr));
    statGuncelle();
    _cokluNotPanelRender(sNo, aNo, panelIc, notBtn);
    _ayetNotBtnGuncelle(notBtn, sNo, aNo);
    // Notlar modal butonunu güncelle
    const mBtn = document.getElementById('notlar-modal-btn-' + sNo + '-' + aNo);
    if (mBtn) mBtn.textContent = '📂 Notlar (' + arr.length + ')';
    const sdot = document.getElementById('sdot-' + sNo);
    if (sdot) sdot.classList.add('var');
  };
  form.appendChild(kaydetBtn);
  panelIc.appendChild(form);
}

//  AYET DETAY MODAL
// ════════════════════════════════════════
let modalSNo = null, modalANo = null;

function ayetDetayAc(sNo, aNo){
  // Açık olan diğer modalleri kapat
  document.getElementById('notlar-modal').classList.remove('open');
  document.getElementById('ceviri-modal').classList.remove('open');

  modalSNo = sNo; modalANo = aNo;
  const sure = SURELER[sNo-1];
  document.getElementById('modal-baslik').textContent =
    sure.isim + ' ' + sNo + ':' + aNo;
  document.getElementById('modal-ic').innerHTML =
    '<div class="yukleniyor"><div class="spin"></div>Yükleniyor…</div>';
  document.getElementById('modal').classList.add('open');
  document.body.style.overflow = 'hidden';

  const cacheKey = sNo+':'+aNo;
  if(onizlemeCache[cacheKey]){
    modalIcDoldur(sNo, aNo, onizlemeCache[cacheKey].ar, onizlemeCache[cacheKey].meal, onizlemeCache[cacheKey].dipnotlar || []);
    return;
  }

  // Sadece sizin GitHub'dan yüklediğiniz Arapça ve seçili meal yazarı — dış API'ye gidilmez.
  const ozelArData = _ozelArapcaGetir(sNo);
  const ozelAyet = ozelArData ? ozelArData.find(x => x.verse === aNo) : null;
  const seciliIsim = _seciliMealYazariGetir();
  const mealVeri = seciliIsim ? _ozelCeviriGetir(seciliIsim, sNo, aNo) : null;

  const ar = ozelAyet ? ozelAyet.arabic : '';
  const meal = mealVeri ? mealVeri.text : '';
  const dipnotlar = mealVeri ? (mealVeri.footnotes || []) : [];
  onizlemeCache[cacheKey] = {ar, meal, dipnotlar};
  const onEl = document.getElementById('oniz-'+sNo+'-'+aNo);
  if(onEl) onEl.textContent = (ar ? ar.substring(0,30)+'…' : 'Arapça yüklenmedi');
  modalIcDoldur(sNo, aNo, ar || '(Arapça yüklenmedi)', meal || '(Meal yüklenmedi)', dipnotlar);
}

function modalIcDoldur(sNo, aNo, ar, meal, dipnotlar){
  dipnotlar = dipnotlar || [];
  const ic = document.getElementById('modal-ic');
  ic.innerHTML = '';

  // Besmele: modal'da gösterilmiyor (âyet içinde zaten var)

  const arKutu = document.createElement('div');
  arKutu.className = 'arapca-kutu';

  const arMetin = document.createElement('div');
  arMetin.className = 'arapca-metin';
  arMetin.textContent = ar;

  const noDekor = document.createElement('div');
  noDekor.className = 'ayet-no-dekor';
  const noSpan = document.createElement('span');
  const arapcaRakam = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
  noSpan.textContent = arapcaRakam(aNo);
  noDekor.appendChild(noSpan);
  arKutu.appendChild(arMetin);
  arKutu.appendChild(noDekor);
  ic.appendChild(arKutu);

  const mealKutu = document.createElement('div');
  mealKutu.className = 'meal-kutu';
  const mEtiket = document.createElement('div');
  mEtiket.className = 'etiket';
  mEtiket.textContent = (_seciliMealYazariGetir() || 'Meal') + ' Meali';
  mealKutu.appendChild(mEtiket);

  const mMetin = document.createElement('div');
  mMetin.className = 'meal-metin';

  // Dipnot numaralarını tıklanabilir yap (üstsimge rakamlar dahil)
  if (dipnotlar.length > 0) {
    const parcalar = _dipnotParcalariniAyir(meal || '');
    parcalar.forEach(p => {
      if (p.tip === 'dipnot') {
        const dipNo = p.no;
        const link = document.createElement('button');
        link.className = 'dipnot-ref-btn';
        link.textContent = '[' + dipNo + ']';
        link.dataset.dipno = dipNo;
        link.onclick = (e) => { e.stopPropagation(); _modalDipnotToggle(dipNo); };
        mMetin.appendChild(link);
      } else if (p.deger) {
        mMetin.appendChild(document.createTextNode(p.deger));
      }
    });
  } else {
    mMetin.textContent = meal;
  }

  mealKutu.appendChild(mMetin);

  // Modal dipnot kutuları
  if (dipnotlar.length > 0) {
    const dipWrap = document.createElement('div');
    dipWrap.id = 'modal-dipnot-wrap';
    dipWrap.style.cssText = 'margin-top:6px;';
    dipnotlar.forEach(dn => {
      const kutu = document.createElement('div');
      kutu.className = 'dipnot-kutu';
      kutu.id = 'modal-dipnot-' + dn.number;
      kutu.style.cssText = 'display:none;background:var(--paper2);border-left:3px solid var(--gold);border-radius:0 8px 8px 0;padding:10px 12px;margin:4px 0;font-size:12px;color:var(--ink);line-height:1.7;animation:fadeIn 0.15s ease;';
      const mdNumEl = document.createElement('span');
      mdNumEl.style.cssText = 'font-weight:700;color:var(--gold);margin-right:6px;';
      mdNumEl.textContent = '[' + dn.number + ']';
      kutu.appendChild(mdNumEl);
      kutu.appendChild(atifMetniParsele(dn.text || ''));
      dipWrap.appendChild(kutu);
    });
    mealKutu.appendChild(dipWrap);
  }

  ic.appendChild(mealKutu);

  // Atıf Zinciri — bu âyete başka yerlerden yapılan atıflar
  const atiflar = _atifZinciriGetir(sNo, aNo);
  if (atiflar.length > 0) {
    const atifKutu = document.createElement('div');
    atifKutu.style.cssText = 'margin:0 16px 16px;';

    const atifBaslik = document.createElement('div');
    atifBaslik.style.cssText = `
      display:flex;align-items:center;gap:8px;
      padding:10px 14px;
      background:var(--paper2);
      border-radius:10px 10px 0 0;
      border:1px solid var(--border);
      border-bottom:none;
      cursor:pointer;
      user-select:none;
    `;
    atifBaslik.innerHTML = `
      <span style="font-size:16px;">🔗</span>
      <span style="font-family:'Playfair Display',serif;font-size:13px;font-weight:700;color:var(--ink);flex:1;">
        Atıf Zinciri
      </span>
      <span style="font-size:11px;font-weight:700;color:var(--gold);
        background:var(--gold2);padding:2px 8px;border-radius:10px;">
        ${atiflar.length}
      </span>
      <span style="font-size:16px;color:var(--muted);transition:transform 0.2s;" id="atif-chev-${sNo}_${aNo}">›</span>
    `;

    const atifIc = document.createElement('div');
    atifIc.style.cssText = 'display:none;border:1px solid var(--border);border-top:none;border-radius:0 0 10px 10px;overflow:hidden;';

    atiflar.forEach((a, idx) => {
      const satir = document.createElement('div');
      satir.style.cssText = `
        display:flex;align-items:center;gap:10px;
        padding:10px 14px;
        background:var(--paper);
        ${idx < atiflar.length - 1 ? 'border-bottom:1px solid var(--border);' : ''}
        cursor:pointer;transition:background 0.1s;
      `;

      const tipIkon = a.tip === 'not' ? '📝' : '🔗';
      const renkClass = a.tip === 'not' ? 'var(--gold)' : 'var(--teal)';

      satir.innerHTML = `
        <div style="width:32px;height:32px;border-radius:8px;
          background:${renkClass}20;border:1px solid ${renkClass}40;
          display:flex;align-items:center;justify-content:center;
          font-size:15px;flex-shrink:0;">${tipIkon}</div>
        <div style="flex:1;min-width:0;">
          <div style="font-size:12px;font-weight:700;color:${renkClass};margin-bottom:2px;">
            ${a.sure} ${a.kaynak} — ${a.isim}
          </div>
          ${a.ozet ? `<div style="font-size:11px;color:var(--muted);line-height:1.5;
            white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${a.ozet}</div>` : ''}
        </div>
        <span style="font-size:16px;color:var(--muted);">›</span>
      `;

      satir.addEventListener('mouseenter', () => satir.style.background = 'var(--paper2)');
      satir.addEventListener('mouseleave', () => satir.style.background = 'var(--paper)');
      satir.onclick = () => {
        document.getElementById('modal').classList.remove('open');
        document.body.style.overflow = '';
        setTimeout(() => ayetDetayAc(a.sNo, a.aNo), 150);
      };

      atifIc.appendChild(satir);
    });

    atifBaslik.onclick = () => {
      const acik = atifIc.style.display === 'none';
      atifIc.style.display = acik ? 'block' : 'none';
      const chev = document.getElementById('atif-chev-' + sNo + '_' + aNo);
      if (chev) chev.style.transform = acik ? 'rotate(90deg)' : '';
    };

    atifKutu.appendChild(atifBaslik);
    atifKutu.appendChild(atifIc);
    ic.appendChild(atifKutu);
  }

  // Buton satırı: Çeviriler
  ic.appendChild(ayetButonSatiri(sNo, aNo));

  // Modal'da da çoklu not alanı
  ic.appendChild(notAlaniOlustur(sNo, aNo, 'modal', 't'));

  const spacer = document.createElement('div');
  spacer.style.height = '20px';
  ic.appendChild(spacer);
}

function notKaydet(sNo, aNo, tip, val, badge){
  const key = notKey(sNo, aNo, tip);
  if(val.trim()) localStorage.setItem(key, val);
  else localStorage.removeItem(key);

  const sdot = document.getElementById('sdot-'+sNo);
  if(sdot) sdot.classList.toggle('var', sureNotVarMi(sNo));

  statGuncelle();
  if(badge){ badge.style.display='inline'; setTimeout(()=>badge.style.display='none',1500); }
}

function modalKapat(e){
  if(e && e.target !== document.getElementById('modal')) return;
  document.getElementById('modal').classList.remove('open');
  document.body.style.overflow = '';
  modalSNo = null; modalANo = null;
}

// ════════════════════════════════════════
//  KÜMELER
// ════════════════════════════════════════
function _kumeSureDoldur() {
  // Tüm sure select'lerini SURELER ile doldur
  document.querySelectorAll('.k-sure-sel').forEach(sel => {
    if (sel.options.length > 1) return;
    SURELER.forEach((s, i) => {
      const opt = document.createElement('option');
      opt.value = i + 1;
      opt.textContent = (i + 1) + '. ' + s.isim;
      sel.appendChild(opt);
    });
  });
}

function kumeAyetSatirEkle() {
  const wrap = document.getElementById('k-ayetler-wrap');
  const idx = wrap.children.length;
  const satir = document.createElement('div');
  satir.className = 'form-row k-ayet-satir';
  satir.dataset.idx = idx;
  satir.innerHTML = `
    <select class="finput k-sure-sel" style="flex:1.2;"><option value="">Sûre seç…</option></select>
    <input class="finput k-bas-inp" placeholder="Baş" type="number" min="1" style="flex:0.7;">
    <input class="finput k-bit-inp" placeholder="Bit" type="number" min="1" style="flex:0.7;">
    <button onclick="kumeAyetSatirSil(this)" style="padding:7px 10px;background:none;border:1px solid var(--border);border-radius:7px;color:var(--muted);cursor:pointer;font-size:14px;">✕</button>`;
  wrap.appendChild(satir);
  _kumeSureDoldur();
}

function kumeAyetSatirSil(btn) {
  const satir = btn.closest('.k-ayet-satir');
  const wrap = document.getElementById('k-ayetler-wrap');
  if (wrap.children.length <= 1) { alert('En az bir âyet aralığı gerekli.'); return; }
  satir.remove();
}

function kumeKaydet(){
  const konu = document.getElementById('k-konu').value.trim();
  if(!konu){ alert('Lütfen konu adı girin.'); return; }

  const satirlar = document.querySelectorAll('.k-ayet-satir');
  const ayetAraliklari = [];
  let hata = false;
  satirlar.forEach(satir => {
    const sNo = parseInt(satir.querySelector('.k-sure-sel').value);
    const bas = parseInt(satir.querySelector('.k-bas-inp').value);
    const bit = parseInt(satir.querySelector('.k-bit-inp').value);
    if (!sNo || !bas || !bit) { hata = true; return; }
    if (sNo < 1 || sNo > 114) { hata = true; return; }
    ayetAraliklari.push({ sure: sNo, bas, bit });
  });

  if (hata || ayetAraliklari.length === 0) { alert('Lütfen tüm âyet aralıklarını doldurun.'); return; }

  const liste = JSON.parse(localStorage.getItem('kumeler')||'[]');
  // Çoklu sure desteği: ilk aralığı ana bilgi olarak tut, tümünü de kaydet
  const ilk = ayetAraliklari[0];
  liste.push({
    konu,
    sure: ilk.sure, bas: ilk.bas, bit: ilk.bit,
    ayetler: ayetAraliklari,
    tarih: new Date().toLocaleDateString('tr-TR')
  });
  localStorage.setItem('kumeler', JSON.stringify(liste));

  document.getElementById('k-konu').value = '';
  const wrap = document.getElementById('k-ayetler-wrap');
  wrap.innerHTML = `<div class="form-row k-ayet-satir" data-idx="0">
    <select class="finput k-sure-sel" style="flex:1.2;"><option value="">Sûre seç…</option></select>
    <input class="finput k-bas-inp" placeholder="Baş" type="number" min="1" style="flex:0.7;">
    <input class="finput k-bit-inp" placeholder="Bit" type="number" min="1" style="flex:0.7;">
    <button onclick="kumeAyetSatirSil(this)" style="padding:7px 10px;background:none;border:1px solid var(--border);border-radius:7px;color:var(--muted);cursor:pointer;font-size:14px;">✕</button>
  </div>`;
  _kumeSureDoldur();
  kumeListesiRender();
  statGuncelle();
}

function kumeListesiRender(){
  const wrap = document.getElementById('kume-listesi');
  const liste = JSON.parse(localStorage.getItem('kumeler')||'[]');

  if(liste.length===0){
    wrap.innerHTML = '<div class="bos-durum"><div class="ic">📂</div>Henüz küme oluşturmadınız.</div>';
    return;
  }

  wrap.innerHTML = '';
  liste.forEach((k,i)=>{
    const sure = SURELER[k.sure-1];
    const kDiv = document.createElement('div');
    kDiv.className = 'kume-klasor';

    const hdr = document.createElement('div');
    hdr.className = 'kk-header';
    hdr.onclick = () => kDiv.classList.toggle('open');

    const icon = document.createElement('div');
    icon.className = 'kk-icon';
    icon.textContent = '📂';

    const bilgi = document.createElement('div');
    bilgi.className = 'kk-bilgi';

    const baslik = document.createElement('div');
    baslik.className = 'kk-baslik';
    baslik.textContent = k.konu;

    const ref = document.createElement('div');
    ref.className = 'kk-ref';
    if (k.ayetler && k.ayetler.length > 1) {
      ref.textContent = k.ayetler.length + ' aralık  ·  ' + (k.tarih || '');
    } else {
      ref.textContent = (sure?sure.isim:'?')+' '+k.sure+':'+k.bas+'–'+k.bit + (k.tarih ? '  ·  '+k.tarih : '');
    }

    bilgi.appendChild(baslik); bilgi.appendChild(ref);

    const actions = document.createElement('div');
    actions.className = 'kk-actions';

    const okuBtn = document.createElement('button');
    okuBtn.className = 'kk-btn kk-oku';
    okuBtn.textContent = '▶ Oku';
    okuBtn.onclick = (e) => { e.stopPropagation(); kumeOku(i); };

    const silBtn = document.createElement('button');
    silBtn.className = 'kk-btn kk-sil';
    silBtn.textContent = 'Sil';
    silBtn.onclick = (e) => { e.stopPropagation(); kumeSil(i); };

    actions.appendChild(okuBtn); actions.appendChild(silBtn);

    const chevIcon = document.createElement('span');
    chevIcon.className = 'kk-chev';
    chevIcon.textContent = '▾';
    chevIcon.style.cssText = 'color:var(--muted);font-size:14px;transition:transform 0.2s;flex-shrink:0;margin-left:4px;';

    hdr.appendChild(icon); hdr.appendChild(bilgi); hdr.appendChild(actions); hdr.appendChild(chevIcon);
    kDiv.appendChild(hdr);

    const ic = document.createElement('div');
    ic.className = 'kk-ic';
    let notSayisi = 0;
    for(let a=k.bas; a<=k.bit; a++) if(notVarMi(k.sure,a)) notSayisi++;
    ic.innerHTML = '<div style="font-size:13px;color:var(--muted)">'+(k.bit-k.bas+1)+' âyet  ·  '+notSayisi+' not</div>';
    kDiv.appendChild(ic);

    wrap.appendChild(kDiv);
  });
}

function kumeSil(i){
  if(!confirm('Bu küme silinsin mi?')) return;
  const liste = JSON.parse(localStorage.getItem('kumeler')||'[]');
  liste.splice(i,1);
  localStorage.setItem('kumeler', JSON.stringify(liste));
  kumeListesiRender();
  statGuncelle();
}

function kumeOku(i){
  const liste = JSON.parse(localStorage.getItem('kumeler')||'[]');
  kumeOkuDirekt(liste[i]);
}

// ════════════════════════════════════════
//  FAB
// ════════════════════════════════════════
window.addEventListener('scroll', ()=>{
  document.getElementById('fab').classList.toggle('goster', window.scrollY>300);
});

// ════════════════════════════════════════
//  NOTLAR EKRANI — Atıf linkleri ile
// ════════════════════════════════════════
function notlarAramaYap(q) {
  const aranan = (q || '').toLowerCase().trim();
  // Tüm not bloklarını filtrele
  const gruplar = document.querySelectorAll('.notlar-sure-grup');
  let hicSonuc = true;
  gruplar.forEach(grup => {
    let grupGoster = false;
    grup.querySelectorAll('.notlar-not-blok').forEach(blok => {
      const metin = blok.textContent.toLowerCase();
      const esles = !aranan || metin.includes(aranan);
      blok.style.display = esles ? '' : 'none';
      if (esles) { grupGoster = true; hicSonuc = false; }
    });
    grup.style.display = grupGoster ? '' : 'none';
    if (grupGoster && aranan) grup.classList.add('open');
  });
  const bos = document.getElementById('notlar-arama-bos');
  if (bos) bos.style.display = hicSonuc && aranan ? 'block' : 'none';
}

// ════════════════════════════════════════
//  NOT OKUMA MODU YAZI BOYUTU
// ════════════════════════════════════════
const NOT_OKUMA_ADIM = [13, 15, 17, 20, 24];
const NOT_OKUMA_ETIKET = ['XS', 'S', 'M', 'L', 'XL'];
let aktifNotOkumaIdx = parseInt(localStorage.getItem('notOkumaFs') || '2');

function notOkumaFsBoyutDegistir(yon) {
  aktifNotOkumaIdx = Math.max(0, Math.min(NOT_OKUMA_ADIM.length - 1, aktifNotOkumaIdx + yon));
  localStorage.setItem('notOkumaFs', aktifNotOkumaIdx);
  _notOkumaFsUygula();
}

function _notOkumaFsUygula() {
  const boyut = NOT_OKUMA_ADIM[aktifNotOkumaIdx];
  document.documentElement.style.setProperty('--not-okuma-fs', boyut + 'px');
  const etiket = NOT_OKUMA_ETIKET[aktifNotOkumaIdx];
  document.querySelectorAll('#not-okuma-fs-goster').forEach(g => g.textContent = etiket);
  const fsEl = document.getElementById('not-fs-goster');
  if (fsEl) fsEl.textContent = boyut + 'px';
}

_notOkumaFsUygula();

// ════════════════════════════════════════
//  NOTLAR YAZI BOYUTU
// ════════════════════════════════════════
const NOTLAR_BOYUT_ADIM = [13, 15, 17, 20, 24];
const NOTLAR_BOYUT_ETIKET = ['XS', 'S', 'M', 'L', 'XL'];
let aktifNotlarBoyut = parseInt(localStorage.getItem('notlarYaziBoyut') || '1');

function notlarYaziBoyutuDegistir(yon) {
  aktifNotlarBoyut = Math.max(0, Math.min(NOTLAR_BOYUT_ADIM.length - 1, aktifNotlarBoyut + yon));
  localStorage.setItem('notlarYaziBoyut', aktifNotlarBoyut);
  _notlarBoyutUygula();
}

function _notlarBoyutUygula() {
  const boyut = NOTLAR_BOYUT_ADIM[aktifNotlarBoyut];
  document.documentElement.style.setProperty('--notlar-fs', boyut + 'px');
  const g = document.getElementById('notlar-yazi-goster');
  if (g) g.textContent = NOTLAR_BOYUT_ETIKET[aktifNotlarBoyut];
}

// Sayfa açılınca uygula
_notlarBoyutUygula();

function notlarEkraniRender(){
  const liste  = document.getElementById('notlar-liste');
  const bosMsg = document.getElementById('notlar-bos');
  liste.innerHTML = '';

  const notlar = {};

  // Eski tek not sistemi (t_ ve d_)
  for(let key in localStorage){
    const m = key.match(/^([td])_(\d+)_(\d+)$/);
    if(!m) continue;
    const tip=m[1], sNo=parseInt(m[2]), aNo=parseInt(m[3]);
    const k=sNo+':'+aNo;
    if(!notlar[k]) notlar[k]={sNo,aNo,notListesi:[]};
    notlar[k][tip]=localStorage.getItem(key);
  }

  // Yeni çoklu not sistemi (an_)
  for(let key in localStorage){
    const m = key.match(/^an_(\d+)_(\d+)$/);
    if(!m) continue;
    const sNo=parseInt(m[1]), aNo=parseInt(m[2]);
    const k=sNo+':'+aNo;
    if(!notlar[k]) notlar[k]={sNo,aNo};
    try {
      notlar[k].notListesi = JSON.parse(localStorage.getItem(key)) || [];
    } catch(e) { notlar[k].notListesi = []; }
  }

  const anahtarlar=Object.keys(notlar);
  if(anahtarlar.length===0){ bosMsg.style.display='block'; return; }
  bosMsg.style.display='none';

  const sureGruplari={};
  anahtarlar.forEach(k=>{
    const n=notlar[k];
    if(!sureGruplari[n.sNo]) sureGruplari[n.sNo]=[];
    sureGruplari[n.sNo].push(n);
  });

  Object.keys(sureGruplari).map(Number).sort((a,b)=>a-b).forEach(sNo=>{
    const sure=SURELER[sNo-1];
    if(!sure) return;
    const ayetler=sureGruplari[sNo].sort((a,b)=>a.aNo-b.aNo);

    const grup=document.createElement('div');
    grup.className='notlar-sure-grup';

    const baslik=document.createElement('div');
    baslik.className='notlar-sure-baslik';
    baslik.onclick=()=>grup.classList.toggle('open');
    baslik.innerHTML=`
      <div class="notlar-sure-no">${sNo}</div>
      <div class="notlar-sure-isim">${sure.isim}</div>
      <span class="notlar-sure-sayi">${ayetler.length} not</span>
      <span class="notlar-sure-chevron">▾</span>`;
    grup.appendChild(baslik);

    const ic=document.createElement('div');
    ic.className='notlar-sure-ic';

    const tematikler=TEMATIK[sNo]||[];
    const konuSirasi=[];
    const konuGruplari={};

    ayetler.forEach(n=>{
      let konuAdi='Diğer';
      for(const b of tematikler){
        if(n.aNo>=b.bas && n.aNo<=b.bit){ konuAdi=b.konu; break; }
      }
      if(!konuGruplari[konuAdi]){
        konuGruplari[konuAdi]=[];
        konuSirasi.push(konuAdi);
      }
      konuGruplari[konuAdi].push(n);
    });

    konuSirasi.forEach(konuAdi=>{
      const konuNolar=konuGruplari[konuAdi];

      const konuGrup=document.createElement('div');
      konuGrup.className='notlar-konu-grup';

      const konuBas=document.createElement('div');
      konuBas.className='notlar-konu-baslik';
      konuBas.onclick=()=>konuGrup.classList.toggle('open');
      konuBas.innerHTML=`
        <span class="notlar-konu-ikon">📂</span>
        <span class="notlar-konu-metin">${konuAdi}</span>
        <span class="notlar-konu-sayi">${konuNolar.length}</span>
        <span class="notlar-konu-chevron">▾</span>`;
      konuGrup.appendChild(konuBas);

      const konuIc=document.createElement('div');
      konuIc.className='notlar-konu-ic';

      konuNolar.forEach(n=>{
        const kart=document.createElement('div');
        kart.className='notlar-ayet-kart';
        // Not içerikleri kapalı başlar
        let kartAcik = false;

        const ayBas=document.createElement('div');
        ayBas.className='notlar-ayet-baslik';
        ayBas.style.cursor = 'pointer';

        const noCircle=document.createElement('div');
        noCircle.className='notlar-ayet-no';
        noCircle.textContent=n.aNo;

        // Ayet ismine tıklayınca modal açılır
        const arOniz=document.createElement('div');
        arOniz.className='notlar-ayet-ar';
        arOniz.style.cursor = 'pointer';
        arOniz.title = sure.isim + ' ' + sNo + ':' + n.aNo + ' — Âyeti görüntüle';
        const ck=sNo+':'+n.aNo;
        arOniz.textContent=onizlemeCache[ck]?onizlemeCache[ck].ar.substring(0,40)+'…':'← ' + sure.isim + ' ' + sNo + ':' + n.aNo + ' →';
        arOniz.onclick=()=>ayetDetayAc(sNo,n.aNo);

        // Hover efekti
        arOniz.addEventListener('mouseenter', () => { arOniz.style.opacity = '0.7'; });
        arOniz.addEventListener('mouseleave', () => { arOniz.style.opacity = '1'; });

        const gitBtn=document.createElement('button');
        gitBtn.className='notlar-git-btn';
        gitBtn.textContent='→ Git';
        gitBtn.onclick=()=>ayetDetayAc(sNo,n.aNo);

        ayBas.appendChild(noCircle); ayBas.appendChild(arOniz); ayBas.appendChild(gitBtn);
        kart.appendChild(ayBas);

        // Not metinleri — kapalı başlar, ayBas tıklanınca açılır
        const notlarIc = document.createElement('div');
        notlarIc.className = 'notlar-icerik-wrap'; // gizli başlar
        ayBas.onclick = () => {
          kartAcik = !kartAcik;
          notlarIc.style.display = kartAcik ? 'block' : 'none';
          ayBas.querySelector('.notlar-ayet-chevron').textContent = kartAcik ? '▾' : '›';
        };

        // Yeni çoklu not sistemi — klasör görünümü
        if (n.notListesi && n.notListesi.length > 0) {
          n.notListesi.forEach((not, ni) => {
            const blok = document.createElement('div');
            blok.className = 'notlar-not-blok';
            blok.style.cssText = 'cursor:pointer;';

            const etiket = document.createElement('div');
            etiket.className = 'notlar-not-etiket';
            etiket.style.cssText = 'display:flex;align-items:center;gap:6px;';
            const ikon = document.createElement('span');
            ikon.textContent = '📁';
            ikon.style.fontSize = '14px';
            const isimSpan = document.createElement('span');
            isimSpan.textContent = not.isim || ('Klasör ' + (ni + 1));
            etiket.appendChild(ikon);
            etiket.appendChild(isimSpan);

            const metin = document.createElement('div');
            metin.className = 'notlar-not-metin';
            metin.style.display = 'none';
            metin.appendChild(atifMetniParsele(not.icerik || ''));

            etiket.onclick = () => {
              const acik = metin.style.display === 'none';
              metin.style.display = acik ? 'block' : 'none';
              ikon.textContent = acik ? '📂' : '📁';
            };

            blok.appendChild(etiket);
            blok.appendChild(metin);
            notlarIc.appendChild(blok);
          });
        }

        // Eski tek not sistemi (geriye dönük uyumluluk)
        if(n.t){
          const blok=document.createElement('div');
          blok.className='notlar-not-blok';
          blok.style.cssText='cursor:pointer;';
          const etiket = document.createElement('div');
          etiket.className = 'notlar-not-etiket';
          etiket.style.cssText='display:flex;align-items:center;gap:6px;';
          const ikon2 = document.createElement('span');
          ikon2.textContent = '📁';
          ikon2.style.fontSize = '14px';
          const isimSpan2 = document.createElement('span');
          isimSpan2.textContent = 'Not';
          etiket.appendChild(ikon2);
          etiket.appendChild(isimSpan2);
          const metin = document.createElement('div');
          metin.className = 'notlar-not-metin';
          metin.style.display = 'none';
          metin.appendChild(atifMetniParsele(n.t));
          etiket.onclick = () => {
            const acik = metin.style.display === 'none';
            metin.style.display = acik ? 'block' : 'none';
            ikon2.textContent = acik ? '📂' : '📁';
          };
          blok.appendChild(etiket);
          blok.appendChild(metin);
          notlarIc.appendChild(blok);
        }

        kart.appendChild(notlarIc);
        // Chevron ekle
        const chevEl = document.createElement('span');
        chevEl.className = 'notlar-ayet-chevron';
        chevEl.textContent = '›';
        chevEl.style.cssText = 'margin-left:auto;color:var(--muted);font-size:14px;';
        ayBas.appendChild(chevEl);

        konuIc.appendChild(kart);
      });

      konuGrup.appendChild(konuIc);
      ic.appendChild(konuGrup);
    });

    grup.appendChild(ic);
    liste.appendChild(grup);
  });
}

// ════════════════════════════════════════
//  OKUNANLAR
// ════════════════════════════════════════
const ONERILEN_SURELER = [36,49,48,55,78,56,67,62];

function okunanlarRender(){
  const wrap = document.getElementById('okunanlar-ic');
  wrap.innerHTML = '';

  // ── FAVORİLER KLASÖRÜ ──────────────────────────────────────
  const favKlasör = document.createElement('div');
  favKlasör.className = 'okun-klasor open';

  const favHdr = document.createElement('div');
  favHdr.className = 'okun-klasor-hdr';
  const favSayisi = _favoriListesiGetir().length;
  favHdr.innerHTML = '<span class="okun-kl-ikon">⭐</span><span class="okun-kl-baslik">Favori Âyetler' + (favSayisi > 0 ? ' (' + favSayisi + ')' : '') + '</span><span class="okun-kl-chev">▾</span>';
  favHdr.onclick = () => { favKlasör.classList.toggle('open'); };

  const favIc = document.createElement('div');
  favIc.className = 'okun-klasor-ic';
  favIc.id = 'favori-klasor-ic';
  _favorilerRender(favIc);

  favKlasör.appendChild(favHdr);
  favKlasör.appendChild(favIc);
  wrap.appendChild(favKlasör);

  // ── ÖNERİLEN SURELER ──────────────────────────────────────
  const onKlasör = document.createElement('div');
  onKlasör.className = 'okun-klasor open';

  const onHdr = document.createElement('div');
  onHdr.className = 'okun-klasor-hdr';
  onHdr.innerHTML = '<span class="okun-kl-ikon">✦</span><span class="okun-kl-baslik">Önerilen Sûreler</span><span class="okun-kl-chev">▾</span>';
  onHdr.onclick = () => { onKlasör.classList.toggle('open'); };

  const onIc = document.createElement('div');
  onIc.className = 'okun-klasor-ic';

  ONERILEN_SURELER.forEach(sNo => {
    onIc.appendChild(okununSureKart(sNo, false));
  });

  onKlasör.appendChild(onHdr);
  onKlasör.appendChild(onIc);
  wrap.appendChild(onKlasör);

  // ── OKUDUKLARIM ──────────────────────────────────────────
  const okKlasör = document.createElement('div');
  okKlasör.className = 'okun-klasor open';

  const okHdr = document.createElement('div');
  okHdr.className = 'okun-klasor-hdr';
  okHdr.innerHTML = '<span class="okun-kl-ikon">📖</span><span class="okun-kl-baslik">Okuduklarım</span><span class="okun-kl-chev">▾</span>';
  okHdr.onclick = () => { okKlasör.classList.toggle('open'); };

  const okIc = document.createElement('div');
  okIc.className = 'okun-klasor-ic';

  const okunanlar = getOkunanlar();
  if(okunanlar.length === 0){
    okIc.innerHTML = '<div style="padding:16px 14px;color:var(--muted);font-size:13px;">Henüz sure eklemediniz.</div>';
  } else {
    okunanlar.forEach(entry => {
      okIc.appendChild(okununSureKart(entry.sNo, true, entry));
    });
  }

  okKlasör.appendChild(okHdr);
  okKlasör.appendChild(okIc);
  wrap.appendChild(okKlasör);

  const form = document.createElement('div');
  form.className = 'okun-form';
  form.innerHTML = `
    <div class="okun-form-baslik">📚 Okunan Sure Ekle</div>
    <div class="form-row" style="margin-bottom:8px">
      <select class="finput" id="okun-sure-sec">
        <option value="">Sure seçin…</option>
        ${SURELER.map((s,i)=>`<option value="${i+1}">${i+1}. ${s.isim}</option>`).join('')}
      </select>
    </div>
    <div class="form-row" style="margin-bottom:8px">
      <input class="finput" id="okun-son-ayet" type="number" min="1" placeholder="Son okunan âyet (opsiyonel)">
    </div>
    <button class="fkaydet" onclick="okunanEkle()">✦ Ekle</button>
  `;
  wrap.appendChild(form);
}

function okununSureKart(sNo, silinebilir, entry){
  const sure = SURELER[sNo-1];
  const kart = document.createElement('div');
  kart.className = 'okun-sure-kart';
  kart.style.cssText = 'flex-direction:column;align-items:stretch;gap:0;padding:0;overflow:hidden;';

  // Üst satır — sure bilgisi
  const ustSatir = document.createElement('div');
  ustSatir.style.cssText = 'display:flex;align-items:center;gap:10px;padding:12px 14px;cursor:pointer;';

  const sol = document.createElement('div');
  sol.className = 'okun-sure-sol';

  const noEl = document.createElement('div');
  noEl.className = 'okun-sure-no';
  noEl.textContent = sNo;

  const bilgi = document.createElement('div');
  bilgi.className = 'okun-sure-bilgi';

  const isim = document.createElement('div');
  isim.className = 'okun-sure-isim';
  isim.textContent = sure.isim;

  const meta = document.createElement('div');
  meta.className = 'okun-sure-meta';
  let metaText = sure.ayet + ' âyet · ' + sure.tip;
  if(entry && entry.sonAyet) metaText += ' · ' + entry.sonAyet + '. âyete kadar';
  if(entry && entry.tarih) metaText += ' · ' + entry.tarih;
  meta.textContent = metaText;

  bilgi.appendChild(isim); bilgi.appendChild(meta);
  sol.appendChild(noEl); sol.appendChild(bilgi);

  const aksiyonlar = document.createElement('div');
  aksiyonlar.className = 'okun-aksiyonlar';

  const devamBtn = document.createElement('button');
  devamBtn.className = 'okun-devam-btn';
  devamBtn.textContent = '▶ Oku';
  devamBtn.onclick = (e) => {
    e.stopPropagation();
    const bas = (entry && entry.sonAyet) ? entry.sonAyet : 1;
    kumeOkuDirekt({ konu: sure.isim, sure: sNo, bas: bas, bit: sure.ayet });
  };
  aksiyonlar.appendChild(devamBtn);

  if(silinebilir){
    const silBtn = document.createElement('button');
    silBtn.className = 'okun-sil-btn';
    silBtn.textContent = 'Sil';
    silBtn.onclick = (e) => { e.stopPropagation(); okunanSil(sNo); };
    aksiyonlar.appendChild(silBtn);
  }

  // Genişlet/Daralt oku
  const chevEl = document.createElement('span');
  chevEl.textContent = '›';
  chevEl.style.cssText = 'font-size:18px;color:var(--muted);transition:transform 0.2s;margin-left:4px;';

  ustSatir.appendChild(sol);
  ustSatir.appendChild(aksiyonlar);
  ustSatir.appendChild(chevEl);
  kart.appendChild(ustSatir);

  // Ayet listesi — genişletilebilir
  const ayetListeWrap = document.createElement('div');
  ayetListeWrap.style.cssText = 'display:none;border-top:1px solid var(--border);background:var(--paper2);';

  let yuklendi = false;

  ustSatir.onclick = () => {
    const acik = ayetListeWrap.style.display !== 'none';
    ayetListeWrap.style.display = acik ? 'none' : 'block';
    chevEl.style.transform = acik ? '' : 'rotate(90deg)';
    if (!yuklendi && !acik) {
      yuklendi = true;
      _sureAyetleriniYukle(sNo, ayetListeWrap);
    }
  };

  kart.appendChild(ayetListeWrap);
  return kart;
}

function _sureAyetleriniYukle(sNo, wrap) {
  wrap.innerHTML = '<div style="padding:12px 14px;color:var(--muted);font-size:12px;text-align:center;"><span class="spin" style="display:inline-block;margin-right:6px;"></span>Âyetler yükleniyor…</div>';

  _okuyanSureAl(sNo).then(okuyanAyetler => {
    _kurancilarArAl(sNo).then(arData => {
      wrap.innerHTML = '';

      if (!okuyanAyetler || okuyanAyetler.length === 0) {
        wrap.innerHTML = '<div style="padding:12px 14px;color:var(--rust);font-size:12px;">Yüklenemedi.</div>';
        return;
      }

      okuyanAyetler.forEach((ay, i) => {
        const aNo = ay.verse_number || (i + 1);
        const arAyet = arData ? arData.find(a => a.verse === aNo) : null;
        const arMetin = arAyet ? arAyet.arabic : '';
        const mealMetin = ay.translation ? (ay.translation.text || '') : '';
        const dipnotlar = ay.translation ? (ay.translation.footnotes || []) : [];

        // Cache'e yaz
        const ck = sNo + ':' + aNo;
        if (!onizlemeCache[ck]) onizlemeCache[ck] = { ar: arMetin, meal: mealMetin, dipnotlar };

        const ayetBlok = document.createElement('div');
        ayetBlok.style.cssText = 'padding:10px 14px;border-bottom:1px solid var(--border);';

        // Arapça metin
        const arDiv = document.createElement('div');
        arDiv.style.cssText = 'font-family:var(--ar-font);font-size:20px;color:var(--ink);direction:rtl;text-align:right;line-height:2;margin-bottom:8px;';
        arDiv.textContent = arMetin;
        ayetBlok.appendChild(arDiv);

        // Meal — dipnot numaralı
        const mealDiv = document.createElement('div');
        mealDiv.style.cssText = 'font-family:"Source Serif 4",serif;font-size:13px;color:var(--text);line-height:1.7;margin-bottom:8px;';
        const noSpan = document.createElement('span');
        noSpan.style.cssText = 'font-size:10px;font-weight:700;color:var(--gold);margin-right:4px;';
        noSpan.textContent = aNo + '.';
        mealDiv.appendChild(noSpan);

        if (dipnotlar.length > 0) {
          _dipnotParcalariniAyir(mealMetin).forEach(p => {
            if (p.tip === 'dipnot') {
              const link = document.createElement('button');
              link.className = 'dipnot-ref-btn';
              link.textContent = '[' + p.no + ']';
              link.onclick = (e) => { e.stopPropagation(); _dipnotToggle(sNo, aNo, p.no); };
              mealDiv.appendChild(link);
            } else if (p.deger) {
              mealDiv.appendChild(document.createTextNode(p.deger));
            }
          });
        } else {
          mealDiv.appendChild(document.createTextNode(mealMetin));
        }
        ayetBlok.appendChild(mealDiv);

        // Dipnot kutuları
        if (dipnotlar.length > 0) {
          const dipWrap = document.createElement('div');
          dipWrap.id = 'dipnot-wrap-' + sNo + '_' + aNo;
          dipnotlar.forEach(dn => {
            const kutu = document.createElement('div');
            kutu.className = 'dipnot-kutu';
            kutu.id = 'dipnot-' + sNo + '_' + aNo + '_' + dn.number;
            kutu.style.cssText = 'display:none;background:var(--paper2);border-left:3px solid var(--gold);border-radius:0 8px 8px 0;padding:10px 12px;margin:4px 0;font-size:12px;color:var(--ink);line-height:1.7;';
            const numSpan = document.createElement('span');
            numSpan.style.cssText = 'font-weight:700;color:var(--gold);margin-right:6px;';
            numSpan.textContent = '[' + dn.number + ']';
            kutu.appendChild(numSpan);
            kutu.appendChild(atifMetniParsele(dn.text || ''));
            dipWrap.appendChild(kutu);
          });
          ayetBlok.appendChild(dipWrap);
        }

        // Buton satırı — Müellif + İlişkili Âyet dahil
        ayetBlok.appendChild(ayetButonSatiri(sNo, aNo));
        ayetBlok.appendChild(notAlaniOlustur(sNo, aNo, 'okunanlar'));

        wrap.appendChild(ayetBlok);
      });
    });
  }).catch(() => {
    wrap.innerHTML = '<div style="padding:12px 14px;color:var(--rust);font-size:12px;">Bağlantı hatası.</div>';
  });
}

function getOkunanlar(){
  try { return JSON.parse(localStorage.getItem('okunanlar')||'[]'); } catch(e){ return []; }
}

function okunanEkle(){
  const sNoStr = document.getElementById('okun-sure-sec').value;
  const sonAyet = parseInt(document.getElementById('okun-son-ayet').value)||0;
  if(!sNoStr){ alert('Lütfen bir sure seçin.'); return; }
  const sNo = parseInt(sNoStr);
  const liste = getOkunanlar();
  const mevcut = liste.findIndex(e => e.sNo === sNo);
  const entry = { sNo, sonAyet: sonAyet||0, tarih: new Date().toLocaleDateString('tr-TR') };
  if(mevcut >= 0) liste[mevcut] = entry;
  else liste.push(entry);
  localStorage.setItem('okunanlar', JSON.stringify(liste));
  okunanlarRender();
}

function okunanSil(sNo){
  if(!confirm('Bu sure listeden çıkarılsın mı?')) return;
  const liste = getOkunanlar().filter(e => e.sNo !== sNo);
  localStorage.setItem('okunanlar', JSON.stringify(liste));
  okunanlarRender();
}

function kumeOkuDirekt(k, _tumAyetler) {
  const sure = SURELER[k.sure - 1];
  const ekran = document.getElementById('okuma-ic');
  const _ayetAraliklari = _tumAyetler || k.ayetler || [{ sure: k.sure, bas: k.bas, bit: k.bit }];

  const kumeId = k.konu + '|' + _ayetAraliklari.length;
  const yenidenKur = ekran.dataset.kumeId !== kumeId;

  if (yenidenKur) {
    ekran.innerHTML = '';
    ekran.dataset.kumeId = kumeId;

    const baslikDiv = document.createElement('div');
    baslikDiv.className = 'okuma-baslik';
    baslikDiv.textContent = k.konu;

    const refDiv = document.createElement('div');
    refDiv.className = 'okuma-ref';
    refDiv.textContent = _ayetAraliklari.length > 1
      ? _ayetAraliklari.length + ' farklı aralık'
      : (sure ? sure.isim : 'Sûre') + ' ' + k.sure + ':' + k.bas + (k.bit !== k.bas ? '–' + k.bit : '');

    const yerImiKey = 'yerimi_kume_' + k.konu.replace(/\s/g, '_');
    const mevcutYerImi = localStorage.getItem(yerImiKey);
    const yerImiBtn = document.createElement('button');
    yerImiBtn.style.cssText = 'display:block;width:calc(100% - 24px);margin:0 12px 10px;padding:9px;background:var(--paper);border:1.5px solid var(--border);border-radius:9px;font-family:"Source Serif 4",serif;font-size:12px;font-weight:600;color:var(--muted);cursor:pointer;text-align:left;';
    yerImiBtn.innerHTML = mevcutYerImi ? '🔖 ' + mevcutYerImi : '🔖 Yer imi yok';
    if (mevcutYerImi) { yerImiBtn.style.borderColor = 'var(--gold)'; yerImiBtn.style.color = 'var(--gold)'; }
    yerImiBtn.onclick = () => {
      const yeni = prompt('Yer imi notu (örn: Nisâ 45. âyete kadar)', mevcutYerImi || '');
      if (yeni !== null) {
        localStorage.setItem(yerImiKey, yeni.trim());
        yerImiBtn.innerHTML = yeni.trim() ? '🔖 ' + yeni.trim() : '🔖 Yer imi yok';
        yerImiBtn.style.borderColor = yeni.trim() ? 'var(--gold)' : 'var(--border)';
        yerImiBtn.style.color = yeni.trim() ? 'var(--gold)' : 'var(--muted)';
      }
    };

    ekran.appendChild(baslikDiv);
    ekran.appendChild(refDiv);

    // ── Meal Yazarı Seçici ──
    // GitHub'dan yüklediğiniz mütercimler arasından seçim yapın; seçiminiz hatırlanır.
    const yuklenmisMealler = _yuklenmisMealYazarlariGetir();
    if (yuklenmisMealler.length > 0) {
      const mealSeciciWrap = document.createElement('div');
      mealSeciciWrap.style.cssText = 'margin:0 12px 10px;';
      const mealSecici = document.createElement('select');
      mealSecici.style.cssText = 'display:block;width:100%;padding:9px 10px;background:var(--paper);border:1.5px solid var(--border);border-radius:9px;font-family:"Source Serif 4",serif;font-size:12.5px;font-weight:600;color:var(--ink);outline:none;';
      const seciliIsim = _seciliMealYazariGetir();

      const bosOpt = document.createElement('option');
      bosOpt.value = '';
      bosOpt.textContent = '📖 Meal seçin…';
      mealSecici.appendChild(bosOpt);

      yuklenmisMealler.forEach(isim => {
        const opt = document.createElement('option');
        opt.value = isim;
        opt.textContent = isim;
        if (isim === seciliIsim) opt.selected = true;
        mealSecici.appendChild(opt);
      });

      mealSecici.onchange = () => {
        _seciliMealYazariAyarla(mealSecici.value);
        ekran.dataset.kumeId = ''; // ekranı zorla yeniden kur
        kumeOkuDirekt(k, _tumAyetler);
      };

      mealSeciciWrap.appendChild(mealSecici);
      ekran.appendChild(mealSeciciWrap);
    }

    ekran.appendChild(yerImiBtn);

    // ── Katmanlı Okuma Mod Butonları ──
    const modBar = document.createElement('div');
    modBar.id = 'katmanli-mod-bar';
    modBar.style.cssText = 'display:flex;gap:6px;padding:0 12px 10px;';
    const modlar = [
      { id:'hafiza',   ikon:'🕌', lbl:'Hafıza',  aciklama:'Sadece Arapça' },
      { id:'kelimemeali', ikon:'🔤', lbl:'Kelime Meali', aciklama:'Kelime kelime anlam' },
      { id:'derinlik', ikon:'🔬', lbl:'Derinlik', aciklama:'Tam görünüm' },
      { id:'mealler',  ikon:'📚', lbl:'Mealler',  aciklama:'Tüm mealler karşılaştırmalı' },
    ];
    const aktifMod = localStorage.getItem('okumaMod') || 'derinlik';
    modlar.forEach(m => {
      const btn = document.createElement('button');
      btn.dataset.mod = m.id;
      btn.title = m.aciklama;
      btn.style.cssText = 'flex:1;padding:7px 4px;border-radius:10px;border:1.5px solid var(--border);font-size:11px;font-weight:700;cursor:pointer;transition:all 0.15s;font-family:"Source Serif 4",serif;';
      btn.innerHTML = m.ikon + ' ' + m.lbl;
      if (m.id === aktifMod) {
        btn.style.background = 'var(--gold)';
        btn.style.color = '#fff';
        btn.style.borderColor = 'var(--gold)';
      } else {
        btn.style.background = 'var(--paper)';
        btn.style.color = 'var(--muted)';
      }
      btn.onclick = () => {
        localStorage.setItem('okumaMod', m.id);
        modBar.querySelectorAll('button').forEach(b => {
          b.style.background = 'var(--paper)';
          b.style.color = 'var(--muted)';
          b.style.borderColor = 'var(--border)';
        });
        btn.style.background = 'var(--gold)';
        btn.style.color = '#fff';
        btn.style.borderColor = 'var(--gold)';
        _okumaModUygula(m.id, ekran);
      };
      modBar.appendChild(btn);
    });
    ekran.appendChild(modBar);

    // Çoklu aralık butonları — kalıcı, silinmez
    if (_ayetAraliklari.length > 1) {
      const arWrap = document.createElement('div');
      arWrap.id = 'kume-aralik-butonlar';
      arWrap.style.cssText = 'padding:4px 12px 10px;display:flex;flex-wrap:wrap;gap:6px;';

      _ayetAraliklari.forEach((ar, arIdx) => {
        const s = SURELER[ar.sure - 1];
        const arBtn = document.createElement('button');
        arBtn.dataset.arIdx = arIdx;
        arBtn.style.cssText = 'padding:5px 12px;background:' + (arIdx === 0 ? 'var(--gold)' : 'var(--paper2)') + ';color:' + (arIdx === 0 ? '#fff' : 'var(--ink)') + ';border:1px solid var(--border);border-radius:20px;font-size:12px;font-weight:600;cursor:pointer;transition:all 0.15s;';
        const arRef = (s ? s.isim : ar.sure) + ' ' + ar.sure + ':' + ar.bas + (ar.bit !== ar.bas ? '–' + ar.bit : '');
        const arEtiketCiz = () => {
          arBtn.innerHTML = '';
          if (ar.etiket) {
            arBtn.style.borderRadius = '14px'; arBtn.style.textAlign = 'left'; arBtn.style.lineHeight = '1.25';
            const l1 = document.createElement('div'); l1.textContent = ar.etiket; l1.style.cssText = 'font-size:13px;font-weight:700;';
            const l2 = document.createElement('div'); l2.textContent = arRef; l2.style.cssText = 'font-size:10px;font-weight:400;opacity:.65;margin-top:1px;';
            arBtn.appendChild(l1); arBtn.appendChild(l2);
          } else { arBtn.style.borderRadius = '20px'; arBtn.style.textAlign = ''; arBtn.textContent = arRef; }
        };
        arEtiketCiz();
        // Uzun basınca "Adlandır" (yalnız kullanıcı kümelerinde)
        if (k.id && window.KutKume && window.KutKume.kume) {
          let lpT = null, lpOldu = false;
          const lpIptal = () => { clearTimeout(lpT); lpT = null; };
          arBtn.addEventListener('pointerdown', () => { lpOldu = false; lpIptal(); lpT = setTimeout(() => {
            lpOldu = true;
            const y = window.prompt('Bu aralığa isim ver (örn. Hud kıssası).\nBoş bırakırsan isim kalkar, yalnız sûre:âyet görünür.', ar.etiket || '');
            if (y === null) return;
            const ad = y.trim();
            try { window.KutKume.kume.aralikEtiket(k.id, arIdx, ad); } catch (e) {}
            if (ad) ar.etiket = ad; else delete ar.etiket;
            arEtiketCiz();
          }, 550); });
          ['pointerup', 'pointerleave', 'pointercancel', 'pointermove'].forEach((o) => arBtn.addEventListener(o, lpIptal));
          arBtn.addEventListener('contextmenu', (e) => e.preventDefault());
          arBtn.title = 'Uzun bas: aralığı adlandır';
          arBtn.addEventListener('click', (e) => { if (lpOldu) { e.stopImmediatePropagation(); e.preventDefault(); lpOldu = false; } }, true);
        }
        arBtn.onclick = () => {
          arWrap.querySelectorAll('button').forEach(b => {
            b.style.background = 'var(--paper2)';
            b.style.color = 'var(--ink)';
          });
          arBtn.style.background = 'var(--gold)';
          arBtn.style.color = '#fff';
          _kumeAyetleriYukle(ar, ekran);
        };
        arWrap.appendChild(arBtn);
      });
      ekran.appendChild(arWrap);
    }
  }

  tabGec('okuma');
  _kumeAyetleriYukle({ sure: k.sure, bas: k.bas, bit: k.bit }, ekran);
}

function _kumeAyetleriYukle(aralik, ekran) {
  Array.from(ekran.children).forEach(el => {
    if (el.classList && (el.classList.contains('okuma-ayet-blok') || el.classList.contains('yukleniyor'))) {
      el.remove();
    }
  });

  const yukDiv = document.createElement('div');
  yukDiv.className = 'yukleniyor';
  yukDiv.innerHTML = '<div class="spin"></div>Âyetler yükleniyor…';
  ekran.appendChild(yukDiv);

  _okuyanSureAl(aralik.sure).then(okuyanAyetler => {
    _kurancilarArAl(aralik.sure).then(arData => {
      if (ekran.contains(yukDiv)) ekran.removeChild(yukDiv);

      if (!okuyanAyetler) {
        const hata = document.createElement('div');
        hata.style.cssText = 'text-align:center;padding:30px;color:var(--muted);';
        hata.textContent = 'Meal/Arapça yüklenmedi.';
        ekran.appendChild(hata);
        return;
      }

      for (let x = aralik.bas - 1; x < aralik.bit && x < okuyanAyetler.length; x++) {
        const ay = okuyanAyetler[x];
        const aNo = ay.verse_number || (x + 1);
        const arAyet = arData ? arData.find(a => a.verse === aNo) : null;
        const arMetin = arAyet ? arAyet.arabic : (ay.verse || '');
        const mealMetin = ay.translation ? (ay.translation.text || '') : '';
        const dipnotlar = ay.translation ? (ay.translation.footnotes || []) : [];

        const blok = document.createElement('div');
        blok.className = 'okuma-ayet-blok';
        blok.dataset.sno = aralik.sure;
        blok.dataset.ano = aNo;

        const arDiv = document.createElement('div');
        arDiv.className = 'okuma-arapca';
        arDiv.textContent = arMetin;

        const meDiv = document.createElement('div');
        meDiv.className = 'okuma-meal';
        const noSpan = document.createElement('span');
        noSpan.className = 'okuma-no';
        noSpan.textContent = aNo + '.';
        meDiv.appendChild(noSpan);

        // Dipnot numaralarını tıklanabilir yap (köşeli normal VEYA üstsimge rakamlı işaretler)
        if (dipnotlar.length > 0) {
          const parcalar = _dipnotParcalariniAyir(mealMetin);
          parcalar.forEach(p => {
            if (p.tip === 'dipnot') {
              const dipNo = p.no;
              const link = document.createElement('button');
              link.className = 'dipnot-ref-btn';
              link.textContent = '[' + dipNo + ']';
              link.onclick = (e) => { e.stopPropagation(); _dipnotToggle(aralik.sure, aNo, dipNo); };
              meDiv.appendChild(link);
            } else if (p.deger) {
              meDiv.appendChild(document.createTextNode(p.deger));
            }
          });
        } else {
          meDiv.appendChild(document.createTextNode(mealMetin));
        }

        blok.appendChild(arDiv);
        blok.appendChild(meDiv);

        // Kelime Meali konteyneri — sadece 'kelimemeali' modunda dolar (lazy)
        const kmDiv = document.createElement('div');
        kmDiv.className = 'okuma-kelime-meali';
        kmDiv.style.display = 'none';
        blok.appendChild(kmDiv);

        // Dipnot kutuları
        if (dipnotlar.length > 0) {
          const dipWrap = document.createElement('div');
          dipWrap.id = 'dipnot-wrap-' + aralik.sure + '_' + aNo;
          dipnotlar.forEach(dn => {
            const kutu = document.createElement('div');
            kutu.className = 'dipnot-kutu';
            kutu.id = 'dipnot-' + aralik.sure + '_' + aNo + '_' + dn.number;
            kutu.style.cssText = 'display:none;background:var(--paper2);border-left:3px solid var(--gold);border-radius:0 8px 8px 0;padding:10px 12px;margin:4px 0;font-size:12px;color:var(--ink);line-height:1.7;animation:fadeIn 0.15s ease;';
            const numSpan = document.createElement('span');
            numSpan.style.cssText = 'font-weight:700;color:var(--gold);margin-right:6px;';
            numSpan.textContent = '[' + dn.number + ']';
            kutu.appendChild(numSpan);
            kutu.appendChild(atifMetniParsele(dn.text || ''));
            dipWrap.appendChild(kutu);
          });
          blok.appendChild(dipWrap);
        }

        const btnSatirEl = ayetButonSatiri(aralik.sure, aNo);
        const notWrap = notAlaniOlustur(aralik.sure, aNo, 'okuma', 't');
        // Not Ekle butonunu aynı satıra ekle
        const notBtn = notWrap.querySelector('.inline-not-btn');
        if (notBtn) {
          notBtn.dataset.goster = 'derinlik';
          btnSatirEl.appendChild(notBtn);
        }
        blok.appendChild(btnSatirEl);
        ekran.appendChild(blok);

        const ck = aralik.sure + ':' + aNo;
        onizlemeCache[ck] = { ar: arMetin, meal: mealMetin, dipnotlar };
      }

      // Yükleme sonrası aktif modu uygula
      const aktifMod = localStorage.getItem('okumaMod') || 'derinlik';
      if (aktifMod !== 'derinlik') _okumaModUygula(aktifMod, ekran);
    });
  }).catch(() => {
    if (ekran.contains(yukDiv)) ekran.removeChild(yukDiv);
    const hata = document.createElement('div');
    hata.style.cssText = 'text-align:center;padding:30px;color:var(--muted);';
    hata.textContent = 'Meal/Arapça yüklenmedi.';
    ekran.appendChild(hata);
  });
}

// ════════════════════════════════════════
//  SURE BİLGİ VERİSİ
// ════════════════════════════════════════
// ════════════════════════════════════════
//  AYET BUTON SATIRI
// ════════════════════════════════════════
// ── Katmanlı Okuma Mod Uygulama ──
function _okumaModUygula(mod, ekran) {
  if (!ekran) ekran = document.getElementById('okuma-ic');

  // Mealler modu
  if (mod === 'mealler') {
    ekran.querySelectorAll('.okuma-ayet-blok').forEach(b => b.style.display = 'none');
    let mDiv = ekran.querySelector('.mealler-mod-div');
    if (mDiv) { mDiv.style.display = ''; return; }
    mDiv = document.createElement('div');
    mDiv.className = 'mealler-mod-div';
    mDiv.style.cssText = 'padding:8px 4px;';
    mDiv.innerHTML = '<div style="text-align:center;padding:20px;color:var(--muted);font-size:13px;"><div class="spin" style="margin:0 auto 10px;"></div>Mealler yükleniyor…</div>';
    ekran.appendChild(mDiv);

    const bloklar = ekran.querySelectorAll('.okuma-ayet-blok');
    const ayetler = [];
    bloklar.forEach(b => {
      const sNo = parseInt(b.dataset.sno);
      const aNo = parseInt(b.dataset.ano);
      if (sNo && aNo) ayetler.push({ sNo, aNo });
    });

    if (!ayetler.length) { mDiv.innerHTML = '<div style="padding:20px;text-align:center;color:var(--muted);">Ayet bulunamadı.</div>'; return; }

    // Sadece GitHub'dan yüklediğiniz mütercimler — dış API'ye gidilmiyor.
    const sonuclar = ayetler.map(a => ({
      sNo: a.sNo, aNo: a.aNo,
      ceviriler: _ozelCevirilerHepsiGetir(a.sNo, a.aNo)
    }));
    {
      mDiv.innerHTML = '';
      sonuclar.forEach(({ sNo, aNo, ceviriler }) => {
        const kart = document.createElement('div');
        kart.style.cssText = 'background:var(--paper);border-radius:14px;margin:8px 6px;overflow:hidden;box-shadow:0 1px 4px var(--shadow);';
        const baslik = document.createElement('div');
        baslik.style.cssText = 'padding:10px 14px 6px;font-family:"Source Serif 4",serif;font-size:12px;font-weight:700;color:var(--gold);border-bottom:1px solid var(--border);';
        baslik.textContent = (SURELER[sNo-1]?.isim || '') + ' ' + sNo + ':' + aNo;
        kart.appendChild(baslik);

        if (ceviriler.length === 0) {
          const bosEl = document.createElement('div');
          bosEl.style.cssText = 'padding:10px 14px;font-size:12.5px;color:var(--muted);';
          bosEl.textContent = 'Bu âyet için meal yüklenmedi.';
          kart.appendChild(bosEl);
          mDiv.appendChild(kart);
          return;
        }

        const sirali = ceviriler;

        sirali.forEach((c, i) => {
          const satirDiv = document.createElement('div');
          satirDiv.style.cssText = 'padding:10px 14px;' + (i < sirali.length-1 ? 'border-bottom:1px solid var(--border);' : '');

          const yazarEl = document.createElement('div');
          yazarEl.style.cssText = 'font-size:10px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:4px;';
          yazarEl.textContent = c.author?.name || '';

          // Meal metni — dipnot sayılarını tıklanabilir yap
          const metinEl = document.createElement('div');
          metinEl.style.cssText = 'font-family:"Source Serif 4",serif;font-size:var(--tr-fs,14px);color:var(--ink);line-height:1.8;';
          const dipnotlar = c.footnotes || [];

          if (dipnotlar.length > 0) {
            // [1], [2] veya üstsimge [¹⁸¹⁹] referanslarını tıklanabilir span'e çevir
            const metinHTML = (c.text || '').replace(/\[([0-9⁰¹²³⁴⁵⁶⁷⁸⁹]+)\]/g, (m, num) => {
              const gercekNo = _supRakamNormalize(num);
              return `<span class="meal-dipnot-ref" data-num="${gercekNo}" style="color:var(--gold);font-weight:700;cursor:pointer;font-size:0.85em;vertical-align:super;">[${gercekNo}]</span>`;
            });
            metinEl.innerHTML = metinHTML;

            // Dipnot container (gizli, açılır)
            const dipContainer = document.createElement('div');
            dipContainer.style.cssText = 'margin-top:6px;';

            dipnotlar.forEach(dn => {
              const dipDiv = document.createElement('div');
              dipDiv.dataset.dipNo = dn.number;
              dipDiv.style.cssText = 'display:none;background:var(--paper2);border-left:3px solid var(--gold);padding:8px 10px;border-radius:0 8px 8px 0;margin-bottom:4px;font-size:12px;color:var(--ink);line-height:1.7;';
              dipDiv.innerHTML = `<span style="font-weight:700;color:var(--gold);margin-right:5px;">[${dn.number}]</span>${dn.text || ''}`;
              dipContainer.appendChild(dipDiv);
            });

            satirDiv.appendChild(yazarEl);
            satirDiv.appendChild(metinEl);
            satirDiv.appendChild(dipContainer);

            // Dipnot ref tıklama
            metinEl.querySelectorAll('.meal-dipnot-ref').forEach(ref => {
              ref.addEventListener('click', (e) => {
                e.stopPropagation();
                const num = ref.dataset.num;
                const dipDiv = dipContainer.querySelector(`[data-dip-no="${num}"]`);
                if (dipDiv) dipDiv.style.display = dipDiv.style.display === 'none' ? 'block' : 'none';
              });
            });
          } else {
            metinEl.textContent = c.text || '';
            satirDiv.appendChild(yazarEl);
            satirDiv.appendChild(metinEl);
          }

          kart.appendChild(satirDiv);
        });
        mDiv.appendChild(kart);
      });
    }
    return;
  }

  // Diğer modlarda mealler div'ini gizle
  const mDiv2 = ekran.querySelector('.mealler-mod-div');
  if (mDiv2) mDiv2.style.display = 'none';
  ekran.querySelectorAll('.okuma-ayet-blok').forEach(b => b.style.removeProperty('display'));

  ekran.querySelectorAll('.okuma-ayet-blok').forEach(blok => {
    const ar   = blok.querySelector('.okuma-arapca');
    const meal = blok.querySelector('.okuma-meal');
    const dip  = blok.querySelector('[id^="dipnot-wrap"]');

    blok.querySelectorAll('.ayet-ekstra-btn, .inline-not-btn').forEach(btn => {
      const goster = btn.dataset.goster || 'derinlik';
      btn.style.display = goster.includes(mod) ? '' : 'none';
    });

    const btnSatir = blok.querySelector('[style*="display:flex;gap:6px;margin:8px"]');

    const km = blok.querySelector('.okuma-kelime-meali');

    if (mod === 'hafiza') {
      if (ar)       ar.style.display = '';
      if (meal)     meal.style.display = 'none';
      if (dip)      dip.style.display = 'none';
      if (btnSatir) btnSatir.style.display = 'none';
      if (km)       km.style.display = 'none';
    } else if (mod === 'kelimemeali') {
      if (ar)       ar.style.display = '';
      if (meal)     meal.style.display = 'none';
      if (dip)      dip.style.display = 'none';
      if (btnSatir) btnSatir.style.display = 'none';
      if (km) {
        km.style.display = '';
        _kelimeMealiYukleVeCiz(blok.dataset.sno, blok.dataset.ano, km);
      }
    } else {
      if (ar)       ar.style.removeProperty('display');
      if (meal)     meal.style.removeProperty('display');
      if (dip)      dip.style.removeProperty('display');
      if (btnSatir) btnSatir.style.removeProperty('display');
      if (km)       km.style.display = 'none';
    }
  });
}

// ════════════════════════════════════════
//  KELİME MEALİ — yerel veri (6-kelime-meali-data.js), internet gerekmez
// ════════════════════════════════════════
let _kmSeciliKelimeEl = null;

function _kelimeMealiYukleVeCiz(sNo, aNo, kmDiv) {
  if (kmDiv.dataset.yuklendi === '1') return; // zaten çizildi

  const anahtar = sNo + ':' + aNo;
  const parcalar = (typeof KELIME_MEALI_VERI !== 'undefined') ? KELIME_MEALI_VERI[anahtar] : null;

  if (!parcalar || parcalar.length === 0) {
    kmDiv.innerHTML = '<div class="km-yukleniyor-mini">Bu âyet için kelime meali verisi bulunamadı.</div>';
    return;
  }
  _kelimeMealiRenderBlok(kmDiv, parcalar, sNo, aNo);
  kmDiv.dataset.yuklendi = '1';
}

function _kelimeMealiRenderBlok(kmDiv, parcalar, sNo, aNo) {
  kmDiv.innerHTML = '';

  const wrap = document.createElement('div');
  wrap.className = 'km-wrap';

  const detay = document.createElement('div');
  detay.className = 'km-detay';
  detay.style.display = 'none';

  parcalar.forEach(p => {
    const kEl = document.createElement('div');
    kEl.className = 'km-kelime' + (p.rr ? ' km-kok-var' : '');

    const arEl = document.createElement('div');
    arEl.className = 'km-kelime-ar';
    arEl.textContent = p.a || '';

    const trEl = document.createElement('div');
    trEl.className = 'km-kelime-tr';
    trEl.textContent = p.m ? (p.x ? '~' + p.m : p.m) : '';

    kEl.appendChild(arEl);
    kEl.appendChild(trEl);

    kEl.onclick = () => _kmKelimeDetayGoster(kEl, p, detay);

    wrap.appendChild(kEl);
  });

  kmDiv.appendChild(wrap);
  kmDiv.appendChild(detay);
}

function _kokSozlukLinki(arabicKok) {
  if (!arabicKok) return '';
  const url = 'https://arabiclexicon.hawramani.com/?s=' + encodeURIComponent(arabicKok);
  return `<a href="${url}" target="_blank" rel="noopener" class="km-sozluk-link">📖 Klasik sözlüklerde ara (Lisân-ül Arab, Müfredât...)</a>`;
}

function _kmKelimeDetayGoster(kEl, parca, detayEl) {
  // Aynı kelimeye tekrar basılırsa kapat
  if (_kmSeciliKelimeEl === kEl && detayEl.style.display !== 'none') {
    detayEl.style.display = 'none';
    kEl.classList.remove('km-secili');
    _kmSeciliKelimeEl = null;
    return;
  }
  if (_kmSeciliKelimeEl) _kmSeciliKelimeEl.classList.remove('km-secili');
  kEl.classList.add('km-secili');
  _kmSeciliKelimeEl = kEl;

  detayEl.style.display = 'block';

  if (!parca.rr) {
    detayEl.innerHTML = `<div>${parca.m ? ('<b>' + parca.m + '</b>') : ''}</div><div style="margin-top:4px;color:var(--muted);font-size:12.5px;">Bu kelime için ayrı bir kök kaydı yok.</div>`;
    return;
  }

  const yaklasikNotu = parca.x
    ? '<div style="margin-top:6px;color:var(--muted);font-size:12px;">Bu, kelimenin kendisi değil, ait olduğu <b>kökün</b> genel anlamıdır — tam kelime anlamı elimizde yok.</div>'
    : '';

  detayEl.innerHTML = `
    <div>
      <span class="km-detay-kok-ar">${parca.rr}</span>
    </div>
    <div style="margin-top:6px;">${parca.m ? ('Bu âyette: <b>' + parca.m + '</b>') : ''}</div>
    ${parca.rm ? `<div style="margin-top:6px;color:var(--text);">Kökün genel anlamı: ${parca.rm}</div>` : ''}
    ${yaklasikNotu}
    <div style="margin-top:10px;">${_kokSozlukLinki(parca.rr)}</div>
  `;
}

// ════════════════════════════════════════
//  YAPAY ZEKA MODALI — sentez + sohbet
// ════════════════════════════════════════
let _yzSuAn = { sNo: null, aNo: null };

function yapayZekaModalKapat(e) {
  if (e && e.target !== e.currentTarget) return;
  document.getElementById('yz-modal').classList.remove('open');
  document.body.style.overflow = '';
}

async function yapayZekaModalAc(sNo, aNo) {
  _yzSuAn = { sNo, aNo };
  const sure = SURELER[sNo-1];
  document.getElementById('yz-modal-baslik').textContent = '🤖 ' + (sure ? sure.isim : sNo) + ' ' + sNo + ':' + aNo;
  const ic = document.getElementById('yz-modal-ic');
  ic.innerHTML = '<div class="yukleniyor"><div class="spin"></div>Yükleniyor…</div>';
  document.getElementById('yz-modal').classList.add('open');
  document.body.style.overflow = 'hidden';

  if (!_geminiHazirMi()) {
    ic.innerHTML = `
      <div style="text-align:center;padding:24px 16px;">
        <div style="font-size:14px;color:var(--muted);margin-bottom:14px;line-height:1.6;">
          Bu özellik için önce ücretsiz bir Gemini API anahtarı girmeniz gerekiyor.
        </div>
        <button onclick="yapayZekaModalKapat();geminiAyarlariAc();" style="padding:10px 18px;border:none;border-radius:10px;background:var(--ink);color:var(--gold2);font-family:'Source Serif 4',serif;font-size:13px;font-weight:600;cursor:pointer;">🤖 Gemini API Anahtarı Gir</button>
      </div>`;
    return;
  }

  const ayetKey = sNo + '_' + aNo;
  const kayitli = await _aiSohbetOku(ayetKey);
  _yzModalIcerigiCiz(ic, ayetKey, kayitli || { sentez: null, mesajlar: [] });
}

function _yzModalIcerigiCiz(ic, ayetKey, veri) {
  ic.innerHTML = '';

  // --- Sentez bölümü ---
  const sentezKutu = document.createElement('div');
  sentezKutu.style.cssText = 'padding:14px 16px;border-bottom:1px solid var(--border);';

  if (veri.sentez) {
    const metinEl = document.createElement('div');
    metinEl.style.cssText = 'font-family:\'Source Serif 4\',serif;font-size:14px;line-height:1.8;color:var(--ink);white-space:pre-wrap;margin-bottom:10px;';
    metinEl.textContent = veri.sentez;
    sentezKutu.appendChild(metinEl);

    const yenidenBtn = document.createElement('button');
    yenidenBtn.textContent = '🔄 Yeniden Oluştur';
    yenidenBtn.style.cssText = 'padding:7px 12px;border:1px solid var(--border);border-radius:8px;background:none;font-family:\'Source Serif 4\',serif;font-size:12px;color:var(--muted);cursor:pointer;';
    yenidenBtn.onclick = () => _yzSentezOlustur(ayetKey, true);
    sentezKutu.appendChild(yenidenBtn);
  } else {
    const aciklama = document.createElement('div');
    aciklama.style.cssText = 'font-size:13px;color:var(--muted);margin-bottom:10px;';
    aciklama.textContent = 'Bu ayet için yüklü kaynaklarınızdan bir sentez oluşturulabilir.';
    sentezKutu.appendChild(aciklama);

    const olusturBtn = document.createElement('button');
    olusturBtn.id = 'yz-sentez-olustur-btn';
    olusturBtn.textContent = '✨ Sentez Oluştur';
    olusturBtn.style.cssText = 'width:100%;padding:10px;border:none;border-radius:10px;background:var(--ink);color:var(--gold2);font-family:\'Source Serif 4\',serif;font-size:13px;font-weight:600;cursor:pointer;';
    olusturBtn.onclick = () => _yzSentezOlustur(ayetKey, false);
    sentezKutu.appendChild(olusturBtn);
  }
  ic.appendChild(sentezKutu);

  // --- Sohbet bölümü ---
  const sohbetSarmalayici = document.createElement('div');
  sohbetSarmalayici.style.cssText = 'flex:1;display:flex;flex-direction:column;min-height:0;';

  const mesajListesi = document.createElement('div');
  mesajListesi.id = 'yz-mesaj-listesi';
  mesajListesi.style.cssText = 'flex:1;overflow-y:auto;padding:12px 16px;display:flex;flex-direction:column;gap:10px;';

  (veri.mesajlar || []).forEach(m => mesajListesi.appendChild(_yzMesajBalonu(m)));
  if (!veri.mesajlar || veri.mesajlar.length === 0) {
    const bosMsj = document.createElement('div');
    bosMsj.style.cssText = 'text-align:center;color:var(--muted);font-size:12.5px;padding:10px;';
    bosMsj.textContent = 'Bu ayetle ilgili istediğinizi sorabilirsiniz (örn. "Bunu Taberi nasıl yorumluyor?").';
    mesajListesi.appendChild(bosMsj);
  }
  sohbetSarmalayici.appendChild(mesajListesi);

  const girisSatiri = document.createElement('div');
  girisSatiri.style.cssText = 'display:flex;gap:8px;padding:10px 16px;border-top:1px solid var(--border);';
  const girisKutusu = document.createElement('textarea');
  girisKutusu.id = 'yz-mesaj-girisi';
  girisKutusu.placeholder = 'Sorunuzu yazın…';
  girisKutusu.rows = 1;
  girisKutusu.style.cssText = 'flex:1;padding:9px 12px;border:1px solid var(--border);border-radius:10px;background:var(--paper2);font-family:\'Source Serif 4\',serif;font-size:13px;color:var(--ink);resize:none;outline:none;max-height:90px;';
  const gonderBtn = document.createElement('button');
  gonderBtn.id = 'yz-gonder-btn';
  gonderBtn.textContent = '➤';
  gonderBtn.style.cssText = 'padding:0 16px;border:none;border-radius:10px;background:var(--ink);color:var(--gold2);font-size:16px;cursor:pointer;flex-shrink:0;';
  gonderBtn.onclick = () => _yzMesajGonder(ayetKey);
  girisKutusu.onkeydown = (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); _yzMesajGonder(ayetKey); } };
  girisSatiri.appendChild(girisKutusu);
  girisSatiri.appendChild(gonderBtn);
  sohbetSarmalayici.appendChild(girisSatiri);

  ic.appendChild(sohbetSarmalayici);
  mesajListesi.scrollTop = mesajListesi.scrollHeight;
}

function _yzMesajBalonu(m) {
  const balon = document.createElement('div');
  const kullaniciMi = m.rol === 'user';
  balon.style.cssText = 'max-width:85%;padding:9px 12px;border-radius:12px;font-family:\'Source Serif 4\',serif;font-size:13px;line-height:1.6;white-space:pre-wrap;' +
    (kullaniciMi
      ? 'align-self:flex-end;background:var(--ink);color:var(--gold2);'
      : 'align-self:flex-start;background:var(--paper2);color:var(--ink);border:1px solid var(--border);');
  balon.textContent = m.metin;
  return balon;
}

async function _yzSentezOlustur(ayetKey, yeniden) {
  const [sNo, aNo] = ayetKey.split('_').map(Number);
  const btn = document.getElementById('yz-sentez-olustur-btn') || event?.target;
  const eskiMetin = btn ? btn.textContent : null;
  if (btn) { btn.disabled = true; btn.textContent = '⏳ Oluşturuluyor…'; }

  try {
    const kaynaklar = _aiKaynaklariTopla(sNo, aNo);
    if (!kaynaklar) {
      alert('Bu ayet için hiç meal/tefsir kaynağı yüklenmemiş. Önce "Meal Kaynakları" veya "Tefsir Kaynakları"ndan içerik yükleyin.');
      if (btn) { btn.disabled = false; btn.textContent = eskiMetin; }
      return;
    }

    const istek = `Ayet: ${kaynaklar.ayetRef}\n\nKaynaklar:\n\n${kaynaklar.kaynakMetni}\n\nYukarıdaki kaynaklara dayanarak bu ayet için sentez oluştur.`;
    const cevap = await _geminiApiCagir(AI_SISTEM_TALIMATI_SENTEZ, [{ rol: 'user', metin: istek }]);

    const mevcut = await _aiSohbetOku(ayetKey) || { mesajlar: [] };
    mevcut.sentez = cevap;
    await _aiSohbetYaz(ayetKey, mevcut);

    const ic = document.getElementById('yz-modal-ic');
    _yzModalIcerigiCiz(ic, ayetKey, mevcut);
  } catch(e) {
    alert('⚠️ Sentez oluşturulamadı: ' + e.message);
    if (btn) { btn.disabled = false; btn.textContent = eskiMetin; }
  }
}

async function _yzMesajGonder(ayetKey) {
  const [sNo, aNo] = ayetKey.split('_').map(Number);
  const girisKutusu = document.getElementById('yz-mesaj-girisi');
  const metin = girisKutusu.value.trim();
  if (!metin) return;

  const gonderBtn = document.getElementById('yz-gonder-btn');
  girisKutusu.value = '';
  girisKutusu.disabled = true;
  if (gonderBtn) gonderBtn.disabled = true;

  const mevcut = await _aiSohbetOku(ayetKey) || { sentez: null, mesajlar: [] };
  if (!mevcut.mesajlar) mevcut.mesajlar = [];
  mevcut.mesajlar.push({ rol: 'user', metin });

  const mesajListesi = document.getElementById('yz-mesaj-listesi');
  mesajListesi.innerHTML = '';
  mevcut.mesajlar.forEach(m => mesajListesi.appendChild(_yzMesajBalonu(m)));
  const bekleBalonu = document.createElement('div');
  bekleBalonu.style.cssText = 'align-self:flex-start;color:var(--muted);font-size:12.5px;padding:6px 12px;';
  bekleBalonu.textContent = '⏳ yazıyor…';
  mesajListesi.appendChild(bekleBalonu);
  mesajListesi.scrollTop = mesajListesi.scrollHeight;

  try {
    const kaynaklar = _aiKaynaklariTopla(sNo, aNo);
    const sure = SURELER[sNo-1];
    const baglam = kaynaklar
      ? `Ayet: ${kaynaklar.ayetRef}\n\nKullanıcının yüklediği kaynaklar:\n\n${kaynaklar.kaynakMetni}\n\n---\n\n`
      : `Ayet: ${(sure ? sure.isim : sNo)} ${sNo}:${aNo}\n\n(Bu ayet için kullanıcının yüklediği bir kaynak yok.)\n\n---\n\n`;

    // Sohbet geçmişini olduğu gibi gönder, sadece EN SON (yeni) kullanıcı mesajına kaynak bağlamını ekle
    const gonderilecek = mevcut.mesajlar.map(m => ({ rol: m.rol, metin: m.metin }));
    const sonIdx = gonderilecek.length - 1;
    gonderilecek[sonIdx].metin = baglam + gonderilecek[sonIdx].metin;

    const cevap = await _geminiApiCagir(AI_SISTEM_TALIMATI_SOHBET, gonderilecek);
    mevcut.mesajlar.push({ rol: 'model', metin: cevap });
    await _aiSohbetYaz(ayetKey, mevcut);

    mesajListesi.innerHTML = '';
    mevcut.mesajlar.forEach(m => mesajListesi.appendChild(_yzMesajBalonu(m)));
  } catch(e) {
    bekleBalonu.remove();
    const hataBalonu = document.createElement('div');
    hataBalonu.style.cssText = 'align-self:flex-start;color:var(--rust);font-size:12.5px;padding:6px 12px;';
    hataBalonu.textContent = '⚠️ ' + e.message;
    mesajListesi.appendChild(hataBalonu);
  } finally {
    girisKutusu.disabled = false;
    if (gonderBtn) gonderBtn.disabled = false;
    mesajListesi.scrollTop = mesajListesi.scrollHeight;
  }
}

function ayetButonSatiri(sNo, aNo) {
  const satir = document.createElement('div');
  satir.style.cssText = 'display:flex;gap:6px;margin:8px 0 4px;flex-wrap:wrap;';

  // Favori butonu — yıldız
  const favBtn = document.createElement('button');
  favBtn.className = 'ayet-ekstra-btn';
  favBtn.id = 'fav-btn-' + sNo + '-' + aNo;
  favBtn.dataset.goster = 'derinlik'; // sadece derinlikte
  const _favMi = _ayetFavoriMi(sNo, aNo);
  favBtn.textContent = _favMi ? '⭐ Favori' : '☆ Favori';
  if (_favMi) { favBtn.style.background = 'var(--gold)'; favBtn.style.color = '#fff'; favBtn.style.borderColor = 'var(--gold)'; }
  favBtn.onclick = () => _favoriToggle(sNo, aNo);

  // Notlar butonu
  const notlarBtn = document.createElement('button');
  notlarBtn.className = 'ayet-ekstra-btn';
  notlarBtn.id = 'notlar-modal-btn-' + sNo + '-' + aNo;
  notlarBtn.dataset.goster = 'derinlik';
  const notSayisi = ayetNotlariniGetir(sNo, aNo).length;
  notlarBtn.textContent = notSayisi > 0 ? '📂 Notlar (' + notSayisi + ')' : '📁 Notlar';
  notlarBtn.onclick = () => notlarModalAc(sNo, aNo);

  // İlişkili Ayetler butonu
  const iliskiliBtn = document.createElement('button');
  iliskiliBtn.className = 'ayet-ekstra-btn';
  iliskiliBtn.id = 'iliskili-btn-' + sNo + '-' + aNo;
  iliskiliBtn.dataset.goster = 'derinlik'; // sadece derinlikte
  const _iliskiliSayisi = iliskiliAyetleriGetir(sNo, aNo).length;
  iliskiliBtn.textContent = _iliskiliSayisi > 0 ? '🔗 İlişkili (' + _iliskiliSayisi + ')' : '🔗 İlişkili Âyet';
  if (_iliskiliSayisi > 0) { iliskiliBtn.style.borderColor = 'var(--teal)'; iliskiliBtn.style.color = 'var(--teal)'; iliskiliBtn.style.borderStyle = 'solid'; }
  iliskiliBtn.onclick = () => iliskiliAyetModalAc(sNo, aNo);

  // Yapay Zeka butonu (sentez + sohbet)
  const yzBtn = document.createElement('button');
  yzBtn.className = 'ayet-ekstra-btn';
  yzBtn.id = 'yz-btn-' + sNo + '-' + aNo;
  yzBtn.dataset.goster = 'derinlik';
  yzBtn.textContent = '🤖 Yapay Zeka';
  yzBtn.onclick = () => yapayZekaModalAc(sNo, aNo);

  satir.appendChild(favBtn);
  satir.appendChild(iliskiliBtn);
  satir.appendChild(yzBtn);
  if (typeof kutIlgiliButonuEkle === 'function') kutIlgiliButonuEkle(satir, sNo, aNo);
  if (typeof hadisButonuEkle === 'function') hadisButonuEkle(satir, sNo, aNo);
  if (typeof kavramButonuEkle === 'function') kavramButonuEkle(satir, sNo, aNo);
  if (typeof kumeyeEkleButonuEkle === 'function') kumeyeEkleButonuEkle(satir, sNo, aNo);
  return satir;
}



// ════════════════════════════════════════
//  FAVORİ SİSTEMİ
// ════════════════════════════════════════
function _favoriListesiGetir() {
  try { return JSON.parse(localStorage.getItem('favori_ayetler') || '[]'); } catch(e) { return []; }
}

function _ayetFavoriMi(sNo, aNo) {
  return _favoriListesiGetir().some(f => f.sNo === sNo && f.aNo === aNo);
}

function _favoriToggle(sNo, aNo) {
  const liste = _favoriListesiGetir();
  const idx = liste.findIndex(f => f.sNo === sNo && f.aNo === aNo);
  const sure = SURELER[sNo - 1];

  if (idx >= 0) {
    liste.splice(idx, 1);
  } else {
    liste.push({
      sNo, aNo,
      sure: sure ? sure.isim : String(sNo),
      ar: sure ? sure.ar : '',
      tarih: new Date().toLocaleDateString('tr-TR')
    });
  }
  localStorage.setItem('favori_ayetler', JSON.stringify(liste));

  // Butonu güncelle
  const btn = document.getElementById('fav-btn-' + sNo + '-' + aNo);
  if (btn) {
    const favMi = idx < 0; // idx < 0 ise yeni eklendi
    btn.textContent = favMi ? '⭐ Favori' : '☆ Favori';
    btn.style.background = favMi ? 'var(--gold)' : '';
    btn.style.color = favMi ? '#fff' : '';
    btn.style.borderColor = favMi ? 'var(--gold)' : '';
  }

  // Okunanlar ekranı açıksa yenile
  const favWrap = document.getElementById('favori-klasor-ic');
  if (favWrap) _favorilerRender(favWrap);
}

function _favorilerRender(ic) {
  ic.innerHTML = '';
  const liste = _favoriListesiGetir();

  if (liste.length === 0) {
    ic.innerHTML = '<div style="padding:16px 14px;color:var(--muted);font-size:13px;">Henüz favori âyet eklemediniz.<br>Âyetlerin altındaki ☆ butonunu kullanın.</div>';
    return;
  }

  // Surelere göre grupla
  const gruplar = {};
  liste.forEach(f => {
    const key = f.sNo;
    if (!gruplar[key]) gruplar[key] = { sNo: f.sNo, sure: f.sure, ar: f.ar, ayetler: [] };
    gruplar[key].ayetler.push(f);
  });

  // Sure sırasına göre sırala
  Object.values(gruplar).sort((a, b) => a.sNo - b.sNo).forEach(grup => {
    const sureBlok = document.createElement('div');
    sureBlok.style.cssText = 'margin-bottom:10px;';

    // Sure başlığı
    const sureHdr = document.createElement('div');
    sureHdr.style.cssText = 'display:flex;align-items:center;gap:10px;padding:8px 14px;background:var(--paper2);border-radius:10px 10px 0 0;border:1px solid var(--border);border-bottom:none;cursor:pointer;';
    sureHdr.innerHTML = `
      <div style="width:28px;height:28px;border-radius:7px;background:var(--gold);color:#fff;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;">${grup.sNo}</div>
      <div style="flex:1;">
        <div style="font-family:'Playfair Display',serif;font-size:14px;font-weight:600;color:var(--ink);">${grup.sure}</div>
        <div style="font-size:10px;color:var(--muted);">${grup.ayetler.length} favori âyet</div>
      </div>
      <div style="font-family:var(--ar-font);font-size:18px;color:var(--gold);">${grup.ar}</div>
    `;

    const ayetlerIc = document.createElement('div');
    ayetlerIc.style.cssText = 'border:1px solid var(--border);border-top:none;border-radius:0 0 10px 10px;overflow:hidden;';

    // Ayet kartları — ayet numarasına göre sırala
    grup.ayetler.sort((a, b) => a.aNo - b.aNo).forEach((f, idx) => {
      const ayetSatir = document.createElement('div');
      ayetSatir.style.cssText = 'padding:10px 14px;' + (idx < grup.ayetler.length - 1 ? 'border-bottom:1px solid var(--border);' : '') + 'background:var(--paper);';

      // Ayet ref + Arapça önizleme
      const refRow = document.createElement('div');
      refRow.style.cssText = 'display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;';

      const refEl = document.createElement('div');
      refEl.style.cssText = 'font-size:12px;font-weight:700;color:var(--gold);';
      refEl.textContent = f.sure + ' ' + f.sNo + ':' + f.aNo;

      const arOniz = document.createElement('div');
      arOniz.style.cssText = 'font-family:var(--ar-font);font-size:15px;color:var(--ink);direction:rtl;';
      const ck = f.sNo + ':' + f.aNo;
      arOniz.textContent = onizlemeCache[ck] ? onizlemeCache[ck].ar.substring(0, 40) + '…' : '﴿ ' + f.sNo + ':' + f.aNo + ' ﴾';

      refRow.appendChild(refEl);
      refRow.appendChild(arOniz);
      ayetSatir.appendChild(refRow);

      // Meal önizleme
      if (onizlemeCache[ck] && onizlemeCache[ck].meal) {
        const mealEl = document.createElement('div');
        mealEl.style.cssText = 'font-size:12px;color:var(--muted);line-height:1.6;margin-bottom:8px;';
        mealEl.textContent = onizlemeCache[ck].meal.substring(0, 100) + (onizlemeCache[ck].meal.length > 100 ? '…' : '');
        ayetSatir.appendChild(mealEl);
      }

      // Buton satırı
      const btnRow = document.createElement('div');
      btnRow.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap;';

      // Ayet detay butonu
      const detayBtn = document.createElement('button');
      detayBtn.style.cssText = 'padding:5px 10px;background:var(--ink);border:none;border-radius:6px;color:var(--gold2);font-size:11px;font-weight:700;cursor:pointer;';
      detayBtn.textContent = '▶ Ayet';
      detayBtn.onclick = () => ayetDetayAc(f.sNo, f.aNo);

      const iliskiliBtn2 = document.createElement('button');
      iliskiliBtn2.style.cssText = 'padding:5px 10px;background:none;border:1px solid var(--border);border-radius:6px;color:var(--ink);font-size:11px;cursor:pointer;';
      iliskiliBtn2.textContent = '🔗 İlişkili';
      iliskiliBtn2.onclick = () => iliskiliAyetModalAc(f.sNo, f.aNo);

      const silBtn = document.createElement('button');
      silBtn.style.cssText = 'padding:5px 10px;background:none;border:1px solid #f0c0b8;border-radius:6px;color:var(--rust);font-size:11px;cursor:pointer;margin-left:auto;';
      silBtn.textContent = '★ Çıkar';
      silBtn.onclick = () => _favoriToggle(f.sNo, f.aNo);

      btnRow.appendChild(detayBtn);
      btnRow.appendChild(iliskiliBtn2);
      btnRow.appendChild(silBtn);
      ayetSatir.appendChild(btnRow);
      ayetlerIc.appendChild(ayetSatir);
    });

    sureHdr.onclick = () => {
      ayetlerIc.style.display = ayetlerIc.style.display === 'none' ? 'block' : 'none';
    };

    sureBlok.appendChild(sureHdr);
    sureBlok.appendChild(ayetlerIc);
    ic.appendChild(sureBlok);
  });

  // Toplam sayı
  const toplamEl = document.createElement('div');
  toplamEl.style.cssText = 'text-align:center;padding:10px;font-size:11px;color:var(--muted);';
  toplamEl.textContent = 'Toplam ' + liste.length + ' favori âyet · ' + Object.keys(gruplar).length + ' sûre';
  ic.appendChild(toplamEl);
}

// ════════════════════════════════════════
//  KAVRAM ARAMASI
// ════════════════════════════════════════
let kavramAramaTimer = null;
const kavramCache = {};

function kavramAramaGecikme(q) {
  clearTimeout(kavramAramaTimer);
  if (!q || q.trim().length < 2) {
    document.getElementById('kavram-sonuclar').innerHTML = '';
    return;
  }
  kavramAramaTimer = setTimeout(() => kavramAra(q), 400);
}

async function kavramAra(q) {
  q = q.trim();
  if (!q || q.length < 2) return;
  const el = document.getElementById('kavram-sonuclar');
  el.innerHTML = '<div class="yukleniyor"><div class="spin"></div>Aranıyor…</div>';

  if (kavramCache[q]) {
    _kavramRender(kavramCache[q], q, el);
    return;
  }

  try {
    const r = await fetch('https://api.acikkuran.com/search?q=' + encodeURIComponent(q) + '&author_id=107');
    const d = await r.json();
    const sonuclar = d.data || d.results || [];
    kavramCache[q] = sonuclar;
    _kavramRender(sonuclar, q, el);
  } catch(e) {
    el.innerHTML = '<div style="text-align:center;padding:20px;color:var(--rust)">Arama başarısız. İnternet bağlantısını kontrol edin.</div>';
  }
}

function _kavramRender(sonuclar, q, el) {
  el.innerHTML = '';
  if (!sonuclar || sonuclar.length === 0) {
    el.innerHTML = '<div class="kavram-sonuc-info">Sonuç bulunamadı.</div>';
    return;
  }

  const info = document.createElement('div');
  info.className = 'kavram-sonuc-info';
  info.textContent = sonuclar.length + ' âyet bulundu';
  el.appendChild(info);

  sonuclar.slice(0, 30).forEach(item => {
    const verse = item.verse || item;
    const sNo = verse.surah_id || verse.surah?.id;
    const aNo = verse.verse_number || verse.id;
    if (!sNo || !aNo) return;

    const sure = SURELER[sNo - 1];
    const kart = document.createElement('div');
    kart.className = 'kavram-ayet-kart';
    kart.onclick = () => {
      tabGec('kuran');
      setTimeout(() => ayetDetayAc(sNo, aNo), 300);
    };

    const ref = document.createElement('div');
    ref.className = 'kavram-ref';
    ref.textContent = (sure ? sure.isim : 'Sûre ' + sNo) + ' · ' + sNo + ':' + aNo;

    const ar = document.createElement('div');
    ar.className = 'kavram-ar';
    ar.textContent = verse.verse || verse.arabic || '';

    const meal = document.createElement('div');
    meal.className = 'kavram-meal';
    const mealTxt = verse.translation?.text || verse.text || verse.meal || '';
    // Aranan kelimeyi vurgula
    if (mealTxt && q) {
      const regex = new RegExp('(' + q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'gi');
      meal.innerHTML = mealTxt.replace(regex, '<span class="kavram-highlight">$1</span>');
    } else {
      meal.textContent = mealTxt;
    }

    kart.appendChild(ref);
    if (ar.textContent) kart.appendChild(ar);
    kart.appendChild(meal);
    el.appendChild(kart);
  });

  if (sonuclar.length > 30) {
    const more = document.createElement('div');
    more.className = 'kavram-sonuc-info';
    more.textContent = '+ ' + (sonuclar.length - 30) + ' sonuç daha — aramayı daraltın';
    el.appendChild(more);
  }
}



// ════════════════════════════════════════
//  PDF TEFSİR VERİTABANI — Gömülü JSON
