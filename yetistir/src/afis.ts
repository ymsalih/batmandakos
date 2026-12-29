/** Tabela ve reklam yüzeyleri: hepsi oyun açılırken çizilir, işletme değişince yalnız burası değişir. Adlar uydurmadır. */
import * as THREE from 'three';
import { tuvalDoku } from './hazir.ts';

export type Tur = 'butik' | 'kot' | 'kuyumcu' | 'ayakkabi' | 'gozluk' | 'telefon' | 'cay' | 'baharat' | 'berber' | 'manav';
export type ElmaTur = 'kuruyemis' | 'bakliyat' | 'aktar' | 'kasap' | 'sarkuteri' | 'zuccaciye' | 'kepenk' | 'mumbar' | 'peynir';
type C = CanvasRenderingContext2D;
export interface Tabela { ad: string; alt?: string; bg: string; bg2?: string; fg: string; font?: string; bant?: string; }

const SERIF = "Georgia, 'Times New Roman', serif";
const SANS = "'Segoe UI', Arial, sans-serif";
const DAR = "'Arial Narrow', 'Segoe UI', sans-serif";
/** Her dükkân türünden iki ayrı işletme */
const TABELA: Record<Tur, [Tabela, Tabela]> = {
  butik: [{ ad: 'Lâl Butik', alt: 'KADIN GİYİM', bg: '#f3efe9', fg: '#a3214b', font: SERIF }, { ad: 'ŞEVVAL', alt: 'moda · abiye', bg: '#1b1a1d', fg: '#e9d3a2', font: SERIF }],
  kot: [{ ad: 'KOT DÜNYASI', alt: 'ERKEK · KADIN · ÇOCUK', bg: '#15263f', fg: '#ffffff', bant: '#d9a02e' }, { ad: 'RODİN JEANS', bg: '#b3201f', bg2: '#8c1415', fg: '#ffffff', font: DAR }],
  kuyumcu: [{ ad: 'ALTINBAŞAK KUYUMCULUK', bg: '#f5f2ea', fg: '#8c6a1e', font: SERIF }, { ad: 'Hasbahçe Kuyumcu', alt: 'altın · pırlanta · gümüş', bg: '#3b0f1c', fg: '#e7c36a', font: SERIF }],
  ayakkabi: [{ ad: 'ADIM AYAKKABI', bg: '#ffc21c', fg: '#1b1b1b', bant: '#1b1b1b' }, { ad: 'Yürüyüş', alt: 'AYAKKABI · ÇANTA', bg: '#0f5f8c', bg2: '#0a4668', fg: '#ffffff' }],
  gozluk: [{ ad: 'NET OPTİK', alt: 'GÖZLÜK · LENS', bg: '#ffffff', fg: '#0b6aa8', bant: '#0b6aa8' }, { ad: 'Dicle Optik', bg: '#e9eef0', fg: '#17343f', font: SERIF }],
  telefon: [{ ad: 'CEP DÜNYASI', alt: 'KILIF · TAMİR · AKSESUAR', bg: '#5a1f86', bg2: '#8d2f9e', fg: '#ffffff' }, { ad: 'MOBİL NOKTA', bg: '#0e7c66', bg2: '#0a5c4d', fg: '#ffffff', bant: '#ffd23f' }],
  cay: [{ ad: 'Çarşı Çay Evi', alt: 'KAÇAK ÇAY · TAVLA', bg: '#f7f3e8', fg: '#1e1e1e', bant: '#f0b41c' }, { ad: 'DEMLİK ÇAY OCAĞI', bg: '#7a1f16', bg2: '#5e130d', fg: '#ffe7b0', font: SERIF }],
  baharat: [{ ad: 'YÖREM BAHARAT', alt: 'BAKLİYAT · KURUYEMİŞ · İSOT', bg: '#2d5a2b', bg2: '#1f4420', fg: '#fff2c9' }, { ad: 'İpekyolu Baharatçısı', bg: '#d9781e', bg2: '#b85c10', fg: '#ffffff', font: SERIF }],
  berber: [{ ad: 'MAKAS ERKEK KUAFÖRÜ', bg: '#121417', fg: '#ffffff', bant: '#b8232c' }, { ad: 'Usta Berber', alt: 'saç · sakal · bakım', bg: '#e8e1d2', fg: '#22304a', font: SERIF }],
  manav: [{ ad: 'ÇARŞI MANAVI', alt: 'PORTAKAL · MANDALİNA · SEBZE', bg: '#f4f1e6', fg: '#2c5a2c', bant: '#c9731f' }, { ad: 'Bahçe Manav', alt: 'taze meyve sebze', bg: '#2f5333', bg2: '#213c25', fg: '#f3ead0', font: SERIF }],
};
export const TURLER = Object.keys(TABELA) as Tur[];
/** Elma Sokağı: fotoğraftaki gibi çoğu beyaz zemine kırmızı-siyah iri yazı. Sıra uzak_elma.webp ile aynı */
const ELMA: Record<ElmaTur, [Tabela, Tabela]> = {
  kuruyemis: [{ ad: 'DİCLE KURUYEMİŞ', alt: 'CEVİZ · FINDIK · KURU MEYVE', bg: '#fbfaf6', fg: '#b5201a' }, { ad: 'Cevizci Dayı', alt: 'taze kavrulur', bg: '#4a2a14', bg2: '#331b0b', fg: '#ffd98a', font: SERIF }],
  bakliyat: [{ ad: 'BEREKET GIDA', alt: 'TOPTAN · PERAKENDE BAKLİYAT', bg: '#fbfaf6', fg: '#1c1c1c', bant: '#c0211b' }, { ad: 'HASAT BAKLİYAT', bg: '#1f5a34', bg2: '#164226', fg: '#ffffff', bant: '#ffc62e' }],
  aktar: [{ ad: 'ŞİFA AKTAR', alt: 'BAHARAT · ŞİFALI BİTKİ · BAL', bg: '#f8f5ea', fg: '#2c6a2e', font: SERIF }, { ad: 'YEDİ RENK BAHARAT', bg: '#c4331c', bg2: '#9b2211', fg: '#fff1c4' }],
  kasap: [{ ad: 'BAŞAK ET', alt: 'ET VE SAKATAT ÜRÜNLERİ', bg: '#fdfcfa', fg: '#c11a18', bant: '#c11a18' }, { ad: 'USTA KASAP', alt: 'GÜNLÜK KESİM', bg: '#b41917', bg2: '#8d1110', fg: '#ffffff' }],
  sarkuteri: [{ ad: 'YAYLA ŞARKÜTERİ', alt: 'OTLU PEYNİR · BAL · TEREYAĞI', bg: '#fdfcfa', fg: '#c11a18' }, { ad: 'Köy Peynircisi', bg: '#1d4f8f', bg2: '#153b6c', fg: '#ffffff', font: SERIF }],
  zuccaciye: [{ ad: 'EVİM ZÜCCACİYE', alt: 'TENCERE · BAKIR · PLASTİK', bg: '#fbfaf6', fg: '#1d4f8f', bant: '#1d4f8f' }, { ad: 'BAKIRCILAR', bg: '#7a3c1c', bg2: '#592a12', fg: '#ffd9ae', font: SERIF }],
  kepenk: [{ ad: 'REKLAMIN BURADA', bg: '#fbf7ec', fg: '#c4261b' }, { ad: 'BU TABELA BOŞ', alt: 'SENİN OLSUN', bg: '#12324a', bg2: '#0a1f30', fg: '#ffc93c' }],
  mumbar: [{ ad: 'MERKEZ MUMBAR', alt: 'MUMBAR · İŞKEMBE · KELLE PAÇA', bg: '#fdfcfa', fg: '#c11a18', bant: '#c11a18' }, { ad: 'ÇARŞI SAKATAT', alt: 'TEMİZLENMİŞ MUMBAR BULUNUR', bg: '#b41917', bg2: '#8d1110', fg: '#ffffff' }],
  peynir: [{ ad: 'OTLU PEYNİR EVİ', alt: 'OTLU · ÖRGÜ · TULUM', bg: '#fdfcfa', fg: '#1d4f8f', bant: '#3a8a3c' }, { ad: 'Örgü Peynircisi', alt: 'köyden günlük', bg: '#2a6b3a', bg2: '#1c4e28', fg: '#fff6dc', font: SERIF }],
};
export const ELMA_TURLER = Object.keys(ELMA) as ElmaTur[];

function yaz(c: C, t: string, x: number, y: number, w: number, px: number, font: string, kalin = 700, sikis = 1): void {
  let p = px;
  do c.font = `${kalin} ${p}px ${font}`;
  while (c.measureText(t).width * sikis > w && (p -= 2) > 8);
  c.save();
  c.translate(x, y);
  c.scale(sikis, 1);
  c.fillText(t, 0, 0);
  c.restore();
}

function zemin(c: C, x: number, y: number, w: number, h: number, a: string, b?: string): void {
  const g = c.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, a);
  g.addColorStop(1, b ?? a);
  c.fillStyle = g;
  c.fillRect(x, y, w, h);
}

/** Güneş solması, yağmur izi ve kenar gölgesi: düz bilgisayar rengi gibi durmasın */
function eskit(c: C, x: number, y: number, w: number, h: number, k = 1): void {
  const g = c.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, `rgba(0,0,0,${0.22 * k})`);
  g.addColorStop(0.1, 'rgba(0,0,0,0)');
  g.addColorStop(0.55, `rgba(255,250,235,${0.07 * k})`);
  g.addColorStop(1, `rgba(40,30,20,${0.2 * k})`);
  c.fillStyle = g;
  c.fillRect(x, y, w, h);
  // Solmuş baskı: renkler biraz griye çekilir
  c.globalCompositeOperation = 'saturation';
  c.fillStyle = 'rgba(128,128,128,.34)';
  c.fillRect(x, y, w, h);
  c.globalCompositeOperation = 'source-over';
  for (let i = 0; i < w / 14; i++) {
    c.fillStyle = `rgba(50,40,30,${Math.random() * 0.07 * k})`;
    const q = x + Math.random() * w;
    c.fillRect(q, y, 1 + Math.random() * 4, h * (0.3 + Math.random() * 0.7));
  }
}

function doku(ad: string, w: number, h: number, ciz: (c: C) => void, aniso: number): THREE.CanvasTexture {
  const t = tuvalDoku(ad, w, h, (c) => {
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    ciz(c);
  });
  t.anisotropy = aniso;
  return t;
}

/** 2048×2048: her dükkân türüne bir satır; her satırda 820 px tabela + 204 px dik çıkma tabela */
export function tabelaDokusu(aniso: number, sokak: 'gulistan' | 'elma' | Record<Tur, [Tabela, Tabela]> = 'gulistan', olc = 1): THREE.CanvasTexture {
  const tablo: [string, [Tabela, Tabela]][] = Object.entries(sokak === 'elma' ? ELMA : sokak === 'gulistan' ? TABELA : sokak);
  const H = 2048 / tablo.length;
  return doku(typeof sokak === 'string' ? `tabela_${sokak}` : 'tabela_ata', 2048 * olc, 2048 * olc, (c) => {
    c.scale(olc, olc);
    tablo.forEach(([, iki], r) =>
      iki.forEach((t, k) => {
        const x = k * 1024;
        const y = r * H;
        zemin(c, x, y, 820, H, t.bg, t.bg2);
        if (t.bant) {
          c.fillStyle = t.bant;
          c.fillRect(x, y + H * 0.86, 820, H * 0.14);
        }
        const oy = y + H * (t.bant ? 0.43 : 0.5);
        const by = t.alt ? oy - H * 0.1 : oy + 4;
        // Kabartma harf: altta gölge, üstte ışık
        c.fillStyle = 'rgba(0,0,0,.4)';
        yaz(c, t.ad, x + 415, by + 6, 740, 118, t.font ?? SANS, 800, 0.86);
        c.fillStyle = t.fg;
        yaz(c, t.ad, x + 410, by, 740, 118, t.font ?? SANS, 800, 0.86);
        if (t.alt) {
          c.globalAlpha = 0.85;
          yaz(c, t.alt, x + 410, oy + H * 0.27, 640, 40, SANS, 600, 0.86);
          c.globalAlpha = 1;
        }
        eskit(c, x, y, 820, H);
        // Çıkma tabela (1:1): kısa ad iki satır
        const X = x + 820;
        zemin(c, X, y, 204, H, t.bg, t.bg2);
        c.strokeStyle = t.fg;
        c.lineWidth = 8;
        c.strokeRect(X + 9, y + 9, 186, H - 18);
        c.fillStyle = t.fg;
        const s = t.ad.split(' ');
        s.slice(0, 2).forEach((q, i) => yaz(c, q, X + 102, y + H / 2 + (s.length > 1 ? (i - 0.5) * 62 : 0), 160, 58, t.font ?? SANS, 800));
        eskit(c, X, y, 204, H);
      }),
    );
  }, aniso);
}
/** Doku içindeki yer: [u0, v0, u1, v1] */
export function tabelaUV(tur: Tur | ElmaTur, k: number, cikma: boolean): [number, number, number, number] {
  const l: string[] = (TURLER as string[]).includes(tur) ? TURLER : ELMA_TURLER;
  const r = l.indexOf(tur);
  const n = l.length;
  const x = k * 1024 + (cikma ? 820 : 0);
  return [x / 2048, 1 - (r + 1) / n, (x + (cikma ? 204 : 820)) / 2048, 1 - r / n];
}

function cayBardagi(c: C, x: number, y: number, s: number): void {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  c.fillStyle = 'rgba(0,0,0,.25)';
  c.beginPath();
  c.ellipse(6, 104, 78, 16, 0, 0, 7);
  c.fill();
  c.fillStyle = '#fdfaf2';
  c.beginPath();
  c.ellipse(0, 98, 76, 17, 0, 0, 7);
  c.fill();
  const g = c.createLinearGradient(-45, 0, 45, 0);
  g.addColorStop(0, '#7c1d05');
  g.addColorStop(0.35, '#d9541a');
  g.addColorStop(1, '#8a2206');
  const yol = (u: number) => {
    c.beginPath();
    c.moveTo(-42, u);
    c.bezierCurveTo(-40, -30, -22, -10, -22, 20);
    c.bezierCurveTo(-22, 50, -38, 60, -32, 94);
    c.lineTo(32, 94);
    c.bezierCurveTo(38, 60, 22, 50, 22, 20);
    c.bezierCurveTo(22, -10, 40, -30, 42, u);
    c.closePath();
  };
  c.fillStyle = 'rgba(255,255,255,.35)';
  yol(-98);
  c.fill();
  c.fillStyle = g;
  yol(-68);
  c.fill();
  c.strokeStyle = 'rgba(255,255,255,.65)';
  c.lineWidth = 5;
  c.beginPath();
  c.moveTo(-28, -60);
  c.quadraticCurveTo(-14, -14, -13, 24);
  c.stroke();
  c.restore();
}

/** Satılacak büyük yüzeyler, 2048×2048: bina duvarı 4, dev ekran 2, tavan panosu 2, otobüs arkası 2 yüz; hepsi 2:1 */
const buyuk = (x: number, y: number, w: number): [number, number, number, number] => [x / 2048, 1 - (y + w / 2) / 2048, (x + w) / 2048, 1 - y / 2048];
export const DUVAR_UV = [0, 1, 2, 3].map((i) => buyuk((i % 2) * 1024, (i >> 1) * 512, 1024));
export const EKRAN_UV = [0, 1].map((i) => buyuk(i * 1024, 1024, 1024));
export const TAVAN_UV = [0, 1].map((i) => buyuk(i * 768, 1536, 768));
export const OTOBUS_UV = [0, 1].map((i) => buyuk(1536, 1536 + i * 256, 512));
export function reklamDokusu(aniso: number): THREE.CanvasTexture {
  return doku('reklam', 2048, 2048, (c) => {
    // Afişler 1024×512 çizilir, yüzün boyuna küçülür
    const bos = (a: string, b: string) => () => {
      zemin(c, 0, 0, 1024, 512, '#fbf7ec', '#efe6d0');
      c.fillStyle = '#c4261b';
      c.fillRect(0, 0, 1024, 26);
      c.fillRect(0, 486, 1024, 26);
      yaz(c, a, 512, 172, 900, 190, SANS, 900);
      c.fillStyle = '#1d2b36';
      yaz(c, b, 512, 344, 900, 190, SANS, 900);
    };
    const mavi = (a: string, b: string) => () => {
      zemin(c, 0, 0, 1024, 512, '#12324a', '#0a1f30');
      c.fillStyle = '#ffc93c';
      yaz(c, a, 512, 168, 900, 180, SANS, 900);
      c.fillStyle = '#ffffff';
      yaz(c, b, 512, 338, 900, 140, SANS, 900);
    };
    const cay = () => {
      zemin(c, 0, 0, 1024, 512, '#7d160f', '#3c0805');
      cayBardagi(c, 786, 262, 1.85);
      c.fillStyle = '#ffe2a6';
      yaz(c, 'Demli Çay', 346, 190, 600, 150, SERIF, 700);
      c.fillStyle = '#ffffff';
      yaz(c, 'çarşının tadı', 346, 320, 560, 74, SERIF, 400);
    };
    const butik = () => {
      zemin(c, 0, 0, 1024, 512, '#f1c9c4', '#d98f94');
      c.fillStyle = 'rgba(255,255,255,.35)';
      c.beginPath();
      c.arc(820, 258, 230, 0, 7);
      c.fill();
      c.fillStyle = '#5b1730';
      yaz(c, 'YENİ SEZON', 420, 188, 720, 128, SERIF, 700);
      yaz(c, 'Lâl Butik’te', 420, 328, 640, 84, SERIF, 400);
      // Elbise
      c.fillStyle = '#8c1f45';
      c.beginPath();
      c.moveTo(785, 98);
      c.quadraticCurveTo(820, 128, 855, 98);
      c.lineTo(880, 138);
      c.quadraticCurveTo(850, 208, 858, 248);
      c.quadraticCurveTo(900, 368, 950, 448);
      c.lineTo(690, 448);
      c.quadraticCurveTo(740, 368, 782, 248);
      c.quadraticCurveTo(790, 208, 760, 138);
      c.fill();
    };
    const basla = (l: [number, number, number, number][], ciz: (() => void)[]) =>
      l.forEach((u, i) => {
        c.save();
        c.beginPath();
        c.rect(u[0] * 2048, (1 - u[3]) * 2048, (u[2] - u[0]) * 2048, (u[3] - u[1]) * 2048);
        c.clip();
        c.translate(u[0] * 2048, (1 - u[3]) * 2048);
        c.scale((u[2] - u[0]) * 2, (u[2] - u[0]) * 2);
        ciz[i]();
        eskit(c, 0, 0, 1024, 512, 0.7);
        c.restore();
      });
    basla(DUVAR_UV, [bos('REKLAMIN', 'BURADA'), cay, butik, mavi('BU KÖŞE', 'SENİN OLSUN')]);
    basla(EKRAN_UV, [mavi('BU EKRAN', 'SENİN OLSUN'), butik]);
    basla(TAVAN_UV, [cay, bos('REKLAMIN', 'BURADA')]);
    basla(OTOBUS_UV, [bos('REKLAMIN', 'BURADA'), cay]);
  }, aniso);
}

/** Ayaklı reklam panosu afişleri (dikey, 1:1.6): yan yana 4 göz. Koşanın tam karşısında durduğu için en okunan yer */
export function panoDokusu(aniso: number): THREE.CanvasTexture {
  const W = 512;
  const H = 820;
  return doku('pano', W * 4, H, (c) => {
    // Fotoğraftaki gibi sarı-siyah indirim afişi
    zemin(c, 0, 0, W, H, '#e3b021', '#cf9a16');
    c.fillStyle = '#191919';
    c.fillRect(0, 0, W, 150);
    c.fillRect(0, 640, W, 180);
    c.fillStyle = '#f3eee0';
    yaz(c, 'ADIM AYAKKABI', 256, 78, 450, 74, SANS, 800, 0.9);
    c.fillStyle = '#191919';
    yaz(c, 'SEZON SONU', 256, 218, 440, 70, SANS, 700, 0.9);
    yaz(c, '%50', 256, 390, 470, 250, SANS, 900, 0.9);
    yaz(c, 'İNDİRİM', 256, 556, 450, 118, SANS, 900, 0.9);
    c.fillStyle = '#e3b021';
    yaz(c, 'Gülistan Caddesi', 256, 730, 430, 54, SANS, 600);
    zemin(c, W, 0, W, H, '#f4efe3', '#e2d8c2');
    c.fillStyle = '#a8261c';
    c.fillRect(W, 0, W, 30);
    c.fillRect(W, H - 30, W, 30);
    yaz(c, 'REKLAMIN', W + 256, 270, 460, 110, SANS, 900, 0.9);
    c.fillStyle = '#1d2b36';
    yaz(c, 'BURADA', W + 256, 400, 460, 130, SANS, 900, 0.9);
    c.fillStyle = '#55606a';
    yaz(c, 'Bu pano boş', W + 256, 560, 400, 52, SANS, 600);
    zemin(c, W * 2, 0, W, H, '#5f1510', '#2c0705');
    cayBardagi(c, W * 2 + 256, 500, 2.1);
    c.fillStyle = '#ecd3a0';
    yaz(c, 'Demli Çay', W * 2 + 256, 130, 440, 106, SERIF, 700);
    c.fillStyle = '#f1ece2';
    yaz(c, 'çarşının tadı', W * 2 + 256, 226, 400, 54, SERIF, 400);
    zemin(c, W * 3, 0, W, H, '#dcd6ce', '#b9b0a5');
    c.fillStyle = '#2a2527';
    yaz(c, 'YENİ', W * 3 + 256, 150, 420, 140, SERIF, 700);
    yaz(c, 'SEZON', W * 3 + 256, 290, 420, 130, SERIF, 700);
    c.fillRect(W * 3 + 176, 385, 160, 4);
    yaz(c, 'Lâl Butik', W * 3 + 256, 470, 400, 84, SERIF, 400);
    c.fillStyle = '#6e2340';
    c.fillRect(W * 3, 640, W, 180);
    c.fillStyle = '#efe6dc';
    yaz(c, 'KADIN GİYİM', W * 3 + 256, 730, 420, 62, SANS, 700);
    for (let i = 0; i < 4; i++) eskit(c, i * W, 0, W, H, 0.55);
  }, aniso);
}
export const panoUV = (i: number): [number, number, number, number] => [i / 4, 0, (i + 1) / 4, 1];

/** Ad levhaları, üstten alta: Elma Sokağı takı, Gülistan ve Çarşı yön levhaları */
export function takDokusu(aniso: number): THREE.CanvasTexture {
  return doku('tak', 1024, 576, (c) => {
    zemin(c, 0, 0, 1024, 192, '#b81d18', '#8e120f');
    c.strokeStyle = '#ffe2a6';
    c.lineWidth = 6;
    c.strokeRect(10, 10, 1004, 172);
    c.fillStyle = '#ffffff';
    yaz(c, 'ELMA SOKAĞI', 512, 100, 900, 130, SANS, 900);
    ['GÜLİSTAN CADDESİ', 'ALO TEVŞO ÇARŞISI'].forEach((t, i) => {
      const y = 192 * (i + 1);
      zemin(c, 0, y, 1024, 192, '#234f86', '#1b406f');
      c.strokeStyle = '#ffffff';
      c.strokeRect(12, y + 12, 1000, 168);
      c.fillStyle = '#ffffff';
      yaz(c, t, 470, y + 98, 800, 96, SANS, 800);
      yaz(c, '↑', 940, y + 94, 100, 120, SANS, 800);
    });
  }, aniso);
}

/** Kapalı çarşının tavanı, 5 m'de bir yinelenir: koyu petek panel, beyaz spot ve ışıklı kare pano */
export function tavanDokusu(aniso: number, pano: boolean, yansima = false): THREE.CanvasTexture {
  const t = doku(`tavan_${+pano}${+yansima}`, 512, 512, (c) => {
    c.fillStyle = '#17191b';
    c.fillRect(0, 0, 512, 512);
    const n = 8;
    const h = 512 / n;
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        const v = 34 + Math.random() * 10;
        c.fillStyle = `rgb(${v},${v + 2},${v + 4})`;
        c.fillRect(i * h + 3, j * h + 3, h - 5, h - 5);
        c.fillStyle = 'rgba(0,0,0,.35)';
        for (let k = 1; k < 5; k++) c.fillRect(i * h + 3, j * h + 3 + k * 11, h - 5, 2);
      }
    const isik = (x: number, y: number, r: number, kare: boolean) => {
      const g = c.createRadialGradient(x, y, r * 0.5, x, y, r * 3);
      g.addColorStop(0, 'rgba(235,242,255,.55)');
      g.addColorStop(1, 'rgba(235,242,255,0)');
      c.fillStyle = g;
      c.fillRect(x - r * 3, y - r * 3, r * 6, r * 6);
      c.fillStyle = '#ffffff';
      if (kare) return c.fillRect(x - r, y - r, r * 2, r * 2);
      c.beginPath();
      c.arc(x, y, r, 0, 7);
      c.fill();
    };
    if (yansima) {
      // Islak zeminde ışık yola boydan uzar
      for (const [r, k] of [[52, 0.16], [30, 0.3], [15, 0.55]]) {
        const g = c.createLinearGradient(0, 0, 0, 512);
        g.addColorStop(0, 'rgba(255,255,255,0)');
        g.addColorStop(0.31, `rgba(255,255,255,${k})`);
        g.addColorStop(0.8, 'rgba(255,255,255,0)');
        c.fillStyle = g;
        c.fillRect(h * 4 + 1 - r, 0, r * 2, 512);
      }
    }
    if (pano) isik(h * 4 + 1, h * 2 + h / 2, h / 2 - 3, true);
    else for (const [i, j] of [[1, 1], [6, 1], [1, 5], [6, 5], [3.5, 3]]) isik((i + 0.5) * h, (j + 0.5) * h, 13, false);
  }, aniso);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** Zemin: kuru bölümde koyu şap, ıslak bölümde siyah uzun plaka. Islakta saydamlık = altındaki yansımanın gücü */
export function sokakZemini(aniso: number, islak: boolean): THREE.CanvasTexture {
  const N = 512;
  const t = doku(`sokak_${islak ? 'islak' : 'kuru'}`, N, N, (c) => {
    c.fillStyle = islak ? '#23262a' : '#58564f';
    c.fillRect(0, 0, N, N);
    if (islak)
      for (let j = 0; j < 8; j++)
        for (let i = 0; i < 5; i++) {
          const v = 30 + Math.random() * 16;
          c.fillStyle = `rgb(${v},${v + 3},${v + 6})`;
          const y = (((i + (j % 2) * 0.5) * N) / 4 + N) % N;
          c.fillRect((j * N) / 8 + 1, y - (i === 4 ? N : 0) + 1, N / 8 - 2, N / 4 - 2);
        }
    // Leke ve aşınma: taşan parça karşı kenardan sürer, ek yeri belli olmaz
    for (let i = 0; i < (islak ? 60 : 240); i++) {
      const [x, y, r] = [Math.random() * N, Math.random() * N, 6 + Math.random() * 46];
      const k = Math.random() < 0.5 ? '0,0,0' : '255,255,255';
      for (const dx of [-N, 0, N])
        for (const dy of [-N, 0, N]) {
          const g = c.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
          g.addColorStop(0, `rgba(${k},${islak ? 0.05 : 0.018})`);
          g.addColorStop(1, `rgba(${k},0)`);
          c.fillStyle = g;
          c.fillRect(x + dx - r, y + dy - r, r * 2, r * 2);
        }
    }
    const d = c.getImageData(0, 0, N, N);
    for (let i = 0; i < N * N; i++) {
      const n = (Math.random() - 0.5) * (islak ? 8 : 20);
      for (let k = 0; k < 3; k++) d.data[i * 4 + k] += n;
      if (islak) {
        const [x, y] = [((i % N) / N) * Math.PI * 2, (Math.floor(i / N) / N) * Math.PI * 2];
        const su = Math.sin(x * 2 + Math.sin(y * 3) * 1.4) * Math.cos(y * 2 + Math.sin(x * 3)) + 0.5 * Math.sin(x * 5 + y * 4);
        d.data[i * 4 + 3] = 218 - 44 * Math.min(1, Math.max(0, su * 0.8 + 0.45)) + (Math.random() - 0.5) * 24;
      }
    }
    c.putImageData(d, 0, 0);
  }, aniso);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** Alo Tevşo Çarşısı'nın ıslak kilit taşı (fotoğraf: referans/carsi_1.jpg), 4 m'de bir yinelenir */
export function parkeDokusu(aniso: number): { map: THREE.Texture; kaba: THREE.Texture; tumsek: THREE.Texture } {
  const N = 1024;
  const [nx, ny] = [18, 36];
  const [w, h] = [N / nx, N / ny];
  // Her taşın tonu; komşu satır yarım taş kayar
  const ton = Array.from({ length: nx * ny }, () => Math.random());
  const taslar = (c: C, renk: (t: number) => string) => {
    for (let j = 0; j < ny; j++)
      for (let i = -1; i <= nx; i++) {
        const x = (i + (j % 2) * 0.5) * w;
        const y = j * h;
        c.fillStyle = renk(ton[j * nx + ((i + nx) % nx)]);
        // Kenarları kırıklı kilit taşı
        const k = h * 0.13;
        c.beginPath();
        for (const [a, b] of [[0.03, 0], [0.27, k], [0.5, 0], [0.73, -k], [0.97, 0], [0.97, h - 3], [0.73, h - 3 - k], [0.5, h - 3], [0.27, h - 3 + k], [0.03, h - 3]]) c.lineTo(x + a * w, y + b + 1.5);
        c.fill();
      }
  };
  const d = (ad: string, ciz: (c: C) => void, renkli: boolean) => {
    const t = doku(`parke_${ad}`, N, N, ciz, aniso);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    if (!renkli) t.colorSpace = THREE.NoColorSpace;
    return t;
  };
  const leke = Array.from({ length: 46 }, () => [Math.random() * N, Math.random() * N, 40 + Math.random() * 130, Math.random()]);
  /** Yumuşak lekeler, karşı kenardan sürer */
  const lekeler = (c: C, renk: (k: number, r: number) => string) => {
    for (const [x, y, r, k] of leke)
      for (const dx of [-N, 0, N])
        for (const dy of [-N, 0, N]) {
          if (x + dx + r < 0 || x + dx - r > N || y + dy + r < 0 || y + dy - r > N) continue;
          const g = c.createRadialGradient(x + dx, y + dy, r * 0.2, x + dx, y + dy, r);
          g.addColorStop(0, renk(k, r));
          g.addColorStop(1, renk(k, r).replace(/[\d.]+\)$/, '0)'));
          c.fillStyle = g;
          c.fillRect(x + dx - r, y + dy - r, r * 2, r * 2);
        }
  };
  return {
    map: d('map', (c) => {
      c.fillStyle = '#1b1a19';
      c.fillRect(0, 0, N, N);
      taslar(c, (t) => `rgb(${66 + t * 26},${64 + t * 25},${63 + t * 23})`);
      lekeler(c, (k) => (k < 0.6 ? 'rgba(18,17,17,0.42)' : 'rgba(120,112,100,0.16)'));
    }, true),
    kaba: d('kaba', (c) => {
      // Koyu: ıslak ve parlak
      c.fillStyle = '#c8c8c8';
      c.fillRect(0, 0, N, N);
      taslar(c, (t) => `rgb(${120 + t * 50},${120 + t * 50},${120 + t * 50})`);
      lekeler(c, (k) => (k < 0.6 ? 'rgba(46,46,46,0.85)' : 'rgba(200,200,200,0.3)'));
    }, false),
    tumsek: d('tumsek', (c) => {
      c.fillStyle = '#303030';
      c.fillRect(0, 0, N, N);
      taslar(c, (t) => `rgb(${190 + t * 50},${190 + t * 50},${190 + t * 50})`);
    }, false),
  };
}

/** Tablaların üstüne takılan elle yazılmış karton etiketler: 4×2 göz */
const ETIKET = ['DOMATES', 'MAYDANOZ', 'PORTAKAL', 'KABAK', 'NOHUT', 'PATATES', 'MANDALİNA', 'KÖYDEN'];
export function etiketDokusu(aniso: number): THREE.CanvasTexture {
  return doku('etiket', 1024, 384, (c) => {
    ETIKET.forEach((t, i) => {
      const [x, y] = [(i % 4) * 256, (i >> 2) * 192];
      const kara = i % 3 === 1;
      zemin(c, x, y, 256, 192, kara ? '#202524' : '#d9cfae', kara ? '#181c1b' : '#c7bb96');
      c.fillStyle = kara ? '#e6e3d8' : '#26221c';
      yaz(c, t, x + 128, y + 66, 226, 60, "'Segoe Print', 'Comic Sans MS', cursive", 700);
      c.fillStyle = kara ? '#d8c069' : '#8e2a1e';
      yaz(c, i === 7 ? 'TAZE' : 'TAZE TAZE', x + 128, y + 134, 200, 46, "'Segoe Print', 'Comic Sans MS', cursive", 700);
    });
  }, aniso);
}

/** Yansıma için bulanık kopya: küçültülüp büyütülür */
export function bulanik(t: THREE.Texture, px: number): THREE.CanvasTexture {
  const d = doku(`bulanik_${px}`, px, px, (c) => c.drawImage(t.image as CanvasImageSource, 0, 0, px, px), 1);
  d.generateMipmaps = false;
  d.minFilter = THREE.LinearFilter;
  return d;
}
