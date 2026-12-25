/**
 * Şehir dışındaki yerler: İstiklal Parkı (yanında Batman Çayı), Kıra Dağı, Malabadi Köprüsü ve Hasankeyf; Batıraman Yolu ile stadyum stat.ts'te, Site site.ts'tedir. Hepsi gündüzdür.
 * Arazi, su, kayalık ve yollar burada üretilir; anıtlar ve kamelyalar gezi.glb'dedir (assets_src/gulistan/model.mjs: G).
 * Yerel ölçü: x yolun enine (sol eksi), q yerin başından ileri; metre. Dünyada z = -(yerin başı + q).
 */
import * as THREE from 'three';
import { tuvalDoku, yerMat } from './hazir.ts';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { GEZI, SOKAKLAR, mulberry32 } from './sim.ts';
import { duzKal } from './kivrim.ts';
import { statMalzeme, statParca, tribunAdim, yolCiz } from './stat.ts';
import type { StatMat } from './stat.ts';
import { kiremitDokusu, siteParca, siteYol } from './site.ts';

type G = THREE.BufferGeometry;
export type Yer = 'istiklal' | 'batiraman' | 'stadyum' | 'site' | 'kira' | 'malabadi' | 'hasankeyf';
/** Ufkunda kendi dağları olanlar; Batıraman Yolu ile stadyum İstiklal Parkı'nınkini, Site Kıra Dağı'nınkini kullanır */
export type UfukYeri = Exclude<Yer, 'batiraman' | 'stadyum' | 'site'>;
const UFUKLAR: UfukYeri[] = ['istiklal', 'kira', 'malabadi', 'hasankeyf'];
export const ufukYeri = (id: Yer): UfukYeri => (id === 'batiraman' || id === 'stadyum' ? 'istiklal' : id === 'site' ? 'kira' : id);
/** Suyun yüksekliği */
export const SU = -0.8;
/** Açık arazide görüş uzaklığı */
export const UZAK_G = 480;
const HEP: [number, number] = [-99, UZAK_G];

const { smoothstep: ss, clamp, lerp } = THREE.MathUtils;
const boy = (id: Yer) => SOKAKLAR.find((s) => s.id === id)!.uzunluk;
/** Yerin tur içindeki başı: gürültü yerler arasında kesilmesin */
const bas = (id: Yer): number => {
  // Arazi bu sayıdan üretilir: araya sonradan giren yol, stadyum ve Site Kıra Dağı'nın ve sonrasının arazisini değiştirmesin
  if (id === 'stadyum') return bas('batiraman') + boy('batiraman');
  if (id === 'site') return bas('stadyum') + boy('stadyum');
  const l = SOKAKLAR.slice(0, SOKAKLAR.findIndex((s) => s.id === id)).filter((s) => s.id !== 'batiraman' && s.id !== 'stadyum' && s.id !== 'site');
  return l.reduce((t, s) => t + s.uzunluk, 0);
};

// ------------------------------------------------------------------ Gürültü
const kar = (i: number, j: number): number => {
  let h = (Math.imul(i, 374761393) + Math.imul(j, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
function gur(x: number, y: number): number {
  const i = Math.floor(x);
  const j = Math.floor(y);
  const a = x - i;
  const b = y - j;
  const u = a * a * (3 - 2 * a);
  const v = b * b * (3 - 2 * b);
  return lerp(lerp(kar(i, j), kar(i + 1, j), u), lerp(kar(i, j + 1), kar(i + 1, j + 1), u), v);
}
const gur3 = (x: number, y: number) => gur(x, y) * 0.55 + gur(x * 2.1 + 7, y * 2.1) * 0.3 + gur(x * 4.3, y * 4.3 + 9) * 0.15;

// ------------------------------------------------------------------ Arazi
/** Düz yerler: [x, q, yarı en, yarı boy, yükseklik (boşsa arazinin kendi yüksekliği)] */
type Duz = [number, number, number, number, number?];
export const KIRA = { tesis: [27, 118], anfi: [23, 66], havuz: [15.5, 186], oyun: [19, 232], pompa: [-14.5, 292] } as const;
const CARDAK: [number, number][] = [[12.5, 28], [27, 160], [36, 182], [13, 262], [26, 272], [40, 250], [15, 318], [30, 330], [46, 300], [-13, 84], [-15, 150], [-14, 214], [16, 366], [34, 372]];
const DUZ: Partial<Record<Yer, Duz[]>> = {
  kira: [[KIRA.tesis[0] + 3, KIRA.tesis[1], 12, 20, 0.05], [KIRA.anfi[0], KIRA.anfi[1], 13, 13, 0.05], [KIRA.havuz[0], KIRA.havuz[1], 8, 8, 0.05], [KIRA.oyun[0], KIRA.oyun[1], 7, 9, 0.2], [KIRA.pompa[0], KIRA.pompa[1], 6, 8, -0.05], ...CARDAK.map(([x, q]): Duz => [x, q, 2.6, 2.6])],
};
/** Suyun başladığı kıyı düz çizgi olmasın */
const egri = (q: number, x: number, a: number, b: number) => ss(q + (gur(x / 16, 11) - 0.5) * 36, a, b) * ss(q, 0, 14);
const zarf = (q: number, L: number, a: number, b: number) => ss(q, 0, a) * ss(L - q, 0, b);

/** Batıraman Yolu ile stadyumun ortak ölçüsü: yolun başından ileri. İki ucu da komşularının arazisine oturur */
const DUZLUK = boy('batiraman') + boy('stadyum');
const duzT = (id: Yer, q: number) => (id === 'stadyum' ? 300 + q : q);
const gurS = (id: Yer, q: number) => (id === 'batiraman' || id === 'stadyum' ? bas('kira') + Math.min(duzT(id, q), DUZLUK - duzT(id, q)) : id === 'site' ? bas('kira') + Math.min(q, boy(id) - q) : bas(id) + q);
function ham(id: Yer, x: number, q: number): number {
  const L = boy(id);
  const s = gurS(id, q);
  const u = Math.abs(x);
  const n = gur3(x / 34, s / 34);
  // Yerlerin birleştiği yerde herkes bu tabana iner
  const taban = ss(u, 9, 40) * (n - 0.25) * 1.6 + ss(u, 80, 260) * (3 + n * 9);
  let h = 0;
  if (id === 'batiraman' || id === 'stadyum') {
    const t = duzT(id, q);
    return lerp(taban, ss(u, 170, 300) * (0.5 + n) * 4 - 0.07, (x < 0 ? ss(t, 0, 4) : ss(t, 0, 30)) * ss(DUZLUK - t, 0, 44));
  }
  // Site dümdüz; iki ucu komşularının tabanına oturur
  if (id === 'site') return lerp(taban, ss(u, 110, 280) * (1 + n) * 5 - 0.07, ss(q, 0, 18) * ss(L - q, 0, 26));
  if (id === 'istiklal') {
    if (x < 0) {
      const kiyi = -84 - 16 * gur(s / 60, 3);
      const ada = ss(gur3(x / 15, s / 42), 0.6, 0.66) * ss(-x, 34, 44);
      h = x > -5.55 ? 0 : lerp(lerp(-2.6, SU + 0.16, ada), 0.5 + n * 1.2 + ss(-x, 120, 260) * 9 * n, ss(-x, -kiyi, 14 - kiyi));
      return lerp(taban, h, egri(q, x, 14, 34) * ss(L - q, 0, 44));
    }
    h = clamp((x - 9.6) / 3, 0, 1) * 1.35 + ss(x, 26, 70) * (n - 0.2) * 3 + ss(x, 80, 260) * 8 * n;
    return lerp(taban, h, ss(q, 30, 42) * ss(L - q, 10, 60));
  }
  if (id === 'kira') {
    h = x < 0 ? -ss(-x, 6, 150) * (30 + 10 * n) * (0.75 + 0.5 * gur(s / 90, 1)) + ss(-x, 8, 50) * (n - 0.45) * 7 : ss(x, 7, 110) * (26 + 14 * n) + ss(x, 9, 40) * (n - 0.45) * 5;
    return lerp(taban, h, zarf(q, L, 70, 70));
  }
  if (id === 'malabadi') {
    if (x < 0) {
      const kiyi = 31 + 27 * ss(Math.abs(q - 254), 14, 70) + 7 * gur(s / 25, 5) * ss(Math.abs(q - 254), 14, 40);
      h = lerp(-3, 0.25 + n * 0.9 + ss(-x, 60, 110) * 2.4 + ss(-x, 110, 260) * 26 * n, ss(-x, kiyi, kiyi + 6)) * ss(-x, 5, 6.4);
    } else h = ss(x, 13, 62) * (9 + 4 * n) + ss(x, 62, 230) * (16 + 22 * n) + ss(x, 8, 14) * (n - 0.4) * 1.2;
    // 1955 köprüsünün yol dolgusu
    const dolgu = (1 - ss(Math.abs(q - 291), 6, 20)) * (x < 0 ? ss(-x, 68, 76) : ss(x, 38, 48));
    h = lerp(h, Math.max(h, 14.2), dolgu);
    return lerp(taban, h, (x < 0 ? egri(q, x, 24, 50) : ss(q, 20, 60)) * ss(L - q, 0, 55));
  }
  // Hasankeyf: solda göl, sağda taşınan anıtların parkı ve çıplak tepeler
  if (x < 0) h = -3 * ss(-x, 7.4, 15);
  else h = ss(x, 46, 200) * (20 + 34 * n) + ss(x, 40, 60) * (n - 0.3) * 3;
  const son = ss(q, 430, 500);
  h = lerp(h, 0.2 + n * 0.5, son);
  return lerp(taban, h, x < 0 ? egri(q, x, 22, 46) : ss(q, 12, 50));
}
export function yuk(id: Yer, x: number, q: number): number {
  let h = ham(id, x, q);
  for (const [dx, dq, a, b, y] of DUZ[id] ?? []) {
    const d = Math.max(Math.abs(x - dx) - a, Math.abs(q - dq) - b);
    if (d < 9) h = lerp(y ?? ham(id, dx, dq), h, ss(d, 0, 9));
  }
  // Koşulan yolun altı düz
  const [sol, sag] = YOL_EN[id];
  const y = Math.max(x - sag, sol - x);
  return lerp(-0.07, h, ss(y, -0.05, id === 'istiklal' ? 0.05 : 1.6));
}
/** Yolun sol ve sağ kenarı */
export const YOL_EN: Record<Yer, [number, number]> = { istiklal: [-5.5, 9.1], batiraman: [-4.5, 7.6], stadyum: [-7, 7], site: [-4.6, 4.6], kira: [-4.7, 4.7], malabadi: [-4.8, 4.8], hasankeyf: [-7, 8.6] };

const C = (h: number) => new THREE.Color(h);
const PAL = {
  ot: C(0x6c7845), kuru: C(0xa79a5e), kum: C(0xb5a07a), bahar: C(0x5c7038), bahar2: C(0x87904f), toprak: C(0x9c7a52), altin: C(0xc0a268), altin2: C(0xa98a58), kaya: C(0xa39276), tarla: C(0x7f9a4c), tarla2: C(0xb9a565), tarla3: C(0x8d7350), islak: C(0x7d6f57), ekin: C(0x5f7d3c), ekin2: C(0x72893f), kizil: C(0x8a5b40), kizil2: C(0x9c6e4c), cim: C(0x566f38), cim2: C(0x6d8146),
};
function renk(id: Yer, x: number, q: number, h: number, egim: number, out: THREE.Color): void {
  const s = gurS(id, q);
  const n = gur3(x / 12, s / 12);
  const m = gur3(x / 45 + 3, s / 45);
  const u = Math.abs(x);
  const orta = (c: THREE.Color) => c.copy(PAL.ot).lerp(PAL.kuru, ss(m, 0.35, 0.65));
  orta(out);
  const T = new THREE.Color();
  if (id === 'batiraman' || id === 'stadyum') {
    // Ekili yeşil tarlalar ve sürülmüş kızıl toprak
    const t = duzT(id, q);
    T.copy([PAL.ekin, PAL.kizil, PAL.ekin2, PAL.kizil2, PAL.bahar2][Math.floor(kar(Math.floor((x + t * 0.16) / 62) + 9, Math.floor((t - x * 0.12) / 88)) * 5)]);
    out.lerp(T, ss(u, 14, 26) * ss(t, 0, 40) * ss(DUZLUK - t, 0, 60) * 0.85);
  }
  // Sulanan çim, uzakta ağaçlık
  if (id === 'site') out.lerp(T.copy(PAL.cim).lerp(PAL.cim2, ss(n, 0.3, 0.7)), ss(q, 0, 24) * ss(boy(id) - q, 0, 40) * (1 - 0.6 * ss(u, 110, 180)));
  if (id === 'istiklal') out.lerp(PAL.bahar, x > 0 ? 0.45 * (1 - ss(x, 60, 120)) : 0);
  if (id === 'kira') {
    T.copy(PAL.bahar).lerp(PAL.bahar2, ss(m, 0.3, 0.7)).lerp(PAL.toprak, ss(n, 0.58, 0.72) * ss(egim, 0.12, 0.34));
    // Ovadaki tarlalar
    if (x < -70) T.lerp([PAL.tarla, PAL.tarla2, PAL.bahar2, PAL.tarla3][Math.floor(kar(Math.floor((x + s * 0.3) / 34), Math.floor((s - x * 0.2) / 46)) * 4)], ss(u, 70, 110) * 0.8);
    out.lerp(T, zarf(q, 400, 50, 50));
  }
  if (id === 'malabadi') {
    T.copy(PAL.ot).lerp(PAL.altin, ss(u, 24, 70) * 0.9 + 0.1 * m).lerp(PAL.altin2, ss(n, 0.5, 0.75) * 0.5 * ss(u, 20, 60)).lerp(PAL.kaya, ss(egim, 0.35, 0.7));
    out.lerp(T, zarf(q, 400, 50, 50));
  }
  if (id === 'hasankeyf') {
    T.copy(PAL.altin).lerp(PAL.altin2, ss(n, 0.4, 0.7)).lerp(PAL.ot, x > 0 && x < 60 ? 0.62 * (1 - ss(x, 34, 60)) * ss(m, 0.2, 0.55) * (1 - ss(q, 420, 480)) : 0).lerp(PAL.kaya, ss(egim, 0.3, 0.7));
    out.lerp(T, ss(q, 0, 50));
  }
  out.lerp(PAL.kum, ss(-h, -0.7, 0.2) * ss(u, 6, 9) * (id === 'kira' || id === 'site' ? 0 : 0.75));
  out.lerp(PAL.islak, ss(-h, 0.4, 0.8) * (id === 'kira' ? 0 : 1));
  out.multiplyScalar(0.86 + n * 0.32);
}

const SUTUN = [-300, -240, -195, -160, -132, -112, -100, -92, -84, -76, -68, -60, -53, -46, -40, -35, -31, -27, -23, -19, -16, -13.5, -11, -9, -7.6, -6.6, -5.9, -5.5, -4.75, 4.75, 5.8, 7.2, 8.6, 9.15, 9.6, 11, 12.6, 14.5, 17, 20, 23, 27, 31, 36, 41, 47, 54, 62, 72, 84, 98, 116, 140, 170, 210, 255, 300];
const hazirG = new Map<string, G | null>();
/** Bir parçanın arazisi ve kayalığı bir kez hesaplanır; menüdeyken önden hazırlanır (bkz. View.isinmaKur) */
const sakla = (ad: string, kur: () => G | null): G | null => {
  if (!hazirG.has(ad)) hazirG.set(ad, kur());
  return hazirG.get(ad)!;
};
export const arazi = (id: Yer, sira: number): G =>
  sakla(`${id}${sira}`, () => {
    const w = araziKur(id, sira);
    for (;;) {
      const r = w.next();
      if (r.done) return r.value;
    }
  })!;
/** Aynı arazi ve kayalık, koşu takılmasın diye birkaç sırada bir ara vererek */
export function* araziAdim(id: Yer, sira: number): Generator<void> {
  if (!hazirG.has(`${id}${sira}`)) {
    const g = yield* araziKur(id, sira);
    if (!hazirG.has(`${id}${sira}`)) hazirG.set(`${id}${sira}`, g);
  }
  if (id === 'stadyum') yield* tribunAdim(sira);
  if (id !== 'hasankeyf') return;
  for (const y of [-1, 1]) {
    yield;
    kayalik(sira, y);
  }
}
export const kayalik = (sira: number, y: number): G | null => sakla(`kaya${sira}_${y}`, () => kayalikKur(sira, y));
function* araziKur(id: Yer, sira: number): Generator<void, G> {
  const [n, m] = [SUTUN.length, 26];
  const [p, c, u, nr] = [new Float32Array(n * m * 3), new Float32Array(n * m * 3), new Float32Array(n * m * 2), new Float32Array(n * m * 3)];
  const r = new THREE.Color();
  const v = new THREE.Vector3();
  const idx: number[] = [];
  for (let j = 0; j < m; j++) {
    if (j && j % 4 === 0) yield;
    for (let i = 0; i < n; i++) {
      const k = j * n + i;
      const [x, q] = [SUTUN[i], sira * 100 + j * 4];
      const h = yuk(id, x, q);
      const e = Math.max(0.6, Math.abs(x) * 0.03);
      // Yerin son metresinde komşu yerin arazisine taşma
      const [q1, q0] = [Math.min(boy(id), q + 1.5), Math.max(0, q - 1.5)];
      v.set(-(yuk(id, x + e, q) - yuk(id, x - e, q)) / (2 * e), 1, (yuk(id, x, q1) - yuk(id, x, q0)) / (q1 - q0));
      const egim = Math.hypot(v.x, v.z);
      v.normalize();
      nr.set([v.x, v.y, v.z], k * 3);
      p.set([x, h, -q], k * 3);
      renk(id, x, q, h, egim, r);
      c.set([r.r, r.g, r.b], k * 3);
      u.set([x / 7, (bas(id) + q) / 7], k * 2);
      if (i < n - 1 && j < m - 1) idx.push(k, k + 1, k + n, k + 1, k + n + 1, k + n);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nr, 3));
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(u, 2));
  g.setIndex(idx);
  return g;
}

// ------------------------------------------------------------------ Hasankeyf kayalığı
/** Yarın yola bakan yüzü: [x, taban, yükseklik]. Solda göl boyunca kale kayalığı; sonda iki yar kale kapısında birleşir */
const yar = (q: number, y: number): [number, number, number] => {
  const k = ss(q, 425, 520);
  const n = gur(q / 38, y * 9 + 20);
  return y < 0 ? [lerp(-92 - 14 * n, -11.2, k), lerp(-3, -0.4, k), lerp(46 + 20 * n, 25 + 8 * n, k) * ss(q, 55, 150)] : [lerp(120 - 10 * n, 11.2, k), -0.4, (24 + 9 * n) * ss(q, 420, 500)];
};
/** Yarın yüzü boyunca yol uzunluğu (doku kaymasın) */
const boyu = [-1, 1].map((y) => {
  const l = [0];
  for (let q = 1; q <= 600; q++) l.push(l[q - 1] + Math.hypot(1, yar(q, y)[0] - yar(q - 1, y)[0]));
  return l;
});
function kayalikKur(sira: number, y: number): G | null {
  const [q0, q1] = [sira * 100, sira * 100 + 100];
  if (yar(q1, y)[2] < 1) return null;
  const [n, m] = [41, 22];
  const [p, u, c] = [new Float32Array(n * m * 3), new Float32Array(n * m * 2), new Float32Array(n * m * 3)];
  const idx: number[] = [];
  for (let j = 0; j < m; j++)
    for (let i = 0; i < n; i++) {
      const q = lerp(q0, q1, i / (n - 1));
      const [x, t, H] = yar(q, y);
      const k = j * n + i;
      const on = Math.min(1, j / 16);
      const S = bas('hasankeyf') + q;
      // Katman katman kaya: her sırada girinti çıkıntı, dibe doğru genişler
      const girinti = (gur3(S / 9, on * 5 + y * 30) - 0.5) * 6 + (gur(S / 3.2, on * 11) - 0.5) * 2.2 + (gur(on * 14, 4) - 0.5) * 2.4;
      const etek = (1 - on) ** 3 * (Math.abs(x) > 40 ? 9 : 1.2);
      const ic = j > 16 ? (j - 16) * (Math.abs(x) > 40 ? 9 : 4) : 0;
      const X = x - y * Math.min(etek + girinti * (Math.abs(x) > 40 ? 1 : 0.42), Math.abs(x) > 40 ? 99 : 2) + y * (on * (Math.abs(x) > 40 ? 7 : 2.4) + ic);
      const h = t + H * on ** 0.92 + (j >= 15 ? (gur(S / 7, 60 + j) - 0.5) * H * 0.14 : 0);
      p.set([X, h, -q], k * 3);
      u.set([boyu[y < 0 ? 0 : 1][Math.min(600, Math.round(q))] / 34, (j > 16 ? H + (j - 16) * 5 : H * on) / 34], k * 2);
      const g = (0.86 + gur(on * 18, 8) * 0.2) * (j > 16 ? 1.05 : 0.8 + on * 0.24);
      c.set([g * 0.8, g * 0.745, g * 0.66], k * 3);
      if (i < n - 1 && j < m - 1) idx.push(...(y < 0 ? [k, k + 1, k + n, k + 1, k + n + 1, k + n] : [k, k + n, k + 1, k + 1, k + n, k + n + 1]));
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(u, 2));
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// ------------------------------------------------------------------ Dokular
export function doku(ad: string, w: number, h: number, aniso: number, ciz: (c: CanvasRenderingContext2D, R: () => number) => void): THREE.CanvasTexture {
  const t = tuvalDoku(ad, w, h, (c) => ciz(c, mulberry32(w + h)));
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = aniso;
  return t;
}
/** Kenarda kesilmeyen leke: doku döşenince dikiş görünmesin */
export const sar = (W: number, H: number, x: number, y: number, r: number, f: (x: number, y: number) => void) => {
  for (const a of x < r ? [0, W] : x > W - r ? [0, -W] : [0]) for (const b of y < r ? [0, H] : y > H - r ? [0, -H] : [0]) f(x + a, y + b);
};
const otDokusu = (aniso: number) =>
  doku('ot', 512, 512, aniso, (c, R) => {
    c.fillStyle = '#d9d6cc';
    c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 160; i++) {
      const [x, y, r] = [R() * 512, R() * 512, 14 + R() * 50];
      const k = R() < 0.5 ? '120,116,96' : '255,252,240';
      sar(512, 512, x, y, r, (a, b) => {
        const g = c.createRadialGradient(a, b, 0, a, b, r);
        g.addColorStop(0, `rgba(${k},.2)`);
        g.addColorStop(1, `rgba(${k},0)`);
        c.fillStyle = g;
        c.fillRect(a - r, b - r, r * 2, r * 2);
      });
    }
    for (let i = 0; i < 9000; i++) {
      const [x, y, b, a] = [R() * 512, R() * 512, 2 + R() * 6, R() * 6.28];
      c.strokeStyle = R() < 0.55 ? `rgba(74,72,50,${0.12 + R() * 0.3})` : `rgba(255,253,238,${0.12 + R() * 0.3})`;
      c.lineWidth = 0.7 + R();
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + Math.cos(a) * b, y + Math.sin(a) * b);
      c.stroke();
    }
  });
/** Kaya yüzü: 34 m; yatay katmanlar, dikey çatlaklar, oyma mağara ağızları */
const kayaDokusu = (aniso: number) =>
  doku('kaya', 1024, 1024, aniso, (c, R) => {
    c.fillStyle = '#cdb48c';
    c.fillRect(0, 0, 1024, 1024);
    for (let y = 0; y < 1024; ) {
      const h = 6 + R() * 34;
      const k = R();
      c.fillStyle = `rgba(${k < 0.5 ? '140,112,78' : '232,212,174'},${0.07 + R() * 0.2})`;
      c.fillRect(0, y, 1024, h * (0.4 + R() * 0.6));
      y += h;
    }
    for (let i = 0; i < 900; i++) {
      const [x, y] = [R() * 1024, R() * 1024];
      c.strokeStyle = R() < 0.6 ? `rgba(88,66,42,${0.1 + R() * 0.26})` : `rgba(246,230,196,${0.1 + R() * 0.22})`;
      c.lineWidth = 0.8 + R() * 2.4;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + (R() - 0.5) * 16, y + 14 + R() * 90);
      c.stroke();
    }
    for (let i = 0; i < 5000; i++) {
      c.fillStyle = R() < 0.5 ? 'rgba(84,62,40,.16)' : 'rgba(252,238,206,.16)';
      c.fillRect(R() * 1024, R() * 1024, 2 + R() * 9, 1 + R() * 3);
    }
    const magara = (x: number, y: number, w: number, h: number) => {
      c.fillStyle = 'rgba(244,226,190,.5)';
      c.beginPath();
      c.ellipse(x, y - h * 0.5, w * 0.68, h * 0.72, 0, 0, 7);
      c.fill();
      const g = c.createLinearGradient(0, y - h, 0, y);
      g.addColorStop(0, '#171009');
      g.addColorStop(1, '#4b3823');
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(x - w / 2, y);
      c.lineTo(x - w / 2, y - h * 0.55);
      c.quadraticCurveTo(x - w / 2, y - h, x, y - h);
      c.quadraticCurveTo(x + w / 2, y - h, x + w / 2, y - h * 0.55);
      c.lineTo(x + w / 2, y);
      c.fill();
    };
    // Şehrin kaya evleri sıra sıradır
    for (const y of [250, 470, 640, 860]) for (let x = 60; x < 980; x += 70 + R() * 130) if (R() < 0.7) magara(x, y + (R() - 0.5) * 60, 22 + R() * 28, 34 + R() * 34);
  });
const levhaTas = (c: CanvasRenderingContext2D, R: () => number, W: number, H: number, sira: number, en: [number, number], a: [number, number, number], fark: number, derz: string) => {
  for (let y = 0; y < H; y += sira) {
    let x = -R() * en[0];
    while (x < W) {
      const w = en[0] + R() * (en[1] - en[0]);
      const k = (R() - 0.5) * fark;
      c.fillStyle = `rgb(${a.map((q) => Math.round(q + k)).join(',')})`;
      c.fillRect(x, y, w, sira);
      c.strokeStyle = derz;
      c.lineWidth = 2;
      c.strokeRect(x + 0.5, y + 0.5, w, sira);
      x += w;
    }
  }
};
/** Yolların döşemesi: enine yolun tamamı, boyuna 8 m */
function yolDokusu(id: Yer, aniso: number): THREE.CanvasTexture {
  const [a, b] = YOL_EN[id];
  const W = 1024;
  const K = W / (b - a);
  const H = 1024;
  return doku(`yol_${id}`, W, H, aniso, (c, R) => {
    if (id === 'batiraman' || id === 'stadyum') yolCiz(id, c, R, W, H, a, b);
    else if (id === 'site') siteYol(c, R, W, H);
    else if (id === 'istiklal') {
      // Gri kilit parke, çay kenarında ve enine kuşaklarda kiremit rengi
      const [tx, ty] = [K * 0.24, H / 66];
      for (let j = 0; j < 66; j++)
        for (let i = -1; i * tx < W; i++) {
          const x = i * tx + (j % 2 ? tx / 2 : 0);
          const X = a + x / K;
          const kirmizi = X < -4.5 || (X > 7.7 && X < 8.5) || j % 33 < 5 || (X > 3.9 && X < 4.5);
          const k = (R() - 0.5) * 26;
          c.fillStyle = kirmizi ? `rgb(${158 + k},${98 + k * 0.8},${82 + k * 0.7})` : `rgb(${164 + k},${162 + k},${156 + k})`;
          c.fillRect(x, j * ty, tx - 1.4, ty - 1.4);
        }
    } else if (id === 'kira') {
      levhaTas(c, R, W, H, H / 40, [20, 24], [196, 180, 156], 22, 'rgba(120,102,80,.5)');
      for (const x of [0, W - 34]) for (let y = 0; y < H; y += 64) {
        const k = R() * 26;
        c.fillStyle = `rgb(${186 + k},${180 + k},${168 + k})`;
        c.fillRect(x, y, 34, 61);
      }
    } else if (id === 'malabadi') {
      levhaTas(c, R, W, H, H / 14, [70, 150], [202, 194, 176], 26, 'rgba(110,100,82,.65)');
      c.fillStyle = '#e4dfd2';
      for (const x of [0, W - 30]) c.fillRect(x, 0, 30, H);
    } else levhaTas(c, R, W, H, H / 10, [60, 130], [206, 188, 154], 30, 'rgba(122,102,72,.6)');
    // Ayak izi, toz
    for (let i = 0; i < 260; i++) {
      const [x, y, r] = [R() * W, R() * H, 10 + R() * 60];
      const k = R() < 0.6 ? '80,68,50' : '255,248,232';
      sar(W, H, x, y, r, (p, q) => {
        const g = c.createRadialGradient(p, q, 0, p, q, r);
        g.addColorStop(0, `rgba(${k},.09)`);
        g.addColorStop(1, `rgba(${k},0)`);
        c.fillStyle = g;
        c.fillRect(p - r, q - r, r * 2, r * 2);
      });
    }
  });
}
/** Anıt taşlarının yakın dokusu: 4 m; pişmiş dokuyla çarpılır */
const tasDokusu = (aniso: number) =>
  doku('tas', 512, 512, aniso, (c, R) => {
    levhaTas(c, R, 512, 512, 512 / 10, [50, 110], [226, 224, 218], 40, 'rgba(110,96,76,.55)');
    for (let i = 0; i < 6000; i++) {
      c.fillStyle = R() < 0.5 ? 'rgba(80,66,48,.13)' : 'rgba(255,255,250,.16)';
      c.fillRect(R() * 512, R() * 512, 1 + R() * 4, 1 + R() * 3);
    }
  });

/** Kahverengi turizm levhaları ve park takı, Site kapısı: her satırda bir yazı */
const LEVHA = ['İSTİKLAL PARKI', 'KIRA DAĞI', 'MALABADİ KÖPRÜSÜ', 'HASANKEYF', 'BATMAN ÇAYI', 'PETROL SİTESİ'];
const levhaDokusu = (aniso: number) =>
  doku('levha', 1024, LEVHA.length * 204, aniso, (c) => {
    LEVHA.forEach((t, i) => {
      const y = i * 204;
      c.fillStyle = i === 4 ? '#1f4f9c' : i && i < 5 ? '#6b3f22' : '#2d5a3f';
      c.fillRect(0, y, 1024, 200);
      c.strokeStyle = '#f4efe4';
      c.lineWidth = 8;
      c.strokeRect(14, y + 14, 996, 172);
      c.fillStyle = '#f8f4ea';
      c.font = "700 104px 'Segoe UI', Arial, sans-serif";
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(t, 512, y + 104, 920);
    });
  });
const levhaYuz = (i: number, w: number, h: number) => {
  const g = new THREE.PlaneGeometry(w, h);
  const a = g.getAttribute('uv');
  for (let k = 0; k < a.count; k++) a.setY(k, 1 - (i * 204 + (1 - a.getY(k)) * 200) / (LEVHA.length * 204));
  return g;
};

const bayrakDokusu = () =>
  doku('', 384, 256, 4, (c) => {
    c.fillStyle = '#c8141d';
    c.fillRect(0, 0, 384, 256);
    const daire = (x: number, r: number, h: string) => {
      c.fillStyle = h;
      c.beginPath();
      c.arc(x, 128, r, 0, 7);
      c.fill();
    };
    daire(128, 64, '#fff');
    daire(144, 51, '#c8141d');
    c.fillStyle = '#fff';
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const [a, r] = [Math.PI + (i * Math.PI) / 5, i % 2 ? 12.2 : 32];
      c.lineTo(213 + Math.cos(a) * r, 128 + Math.sin(a) * r);
    }
    c.fill();
  });

/** Ot öbeği ve gelincik kartları (yan yana iki göz) */
const otKartDokusu = (aniso: number) => {
  const t = doku('ot_kart', 512, 256, aniso, (c, R) => {
    for (const k of [0, 1])
      for (let i = 0; i < 120; i++) {
        const x = 128 + (R() + R() + R() - 1.5) * 118;
        const b = (50 + R() * 160) * (1 - (Math.abs(x - 128) / 128) ** 2 * 0.75);
        const g = R();
        c.strokeStyle = k ? `rgb(${116 + g * 50},${138 + g * 40},${70 + g * 30})` : `rgb(${150 + g * 60},${150 + g * 46},${88 + g * 40})`;
        c.lineWidth = 2 + R() * 2.6;
        const u = x + (R() - 0.5) * 70;
        c.beginPath();
        c.moveTo(k * 256 + x, 256);
        c.quadraticCurveTo(k * 256 + x, 256 - b * 0.6, k * 256 + u, 256 - b);
        c.stroke();
        if (k && i % 9 === 0) {
          c.fillStyle = R() < 0.8 ? '#c22a1c' : '#e8d9a0';
          c.beginPath();
          c.ellipse(256 + u, 250 - b, 11 + R() * 5, 8 + R() * 4, 0, 0, 7);
          c.fill();
          c.fillStyle = '#2a1410';
          c.fillRect(254 + u, 249 - b, 4, 4);
        }
      }
  });
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
};
const otKart = (k: number): G =>
  mergeGeometries(
    [0, 1.05, 2.1, 3.14, 4.19, 5.24].map((r) => {
      const g = new THREE.PlaneGeometry(1.1, 0.6).translate(0, 0.27, 0).rotateY(r);
      const [a, n] = [g.getAttribute('uv'), g.getAttribute('normal')];
      for (let i = 0; i < a.count; i++) {
        a.setX(i, (a.getX(i) * 0.98 + 0.01 + k) / 2);
        n.setXYZ(i, 0, 1, 0);
      }
      return g;
    }),
  )!;

/** Ufuktaki sıradağlar: koşanla birlikte gider, her yerin kendi dağı var */
function ufukDokusu(id: UfukYeri): THREE.CanvasTexture {
  const KAT: Record<UfukYeri, [string, number, number, number][]> = {
    // [renk, taban, oynama, sıklık]
    istiklal: [['#8fa6b8', 96, 62, 5], ['#8b9f9c', 46, 26, 9]],
    kira: [['#9db0be', 70, 40, 5], ['#95a690', 34, 20, 10]],
    malabadi: [['#a2aaa8', 84, 50, 6], ['#ab9870', 60, 34, 9]],
    hasankeyf: [['#a09c92', 120, 66, 5], ['#a68c62', 84, 40, 8]],
  };
  const t = doku(`ufuk_${id}`, 2048, 256, 1, (c) => {
    KAT[id].forEach(([r, tb, oy, f], j) => {
      const Y = (x: number) => {
        // Uçlar birleşsin: gürültü çember üstünde okunur
        const a = (x / 2048) * Math.PI * 2;
        const N = (k: number) => gur(Math.cos(a) * f * k + 40 + j * 9, Math.sin(a) * f * k + 40);
        return 256 - tb - (N(1) * 0.6 + N(2.3) * 0.27 + N(5.5) * 0.13 - 0.4) * oy * 2;
      };
      const g = c.createLinearGradient(0, 40, 0, 256);
      g.addColorStop(0, r);
      g.addColorStop(1, '#d5dfe4');
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(0, 256);
      for (let x = 0; x <= 2048; x += 3) c.lineTo(x, Y(x));
      c.lineTo(2048, 256);
      c.fill();
      if (id === 'istiklal' && j === 0) {
        // Uzaktaki karlı doruklar
        for (let x = 0; x < 2048; x += 2) {
          const y = Y(x);
          if (y < 142) {
            c.fillStyle = `rgba(246,249,251,${0.35 + 0.4 * gur(x / 9, 2)})`;
            c.fillRect(x, y, 2, (142 - y) * (0.35 + 0.65 * gur(x / 13, 5)));
          }
        }
      }
    });
  });
  t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

// ------------------------------------------------------------------ Küçük yapı parçaları (köşe renkli)
export function boya(g: G, h: number, k = 1): G {
  const c = new THREE.Color(h).multiplyScalar(k);
  const q = g.index ? g.toNonIndexed() : g;
  const a = new Float32Array(q.getAttribute('position').count * 3);
  for (let i = 0; i < a.length; i += 3) a.set([c.r, c.g, c.b], i);
  q.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return q;
}
/** Kutu: x0..x1, y0..y1, q0..q1 */
export const kutu = (x0: number, y0: number, q0: number, x1: number, y1: number, q1: number, h: number): G => boya(new THREE.BoxGeometry(x1 - x0, y1 - y0, q1 - q0).translate((x0 + x1) / 2, (y0 + y1) / 2, -(q0 + q1) / 2), h);
export const silindir = (x: number, y: number, q: number, r1: number, r0: number, b: number, h: number, n = 10): G => boya(new THREE.CylinderGeometry(r1, r0, b, n).translate(x, y + b / 2, -q), h);
/** Bozuk küre: kaya parçası */
export function tas(r: number, tohum: number, h = 0xa89a80): G {
  const ham = new THREE.IcosahedronGeometry(r, 4);
  ham.deleteAttribute('normal');
  ham.deleteAttribute('uv');
  const g = mergeVertices(ham, 0.001 * r);
  const p = g.getAttribute('position');
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = v.clone().normalize();
    const k = 0.72 + 0.5 * gur(n.x * 1.7 + tohum * 7 + 20, n.y * 1.7 + n.z * 1.3 + 20) + 0.2 * gur(n.x * 5 + 30, n.z * 5 + n.y * 4 + tohum + 30) + 0.15 * Math.abs(gur(n.x * 9 + 40, n.z * 9 + n.y * 8 + 40) - 0.5) + 0.06 * gur(n.x * 22 + 60, n.z * 22 + n.y * 19 + 60);
    p.setXYZ(i, v.x * k * 1.15, v.y * k * 0.78, v.z * k);
  }
  g.computeVertexNormals();
  const q = boya(g, h);
  q.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(q.getAttribute('position').count * 2), 2));
  const [c, qp] = [q.getAttribute('color'), q.getAttribute('position')];
  for (let i = 0; i < c.count; i++) {
    const k = 0.72 + 0.3 * clamp(qp.getY(i) / r + 0.5, 0, 1) + 0.2 * (gur(qp.getX(i) * (9 / r) + 50, (qp.getY(i) + qp.getZ(i)) * (9 / r) + 50) - 0.5);
    c.setXYZ(i, c.getX(i) * k, c.getY(i) * k, c.getZ(i) * k);
  }
  return q;
}

export interface GeziMat {
  toprak: THREE.MeshLambertMaterial;
  su: THREE.MeshStandardMaterial;
  kaya: THREE.MeshLambertMaterial;
  yol: Record<Yer, THREE.Material>;
  levha: THREE.MeshLambertMaterial;
  /** Site evlerinin çatısı */
  kiremit: THREE.MeshLambertMaterial;
  /** Ova: virajda bükülmez */
  arazi: THREE.MeshLambertMaterial;
  ot: THREE.MeshLambertMaterial;
  duz: THREE.Material;
  /** Köşe renkli, taş örgülü */
  tasli: THREE.MeshLambertMaterial;
  bayrak: THREE.MeshLambertMaterial;
  /** Stadyumun malzemeleri */
  st: StatMat;
}
export function malzemeler(aniso: number, duz: THREE.Material, suN: THREE.Texture, tasT: THREE.Texture): GeziMat {
  const tasli = new THREE.MeshLambertMaterial({ vertexColors: true });
  tasEkle(tasli, tasT);
  const dalga = suN.clone();
  dalga.repeat.set(1, 1);
  dalga.needsUpdate = true;
  const toprak = new THREE.MeshLambertMaterial({ map: otDokusu(aniso), vertexColors: true });
  const yol = {} as GeziMat['yol'];
  for (const id of GEZI as Yer[]) yol[id] = yerMat({ map: yolDokusu(id, aniso), color: { istiklal: 0xb4b0aa, batiraman: 0xb9b8b6, stadyum: 0xb6b2ab, site: 0xb9b3ab, kira: 0xc2bcb2, malabadi: 0xbab5ab, hasankeyf: 0xc4beb2 }[id], roughness: 0.9, envMapIntensity: 0.3 });
  return {
    toprak,
    arazi: duzKal(toprak.clone()),
    su: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.1, normalMap: dalga, normalScale: new THREE.Vector2(0.2, 0.2), envMapIntensity: 0.85 }),
    kaya: new THREE.MeshLambertMaterial({ map: kayaDokusu(aniso), vertexColors: true, side: THREE.DoubleSide }),
    yol,
    levha: new THREE.MeshLambertMaterial({ map: levhaDokusu(aniso) }),
    kiremit: new THREE.MeshLambertMaterial({ map: kiremitDokusu(aniso), color: 0xa3a19c }),
    ot: new THREE.MeshLambertMaterial({ map: otKartDokusu(aniso), color: 0xc9c5ac, alphaTest: 0.4 }),
    duz,
    tasli,
    bayrak: new THREE.MeshLambertMaterial({ map: bayrakDokusu(), side: THREE.DoubleSide }),
    st: statMalzeme(aniso),
  };
}
/** Anıt malzemesine yakından görünen taş örgüsü ekler (üç yönden izdüşüm, model ölçüsünde) */
export function tasEkle(m: THREE.MeshLambertMaterial, t: THREE.Texture): void {
  m.onBeforeCompile = (s) => {
    s.uniforms.tasD = { value: t };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vTp; varying vec3 vTn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvTp = position; vTn = normal;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D tasD; varying vec3 vTp; varying vec3 vTn;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        vec3 tn = abs(vTn);
        vec2 tu = tn.y > max(tn.x, tn.z) ? vTp.xz : tn.x > tn.z ? vTp.zy : vTp.xy;
        diffuseColor.rgb *= texture2D(tasD, tu / 4.0).rgb * 1.2;`);
  };
  m.customProgramCacheKey = () => 'tas';
}
export const tasD = tasDokusu;

/** Uzaktaki dağ halkaları; opaklığı view.ts ayarlar */
export function ufuk(): Record<UfukYeri, THREE.Mesh<G, THREE.MeshBasicMaterial>> {
  const r = {} as ReturnType<typeof ufuk>;
  for (const id of UFUKLAR) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(820, 820, 170, 64, 1, true).translate(0, 62, 0), duzKal(new THREE.MeshBasicMaterial({ map: ufukDokusu(id), transparent: true, side: THREE.BackSide, depthWrite: false, fog: false, opacity: 0 })));
    m.renderOrder = -1;
    m.visible = false;
    m.frustumCulled = false;
    r[id] = m;
  }
  return r;
}

export type Koy = (suru: string, x: number, y: number, q: number, ry: number, r?: number, olc?: number, menzil?: [number, number]) => void;
export type Ekle = (g: G, m: THREE.Material) => THREE.Mesh;

/** Tek geometrili çoklular: view.ts sürüye çevirir */
export function suruler(M: GeziMat): [string, { geo: G; mat: THREE.Material; golge?: boolean }[], number][] {
  const lamba = mergeGeometries([
    silindir(0, 0, 0, 0.05, 0.08, 5.4, 0x6d7478, 8), silindir(0, 0, 0, 0.14, 0.18, 0.4, 0x5a6064, 8),
    ...[-1, 1].flatMap((y) => [boya(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 5.1, 0), new THREE.Vector3(y * 0.2, 5.9, 0), new THREE.Vector3(y * 0.95, 5.85, 0)), 8, 0.03, 5), 0x6d7478), boya(new THREE.SphereGeometry(0.3, 8, 5).scale(1.2, 0.2, 0.62).translate(y * 1.05, 5.83, 0), 0xdadfe0)]),
  ])!;
  const parmak = mergeGeometries([...Array.from({ length: 10 }, (_, i) => kutu(-0.02, 0.1, i * 0.4, 0.02, 1.05, i * 0.4 + 0.035, 0x2f6a45)), kutu(-0.035, 1.03, 0, 0.035, 1.1, 4, 0x2f6a45), kutu(-0.025, 0.14, 0, 0.025, 0.18, 4, 0x2f6a45), kutu(-0.05, 0, 0, 0.05, 1.2, 0.09, 0x28593a)])!;
  // Uzak çam: üst üste binen yamuk dal halkaları; uzak ağaç: birkaç yaprak kümesi
  const yamuk = (g: G, k: number, t: number): G => {
    const p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
      const n = 1 + (gur(x * 1.7 + t * 5 + 20, z * 1.7 + y * 1.3 + 20) - 0.5) * k;
      p.setXYZ(i, x * n, y + (n - 1) * 0.5, z * n);
    }
    g.computeVertexNormals();
    return g;
  };
  const golgeli = (g: G, h: number, y0: number, y1: number): G => {
    const q = boya(g, h);
    const [p, c] = [q.getAttribute('position'), q.getAttribute('color')];
    for (let i = 0; i < c.count; i++) {
      const k = 0.55 + 0.55 * clamp((p.getY(i) - y0) / (y1 - y0), 0, 1) + (kar(i, 7) - 0.5) * 0.22;
      c.setXYZ(i, c.getX(i) * k, c.getY(i) * k, c.getZ(i) * k);
    }
    return q;
  };
  const cam = mergeGeometries([silindir(0, 0, 0, 0.1, 0.14, 1.4, 0x4a3b2c, 5), ...Array.from({ length: 5 }, (_, i) => golgeli(yamuk(new THREE.ConeGeometry(2.1 - i * 0.36, 2.5, 9, 2).translate(0, 2.1 + i * 1.35, 0), 0.9, i), 0x40563a, 0.9 + i * 1.3, 3.4 + i * 1.35))])!;
  const agac = mergeGeometries([silindir(0, 0, 0, 0.12, 0.2, 2.2, 0x55452f, 5), ...[[0, 3.6, 0, 1.9], [1.1, 3, 0.5, 1.3], [-1.2, 3.1, -0.3, 1.35], [0.2, 4.8, -0.2, 1.3], [-0.3, 2.9, 1, 1.2]].map(([x, y, z, q], i) => golgeli(yamuk(new THREE.IcosahedronGeometry(q, 2), 0.7, i).translate(x, y, z), i % 2 ? 0x5b6b3c : 0x52633a, 1.8, 5.8))])!;
  const saksi = mergeGeometries([kutu(-1.6, 0, -1, 1.6, 0.5, 1, 0xc2a467), kutu(-1.7, 0.5, -1.1, 1.7, 0.58, 1.1, 0xd9cfb8), kutu(-1.35, 0.5, -0.75, 1.35, 0.62, 0.75, 0x5b7238)])!;
  const banks = mergeGeometries([...[-0.75, 0.75].map((x) => kutu(x - 0.06, 0, -0.2, x + 0.06, 0.42, 0.2, 0x4a4f52)), ...[-0.15, 0, 0.15].map((z) => kutu(-1, 0.42, z - 0.06, 1, 0.47, z + 0.06, 0x8a5c36)), ...[0.62, 0.8].map((y) => kutu(-1, y, 0.2, 1, y + 0.12, 0.24, 0x8a5c36))])!;
  // Ovadaki mahalle: boyları ve renkleri değişen birkaç bina
  const bina = mergeGeometries([[-14, -6, 9, 13, 0xa89c8a], [-2, 5, 11, 19, 0x9c8878], [11, -8, 10, 9, 0xb0a48e], [13, 7, 8, 24, 0x94958f], [-13, 10, 12, 7, 0xa58f78], [1, -13, 8, 16, 0xa9a192]].flatMap(([x, z, w, h, c]) => [
    kutu(x - w / 2, -3, z - w / 2.4, x + w / 2, h, z + w / 2.4, c), kutu(x - w / 2 - 0.4, h, z - w / 2.4 - 0.4, x + w / 2 + 0.4, h + 0.7, z + w / 2.4 + 0.4, h < 10 ? 0x8a5a44 : 0x7b776f),
    ...Array.from({ length: Math.floor(h / 3.2) }, (_, i) => kutu(x - w / 2 - 0.06, 1.2 + i * 3.2, z - w / 2.4 - 0.06, x + w / 2 + 0.06, 2.5 + i * 3.2, z + w / 2.4 + 0.06, 0x5d666b)),
  ]))!;
  const kaz = kazGeo();
  const l: [string, { geo: G; mat: THREE.Material; golge?: boolean }[], number][] = [
    ['gz_lamba', [{ geo: lamba, mat: M.duz, golge: true }], 40], ['gz_parmak', [{ geo: parmak, mat: M.duz, golge: true }], 110], ['gz_cam', [{ geo: cam, mat: M.duz }], 420], ['gz_agac', [{ geo: agac, mat: M.duz }], 160], ['gz_saksi', [{ geo: saksi, mat: M.duz, golge: true }], 20],
    ['gz_bank', [{ geo: banks, mat: M.duz, golge: true }], 40], ['gz_bina', [{ geo: bina, mat: M.duz }], 90], ['gz_kaz', [{ geo: kaz, mat: M.duz }], 30],
    ['gz_ot0', [{ geo: otKart(0), mat: M.ot }], 700], ['gz_ot1', [{ geo: otKart(1), mat: M.ot }], 700],
  ];
  for (const i of [0, 1, 2]) l.push([`gz_tas${i}`, [{ geo: tas(1, i + 1), mat: M.duz, golge: true }], 90]);
  return l;
}
/** Kaz: x yönüne bakar; ayakları ayrı değildir, suda yüzer */
export function kazGeo(): G {
  const boyun = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.2, 0.42, 0], [0.32, 0.56, 0], [0.33, 0.72, 0], [0.37, 0.8, 0]].map(([x, y, z]) => new THREE.Vector3(x, y, z))), 8, 0.042, 7);
  return mergeGeometries([
    boya(new THREE.SphereGeometry(0.2, 12, 9).scale(1.35, 0.85, 0.85).translate(0, 0.36, 0), 0xf0ede4), boya(new THREE.ConeGeometry(0.11, 0.24, 7).rotateZ(1.9).translate(-0.3, 0.42, 0), 0xe2dfd6),
    ...[-1, 1].map((z) => boya(new THREE.SphereGeometry(0.15, 9, 6).scale(1.35, 0.6, 0.3).translate(-0.04, 0.4, z * 0.15), 0xd9d6cc)),
    boya(boyun, 0xf0ede4), boya(new THREE.SphereGeometry(0.062, 8, 6).scale(1.2, 1, 0.95).translate(0.39, 0.83, 0), 0xf0ede4), boya(new THREE.ConeGeometry(0.033, 0.11, 6).rotateZ(-1.65).translate(0.49, 0.815, 0), 0xd98a2a),
    ...[-1, 1].map((z) => boya(new THREE.SphereGeometry(0.01, 4, 3).translate(0.42, 0.85, z * 0.05), 0x111111)),
  ])!;
}

/** 100 m'lik parçanın içi */
export function parca(id: Yer, sira: number, koy: Koy, ekle: Ekle, M: GeziMat): void {
  const Q = sira * 100;
  const L = boy(id);
  const R = mulberry32(id.length * 977 + sira * 131 + 7);
  /** q yerin başından; parçaya düşüyorsa koyar */
  const k = (suru: string, x: number, y: number | null, q: number, ry: number, r = 3, olc = 1, m: [number, number] = HEP) => {
    if (q >= Q && q < Q + 100) koy(suru, x, y ?? yuk(id, x, q) - 0.04, q - Q, ry, r, olc, m);
  };
  const icinde = (q: number) => q >= Q && q < Q + 100;
  const duz: G[] = [];
  const tasli: G[] = [];
  const kisalt = (a: number, b: number): [number, number] | null => (b <= Q || a >= Q + 100 ? null : [Math.max(a, Q), Math.min(b, Q + 100)]);
  // Geometriler yerin başına göredir; ekle() parçanın yerine taşır
  ekle(arazi(id, sira), M.arazi).receiveShadow = true;
  if (id === 'batiraman' || id === 'stadyum') return statParca(id, sira, k as Koy, ekle, M);
  if (id !== 'kira' && id !== 'site') {
    const g = new THREE.PlaneGeometry(600, 100, 24, 8).rotateX(-Math.PI / 2).translate(0, SU, -(Q + 50));
    const [p, u] = [g.getAttribute('position'), g.getAttribute('uv')];
    const c = new Float32Array(p.count * 3);
    const [sig, der] = { istiklal: [0x7a8478, 0x456068], malabadi: [0x5c8074, 0x24524a], hasankeyf: [0x5c7a70, 0x27484a], kira: [0, 0] }[id].map(C);
    for (let i = 0; i < p.count; i++) {
      const [x, q] = [p.getX(i), -p.getZ(i)];
      u.setXY(i, x / 8, (bas(id) + q) / 11);
      const r = sig.clone().lerp(der, ss(SU - yuk(id, x, clamp(q, 0, L)), 0.1, 2) * (0.7 + 0.3 * gur3(x / 20, q / 20)));
      c.set([r.r, r.g, r.b], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    ekle(g, M.su).receiveShadow = true;
  }
  const [a, b] = YOL_EN[id];
  const yol = new THREE.PlaneGeometry(b - a, 100).rotateX(-Math.PI / 2).translate((a + b) / 2, 0, -(Q + 50));
  const uv = yol.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * 12.5);
  ekle(yol, M.yol[id]).receiveShadow = true;
  /** Yola eklenen taş meydan: aynı döşeme */
  const meydan = (x0: number, x1: number, q0: number, q1: number, y = 0.01) => {
    const s = kisalt(q0, q1);
    if (!s) return;
    const g = new THREE.PlaneGeometry(x1 - x0, s[1] - s[0]).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, y, -(s[0] + s[1]) / 2);
    const [p, t] = [g.getAttribute('position'), g.getAttribute('uv')];
    for (let i = 0; i < t.count; i++) t.setXY(i, (p.getX(i) - a) / (b - a), -p.getZ(i) / 8);
    ekle(g, M.yol[id]).receiveShadow = true;
  };
  const yuvarlak = (x: number, q: number, r: number, y: number) => {
    if (!icinde(q)) return;
    const g = new THREE.CircleGeometry(r, 40).rotateX(-Math.PI / 2).translate(x, y, -q);
    const [p, t] = [g.getAttribute('position'), g.getAttribute('uv')];
    for (let i = 0; i < t.count; i++) t.setXY(i, (p.getX(i) - a) / (b - a), -p.getZ(i) / 8);
    ekle(g, M.yol[id]).receiveShadow = true;
  };
  /** Otlar: yol kenarında sık, uzakta seyrek */
  const otlar = (n: number, x0: number, x1: number, gelincik: number, engel: (x: number, q: number) => boolean = () => false) => {
    for (let i = 0; i < n; i++) {
      const x = x0 + (x1 - x0) * R() ** 1.7;
      const q = Q + R() * 100;
      const h = yuk(id, x, q);
      if (h < SU + 0.35 || engel(x, q)) continue;
      k(R() < gelincik ? 'gz_ot1' : 'gz_ot0', x, h - 0.05, q, R() * 6, 1, 0.7 + R() * 0.8, [-99, 95]);
    }
  };
  const cam = (x: number, q: number, o: number) => {
    k('a_cam', x, null, q, R() * 6, 4, o, [-99, 85]);
    k('gz_cam', x, null, q, R() * 6, 4, o * 1.1, [85, UZAK_G]);
  };
  const levha = (i: number, x: number, q: number, w: number, h: number, y: number) => {
    if (!icinde(q)) return;
    ekle(levhaYuz(i, w, h).translate(x, y, -q + 0.04), M.levha);
    duz.push(kutu(x - w / 2 - 0.04, y - h / 2 - 0.04, q - 0.02, x + w / 2 + 0.04, y + h / 2 + 0.04, q + 0.05, 0x5a5f62), ...[-1, 1].map((s) => silindir(x + s * w * 0.36, 0, q + 0.08, 0.045, 0.045, y + h / 2, 0x7d8488, 8)));
  };

  if (id === 'site') siteParca(sira, k, ekle, M, levhaYuz);

  if (id === 'istiklal') {
    if (sira === 0) {
      // Bulvarın trafiği çay boyundaki yola döner
      duz.push(kutu(-300, -0.4, 0, -5.6, 0.015, 11.5, 0x55585a), kutu(-300, -0.3, 11.5, -5.6, 0.14, 12.1, 0xb9b4a8));
      for (let x = -290; x < -8; x += 9) duz.push(kutu(x, 0, 5.6, x + 4, 0.03, 5.8, 0xdedbd2));
      // Parkın takı
      for (const y of [-1, 1]) duz.push(kutu(1.8 + y * 6.6 - 0.5, 0, 13, 1.8 + y * 6.6 + 0.5, 5.2, 14, 0xb9a27c), kutu(1.8 + y * 6.6 - 0.62, 5.2, 12.88, 1.8 + y * 6.6 + 0.62, 5.45, 14.12, 0xded6c4), kutu(1.8 + y * 6.6 - 0.6, 0, 12.9, 1.8 + y * 6.6 + 0.6, 0.5, 14.1, 0x8f7f64));
      duz.push(kutu(-4.8, 4.75, 13.3, 8.4, 6.25, 13.7, 0x2d5a3f), kutu(-5.6, 6.25, 13.2, 9.2, 6.4, 13.8, 0xded6c4));
      ekle(levhaYuz(0, 8.4, 1.42).translate(1.8, 5.5, -13.3 + 0.03), M.levha);
    }
    levha(4, -6.6, 58, 2.6, 0.8, 2.6);
    // Çay kenarı: beton duvar ve yeşil korkuluk
    const d = kisalt(14, L);
    if (d) {
      duz.push(kutu(-5.75, -3, d[0], -5.4, 0.12, d[1], 0xa8a296));
      for (let q = Math.ceil(d[0] / 4) * 4; q < d[1]; q += 4) k('gz_parmak', -5.58, 0.12, q, 0, 4, 1, [-99, 190]);
    }
    // Oturma basamakları: taş, üstü ahşap; aralarda merdiven boşluğu
    for (let q = 44; q < 330; q += 34) {
      const s = kisalt(q, q + 30);
      if (s) for (let i = 0; i < 3; i++) tasli.push(kutu(9.1 + i * 1.2, 0, s[0], 10.35 + i * 1.2, 0.4 + i * 0.45, s[1], 0xaaa08a)), duz.push(kutu(9.14 + i * 1.2, 0.4 + i * 0.45, s[0], 9.8 + i * 1.2, 0.45 + i * 0.45, s[1], 0x9a7148));
      const m = kisalt(q + 30, q + 34);
      if (m) for (let i = 0; i < 6; i++) duz.push(kutu(9.1 + i * 0.6, 0, m[0], 9.8 + i * 0.6, 0.225 * (i + 1), m[1], 0xc4beb0));
    }
    // Üst set: gezi yolu, mavi-kırmızı bisiklet yolu
    const u = kisalt(44, 344);
    if (u) duz.push(kutu(12.7, 1.0, u[0], 15.2, 1.39, u[1], 0xb7b2a6), kutu(15.2, 1.0, u[0], 16.6, 1.4, u[1], 0x3f6f9c), kutu(16.6, 1.0, u[0], 18, 1.4, u[1], 0xa6503f), kutu(18, 1.0, u[0], 18.15, 1.46, u[1], 0xd8d3c6));
    for (let q = 24; q < L; q += 23) {
      k('g_kamelya', 21.5, null, q + 6, Math.PI / 2, 4, 1, HEP);
      if (q > 60) k('g_kamelya', 31, null, q - 4, Math.PI / 2, 4, 1, HEP);
      k('gz_lamba', 6.9, 0, q, 0, 6, 1, [-99, 300]);
      k('gz_lamba', 12.9, null, q + 11, 0, 6, 1, [-99, 260]);
    }
    for (let q = 30; q < L; q += 38) {
      // Çim tarh ve palmiyeli taş saksı
      const s = kisalt(q + 14, q + 27);
      if (s) duz.push(kutu(6.1, 0, s[0], 8.5, 0.42, s[1], 0xcac3b2), kutu(6.3, 0.4, s[0] + 0.2, 8.3, 0.52, s[1] - 0.2, 0x67803c));
      k('gz_saksi', 7.3, 0, q + 7, Math.PI / 2, 3, 0.8, [-99, 200]);
      k('a_palmiye', 7.3, 0.3, q + 7, R() * 6, 4, 0.62, [-99, 230]);
      k('gz_bank', 5.2, 0, q + 20.5, -Math.PI / 2, 2, 1, [-99, 160]);
    }
    for (let i = 0; i < 9; i++) k('agac', 19 + R() * 34, null, Q + R() * 100, R() * 6, 5, 0.5 + R() * 0.35, [-99, 300]);
    for (let i = 0; i < 6; i++) cam(26 + R() * 50, Q + R() * 100, 0.6 + R() * 0.4);
    k('g_oyun', 27, null, 150, Math.PI / 2, 8);
    k('g_oyun', 28, null, 262, Math.PI / 2, 8);
    // Karşı kıyının ağaçları
    for (let i = 0; i < 16; i++) k('gz_agac', -102 - R() ** 1.6 * 100, null, Q + R() * 100, R() * 6, 4, 0.8 + R() * 0.9);
    // Çayın üstünden geçen beton karayolu köprüsü
    if (icinde(352)) {
      duz.push(kutu(-300, 6.5, 346, 300, 7.7, 358, 0xb5b0a4), kutu(-300, 7.7, 345.6, 300, 8.5, 346, 0xc6c1b5), kutu(-300, 7.7, 358, 300, 8.5, 358.4, 0xc6c1b5));
      for (const q of [347, 350, 353.4, 356.4]) duz.push(kutu(-300, 5.6, q, 300, 6.5, q + 0.7, 0x9c978b));
      for (const x of [-250, -222, -194, -166, -138, -110, -82, -54, -26, 20, 48, 76, 104, 132, 160, 188, 216]) duz.push(kutu(x - 1, 4.8, 346.4, x + 1, 5.6, 357.6, 0xa7a295), ...[348.4, 355.6].map((q) => silindir(x, -3, q, 0.75, 0.75, 8, 0xa7a295, 14)));
    }
    otlar(70, 19, 60, 0.15);
    otlar(30, -90, -130, 0);
  }

  if (id === 'kira') {
    levha(1, 6.8, 9, 3.6, 0.72, 2.7);
    const { tesis, anfi, havuz, oyun, pompa } = KIRA;
    k('g_tesis', tesis[0] - 6, 0.05, tesis[1], -Math.PI / 2, 20);
    meydan(4.6, tesis[0] - 6, tesis[1] - 18, tesis[1] + 18);
    // Anfi tiyatro: yarım daire basamaklar, ortada sahne
    if (icinde(anfi[1])) {
      yuvarlak(anfi[0] - 5, anfi[1], 9, 0.08);
      for (let i = 0; i < 6; i++) {
        const [r0, r1, h] = [6 + i * 1.1, 7.15 + i * 1.1, 0.45 * (i + 1)];
        const s = new THREE.Shape().absarc(0, 0, r1, -1.45, 1.45, false).absarc(0, 0, r0, 1.45, -1.45, true);
        duz.push(boya(new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 22 }).rotateX(-Math.PI / 2).translate(anfi[0] - 5, 0.05, -anfi[1]), i % 2 ? 0xd3c7ae : 0xc4b698));
      }
      duz.push(silindir(anfi[0] - 5, 0.05, anfi[1], 3, 3.1, 0.35, 0xd8ccb4, 30));
      meydan(4.6, anfi[0] - 10, anfi[1] - 3, anfi[1] + 3);
    }
    // Fıskiyeli yuvarlak havuz
    if (icinde(havuz[1])) {
      yuvarlak(havuz[0], havuz[1], 7.4, 0.07);
      meydan(4.6, havuz[0] - 5, havuz[1] - 2, havuz[1] + 2, 0.06);
      duz.push(boya(new THREE.TorusGeometry(4.2, 0.32, 8, 40).rotateX(Math.PI / 2).scale(1, 1.3, 1).translate(havuz[0], 0.35, -havuz[1]), 0xcfc6b4), silindir(havuz[0], 0.1, havuz[1], 0.5, 0.7, 0.9, 0xbdb4a2, 14));
      const su = new THREE.CircleGeometry(4.1, 30).rotateX(-Math.PI / 2).translate(havuz[0], 0.42, -havuz[1]);
      su.setAttribute('color', new THREE.BufferAttribute(new Float32Array(su.getAttribute('position').count * 3).map((_, i) => [0.16, 0.36, 0.4][i % 3]), 3));
      ekle(su, M.su);
      const tel = Array.from({ length: 26 }, (_, i) => {
        const [y, r, h] = [i * 2.4, 0.5 + (i % 4) * 0.55, 3.4 - (i % 4) * 0.5];
        const P = (f: number, z: number) => new THREE.Vector3(havuz[0] + Math.cos(y) * r * f, z, -havuz[1] + Math.sin(y) * r * f);
        return boya(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([P(0.05, 1), P(0.35, h * 0.85), P(0.7, h), P(1.1, h * 0.7), P(1.35, 0.45)]), 9, 0.02, 4), 0xe6eff2);
      });
      duz.push(...tel);
    }
    k('g_oyun', oyun[0], 0.15, oyun[1], Math.PI / 2, 8);
    k('v_pompa', pompa[0], -0.02, pompa[1], 0, 5, 1.15, [-99, 260]);
    if (icinde(pompa[1])) duz.push(kutu(pompa[0] - 5.6, -1.5, pompa[1] + 4, pompa[0] - 1.6, 2.6, pompa[1] + 7.5, 0x9c4a3a), kutu(pompa[0] - 5.9, 2.6, pompa[1] + 3.7, pompa[0] - 1.3, 2.8, pompa[1] + 7.8, 0xcfc9bd), kutu(pompa[0] - 4.2, 0, pompa[1] + 3.95, pompa[0] - 3.2, 2, pompa[1] + 4, 0x5b6468));
    for (const [x, q] of CARDAK) k('g_cardak', x, null, q, x < 0 ? 0.4 : 0, 4, 1, HEP);
    const dolu = (x: number, q: number) => (DUZ.kira ?? []).some(([dx, dq, w, h]) => Math.abs(x - dx) < w + 2.5 && Math.abs(q - dq) < h + 2.5);
    for (let i = 0; i < 46; i++) {
      const [x, q] = [(R() < 0.72 ? 1 : -1) * (9 + R() ** 1.4 * 78), Q + R() * 100];
      if (!dolu(x, q)) cam(x, q, 0.32 + R() * 0.34);
    }
    // Yol kenarında genç ağaçlar, bank ve lamba
    for (let q = 14; q < L; q += 21) {
      const y = (q / 21) % 2 | 0 ? 1 : -1;
      if (!dolu(y * 6.6, q)) k('agac', y * 6.7, null, q, R() * 6, 4, 0.42 + R() * 0.12, [-99, 230]);
      if (!dolu(-y * 5.9, q + 6)) k('gz_bank', -y * 5.9, null, q + 6, (y * Math.PI) / 2, 2, 1, [-99, 160]);
      k('gz_lamba', y * 5.5, 0, q + 10, 0, 5, 0.8, [-99, 230]);
    }
    // Aşağıda ovadaki şehir
    for (let i = 0; i < 20; i++) {
      const [x, q] = [-128 - R() ** 0.8 * 140, Q + R() * 100];
      if (gur(x / 40, (bas(id) + q) / 60) > 0.36 && q > 50 && q < 350) k('gz_bina', x, yuk(id, x, q) - 0.5, q, Math.floor(R() * 4) * 1.57 + 0.2, 14, 0.7 + R() * 0.35);
    }
    otlar(190, 5.3, 34, 0.5, dolu);
    otlar(120, -5.3, -30, 0.5, dolu);
  }

  if (id === 'malabadi') {
    levha(2, 6.9, 10, 3.9, 0.78, 2.7);
    k('g_malabadi', -9, 0, 250, 0, 14);
    k('g_kopru55', -14, 0, 287, 0, 14);
    // Dolgu üstündeki yol
    if (icinde(291)) duz.push(kutu(48, 13.6, 287.3, 300, 14.32, 294.7, 0x6a6a68), kutu(-300, 13.6, 287.3, -76, 14.32, 294.7, 0x6a6a68));
    // Rıhtımın taş kenarı ve babaları
    const d = kisalt(46, L - 30);
    if (d) {
      duz.push(kutu(-5.35, -3, d[0], -4.75, 0.2, d[1], 0xb3aa98));
      for (let q = Math.ceil(d[0] / 3) * 3; q < d[1]; q += 3) duz.push(kutu(-5.2, 0.2, q, -4.92, 0.85, q + 0.28, 0xbcb3a2));
      duz.push(kutu(-5.1, 0.62, d[0], -5.02, 0.7, d[1], 0x5d6468));
    }
    // Çay bahçesi: kamelyalar, söğüt gölgesi
    for (const [x, q] of [[11, 84], [11, 98], [11, 112], [18.5, 91], [18.5, 105], [12, 326], [12, 342], [20, 334]]) k('g_kamelya', x, null, q, -Math.PI / 2, 4);
    for (const [x, q, o] of [[8, 74, 0.9], [15, 120, 1], [24, 98, 1.1], [9, 176, 0.85], [20, 190, 1], [9.5, 318, 0.9], [26, 340, 1], [8.5, 368, 0.85], [-44, 180, 1], [-60, 214, 1.1], [-66, 160, 0.9], [-72, 330, 1.1], [-62, 120, 1]]) k('agac', x, null, q, q, 5, o, [-99, 330]);
    // Kıyıdaki ve köprü ayağındaki kayalar
    for (const [x, q, o] of [[16, 238, 3], [21, 234, 4], [27, 240, 4.6], [14, 262, 2.4], [-7.4, 150, 0.9], [-8.6, 153, 1.3], [-7.2, 205, 1], [-32, 236, 2], [-35, 226, 1.5], [-31, 262, 1.8], [9.5, 214, 1.4], [12, 211, 2], [-7.6, 306, 1.2]]) k(`gz_tas${(q | 0) % 3}`, x, yuk(id, x, q) - 0.1, q, q, 4, o, HEP);
    for (let i = 0; i < 10; i++) k(`gz_tas${i % 3}`, 24 + R() * 80, null, Q + R() * 100, R() * 6, 3, 0.6 + R() * 1.6, HEP);
    for (let i = 0; i < 12; i++) k('gz_agac', (R() < 0.5 ? -1 : 1) * (66 + R() * 140), null, Q + R() * 100, R() * 6, 4, 0.7 + R() * 0.7);
    for (let i = 0; i < 7; i++) if (Q + 50 > 60 && Q < 300) k('gz_kaz', -9 - R() * 16, SU - 0.2, Q + 8 + R() * 84, R() * 6, 1, 1.1, [-99, 150]);
    for (let q = 22; q < L; q += 26) k('gz_lamba', 5.3, 0, q, 0, 5, 0.85, [-99, 230]);
    for (const q of [66, 132, 160, 226, 312, 356]) k('gz_bank', 6.2, null, q, -Math.PI / 2, 2, 1, [-99, 160]);
    otlar(150, 5.4, 36, 0.2);
    otlar(40, -34, -80, 0.1);
  }

  if (id === 'hasankeyf') {
    levha(3, 7.4, 8, 3.6, 0.72, 2.7);
    for (const y of [-1, 1]) {
      const g = kayalik(sira, y);
      if (g) ekle(g, M.kaya).receiveShadow = true;
    }
    // Göl kenarında alçak taş duvar
    const d = kisalt(12, 470);
    if (d) tasli.push(kutu(-7.4, -1.5, d[0], -6.95, 0.62, d[1], 0xb5a27c), kutu(-7.48, 0.62, d[0], -6.87, 0.74, d[1], 0xcdbd9a));
    // Arkeopark: taşınan anıtlar, önlerinde taş meydan
    yuvarlak(24, 92, 13.5, 0.02);
    meydan(8.5, 12, 88, 96);
    k('g_turbe', 24, 0, 92, -Math.PI / 2, 12);
    meydan(8.5, 16, 160, 184);
    k('g_hamam', 16, 0, 172, -Math.PI / 2, 14);
    meydan(8.5, 17, 246, 270);
    k('g_zaviye', 17, 0, 258, -Math.PI / 2, 14);
    meydan(8.5, 18, 326, 372);
    k('g_rizk', 18, 0, 350, -Math.PI / 2, 22);
    // Gölü geçen yaya köprüsü, karşıda kale
    k('g_yaya', -53, SU + 0.8, 300, 0, 12);
    // Suda kalan eski köprünün ayakları
    if (icinde(210))
      for (const [x, h] of [[-34, 9.5], [-62, 11.5]]) {
        const p = (r: number, y: number) => [[-r, -r * 0.7], [0, -r * 1.5], [r, -r * 0.7], [r, r * 0.8], [-r, r * 0.8]].map(([a, b]) => new THREE.Vector3(x + a, y, -210 - b));
        const kat = [p(5, -3), p(4.8, 3), p(4.5, h - 1), p(3.2, h)];
        const v: number[] = [];
        const uc = (...l: THREE.Vector3[]) => l.forEach((q) => v.push(q.x, q.y, q.z));
        for (let i = 0; i < 3; i++) for (let k = 0; k < 5; k++) {
          const [a, b, c, e] = [kat[i][k], kat[i][(k + 1) % 5], kat[i + 1][(k + 1) % 5], kat[i + 1][k]];
          uc(a, c, b, a, e, c);
        }
        for (let k = 1; k < 4; k++) uc(kat[3][0], kat[3][k + 1], kat[3][k]);
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(v), 3));
        g.computeVertexNormals();
        tasli.push(boya(g, 0xb39c74), boya(tas(2.6, x & 7, 0xa89068).translate(x + 0.6, h, -210), 0xa48c66));
      }
    if (icinde(250)) {
      // Kalenin kalan duvarları, burcu ve bayrağı
      const [x, , H] = yar(250, -1);
      const y = H - 5;
      for (const [dx, q, w, b, h] of [[-13, 224, 7, 1, 6], [-15, 236, 1.1, 13, 8], [-12, 250, 5, 5, 11.5], [-18, 262, 10, 1, 5.5], [-11, 276, 1.2, 9, 4.5], [-22, 244, 4, 1, 9]]) {
        tasli.push(kutu(x + dx, y - 5, q, x + dx + w, y + h, q + b, 0xb09870));
        for (let k = 0; k < Math.max(w, b) / 1.7; k++) if (kar(k, dx) > 0.35) tasli.push(w > b ? kutu(x + dx + k * 1.7, y + h, q, x + dx + k * 1.7 + 0.9, y + h + 0.5 + kar(k, 3), q + b, 0xa88f68) : kutu(x + dx, y + h, q + k * 1.7, x + dx + w, y + h + 0.5 + kar(k, 3), q + k * 1.7 + 0.9, 0xa88f68));
      }
      duz.push(silindir(x - 9.5, y + 9, 252.5, 0.1, 0.14, 12, 0xd8d8d4, 6));
      const f = new THREE.PlaneGeometry(6, 4, 10, 1);
      const p = f.getAttribute('position');
      for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 1.5) * 0.35);
      f.computeVertexNormals();
      ekle(f.translate(x - 6.4, y + 18.8, -252.5), M.bayrak);
    }
    // Eski dar sokak: iki yandaki yarın dibinde taşlar
    for (let i = 0; i < 9; i++) if (Q + 50 > 440) k(`gz_tas${i % 3}`, (i % 2 ? 1 : -1) * (8.6 + R() * 1.2), 0, Q + R() * 90, R() * 6, 2, 0.4 + R() * 0.7, [-99, 200]);
    k('g_kapi', 0, 0, 591, 0, 6);
    for (let q = 20; q < 470; q += 24) k('gz_lamba', 8.9, 0, q, 0, 5, 0.85, [-99, 260]);
    for (const q of [34, 70, 124, 140, 204, 222, 288, 308, 392, 416]) k('gz_bank', 7.6, 0, q, -Math.PI / 2, 2, 1, [-99, 160]);
    for (const [x, q, o] of [[11, 40, 0.6], [15, 56, 0.7], [12, 128, 0.6], [30, 136, 0.8], [12, 206, 0.6], [22, 220, 0.75], [12, 292, 0.6], [26, 304, 0.8], [12, 396, 0.65], [20, 410, 0.8], [38, 60, 0.9], [44, 120, 0.9], [46, 214, 1], [48, 300, 0.9]]) k('agac', x, null, q, q, 4, o, [-99, 300]);
    for (let i = 0; i < 9; i++) k(`gz_tas${i % 3}`, 48 + R() * 90, null, Q + R() * 100, R() * 6, 3, 1 + R() * 2.4, HEP);
    if (Q < 420) otlar(120, 9, 48, 0.12, (x, q) => (x < 40 && [[92, 16], [172, 14], [258, 14], [350, 24]].some(([m, r]) => Math.abs(q - m) < r)));
  }
  for (const [l, m] of [[duz, M.duz], [tasli, M.tasli]] as const) {
    if (!l.length) continue;
    const g = mergeGeometries(l.map((q) => (q.index ? q.toNonIndexed() : q)).map((q) => (q.hasAttribute('uv') || q.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(q.getAttribute('position').count * 2), 2)), q)))!;
    const f = ekle(g, m);
    f.castShadow = f.receiveShadow = true;
  }
}
