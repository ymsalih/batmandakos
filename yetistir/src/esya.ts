/** Küçük eşyalar: gül, altın, karpuz, halı, balon, davul, nazar boncuğu, sepet, reklam panosu, havuz suyu. Hepsi oyun açılırken üretilir. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { HAFIF } from './hazir.ts';

type G = THREE.BufferGeometry;

/** Geometriye köşe rengi verir; f verilirse köşenin yerine göre koyulaştırır */
function boya(g: G, renk: number, f?: (x: number, y: number, z: number) => number): G {
  const c = new THREE.Color(renk);
  const p = g.getAttribute('position');
  const a = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const k = f ? f(p.getX(i), p.getY(i), p.getZ(i)) : 1;
    a[i * 3] = c.r * k;
    a[i * 3 + 1] = c.g * k;
    a[i * 3 + 2] = c.b * k;
  }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}
const kat = (l: G[]): G => mergeGeometries(l.map((g) => (g.index ? g.toNonIndexed() : g)))!;

const bir = <T>(f: () => T): (() => T) => {
  let v: T | undefined;
  return () => (v ??= f());
};

function tuval(w: number, h: number, ciz: (c: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  [cv.width, cv.height] = [w, h];
  ciz(cv.getContext('2d')!);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

export const renkli = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, side: THREE.DoubleSide, envMapIntensity: 0.6 });

/** Yumuşak kenarlı koyu leke: gölgesiz ayarda nesnelerin altına konur */
export const golgeMat = bir(() => new THREE.MeshBasicMaterial({
  map: tuval(64, 64, (c) => {
    const g = c.createRadialGradient(32, 32, 4, 32, 32, 32);
    g.addColorStop(0, 'rgba(0,0,0,.5)');
    g.addColorStop(0.55, 'rgba(0,0,0,.28)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 64, 64);
  }), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6,
}));

/** Açmış gül: üç kat taç yaprağı, çanak, sap ve iki yaprak. Merkezi çiçeğin ortası */
export function gulGeo(): G {
  const l: G[] = [];
  const kat3 = [
    { n: 3, r: 0.06, h: 0.3, ac: 0, renk: 0x7a0a14 },
    { n: 3, r: 0.115, h: 0.3, ac: 0.02, renk: 0x940f1b },
    { n: 4, r: 0.165, h: 0.28, ac: 0.055, renk: 0xaa1622 },
    { n: 5, r: 0.205, h: 0.22, ac: 0.1, renk: 0xb91f2b },
  ];
  kat3.forEach(({ n, r, h, ac, renk }, j) => {
    for (let i = 0; i < n; i++) {
      const g = new THREE.PlaneGeometry(2, 1, 4, 4);
      const p = g.getAttribute('position');
      const a0 = (i / n) * Math.PI * 2 + j * 0.7;
      const span = (Math.PI / n) * 1.35;
      for (let q = 0; q < p.count; q++) {
        const u = p.getX(q);
        const v = p.getY(q) + 0.5;
        const a = a0 + u * span * (0.35 + 0.65 * Math.sin(Math.min(1, v * 1.25) * Math.PI * 0.5));
        const rr = r * Math.sin(Math.min(1, 0.12 + v * 1.1) * Math.PI * 0.5) + ac * v ** 3;
        // Yaprağın ucu yuvarlak ve hafif dışa kıvrık
        p.setXYZ(q, Math.cos(a) * rr, -0.12 + h * v - 0.05 * u * u * v - ac * 0.5 * v ** 4, Math.sin(a) * rr);
      }
      g.computeVertexNormals();
      l.push(boya(g, renk, (_, y) => 0.32 + 0.8 * Math.min(1, Math.max(0, (y + 0.12) / h)) ** 1.5));
    }
  });
  l.push(boya(new THREE.CylinderGeometry(0.012, 0.014, 0.42, 5).translate(0, -0.33, 0), 0x2f7a2c));
  l.push(boya(new THREE.ConeGeometry(0.09, 0.08, 6).rotateX(Math.PI).translate(0, -0.15, 0), 0x2f7a2c));
  for (const s of [-1, 1]) {
    const y = new THREE.PlaneGeometry(0.1, 0.2, 2, 2);
    const p = y.getAttribute('position');
    for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * (1 - Math.abs(p.getY(i)) * 7), p.getY(i), -Math.abs(p.getX(i)) * 0.5);
    y.computeVertexNormals();
    l.push(boya(y.rotateZ(-s * 1.1).translate(s * 0.1, -0.34 - s * 0.04, 0), 0x3d8f36));
  }
  return kat(l);
}

/** Yumuşak parıltı (kameraya bakan levha) */
export function haleMat(renk: number): THREE.MeshBasicMaterial {
  const t = tuval(64, 64, (c) => {
    const g = c.createRadialGradient(32, 32, 2, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,.4)');
    g.addColorStop(0.4, 'rgba(255,255,255,.13)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 64, 64);
  });
  return new THREE.MeshBasicMaterial({ map: t, color: renk, transparent: true, depthWrite: false, fog: false });
}

/** Portakal: hafif basık, tepesinde sap ve yaprak */
export function portakalGeo(): G {
  const g = new THREE.SphereGeometry(0.2, 22, 16);
  const p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    const cukur = 0.018 * Math.exp(-(x * x + z * z) / 0.0016) * Math.sign(y);
    p.setXYZ(i, x, y * 0.94 - cukur, z);
  }
  g.computeVertexNormals();
  let k = 0;
  const l = [boya(g, 0xd0701c, (_, y) => 0.7 + (y + 0.2) * 0.95 + 0.07 * Math.sin(k++ * 12.9898))];
  l.push(boya(new THREE.CylinderGeometry(0.012, 0.018, 0.04, 6).translate(0, 0.19, 0), 0x5c6b38));
  const y = new THREE.PlaneGeometry(0.11, 0.2, 2, 4);
  const q = y.getAttribute('position');
  for (let i = 0; i < q.count; i++) q.setXYZ(i, q.getX(i) * (1 - Math.abs(q.getY(i)) * 8.5), q.getY(i), -Math.abs(q.getX(i)) * 0.6 - q.getY(i) ** 2 * 2);
  y.computeVertexNormals();
  l.push(boya(y.rotateZ(-1.15).translate(0.1, 0.225, 0), 0x3f6b35));
  return kat(l);
}

/** Çeyrek altın: tırtıklı kenar, iki yüzünde ay yıldız, tepesinde düğünde takılan kırmızı kurdele */
export function altinGeo(): G {
  const [SARI, ACIK, KOYU] = [0xe0a32a, 0xffd36a, 0xa8701a];
  const l: G[] = [boya(new THREE.CylinderGeometry(0.2, 0.2, 0.034, 32).rotateX(Math.PI / 2), SARI), boya(new THREE.TorusGeometry(0.2, 0.022, 7, 36), ACIK)];
  const ay = new THREE.Shape();
  ay.absarc(0, 0, 0.098, 0.62, Math.PI * 2 - 0.62, false);
  ay.absarc(0.034, 0, 0.074, Math.PI * 2 - 0.88, 0.88, true);
  const yildiz = new THREE.Shape(Array.from({ length: 10 }, (_, i) => new THREE.Vector2(0.092 + Math.cos(Math.PI + (i * Math.PI) / 5) * (i % 2 ? 0.018 : 0.046), Math.sin(Math.PI + (i * Math.PI) / 5) * (i % 2 ? 0.018 : 0.046))));
  for (const y of [0, Math.PI]) {
    for (const s of [ay, yildiz]) l.push(boya(new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: false, curveSegments: 10 }).translate(-0.024, 0, 0.016).rotateY(y), ACIK));
    for (let i = 0; i < 28; i++) l.push(boya(new THREE.OctahedronGeometry(0.0085).translate(Math.cos((i / 28) * Math.PI * 2) * 0.158, Math.sin((i / 28) * Math.PI * 2) * 0.158, 0.02).rotateY(y), i % 2 ? KOYU : ACIK));
  }
  // Kurdele: iki kulak, düğüm, iki uç
  for (const s of [-1, 1]) {
    l.push(boya(new THREE.TorusGeometry(0.045, 0.014, 5, 12).scale(1.35, 0.8, 1.6).rotateZ(s * 0.35).translate(s * 0.062, 0.262, 0), 0xb3121c));
    l.push(boya(new THREE.BoxGeometry(0.03, 0.12, 0.012).rotateZ(s * 0.42).translate(s * 0.045, 0.2, 0.034), 0x9c0f18));
  }
  l.push(boya(new THREE.SphereGeometry(0.024, 8, 6).translate(0, 0.256, 0), 0x8c0c14));
  return kat(l.map((g) => (g.deleteAttribute('uv'), g)));
}
export const altinMat = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.82, roughness: 0.27, envMapIntensity: 1.5, emissive: 0x4a2c04, emissiveIntensity: 0.6 });

/** Beyaz peynir kalıbı: kenarı yumuşak, gözenekli; bir dilimi ayrılmış */
export function peynirGeo(): G {
  const blok = (w: number, h: number, d: number) => {
    const g = new THREE.BoxGeometry(w, h, d, 7, 4, 7);
    const p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const v = [p.getX(i) / (w / 2), p.getY(i) / (h / 2), p.getZ(i) / (d / 2)];
      // Köşeleri yuvarlar
      const k = 1 - 0.055 * Math.max(0, v[0] ** 2 + v[1] ** 2 + v[2] ** 2 - 1.6);
      p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k);
    }
    g.computeVertexNormals();
    return boya(g, 0xece2c6, (_, y) => 0.84 + (y / h) * 0.3);
  };
  const l = [blok(0.3, 0.24, 0.36).translate(-0.07, 0, 0), blok(0.1, 0.24, 0.36).rotateZ(-0.3).translate(0.2, -0.01, 0)];
  // Gözenekler: iki yüzde ve üstte koyu çukur
  const G0 = [[-0.14, 0.04, 0.03], [-0.02, -0.05, 0.035], [-0.09, -0.07, 0.02], [0.02, 0.05, 0.022], [-0.17, -0.04, 0.018]];
  for (const [x, y, r] of G0) {
    for (const z of [0.178, -0.178]) l.push(boya(new THREE.SphereGeometry(r, 8, 6).scale(1, 1, 0.25).translate(x, y, z), 0xb9a67c));
    l.push(boya(new THREE.SphereGeometry(r, 8, 6).scale(1, 0.25, 1).translate(x, 0.119, y * 2.4), 0xb9a67c));
  }
  return kat(l);
}

/** İşkembe dolması (fotoğraftaki gibi): içi dolu, yarım ay biçiminde, üst kenarı dikilmiş kese */
export function iskembeGeo(): G {
  const ust = (x: number) => 0.16 - 0.9 * x * x;
  const g = new THREE.SphereGeometry(1, 34, 24);
  const p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    const kirisik = 1 + 0.055 * Math.sin(x * 7 + y * 5) * Math.sin(z * 5 + x * 4) + 0.03 * Math.sin(x * 17 + z * 9 + y * 6);
    const X = x * 0.27;
    // Yukarısı dikişe doğru incelir, aşağısı dolgun
    const sis = y > 0 ? 0.19 * (1 - 0.55 * y) : 0.19;
    p.setXYZ(i, X * kirisik, (y > 0 ? y * ust(X) : y * 0.21 - X * X * 0.5) * kirisik, z * sis * kirisik);
  }
  g.computeVertexNormals();
  let n = 0;
  const l = [boya(g, 0xd2b182, (x, y) => 0.74 + (y + 0.17) * 0.9 + 0.13 * Math.sin(x * 17 + y * 11 + 1.5 * Math.sin(y * 23)) + 0.04 * Math.sin(n++ * 7.3))];
  // Dikiş kenarı ve iplik
  const yol = Array.from({ length: 19 }, (_, i) => {
    const x = -0.252 + i * 0.028;
    return new THREE.Vector3(x, ust(x) * Math.sqrt(1 - (x / 0.27) ** 2) + 0.004, (i % 2 ? 1 : -1) * 0.009);
  });
  l.push(boya(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(yol), 36, 0.017, 6), 0xa9804f));
  return kat(l);
}
export function iskembeMat(): THREE.Material {
  const petek = (zem: string, cukur: string, kenar: string) =>
    tuval(256, 256, (c) => {
      c.fillStyle = zem;
      c.fillRect(0, 0, 256, 256);
      const w = 32;
      for (let j = -1; j < 10; j++)
        for (let i = -1; i < 9; i++) {
          const [x, y] = [(i + (j & 1) / 2) * w, (j * 256) / 9.0];
          c.beginPath();
          for (let k = 0; k < 6; k++) c.lineTo(x + Math.cos(((k + 0.5) * Math.PI) / 3) * 14, y + Math.sin(((k + 0.5) * Math.PI) / 3) * 14);
          c.closePath();
          c.fillStyle = cukur;
          c.fill();
          c.strokeStyle = kenar;
          c.lineWidth = 3;
          c.stroke();
        }
    });
  const map = petek('#fffaf0', '#f6eddd', '#fff8ea');
  const bump = petek('#ffffff', '#a0a0a0', '#d0d0d0');
  bump.colorSpace = THREE.NoColorSpace;
  for (const t of [map, bump]) t.repeat.set(4, 2.2);
  return new THREE.MeshStandardMaterial({ map, bumpMap: bump, bumpScale: 0.5, roughness: 0.42, vertexColors: true, side: THREE.DoubleSide, envMapIntensity: 0.55 });
}

/** Ayaklı reklam panosu: taş kaide, koyu kasa; afiş yüzü ayrı (view.ts). Genişlik 1.44, boy 2.6 */
export const PANO = { w: 1.22, h: 1.95, y: 1.49, z: 0.135 };
export function panoGeo(): G {
  const B = (w: number, h: number, d: number, y: number, renk: number) => boya(new THREE.BoxGeometry(w, h, d).translate(0, y, 0), renk, (_, q) => 0.8 + Math.min(0.2, q * 0.1));
  const { w, h, y } = PANO;
  const l = [B(1.5, 0.1, 0.56, 0.05, 0x77756f), B(1.36, 0.36, 0.3, 0.28, 0x3a3d40), B(1.44, 0.05, 0.3, 2.575, 0x2a2c2e), B(1.3, h + 0.1, 0.2, y, 0x202224)];
  // Çerçeve
  for (const x of [-1, 1]) l.push(boya(new THREE.BoxGeometry(0.1, h + 0.12, 0.28).translate(x * (w / 2 + 0.06), y, 0), 0x35383b));
  for (const q of [-1, 1]) l.push(boya(new THREE.BoxGeometry(w + 0.2, 0.08, 0.28).translate(0, y + q * (h / 2 + 0.03), 0), 0x35383b));
  return kat(l);
}

/** Çarşının üstüne gerilen eski branda: dikiş yerleri, yağmur lekesi, solma. Rengi köşelerden gelir */
export const brandaDoku = bir(() =>
  tuval(512, 512, (c) => {
    c.fillStyle = '#d8d2c6';
    c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 90; i++) {
      const [x, y, r] = [Math.random() * 512, Math.random() * 512, 12 + Math.random() * 90];
      const g = c.createRadialGradient(x, y, r * 0.3, x, y, r);
      const k = Math.random() < 0.65 ? '70,56,40' : '255,250,240';
      g.addColorStop(0, `rgba(${k},.13)`);
      g.addColorStop(0.85, `rgba(${k},.1)`);
      g.addColorStop(1, `rgba(${k},0)`);
      c.fillStyle = g;
      c.fillRect(x - r, y - r, r * 2, r * 2);
    }
    // Uzun kırışıklar
    for (let i = 0; i < 34; i++) {
      c.strokeStyle = i % 2 ? 'rgba(40,32,24,.13)' : 'rgba(255,255,255,.16)';
      c.lineWidth = 2 + Math.random() * 5;
      const [x, y] = [Math.random() * 512, Math.random() * 512];
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(x + (Math.random() - 0.5) * 120, y + 90, x + (Math.random() - 0.5) * 200, y + 190);
      c.stroke();
    }
    c.fillStyle = 'rgba(40,32,24,.4)';
    for (const y of [2, 172, 342]) c.fillRect(0, y, 512, 4);
    c.fillStyle = 'rgba(255,255,255,.18)';
    for (const y of [8, 178, 348]) c.fillRect(0, y, 512, 5);
  }),
);
/** Köşe rengi verilmiş branda malzemesi; güneş arkadan hafifçe süzülür */
export const brandaMat = bir(() => {
  const m = new THREE.MeshLambertMaterial({ map: brandaDoku(), vertexColors: true, side: THREE.DoubleSide, emissive: 0xffffff, emissiveIntensity: 0.62, emissiveMap: brandaDoku() });
  // Süzülen ışık bezin kendi renginde olsun
  m.onBeforeCompile = (s) => (s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance *= vColor.rgb;'));
  return m;
});

/** Eğilerek geçilen alçak branda: iki direk arasında sarkmış */
export const ortuGeo = bir(() => {
  const g = new THREE.PlaneGeometry(2.1, 1.2, 20, 10);
  const p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const [x, v] = [p.getX(i), (p.getY(i) + 0.6) / 1.2];
    const sark = (1 - (x / 1.05) ** 2) * 0.16;
    p.setXYZ(i, x, 1.24 + v * 1.16 - sark * v + 0.05 * Math.sin(x * 9) * (1 - v), 0.05 * Math.sin(x * 11 + v * 2) * (1.2 - v) + 0.16 * Math.sin(v * Math.PI));
  }
  g.computeVertexNormals();
  boya(g, 0x8f8572, (_, y) => 0.75 + (y - 1.2) * 0.25);
  const direk = [-1.03, 1.03].map((x) => boya(new THREE.CylinderGeometry(0.028, 0.034, 2.45, 7).translate(x, 1.22, 0), 0x6b543a));
  for (const d of direk) d.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(d.getAttribute('position').count * 2).fill(0.3), 2));
  return kat([g, ...direk]);
});

/** Havuz suyu: koyu, göğü yansıtan, hafif dalgalı */
export const suMat = bir(() => {
  const N = 128;
  const T = Math.PI * 2;
  const n = tuval(N, N, (c) => {
    const d = c.createImageData(N, N);
    const Y = (i: number, j: number) => {
      const [x, y] = [(i / N) * T, (j / N) * T];
      return Math.sin(x * 3 + Math.sin(y * 2) * 1.5) + Math.sin(y * 4 + Math.sin(x * 3) * 1.2) + 0.5 * Math.sin(x * 7 - y * 6);
    };
    for (let j = 0; j < N; j++)
      for (let i = 0; i < N; i++) d.data.set([128 + (Y(i - 1, j) - Y(i + 1, j)) * 90, 128 + (Y(i, j - 1) - Y(i, j + 1)) * 90, 255, 255], (j * N + i) * 4);
    c.putImageData(d, 0, 0);
  });
  n.colorSpace = THREE.NoColorSpace;
  n.repeat.set(1, 2.6);
  return new THREE.MeshStandardMaterial({ color: 0x3a5652, roughness: 0.07, normalMap: n, normalScale: new THREE.Vector2(0.24, 0.24), envMapIntensity: 1.6 });
});
export const suGeo = (w: number, l: number, y: number): G => new THREE.PlaneGeometry(w, l).rotateX(-Math.PI / 2).translate(0, y, 0);

/** Gülistan'da panolarla havuzun arasındaki yere gömülü su yolu: taş kenarı yere eş, üstünden koşulur */
export const YALAK = { en: 1.5, boy: 4.8 };
export const yalakGeo = (): G => {
  const { en, boy: l } = YALAK;
  const tas = (w: number, d: number, x: number, z: number) => boya(new THREE.BoxGeometry(w, 0.05, d).translate(x, 0.025, z), 0x9b9a94, (a, _, b) => 0.9 + 0.12 * Math.sin(Math.round(a * 4 + b * 1.7) * 2.3));
  const n = 8;
  return kat([...[-1, 1].flatMap((y) => Array.from({ length: n }, (_, i) => tas(0.17, l / n - 0.012, y * (en / 2 - 0.085), -l / 2 + ((i + 0.5) * l) / n))), ...[-1, 1].map((y) => tas(en, 0.17, 0, y * (l / 2 + 0.085)))]);
};
/** Akan suyun saati (sn) */
export const suZaman = { value: 0 };
/** Memelerden kaynayan su: [x, z, yükseklik]; y: suyun yüzü */
export function kaynakGeo(l: [number, number, number][], y: number): G {
  const r: G[] = [];
  for (const [x, z, h] of l)
    for (let i = 0; i < 6; i++) {
      // Ortadan yükselip kenara dökülen ince yaprak
      const g = new THREE.PlaneGeometry(1, 1, 1, 6);
      const p = g.getAttribute('position');
      const a = (i / 6) * Math.PI * 2 + x + z;
      for (let k = 0; k < p.count; k++) {
        const v = p.getY(k) + 0.5;
        const q = v * v * h * 0.55;
        const w = p.getX(k) * (0.035 + v * h * 0.34);
        p.setXYZ(k, x + Math.cos(a) * q - Math.sin(a) * w, y + h * (1 - (1.45 * v - 0.78) ** 2 / 0.61), z + Math.sin(a) * q + Math.cos(a) * w);
      }
      r.push(g);
    }
  return kat(r);
}
export const kaynakMat = bir(() => {
  const m = new THREE.MeshBasicMaterial({ color: 0xf2f8fa, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  m.defines = { USE_UV: '' };
  m.onBeforeCompile = (s) => {
    s.uniforms.suZaman = suZaman;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float suZaman;').replace('#include <map_fragment>', `
      float tel = 0.55 + 0.45 * sin(vUv.x * 19.0 + sin(vUv.y * 7.0 - suZaman * 9.0) * 1.4);
      diffuseColor.a *= (0.22 + 0.5 * tel * tel) * (0.75 + 0.25 * sin(vUv.y * 24.0 - suZaman * 17.0)) * (1.0 - 0.75 * vUv.y);`);
  };
  m.customProgramCacheKey = () => 'kaynak';
  return m;
});

// ------------------------------------------------------------------ Engeli belli eden işaretler
/**
 * Engelin yerdeki çerçevesi: kehribar çizgi, içinde hafif parıltı, iki yanında ince koyu kenar (açık taşta da kara parkede de seçilir).
 * Örneğin eni ve boyu metredir; y ölçeği görünürlüktür, 2 eklenmişse çizgi kesiklidir (altından kayılan engel).
 */
export const isaretMat = bir(() => {
  const m = new THREE.MeshBasicMaterial({ color: 0xffa51c, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, fog: false });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vYer;\nvarying vec2 vBoy;\nvarying float vGor;').replace('#include <begin_vertex>', `#include <begin_vertex>
      vBoy = vec2(length(instanceMatrix[0].xyz), length(instanceMatrix[2].xyz)) * 0.5;
      vYer = position.xz * 2.0 * vBoy;
      vGor = length(instanceMatrix[1].xyz);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vYer;\nvarying vec2 vBoy;\nvarying float vGor;').replace('#include <map_fragment>', `
      const float PAY = 0.32;
      vec2 k = abs(vYer) - (vBoy - PAY - 0.16);
      float d = length(max(k, 0.0)) + min(max(k.x, k.y), 0.0) - 0.16;
      float ince = max(fwidth(d), 0.012);
      float cizgi = 1.0 - smoothstep(0.045, 0.045 + ince, abs(d));
      float koyu = 1.0 - smoothstep(0.075, 0.075 + ince * 1.5, abs(d));
      if (vGor > 1.5) { float c = smoothstep(0.42, 0.5, abs(fract((vYer.x + vYer.y) * 2.2) - 0.5) + 0.22); cizgi *= c; koyu *= c; }
      float isi = d > 0.0 ? 0.42 * exp(-d * 9.0) * smoothstep(PAY, 0.1, d) : 0.16 + 0.3 * exp(d * 6.0);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.03, 0.02, 0.01), koyu * (1.0 - cizgi) * 0.8);
      diffuseColor.a = max(max(cizgi * 0.95, koyu * 0.55), isi) * (vGor > 1.5 ? vGor - 2.0 : vGor);`);
  };
  m.customProgramCacheKey = () => 'isaret';
  return m;
});
const belirginler = new Map<THREE.Material, THREE.Material>();
/** Engelin malzemesi: çevresinden biraz aydınlık, kenarları sıcak ışık almış kopya */
export function belirgin(m: THREE.Material): THREE.Material {
  if (!((m as THREE.MeshStandardMaterial).isMeshStandardMaterial || (m as THREE.MeshLambertMaterial).isMeshLambertMaterial) || m.transparent) return m;
  let q = belirginler.get(m);
  if (q) return q;
  q = m.clone();
  belirginler.set(m, q);
  const [kur, anahtar] = [m.onBeforeCompile, m.customProgramCacheKey()];
  if (HAFIF) {
    // Telefonda yalnız aydınlanır: yeni çizim programı derlenmez, açılış uzamaz
    (q as THREE.MeshLambertMaterial).color.multiplyScalar(1.22);
    q.onBeforeCompile = kur;
    q.customProgramCacheKey = () => anahtar;
    return q;
  }
  q.onBeforeCompile = (s, r) => {
    kur.call(m, s, r);
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `
      float kenar = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))), 2.2);
      outgoingLight = outgoingLight * 1.12 + diffuseColor.rgb * 0.1 + vec3(1.0, 0.8, 0.5) * kenar * 0.26;
      #include <opaque_fragment>`);
  };
  q.customProgramCacheKey = () => `belirgin ${anahtar}`;
  return q;
}

function ag(g: G, m: THREE.Material): THREE.Mesh {
  const q = new THREE.Mesh(g, m);
  q.castShadow = true;
  return q;
}

// ------------------------------------------------------------------ Engel eşyaları

const karpuzMat = bir(
  () =>
    new THREE.MeshStandardMaterial({
      roughness: 0.35,
      envMapIntensity: 0.8,
      map: tuval(256, 128, (c) => {
        c.fillStyle = '#7a9356';
        c.fillRect(0, 0, 256, 128);
        for (let i = 0; i < 9; i++) {
          c.strokeStyle = '#27402a';
          c.lineWidth = 11 + (i % 3) * 3;
          c.beginPath();
          for (let y = -4; y <= 132; y += 7) c.lineTo(14 + i * 28.4 + Math.sin(y * 0.6 + i * 2) * 5, y);
          c.stroke();
        }
      }),
    }),
);
const karpuzGeo = bir(() => new THREE.SphereGeometry(0.27, 16, 11).scale(1, 1.12, 1).rotateZ(Math.PI / 2));
/** Yuvarlanan üç karpuz; çocukları döndürülür */
export function karpuzlar(): THREE.Group {
  const g = new THREE.Group();
  for (const [x, z, s] of [[-0.5, 0.1, 1], [0.08, -0.2, 1.1], [0.58, 0.22, 0.95]]) {
    const m = ag(karpuzGeo(), karpuzMat());
    m.position.set(x, 0.27 * s, z);
    m.scale.setScalar(s);
    g.add(m);
  }
  return g;
}

const kilim = bir(() =>
  tuval(256, 128, (c) => {
    c.fillStyle = '#8e1b22';
    c.fillRect(0, 0, 256, 128);
    const R = ['#e8d9b8', '#1f3357', '#d39a2c', '#2f6a55'];
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 2; j++)
        for (let k = 3; k > 0; k--) {
          const [x, y, r] = [32 + i * 64, 32 + j * 64, k * 9];
          c.fillStyle = R[(i + j + k) % 4];
          c.beginPath();
          c.moveTo(x - r, y);
          c.lineTo(x, y - r);
          c.lineTo(x + r, y);
          c.lineTo(x, y + r);
          c.fill();
        }
    c.fillStyle = '#e8d9b8';
    for (const y of [0, 62, 124]) c.fillRect(0, y, 256, 4);
  }),
);
export function hali(): THREE.Group {
  const g = new THREE.Group();
  const t = kilim().clone();
  t.repeat.set(2, 3);
  t.rotation = Math.PI / 2;
  const m = ag(new THREE.CylinderGeometry(0.19, 0.19, 3.3, 16, 1, true).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 }));
  g.add(m);
  // Rulonun ucu: iç içe sarım
  const uc = tuval(64, 64, (c) => {
    c.fillStyle = '#c9a877';
    c.fillRect(0, 0, 64, 64);
    c.strokeStyle = '#6d1a1f';
    c.lineWidth = 3;
    c.beginPath();
    for (let a = 0; a < 30; a += 0.3) c.lineTo(32 + Math.cos(a) * a, 32 + Math.sin(a) * a);
    c.stroke();
  });
  for (const s of [-1, 1]) g.add(ag(new THREE.CircleGeometry(0.19, 16).rotateY((s * Math.PI) / 2).translate(s * 1.65, 0, 0), new THREE.MeshStandardMaterial({ map: uc, roughness: 1 })));
  return g;
}

const BALON = [0xa83a40, 0xc9a24a, 0x4a6f94, 0x5d8562, 0xb98a98, 0xd8d3c8, 0x6d6a80];
const balonGeo = bir(() => {
  const l: G[] = [];
  const el = new THREE.Vector3(0.28, 1.25, 0);
  for (let i = 0; i < 15; i++) {
    const a = i * 2.4;
    const r = 0.16 * Math.sqrt(i) * 1.05;
    const [x, y, z] = [0.1 + Math.cos(a) * r, 2.95 - r * r * 0.9 + (i % 3) * 0.12, Math.sin(a) * r];
    l.push(boya(new THREE.SphereGeometry(0.2, 10, 8).scale(1, 1.18, 1).translate(x, y, z), BALON[i % BALON.length]));
    const u = new THREE.Vector3(x, y - 0.23, z);
    const ip = new THREE.CylinderGeometry(0.004, 0.004, u.distanceTo(el), 3).translate(0, u.distanceTo(el) / 2, 0);
    ip.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), u.clone().sub(el).normalize())).translate(el.x, el.y, el.z);
    l.push(boya(ip, 0xe8e8e8));
  }
  return kat(l);
});
export const parlakMat = bir(() => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.18, envMapIntensity: 1.1 }));
export const balonlar = (): THREE.Mesh => ag(balonGeo(), parlakMat());

const simitGeo = bir(() => {
  const l: G[] = [boya(new THREE.CylinderGeometry(0.4, 0.36, 0.05, 18), 0x8a5a2e)];
  for (let k = 0; k < 3; k++)
    for (let i = 0; i < 6 - k * 2; i++) {
      const a = (i / (6 - k * 2)) * Math.PI * 2 + k;
      const r = 0.24 - k * 0.07;
      l.push(boya(new THREE.TorusGeometry(0.105, 0.034, 6, 12).rotateX(Math.PI / 2).translate(Math.cos(a) * r, 0.065 + k * 0.07, Math.sin(a) * r), 0xb8661c, (_, y) => 0.75 + ((y * 90) % 1) * 0.35));
    }
  return kat(l);
});
export const simitTepsisi = (): THREE.Mesh => ag(simitGeo(), renkli);

const topGeo = bir(() => new THREE.SphereGeometry(0.17, 14, 10));
const topMat = bir(
  () =>
    new THREE.MeshStandardMaterial({
      roughness: 0.4,
      map: tuval(128, 64, (c) => {
        c.fillStyle = '#f5f5f2';
        c.fillRect(0, 0, 128, 64);
        c.fillStyle = '#2b2d30';
        for (let i = 0; i < 4; i++) c.fillRect(i * 32, 0, 14, 64);
      }),
    }),
);
export const top = (): THREE.Mesh => ag(topGeo(), topMat());

export const mendil = (): THREE.Mesh => ag(boya(new THREE.PlaneGeometry(0.3, 0.3, 3, 3), 0xd51f2b), renkli);
export const terlik = (): THREE.Mesh => ag(kat([boya(new THREE.BoxGeometry(0.1, 0.025, 0.27), 0x7a4a22), boya(new THREE.TorusGeometry(0.055, 0.018, 5, 8, Math.PI).translate(0, 0.01, 0.05), 0x3a3f47)]), renkli);

// ------------------------------------------------------------------ Elma Sokağı

/** Mavi peynir bidonu, yan yatmış yuvarlanır */
const bidonGeo = bir(() => {
  const P = [[0.001, -0.5], [0.24, -0.5], [0.29, -0.45], [0.29, -0.2], [0.305, -0.18], [0.29, -0.16], [0.29, 0.16], [0.305, 0.18], [0.29, 0.2], [0.29, 0.4], [0.2, 0.48], [0.2, 0.5]].map(([x, y]) => new THREE.Vector2(x, y));
  return kat([
    boya(new THREE.LatheGeometry(P, 18), 0x2f5277, (x) => 0.8 + x * 0.7),
    boya(new THREE.CylinderGeometry(0.21, 0.21, 0.07, 16).translate(0, 0.53, 0), 0xe8e6e0),
    boya(new THREE.CylinderGeometry(0.293, 0.293, 0.2, 18, 1, true, 0, 2.2), 0xf0ead8),
  ]).rotateZ(Math.PI / 2);
});
export const bidon = (): THREE.Mesh => ag(bidonGeo(), parlakMat());

export function merdiven(): THREE.Mesh {
  const l = [-0.2, 0.2].map((z) => boya(new THREE.BoxGeometry(3.4, 0.07, 0.045).translate(0, 0, z), 0xc79a5a));
  for (let i = 0; i < 10; i++) l.push(boya(new THREE.CylinderGeometry(0.018, 0.018, 0.4, 6).rotateX(Math.PI / 2).translate(-1.5 + i * 0.333, 0, 0), 0xa87a40));
  return ag(kat(l), renkli);
}

/** Hamalın sırtındaki çuval */
const yukGeo = bir(() => {
  const g = new THREE.CapsuleGeometry(0.3, 0.42, 5, 12);
  const p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * (1 + 0.1 * Math.sin(p.getY(i) * 9)));
  g.computeVertexNormals();
  return kat([boya(g.scale(1.15, 1, 0.75), 0xbfa574, (x, y) => 0.75 + 0.2 * Math.sin(x * 60) * Math.sin(y * 60) + 0.15), boya(new THREE.TorusGeometry(0.1, 0.03, 5, 10).rotateX(Math.PI / 2).translate(0, 0.5, 0), 0x7a5a30)]);
});
export const yuk = (): THREE.Mesh => ag(yukGeo(), renkli);

/** Yer yıkayanın çekçeği ve kovası */
export const cekcek = (): THREE.Mesh => ag(kat([boya(new THREE.CylinderGeometry(0.014, 0.014, 1.5, 6).translate(0, 0.75, 0), 0x9a7a50), boya(new THREE.BoxGeometry(0.62, 0.07, 0.05).translate(0, 0.035, 0), 0x22262a)]), renkli);
export const kova = (): THREE.Mesh => ag(kat([boya(new THREE.CylinderGeometry(0.17, 0.13, 0.3, 14, 1, true).translate(0, 0.15, 0), 0x565b5f), boya(new THREE.CircleGeometry(0.16, 14).rotateX(-Math.PI / 2).translate(0, 0.25, 0), 0x9fc4cc)]), renkli);

/** Sarman kedi: gövde ve dört bacak ayrı, +x'e koşar */
export function kedi(): THREE.Group {
  const S = (x: number) => 0.72 + 0.35 * (Math.sin(x * 42) > 0.1 ? 1 : 0);
  const g = new THREE.Group();
  const T = 0xb9824a;
  const kuyruk = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-0.2, 0.3, 0], [-0.34, 0.38, 0], [-0.4, 0.54, 0], [-0.35, 0.66, 0]].map(([x, y, z]) => new THREE.Vector3(x, y, z))), 10, 0.022, 6);
  g.add(
    ag(
      kat([
        boya(new THREE.CapsuleGeometry(0.085, 0.26, 4, 10).rotateZ(Math.PI / 2).translate(0, 0.27, 0), T, S),
        boya(new THREE.SphereGeometry(0.085, 10, 8).translate(0.25, 0.36, 0), T, (_, y) => 0.8 + (y - 0.28) * 1.5),
        boya(new THREE.SphereGeometry(0.04, 8, 6).translate(0.32, 0.335, 0), 0xf6efe2),
        ...[-1, 1].map((z) => boya(new THREE.ConeGeometry(0.032, 0.07, 4).translate(0.24, 0.45, z * 0.05), 0xa06c3a)),
        ...[-1, 1].map((z) => boya(new THREE.SphereGeometry(0.012, 5, 4).translate(0.318, 0.375, z * 0.035), 0x16210f)),
        boya(kuyruk, T, (_, y) => S(y)),
        // Ağzında kaptığı peynir
        boya(new THREE.BoxGeometry(0.07, 0.05, 0.13).translate(0.37, 0.31, 0), 0xfbf3da),
      ]),
      renkli,
    ),
  );
  for (const [x, z] of [[0.14, 0.05], [0.14, -0.05], [-0.14, 0.05], [-0.14, -0.05]]) {
    const b = ag(boya(new THREE.CapsuleGeometry(0.024, 0.17, 3, 6).translate(0, -0.1, 0), x > 0 ? 0xf0e4d0 : T), renkli);
    b.position.set(x, 0.23, z);
    g.add(b);
  }
  return g;
}

// ------------------------------------------------------------------ Güçler

export function nazar(): THREE.Mesh {
  const t = tuval(128, 128, (c) => {
    c.fillStyle = '#123a9c';
    c.fillRect(0, 0, 128, 128);
    for (const [r, k] of [[43, '#f4f7fa'], [29, '#55b4ec'], [15, '#0b0f1c']] as const) {
      c.fillStyle = k;
      c.beginPath();
      c.arc(64, 64, r, 0, 7);
      c.fill();
    }
  });
  const yuz = new THREE.MeshStandardMaterial({ map: t, roughness: 0.08, envMapIntensity: 1.2 });
  const m = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.09, 28).rotateY(Math.PI / 2).rotateX(Math.PI / 2), [new THREE.MeshStandardMaterial({ color: 0x123a9c, roughness: 0.08 }), yuz, yuz]);
  m.castShadow = true;
  return m;
}

export function sepet(ic: G = gulGeo(), olc = 0.5): THREE.Group {
  const t = tuval(64, 64, (c) => {
    c.fillStyle = '#b07a3c';
    c.fillRect(0, 0, 64, 64);
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 8; j++) {
        c.fillStyle = (i + j) % 2 ? '#8a5624' : '#cb9750';
        c.fillRect(i * 8 + 1, j * 8 + 1, 7, 6);
      }
  });
  t.repeat.set(4, 1);
  const g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.9, side: THREE.DoubleSide });
  g.add(ag(new THREE.CylinderGeometry(0.29, 0.2, 0.26, 18, 1, true), m), ag(new THREE.TorusGeometry(0.27, 0.022, 6, 16, Math.PI).translate(0, 0.1, 0), m));
  for (let i = 0; i < 6; i++) {
    const r = ag(ic, renkli);
    r.position.set(Math.cos(i * 1.2) * (i ? 0.15 : 0), 0.13, Math.sin(i * 1.2) * (i ? 0.15 : 0));
    r.scale.setScalar(olc);
    g.add(r);
  }
  return g;
}

export function davul(): THREE.Group {
  const kasnak = tuval(256, 64, (c) => {
    c.fillStyle = '#a3161c';
    c.fillRect(0, 0, 256, 64);
    c.strokeStyle = '#f0e2c0';
    c.lineWidth = 4;
    c.beginPath();
    for (let i = 0; i <= 16; i++) c.lineTo(i * 16, i % 2 ? 6 : 58);
    c.stroke();
    c.fillStyle = '#d9a42e';
    c.fillRect(0, 0, 256, 6);
    c.fillRect(0, 58, 256, 6);
  });
  const deri = new THREE.MeshStandardMaterial({ color: 0xf0e3c6, roughness: 0.7 });
  const g = new THREE.Group();
  const m = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.32, 24).rotateX(Math.PI / 2), [new THREE.MeshStandardMaterial({ map: kasnak, roughness: 0.5 }), deri, deri]);
  m.castShadow = true;
  const tok = ag(boya(new THREE.CapsuleGeometry(0.03, 0.4, 3, 6).rotateZ(0.7).translate(0.16, 0.1, 0.24), 0x7a4a22), renkli);
  g.add(m, tok);
  return g;
}
