/**
 * İki bulvarın yolu ve üstündekiler: ana yolla yan yolun ayracı, dolmuşun tepe levhası, otobüsün yazıları,
 * satılabilir yol panoları ve caddeye gerilen flamalar. Araçların gövdesi bulvar.glb'dedir (v_dolmus, v_otobus).
 * Oyun yeri: +z koşana bakar (aracın arkası), -z aracın önü.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { YOL, doku } from './bulvar.ts';
import { KIRMIZI, BEYAZ, SARI, SIYAH, cizgili } from './esya.ts';

type G = THREE.BufferGeometry;
type UV = [number, number, number, number];
const SANS = "'Segoe UI', Arial, sans-serif";
const boya = (g: G, renk: number): G => {
  const q = g.index ? g.toNonIndexed() : g;
  const c = new THREE.Color(renk);
  q.setAttribute('color', new THREE.BufferAttribute(new Float32Array(q.getAttribute('position').count * 3).map((_, i) => [c.r, c.g, c.b][i % 3]), 3));
  return q;
};
const kutu = (w: number, h: number, d: number, x: number, y: number, z: number, renk: number): G => boya(new THREE.BoxGeometry(w, h, d).translate(x, y, z), renk);
/** +z'ye bakan yazılı yüz; arka verilirse -z'ye bakar */
function yuz(w: number, h: number, x: number, y: number, z: number, uv: UV, arka = false): G {
  const g = new THREE.PlaneGeometry(w, h);
  const a = g.getAttribute('uv');
  for (let i = 0; i < a.count; i++) a.setXY(i, uv[0] + a.getX(i) * (uv[2] - uv[0]), uv[1] + a.getY(i) * (uv[3] - uv[1]));
  if (arka) g.rotateY(Math.PI);
  return g.translate(x, y, z);
}

// ------------------------------------------------------------------ Araçların yazıları

const px = (x: number, y: number, w: number, h: number): UV => [x / 1024, 1 - (y + h) / 1024, (x + w) / 1024, 1 - y / 1024];
const T = {
  mobil: px(2, 2, 508, 188), carsi: px(514, 2, 508, 188),
  led: px(0, 192, 768, 128), ledArka: px(768, 192, 256, 128),
  sehirici: px(0, 320, 768, 96), engelsiz: px(768, 320, 96, 96),
  kaput: px(0, 416, 384, 128), plaka: px(384, 416, 384, 80),
  camBeyaz: px(0, 544, 384, 192), camYesil: px(384, 544, 384, 192),
  otobus: px(0, 768, 512, 256), dolmus: px(512, 768, 512, 256),
};
export const tasitDokusu = (aniso: number): THREE.CanvasTexture =>
  doku('tasit', 1024, 1024, (c) => {
    c.clearRect(0, 0, 1024, 1024);
    const yaz = (t: string, x: number, y: number, en: number, boy: number, renk: string, yazi = SANS, kalin = 800) => {
      c.font = `${kalin} ${boy}px ${yazi}`;
      c.fillStyle = renk;
      c.fillText(t, x, y, en);
    };
    const zemin = (x: number, y: number, w: number, h: number, renk: string) => {
      c.fillStyle = renk;
      c.fillRect(x, y, w, h);
    };
    // Tepe levhaları boştur, yalnız ince çerçeve: hat camdaki ışıklı yazıdan okunur
    for (const [x, renk, cerceve] of [[0, '#f3f2ec', '#1b1c20'], [512, '#17713a', '#ffffff']] as const) {
      zemin(x, 0, 512, 192, renk);
      c.strokeStyle = cerceve;
      c.lineWidth = 8;
      c.strokeRect(x + 18, 18, 476, 156);
    }
    // Otobüsün ışıklı yazısı
    zemin(0, 192, 1024, 128, '#0c0906');
    yaz('B3 PETROLKENT', 384, 260, 720, 92, '#ff8a1c', "'Consolas', 'Courier New', monospace", 700);
    yaz('B3', 896, 260, 200, 100, '#ff8a1c', "'Consolas', 'Courier New', monospace", 700);
    c.fillStyle = 'rgba(12,9,6,.5)';
    for (let x = 0; x < 1024; x += 6) c.fillRect(x, 192, 2, 128);
    for (let y = 192; y < 320; y += 6) c.fillRect(0, y, 1024, 2);
    // Koyu kenar: beyaz yazı otobüsün sarısında da okunsun
    c.font = `800 74px ${SANS}`;
    c.strokeStyle = '#14161a';
    c.lineWidth = 14;
    c.lineJoin = 'round';
    c.strokeText('BELEDİYE OTOBÜSÜ', 384, 370, 730);
    yaz('BELEDİYE OTOBÜSÜ', 384, 370, 730, 74, '#f4f4f2');
    c.fillStyle = '#2a56b8';
    c.beginPath();
    c.arc(816, 368, 44, 0, 7);
    c.fill();
    // Engelli simgesi: baş, gövde, tekerlek
    c.strokeStyle = c.fillStyle = '#ffffff';
    c.lineWidth = 7;
    c.beginPath();
    c.arc(808, 340, 6, 0, 7);
    c.fill();
    c.beginPath();
    c.moveTo(808, 350);
    c.lineTo(811, 372);
    c.lineTo(830, 372);
    c.lineTo(838, 392);
    c.stroke();
    c.beginPath();
    c.arc(812, 380, 17, 0.35, 4.3);
    c.stroke();
    yaz('GÜLTEPE', 192, 482, 370, 96, '#2a1c16', "Georgia, 'Times New Roman', serif", 700);
    zemin(384, 416, 384, 80, '#f2f2ee');
    zemin(384, 416, 44, 80, '#1f4fae');
    yaz('72 BK 072', 600, 459, 310, 70, '#17181a');
    // Ön camın içindeki yeşil ışıklı yer adları
    for (const [x, l] of [[0, ['MOBİL', 'PETROLKENT']], [384, ['GÜLTEPE', 'ÇARŞI']]] as const) {
      zemin(x, 544, 384, 192, '#07140d');
      l.forEach((t, i) => yaz(t, x + 192, 596 + i * 90, 350, 70, '#8dffb0'));
    }
    // Yan yolun asfalt yazıları, yer yer silinmiş
    yaz('OTOBÜS', 256, 900, 490, 210, 'rgba(226,224,214,.82)', SANS, 900);
    yaz('DOLMUŞ', 768, 900, 490, 210, 'rgba(226,224,214,.82)', SANS, 900);
    c.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 900; i++) {
      c.fillStyle = `rgba(0,0,0,${0.2 + 0.5 * ((i * 7919) % 100) / 100})`;
      c.fillRect((i * 7331) % 1024, 768 + ((i * 4177) % 256), 2 + (i % 5), 2 + (i % 4));
    }
  }, aniso);

export type Yazili = { geo: G; mat: 'isikli' | 'duz' | 'boya' };
/** Dolmuşun gövdesi modelden küçüktür: 5,7 m boy, 1,85 m en, 2,45 m tavan. Otobüsün üçte biri kadardır */
export const DOLMUS_OLC = [0.93, 0.9, 0.86] as const;
/** Aracın üstüne takılan yazılar. Dolmuşta tur 0 beyaz levha (Mobil - Petrolkent), 1 yeşil levha (Gültepe) */
export function aracYazi(arac: 'dolmus' | 'otobus', tur = 0): Yazili[] {
  if (arac === 'otobus')
    return [
      { geo: mergeGeometries([yuz(1.7, 0.3, 0, 2.68, -8.69, T.led, true), yuz(0.6, 0.24, 0, 2.71, 8.72, T.ledArka)])!, mat: 'isikli' },
      { geo: mergeGeometries([yuz(1.2, 0.17, 0, 0.92, -8.7, T.sehirici, true), yuz(1.3, 0.16, 0, 1.13, 8.71, T.sehirici), yuz(0.18, 0.18, 0.36, 1.15, -8.69, T.engelsiz, true), yuz(0.5, 0.1, 0, 0.555, -8.75, T.plaka, true), yuz(0.5, 0.1, 0, 0.435, 8.79, T.plaka),
        ...[-1, 1].map((s) => yuz(3.2, 0.36, 0, 0, 0, T.sehirici).rotateY((s * Math.PI) / 2).translate(s * 1.05, 2.72, -4.2))])!, mat: 'duz' },
    ];
  const yazi = tur ? T.carsi : T.mobil;
  const z = -1.6;
  return [
    // Tepe levhası: üste doğru daralan kutu, iki yüzü yazılı
    { geo: mergeGeometries([kutu(1.34, 0.05, 0.36, 0, 2.735, z, 0x55585c), kutu(1.3, 0.44, 0.24, 0, 2.97, z, tur ? 0x17713a : 0xe9e8e2)])!, mat: 'boya' },
    { geo: mergeGeometries([yuz(1.24, 0.4, 0, 2.97, z + 0.125, yazi), yuz(1.24, 0.4, 0, 2.97, z - 0.125, yazi, true),
      // Arka camın içinde yeşil ışıklı yer adları
      yuz(0.62, 0.31, -0.385, 1.92, 3.345, tur ? T.camYesil : T.camBeyaz),
      yuz(0.5, 0.25, 0.48, 1.53, -2.67, tur ? T.camYesil : T.camBeyaz, true).applyMatrix4(new THREE.Matrix4())])!, mat: 'isikli' },
    { geo: mergeGeometries([yuz(0.5, 0.1, 0, 0.59, -3.375, T.plaka, true), yuz(0.5, 0.11, -0.36, 0.965, 3.35, T.plaka), ...(tur ? [yuz(0.62, 0.2, 0, 0, 0, T.kaput).rotateX(-1.16).rotateY(Math.PI).translate(0, 1.225, -2.99)] : [])])!, mat: 'duz' },
  ];
}
/** Asfalttaki OTOBÜS ve DOLMUŞ yazıları: yan yolda, koşana doğru */
export const yerYazi = (i: number): G => yuz(1.9, 3.4, 0, 0, 0, i ? T.dolmus : T.otobus).rotateX(-Math.PI / 2).translate(0, 0.014, 0);

// ------------------------------------------------------------------ Yol panoları (reklam yerleri)

const rx = (x: number, y: number, w: number, h: number): UV => [x / 2048, 1 - (y + h) / 1024, (x + w) / 2048, 1 - y / 1024];
/** Alçak panolar 6, askılılar 4, yolu geçen taklar 2 ayrı reklam gösterir. Her göz ayrı satılabilir */
export const YOL_UV = {
  alcakpano: [0, 1, 2, 3, 4, 5].map((i) => rx((i % 3) * 682, 512 + (i > 2 ? 256 : 0), 680, 244)),
  askipano: [0, 1, 2, 3].map((i) => rx(1280 + (i % 2) * 384, (i >> 1) * 256, 384, 226)),
  takpano: [0, 1].map((i) => rx(0, i * 256, 1280, 254)),
};
/** Satılmamış yüzlerin uydurma reklamları; satılanın resmi üstüne basılır (esnafpano.ts) */
export const reklamYol = (aniso: number): THREE.CanvasTexture =>
  doku('reklam_yol', 2048, 1024, (c) => {
    const goz = (uv: UV, z0: string, z1: string, l: [string, number, number, number, string, string?][]) => {
      const [x, y, w, h] = [uv[0] * 2048, (1 - uv[3]) * 1024, (uv[2] - uv[0]) * 2048, (uv[3] - uv[1]) * 1024];
      const g = c.createLinearGradient(0, y, 0, y + h);
      g.addColorStop(0, z0);
      g.addColorStop(1, z1);
      c.fillStyle = g;
      c.fillRect(x, y, w, h);
      for (const [t, a, b, boy, renk, yazi] of l) {
        c.font = `800 ${boy}px ${yazi ?? SANS}`;
        c.fillStyle = renk;
        c.fillText(t, x + a * w, y + b * h, w * 0.92);
      }
    };
    const SERIF = "Georgia, 'Times New Roman', serif";
    const [krem, kum, koyu, kirmizi, sari] = ['#fbf7ec', '#ece2cb', '#1d2b36', '#b5231a', '#ffc93c'];
    goz(YOL_UV.takpano[0], krem, kum, [['REKLAMIN BURADA', 0.5, 0.4, 142, kirmizi], ['Bütün Batman altından geçsin', 0.5, 0.8, 58, koyu]]);
    goz(YOL_UV.takpano[1], '#7d160f', '#430a06', [['Demli Çay', 0.3, 0.52, 108, '#ffe2a6', SERIF], ['çarşının tadı', 0.77, 0.55, 58, '#ffffff', SERIF]]);
    goz(YOL_UV.askipano[0], krem, kum, [['REKLAMIN', 0.5, 0.33, 74, kirmizi], ['BURADA', 0.5, 0.69, 82, koyu]]);
    goz(YOL_UV.askipano[1], '#ecc6c4', '#cf8d93', [['YENİ SEZON', 0.5, 0.36, 62, '#5b1730', SERIF], ['Lâl Butik’te', 0.5, 0.7, 48, '#5b1730', SERIF]]);
    goz(YOL_UV.askipano[2], '#e3b021', '#c99312', [['ADIM AYAKKABI', 0.5, 0.26, 44, '#191919'], ['%50 İNDİRİM', 0.5, 0.64, 66, '#191919']]);
    goz(YOL_UV.askipano[3], '#12324a', '#0a1f30', [['BU PANO', 0.5, 0.34, 74, sari], ['SENİN OLSUN', 0.5, 0.7, 56, '#ffffff']]);
    goz(YOL_UV.alcakpano[0], '#e3b021', '#c99312', [['ADIM AYAKKABI', 0.5, 0.33, 76, '#191919'], ['%50 indirim', 0.5, 0.74, 60, '#191919']]);
    goz(YOL_UV.alcakpano[1], krem, kum, [['REKLAMIN BURADA', 0.5, 0.52, 74, kirmizi]]);
    goz(YOL_UV.alcakpano[2], '#7d160f', '#430a06', [['Demli Çay', 0.5, 0.53, 116, '#ffe2a6', SERIF]]);
    goz(YOL_UV.alcakpano[3], '#6b2340', '#45142a', [['LÂL BUTİK', 0.5, 0.53, 108, '#f4e4dc', SERIF]]);
    goz(YOL_UV.alcakpano[4], '#c9540f', '#96390a', [['MAHALLE MARKET', 0.5, 0.52, 78, '#ffffff']]);
    goz(YOL_UV.alcakpano[5], '#12324a', '#0a1f30', [['BU YER', 0.27, 0.52, 86, sari], ['SENİN', 0.73, 0.52, 86, '#ffffff']]);
    // Güneş ve yağmur solukluğu
    for (let i = 0; i < 1500; i++) {
      c.fillStyle = `rgba(${i % 2 ? '255,250,240' : '40,34,28'},.035)`;
      c.fillRect((i * 7331) % 2048, (i * 4177) % 1024, 20 + (i % 60), 3 + (i % 14));
    }
  }, aniso);

export type YolPano = keyof typeof YOL_UV;
const METAL = 0x5d6266;
/** Panonun iskeleti ve reklam yüzü (iki yüzlü). Alçağın üstünden atlanır, ötekilerin altından kayılır */
export function yolPano(tur: YolPano, i: number): { iskelet: G; yuz: G } {
  const uv = YOL_UV[tur][i % YOL_UV[tur].length];
  const iki = (w: number, h: number, y: number, d: number) => mergeGeometries([yuz(w, h, 0, y, d, uv), yuz(w, h, 0, y, -d, uv, true)])!;
  if (tur === 'alcakpano') {
    const l = [kutu(1.96, 0.74, 0.09, 0, 0.46, 0, 0x34383b), cizgili(2.0, 0.15, 0.13, 0, 0.88, 0, 11, KIRMIZI, BEYAZ)];
    for (const x of [-0.72, 0.72]) l.push(kutu(0.09, 0.06, 0.6, x, 0.03, 0, METAL), kutu(0.07, 0.5, 0.07, x, 0.3, -0.09, METAL));
    return { iskelet: mergeGeometries(l)!, yuz: iki(1.88, 0.66, 0.465, 0.048) };
  }
  const genis = tur === 'takpano';
  const [w, y0, y1] = [genis ? 6.3 : 1.94, 1.2, genis ? 2.52 : 2.4];
  const l = [kutu(w + 0.08, y1 - y0 + 0.06, 0.08, 0, (y0 + y1) / 2, 0, 0x34383b), cizgili(w + 0.14, 0.15, 0.14, 0, y0 - 0.0, 0, genis ? 37 : 13, SIYAH, SARI)];
  for (const s of [-1, 1]) {
    const x = s * (w / 2 + (genis ? 0.12 : 0.06));
    for (let i = 0; i < 7; i++) l.push(kutu(0.17, (y1 + 0.14) / 7, 0.17, x, ((i + 0.5) * (y1 + 0.14)) / 7, 0, i % 2 ? SIYAH : SARI));
    l.push(kutu(genis ? 0.42 : 0.3, 0.08, 0.66, x, 0.04, 0, 0x44484b));
  }
  // Üstte panoyu aydınlatan küçük projektörler
  const n = genis ? 5 : 2;
  for (let k = 0; k < n; k++) {
    const x = ((k + 0.5) / n - 0.5) * w;
    l.push(kutu(0.03, 0.03, 0.34, x, y1 + 0.1, 0.17, METAL), kutu(0.2, 0.07, 0.1, x, y1 + 0.1, 0.36, 0x24272a));
  }
  return { iskelet: mergeGeometries(l)!, yuz: iki(w, genis ? 1.25 : 1.14, (y0 + y1) / 2 + 0.01, 0.045) };
}

// ------------------------------------------------------------------ Ana yolla yan yolun arası (10 m'lik parçalar)

/** Koşulan yolda: yere gömülü taş ve sarı kedigözleri. Üstünden şerit değiştirilir */
export function ayrac(): G {
  const l = [kutu(0.17, 0.02, 10, YOL.yan, 0.004, 0, 0x9b978e)];
  for (let i = 0; i < 5; i++) l.push(boya(new THREE.SphereGeometry(0.055, 8, 4, 0, 6.3, 0, 1.57).scale(1, 0.62, 1).translate(YOL.yan, 0.013, -4 + i * 2), 0xd9a530));
  return mergeGeometries(l)!;
}
/** Karşı yolda: alçak bordür ve budanmış şimşirler */
export function ayracCit(): G {
  const l = [kutu(0.42, 0.17, 10, YOL.karsiYan, 0.085, 0, 0xa8a49c), kutu(0.3, 0.02, 9.9, YOL.karsiYan, 0.175, 0, 0x4f3826)];
  for (let i = 0; i < 16; i++) {
    const g = new THREE.IcosahedronGeometry(0.2, 1);
    const k = 0.85 + ((i * 37) % 10) / 28;
    l.push(boya(g.scale(k, k * 1.15, k * 1.45).translate(YOL.karsiYan + (((i * 53) % 7) - 3) * 0.012, 0.34, -4.7 + i * 0.627), [0x3f5a30, 0x4a6637, 0x37502b][i % 3]));
  }
  return mergeGeometries(l.map((g) => (g.hasAttribute('uv') ? g : g)))!;
}

// ------------------------------------------------------------------ Caddeye gerilen flamalar

export const flamaDokusu = (): THREE.CanvasTexture =>
  doku('', 384, 192, (c) => {
    for (const [i, renk] of [[0, '#b3202a'], [1, '#2f8f9c'], [2, '#c0121d']] as const) {
      c.fillStyle = renk;
      c.fillRect(i * 128, 0, 128, 192);
      const g = c.createLinearGradient(i * 128, 0, i * 128 + 128, 0);
      for (let k = 0; k <= 6; k++) g.addColorStop(k / 6, k % 2 ? 'rgba(0,0,0,.12)' : 'rgba(255,255,255,.06)');
      c.fillStyle = g;
      c.fillRect(i * 128, 0, 128, 192);
    }
    // Dik asılı bayrak: ay ve yıldız
    c.save();
    c.translate(320, 78);
    c.rotate(Math.PI / 2);
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.arc(0, 0, 32, 0, 7);
    c.fill();
    c.fillStyle = '#c0121d';
    c.beginPath();
    c.arc(8, 0, 25.6, 0, 7);
    c.fill();
    c.fillStyle = '#ffffff';
    c.beginPath();
    for (let k = 0; k < 10; k++) {
      const [a, r] = [Math.PI + (k * Math.PI) / 5, k % 2 ? 6.1 : 16];
      c.lineTo(37 + Math.cos(a) * r, Math.sin(a) * r);
    }
    c.fill();
    c.restore();
  });
/** Refüjdeki direkten kaldırıma gerilen ip ve üstünde sıra sıra flama */
export function flama(): { ip: G; bez: G } {
  const [x0, x1] = [YOL.ref, 8.9];
  const Y = (x: number) => 7.55 - 1.15 * (1 - ((2 * (x - x0)) / (x1 - x0) - 1) ** 2);
  const l: G[] = [];
  const n = 27;
  for (let i = 0; i < n; i++) {
    const x = x0 + ((i + 0.5) * (x1 - x0)) / n;
    const k = [0, 1, 2][i % 3];
    const g = yuz(0.36, 0.54, 0, -0.29, 0, [k / 3 + 0.004, 0, (k + 1) / 3 - 0.004, 1]);
    l.push(g.rotateX(0.1 * Math.sin(i * 2.1)).rotateY(0.25 * Math.sin(i * 1.3)).translate(x, Y(x), 0));
  }
  const ip = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 13 }, (_, i) => new THREE.Vector3(x0 + (i * (x1 - x0)) / 12, Y(x0 + (i * (x1 - x0)) / 12), 0))), 24, 0.012, 3);
  return { ip: boya(ip, 0x3a3a3a), bez: mergeGeometries(l)! };
}
