/** Oyunun, panelin ve sunucunun (sunucu/) ortak bildiği şeyler. Reklamların kendisi panelden girilir, depoda durur */
export const KATEGORILER = {
  yeme: 'Yeme içme',
  market: 'Market ve gıda',
  giyim: 'Giyim ve ayakkabı',
  kuyum: 'Kuyumcu',
  guzellik: 'Berber ve güzellik',
  telefon: 'Telefon ve elektronik',
  ev: 'Ev ve mobilya',
  arac: 'Araç ve tamir',
  egitim: 'Eğitim ve kurs',
  emlak: 'Emlak ve inşaat',
  diger: 'Diğer',
};
/**
 * Satılan reklam alanları, en göz önündekinden başlayarak. adet: aynı anda kaç esnafa satılır.
 * Yoldakilerde (sokak) her esnafın kendi yüzü vardır; giris ve tam'da esnaflar sırayla görünür.
 * Yüzlerin resimdeki yeri esnafpano.ts GOZLER'dedir; yüz sayısı adet'in katıdır, artan yüzler aynı esnafa ikinci kez verilir
 */
export const ALANLAR = {
  giris: { ad: 'Günün esnafı', nerede: 'Açılış ekranında, BAŞLA’nın altında', adet: 4 },
  tam: { ad: 'Tam ekran reklam', nerede: 'Yakalanan devam etmek isteyince 6 saniye', adet: 4 },
  tavan: { ad: 'Tavan panosu', nerede: 'Elma Sokağı ve Çarşı’da, koşunun başında tepede asılı', adet: 2, sokak: true },
  duvar: { ad: 'Bina duvarı', nerede: 'Gülistan ve Turgut Özal’da cepheler, Gülistan’a gerilen bez', adet: 4, sokak: true },
  ayakli: { ad: 'Ayaklı pano', nerede: 'Gülistan’ın ortasında, iki bulvarda kaldırım ve duraklar', adet: 4, sokak: true },
  ekran: { ad: 'Dev ekran', nerede: 'Gülistan ve iki bulvarda ışıklı ekran', adet: 2, sokak: true },
  otobus: { ad: 'Otobüs arkası', nerede: 'İki bulvarda koşanın önünden giden otobüsler', adet: 2, sokak: true },
  tak: { ad: 'Dev tak', nerede: 'Atatürk Bulvarı’nda yolu boydan boya geçer, altından kayılır', adet: 2, sokak: true },
  aski: { ad: 'Askılı pano', nerede: 'Atatürk Bulvarı’nda, altından kayılır', adet: 2, sokak: true },
  atla: { ad: 'Yol panosu', nerede: 'Atatürk Bulvarı’nda, üstünden atlanır', adet: 3, sokak: true },
  saha: { ad: 'Saha kenarı', nerede: 'Stadyumda sahanın çevresi', adet: 6, sokak: true },
};
export const SOKAK_ALAN = Object.keys(ALANLAR).filter((a) => ALANLAR[a].sokak);

/** Bu alanda, verilen günler içinde aynı anda en çok kaç reklam var (haric: düzenlenen reklamın kendisi). Boş gün sınırsızdır */
export function dolu(liste, alan, bas = '', son = '', haric = '') {
  const l = liste.filter((e) => e.acik && e.id !== haric && e.alanlar.includes(alan) && (!son || !e.bas || e.bas <= son) && (!bas || !e.son || e.son >= bas));
  const var_ = (g) => l.filter((e) => (!e.bas || e.bas <= g) && (!e.son || e.son >= g)).length;
  return Math.max(0, ...[bas, ...l.map((e) => e.bas).filter((g) => g > bas)].map(var_));
}
/** Reklamın renkleri: [zemin, yazı] */
export const RENKLER = [
  ['#a8261c', '#fff6e0'],
  ['#7a1420', '#fff3d6'],
  ['#12324a', '#ffd97a'],
  ['#1f5a34', '#fff2c9'],
  ['#ffc53d', '#2a1d05'],
  ['#1b1a1d', '#e9d3a2'],
  ['#fbf4e4', '#8a1d45'],
  ['#5a1f86', '#ffffff'],
];
/** Sayılanlar: sokaktaki her alanın önünden geçildi, karşılamada göründü, tam ekran açıldı, sonuna dek izlendi, düğmesine dokunuldu */
export const OLAYLAR = [...SOKAK_ALAN, 'giris', 'acildi', 'izlendi', 'tik'];
