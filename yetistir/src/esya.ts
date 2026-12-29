/** Küçük eşyalar: çay, altın, engel levhaları, balya, davul, sepet, reklam panosu, havuz suyu. Hepsi oyun açılırken üretilir. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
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
/** Toplananın malzemesi: engellerden ve yoldan daha parlak, ışığı kendinden */
export function malMat(m: THREE.MeshStandardMaterial = renkli): THREE.MeshStandardMaterial {
  const q = m.clone();
  [q.roughness, q.envMapIntensity] = [0.3, 1.2];
  // Telefonda yalnız aydınlanır: yeni çizim programı derlenmez
  if (HAFIF) q.color.multiplyScalar(1.35);
  else {
    q.onBeforeCompile = (s) => {
      s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `
      float kenar = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))), 2.0);
      outgoingLight = outgoingLight * 1.15 + diffuseColor.rgb * (0.22 + kenar * 0.35);
      #include <opaque_fragment>`);
    };
    q.customProgramCacheKey = () => 'mal';
  }
  return q;
}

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

/** İnce belli bardakta tavşan kanı çay: altında kırmızı benekli tabak, yanında şeker ve kaşık. Ortası bardağın ortasıdır */
export function cayGeo(): G {
  const [y0, o] = [-0.29, 1.6];
  // Bardağın kesiti: dip geniş, bel ince, ağız açık
  const P: [number, number][] = [[0, 0.03], [0.085, 0.03], [0.108, 0.07], [0.1, 0.12], [0.074, 0.18], [0.08, 0.23], [0.104, 0.285]];
  const don = (p: [number, number][], h: number, f?: (x: number, y: number, z: number) => number) => boya(new THREE.LatheGeometry(p.map(([a, b]) => new THREE.Vector2(a, b)), 16), h, f);
  const l: G[] = [
    don([[0, 0.012], [0.11, 0.012], [0.2, 0.045], [0.205, 0.052], [0.11, 0.026], [0, 0.026]], 0xffffff),
    don([[0.168, 0.0365], [0.206, 0.054]], 0xd8202c),
    // Çay: güneşi arkadan almış gibi, üstü açık dibi koyu
    don(P, 0x8c1a08, (x, y, z) => 0.6 + y * 1.5 + 0.5 * Math.max(0, Math.sin(Math.atan2(z, x) * 2 + 0.6)) ** 3),
    boya(new THREE.CircleGeometry(0.102, 16).rotateX(-Math.PI / 2).translate(0, 0.284, 0), 0xa8300c),
    // Çayın üstünde kalan cam ve ağzındaki yaldız
    don([[0.105, 0.286], [0.124, 0.352], [0.117, 0.352], [0.099, 0.288]], 0xdcecf0),
    boya(new THREE.TorusGeometry(0.121, 0.006, 5, 18).rotateX(Math.PI / 2).translate(0, 0.353, 0), 0xf2c94a),
    boya(new THREE.BoxGeometry(0.045, 0.032, 0.045).rotateY(0.4).translate(0.15, 0.062, 0.05), 0xffffff),
    boya(new THREE.BoxGeometry(0.16, 0.008, 0.016).rotateY(-0.7).translate(-0.1, 0.05, 0.13), 0xc9d0d3),
  ];
  return kat(l.map((g) => g.translate(0, y0 / o, 0).scale(o, o, o)));
}
/** Kahveci askısı: üç kollu tutamağı olan pirinç tepside dolu bardaklar */
export function cayAskisi(): THREE.Group {
  const l: G[] = [boya(new THREE.CylinderGeometry(0.31, 0.29, 0.03, 22), 0xd9a83a), boya(new THREE.TorusGeometry(0.31, 0.018, 6, 24).rotateX(Math.PI / 2).translate(0, 0.02, 0), 0xf2cf6a)];
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.5;
    l.push(boya(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.3, 0.02], [0.26, 0.28], [0.03, 0.5]].map(([r, y]) => new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r))), 8, 0.011, 5), 0xc9952e));
  }
  l.push(boya(new THREE.TorusGeometry(0.045, 0.012, 5, 12).translate(0, 0.54, 0), 0xc9952e));
  const c = cayGeo().scale(0.62, 0.62, 0.62);
  for (let i = 0; i < 5; i++) l.push(c.clone().translate(Math.cos(i * 1.257) * 0.18, 0.21, Math.sin(i * 1.257) * 0.18));
  return new THREE.Group().add(ag(kat(l), renkli));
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

// ------------------------------------------------------------------ Bir bakışta anlaşılan işaretler: kırmızı-beyaz levha = atla, sarı-siyah kapı = eğil

const kutu = (w: number, h: number, d: number, x: number, y: number, z: number, renk: number): G => boya(new THREE.BoxGeometry(w, h, d).translate(x, y, z), renk);
export const [KIRMIZI, BEYAZ, SARI, SIYAH, MAVI] = [0xd01f1c, 0xf6f2e8, 0xf2b705, 0x191a1c, 0x1550b4];
/** Eğik çizgili levha; ön yüzü +z'ye bakar */
export function cizgili(w: number, h: number, d: number, x: number, y: number, z: number, n: number, a: number, b: number): G {
  const l: G[] = [kutu(w, h, d, x, y, z, b)];
  const en = w / n;
  for (let i = -1; i < n; i += 2) {
    // Paralelkenar, levhanın kenarlarında kesilir
    const kes = (q: number) => Math.max(0, Math.min(w, q)) - w / 2 + x;
    const [x0, x1] = [i * en, (i + 1) * en];
    if (x1 + en * 0.8 <= 0) continue;
    const [y0, y1, z1] = [y - h / 2, y + h / 2, z + d / 2 + 0.004];
    const g = new THREE.BufferGeometry();
    const p = [kes(x0), y0, z1, kes(x1), y0, z1, kes(x1 + en * 0.8), y1, z1, kes(x0), y0, z1, kes(x1 + en * 0.8), y1, z1, kes(x0 + en * 0.8), y1, z1];
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(p.map((_, k) => (k % 3 === 2 ? 1 : 0))), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(12), 2));
    l.push(boya(g, a));
  }
  return kat(l);
}
/** Atlanacak engelin önündeki kırmızı-beyaz levha */
const levha = (renk: number): G => kat([cizgili(2.0, 0.24, 0.07, 0, 0.17, 0.42, 9, renk, BEYAZ), kutu(2.0, 0.05, 0.1, 0, 0.025, 0.42, 0x33363a)]);
export const atlaLevha = bir(() => levha(KIRMIZI));
/** Çay, 72 parası ve gelincik kırmızıdır: onların yerinde levha mavi-beyaz olur, karışmaz */
export const maviLevha = bir(() => levha(MAVI));
/** Altından geçilen kapının iki kalın direği ve alt kirişi: açıklığı 1,2 m */
export const kapiGeo = bir((): G => {
  const l: G[] = [cizgili(2.24, 0.17, 0.16, 0, 1.32, 0, 13, SIYAH, SARI), kutu(2.24, 0.12, 0.14, 0, 2.72, 0, SIYAH)];
  for (const x of [-1.05, 1.05]) {
    for (let i = 0; i < 7; i++) l.push(kutu(0.17, 0.4, 0.17, x, 0.2 + i * 0.4, 0, i % 2 ? SIYAH : SARI));
    l.push(kutu(0.3, 0.09, 0.62, x, 0.045, 0, 0x33363a));
  }
  return kat(l);
});
/** Çarşının kapısı: iki direğe gerilmiş çizgili tente */
export const tenteKapi = bir((): G => {
  const l: G[] = [];
  const N = 8;
  for (let i = 0; i < N; i++) {
    const w = 1.96 / N;
    const g = new THREE.PlaneGeometry(w, 1.2, 3, 8).translate(-0.98 + (i + 0.5) * w, 2.02, 0);
    const p = g.getAttribute('position');
    for (let k = 0; k < p.count; k++) p.setZ(k, 0.06 * Math.sin(p.getX(k) * 13) * (2.6 - p.getY(k)) + 0.14 * Math.sin(((p.getY(k) - 1.4) / 1.2) * Math.PI));
    g.computeVertexNormals();
    l.push(boya(g, i % 2 ? 0xefe6d2 : 0x1f6f78));
  }
  return kat(l);
});
/** Yığına dayanmış kalas rampa: alçak ucu koşana (+z) bakar */
export const kalasRampa = bir((): G => {
  const [boy, h0, h1] = [5.4, 0.05, 1.46];
  const egim = Math.atan2(h1 - h0, boy);
  const l: G[] = [];
  const uz = Math.hypot(boy, h1 - h0);
  const yatir = (g: G) => g.rotateX(egim).translate(0, (h0 + h1) / 2 - 0.05, 0);
  for (let i = 0; i < 6; i++) l.push(yatir(kutu(0.285, 0.09, uz, -0.75 + i * 0.3, 0, 0, [0xb98a52, 0xa87a45, 0xc79a62][i % 3])));
  for (const x of [-0.95, 0.95]) for (let i = 0; i < 10; i++) l.push(yatir(kutu(0.12, 0.17, uz / 10, x, 0.02, (i - 4.5) * (uz / 10), i % 2 ? KIRMIZI : BEYAZ)));
  // Yukarı gösteren sarı oklar
  for (let i = 0; i < 4; i++)
    for (const y of [-1, 1]) l.push(yatir(boya(new THREE.BoxGeometry(0.62, 0.03, 0.17).rotateY(y * -0.62).translate(y * 0.24, 0.055, 1.9 - i * 1.2), SARI)));
  // Ayaklar
  for (const [z, h] of [[-0.6, 0.86], [-2.3, 1.3]]) for (const x of [-0.8, 0.8]) l.push(kutu(0.12, h, 0.12, x, h / 2, z, 0x6b4f30));
  return kat(l);
});
/** Petrol borusu kapısı: iki kalın turuncu boru, flanşları koyu */
export const boruKapi = bir((): G => {
  const l: G[] = [];
  for (const y of [1.68, 2.3]) {
    l.push(boya(new THREE.CylinderGeometry(0.21, 0.21, 2.5, 16).rotateZ(Math.PI / 2).translate(0, y, 0), 0xe8641a, (_, q) => 0.78 + (q - y) * 1.1));
    for (const x of [-0.62, 0, 0.62]) l.push(boya(new THREE.CylinderGeometry(0.28, 0.28, 0.09, 16).rotateZ(Math.PI / 2).translate(x, y, 0), 0x2b2f33));
  }
  return kat(l);
});
const yuvarla = (w: number, h: number, d: number, x: number, y: number, z: number, renk: number): G => boya(new RoundedBoxGeometry(w, h, d, 1, Math.min(w, h, d) * 0.13).translate(x, y, z), renk);
const samanMat = bir(() => new THREE.MeshStandardMaterial({
  vertexColors: true, roughness: 0.95, envMapIntensity: 0.4,
  map: tuval(128, 128, (c) => {
    c.fillStyle = '#e6d3a0';
    c.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 900; i++) {
      const [x, y] = [(i * 73.7) % 128, (i * 41.3 + (i % 7) * 9) % 128];
      c.strokeStyle = ['#8f6f30', '#fff2c8', '#b8934a', '#cfae66'][i % 4];
      c.lineWidth = 0.8 + (i % 3) * 0.4;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + 9 + (i % 9), y + ((i * 13) % 9) - 4);
      c.stroke();
    }
    // Balyanın ipleri
    c.fillStyle = '#5b4a2a';
    for (const x of [34, 92]) c.fillRect(x, 0, 3, 128);
  }),
}));
/** Üst üste dizilmiş saman balyaları: üstünde koşulur */
export const balya = (): THREE.Mesh => ag(balyaGeo(), samanMat());
const balyaGeo = bir((): G => {
  const l: G[] = [];
  for (let k = 0; k < 3; k++)
    for (let i = 0; i < 4; i++)
      for (const s of [-1, 1]) {
        const n = k * 7 + i * 3 + s;
        l.push(yuvarla(0.93, 0.49, 1.15, s * 0.475 + (n % 3) * 0.012, 0.25 + k * 0.5, -1.76 + i * 1.175 + (n % 2) * 0.02, [0xf0cf7a, 0xe2bb5e, 0xf6dc94][Math.abs(n) % 3]));
      }
  return kat(l);
});
export const renkliAg = (g: G): THREE.Mesh => ag(g, renkli);

// ------------------------------------------------------------------ Engel eşyaları

function ag(g: G, m: THREE.Material): THREE.Mesh {
  const q = new THREE.Mesh(g, m);
  q.castShadow = true;
  return q;
}

export const parlakMat = bir(() => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.18, envMapIntensity: 1.1 }));
export const terlik = (): THREE.Mesh => ag(kat([boya(new THREE.BoxGeometry(0.1, 0.025, 0.27), 0x7a4a22), boya(new THREE.TorusGeometry(0.055, 0.018, 5, 8, Math.PI).translate(0, 0.01, 0.05), 0x3a3f47)]), renkli);

// ------------------------------------------------------------------ Elma Sokağı

// ------------------------------------------------------------------ Güçler

export function sepet(ic: G, olc = 0.5, mat: THREE.Material = renkli): THREE.Group {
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
    const r = ag(ic, mat);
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
