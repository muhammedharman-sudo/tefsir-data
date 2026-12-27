/* Sûrelerin başlangıçlarına göre tasnifi — kaynak: kullanıcının yüklediği "Sûre tasnifi" metni.
   Sûre numaraları metindeki parantezlerden alınmıştır; kendimden tasnif eklenmemiştir. */
const SURE_TASNIF = [
  { kod: 'kasem', kisa: 'Kasem', ikon: '🔰', grup: 'Başlangıç tasnifi', ad: 'Kasem (yemin) ile başlayan', ozet: "Kur'ân-ı Kerîm'de 17 sûre yemin ifadesiyle başlar.",
    alt: [
      { ad: 'Vâv-ı kasem ile başlayan 15 sûre', s: [37, 51, 52, 53, 77, 79, 85, 86, 89, 91, 92, 93, 95, 100, 103] },
      { ad: 'Lâ uksimu ile başlayan 2 sûre', s: [75, 90] } ] },
  { kod: 'sart', kisa: 'Şart', ikon: '❓', grup: 'Başlangıç tasnifi', ad: 'Şart cümlesi ile başlayan', ozet: 'Toplam 7 sûredir. Genellikle إِذَا (İzâ) şart edatıyla başlarlar.',
    alt: [{ ad: '', s: [56, 63, 81, 82, 84, 99, 110] }] },
  { kod: 'emir', kisa: 'Emir', ikon: '📣', grup: 'Başlangıç tasnifi', ad: 'Emir cümlesi ile başlayan', ozet: 'Toplam 6 sûredir.',
    alt: [
      { ad: 'قُلْ (Kul) – De ki', s: [72, 109, 112, 113, 114] },
      { ad: 'اِقْرَأْ (İkra) – Oku', s: [96] } ] },
  { kod: 'soru', kisa: 'Soru', ikon: '❔', grup: 'Başlangıç tasnifi', ad: 'Soru ile başlayan', ozet: 'Toplam 6 sûredir.',
    alt: [
      { ad: 'Hemze (أ) ile başlayanlar', s: [94, 105, 107] },
      { ad: 'Hel (هَلْ) ile başlayanlar', s: [76, 88] },
      { ad: 'An (عَمَّ) ile başlayan', s: [78] } ] },
  { kod: 'dilek', kisa: 'Dilek', ikon: '🤲', grup: 'Başlangıç tasnifi', ad: 'Dilek ve temenni (beddua) ile başlayan', ozet: 'Geleneksel tasnifte 3 sûredir.',
    not: "Klasik tasnifte dilek ifadesi altında ele alınsa da Mutaffifîn ve Hümeze'deki veyl tehdit ve beddua, Tebbet'teki ifade ise beddua niteliğindedir.",
    alt: [{ ad: '', s: [83, 104, 111] }] },
  { kod: 'hamd', kisa: 'Hamd', ikon: '🌿', grup: 'Başlangıç tasnifi', ad: 'Hamd ile başlayan', ozet: "Allah'ı hamd, tesbih ve tâzimle öven sûreler toplam 14'tür.",
    alt: [
      { ad: 'Elhamdülillah ile başlayan 5 sûre', s: [1, 6, 18, 34, 35] },
      { ad: 'Tebâreke ile başlayan 2 sûre', s: [25, 67] },
      { ad: "Tesbih ve Allah'ı yüceltme ile başlayan 7 sûre", s: [17, 57, 59, 61, 62, 64, 87] } ] },
  { kod: 'nida', kisa: 'Nidâ', ikon: '📢', grup: 'Başlangıç tasnifi', ad: 'Nidâ (hitap) ile başlayan', ozet: 'Toplam 10 sûredir.',
    alt: [
      { ad: 'Ey insanlar hitabıyla başlayanlar', s: [4, 22] },
      { ad: 'Ey iman edenler hitabıyla başlayanlar', s: [5, 49, 60] },
      { ad: 'Ey Nebî hitabıyla başlayanlar', s: [33, 65, 66] },
      { ad: 'Ey örtüsüne bürünen hitabıyla başlayanlar', s: [73, 74] } ] },
  { kod: 'haber', kisa: 'Haber', ikon: '📰', grup: 'Başlangıç tasnifi', ad: 'Haber cümlesi ile başlayan', ozet: "Klasik Fevâtihu's-Suver tasnifinde 21 sûre olarak sayılır.",
    not: "Bazı kaynaklarda Kıyâme, Beled ve başka sûrelerin haber cümlesi tasnifine alınması sebebiyle sayılarda farklılık görülebilir. Burada klasik 21 sûrelik tasnif esas alınmıştır.",
    alt: [{ ad: '', s: [8, 9, 16, 21, 23, 24, 39, 47, 48, 54, 55, 58, 69, 70, 71, 80, 97, 98, 101, 102, 108] }] },
  { kod: 'havamim', kisa: 'Havâmîm', ikon: '🔤', grup: 'Özel başlangıç harfleri', ad: 'Havâmîm sûreleri', ozet: 'Havâmîm, başında حٰمٓ (Hâ Mîm) bulunan ve art arda gelen 7 sûredir. Bu yedi sûreye topluca Havâmîm veya Âl-i Hâmîm denilir.',
    alt: [{ ad: '', s: [40, 41, 42, 43, 44, 45, 46] }] },
  { kod: 'mukattaa', kisa: 'Mukattaa', ikon: '🔣', grup: 'Özel başlangıç harfleri', ad: 'Hurûf-ı Mukattaa ile başlayan', ozet: "Hurûf-ı Mukattaa, bazı sûrelerin başında bulunan ve harflerin isimleriyle ayrı ayrı okunan kesik harflerdir. Kur'ân'da 29 sûrenin başında yer alır; toplam 14 farklı harften meydana gelir.",
    not: 'Şûrâ sûresinin başlangıcında Hâ Mîm ile birlikte Ayn Sîn Kâf da bulunur. Bu nedenle Şûrâ, Hurûf-ı Mukattaa tasnifinde bir sûredir ve Havâmîm grubuna da dahildir.',
    alt: [
      { ad: 'الم', s: [2, 3, 29, 30, 31, 32] },
      { ad: 'الر', s: [10, 11, 12, 14, 15] },
      { ad: 'المص', s: [7] },
      { ad: 'المر', s: [13] },
      { ad: 'كهيعص', s: [19] },
      { ad: 'طه', s: [20] },
      { ad: 'طسم', s: [26, 28] },
      { ad: 'طس', s: [27] },
      { ad: 'يس', s: [36] },
      { ad: 'ص', s: [38] },
      { ad: 'ق', s: [50] },
      { ad: 'ن', s: [68] },
      { ad: 'حم', s: [40, 41, 43, 44, 45, 46] },
      { ad: 'حم عسق', s: [42] } ] }
];
SURE_TASNIF.forEach((t) => { t.hepsi = []; t.alt.forEach((a, i) => a.s.forEach((n) => { if (t.hepsi.indexOf(n) < 0) t.hepsi.push(n); })); t.set = new Set(t.hepsi); });

/* Sûre listesindeki açılır menüye (Mekkî/Medenî seçicisi) tasnifleri ekler */
(function tasnifSecenekleri() {
  function doldur() {
    const sel = document.getElementById('tip-select'); if (!sel || sel.dataset.tasnif) return; sel.dataset.tasnif = '1';
    let og = null, son = '';
    SURE_TASNIF.forEach((t) => {
      if (t.grup !== son) { son = t.grup; og = document.createElement('optgroup'); og.label = t.grup; sel.appendChild(og); }
      const o = document.createElement('option'); o.value = 't:' + t.kod; o.textContent = t.ikon + ' ' + t.kisa + ' (' + t.hepsi.length + ')'; og.appendChild(o);
    });
  }
  if (document.getElementById('tip-select')) doldur(); else document.addEventListener('DOMContentLoaded', doldur);
})();
