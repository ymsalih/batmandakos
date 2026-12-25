/**
 * Atatürk Bulvarı ile Turgut Özal'ın arasındaki dörtyol: ortada fıskiyeli havuz, çevresinde kıvrık beyaz ışık direkleri,
 * dönen arabalar (referans/dortyol.jpg). Koşulan yol adanın sağından dümdüz geçer. Ölçüler m; yerel eksen: x yana, -z ileri, ortası (0,0,0).
 */
import * as THREE from 'three';
import { yerMat } from './hazir.ts';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { YOL, doku, isikMat } from './bulvar.ts';

type G = THREE.BufferGeometry;
/** q: Turgut Özal'ın başından ortasına, x: ortasının yanı; ada: adanın yarıçapı, tur: arabaların döndüğü halka, yol: asfaltın yarıçapı, meydan: açıklığın boyu */
export const DORTYOL = { q: 30, x: -19, ada: 10, tur: 11.7, yol: 22.5, meydan: 60, sol: -46 };

const boya = (g: G, renk: number): G => {
  const q = g.index ? g.toNonIndexed() : g;
  q.deleteAttribute('uv');
  const c = new THREE.Color(renk);
  q.setAttribute('color', new THREE.BufferAttribute(new Float32Array(q.getAttribute('position').count * 3).map((_, i) => [c.r, c.g, c.b][i % 3]), 3));
  return q;
};
const yat = (g: G, y: number): G => g.rotateX(-Math.PI / 2).translate(0, y, 0);

/** Karşıdan gelen araç adanın öbür yanından dolanır. d: ortaya uzaklık (yol boyunca), serit: 0–2 */
export function dolan(serit: number, d: number): { x: number; a: number } {
  const X = (q: number) => {
    const u = Math.min(1, Math.abs(q) / 28);
    return YOL.karsi[serit] + (DORTYOL.x - 15.4 - serit * 2.4 - YOL.karsi[serit]) * Math.cos((u * Math.PI) / 2) ** 2;
  };
  return { x: X(d), a: Math.atan(X(d + 0.5) - X(d - 0.5)) };
}

const TEPE = `attribute vec3 hiz; attribute vec4 huy; uniform float t, ak, oran; varying vec4 c;
void main(){
  // huy: başlangıç anı, renk evresi, nabız evresi, tane boyu
  float k=.8+.2*sin(t*.9+huy.z); vec3 v=hiz*vec3(sqrt(k),sqrt(k),sqrt(k));
  float T=2.*v.y/9.; float s=fract(t/T+huy.x)*T;
  vec3 p=position+v*s+vec3(0.,-4.5*s*s,0.);
  vec4 m=modelViewMatrix*vec4(p,1.);
  gl_Position=projectionMatrix*m;
  gl_PointSize=min(26.,huy.w*oran/-m.z);
  float e=t*.35+huy.y; vec3 r=mix(mix(vec3(.12,.36,1.),vec3(.62,.2,1.),.5+.5*sin(e)),vec3(.1,.95,.62),smoothstep(.55,1.,sin(e*.7+2.)));
  c=vec4(mix(vec3(.93,.97,1.),r*1.05+.1,ak),(.42+.1*ak)*smoothstep(0.,.06,s/T)*smoothstep(1.,.8,s/T)*smoothstep(235.,120.,-m.z));
}`;
const PARCA = `uniform float ak; varying vec4 c;
void main(){
  float d=length(gl_PointCoord-.5); float a=c.a*smoothstep(.5,.12,d);
  gl_FragColor=vec4(c.rgb*a,a*(1.-.85*ak));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

/** Fıskiyenin taneleri: ortada yüksek tek, çevresinde dik sıra, kenardan içeri kavisli sıra. Bütün hareket ekran kartında */
function fiskiye(oran: number): THREE.Points<G, THREE.ShaderMaterial> {
  const [p, v, h]: number[][] = [[], [], []];
  const R = (() => { let a = 7; return () => (a = (a * 16807) % 2147483647) / 2147483647; })();
  const ek = (n: number, x: number, z: number, vx: number, vy: number, vz: number, renk: number, nabiz: number, sac: number, boy: number) => {
    for (let i = 0; i < n; i++) {
      p.push(x + (R() - 0.5) * 0.1, 0.62, z + (R() - 0.5) * 0.1);
      v.push(vx + (R() - 0.5) * sac, vy * (0.9 + R() * 0.12), vz + (R() - 0.5) * sac);
      h.push(R(), renk + R() * 0.25, nabiz, boy * (0.6 + R() * 0.7));
    }
  };
  ek(820, 0, 0, 0, 12.4, 0, 0, 0, 0.75, 0.2);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ek(150, Math.cos(a) * 2.5, Math.sin(a) * 2.5, 0, 8.6, 0, 1.6 + (i % 2) * 1.7, i * 0.8, 0.4, 0.15);
  }
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    ek(80, Math.cos(a) * 5.7, Math.sin(a) * 5.7, -Math.cos(a) * 1.75, 6.3, -Math.sin(a) * 1.75, 3 + (i % 3) * 1.3, 2 + i * 0.5, 0.2, 0.13);
  }
  const g = new THREE.BufferGeometry();
  for (const [ad, l, n] of [['position', p, 3], ['hiz', v, 3], ['huy', h, 4]] as const) g.setAttribute(ad, new THREE.Float32BufferAttribute(l, n));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, ak: { value: 0 }, oran: { value: oran } }, vertexShader: TEPE, fragmentShader: PARCA, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }));
  m.frustumCulled = false;
  m.renderOrder = 4;
  return m;
}

/** Düz asfalt ve meydan taşı */
function zeminler(aniso: number): Record<'asfalt' | 'tas', THREE.CanvasTexture> {
  const yap = (ad: string, ciz: (c: CanvasRenderingContext2D) => void) => {
    const t = doku(ad, 512, 512, ciz, aniso);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  };
  return {
    asfalt: yap('meydan_asfalt', (c) => {
      c.fillStyle = '#46474b';
      c.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 9000; i++) {
        const g = 50 + Math.random() * 56;
        c.fillStyle = `rgba(${g},${g},${g + 3},.42)`;
        c.fillRect(Math.random() * 512, Math.random() * 512, 3, 3);
      }
    }),
    tas: yap('meydan_tas', (c) => {
      c.fillStyle = '#77746f';
      c.fillRect(0, 0, 512, 512);
      for (let y = 0; y < 8; y++)
        for (let x = 0; x < 8; x++) {
          const g = 122 + ((x * 37 + y * 59) % 28);
          c.fillStyle = `rgb(${g},${g - 3},${g - 8})`;
          c.fillRect(x * 64 + 1, y * 64 + 1, 62, 62);
        }
    }),
  };
}

export interface Dortyol {
  kok: THREE.Group;
  /** t sn, ak: 0 gündüz – 1 akşam; oran: ekranın piksel boyu (tane büyüklüğü için) */
  guncelle(t: number, ak: number, oran: number): void;
}
/** Adım adım kurulur: koşarken arkada hazırlandığı için her yield bir ara verir */
export function* dortyol(aniso: number, duz: THREE.Material, su: THREE.Material, cimen: THREE.Material): Generator<void, Dortyol> {
  const kok = new THREE.Group();
  const { q, x: X, ada, yol, meydan, sol } = DORTYOL;
  const z = zeminler(aniso);
  const isiklar: { m: THREE.MeshBasicMaterial; c: THREE.Color }[] = [];
  const isik = (renk: number, guc: number, tur?: 'yuvarlak' | 'uzun') => {
    const m = isikMat(renk, guc, tur);
    isiklar.push({ m, c: m.color.clone() });
    return m;
  };
  const ekle = (g: G, m: THREE.Material, golge = false): THREE.Mesh => {
    const f = new THREE.Mesh(g, m);
    f.receiveShadow = !(m as THREE.MeshBasicMaterial).isMeshBasicMaterial;
    f.castShadow = golge;
    if (m.transparent) f.renderOrder = 2;
    kok.add(f);
    return f;
  };
  /** Yatık yüz; kaplama 4 m'de bir yinelenir */
  const yer = (g: G, y: number): G => {
    yat(g, y);
    const [p, uv] = [g.getAttribute('position'), g.getAttribute('uv')];
    for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / 4, p.getZ(i) / 4);
    return g;
  };
  const dik = (x0: number, x1: number, q0: number, q1: number, y: number) => yer(new THREE.PlaneGeometry(x1 - x0, q1 - q0).translate((x0 + x1) / 2 - X, (q0 + q1) / 2 - q, 0), y);
  const asfalt = yerMat({ map: z.asfalt, roughness: 0.5, envMapIntensity: 0.5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  const tas = new THREE.MeshLambertMaterial({ map: z.tas, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
  // Meydan taşı solda; sağda ara sokağın iki kaldırımı
  ekle(mergeGeometries([dik(sol - 60, YOL.sol, 0, meydan, 0.002), dik(YOL.sag, 75, 18, 42, 0.002)])!, tas);
  ekle(mergeGeometries([yer(new THREE.CircleGeometry(yol, 72), 0.016), dik(YOL.kenar - 0.4, 75, 23, 37, 0.014), dik(sol - 60, X - 15, 22, 38, 0.014)])!, asfalt);
  yield;
  // Çizgiler: ada çevresinde düz, dönüş halkasında kesik; ara sokakların ortası
  const cizgi: G[] = [new THREE.RingGeometry(ada + 0.35, ada + 0.47, 72)];
  for (let i = 0; i < 26; i++) cizgi.push(new THREE.RingGeometry(16.1, 16.24, 6, 1, (i / 26) * Math.PI * 2, 0.13));
  for (let x = 6; x < 70; x += 6) cizgi.push(new THREE.PlaneGeometry(3, 0.12).translate(x - X, 0, 0));
  for (let x = -44; x > -100; x -= 6) cizgi.push(new THREE.PlaneGeometry(3, 0.12).translate(x - X, 0, 0));
  ekle(mergeGeometries(cizgi.map((g) => boya(yat(g.toNonIndexed(), 0.022), 0xc9c7be)))!, Object.assign(duz.clone(), { polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }));

  yield;
  // Ada: siyah-beyaz bordür, çimen, şimşir halkası, havuz
  const l: G[] = [];
  for (let i = 0; i < 48; i++) l.push(boya(new THREE.CylinderGeometry(ada, ada + 0.06, 0.24, 2, 1, true, (i / 48) * Math.PI * 2, Math.PI / 24).translate(0, 0.12, 0), i % 2 ? 0x2b2d30 : 0xcfcbc0));
  l.push(boya(yat(new THREE.RingGeometry(ada - 0.35, ada, 64), 0.24), 0xb4b0a7), boya(yat(new THREE.RingGeometry(6.5, 7.6, 64), 0.25), 0x9d978c));
  l.push(boya(new THREE.CylinderGeometry(6.5, 6.6, 0.62, 56, 1, true).translate(0, 0.31, 0), 0xa9a498), boya(new THREE.CylinderGeometry(6.12, 6.12, 0.5, 56, 1, true).scale(-1, 1, 1).translate(0, 0.38, 0), 0x47707c), boya(yat(new THREE.RingGeometry(6.1, 6.62, 56), 0.63), 0xc4bfb3));
  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * Math.PI * 2;
    if (i % 8 === 0) continue;
    l.push(boya(new THREE.IcosahedronGeometry(0.34, 1).scale(1, 0.85 + (i % 3) * 0.08, 1).translate(Math.cos(a) * 9.05, 0.46, Math.sin(a) * 9.05), [0x3f5a30, 0x4a6637, 0x37502b][i % 3]));
  }
  yield;
  // Fıskiye memeleri
  for (const [n, r] of [[1, 0], [8, 2.5], [24, 5.7]]) for (let i = 0; i < n; i++) l.push(boya(new THREE.CylinderGeometry(0.03, 0.06, 0.2, 6).translate(Math.cos((i / n) * Math.PI * 2) * r, 0.55, Math.sin((i / n) * Math.PI * 2) * r), 0x6d7276));
  ekle(mergeGeometries(l)!, duz, true);
  const c = new THREE.RingGeometry(7.6, ada - 0.35, 64);
  yer(c, 0.235);
  ekle(c, cimen);
  ekle(yer(new THREE.CircleGeometry(6.12, 48), 0.5), su);

  yield;
  // Kıvrık ışık direkleri: kenardan kalkıp havuza eğilir, akşam bembeyaz yanar
  const direk = new THREE.MeshBasicMaterial({ color: 0xdfe3e6 });
  const boru: G[] = [];
  const hale: G[] = [];
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) / 8) * Math.PI * 2;
    const P = (r: number, y: number, yan: number) => new THREE.Vector3(Math.cos(a) * r - Math.sin(a) * yan, y, Math.sin(a) * r + Math.cos(a) * yan);
    const e = new THREE.CatmullRomCurve3([P(8.35, 0.2, 0), P(8.75, 2, 0.12), P(8.6, 3.9, 0.35), P(7.75, 5.5, 0.7), P(6.5, 6.35, 1.05)]);
    boru.push(new THREE.TubeGeometry(e, 18, 0.075, 7), new THREE.SphereGeometry(0.1, 8, 6).translate(...e.getPoint(1).toArray()));
    hale.push(new THREE.PlaneGeometry(2.4, 6.6).translate(0, 0, 0).applyMatrix4(new THREE.Matrix4().makeTranslation(...e.getPoint(0.5).toArray())));
  }
  ekle(mergeGeometries(boru)!, direk);
  ekle(mergeGeometries(hale)!, isik(0xbfd0ff, 0.42, 'uzun'));

  yield;
  // Havuzun rengi suya, çimene ve asfalta vurur
  const vur: THREE.MeshBasicMaterial[] = [];
  for (const [r, y, renk, guc, dx, dz] of [[7, 0.53, 0x3a6cff, 1.1, 0, 0], [4.2, 0.54, 0xa040ff, 0.9, 2.6, 1.6], [4, 0.54, 0x30e0a0, 0.7, -2.4, -2.2], [21, 0.03, 0x5a58e0, 0.36, 0, 0]] as const) {
    const m = isik(renk, guc);
    vur.push(m);
    ekle(yat(new THREE.PlaneGeometry(r * 2, r * 2), y).translate(dx, 0, dz), m);
  }
  // Fıskiyenin gövdesindeki parıltı
  const govde = isik(0x5a6cff, 0.55, 'uzun');
  ekle(mergeGeometries([new THREE.PlaneGeometry(3.4, 13).translate(0, 5.4, 0), new THREE.PlaneGeometry(13, 7).translate(0, 2.4, 0.2)])!, govde).renderOrder = 3;

  const f = fiskiye(600);
  kok.add(f);
  kok.traverse((o) => ((o.matrixAutoUpdate = false), o.updateMatrix()));
  kok.matrixAutoUpdate = true;
  kok.visible = false;
  return {
    kok,
    guncelle(t, ak, oran) {
      const u = f.material.uniforms;
      [u.t.value, u.ak.value, u.oran.value] = [t, ak, oran];
      direk.color.setRGB(0.72 + 1.3 * ak, 0.74 + 1.35 * ak, 0.76 + 1.5 * ak);
      isiklar.forEach(({ m, c }, i) => m.color.copy(c).multiplyScalar(ak * (0.86 + 0.14 * Math.sin(t * 0.9 + i * 1.7))));
    },
  };
}
