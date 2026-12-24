/**
 * Atatürk Bulvarı (gündüz): ağaçlar, çiçek tarhı, yol zemini, tabelalar, ayçiçekli duvar ve küçük eşyalar. Hepsi oyun açılırken çizilir.
 * Yolun enine ölçüleri Turgut Özal ile aynıdır (bulvar.ts YOL).
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { yolZemini } from './bulvar.ts';
import type { Tabela, Tur } from './afis.ts';

type C = CanvasRenderingContext2D;
type G = THREE.BufferGeometry;
type UV = [number, number, number, number];
interface P { geo: G; mat: THREE.Material; golge?: boolean }

/** Apartman: genişlik, yükseklik. Alt kat (4.3 m) dükkândır */
export const APT: Record<string, [number, number]> = { krem: [20, 26], pembe: [15, 26], gri: [15, 32], ofis: [20, 25.5], eski: [10, 16] };
export const APTLAR = Object.keys(APT);
/** 20 m'lik köşe boşlukları (otopark) ve yan duvardaki resim: sokağın kaçıncı 100 metresi, parçanın neresinde */
export const KOSELER = [{ sira: 1, q: 40, resim: 0 }, { sira: 4, q: 30, resim: 1 }];
/** Cami soldaki binaların arasında, bahçesinin gerisinde */
export const CAMI = { sira: 2, q: 40, boy: 40 };
/** Trafik ışıklı yaya geçitleri; sonuncusu bulvarın bitişi */
export const GECIT = [70, 350, 585];

/** Dükkân tabelaları; adlar uydurmadır, işletme değişince yalnız burası değişir */
export const TABELA: Record<Tur, [Tabela, Tabela]> = {
  butik: [{ ad: 'NAZLI MODA', alt: 'ELBİSE · TESETTÜR', bg: '#2a2c30', fg: '#f0d9c0', font: 'Georgia, serif' }, { ad: 'Sevda Giyim', alt: 'bayan · bay · çocuk', bg: '#f6f3ee', fg: '#7d2246' }],
  kot: [{ ad: 'İŞ ELBİSELERİ', alt: 'İMALAT VE SATIŞ', bg: '#1a1b1e', fg: '#ffcf2e', bant: '#ffcf2e' }, { ad: 'USTA İŞ GÜVENLİĞİ', bg: '#c4551a', fg: '#ffffff' }],
  kuyumcu: [{ ad: 'RAMAN KUYUMCU', alt: 'ALTIN · GÜMÜŞ', bg: '#fbf8ef', fg: '#94701f', font: 'Georgia, serif' }, { ad: 'ÇINAR SARRAFİYE', bg: '#143028', fg: '#e8c878', font: 'Georgia, serif' }],
  ayakkabi: [{ ad: 'BULVAR AYAKKABI', bg: '#b3261f', fg: '#ffffff', bant: '#2a2a2c' }, { ad: 'Rahat Adım', alt: 'ORTOPEDİK AYAKKABI', bg: '#f1f1ee', fg: '#1f5a8a' }],
  gozluk: [{ ad: 'BULVAR OPTİK', alt: 'GÖZLÜK · LENS', bg: '#0f6a86', fg: '#ffffff' }, { ad: 'Göz Nuru Optik', bg: '#fafafa', fg: '#24303a', bant: '#d8402e' }],
  telefon: [{ ad: 'İLETİŞİM NOKTASI', alt: 'TELEFON · KILIF · TAMİR', bg: '#223f9a', fg: '#ffffff' }, { ad: 'EKRANCI', alt: 'AYNI GÜN TAMİR', bg: '#121314', fg: '#5fe0a0' }],
  cay: [{ ad: 'BULVAR SİMİT EVİ', alt: 'SİMİT · POĞAÇA · ÇAY', bg: '#7a2f12', fg: '#ffe2ae', bant: '#e0a83a' }, { ad: 'Tavşan Kanı', alt: 'çay ve kahvaltı', bg: '#f4ead6', fg: '#8a1f14', font: 'Georgia, serif' }],
  baharat: [{ ad: 'DAYIOĞLU KURUYEMİŞ', alt: 'ÇEKİRDEK · FISTIK · LEBLEBİ', bg: '#23482c', fg: '#ffe59a' }, { ad: 'REKLAMIN BURADA', bg: '#c4261b', fg: '#ffffff' }],
  berber: [{ ad: 'BULVAR KUAFÖR', alt: 'saç · sakal · damat tıraşı', bg: '#e9e6df', fg: '#1d2a3c' }, { ad: 'KESKİN MAKAS', bg: '#17181b', fg: '#ffffff', bant: '#2a62b0' }],
  manav: [{ ad: 'BAĞ BAHÇE MANAV', alt: 'KÖYDEN GÜNLÜK', bg: '#2f6a34', fg: '#fff6da' }, { ad: 'BU TABELA SENİN OLSUN', bg: '#12324a', fg: '#ffc93c' }],
};

function doku(w: number, h: number, ciz: (c: C) => void, aniso = 4): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  [cv.width, cv.height] = [w, h];
  const c = cv.getContext('2d')!;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  ciz(c);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = aniso;
  return t;
}
const rasgele = (r: number) => () => (r = (r * 16807) % 2147483647) / 2147483647;
const boya = (g: G, renk: number, k = 1): G => {
  const c = new THREE.Color(renk).multiplyScalar(k);
  const n = g.getAttribute('position').count;
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).map((_, i) => [c.r, c.g, c.b][i % 3]), 3));
  return g;
};
const kat = (l: G[]): G => mergeGeometries(l.map((g) => (g.index ? g.toNonIndexed() : g)))!;

/** Gündüz asfaltı: açık gri asfalt, taş kaldırım */
export const zemin = (aniso: number): THREE.CanvasTexture => yolZemini(aniso, true);

// ------------------------------------------------------------------ Ağaçlar ve çiçekler
/** 1024×512: solda çam dalı, ortada palmiye yaprağı, sağda yukarıdan aşağı dört sıra çiçek */
function yaprakDokusu(): THREE.CanvasTexture {
  return doku(1024, 512, (c) => {
    const R = rasgele(5);
    c.lineCap = 'round';
    // Saydam yerlerin rengi de yeşil olsun ki kenarlar beyazlamasın
    c.fillStyle = 'rgba(52,72,40,0.004)';
    c.fillRect(0, 0, 1024, 512);
    // Çam dalı: aşağıdan (gövdeden) yukarı; yan dallardan iğne demetleri
    const igne = (x: number, y: number, a: number, boy: number) => {
      for (let i = 0; i < 26; i++) {
        const q = a + (R() - 0.5) * 2.1;
        const l = boy * (0.6 + R() * 0.5);
        const g = R();
        c.strokeStyle = `rgb(${44 + g * 46},${66 + g * 52},${34 + g * 26})`;
        c.lineWidth = 2 + R() * 1.6;
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + Math.sin(q) * l, y - Math.cos(q) * l);
        c.stroke();
      }
    };
    c.strokeStyle = '#4a3a2a';
    c.lineWidth = 7;
    c.beginPath();
    c.moveTo(192, 510);
    c.quadraticCurveTo(180, 260, 192, 60);
    c.stroke();
    for (let k = 0; k < 9; k++) {
      const y = 440 - k * 46;
      const en = 150 * (1 - k / 11) * (k < 1 ? 0.7 : 1);
      for (const s of [-1, 1]) {
        c.strokeStyle = '#4a3a2a';
        c.lineWidth = 4;
        c.beginPath();
        c.moveTo(190, y);
        c.lineTo(190 + s * en * 0.8, y - en * 0.5);
        c.stroke();
        for (let i = 1; i <= 4; i++) igne(190 + (s * en * 0.8 * i) / 4, y - (en * 0.5 * i) / 4, s * 0.8, 44);
      }
    }
    for (let i = 0; i < 4; i++) igne(191, 130 - i * 24, 0, 44);
    // Palmiye yaprağı: orta damar, iki yana sivri yaprakçıklar
    for (let i = 0; i < 46; i++) {
      const t = i / 45;
      const y = 500 - t * 470;
      const l = 112 * Math.sin(Math.min(1, t * 1.5 + 0.16) * Math.PI * 0.5) * (1.04 - t * 0.72);
      for (const s of [-1, 1]) {
        const g = 0.7 + R() * 0.45;
        c.fillStyle = `rgb(${92 * g},${116 * g},${56 * g})`;
        c.beginPath();
        c.moveTo(512, y + 6);
        c.quadraticCurveTo(512 + s * l * 0.5, y - l * 0.2, 512 + s * l, y - l * 0.42 + R() * 10);
        c.quadraticCurveTo(512 + s * l * 0.5, y - l * 0.32, 512, y - 6);
        c.fill();
      }
    }
    c.strokeStyle = '#8c9058';
    c.lineWidth = 6;
    c.beginPath();
    c.moveTo(512, 510);
    c.lineTo(512, 26);
    c.stroke();
    // Çiçek sıraları (384×128): sap, yaprak, üstte çiçekler
    [['#c9a02a', '#e6c24a'], ['#5c3f86', '#8a6ab0'], ['#a3283a', '#c8485a'], ['#d8d2cc', '#f2eee8']].forEach(([a, b], r) => {
      const y1 = (r + 1) * 128;
      for (let i = 0; i < 260; i++) {
        const x = 648 + R() * 370;
        const l = 26 + R() * 46;
        const g = 0.6 + R() * 0.6;
        c.strokeStyle = `rgb(${72 * g},${98 * g},${46 * g})`;
        c.lineWidth = 3 + R() * 4;
        c.beginPath();
        c.moveTo(x, y1);
        c.lineTo(x + (R() - 0.5) * 22, y1 - l);
        c.stroke();
      }
      for (let i = 0; i < 74; i++) {
        const [x, y] = [654 + R() * 356, y1 - 42 - R() * 66];
        const d = 6 + R() * 5;
        c.fillStyle = R() < 0.5 ? a : b;
        for (let k = 0; k < 5; k++) {
          c.beginPath();
          c.arc(x + Math.cos(k * 1.257) * d * 0.7, y + Math.sin(k * 1.257) * d * 0.55, d * 0.62, 0, 7);
          c.fill();
        }
        c.fillStyle = 'rgba(60,40,20,.65)';
        c.beginPath();
        c.arc(x, y, d * 0.28, 0, 7);
        c.fill();
      }
    });
  });
}
/** Kart: tabanı (0,0,0), +y yönünde uzar, ucu aşağı eğilir. Normaller dışa ve yukarı bakar ki gölge yumuşak olsun */
function dal(w: number, l: number, uv: UV, sark: number, bol = 4): G {
  const g = new THREE.PlaneGeometry(w, l, 2, bol).translate(0, l / 2, 0);
  const [p, a] = [g.getAttribute('position'), g.getAttribute('uv')];
  for (let i = 0; i < p.count; i++) {
    const [x, t] = [p.getX(i), p.getY(i) / l];
    a.setXY(i, uv[0] + a.getX(i) * (uv[2] - uv[0]), uv[1] + a.getY(i) * (uv[3] - uv[1]));
    p.setXYZ(i, x, p.getY(i) * (1 - 0.1 * t), -sark * l * t * t - Math.abs(x) * 0.28);
  }
  return g;
}
/** Normaller ağacın ortasından dışa */
function yumusak(g: G, y0: number, k = 1): G {
  const [p, n] = [g.getAttribute('position'), g.getAttribute('normal')];
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.set(p.getX(i) * k, (p.getY(i) - y0) * 0.35 + 0.9, p.getZ(i) * k).normalize();
    n.setXYZ(i, v.x, v.y, v.z);
  }
  return g;
}
export interface Bitki { cam: P[]; palmiye: P[]; tarh: P[][] }
export function bitkiler(): Bitki {
  const map = yaprakDokusu();
  const mat = new THREE.MeshLambertMaterial({ map, alphaTest: 0.42, side: THREE.DoubleSide });
  const govde = new THREE.MeshLambertMaterial({ vertexColors: true });
  const R = rasgele(21);
  const m4 = new THREE.Matrix4();
  const yerlestir = (g: G, yon: number, kalk: number, x: number, y: number, z: number) =>
    // Kart +y'ye uzanır: önce yatırılır, sonra yönüne çevrilir
    g.applyMatrix4(m4.makeRotationX(-Math.PI / 2 + kalk)).applyMatrix4(m4.makeRotationY(yon)).translate(x, y, z);
  // Çam: kat kat dal halkaları, tepeye doğru kısalır; aralarda gök görünür
  const l: G[] = [];
  for (let k = 0; k < 17; k++) {
    const t = k / 16;
    const boy = 1.95 * (1 - t) ** 0.7 + 0.55;
    const n = k < 11 ? 8 : 6;
    for (let i = 0; i < n; i++) {
      const b = boy * (0.78 + R() * 0.36);
      l.push(yerlestir(dal(b * 1.05, b, [0.008, 0.005, 0.37, 0.97], 0.22, 2), (i / n) * Math.PI * 2 + k * 0.83 + R() * 0.5, 0.05 + R() * 0.55 + t * 0.6, 0, 1.75 + k * 0.4 + R() * 0.35, 0));
    }
  }
  l.push(...[0, 1.57].map((a) => dal(0.9, 1.3, [0.008, 0.005, 0.37, 0.97], 0, 1).rotateY(a).translate(0, 8, 0)));
  const cam = [
    { geo: yumusak(mergeGeometries(l)!, 4), mat, golge: true },
    { geo: boya(new THREE.CylinderGeometry(0.03, 0.12, 8.2, 7, 1).translate(0, 4.1, 0), 0x3a3029), mat: govde },
  ];
  const y: G[] = [];
  for (let i = 0; i < 24; i++) y.push(yerlestir(dal(0.95, 2.1 + R() * 0.5, [0.383, 0.01, 0.617, 0.99], 0.42, 5), i * 2.4, 1.05 - (i / 23) * 1.25, 0, 4.75, 0));
  const hal = Array.from({ length: 13 }, (_, i) => boya(new THREE.CylinderGeometry(0.2 - i * 0.004, 0.165 - i * 0.003, 0.38, 8, 1, true).translate(0, 0.19 + i * 0.365, 0), 0x7a6650, 0.75 + (i % 2) * 0.2));
  const palmiye = [{ geo: yumusak(mergeGeometries(y)!, 4.2), mat, golge: true }, { geo: kat([...hal, boya(new THREE.SphereGeometry(0.27, 8, 6).translate(0, 4.75, 0), 0x6a5a3c)]), mat: govde }];
  // Tarh: 9 m boyunca ard arda üç sıra çiçek kartı (z boyunca)
  const tarh = [0, 1, 2, 3].map((r) => {
    const v: UV = [0.634, 1 - (r + 1) * 0.25 + 0.004, 0.995, 1 - r * 0.25 - 0.004];
    const s: G[] = [];
    for (let i = 0; i < 6; i++)
      for (const [x, h, e] of [[-0.24, 0.36, 0.3], [0, 0.44, -0.05], [0.24, 0.36, -0.35]]) {
        const g = new THREE.PlaneGeometry(1.52, h).translate(0, h / 2, 0);
        const a = g.getAttribute('uv');
        const cev = (i + (x > 0 ? 1 : 0)) % 2;
        for (let q = 0; q < a.count; q++) a.setXY(q, v[0] + (cev ? 1 - a.getX(q) : a.getX(q)) * (v[2] - v[0]), v[1] + a.getY(q) * (v[3] - v[1]));
        s.push(g.rotateX(e).rotateY(Math.PI / 2).translate(x, 0, -3.75 + i * 1.5));
      }
    const g = mergeGeometries(s)!;
    const n = g.getAttribute('normal');
    for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0);
    return [{ geo: g, mat }];
  });
  return { cam, palmiye, tarh };
}

// ------------------------------------------------------------------ Yan duvar resimleri
/** İki kare resim: ayçiçekleri; kiralık reklam duvarı */
export const duvarResmi = (aniso: number): THREE.CanvasTexture =>
  doku(2048, 1024, (c) => {
    const R = rasgele(9);
    const g = c.createLinearGradient(0, 0, 0, 1024);
    ['#9cc4d4', '#c4dadb', '#dfe4d2'].forEach((q, i) => g.addColorStop(i / 2, q));
    c.fillStyle = g;
    c.fillRect(0, 0, 1024, 1024);
    const cicek = (x: number, y: number, r: number) => {
      c.strokeStyle = '#4f7138';
      c.lineWidth = r * 0.16;
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(x + (R() - 0.5) * 60, (y + 1024) / 2, x + (R() - 0.5) * 30, 1030);
      c.stroke();
      for (let k = 0; k < 4; k++) {
        const [yy, s] = [y + r * 1.5 + k * r * 0.95, k % 2 ? 1 : -1];
        c.fillStyle = k % 2 ? '#5d8040' : '#48692f';
        c.beginPath();
        c.moveTo(x, yy);
        c.quadraticCurveTo(x + s * r * 0.7, yy - r * 0.7, x + s * r * 1.35, yy + r * 0.05);
        c.quadraticCurveTo(x + s * r * 0.6, yy + r * 0.35, x, yy);
        c.fill();
      }
      for (const [n, u, renk] of [[20, 1, '#c98a1e'], [18, 0.86, '#e2ac2c']] as const)
        for (let i = 0; i < n; i++) {
          c.save();
          c.translate(x, y);
          c.rotate((i / n) * Math.PI * 2 + u);
          c.fillStyle = renk;
          c.beginPath();
          c.ellipse(r * 0.66 * u, 0, r * 0.4 * u, r * 0.13, 0, 0, 7);
          c.fill();
          c.restore();
        }
      c.fillStyle = '#4a2c16';
      c.beginPath();
      c.arc(x, y, r * 0.42, 0, 7);
      c.fill();
      for (let i = 0; i < 90; i++) {
        const [a, q] = [i * 2.4, Math.sqrt(i / 90) * r * 0.4];
        c.fillStyle = i < 35 ? '#6d4a24' : '#2e1a0e';
        c.fillRect(x + Math.cos(a) * q - 2, y + Math.sin(a) * q - 2, r * 0.04, r * 0.04);
      }
    };
    for (let i = 0; i < 9; i++) cicek(60 + i * 118, 560 + (i % 3) * 40, 44);
    for (const [x, y, r] of [[130, 470, 92], [345, 330, 118], [585, 430, 104], [820, 300, 124], [950, 520, 88], [480, 640, 80], [720, 640, 84], [230, 690, 84]]) cicek(x, y, r);
    c.fillStyle = '#3f5c2c';
    for (let i = 0; i < 160; i++) {
      const x = R() * 1024;
      c.beginPath();
      c.moveTo(x - 14, 1024);
      c.lineTo(x + (R() - 0.5) * 40, 900 + R() * 60);
      c.lineTo(x + 14, 1024);
      c.fill();
    }
    // Reklam duvarı
    c.fillStyle = '#17384f';
    c.fillRect(1024, 0, 1024, 1024);
    c.fillStyle = '#e8b93a';
    c.fillRect(1024, 700, 1024, 16);
    const yaz = (t: string, y: number, b: number, r: string) => {
      c.font = `900 ${b}px 'Segoe UI', Arial, sans-serif`;
      c.fillStyle = r;
      c.fillText(t, 1536, y, 940);
    };
    yaz('BU DUVAR', 260, 190, '#ffffff');
    yaz('SENİN OLSUN', 480, 190, '#f2c544');
    yaz('Bulvardan geçen herkes görsün', 830, 66, '#d5e2ea');
    // Sıva dokusu, yağmur izi
    for (let i = 0; i < 12000; i++) {
      c.fillStyle = R() < 0.5 ? 'rgba(0,0,0,.05)' : 'rgba(255,255,255,.05)';
      c.fillRect(R() * 2048, R() * 1024, 3, 3);
    }
    for (let i = 0; i < 70; i++) {
      c.fillStyle = `rgba(60,50,40,${R() * 0.09})`;
      c.fillRect(R() * 2048, 0, 3 + R() * 12, 200 + R() * 700);
    }
  }, aniso);

// ------------------------------------------------------------------ Küçük eşyalar
const bir = <T>(f: () => T): (() => T) => {
  let v: T | undefined;
  return () => (v ??= f());
};
/** Kaldırım kenarındaki siyah döküm baba */
export const babaGeo = (): G => {
  const p = [[0.17, 0], [0.17, 0.06], [0.11, 0.15], [0.085, 0.24], [0.08, 0.55], [0.12, 0.6], [0.12, 0.65], [0.07, 0.71], [0.09, 0.82], [0.075, 0.9], [0.001, 0.95]].map(([x, y]) => new THREE.Vector2(x, y));
  return boya(new THREE.LatheGeometry(p, 9), 0x24272a);
};
/** Kuryenin arkasındaki kutu; yüzü oyunun kendi uydurma markası */
export const kuryeKutu = bir((): THREE.Mesh => {
  const map = doku(128, 128, (c) => {
    c.fillStyle = '#c8451c';
    c.fillRect(0, 0, 128, 128);
    c.fillStyle = '#fff3dc';
    c.font = "900 40px 'Segoe UI', Arial, sans-serif";
    c.fillText('SICAK', 64, 44, 112);
    c.fillText('PİDE', 64, 88, 112);
    c.strokeStyle = 'rgba(0,0,0,.35)';
    c.lineWidth = 5;
    c.strokeRect(3, 3, 122, 122);
  });
  const m = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.48, 0.48), new THREE.MeshLambertMaterial({ map }));
  m.castShadow = true;
  return m;
});
