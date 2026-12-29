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
/** sokak: panolar ve duvarlar; giris: karşılama ekranındaki "Günün esnafı"; tam: yakalanınca çıkan 6 saniyelik tam ekran */
export const YERLER = { sokak: 'Sokak panoları ve duvarlar', giris: 'Karşılama ekranı', tam: 'Tam ekran reklam' };
/** Görünürlük: her paket hangi yerlerde çıkar */
export const PAKETLER = {
  bronz: { ad: 'Bronz', yerler: ['sokak'] },
  gumus: { ad: 'Gümüş', yerler: ['sokak', 'giris'] },
  altin: { ad: 'Altın', yerler: ['sokak', 'giris', 'tam'] },
};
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
/** Sayılanlar: sokakta önünden geçildi, karşılamada göründü, tam ekran açıldı, sonuna dek izlendi, düğmesine dokunuldu */
export const OLAYLAR = ['sokak', 'giris', 'acildi', 'izlendi', 'tik'];
