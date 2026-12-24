/**
 * Turgut Özal Bulvarı'nın solundaki külliyenin yeri: ışıklı yamaç, taş döşeli meydan, alçak duvar, bahçe lambaları.
 * Cami, minareler ve kültür binası bulvar.glb'dedir (assets_src/gulistan/model.mjs: kulliye, minare, kultur).
 * Yerel ölçü: q yol boyunca (sokağın `bas` metresinden), x yolun enine; sayılar metre.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/** bas: külliyenin parçası; açık: solda binasız kalan aralık (bas'a göre) */
export const KULLIYE = { bas: 200, acik: [-40, 100], cami: { x: -54.5, q: 42 }, kultur: { x: -47, q: 83 }, yukseklik: 3, minare: 16.4, cati: 13.4 };
const [Q0, Q1, X0, X1] = [-40, 100, -19.4, -77];
const K = KULLIYE.yukseklik;

/** Yamaç: yoldan ve koşan tarafından meydana yükselir, köşesi yuvarlaktır */
export const yer = (x: number, q: number): number => {
  const a = THREE.MathUtils.clamp((-20.1 - x) / 10, 0, 1);
  const b = THREE.MathUtils.clamp((q + 18) / 30, 0, 1);
  return K * Math.max(0, 1 - Math.hypot(1 - a, 1 - b));
};

export function yamacGeo(): THREE.BufferGeometry {
  const [n, m] = [30, 70];
  const g = new THREE.PlaneGeometry(1, 1, n, m);
  const [p, uv] = [g.getAttribute('position'), g.getAttribute('uv')];
  for (let i = 0; i < p.count; i++) {
    const [u, v] = [uv.getX(i), uv.getY(i)];
    const x = X1 + u * (X0 - X1);
    const q = Q0 + v * (Q1 - Q0);
    p.setXYZ(i, x, yer(x, q), -q);
    uv.setXY(i, v, u);
  }
  g.computeVertexNormals();
  return g;
}

/** Çimen, çiçek, meydan taşları ve ayrı bir resimde ışık şeritleri */
export function yamacMat(aniso: number): THREE.MeshLambertMaterial {
  const [W, H] = [2048, 1024];
  const X = (q: number) => ((q - Q0) / (Q1 - Q0)) * W;
  const Y = (x: number) => ((X0 - x) / (X0 - X1)) * H;
  const M = W / (Q1 - Q0);
  let r = 5;
  const R = () => (r = (r * 16807) % 2147483647) / 2147483647;
  const doku = (ciz: (c: CanvasRenderingContext2D) => void) => {
    const cv = document.createElement('canvas');
    [cv.width, cv.height] = [W, H];
    ciz(cv.getContext('2d')!);
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = aniso;
    return t;
  };
  const map = doku((c) => {
    c.fillStyle = '#3d5029';
    c.fillRect(0, 0, W, H);
    for (let i = 0; i < 26000; i++) {
      const g = R();
      c.fillStyle = `rgba(${44 + g * 60},${66 + g * 58},${28 + g * 26},.55)`;
      c.fillRect(R() * W, R() * H, 2, 3 + R() * 3);
    }
    // Meydan: açık ve koyu kareler
    const k = M * 1.5;
    for (let q = 13; q < Q1; q += 1.5)
      for (let x = -30.6; x > X1; x -= 1.5) {
        const [i, j] = [Math.round(q / 1.5), Math.round(x / 1.5)];
        const g = ((i + j) % 4 === 0 || (i - j) % 4 === 0 ? 168 : (i + j) % 2 ? 118 : 134) + R() * 14;
        c.fillStyle = `rgb(${g},${g - 4},${g - 12})`;
        c.fillRect(X(q) + 0.6, Y(x) + 0.6, k - 1, k * 1.05 - 1);
      }
  });
  const isik = doku((c) => {
    c.fillStyle = '#000';
    c.fillRect(0, 0, W, H);
    c.lineJoin = c.lineCap = 'round';
    /** Çalı dizisine sarılı ışık: geniş kehribar parıltı, ortada sarı çizgi. Noktalar (q, x) */
    const cizgi = (p: [number, number][], kapali = false) => {
      for (const [w, renk] of [[1.5, 'rgba(255,120,10,.10)'], [0.8, 'rgba(255,140,20,.24)'], [0.34, '#ffa52a'], [0.13, '#ffe9a8']] as const) {
        c.strokeStyle = renk;
        c.lineWidth = w * M;
        c.beginPath();
        p.forEach(([q, x], i) => (i ? c.lineTo(X(q), Y(x)) : c.moveTo(X(q), Y(x))));
        if (kapali) c.closePath();
        c.stroke();
      }
    };
    const halka = (q: number, x: number, a: number, b = a) => cizgi(Array.from({ length: 40 }, (_, i) => [q + Math.cos((i * Math.PI) / 20) * a, x + Math.sin((i * Math.PI) / 20) * b]), true);
    /** Göz biçimli yaprak: içinde alev gibi kıvrılan damarlar, kenarında küçük halkalar */
    const yaprak = (q: number, x: number, boy: number, en: number, dik = false) => {
      const T = (u: number, v: number): [number, number] => (dik ? [q + v * en, x + u * boy] : [q + u * boy, x + v * en]);
      const kenar = (t: number, s: number) => T(t, s * Math.cos((t * Math.PI) / 2) ** 0.85);
      cizgi([...Array.from({ length: 31 }, (_, i) => kenar(-1 + i / 15, 1)), ...Array.from({ length: 31 }, (_, i) => kenar(1 - i / 15, -1))], true);
      for (let i = -3; i <= 3; i++) {
        const t0 = i * 0.235;
        const g = Math.cos((t0 * Math.PI) / 2) * 0.8;
        cizgi(Array.from({ length: 15 }, (_, j) => { const v = -1 + j / 7; return T(t0 + 0.13 * Math.sin(v * 2.6) + 0.05 * v, v * g); }));
      }
      for (let i = 0; i < 15; i++) for (const s of [-1, 1]) {
        const [a, b] = kenar(-0.8 + (i * 1.6) / 14, s * 1.16);
        halka(a, b, 0.34);
      }
    };
    // Yola bakan yamaç
    yaprak(25, -24.8, 9.2, 3.2);
    yaprak(60, -24.8, 9.2, 3.2);
    yaprak(87, -24.8, 9.2, 3.2);
    for (const q of [73.5, 50.2]) halka(q, -24.8, 2.1, 3);
    // Koşana bakan yamaç ve köşesi
    halka(6, -25.4, 5.4, 3.3);
    halka(6, -25.4, 3, 1.7);
    yaprak(-3, -44, 11.5, 6.6, true);
    yaprak(-3, -69, 8, 6.2, true);
    halka(-3, -29.6, 4.6, 2.3);
    halka(-3, -58.4, 5, 2.1);
    // Öndeki düz bahçe
    yaprak(-24, -30, 8, 4.4, true);
    halka(-24, -43, 3.6);
    halka(-24, -43, 1.9);
    // Meydanın kenarı
    cizgi([[Q1, -30.4], [47.6, -30.4]]);
    cizgi([[36.4, -30.4], [12.6, -30.4], [12.6, X1]]);
  });
  return new THREE.MeshLambertMaterial({ map, color: 0xa2a294, emissive: 0xffffff, emissiveMap: isik, emissiveIntensity: 1.7 });
}

const boya = (g: THREE.BufferGeometry, renk: number): THREE.BufferGeometry => {
  const q = g.index ? g.toNonIndexed() : g;
  const c = new THREE.Color(renk);
  q.setAttribute('color', new THREE.BufferAttribute(new Float32Array(q.getAttribute('position').count * 3).map((_, i) => [c.r, c.g, c.b][i % 3]), 3));
  return q;
};
/** Bahçe lambalarının yeri [x, q] */
const LAMBA = [[-22.4, -33], [-22.4, -9], [-22.4, 15], [-22.4, 34.5], [-22.4, 49.5], [-22.4, 69], [-22.4, 97], [-31.5, 11], [-44, 11], [-57, 11]];
/** Alçak taş duvar ve lamba direkleri */
export const duvarGeo = (): THREE.BufferGeometry =>
  mergeGeometries([
    ...[[Q0, 36.7], [47.3, Q1]].flatMap(([a, b]) => [boya(new THREE.BoxGeometry(0.4, 0.55, b - a).translate(-19.2, 0.27, -(a + b) / 2), 0x8f877a), boya(new THREE.BoxGeometry(0.52, 0.08, b - a).translate(-19.2, 0.58, -(a + b) / 2), 0xb5ac9c)]),
    ...LAMBA.map(([x, q]) => boya(new THREE.CylinderGeometry(0.05, 0.08, 3.6, 6).translate(x, yer(x, q) + 1.8, -q), 0x2c3034)),
  ])!;
/** Lamba küreleri ve çevrelerindeki parıltı (koşana bakar) */
export const kureGeo = (): THREE.BufferGeometry => mergeGeometries(LAMBA.map(([x, q]) => new THREE.SphereGeometry(0.24, 10, 8).translate(x, yer(x, q) + 3.75, -q)))!;
export const pariltiGeo = (): THREE.BufferGeometry => mergeGeometries(LAMBA.map(([x, q]) => new THREE.PlaneGeometry(3.4, 3.4).translate(x, yer(x, q) + 3.75, -q + 0.3)))!;
