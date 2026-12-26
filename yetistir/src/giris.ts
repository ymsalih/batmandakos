/**
 * Karşılama ekranının sahnesi: koşan canlıdır, arkasındaki manzaralar oyunun kendi yerlerinden önceden çekilmiş hafif
 * resimlerdir (public/m/t/manzara_*, assets_src/gulistan/doku.mjs çeker). İlk açılışta yalnız ilk manzara iner.
 */
import * as THREE from 'three';
import { SURUM } from './hazir.ts';
import { SOKAKLAR } from './sim.ts';
import type { Sokak } from './sim.ts';

/** Kamera: [yana, yükseklik, yana bakış, yukarı bakış, görüş açısı]; bakışlar 10 m ileriye göredir */
type Kam = [number, number, number, number, number];
export interface Manzara {
  yer: Sokak['id'];
  /** Sokağın içindeki yer (m) */
  q: number;
  /** Koşanın üstüne düşen akşam (0–1) */
  ak: number;
  dik: Kam;
  yan: Kam;
}
export const MANZARA: Manzara[] = [
  { yer: 'gulistan', q: 26, ak: 0, dik: [-2.4, 1.7, -1.1, 1.5, 56], yan: [0.8, 1.7, 0.2, 1.2, 40] },
  { yer: 'ozal', q: 300, ak: 1, dik: [0, 2, -2.4, 1.6, 60], yan: [0, 2, -3.2, 1.7, 50] },
  { yer: 'stadyum', q: 715, ak: 0, dik: [0, 2.6, 0, 1, 56], yan: [0, 2.6, -0.6, 1, 38] },
  { yer: 'malabadi', q: 100, ak: 0, dik: [0, 2.2, 0, 1.2, 50], yan: [0, 2.2, -0.6, 1.2, 40] },
  { yer: 'hasankeyf', q: 300, ak: 0, dik: [0, 2.3, 1.3, 1.6, 58], yan: [0, 2.3, 1.2, 1.7, 48] },
  { yer: 'carsi', q: 120, ak: 0, dik: [0, 1.8, 0, 1, 58], yan: [0, 1.8, 0, 0.8, 48] },
];
/** Manzaranın koşu sırasındaki durağı */
export const durak = (m: Manzara): number => SOKAKLAR.findIndex((s) => s.id === m.yer);
export const manzaraAdres = (m: Manzara, dikMi: boolean): string => `${import.meta.env.BASE_URL}m/t/manzara_${m.yer}_${dikMi ? 'dik' : 'yan'}.webp${SURUM}`;

const YAKIN = 1.14;
/** Koşanın arkasındaki manzara: ağır ağır geriye çekilir (koşan ondan uzaklaşır), sıradakine yumuşakça geçer */
export class Perde {
  readonly m: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  /** Şimdi görünen manzara */
  ak = 0;
  dolu = false;
  private t = 0;
  private tOnce = 0;
  private gec = 1;

  constructor() {
    const doku = () => ({ value: null as THREE.Texture | null });
    this.m = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({
        depthTest: false,
        depthWrite: false,
        uniforms: { a: doku(), b: doku(), k: { value: 1 }, ka: { value: new THREE.Vector2(1, 1) }, kb: { value: new THREE.Vector2(1, 1) } },
        vertexShader: 'varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 1., 1.); }',
        fragmentShader: `uniform sampler2D a, b; uniform float k; uniform vec2 ka, kb; varying vec2 v;
          const vec2 O = vec2(.5, .42);
          void main() { gl_FragColor = vec4(mix(texture2D(a, (v - O) * ka + O).rgb, texture2D(b, (v - O) * kb + O).rgb, k), 1.); }`,
      }),
    );
    this.m.frustumCulled = false;
    this.m.renderOrder = -1000;
    this.m.layers.set(1);
  }

  koy(resim: HTMLImageElement | ImageBitmap, ak: number): void {
    const u = this.m.material.uniforms;
    const t = new THREE.Texture(resim as HTMLImageElement);
    t.generateMipmaps = false;
    t.minFilter = THREE.LinearFilter;
    t.needsUpdate = true;
    u.a.value?.dispose();
    u.a.value = u.b.value ?? t;
    u.b.value = t;
    this.gec = this.dolu ? 0 : 1;
    this.tOnce = this.t;
    this.t = 0;
    this.ak = ak;
    this.dolu = true;
  }

  guncelle(dt: number, oran: number): void {
    this.t += dt;
    this.tOnce += dt;
    this.gec = Math.min(1, this.gec + dt / 1.1);
    const u = this.m.material.uniforms;
    u.k.value = this.gec * this.gec * (3 - 2 * this.gec);
    const kap = (d: THREE.Texture | null, t: number, v: THREE.Vector2) => {
      const r = d?.image as { width: number; height: number } | undefined;
      if (!r) return;
      const ro = r.width / r.height;
      const y = 1 + (YAKIN - 1) * Math.exp(-t / 5);
      v.set(oran > ro ? 1 : oran / ro, oran > ro ? ro / oran : 1).divideScalar(y);
    };
    kap(u.a.value, this.tOnce, u.ka.value);
    kap(u.b.value, this.t, u.kb.value);
  }
}
