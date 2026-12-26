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
  { id: 'gulistan', ad: 'Gülistan Caddesi', yer: 'Gülistan’da', uzunluk: 600, hedef: 570, hedefYazi: 'Heykele', hedefAd: 'Heykel', heykel: [52, 570], odul: { mal: 'gul', n: 50 } },
  // Gündüz, ağaçlı refüj, ana yol ve yan yol: sondaki fıskiyeli dörtyola koşulur, oraya varırken güneş batar
  { id: 'ata', ad: 'Atatürk Bulvarı', yer: 'Atatürk Bulvarı’nda', uzunluk: 600, hedef: 595, hedefYazi: 'Dörtyola', hedefAd: 'Dörtyol', heykel: [], odul: { mal: 'altin', n: 50 } },
  // Akşam olur: araçların arasından koşulur, sonda Atatürk Parkı'nın ışıklı kalbi bekler
  { id: 'ozal', ad: 'Turgut Özal Bulvarı', yer: 'Turgut Özal’da', uzunluk: 600, hedef: 560, hedefYazi: 'Parka', hedefAd: 'Atatürk Parkı', heykel: [], odul: { mal: 'altin', n: 50 } },
  // Gün doğar, şehirden çıkılır: çay kıyısı, tepe, köprü ve Hasankeyf (gezi.ts)
  { id: 'istiklal', ad: 'İstiklal Parkı', yer: 'İstiklal Parkı’nda', uzunluk: 400, hedef: 390, hedefYazi: 'Batıraman Yolu’na', hedefAd: 'Batıraman Yolu', heykel: [], odul: { mal: 'misir', n: 50 } },
  // Çevre yolu sola kıvrılır, stadyum sağda kalır: önce duvarı boyunca etrafı dolanılır, sonra tünelden girilir; pistte bir tur, ardından saha, karşı tünelden Site (stat.ts, kivrim.ts)
  { id: 'batiraman', ad: 'Batıraman Yolu', yer: 'Batıraman Yolu’nda', uzunluk: 300, hedef: 300, hedefYazi: 'Stadyuma', hedefAd: 'Stadyum', heykel: [], odul: { mal: 'atki', n: 50 } },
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
  /** Zorluğu asıl kalıplar artırır (bkz. KALIP); hız ölçülü kalır */
  hizBas: 13.5,
  hizMax: 26,
  /** Metre başına hız artışı */
  hizArtis: 0.004,
  /** Çarpan sendeler, esnaf peşine düşer. Bu süre (sn) dolmadan yeniden çarpan yakalanır; ilerledikçe esnaf daha inatçıdır */
  toparla: (D: number): number => 6 + 7 * Math.min(1, D / 5000),
  /** İki engel sırası arasındaki en az süre (sn), D metre koşulmuşken: 4 km'ye kadar kısalır, sonra çok yavaş */
  vurus: (D: number): number => 1.36 - 0.58 * Math.min(1, D / 4000) ** 0.8 - 0.1 * Math.min(1, Math.max(0, D - 4000) / 5000),
  /** Yola çıkan insan ve hayvan, koşan varmadan en az bu kadar önce (sn) yerini almış olur */
  yerles: 1.25,
  sepetSure: 9,
  davulSure: 7,
  ucusSure: 7,
  /** Bir güç ile sonraki arası (m) */
  gucAra: 190,
};

// ------------------------------------------------------------------ Türler

export type Kind =
  | 'tabure' | 'cuval' | 'karpuz' // üstünden zıplanır; karpuzlar yuvarlanarak gelir
  | 'branda' | 'cam' | 'hali' // altından eğilerek geçilir; camcı ve halıcı yana yürür
  | 'tezgah' | 'araba' | 'baloncu' | 'halay' // yanından geçilir; halay iki şerit kaplar
  | 'yaya' | 'simitci' | 'motor' | 'cocuk' // hareketli
  // Elma Sokağı: yuvarlanan bidon ve kedi (zıpla), sucuk askısı ve merdiven (eğil), hamal ve yer yıkayan (kaç)
  | 'bidon' | 'kedi' | 'sucuk' | 'merdiven' | 'hamal' | 'cekcek'
  // Her yerde, uzaktan seçilen yol engelleri (engel.glb): plastik bariyer, koniler, renkli kasalar (zıpla), yükseklik bariyeri ve petrol borusu (eğil), çöp konteyneri ve moloz kabı (kaç)
  | 'plasbar' | 'koni' | 'meyve' | 'boybar' | 'boru' | 'konteyner' | 'moloz'
  // Tenteli yük motoru: dar sokakların aracı. Ötekilerin üstüne çıkılır; rampanın kasası yere iner, koşan durmadan yukarı koşar
  | 'triportor' | 'kamyonet' | 'traktor' | 'kamyon' | 'rampa'
  // Gülistan: ayaklı reklam panosu (kaç) ve su havuzu (üstünden atla). Yerinden oynamazlar
  | 'pano' | 'havuz'
  // Çarşı: alçak sarkmış branda (eğil)
  | 'ortu'
  // Bulvarlar: akan araçlar (üstüne çıkılır, bkz. UST), kurye ve dolmuşa koşan yolcu
  | 'oto' | 'dolmus' | 'otobus' | 'kurye' | 'yolcu'
  // Bulvarların reklam panoları: alçak (üstünden atla), askılı (altından kay), yolu baştan başa geçen tak (altından kay)
  | 'alcakpano' | 'askipano' | 'takpano'
  // İstiklal Parkı: piknik örtüsü (zıpla), flama ipi (eğil), mısırcı ve pamuk şekerci (kaç), karşıdan gelen bisikletli
  | 'piknik' | 'flama' | 'misirci' | 'pamukcu' | 'bisikletli'
  // Kıra Dağı: mangal (zıpla), yolu geçen koyunlar (zıpla)
  | 'mangal' | 'koyun'
  // Malabadi: balıkçı tezgâhı ve kayık (kaç)
  | 'balikci' | 'kayik'
  // Hasankeyf: çömlekler (zıpla), asılı kilim (eğil), hediyelikçi (kaç), keçiler (zıpla)
  | 'comlek' | 'kilim' | 'hediyelik' | 'keci'
  // Stadyumun önü: atkı asılı ip (eğil), köfteci ve atkıcı (kaç)
  | 'atkiip' | 'kofteci' | 'atkici'
  // Stadyumun içi, antrenman: engelcik ve huni sırası (zıpla), ayak tenisi filesi (eğil), baraj mankenleri ve top kafesi (kaç), koşan ve top süren futbolcu, yuvarlanan toplar (zıpla)
  | 'engelcik' | 'huni' | 'filet' | 'baraj' | 'topkafes' | 'futbolcu' | 'calim' | 'toplar'
  // Site: budanmış çit (zıpla), güllü kemer (eğil), çim biçme aracı ve şemsiyeli çay masası (kaç)
  | 'calicit' | 'gulkemer' | 'cimbicme' | 'caymasa'
  | 'heykel';
/** Çarpınca devrilmeyenler */
export const SABIT: Kind[] = ['heykel', 'pano', 'havuz'];
/** Çarpınca yerinden oynamayan araçlar: koşan yana sıyrılır */
export const ARAC: Kind[] = ['oto', 'otobus', 'dolmus', 'kamyonet', 'traktor', 'kamyon', 'rampa', 'triportor', 'kayik'];
/** Üstünde koşulan araçların boydan kesiti: [ortasından ileri (m), yükseklik]. Otomobile, kamyonete ve römorka yerden, dolmuşla otobüse onların üstünden, rampaya koşarak çıkılır */
export const UST: Partial<Record<Kind, [number, number][]>> = {
  oto: [[-2.15, 1.0], [-1.75, 1.04], [-1.15, 1.44], [0.3, 1.47], [1.1, 1.0], [2.15, 0.84]],
  // Öndeki çıkıntı tepe levhasıdır
  dolmus: [[-3.3, 2.62], [-2.9, 2.74], [1.45, 2.74], [1.75, 3.04], [2.1, 3.04], [2.4, 2.66], [2.7, 2.5]],
  otobus: [[-8.7, 3.02], [8.7, 3.02]],
  kamyonet: [[-2.4, 1.38], [0.3, 1.46], [0.45, 1.84], [1.0, 1.84], [1.15, 1.6], [1.7, 1.12], [2.4, 0.98]],
  traktor: [[-3.75, 1.56], [-0.4, 1.58], [-0.1, 2.04], [1.66, 2.04], [1.75, 1.36], [3.45, 1.3]],
  kamyon: [[-4.55, 2.96], [2.37, 2.96], [2.5, 2.52], [4.0, 2.5], [4.45, 1.9]],
  rampa: [[-4.3, 0.08], [1.72, 2.02], [1.9, 2.2], [3.75, 2.18], [4.2, 1.4]],
};
/** Aracın ortasından ds ilerideki üst yüksekliği */
export function ustY(kind: Kind, ds: number): number {
  const p = UST[kind]!;
  if (ds <= p[0][0]) return p[0][1];
  for (let i = 1; i < p.length; i++)
    if (ds <= p[i][0]) return p[i - 1][1] + ((p[i][1] - p[i - 1][1]) * (ds - p[i - 1][0])) / (p[i][0] - p[i - 1][0]);
  return p[p.length - 1][1];
}
/** Koşan s'deyken bu aracın üstü; karşıdan gelenin önü koşana dönüktür */
export const ustte = (o: Ob, s: number): number => ustY(o.kind, o.ters ? o.s - s : s - o.s);
/** Yerden zıplayıp üstüne çıkılabilen araç */
export const cikilir = (o: Ob): boolean => !o.ters && o.kind !== 'rampa' && !!UST[o.kind] && UST[o.kind]![0][1] < 1.7;
/** Ayağın kendiliğinden çıktığı basamak */
const BASAMAK = 0.5;
/** Akan araç, koşan bu kadar yaklaşınca kalkar (m) */
const KALKIS = 60;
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
  s: number;
  x: number;
  halfW: number;
  halfL: number;
  bottom: number;
  top: number;
  /** Yol boyunca (+ ileri) ve yana hız, m/sn */
  vs: number;
  vx: number;
  /** Koşan buraya varınca kalkar */
  kalk?: number;
  /** Hızı koşanınkinin kaçta kaçı (+ ileri): böylece ne hızla koşulursa koşulsun tam yerinde buluşulur */
  oran?: number;
  /** Yana yürüyüp duracağı yer; varınca vx yalnız baktığı yönü tutar */
  varis?: number;
  /** Karşıdan gelen araç: önü koşana bakar */
  ters?: boolean;
  /** Kornasını çaldı */
  kornali?: boolean;
  hit: boolean;
  passed: boolean;
}

/** Toplananlar: Elma Sokağı'nda peynir ve işkembe, Çarşı'da portakal, Gülistan'da gül, iki bulvarda altın, İstiklal Parkı'nda mısır, Batıraman Yolu'nda atkı, stadyumda futbol topu, Site'de dondurma, Kıra Dağı'nda gelincik, Malabadi'de balık, Hasankeyf'te incir */
export type Mal = 'peynir' | 'iskembe' | 'portakal' | 'gul' | 'altin' | 'misir' | 'atki' | 'top' | 'dondurma' | 'gelincik' | 'balik' | 'incir';
/** Toplanan bir parça ya da güç */
export interface Gul {
  id: number;
  s: number;
  x: number;
  y: number;
  got: boolean;
  mal: Mal;
  guc?: Guc;
  /** Aracın üstündeki altın araçla gider: ds, aracın ortasından uzaklığı */
  ust?: Ob;
  ds?: number;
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
  | { t: 'siyirdi'; kind: Kind }
  | { t: 'cikti'; kind: Kind } // aracın üstüne çıktı
  | { t: 'korna' } // karşıdan gelen araç koşanın şeridinde yaklaşıyor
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

/** Şehir dışındaki yerlerin engelleri */
export const GEZI_KUR: Partial<Record<Sokak['id'], { mal: Mal; alcak: Kind[]; asili: Kind[]; engel: Kind[]; hayvan?: Kind }>> = {
  istiklal: { mal: 'misir', alcak: ['plasbar', 'piknik', 'koni'], asili: ['flama', 'boybar'], engel: ['misirci', 'konteyner', 'pamukcu', 'moloz'] },
  // Yolda bulvardaki gibi araçlar akar; buradakiler stadyumun önü içindir
  batiraman: { mal: 'atki', alcak: ['plasbar', 'koni'], asili: ['atkiip', 'boybar', 'boru'], engel: ['kofteci', 'atkici', 'konteyner', 'moloz'] },
  stadyum: { mal: 'top', alcak: ['engelcik', 'engelcik', 'huni'], asili: ['filet'], engel: ['baraj', 'baraj', 'topkafes'] },
  site: { mal: 'dondurma', alcak: ['calicit', 'plasbar', 'koni'], asili: ['gulkemer', 'boybar'], engel: ['caymasa', 'cimbicme', 'konteyner', 'moloz'] },
  kira: { mal: 'gelincik', alcak: ['mangal', 'plasbar', 'koni'], asili: ['boru', 'boybar'], engel: ['konteyner', 'moloz', 'kofteci'], hayvan: 'koyun' },
  malabadi: { mal: 'balik', alcak: ['meyve', 'plasbar', 'koni'], asili: ['boybar', 'boru'], engel: ['balikci', 'konteyner', 'moloz', 'kayik'], hayvan: 'keci' },
  hasankeyf: { mal: 'incir', alcak: ['comlek', 'plasbar', 'koni'], asili: ['kilim', 'boybar'], engel: ['hediyelik', 'konteyner', 'moloz'], hayvan: 'keci' },
};

/** Sokağın araçları: kalıplardaki A (şeritte duran ya da ağır giden) ve G (karşıdan gelen). Sahada araç yoktur */
export function araclar(yer: Sokak['id'], q: number): Kind[] {
  if (yer === 'elma' || yer === 'carsi' || yer === 'gulistan') return ['triportor'];
  if (yer === 'istiklal') return ['triportor', 'kamyonet'];
  if (yer === 'stadyum' && q > STAT.on - 24 && q < STAT.son + 8) return [];
  // Taş köprünün üstüne ağır araç çıkmaz
  if (yer === 'malabadi') return q < 200 ? ['traktor', 'kamyonet', 'dolmus'] : ['triportor'];
  if (yer === 'kira') return ['traktor', 'kamyonet', 'traktor', 'oto'];
  if (yer === 'site') return ['oto', 'oto', 'kamyonet', 'dolmus'];
  if (yer === 'hasankeyf') return ['kamyonet', 'dolmus', 'oto', 'triportor'];
  return ['oto', 'dolmus', 'kamyonet', 'kamyon'];
}
/** Rampalı çekici yalnız geniş ve açık yollarda durur */
const rampali = (yer: Sokak['id'], q: number): boolean => araclar(yer, q).length > 0 && !['elma', 'carsi', 'gulistan', 'istiklal'].includes(yer) && !(yer === 'malabadi' && q > 190);

// ------------------------------------------------------------------ Kalıplar

/**
 * Engeller rastgele değil, elle yazılmış kısa kalıplarla gelir: birkaç sıra aynı oyunu öğretir, tekrarlar, birleştirir;
 * ardından nefes payı vardır. Bir sıra üç şerittir (sol, orta, sağ):
 *   . boş   z zıpla   e eğil   D kaç (duvar)   y yürüyen   c yola çıkan (çocuk, kedi, sürü)   k yuvarlanan   m karşıdan gelen
 *   A araç (duran ya da ağır giden)   G karşıdan gelen araç   R rampa (üstüne koşulur)
 *   H halay (iki şerit, yan yana yazılır)   W yük taşıyanlar (altından eğilinir; tek W ortada, WW iki şerit)
 * Kalıplar aynalanarak da kullanılır. Her sırada geçilebilen, bir öncekinden en çok bir şerit ötede bir yol bulunur;
 * toplananlar o yolu gösterir (test/denge.ts denetler).
 */
export const KALIP: string[][] = [
  // 1: tek iş: kaç, zıpla ya da eğil
  ['D..|.D.|..D', '.z.|zz.|zzz', '.e.|ee.|.ee', 'y..|..y|.y.', '.D.|D..|.D.', 'z..|.z.|zz.', 'c..|..c|.c.', 'k..|.k.|zz.', '.W.|zz.|.W.', '.c.|D..|..c', '..k|eee|k..', 'A..|..A|.A.', 'G..|..G|.z.', 'A..|.z.|..A', '..G|zz.|G..', '.R.|A..|..A'],
  // 2: iki şerit dolar, işler sırayla değişir
  ['D.D|DD.|D.D', 'zzz|D..|zzz', 'eee|..D|eee', 'k..|.k.|..k', 'c..|.zz|..c', 'HH.|zzz|.HH', '.W.|z.z|.W.', 'DD.|D.D|.DD', 'A.A|zzz|.A.', 'GG.|.zz|.GG', 'G.z|z.G|G.z', 'A.G|eee|G.A', 'DRD|.A.|zzz', 'AA.|eee|.GG', 'R.A|zzz|G.A'],
  // 3: iki iş yan yana ya da art arda
  ['zzz|D.D|eee', 'DzD|D.D|DzD', 'D.D|DD.|DDz|D.D', 'm..|D.D|..m|zzz', 'WW.|zz.|D.D', 'k.k|zzz|.kk', 'zDz|D.D|eDe', 'c.D|D.D|zzz', 'HH.|D.D|eee', 'c.c|zzz|cc.', 'y.D|.yy|D.y', 'm.D|zzz|D.m', 'AzA|G.G|eee', 'G.G|zzz|GG.', 'ARA|D.D|zzz', 'A.G|zzz|G.A', 'DRA|A.A|eee', 'GeG|D.D|GzG', 'GA.|.zz|.AG'],
  // 4: doğru şerit tektir, orada da zıplanır ya da eğilinir
  ['DzD|DeD|DzD', 'zzz|eee|zzz|D.D', 'DD.|DDz|D.D|eDD', 'zDe|D.D|eDz', 'k.D|DzD|D.k|eee', 'mDz|D.D|zDm', 'DeD|DDe|D.D|zzz', 'cDz|zzz|zDc', 'cc.|DzD|.cc', 'HHz|D.D|zHH', 'cce|D.D|ecc', 'yDz|zzz|zDy', 'm.c|DeD|c.m', 'GzG|D.D|GeG', 'ARD|DzA|G.G', 'AGz|D.D|zGA', 'GDz|A.A|eDG', 'DRD|G.G|zzz|AzA', 'zAG|eee|GAz'],
  // 5: ustalık
  ['DzD|zDD|DeD|DDe', 'zzz|eee|zzz|eee', 'DDz|DzD|eDD|D.D|zzz', 'zDe|DzD|eDz|DeD', 'eee|zDD|DzD|eee', 'kDD|DzD|DDk|eee', 'DeD|zzz|DeD|zzz', 'cDz|DeD|zDc|eee', 'HHz|DzD|eHH|zzz', 'mDz|eee|zDm|DzD', 'ccz|DzD|ecc|DeD', 'czc|eee|cec|zzz', 'yDe|zzz|eDy|DzD', 'GzG|AeA|GzG|eee', 'ARG|zDD|GeG|DzA', 'GGz|DzD|eGG|zzz', 'AzA|eee|G.G|DzD', 'DRD|GzG|AeA|zzz'],
];
/** Bulvarların kalıpları: araç takımları (bkz. bulvarDuzen) ve aralarında panolar */
export const BULVAR_KALIP: string[][] = [
  ['tek|zz.|tek', 'tek|gelen|tek', 'otobus', 'dolmus|zzz', 'rampa|zzz', 'gelen|cift'],
  ['cift|tak|tek', 'cift|zzz|cift', 'kuyruk|gelen', 'otobus|tak', 'm..|cift|..m', 'rampa|gelen', 'gelen|zzz|gelen'],
  ['cift|tak|cift', 'uclu|makas', 'karma|cift|gelen', 'kuyruk|eee|cift', 'otobus|zDz|cift', 'rampa|cift|zzz', 'makas|cift|makas'],
  ['uclu|tak|uclu', 'karma|makas|cift', 'cift|zzz|tak|cift', 'otobus|karma|gelen', 'kuyruk|uclu', 'rampa|uclu', 'makas|tak|makas'],
  ['karma|cift|makas', 'uclu|zzz|tak|cift', 'makas|tak|uclu', 'kuyruk|karma|tak', 'rampa|karma|makas', 'cift|makas|uclu|tak'],
];
/** Her şeridin bedeli: 0 boş, 1 zıplayıp ya da eğilip geçilir, 9 kapalı */
export const bedel = (sira: string): number[] => [...sira].map((c) => (c === '.' || c === 'R' ? 0 : 'zekW'.includes(c) ? 1 : 9));
/** Üç harfli düz sıra mı, araç takımının adı mı */
export const duzSira = (r: string): boolean => /^[.zeDyckmHWAGR]{3}$/.test(r);
/** Kalıbın içinden geçen en rahat yol; yoksa null. bas: koşanın geldiği şerit (0–2) */
export function gecit(siralar: string[], bas: number, R: () => number = () => 0): number[] | null {
  let yol: { l: number; m: number; k: number[] }[] = [0, 1, 2].map((l) => ({ l, m: Math.abs(l - bas) * 0.3, k: [] }));
  siralar.forEach((r, i) => {
    const b = bedel(r);
    yol = [0, 1, 2].flatMap((l) => {
      const n = yol.filter((y) => !i || Math.abs(y.l - l) < 2).map((y) => ({ l, m: y.m + b[l] + (i ? Math.abs(y.l - l) * 0.3 : 0) + R() * 0.5, k: [...y.k, l] }));
      return b[l] > 8 || !n.length ? [] : [n.reduce((a, q) => (q.m < a.m ? q : a))];
    });
  });
  return yol.length ? yol.reduce((a, q) => (q.m < a.m ? q : a)).k : null;
}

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
  /** Çarpınca yarıya iner, bir saniyede toparlanır */
  private slow = 1;
  /** Temiz koştukça dolar (0–1), hız katar */
  tempo = 0;
  speed = AYAR.hizBas;
  inv = 0;
  /** Sendeledikten sonra toparlanmaya kalan süre; dolmadan çarpan yakalanır */
  sendeT = 0;
  /** Bu sendelemenin bütün süresi */
  sendeTam = 1;
  /** Son çarpılan şey: kovalayan onun sahibidir */
  sonKind: Kind = 'tezgah';
  sayi: Record<Mal, number> = { peynir: 0, iskembe: 0, portakal: 0, gul: 0, altin: 0, misir: 0, atki: 0, top: 0, dondurma: 0, gelincik: 0, balik: 0, incir: 0 };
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
  /** Sürmekte olan kalıbın kalan sıraları ve her sırada geçilecek şerit (-1–1; araç takımlarında belli değildir) */
  private kalan: { r: string; l: number | null }[] = [];
  private kalanBul = false;
  /** Dizilişin varsaydığı şerit: toplananlar koşanı buradan götürür */
  private yol = 0;

  /** Koşunun başladığı yer */
  readonly bas0: number;

  private hal: Hal;
  /** ilkSokak yalnız denemelerde kullanılır */
  constructor(seed: number, ilkSokak = 0, hal: Hal = {}) {
    this.hal = hal;
    this.bas0 = SOKAKLAR.slice(0, ilkSokak).reduce((t, q) => t + q.uzunluk, 0) + (SOKAKLAR[ilkSokak].heykel.length ? 14 : BAS);
    this.s = this.bas0;
    this.uret = this.bas0 + 32;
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
    return Math.min(AYAR.hizMax, AYAR.hizBas + this.metre * AYAR.hizArtis);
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
      this.events.push({ t: 'kay' });
    }
  }

  /** Yakalanan koşan kaldığı yerden sürer: önü açılır, hız yavaştan toplanır, ilk anlarda çarpan yakalanmaz */
  devamEt(): void {
    if (!this.over) return;
    this.over = false;
    this.sendeT = this.slideT = this.y = this.vy = this.tempo = 0;
    this.grounded = true;
    this.ustte = null;
    this.slow = 0.6;
    this.inv = 2.5;
    const son = this.s + this.base * 2.2;
    // Caddeye sabit duranlar (heykel, pano, havuz) kalır, onların yanından geçilir
    const kalkan = new Set(this.obs.filter((o) => o.s - o.halfL < son && !SABIT.includes(o.kind)));
    this.obs = this.obs.filter((o) => !kalkan.has(o));
    this.guller = this.guller.filter((c) => !c.ust || !kalkan.has(c.ust));
  }

  // -------------------------------------------------------------- Adım

  step(dt: number): void {
    if (this.over) return;
    this.time += dt;
    this.inv = Math.max(0, this.inv - dt);
    this.slideT = Math.max(0, this.slideT - dt);
    this.sepetT = Math.max(0, this.sepetT - dt);
    this.davulT = Math.max(0, this.davulT - dt);
    this.slow = Math.min(1, this.slow + dt * 0.6);
    this.tempo = Math.min(1, this.tempo + dt / 14);
    if ((this.seriT -= dt) <= 0) this.seri = 0;
    if (this.sendeT > 0 && (this.sendeT -= dt) <= 0) this.events.push({ t: 'atlatti' });
    this.speed = this.base * (0.88 + 0.32 * this.tempo) * this.slow * (this.davulT > 0 ? 1.15 : 1) * (this.ucusT > 0 ? 1.2 : 1);
    const once = sokakta(this.s);
    this.s += this.speed * dt;
    const simdi = sokakta(this.s);
    if (simdi.bas !== once.bas) {
      const { odul } = once.sokak;
      if (odul) {
        this.events.push({ t: 'son', sokak: once.sokak, tur: this.tur });
        this.sayi[odul.mal] += odul.n;
      }
      if (once.sokak.heykel.length) this.heykel++;
      if (simdi.i === 0) this.tur++;
      this.events.push({ t: 'sokak', sokak: simdi.sokak });
    }

    this.x += clamp(this.lane * LANE_W - this.x, -17 * dt, 17 * dt);
    this.moveObs(dt);
    if (this.ucusT > 0) this.uc(dt);
    else {
      if (!this.grounded) {
        this.vy = this.iniyor ? Math.max(-8, this.vy - 15 * dt) : this.vy + GRAVITY * dt;
        this.y += this.vy * dt;
      }
      this.bas(this.zemin());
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

  private uc(dt: number): void {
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
    this.obs = this.obs.filter((o) => o.s - this.s < 55 || o.s < kon - 6 || o.s > kon + v * 1.7);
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
      this.mal = GEZI_KUR[yer]?.mal ?? (yer === 'gulistan' ? 'gul' : 'altin');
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
    for (const o of this.obs) {
      if (!UST[o.kind] || Math.abs(this.x - o.x) > o.halfW + 0.1 || Math.abs(this.s - o.s) > o.halfL + HALF_L) continue;
      const h = ustte(o, this.s);
      if (h > r.y && this.y >= h - BASAMAK) [r.y, r.o] = [h, o];
    }
    return r;
  }
  /** Yere ya da aracın üstüne basar; altı boşalınca düşer */
  private bas({ y, o }: { y: number; o: Ob | null }): void {
    if (this.grounded && this.y - y > BASAMAK) {
      this.grounded = false;
      this.vy = 0;
    } else if (this.grounded || (this.y <= y && this.vy <= 0)) {
      this.y = y;
      this.vy = 0;
      this.grounded = true;
      if (o && o !== this.ustte) this.events.push({ t: 'cikti', kind: o.kind });
      this.ustte = o;
      return;
    } else if (this.y < y) this.y = y;
    this.ustte = null;
  }

  private touches(o: Ob): boolean {
    return Math.abs(this.x - o.x) < HALF_W + o.halfW && Math.abs(this.s - o.s) < HALF_L + o.halfL;
  }

  private moveObs(dt: number): void {
    for (const o of this.obs) {
      if (o.hit) continue;
      if (o.varis !== undefined) {
        // Yola çıkan: koşan daha uzaktayken yerine varır ve durur
        const kalan = Math.abs(o.varis - o.x);
        const hiz = Math.abs(o.vx);
        if (hiz < 0.01 || (o.s - this.s) / Math.max(6, this.speed) > AYAR.yerles + kalan / hiz) continue;
        o.x += clamp(o.varis - o.x, -hiz * dt, hiz * dt);
        if (Math.abs(o.varis - o.x) < 0.01) o.vx = Math.sign(o.vx) * 1e-6;
        continue;
      }
      if (!o.oran) continue;
      o.vs = this.speed * o.oran;
      if (o.ters && !o.kornali && o.s - o.halfL - this.s < this.speed * 1.5 && Math.abs(o.x - this.x) < LANE_W * 0.6) {
        o.kornali = true;
        this.events.push({ t: 'korna' });
      }
      // Araç, koşan yaklaşınca kalkar; önü doluysa durur
      if (this.s < o.kalk! || (o.oran > 0 && this.obs.some((k) => k !== o && k.vs < o.vs && Math.abs(k.x - o.x) < k.halfW + o.halfW && k.s > o.s && k.s - k.halfL < o.s + o.halfL + 2))) continue;
      o.s += o.vs * dt;
    }
    for (const c of this.guller) if (c.ust) c.s = c.ust.s + c.ds!;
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
      if (o.hit || this.ucuyor || !this.touches(o) || this.y >= (UST[o.kind] ? ustte(o, this.s) - BASAMAK : o.top - 0.12) || this.y + this.height <= o.bottom) continue;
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
        this.slow = 0.45;
        this.tempo = 0;
        this.sonKind = o.kind;
        this.events.push({ t: 'carp', kind: o.kind });
        if (this.sendeT > 0) {
          this.over = true;
          this.events.push({ t: 'bitti', kind: o.kind });
          return;
        }
        this.sendeT = this.sendeTam = AYAR.toparla(this.metre) * (this.hal.toparla ?? 1);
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
      // Sepet, öndeki gülleri kendine çeker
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
      // On gül bir demet eder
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

  private ob(kind: Kind, s: number, x: number): Ob {
    const D: Record<Kind, [number, number, number, number]> = {
      // yarı en, yarı boy, alt, üst
      tabure: [0.8, 0.4, 0, 0.6],
      cuval: [0.9, 0.5, 0, 0.75],
      karpuz: [0.8, 0.45, 0, 0.6],
      branda: [1.05, 0.25, 1.15, 2.4],
      cam: [1.3, 0.12, 1.0, 2.1],
      hali: [1.3, 0.2, 1.05, 1.8],
      tezgah: [0.85, 1.1, 0, 2.3],
      araba: [0.8, 1.0, 0, 1.9],
      baloncu: [0.4, 0.3, 0, 3.4],
      halay: [1.35, 0.35, 0, 1.75],
      yaya: [0.3, 0.25, 0, 1.75],
      simitci: [0.38, 0.38, 0, 2.05],
      motor: [0.4, 0.95, 0, 1.6],
      cocuk: [0.85, 0.3, 0, 1.25],
      bidon: [0.6, 0.4, 0, 0.65],
      kedi: [0.35, 0.25, 0, 0.5],
      sucuk: [1.05, 0.25, 1.2, 2.4],
      merdiven: [1.3, 0.25, 1.05, 1.8],
      hamal: [0.5, 0.45, 0, 2.1],
      cekcek: [0.6, 0.45, 0, 1.75],
      ortu: [1.05, 0.25, 1.15, 2.5],
      pano: [0.72, 0.25, 0, 2.6],
      havuz: [0.76, 2.34, 0, 0.63],
      heykel: [0.95, 0.8, 0, 5],
      oto: [0.88, 2.15, 0, 1.47],
      dolmus: [0.98, 3.3, 0, 2.74],
      otobus: [1.02, 8.7, 0, 3.02],
      alcakpano: [0.98, 0.2, 0, 0.84],
      askipano: [1.03, 0.15, 1.18, 2.5],
      takpano: [3.25, 0.15, 1.18, 2.7],
      kurye: [0.42, 0.95, 0, 1.65],
      yolcu: [0.3, 0.3, 0, 1.75],
      piknik: [0.95, 0.7, 0, 0.5],
      flama: [1.02, 0.15, 1.16, 2.4],
      misirci: [0.85, 1.0, 0, 2.2],
      pamukcu: [0.42, 0.35, 0, 2.6],
      bisikletli: [0.4, 0.9, 0, 1.7],
      mangal: [0.7, 0.4, 0, 0.78],
      koyun: [0.75, 0.42, 0, 0.9],
      balikci: [0.9, 1.0, 0, 2.3],
      kayik: [0.8, 2.0, 0, 1.3],
      comlek: [0.9, 0.42, 0, 0.72],
      kilim: [1.05, 0.2, 1.15, 2.4],
      hediyelik: [0.9, 0.9, 0, 2.3],
      keci: [0.7, 0.4, 0, 0.92],
      atkiip: [1.05, 0.2, 1.15, 2.4],
      kofteci: [0.88, 1.0, 0, 2.3],
      atkici: [0.8, 0.6, 0, 2.2],
      engelcik: [0.95, 0.3, 0, 0.72],
      huni: [0.9, 0.25, 0, 0.6],
      filet: [1.05, 0.15, 1.15, 2.4],
      baraj: [0.92, 0.3, 0, 1.85],
      topkafes: [0.85, 0.6, 0, 1.5],
      futbolcu: [0.32, 0.28, 0, 1.8],
      calim: [0.6, 0.35, 0, 1.8],
      toplar: [0.72, 0.4, 0, 0.55],
      calicit: [0.95, 0.32, 0, 0.74],
      gulkemer: [1.05, 0.2, 1.15, 2.4],
      cimbicme: [0.68, 0.95, 0, 1.5],
      caymasa: [0.92, 0.75, 0, 2.3],
      plasbar: [1.0, 0.27, 0, 0.8],
      koni: [0.95, 0.23, 0, 0.8],
      meyve: [0.94, 0.24, 0, 0.72],
      boybar: [1.05, 0.12, 1.2, 2.5],
      boru: [1.06, 0.3, 1.2, 2.4],
      konteyner: [0.92, 0.65, 0, 2.15],
      moloz: [0.96, 1.0, 0, 2.2],
      triportor: [0.68, 1.55, 0, 2.05],
      kamyonet: [0.95, 2.4, 0, 1.86],
      traktor: [0.98, 3.72, 0, 2.05],
      kamyon: [1.03, 4.5, 0, 2.97],
      rampa: [1.0, 4.3, 0, 2.2],
    };
    const [halfW, halfL, bottom, top] = D[kind];
    const o: Ob = { id: this.nid++, kind, s, x, halfW, halfL, bottom, top, vs: 0, vx: 0, hit: false, passed: false };
    this.obs.push(o);
    return o;
  }

  /** Uzun araçlar s'den başlar, ileri uzanır; yarı boyunu verir (kısa engeller s'ye ortalanır, 0 verir) */
  private arac(kind: Kind, s: number, lane: number): number {
    const o = this.ob(kind, s, lane * LANE_W);
    if (!ARAC.includes(kind)) return 0;
    o.s += o.halfL;
    return o.halfL;
  }

  private gulKoy(s: number, x: number, y: number): void {
    this.guller.push({ id: this.nid++, s, x, y, got: false, mal: this.mal });
  }
  private dizi(lane: number, s0: number, n: number, y: (i: number) => number, gap = 1.7): void {
    for (let i = 0; i < n; i++) this.gulKoy(s0 + i * gap, lane * LANE_W, y(i));
  }

  /** Aracın üstüne dizilen altın; giris: aracın gerisinden başlayıp yol gösterir */
  private ustAltin(o: Ob, giris = false): void {
    const koy = (ds: number, y: number) => {
      this.gulKoy(o.s + ds, o.x, y);
      Object.assign(this.guller[this.guller.length - 1], { ust: o, ds });
    };
    if (o.kind === 'rampa') for (const d of [6.4, 4.7, 3, 1.3]) koy(-o.halfL - d, 0.9);
    else if (giris) for (const [d, y] of [[6.6, 0.9], [4.9, 0.9], [3.2, 1.5], [1.6, 2.1]]) koy(-o.halfL - d, y);
    const L = o.halfL - (o.kind === 'oto' || o.kind === 'rampa' ? 0.7 : 1.2);
    const n = Math.max(3, Math.min(9, Math.floor((2 * L) / 1.7) + 1));
    for (let i = 0; i < n; i++) {
      const ds = -L + (i * 2 * L) / (n - 1);
      koy(ds, ustY(o.kind, ds) + 0.9);
    }
  }

  /**
   * Bulvarların düzenleri. Sağ şerit yan yoldur: dolmuş ve belediye otobüsü oradan gider; otomobiller ana yolun iki şeridinden akar.
   * Araçlar bir takım hâlinde aynı hızla gider, koşan yetişince s'de buluşurlar. Takımın boyunu verir.
   */
  private bulvarDuzen(p: string, s: number, v: number, zor: number, free: number[]): number {
    const R = this.rnd;
    /** Aracın hızı, koşanınkinin kaçta kaçı; uzun kuyruklar hızlı gider ki üstünde koşmak uzun sürsün */
    const uzun = p === 'otobus' || p === 'kuyruk' || p === 'rampa';
    const oran = uzun ? 0.38 + R() * 0.06 : p !== 'dolmus' && R() < 0.82 ? 0.2 + R() * 0.1 : 0;
    const kalkis = uzun ? 42 : KALKIS;
    const tasit = (kind: Kind, l: number, ds = 0): Ob => {
      const o = this.ob(kind, s, l * LANE_W);
      o.s = s + ds + o.halfL - kalkis * oran;
      if (oran) [o.vs, o.kalk, o.oran] = [v * oran, s - kalkis, oran];
      return o;
    };
    const boy = (m: number) => m / (1 - oran);
    const serit = (l: number, ds = 0) => tasit(l < 1 ? (R() < 0.66 ? 'oto' : R() < 0.6 ? 'kamyonet' : 'kamyon') : R() < 0.25 ? 'otobus' : R() < 0.3 ? 'kamyon' : 'dolmus', l, ds);
    const lanes = [-1, 0, 1];
    const sec = <T>(a: T[]): T => a[Math.floor(R() * a.length)];
    if (p === 'tek') {
      const l = sec(lanes);
      const o = serit(l);
      free.push(...lanes.filter((q) => q !== l));
      if (cikilir(o) && R() < 0.6) this.ustAltin(o, true);
      return boy(2 * o.halfL);
    }
    if (p === 'cift') {
      const f = sec(lanes.filter((q) => Math.abs(q - this.yol) < 2));
      const l = lanes.filter((q) => q !== f).map((q) => serit(q));
      free.push(f);
      if (cikilir(l[0]) && R() < 0.5) this.ustAltin(l[0], true);
      return boy(2 * Math.max(...l.map((o) => o.halfL)));
    }
    if (p === 'gelen' || p === 'makas') {
      // Karşıdan, şeridini şaşırmış araçlar; makasta kalan şeritte de zıplanır ya da eğilinir
      const f = sec(lanes.filter((q) => Math.abs(q - this.yol) < 2));
      const iki = p === 'makas' || R() < 0.35 + zor * 0.4;
      const l = lanes.filter((q) => q !== f).sort(() => R() - 0.5).slice(0, iki ? 2 : 1);
      const L = Math.max(...l.map((q) => this.karsidan(q < 1 && R() < 0.75 ? 'oto' : R() < 0.5 ? 'dolmus' : 'kamyonet', s, q, 50).halfL));
      if (p === 'makas') this.ob(R() < 0.5 ? sec<Kind>(['plasbar', 'koni', 'alcakpano']) : sec<Kind>(['boybar', 'askipano']), s + 1, f * LANE_W);
      free.push(...lanes.filter((q) => !l.includes(q)));
      return 2 * L + 7;
    }
    if (p === 'rampa') {
      // Kasası yere inmiş çekiciye koşarak çıkılır, oradan öndeki aracın üstüne atlanır; altın yolu gösterir
      const l = sec(lanes.filter((q) => Math.abs(q - this.yol) < 2));
      const o = tasit('rampa', l);
      this.ustAltin(o);
      const on = tasit(l === 1 && R() < 0.5 ? 'otobus' : R() < 0.5 ? 'dolmus' : 'kamyon', l, 14);
      for (const [d, y] of [[5.6, 3.6], [4.4, 4.2], [3, 4.4], [1.5, 4.2]]) {
        this.gulKoy(on.s - on.halfL - d, on.x, y);
        Object.assign(this.guller[this.guller.length - 1], { ust: on, ds: -on.halfL - d });
      }
      this.ustAltin(on);
      // Yan şeritlerden biri kapalıdır, öbüründen geçilir
      const y = l === 0 ? (R() < 0.5 ? -1 : 1) : 0;
      const yan = serit(y, 1 + R() * 3);
      const bos = lanes.find((q) => q !== l && q !== y)!;
      if (R() < zor * 0.6) this.ob(sec<Kind>(['plasbar', 'koni']), s + 7 + R() * 4, bos * LANE_W);
      free.push(l, bos);
      return boy(Math.max(14 + 2 * on.halfL, 4 + 2 * yan.halfL));
    }
    if (p === 'uclu') {
      // Üç şerit de dolu: arabanın üstünden geçilir. Altın hangisinden çıkılacağını gösterir
      const l = [tasit('oto', -1), tasit('oto', 0, R() * 0.8), tasit('dolmus', 1, 1)];
      this.ustAltin(l[R() < 0.5 ? 0 : 1], true);
      free.push(-1, 0);
      return boy(7.6);
    }
    if (uzun) {
      // Yan yolda körüklü otobüs ya da dolmuş kuyruğu; yanında akan arabaların üstünden yukarı çıkılır
      const n = v > 21 ? 3 : 2;
      for (let i = 0; i < n; i++) {
        const o = tasit('oto', 0, i * 4.9);
        if (!i) this.ustAltin(o, true);
      }
      let L = 0;
      if (p === 'otobus') {
        const o = tasit('otobus', 1, 2);
        this.ustAltin(o);
        L = 2 + 2 * o.halfL;
        if (v > 20) {
          this.ustAltin(tasit('dolmus', 1, L + 0.5));
          L += 7.1;
        }
      } else
        for (let i = 0; i < (v > 18 ? 3 : 2) + Math.round(R() * zor); i++) {
          const o = tasit('dolmus', 1, 2 + i * 7.1);
          this.ustAltin(o);
          L = 2 + i * 7.1 + 6.6;
        }
      if (R() < 0.25 + zor * 0.35) this.ob(R() < 0.6 ? 'alcakpano' : 'askipano', s + 6 + R() * 6, -LANE_W);
      else this.dizi(-1, s, 6, () => 0.9);
      free.push(-1, 1);
      return boy(L);
    }
    if (p === 'dolmus') {
      // Durakta bekleyen dolmuşa bir yolcu koşar
      this.cikan('yolcu', s, 0, -1, 2.4);
      const o = tasit('dolmus', 1, 5);
      free.push(-1);
      this.dizi(-1, s - 2, 8, () => 0.9);
      return 5 + 2 * o.halfL;
    }
    // karma: araç, alçak pano ve askılı pano yan yana
    const [a, b] = [...[-1, 0, 1]].sort(() => R() - 0.5);
    const o = serit(a);
    this.ob(sec<Kind>(['alcakpano', 'plasbar']), s, b * LANE_W);
    this.ob(sec<Kind>(['askipano', 'boybar']), s, -(a + b) * LANE_W);
    return boy(2 * o.halfL);
  }

  /** Caddenin ortasındaki pano, havuz, pano takımı. Yanlarından geçilir; iki pano arasına girip havuzun üstünden atlayan gülleri toplar */
  private ortaTakim(h: number, s: number): void {
    const R = this.rnd;
    const D = h - this.bas0;
    const zor = Math.min(1, D / 2000);
    this.sonOrta = h;
    this.kalan = [];
    this.mal = 'gul';
    const [havuz, son] = [h + ORTA.havuz, h + ORTA.boy];
    this.ob('pano', h, 0);
    this.ob('havuz', havuz, 0);
    this.ob('pano', son, 0);
    // y yanı kapanabilir, öbür yan hep geçilir: en çok üstünden atlanan bir engel olur
    const y = this.yol ? -this.yol : R() < 0.5 ? -1 : 1;
    this.yol = -y;
    if (R() < 0.45 + zor * 0.4) this.ob((['tezgah', 'araba', 'baloncu', 'triportor', 'konteyner'] as Kind[])[Math.floor(R() * 5)], R() < 0.5 ? h : son, y * LANE_W);
    const alcak = R() < 0.3 + zor * 0.45;
    if (alcak) this.ob((['tabure', 'meyve', 'plasbar'] as Kind[])[Math.floor(R() * 3)], son, -y * LANE_W);
    // Takıma gelirken geçilecek yanı gösteren güller
    this.dizi(-y, s + 2, Math.min(7, Math.floor((h - s) / 1.7)), () => 0.9);
    this.dizi(0, havuz - 3.4, 5, (i) => 0.9 + 1.5 * Math.sin((Math.PI * i) / 4));
    this.dizi(-y, h + 3, alcak ? 5 : 7, () => 0.9);
    if (alcak) this.dizi(-y, son - 3.4, 5, (i) => 0.9 + 1.5 * Math.sin((Math.PI * i) / 4));
    if (h > this.gucS) {
      const g = (['sepet', 'davul', 'ucus'] as Guc[]).filter((q) => q !== this.sonGuc && (q !== 'ucus' || acik(son)));
      this.sonGuc = g[Math.floor(R() * g.length)];
      this.guller.push({ id: this.nid++, s: son + 5, x: -y * LANE_W, y: 1.05, got: false, mal: this.mal, guc: this.sonGuc });
      this.gucS = son + AYAR.gucAra * (this.hal.gucAra ?? 1) * (0.8 + R() * 0.4);
    }
    this.uret = son + 18;
  }

  /** Bir sıra engel ve ardından güller. Her sırada geçilebilir en az bir yol vardır. */
  private sira(): void {
    const R = this.rnd;
    const sec = <T>(a: T[]): T => a[Math.floor(R() * a.length)];
    const lanes = [-1, 0, 1];
    let s = this.uret;
    // Heykelin sağından ya da solundan geçilir, çevresi boş meydandır; girişteki uzaktan görünsün diye önü de açıktır
    const n0 = Math.floor(s / DONGU);
    const hs = [n0 - 1, n0, n0 + 1].flatMap((n) => HEYKELLER.map((h) => n * DONGU + h)).find((h) => h > s - 34)!;
    const giris = sokakta(hs).q < 100;
    this.mal = 'gul';
    if (s > hs - (giris ? 72 : 34)) {
      this.ob('heykel', hs, 0);
      if (giris) this.dizi(0, Math.max(s, hs - 36), 9, () => 0.9);
      for (const l of [-1, 1]) this.dizi(l, hs - 8, 10, () => 0.9);
      this.uret = hs + 34;
      return;
    }
    const orta = [n0, n0 + 1].flatMap((n) => ORTALAR.map((h) => n * DONGU + h)).find((h) => h > this.sonOrta && h > s - 1)!;
    if (orta - s < 17) return this.ortaTakim(orta, s);
    const yer = sokakta(s).sokak.id;
    const elma = yer === 'elma';
    const ozal = yer === 'ozal';
    const cevre = yer === 'batiraman' && sokakta(s).q < CATAL - 20;
    const bul = ozal || yer === 'ata' || cevre;
    const dar = elma || yer === 'carsi';
    const stat = yer === 'stadyum' ? sokakta(s).q : -1;
    const g = GEZI_KUR[stat >= 0 && (stat < STAT.on || stat > STAT.ic1) ? 'batiraman' : yer];
    if (g) this.mal = g.mal;
    else if (yer !== 'gulistan') this.mal = elma ? sec<Mal>(['peynir', 'iskembe']) : bul ? 'altin' : 'portakal';
    if (ozal && sokakta(s).q > 545) {
      // Parkın önü açıktır: ışıklı kalbe bakarak geçilir
      for (const l of lanes) this.dizi(l, s, 9, () => 0.9);
      this.uret = Math.max(s + 24, s - sokakta(s).q + 606);
      return;
    }
    if (ozal && sokakta(s).q < 52) {
      // Dörtyol: fıskiyelerin yanından altın toplayarak geçilir
      for (const l of lanes) this.dizi(l, s + 3 + 5 * Math.abs(l), 9, () => 0.9);
      this.uret = Math.max(s + 24, s - sokakta(s).q + 66);
      return;
    }
    for (const [a, b] of [[STAT.on - 16, STAT.ic0 + 12], [STAT.ic1 - 16, STAT.son + 8]])
      if (stat > a && stat < b) {
        // Tünelde ve ağızlarında engel yoktur
        for (const l of lanes) this.dizi(l, s + 2 * Math.abs(l), Math.max(3, Math.floor((b - stat) / 1.7) - 4), () => 0.9);
        this.uret = s - stat + b;
        return;
      }
    // Pistte atletizm engelleri, çim sahada antrenman malzemesi
    const low = (): Kind => sec<Kind>(stat >= STAT.ic0 && stat < PIST ? ['engelcik'] : g ? g.alcak : bul ? ['alcakpano', 'plasbar', 'koni'] : yer === 'gulistan' ? ['tabure', 'meyve', 'plasbar', 'koni'] : ['tabure', 'meyve', 'cuval']);
    const asili = sec<Kind>(g ? g.asili : elma ? ['sucuk'] : yer === 'carsi' ? ['ortu'] : bul ? ['askipano', 'boybar'] : ['branda', 'boybar']);
    const block = (): Kind => sec<Kind>(g ? g.engel : elma ? ['araba', 'hamal', 'cekcek'] : yer === 'carsi' ? ['tezgah', 'tezgah', 'araba', 'hamal', 'hamal'] : ['tezgah', 'araba', 'baloncu', 'konteyner', 'moloz']);
    const D = s - this.bas0;
    const zor = Math.min(1, D / 2000);
    const v = Math.min(AYAR.hizMax, AYAR.hizBas + D * AYAR.hizArtis);
    if (this.kalanBul !== bul) this.kalan = [];
    this.kalanBul = bul;
    if (!this.kalan.length) this.kalipSec(yer, bul, D);
    const { r, l: gecilen } = this.kalan.shift()!;
    if (gecilen !== null) this.yol = gecilen;

    let len = 0;
    if (r === 'tak') this.ob('takpano', s, 0); // yolu baştan başa geçen reklam: hangi şeritte olursan ol altından kayılır
    else if (!duzSira(r)) {
      const free: number[] = [];
      len = this.bulvarDuzen(r, s, v, zor, free);
      if (free.length && !free.includes(this.yol)) this.yol = free.reduce((a, q) => (Math.abs(q - this.yol) < Math.abs(a - this.yol) ? q : a));
    } else {
      // Bir sırada aynı işi yapan engeller aynı türdendir: bir bakışta anlaşılsın
      const [alcak, engel] = [low(), block()];
      const yuvarlanan: Kind | undefined = { elma: 'bidon', carsi: 'karpuz', gulistan: 'karpuz', stadyum: 'toplar', hasankeyf: 'karpuz' }[yer as string] as Kind;
      const gelen: Kind | undefined = { carsi: 'motor', gulistan: 'motor', ata: 'kurye', ozal: 'motor', batiraman: 'motor', istiklal: 'bisikletli', site: 'bisikletli' }[yer as string] as Kind;
      const icerde = stat >= STAT.ic0 && stat < STAT.ic1;
      const q0 = sokakta(s).q;
      const tasitlar = araclar(yer, q0);
      const halay = ['gulistan', 'istiklal', 'kira'].includes(yer);
      [...r].forEach((c, i) => {
        const l = i - 1;
        const x = l * LANE_W;
        if (c === 'z') this.ob(alcak, s, x);
        else if (c === 'e') this.ob(asili, s, x);
        else if (c === 'R' && rampali(yer, q0)) {
          const o = this.ob('rampa', s, x);
          o.s += o.halfL;
          this.ustAltin(o);
          len = Math.max(len, 2 * o.halfL);
        } else if (c === 'R') this.dizi(l, s - 2, 4, () => 0.9);
        else if (c === 'A' && tasitlar.length) {
          const k = sec(tasitlar);
          const o = this.ob(k, s, x);
          o.s += o.halfL;
          len = Math.max(len, 2 * o.halfL);
          if (cikilir(o) && R() < 0.4) this.ustAltin(o, true);
        } else if (c === 'G' && tasitlar.length) {
          const k = sec(tasitlar.filter((q) => q !== 'traktor' && q !== 'kamyon'));
          len = Math.max(len, 2 * this.karsidan(k, s, l, k === 'triportor' ? 40 : 60).halfL);
        } else if (c === 'D' || c === 'A' || c === 'G' || (c === 'H' && !halay)) len = Math.max(len, 2 * this.arac(engel, s, l));
        else if (c === 'H') {
          if (r[i - 1] !== 'H') this.ob('halay', s, x + LANE_W / 2);
        } else if (c === 'y') {
          const k: Kind = icerde ? 'futbolcu' : R() < 0.45 ? (dar ? 'hamal' : 'simitci') : 'yaya';
          this.bulus(k, s, x, dar && R() < 0.5 ? -0.09 : icerde ? 0.14 : 0.08);
        } else if (c === 'c') {
          if (elma) this.cikan('kedi', s, l, l ? -l : R() < 0.5 ? -1 : 1, 2.6);
          else if (g?.hayvan && R() < 0.7) this.cikan(g.hayvan, s, l, l || (R() < 0.5 ? -1 : 1), 1.15);
          else this.cikan(yer === 'stadyum' ? 'calim' : 'cocuk', s, l, l ? -l : R() < 0.5 ? -1 : 1, 2.3);
        } else if (c === 'k' || c === 'm') {
          const k = c === 'k' ? yuvarlanan : gelen ?? yuvarlanan;
          if (k) this.bulus(k, s, x, k === yuvarlanan ? -0.3 : -0.42);
          else this.ob(alcak, s, x);
        } else if (c === 'W') {
          const k: Kind | '' = elma ? 'merdiven' : yer === 'carsi' ? 'hali' : yer === 'gulistan' ? (R() < 0.5 ? 'hali' : 'cam') : '';
          if (!k) this.ob(asili, s, x);
          else if (r[i - 1] !== 'W') {
            const o = this.ob(k, s, l === 0 ? (R() < 0.5 ? -2 : 2) : 0);
            o.varis = r[i + 1] === 'W' ? x + LANE_W / 2 : 0;
            o.vx = 1.6 * (Math.sign(o.varis - o.x) || 1);
          }
        }
      });
      // Engelin üstünden ya da altından geçiş yolu
      const c = r[this.yol + 1];
      if (c === 'z') this.dizi(this.yol, s - 3.4, 5, (i) => 0.9 + 1.5 * Math.sin((Math.PI * i) / 4));
      else if (c === 'e') this.dizi(this.yol, s - 2.6, 4, () => 0.5);
    }
    if (r === 'tak') this.dizi(this.yol, s - 2.6, 4, () => 0.5);

    // Aralar süreyle ölçülür: en hızlı koşan da her sırada düşünmeye vakit bulur. Kalıp bitince nefes payı vardır
    const nefes = !this.kalan.length;
    const gap = v * 1.2 * AYAR.vurus(D) * (nefes ? (bul ? 1.15 : 1.4) : 1);
    this.uret = s + len + gap;
    if (orta > s) this.uret = Math.min(this.uret, orta - 1);
    this.arayaDiz(s + len, this.uret, nefes);
  }

  /** Sırayı koşanla tam s'de buluşacak şekilde yola koyar; oran: hızının koşanınkine oranı (+ ileri) */
  private bulus(kind: Kind, s: number, x: number, oran: number): void {
    const o = this.ob(kind, s, x);
    [o.oran, o.vs] = [oran, oran * 12];
    // Aradaki 46 m kapanırken koşan 46 / (1 - oran) yol alır
    const yol = 46 / (1 - oran);
    o.s = s - yol * oran;
    o.kalk = s - yol;
  }

  /** Karşıdan gelen araç: önü tam s'deyken koşanla buluşur. Koşan `once` metre kala yola çıkar */
  private karsidan(kind: Kind, s: number, l: number, once: number): Ob {
    const oran = kind === 'triportor' ? -0.26 : -0.35;
    const o = this.ob(kind, s, l * LANE_W);
    const yol = once / (1 - oran);
    [o.oran, o.vs, o.ters] = [oran, oran * 12, true];
    o.s = s + o.halfL - yol * oran;
    o.kalk = s - yol;
    return o;
  }

  /** Yolun y yanından çıkıp l şeridinde duran insan ya da hayvan */
  private cikan(kind: Kind, s: number, l: number, y: number, hiz: number): void {
    const kenar = (sokakta(s).sokak.id === 'carsi' ? HALF_CARSI : HALF) - 0.5;
    const o = this.ob(kind, s, y * kenar);
    o.varis = l * LANE_W;
    o.vx = hiz * (Math.sign(o.varis - o.x) || -y);
  }

  /** Sıradaki kalıbı seçer: zorluk ilerledikçe açılır, aynısı hemen tekrarlanmaz */
  private kalipSec(yer: Sokak['id'], bul: boolean, D: number): void {
    const R = this.rnd;
    const sec = <T>(a: T[]): T => a[Math.floor(R() * a.length)];
    const seviye = Math.min(4, D / 480);
    let siralar: string[];
    if (yer === 'gulistan') siralar = [sec(seviye < 1.4 ? ['zzz', 'eee', '.c.', 'G..', '.W.', 'A.y', 'HH.', 'A.G'] : ['zzz', 'eee', 'zcz', 'GzG', 'A.G', 'zHH', 'HHz', 'AeG'])];
    else {
      // Çoğu bulunulan zorluktan, biraz da öncekilerden
      const n = R() < 0.62 ? Math.round(seviye) : Math.max(0, Math.round(seviye) - 1 - Math.floor(R() * 2));
      const l = (bul ? BULVAR_KALIP : KALIP)[n].filter(R() < 0.5 && D > 110 ? (q) => bul || /[AGR]/.test(q) : () => true);
      // İlk 110 metrede yalnız duran engeller: kaçmayı, zıplamayı, eğilmeyi öğretir
      const k = sec(l.filter((q) => q !== this.last && (bul || D > 110 || !/[cykWmAGR]/.test(q))));
      this.last = k;
      siralar = k.split('|');
    }
    const ters = R() < 0.5;
    if (ters) siralar = siralar.map((q) => (duzSira(q) ? [...q].reverse().join('') : q));
    // Araç takımlarının yolu yerinde belli olur; onların dışındakiler baştan bellidir
    const duz = siralar.every(duzSira);
    const yol = duz ? gecit(siralar, this.yol + 1, R)! : null;
    this.kalan = siralar.map((r, i) => ({ r, l: yol ? yol[i] - 1 : null }));
  }

  /** İki sıra arasındaki toplananlar: bir sonraki sırada geçilecek şeride götürür. Nefes payında güç de çıkar */
  private arayaDiz(a: number, b: number, nefes: boolean): void {
    const R = this.rnd;
    const l = this.yol;
    const h = this.kalan[0]?.l ?? l;
    a += 3.2;
    const n = Math.min(nefes ? 11 : 8, Math.floor((b - 4.5 - a) / 1.7) + 1);
    if (n < 3) return;
    if (nefes && a > this.gucS) {
      // Güç, yolun ortasına tek başına konur
      const g = (['sepet', 'davul', 'ucus'] as Guc[]).filter((q) => q !== this.sonGuc && (q !== 'ucus' || acik(a)));
      this.sonGuc = g[Math.floor(R() * g.length)];
      this.guller.push({ id: this.nid++, s: a + 3, x: l * LANE_W, y: 1.05, got: false, mal: this.mal, guc: this.sonGuc });
      this.gucS = a + AYAR.gucAra * (this.hal.gucAra ?? 1) * (0.8 + R() * 0.4);
      return;
    }
    if (R() > (nefes ? 0.9 : 0.72)) return;
    // Nefes payında dizi kendi hâlinde kıvrılabilir
    const son = nefes && R() < 0.5 ? clamp(l + (l === 0 ? (R() < 0.5 ? -1 : 1) : -l), -1, 1) : h;
    for (let i = 0; i < n; i++) {
      const k = clamp((i / (n - 1) - 0.2) * 1.7, 0, 1);
      this.gulKoy(a + i * 1.7, (l + (son - l) * k * k * (3 - 2 * k)) * LANE_W, 0.9);
    }
    if (nefes) this.yol = son;
  }
}
