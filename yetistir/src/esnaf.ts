/**
 * Dosya, kutu ve adres adlarında "reklam", "sponsor", "sayac" geçmez: reklam engelleyiciler bu adları keser, oyun hiç açılmaz.
 * Esnaf reklamlarının inmesi, seçilmesi ve sayılması. Reklamlar panelden (/panel) girilir, sunucu/liste.js oyuna verir.
 */
import { ALANLAR } from './esnaflar.js';
import type { Alan, Esnaf, Olay, SokakAlan } from './esnaflar.js';

/** Yanınca çıkan reklam bu kadar sürer (sn) */
export const REKLAM_SN = 6;
/** Bir koşuda kaç kez devam edilebilir */
export const DEVAM_HAKKI = 1;
/** Daha sokağın başında yakalanana devam sorulmaz, yeniden başlaması daha çabuktur (m) */
export const DEVAM_ENAZ = 150;

const SAKLI = 'bk2_esnaf';
const BOS: Esnaf = { id: 'bos', ad: 'Reklamın burada', kategori: '', alanlar: Object.keys(ALANLAR) as Alan[], aciklama: 'Buraya reklam vermek için WhatsApp’tan iletişime geçin', satir: '', telefon: '', adres: '', renk: 0, gorsel: '', bas: '', son: '' };
const ORNEK: Esnaf = { ...BOS, id: 'ornek', ad: 'Örnek Kebap', kategori: 'yeme', aciklama: 'Oyundan gelene ayran bizden!', satir: 'Örnek Caddesi No 1, 11.00–23.00', telefon: '0000 000 00 00', adres: 'https://example.com', renk: 1 };
/** Adresteki ?esnaf=: bir reklamın adı yazılırsa aldığı alanların hepsinde o görünür (panelin "Oyunda gör" düğmesi); ornek: uydurma reklam; yok: hiçbiri. Hiçbiri sayılmaz */
const ISTENEN = new URLSearchParams(location.search).get('esnaf');

let whatsapp = '';
let liste: Esnaf[] = [];
const al = (v: { whatsapp?: string; esnaflar?: Esnaf[] }): void => {
  whatsapp = v.whatsapp ?? '';
  liste = (v.esnaflar ?? []).map((e) => ({ e, r: Math.random() })).sort((a, b) => a.r - b.r).map((q) => q.e);
};
// Açılışta son bilinen liste görünür, yenisi arkadan gelir: oyun onu beklemez
try {
  al(JSON.parse(localStorage.getItem(SAKLI) ?? '{}'));
} catch {}
export async function esnaflariAl(): Promise<void> {
  if (ISTENEN === 'yok') return al({});
  try {
    const c = await fetch('/api/liste');
    if (!c.ok || !c.headers.get('content-type')?.includes('json')) return;
    const v = await c.json();
    al(v);
    localStorage.setItem(SAKLI, JSON.stringify(v));
  } catch {}
}

const yayinda = (alan: Alan): Esnaf[] => {
  if (ISTENEN) return ISTENEN === 'ornek' ? [ORNEK] : liste.filter((e) => e.id === ISTENEN && e.alanlar.includes(alan));
  const g = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Istanbul' });
  return liste.filter((e) => e.alanlar.includes(alan) && (!e.bas || e.bas <= g) && (!e.son || g <= e.son));
};

const kez = new Map<string, number>();
let sonKategori = '';
/** En az görünen sıradadır; aynı kategoriden iki reklam mümkünse art arda gelmez. Satılmış reklam yoksa boş yer ilanı gelir */
export const reklamSec = (yer: 'giris' | 'tam'): Esnaf => {
  const l = yayinda(yer);
  if (!l.length) return BOS;
  const say = (e: Esnaf) => kez.get(yer + e.id) ?? 0;
  const enAz = Math.min(...l.map(say));
  const e = l.filter((q) => say(q) === enAz).sort((a, b) => Number(a.kategori === sonKategori) - Number(b.kategori === sonKategori))[0];
  kez.set(yer + e.id, enAz + 1);
  sonKategori = e.kategori;
  return e;
};
/** Yoldaki bir alanın yüzlerine asılacaklar */
export const sokaktakiler = (alan: SokakAlan): Esnaf[] => {
  const n = ALANLAR[alan].adet;
  const l = yayinda(alan);
  return ISTENEN && l.length ? Array(n).fill(l[0]) : l.slice(0, n);
};
export const bosMu = (e: Esnaf): boolean => e === BOS;

/** Boş yerdeki WhatsApp bağlantısı; numara panelden girilmemişse boştur */
export const waAdres = (): string => (whatsapp ? `https://wa.me/${whatsapp}?text=${encodeURIComponent('Merhaba, Batman’da Koş oyununa reklam vermek istiyorum.')}` : '');
/** Numaranın okunur hali: 0532 000 00 00 */
export const waNumara = (): string => whatsapp.replace(/^90(\d{3})(\d{3})(\d\d)(\d\d)$/, '0$1 $2 $3 $4');

export const gorselYolu = (e: Esnaf): string => (e.gorsel ? `/api/gorsel?k=${e.gorsel}` : '');
/** Tam ekran reklamların görselleri menüdeyken iner, yanınca beklenmez */
export const resimleriIndir = (): void => {
  for (const e of yayinda('tam')) if (e.gorsel) new Image().src = gorselYolu(e);
};

/** Yalnız reklamın adı ve olay gider; oyuncuya ait hiçbir bilgi gitmez */
export const say = (...l: [Esnaf, Olay][]): void => {
  if (!ISTENEN && l.length) navigator.sendBeacon('/api/esnaf', JSON.stringify(l.map(([e, olay]) => [e.id, olay])));
};
/** Bir koşuda önünden geçilen yüzler (alan ve sırası, "duvar2"): her reklam alan başına bir kez, hepsi tek istekte sayılır. sayilan: bu koşuda daha önce sayılanlar */
export const gecilenSay = (gozler: Iterable<string>, asili: Map<string, Esnaf>, sayilan: Set<string>): void => {
  const l: [Esnaf, Olay][] = [];
  for (const g of gozler) {
    const e = asili.get(g) ?? BOS;
    const alan = g.slice(0, -1) as SokakAlan;
    const k = `${e.id}|${alan}`;
    if (!sayilan.has(k)) l.push([e, alan]);
    sayilan.add(k);
  }
  say(...l);
};
