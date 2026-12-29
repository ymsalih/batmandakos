/**
 * Oyunun kuralları. Görüntüden (three.js) tamamen bağımsızdır: test/denge.ts aynı kuralları otomatik
 * oyuncularla yüzlerce kez oynatıp zorluğu ölçer.
 *
 * Cadde dümdüzdür. Her şeyin yeri s (koşunun başından ileri, m) ve x (yana, m) ile tutulur.
 */

// ------------------------------------------------------------------ Cadde ve ayarlar

export const LANE_W = 2.1;
/** Koşulan yolun yarı genişliği */
export const HALF = 4.2;
/** Alo Tevşo Çarşısı'nda tablaların arası daha dar */
export const HALF_CARSI = 3.25;
/** Bina cephelerinin orta çizgiye uzaklığı; arası ağaçlık ve vitrin önü */
export const CEPHE = 7;
/** Koşu sokağın bu noktasından başlar (arkası da dolu görünsün) */
export const BAS = 24;
export interface Sokak {
  id: 'elma' | 'carsi' | 'gulistan' | 'ata' | 'ozal' | 'istiklal' | 'batiraman' | 'stadyum' | 'site' | 'kira' | 'malabadi' | 'hasankeyf';
  ad: string;
  /** "… yakaladı" cümlesindeki hâli */
  yer: string;
  /** 100'ün katı olmalı: görüntü 100 m'lik parçalarla kurulur */
  uzunluk: number;
  /** Ekrandaki hedef: "Heykele 340 m" */
  hedef: number;
  hedefYazi: string;
  hedefAd: string;
  /** El heykelinin sokak içindeki yerleri */
  heykel: number[];
  /** Sonuna varınca verilen */
  odul?: { mal: Mal; n: number };
}
/** Koşu sırası; hep baştan, Elma Sokağı'ndan başlar */
export const SOKAKLAR: Sokak[] = [
  { id: 'elma', ad: 'Elma Sokağı', yer: 'Elma Sokağı’nda', uzunluk: 300, hedef: 300, hedefYazi: 'Çarşı’ya', hedefAd: 'Çarşı', heykel: [] },
  { id: 'carsi', ad: 'Alo Tevşo Çarşısı', yer: 'Alo Tevşo Çarşısı’nda', uzunluk: 300, hedef: 300, hedefYazi: 'Gülistan’a', hedefAd: 'Gülistan', heykel: [] },
  // Heykel hem girişte karşılar hem de caddenin öbür başında bekler
  { id: 'gulistan', ad: 'Gülistan Caddesi', yer: 'Gülistan’da', uzunluk: 600, hedef: 570, hedefYazi: 'Heykele', hedefAd: 'Heykel', heykel: [52, 570], odul: { mal: 'cay', n: 50 } },
  // Gündüz, ağaçlı refüj, ana yol ve yan yol: sondaki fıskiyeli dörtyola koşulur, oraya varırken güneş batar
  { id: 'ata', ad: 'Atatürk Bulvarı', yer: 'Atatürk Bulvarı’nda', uzunluk: 600, hedef: 595, hedefYazi: 'Dörtyola', hedefAd: 'Dörtyol', heykel: [], odul: { mal: 'altin', n: 50 } },
  // Akşam olur: araçların arasından koşulur, sonda Atatürk Parkı'nın ışıklı kalbi bekler
  { id: 'ozal', ad: 'Turgut Özal Bulvarı', yer: 'Turgut Özal’da', uzunluk: 600, hedef: 560, hedefYazi: 'Parka', hedefAd: 'Atatürk Parkı', heykel: [], odul: { mal: 'altin', n: 50 } },
  // Gün doğar, şehirden çıkılır: çay kıyısı, tepe, köprü ve Hasankeyf (gezi.ts)
  { id: 'istiklal', ad: 'İstiklal Parkı', yer: 'İstiklal Parkı’nda', uzunluk: 400, hedef: 390, hedefYazi: 'Batıraman Yolu’na', hedefAd: 'Batıraman Yolu', heykel: [], odul: { mal: 'misir', n: 50 } },
  // Çevre yolu sola kıvrılır, stadyum sağda kalır: önce duvarı boyunca etrafı dolanılır, sonra tünelden girilir; pistte bir tur, ardından saha, karşı tünelden Site (stat.ts, kivrim.ts)
  { id: 'batiraman', ad: 'Batıraman Yolu', yer: 'Batıraman Yolu’nda', uzunluk: 300, hedef: 300, hedefYazi: 'Stadyuma', hedefAd: 'Stadyum', heykel: [], odul: { mal: 'para72', n: 50 } },
  { id: 'stadyum', ad: 'Şehir Stadyumu', yer: 'Şehir Stadyumu’nda', uzunluk: 900, hedef: 890, hedefYazi: 'Site’ye', hedefAd: 'Site', heykel: [], odul: { mal: 'top', n: 50 } },
  // Yeşil lojman mahallesi: ağaçların arasındaki parke yürüyüş yolu (site.ts)
  { id: 'site', ad: 'Petrol Sitesi', yer: 'Site’de', uzunluk: 500, hedef: 490, hedefYazi: 'Kıra Dağı’na', hedefAd: 'Kıra Dağı', heykel: [], odul: { mal: 'dondurma', n: 50 } },
  { id: 'kira', ad: 'Kıra Dağı', yer: 'Kıra Dağı’nda', uzunluk: 400, hedef: 390, hedefYazi: 'Malabadi’ye', hedefAd: 'Malabadi', heykel: [], odul: { mal: 'gelincik', n: 50 } },
  { id: 'malabadi', ad: 'Malabadi Köprüsü', yer: 'Malabadi’de', uzunluk: 400, hedef: 250, hedefYazi: 'Köprüye', hedefAd: 'Malabadi Köprüsü', heykel: [], odul: { mal: 'balik', n: 50 } },
  { id: 'hasankeyf', ad: 'Hasankeyf', yer: 'Hasankeyf’te', uzunluk: 600, hedef: 590, hedefYazi: 'Kaleye', hedefAd: 'Kale', heykel: [], odul: { mal: 'incir', n: 50 } },
];
/** Şehir dışındaki açık yerler */
export const GEZI: Sokak['id'][] = ['istiklal', 'batiraman', 'stadyum', 'site', 'kira', 'malabadi', 'hasankeyf'];
export const DONGU = SOKAKLAR.reduce((t, q) => t + q.uzunluk, 0);
/** Bu noktada hangi sokaktayız: i sırası, q sokağın içindeki yer, bas sokağın başladığı yer */
export function sokakta(s: number): { sokak: Sokak; i: number; q: number; bas: number } {
  let bas = Math.floor(s / DONGU) * DONGU;
  for (let i = 0; ; i++) {
    const sokak = SOKAKLAR[i];
    if (s < bas + sokak.uzunluk || i === SOKAKLAR.length - 1) return { sokak, i, q: s - bas, bas };
    bas += sokak.uzunluk;
  }
}
/**
 * Koşu dalga dalgadır: her üç sokağın ikisinde hızlı koşu vardır, araları soluk aldırır. Hangileri olduğu ve nerede başladığı
 * turdan tura değişir. İlk turda Elma ile Çarşı'da yoktur, oyun orada öğrenilir. Bölümlerin boyu da hızla uzar, tepki süresi aynı kalır. 0 yok – 1 tam hızda
 */
export function hizliKosu(s: number): number {
  const tur = Math.floor(s / DONGU) + 1;
  const { sokak, i, q } = sokakta(s);
  if (!i || (tur < 2 && i < 2) || (i + tur) % 3 === 0) return 0;
  const boy = Math.min(220, sokak.uzunluk * 0.5);
  const bas = 40 + (sokak.uzunluk - boy - 80) * (((i * 5 + tur * 3) % 7) / 6);
  return Math.max(0, Math.min(1, (q - bas) / 22, (bas + boy - q) / 30));
}
/** Batıraman Yolu'nda ana yolun sola kıvrıldığı yer; araçlar bundan önce biter */
export const CATAL = 190;
/** Stadyumun içindeki yerler: on ve son dış cephe, ic0–ic1 pist ve saha; aralarında tünel vardır. Baştan on'a kadar stadyumun etrafı dolanılır */
export const STAT = { on: 344, ic0: 374, ic1: 806, son: 836 };
/** Pistin bitip çim sahanın başladığı yer */
export const PIST = 575;
const HEYKELLER = SOKAKLAR.flatMap((k, i) => k.heykel.map((h) => SOKAKLAR.slice(0, i).reduce((t, q) => t + q.uzunluk, 0) + h));
/**
 * Gülistan'ın orta sırası: pano, su havuzu, pano; sonra boşluk ve yeniden. Yerleri sabittir, caddeyle birlikte çizilir.
 * ilk: ilk takımın sokak içindeki yeri, ara: takımdan takıma, havuz ve boy: ilk panodan havuzun ortasına ve son panoya
 */
export const ORTA = { ilk: 104, ara: 56, adet: 8, havuz: 9, boy: 18 };
const ORTALAR = Array.from({ length: ORTA.adet }, (_, i) => SOKAKLAR.slice(0, 2).reduce((t, q) => t + q.uzunluk, 0) + ORTA.ilk + i * ORTA.ara);
const GRAVITY = -38;
const JUMP_V = 12.6;
const SLIDE_TIME = 0.62;
const PLAYER_H = 1.7;
const SLIDE_H = 0.8;
const HALF_W = 0.32;
const HALF_L = 0.3;

export const AYAR = {
  /** Koşulan metreye göre hız: her metrede biraz artar, hiç durmaz; artış başta hızlı, sonra yavaştır. Zorluğu asıl bölümler artırır */
  hiz: (D: number): number => 16 + (15 * D) / (D + 3600),
  /**
   * Çarpan sendeler, esnaf peşine düşer. Bu süre (sn) dolmadan yeniden çarpan yakalanır. İlerledikçe ve art arda çarptıkça
   * (kez: bu kaçıncı) esnaf daha inatçıdır: ilk hata kolay atlatılır, hep çarpan yanar
   */
  toparla: (D: number, kez: number): number => Math.min(12, 1.8 + 9.2 * Math.min(1, D / 5000) + 0.7 * (kez - 1)),
  /** Bu kadar metre temiz koşunca bir çarpma unutulur */
  unut: 100,
  sepetSure: 9,
  davulSure: 7,
  ucusSure: 7,
  /** Bölümlerdeki bir dilimin süresi (sn): iki engelin arası 2–3 dilimdir */
  dilim: (D: number): number => 0.54 - 0.14 * Math.min(1, D / 4000) ** 0.7 - 0.02 * clamp((D - 5300) / 10600, 0, 1),
  /** Hızlı koşunun ve aralarının hız çarpanı; hızlı koşu her turda biraz daha hızlıdır */
  hizK: (s: number): number => 0.97 + [0.12, 0.18, 0.22, 0.25][Math.min(3, Math.floor(s / DONGU))] * hizliKosu(s),
  /** Bir güç ile sonraki arası (m) */
  gucAra: 190,
};

// ------------------------------------------------------------------ Türler

export type Kind =
  // İkinci turda sokaklara eklenenler; yine her biri bir yerindir (bkz. Kur.yeni)
  | 'tulum' | 'baharat' | 'ayakkabi' | 'ilankule' | 'gelin' | 'satranc' | 'makara' | 'kupa' | 'taktik' | 'kumhavuz' | 'yayik' | 'kelek' | 'bakirci'
  // Atla: şeridi kaplayan alçak engel. Hepsinde çizgili levha vardır
  | 'teneke' | 'legen' | 'cuval' | 'karpuz' | 'sebzekasa' | 'cicek' | 'boyaci' | 'alcakpano' | 'isikpano' | 'bank' | 'boruhat' | 'turnike' | 'gazoz' | 'engelcik' | 'minikale' | 'calicit' | 'tahterevalli' | 'mangal' | 'tasduvar' | 'odun' | 'sandal' | 'comlek' | 'tasblok'
  // Eğil: sarı-siyah iki ayaklı kapı. takpano yolu baştan başa geçer
  | 'mumbar' | 'ortu' | 'branda' | 'askipano' | 'takpano' | 'isikkemer' | 'flama' | 'boru' | 'pankart' | 'filet' | 'gulkemer' | 'camasir' | 'dal' | 'agkapi' | 'kilim'
  // Kaç: tezgâh, kulübe, yığın. Elma'dakiler alçaktır, dükkân önündeki malın boyundadır
  | 'bidon' | 'kelleci' | 'iskembeci' | 'tablaci' | 'yesillikci' | 'tabla' | 'cicekci' | 'manken' | 'ledpano' | 'misirci' | 'pamukcu' | 'cardak' | 'bisiklet' | 'baloncu' | 'kitaplik' | 'varil' | 'karpuzcu' | 'pamuk'
  | 'kofteci' | 'gise' | 'formaci' | 'bayrakci' | 'baraj' | 'topkafes' | 'yedek' | 'caymasa' | 'kaydirak' | 'posta' | 'kovan' | 'cadir' | 'cesme' | 'balikci' | 'cayci' | 'aglik' | 'hediyelik' | 'dokuma' | 'kup'
  // Üstünde koşulanlar (bkz. UST): iki bulvarda araçlar; parkta sahne, Batıraman'da boru yığını, Kıra'da saman balyası, köprüde onarım iskelesi, Hasankeyf'te kaya basamak. rampa bulvarların, kalas öbür yerlerin rampasıdır
  | 'oto' | 'dolmus' | 'otobus' | 'sahne' | 'borular' | 'balya' | 'iskele' | 'basamak' | 'rampa' | 'kalas'
  // Gülistan: ayaklı reklam panosu (kaç) ve su havuzu (üstünden atla). Yerlerinden oynamazlar
  | 'pano' | 'havuz' | 'heykel';
/** Çarpınca devrilmeyenler */
export const SABIT: Kind[] = ['heykel', 'pano', 'havuz'];
/** Yolda giden motorlu araçlar: yalnız MOTORLU yollarda vardır */
export const YURUR: Kind[] = ['oto', 'gelin', 'otobus', 'dolmus', 'rampa'];
/** Çarpınca yerinden oynamayanlar: koşan yana sıyrılır */
export const ARAC: Kind[] = [...YURUR, 'kalas', 'sahne', 'borular', 'balya', 'iskele', 'basamak'];
/** Gidenlerin hızı, koşanın hızına oranla; şeritten şeride değişir. Hepsi koşanla aynı yöne gider */
const ORAN = [0.3, 0.36, 0.42];
/** Üstünde koşulan araçların boydan kesiti: [ortasından ileri (m), yükseklik]. Otomobile yerden, dolmuşla otobüse onların üstünden, rampaya koşarak çıkılır */
export const UST: Partial<Record<Kind, [number, number][]>> = {
  oto: [[-2.15, 1.0], [-1.75, 1.04], [-1.15, 1.44], [0.3, 1.47], [1.1, 1.0], [2.15, 0.84]],
  gelin: [[-2.15, 1.0], [-1.75, 1.04], [-1.15, 1.44], [0.3, 1.47], [1.1, 1.0], [2.15, 0.84]],
  // Öndeki çıkıntı tepe levhasıdır
  dolmus: [[-2.84, 2.36], [-2.5, 2.46], [1.1, 2.46], [1.25, 2.86], [1.55, 2.86], [1.7, 2.44], [2.3, 2.25]],
  otobus: [[-8.7, 3.02], [8.7, 3.02]],
  rampa: [[-4.3, 0.08], [1.72, 2.02], [1.9, 2.2], [4.3, 2.2]],
  balya: [[-2.35, 1.5], [2.35, 1.5]],
  iskele: [[-2.35, 1.5], [2.35, 1.5]],
  sahne: [[-2.35, 1.5], [2.35, 1.5]],
  borular: [[-2.35, 1.5], [2.35, 1.5]],
  basamak: [[-2.35, 1.5], [2.35, 1.5]],
  kalas: [[-2.7, 0.06], [2.5, 1.46], [2.7, 1.5]],
};
/** Aracın ortasından ds ilerideki üst yüksekliği */
export function ustY(kind: Kind, ds: number): number {
  const p = UST[kind]!;
  if (ds <= p[0][0]) return p[0][1];
  for (let i = 1; i < p.length; i++)
    if (ds <= p[i][0]) return p[i - 1][1] + ((p[i][1] - p[i - 1][1]) * (ds - p[i - 1][0])) / (p[i][0] - p[i - 1][0]);
  return p[p.length - 1][1];
}
/** Koşan s'deyken bu aracın üstü */
export const ustte = (o: Ob, s: number): number => ustY(o.kind, s - o.s);
/** Ucundan koşarak çıkılan */
export const rampaMi = (o: Ob): boolean => o.kind === 'rampa' || o.kind === 'kalas';
/** Yerden zıplayıp üstüne çıkılabilen araç */
export const cikilir = (o: Ob): boolean => !rampaMi(o) && !!UST[o.kind] && UST[o.kind]![0][1] < 1.7;
/** Ayağın kendiliğinden çıktığı basamak */
const BASAMAK = 0.7;
/** Kuyruktaki araçtan araca geçerken ve rampanın yanından binerken daha yükseğe de çıkılır */
const BASAMAK_UST = 1.1;
/** Bulvardaki rampadan uçuşun tepe yüksekliği (m): otobüsün üstünden, yol levhalarının altından geçer */
const UC_TEPE = 4.6;
/** Rampanın ucundan d kadar ileride, boyu D olan uçuşta ayağın yüksekliği. y0: rampadan çıkıştaki. Yola bağlıdır, hız ne olursa olsun otobüse değmez */
export function ucY(d: number, D: number, y0 = 2.2): number {
  const [a, b] = [Math.sqrt(UC_TEPE - y0), Math.sqrt(UC_TEPE)];
  return UC_TEPE - ((d / D) * (a + b) - a) ** 2;
}
/** Kuyruktaki iki aracın arası ayağın altında boşluk sayılmaz (m) */
const ARALIK = 1.1;
/** Ayak bu kadar ötesine yetişince engel aşılmış sayılır: üstünden geçilmiş görünen hiçbir şey yakmaz */
const asildi = (o: Ob, y: number): boolean => y >= (o.top < 1.95 ? Math.min(o.top - 0.12, Math.max(0.5, o.top * 0.6)) : o.top - 0.12);
export type Guc = 'sepet' | 'davul' | 'ucus';
/** Uçan kilim yalnız üstü açık yerlerde çıkar: Gülistan'dan Hasankeyf'in sonuna kadar. Kapalı çarşıların başladığı yer */
export const ucusSiniri = (s: number): number => (Math.floor(s / DONGU) + 1) * DONGU - 45;
const acik = (s: number): boolean => !['elma', 'carsi'].includes(sokakta(s).sokak.id) && ucusSiniri(s) - s > 170;
/** Uçuş yüksekliği. Gülistan'da asılı levhaların altı, heykellerin üstü; bulvarlarda araçlarla yol levhalarının arası */
export const ucusY = (s: number): number => {
  const { sokak, q } = sokakta(s);
  if (sokak.id === 'gulistan') return sokak.heykel.some((h) => Math.abs(q - h) < 24) ? 5.7 : 4.9;
  // Stadyumun tünelinde alçalır
  if (sokak.id === 'stadyum' && ((q > STAT.on - 16 && q < STAT.ic0 + 4) || (q > STAT.ic1 - 16 && q < STAT.son + 6))) return 2.2;
  // Parkın girişindeki takın ve Site kapısının da altından geçer
  return sokak.id === 'ata' || sokak.id === 'ozal' || ((sokak.id === 'istiklal' || sokak.id === 'site') && q < 40) ? 3.2 : 4.3;
};

export interface Ob {
  id: number;
  kind: Kind;
  /** Bu koşuda türünün kaçıncısı: üstündeki reklamlar sırayla değişir, her esnaf görünür */
  kac: number;
  s: number;
  x: number;
  halfW: number;
  halfL: number;
  bottom: number;
  top: number;
  hit: boolean;
  passed: boolean;
  yol?: Yuruyus;
  /** Bulvar rampası: uçuşun boyu (m) */
  uc?: number;
}
/**
 * Giden aracın (ve üstündeki malın) yeri koşanın yerine bağlıdır: koşan `bul`a varınca o da oradadır. Böylece hız,
 * sendeleme ne olursa olsun bölüm hep tasarlandığı gibi geçilir. kalk: koşan buraya gelene kadar durur
 */
export interface Yuruyus {
  bul: number;
  oran: number;
  kalk: number;
}
/** Üstünden uçulan otobüs yavaş gider; koşan rampanın ucundayken bu kadar öndedir (m) */
const [UC_ORAN, UC_ARA] = [0.12, 7];
const yuruyen = ({ bul, oran, kalk }: Yuruyus, s: number): number => bul - oran * (bul - Math.max(s, kalk));
/** Koşanla karşılaşacağı yer ve koşanın onu geçerken alacağı yolun yarısı */
export const bulus = (o: Ob): { s: number; halfL: number } => (o.yol ? { s: o.yol.bul, halfL: o.halfL / (1 - o.yol.oran) } : o);
/** Koşan q'ya vardığında aracın ortasından ne kadar ileridedir */
const icinde = (o: Ob, q: number): number => (q - bulus(o).s) * (1 - (o.yol?.oran ?? 0));

/** Toplananın yerden yüksekliği: alçakta durur, arkasındaki engelin önünü kapatmaz */
const MAL_Y = 0.55;
/** Atlanan engelin üstündeki yay: u ortasından ileri (m). Engelin önü boş kalır */
const YAY = 2.7;
const yay = (u: number): number => 1.5 + 0.85 * Math.cos((u / YAY) * (Math.PI / 2));
/** Toplananlar: Elma Sokağı'nda peynir ve işkembe, Çarşı'da portakal, Gülistan'da çay, iki bulvarda altın, İstiklal Parkı'nda mısır, Batıraman Yolu'nda kırmızı-beyaz 72 parası, stadyumda futbol topu, Site'de dondurma, Kıra Dağı'nda gelincik, Malabadi'de balık, Hasankeyf'te incir */
export type Mal = 'peynir' | 'iskembe' | 'portakal' | 'cay' | 'altin' | 'misir' | 'para72' | 'top' | 'dondurma' | 'gelincik' | 'balik' | 'incir';
/** Toplanan bir parça ya da güç */
export interface Gul {
  id: number;
  s: number;
  x: number;
  y: number;
  got: boolean;
  mal: Mal;
  guc?: Guc;
  /** Aracın üstüne ya da iki aracın arasına dizildi: araç kalkarsa o da kalkar */
  ust?: boolean;
  /** Rampadan uçarken toplanıyorsa rampanın numarası */
  rampa?: number;
  yol?: Yuruyus;
}

export type Ev =
  | { t: 'carp'; kind: Kind }
  | { t: 'kirdi'; kind: Kind } // davul coşkusuyla geçti
  | { t: 'gul'; seri: number; mal: Mal }
  | { t: 'demet'; n: number; mal: Mal }
  | { t: 'guc'; guc: Guc }
  | { t: 'atlatti' } // sendeledikten sonra toparlandı, esnaf geride kaldı
  | { t: 'son'; sokak: Sokak; tur: number } // ödüllü sokağın sonuna vardı
  | { t: 'sokak'; sokak: Sokak }
  | { t: 'tur'; tur: number } // şehri dolaşıp Elma Sokağı'na döndü
  | { t: 'hizlan' } // hızlı koşu başladı
  | { t: 'siyirdi'; kind: Kind }
  | { t: 'cikti'; kind: Kind } // aracın üstüne çıktı
  | { t: 'firla'; ust?: Kind } // rampadan uçtu; ust: üstünden aştığı araç
  | { t: 'indi' } // kilimden indi
  | { t: 'zipla' }
  | { t: 'kay' }
  | { t: 'serit' }
  | { t: 'bitti'; kind: Kind };

export function mulberry32(a: number): () => number {
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** Koşanın küçük üstünlüğü (kosanlar.ts); verilmeyen 1 sayılır */
export interface Hal {
  zipla?: number;
  /** Toparlanma süresinin çarpanı */
  toparla?: number;
  guc?: number;
  gucAra?: number;
  /** On tane toplayınca eklenen */
  demet?: number;
}

/** Motorlu aracın olduğu yollar yalnız bunlardır; öbür yerlerin hiçbirinde, yol kenarında bile araba yoktur */
export const MOTORLU: Sokak['id'][] = ['ata', 'ozal'];
/** Bir yerin toplananı ve üç işin engelleri; arac: üstünde koşulan kuyruğu kuranlar ve boyları (boşsa DUZ bölümleri dizilir), rampa: kuyruğa çıkaran */
export interface Kur {
  mal: Mal;
  atla: Kind[];
  egil: Kind[];
  kac: Kind[];
  arac: [Kind, number][];
  rampa: 'rampa' | 'kalas';
  /** İkinci turdan başlayarak eklenen engel ve yaptığı iş */
  yeni: { is: 'atla' | 'egil' | 'kac'; ad: Kind };
}
const [DOLMUS, OTOBUS]: [Kind, number][] = [['dolmus', 5.7], ['otobus', 17.4]];
/** Her engel yalnız bir yerdedir ve o yerden çıkmadır; ortak bariyer, konteyner yoktur (test/dizilis.ts denetler) */
export const KURLAR: Record<Sokak['id'] | 'saha' | 'kopru', Kur> = {
  // Dükkân önündeki işkembe, kelle, peynir bidonu: gerçekteki gibi alçak masada, leğende
  elma: { mal: 'peynir', atla: ['teneke', 'legen'], egil: ['mumbar'], kac: ['bidon', 'kelleci', 'iskembeci'], arac: [], rampa: 'kalas', yeni: { is: 'atla', ad: 'tulum' } },
  // Tablaların üstünde koşulmaz, yanlarından geçilir
  carsi: { mal: 'portakal', atla: ['cuval', 'karpuz', 'sebzekasa'], egil: ['ortu'], kac: ['tablaci', 'yesillikci', 'tabla'], arac: [], rampa: 'kalas', yeni: { is: 'kac', ad: 'baharat' } },
  gulistan: { mal: 'cay', atla: ['cicek', 'boyaci'], egil: ['branda'], kac: ['misirci', 'pamukcu', 'misirci', 'pamukcu', 'cicekci', 'manken'], arac: [], rampa: 'kalas', yeni: { is: 'kac', ad: 'ayakkabi' } },
  ata: { mal: 'altin', atla: ['alcakpano'], egil: ['askipano'], kac: ['oto', 'oto', 'dolmus'], arac: [DOLMUS, OTOBUS], rampa: 'rampa', yeni: { is: 'kac', ad: 'ilankule' } },
  ozal: { mal: 'altin', atla: ['isikpano'], egil: ['isikkemer'], kac: ['ledpano', 'oto', 'oto', 'dolmus'], arac: [DOLMUS, OTOBUS], rampa: 'rampa', yeni: { is: 'kac', ad: 'gelin' } },
  istiklal: { mal: 'misir', atla: ['bank'], egil: ['flama'], kac: ['bisiklet', 'baloncu', 'cardak', 'kitaplik'], arac: [['sahne', 4.7]], rampa: 'kalas', yeni: { is: 'atla', ad: 'satranc' } },
  batiraman: { mal: 'para72', atla: ['boruhat'], egil: ['boru'], kac: ['varil', 'karpuzcu', 'pamuk'], arac: [['borular', 4.7]], rampa: 'kalas', yeni: { is: 'kac', ad: 'makara' } },
  // Stadyumun önü; içi 'saha'dır
  stadyum: { mal: 'top', atla: ['turnike', 'gazoz'], egil: ['pankart'], kac: ['kofteci', 'gise', 'formaci', 'bayrakci'], arac: [], rampa: 'kalas', yeni: { is: 'kac', ad: 'kupa' } },
  saha: { mal: 'top', atla: ['engelcik', 'minikale'], egil: ['filet'], kac: ['baraj', 'topkafes', 'yedek'], arac: [], rampa: 'kalas', yeni: { is: 'kac', ad: 'taktik' } },
  site: { mal: 'dondurma', atla: ['calicit', 'tahterevalli'], egil: ['gulkemer', 'camasir'], kac: ['caymasa', 'kaydirak', 'posta'], arac: [], rampa: 'kalas', yeni: { is: 'atla', ad: 'kumhavuz' } },
  kira: { mal: 'gelincik', atla: ['mangal', 'tasduvar', 'odun'], egil: ['dal'], kac: ['kovan', 'cadir', 'cesme'], arac: [['balya', 4.7]], rampa: 'kalas', yeni: { is: 'kac', ad: 'yayik' } },
  malabadi: { mal: 'balik', atla: ['sandal'], egil: ['agkapi'], kac: ['balikci', 'cayci', 'aglik'], arac: [], rampa: 'kalas', yeni: { is: 'atla', ad: 'kelek' } },
  kopru: { mal: 'balik', atla: ['sandal'], egil: ['agkapi'], kac: ['balikci', 'cayci', 'aglik'], arac: [['iskele', 4.7]], rampa: 'kalas', yeni: { is: 'atla', ad: 'kelek' } },
  hasankeyf: { mal: 'incir', atla: ['comlek', 'tasblok'], egil: ['kilim'], kac: ['hediyelik', 'dokuma', 'kup'], arac: [['basamak', 4.7]], rampa: 'kalas', yeni: { is: 'kac', ad: 'bakirci' } },
};
/** Kaçıncı tur: 1'den başlar */
export const turu = (s: number): number => Math.floor(s / DONGU) + 1;
/** İkinci turun kurları: yeni engel eskilerin arasına sık sık girer */
const YENI_KUR = Object.fromEntries(Object.entries(KURLAR).map(([id, k]) => [id, { ...k, [k.yeni.is]: [...k[k.yeni.is], ...Array(Math.ceil(k[k.yeni.is].length / 2)).fill(k.yeni.ad)] }])) as typeof KURLAR;
/** s'nin bulunduğu yerin engelleri */
export function kur(s: number): Kur {
  const { sokak: { id }, q } = sokakta(s);
  return (s < DONGU ? KURLAR : YENI_KUR)[id === 'stadyum' && q > STAT.ic0 && q < STAT.ic1 ? 'saha' : id === 'malabadi' && q > 170 ? 'kopru' : id];
}

// ------------------------------------------------------------------ Bölümler

/**
 * Bir bölüm: üç şerit (sol, orta, sağ), her harf yolun bir dilimi (AYAR.dilim sn). Üç iş vardır, her biri tek biçimdedir:
 *   z atla (şeridi kaplayan alçak bariyer)   e eğil (iki ayaklı kapı)   D kaç (koşandan büyük tezgâh, konteyner)
 *   = araç kuyruğu: hepsi aynı yöne bakar, üstünde koşulur, kuyruktan kuyruğa atlanır   R yığına dayalı kalas: üstüne çıkarır (bulvarda yoktur)
 *   U bulvarın rampası: tek başına gider, hiçbir araca bağlı değildir; koşanı havaya fırlatır. b uçarken altından otobüs geçen yer, o altı boş uçuş
 * Aynalanarak da kullanılır. Her bölümün üç girişinden de geçen yolu olur (bolumYol; test/dizilis.ts denetler).
 */
export const BOLUM: string[][] = [
  // Koşunun ilk bölümü: daha ilk adımda iki yan dolu
  ['=.D..z.==.|....z.....|D.==..D..z'],
  // 1: her iş tek başına, aralar geniş
  ['=.==..z.|..z.....|==..==.z', '==..z...|..R====.|.....D.e', 'D..z..==|.R===...|==..e..D', '..===..z|z....e..|R===..==', '.e.==..D|z.....z.|.e.==..=', 'R====..z|......D.|==..==.e'],
  // 2: kuyruklar uzar, rampalar sıklaşır
  ['==.z.==..|..z..e..z|zR====.==', 'D..R====.|..z..e..z|D.==..z..', 'z..D..==.|zD...z..e|z...==.D.', 'R===.==..|..z.D..z.|==.e.==.D', '..====..z|R====.z..|z..D..e.D', 'e...==.D.|e.D...z..|e..D...==', '==..z.D.z|...D..z..|==..e.==.', '==.e..==.|...e..z..|D..e.==..'],
  // 3: iki yan kapalı, orta iş ister; kuyruktan kuyruğa
  ['====.z.D..|.z.R====..|==.e..==.z', 'D.====.e..|z..z.D.==.|==..e..z..', 'R====.==..|z.D.z..e.z|===..===..', '==.D==.D=.|..z.e.z...|==.==D.==.', 'z.D==.z.D.|e..z..D.z.|z..==.D.==', '===..R===.|.e.z..z..z|D..==.D==.', '===.e.==.z|.z..e..z..|==..e==.D.'],
  // 4: duvar gibi kuyruklar: rampayı bul, üstten git ya da tek boş şeridi tut
  ['====e.====|D.z.D.z..z|.R===.===.', '=====.===.|.z.e.z.e..|D==.====..', 'R===.===.z|==.z.e.==.|..==.D..R=', 'z.D==.D==.|z.z.e.z.e.|zD.==.==D.', '===.D.====|..e.z.z.e.|D==.=====.', 'R==..e.===|z.D..e..z.|==.z.e.==D'],
];
/** Üstünde koşulan bir şey olmayan yerlerin bölümleri: tezgâhların arasından sağlı sollu. Zorluk sırası BOLUM ile aynıdır; ilki ilk turda Elma Sokağı'nındır: engeli boldur ama bir şerit hep açıktır, yeni oynayan orada öğrenir */
export const DUZ: string[][] = [
  ['D..D....|..z..D.D|D..D..z.', 'z...D..D|..D...z.|D..D..D.', '..e..D.D|D..D..e.|..D...D.', '.D..z..D|D...D..z|..D...D.', 'D..D.z..|..e..D..|D..D..D.', '..D..D..|D..z..D.|.D..D..z'],
  ['D.D.z.D.|..z..D..|D..D..e.', '.D..D..z|D..z..D.|..D..D..', 'D..e..D.|..D..z..|D....D.D', 'z..D.D..|D..e...D|..D...z.', '..D...eD|z....D..|D...D..z'],
  ['D.D.D..z.|..z..e..D|D..D.D.z.', 'DD..z.DD.|..z.D..z.|D.DD..e.D', 'e..DD..z.|e.D...z.D|e....DD..', '.D..z.DD.|D..e..z..|..DD..D.D', 'D..DD.z..|.z.D..e.D|D.e..D.D.', 'z.D..D.e.|D..z.D..D|z.D.e..D.'],
  ['DD.D.z.DD.|..z..e..z.|D.DD.DD..D', 'D.e.DD.D.z|DD..z..e..|.z.D.DD.DD', 'z.DD..D.e.|e..z.D..z.|D.D.e..DD.', 'DD..zD..DD|.z.D..z..e|D.DD.e.DD.', 'D.DD..e.D.|.z..z.D..z|DD..e.DD..', 'z..DDD.z..|z.e..z..D.|z.DD..e.DD'],
  ['DDD.DD.zD.|.z.z.e..z.|D.DD.DDD.D', 'DD.e.DD.z.|.z.D.z..D.|DDD.e.DD.e', 'e.DD.D.DD.|e..z.z.e..|e.DDD.DD.z', 'D.DD.z.DD.|.z..z..e..|DD.DD.z.DD', 'DDD..e.DD.|..z.D..z.e|D.DD..DDD.'],
];
/** Koşunun ilk bölümü: seyrektir, tuşlar öğrenilir */
export const ILK: string[] = ['..D....D|D....z..|...D..D.', '..e...D.|D...D...|...z...D', '.D....z.|....D...|D..z...D'];
/** İlk turda Çarşı'nın bölümleri: Elma'dan biraz sıkı */
export const CARSI: string[] = [
  'D..D..D.|..z..D.D|D..D..z.', '..D..D.e|D.z..D..|D..D...D', 'D..e..D.|..D..z..|z..D..DD', '.D.z..D.|z..D.e..|D..D..D.', 'e..D...D|..D..zD.|D.z.D...', 'D.z..D..|..D....z|D...D.e.',
];
/**
 * Sonraki turların kendi bölümleri; yukarıdakilerin arasına yarı yarıya girer, yol ilk turdakine benzemez. İlki ikinci tur
 * (üç şeritte birden zıpla-eğil ritmi, geniş zikzak, tezgâhların arasında koridor), ikincisi üçüncü ve sonrası (aynıları sıklaşır)
 */
export const TUR_DUZ: string[][] = [
  ['z..e..z..|z..e..z..|z..e..z..', 'e..z..e..|e..z..e..|e..z..e..', '..D.......D|..D...D...D|......D....', '.D.D.D.D.|..z...e..|.D.D.D.D.', 'z..D..e..|e..z..D..|D..e..z..', '.D..z..D.|D..D..z..|z..e..D.D'],
  ['z.e.z.e..|z.e.z.e..|z.e.z.e..', 'e.z..z.e.|e.z..z.e.|e.z..z.e.', '..D...z...D|..D...D...D|..z...D...z', '.DD.DD.DD|..z..e..z|.DD.DD.DD', 'z.D..e.D.|e..z.D..z|D.e..z..D', '.D.DD.z.D|z..e..D..|D.D..DD.e'],
];
export const TUR_BOLUM: string[][] = [
  ['z..e..z..|z..e..z..|z..e..z..', 'R=======.|..z..e..z|D..D..z..', '===.===.=|R==.===..|z..e..z..', '..D...==..|R====...D.|..z...D..z', '====...==|..z.D.z..|R===.====', '..D.......D|..D...D...D|......D....'],
  ['z.e.z.e..|z.e.z.e..|z.e.z.e..', 'R===.====|z.e.z.e..|R===.====', '====.====|R===.===.|z.e.z.e.z', '=D==.=D==|..z.e.z..|R===.===.', '..D...z...D|..D...D...D|..z...D...z'],
];
/** Bulvarların rampalı bölümleri (sıra zorluktur). U'dan sonra dört dilim uçulur; bbb'nin yerinde her seferinde otobüs olmaz, o zaman boş yolun üstünden uçulur */
export const BULVAR: string[][] = [
  ['.Ubbbo..|D....z..|..==...D', 'D...z...|.Ubbbo..|...D...D', '..z....D|D...==..|.Uooo==.'],
  ['.Ubbbo.D|..z..e..|==..D...', '..D..z..|.Ubbbo.z|D..==..D', '==..z..D|..e..z..|.Uooo===', 'D..==..D|.Ubbbo..|..z..D..'],
  ['.Ubbbo.D.|z..z.D..z|==..==..D', '==.D..==.|.Ubbbo..z|D..z..D..', '.Uooo====|..z..e..z|==..D..==', 'D.z..==.D|z..D..z..|.Ubbbo.e.', 'Ubbbo.D..|..z..z..e|D.==..==.'],
  ['Ubbbo.Ubbbo.|..z.e..z..D.|D.==..==..==', '==.D.==.D|.Ubbbo.z.|D..z.e..D', '.Uooo=====|z..z.e..z.|D.==.D.==.', '===.D.===.|..z..e..z.|.Ubbbo..D.', 'D.==..==.D|.Ubbbo.e..|==..D.==..'],
];
/** Bölümü n dilimde keser. Yarım kalan uçuş ve kuyruksuz kalan kalas konmaz */
export const kes = (b: string, n: number): string[] =>
  b.split('|').map((q) => q.slice(0, n).replace(/R$/, '.').replace(/U[bo]{0,3}$/, (k) => '.'.repeat(k.length)));
/** Dev tak ve askılı pano satılan reklam alanıdır, şansa bırakılmaz: Atatürk Bulvarı'nda bu metrelerden sonraki ilk bölüm budur */
const TAK_YER = [120, 380];
export const TAK: string[] = ['..e..===.z', '..e..e..z.', 'D.e.===...'];
/** Gülistan'da iki orta takımın arasına sığan kısa bölümler */
export const KISA: string[] = ['z|z|z', 'e|e|e', 'D|z|D', 'z|D|z', 'e|D|e', 'D|e|D', 'z|e|z'];
export type Adim = { l: number; /** 0 yerde, 1 aracın üstünde, 2 kuyruktan atlarken havada, 3 rampadan uçarken */ h: 0 | 1 | 2 | 3 };
/** Bölümün içinden geçen yol; yoksa null. ust: üstten gitmeye ne kadar hevesli (0–1). bas: girilen şerit (0–2) */
export function bolumYol(b: string[], bas: number, ust = 0, R: () => number = () => 0): Adim[] | null {
  const n = b[0].length;
  const g = (l: number, c: number) => (c < 0 || c >= n ? '.' : b[l][c]);
  const dolu = (k: string) => k === '=' || k === 'D' || k === 'b';
  type D = { m: number; k: Adim[] };
  // İki dilim önceden görülür: önce girilecek şeride geçilir
  let hal = new Map<number, D>([0, 1, 2].filter((l) => !dolu(g(l, 0))).map((l) => [l * 4, { m: Math.abs(l - bas) * 0.3 + ('ze'.includes(g(l, 0)) ? 0.4 : 0), k: [{ l, h: 0 }] }]));
  for (let c = 0; c < n - 1; c++) {
    const yeni = new Map<number, D>();
    for (const { m, k } of hal.values()) {
      const { l, h } = k[k.length - 1];
      for (const y of [l - 1, l, l + 1]) {
        if (y < 0 || y > 2) continue;
        const q = g(y, c + 1);
        const yan = y !== l;
        let hh: Adim['h'];
        if (g(l, c) === 'U' || h === 3) {
          // Uçarken şeritte kalınır; yola ya da öndeki kuyruğun üstüne inilir
          if (yan || !'bo=.'.includes(q)) continue;
          hh = q === '=' ? 1 : q === '.' ? 0 : 3;
        } else if (h === 1) {
          if (q === '=') hh = 1;
          else if (q === '.' && !(yan && g(y, c) === 'D')) hh = 2;
          else continue;
        } else if (h === 2 && q === '=') {
          // Yalnız öndeki kuyruğa atlanır
          if (yan || g(l, c - 1) !== '=') continue;
          hh = 1;
        } else if (g(l, c) === 'R' && !yan && q === '=') hh = 1;
        else if (dolu(q) || g(l, c) === 'R') continue;
        else {
          // İki dolu şeridin köşesinden geçilmez; rampaya ucundan girilir
          if (yan && dolu(g(y, c)) && dolu(g(l, c + 1))) continue;
          if (yan && dolu(g(y, c)) && 'zeRU'.includes(q)) continue;
          if (yan && g(y, c) === 'U') continue;
          if (h === 2 && q !== '.') continue;
          hh = 0;
        }
        const w = m + (yan ? 0.35 : 0) + ('ze'.includes(q) ? 0.5 : 0) + (hh === 1 || hh === 3 ? 0.2 - ust : 0) + R() * 0.35;
        const i = y * 4 + hh;
        if (!yeni.has(i) || yeni.get(i)!.m > w) yeni.set(i, { m: w, k: [...k, { l: y, h: hh }] });
      }
    }
    hal = yeni;
  }
  const l = [...hal.values()];
  return l.length ? l.reduce((a, q) => (q.m < a.m ? q : a)).k : null;
}

/** Bulvarlarda kalas yoktur (R boş kalır); kalassız da her girişinden ve her boyunda geçilen bölümler kullanılır */
const kalassiz = (l: string[]): string[] =>
  l.map((k) => k.replace(/R/g, '.')).filter((k) => Array.from({ length: k.indexOf('|') - 2 }, (_, i) => kes(k, i + 3)).every((b) => [0, 1, 2].every((q) => bolumYol(b, q))));
export const [BOLUM_B, TUR_BOLUM_B] = [BOLUM.map(kalassiz), TUR_BOLUM.map(kalassiz)];

// ------------------------------------------------------------------ Oyun

export class Sim {
  obs: Ob[] = [];
  guller: Gul[] = [];
  s = BAS;
  x = 0;
  y = 0;
  vy = 0;
  lane = 0;
  slideT = 0;
  grounded = true;
  /** Üstünde koşulan araç */
  ustte: Ob | null = null;
  /** Rampadan uçuş: başladığı yer, boyu ve çıkış yüksekliği */
  private firlat: { s: number; D: number; y: number } | null = null;
  /** Çarpınca yarıya iner, bir saniyede toparlanır */
  private slow = 1;
  /** Temiz koştukça dolar (0–1), hız katar */
  tempo = 0.35;
  speed = AYAR.hiz(0);
  inv = 0;
  /** Unutulmamış çarpmalar ve sonuncusunun yeri */
  private kez = 0;
  private carpS = 0;
  /** Sendeledikten sonra toparlanmaya kalan süre; dolmadan çarpan yakalanır */
  sendeT = 0;
  /** Bu sendelemenin bütün süresi */
  sendeTam = 1;
  /** Son çarpılan şey: kovalayan onun sahibidir */
  sonKind: Kind = 'tablaci';
  sayi: Record<Mal, number> = { peynir: 0, iskembe: 0, portakal: 0, cay: 0, altin: 0, misir: 0, para72: 0, top: 0, dondurma: 0, gelincik: 0, balik: 0, incir: 0 };
  /** Şimdi dizilen mal */
  private mal: Mal = 'peynir';
  seri = 0;
  private seriT = 0;
  sepetT = 0;
  davulT = 0;
  /** Uçan kilimde kalan süre; bitince süzülerek iner */
  ucusT = 0;
  iniyor = false;
  tur = 1;
  /** Kaç kez heykele varıldı */
  heykel = 0;
  time = 0;
  over = false;
  events: Ev[] = [];
  private nid = 1;
  private rnd: () => number;
  /** Üretimin geldiği yer */
  private uret = 0;
  private gucS = 0;
  /** En son konan orta takımın yeri */
  private sonOrta = 0;
  private sonGuc: Guc | '' = '';
  private last = '';
  /** Dizilişin varsaydığı şerit: toplananlar koşanı buradan götürür */
  private yol = 0;

  /** Koşunun başladığı yer */
  readonly bas0: number;
  /** Sonraki turdan başlatılan denemede önceden koşulmuş sayılan yol: zorluk ona göre olur */
  private once: number;

  private hal: Hal;
  /** ilkSokak yalnız denemelerde kullanılır; 12 ve üstü sonraki turlardır */
  constructor(seed: number, ilkSokak = 0, hal: Hal = {}) {
    this.hal = hal;
    const i = ilkSokak % SOKAKLAR.length;
    this.tur = 1 + Math.floor(ilkSokak / SOKAKLAR.length);
    this.once = (this.tur - 1) * DONGU;
    this.bas0 = this.once + SOKAKLAR.slice(0, i).reduce((t, q) => t + q.uzunluk, 0) + (SOKAKLAR[i].heykel.length ? 14 : BAS);
    this.s = this.bas0;
    this.uret = this.bas0 + 17;
    this.gucS = this.bas0 + 95;
    this.sonOrta = this.bas0;
    this.rnd = mulberry32(seed);
    this.doldur();
  }

  get metre(): number {
    return this.s - this.bas0;
  }
  get puan(): number {
    return Math.floor(this.metre) + this.toplam * 5;
  }
  get toplam(): number {
    return Object.values(this.sayi).reduce((t, n) => t + n, 0);
  }
  get base(): number {
    return AYAR.hiz(this.metre + this.once);
  }
  get height(): number {
    return this.slideT > 0 ? SLIDE_H : PLAYER_H;
  }

  // -------------------------------------------------------------- Girdi

  get ucuyor(): boolean {
    return this.ucusT > 0 || this.iniyor;
  }

  press(a: 'left' | 'right' | 'jump' | 'slide'): void {
    if (this.over || (this.ucuyor && (a === 'jump' || a === 'slide'))) return;
    if (a === 'left' || a === 'right') {
      const n = clamp(this.lane + (a === 'left' ? -1 : 1), -1, 1);
      if (n !== this.lane) {
        this.lane = n;
        this.events.push({ t: 'serit' });
      }
    } else if (a === 'jump') {
      if (this.grounded) {
        this.vy = JUMP_V * (this.hal.zipla ?? 1);
        this.grounded = false;
        this.slideT = 0;
        this.events.push({ t: 'zipla' });
      }
    } else {
      this.slideT = SLIDE_TIME;
      if (!this.grounded) this.vy = Math.min(this.vy, -16);
      this.firlat = null;
      this.events.push({ t: 'kay' });
    }
  }

  /** Yakalanan koşan kaldığı yerden sürer: önü açılır, hız yavaştan toplanır, ilk anlarda çarpan yakalanmaz */
  devamEt(): void {
    if (!this.over) return;
    this.over = false;
    this.sendeT = this.slideT = this.y = this.vy = this.tempo = 0;
    this.grounded = true;
    this.ustte = this.firlat = null;
    this.slow = 0.6;
    this.inv = 2.5;
    const son = this.s + this.base * 2.2;
    this.bosalt(-1e9, son);
  }

  /** a ile b arasında başlayan engelleri ve araçların üstündekileri kaldırır. Caddeye sabit duranlar (heykel, pano, havuz) kalır */
  private bosalt(a: number, b: number): void {
    const kalkar = (o: Ob) => bulus(o).s + bulus(o).halfL > a && bulus(o).s - bulus(o).halfL < b && !SABIT.includes(o.kind);
    const l = this.obs.filter((o) => kalkar(o) && UST[o.kind]);
    this.obs = this.obs.filter((o) => !kalkar(o));
    this.guller = this.guller.filter((c) => !c.ust || !l.some((o) => o.id === c.rampa || Math.abs(c.s - o.s) < o.halfL + 6 && Math.abs(c.x - o.x) < 1));
  }

  // -------------------------------------------------------------- Adım

  step(dt: number): void {
    if (this.over) return;
    this.time += dt;
    this.inv = Math.max(0, this.inv - dt);
    this.slideT = Math.max(0, this.slideT - dt);
    this.sepetT = Math.max(0, this.sepetT - dt);
    this.davulT = Math.max(0, this.davulT - dt);
    this.slow = Math.min(1, this.slow + dt * 0.9);
    this.tempo = Math.min(1, this.tempo + dt / 14);
    if ((this.seriT -= dt) <= 0) this.seri = 0;
    if (this.sendeT > 0 && (this.sendeT -= dt) <= 0) this.events.push({ t: 'atlatti' });
    if (!hizliKosu(this.s) && hizliKosu(this.s + this.speed * dt)) this.events.push({ t: 'hizlan' });
    this.speed = this.base * AYAR.hizK(this.s) * (0.88 + 0.32 * this.tempo) * this.slow * (this.davulT > 0 ? 1.15 : 1) * (this.ucusT > 0 ? 1.2 : 1);
    const once = sokakta(this.s);
    const s0 = this.s;
    this.s += this.speed * dt;
    for (const o of this.obs) if (o.yol) o.s = yuruyen(o.yol, this.s);
    for (const c of this.guller) if (c.yol && !c.got) c.s = yuruyen(c.yol, this.s);
    const simdi = sokakta(this.s);
    if (simdi.bas !== once.bas) {
      const { odul } = once.sokak;
      if (odul) {
        this.events.push({ t: 'son', sokak: once.sokak, tur: this.tur });
        this.sayi[odul.mal] += odul.n;
      }
      if (once.sokak.heykel.length) this.heykel++;
      if (simdi.i === 0) this.events.push({ t: 'tur', tur: ++this.tur });
      else this.events.push({ t: 'sokak', sokak: simdi.sokak });
    }

    this.x += clamp(this.lane * LANE_W - this.x, -17 * dt, 17 * dt);
    if (this.ucusT > 0) this.uc(dt);
    else {
      this.rampadan(s0);
      if (this.firlat) this.ucur();
      else if (!this.grounded) {
        this.vy = this.iniyor ? Math.max(-8, this.vy - 15 * dt) : this.vy + GRAVITY * dt;
        this.y += this.vy * dt;
      }
      if (!this.firlat) this.bas(this.zemin(), dt);
      if (this.iniyor && this.grounded) {
        // İner inmez çarpmasın
        this.iniyor = false;
        this.inv = Math.max(this.inv, 1);
        this.events.push({ t: 'indi' });
      }
    }
    this.collide();
    if (!this.over) this.topla(dt);
    this.doldur();
  }

  /** Rampanın ucundan geçen havaya fırlar */
  private rampadan(s0: number): void {
    if (this.firlat || this.iniyor) return;
    const o = this.obs.find((k) => k.uc && !k.hit && s0 < k.s + k.halfL && this.s >= k.s + k.halfL && Math.abs(this.x - k.x) < k.halfW + 0.1);
    if (!o || this.y < 1.4) return;
    this.firlat = { s: this.s, D: o.uc!, y: clamp(this.y, 2.2, UC_TEPE - 0.6) };
    [this.grounded, this.ustte, this.slideT] = [false, null, 0];
    const alt = this.obs.find((k) => k.x === o.x && k.yol && bulus(k).s > this.s && bulus(k).s + bulus(k).halfL < this.s + o.uc! * 0.8);
    this.events.push({ t: 'firla', ust: alt?.kind });
  }
  private ucur(): void {
    const { s, D, y } = this.firlat!;
    const f = (q: number) => ucY(q, D, y);
    const d = this.s - s;
    this.y = Math.max(0, f(d));
    this.vy = (f(d + 0.1) - f(d - 0.1)) * 5 * this.speed;
    // Yere ya da altındaki aracın üstüne iner
    if (this.vy < 0 && this.y <= this.zemin().y) this.firlat = null;
  }

  private uc(dt: number): void {
    this.firlat = null;
    const h = ucusY(this.s + 12);
    this.vy = (h - this.y) * 2.8;
    this.y += this.vy * dt;
    this.grounded = false;
    this.ustte = null;
    this.slideT = 0;
    this.ucusT -= dt;
    // Konacağı yer daha uzaktayken boşaltılır, engelin içine inmez
    const v = this.speed * 1.2;
    const kon = Math.min(this.s + v * this.ucusT, ucusSiniri(this.s));
    if (kon + v * 1.7 > this.s + 55) this.bosalt(Math.max(kon - 6, this.s + 55), kon + v * 1.7);
    if (this.ucusT > 0 && this.s < ucusSiniri(this.s)) return;
    this.ucusT = 0;
    this.iniyor = true;
  }

  /** Uçuş boyunca havaya dizilen mallar: şeritten şeride kıvrılır, arada üç şeridi birden kaplar */
  private havaDiz(): void {
    const R = this.rnd;
    const v = this.speed * 1.2;
    const son = Math.min(this.s + v * (this.ucusT - 0.25), ucusSiniri(this.s) - 8);
    let l = this.lane;
    const koy = (s: number, x: number) => {
      const yer = sokakta(s).sokak.id;
      this.mal = KURLAR[yer].mal;
      this.gulKoy(s, x, ucusY(s + 6) + 0.85 + 0.3 * Math.sin(s * 0.13));
    };
    for (let s = this.s + v * 0.95; s < son; ) {
      if (R() < 0.22) {
        for (let i = 0; i < 4; i++, s += 2.2) for (const q of [-1, 0, 1]) koy(s, q * LANE_W);
        s += 3;
        continue;
      }
      const n = l === 0 ? (R() < 0.5 ? -1 : 1) : 0;
      for (let i = 0; i < 12 && s < son; i++, s += 1.9) {
        const k = clamp((i - 4) / 6, 0, 1);
        koy(s, (l + (n - l) * k * k * (3 - 2 * k)) * LANE_W);
      }
      l = n;
    }
  }

  /** Ayağın altındaki en yüksek araç üstü; yoksa yol */
  private zemin(): { y: number; o: Ob | null } {
    const r: { y: number; o: Ob | null } = { y: 0, o: null };
    const basamak = this.basamak;
    for (const o of this.obs) {
      if (!UST[o.kind] || Math.abs(this.x - o.x) > o.halfW + 0.1 || Math.abs(this.s - o.s) > o.halfL + HALF_L + (this.ustte && this.grounded ? ARALIK : 0)) continue;
      const h = ustte(o, this.s);
      if (h > r.y && this.y >= h - basamak(o)) [r.y, r.o] = [h, o];
    }
    return r;
  }
  private basamak = (o: Ob): number => (rampaMi(o) || (this.ustte && this.grounded) ? BASAMAK_UST : BASAMAK);
  /** Yere ya da aracın üstüne basar; altı boşalınca düşer */
  private bas({ y, o }: { y: number; o: Ob | null }, dt: number): void {
    if (this.grounded && this.y - y > (o && this.ustte ? BASAMAK_UST : BASAMAK)) {
      this.grounded = false;
      this.vy = 0;
    } else if (this.grounded || (this.y <= y && this.vy <= 0)) {
      // Kaput, kasa, kabin: tümsekler yumuşak geçilir
      this.y = o ? clamp(y, this.grounded && this.ustte ? this.y - 4 * dt : y, Math.max(this.y + 14 * dt, y - 0.7)) : y;
      this.vy = 0;
      this.grounded = true;
      if (o && !this.ustte) this.events.push({ t: 'cikti', kind: o.kind });
      this.ustte = o;
      return;
    } else if (this.y < y) this.y = Math.min(y, this.y + 14 * dt);
    this.ustte = null;
  }

  private touches(o: Ob): boolean {
    // Aracın yanını sıyırmak çarpma sayılmaz
    return Math.abs(this.x - o.x) < HALF_W + o.halfW - (UST[o.kind] ? 0.12 : 0) && Math.abs(this.s - o.s) < HALF_L + o.halfL;
  }

  private collide(): void {
    for (const o of this.obs) {
      if (!o.passed && this.s - o.s - o.halfL > 0.3) {
        o.passed = true;
        if (this.ucuyor) continue;
        // Kıl payı geçiş tempo kazandırır
        const gap = Math.abs(this.x - o.x) - o.halfW;
        if (!o.hit && gap > 0 && gap < 0.95 && this.inv <= 0) {
          this.tempo = Math.min(1, this.tempo + 0.07);
          this.events.push({ t: 'siyirdi', kind: o.kind });
        }
        continue;
      }
      if (o.hit || this.ucuyor || !this.touches(o) || (UST[o.kind] ? this.y >= ustte(o, this.s) - this.basamak(o) : asildi(o, this.y)) || this.y + this.height <= o.bottom) continue;
      o.hit = true;
      // Heykel ve pano yerinden oynamaz: koşan yana sıyrılır. Havuzun ise içinden geçer
      if (o.kind === 'heykel' || o.kind === 'pano') {
        const l = Math.round(o.x / LANE_W);
        if (this.lane === l) this.lane = l === 0 ? (this.x < o.x ? -1 : 1) : 0;
      } else if (cikilir(o) && this.s < o.s - o.halfL + 1) {
        // Alçak araca arkadan çarpan, sıçrayıp üstüne çıkar
        this.y = Math.max(this.y, 0.55);
        this.vy = 9.5;
        this.grounded = false;
      } else if (ARAC.includes(o.kind)) this.siyril(o);
      if (this.davulT > 0) this.events.push({ t: 'kirdi', kind: o.kind });
      else if (this.inv > 0) continue;
      else {
        this.inv = 1.4;
        this.slow = 0.6;
        this.tempo *= 0.4;
        this.sonKind = o.kind;
        this.events.push({ t: 'carp', kind: o.kind });
        if (this.sendeT > 0) {
          this.over = true;
          this.events.push({ t: 'bitti', kind: o.kind });
          return;
        }
        this.kez = Math.max(0, this.kez - Math.floor((this.s - this.carpS) / AYAR.unut)) + 1;
        this.carpS = this.s;
        this.sendeT = this.sendeTam = AYAR.toparla(this.metre + this.once, this.kez) * (this.hal.toparla ?? 1);
      }
    }
  }

  /** Araca çarpan koşan, yanı boş olan şeride geçer; araç yerinde kalır */
  private siyril(o: Ob): void {
    const l = Math.round(o.x / LANE_W);
    if (this.lane !== l) return;
    const dolu = (q: number) => this.obs.some((k) => k !== o && ARAC.includes(k.kind) && Math.abs(k.x - q * LANE_W) < 1 && k.s + k.halfL > this.s - 0.5 && k.s - k.halfL < o.s + o.halfL);
    const yan = [l - 1, l + 1].filter((q) => q >= -1 && q <= 1).sort((a, b) => Number(dolu(a)) - Number(dolu(b)) || Math.abs(this.x - a * LANE_W) - Math.abs(this.x - b * LANE_W));
    this.lane = yan[0];
  }

  private topla(dt: number): void {
    const cy = this.y + this.height / 2;
    for (const c of this.guller) {
      if (c.got) continue;
      const d = c.s - this.s;
      // Sepet, öndekileri kendine çeker
      if (this.sepetT > 0 && !c.guc && d < 11 && d > -2) {
        const k = 1 - Math.exp(-dt * (d < 5 ? 14 : 5));
        c.x += (this.x - c.x) * k;
        c.y += (cy - c.y) * k;
      }
      if (Math.abs(d) > 0.9 || Math.abs(c.x - this.x) > 0.95 || Math.abs(c.y - cy) > (c.guc ? 1.5 : 1.15)) continue;
      c.got = true;
      if (c.guc) {
        if (c.guc === 'sepet') this.sepetT = AYAR.sepetSure * (this.hal.guc ?? 1);
        else if (c.guc === 'davul') this.davulT = AYAR.davulSure * (this.hal.guc ?? 1);
        else {
          this.ucusT = AYAR.ucusSure * (this.hal.guc ?? 1);
          this.iniyor = false;
          this.havaDiz();
        }
        this.events.push({ t: 'guc', guc: c.guc });
        continue;
      }
      this.sayi[c.mal] += this.davulT > 0 ? 2 : 1;
      this.seri++;
      this.seriT = 3.2;
      this.events.push({ t: 'gul', seri: this.seri, mal: c.mal });
      // Onu bir demet, bir kilo, bir tepsi eder
      if (this.seri % 10 === 0) {
        this.sayi[c.mal] += this.hal.demet ?? 5;
        this.events.push({ t: 'demet', n: this.seri / 10, mal: c.mal });
      }
    }
  }

  // -------------------------------------------------------------- Üretim

  private doldur(): void {
    while (this.uret < this.s + 190) this.sira();
    if (this.obs.length && this.obs[0].s < this.s - 20) this.obs = this.obs.filter((o) => o.s > this.s - 16);
    if (this.guller.length && this.guller[0].s < this.s - 20) this.guller = this.guller.filter((c) => c.s > this.s - 10);
  }

  private kacinci: Partial<Record<Kind, number>> = {};
  private ob(kind: Kind, s: number, x: number): Ob {
    const D: Record<Kind, [number, number, number, number]> = {
      // yarı en, yarı boy, alt, üst
      tulum: [0.95, 0.36, 0, 0.92],
      baharat: [0.9, 0.55, 0, 1.5],
      ayakkabi: [0.9, 0.45, 0, 2.0],
      ilankule: [0.72, 0.7, 0, 2.6],
      gelin: [0.88, 2.15, 0, 1.47],
      satranc: [0.95, 0.42, 0, 0.92],
      makara: [0.9, 0.62, 0, 1.9],
      kupa: [0.8, 0.6, 0, 2.4],
      taktik: [0.94, 0.4, 0, 2.1],
      kumhavuz: [0.96, 0.6, 0, 0.7],
      yayik: [0.85, 0.65, 0, 2.2],
      kelek: [0.96, 0.6, 0, 0.8],
      bakirci: [0.9, 0.55, 0, 2.1],
      teneke: [0.96, 0.3, 0, 0.92],
      legen: [0.95, 0.31, 0, 0.55],
      cuval: [0.95, 0.5, 0, 0.9],
      karpuz: [0.96, 0.4, 0, 0.95],
      sebzekasa: [0.96, 0.36, 0, 0.92],
      cicek: [0.96, 0.36, 0, 0.92],
      boyaci: [0.95, 0.35, 0, 0.88],
      gazoz: [0.96, 0.35, 0, 0.92],
      minikale: [0.96, 0.45, 0, 0.95],
      odun: [0.96, 0.4, 0, 0.92],
      camasir: [1.05, 0.25, 1.2, 2.7],
      kitaplik: [0.9, 0.5, 0, 2.3],
      pamuk: [0.94, 0.7, 0, 2.1],
      bayrakci: [0.9, 0.5, 0, 2.5],
      yedek: [0.94, 0.75, 0, 2.2],
      posta: [0.9, 0.4, 0, 2.1],
      cesme: [0.9, 0.6, 0, 2.3],
      aglik: [0.92, 0.5, 0, 2.3],
      kup: [0.92, 0.45, 0, 2.0],
      sahne: [0.95, 2.35, 0, 1.5],
      borular: [0.95, 2.35, 0, 1.5],
      basamak: [0.95, 2.35, 0, 1.5],
      alcakpano: [0.98, 0.2, 0, 0.95],
      isikpano: [0.96, 0.3, 0, 0.9],
      bank: [0.95, 0.35, 0, 0.95],
      boruhat: [0.98, 0.35, 0, 0.92],
      turnike: [0.98, 0.3, 0, 0.92],
      engelcik: [0.96, 0.3, 0, 0.88],
      calicit: [0.96, 0.36, 0, 0.92],
      tahterevalli: [0.97, 0.3, 0, 0.92],
      mangal: [0.95, 0.4, 0, 0.92],
      tasduvar: [0.96, 0.35, 0, 0.92],
      sandal: [0.96, 0.42, 0, 0.92],
      comlek: [0.95, 0.42, 0, 0.92],
      tasblok: [0.96, 0.35, 0, 0.92],
      mumbar: [1.05, 0.25, 1.2, 2.7],
      ortu: [1.05, 0.25, 1.2, 2.7],
      branda: [1.05, 0.25, 1.2, 2.7],
      askipano: [1.03, 0.15, 1.18, 2.5],
      takpano: [3.25, 0.15, 1.18, 2.7],
      isikkemer: [1.05, 0.2, 1.2, 2.7],
      flama: [1.05, 0.25, 1.2, 2.7],
      boru: [1.05, 0.25, 1.2, 2.7],
      pankart: [1.05, 0.2, 1.2, 2.7],
      filet: [1.05, 0.25, 1.2, 2.7],
      gulkemer: [1.05, 0.25, 1.2, 2.7],
      dal: [1.05, 0.3, 1.2, 2.7],
      agkapi: [1.05, 0.2, 1.2, 2.7],
      kilim: [1.05, 0.25, 1.2, 2.7],
      bidon: [0.8, 0.45, 0, 1.25],
      kelleci: [0.8, 0.45, 0, 1.1],
      iskembeci: [0.8, 0.45, 0, 1.1],
      tablaci: [0.92, 0.65, 0, 2.4],
      yesillikci: [0.92, 0.65, 0, 2.4],
      bisiklet: [0.92, 0.6, 0, 2.4],
      baloncu: [0.85, 0.5, 0, 2.6],
      cicekci: [0.9, 0.55, 0, 2.5],
      manken: [0.92, 0.5, 0, 2.1],
      ledpano: [0.95, 0.27, 0, 2.35],
      misirci: [0.85, 1.0, 0, 2.2],
      pamukcu: [0.88, 0.5, 0, 2.3],
      cardak: [0.92, 0.75, 0, 2.5],
      varil: [0.92, 0.62, 0, 2.2],
      karpuzcu: [0.92, 0.7, 0, 2.3],
      kofteci: [0.88, 1.0, 0, 2.3],
      gise: [0.92, 0.65, 0, 2.4],
      formaci: [0.9, 0.5, 0, 2.3],
      baraj: [0.92, 0.3, 0, 2.1],
      topkafes: [0.9, 0.75, 0, 1.96],
      caymasa: [0.92, 0.75, 0, 2.3],
      kaydirak: [0.88, 0.95, 0, 2.4],
      kovan: [0.9, 0.5, 0, 2.2],
      cadir: [0.92, 0.95, 0, 2.0],
      balikci: [0.9, 1.0, 0, 2.3],
      cayci: [0.88, 0.5, 0, 2.4],
      hediyelik: [0.9, 0.9, 0, 2.3],
      dokuma: [0.92, 0.45, 0, 2.2],
      oto: [0.88, 2.15, 0, 1.47],
      dolmus: [0.92, 2.84, 0, 2.46],
      otobus: [1.02, 8.7, 0, 3.02],
      balya: [0.95, 2.35, 0, 1.5],
      tabla: [0.92, 1.25, 0, 1.4],
      iskele: [0.95, 2.35, 0, 1.5],
      rampa: [1.0, 4.3, 0, 2.2],
      kalas: [0.95, 2.7, 0, 1.5],
      pano: [0.72, 0.25, 0, 2.6],
      havuz: [0.76, 2.34, 0, 0.63],
      heykel: [0.95, 0.8, 0, 5],
    };
    const [halfW, halfL, bottom, top] = D[kind];
    const kac = this.kacinci[kind] ?? 0;
    this.kacinci[kind] = kac + 1;
    const o: Ob = { id: this.nid++, kind, kac, s, x, halfW, halfL, bottom, top, hit: false, passed: false };
    this.obs.push(o);
    return o;
  }

  /** Dizilen araçları yola çıkarır: a'daki yer koşanla yine a'da buluşur. Arkalarındaki engele değmeyecek kadar geriden başlarlar */
  private yurut(l: Ob[], bas: number, oran = ORAN[Math.round(l[0].x / LANE_W) + 1], birlikte?: Ob): Ob[] {
    const [o0, x] = [l[0], l[0].x];
    const bul = (s: number) => bas + (s - bas) / (1 - oran);
    const a = bul(o0.s - o0.halfL);
    let [arka, kalk] = [a - 38, -1e9];
    // Araçlar bulvarın başından kalkar, ondan önceki caddede görünmez
    const bas0 = a - sokakta(a).q;
    if (!MOTORLU.includes(sokakta(bas0 - 1).sokak.id)) arka = Math.max(arka, bas0);
    for (const k of this.obs) {
      if (l.includes(k) || Math.abs(k.x - x) > k.halfW + 0.9 || k.s > a) continue;
      const b = bulus(k);
      if (b.s + b.halfL <= arka) continue;
      arka = b.s + b.halfL;
      kalk = k.yol?.kalk ?? -1e9;
    }
    // birlikte: arkasından gelen rampayla aynı anda kalkar; ondan yavaştır, uzaktayken araları daha da açıktır
    kalk = birlikte ? birlikte.yol!.kalk : Math.max(kalk, a - Math.max(0, a - arka - 3) / oran);
    for (const o of l) {
      o.yol = { bul: bul(o.s), oran, kalk };
      o.s = yuruyen(o.yol, this.s);
    }
    return l;
  }

  private gulKoy(s: number, x: number, y: number, ust = false, o?: Ob, rampa?: number): void {
    const yol = o?.yol && { ...o.yol, bul: s };
    this.guller.push({ id: this.nid++, s: yol ? yuruyen(yol, this.s) : s, x, y, got: false, mal: this.mal, ust, rampa, yol });
  }
  private dizi(lane: number, s0: number, n: number, y: (i: number) => number, gap = 1.7): void {
    for (let i = 0; i < n; i++) this.gulKoy(s0 + i * gap, lane * LANE_W, y(i));
  }

  /** Caddenin ortasındaki pano, havuz, pano takımı. Yanlarından geçilir; iki pano arasına girip havuzun üstünden atlayan çayları toplar */
  private ortaTakim(h: number, s: number): void {
    const R = this.rnd;
    const D = h - this.bas0 + this.once;
    const zor = Math.min(1, D / 2000);
    this.sonOrta = h;
    this.mal = 'cay';
    const [havuz, son] = [h + ORTA.havuz, h + ORTA.boy];
    this.ob('pano', h, 0);
    this.ob('havuz', havuz, 0);
    this.ob('pano', son, 0);
    // y yanı kapanabilir, öbür yan hep geçilir: en çok üstünden atlanan bir engel olur
    const y = this.yol ? -this.yol : R() < 0.5 ? -1 : 1;
    this.yol = -y;
    const { kac } = kur(h);
    const satici = (q: number) => this.ob(kac[Math.floor(R() * kac.length)], q, y * LANE_W);
    if (R() < 0.4) [h, son].forEach(satici);
    else if (R() < 0.45 + zor * 0.4) satici(R() < 0.5 ? h : son);
    const alcak = R() < 0.3 + zor * 0.45;
    if (alcak) this.ob('cicek', son, -y * LANE_W);
    // Takıma gelirken geçilecek yanı gösteren çaylar
    this.dizi(-y, s + 2, Math.min(7, Math.floor((h - s) / 1.7)), () => MAL_Y);
    this.dizi(0, havuz - 3.4, 5, (i) => MAL_Y + 0.35 + 1.4 * Math.sin((Math.PI * i) / 4));
    this.dizi(-y, h + 3, alcak ? 5 : 7, () => MAL_Y);
    if (alcak) this.dizi(-y, son - 1.7, 3, (i) => yay((i - 1) * 1.7));
    if (h > this.gucS) {
      const g = (['sepet', 'davul', 'ucus'] as Guc[]).filter((q) => q !== this.sonGuc && (q !== 'ucus' || acik(son)));
      this.sonGuc = g[Math.floor(R() * g.length)];
      this.guller.push({ id: this.nid++, s: son + 5, x: -y * LANE_W, y: 1.05, got: false, mal: this.mal, guc: this.sonGuc });
      this.gucS = son + AYAR.gucAra * (this.hal.gucAra ?? 1) * (0.8 + R() * 0.4);
    }
    this.uret = son + 10;
  }

  /** Yolun sıradaki parçası: heykel meydanı, orta takım, dörtyol, tünel ya da bir bölüm */
  private sira(): void {
    const lanes = [-1, 0, 1];
    const s = this.uret;
    // Heykelin sağından ya da solundan geçilir, çevresi boş meydandır; girişteki uzaktan görünsün diye önü de açıktır
    const n0 = Math.floor(s / DONGU);
    const hs = [n0 - 1, n0, n0 + 1].flatMap((n) => HEYKELLER.map((h) => n * DONGU + h)).find((h) => h > s - 34)!;
    const giris = sokakta(hs).q < 100;
    this.mal = 'cay';
    if (s > hs - (giris ? 72 : 34)) {
      this.ob('heykel', hs, 0);
      if (giris) this.dizi(0, Math.max(s, hs - 36), 9, () => MAL_Y);
      for (const l of [-1, 1]) this.dizi(l, hs - 8, 10, () => MAL_Y);
      this.uret = hs + 34;
      return;
    }
    const orta = [n0, n0 + 1].flatMap((n) => ORTALAR.map((h) => n * DONGU + h)).find((h) => h > this.sonOrta && h > s - 1)!;
    if (orta - s < 17) return this.ortaTakim(orta, s);
    const yer = sokakta(s).sokak.id;
    const ozal = yer === 'ozal';
    const stat = yer === 'stadyum' ? sokakta(s).q : -1;
    this.mal = kur(s).mal;
    if (ozal && sokakta(s).q > 545) {
      // Parkın önü açıktır: ışıklı kalbe bakarak geçilir
      for (const l of lanes) this.dizi(l, s, 9, () => MAL_Y);
      this.uret = Math.max(s + 24, s - sokakta(s).q + 606);
      return;
    }
    if (ozal && sokakta(s).q < 52) {
      // Dörtyol: fıskiyelerin yanından altın toplayarak geçilir
      for (const l of lanes) this.dizi(l, s + 3 + 5 * Math.abs(l), 9, () => MAL_Y);
      this.uret = Math.max(s + 24, s - sokakta(s).q + 66);
      return;
    }
    if (yer === 'elma' && s >= DONGU && sokakta(s).q < 40) {
      // Yeni turun başı açıktır: duyuru okunur, soluk alınır
      for (const l of lanes) this.dizi(l, s + 4 + 3 * Math.abs(l), 9, () => MAL_Y);
      this.uret = Math.max(s + 20, s - sokakta(s).q + 52);
      return;
    }
    for (const [a, b] of [[STAT.on - 16, STAT.ic0 + 12], [STAT.ic1 - 16, STAT.son + 8]])
      if (stat > a && stat < b) {
        // Tünelde ve ağızlarında engel yoktur
        for (const l of lanes) this.dizi(l, s + 2 * Math.abs(l), Math.max(3, Math.floor((b - stat) / 1.7) - 4), () => MAL_Y);
        this.uret = s - stat + b;
        return;
      }
    // Bölüm, boş bırakılan ilk yerden önce biter
    const { bas, sokak } = sokakta(s);
    const son = Math.min(
      hs - (giris ? 72 : 34),
      orta - 9,
      ...(yer === 'hasankeyf' ? [bas + sokak.uzunluk] : yer === 'ata' ? [bas + 584] : ozal ? [bas + 545] : yer === 'stadyum' ? [STAT.on - 16, STAT.ic1 - 16].map((q) => bas + q).filter((q) => q > s) : []),
    );
    this.bolum(s, son, yer === 'ata' ? bas + sokak.uzunluk : son + 0.5);
  }

  private takS = -1;
  /** Bulvardaki kuyruklarda araçların arası (m) */
  private aracAra = 4.5;
  /** Bir bölümü yola dizer (bkz. BOLUM) */
  private bolum(s: number, son: number, sonra: number): void {
    const R = this.rnd;
    const sec = <T>(a: T[]): T => a[Math.floor(R() * a.length)];
    const D = s - this.bas0 + this.once;
    const v = AYAR.hiz(D) * AYAR.hizK(s + 40);
    const L = v * 1.12 * AYAR.dilim(D);
    this.aracAra = clamp(v * 0.24, 4.5, 7.5);
    const mal = (q: number): Mal => {
      const m = kur(q).mal;
      return m === 'peynir' && Math.floor(q / 60) % 2 ? 'iskembe' : m;
    };
    this.mal = mal(s);
    const n = Math.min(12, Math.floor((son - s) / L));
    const kisa = sokakta(s).sokak.id === 'gulistan' && n > 0 && n < 3;
    if (n < 3 && !kisa) {
      for (const l of [-1, 0, 1]) this.dizi(l, s + 2 + 3 * Math.abs(l), Math.max(0, Math.floor((son - s) / 1.7) - 1), () => MAL_Y);
      this.uret = Math.max(s + 1, sonra);
      return;
    }
    const seviye = Math.min(4, 1 + D / 650);
    const sira = D < 20 ? 0 : clamp(Math.round(seviye - (R() < 0.35 ? 1 : 0) + (R() - 0.5) * 0.5), 1, 4);
    const duz = [s, s + n * L].some((q) => !kur(q).arac.length);
    const tur = turu(s);
    const yeni = tur > 1 && !kisa && R() < 0.5;
    const bulvar = kur(s).atla.includes('alcakpano');
    const bulvarda = kur(s).rampa === 'rampa';
    const rampali = bulvarda && !duz && R() < 0.5;
    const { sokak, bas } = sokakta(s);
    const tak = sokak.id === 'ata' && TAK_YER.some((q) => s >= bas + q && this.takS < bas + q);
    if (tak) this.takS = s;
    this.last = tak ? TAK.join('|') : sec((kisa ? KISA : rampali ? BULVAR[Math.max(0, sira - 1)] : yeni ? (duz ? TUR_DUZ : bulvarda ? TUR_BOLUM_B : TUR_BOLUM)[Math.min(tur, 3) - 2] : duz ? (D < 20 ? ILK : D < 300 ? DUZ[0] : D < 620 ? CARSI : DUZ[sira]) : (bulvarda ? BOLUM_B : BOLUM)[sira]).filter((q) => q !== this.last));
    const b = kes(this.last, n);
    if (R() < 0.5) b.reverse();
    const yol = bolumYol(b, this.yol + 1, R() < 0.65 ? 0.75 : 0, R)!;
    const boy = b[0].length;
    // Bir bölümde aynı işi yapan engeller aynı türdendir: bir bakışta anlaşılsın
    const [zar, zar2] = [R(), R()];
    const biri = (a: Kind[], z: number): Kind => a[Math.floor(z * a.length)];
    /** Kuyruklar: şerit, ilk dilim → araçları */
    const kuyruk: Ob[][] = [[], [], []];
    b.forEach((serit, i) => {
      const x = (i - 1) * LANE_W;
      for (let c = 0; c < boy; c++) {
        const k = serit[c];
        const orta = s + (c + 0.5) * L;
        const yer = kur(orta);
        if (k === 'z') this.ob(biri(yer.atla, zar), orta, x);
        else if (k === 'e') {
          // Üç şerit de kapıysa bulvarda yolu baştan başa geçen reklam olur
          if (!bulvar || b.some((q) => q[c] !== 'e')) this.ob(biri(yer.egil, zar2), orta, x);
          else if (!i) this.ob('takpano', orta, 0);
        } else if (k === 'D') {
          const o = this.ob(sec(yer.kac), orta, x);
          if (YURUR.includes(o.kind)) this.yurut([o], orta);
        }
        else if (k === 'U') kuyruk[i].push(...this.ucusRampasi(s + (c + 1) * L, x, L, /=/.test(serit.slice(c, c + 5)) ? '=' : serit[c + 1]));
        else if (k === '=' && serit[c - 1] !== '=') {
          let m = c;
          while (serit[m] === '=') m++;
          kuyruk[i].push(...this.kuyruk(s + c * L, s + m * L, x, yer, serit[c - 1] === 'R', serit[m + 1] === '='));
          c = m - 1;
        }
      }
    });
    // Toplananlar geçilecek yolu gösterir
    const ustu = (l: number, q: number): number => {
      const o = kuyruk[l].find((k) => Math.abs(icinde(k, q)) <= k.halfL + 0.6);
      return o ? ustY(o.kind, icinde(o, q)) : -1;
    };
    /** Şeritte q'nun önündeki ya da altındaki araç: mal onunla birlikte gider */
    const yanki = (l: number, q: number): Ob | undefined => kuyruk[l].find((k) => bulus(k).s + bulus(k).halfL > q - 0.6);
    const yerde = (q: number): Adim => yol[clamp(Math.floor((q - s) / L), 0, boy - 1)];
    let ara = 0;
    for (let q = s + 0.5; q < s + boy * L; q += 1.7) {
      this.mal = mal(q);
      const c = clamp(Math.floor((q - s) / L), 0, boy - 1);
      const [a, o, z] = [yerde(q - 0.9), yerde(q), yerde(q + 0.9)];
      const harf = b[o.l][c];
      const p = (q - s) / L - c;
      const u = (p - 0.5) * L;
      // Şerit değişirken ve arada bir boşluk bırakılır
      if (a.l !== z.l) ara = q + 0.5;
      const x = (o.l - 1) * LANE_W;
      const h = ustu(o.l, q);
      const r = kuyruk[o.l].find((k) => rampaMi(k) && Math.abs(icinde(k, q)) <= k.halfL);
      const u0 = b[o.l].lastIndexOf('U', c);
      if (o.h === 3 || (u0 >= 0 && c - u0 < 5 && o.h === 0 && c > u0)) {
        // Uçuş yayı: rampadan çıkınca havadakiler toplanır
        const k = kuyruk[o.l].find((k) => k.uc && Math.abs(bulus(k).s + bulus(k).halfL - s - (u0 + 1) * L) < 1)!;
        const e = q - s - (u0 + 1) * L;
        if (e < k.uc! - 3) this.gulKoy(q, x, ucY(e, k.uc!) + 0.75, true, undefined, k.id);
      } else if (r?.uc) this.gulKoy(q, x, ustY(r.kind, icinde(r, q)) + MAL_Y, true, r);
      else if (o.h === 1 && h >= 0) this.gulKoy(q, x, h + MAL_Y, true, yanki(o.l, q));
      else if (o.h === 2) {
        // Kuyruktan kuyruğa: atlayış yayı
        if (yol[c + 1]?.h === 1 && yol[c + 1].l === o.l && yol[c - 1]?.l === o.l) this.gulKoy(q, x, (bulvarda ? 2.8 : 1.5) + 0.9 + 1.5 * Math.sin(Math.PI * p), true, yanki(o.l, q));
      } else if (harf === 'R') {
        const r = kuyruk[o.l].find((k) => rampaMi(k) && bulus(k).s > q - 9);
        if (r) this.gulKoy(q, x, (Math.abs(icinde(r, q)) <= r.halfL ? ustY(r.kind, icinde(r, q)) : 0) + MAL_Y, true, r);
      } else if ((harf === 'z' || harf === 'e') && u < (harf === 'z' ? -YAY : -0.9)) continue; // engelin önü açık kalır, ne olduğu görünür
      else if (harf === 'z' && u < YAY) this.gulKoy(q, x, yay(u));
      else if (q > ara && (c + this.nid) % 9 < 7) this.gulKoy(q, x, MAL_Y);
    }
    const sl = yol[boy - 1].l - 1;
    this.yol = sl;
    const bit = s + boy * L;
    if (bit > this.gucS && b[sl + 1][boy - 1] !== '=') {
      const g = (['sepet', 'davul', 'ucus'] as Guc[]).filter((q) => q !== this.sonGuc && (q !== 'ucus' || acik(bit)));
      this.sonGuc = g[Math.floor(R() * g.length)];
      this.guller.push({ id: this.nid++, s: bit + 0.6 * L, x: sl * LANE_W, y: 1.05, got: false, mal: this.mal, guc: this.sonGuc });
      this.gucS = bit + AYAR.gucAra * (this.hal.gucAra ?? 1) * (0.8 + R() * 0.4);
    }
    this.uret = Math.min(bit + L * 1.3, Math.max(bit, son + 0.5));
  }

  /** Bulvarda tek başına giden rampa: koşan ucundan e'de fırlar. k: uçuşun altındaki (bkz. BOLUM) */
  private ucusRampasi(e: number, x: number, L: number, k: string): Ob[] {
    const o = this.ob('rampa', e - 4.3, x);
    // Kuyruğun üstüne inecekse uçuş uzundur, tepesi oraya denk gelir
    o.uc = k === '=' ? 4.2 * L : Math.max(40, 3.8 * L);
    this.yurut([o], e);
    // Önünden o an otobüs ya da iki dolmuş geçiyorsa üstlerinden uçulur
    if (k === 'b' && this.rnd() < 0.72) {
      let s = e + UC_ARA;
      const l = (this.rnd() < 0.8 ? ['otobus'] : ['dolmus', 'dolmus']).map((t) => {
        const q = this.ob(t as Kind, s, x);
        q.s += q.halfL;
        s += 2 * q.halfL + 4;
        return q;
      });
      this.yurut(l, e, UC_ORAN, o);
    }
    return [o];
  }

  /** a ile b arasını aynı yöne bakan araçlarla doldurur; rampa varsa ilk aracın arkasına dayanır. sona: boşluk başta kalır (öndeki kuyruğa atlanacaktır) */
  private kuyruk(a: number, b: number, x: number, { arac: BOY, rampa: egik }: Kur, rampa: boolean, sona: boolean): Ob[] {
    const R = this.rnd;
    const yolda = YURUR.includes(BOY[0][0]);
    // Giden araç koşana daha uzun gelir: aynı yolu daha az araç doldurur
    if (yolda) b = a + (b - a) * (1 - ORAN[Math.round(x / LANE_W) + 1]);
    // Bulvardaki araçların arası açıktır: üstünden koşan, birinden öbürüne zıplar
    const ARA = yolda ? this.aracAra : 0.5;
    // Boşluğu en iyi dolduran takımlardan biri
    let en: { l: [Kind, number][]; m: number }[] = [];
    const dene = (l: [Kind, number][], m: number, i: number) => {
      if (l.length) en.push({ l, m });
      // Art arda üç dolmuş gelmez; üç aracın biri otobüstür
      if (yolda && l.length === (l.some((q) => q[0] === 'otobus') ? 3 : 2)) return;
      for (let k = i; k < BOY.length; k++) if (m + BOY[k][1] + ARA <= b - a + (yolda ? ARA + 1 : 0.8)) dene([...l, BOY[k]], m + BOY[k][1] + ARA, k);
    };
    dene([], 0, 0);
    if (!en.length) en = [{ l: [BOY[0]], m: BOY[0][1] + ARA }];
    const cok = Math.max(...en.map((q) => q.m));
    // Otobüs girebildiği yere sık girer; kuyruklar yine birbirine benzemez
    const otobuslu = en.filter((q) => q.l.some((k) => k[0] === 'otobus'));
    en = otobuslu.length && R() < 0.85 ? otobuslu : en.filter((q) => q.m > cok - 1.3);
    const { l, m } = en[Math.floor(R() * en.length)];
    for (let i = l.length - 1; i > 0; i--) {
      const j = Math.floor(R() * (i + 1));
      [l[i], l[j]] = [l[j], l[i]];
    }
    const pay = l.length > 1 ? clamp((b - a - m) / (l.length - 1), 0, yolda ? ARA * 0.4 : ARALIK - ARA - 0.15) : 0;
    let s = sona ? Math.max(a, b - m - pay * (l.length - 1)) : a;
    const bas = s;
    const cikan: Ob[] = [];
    if (rampa) {
      const o = this.ob(egik, s, x);
      o.s = s - o.halfL + 0.12;
      cikan.push(o);
    }
    for (const [k] of l) {
      const o = this.ob(k, s, x);
      o.s += o.halfL;
      s += 2 * o.halfL + ARA + pay;
      cikan.push(o);
    }
    if (yolda) this.yurut(cikan, bas);
    return cikan;
  }
}
