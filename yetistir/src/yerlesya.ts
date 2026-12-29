/**
 * Her yerin kendi engelleri: Elma'nın kelle masası, Çarşı'nın tablası, Batıraman'ın varili, Kıra'nın arı kovanı...
 * Bir model yalnız bir yerde kullanılır (tablo: sim.ts KURLAR). Oyun yeri: +z koşana bakar, yükseklik metredir.
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { C, K, L, S, T, boya, kat, semsiye, teker, tente } from './bicim.ts';
import type { F, G } from './bicim.ts';
import { doku } from './bulvar.ts';
import { BEYAZ, KIRMIZI, SARI, SIYAH, kapiGeo } from './esya.ts';
import { cali, gulluk } from './site.ts';
import type { Kind } from './sim.ts';

/** Kenarı yuvarlak kutu */
const Y = (w: number, h: number, d: number, x: number, y: number, z: number, r: number, f?: F): G => boya(new RoundedBoxGeometry(w, h, d, 1, Math.min(w, h, d) * 0.16).translate(x, y, z), r, f);
/** Az yüzlü küre: onlarcası yan yana duranlar */
const N = (r: number, x: number, y: number, z: number, h: number, sx = 1, sy = 1, sz = 1): G => boya(new THREE.IcosahedronGeometry(r, 1).scale(sx, sy, sz).translate(x, y, z), h, (_, q) => 0.8 + Math.max(-0.3, Math.min(0.3, (q - y) / r / 3)));
/** x boyunca yatan silindir */
const X = (r: number, b: number, x: number, y: number, z: number, h: number, n = 14): G => boya(new THREE.CylinderGeometry(r, r, b, n).rotateZ(Math.PI / 2).translate(x, y, z), h, (_, q) => 0.84 + ((q - y) / r) * 0.2);
const sira = <R>(n: number, f: (i: number) => R): R[] => Array.from({ length: n }, (_, i) => f(i));
const iki = <R>(a: number, f: (x: number) => R): R[] => [f(-a), f(a)];
/** Yarığı koyu yeşil çizgili karpuz */
const karpuz = (r: number, x: number, y: number, z: number, don = 0): G => boya(new THREE.SphereGeometry(r, 14, 10).scale(1.14, 1, 1).rotateY(don).translate(x, y, z), 0x4f9a3c, (p, q, s) => (Math.sin(Math.atan2(s - z, q - y) * 7 + Math.sin((p - x) * 24) * 0.5) > 0.15 ? 0.42 : 1.1));
/** Karpuz dilimi yüzü koşana bakar */
const dilim = (r: number, x: number, y: number, z: number): G[] => [[r, 0x2f7a34, 0], [r * 0.93, 0xe9f0d0, 0.004], [r * 0.85, 0xe0342c, 0.008]].map(([a, h, d]) => boya(new THREE.CircleGeometry(a, 18).translate(x, y, z + d), h)).concat(sira(7, (i) => boya(new THREE.CircleGeometry(0.014, 5).translate(x + Math.cos(i * 0.9) * r * 0.5, y + Math.sin(i * 0.9) * r * 0.5, z + 0.012), 0x1c1410)));

// ------------------------------------------------------------------ Tabelalar
const YAZI: [string, string, string][] = [
  ['İŞKEMBE', '#1c5fae', '#ffffff'], ['KELLE PAÇA', '#a81f1c', '#fff3d8'], ['ÇİÇEK', '#2f6b45', '#fff6e0'], ['BÜFE', '#d8271e', '#ffffff'],
  ['DURAK', '#1650a4', '#ffffff'], ['KESTANE', '#4a2412', '#ffcf6a'], ['KARPUZ', '#1f6b35', '#ffffff'], ['GİŞE', '#b5141d', '#ffffff'],
  ['YARASALAR', '#121214', '#ff3b30'], ['FORMA 72', '#fbf8f0', '#c8141f'], ['ÇAY', '#8f1f1a', '#ffe9b8'], ['PAMUK ŞEKER', '#e85f9c', '#ffffff'],
  ['BAL', '#f2b705', '#3a2410'], ['PEYNİR', '#1c5fae', '#ffffff'], ['BATMAN', '#1c0d22', '#ffd76a'], ['İYİ AKŞAMLAR', '#101a3c', '#7fe3ff'],
  ['KİTAPLIK', '#24523a', '#fff3d8'], ['BAYRAK', '#b5141d', '#ffffff'], ['POSTA', '#f2b705', '#1c2a4a'], ['TESTİ', '#7a3a1c', '#ffe9c8'],
  ['BAHARAT', '#7a1f14', '#ffd76a'], ['AYAKKABI', '#1f5f9a', '#ffffff'], ['ŞAMPİYON', '#b5141d', '#ffd76a'], ['BAKIRCI', '#3a2014', '#ffb878'],
];
let levhaM: THREE.MeshBasicMaterial | undefined;
export const levhaMat = (): THREE.MeshBasicMaterial => (levhaM ??= new THREE.MeshBasicMaterial({
  color: 0xe4e0d8,
  map: doku('yerli', 1024, YAZI.length * 64, (c) => YAZI.forEach(([t, a, b], i) => {
    const [x, y] = [(i % 2) * 512, Math.floor(i / 2) * 128];
    c.fillStyle = a;
    c.fillRect(x, y, 512, 128);
    c.strokeStyle = b;
    c.lineWidth = 5;
    c.strokeRect(x + 9, y + 9, 494, 110);
    c.fillStyle = b;
    c.font = "900 92px 'Arial Black', 'Segoe UI Black', Arial, sans-serif";
    c.fillText(t, x + 256, y + 70, 460);
  }), 4),
}));
const SATIR = YAZI.length / 2;
/** Hangi engelin tabelası nerede: yazı, en, boy, x, y, z */
export const LEVHA: Partial<Record<Kind, [number, number, number, number, number, number][]>> = {
  iskembeci: [[0, 1.0, 0.25, 0, 0.36, 0.385]], kelleci: [[1, 1.0, 0.25, 0, 0.36, 0.385]], kitaplik: [[16, 1.2, 0.26, 0, 1.76, 0.335]], bayrakci: [[17, 1.4, 0.34, 0, 0.62, 0.42]], posta: [[18, 1.1, 0.26, 0, 1.92, 0.3]], kup: [[19, 0.8, 0.22, 0, 0.2, 0.5]],
  baharat: [[20, 1.4, 0.32, 0, 1.96, 0.06]], ayakkabi: [[21, 1.5, 0.3, 0, 1.98, 0.1]], kupa: [[22, 1.2, 0.3, 0, 0.42, 0.476]], bakirci: [[23, 1.4, 0.3, 0, 2.05, 0.0]],
  cicekci: [[2, 1.5, 0.34, 0, 2.05, 0.5]], bufe: [[3, 1.72, 0.4, 0, 2.2, 0.76]], durak: [[4, 1.84, 0.3, 0, 2.28, 0.63]],
  kestane: [[5, 1.5, 0.34, 0, 2.08, 0.5]], karpuzcu: [[6, 1.7, 0.38, 0, 2.05, 0.72]], gise: [[7, 1.6, 0.4, 0, 2.14, 0.66]],
  pankart: [[8, 1.94, 0.86, 0, 2.05, 0.06]], formaci: [[9, 1.6, 0.36, 0, 2.18, 0.42]], cayci: [[10, 1.3, 0.34, 0, 0.6, 0.47]],
  pamukcu: [[11, 1.5, 0.32, 0, 0.72, 0.46]], kovan: [[12, 0.62, 0.22, -0.46, 0.42, 0.5], [12, 0.62, 0.22, 0.46, 1.16, 0.5]],
  isikkemer: [[14, 1.94, 0.56, 0, 1.78, 0.1]], ledpano: [[14, 1.68, 0.62, 0, 1.72, 0.16], [15, 1.68, 0.42, 0, 1.12, 0.16]],
};
export function levhaYuz(k: Kind, l = LEVHA[k]!): G {
  return kat(l.map(([i, w, h, x, y, z]) => {
    const g = new THREE.PlaneGeometry(w, h);
    const u = g.getAttribute('uv');
    for (let n = 0; n < u.count; n++) u.setXY(n, ((i % 2) + 0.01 + u.getX(n) * 0.98) / 2, 1 - (Math.floor(i / 2) + 0.98 - u.getY(n) * 0.96) / SATIR);
    return g.toNonIndexed().translate(x, y, z);
  }));
}

// ------------------------------------------------------------------ Modeller
const AHSAP = [0x9a6b3c, 0x8a5c32, 0xa87a48];
/** Tahta tezgâh gövdesi: önü çıtalı */
const sandik = (w: number, h: number, d: number, renk = AHSAP): G[] => [K(w, 0.06, d, 0, h, 0, renk[2]), ...sira(4, (i) => K(w, h / 4 - 0.025, 0.04, 0, (i + 0.5) * (h / 4), d / 2 - 0.02, renk[i % 2])), ...iki(w / 2 - 0.05, (x) => K(0.08, h, d - 0.02, x, h / 2, 0, renk[1]))];
const direk = (x: number, z: number, h: number, renk = 0x6b4a2e): G => K(0.07, h, 0.07, x, h / 2, z, renk);
/** Meyve yığını: basamak basamak yükselir */
const yigin = (w: number, y0: number, z0: number, r: number, renk: (k: number, i: number) => number): G[] => sira(4, (k) => sira(Math.floor(w / (r * 2.05)), (i) => N(r, -w / 2 + r + i * r * 2.05 + (k % 2) * r * 0.6, y0 + k * r * 1.25, z0 - k * r * 1.5, renk(k, i)))).flat();

// ---- Elma Sokağı'nın malları: temizlenmiş kelle, paça, işkembe, bumbar
const KREM = [0xeadfc6, 0xe0d0b0, 0xf0e8d4];
/** Petek gibi pütürlü yüz */
const petek: F = (x, y, z) => 0.86 + 0.16 * Math.sin(x * 62 + z * 20) * Math.sin(y * 58 + z * 48);
const az = (r: number, x: number, y: number, z: number, h: number, sx = 1, sy = 1, sz = 1): G => boya(new THREE.SphereGeometry(r, 7, 5).scale(sx, sy, sz).translate(x, y, z), h, (_, q) => 0.9 + Math.max(-0.22, Math.min(0.2, ((q - y) / r) * 0.24)));
/** Ütülenmiş kuzu kellesi; yüzü +z'ye, don kadar dönük. y: oturduğu yer */
const kelle = (x: number, y: number, z: number, o = 1, i = 0, don = 0): G[] => {
  const h = [0xd9a878, 0xc98f5e, 0xe0b88c][i % 3];
  return [az(0.105, 0, 0.1, -0.04, h, 0.92, 0.95, 1.1), az(0.07, 0, 0.07, 0.1, h, 0.86, 0.82, 1.5), az(0.032, 0, 0.075, 0.195, 0x8a5a44, 1.25, 0.8, 0.7), ...iki(0.06, (q) => az(0.017, q, 0.125, 0.05, 0x2a1c18)), ...[-1, 1].map((q) => boya(new THREE.SphereGeometry(0.05, 6, 4).scale(1.35, 0.4, 0.7).rotateZ(q * -0.5).translate(q * 0.13, 0.125, -0.06), 0xc48a62))].map((g) => g.scale(o, o, o).rotateY(don).translate(x, y, z));
};
const paca = (x: number, y: number, z: number, i: number): G[] => [boya(new THREE.CylinderGeometry(0.03, 0.036, 0.24, 6).rotateX(Math.PI / 2).translate(x, y + 0.03, z), i % 2 ? 0xe0b88c : 0xd4a274), az(0.042, x, y + 0.03, z + 0.13, 0x5a4034, 1, 0.8, 0.8)];
/** Katlanıp istiflenmiş işkembe */
const katIskembe = (x: number, y: number, z: number, r: number, i: number): G => boya(new THREE.SphereGeometry(r, 9, 6).scale(1, 0.34, 1.35).rotateY((i % 3) * 0.3 - 0.3).translate(x, y + 0.02, z), KREM[i % 3], petek);
/** Askıdan sarkan bütün işkembe: altı torba */
const askiIskembe = (x: number, y: number, z: number, boy: number): G => boya(new THREE.LatheGeometry([[0.02, 0], [0.05, -0.12], [0.075, -0.4], [0.115, -0.74], [0.09, -0.94], [0, -1]].map(([r, q]) => new THREE.Vector2(r, q * boy)).reverse(), 9).scale(1, 1, 0.6).translate(x, y, z), KREM[0], petek);
const bumbar = (x: number, y: number, z: number, boy: number, i: number): G[] => [-0.032, 0.032].map((q) => boya(new THREE.CapsuleGeometry(0.036, boy - 0.07, 2, 6).translate(x + q, y - boy / 2, z + q), [0xd9b08a, 0xe2c09c, 0xcf9f74][i % 3], (_, k) => 0.88 + 0.12 * Math.sin(k * 40)));
/** Plastik leğen: suyun içinde temizlenmiş işkembe */
const legenler = (x: number, y: number, z: number, r: number, renk: number, i: number): G[] => [L([[0, 0], [r * 0.76, 0], [r * 0.96, 0.27], [r * 1.04, 0.28], [r * 1.02, 0.31], [r * 0.9, 0.3], [r * 0.88, 0.23]].map(([p, q]) => [p, q] as [number, number]), renk, 18, (_, q) => 0.78 + q * 0.9).translate(x, y, z), C(r * 0.9, r * 0.9, 0.01, x, y + 0.24, z, 0xa9cbd2, 18), ...[0, 1, 2].map((k) => boya(new THREE.SphereGeometry(r * 0.46, 9, 6).scale(1, 0.62, 1).translate(x + Math.cos(k * 2.1 + i) * r * 0.36, y + 0.29 + k * 0.03, z + Math.sin(k * 2.1 + i) * r * 0.36), KREM[(k + i) % 3], petek))];
/** Dükkân önünün alçak, beyaz masası: diz boyu, önünde tabelası */
const masa = (renk: number): G[] => [K(1.56, 0.05, 0.76, 0, 0.6, 0, 0xf2f2ee), K(1.5, 0.32, 0.03, 0, 0.36, 0.36, renk), ...[-0.72, 0.72].flatMap((x) => [-0.32, 0.32].map((z) => K(0.05, 0.6, 0.05, x, 0.3, z, 0xe4e8e9))), ...iki(0.77, (x) => K(0.03, 0.1, 0.76, x, 0.65, 0, 0xc9d0d3)), K(1.56, 0.1, 0.03, 0, 0.65, -0.37, 0xc9d0d3)];
/** Dört tekerlekli satıcı arabası: mavi örtüsü yanlardan sarkar. Üstü 0,92 m */
const arabaGovde = (w: number, d: number): G[] => {
  const kat2: F = (x, y, z) => 0.84 + 0.2 * Math.sin((x + z) * 22) * (1.1 - y);
  const l: G[] = [K(w, 0.06, d, 0, 0.89, 0, 0x2a66b0)];
  for (const [en, ry, uz] of [[w, 0, d / 2], [w, Math.PI, d / 2], [d, Math.PI / 2, w / 2], [d, -Math.PI / 2, w / 2]] as const) l.push(boya(new THREE.PlaneGeometry(en, 0.52, 14, 1).translate(0, 0.65, uz + 0.005).rotateY(ry), 0x2b6cc0, kat2));
  for (const x of [-w / 2 + 0.16, w / 2 - 0.16]) for (const z of [-d / 2 + 0.24, d / 2 - 0.24]) l.push(boya(new THREE.CylinderGeometry(0.22, 0.22, 0.09, 14).rotateZ(Math.PI / 2).translate(x, 0.22, z), 0x24262a), boya(new THREE.CylinderGeometry(0.11, 0.11, 0.1, 10).rotateZ(Math.PI / 2).translate(x, 0.22, z), 0xc9d0d3), K(0.05, 0.36, 0.05, x, 0.55, z, 0x6b4a2e));
  l.push(K(w - 0.2, 0.05, 0.05, 0, 0.42, d / 2 - 0.2, 0x6b4a2e));
  return l;
};
/** Satıcısı az ileride duran uzun tablanın malı */
const TABLA_MAL = [[0xb3222c, 0xe3c53a], [0x8fb83a, 0xc8302a], [0xf0dc5a, 0x7fae3a]];
export const TABLA_TUR = TABLA_MAL.length;
export const tablaGeo = (t: number): G => {
  const l = arabaGovde(1.8, 2.44);
  for (let k = 0; k < 3; k++) for (const x of [-0.45, 0.45]) {
    const z = -0.8 + k * 0.8;
    const h = TABLA_MAL[t][(k + (x > 0 ? 1 : 0)) % 2];
    l.push(K(0.84, 0.24, 0.74, x, 1.04, z, 0x23262a), K(0.86, 0.05, 0.76, x, 1.1, z, 0x3a3f44));
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) l.push(boya(new THREE.SphereGeometry(0.11, 6, 4).translate(x - 0.3 + i * 0.2, 1.21 + ((i + j) % 2) * 0.02, z - 0.27 + j * 0.18), h, (_, q) => 0.62 + (q - 1.1) * 2.1));
  }
  return kat(l);
};
/** Elma'da her dükkânın önüne konan mallar (yol kenarı, engel değil): kelle masası, işkembe leğenleri, peynir bidonları. Yüzleri +z */
const kucukBidon = (x: number, z: number, y: number, renk: number): G[] => [L([[0, 0], [0.2, 0], [0.225, 0.05], [0.225, 0.46], [0.18, 0.54], [0, 0.54]], renk, 11).translate(x, y, z), C(0.17, 0.17, 0.07, x, y + 0.57, z, 0xf2f2ec, 10)];
export const DUKKAN_ONU: Record<'kelle' | 'iskembe' | 'peynir', () => G> = {
  kelle: () => kat([K(1.5, 0.05, 0.66, 0, 0.8, 0, 0xf2f2ee), K(1.5, 0.26, 0.02, 0, 0.66, 0.33, 0xb3201a), ...iki(0.7, (x) => K(0.05, 0.8, 0.6, x, 0.4, 0, 0xdfe3e4)), ...sira(3, (i) => K(0.4, 0.22, 0.5, -0.46 + i * 0.46, 0.16, 0, 0xf2c230)), ...sira(4, (i) => kelle(-0.54 + i * 0.36, 0.83, 0.06, 1.05, i)).flat()]),
  iskembe: () => kat([K(1.5, 0.3, 0.7, 0, 0.15, 0, 0x8a5c32), ...legenler(-0.4, 0.3, 0, 0.31, 0x1c5fae, 0), ...legenler(0.38, 0.3, 0, 0.31, 0xc8281f, 1), ...sira(3, (i) => katIskembe(0, 0.36 + i * 0.09, 0.1, 0.13, i))]),
  peynir: () => kat([...kucukBidon(-0.5, 0, 0, 0x1c5fae), ...kucukBidon(0, 0.08, 0, 0x2f78c4), ...kucukBidon(0.5, 0, 0, 0xf0ede4), ...kucukBidon(-0.24, -0.02, 0.61, 0x2f78c4), ...kucukBidon(0.26, -0.02, 0.61, 0x1c5fae)]),
};

export const YERLI: Partial<Record<Kind, () => G>> = {
  // ---- Elma Sokağı: peynirci ve mumbarcı sokağı
  teneke: () => kat(sira(5, (i) => {
    const [x, h] = [-0.78 + i * 0.39, 0.7 + (i % 2) * 0.08];
    return [Y(0.36, h, 0.36, x, h / 2, 0, 0xdfe3e4), K(0.368, h * 0.44, 0.368, x, h * 0.46, 0, i % 2 ? 0x1c5fae : 0x2f8f4a), C(0.12, 0.12, 0.03, x, h + 0.012, 0, 0xb9c0c3, 14), T([[x - 0.09, h + 0.02, 0], [x, h + 0.09, 0], [x + 0.09, h + 0.02, 0]], 0.012, 0x8d9497)];
  }).flat()),
  bidon: () => {
    // Dükkân önündeki mavi peynir bidonları: önde üç, arkada iki, üstlerinde iki
    const l: G[] = [K(1.6, 0.06, 0.9, 0, 0.03, 0, AHSAP[1])];
    const b = (x: number, y: number, z: number, h: number) => l.push(...kucukBidon(0, 0, 0, h).map((g) => g.scale(1.12, 1.02, 1.12).translate(x, y, z)), boya(new THREE.TorusGeometry(0.25, 0.014, 5, 16).rotateX(Math.PI / 2).translate(x, y + 0.36, z), 0xf2f2ec));
    [-0.53, 0, 0.53].forEach((x, i) => b(x, 0.06, 0.2, [0x1c5fae, 0xf0ede4, 0x2f78c4][i]));
    for (const x of [-0.27, 0.27]) b(x, 0.06, -0.22, 0x1c5fae), b(x, 0.68, -0.02, x < 0 ? 0x2f78c4 : 0x1c5fae);
    return kat(l);
  },
  legen: () => kat([K(1.9, 0.1, 0.62, 0, 0.05, 0, AHSAP[1]), ...sira(3, (i) => legenler(-0.62 + i * 0.62, 0.1, 0, 0.3, [0xc8281f, 0x1c5fae, 0x2f8f4a][i], i)).flat()]),
  mumbar: () => {
    // Askıda bumbar demetleri ve sarkan işkembe
    const l: G[] = [kapiGeo().clone(), X(0.025, 2.0, 0, 2.62, 0, 0xb9c0c3, 8)];
    for (let i = 0; i < 10; i++) l.push(...(i % 3 === 1 ? [askiIskembe(-0.85 + i * 0.19, 2.6, 0, 0.95)] : bumbar(-0.85 + i * 0.19, 2.6, 0, 0.9 + (i % 2) * 0.14, i)));
    return kat(l);
  },
  kelleci: () => {
    // Alçak masada sıra sıra temizlenmiş kelle, önünde paça
    const l = masa(0xb3201a);
    for (let k = 0; k < 2; k++) for (let i = 0; i < 4; i++) l.push(...kelle(-0.55 + i * 0.37, 0.63 + k * 0.16, 0.08 - k * 0.3, 1.2, i + k));
    l.push(K(1.44, 0.16, 0.3, 0, 0.7, -0.2, 0xe8ebec));
    for (let i = 0; i < 7; i++) l.push(...paca(-0.6 + i * 0.2, 0.63, 0.27, i));
    return kat(l);
  },
  iskembeci: () => {
    // Alçak masada kat kat yıkanmış işkembe, yanında leğende bekleyeni
    const l = masa(0x1c5fae);
    for (let i = 0; i < 2; i++) for (let k = 0; k < 4 - i; k++) l.push(katIskembe(-0.54 + i * 0.42, 0.65 + k * 0.09, 0.02, 0.2, i * 5 + k));
    l.push(...legenler(0.42, 0.62, 0.02, 0.3, 0xc8281f, 3));
    return kat(l);
  },
  // ---- Alo Tevşo Çarşısı
  karpuz: () => kat([K(1.9, 0.14, 0.7, 0, 0.07, 0, AHSAP[0]), ...sira(4, (i) => karpuz(0.24, -0.7 + i * 0.47, 0.36, 0.02, i)), ...sira(3, (i) => karpuz(0.22, -0.47 + i * 0.47, 0.72, -0.04, i * 2 + 1)), ...dilim(0.2, 0.7, 0.8, 0.1)]),
  sebzekasa: () => {
    // Yere dizilmiş tahta kasalarda patlıcan, biber, salatalık
    const l: G[] = [];
    [[0x4a2358, 0x5c2c6e], [0x3f8a2c, 0x57a33e], [0xc8281f, 0xa81f1c]].forEach(([a, b], i) => {
      const x = -0.64 + i * 0.64;
      l.push(K(0.6, 0.04, 0.6, x, 0.06, 0, AHSAP[0]), ...[0.14, 0.27, 0.4].flatMap((y) => [K(0.6, 0.1, 0.03, x, y, 0.29, AHSAP[i % 3]), K(0.6, 0.1, 0.03, x, y, -0.29, AHSAP[1]), ...iki(0.29, (q) => K(0.03, 0.1, 0.58, x + q, y, 0, AHSAP[2]))]));
      for (let k = 0; k < 3; k++) for (let j = 0; j < 4 - k; j++) l.push(boya(new THREE.CapsuleGeometry(0.062, 0.2, 3, 8).rotateX(Math.PI / 2 - 0.25).rotateY((j - 1.5) * 0.18).translate(x - 0.2 + k * 0.066 + j * 0.135, 0.47 + k * 0.1, 0.08 - k * 0.05), (j + k) % 2 ? a : b, (_, y) => 0.7 + (y - 0.4) * 1.1), N(0.03, x - 0.2 + k * 0.066 + j * 0.135, 0.5 + k * 0.1, 0.24 - k * 0.05, 0x3f6b2c));
    });
    return kat(l);
  },
  tablaci: () => {
    // Pazarcının dört tekerlekli arabası: mavi örtü, tepeleme nar ve ayva, terazi, solgun şemsiye
    const l = arabaGovde(1.8, 1.16);
    l.push(...yigin(0.84, 0.98, 0.42, 0.095, () => 0xb3222c).map((g) => g.translate(-0.43, 0, 0)), ...yigin(0.84, 0.98, 0.42, 0.095, (k) => (k % 2 ? 0xe8cf48 : 0xd9ba34)).map((g) => g.translate(0.43, 0, 0)));
    l.push(...semsiye(2.24, 1.2, 0x2f78c4, 0xf4f1e8), C(0.025, 0.025, 1.4, 0, 1.55, -0.34, 0xd8d3c6, 7));
    return kat(l);
  },
  yesillikci: () => {
    // Yeşillik arabası: lahana, marul, demet demet maydanoz ve turp; üstünde gerili eski branda
    const l = arabaGovde(1.8, 1.16);
    for (let k = 0; k < 2; k++) for (let i = 0; i < 4 - k; i++) l.push(S(0.17, -0.7 + k * 0.17 + i * 0.35, 1.06 + k * 0.23, -0.3, k ? 0xdfe8c4 : 0xc6dba0, 1.05, 0.88, 1, (x, y, z) => 0.86 + 0.16 * Math.sin(Math.atan2(z + 0.3, x) * 9 + y * 20)));
    for (let i = 0; i < 6; i++) l.push(cali(0.26, 0.26, 0.34, 40 + i, 0.08, 0.05).translate(-0.7 + i * 0.28, 0.96, 0.06));
    for (let i = 0; i < 8; i++) l.push(boya(new THREE.ConeGeometry(0.1, 0.26, 7).rotateX(-1.25).translate(-0.74 + i * 0.21, 1.0, 0.4), i % 2 ? 0x3f8a34 : 0x57a33e), N(0.05, -0.74 + i * 0.21, 0.98, 0.55, i % 2 ? 0xd43a5a : 0xf4f1e8, 1, 1, 1.3));
    for (const x of [-0.84, 0.84]) l.push(direk(x, -0.5, 2.3), direk(x, 0.5, 2.12));
    const b = new THREE.PlaneGeometry(2.0, 1.36, 8, 4).rotateX(-Math.PI / 2 + 0.17).translate(0, 2.26, 0);
    const p = b.getAttribute('position');
    for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) - 0.1 * Math.cos((p.getX(i) / 2) * Math.PI));
    b.computeVertexNormals();
    l.push(boya(b, 0xd9cfb8), K(2.0, 0.13, 0.02, 0, 2.08, 0.67, 0x2f78c4));
    return kat(l);
  },
  // ---- Gülistan: çiçekçi ve butik caddesi
  cicek: () => kat([Y(1.92, 0.42, 0.56, 0, 0.21, 0, 0xe6ddca), K(1.8, 0.05, 0.46, 0, 0.42, 0, 0x4a3524), ...sira(6, (i) => gulluk(0.2, 11, 60 + i, [[0x8a4fc4, 0xb58ae0], [0xf5c22a, 0xffe07a], [0xffffff, 0xf0e4f8]][i % 3]).map((g) => g.scale(1.1, 1.25, 1).translate(-0.78 + i * 0.312, 0.42, 0))).flat()]),
  boyaci: () => {
    // Ayakkabı boyacısının pirinç sandığı: boy boy şişeler, ayak basacağı yer, iki alçak tabure
    const PIRINC = [0xc9952e, 0xe8c25a, 0xb07a24];
    const l: G[] = [Y(1.06, 0.4, 0.44, 0, 0.27, 0, PIRINC[0], (x, y) => 0.88 + 0.14 * Math.sin(x * 46) * Math.sin(y * 52)), K(1.1, 0.05, 0.48, 0, 0.49, 0, PIRINC[1]), K(1.1, 0.06, 0.48, 0, 0.09, 0, PIRINC[1]), ...iki(0.5, (x) => S(0.05, x, 0.55, 0.2, PIRINC[1]))];
    for (let i = 0; i < 7; i++) l.push(C(0.045, 0.055, 0.17, -0.42 + i * 0.14, 0.6, -0.12, [0x1c1410, 0x6b3a1c, 0x8a1f1a, 0xf0ede4, 0x22304e, 0xa8682c, 0x1c1410][i], 9), S(0.045, -0.42 + i * 0.14, 0.71, -0.12, PIRINC[1]));
    l.push(K(0.1, 0.1, 0.12, 0, 0.56, 0.1, PIRINC[2]), Y(0.13, 0.05, 0.32, 0, 0.63, 0.1, PIRINC[2]));
    for (const x of [-0.76, 0.76]) l.push(Y(0.34, 0.07, 0.34, x, 0.42, 0, x < 0 ? 0xc8281f : 0x1f7a8c), ...[-0.12, 0.12].flatMap((a) => [-0.12, 0.12].map((b) => K(0.045, 0.4, 0.045, x + a, 0.2, b, AHSAP[1]))));
    for (const x of [0.69, 0.83]) l.push(Y(0.1, 0.07, 0.28, x, 0.49, 0.02, 0x3a2014), Y(0.09, 0.08, 0.13, x, 0.54, -0.05, 0x4a2a1a));
    return kat(l);
  },
  cicekci: () => {
    const l: G[] = [];
    // Üç basamaklı tezgâhta kova kova çiçek
    for (let k = 0; k < 3; k++) {
      l.push(K(1.76, 0.05, 0.34, 0, 0.28 + k * 0.38, 0.34 - k * 0.32, AHSAP[k]), ...iki(0.84, (x) => K(0.06, 0.28 + k * 0.38, 0.3, x, 0.14 + k * 0.19, 0.34 - k * 0.32, AHSAP[1])));
      for (let i = 0; i < 4; i++) {
        const [x, y, z] = [-0.66 + i * 0.44, 0.3 + k * 0.38, 0.34 - k * 0.32];
        l.push(C(0.15, 0.11, 0.24, x, y + 0.12, z, [0x4f8fb8, 0xdadfe0][(i + k) % 2], 12), ...gulluk(0.17, 15, i * 7 + k, [[0xf5c22a, 0xffdf6e], [0xffffff, 0xf4eef8], [0x9a5fd0, 0xc49aec], [0xff9a5a, 0xffc79a]][(i + k * 3) % 4]).map((g) => g.translate(x, y + 0.2, z)));
      }
    }
    l.push(...iki(0.86, (x) => direk(x, -0.44, 2.3, 0x2f6b45)), ...iki(0.86, (x) => K(0.05, 0.05, 0.96, x, 2.25, 0.02, 0x2f6b45)), K(1.62, 0.42, 0.04, 0, 2.05, 0.475, 0x24523a));
    return kat([...l, ...tente(1.86, 1.1, 2.3, 0x2f7a50, 0xf4ecd8)]);
  },
  manken: () => {
    // Butiğin kapı önü: elbiseli iki manken ve arkasında askı
    const l: G[] = [Y(1.84, 0.16, 1.0, 0, 0.08, 0, 0xf0ebe2), ...iki(0.84, (x) => K(0.05, 2.0, 0.05, x, 1.1, -0.36, 0xc9a24a)), K(1.72, 0.05, 0.05, 0, 2.08, -0.36, 0xc9a24a)];
    [[-0.46, 0x1f7a8c], [0.46, 0x5a3a9a]].forEach(([x, h]) => {
      l.push(L([[0, 0.3], [0.38, 0.3], [0.34, 0.5], [0.22, 0.9], [0.145, 1.1], [0.2, 1.32], [0.17, 1.46], [0.06, 1.52], [0, 1.52]].map(([r, y]) => [r, y + 0.1] as [number, number]), h, 22, (p, y, z) => 0.82 + 0.28 * Math.sin(Math.atan2(z, p) * 9) * (y < 1.1 ? 1 : 0.2)).translate(x, 0, 0.12));
      l.push(boya(new THREE.TorusGeometry(0.155, 0.028, 6, 18).rotateX(Math.PI / 2).translate(x, 1.2, 0.12), 0xe6c25a), C(0.045, 0.055, 0.14, x, 1.68, 0.12, 0xead9c6), S(0.105, x, 1.84, 0.12, 0xead9c6, 0.9, 1.2, 1), C(0.03, 0.03, 0.3, x, 0.28, 0.12, 0x8d9497));
      for (const s of [-1, 1]) l.push(T([[x + s * 0.17, 1.52, 0.12], [x + s * 0.27, 1.25, 0.16], [x + s * 0.2, 1.0, 0.28]], 0.038, 0xead9c6));
    });
    for (let i = 0; i < 9; i++) l.push(boya(new THREE.CylinderGeometry(0.05, 0.16, 0.95, 8).scale(0.6, 1, 1).translate(-0.7 + i * 0.175, 1.52, -0.36), [0xd98a3a, 0x3f7f5a, 0xe6d8c0, 0x7a3f7f, 0x2f5f9a][i % 5]));
    return kat(l);
  },
  // ---- Atatürk Bulvarı (gündüz)
  saksi: () => kat([...iki(0.5, (x) => [L([[0, 0], [0.34, 0], [0.46, 0.36], [0.46, 0.44], [0.38, 0.44], [0.36, 0.38], [0, 0.38]], 0xd3cbbb, 22).translate(x, 0, 0), ...gulluk(0.3, 26, x > 0 ? 81 : 82, x > 0 ? [0xff8a3a, 0xffd23a] : [0xe85f9c, 0xffb8d6]).map((g) => g.scale(1.1, 0.95, 1.1).translate(x, 0.36, 0))]).flat()]),
  durak: () => {
    // Şehir içi durağı: cam arkalık, bank, yanda ışıklı pano
    const l: G[] = [Y(1.96, 0.12, 1.3, 0, 2.18, 0, 0x1650a4), K(1.9, 0.1, 1.24, 0, 0.05, 0, 0xb9b4a8)];
    for (const x of [-0.92, 0.92]) for (const z of [-0.55, 0.55]) l.push(C(0.04, 0.04, 2.1, x, 1.1, z, 0x3b4650, 8));
    l.push(K(1.76, 1.5, 0.03, 0, 1.25, -0.55, 0x9fc6d8), K(1.8, 0.05, 0.05, 0, 0.5, -0.54, 0x3b4650), K(1.8, 0.05, 0.05, 0, 2.0, -0.54, 0x3b4650), ...sira(3, (i) => K(1.5, 0.045, 0.1, 0, 0.52, -0.38 + i * 0.12, AHSAP[2])), ...iki(0.6, (x) => K(0.05, 0.5, 0.32, x, 0.27, -0.26, 0x3b4650)));
    l.push(K(0.06, 1.5, 0.9, 0.92, 1.15, 0, 0x22303c), K(0.07, 1.32, 0.76, 0.9, 1.15, 0, 0xf2b705), K(0.075, 0.5, 0.6, 0.895, 1.3, 0, 0xd8271e), K(1.96, 0.34, 0.05, 0, 2.28, 0.6, 0x12418a));
    return kat(l);
  },
  bufe: () => {
    // Köşe büfesi: camekânda çikolata, gofret, içecek; önünde gazetelik
    const l: G[] = [Y(1.84, 0.84, 1.3, 0, 0.42, 0, 0xd8271e), K(1.86, 0.08, 1.34, 0, 0.86, 0, 0xf0ede4), Y(1.84, 0.42, 1.3, 0, 2.2, 0, 0xa81a14), ...iki(0.88, (x) => K(0.08, 1.2, 1.28, x, 1.45, 0, 0xf0ede4)), K(1.7, 1.12, 0.05, 0, 1.45, -0.5, 0x5a4636)];
    const R = [0xf2b705, 0x1c5fae, 0xd01f1c, 0x2f8f4a, 0x7a3fa0, 0xf08a24, 0xe6e0d0];
    for (let k = 0; k < 3; k++) {
      l.push(K(1.68, 0.03, 0.5, 0, 0.96 + k * 0.33, -0.1 - k * 0.1, 0xd8d3c8));
      for (let i = 0; i < 9; i++) l.push(k === 1 ? C(0.055, 0.055, 0.22, -0.7 + i * 0.175, 1.08 + k * 0.33, 0.05 - k * 0.1, R[(i * 3 + k) % 7], 9) : K(0.14, 0.2, 0.14, -0.7 + i * 0.175, 1.07 + k * 0.33, 0.05 - k * 0.1, R[(i + k * 2) % 7]));
    }
    // Öne eğik çizgili gölgelik, gazeteler
    for (let i = 0; i < 9; i++) l.push(boya(new THREE.BoxGeometry(0.206, 0.03, 0.5).rotateX(0.55).translate(-0.824 + i * 0.206, 1.9, 0.82), i % 2 ? BEYAZ : KIRMIZI));
    for (let i = 0; i < 4; i++) l.push(K(0.36, 0.48, 0.03, -0.63 + i * 0.42, 0.46, 0.67, 0xf4f1e8), K(0.32, 0.08, 0.034, -0.63 + i * 0.42, 0.62, 0.67, R[(i * 2) % 7]), K(0.3, 0.16, 0.034, -0.63 + i * 0.42, 0.44, 0.67, 0x8d9aa4));
    return kat(l);
  },
  // ---- Turgut Özal Bulvarı (akşam): her şey ışıklı
  isikpano: () => kat([Y(1.92, 0.56, 0.24, 0, 0.32, -0.04, 0x191a24), ...iki(0.8, (x) => K(0.14, 0.1, 0.6, x, 0.05, 0, 0x33363a))]),
  isikkemer: () => kat([kapiGeo().clone(), K(2.0, 0.64, 0.12, 0, 1.78, 0, 0x191020), ...sira(5, (i) => T([[-0.98 + i * 0.4, 2.66, 0], [-0.78 + i * 0.4, 2.42, 0.04], [-0.58 + i * 0.4, 2.66, 0]], 0.01, 0x2a2623))]),
  kestane: () => {
    // Kestane mangalı: kor, delikli tava, külahlar, fener
    const l: G[] = [Y(1.6, 0.5, 0.86, 0, 0.66, 0, 0x6e2a18), K(1.68, 0.06, 0.94, 0, 0.94, 0, 0xc9a24a), ...teker(-0.84, 0.05, 0.36), ...teker(0.84, 0.05, 0.36), C(0.48, 0.42, 0.16, -0.24, 1.04, 0, 0x2b2c2e, 20)];
    for (let i = 0; i < 26; i++) l.push(N(0.06, -0.24 + Math.cos(i * 2.4) * 0.078 * Math.sqrt(i), 1.15 + (i < 8 ? 0.06 : 0), Math.sin(i * 2.4) * 0.078 * Math.sqrt(i), i % 5 === 1 ? 0xe8c88a : 0x6b3216, 1, 0.8, 1));
    for (let i = 0; i < 6; i++) l.push(boya(new THREE.ConeGeometry(0.085, 0.26, 9).rotateX(Math.PI).translate(0.4 + (i % 3) * 0.16, 1.1, -0.18 + Math.floor(i / 3) * 0.3), 0xf0e6cc), N(0.05, 0.4 + (i % 3) * 0.16, 1.24, -0.18 + Math.floor(i / 3) * 0.3, 0x6b3216));
    l.push(...iki(0.76, (x) => direk(x, -0.38, 2.2, 0xc9a24a)), K(1.6, 0.42, 0.05, 0, 2.08, 0.46, 0x33180c), ...iki(0.76, (x) => K(0.05, 0.05, 0.86, x, 2.2, 0.04, 0xc9a24a)));
    return kat([...l, ...tente(1.76, 1.04, 2.26, 0x8a2f1c, 0xe8c25a)]);
  },
  ledpano: () => kat([Y(1.9, 1.86, 0.26, 0, 1.42, 0, 0x14151c), Y(1.7, 0.46, 0.5, 0, 0.23, 0, 0x3a3d44), K(1.72, 0.05, 0.54, 0, 0.47, 0, 0xf2b705)]),
  // ---- İstiklal Parkı
  bank: () => {
    const l = [...sira(3, (i) => Y(1.9, 0.05, 0.14, 0, 0.44, 0.16 - i * 0.16, AHSAP[i])), ...sira(3, (i) => Y(1.9, 0.12, 0.045, 0, 0.6 + i * 0.145, -0.3 - i * 0.035, AHSAP[(i + 1) % 3]))];
    for (const x of [-0.74, 0.74]) l.push(T([[x, 0.02, 0.28], [x, 0.4, 0.2], [x, 0.42, -0.24], [x, 0.98, -0.4]], 0.035, 0x1f4a34, 14), T([[x, 0.02, -0.34], [x, 0.42, -0.24]], 0.035, 0x1f4a34), T([[x, 0.42, 0.2], [x, 0.66, 0.16], [x, 0.68, -0.28]], 0.028, 0x1f4a34, 12));
    return kat(l);
  },
  cardak: () => {
    // Ahşap kamelya: kiremit rengi külah çatı, içinde masa
    const l: G[] = [K(1.86, 0.12, 1.5, 0, 0.06, 0, AHSAP[1])];
    for (const x of [-0.84, 0.84]) for (const z of [-0.66, 0.66]) l.push(direk(x, z, 1.8, AHSAP[0]));
    for (let k = 0; k < 6; k++) l.push(boya(new THREE.CylinderGeometry(1.32 - (k + 1) * 0.2, 1.36 - k * 0.2, 0.13, 4, 1, k < 5).rotateY(Math.PI / 4).scale(1, 1, 0.84).translate(0, 1.84 + k * 0.115, 0), k % 2 ? 0xb8482c : 0xcf5a36));
    for (const x of [-0.84, 0.84]) l.push(K(0.05, 0.06, 1.3, x, 0.72, 0, AHSAP[2]), ...sira(5, (i) => K(0.04, 0.5, 0.05, x, 0.42, -0.5 + i * 0.25, AHSAP[2])));
    l.push(Y(1.1, 0.07, 0.6, 0, 0.78, 0, AHSAP[2]), K(0.12, 0.7, 0.12, 0, 0.42, 0, AHSAP[1]), K(1.5, 0.06, 0.26, 0, 0.46, 0.48, AHSAP[0]), K(1.5, 0.06, 0.26, 0, 0.46, -0.48, AHSAP[0]), K(1.6, 0.6, 0.05, 0, 0.42, -0.68, AHSAP[1]));
    return kat(l);
  },
  pamukcu: () => {
    const l: G[] = [Y(1.6, 0.56, 0.86, 0, 0.7, 0, 0xf6d4e2), K(1.66, 0.05, 0.92, 0, 1.0, 0, 0xffffff), ...teker(-0.84, 0.05, 0.34), ...teker(0.84, 0.05, 0.34), C(0.4, 0.34, 0.2, -0.3, 1.12, 0, 0xd4d9dc, 20), S(0.3, -0.3, 1.24, 0, 0xffa8cf, 1, 0.5, 1)];
    // Çubukta pembe, mavi, beyaz pamuk şekerler
    for (let i = 0; i < 7; i++) {
      const [x, z] = [0.12 + (i % 4) * 0.19, i < 4 ? 0.2 : -0.16];
      l.push(C(0.012, 0.012, 0.5, x, 1.24, z, 0xe8dcc0, 5), S(0.135, x, 1.56 + (i % 2) * 0.12, z, [0xff8fc0, 0x8fd0ff, 0xfff4fa][i % 3], 1, 1.3, 1, (p, q, r) => 0.92 + 0.1 * Math.sin(p * 60) * Math.sin(q * 50 + r * 40)));
    }
    l.push(...semsiye(2.2, 1.12, 0xff7fb4, 0xfff4f8), C(0.025, 0.025, 1.2, -0.02, 1.6, -0.3, 0xffffff, 7));
    return kat(l);
  },
  bisiklet: () => {
    // Kiralık bisiklet durağı: yan yana iki bisiklet, yeşil çizgili gölgelik
    const l: G[] = [K(1.86, 0.08, 1.2, 0, 0.04, 0, 0x8d9497)];
    for (const [z, h] of [[0.32, 0xf2b705], [-0.22, 0x17a3a0]] as const) {
      for (const x of [-0.52, 0.52]) l.push(boya(new THREE.TorusGeometry(0.33, 0.032, 6, 20).translate(x, 0.44, z), 0x23262a), C(0.05, 0.05, 0.06, x, 0.44, z, 0xc9d0d3), ...sira(4, (i) => boya(new THREE.BoxGeometry(0.64, 0.012, 0.012).rotateZ((i * Math.PI) / 4).translate(x, 0.44, z), 0xc9d0d3)));
      const b = (p: [number, number][]) => l.push(T(p.map(([x, y]) => [x, y, z] as [number, number, number]), 0.028, h, 4));
      b([[-0.52, 0.44], [-0.2, 0.9]]); b([[-0.52, 0.44], [0.0, 0.42]]); b([[0.0, 0.42], [-0.22, 0.98]]); b([[-0.2, 0.86], [0.34, 0.9]]); b([[0.0, 0.42], [0.36, 0.86]]); b([[0.52, 0.44], [0.32, 1.06]]);
      l.push(K(0.24, 0.06, 0.13, -0.24, 1.01, z, 0x2b2320), K(0.05, 0.05, 0.42, 0.31, 1.08, z, 0x2b2c2e), K(0.24, 0.2, 0.26, 0.5, 1.0, z, 0xb98a52));
    }
    for (const x of [-0.88, 0.88]) for (const z of [-0.5, 0.52]) l.push(direk(x, z, 2.14, 0x2f6b45));
    return kat([...l, ...tente(1.9, 1.3, 2.2, 0x2f8f5a, 0xf4ecd8)]);
  },
  baloncu: () => {
    // Baloncu: küçük sandığına bağlı bir salkım balon
    const l: G[] = [Y(0.9, 0.62, 0.6, 0, 0.36, 0.1, 0xf4ecd8), K(0.92, 0.12, 0.62, 0, 0.56, 0.1, 0xd8271e), ...iki(0.34, (x) => boya(new THREE.CylinderGeometry(0.09, 0.09, 0.05, 12).rotateX(Math.PI / 2).translate(x, 0.09, 0.42), 0x2b2c2e))];
    const R = [0xe0342c, 0xf2c230, 0x2f8fd8, 0x3fae5a, 0xe85f9c, 0x8a4fc4, 0xff8a3a];
    for (let i = 0; i < 19; i++) {
      const [a, r] = [i * 2.4, 0.17 * Math.sqrt(i)];
      const [x, y, z] = [Math.cos(a) * r, 1.98 + Math.sin(a) * r * 0.72, -0.05 + (i % 3) * 0.12];
      l.push(S(0.17, x, y, z, R[i % 7], 1, 1.18, 1, (p, q) => 0.86 + (q - y) * 1.1 + (p - x) * 0.3), T([[x, y - 0.2, z], [x * 0.5, 1.2, 0.08], [0, 0.66, 0.1]], 0.006, 0xe8e2d4, 5));
    }
    return kat(l);
  },
  kitaplik: () => {
    // Parkın ahşap kitap evi: beşik çatı, üç raf kitap
    const R = [0xb3201a, 0x1c5fae, 0xf2b705, 0x2f8f5a, 0xf0ede4, 0x7a3f7f, 0xe07a1c];
    const l: G[] = [K(1.7, 0.14, 0.8, 0, 0.07, 0, 0x8d9497), ...iki(0.78, (x) => K(0.08, 1.75, 0.62, x, 1.0, 0, 0x2f6b45)), K(1.6, 1.75, 0.05, 0, 1.0, -0.28, 0x24523a), K(1.64, 0.3, 0.08, 0, 1.76, 0.29, 0x24523a)];
    for (let k = 0; k < 3; k++) {
      l.push(K(1.52, 0.05, 0.56, 0, 0.17 + k * 0.49, 0, AHSAP[2]));
      for (let i = 0, x = -0.7; x < 0.66; i++) {
        const [w, h] = [0.06 + ((i * 7 + k) % 4) * 0.014, 0.27 + ((i * 5 + k * 3) % 5) * 0.025];
        l.push(K(w, h, 0.24, x + w / 2, 0.195 + k * 0.49 + h / 2, 0.08, R[(i * 3 + k) % 7]), K(w * 1.02, 0.03, 0.245, x + w / 2, 0.26 + k * 0.49, 0.08, 0xf4ecd8));
        x += w + 0.012;
      }
    }
    for (const s of [-1, 1]) l.push(boya(new THREE.BoxGeometry(1.08, 0.07, 0.98).rotateZ(s * -0.42).translate(s * 0.47, 2.1, 0), 0xb8482c));
    const alin = new THREE.Shape([[-0.8, 0], [0.8, 0], [0, 0.36]].map(([a, b]) => new THREE.Vector2(a, b)));
    l.push(boya(new THREE.ShapeGeometry(alin).translate(0, 1.9, 0.31), 0xf4ecd8));
    return kat(l);
  },
  sahne: () => {
    // Parkın ahşap sahnesi, 4,7 m: üstünde koşulur. Yanları yeşil-krem bez
    const l: G[] = sira(6, (i) => K(0.31, 0.07, 4.7, -0.785 + i * 0.314, 1.465, 0, AHSAP[i % 3]));
    for (const x of [-0.93, 0.93]) l.push(...sira(12, (i) => K(0.03, 1.38, 0.385, x, 0.72, -2.13 + i * 0.387, i % 2 ? 0xf4ecd8 : 0x2f8f5a)), K(0.05, 0.1, 4.7, x, 1.42, 0, 0xc9a24a));
    for (const z of [-2.32, 2.32]) l.push(...sira(7, (i) => K(0.268, 1.38, 0.03, -0.804 + i * 0.268, 0.72, z, i % 2 ? 0xf4ecd8 : 0x2f8f5a)), K(1.9, 0.12, 0.06, 0, 1.42, z, 0xc9a24a));
    return kat(l);
  },
  // ---- Batıraman Yolu: petrol sahası ve yol kenarı karpuzcusu
  boruhat: () => {
    const l: G[] = [];
    for (const [y, z, h] of [[0.3, 0.02, 0xb9c0c4], [0.66, -0.1, 0xb9c0c4]] as const) l.push(X(0.17, 1.96, 0, y, z, h, 18), ...[-0.62, 0.2, 0.86].flatMap((x) => [X(0.225, 0.07, x, y, z, SARI, 18), X(0.225, 0.02, x, y, z, 0x3a3c3e, 18)]));
    for (const x of [-0.8, 0.56]) l.push(K(0.14, 0.16, 0.56, x, 0.08, 0, 0x3a3c3e), K(0.09, 0.55, 0.08, x, 0.3, -0.3, 0x3a3c3e));
    l.push(C(0.03, 0.03, 0.2, -0.2, 0.88, -0.1, 0x3a3c3e, 7), boya(new THREE.TorusGeometry(0.15, 0.024, 6, 18).rotateX(1.2).translate(-0.2, 0.97, -0.1), 0x1550b4));
    return kat(l);
  },
  varil: () => {
    // Petrol varilleri: üst üste iki kat, tepede yatan biri
    const R = [0x1f3f7a, 0x2c2f33, 0xe07a1c];
    const l: G[] = [];
    const dik = (x: number, y: number, z: number, h: number) => l.push(C(0.3, 0.3, 0.88, x, y + 0.44, z, h, 18), ...[0.02, 0.3, 0.58, 0.86].map((q) => boya(new THREE.TorusGeometry(0.3, 0.02, 5, 20).rotateX(Math.PI / 2).translate(x, y + q, z), h, () => 1.25)), C(0.27, 0.27, 0.02, x, y + 0.88, z, 0x55595c, 18), C(0.303, 0.303, 0.16, x, y + 0.44, z, 0xf0ede4, 18));
    for (const x of [-0.62, 0, 0.62]) for (const z of [-0.32, 0.32]) dik(x, 0, z, R[(Math.round(x * 2) + (z > 0 ? 4 : 5)) % 3]);
    for (const x of [-0.31, 0.31]) dik(x, 0.9, 0.05, x > 0 ? R[0] : R[2]);
    l.push(X(0.28, 0.84, 0, 2.02, 0.05, R[1], 18), ...[-0.4, 0, 0.4].map((x) => X(0.3, 0.04, x, 2.02, 0.05, 0x55595c, 18)));
    return kat(l);
  },
  karpuzcu: () => {
    // Yol kenarı sergisi: dal örtülü çardak, tepeleme karpuz, terazi
    const l: G[] = [K(1.86, 0.12, 1.3, 0, 0.06, 0, AHSAP[1])];
    for (let k = 0; k < 4; k++) for (let i = 0; i < 4 - (k > 1 ? 1 : 0); i++) l.push(karpuz(0.225, -0.68 + (k > 1 ? 0.22 : 0) + i * 0.45, 0.34 + k * 0.3, 0.42 - k * 0.24, i + k * 3));
    l.push(...dilim(0.21, 0.3, 0.98, 0.42), ...dilim(0.18, -0.3, 0.66, 0.66));
    for (const x of [-0.86, 0.86]) for (const z of [-0.58, 0.6]) l.push(C(0.04, 0.045, 2.2, x, 1.1, z, AHSAP[0], 7));
    l.push(cali(1.96, 0.18, 1.5, 9, 2.18), K(1.76, 0.44, 0.04, 0, 2.05, 0.69, 0x17502a));
    return kat(l);
  },
  pompa: () => {
    // Küçük at başı: kirişi, at kafası, dönen ağırlığı
    const l: G[] = [K(1.8, 0.14, 1.1, 0, 0.07, 0, 0x9aa0a2), ...[-1, 1].flatMap((z) => [-0.36, 0.36].map((x) => T([[x - 0.05, 0.14, z * 0.4], [-0.05, 1.86, z * 0.08]], 0.05, 0x1c5fae, 1))), K(0.62, 0.07, 0.7, -0.05, 0.9, 0, 0x1c5fae)];
    l.push(boya(new THREE.BoxGeometry(1.5, 0.17, 0.2).rotateZ(0.16).translate(0.02, 1.93, 0), SARI));
    l.push(boya(new THREE.CylinderGeometry(0.52, 0.52, 0.22, 14, 1, false, 0, 1.5).rotateX(Math.PI / 2).rotateZ(Math.PI * 0.62).translate(-0.5, 1.84, 0), 0xd8271e), boya(new THREE.BoxGeometry(0.34, 0.62, 0.22).rotateZ(0.16).translate(-0.72, 1.82, 0), 0xd8271e));
    l.push(K(0.035, 1.3, 0.035, -0.8, 0.95, 0, 0xc9d0d3), C(0.1, 0.13, 0.42, -0.8, 0.35, 0, 0x3a3c3e, 12), X(0.05, 0.4, -0.72, 0.42, 0.12, 0xd8271e));
    for (const z of [-0.2, 0.2]) l.push(boya(new THREE.CylinderGeometry(0.38, 0.38, 0.1, 20).rotateX(Math.PI / 2).translate(0.56, 0.72, z), 0x2b2c2e), boya(new THREE.CylinderGeometry(0.2, 0.2, 0.11, 16).rotateX(Math.PI / 2).translate(0.56, 0.72, z), SARI), T([[0.62, 0.92, z * 1.3], [0.7, 2.02, z * 0.5]], 0.028, 0xc9d0d3, 1));
    l.push(Y(0.5, 0.42, 0.62, 0.5, 0.35, 0, 0x2f8f5a));
    return kat(l);
  },
  borular: () => {
    // İstiflenmiş petrol boruları, 4,7 m: üstündeki kalaslarda koşulur
    const l: G[] = [];
    for (let k = 0; k < 3; k++) for (let i = 0; i < 4; i++) {
      const [x, y] = [-0.705 + i * 0.47, 0.235 + k * 0.465];
      l.push(boya(new THREE.CylinderGeometry(0.232, 0.232, 4.66, 16, 1, true).rotateX(Math.PI / 2).translate(x, y, 0), k === 1 ? 0xe8641a : 0xaeb6ba, (_, q) => 0.8 + ((q - y) / 0.232) * 0.24));
      for (const s of [-1, 1]) l.push(boya(new THREE.CircleGeometry(0.19, 14).rotateY(s < 0 ? Math.PI : 0).translate(x, y, s * 2.322), 0x1a1c1e), boya(new THREE.RingGeometry(0.185, 0.232, 14).rotateY(s < 0 ? Math.PI : 0).translate(x, y, s * 2.331), 0xd8dcde));
    }
    l.push(...sira(4, (i) => K(0.34, 0.06, 4.7, -0.54 + i * 0.36, 1.45, 0, AHSAP[i % 3])));
    for (const z of [-1.7, 0, 1.7]) for (const x of [-0.955, 0.955]) l.push(...sira(4, (i) => K(0.05, 0.36, 0.1, x, 0.18 + i * 0.36, z, i % 2 ? SIYAH : SARI)));
    return kat(l);
  },
  // ---- Şehir Stadyumu
  turnike: () => kat([K(1.96, 0.05, 0.6, 0, 0.025, 0, 0x4a4f52), ...[-0.84, 0, 0.84].flatMap((x) => [Y(0.26, 0.84, 0.44, x, 0.44, -0.02, 0xd8271e), K(0.27, 0.05, 0.45, x, 0.84, -0.02, 0x26282a), K(0.1, 0.05, 0.02, x, 0.74, 0.21, 0x2fbf5a)]), ...[-0.42, 0.42].flatMap((x) => sira(3, (i) => boya(new THREE.CylinderGeometry(0.022, 0.022, 0.5, 7).rotateZ(Math.PI / 2).rotateX(i * 2.09).translate(x - 0.06, 0.58 + Math.cos(i * 2.09) * 0.12, Math.sin(i * 2.09) * 0.14), 0xe6eaeb)))]),
  pankart: () => kat([kapiGeo().clone(), K(2.0, 0.92, 0.05, 0, 2.05, 0.02, SIYAH), X(0.035, 2.1, 0, 2.52, 0.02, 0xc9a24a, 8), X(0.035, 2.1, 0, 1.58, 0.02, 0xc9a24a, 8)]),
  gise: () => {
    const l: G[] = [Y(1.8, 1.0, 1.2, 0, 0.5, 0, BEYAZ), ...sira(4, (i) => K(0.225, 0.96, 0.02, -0.675 + i * 0.45, 0.5, 0.605, KIRMIZI)), K(1.84, 0.07, 1.34, 0, 1.02, 0.04, 0x55595c), ...iki(0.83, (x) => K(0.12, 1.0, 1.16, x, 1.5, 0, KIRMIZI)), K(1.6, 0.9, 0.05, 0, 1.48, 0.42, 0x24333e), K(1.5, 0.8, 0.03, 0, 1.48, 0.45, 0x9fc6d8)];
    l.push(K(0.5, 0.22, 0.04, 0, 1.18, 0.47, 0x17222a), K(0.05, 0.86, 0.06, -0.3, 1.5, 0.46, BEYAZ), K(0.05, 0.86, 0.06, 0.3, 1.5, 0.46, BEYAZ), Y(1.96, 0.5, 1.36, 0, 2.12, 0, 0xa3141b), K(2.0, 0.06, 1.42, 0, 2.38, 0, BEYAZ));
    return kat(l);
  },
  formaci: () => {
    // Askıda çubuklu formalar, altta şapka ve top sepeti
    const l: G[] = [...iki(0.88, (x) => K(0.05, 2.3, 0.05, x, 1.15, -0.1, 0x3a3c3e)), ...iki(0.88, (x) => K(0.05, 0.05, 1.0, x, 0.03, 0, 0x3a3c3e)), K(1.8, 0.05, 0.05, 0, 1.94, -0.1, 0x3a3c3e), K(1.8, 0.05, 0.05, 0, 1.12, 0.12, 0x3a3c3e), K(1.7, 0.42, 0.04, 0, 2.18, 0.39, 0xc8141f), ...iki(0.8, (x) => K(0.04, 0.04, 0.5, x, 2.3, 0.14, 0x3a3c3e))];
    const forma = (x: number, y: number, z: number, ters: boolean) => {
      for (let i = 0; i < 5; i++) l.push(K(0.074, 0.56, 0.05, x - 0.148 + i * 0.074, y - 0.32, z, (i % 2 === 0) === ters ? BEYAZ : 0xc8141f));
      for (const s of [-1, 1]) l.push(boya(new THREE.BoxGeometry(0.17, 0.17, 0.05).rotateZ(s * -0.7).translate(x + s * 0.22, y - 0.12, z), ters ? 0xc8141f : BEYAZ));
      l.push(K(0.14, 0.03, 0.055, x, y - 0.035, z, 0x8a0f16));
    };
    for (let i = 0; i < 4; i++) forma(-0.66 + i * 0.44, 1.92, -0.1, i % 2 === 0);
    for (let i = 0; i < 4; i++) forma(-0.66 + i * 0.44, 1.1, 0.12, i % 2 === 1);
    l.push(...sandik(1.6, 0.36, 0.4, [0x3a3c3e, 0x4a4d50, 0x55595c]).map((g) => g.translate(0, 0, 0.28)), ...sira(5, (i) => [S(0.12, -0.6 + i * 0.3, 0.42, 0.28, i % 2 ? 0x16161a : 0xc8141f, 1, 0.75, 1), K(0.16, 0.02, 0.14, -0.6 + i * 0.3, 0.4, 0.43, i % 2 ? 0x16161a : 0xc8141f)]).flat());
    return kat(l);
  },
  gazoz: () => {
    // Üst üste gazoz kasaları: kapakları görünen şişeler
    const l: G[] = [];
    for (let k = 0; k < 2; k++) for (let i = 0; i < 3; i++) {
      const [x, y, h] = [-0.63 + i * 0.63, k * 0.36, (i + k) % 2 ? 0xf2b705 : 0x1c5fae];
      l.push(K(0.6, 0.05, 0.5, x, y + 0.04, 0, h), ...[0.14, 0.27].flatMap((q) => [...iki(0.235, (z) => K(0.6, 0.08, 0.03, x, y + q, z, h)), ...iki(0.285, (a) => K(0.03, 0.08, 0.5, x + a, y + q, 0, h))]));
      for (let a = 0; a < 4; a++) for (let b = 0; b < 3; b++) if (k || b === 2) l.push(C(0.04, 0.05, 0.24, x - 0.2 + a * 0.134, y + 0.2, -0.15 + b * 0.15, a % 2 ? 0x2f6b34 : 0x8a4a1c, 7), C(0.026, 0.026, 0.05, x - 0.2 + a * 0.134, y + 0.36, -0.15 + b * 0.15, 0xe8e4da, 7));
    }
    return kat(l);
  },
  bayrakci: () => {
    // Maç günü bayrakçısı: yelpaze gibi açılmış kırmızı-beyaz bayraklar, tezgâhta katlı atkılar
    const l: G[] = [...sandik(1.6, 0.86, 0.7), K(1.5, 0.4, 0.03, 0, 0.62, 0.36, 0xb5141d)];
    for (let i = 0; i < 7; i++) l.push(Y(0.18, 0.12, 0.44, -0.6 + i * 0.2, 0.95, 0.06, i % 2 ? BEYAZ : 0xc8141f));
    for (let i = 0; i < 6; i++) {
      const a = (i - 2.5) * 0.13;
      const [x0, y1] = [-0.55 + i * 0.22, 2.35 - Math.abs(i - 2.5) * 0.06];
      l.push(boya(new THREE.CylinderGeometry(0.018, 0.018, 1.6, 6).rotateZ(-a).translate(x0 + a * 0.75, y1 - 0.75, -0.24 - (i % 2) * 0.05), 0xe8dcc0));
      const g = new THREE.PlaneGeometry(0.52, 0.42, 8, 3);
      const p = g.getAttribute('position');
      for (let k = 0; k < p.count; k++) p.setZ(k, 0.05 * Math.sin(p.getX(k) * 13 + i));
      g.computeVertexNormals();
      const f = g.rotateZ(-a).translate(x0 + a * 1.5 + 0.02, y1 - 0.24 - (i % 2) * 0.3, -0.2 + (i % 3) * 0.06);
      l.push(i % 3 === 1 ? boya(f, 0xfbf8f0) : i % 3 === 2 ? boya(f, 0x1a1a1c) : boya(f, 0xc8141f));
    }
    return kat(l);
  },
  minikale: () => {
    // Antrenman kalesi: beyaz direk, arkaya inen file
    const l: G[] = [T([[-0.9, 0, 0.1], [-0.9, 0.84, 0.1]], 0.045, 0xffffff, 1), T([[0.9, 0, 0.1], [0.9, 0.84, 0.1]], 0.045, 0xffffff, 1), X(0.045, 1.88, 0, 0.86, 0.1, 0xffffff), ...iki(0.9, (x) => T([[x, 0.86, 0.1], [x, 0.03, -0.42]], 0.03, 0xffffff, 1)), X(0.03, 1.8, 0, 0.03, -0.42, 0xffffff)];
    for (let i = 0; i < 13; i++) l.push(T([[-0.84 + i * 0.14, 0.84, 0.08], [-0.84 + i * 0.14, 0.04, -0.4]], 0.008, 0xf2b705, 1));
    for (let i = 1; i < 7; i++) l.push(X(0.008, 1.78, 0, 0.84 - i * 0.115, 0.08 - i * 0.069, 0xf2b705, 5));
    return kat(l);
  },
  yedek: () => {
    // Yedek kulübesi: kavisli saydam renkli sırt, içinde kırmızı koltuklar
    const l: G[] = [K(1.88, 0.1, 1.3, 0, 0.05, 0, 0x8d9497)];
    const P: [number, number][] = [[-0.62, 0.1], [-0.62, 1.1], [-0.52, 1.6], [-0.22, 1.95], [0.2, 2.1], [0.6, 2.12]];
    for (let i = 1; i < P.length; i++) {
      const [[a, b], [c, d]] = [P[i - 1], P[i]];
      l.push(boya(new THREE.BoxGeometry(1.8, Math.hypot(c - a, d - b) + 0.03, 0.03).rotateX(Math.atan2(c - a, d - b)).translate(0, (b + d) / 2, (a + c) / 2), [0x8fc3dc, 0x9fd0e6][i % 2]));
    }
    for (const x of [-0.92, 0, 0.92]) l.push(T(P.map(([z, y]) => [x, y, z + 0.02] as [number, number, number]), 0.04, 0xffffff, 12));
    for (const x of [-0.92, 0.92]) l.push(K(0.04, 0.05, 1.2, x, 0.6, 0, 0xffffff), K(0.05, 2.0, 0.05, x, 1.1, 0.56, 0xffffff), K(0.02, 1.0, 1.1, x, 0.62, -0.05, 0x9fd0e6));
    for (let i = 0; i < 4; i++) l.push(Y(0.38, 0.08, 0.4, -0.63 + i * 0.42, 0.52, -0.15, 0xc8141f), Y(0.38, 0.52, 0.08, -0.63 + i * 0.42, 0.8, -0.38, 0xd8271e), K(0.3, 0.42, 0.24, -0.63 + i * 0.42, 0.28, -0.2, 0x55595c));
    l.push(K(1.9, 0.2, 0.05, 0, 2.08, 0.62, 0xb5141d));
    return kat(l);
  },
  // ---- Petrol Sitesi: lojman çocuk parkı
  tahterevalli: () => {
    const l: G[] = [boya(new THREE.BoxGeometry(1.94, 0.09, 0.26).rotateZ(0.12).translate(0, 0.56, 0), 0xf2b705), boya(new THREE.CylinderGeometry(0.08, 0.34, 0.5, 4).rotateY(Math.PI / 4).translate(0, 0.25, 0), 0x1c5fae), X(0.07, 0.4, 0, 0.5, 0, 0x3a3c3e)];
    for (const s of [-1, 1]) l.push(boya(new THREE.BoxGeometry(0.34, 0.07, 0.34).rotateZ(0.12).translate(s * 0.78, 0.64 + s * 0.095, 0), 0xe0342c), T([[s * 0.52, 0.6 + s * 0.06, -0.14], [s * 0.52, 0.9 + s * 0.06, -0.14], [s * 0.52, 0.9 + s * 0.06, 0.14], [s * 0.52, 0.6 + s * 0.06, 0.14]], 0.022, 0x2f8f4a, 14), boya(new THREE.TorusGeometry(0.13, 0.055, 6, 12, Math.PI).translate(s * 0.82, 0.02, 0), 0x26282a));
    return kat(l);
  },
  kaydirak: () => {
    // Kuleli kaydırak: ağzı koşana bakar
    const l: G[] = [];
    for (const x of [-0.5, 0.5]) for (const z of [-0.75, -0.05]) l.push(K(0.1, 1.95, 0.1, x, 0.97, z, 0x1c5fae));
    l.push(K(1.14, 0.08, 0.84, 0, 1.12, -0.4, 0x2f8f4a), boya(new THREE.ConeGeometry(0.92, 0.5, 4).rotateY(Math.PI / 4).scale(1, 1, 0.9).translate(0, 2.18, -0.4), 0xe0342c), ...iki(0.52, (x) => K(0.05, 0.5, 0.7, x, 1.42, -0.4, 0xf2b705)), K(1.0, 0.5, 0.05, 0, 1.42, -0.76, 0xf2b705));
    const oluk = new THREE.Shape([[-0.4, 0.2], [-0.4, 0], [0.4, 0], [0.4, 0.2], [0.33, 0.2], [0.33, 0.06], [-0.33, 0.06], [-0.33, 0.2]].map(([a, b]) => new THREE.Vector2(a, b)));
    l.push(boya(new THREE.ExtrudeGeometry(oluk, { depth: 1.62, bevelEnabled: false }).rotateX(0.76).translate(0, 1.16, -0.02), 0xf2b705, (_, y) => 0.86 + y * 0.18));
    for (const s of [-1, 1]) l.push(K(0.06, 1.2, 0.06, s * 0.86, 0.6, -0.4, 0xe0342c), ...sira(4, (i) => K(0.36, 0.05, 0.05, s * 0.68, 0.25 + i * 0.28, -0.4, 0xe0342c)));
    return kat(l);
  },
  posta: () => {
    // Lojmanların posta kutuları: sıra sıra sarı kapak, üstünde küçük saçak
    const l: G[] = [Y(1.72, 1.5, 0.46, 0, 1.0, 0, 0x2f6b45), ...iki(0.72, (x) => K(0.12, 0.3, 0.4, x, 0.15, 0, 0x4a4f52)), K(1.88, 0.07, 0.72, 0, 2.08, 0.04, 0x8a3a24), K(1.7, 0.34, 0.5, 0, 1.9, 0, 0x24523a)];
    for (let k = 0; k < 3; k++) for (let i = 0; i < 4; i++) {
      const [x, y] = [-0.6 + i * 0.4, 0.52 + k * 0.42];
      l.push(Y(0.35, 0.36, 0.06, x, y, 0.23, (i + k) % 2 ? 0xf2b705 : 0xe8c23a), K(0.22, 0.03, 0.02, x, y + 0.08, 0.265, 0x2b2320), K(0.03, 0.05, 0.02, x + 0.11, y - 0.05, 0.265, 0x6b4a2e));
      if ((i * 3 + k * 5) % 4 === 1) l.push(boya(new THREE.BoxGeometry(0.2, 0.02, 0.18).rotateX(0.2).translate(x, y + 0.085, 0.3), 0xffffff));
    }
    return kat(l);
  },
  camasir: () => {
    // Lojman bahçesinin çamaşır ipi: çarşaf, gömlek, havlu
    const l: G[] = [kapiGeo().clone(), X(0.014, 2.0, 0, 2.6, 0, 0xf0ede4, 5)];
    const bez = (x: number, w: number, h: number, renk: number, cizgi = 0) => {
      const g = new THREE.PlaneGeometry(w, h, 8, 5);
      const p = g.getAttribute('position');
      for (let k = 0; k < p.count; k++) p.setZ(k, 0.05 * Math.sin(p.getX(k) * 12 + x * 9) * (1 - p.getY(k) / h));
      g.computeVertexNormals();
      l.push(boya(g.translate(x, 2.58 - h / 2, 0.03), renk, (_, y) => (cizgi && Math.sin(y * cizgi) > 0.5 ? 0.55 : 1)), ...iki(w / 2 - 0.05, (q) => K(0.03, 0.09, 0.04, x + q, 2.6, 0.03, 0xe07a1c)));
    };
    bez(-0.66, 0.6, 1.12, 0xf4f4f0);
    bez(-0.12, 0.42, 0.9, 0x2f8fd8, 34);
    bez(0.72, 0.5, 1.08, 0xf2b705, 22);
    // Gömlek: gövde ve iki kol
    bez(0.28, 0.32, 0.78, 0xd8474a);
    for (const s of [-1, 1]) l.push(boya(new THREE.BoxGeometry(0.13, 0.4, 0.03).rotateZ(s * 0.35).translate(0.28 + s * 0.2, 2.34, 0.05), 0xc23a3e));
    return kat(l);
  },
  // ---- Kıra Dağı
  odun: () => {
    // İstiflenmiş meşe odunu: kesik yüzleri koşana bakar
    const l: G[] = [];
    for (let k = 0; k < 4; k++) for (let i = 0; i < 8 - (k % 2) - (k > 2 ? 2 : 0); i++) {
      const n = k * 9 + i;
      const [r, x, y] = [0.105 + (n % 3) * 0.008, -0.82 + (k % 2) * 0.117 + (k > 2 ? 0.234 : 0) + i * 0.234, 0.12 + k * 0.2];
      l.push(boya(new THREE.CylinderGeometry(r, r, 0.62 + (n % 4) * 0.04, 9, 1, true).rotateX(Math.PI / 2).translate(x, y, 0), [0x6b4a2e, 0x5a3d26, 0x7a5636][n % 3]));
      for (const [q, h, d] of [[1, 0xe0b070, 0], [0.62, 0xc48f50, 0.004], [0.26, 0x9a6b3c, 0.008]] as const) l.push(boya(new THREE.CircleGeometry(r * q, 10).translate(x, y, 0.31 + (n % 4) * 0.02 + d), h));
    }
    return kat(l);
  },
  cesme: () => {
    // Dağ çeşmesi: kesme taş alınlık, oluktan akan su, önünde yalak
    const TAS = [0x6a5a4a, 0x584a3c, 0x7a6856];
    const l: G[] = [];
    for (let k = 0; k < 6; k++) for (let i = 0; i < 3; i++) l.push(Y(0.56, 0.3, 0.42, -0.57 + i * 0.57 + (k % 2 ? 0.05 : -0.05), 0.15 + k * 0.31, -0.3, TAS[(i + k * 2) % 3]));
    const alin = new THREE.Shape([[-0.94, 0], [0.94, 0], [0.7, 0.22], [0, 0.46], [-0.7, 0.22]].map(([a, b]) => new THREE.Vector2(a, b)));
    l.push(boya(new THREE.ExtrudeGeometry(alin, { depth: 0.5, bevelEnabled: false }).translate(0, 1.84, -0.54), 0x4a3d32));
    // Kemerli niş, bakır oluk, su
    l.push(boya(new THREE.CircleGeometry(0.36, 18, 0, Math.PI).translate(0, 1.3, -0.075), 0x1f8f9c), K(0.72, 0.62, 0.02, 0, 1.0, -0.08, 0x1f8f9c), boya(new THREE.TorusGeometry(0.4, 0.05, 6, 16, Math.PI).translate(0, 1.3, -0.07), 0xd8d2c0));
    l.push(boya(new THREE.CylinderGeometry(0.05, 0.05, 0.3, 10).rotateX(Math.PI / 2).translate(0, 1.12, 0.06), 0xc97a2c), T([[0, 1.1, 0.2], [0, 1.02, 0.27], [0, 0.46, 0.31]], 0.035, 0xd8f0f8, 8));
    l.push(...iki(0.81, (x) => Y(0.2, 0.52, 0.7, x, 0.26, 0.26, TAS[1])), Y(1.8, 0.52, 0.18, 0, 0.26, 0.56, TAS[2]), K(1.46, 0.04, 0.56, 0, 0.44, 0.24, 0x6fc3dc), K(1.3, 0.01, 0.1, 0, 0.465, 0.3, 0xe8f8fc));
    return kat(l);
  },
  tasduvar: () => {
    // Harçsız yayla duvarı
    const l: G[] = [];
    for (let k = 0; k < 4; k++) for (let i = 0; i < 7 - (k % 2); i++) {
      const n = k * 7 + i;
      const q = new THREE.DodecahedronGeometry(0.17, 0).scale(1 + (n % 3) * 0.1, 0.66, 1.35).rotateY(n * 0.8).translate(-0.82 + (k % 2) * 0.13 + i * 0.275, 0.11 + k * 0.19, (n % 3) * 0.03 - 0.03);
      l.push(boya(q, [0x8f8878, 0x7a7568, 0xa39c8a, 0x6a675f][n % 4]));
    }
    return kat(l);
  },
  dal: () => {
    // Yolun üstüne devrilmiş meşe dalı
    const l: G[] = [kapiGeo().clone(), T([[-1.12, 1.56, 0], [-0.4, 1.66, 0.05], [0.4, 1.78, -0.03], [1.12, 1.98, 0]], 0.13, 0x6b4a2e, 12, (x, y) => 0.8 + 0.25 * Math.sin(x * 40 + y * 9))];
    for (let i = 0; i < 6; i++) l.push(...gulluk(0.36, 0, 30 + i, [0]).map((g) => g.scale(1.05, 0.8, 0.8).translate(-0.82 + (i % 3) * 0.8, i < 3 ? 1.52 : 2.06, 0.04)));
    return kat(l);
  },
  kovan: () => {
    // Boyalı arı kovanları, çevresinde arılar
    const l: G[] = [];
    const kutu = (x: number, y: number, h: number) => l.push(Y(0.84, 0.6, 0.9, x, y + 0.32, 0, h), K(0.88, 0.07, 0.95, x, y + 0.65, 0, 0xdfe3e4), K(0.5, 0.045, 0.03, x, y + 0.13, 0.455, 0x1c1410), K(0.6, 0.03, 0.14, x, y + 0.08, 0.5, AHSAP[2]));
    [[-0.46, 0.06, 0x2f78c4], [0.46, 0.06, 0xf4f0e4], [-0.46, 0.78, 0xf4f0e4], [0.46, 0.78, 0x3f9a5a], [0, 1.5, 0xf2b705]].forEach(([x, y, h]) => kutu(x, y, h));
    for (let i = 0; i < 12; i++) {
      const [x, y, z] = [Math.sin(i * 2.3) * 0.9, 0.7 + (i % 6) * 0.26, 0.6 + (i % 3) * 0.1];
      l.push(N(0.032, x, y, z, i % 2 ? 0xf2b705 : 0x2a1c10, 1.5, 1, 1), boya(new THREE.CircleGeometry(0.028, 6).translate(x, y + 0.035, z), 0xf4f4f2));
    }
    return kat(l);
  },
  cadir: () => {
    // Yaylacı çadırı: turuncu bez, ağzı aralık
    const l: G[] = [];
    const bez = (p: number[], h: number, k = 1) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((p.length / 3) * 2), 2));
      g.computeVertexNormals();
      l.push(boya(g, h, (_, y) => k * (0.78 + y * 0.14)));
    };
    const [w, h, a, b] = [0.95, 2.02, 0.95, -0.95];
    for (const s of [-1, 1]) {
      const p = [[s * w, 0, a], [0, h, a], [0, h, b], [s * w, 0, a], [0, h, b], [s * w, 0, b]];
      bez((s > 0 ? p : [p[0], p[2], p[1], p[3], p[5], p[4]]).flat(), s > 0 ? 0xf08a24 : 0xe07a1c);
      // Kapı kanadı yana toplanmış
      const q = [[s * w, 0, a], [s * 0.42, 0, a + 0.02], [0, h, a]];
      bez((s > 0 ? [q[0], q[2], q[1]] : q).flat(), 0xf7b45a);
      l.push(T([[s * 0.42, 0, a + 0.03], [s * 0.2, 1.05, a + 0.03], [0, h, a + 0.02]], 0.035, 0xf4ecd8), T([[s * w, 0.02, a], [s * 1.0, 0.02, a + 0.3]], 0.012, 0xf4ecd8));
    }
    bez([-0.42, 0, a - 0.05, 0.42, 0, a - 0.05, 0, h, a - 0.05], 0x3a2416, 0.8);
    bez([-w, 0, b, 0, h, b, w, 0, b], 0xc4641a);
    l.push(T([[0, h, a + 0.1], [0, h + 0.02, 0], [0, h, b - 0.1]], 0.03, AHSAP[1]), Y(0.7, 0.22, 0.3, 0, 0.13, 0.86, 0x2f6aa8));
    return kat(l);
  },
  // ---- Malabadi: Batman Çayı'nın kıyısı
  sandal: () => {
    // Ters çevrilmiş, boyası kuruyan küçük sandal
    const l: G[] = [boya(new THREE.SphereGeometry(1, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(0.96, 0.62, 0.42).translate(0, 0.12, -0.04), 0x1f9aa8, (x, y) => (y < 0.24 ? 1.9 : 0.8 + Math.abs(x) * 0.12 + y * 0.2)), T([[-0.95, 0.16, -0.04], [-0.55, 0.66, -0.04], [0, 0.77, -0.04], [0.55, 0.66, -0.04], [0.95, 0.16, -0.04]], 0.03, 0x7a4a2a, 18)];
    for (const x of [-0.6, 0.6]) l.push(K(0.12, 0.12, 0.9, x, 0.06, 0, AHSAP[1]));
    return kat([...l, T([[-0.9, 0.05, 0.42], [0.3, 0.42, 0.34]], 0.024, AHSAP[2]), boya(new THREE.BoxGeometry(0.44, 0.15, 0.025).rotateZ(0.3).translate(0.5, 0.48, 0.33), AHSAP[2])]);
  },
  // Ağın kendisi yarı saydamdır, geziesya.ts takar
  agkapi: () => kat([kapiGeo().clone(), ...sira(11, (i) => K(0.018, 1.14, 0.018, -0.95 + i * 0.19, 2.02, 0.04, 0x2f9aa8)), ...sira(7, (i) => K(1.96, 0.018, 0.018, 0, 1.52 + i * 0.17, 0.04, 0x2f9aa8)), T([[-1, 2.64, 0.03], [0, 2.56, 0.05], [1, 2.64, 0.03]], 0.022, 0xe8dcc0), T([[-1, 1.48, 0.05], [-0.5, 1.42, 0.08], [0, 1.47, 0.05], [0.5, 1.42, 0.08], [1, 1.48, 0.05]], 0.022, 0xe8dcc0, 16), ...sira(9, (i) => N(0.085, -0.88 + i * 0.22, 2.58, 0.06, i % 2 ? 0xffffff : 0x1fa0b0)), ...sira(7, (i) => N(0.075, -0.84 + i * 0.28, 1.45 + (i % 2) * 0.03, 0.09, i % 2 ? 0x1fa0b0 : 0xf08a24))]),
  cayci: () => {
    // Kıyı çaycısı: boy boy bakır semaver, ince belli bardaklar
    const l: G[] = [...sandik(1.7, 0.84, 0.88)];
    const semaver = (x: number, z: number, o: number) => {
      const g = [L([[0, 0], [0.2, 0], [0.16, 0.08], [0.2, 0.14], [0.29, 0.34], [0.28, 0.6], [0.2, 0.68], [0.13, 0.7], [0.12, 0.86], [0.17, 0.9], [0, 0.9]], 0xd08a3a, 20, (p, y, r) => 0.8 + y * 0.35 + 0.12 * Math.sin(Math.atan2(r, p) * 12)), S(0.15, 0, 1.0, 0, 0xf0ede4, 1, 0.85, 1), C(0.06, 0.09, 0.06, 0, 1.13, 0, 0xc23a2e), T([[0.12, 0.99, 0], [0.22, 1.02, 0], [0.26, 1.12, 0]], 0.025, 0xf0ede4), ...iki(0.32, (q) => boya(new THREE.TorusGeometry(0.07, 0.018, 6, 12).translate(q, 0.45, 0), 0xb06f2a)), T([[0, 0.24, 0.26], [0, 0.24, 0.38], [0, 0.18, 0.4]], 0.022, 0xb06f2a)];
      l.push(...g.map((q) => q.scale(o, o, o).translate(x, 0.87, z)));
    };
    semaver(-0.38, -0.08, 1.05);
    semaver(0.42, -0.14, 0.82);
    for (let i = 0; i < 6; i++) l.push(C(0.06, 0.055, 0.012, -0.66 + i * 0.27, 0.885, 0.32, 0xffffff, 12), C(0.032, 0.026, 0.09, -0.66 + i * 0.27, 0.935, 0.32, 0xb8340f, 10));
    return kat([...l, C(0.025, 0.025, 1.6, 0.05, 1.6, -0.36, 0xf0ede4, 7), ...semsiye(2.28, 1.2, 0x1f8f9c, 0xf4ecd8).map((g) => g.translate(0.05, 0, -0.2)), K(1.4, 0.42, 0.03, 0, 0.6, 0.445, 0x5b1512)]);
  },
  aglik: () => {
    // Kuruyan ağ: üç direğe gerilmiş turkuaz ağ, mantarları, altında halat yumağı
    const l: G[] = [...[-0.86, 0, 0.86].flatMap((x) => [T([[x, 0, 0.34], [x * 0.94, 2.2, 0]], 0.045, AHSAP[1], 1), T([[x, 0, -0.36], [x * 0.94, 2.2, 0]], 0.045, AHSAP[0], 1)]), X(0.04, 1.86, 0, 2.16, 0, AHSAP[2])];
    const g = new THREE.PlaneGeometry(1.76, 1.62, 48, 44);
    const p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) p.setZ(i, 0.07 * Math.sin(p.getX(i) * 6) * (0.81 - p.getY(i)));
    g.computeVertexNormals();
    l.push(boya(g.rotateX(-0.15).translate(0, 1.32, 0.17), 0x1f8f9c, (x, y) => 0.4 + 0.95 * Math.max(Math.sin(x * 20) ** 10, Math.sin(y * 20) ** 10)));
    for (let i = 0; i < 9; i++) l.push(S(0.075, -0.8 + i * 0.2, 0.54 + (i % 2) * 0.05, 0.34, i % 2 ? 0xf4ecd8 : 0xf08a24, 1.2, 0.9, 1), S(0.06, -0.8 + i * 0.2, 2.1, 0.08, i % 2 ? 0xf08a24 : 0xf4ecd8, 1.2, 0.9, 1));
    for (let k = 0; k < 4; k++) l.push(boya(new THREE.TorusGeometry(0.24 - k * 0.03, 0.05, 6, 18).rotateX(Math.PI / 2).translate(-0.4, 0.06 + k * 0.08, 0.42), 0xd8b878));
    l.push(Y(0.6, 0.3, 0.4, 0.46, 0.16, 0.44, 0xd8271e), K(0.62, 0.04, 0.42, 0.46, 0.32, 0.44, 0xf4ecd8));
    return kat(l);
  },
  // ---- Hasankeyf
  kup: () => {
    // Adam boyu üç toprak küp: ağızları yayvan, gövdeleri bezemeli
    const l: G[] = [];
    const biri = (x: number, z: number, o: number, h: number, a: number) => {
      const P: [number, number][] = [[0, 0], [0.16, 0], [0.2, 0.06], [0.4, 0.62], [0.44, 0.92], [0.38, 1.22], [0.2, 1.42], [0.17, 1.54], [0.24, 1.62], [0.24, 1.66], [0.15, 1.64], [0.13, 1.5], [0, 1.5]];
      l.push(L(P, h, 22, (_, y) => (Math.abs(y - 1.1) < 0.03 || Math.abs(y - 0.74) < 0.03 ? 0.6 : 0.82 + y * 0.16)).scale(o, o, o).translate(x, 0, z));
      for (let i = 0; i < 12; i++) l.push(N(0.045, Math.cos(i * 0.524) * 0.425 * o + x, 0.93 * o, Math.sin(i * 0.524) * 0.425 * o + z, 0xf4e2c0));
      for (const s of [-1, 1]) l.push(T([[s * 0.19, 1.5, 0], [s * 0.36, 1.46, 0], [s * 0.35, 1.24, 0]], 0.035, a, 8).scale(o, o, o).translate(x, 0, z));
    };
    biri(-0.48, -0.12, 1.16, 0xb8683a, 0x9a5228);
    biri(0.46, -0.14, 1.02, 0xc98450, 0xa8622f);
    biri(0.04, 0.22, 0.74, 0xa8552c, 0x8a4220);
    l.push(K(1.76, 0.06, 0.9, 0, 0.03, 0, AHSAP[1]), K(0.86, 0.26, 0.03, 0, 0.2, 0.48, 0x7a3a1c));
    return kat(l);
  },
  basamak: () => {
    // Kaya basamağı, 4,7 m: Hasankeyf'in kireç taşı, içinde oyma mağara kapıları; düz üstünde koşulur
    const doku2: F = (x, y, z) => 0.86 + 0.09 * Math.sin(y * 15 + Math.sin(z * 2.1 + x * 3) * 1.4) + 0.07 * Math.sin(z * 9 + y * 4 + x * 7);
    const g = new THREE.BoxGeometry(1.9, 1.44, 4.7, 6, 7, 16);
    const p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
      const d = 0.05 + 0.05 * Math.sin(y * 7 + z * 3.3) * Math.sin(z * 5.1 + x * 2);
      if (Math.abs(x) > 0.94) p.setX(i, x - Math.sign(x) * d);
      if (Math.abs(z) > 2.34) p.setZ(i, z - Math.sign(z) * d);
    }
    g.computeVertexNormals();
    const l: G[] = [boya(g.translate(0, 0.72, 0), 0xb07c42, doku2), ...sira(5, (i) => Y(1.9, 0.11, 0.92, 0, 1.45, -1.88 + i * 0.94, [0xb5713a, 0xc98a4e, 0xa8652f][i % 3], doku2))];
    // Mağara ağızları: kemerli koyu oyuk, söveleri açık
    const agiz = (ry: number, x: number, z: number, o: number) => l.push(...[boya(new THREE.CircleGeometry(0.27, 14, 0, Math.PI).translate(0, 0.62, 0), 0x3a2a1a), boya(new THREE.PlaneGeometry(0.54, 0.6).translate(0, 0.32, 0), 0x3a2a1a), boya(new THREE.TorusGeometry(0.3, 0.035, 5, 14, Math.PI).translate(0, 0.62, 0), 0xf4dfae)].map((q) => q.scale(o, o, 1).rotateY(ry).translate(x, 0.02, z)));
    agiz(0, -0.42, 2.352, 1);
    agiz(0, 0.44, 2.352, 0.8);
    for (const s of [-1, 1]) for (const z of [-1.5, -0.1, 1.3]) agiz((s * Math.PI) / 2, s * 0.952, z, 1);
    return kat(l);
  },
  tasblok: () => {
    // Oyma taşlar: yıldız ve geçme motifli
    const l: G[] = [];
    [[-0.64, 0.62, 0.66], [0.02, 0.62, 0.78], [0.66, 0.6, 0.62]].forEach(([x, w, h], i) => {
      l.push(Y(w, h, 0.52, x, h / 2, 0, [0xd8b878, 0xc9a566, 0xe0c48a][i], (p, q) => 0.9 + 0.12 * Math.sin(p * 31 + q * 17)), boya(new THREE.TorusGeometry(0.2, 0.022, 5, 24).translate(x, h * 0.42, 0.262), 0x8f6a34));
      for (const a of [0, Math.PI / 4]) l.push(boya(new THREE.RingGeometry(0.115, 0.155, 4, 1).rotateZ(a).translate(x, h * 0.42, 0.266), 0x8f6a34));
      l.push(K(w * 0.86, 0.035, 0.02, x, h - 0.07, 0.258, 0x8f6a34));
    });
    return kat(l);
  },
  dokuma: () => {
    // Dik kilim tezgâhı; yarım kilimi geziesya.ts takar. Önünde yün yumakları
    const l: G[] = [...iki(0.84, (x) => Y(0.14, 2.2, 0.16, x, 1.1, 0, AHSAP[1])), X(0.09, 1.86, 0, 2.08, 0, AHSAP[0], 12), X(0.09, 1.86, 0, 0.42, 0, AHSAP[0], 12), ...iki(0.84, (x) => K(0.16, 0.12, 0.9, x, 0.06, 0, AHSAP[0])), K(1.6, 0.07, 0.3, 0, 0.36, 0.46, AHSAP[2]), ...iki(0.6, (x) => K(0.07, 0.36, 0.26, x, 0.18, 0.46, AHSAP[1]))];
    for (let i = 0; i < 27; i++) l.push(K(0.014, 1.6, 0.014, -0.73 + i * 0.056, 1.25, 0, 0xf4ecd8));
    for (let i = 0; i < 6; i++) l.push(S(0.12, -0.62 + i * 0.25, 0.5, 0.46, [0xc23a2e, 0x1f5f9a, 0xf2b705, 0x2f8f6a, 0xf4ecd8, 0x7a3f7f][i], 1, 1, 1, (p, q, r) => 0.88 + 0.16 * Math.sin((p + q * 2 + r) * 90)));
    return kat(l);
  },
  iskele: () => {
    // Onarım iskelesi, 4,7 m: üstünde koşulur
    const l: G[] = [];
    for (let i = 0; i < 6; i++) l.push(K(0.3, 0.07, 4.7, -0.77 + i * 0.308, 1.46, 0, AHSAP[i % 3]));
    for (const x of [-0.9, 0.9]) {
      l.push(boya(new THREE.CylinderGeometry(0.035, 0.035, 4.7, 8).rotateX(Math.PI / 2).translate(x, 1.4, 0), SARI), boya(new THREE.CylinderGeometry(0.035, 0.035, 4.7, 8).rotateX(Math.PI / 2).translate(x, 0.3, 0), SARI));
      for (let i = 0; i < 4; i++) l.push(C(0.04, 0.04, 1.42, x, 0.71, -2.25 + i * 1.5, SARI, 8), K(0.2, 0.04, 0.2, x, 0.02, -2.25 + i * 1.5, 0x4a4f52));
      for (let i = 0; i < 3; i++) l.push(T([[x, 0.3, -2.25 + i * 1.5], [x, 1.38, -0.75 + i * 1.5]], 0.025, 0xb9bfc2, 1));
    }
    for (const z of [-2.25, 2.25]) l.push(X(0.035, 1.8, 0, 1.38, z, SARI, 8), X(0.035, 1.8, 0, 0.3, z, SARI, 8), T([[-0.9, 0.3, z], [0.9, 1.38, z]], 0.025, 0xb9bfc2, 1), T([[0.9, 0.3, z], [-0.9, 1.38, z]], 0.025, 0xb9bfc2, 1));
    // Kasada yontma taşlar
    for (let i = 0; i < 3; i++) l.push(Y(0.5, 0.42, 0.6, -0.5 + i * 0.5, 0.24, 0.6 - i * 0.7, 0xd8b878));
    return kat(l);
  },
};
/** İkinci turdan başlayarak eklenenler */
Object.assign(YERLI, {
  tulum: () => {
    // Elma Sokağı: tulum peyniri, ağzı iple bağlı derilerde; biri kesilmiş, içi bembeyaz
    const l: G[] = [K(1.9, 0.1, 0.66, 0, 0.05, 0, AHSAP[1])];
    sira(4, (i) => {
      const [x, h] = [-0.7 + i * 0.467, [0xb98f5c, 0x7d5a3a, 0xcfae80, 0x96704a][i]];
      l.push(S(0.235, x, 0.37, 0, h, 1, 1.22, 0.92, petek), C(0.06, 0.12, 0.14, x, 0.68, 0, h), S(0.085, x, 0.79, 0, h, 1.2, 0.7, 1), boya(new THREE.TorusGeometry(0.075, 0.02, 5, 12).rotateX(Math.PI / 2).translate(x, 0.71, 0), 0xf0e2c0));
      if (i % 2) l.push(boya(new THREE.CircleGeometry(0.15, 16).scale(1, 1.2, 1).translate(x, 0.37, 0.222), 0xfffaf0, (a, b) => 0.94 + 0.06 * Math.sin(a * 60) * Math.sin(b * 52)));
    });
    return kat(l);
  },
  baharat: () => {
    // Çarşı: üç basamakta tepeleme baharat; isot, zerdeçal, kimyon, nane, sumak
    const R = [0xb3180f, 0xf0a812, 0x7a4a22, 0x5f8a2c, 0x8a1238, 0xe0561a];
    const l: G[] = [];
    for (let k = 0; k < 3; k++) {
      const [y, z] = [0.36 + k * 0.34, 0.34 - k * 0.34];
      l.push(K(1.76, y, 0.34, 0, y / 2, z, AHSAP[k]));
      for (let i = 0; i < 4; i++) {
        const x = -0.66 + i * 0.44;
        l.push(C(0.19, 0.15, 0.12, x, y + 0.06, z, 0xe6d8bc, 14), boya(new THREE.ConeGeometry(0.18, 0.27, 14).translate(x, y + 0.25, z), R[(i + k * 2) % 6], (_, q) => 0.8 + (q - y) * 0.7));
      }
    }
    l.push(...iki(0.86, (x) => direk(x, -0.02, 2.16)), K(1.8, 0.4, 0.04, 0, 1.96, 0.02, 0x4a1a10));
    return kat(l);
  },
  ayakkabi: () => {
    // Gülistan: mağaza önü ayakkabı rafı, dört kat çift çift
    const R = [0xd8271e, 0xf4f1e8, 0x1c5fae, 0xf2b705, 0x2f8f4a, 0x24262a, 0xe85f9c];
    const l: G[] = [...iki(0.88, (x) => K(0.07, 2.1, 0.5, x, 1.05, 0, 0x2b3a4a)), K(1.78, 2.0, 0.03, 0, 1.05, -0.24, 0xdfe6ea), K(1.8, 0.36, 0.05, 0, 1.98, 0.06, 0x1a4a78)];
    for (let k = 0; k < 4; k++) {
      const y = 0.14 + k * 0.42;
      l.push(K(1.72, 0.04, 0.52, 0, y, 0.03, 0x2b3a4a));
      for (let i = 0; i < 4; i++) for (const q of [-0.075, 0.075]) {
        const [x, h] = [-0.63 + i * 0.42 + q, R[(i * 2 + k * 3) % 7]];
        l.push(K(0.115, 0.035, 0.34, x, y + 0.04, 0.09, 0xffffff), Y(0.11, 0.09, 0.32, x, y + 0.1, 0.09, h), Y(0.105, 0.13, 0.15, x, y + 0.17, 0.0, h));
      }
    }
    return kat(l);
  },
  ilankule: () => {
    // Atatürk Bulvarı: üstü kubbeli yuvarlak ilan kulesi, afişleri rengârenk
    const l: G[] = [C(0.7, 0.72, 0.2, 0, 0.1, 0, 0x2b3a34, 20), C(0.6, 0.6, 2.0, 0, 1.2, 0, 0xe9e4d6, 24), C(0.7, 0.66, 0.12, 0, 2.24, 0, 0x24523a, 24), boya(new THREE.SphereGeometry(0.62, 20, 8, 0, 6.3, 0, 1.57).scale(1, 0.55, 1).translate(0, 2.3, 0), 0x2f6b4a), S(0.07, 0, 2.68, 0, 0xe6c25a)];
    const serit = (a: number, w: number, y: number, h: number, r: number, renk: number) => l.push(boya(new THREE.CylinderGeometry(r, r, h, 8, 1, true, a - w / 2, w).translate(0, y, 0), renk));
    [[-0.62, 0xd8271e, 0xffe08a], [0.62, 0x1c5fae, 0xffffff], [1.95, 0xf2b705, 0x24262a], [-1.95, 0x2f8f4a, 0xffffff], [3.14, 0x7a3fa0, 0xffffff]].forEach(([a, z, y]) => {
      serit(a, 1.08, 1.25, 1.66, 0.612, z);
      serit(a, 0.8, 1.72, 0.32, 0.62, y);
      serit(a, 0.8, 0.86, 0.09, 0.62, y);
      serit(a, 0.56, 0.68, 0.09, 0.62, y);
      l.push(S(0.2, Math.sin(a) * 0.57, 1.24, Math.cos(a) * 0.57, y, 1, 1, 1));
    });
    return kat(l);
  },
  isikagac: () => kat([C(0.66, 0.54, 0.44, 0, 0.22, 0, 0xe4e0d8, 18), C(0.6, 0.6, 0.04, 0, 0.44, 0, 0x3a2c20, 18), C(0.07, 0.11, 1.0, 0, 0.9, 0, 0xf0ece4, 8), ...sira(9, (i) => {
    // Turgut Özal: beyaz gövdeli, yuvarlak taçlı ışıklı ağaç
    const [a, y] = [i * 2.4, 1.6 + (i % 3) * 0.3];
    return T([[0, 1.3, 0], [Math.cos(a) * 0.28, y - 0.12, Math.sin(a) * 0.28], [Math.cos(a) * 0.6, y, Math.sin(a) * 0.6]], 0.026, 0xf0ece4, 4);
  })]),
  satranc: () => {
    // İstiklal Parkı: taş satranç masası ve iki tabure
    const l: G[] = [K(1.1, 0.09, 0.8, 0, 0.64, 0, 0xd8d2c4), C(0.2, 0.3, 0.6, 0, 0.3, 0, 0xbdb6a6, 12), ...iki(0.76, (x) => [C(0.19, 0.19, 0.07, x, 0.46, 0, 0xc23a2e, 14), C(0.1, 0.15, 0.44, x, 0.22, 0, 0xbdb6a6, 10)]).flat()];
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2) l.push(K(0.09, 0.012, 0.09, -0.315 + i * 0.09, 0.688, -0.315 + j * 0.09, 0x2a2420));
    for (let i = 0; i < 8; i++) l.push(K(0.13, 0.085, 0.01, -0.48 + i * 0.137, 0.64, 0.404, i % 2 ? 0x2a2420 : 0xf6f2e8));
    [[-0.27, 0.2, 0], [-0.09, 0.12, 0], [0.18, 0.27, 0], [0.09, -0.1, 1], [-0.18, -0.2, 1], [0.27, -0.27, 1], [0, 0, 0]].forEach(([x, z, s], i) => {
      const h = s ? 0x3a2418 : 0xfff4dc;
      const o = 1 + (i % 3) * 0.3;
      l.push(C(0.025, 0.04, 0.12 * o, x, 0.69 + 0.06 * o, z, h, 8), S(0.036, x, 0.7 + 0.13 * o, z, h));
    });
    return kat(l);
  },
  makara: () => {
    // Batıraman Yolu: kuyuya çekilen kablonun koca tahta makarası
    const l: G[] = [X(0.62, 1.2, 0, 0.93, 0, 0x24262a, 22), ...sira(12, (i) => boya(new THREE.TorusGeometry(0.63, 0.05, 6, 22).rotateY(Math.PI / 2).translate(-0.55 + i * 0.1, 0.93, 0), i % 4 === 3 ? 0xe07a1c : 0x33383c))];
    for (const x of [-0.7, 0.7]) {
      l.push(X(0.92, 0.1, x, 0.93, 0, AHSAP[2], 26), boya(new THREE.TorusGeometry(0.9, 0.045, 5, 28).rotateY(Math.PI / 2).translate(x, 0.93, 0), 0x6b4a2e), X(0.13, 0.16, x + Math.sign(x) * 0.02, 0.93, 0, 0x4a4f52, 10));
      for (let i = 0; i < 6; i++) l.push(X(0.035, 0.14, x + Math.sign(x) * 0.02, 0.93 + Math.sin(i * 1.047) * 0.5, Math.cos(i * 1.047) * 0.5, 0x4a4f52, 6));
      l.push(K(0.16, 0.16, 0.3, x, 0.08, 0.62, SARI), K(0.16, 0.16, 0.3, x, 0.08, -0.62, SARI));
    }
    return kat(l);
  },
  kupa: () => {
    // Stadyumun önü: kaidesinde dev kupa
    const PARLAK: F = (x, y, z) => 0.84 + 0.3 * Math.sin(Math.atan2(z, x) * 5 + y * 2) ** 2;
    return kat([Y(1.6, 0.16, 1.0, 0, 0.08, 0, 0xf4f1e8), Y(1.4, 0.66, 0.86, 0, 0.42, 0, 0xb5141d), K(1.48, 0.08, 0.94, 0, 0.78, 0, 0xf4f1e8),
      L([[0, 0], [0.34, 0], [0.34, 0.08], [0.16, 0.16], [0.08, 0.34], [0.11, 0.46], [0.3, 0.62], [0.42, 0.9], [0.46, 1.24], [0.5, 1.3], [0.46, 1.32], [0.4, 1.2], [0, 1.1]], 0xf2b81e, 26, PARLAK).translate(0, 0.82, 0),
      ...[-1, 1].map((s) => T([[s * 0.44, 2.02, 0], [s * 0.72, 2.0, 0], [s * 0.7, 1.68, 0], [s * 0.34, 1.5, 0]], 0.045, 0xe0a010, 12)),
      ...sira(2, (i) => boya(new THREE.BoxGeometry(0.12, 0.62, 0.02).rotateZ(i ? 0.22 : -0.22).translate(i ? 0.12 : -0.12, 1.02, 0.36), i ? 0xffffff : 0xd8271e))]);
  },
  taktik: () => {
    // Saha: antrenörün tekerlekli taktik tahtası
    const c = (w: number, h: number, x: number, y: number) => K(w, h, 0.01, x, y, 0.045, 0xffffff);
    const l: G[] = [K(1.84, 1.62, 0.05, 0, 1.24, 0, 0xdfe4e6), K(1.72, 1.5, 0.03, 0, 1.24, 0.024, 0x1f7a3a), c(1.6, 0.03, 0, 1.24), c(1.6, 0.03, 0, 1.92), c(1.6, 0.03, 0, 0.56), c(0.03, 1.38, -0.8, 1.24), c(0.03, 1.38, 0.8, 1.24), c(0.8, 0.025, 0, 1.68), c(0.8, 0.025, 0, 0.8), ...iki(0.4, (x) => [c(0.025, 0.24, x, 1.8), c(0.025, 0.24, x, 0.68)]).flat(), boya(new THREE.TorusGeometry(0.2, 0.014, 5, 24).translate(0, 1.24, 0.045), 0xffffff)];
    [[-0.5, 1.5, 0], [0.1, 1.44, 0], [0.55, 1.56, 0], [-0.2, 1.05, 1], [0.45, 1.0, 1], [-0.6, 0.86, 1], [0.05, 0.68, 1]].forEach(([x, y, t]) => l.push(boya(new THREE.CylinderGeometry(0.07, 0.07, 0.04, 14).rotateX(Math.PI / 2).translate(x, y, 0.06), t ? 0xffd23a : 0xe0342c)));
    l.push(T([[-0.2, 1.05, 0.06], [0, 1.2, 0.06], [0.28, 1.3, 0.06], [0.5, 1.5, 0.06]], 0.016, 0xffd23a, 10));
    for (const x of [-0.86, 0.86]) l.push(K(0.06, 0.5, 0.06, x, 0.3, 0, 0x5d6266), K(0.07, 0.06, 0.74, x, 0.12, 0, 0x5d6266), ...iki(0.32, (z) => X(0.055, 0.05, x, 0.055, z, 0x24262a, 10)));
    return kat(l);
  },
  kumhavuz: () => {
    // Site: çocuk parkının kum havuzu; kumdan kale, kova, kürek
    const l: G[] = [K(1.74, 0.2, 0.66, 0, 0.12, 0, 0xe8c98a), ...iki(0.36, (z) => Y(1.92, 0.28, 0.1, 0, 0.14, z, 0x1f9aa8)), ...iki(0.91, (x) => Y(0.1, 0.28, 0.8, x, 0.14, 0, 0xf2b705))];
    const kule = (x: number, z: number, r: number, h: number) => l.push(C(r * 0.8, r, h, x, 0.2 + h / 2, z, 0xd9b06a, 12), ...sira(5, (i) => K(0.05, 0.06, 0.05, x + Math.cos(i * 1.257) * r * 0.66, 0.22 + h, z + Math.sin(i * 1.257) * r * 0.66, 0xe8c98a)));
    kule(-0.3, 0, 0.17, 0.34);
    kule(0.12, -0.06, 0.2, 0.46);
    kule(-0.08, 0.16, 0.11, 0.24);
    l.push(L([[0, 0], [0.1, 0], [0.145, 0.24], [0.155, 0.25], [0.13, 0.24], [0, 0.18]], 0xd8271e, 14).translate(0.58, 0.22, 0.02), boya(new THREE.TorusGeometry(0.14, 0.012, 5, 14, Math.PI).translate(0.58, 0.46, 0.02), 0xffffff), T([[-0.74, 0.22, 0.1], [-0.62, 0.62, 0]], 0.022, 0xf08a24, 1), K(0.13, 0.14, 0.02, -0.6, 0.66, 0, 0xf08a24, -0.28));
    return kat(l);
  },
  yayik: () => {
    // Kıra Dağı: üç sırığa asılı yayık, altında ayran bakracı ve kilim örtülü minder
    const l: G[] = [T([[-0.82, 0, 0.3], [0, 2.12, 0], [0.08, 2.3, -0.02]], 0.045, AHSAP[1], 2), T([[0.82, 0, 0.3], [0, 2.12, 0], [-0.08, 2.3, -0.02]], 0.045, AHSAP[0], 2), T([[0, 0, -0.6], [0, 2.12, 0], [0, 2.3, 0.05]], 0.045, AHSAP[2], 2), boya(new THREE.TorusGeometry(0.09, 0.03, 6, 12).rotateX(Math.PI / 2).translate(0, 2.1, 0), 0xe8d8b0)];
    l.push(...iki(0.42, (x) => T([[x, 1.18, 0.08], [0, 2.06, 0.02]], 0.018, 0xe8d8b0, 1)), X(0.29, 1.24, 0, 1.06, 0.1, 0xa86a34, 18), ...sira(5, (i) => boya(new THREE.TorusGeometry(0.295, 0.022, 5, 20).rotateY(Math.PI / 2).translate(-0.56 + i * 0.28, 1.06, 0.1), i % 2 ? 0xd8b04a : 0x5a3418)), C(0.08, 0.09, 0.1, 0, 1.38, 0.1, 0x5a3418));
    l.push(L([[0, 0], [0.24, 0], [0.3, 0.2], [0.22, 0.36], [0.25, 0.4], [0.2, 0.37], [0, 0.34]], 0xc9743a, 18).translate(-0.34, 0, 0.2), C(0.2, 0.2, 0.01, -0.34, 0.355, 0.2, 0xffffff, 16), Y(0.62, 0.22, 0.46, 0.4, 0.11, 0.2, 0xa3261c), K(0.63, 0.05, 0.47, 0.4, 0.13, 0.2, 0xf2d9a0), K(0.12, 0.225, 0.465, 0.4, 0.115, 0.2, 0x1f5f7a));
    return kat(l);
  },
  kelek: () => {
    // Malabadi: şişirilmiş tulumların üstüne bağlanmış sırıklar, eski nehir salı
    const l: G[] = [];
    for (let k = 0; k < 2; k++) for (let i = 0; i < 5; i++) l.push(S(0.2, -0.74 + i * 0.37, 0.2, 0.24 - k * 0.48, [0x8a5a34, 0xb98452, 0x6e4628][(i + k) % 3], 0.92, 0.98, 1.25, petek), S(0.05, -0.74 + i * 0.37, 0.24, 0.5 - k * 1.0, 0x4a2e1a));
    for (let i = 0; i < 5; i++) l.push(X(0.055, 1.9, 0, 0.45, -0.34 + i * 0.17, AHSAP[i % 3], 8));
    for (let i = 0; i < 4; i++) l.push(boya(new THREE.CylinderGeometry(0.045, 0.045, 0.86, 8).rotateX(Math.PI / 2).translate(-0.72 + i * 0.48, 0.55, 0), AHSAP[(i + 1) % 3]), boya(new THREE.TorusGeometry(0.075, 0.022, 5, 10).translate(-0.72 + i * 0.48, 0.52, 0.36), 0xf0e2c0));
    l.push(T([[-0.86, 0.64, 0.1], [0.5, 0.72, -0.02]], 0.026, 0xc79a62, 1), K(0.38, 0.03, 0.17, 0.68, 0.72, -0.02, 0xd8271e, 0.05));
    return kat(l);
  },
  bakirci: () => {
    // Hasankeyf: bakırcının dövme tepsileri, ibrikleri, kazanı
    const BAKIR = [0xd9793a, 0xe89a58, 0xb85f28];
    const dovme: F = (x, y, z) => 0.86 + 0.2 * Math.sin(x * 46 + z * 12) * Math.sin(y * 44);
    const l: G[] = [...iki(0.84, (x) => direk(x, -0.36, 2.2, 0x4a2e1a)), K(1.76, 1.3, 0.04, 0, 1.36, -0.38, 0x3f5a5a), K(1.76, 0.36, 0.04, 0, 2.05, -0.04, 0x3a2014), ...iki(0.86, (x) => K(0.05, 0.05, 0.4, x, 2.18, -0.2, 0x4a2e1a)), ...sandik(1.76, 0.62, 0.9)];
    // Asılı tepsiler
    [[-0.56, 1.42, 0.27], [0, 1.52, 0.31], [0.57, 1.42, 0.27]].forEach(([x, y, r], i) => l.push(boya(new THREE.CylinderGeometry(r, r, 0.03, 26).rotateX(Math.PI / 2).translate(x, y, -0.33), BAKIR[1], dovme), boya(new THREE.TorusGeometry(r, 0.022, 6, 26).translate(x, y, -0.31), BAKIR[2]), boya(new THREE.TorusGeometry(r * 0.55, 0.012, 5, 22).translate(x, y, -0.305), BAKIR[2]), boya(new THREE.CircleGeometry(r * 0.22, 8).translate(x, y, -0.31), i % 2 ? 0x1f7a8c : 0xf4dfae)));
    // Tezgâhta kazan ve ibrikler
    l.push(L([[0, 0], [0.2, 0], [0.28, 0.12], [0.27, 0.28], [0.31, 0.32], [0.26, 0.31], [0, 0.26]], BAKIR[0], 22, dovme).translate(0, 0.65, 0.12));
    for (const x of [-0.58, 0.58]) {
      const s = Math.sign(x);
      l.push(L([[0, 0], [0.13, 0], [0.18, 0.12], [0.15, 0.26], [0.06, 0.36], [0.055, 0.48], [0.09, 0.52], [0, 0.6]], BAKIR[x < 0 ? 0 : 1], 18, dovme).translate(x, 0.65, 0.14), T([[x - s * 0.16, 0.8, 0.14], [x - s * 0.28, 0.98, 0.14], [x - s * 0.3, 1.1, 0.14]], 0.024, BAKIR[2], 8), T([[x + s * 0.06, 1.12, 0.14], [x + s * 0.24, 1.08, 0.14], [x + s * 0.16, 0.8, 0.14]], 0.02, BAKIR[2], 8));
    }
    return kat(l);
  },
} satisfies Partial<Record<Kind, () => G>>);
/** Kendi ışığıyla yanan parçalar: ampuller, ışıklı şeritler, kor */
export const YERLI_ISIK: Partial<Record<Kind, () => G>> = {
  isikagac: () => kat([...sira(110, (i) => {
    // Taç: kürenin üstüne eşit dağılmış pembe-beyaz ışıklar
    const y = 1 - (i + 0.5) / 55;
    const [a, r] = [i * 2.4, Math.sqrt(1 - y * y)];
    return boya(new THREE.IcosahedronGeometry(0.062, 0).translate(Math.cos(a) * r * 0.74, 1.86 + y * 0.66, Math.sin(a) * r * 0.74), [0xff8ac0, 0xffd6ea, 0xff5fa2, 0xffffff][i % 4]);
  }), ...sira(12, (i) => boya(new THREE.IcosahedronGeometry(0.035, 0).translate(Math.cos(i * 0.524) * 0.64, 0.36, Math.sin(i * 0.524) * 0.64), 0x57d8ff))]),
  isikpano: () => kat([K(1.84, 0.05, 0.02, 0, 0.12, 0.09, 0xffc65a), K(1.84, 0.05, 0.02, 0, 0.52, 0.09, 0xffc65a), ...sira(9, (i) => boya(new THREE.CircleGeometry(0.085, 12).translate(-0.8 + i * 0.2, 0.32, 0.085), i % 2 ? 0xff5a3a : 0x57d8ff))]),
  isikkemer: () => kat([...sira(25, (i) => N(0.045, -0.98 + i * 0.0817, 2.66 - 0.24 * Math.abs(Math.sin((i / 24) * Math.PI * 5)), 0.05, [0xffd76a, 0xff6a4a, 0x6ae0ff, 0x8aff9a][i % 4])), K(1.98, 0.03, 0.02, 0, 2.09, 0.08, 0xffd76a), K(1.98, 0.03, 0.02, 0, 1.47, 0.08, 0xffd76a)]),
  kestane: () => kat([C(0.4, 0.4, 0.01, -0.24, 1.125, 0, 0xff6a1c, 20), ...iki(0.7, (x) => S(0.09, x, 1.86, 0.3, 0xffd98a)), K(1.5, 0.03, 0.02, 0, 0.5, 0.45, 0xffb84a)]),
  ledpano: () => kat([K(1.76, 0.03, 0.02, 0, 2.28, 0.135, 0x57d8ff), K(1.76, 0.03, 0.02, 0, 0.58, 0.135, 0x57d8ff), ...iki(0.88, (x) => K(0.03, 1.72, 0.02, x, 1.43, 0.135, 0x57d8ff)), ...sira(9, (i) => K(0.12, 0.06 + 0.16 * Math.abs(Math.sin(i * 1.3)), 0.02, -0.72 + i * 0.18, 0.66 + 0.08 * Math.abs(Math.sin(i * 1.3)), 0.14, i % 2 ? 0xff5ab0 : 0xffd76a))]),
};
