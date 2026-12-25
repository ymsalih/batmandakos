/**
 * Site: stadyumdan sonraki yeşil lojman mahallesi. Ortada kiremit rengi parke yürüyüş yolu, iki yanında çim ve ağaçlar;
 * arkada servis yolları, kırma çatılı evler, çim saha, havuz, tenis kortları, çay bahçesi ve yazlık sinema.
 * Yerel ölçü gezi.ts'teki gibidir: x yolun enine (sol eksi), q yerin başından ileri; metre. Modellerin yüzü +z'ye bakar.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { boya, doku, kutu, silindir } from './gezi.ts';
import type { Ekle, GeziMat, Koy } from './gezi.ts';
import { mulberry32 } from './sim.ts';

type G = THREE.BufferGeometry;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
export const SITE_BOY = 500;

// ------------------------------------------------------------------ Dokular
/** Kiremit rengi parke: enine 9,2 m, boyuna 8 m; tuğlalar yola enine, şaşırtmalı */
export function siteYol(c: CanvasRenderingContext2D, R: () => number, W: number, H: number): void {
  c.fillStyle = '#6f5644';
  c.fillRect(0, 0, W, H);
  const [n, m] = [40, 72];
  const [a, b] = [W / n, H / m];
  for (let j = 0; j < m; j++)
    for (let i = -1; i < n; i++) {
      const k = (R() - 0.5) * 34;
      const kenar = i < 1 || i > n - 3;
      c.fillStyle = kenar ? `rgb(${150 + k},${140 + k},${126 + k})` : `rgb(${174 + k},${116 + k * 0.85},${88 + k * 0.75})`;
      c.fillRect((i + (j % 2) / 2) * a, j * b, a - 2, b - 2);
    }
  // Kenarlarda çimden taşan toprak
  for (const [x, y] of [[0, 1], [W, -1]]) {
    const g = c.createLinearGradient(x, 0, x + y * W * 0.05, 0);
    g.addColorStop(0, 'rgba(86,96,52,.75)');
    g.addColorStop(1, 'rgba(86,96,52,0)');
    c.fillStyle = g;
    c.fillRect(y > 0 ? 0 : W * 0.95, 0, W * 0.05, H);
  }
}
/** Kiremit: 2,4 m */
export const kiremitDokusu = (aniso: number) =>
  doku('kiremit', 256, 256, aniso, (c, R) => {
    c.fillStyle = '#7a4632';
    c.fillRect(0, 0, 256, 256);
    const [n, m] = [10, 7];
    const [a, b] = [256 / n, 256 / m];
    for (let j = 0; j < m; j++)
      for (let i = 0; i < n; i++) {
        const k = (R() - 0.5) * 40;
        const g = c.createLinearGradient(i * a, 0, (i + 1) * a, 0);
        for (const [o, l] of [[0, 0.62], [0.4, 1.1], [0.7, 1], [1, 0.6]]) g.addColorStop(o, `rgb(${(166 + k) * l},${(94 + k * 0.7) * l},${(70 + k * 0.5) * l})`);
        c.fillStyle = g;
        c.fillRect(i * a, j * b, a, b - 3);
      }
  });

// ------------------------------------------------------------------ Modeller
/** Kutu: ortası x, z; tabanı y */
const K = (x: number, y: number, z: number, w: number, h: number, d: number, r: number): G => boya(new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z), r);
/** Dört yana eğimli kiremit çatı; w, d saçak dahil */
function cati(w: number, d: number, y: number, h: number, x0 = 0, z0 = 0): G {
  const [a, b] = [w / 2, d / 2];
  const s = Math.max(0, a - b);
  const [A, B, C, D, E, F] = [V(-a, y, b), V(a, y, b), V(a, y, -b), V(-a, y, -b), V(-s, y + h, 0), V(s, y + h, 0)];
  const egik = Math.hypot(b, h) / 2.4;
  const p: number[] = [];
  const u: number[] = [];
  const kose = (v: THREE.Vector3, enine: number, t: number) => {
    p.push(v.x + x0, v.y, v.z + z0);
    u.push(enine / 2.4, t);
  };
  for (const [l, r, tl, tr, y2] of [[A, B, E, F, 1], [C, D, F, E, -1]] as const) {
    kose(l, l.x * y2, 0); kose(r, r.x * y2, 0); kose(tr, tr.x * y2, egik);
    kose(l, l.x * y2, 0); kose(tr, tr.x * y2, egik); kose(tl, tl.x * y2, egik);
  }
  for (const [l, r, t] of [[B, C, F], [D, A, E]]) {
    kose(l, l.z, 0); kose(r, r.z, 0); kose(t, 0, egik);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
  g.computeVertexNormals();
  return g;
}
const AHSAP = 0x6b4a33;
const DUVAR = [0xb9a988, 0xb0a592, 0xb89f7c];
/** Çerçeveli pencere; kanat: ahşap kepenk */
function pencere(x: number, y: number, z: number, w: number, h: number, kanat = false): G[] {
  return [
    K(x, y, z, w + 0.16, h + 0.16, 0.08, 0xe9e4d8), K(x, y + 0.08, z + 0.03, w, h, 0.08, 0x3b474d), K(x, y + 0.08, z + 0.05, 0.05, h, 0.07, 0xe9e4d8), K(x, y - 0.08, z + 0.08, w + 0.34, 0.08, 0.24, 0xbdb5a4),
    ...(kanat ? [-1, 1].map((s) => K(x + s * (w / 2 + 0.36), y, z + 0.03, 0.5, h + 0.16, 0.07, 0x5d6a4c)) : []),
  ];
}
/** Bahçeli tek katlı ev: 12 × 9 m, önünde sundurma */
function ev(i: number): { duz: G; cati: G } {
  const y = i % 2 ? -1 : 1;
  const d = DUVAR[i % 3];
  const duz = [
    K(0, 0, 0, 12.1, 0.5, 9.1, 0x8f8778), K(0, 0.5, 0, 12, 2.9, 9, d), K(0, 3.3, 0, 13, 0.16, 10, 0xe2dccd),
    // Sundurma: döşeme, basamak, direkler, korkuluk
    K(y * 2.6, 0, 5.9, 6.4, 0.5, 2.8, 0xa9a08e), K(y * 0.4, 0, 7.6, 1.5, 0.25, 0.7, 0xb5ad9c), K(y * 2.6, 2.95, 5.9, 6.8, 0.2, 3.2, 0xe2dccd),
    ...[-0.5, 2.6, 5.7].map((x) => K(y * x, 0.5, 7.05, 0.2, 2.5, 0.2, 0xe6dfcf)),
    K(y * 4.15, 1.25, 7.05, 2.95, 0.08, 0.1, AHSAP), ...Array.from({ length: 9 }, (_, k) => K(y * (2.95 + k * 0.32), 0.5, 7.05, 0.05, 0.78, 0.05, AHSAP)),
    // Kapı
    K(y * 0.6, 0.5, 4.52, 1.2, 2.25, 0.1, 0xe9e4d8), K(y * 0.6, 0.5, 4.56, 1, 2.12, 0.1, AHSAP),
    ...pencere(y * 3.7, 1.3, 4.52, 1.9, 1.35), ...pencere(y * -3.4, 1.3, 4.52, 1.9, 1.35, true),
    // Baca, su deposu yok; yan pencereler
    K(y * -3.2, 4, -1.4, 0.7, 2.1, 0.6, 0xa58a74), K(y * -3.2, 6.1, -1.4, 0.9, 0.12, 0.8, 0x8f8778),
  ];
  for (const s of [-1, 1]) for (const z of [-2.2, 1.9]) duz.push(...pencere(0, 1.3, 0, 1.5, 1.3).map((g) => g.rotateY((s * Math.PI) / 2).translate(s * 6.02, 0, z)));
  return { duz: mergeGeometries(duz)!, cati: mergeGeometries([cati(13.4, 10.4, 3.44, 2.2), cati(7, 4.6, 3.13, 0.9, y * 2.6, 5.6)])! };
}
/** İki katlı lojman: 26 × 9 m, üç girişli; merdiven boşlukları delikli beton panel */
function blok(): { duz: G; cati: G } {
  const duz = [K(0, 0, 0, 26.1, 0.5, 9.1, 0x8a8375), K(0, 0.5, 0, 26, 5.9, 9, 0xb5a78e), K(0, 3.42, 0, 26.12, 0.14, 9.12, 0xbab09c), K(0, 6.3, 0, 27, 0.18, 10, 0xe2dccd)];
  for (const x of [-8.7, 0, 8.7]) {
    duz.push(K(x, 0.5, 4.5, 2.5, 5.8, 0.16, 0xb0a794), K(x, 0.3, 4.62, 1.3, 2.2, 0.08, 0x4e3b2d), K(x, 2.75, 5, 2.5, 0.14, 1.3, 0xe2dccd), K(x, 0, 5.2, 2, 0.3, 1.4, 0xa39b8a));
    // Izgara panel
    for (let r = 0; r < 6; r++) for (let s = 0; s < 4; s++) duz.push(K(x - 0.75 + s * 0.5, 3.15 + r * 0.5, 4.6, 0.32, 0.32, 0.05, 0x4c4a45));
    for (const s of [-1, 1]) for (const y of [1.3, 4.25]) duz.push(...pencere(x + s * 2.75, y, 4.52, 1.7, 1.35));
  }
  // Balkonlar
  for (const x of [-4.35, 4.35]) duz.push(K(x, 3.42, 5.2, 2.4, 0.14, 1.5, 0xc8bea9), K(x, 3.56, 5.92, 2.4, 0.85, 0.07, 0xb99f7d), K(x, 3.56, 4.53, 1, 2.1, 0.06, 0x3b474d), K(x, 0.5, 4.53, 1.6, 2.1, 0.06, 0x3b474d));
  for (const x of [-7, 6]) duz.push(K(x, 7, -1, 0.8, 1.9, 0.7, 0xa58a74));
  return { duz: mergeGeometries(duz)!, cati: cati(27.4, 10.4, 6.46, 2.4) };
}
/** Köşeleri kaydırıp yaprak gibi benekler: aynı yerdeki köşeler birlikte kayar */
function yaprakla(g: G, oy: number, tohum: number, y0: number, y1: number, ton = 1): G {
  const q = g.index ? g.toNonIndexed() : g;
  const p = q.getAttribute('position');
  const c = new Float32Array(p.count * 3);
  const a = new THREE.Color();
  const r = (x: number, y: number, z: number) => {
    const s = Math.sin(x * 91.7 + y * 47.3 + z * 73.1 + tohum * 13.7) * 43758.55;
    return s - Math.floor(s);
  };
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => Math.round(v * 1000) / 1000 + 0);
    const n = r(x, y, z);
    p.setXYZ(i, x + (n - 0.5) * oy, y + (r(z, x, y) - 0.5) * oy, z + (r(y, z, x) - 0.5) * oy);
    a.setHex(n < 0.5 ? 0x4b6632 : 0x5e7a3d).multiplyScalar(ton * (0.58 + 0.44 * ((y - y0) / (y1 - y0)) + n * 0.14));
    c.set([a.r, a.g, a.b], i * 3);
  }
  q.setAttribute('color', new THREE.BufferAttribute(c, 3));
  q.computeVertexNormals();
  return q;
}
/** Budanmış çit: tepesi ve yüzü hafif girintili yeşil kutu */
export function cali(w: number, h: number, d: number, tohum: number, y0 = 0, t = 0.16): G {
  const g = new THREE.BoxGeometry(w, h, d, Math.max(2, Math.round(w / t)), Math.max(2, Math.round(h / t)), Math.max(2, Math.round(d / t))).translate(0, h / 2 + y0, 0);
  return yaprakla(g, 0.07, tohum, y0, y0 + h);
}
/** Gül dalı: yeşil küme ve çiçekler */
export function gulluk(r: number, n: number, tohum: number, renkler: number[]): G[] {
  const Q = mulberry32(tohum);
  const l: G[] = [];
  for (let i = 0; i < 5; i++) l.push(yaprakla(new THREE.IcosahedronGeometry(r * (0.5 + Q() * 0.2), 1).translate((Q() - 0.5) * r, r * (0.45 + Q() * 0.5), (Q() - 0.5) * r), r * 0.24, tohum + i, 0, r * 1.5));
  for (let i = 0; i < n; i++) {
    const [a, b] = [Q() * 6.28, Q() * 1.2];
    l.push(boya(new THREE.IcosahedronGeometry(0.055 + Q() * 0.03, 0).translate(Math.cos(a) * Math.cos(b) * r * 0.98, r * (0.55 + Math.sin(b) * 0.85), Math.sin(a) * Math.cos(b) * r * 0.98), renkler[i % renkler.length]));
  }
  return l;
}

/** Tek geometrili çoklular: view.ts sürüye çevirir */
export function siteSuruler(M: GeziMat): [string, { geo: G; mat: THREE.Material; golge?: boolean }[], number][] {
  const l: ReturnType<typeof siteSuruler> = [];
  for (const i of [0, 1, 2]) {
    const e = ev(i);
    l.push([`si_ev${i}`, [{ geo: e.duz, mat: M.duz, golge: true }, { geo: e.cati, mat: M.kiremit, golge: true }], 40]);
  }
  const b = blok();
  l.push(['si_blok', [{ geo: b.duz, mat: M.duz, golge: true }, { geo: b.cati, mat: M.kiremit, golge: true }], 6]);
  // Yola eğilen tek kollu lamba: kolu +x'e uzanır
  const kol = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, 0, 0), V(0.02, 2.6, 0), V(0.12, 4.4, 0), V(0.5, 5.3, 0), V(1.15, 5.62, 0)]), 14, 0.055, 6);
  l.push(['si_lamba', [{ geo: mergeGeometries([boya(kol, 0x9aa0a0), silindir(0, 0, 0, 0.1, 0.13, 0.45, 0x7d8484, 8), boya(new THREE.SphereGeometry(0.3, 8, 5).scale(1.35, 0.26, 0.6).translate(1.4, 5.62, 0), 0xd8d6cc)])!, mat: M.duz, golge: true }], 60]);
  l.push(['si_cit', [{ geo: mergeGeometries([cali(4, 0.95, 0.6, 1, 0, 0.3)])!, mat: M.duz, golge: true }], 260]);
  for (const [ad, ince, n] of [['si_top', 4, 40], ['si_topu', 1, 160]] as const) l.push([ad, [{ geo: mergeGeometries([0, 1, 2].map((i) => yaprakla(new THREE.IcosahedronGeometry(0.58 - i * 0.12, ince).scale(1, 0.9, 1).translate(i * 0.42 - 0.35, 0.42 - i * 0.06, i * 0.24), 0.09, i + 3, 0, 0.95, 0.85)))!, mat: M.duz, golge: true }], n]);
  [[0xa3262c, 0xb8434a], [0xc98a92, 0xe0c4c2], [0xd8cfae, 0xc9a24a]].forEach((r, i) => l.push([`si_gul${i}`, [{ geo: mergeGeometries(gulluk(0.5, 20, 5 + i, r))!, mat: M.duz, golge: true }], 120]));
  // Uzak ağaç: az köşeli, üç dört yaprak kümesi
  const kume = [[0, 3.7, 0, 2], [1.2, 3, 0.5, 1.4], [-1.2, 3.1, -0.4, 1.45], [0.1, 4.9, -0.2, 1.35]].map(([x, y, z, r], i) => yaprakla(new THREE.IcosahedronGeometry(r, 1).translate(x, y, z), r * 0.4, i + 2, 1.4, 6, 0.62));
  l.push(['si_agac', [{ geo: mergeGeometries([silindir(0, 0, 0, 0.12, 0.2, 2.4, 0x55452f, 5), ...kume])!, mat: M.duz }], 420]);
  // Şezlong ve havuz şemsiyesi
  const sezlong = [K(0, 0.28, 0.25, 0.62, 0.05, 1.3, 0xe4e0d4), boya(new THREE.BoxGeometry(0.62, 0.05, 0.75).rotateX(0.7).translate(0, 0.52, -0.66), 0xe4e0d4), ...[-0.27, 0.27].flatMap((x) => [-0.35, 0.8].map((z) => K(x, 0, z, 0.05, 0.28, 0.05, 0x9aa0a0)))];
  l.push(['si_sezlong', [{ geo: mergeGeometries(sezlong)!, mat: M.duz }], 40]);
  l.push(['si_semsiye', [{ geo: mergeGeometries([silindir(0, 0, 0, 0.03, 0.03, 2.3, 0xc9c4b6, 6), boya(new THREE.ConeGeometry(1.35, 0.5, 8).translate(0, 2.35, 0), 0x5f7f86), boya(new THREE.CylinderGeometry(1.36, 1.36, 0.1, 8, 1, true).translate(0, 2.07, 0), 0xdcd6c6)])!, mat: M.duz, golge: true }], 24]);
  // Sinema sırası: yan yana altı sandalye
  const sira = Array.from({ length: 6 }, (_, i) => i * 0.62 - 1.55).flatMap((x) => [K(x, 0.4, 0, 0.5, 0.05, 0.45, 0x8a5c36), K(x, 0.45, -0.22, 0.5, 0.45, 0.04, 0x8a5c36), K(x - 0.22, 0, 0, 0.04, 0.4, 0.4, 0x4a4f52), K(x + 0.22, 0, 0, 0.04, 0.4, 0.4, 0x4a4f52)]);
  l.push(['si_sira', [{ geo: mergeGeometries(sira)!, mat: M.duz }], 40]);
  return l;
}

// ------------------------------------------------------------------ Yerleşim
/** Servis yolu: yürüyüş yolunun iki yanında */
const SERVIS = [15, 20.5];
/** Ağaç dikilmeyecek yerler: [x0, x1, q0, q1] */
const DOLU: [number, number, number, number][] = [
  [-21.5, -14, 20, 500], [14, 21.5, 20, 500], [22, 69, 28, 102], [22, 62, 106, 170], [22, 50, 174, 232], [-40, -21, 34, 106], [-64, -21, 114, 164], [-46, -21, 170, 256],
  [21, 38, 236, 482], [-38, -21, 262, 482], [-62, -46, 262, 482], [46, 62, 236, 482],
];
/** Yol kenarındaki ağaçların ara verdiği yerler: saha, havuz, sinema, kort, çay bahçesi ve pompa görünsün. [baş, son, yan] */
const ARALIK = [[56, 78, 1], [122, 146, 1], [190, 212, 1], [60, 72, -1], [128, 148, -1], [186, 204, -1], [228, 244, -1]];
const dolu = (x: number, q: number) => DOLU.some(([a, b, c, d]) => x > a - 1.5 && x < b + 1.5 && q > c - 1 && q < d + 1);

/** 100 m'lik parça. k: yerin başına göre koyar */
export function siteParca(sira: number, k: (suru: string, x: number, y: number | null, q: number, ry: number, r?: number, olc?: number, m?: [number, number]) => void, ekle: Ekle, M: GeziMat, levhaYuz: (i: number, w: number, h: number) => G): void {
  const Q = sira * 100;
  const R = mulberry32(sira * 173 + 41);
  const duz: G[] = [];
  const kisalt = (a: number, b: number): [number, number] | null => (b <= Q || a >= Q + 100 ? null : [Math.max(a, Q), Math.min(b, Q + 100)]);
  const icinde = (q: number) => q >= Q && q < Q + 100;
  /** Yere serili düz renk */
  const ser = (x0: number, x1: number, q0: number, q1: number, y: number, h: number) => {
    const s = kisalt(q0, q1);
    if (s) duz.push(boya(new THREE.PlaneGeometry(x1 - x0, s[1] - s[0]).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, y, -(s[0] + s[1]) / 2), h));
  };
  const boyuna = (x0: number, x1: number, q0: number, q1: number, y0: number, y1: number, h: number) => {
    const s = kisalt(q0, q1);
    if (s) duz.push(kutu(x0, y0, s[0], x1, y1, s[1], h));
  };
  /** Çerçeve çizgisi */
  const cerceve = (x0: number, x1: number, q0: number, q1: number, y: number, h: number, w = 0.1) => {
    ser(x0, x1, q0, q0 + w, y, h);
    ser(x0, x1, q1 - w, q1, y, h);
    ser(x0, x0 + w, q0, q1, y, h);
    ser(x1 - w, x1, q0, q1, y, h);
  };

  // Servis yolları ve dışa giden sokaklar: koyu asfalt, açık bordür
  for (const y of [-1, 1]) {
    const [a, b] = y < 0 ? [-SERVIS[1], -SERVIS[0]] : SERVIS;
    ser(a, b, 28, 486, 0.02, 0x63635f);
    for (const x of [a, b]) boyuna(x - 0.1, x + 0.1, 28, 486, -0.1, 0.13, 0xc2bcad);
    for (const q of y < 0 ? [108, 256] : [103, 171, 232]) ser(y < 0 ? -110 : b, y < 0 ? a : 110, q, q + 4.5, 0.01, 0x63635f);
    // Yürüyüş yolunun bordürü
    boyuna(y * 4.68 - 0.08, y * 4.68 + 0.08, 0, SITE_BOY, -0.1, 0.05, 0xbab2a2);
  }

  // ---- Giriş kapısı: bekçi kulübesi, kalkık kollar
  if (icinde(22)) {
    for (const x of [-5.9, 5.9]) duz.push(kutu(x - 0.5, 0, 21.4, x + 0.5, 5.5, 22.6, 0xb08a6c), kutu(x - 0.62, 0, 21.3, x + 0.62, 0.6, 22.7, 0x8f8778), kutu(x - 0.62, 5.3, 21.3, x + 0.62, 5.5, 22.7, 0xe2dccd));
    duz.push(kutu(-7, 5.5, 20.6, 10.4, 5.8, 23.4, 0xe2dccd), kutu(-7.1, 5.8, 20.5, 10.5, 6.02, 23.5, 0x9c5a42));
    duz.push(kutu(-4.3, 5.62, 21.05, 4.3, 6.98, 21.35, 0x2d4f3a));
    ekle(levhaYuz(5, 8.2, 1.2).translate(0, 6.3, -21.02), M.levha);
    // Kulübe
    duz.push(kutu(7, 0, 20.9, 9.9, 0.9, 23.2, 0xd3c8b3), kutu(7.05, 0.9, 20.95, 9.85, 2.3, 23.15, 0x3b474d), kutu(6.95, 2.3, 20.85, 9.95, 2.75, 23.25, 0xd3c8b3));
    for (const x of [7.05, 8.45, 9.85]) duz.push(kutu(x - 0.06, 0.9, 20.88, x + 0.06, 2.3, 21, 0xe9e4d8));
    // Kalkık kollar: kırmızı beyaz
    for (const y of [-1, 1]) {
      duz.push(kutu(y * 5.15 - 0.16, 0, 19.7, y * 5.15 + 0.16, 1.05, 20.1, 0xc29a34));
      for (let i = 0; i < 7; i++) duz.push(boya(new THREE.BoxGeometry(0.1, 0.6, 0.05).translate(0, 0.3 + i * 0.6, 0).rotateZ(-y * 0.12).translate(y * 5.15, 0.95, -19.66), i % 2 ? 0xe9e4d8 : 0xa3332c));
    }
    // Bahçe duvarı
    for (const y of [-1, 1]) for (const [a, b] of [[y < 0 ? 6.4 : 10, 15], [20.5, 110]]) duz.push(kutu(y < 0 ? -b : a, -0.6, 21.8, y < 0 ? -a : b, 0.75, 22.2, 0xc9bda5), kutu(y < 0 ? -b : a, 0.75, 21.75, y < 0 ? -a : b, 0.85, 22.25, 0x9c5a42));
  }
  for (let x = 21; x < 108; x += 4) for (const y of [-1, 1]) k('gz_parmak', y * x + (y < 0 ? 0 : 4), 0.75, 22, Math.PI / 2, 4, 1, [-99, 200]);

  // ---- Yol kenarı: ağaçlar, lambalar, gül tarhları, çalılar
  for (let i = 0, q = 32; q < SITE_BOY - 8; q += 9.5, i++) {
    for (const y of [-1, 1]) {
      if (ARALIK.some(([a, b, s]) => s === y && q > a && q < b)) continue;
      const cam = (i + (y > 0 ? 1 : 0)) % 3 === 0;
      const x = y * (8.3 + (i % 3) * 1.2);
      const o = 1.02 + R() * 0.3;
      if (cam) {
        k('a_cam', x, null, q, i, 4, o, [-99, 70]);
        k('gz_cam', x, null, q, i, 4, o * 1.1, [70, 480]);
      } else {
        k('agac', x, null, q, i * 1.7, 5, o * 0.92, [-99, 62]);
        k('si_agac', x, null, q, i * 1.7, 5, o * 1.05, [62, 480]);
      }
    }
    if (i % 2 === 0) k('si_lamba', (i % 4 ? 1 : -1) * 5.35, 0, q + 4, i % 4 ? Math.PI : 0, 5, 1, [-99, 260]);
    const y = i % 2 ? 1 : -1;
    // Uzun gül tarhı: toprağı koyu, kenarı tuğla
    if (i % 3 === 1) {
      ser(y * 6.5 - 0.7, y * 6.5 + 0.7, q + 2, q + 9, 0.03, 0x5f4a35);
      for (const x of [-0.75, 0.75]) boyuna(y * 6.5 + x - 0.06, y * 6.5 + x + 0.06, q + 2, q + 9, -0.05, 0.14, 0xa56a50);
      for (let j = 0; j < 7; j++) k(`si_gul${(i + (j >> 2)) % 3}`, y * 6.5 + (j % 2 ? 0.25 : -0.25), 0, q + 2.6 + j * 0.95, j, 2, 0.95, [-99, 150]);
    } else for (let j = 0; j < 4; j++) {
      const [x, r, o] = [y * (6 + R() * 0.8), R() * 6, 0.8 + R() * 0.35];
      k('si_top', x, 0, q + 2.4 + j * 1.7, r, 2, o, [-99, 30]);
      k('si_topu', x, 0, q + 2.4 + j * 1.7, r, 2, o, [30, 150]);
    }
    if (i % 3 === 2) k('gz_bank', -y * 5.75, 0, q + 6, (y * Math.PI) / 2, 2, 1, [-99, 150]);
  }

  // ---- Evler: servis yolunun iki yanında, çitli bahçeler; arkada ikinci sıra
  const evDik = (y: number, q: number, i: number) => {
    k(`si_ev${i % 3}`, y * 30, 0, q, (-y * Math.PI) / 2, 9, 1);
    k(`si_ev${(i + 1) % 3}`, y * 54, 0, q + 3, (y * Math.PI) / 2, 9, 1, [-99, 330]);
    for (let j = -2; j < 3; j++) if (j) k('si_cit', y * 21.6, 0, q + j * 4.1, Math.PI / 2, 3, 1, [-99, 210]);
    ser(y * 24.8 - 3.1, y * 24.8 + 3.1, q - 0.9, q + 0.9, 0.02, 0xb7ab95);
    for (const s of [-1, 1]) k('gz_cam', y * 25, null, q + s * 8.5, i + s, 3, 0.4 + R() * 0.12, [-99, 330]);
    k(`si_gul${i % 3}`, y * 24, 0, q + 3.4, i, 2, 1.1, [-99, 130]);
    k(`si_gul${(i + 1) % 3}`, y * 24, 0, q - 3.4, i, 2, 1.1, [-99, 130]);
  };
  for (let i = 0; i < 9; i++) evDik(-1, 274 + i * 23.5, i);
  for (let i = 0; i < 10; i++) evDik(1, 248 + i * 23.5, i + 1);
  for (const q of [51, 86]) {
    k('si_blok', -30, 0, q, Math.PI / 2, 15, 1);
    k('si_blok', -58, 0, q + 4, Math.PI / 2, 15, 1);
    for (let j = 0; j < 7; j++) if (j !== 3) k('si_cit', -21.7, 0, q - 12.6 + j * 4.2, Math.PI / 2, 3, 1, [-99, 210]);
  }

  // ---- Çim saha
  {
    const [x0, x1, q0, q1] = [25, 65, 33, 97];
    for (let i = 0; i < 8; i++) ser(x0 - 2, x1 + 2, q0 - 2 + i * 8.5, q0 - 2 + (i + 1) * 8.5, 0.01, i % 2 ? 0x57793a : 0x638646);
    cerceve(x0, x1, q0, q1, 0.03, 0xdedbcd, 0.14);
    ser(x0, x1, 64.93, 65.07, 0.03, 0xdedbcd);
    for (const [a, b] of [[q0, q0 + 9], [q1 - 9, q1]]) cerceve(36, 54, a, b, 0.03, 0xdedbcd, 0.14);
    if (icinde(65)) duz.push(boya(new THREE.RingGeometry(5.4, 5.54, 40).rotateX(-Math.PI / 2).translate(45, 0.03, -65), 0xdedbcd));
    for (const q of [q0, q1]) if (icinde(q)) duz.push(...[42.5, 47.5].map((x) => silindir(x, 0, q, 0.06, 0.06, 2.2, 0xe9e4d8, 6)), kutu(42.4, 2.16, q - 0.06, 47.6, 2.28, q + 0.06, 0xe9e4d8));
    // Tel çit ve direkler
    for (let q = 29; q < 102; q += 4) k('gz_parmak', 22.4, 0, q, 0, 4, 1, [-99, 220]);
    for (const [x, q] of [[23.2, 34], [23.2, 96], [67.5, 34], [67.5, 96]]) if (icinde(q)) duz.push(silindir(x, 0, q, 0.12, 0.2, 15, 0x8d9494, 8), kutu(x - 1.1, 14.6, q - 0.12, x + 1.1, 15.6, q + 0.12, 0xb9bdb8));
  }

  // ---- Yüzme havuzu ve beyaz binası
  if (icinde(138)) {
    duz.push(kutu(24, -0.1, 110, 60, 0.1, 167, 0xcfc6b4), kutu(29.6, 0, 118.6, 46.4, 0.24, 154.4, 0xe4dfd2), kutu(30, 0.1, 119, 46, 0.26, 154, 0x4f9aa0));
    // Kulvar ipleri, atlama kulesi
    for (const x of [33.2, 36.4, 39.6, 42.8]) duz.push(kutu(x - 0.05, 0.26, 119, x + 0.05, 0.31, 154, 0xc9b9a0));
    duz.push(kutu(37, 0, 156.4, 37.3, 3.2, 156.7, 0xb9bdb8), kutu(38.7, 0, 156.4, 39, 3.2, 156.7, 0xb9bdb8), kutu(36.9, 3.2, 152.6, 39.1, 3.32, 158.6, 0xe4dfd2), ...Array.from({ length: 8 }, (_, i) => kutu(37.3, 0.35 + i * 0.36, 158.4, 38.7, 0.42 + i * 0.36, 158.5, 0xb9bdb8)));
    duz.push(kutu(51, 0, 114, 59.5, 4.2, 162, 0xe3ded0), kutu(50.4, 4.2, 113.4, 60, 4.5, 162.6, 0xc9c1af));
    for (let q = 116; q < 160; q += 5) duz.push(kutu(50.93, 1, q, 51, 3.2, q + 3.4, 0x40525a));
    for (let i = 0; i < 12; i++) {
      k('si_sezlong', 27.2, 0.1, 120 + i * 2.9, Math.PI / 2, 2, 1, [-99, 150]);
      if (i % 2) k('si_semsiye', 26, 0.1, 121.4 + i * 2.9, 0, 2, 1, [-99, 260]);
      if (i % 2) k('si_semsiye', 48.6, 0.1, 121.4 + i * 2.9, 0, 2, 1, [-99, 260]);
    }
    for (let q = 112; q < 164; q += 4.1) if (Math.abs(q - 138) > 3) k('si_cit', 22.6, 0, q + 2, Math.PI / 2, 3, 0.9, [-99, 210]);
  }

  // ---- Yazlık sinema: perde yola bakar
  if (icinde(202)) {
    duz.push(kutu(24, -0.1, 180, 48, 0.05, 226, 0xb7ab95), kutu(46.4, 0, 191.4, 47.2, 9.4, 212.6, 0x8f8778), kutu(46.3, 2.2, 192.2, 46.4, 8.9, 211.8, 0xe9e6dc));
    for (let i = 0; i < 6; i++) for (const q of [194.6, 199, 205, 209.4]) k('si_sira', 27 + i * 2.1, 0.05, q, Math.PI / 2, 3, 1, [-99, 170]);
    // Makine odası
    duz.push(kutu(23.2, 0, 200, 25.4, 3.2, 204, 0xd3c8b3), kutu(25.38, 2, 201.6, 25.45, 2.5, 202.4, 0x2a2c2e), kutu(23, 3.2, 199.8, 25.6, 3.4, 204.2, 0x9c5a42));
  }

  // ---- Tenis kortları
  for (const [a, b] of [[118, 136], [141, 159]]) {
    ser(-60, -24, a, b, 0.01, 0x5c7a56);
    ser(-54, -30, a + 3.5, b - 3.5, 0.02, 0xa3603f);
    cerceve(-53.9, -30.1, a + 3.6, b - 3.6, 0.03, 0xe9e4d8, 0.09);
    ser(-48.4, -35.6, (a + b) / 2 - 0.05, (a + b) / 2 + 0.05, 0.03, 0xe9e4d8);
    for (const x of [-48.4, -35.6]) ser(x - 0.05, x + 0.05, a + 5, b - 5, 0.03, 0xe9e4d8);
    if (icinde(a + 9)) duz.push(kutu(-42.03, 0.1, a + 3, -41.97, 0.9, b - 3, 0x3f4a44), kutu(-42.05, 0.9, a + 3, -41.95, 1, b - 3, 0xe9e4d8));
    for (let q = a - 2; q < b + 2; q += 4) k('gz_parmak', -23, 0, q, 0, 4, 1.35, [-99, 220]);
  }

  // ---- Çay bahçesi ve at başı pompa
  if (icinde(195)) {
    duz.push(kutu(-45, -0.1, 176, -23, 0.04, 214, 0xb7ab95), kutu(-44.6, 0, 186, -39.6, 3.1, 204, 0xd3c8b3), kutu(-45, 3.1, 185.4, -37.6, 3.35, 204.6, 0x9c5a42));
    for (const q of [188, 193, 198]) duz.push(kutu(-39.62, 0.9, q, -39.5, 2.5, q + 3.6, 0x40525a));
    for (const [x, q] of [[-27, 180], [-27, 188], [-27, 196], [-27, 204], [-27, 211], [-33.5, 184], [-33.5, 208]]) k('g_kamelya', x, 0.04, q, Math.PI / 2, 4, 1, [-99, 480]);
    for (let q = 178; q < 214; q += 4.1) if (Math.abs(q - 196) > 3) k('si_cit', -22.2, 0, q, Math.PI / 2, 3, 0.8, [-99, 210]);
  }
  k('v_pompa', -31, -0.02, 236, Math.PI / 2, 5, 1.1, [-99, 260]);
  if (icinde(236)) {
    duz.push(boya(new THREE.CylinderGeometry(7.4, 7.6, 0.2, 36).translate(-31, 0, -236), 0xb7ab95));
    for (let i = 0; i < 18; i++) k(`si_gul${i % 3}`, -31 + Math.cos(i * 0.349) * 8.3, 0, 236 + Math.sin(i * 0.349) * 8.3, i, 2, 1.1, [-99, 200]);
  }

  // ---- Koru: evlerin arkası ve boş kalan çimler
  for (let i = 0; i < 90; i++) {
    const [x, q] = [(R() < 0.5 ? -1 : 1) * (21.5 + R() ** 1.15 * 86), Q + R() * 100];
    if (dolu(x, q) || q < 25) continue;
    k(R() < 0.45 ? 'gz_cam' : 'si_agac', x, null, q, R() * 6, 4, 0.8 + R() * 0.55, [-99, Math.abs(x) < 45 ? 480 : 360]);
  }
  // Evlerin ardındaki sık ağaç perdesi
  for (const y of [-1, 1])
    for (let q = Q + 3; q < Q + 100; q += 7.3) {
      if (q < 26) continue;
      const x = y * (41.5 + R() * 3.5);
      if (!dolu(x, q)) k(R() < 0.35 ? 'gz_cam' : 'si_agac', x, null, q, R() * 6, 4, 1.15 + R() * 0.5, [-99, 400]);
      k(R() < 0.35 ? 'gz_cam' : 'si_agac', y * (72 + R() * 9), null, q, R() * 6, 4, 1.3 + R() * 0.6, [-99, 400]);
    }

  if (duz.length) {
    const g = ekle(mergeGeometries(duz)!, M.duz);
    g.receiveShadow = true;
    g.castShadow = true;
  }
}
export type { Koy };
