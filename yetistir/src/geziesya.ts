/** Şehir dışındaki yerlerin toplananları ve engelleri: mısır, gelincik, alabalık, incir; mangal, kayık, kilim, güllü kemer... Hepsi oyun açılırken üretilir. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { atlaLevha, boruKapi, kapiGeo, malMat, maviLevha, renkli } from './esya.ts';
import { canakGeo, fileMat, mankenGeo } from './stat.ts';
import { cali, gulluk } from './site.ts';
import { C, K, L, S, T, V, boya, kat, semsiye, teker, tente } from './bicim.ts';
import type { F, G } from './bicim.ts';
import { LEVHA, YERLI, TABLA_TUR, YERLI_ISIK, gelinSus, levhaMat, levhaYuz, tablaGeo } from './yerlesya.ts';
import type { Kind } from './sim.ts';

const benek = (x: number, y: number, z: number, k = 40) => Math.sin(x * k + y * 7) * Math.sin(y * k * 1.3 + z * 5) * Math.sin(z * k + x * 3);

// ------------------------------------------------------------------ Toplananlar
export const misirGeo = (): G => {
  const l = [boya(new THREE.CapsuleGeometry(0.085, 0.26, 6, 14), 0xe0b03a, (x, y, z) => 0.72 + 0.4 * (0.5 + 0.5 * Math.sin(Math.atan2(z, x) * 10)) * (0.5 + 0.5 * Math.sin(y * 150)))];
  for (const s of [-1, 1]) {
    const g = new THREE.PlaneGeometry(0.17, 0.36, 4, 6);
    const p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const [u, v] = [p.getX(i) / 0.085, p.getY(i) / 0.36 + 0.5];
      const w = Math.sin(Math.min(1, 0.25 + v * 1.0) * Math.PI) * 0.1 + 0.02;
      p.setXYZ(i, s * (0.085 + v * v * 0.13 - u * u * 0.03), -0.26 + v * 0.36, u * w);
    }
    g.computeVertexNormals();
    l.push(boya(g, 0x7f9a45, (_, y) => 0.8 + (y + 0.2) * 1.1));
  }
  return kat([...l, C(0.025, 0.02, 0.1, 0, -0.28, 0, 0x7f9a45)]).rotateZ(-0.35).scale(1.15, 1.15, 1.15);
};
export const gelincikGeo = (): G => {
  const l: G[] = [];
  for (let i = 0; i < 5; i++) {
    const g = new THREE.PlaneGeometry(0.24, 0.22, 5, 5);
    const p = g.getAttribute('position');
    for (let k = 0; k < p.count; k++) {
      const [u, v] = [p.getX(k) / 0.12, p.getY(k) / 0.22 + 0.5];
      const a = (i / 5) * Math.PI * 2 + u * 0.75 * Math.sin(Math.min(1, v + 0.25) * 1.5);
      const r = 0.03 + v * 0.2;
      p.setXYZ(k, Math.cos(a) * r, 0.02 + v ** 1.4 * 0.13 - u * u * v * 0.03 + Math.sin(u * 6 + i) * 0.008 * v, Math.sin(a) * r);
    }
    g.computeVertexNormals();
    l.push(boya(g, i % 2 ? 0xc4241a : 0xb41c16, (x, _, z) => (Math.hypot(x, z) < 0.07 ? 0.16 : 0.75 + Math.hypot(x, z) * 1.6)));
  }
  l.push(S(0.035, 0, 0.05, 0, 0x2f3a22), ...Array.from({ length: 12 }, (_, i) => S(0.01, Math.cos(i * 0.52) * 0.055, 0.07, Math.sin(i * 0.52) * 0.055, 0x1c1410)), T([[0, 0.02, 0], [0.02, -0.16, 0], [-0.01, -0.36, 0.02]], 0.011, 0x5f7a38));
  return kat(l).rotateX(0.5);
};
/** Biçimi bir kez hesaplanır, her çağrı kopyasını verir. az: uzaktakiler ve kasada onlarcası yan yana duranlar */
export const balikGeo = (az = false): G => geo(`balik${az}`, () => (az ? balikYap(15, 10) : balikYap(46, 26))).clone();
/** Dere alabalığı: sivri baş, ağız, solungaç, benekli koyu sırt, pembe yan çizgi, açık karın, çatal kuyruk. Yandan görünür; boyu 0.8 m */
const balikYap = (N: number, M: number): G => {
  // Burundan (0) kuyruk sapına (1): sırtın ve karnın yüksekliği, yarı en
  const KES = [[0, 0.004, 0.012, 0.01], [0.05, 0.034, 0.034, 0.028], [0.13, 0.066, 0.06, 0.05], [0.25, 0.095, 0.088, 0.064], [0.42, 0.108, 0.104, 0.068], [0.6, 0.092, 0.084, 0.055], [0.78, 0.06, 0.05, 0.034], [0.92, 0.04, 0.034, 0.018], [1, 0.044, 0.04, 0.009]];
  const kes = (t: number, k: number) => {
    const i = Math.min(KES.length - 2, KES.findIndex((_, n) => n === KES.length - 1 || KES[n + 1][0] >= t));
    const u = THREE.MathUtils.smoothstep(t, KES[i][0], KES[i + 1][0]) * 0.5 + ((t - KES[i][0]) / (KES[i + 1][0] - KES[i][0])) * 0.5;
    return THREE.MathUtils.lerp(KES[i][k], KES[i + 1][k], u);
  };
  const BOY = 0.6;
  const az = N < 30;
  const X = (t: number) => 0.32 - t * BOY;
  // Gövde hafif kıvrık: sudan sıçramış gibi
  const egri = (x: number) => -0.32 * x * x;
  const p: number[] = [];
  const c: number[] = [];
  const ix: number[] = [];
  const [SIRT, YAN, KARIN, PEMBE, KOYU, AGIZ] = [0x3c4a2c, 0xa9ad8c, 0xf2ead6, 0xd0604e, 0x14170f, 0x3a2420].map((h) => new THREE.Color(h));
  const r = new THREE.Color();
  for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) {
    const t = i / N;
    const a = (j / M) * Math.PI * 2;
    const [s, k] = [Math.sin(a), Math.cos(a)];
    const y = s > 0 ? s * kes(t, 1) : s * kes(t, 2);
    const x = X(t);
    p.push(x, y + egri(x), Math.sign(k) * Math.abs(k) ** 0.85 * kes(t, 3));
    r.copy(s > 0 ? YAN : KARIN).lerp(s > 0 ? SIRT : YAN, s > 0 ? THREE.MathUtils.smoothstep(s, 0.16, 0.62) : THREE.MathUtils.smoothstep(s, -0.55, -0.05));
    if (t > 0.2) r.lerp(PEMBE, 0.85 * Math.exp(-(((s - 0.06) / 0.17) ** 2)));
    else if (s < 0.25 && s > -0.5 && t > 0.09) r.lerp(PEMBE, 0.4);
    // Benekler sırtta ve yanın üstünde, solungaç yayı, ağız çizgisi
    if (!az && t > 0.22 && s > 0.16 && Math.sin(i * 2.1 + (j % 2) * 1.3) * Math.sin(j * 2.9 + i * 0.7) > 0.42) r.copy(KOYU);
    if (!az && Math.abs(t - 0.205 + s * s * 0.045) < 0.012 && s > -0.6 && s < 0.7) r.copy(KOYU);
    if (!az && t < 0.085 && Math.abs(s + 0.28) < 0.14) r.copy(AGIZ);
    c.push(r.r, r.g, r.b);
    if (i < N && j < M) {
      const q = i * (M + 1) + j;
      ix.push(q, q + 1, q + M + 1, q + 1, q + M + 2, q + M + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((p.length / 3) * 2), 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  g.setIndex(ix);
  g.computeVertexNormals();
  /** Yüzgeç: dipten uca açılan ışınlı yelpaze. a: dip kenarı, b: uç kenarı */
  const yuzgec = (a: [number, number][], b: [number, number][], h: number, z = 0, don = 0) => {
    const q = new THREE.PlaneGeometry(1, 1, a.length - 1, 1);
    const v = q.getAttribute('position');
    const [ox, oy] = a[0];
    for (let i = 0; i < a.length; i++) for (const [k, l] of [[i, b], [i + a.length, a]] as const) {
      const [x, y] = l[i];
      v.setXYZ(k, x, oy + (y - oy) * Math.cos(don), z + (y - oy) * Math.sin(don));
    }
    q.computeVertexNormals();
    return boya(q, h, (x, y) => 0.72 + 0.4 * Math.min(1, Math.hypot(x - ox, y - oy) * 5) + 0.1 * Math.sin((x + y) * 160));
  };
  const Y = (x: number, ust: boolean) => (ust ? kes((0.32 - x) / BOY, 1) * 0.94 : -kes((0.32 - x) / BOY, 2) * 0.94) + egri(x);
  const kuyruk = (y: number) => yuzgec([[-0.265, egri(-0.265)], [-0.27, y * 0.02 + egri(-0.27)], [-0.27, y * 0.038 + egri(-0.27)]], [[-0.36, y * 0.015 - 0.03], [-0.415, y * 0.085 - 0.035], [-0.46, y * 0.15 - 0.04]], 0x8d6a48);
  return kat([
    g.toNonIndexed(),
    kuyruk(1), kuyruk(-1),
    yuzgec([[0.07, Y(0.07, true)], [0.02, Y(0.02, true)], [-0.04, Y(-0.04, true)]], [[0.04, Y(0.04, true) + 0.085], [-0.025, Y(-0.025, true) + 0.075], [-0.075, Y(-0.075, true) + 0.035]], 0x6f6a44),
    yuzgec([[-0.155, Y(-0.155, true)], [-0.185, Y(-0.185, true)]], [[-0.18, Y(-0.18, true) + 0.035], [-0.205, Y(-0.205, true) + 0.025]], 0xb0563c),
    yuzgec([[-0.11, Y(-0.11, false)], [-0.17, Y(-0.17, false)]], [[-0.155, Y(-0.155, false) - 0.065], [-0.2, Y(-0.2, false) - 0.03]], 0xb8694a),
    ...[-1, 1].flatMap((z) => [
      yuzgec([[0.17, -0.035], [0.15, -0.05]], [[0.075, -0.105], [0.06, -0.075]], 0xc07850, z * 0.05, z * -0.75),
      yuzgec([[0.0, Y(0, false) + 0.012], [-0.03, Y(-0.03, false) + 0.012]], [[-0.055, Y(0, false) - 0.055], [-0.08, Y(0, false) - 0.03]], 0xb8694a, z * 0.03, z * -0.4),
      ...(az ? [boya(new THREE.CircleGeometry(0.022, 6).rotateY(z < 0 ? Math.PI : 0).translate(0.262, 0, z * 0.05), 0x0b0a08)] : [S(0.021, 0.262, 0.0, z * 0.034, 0xe8d9a0, 1, 1, 0.6), S(0.0125, 0.264, 0.001, z * 0.042, 0x0b0a08, 1, 1, 0.7)]),
    ]),
  ]).rotateZ(0.22).scale(1.1, 1.1, 1.1);
};
export const incirGeo = (): G => {
  const pr: [number, number][] = [[0, -0.15], [0.075, -0.145], [0.135, -0.1], [0.155, -0.03], [0.135, 0.05], [0.08, 0.12], [0.035, 0.17], [0.02, 0.2], [0, 0.2]];
  const cizgi: F = (x, y, z) => 0.7 + 0.28 * (0.5 + 0.5 * Math.sin(Math.atan2(z, x) * 9)) + (y + 0.1) * 0.9;
  // Önde yarılmış bir tane: içi pembe, çekirdekli
  const yari = [boya(new THREE.CircleGeometry(0.105, 18).translate(0.13, -0.08, 0.13), 0xe6d5b4), boya(new THREE.CircleGeometry(0.085, 18).translate(0.13, -0.08, 0.133), 0xa83a48), ...Array.from({ length: 14 }, (_, i) => S(0.009, 0.13 + Math.cos(i * 2.4) * 0.018 * Math.sqrt(i + 1), -0.08 + Math.sin(i * 2.4) * 0.018 * Math.sqrt(i + 1), 0.134, 0xe8cf90)), boya(new THREE.SphereGeometry(0.105, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(-Math.PI / 2).translate(0.13, -0.08, 0.13), 0x4a2a44)];
  const q = boya(new THREE.PlaneGeometry(0.17, 0.2).rotateX(0.5).rotateZ(1).translate(-0.1, 0.18, 0), 0x55803a);
  return kat([L(pr, 0x54304e, 18, cizgi), C(0.012, 0.018, 0.06, 0, 0.22, 0, 0x6f7f42), q, ...yari]).scale(1.15, 1.15, 1.15);
};

/** Külahta iki top dondurma: kaymak ve fıstık */
export const dondurmaGeo = (): G => {
  const izgara: F = (x, y, z) => 0.78 + 0.34 * Math.max(Math.sin((Math.atan2(z, x) + y * 9) * 7), Math.sin((Math.atan2(z, x) - y * 9) * 7));
  const top: F = (x, y, z) => 0.9 + 0.12 * benek(x, y, z, 60);
  return kat([
    boya(new THREE.CylinderGeometry(0.115, 0.012, 0.36, 18, 10).translate(0, -0.1, 0), 0xc08a48, izgara), boya(new THREE.CylinderGeometry(0.128, 0.118, 0.05, 18).translate(0, 0.09, 0), 0xb57c3c),
    S(0.125, 0, 0.17, 0, 0xefe6d0, 1.04, 0.92, 1.04, top), S(0.112, 0.015, 0.32, 0, 0x9fb56c, 1, 0.95, 1, top), S(0.03, 0.03, 0.43, 0.02, 0xa3262c),
    ...Array.from({ length: 8 }, (_, i) => S(0.03, Math.cos(i * 0.785) * 0.112, 0.105 - (i % 3) * 0.012, Math.sin(i * 0.785) * 0.112, 0xefe6d0)),
  ]).scale(1.2, 1.2, 1.2).rotateZ(-0.12);
};

/** Futbol topu: on iki siyah beşgen, gerisi beyaz */
export const topGeo = (r = 0.23, n = 5): G => {
  const g = new THREE.IcosahedronGeometry(r, n);
  const f = (1 + Math.sqrt(5)) / 2;
  const k = [-1, 1].flatMap((a) => [-f, f].flatMap((b) => [V(0, a, b), V(a, b, 0), V(b, 0, a)])).map((v) => v.normalize());
  const p = g.getAttribute('position');
  const c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i += 3) {
    const o = V(0, 0, 0);
    for (let j = 0; j < 3; j++) o.add(V(p.getX(i + j), p.getY(i + j), p.getZ(i + j)));
    // Yirmi yüzün köşelerindeki üçte birlik uçlar beşgeni verir
    const [A, B, D] = [...k].sort((v, w) => w.dot(o) - v.dot(o));
    const u = [V(0, 0, 0).crossVectors(B, D).dot(o), V(0, 0, 0).crossVectors(D, A).dot(o), V(0, 0, 0).crossVectors(A, B).dot(o)].map(Math.abs);
    c.fill(u[0] / (u[0] + u[1] + u[2]) > 0.64 ? 0.02 : 0.86, i * 3, i * 3 + 9);
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
};
/** Kırmızı-beyaz 72 parası: kalın kenarlı madalyon, iki yüzünde de 72 */
export const para72Geo = (az = false): G => {
  const [r, k, n] = [0.24, 0.05, az ? 14 : 36];
  // Kenarın bütün noktaları dokunun beyaz köşesine düşer
  const beyaz = (g: G): G => {
    const uv = g.getAttribute('uv');
    for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.01, 0.01);
    return g;
  };
  const l: G[] = [0, Math.PI].map((a) => new THREE.CircleGeometry(r, n).translate(0, 0, k / 2).rotateY(a));
  l.push(beyaz(new THREE.CylinderGeometry(r, r, k, n, 1, true).rotateX(Math.PI / 2)));
  if (!az) l.push(beyaz(new THREE.TorusGeometry(r, 0.02, 7, n).scale(1, 1, 1.9)));
  return kat(l);
};
let para72M: THREE.MeshStandardMaterial | undefined;
export const para72Mat = (): THREE.MeshStandardMaterial => {
  if (para72M) return para72M;
  const cv = document.createElement('canvas');
  cv.width = cv.height = 256;
  const c = cv.getContext('2d')!;
  const daire = (y: number, h: string) => ((c.fillStyle = h), c.beginPath(), c.arc(128, 128, y, 0, 7), c.fill());
  c.fillStyle = '#ffffff';
  c.fillRect(0, 0, 256, 256);
  daire(112, '#d3121e');
  // Para gibi kenar boncukları
  c.fillStyle = '#ffffff';
  for (let i = 0; i < 28; i++) c.beginPath(), c.arc(128 + Math.cos((i / 28) * Math.PI * 2) * 102, 128 + Math.sin((i / 28) * Math.PI * 2) * 102, 4, 0, 7), c.fill();
  [c.textAlign, c.textBaseline] = ['center', 'middle'];
  c.font = "900 134px 'Arial Black', 'Segoe UI Black', Arial, sans-serif";
  c.fillText('72', 128, 136, 176);
  const map = new THREE.CanvasTexture(cv);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return (para72M = malMat(new THREE.MeshStandardMaterial({ map })));
};

// ------------------------------------------------------------------ Kilim dokusu
let kilimM: THREE.MeshStandardMaterial | undefined;
/** Üç kilim yan yana; baklava, koçboynuzu ve göz motifleri */
export function kilimMat(): THREE.MeshStandardMaterial {
  if (kilimM) return kilimM;
  const cv = document.createElement('canvas');
  [cv.width, cv.height] = [768, 384];
  const c = cv.getContext('2d')!;
  [['#8a2a22', '#22304e', '#d9c49a', '#b9742e'], ['#23344f', '#8f2f26', '#dcc9a2', '#5f7a4a'], ['#6b2230', '#c08a3a', '#e2d3b2', '#2c4a4a']].forEach(([a, b, d, e], k) => {
    const X = k * 256;
    c.fillStyle = a;
    c.fillRect(X, 0, 256, 384);
    [d, b, e].forEach((r, i) => {
      c.fillStyle = r;
      for (const y of [i * 14, 384 - (i + 1) * 14]) c.fillRect(X, y, 256, 12);
      for (const x of [i * 12, 256 - (i + 1) * 12]) c.fillRect(X + x, 44, 9, 296);
    });
    const baklava = (x: number, y: number, r: number, h: string) => {
      c.fillStyle = h;
      for (let q = -r; q <= r; q += 6) c.fillRect(X + x - (r - Math.abs(q)), y + q, (r - Math.abs(q)) * 2 + 6, 6);
    };
    for (let y = 96; y <= 290; y += 96) for (const [r, h] of [[54, d], [42, b], [28, e], [14, d]] as const) baklava(125, y, r, h);
    for (let y = 60; y < 340; y += 48) for (const x of [58, 194]) { baklava(x, y, 14, e); baklava(x, y, 6, d); }
    for (let y = 0; y < 384; y += 3) {
      c.fillStyle = 'rgba(20,10,5,.14)';
      c.fillRect(X, y, 256, 1);
    }
  });
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return (kilimM = new THREE.MeshStandardMaterial({ map: t, color: 0xcfc6bb, roughness: 0.95, side: THREE.DoubleSide, envMapIntensity: 0.4 }));
}
/** Uçan kilim: saçaklı, rüzgârda dalgalanır; dalga(t) her karede çağrılır */
export function ucanKilim(): { kok: THREE.Mesh; dalga: (t: number, guc?: number) => void } {
  const [W, L] = [1.5, 2.2];
  const g = new THREE.PlaneGeometry(W, L, 8, 16).rotateX(-Math.PI / 2);
  const uv = g.getAttribute('uv');
  for (let k = 0; k < uv.count; k++) uv.setX(k, uv.getX(k) / 3);
  const sac: G[] = [];
  for (const y of [-1, 1]) for (let i = 0; i < 26; i++) sac.push(new THREE.PlaneGeometry(0.018, 0.13).rotateX(-Math.PI / 2).translate((i / 25 - 0.5) * (W - 0.04), 0, y * (L / 2 + 0.06)));
  const s = mergeGeometries(sac)!;
  const kok = new THREE.Mesh(g, kilimMat());
  const sacak = new THREE.Mesh(s, new THREE.MeshLambertMaterial({ color: 0xd9ccb0, side: THREE.DoubleSide }));
  kok.add(sacak);
  kok.castShadow = true;
  const dalga = (t: number, guc = 1): void => {
    for (const q of [g, s]) {
      const p = q.getAttribute('position');
      for (let k = 0; k < p.count; k++) {
        const [x, z] = [p.getX(k), p.getZ(k)];
        // Ortası oturanın ağırlığıyla düz kalır, uçları ve kenarları kıvrılır
        const uc = Math.min(1, Math.max(0, Math.abs(z) - 0.35) / 0.75);
        const yan = Math.max(0, Math.abs(x) - 0.4) / 0.35;
        p.setY(k, guc * (uc * uc * (0.1 * Math.sin(t * 8 + z * 3.2) + (z < 0 ? 0.16 : 0.02)) + yan * yan * 0.045 * Math.sin(t * 9 + z * 4 + Math.sign(x))));
      }
      p.needsUpdate = true;
    }
    g.computeVertexNormals();
  };
  dalga(0);
  return { kok, dalga };
}
const kilim = (i: number, w: number, h: number): G => {
  const g = new THREE.PlaneGeometry(w, h, 6, 8);
  const [a, p] = [g.getAttribute('uv'), g.getAttribute('position')];
  for (let k = 0; k < a.count; k++) {
    a.setX(k, (a.getX(k) + i) / 3);
    p.setZ(k, Math.sin(p.getX(k) * 5 + i) * 0.03);
  }
  g.computeVertexNormals();
  return g;
};

// ------------------------------------------------------------------ Engeller
const misirKoca = (x: number, y: number, z: number, a: number, h = 0xdfae3a): G => boya(new THREE.CapsuleGeometry(0.04, 0.15, 3, 8).rotateZ(Math.PI / 2 - 0.1).rotateY(a).translate(x, y, z), h, (p, q, r) => 0.75 + 0.35 * Math.sin((p + q + r) * 130));

const YAP: Partial<Record<Kind, () => G>> = {
  flama: () => {
    const l: G[] = [kapiGeo().clone()];
    const R = [0xc23a2e, 0xe0ac34, 0x2f7a5a, 0xf0ebdc, 0x2f6aa8];
    for (const [y0, n] of [[2.68, 7], [2.38, 7], [2.08, 7], [1.78, 7]] as const) {
      const Y = (u: number) => y0 - 0.12 * (1 - (2 * u - 1) ** 2);
      l.push(T([0, 0.25, 0.5, 0.75, 1].map((u) => [-1 + u * 2, Y(u), 0]), 0.008, 0xd8d2c4, 10));
      for (let i = 0; i < n; i++) {
        const u = (i + 0.5) / n;
        const s = new THREE.BufferGeometry();
        const [x, y] = [-1 + u * 2, Y(u)];
        s.setAttribute('position', new THREE.BufferAttribute(new Float32Array([x - 0.14, y, 0, x + 0.02, y - 0.34, 0.03, x + 0.14, y, 0]), 3));
        s.setAttribute('normal', new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1]), 3));
        s.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(6), 2));
        l.push(boya(s, R[(i + Math.round(y0 * 7)) % 5]));
      }
    }
    return kat(l);
  },
  misirci: () => {
    const l = [K(1.5, 0.5, 0.95, 0, 0.72, 0, 0xa62f26), K(1.56, 0.05, 1.0, 0, 0.98, 0, 0xb9bfc0), ...[-1, 1].map((s) => K(1.52, 0.09, 0.02, 0, 0.72 + s * 0.15, 0.485, 0xe4d9bf))];
    for (const x of [-0.78, 0.78]) l.push(...teker(x, 0.12, 0.34));
    // Kazan, haşlanan ve közlenen mısırlar
    l.push(C(0.3, 0.27, 0.24, -0.38, 1.12, 0.05, 0x9ba3a6, 18), C(0.28, 0.28, 0.02, -0.38, 1.22, 0.05, 0xc9b77a, 18), K(0.62, 0.1, 0.6, 0.38, 1.05, 0.05, 0x26282a), K(0.54, 0.02, 0.52, 0.38, 1.105, 0.05, 0xb8421c));
    for (let i = 0; i < 5; i++) l.push(misirKoca(-0.38 + Math.cos(i * 1.3) * 0.13, 1.27 + (i % 2) * 0.03, 0.05 + Math.sin(i * 1.3) * 0.13, i));
    for (let i = 0; i < 6; i++) l.push(misirKoca(0.38, 1.15, -0.16 + i * 0.085, 0, i % 2 ? 0xc98f2c : 0xe0b03a));
    for (let i = 0; i < 9; i++) l.push(misirKoca(-0.6 + i * 0.15, 0.5 + (i % 2) * 0.05, 0.5, 1.4, 0x9aae58));
    for (const x of [-0.72, 0.72]) for (const z of [-0.45, 0.45]) l.push(C(0.02, 0.02, 1.0, x, 1.48, z, 0xd8d3c6, 6));
    return kat([...l, ...tente(1.66, 1.2, 2.0, 0xa62f26, 0xe6dfcf)]);
  },
  boru: () => kat([kapiGeo().clone(), boruKapi().clone()]),
  mangal: () => {
    const l = [boya(new THREE.CylinderGeometry(0.34, 0.27, 1.25, 12, 1, false, -Math.PI / 2, Math.PI).rotateZ(Math.PI / 2).rotateX(Math.PI).scale(1, 0.75, 1).translate(0, 0.62, 0), 0x2b2c2d), K(1.24, 0.03, 0.6, 0, 0.62, 0, 0x5a2412)];
    for (const x of [-0.5, 0.5]) for (const z of [-0.2, 0.2]) l.push(boya(new THREE.CylinderGeometry(0.018, 0.018, 0.6, 5).rotateX(z).translate(x, 0.28, z * 1.25), 0x3a3c3e));
    for (let i = 0; i < 26; i++) l.push(boya(new THREE.IcosahedronGeometry(0.05, 0).translate(-0.55 + (i % 9) * 0.137, 0.645, -0.18 + Math.floor(i / 9) * 0.17), i % 3 ? 0xc4491c : 0x3a2a24));
    // Şişler: domates, biber, et
    for (let i = 0; i < 6; i++) {
      const x = -0.5 + i * 0.2;
      l.push(K(0.02, 0.008, 0.86, x, 0.73, 0.05, 0xb9bfc2));
      for (let k = 0; k < 6; k++) l.push(S(0.042, x, 0.735, -0.22 + k * 0.085, i % 3 === 2 ? (k % 2 ? 0xb8341f : 0x4f7a34) : [0x7a3a22, 0x8a4529][k % 2], 1, 0.8, 0.95));
    }
    return kat(l);
  },
  balikci: () => {
    const l = [K(1.7, 0.08, 0.95, 0, 0.86, 0, 0xb9c2c4), K(1.7, 0.42, 0.04, 0, 0.62, 0.46, 0xb5301f), K(1.6, 0.06, 0.85, 0, 0.93, 0, 0xdbe7ea)];
    for (const x of [-0.78, 0.78]) for (const z of [-0.4, 0.4]) l.push(K(0.06, 0.86, 0.06, x, 0.43, z, 0x6d7478));
    for (let i = 0; i < 9; i++) for (const z of [-0.2, 0.18]) l.push(balikGeo(true).scale(0.85, 0.85, 0.85).rotateX(Math.PI / 2 - 0.35).rotateY(Math.PI / 2 + 0.12).translate(-0.68 + i * 0.17, 1.0, z));
    for (const x of [-0.5, 0, 0.5]) l.push(S(0.05, x, 0.99, 0.4, 0xd9b83a), S(0.07, x + 0.2, 0.98, 0.4, 0x4d7a35, 1.6, 0.6, 1));
    l.push(C(0.025, 0.025, 1.5, 0, 1.6, -0.3, 0xd8d3c6, 7), ...semsiye(2.2, 1.25, 0xb5301f, 0xe6e2d6).map((g) => g.translate(0, 0, -0.3)));
    return kat(l);
  },
  comlek: () => {
    const p: [number, number][] = [[0, 0], [0.13, 0], [0.24, 0.12], [0.27, 0.26], [0.22, 0.4], [0.12, 0.48], [0.1, 0.54], [0.14, 0.6], [0.12, 0.61], [0.08, 0.55], [0, 0.5]];
    const yer: [number, number, number, number][] = [[-0.68, 0, 0.85, 0xb0683c], [-0.2, -0.08, 1.12, 0xa35c34], [0.32, 0.02, 0.95, 0xbd7a4a], [0.74, -0.04, 0.78, 0x9c5530], [0.06, 0.3, 0.55, 0xc48a58], [-0.46, 0.28, 0.5, 0xa86438]];
    return kat(yer.flatMap(([x, z, o, h]) => [L(p, h, 16, (_, y) => (Math.abs(y - 0.33) < 0.02 || Math.abs(y - 0.25) < 0.015 ? 0.55 : 0.8 + y * 0.45)).scale(o, o, o).translate(x, 0, z), ...[-1, 1].map((s) => T([[s * 0.11, 0.55, 0], [s * 0.24, 0.52, 0], [s * 0.23, 0.36, 0]], 0.022, h).scale(o, o, o).translate(x, 0, z))]));
  },
  // ---- Site
  calicit: () => kat([K(1.9, 0.24, 0.6, 0, 0.12, 0, 0xa9a08e), cali(1.84, 0.5, 0.54, 3, 0.24)]),
  gulkemer: () => {
    // Üstünden gül sarkan kemer
    const l: G[] = [kapiGeo().clone()];
    for (let i = 0; i < 9; i++) l.push(K(0.035, 1.25, 0.03, -0.92 + i * 0.23, 2.02, -0.05, 0x8a4a24));
    for (let i = 0; i < 10; i++) l.push(...gulluk(0.3, 9, 20 + i, i % 3 ? [0xb3222c, 0xc8404c] : [0xd98a9a, 0xf0d0d0]).map((g) => g.scale(1, 1, 0.7).translate(-0.82 + (i % 5) * 0.41, i < 5 ? 1.5 : 2.0, 0.02)));
    return kat(l);
  },
  caymasa: () => {
    // Çay bahçesinden taşan masa: tavşan kanı çaylar, demlik, üç sandalye
    const l = [C(0.42, 0.42, 0.04, 0, 0.74, 0, 0x8a5c36, 22), C(0.035, 0.035, 0.72, 0, 0.37, 0, 0x4a4f52, 8), C(0.22, 0.26, 0.04, 0, 0.02, 0, 0x4a4f52, 14), C(0.022, 0.022, 1.5, 0, 1.45, 0, 0xc9c4b6, 7), ...semsiye(2.2, 1.12, 0xb5301f, 0xe2dccd)];
    for (let i = 0; i < 4; i++) {
      const [a, r] = [i * 1.57 + 0.5, 0.27];
      const [x, z] = [Math.cos(a) * r, Math.sin(a) * r];
      l.push(C(0.05, 0.045, 0.012, x, 0.77, z, 0xf0ede4, 12), C(0.027, 0.022, 0.075, x, 0.815, z, 0x9c2f14, 10), C(0.029, 0.029, 0.012, x, 0.858, z, 0xe8d9c4, 10));
    }
    l.push(S(0.09, 0.02, 0.85, 0.02, 0xb9bfc2, 1, 0.85, 1), C(0.03, 0.05, 0.05, 0.02, 0.94, 0.02, 0xb9bfc2, 10));
    for (const [x, z, a] of [[-0.68, 0.1, -1.57], [0.68, 0.1, 1.57], [0, -0.62, 3.14]]) l.push(...[K(0.4, 0.04, 0.4, 0, 0.44, 0, 0xb5301f), K(0.4, 0.42, 0.04, 0, 0.7, 0.2, 0xb5301f), ...[-0.17, 0.17].flatMap((u) => [-0.17, 0.17].map((v) => K(0.04, 0.44, 0.04, u, 0.22, v, 0xd4ccba)))].map((g) => g.rotateY(a).translate(x, 0, z)));
    return kat(l);
  },
  // ---- Stadyumun önü
  kofteci: () => {
    const l = [K(1.6, 0.62, 0.9, 0, 0.66, 0, 0xc9ccca), K(1.66, 0.05, 1.0, 0, 0.99, 0, 0xaab0b2), K(0.7, 0.05, 0.6, -0.36, 1.03, 0.05, 0x26282a), K(1.6, 0.05, 0.02, 0, 0.4, 0.46, 0xa51f28)];
    for (const x of [-0.82, 0.82]) l.push(...teker(x, 0.1, 0.3));
    // Izgarada köfteler, yanda ekmek, domates, biber, turşu kavanozu
    for (let i = 0; i < 12; i++) l.push(S(0.055, -0.6 + (i % 4) * 0.16, 1.07, -0.12 + Math.floor(i / 4) * 0.16, 0x5f3420, 1.35, 0.55, 1));
    for (let i = 0; i < 6; i++) l.push(boya(new THREE.CapsuleGeometry(0.07, 0.17, 4, 9).rotateX(Math.PI / 2).scale(1, 0.75, 1).translate(0.2 + (i % 3) * 0.17, 1.07 + Math.floor(i / 3) * 0.09, -0.12), 0xc98d4c, (_, y) => 0.75 + (y - 1) * 2.4));
    for (let i = 0; i < 5; i++) l.push(S(0.055, 0.16 + i * 0.12, 1.06, 0.26, 0xb52a1c, 1, 0.9, 1));
    for (let i = 0; i < 4; i++) l.push(boya(new THREE.ConeGeometry(0.025, 0.2, 7).rotateZ(1.4).translate(0.24 + i * 0.13, 1.04, 0.4), 0x4f7a34));
    l.push(C(0.09, 0.09, 0.22, 0.7, 1.13, -0.3, 0x9fae62, 12), C(0.092, 0.092, 0.04, 0.7, 1.25, -0.3, 0xa51f28, 12));
    for (const x of [-0.76, 0.76]) for (const z of [-0.42, 0.42]) l.push(C(0.02, 0.02, 1.05, x, 1.5, z, 0xd8d3c6, 6));
    return kat([...l, ...tente(1.76, 1.2, 2.02, 0xa51f28, 0xece7dc)]);
  },
  // ---- Antrenman
  engelcik: () => {
    // Üç küçük engel yan yana, boyları eşit
    const l: G[] = [];
    [0xe07a1c, 0xe8d23a, 0xe07a1c].forEach((h, i) => {
      const x = -0.62 + i * 0.62;
      l.push(T([[x - 0.27, 0.02, 0.2], [x - 0.27, 0.04, 0], [x - 0.27, 0.66, 0], [x, 0.7, 0], [x + 0.27, 0.66, 0], [x + 0.27, 0.04, 0], [x + 0.27, 0.02, 0.2]], 0.026, h, 28));
      l.push(boya(new THREE.CylinderGeometry(0.022, 0.022, 0.52, 7).rotateZ(Math.PI / 2).translate(x, 0.42, 0), h), K(0.3, 0.1, 0.02, x, 0.55, 0, 0xf0f0ec));
    });
    return kat(l);
  },
  filet: () => kat([kapiGeo().clone(), K(2.0, 0.06, 0.03, 0, 2.62, 0, 0xf0f0ec), K(2.0, 0.06, 0.03, 0, 1.45, 0, 0xf0f0ec)]),
  baraj: () => kat([-0.66, -0.22, 0.22, 0.66].flatMap((x, i) => mankenGeo(i % 2 ? 0xb3222c : 0xd8b52a).map((g) => (g.index ? g.toNonIndexed() : g).translate(x, 0, i % 2 ? 0.05 : 0)))),
  topkafes: () => {
    // Tekerlekli top arabası: tel kafes, içi top dolu; önünde çanaklar
    const l = [K(1.5, 0.06, 0.95, 0, 0.3, 0, 0x3b3f42), ...[-0.73, 0.73].flatMap((x) => [-0.45, 0.45].flatMap((z) => [C(0.025, 0.025, 1.15, x, 0.88, z, 0xc3c8c8, 7), boya(new THREE.CylinderGeometry(0.11, 0.11, 0.06, 12).rotateZ(Math.PI / 2).translate(x, 0.12, z), 0x1f2123), K(0.04, 0.2, 0.05, x, 0.22, z, 0x55595c)]))];
    for (const y of [0.42, 1.45]) l.push(...[-0.45, 0.45].map((z) => K(1.5, 0.035, 0.035, 0, y, z, 0xc3c8c8)), ...[-0.73, 0.73].map((x) => K(0.035, 0.035, 0.93, x, y, 0, 0xc3c8c8)));
    const t = saglikTopu(0.16, 2);
    for (let j = 0; j < 4; j++) for (let i = 0; i < 12; i++) {
      // Ortada kalan toplar görünmez; en üst sıra seyrektir
      if (j === 3 ? i % 5 === 1 : i < 4 || (i < 8 && i % 4 % 3)) continue;
      l.push(t.clone().rotateX(i * 1.7 + j).rotateY(i + j * 2).translate(-0.54 + (i % 4) * 0.36 + (j % 2) * 0.05 - 0.02, 0.49 + j * 0.27, -0.28 + Math.floor(i / 4) * 0.28));
    }
    for (let i = 0; i < 5; i++) l.push(canakGeo(0xd9742a).scale(1.4, 1.4, 1.4).translate(0.45, i * 0.035, 0.62));
    return kat(l);
  },
  kilim: () => kapiGeo().clone(),
  hediyelik: () => {
    const l = [K(1.7, 0.06, 0.85, 0, 0.82, 0, 0x8a623c), K(1.7, 0.03, 0.02, 0, 0.8, 0.44, 0xd9c49a)];
    for (const x of [-0.78, 0.78]) for (const z of [-0.36, 0.36]) l.push(K(0.06, z < 0 ? 2.1 : 0.8, 0.06, x, z < 0 ? 1.05 : 0.4, z, 0x6b4a2e));
    // Çini tabaklar, bakır ibrikler, bez bebekler, küçük minare ve türbe maketleri
    for (let i = 0; i < 4; i++) l.push(...[[0.14, 0xe6e0d0], [0.115, 0x2c5a8c], [0.07, 0xd8c08a], [0.035, 0x2a8a90]].map(([r, h], k) => boya(new THREE.CircleGeometry(r, 18).rotateX(-0.35).translate(-0.6 + i * 0.32, 1.0, 0.18 + k * 0.003), h)));
    for (let i = 0; i < 3; i++) l.push(L([[0, 0], [0.08, 0], [0.1, 0.1], [0.04, 0.2], [0.05, 0.27], [0, 0.28]], 0xb0683a, 12).translate(0.62, 0.85, 0.24 - i * 0.24), T([[0.7, 0.95, 0.24 - i * 0.24], [0.77, 1.03, 0.24 - i * 0.24], [0.8, 1.1, 0.24 - i * 0.24]], 0.012, 0xb0683a));
    for (let i = 0; i < 4; i++) l.push(boya(new THREE.ConeGeometry(0.07, 0.2, 9).translate(-0.6 + i * 0.22, 0.95, -0.14), [0x8a2a22, 0x23344f, 0x5f7a4a, 0xc08a3a][i]), S(0.045, -0.6 + i * 0.22, 1.08, -0.14, 0xe0c3a0), S(0.05, -0.6 + i * 0.22, 1.1, -0.15, 0x8a2a22, 1, 0.8, 1));
    l.push(C(0.05, 0.06, 0.34, 0.32, 1.02, -0.12, 0xb8986c), S(0.05, 0.32, 1.2, -0.12, 0xa88760));
    return kat([...l, ...tente(1.8, 1.1, 2.2, 0x7d3a2c, 0xd9c8a4, -0.05)]);
  },
};
const depo = new Map<string, G>();
const geo = (ad: string, f: () => G): G => depo.get(ad) ?? (depo.set(ad, f()), depo.get(ad)!);
const ag = (g: G, m: THREE.Material = renkli): THREE.Mesh => {
  const q = new THREE.Mesh(g, m);
  q.castShadow = true;
  return q;
};
/** File yüzü: gözleri 12 cm */
const tel = (w: number, h: number, x: number, y: number, z: number): G => {
  const g = new THREE.PlaneGeometry(w, h).translate(x, y, z);
  const u = g.getAttribute('uv');
  for (let i = 0; i < u.count; i++) u.setXY(i, (u.getX(i) * w) / 0.12, (u.getY(i) * h) / 0.12);
  return g;
};
/** Engel olan toplar: turuncu, siyah kuşaklı sağlık topu. Toplanan futbol topuna benzemez */
const saglikTopu = (r: number, n: number): G => boya(new THREE.IcosahedronGeometry(r, n), 0xe07a1c, (_, y) => (Math.abs(y) < r * 0.2 ? 0.05 : 1));

const isikli = new THREE.MeshBasicMaterial({ vertexColors: true });
/** Gelin arabasının süsü ve arkasındaki yazı; arabanın kendisi bulvar.glb'dendir */
export const gelinSusu = (): THREE.Object3D =>
  new THREE.Group().add(ag(geo('gelin', gelinSus)), new THREE.Mesh(geo('gelin_yazi', () => levhaYuz('gelin')), levhaMat()));
/** Duran eşyalar */
export function esyaGezi(k: Kind, mavi = false, id = 0): THREE.Object3D | null {
  if (k === 'tabla') {
    const t = id % TABLA_TUR;
    return new THREE.Group().add(ag(geo(`tabla${t}`, () => tablaGeo(t))));
  }
  const f = YAP[k] ?? YERLI[k];
  if (!f) return null;
  const g = new THREE.Group();
  g.add(ag(geo(k, f)));
  const isik = YERLI_ISIK[k];
  if (isik) g.add(new THREE.Mesh(geo(`${k}_isik`, isik), isikli));
  if (LEVHA[k]) g.add(new THREE.Mesh(geo(`${k}_yazi`, () => levhaYuz(k)), levhaMat()));
  if (k === 'dokuma') {
    const q = ag(geo('dokumaK', () => kilim(0, 1.5, 1.0)), kilimMat());
    q.position.set(0, 1.0, 0.03);
    g.add(q);
  }
  if (k === 'kilim') for (let i = 0; i < 3; i++) {
    const q = ag(geo(`kilim${i}`, () => kilim(i, 0.66, 1.2)), kilimMat());
    q.position.set(-0.66 + i * 0.66, 2.04, 0.035);
    g.add(q);
  }
  if (k === 'filet' || k === 'topkafes' || k === 'agkapi') {
    const f = new THREE.Mesh(geo(`${k}_file`, () => (k !== 'topkafes' ? tel(2.0, 1.2, 0, 2.04, 0) : mergeGeometries([tel(1.46, 1.03, 0, 0.93, 0.45), tel(0.9, 1.03, 0, 0.93, 0.73).rotateY(Math.PI / 2), tel(0.9, 1.03, 0, 0.93, -0.73).rotateY(Math.PI / 2)])!)), fileMat());
    f.renderOrder = 2;
    g.add(f);
  }
  if (k === 'hediyelik') for (let i = 0; i < 3; i++) {
    const q = ag(geo(`kilimA${i}`, () => kilim(i, 0.52, 0.8)), kilimMat());
    q.position.set(-0.55 + i * 0.55, 1.68, -0.34);
    g.add(q);
    if (i === 1) {
      const y = ag(geo('kilimB', () => kilim(1, 1.5, 0.62)), kilimMat());
      y.position.set(0, 0.5, 0.44);
      g.add(y);
    }
  }
  // Üstünden atlananlar aynı kırmızı-beyaz levhayı taşır
  const buyut: Partial<Record<Kind, [number, number, number]>> = { calicit: [1, 1.05, 1], mangal: [1.42, 1.1, 1], comlek: [1.12, 1.24, 1.12], engelcik: [1.05, 1.18, 1], teneke: [1, 1.12, 1], legen: [1, 1.15, 1], karpuz: [1, 1, 1], sebzekasa: [1, 1.12, 1], boyaci: [1, 1.1, 1], gazoz: [1, 1.05, 1], minikale: [1.02, 1.05, 1], odun: [1.02, 1.05, 1], cicek: [1, 1.05, 1], isikpano: [1, 1.1, 1], bank: [1, 1, 1], boruhat: [1, 1, 1], turnike: [1, 1.05, 1], tahterevalli: [1, 1.05, 1], tasduvar: [1.02, 1.12, 1], sandal: [1, 1.12, 1], tasblok: [1, 1.1, 1], tulum: [1, 1.06, 1], satranc: [1, 1.04, 1], kumhavuz: [1, 1.05, 1], kelek: [1, 1.05, 1] };
  if (buyut[k]) {
    g.children[0].scale.set(...buyut[k]!);
    g.add(ag(mavi ? maviLevha() : atlaLevha()));
  }
  if (k === 'topkafes') g.scale.setScalar(1.3);
  if (k === 'baraj') g.scale.set(1.04, 1.14, 1.1);
  return g;
}
