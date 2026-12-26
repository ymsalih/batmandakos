/**
 * Telefonda duran binaların resmi: dükkân, tezgâh, bina ve bulvar cepheleri model olarak çizilmez. Her birinin koşanın baktığı
 * açıdan önceden çekilmiş resmi, biçimini kabaca izleyen hafif bir yüzeye sarılır (public/m/kabartma_*, `npm run kabartma` üretir).
 * Yolun 50 metresindeki bütün cepheler tek çizimdir. Bilgisayar modellerin kendisini çizer.
 */
import * as THREE from 'three';
import { SURUM } from './hazir.ts';

/** Cephenin yönü: sol, sağ, karşıdan. Resim o yönden bakana göre çekilir */
export type Yon = 'L' | 'R' | 'O';
export interface Tanim {
  /** Modelin adı ya da ad deseni */
  ad: RegExp;
  yon: string;
  /** Metre başına piksel, yakın ve uzak yüzeyin hata payı (m) */
  ppm: number;
  hata: [number, number];
  /** Model sola/sağa çevrilmez, olduğu gibi durur (minare) */
  duz?: boolean;
  /** Komşusunun arkasında kalan yan duvar ve çatı atılır (cephe genişliği) */
  komsu?: number;
  /** Yüzey camın kendisinden geçer; vitrinin içi camın üstünde resim olarak durur, eğri büğrü olmaz */
  cam?: boolean;
  /** Bakışın aşağı eğimi (derece); yüksek binalara aşağıdan bakılır */
  egim: number;
}
/** Resim dosyaları. ak: akşam ışığında çekilir; kat: 1'den parlak ışıkları saklamak için renk bu sayıya bölünür */
export const KABARTMA: Record<string, { ak: number; kat: number; l: Tanim[] }> = {
  sokak: {
    ak: 0,
    kat: 1.15,
    l: [
      { ad: /^(s|d)_[a-z]+$/, yon: 'LR', ppm: 52, hata: [0.04, 0.18], komsu: 5, egim: 8 },
      { ad: /^z_[a-z]+$/, yon: 'LR', ppm: 58, hata: [0.03, 0.14], egim: 8 },
      { ad: /^b_/, yon: 'LR', ppm: 20, hata: [0.07, 0.3], egim: -16 },
    ],
  },
  ata: { ak: 0, kat: 1.15, l: [{ ad: /^a_(krem|pembe|gri|ofis|eski)$/, yon: 'LR', ppm: 24, hata: [0.07, 0.3], egim: -16, cam: true }] },
  ozal: {
    ak: 1,
    kat: 1.7,
    l: [
      { ad: /^v_(kule|lacivert|tas|kavis|turuncu)$/, yon: 'LRO', ppm: 24, hata: [0.07, 0.3], egim: -16, cam: true },
      { ad: /^v_avm/, yon: 'R', ppm: 24, hata: [0.1, 0.5], egim: -5, cam: true },
      { ad: /^v_kulliye$/, yon: 'L', ppm: 15, hata: [0.12, 0.5], egim: -4 },
      { ad: /^v_minare$/, yon: 'L', ppm: 16, hata: [0.08, 0.3], egim: -4, duz: true },
    ],
  },
};
export const DONUS: Record<Yon, number> = { L: Math.PI / 2, R: -Math.PI / 2, O: 0 };

/** Dosyadaki parça: noktalar [bas, adet], yakın ve uzak üçgenler [bas, adet], resimdeki yer (x,y,z → u ve v katsayıları) */
export interface Kayit {
  n: [number, number];
  y: [number, number];
  u: [number, number];
  uv: number[];
}
/** Bir çizime toplanacak yüzey parçası */
export interface Yuzey {
  konum: Float32Array;
  uv: Float32Array;
  yakin: ArrayLike<number>;
  uzak: ArrayLike<number>;
}

export class Kabartma {
  readonly mat: THREE.MeshBasicMaterial;
  readonly parca = new Map<string, Yuzey>();
  constructor(resim: THREE.Texture, veri: ArrayBuffer, readonly kat: number) {
    this.mat = new THREE.MeshBasicMaterial({ map: resim });
    const boy = new Uint32Array(veri, 0, 1)[0];
    const kayit = JSON.parse(new TextDecoder().decode(new Uint8Array(veri, 4, boy))) as Record<string, Kayit>;
    const konum = Object.values(kayit).reduce((t, k) => Math.max(t, k.n[0] + k.n[1]), 0);
    const bas = 4 + boy;
    const P = new Int16Array(veri, bas, konum * 3);
    const I = new Uint16Array(veri, bas + P.byteLength);
    for (const [ad, k] of Object.entries(kayit)) {
      const p = new Float32Array(k.n[1] * 3);
      const uv = new Float32Array(k.n[1] * 2);
      for (let i = 0; i < k.n[1]; i++) {
        for (let q = 0; q < 3; q++) p[i * 3 + q] = P[(k.n[0] + i) * 3 + q] / 500;
        for (let q = 0; q < 2; q++) uv[i * 2 + q] = k.uv[q * 4] * p[i * 3] + k.uv[q * 4 + 1] * p[i * 3 + 1] + k.uv[q * 4 + 2] * p[i * 3 + 2] + k.uv[q * 4 + 3];
      }
      this.parca.set(ad, { konum: p, uv, yakin: I.subarray(k.y[0], k.y[0] + k.y[1]), uzak: I.subarray(k.u[0], k.u[0] + k.u[1]) });
    }
  }
}

export async function kabartmaAl(kok: string, ad: string, aniso: number): Promise<Kabartma> {
  const al = async (son: string) => {
    const c = await fetch(`${kok}m/kabartma_${ad}.${son}${SURUM}`);
    if (!c.ok) throw new Error(`kabartma_${ad}.${son} ${c.status}`);
    return c;
  };
  const [r, v] = await Promise.all([al('webp').then((c) => c.blob()).then((b) => createImageBitmap(b, { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' })), al('bin').then((c) => c.arrayBuffer())]);
  const t = new THREE.Texture(r as unknown as HTMLImageElement);
  t.flipY = false;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = aniso;
  t.needsUpdate = true;
  return new Kabartma(t, v, KABARTMA[ad].kat);
}

/** three.js'in computeBoundingSphere'i, nesne kurmadan */
function kure(p: Float32Array): THREE.Sphere {
  const kutu = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
  for (let i = 0; i < p.length; i++) {
    const e = i % 3;
    if (p[i] < kutu[e]) kutu[e] = p[i];
    if (p[i] > kutu[e + 3]) kutu[e + 3] = p[i];
  }
  const [x, y, z] = [(kutu[0] + kutu[3]) / 2, (kutu[1] + kutu[4]) / 2, (kutu[2] + kutu[5]) / 2];
  let r = 0;
  for (let i = 0; i < p.length; i += 3) r = Math.max(r, (p[i] - x) ** 2 + (p[i + 1] - y) ** 2 + (p[i + 2] - z) ** 2);
  return new THREE.Sphere(new THREE.Vector3(x, y, z), Math.sqrt(r));
}

/** Yüzeyleri yerlerine koyup tek geometride toplar. İlk `yakin` indeks yakından, kalanı uzaktan görünüştür */
export function topla(l: { y: Yuzey; m: THREE.Matrix4 }[]): { geo: THREE.BufferGeometry; yakin: number; uzak: number } {
  let [n, a, b] = [0, 0, 0];
  for (const { y } of l) {
    n += y.konum.length / 3;
    a += y.yakin.length;
    b += y.uzak.length;
  }
  const P = new Float32Array(n * 3);
  const U = new Float32Array(n * 2);
  const I = n > 65535 ? new Uint32Array(a + b) : new Uint16Array(a + b);
  let [k, i, j] = [0, 0, a];
  for (const { y, m } of l) {
    const e = m.elements;
    const p = y.konum;
    for (let q = 0, w = k * 3; q < p.length; q += 3, w += 3) {
      const x = p[q];
      const yy = p[q + 1];
      const z = p[q + 2];
      P[w] = e[0] * x + e[4] * yy + e[8] * z + e[12];
      P[w + 1] = e[1] * x + e[5] * yy + e[9] * z + e[13];
      P[w + 2] = e[2] * x + e[6] * yy + e[10] * z + e[14];
    }
    U.set(y.uv, k * 2);
    for (let q = 0; q < y.yakin.length; q++) I[i++] = y.yakin[q] + k;
    for (let q = 0; q < y.uzak.length; q++) I[j++] = y.uzak[q] + k;
    k += p.length / 3;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(P, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(U, 2));
  geo.setIndex(new THREE.BufferAttribute(I, 1));
  geo.boundingSphere = kure(P);
  return { geo, yakin: a, uzak: b };
}
