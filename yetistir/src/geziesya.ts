/** Şehir dışındaki yerlerin toplananları ve engelleri: mısır, gelincik, alabalık, incir; mangal, eşek, kayık, kilim, güllü kemer... Hepsi oyun açılırken üretilir. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { renkli } from './esya.ts';
import { kazGeo, tas } from './gezi.ts';
import { YARASA, canakGeo, fileMat, mankenGeo } from './stat.ts';
import { cali, gulluk } from './site.ts';
import type { Kind } from './sim.ts';

type G = THREE.BufferGeometry;
type F = (x: number, y: number, z: number) => number;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

function boya(g: G, h: number, f?: F): G {
  const c = new THREE.Color(h);
  const q = g.index ? g.toNonIndexed() : g;
  const p = q.getAttribute('position');
  const a = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const k = f ? f(p.getX(i), p.getY(i), p.getZ(i)) : 1;
    a[i * 3] = c.r * k;
    a[i * 3 + 1] = c.g * k;
    a[i * 3 + 2] = c.b * k;
  }
  q.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return q;
}
const kat = (l: G[]): G => mergeGeometries(l)!;
const K = (w: number, h: number, d: number, x: number, y: number, z: number, r: number, don = 0): G => boya(new THREE.BoxGeometry(w, h, d).rotateZ(don).translate(x, y, z), r);
const S = (r: number, x: number, y: number, z: number, h: number, sx = 1, sy = 1, sz = 1, f?: F): G => boya(new THREE.SphereGeometry(r, 12, 9).scale(sx, sy, sz).translate(x, y, z), h, f);
const C = (r1: number, r0: number, b: number, x: number, y: number, z: number, h: number, n = 10): G => boya(new THREE.CylinderGeometry(r1, r0, b, n).translate(x, y, z), h);
const T = (p: [number, number, number][], r: number, h: number, n = 8, f?: F): G => boya(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map(([x, y, z]) => V(x, y, z))), n, r, 6), h, f);
const L = (p: [number, number][], h: number, n = 14, f?: F): G => boya(new THREE.LatheGeometry(p.map(([r, y]) => new THREE.Vector2(r, y)), n), h, f);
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
/** Düz şekil: köşeler (x, y), olc ile büyür */
const sekil = (n: [number, number][], x: number, y: number, olc: number, h: number, don = 0): G => {
  const s = new THREE.ShapeGeometry(new THREE.Shape(n.map(([a, b]) => new THREE.Vector2(a * olc, b * olc)))).rotateZ(don).translate(x, y, 0);
  return boya(s, h);
};
// Tırnaklı 7 ve 2; boyları 1
const YEDI: [number, number][] = [[0, 1], [0.74, 1], [0.74, 0.83], [0.44, 0.15], [0.6, 0.15], [0.6, 0], [0.08, 0], [0.08, 0.15], [0.23, 0.15], [0.5, 0.79], [0.17, 0.79], [0.17, 0.62], [0, 0.62]];
const IKI: [number, number][] = [[0, 0.6], [0, 0.76], [0.08, 0.91], [0.22, 1], [0.48, 1], [0.63, 0.91], [0.7, 0.76], [0.7, 0.62], [0.63, 0.49], [0.3, 0.19], [0.53, 0.19], [0.53, 0.3], [0.72, 0.3], [0.72, 0], [0, 0], [0, 0.17], [0.42, 0.55], [0.49, 0.65], [0.49, 0.74], [0.43, 0.81], [0.28, 0.81], [0.21, 0.74], [0.21, 0.6]];
/**
 * Taraftar atkısı: iki elle gerilmiş durur, uçları aşağı sarkar. Kırmızı gövdede beyaz 72; uçlarda beyaz yuvarlak içinde yarasa,
 * altında siyah çubuklar ve beyaz püskül. Kulüp adı ve arması yoktur. az: uzaktan görülen, yalnız önü olan kopya
 */
export const atkiGeo = (az = false): G => {
  const [KI, BE, SI] = [0xc01f28, 0xf4f1ea, 0x17171a];
  /** a: düz ortanın yarısı, H: en, DON: ucun dönüşü, UC: sarkan ucun boyu, K: köşenin yol payı */
  const [a, H, DON, UC, K] = [0.27, 0.2, 1.42, 0.36, 0.2];
  /** Atkı boyunca s (ortadan uca), enine v (iç kenardan dışa), yüzeyden öne o; y: -1 sol, 1 sağ */
  const P = (s: number, v: number, o: number, y: number): [number, number, number] => {
    if (s <= a) return [y * s, v, o - 0.012 * Math.cos(s * 9)];
    const d = Math.min(1, (s - a) / K) * DON;
    const t = Math.max(0, s - a - K);
    return [y * (a + v * Math.sin(d) + t * Math.cos(DON)), v * Math.cos(d) - t * Math.sin(DON), o + 0.02 * Math.sin(d * 2) + 0.028 * Math.sin(t * 9 + v * 6 + (y > 0 ? 1 : 0))];
  };
  const l: G[] = [];
  const serit = (s0: number, s1: number, v0: number, v1: number, o: number, h: number, n: number, f?: F) => {
    for (const y of [-1, 1]) {
      const g = new THREE.PlaneGeometry(1, 1, n, 1);
      const p = g.getAttribute('position');
      for (let i = 0; i < p.count; i++) p.setXYZ(i, ...P(s0 + (p.getX(i) + 0.5) * (s1 - s0), v0 + (p.getY(i) + 0.5) * (v1 - v0), o, y));
      g.computeVertexNormals();
      l.push(boya(g, h, f));
    }
  };
  const U = a + K;
  serit(0, a, 0, H, 0, KI, az ? 1 : 3);
  serit(a, U, 0, H, 0, KI, az ? 3 : 6, (x, y) => 0.8 + 0.2 * Math.min(1, Math.hypot(Math.abs(x) - a, y) / H));
  serit(U, U + UC, 0, H, 0, KI, az ? 2 : 5);
  // Püskül
  const pus = az ? 4 : 8;
  for (let i = 0; i < pus; i++) serit(U + UC, U + UC + 0.075 + (i % 3) * 0.008, (i + 0.12) * (H / pus), (i + 0.8) * (H / pus), 0, BE, 1);
  for (const o of az ? [0.016] : [-0.007, 0.007]) {
    const yuz = o > 0 ? 0 : Math.PI;
    for (const v of [0, 2, 4]) serit(U + 0.2, U + UC, (v * H) / 5, ((v + 1) * H) / 5, o, SI, az ? 1 : 3);
    if (!az) for (const v of [0.012, H - 0.02]) serit(0, U, v, v + 0.008, o, BE, 8);
    // Yazı ve yuvarlaklar iki yüzde de düz okunur
    const ust = (g: G, x: number, y: number, z: number) => l.push(g.rotateY(yuz).translate(x, y, z + o * 1.6));
    const b = 0.142;
    ust(kat([sekil(YEDI, -0.135, -b / 2, b, BE), sekil(IKI, 0.02, -b / 2, b, BE)].map((g) => g.scale(1.25, 1, 1))), 0, H / 2, 0.006);
    for (const y of [-1, 1]) {
      const [x, q, z] = P(U + 0.085, H / 2, 0, y);
      const yari = o > 0 ? 1 : -1;
      ust(kat([boya(new THREE.CircleGeometry(0.084, az ? 10 : 20), BE), ...(az ? [] : [boya(new THREE.RingGeometry(0.064, 0.07, 20).translate(0, 0, 0.003), KI)]), sekil(YARASA, 0, 0, 0.055, SI, y * yari * 0.12).translate(0, 0, 0.004)]), x, q, z + o);
    }
  }
  return kat(l);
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
const teker = (x: number, z: number, r: number): G[] => [boya(new THREE.TorusGeometry(r, 0.03, 6, 18).rotateY(Math.PI / 2).translate(x, r, z), 0x2a2623), ...[0, 1, 2, 3].map((i) => boya(new THREE.BoxGeometry(0.02, r * 2, 0.025).rotateX((i * Math.PI) / 4).translate(x, r, z), 0x7a4a2a)), C(0.04, 0.04, 0.08, x, r, z, 0x3a3230)];
/** Dilimli tente: x yönünde renkleri değişir */
const tente = (w: number, d: number, y: number, a: number, b: number, z = 0): G[] => {
  const n = 7;
  return Array.from({ length: n }, (_, i) => {
    const s = new THREE.Shape([[-d / 2, -0.14], [-d / 2, 0], [0, 0.26], [d / 2, 0], [d / 2, -0.14], [d / 2 - 0.02, -0.14], [d / 2 - 0.02, -0.02], [0, 0.23], [-d / 2 + 0.02, -0.02], [-d / 2 + 0.02, -0.14]].map(([p, q]) => new THREE.Vector2(p, q)));
    return boya(new THREE.ExtrudeGeometry(s, { depth: w / n, bevelEnabled: false }).rotateY(Math.PI / 2).translate(-w / 2 + (i * w) / n, y, z), i % 2 ? b : a);
  });
};
const misirKoca = (x: number, y: number, z: number, a: number, h = 0xdfae3a): G => boya(new THREE.CapsuleGeometry(0.04, 0.15, 3, 8).rotateZ(Math.PI / 2 - 0.1).rotateY(a).translate(x, y, z), h, (p, q, r) => 0.75 + 0.35 * Math.sin((p + q + r) * 130));
const semsiye = (y: number, r: number, a: number, b: number): G[] => Array.from({ length: 8 }, (_, i) => boya(new THREE.ConeGeometry(r, 0.42, 3, 1, true, (i * Math.PI) / 4, Math.PI / 4).translate(0, y, 0), i % 2 ? a : b));
const direk = (x: number, y: number, h = 0x6b4a2e) => C(0.035, 0.045, y, x, y / 2, 0, h, 7);

const YAP: Partial<Record<Kind, () => G>> = {
  bank: () => kat([...[-0.7, 0.7].map((x) => K(0.16, 0.42, 0.42, x, 0.21, 0, 0xa8a296)), ...[-0.16, 0, 0.16].map((z) => K(1.7, 0.05, 0.13, 0, 0.45, z, 0x9a6638)), ...[0.6, 0.75].map((y) => K(1.7, 0.1, 0.04, 0, y, -0.24, 0x9a6638)), ...[-0.7, 0.7].map((x) => K(0.05, 0.42, 0.05, x, 0.6, -0.27, 0x4a4f52))]),
  piknik: () => {
    const l: G[] = [];
    for (let i = 0; i < 10; i++) for (let j = 0; j < 7; j++) l.push(K(0.19, 0.015, 0.19, -0.855 + i * 0.19, 0.01 + ((i + j) % 2) * 0.001, -0.57 + j * 0.19, (i + j) % 2 ? 0xe4ddce : i % 2 === j % 2 ? 0xa8322a : 0xc4685c));
    // Sepet, demlik, karpuz, tabaklar, termos
    l.push(boya(new THREE.CylinderGeometry(0.26, 0.21, 0.26, 14).scale(1.2, 1, 0.8).translate(-0.5, 0.15, -0.15), 0xa97a42, (x, y) => 0.75 + 0.35 * (Math.sin(y * 90) * Math.sin(x * 50) > 0 ? 1 : 0)), T([[-0.78, 0.26, -0.15], [-0.5, 0.52, -0.15], [-0.22, 0.26, -0.15]], 0.02, 0x8a5f30, 12), K(0.34, 0.05, 0.24, -0.46, 0.29, -0.12, 0xe6dfd0));
    l.push(S(0.2, 0.52, 0.2, -0.24, 0x3b6636, 1.2, 1, 1, (x, _, z) => 0.7 + 0.6 * (Math.sin(Math.atan2(z + 0.24, x - 0.52) * 9) > 0 ? 1 : 0)));
    l.push(C(0.08, 0.1, 0.16, 0.05, 0.1, -0.1, 0x8f989c, 12), C(0.055, 0.075, 0.13, 0.05, 0.245, -0.1, 0xa8b0b4, 12), S(0.02, 0.05, 0.33, -0.1, 0x222222), T([[0.12, 0.24, -0.1], [0.19, 0.28, -0.1], [0.22, 0.33, -0.1]], 0.012, 0xa8b0b4));
    for (const [x, z] of [[-0.1, 0.3], [0.35, 0.28], [0.72, 0.2], [-0.6, 0.35]]) l.push(C(0.12, 0.08, 0.025, x, 0.03, z, 0xe9e6dd, 14), C(0.028, 0.02, 0.07, x + 0.16, 0.05, z + 0.05, 0x8a2f12, 8));
    return kat(l);
  },
  flama: () => {
    const l = [-1.02, 1.02].flatMap((x) => [C(0.03, 0.04, 2.4, x, 1.2, 0, 0x8a6a44, 7), C(0.14, 0.18, 0.12, x, 0.06, 0, 0x8f897c)]);
    const R = [0xa8352c, 0xd6a53c, 0x3f6b58, 0xe2dccd, 0x41648a];
    for (const [y0, n] of [[2.3, 9], [1.86, 9], [1.5, 9]] as const) {
      const Y = (u: number) => y0 - 0.12 * (1 - (2 * u - 1) ** 2);
      l.push(T([0, 0.25, 0.5, 0.75, 1].map((u) => [-1 + u * 2, Y(u), 0]), 0.008, 0xd8d2c4, 10));
      for (let i = 0; i < n; i++) {
        const u = (i + 0.5) / n;
        const s = new THREE.BufferGeometry();
        const [x, y] = [-1 + u * 2, Y(u)];
        s.setAttribute('position', new THREE.BufferAttribute(new Float32Array([x - 0.1, y, 0, x + 0.02, y - 0.27, 0.03, x + 0.1, y, 0]), 3));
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
  kutuk: () => kat([boya(new THREE.CylinderGeometry(0.27, 0.3, 1.8, 16, 6).rotateZ(Math.PI / 2).translate(0, 0.28, 0), 0x6f5439, (x, y, z) => 0.68 + 0.42 * Math.abs(Math.sin(Math.atan2(z, y - 0.28) * 11 + Math.sin(x * 7)))), ...[-0.9, 0.9].flatMap((x) => [0.26, 0.19, 0.11].map((r, i) => boya(new THREE.CylinderGeometry(r, r, 0.02 + i * 0.006, 16).rotateZ(Math.PI / 2).translate(x, 0.28, 0), [0xc49a64, 0xa87d4a, 0xc9a26e][i]))), boya(new THREE.CylinderGeometry(0.05, 0.08, 0.34, 8).rotateZ(-0.5).translate(0.4, 0.55, 0.05), 0x6f5439), ...[-0.5, 0.1, 0.62].map((x) => S(0.12, x, 0.5, 0.12, 0x6d7d3e, 1.6, 0.35, 0.9))]),
  dal: () => {
    // Yola sarkan çam dalı: gövdesi solda, ucu sağda bir kazığa yaslı
    const l = [C(0.11, 0.17, 2.5, -1.12, 1.25, -0.05, 0x5a4634, 9), T([[-1.1, 1.75, 0], [-0.4, 1.62, 0.02], [0.4, 1.56, 0], [1.12, 1.6, 0]], 0.06, 0x5f4936, 14), T([[-1.1, 2.2, 0], [-0.2, 2.1, 0], [0.9, 2.12, 0]], 0.045, 0x5f4936, 12), C(0.04, 0.05, 1.6, 1.08, 0.8, 0, 0x7a5f42, 7)];
    let r = 7;
    const R = () => (r = (r * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 170; i++) {
      const u = R();
      const ust = R() < 0.4;
      const [x, y] = [-1.0 + u * 2.05, ust ? 2.13 : 1.6];
      const b = 0.16 + R() * 0.16;
      const g = new THREE.ConeGeometry(0.05, b, 4).translate(0, b / 2, 0).rotateZ(-1.2 + R() * 2.4 + (R() < 0.6 ? Math.PI : 0)).rotateX((R() - 0.5) * 2);
      l.push(boya(g.translate(x, y, 0), R() < 0.5 ? 0x3c5a30 : 0x54733c, () => 0.8 + R() * 0.12));
    }
    l.push(...[-0.5, 0.15, 0.66].map((x) => S(0.05, x, 1.42, 0.05, 0x7a5636, 1, 1.5, 1)));
    return kat(l);
  },
  odun: () => {
    const l: G[] = [];
    let r = 3;
    const R = () => (r = (r * 16807) % 2147483647) / 2147483647;
    for (let j = 0; j < 7; j++) for (let i = 0; i < 9 - (j > 4 ? j - 4 : 0); i++) {
      const [x, y, q] = [-0.84 + (i + (j % 2) * 0.5 + (j > 4 ? (j - 4) * 0.5 : 0)) * 0.2, 0.11 + j * 0.19, 0.09 + R() * 0.022];
      const k = 0.8 + R() * 0.3;
      l.push(boya(new THREE.CylinderGeometry(q, q, 1.36, 8).rotateX(Math.PI / 2).translate(x, y, (R() - 0.5) * 0.14), 0x6a5038, () => k), boya(new THREE.CircleGeometry(q * 0.85, 8).translate(x, y, 0.77), 0xc7a06c, () => k));
    }
    return kat([...l, ...[-1, 1].map((s) => C(0.045, 0.05, 1.5, s * 0.98, 0.75, 0.4, 0x5a4330, 7))]);
  },
  balikkasa: () => {
    const l: G[] = [];
    const kasa = (x: number, y: number, z: number, a: number) => {
      const p = [K(0.62, 0.05, 0.42, 0, 0.03, 0, 0xe6e8e6), ...[-1, 1].flatMap((s) => [K(0.62, 0.19, 0.035, 0, 0.12, s * 0.2, 0xe9ebe8), K(0.035, 0.19, 0.42, s * 0.295, 0.12, 0, 0xdfe2df)]), K(0.55, 0.05, 0.36, 0, 0.15, 0, 0xcfe0e6)];
      for (let i = 0; i < 5; i++) {
        const b = balikGeo(true).scale(0.62, 0.62, 0.62).rotateX(Math.PI / 2 - 0.3).rotateY(Math.PI / 2 + (i % 2) * 0.25).translate(-0.2 + i * 0.1, 0.21, 0);
        p.push(b);
      }
      l.push(...p.map((g) => g.rotateY(a).translate(x, y, z)));
    };
    kasa(-0.55, 0, 0, 0.06);
    kasa(0.12, 0, 0.04, -0.05);
    kasa(0.68, 0, -0.06, 0.12);
    kasa(-0.2, 0.23, 0, 0.1);
    return kat(l);
  },
  kaya: () => kat([tas(0.42, 3, 0xb09a78).translate(-0.36, 0.28, 0), tas(0.36, 5, 0xa8916e).translate(0.4, 0.23, 0.05), tas(0.2, 8, 0xb9a482).translate(0.02, 0.13, 0.3), tas(0.17, 2, 0xa8916e).translate(-0.78, 0.1, 0.22)]),
  ag: () => {
    const l = [direk(-1.06, 2.4), direk(1.06, 2.4), T([[-1.06, 2.32, 0], [0, 2.2, 0], [1.06, 2.32, 0]], 0.018, 0x8a7a5c, 12)];
    // Kuruyan balık ağı: baklava gözler, mantarlar
    const Y = (x: number, v: number) => 2.24 - 0.09 * (1 - x * x) - v * (0.98 + 0.07 * Math.sin(x * 4));
    for (let i = -9; i <= 9; i++) for (const y of [-1, 1]) {
      const p: [number, number, number][] = [];
      for (let k = 0; k <= 8; k++) {
        const x = (i / 9) * 1.03 + y * (k / 8) * 0.75;
        if (Math.abs(x) <= 1.05) p.push([x, Y(x, k / 8), Math.sin(x * 6 + k) * 0.03]);
      }
      if (p.length > 1) l.push(boya(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map((q) => V(...q))), 8, 0.0085, 3), 0x4f7f78));
    }
    for (let i = 0; i < 9; i++) l.push(S(0.05, -0.9 + i * 0.225, 2.2 - 0.09 * (1 - (-0.9 + i * 0.225) ** 2), 0.02, 0xc9742c, 1.4, 1, 1));
    return kat(l);
  },
  balikci: () => {
    const l = [K(1.7, 0.08, 0.95, 0, 0.86, 0, 0xb9c2c4), K(1.7, 0.42, 0.04, 0, 0.62, 0.46, 0x2f6474), K(1.6, 0.06, 0.85, 0, 0.93, 0, 0xdbe7ea)];
    for (const x of [-0.78, 0.78]) for (const z of [-0.4, 0.4]) l.push(K(0.06, 0.86, 0.06, x, 0.43, z, 0x6d7478));
    for (let i = 0; i < 9; i++) for (const z of [-0.2, 0.18]) l.push(balikGeo(true).scale(0.85, 0.85, 0.85).rotateX(Math.PI / 2 - 0.35).rotateY(Math.PI / 2 + 0.12).translate(-0.68 + i * 0.17, 1.0, z));
    for (const x of [-0.5, 0, 0.5]) l.push(S(0.05, x, 0.99, 0.4, 0xd9b83a), S(0.07, x + 0.2, 0.98, 0.4, 0x4d7a35, 1.6, 0.6, 1));
    l.push(C(0.025, 0.025, 1.5, 0, 1.6, -0.3, 0xd8d3c6, 7), ...semsiye(2.2, 1.25, 0x2f6474, 0xe6e2d6).map((g) => g.translate(0, 0, -0.3)));
    return kat(l);
  },
  kayik: () => {
    // Kıyıya çekilmiş ahşap kayık, takoz üstünde
    const n = 14;
    const pr = (u: number): [number, number, number][] => {
      const w = 0.72 * Math.sin(Math.min(1, 0.32 + u * 1.25) * Math.PI * 0.5) * (u > 0.75 ? 1 - ((u - 0.75) / 0.25) ** 2 * 0.95 : 1);
      const kalk = 0.34 * Math.max(0, u - 0.6) ** 1.4;
      return [[-w, 0.95 + kalk, 0], [-w * 0.82, 0.52 + kalk, 0], [0, 0.32 + kalk * 1.3, 0], [w * 0.82, 0.52 + kalk, 0], [w, 0.95 + kalk, 0]];
    };
    const l: G[] = [];
    const kabuk = (k: number, dy: number, ust: number, alt: number) => {
      const p: number[] = [];
      for (let i = 0; i < n; i++) {
        const [a, b] = [pr(i / n), pr((i + 1) / n)];
        const [za, zb] = [1.9 - (i / n) * 3.8, 1.9 - ((i + 1) / n) * 3.8];
        for (let j = 0; j < 4; j++) {
          const q = [[a[j], za], [b[j], zb], [b[j + 1], zb], [a[j + 1], za]] as const;
          for (const t of [0, 1, 2, 0, 2, 3]) p.push(q[t][0][0] * k, q[t][0][1] + dy, q[t][1]);
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3));
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((p.length / 3) * 2), 2));
      g.computeVertexNormals();
      l.push(boya(g, ust, (_, y) => (y > 0.86 ? 1.5 : 1)), ...(alt ? [] : []));
    };
    kabuk(1, 0, 0x2f6a7c, 0);
    kabuk(0.94, 0.05, 0x8a623c, 0);
    for (const z of [-0.7, 0.3, 1.3]) l.push(K(1.3 - Math.max(0, -z) * 0.3, 0.05, 0.24, 0, 0.84, z, 0xa87b4a));
    l.push(...[-1, 1].map((s) => T([[s * 0.5, 0.95, 1.4], [s * 0.35, 1.02, -0.9]], 0.022, 0xc49a64)), ...[1.1, -0.9].flatMap((z) => [K(1.1, 0.3, 0.14, 0, 0.15, z, 0x6b4a2e), ...[-1, 1].map((s) => K(0.14, 0.5, 0.14, s * 0.48, 0.25, z, 0x6b4a2e))]), C(0.36, 0.36, 0.02, 0, 0.6, 1.92, 0x8a623c, 4));
    return kat(l);
  },
  comlek: () => {
    const p: [number, number][] = [[0, 0], [0.13, 0], [0.24, 0.12], [0.27, 0.26], [0.22, 0.4], [0.12, 0.48], [0.1, 0.54], [0.14, 0.6], [0.12, 0.61], [0.08, 0.55], [0, 0.5]];
    const yer: [number, number, number, number][] = [[-0.68, 0, 0.85, 0xb0683c], [-0.2, -0.08, 1.12, 0xa35c34], [0.32, 0.02, 0.95, 0xbd7a4a], [0.74, -0.04, 0.78, 0x9c5530], [0.06, 0.3, 0.55, 0xc48a58], [-0.46, 0.28, 0.5, 0xa86438]];
    return kat(yer.flatMap(([x, z, o, h]) => [L(p, h, 16, (_, y) => (Math.abs(y - 0.33) < 0.02 || Math.abs(y - 0.25) < 0.015 ? 0.55 : 0.8 + y * 0.45)).scale(o, o, o).translate(x, 0, z), ...[-1, 1].map((s) => T([[s * 0.11, 0.55, 0], [s * 0.24, 0.52, 0], [s * 0.23, 0.36, 0]], 0.022, h).scale(o, o, o).translate(x, 0, z))]));
  },
  // ---- Site
  calicit: () => kat([K(1.9, 0.24, 0.6, 0, 0.12, 0, 0xa9a08e), cali(1.84, 0.5, 0.54, 3, 0.24)]),
  elarabasi: () => {
    // Biçilmiş çim yüklü el arabası, yanında tırmık
    const l = [boya(new THREE.CylinderGeometry(0.5, 0.3, 0.32, 4, 1).rotateY(Math.PI / 4).scale(1.1, 1, 0.8).translate(0, 0.46, 0), 0x3f6a4a), boya(new THREE.TorusGeometry(0.17, 0.05, 7, 16).rotateY(Math.PI / 2).translate(0, 0.2, 0.52), 0x26282a), C(0.05, 0.05, 0.08, 0, 0.2, 0.52, 0x9aa0a0)];
    for (const x of [-1, 1]) l.push(T([[x * 0.07, 0.2, 0.52], [x * 0.24, 0.32, 0.1], [x * 0.3, 0.42, -0.4], [x * 0.3, 0.58, -0.85]], 0.022, 0x7a5a3c), C(0.02, 0.02, 0.32, x * 0.28, 0.16, -0.36, 0x9aa0a0, 6));
    for (let i = 0; i < 46; i++) l.push(boya(new THREE.IcosahedronGeometry(0.09, 0).scale(1, 0.6, 1).translate(Math.sin(i * 2.4) * 0.32 * Math.sqrt(i / 46), 0.64 + 0.13 * (1 - i / 46), Math.cos(i * 2.4) * 0.27 * Math.sqrt(i / 46)), i % 3 ? 0x6d8a3e : 0x84994c));
    l.push(boya(new THREE.CylinderGeometry(0.016, 0.016, 1.5, 6).rotateX(1.25).translate(0.42, 0.62, 0), 0xb08a5c), K(0.34, 0.03, 0.04, 0.42, 0.87, 0.72, 0x8a3a2c));
    return kat(l);
  },
  gulkemer: () => {
    // Üstünden gül sarkan ahşap çardak kemeri
    const l = [-1.04, 1.04].flatMap((x) => [K(0.1, 2.35, 0.1, x, 1.175, -0.2, 0xb7ab95), K(0.1, 2.35, 0.1, x, 1.175, 0.2, 0xb7ab95)]);
    for (const y of [1.28, 2.3]) for (const z of [-0.2, 0.2]) l.push(K(2.3, 0.09, 0.07, 0, y, z, 0xb7ab95));
    for (let i = 0; i < 9; i++) l.push(K(0.05, 0.05, 0.62, -1 + i * 0.25, 2.37, 0, 0xc4b9a4), K(0.035, 1.02, 0.03, -1 + i * 0.25, 1.79, -0.16, 0xc4b9a4));
    for (let i = 0; i < 8; i++) l.push(...gulluk(0.27, 9, 20 + i, i % 3 ? [0xa3262c, 0xb8434a] : [0xc98a92, 0xe0c4c2]).map((g) => g.scale(1, 1, 0.75).translate(-0.98 + i * 0.28, 1.22 + (i % 2 ? 0.62 : 0.08) + (i % 3) * 0.12, 0)));
    for (const x of [-1.04, 1.04]) l.push(...gulluk(0.24, 5, 40, [0xa3262c]).map((g) => g.translate(x, 0, 0)), ...gulluk(0.2, 5, 41, [0xc98a92]).map((g) => g.translate(x, 0.7, 0)));
    return kat(l);
  },
  cimbicme: () => {
    // Üstüne binilen çim biçme aracı: önü koşana dönük
    const [R0, KR] = [0x9a4a2c, 0x26282a];
    const l = [K(0.62, 0.36, 0.72, 0, 0.62, 0.42, R0), K(0.5, 0.14, 0.62, 0, 0.86, 0.42, R0), K(0.46, 0.2, 0.04, 0, 0.62, 0.8, 0x33373a), K(1.24, 0.16, 0.72, 0, 0.24, 0, R0), K(0.66, 0.2, 0.66, 0, 0.5, -0.36, KR), K(0.46, 0.1, 0.42, 0, 0.74, -0.36, KR), boya(new THREE.BoxGeometry(0.46, 0.5, 0.09).rotateX(-0.16).translate(0, 1.02, -0.6), KR)];
    for (const x of [-1, 1]) {
      l.push(boya(new THREE.CylinderGeometry(0.17, 0.17, 0.15, 16).rotateZ(Math.PI / 2).translate(x * 0.36, 0.17, 0.62), KR), boya(new THREE.CylinderGeometry(0.27, 0.27, 0.22, 18).rotateZ(Math.PI / 2).translate(x * 0.46, 0.27, -0.42), KR));
      l.push(boya(new THREE.CylinderGeometry(0.12, 0.12, 0.24, 12).rotateZ(Math.PI / 2).translate(x * 0.47, 0.27, -0.42), 0xcdb65a), S(0.06, x * 0.17, 0.72, 0.79, 0xf2ecd6, 1.2, 0.8, 0.4));
    }
    l.push(boya(new THREE.CylinderGeometry(0.02, 0.02, 0.42, 6).rotateX(-0.5).translate(0, 1.02, 0.02), KR), boya(new THREE.TorusGeometry(0.17, 0.02, 6, 18).rotateX(Math.PI / 2 - 0.5).translate(0, 1.21, -0.08), KR));
    l.push(K(0.92, 0.62, 0.42, 0, 0.72, -0.92, 0x5d6a4c), K(0.96, 0.07, 0.46, 0, 1.06, -0.92, KR));
    return kat(l);
  },
  caymasa: () => {
    // Çay bahçesinden taşan masa: tavşan kanı çaylar, demlik, üç sandalye
    const l = [C(0.42, 0.42, 0.04, 0, 0.74, 0, 0x8a5c36, 22), C(0.035, 0.035, 0.72, 0, 0.37, 0, 0x4a4f52, 8), C(0.22, 0.26, 0.04, 0, 0.02, 0, 0x4a4f52, 14), C(0.022, 0.022, 1.5, 0, 1.45, 0, 0xc9c4b6, 7), ...semsiye(2.2, 1.12, 0x47674a, 0xe2dccd)];
    for (let i = 0; i < 4; i++) {
      const [a, r] = [i * 1.57 + 0.5, 0.27];
      const [x, z] = [Math.cos(a) * r, Math.sin(a) * r];
      l.push(C(0.05, 0.045, 0.012, x, 0.77, z, 0xf0ede4, 12), C(0.027, 0.022, 0.075, x, 0.815, z, 0x9c2f14, 10), C(0.029, 0.029, 0.012, x, 0.858, z, 0xe8d9c4, 10));
    }
    l.push(S(0.09, 0.02, 0.85, 0.02, 0xb9bfc2, 1, 0.85, 1), C(0.03, 0.05, 0.05, 0.02, 0.94, 0.02, 0xb9bfc2, 10));
    for (const [x, z, a] of [[-0.68, 0.1, -1.57], [0.68, 0.1, 1.57], [0, -0.62, 3.14]]) l.push(...[K(0.4, 0.04, 0.4, 0, 0.44, 0, 0xe2dccd), K(0.4, 0.42, 0.04, 0, 0.7, 0.2, 0xe2dccd), ...[-0.17, 0.17].flatMap((u) => [-0.17, 0.17].map((v) => K(0.04, 0.44, 0.04, u, 0.22, v, 0xd4ccba)))].map((g) => g.rotateY(a).translate(x, 0, z)));
    return kat(l);
  },
  // ---- Stadyumun önü
  bariyer: () => {
    const l = [-1.0, 1.0].flatMap((x) => [boya(new THREE.CylinderGeometry(0.025, 0.025, 0.9, 7).translate(x, 0.45, 0), 0xb6bbbd), K(0.06, 0.04, 0.55, x, 0.03, 0, 0x7d8386)]);
    for (const y of [0.16, 0.88]) l.push(boya(new THREE.CylinderGeometry(0.025, 0.025, 2, 7).rotateZ(Math.PI / 2).translate(0, y, 0), 0xb6bbbd));
    for (let i = 1; i < 15; i++) l.push(C(0.011, 0.011, 0.72, -1 + i * 0.1333, 0.52, 0, 0xa3a9ab, 5));
    l.push(K(1.1, 0.3, 0.02, 0, 0.56, 0.03, 0xa51f28), K(1.1, 0.07, 0.022, 0, 0.56, 0.032, 0xefece4));
    return kat(l);
  },
  atkiip: () => {
    const l = [...[-1.05, 1.05].flatMap((x) => [C(0.03, 0.04, 2.4, x, 1.2, 0, 0x8d9497, 8), C(0.16, 0.2, 0.1, x, 0.05, 0, 0x55595c, 12)]), boya(new THREE.CylinderGeometry(0.015, 0.015, 2.1, 6).rotateZ(Math.PI / 2).translate(0, 2.3, 0), 0xd8d2c4)];
    // İpe yan yana asılmış 72 atkıları: kırmızı gövde, beyaz yuvarlak, siyah çubuklu uç, beyaz püskül
    for (let i = 0; i < 9; i++) {
      const [x, b] = [-0.88 + i * 0.22, 1.04 - (i % 3) * 0.05];
      const z = Math.sin(i * 2) * 0.02;
      l.push(K(0.19, b, 0.03, x, 2.28 - b / 2, z, 0xc01f28));
      for (const s of [-1, 1]) {
        for (const k of [-1, 0, 1]) l.push(K(0.038, 0.2, 0.005, x + k * 0.076, 2.28 - b + 0.1, z + s * 0.016, 0x17171a));
        l.push(boya(new THREE.CircleGeometry(0.07, 14).rotateY(s < 0 ? Math.PI : 0).translate(x, 2.28 - b + 0.3, z + s * 0.018), 0xf4f1ea));
        const yazi = kat([sekil(YEDI, -0.115, 0, 0.13, 0xf4f1ea), sekil(IKI, 0.015, 0, 0.13, 0xf4f1ea)]);
        l.push(yazi.rotateY(s < 0 ? Math.PI : 0).translate(x, 2.28 - b * 0.42, z + s * 0.018));
      }
      for (let k = 0; k < 6; k++) l.push(K(0.02, 0.07, 0.012, x - 0.08 + k * 0.032, 2.25 - b, z, 0xf4f1ea));
    }
    return kat(l);
  },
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
  atkici: () => {
    // Portatif tezgâh: üstünde katlı atkılar, bereler; arkasında asılı forma ve bayraklar
    const l = [K(1.5, 0.05, 0.8, 0, 0.82, 0, 0x8a623c), K(1.52, 0.62, 0.03, 0, 0.52, 0.41, 0xa51f28)];
    for (const x of [-0.7, 0.7]) for (const z of [-0.36, 0.36]) l.push(K(0.05, z < 0 ? 2.15 : 0.8, 0.05, x, z < 0 ? 1.075 : 0.4, z, 0x6b4a2e));
    for (let i = 0; i < 6; i++) for (let k = 0; k < 3; k++) for (let b = 0; b < 4; b++) l.push(K(0.05, 0.045, 0.3, -0.63 + i * 0.2 + b * 0.05, 0.87 + k * 0.05, 0.16 - (k % 2) * 0.02, b === 3 ? 0xf4f1ea : (b + k) % 2 ? 0x17171a : 0xc01f28));
    for (let i = 0; i < 5; i++) l.push(S(0.09, -0.5 + i * 0.25, 0.88, -0.16, i % 2 ? 0xe9e6de : 0xab1f29, 1, 0.8, 1), S(0.03, -0.5 + i * 0.25, 0.97, -0.16, i % 2 ? 0xab1f29 : 0xe9e6de));
    l.push(boya(new THREE.CylinderGeometry(0.018, 0.018, 1.45, 6).rotateZ(Math.PI / 2).translate(0, 2.1, -0.36), 0x9a7a50));
    // Çubuklu formalar
    for (const x of [-0.42, 0.06, 0.5]) for (let b = 0; b < 5; b++) {
      l.push(K(0.066, 0.52, 0.03, x - 0.132 + b * 0.066, 1.8, -0.33, b % 2 ? 0xe9e6de : 0xab1f29));
      if (b === 0 || b === 4) l.push(K(0.1, 0.17, 0.028, x - 0.132 + b * 0.066 + (b ? 0.07 : -0.07), 1.96, -0.33, 0xab1f29, b ? 0.35 : -0.35));
    }
    return kat(l);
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
  huni: () => {
    const l: G[] = [];
    for (let i = 0; i < 4; i++) {
      const [x, z] = [-0.69 + i * 0.46, (i % 2) * 0.12 - 0.06];
      l.push(K(0.36, 0.035, 0.36, x, 0.018, z, 0xc75b18), C(0.03, 0.14, 0.56, x, 0.31, z, 0xdd6a1c, 16), C(0.0665, 0.0885, 0.11, x, 0.4, z, 0xf2f1ec, 16), C(0.102, 0.12, 0.09, x, 0.22, z, 0xf2f1ec, 16));
    }
    // Hunilerin arasından geçen çubuk
    l.push(boya(new THREE.CylinderGeometry(0.016, 0.016, 1.72, 7).rotateZ(Math.PI / 2).translate(0, 0.52, 0), 0xe8d23a));
    return kat(l);
  },
  filet: () => kat([...[-1.08, 1.08].flatMap((x) => [C(0.035, 0.035, 2.4, x, 1.2, 0, 0xd8b52a, 9), C(0.2, 0.24, 0.14, x, 0.07, 0, 0x26282a, 14), S(0.05, x, 2.42, 0, 0x26282a)]), K(2.12, 0.07, 0.02, 0, 2.3, 0, 0xf0f0ec), K(2.12, 0.07, 0.02, 0, 1.2, 0, 0xf0f0ec), ...Array.from({ length: 6 }, (_, i) => K(0.14, 0.2, 0.012, -0.85 + i * 0.34, 1.08, 0, i % 2 ? 0xefece4 : 0xab1f29))]),
  baraj: () => kat([-0.66, -0.22, 0.22, 0.66].flatMap((x, i) => mankenGeo(i % 2 ? 0xb3222c : 0xd8b52a).map((g) => (g.index ? g.toNonIndexed() : g).translate(x, 0, i % 2 ? 0.05 : 0)))),
  topkafes: () => {
    // Tekerlekli top arabası: tel kafes, içi top dolu; önünde çanaklar
    const l = [K(1.5, 0.06, 0.95, 0, 0.3, 0, 0x3b3f42), ...[-0.73, 0.73].flatMap((x) => [-0.45, 0.45].flatMap((z) => [C(0.025, 0.025, 1.15, x, 0.88, z, 0xc3c8c8, 7), boya(new THREE.CylinderGeometry(0.11, 0.11, 0.06, 12).rotateZ(Math.PI / 2).translate(x, 0.12, z), 0x1f2123), K(0.04, 0.2, 0.05, x, 0.22, z, 0x55595c)]))];
    for (const y of [0.42, 1.45]) l.push(...[-0.45, 0.45].map((z) => K(1.5, 0.035, 0.035, 0, y, z, 0xc3c8c8)), ...[-0.73, 0.73].map((x) => K(0.035, 0.035, 0.93, x, y, 0, 0xc3c8c8)));
    const t = topGeo(0.16, 2);
    for (let j = 0; j < 4; j++) for (let i = 0; i < 12; i++) {
      // Ortada kalan toplar görünmez; en üst sıra seyrektir
      if (j === 3 ? i % 5 === 1 : i < 4 || (i < 8 && i % 4 % 3)) continue;
      l.push(t.clone().rotateX(i * 1.7 + j).rotateY(i + j * 2).translate(-0.54 + (i % 4) * 0.36 + (j % 2) * 0.05 - 0.02, 0.49 + j * 0.27, -0.28 + Math.floor(i / 4) * 0.28));
    }
    for (let i = 0; i < 5; i++) l.push(canakGeo(0xd9742a).scale(1.4, 1.4, 1.4).translate(0.45, i * 0.035, 0.62));
    return kat(l);
  },
  kilim: () => kat([direk(-1.08, 2.5), direk(1.08, 2.5), ...[-1.08, 1.08].map((x) => K(0.4, 0.07, 0.5, x, 0.035, 0, 0x5a4028)), boya(new THREE.CylinderGeometry(0.03, 0.03, 2.3, 7).rotateZ(Math.PI / 2).translate(0, 2.4, 0), 0x8a6540)]),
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
/** Bisiklet: önü +z'ye bakar */
const bisikletGeo = (): G => {
  const l: G[] = [];
  for (const z of [-0.52, 0.52]) l.push(boya(new THREE.TorusGeometry(0.31, 0.022, 6, 24).rotateY(Math.PI / 2).translate(0, 0.33, z), 0x1f1f20), ...[0, 1, 2, 3].map((i) => boya(new THREE.CylinderGeometry(0.004, 0.004, 0.6, 3).rotateX((i * Math.PI) / 4).translate(0, 0.33, z), 0xb9bfc2)));
  const B = 0x2f6f8c;
  l.push(T([[0, 0.33, -0.52], [0, 0.8, -0.2]], 0.018, B, 1), T([[0, 0.33, -0.52], [0, 0.32, -0.05]], 0.016, B, 1), T([[0, 0.32, -0.05], [0, 0.92, -0.24]], 0.022, B, 1), T([[0, 0.32, -0.05], [0, 0.82, 0.38]], 0.024, B, 1), T([[0, 0.8, -0.2], [0, 0.84, 0.38]], 0.02, B, 1), T([[0, 0.98, 0.33], [0, 0.33, 0.52]], 0.02, B, 2), T([[-0.27, 1.04, 0.2], [-0.1, 1.0, 0.36], [0.1, 1.0, 0.36], [0.27, 1.04, 0.2]], 0.014, 0x26282a), K(0.13, 0.05, 0.25, 0, 0.94, -0.26, 0x2a2624), C(0.09, 0.09, 0.012, 0, 0.32, -0.05, 0x9aa0a2), K(0.3, 0.02, 0.07, 0, 0.25, -0.05, 0x2a2624));
  return kat(l);
};
const seker = (): G => {
  // Pamuk şekerci sırığı: naylon içinde pembe pamuklar
  const l = [C(0.025, 0.03, 2.3, 0, 1.25, 0, 0xa88254, 7)];
  for (let i = 0; i < 17; i++) {
    const [a, y] = [i * 2.4, 1.72 + (i % 6) * 0.17];
    l.push(S(0.13, Math.cos(a) * 0.17, y, Math.sin(a) * 0.17, i % 4 === 3 ? 0xa9c8d8 : 0xe0a4b8, 0.85, 1.15, 0.85, (x, p, z) => 0.86 + 0.16 * benek(x, p, z, 60)));
  }
  return kat(l);
};

const depo = new Map<string, G>();
const geo = (ad: string, f: () => G): G => depo.get(ad) ?? (depo.set(ad, f()), depo.get(ad)!);
const ag = (g: G, m: THREE.Material = renkli): THREE.Mesh => {
  const q = new THREE.Mesh(g, m);
  q.castShadow = true;
  return q;
};
export const bisiklet = (): THREE.Mesh => ag(geo('bisiklet', bisikletGeo));
export const pamukSeker = (): THREE.Mesh => ag(geo('seker', seker));
/** File yüzü: gözleri 12 cm */
const tel = (w: number, h: number, x: number, y: number, z: number): G => {
  const g = new THREE.PlaneGeometry(w, h).translate(x, y, z);
  const u = g.getAttribute('uv');
  for (let i = 0; i < u.count; i++) u.setXY(i, (u.getX(i) * w) / 0.12, (u.getY(i) * h) / 0.12);
  return g;
};
/** Futbolcunun ayağındaki top ve yuvarlanan toplar */
export const futbolTopu = (): THREE.Mesh => ag(geo('futboltopu', () => topGeo(0.17, 5)));
export function toplar(): THREE.Group {
  const g = new THREE.Group();
  for (const [x, z] of [[-0.5, 0.1], [0, -0.2], [0.5, 0.15]]) {
    const q = ag(geo('toplar', () => topGeo(0.24, 5)));
    q.position.set(x, 0.24, z);
    g.add(q);
  }
  return g;
}
/** Yuvarlanan kayalar */
export function kayalar(): THREE.Group {
  const g = new THREE.Group();
  for (const [x, r, k] of [[-0.34, 0.42, 1], [0.36, 0.34, 6]]) {
    const q = ag(geo(`yk${k}`, () => tas(r * 1.15, k, 0xb39b76)));
    q.position.set(x, r, 0);
    q.userData.r = r;
    g.add(q);
  }
  return g;
}

/** Duran eşyalar */
export function esyaGezi(k: Kind): THREE.Object3D | null {
  const f = YAP[k];
  if (!f) return null;
  const g = new THREE.Group();
  g.add(ag(geo(k, f)));
  if (k === 'kilim') for (let i = 0; i < 3; i++) {
    const q = ag(geo(`kilim${i}`, () => kilim(i, 0.66, 1.2)), kilimMat());
    q.position.set(-0.7 + i * 0.7, 1.79, 0.035);
    g.add(q);
  }
  if (k === 'filet' || k === 'topkafes') {
    const f = new THREE.Mesh(geo(`${k}_file`, () => (k === 'filet' ? tel(2.1, 1.1, 0, 1.75, 0) : mergeGeometries([tel(1.46, 1.03, 0, 0.93, 0.45), tel(0.9, 1.03, 0, 0.93, 0.73).rotateY(Math.PI / 2), tel(0.9, 1.03, 0, 0.93, -0.73).rotateY(Math.PI / 2)])!)), fileMat());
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
  return g;
}

// ------------------------------------------------------------------ Hayvanlar: başı +x'e bakar; ilk çocuk gövde, ötekiler bacak
function hayvan(ad: string, govde: () => G, bacak: () => G, yer: [number, number][], y: number): THREE.Group {
  const g = new THREE.Group();
  g.add(ag(geo(ad, govde)));
  for (const [x, z] of yer) {
    const b = ag(geo(`${ad}_b`, bacak));
    b.position.set(x, y, z);
    g.add(b);
  }
  return g;
}
const yun: F = (x, y, z) => 0.82 + 0.22 * benek(x, y, z, 34) + (y - 0.5) * 0.3;
export const koyun = (): THREE.Group =>
  hayvan('koyun', () => {
    const l = [S(0.27, 0, 0.6, 0, 0xddd3bd, 1.45, 0.95, 0.95, yun)];
    for (let i = 0; i < 26; i++) {
      const [a, u] = [i * 2.4, -0.3 + (i / 25) * 0.6];
      l.push(S(0.1, u, 0.61 + Math.sin(a) * 0.19, Math.cos(a) * 0.19, 0xe2d8c3, 1, 1, 1, yun));
    }
    l.push(S(0.1, 0.5, 0.76, 0, 0x5a4636, 1.35, 1, 0.8), S(0.1, 0.42, 0.84, 0, 0xe2d8c3, 1, 0.8, 0.9), ...[-1, 1].flatMap((z) => [S(0.05, 0.42, 0.78, z * 0.12, 0x5a4636, 0.7, 0.45, 1.5), S(0.012, 0.57, 0.79, z * 0.062, 0x111111)]), S(0.09, -0.4, 0.6, 0, 0xd8cdb6, 0.8, 1.3, 1));
    return kat(l);
  }, () => boya(new THREE.CapsuleGeometry(0.035, 0.3, 3, 6).translate(0, -0.18, 0), 0x5a4636), [[0.22, 0.11], [0.22, -0.11], [-0.22, 0.11], [-0.22, -0.11]], 0.4);
export const keci = (): THREE.Group =>
  hayvan('keci', () => kat([
    S(0.2, 0, 0.62, 0, 0x2e2622, 1.7, 0.98, 0.85, (x, y, z) => 0.85 + 0.35 * benek(x, y * 0.3, z, 60)), ...Array.from({ length: 16 }, (_, i) => boya(new THREE.ConeGeometry(0.045, 0.2, 5).rotateX(Math.PI).translate(-0.28 + (i >> 1) * 0.08, 0.46, (i % 2 ? 1 : -1) * 0.12), 0x241d1a)),
    boya(new THREE.CapsuleGeometry(0.08, 0.2, 4, 8).rotateZ(-0.7).translate(0.36, 0.79, 0), 0x2e2622), S(0.085, 0.49, 0.93, 0, 0x362c27, 1.4, 0.9, 0.78), S(0.045, 0.6, 0.89, 0, 0xa89a88, 1, 0.8, 0.9), boya(new THREE.ConeGeometry(0.03, 0.14, 5).rotateX(Math.PI).translate(0.55, 0.79, 0), 0x241d1a),
    ...[-1, 1].flatMap((z) => [T([[0.45, 0.99, z * 0.04], [0.37, 1.13, z * 0.09], [0.24, 1.17, z * 0.15]], 0.02, 0x8d7d66), S(0.05, 0.42, 0.93, z * 0.11, 0x4a3c34, 0.6, 0.5, 1.6), S(0.012, 0.55, 0.95, z * 0.06, 0xd8a83a)]), boya(new THREE.ConeGeometry(0.035, 0.14, 5).rotateZ(0.7).translate(-0.37, 0.76, 0), 0x241d1a),
  ]), () => kat([boya(new THREE.CapsuleGeometry(0.03, 0.36, 3, 6).translate(0, -0.22, 0), 0x2e2622), C(0.034, 0.038, 0.05, 0, -0.43, 0, 0x14110f, 6)]), [[0.24, 0.09], [0.24, -0.09], [-0.25, 0.09], [-0.25, -0.09]], 0.46);
export const kaz = (): THREE.Group => hayvan('kaz', kazGeo, () => kat([C(0.014, 0.014, 0.18, 0, -0.09, 0, 0xd98a2a, 5), K(0.12, 0.015, 0.1, 0.03, -0.18, 0, 0xd98a2a)]), [[0, 0.07], [0, -0.07]], 0.2);
/** Eşek: semerli, iki yanında odun; başı koşana (+z) dönük durur */
export const esek = (): THREE.Group =>
  hayvan('esek', () => {
    const B = 0x7d7268;
    const l = [S(0.3, 0, 0.98, 0, B, 1.75, 0.95, 0.85, (_, y) => (y < 0.82 ? 1.5 : 0.95)), boya(new THREE.CapsuleGeometry(0.13, 0.36, 5, 10).rotateZ(-0.62).translate(0.58, 1.24, 0), B), S(0.13, 0.86, 1.4, 0, B, 1.55, 0.95, 0.8), S(0.095, 1.04, 1.32, 0, 0xd2c8b8, 1.1, 0.95, 0.95)];
    for (const z of [-1, 1]) l.push(boya(new THREE.ConeGeometry(0.055, 0.34, 7).rotateX(z * 0.32).rotateZ(0.2).translate(0.74, 1.62, z * 0.1), 0x6a6057), S(0.02, 0.94, 1.44, z * 0.1, 0x14110e), S(0.014, 1.13, 1.33, z * 0.045, 0x2a2420));
    l.push(...Array.from({ length: 7 }, (_, i) => boya(new THREE.ConeGeometry(0.05, 0.16, 4).translate(0.38 + i * 0.06, 1.3 + i * 0.055, 0), 0x2e2825)), T([[-0.5, 1.05, 0], [-0.62, 0.85, 0], [-0.62, 0.55, 0]], 0.028, B), S(0.06, -0.62, 0.52, 0, 0x2e2825, 0.8, 1.6, 0.8));
    // Semer ve kilim örtü
    l.push(boya(new THREE.CylinderGeometry(0.31, 0.31, 0.62, 14, 1, true, -1.7, 3.4).rotateZ(Math.PI / 2).rotateX(0).translate(-0.05, 0.99, 0), 0x8a2f26, (x) => (Math.abs(x + 0.05) > 0.24 ? 1.7 : 0.9)), K(0.42, 0.1, 0.36, -0.05, 1.32, 0, 0x9c7a4c));
    let r = 9;
    const R = () => (r = (r * 16807) % 2147483647) / 2147483647;
    for (const z of [-1, 1]) for (let i = 0; i < 11; i++) l.push(boya(new THREE.CylinderGeometry(0.03 + R() * 0.018, 0.035, 1.05, 6).rotateZ(Math.PI / 2 + (R() - 0.5) * 0.12).translate(-0.05 + (R() - 0.5) * 0.12, 0.82 + (i % 4) * 0.12 + R() * 0.03, z * (0.36 + Math.floor(i / 4) * 0.075)), R() < 0.5 ? 0x6b513a : 0x82664a));
    return kat(l);
  }, () => kat([boya(new THREE.CapsuleGeometry(0.055, 0.62, 3, 7).translate(0, -0.36, 0), 0x857a6e), C(0.06, 0.07, 0.09, 0, -0.74, 0, 0x2a2522, 7)]), [[0.36, 0.13], [0.36, -0.13], [-0.36, 0.13], [-0.36, -0.13]], 0.78);
