/* 7d-kutuphane-kategori.js — Kütüphane liste ekranı için kitap kategorileri.
 * Anahtar: kitap adı (küçük harf, .txt yok), değer: kategori. Burada olmayan kitap "Diğer" olur.
 * Kategoriyi uygulamada da (kartta 🏷) değiştirebilirsiniz; o seçim bu listenin önüne geçer.
 * Bu dosyayı elle de düzenleyebilirsiniz: yeni kitap eklemek için bir satır eklemeniz yeter. */
window.KUT_KATEGORI_SIRA = ['Tefsir', 'Hadis', 'Kavramlar', 'İnanç ve ahiret', 'Peygamberler ve kıssalar', 'Ahlak ve toplum', "Kur'an ilimleri ve konular"];
window.KUT_KATEGORI = {
  'ahkam tefsir': 'Tefsir', 'sabuni ahkam tefsir': 'Tefsir', 'sabuni 1': 'Tefsir', 'okuyan tefsir': 'Tefsir',
  'müşkül ayetler tefsiri': 'Tefsir', 'uzay ayetler tefsiri': 'Tefsir', 'tefsir de israiliyyat': 'Tefsir',
  'ibn_kesir_hayati_ve_tefsir_ilkeleri': 'Tefsir', 'ibn_kesir_tefsir_usulu': 'Tefsir',
  'hadis e kitabı': 'Hadis', 'ilahi hadisler': 'Hadis', 'serlevha hadisler': 'Hadis', 'namaz hadis': 'Hadis',
  'mucemus sagır 2': 'Hadis', 'mucemus sagır1': 'Hadis', 'kitabuz zühd': 'Hadis', 'kitabuz zühd2': 'Hadis',
  'hadislerin kurana arzı': 'Hadis',
  'kura da temel kavamlar': 'Kavramlar', 'kurani kavramlar': 'Kavramlar', 'kuran kavramlarıı': 'Kavramlar',
  'kuranın temel kavramları. (öztürk)': 'Kavramlar', 'tefsir kavramlar1': 'Kavramlar', 'tefsir kavramlar2': 'Kavramlar',
  'kuran da siyasi kavramlar': 'Kavramlar',
  'esmai hüsna': 'İnanç ve ahiret', 'ayet ve hadislerle esmai husna': 'İnanç ve ahiret',
  'kuran allahı nasıl tanıtıyor': 'İnanç ve ahiret', 'kuran da uluhiyet': 'İnanç ve ahiret', 'gaybdan haberler': 'İnanç ve ahiret',
  'cehennem hayatı': 'İnanç ve ahiret', 'cennetin tasviri 1': 'İnanç ve ahiret', 'cennetin tasviri 2': 'İnanç ve ahiret',
  'kuran da reenkarnasyon': 'İnanç ve ahiret', 'kuran ve hadise göre cin ve büyü': 'İnanç ve ahiret',
  'kuran ve hadislere göre şeytan': 'İnanç ve ahiret', 'kuran ve şefaat': 'İnanç ve ahiret',
  'islamın kabul veya reddettiği halk inançları': 'İnanç ve ahiret',
  'kıssaların karşılaştırılması': 'Peygamberler ve kıssalar', 'kuran da helak olan kavimler': 'Peygamberler ve kıssalar',
  'kuran da adı geçen peygamberler': 'Peygamberler ve kıssalar', 'kuran da pegamber duaları': 'Peygamberler ve kıssalar',
  'kuran da mucize ve peygamber': 'Peygamberler ve kıssalar', 'peygambere yapılan uyarılar': 'Peygamberler ve kıssalar',
  'peygamberesorulan 13 soru': 'Peygamberler ve kıssalar', 'kuran da ehlikitap': 'Peygamberler ve kıssalar',
  'kuran coğrafyası': 'Peygamberler ve kıssalar', 'cahiliye örf ve adetleri': 'Peygamberler ve kıssalar',
  'ahlaki karamlar da anlam arayışı': 'Ahlak ve toplum', 'büyük günahlar': 'Ahlak ve toplum', 'günahlar tövbe ve istiğfar': 'Ahlak ve toplum',
  'kuran da ahlak': 'Ahlak ve toplum', 'kuran da cehalet': 'Ahlak ve toplum', 'kuran da denge ve insan': 'Ahlak ve toplum',
  'kuran da insan psikolojisi': 'Ahlak ve toplum', 'kuran da kalp': 'Ahlak ve toplum', 'kuran da günah': 'Ahlak ve toplum',
  'kuran da zulüm': 'Ahlak ve toplum', 'kuran da zikir': 'Ahlak ve toplum', 'kuranda dua': 'Ahlak ve toplum',
  'kuranda iman psikoojisi': 'Ahlak ve toplum', 'kuranda imtihan': 'Ahlak ve toplum', 'hayatı doğru yaşamak': 'Ahlak ve toplum',
  'kuran da fitne': 'Ahlak ve toplum', 'güzellikler dini islam': 'Ahlak ve toplum', 'kurandan öğütler': 'Ahlak ve toplum',
  'dinde ölçülü olmak': 'Ahlak ve toplum', 'dinde zorlama ve şiddet': 'Ahlak ve toplum',
  'emri bilmaruf ve nehyianil munker': 'Ahlak ve toplum', 'kadın': 'Ahlak ve toplum', 'kuran yorumlarında kadın': 'Ahlak ve toplum',
  'kuran da ölçü veahenk': 'Ahlak ve toplum',
  'kuran bilimi': "Kur'an ilimleri ve konular", 'nasih mesuh': "Kur'an ilimleri ve konular", 'kuranda nesh': "Kur'an ilimleri ve konular",
  'vahidi esbabu nuzul': "Kur'an ilimleri ve konular", 'surelerin isimleri': "Kur'an ilimleri ve konular",
  'kuranın bütünlüğü üzerine': "Kur'an ilimleri ve konular", 'kuran niçin indirildi': "Kur'an ilimleri ve konular",
  'kainat kıtabını okumak': "Kur'an ilimleri ve konular", 'kuran dersleri': "Kur'an ilimleri ve konular",
  'temel kaynağınız kuran': "Kur'an ilimleri ve konular", 'kuranın aa konuları': "Kur'an ilimleri ve konular",
  'kuranın temel konuları 1. bölüm': "Kur'an ilimleri ve konular", 'kuranın temel konuları 2. bölüm': "Kur'an ilimleri ve konular",
  'gerçek din bu': "Kur'an ilimleri ve konular", 'kuran daki islam(öztürk)': "Kur'an ilimleri ve konular",
  'kuran okurken zihnne takılan ayetler': "Kur'an ilimleri ve konular", 'kuran ve hadiste israiliyyat': "Kur'an ilimleri ve konular"
};
