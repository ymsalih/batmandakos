/**
 * Koşanın hareketi. Açılar koşu laboratuvarı ölçümlerinden (kalça, diz, bilek; derece) okunur; hafif koşudan
 * sürat koşusuna hıza göre geçilir. Kalçanın yüksekliği elle verilmez: basan ayak yere tam değecek biçimde bacaktan hesaplanır.
 */
import * as THREE from 'three';
import type { Kemik, Kisi } from './kisi.ts';

type Egri = [number, number][];
/** Adım evresi 0–1: 0 ayağın yere bastığı an */
const HAFIF: Record<'kalca' | 'diz' | 'bilek', Egri> = {
  kalca: [[0, 31], [0.07, 28], [0.18, 13], [0.28, -2], [0.35, -10], [0.42, -8], [0.52, 9], [0.64, 31], [0.76, 44], [0.86, 42], [0.94, 35]],
  diz: [[0, 13], [0.07, 27], [0.15, 38], [0.25, 30], [0.34, 16], [0.42, 34], [0.52, 74], [0.61, 98], [0.7, 92], [0.8, 58], [0.9, 21], [0.95, 13]],
  bilek: [[0, 5], [0.08, 14], [0.18, 23], [0.27, 10], [0.35, -21], [0.43, -17], [0.55, -3], [0.7, 4], [0.85, 5]],
};
const SURAT: typeof HAFIF = {
  kalca: [[0, 37], [0.07, 27], [0.15, 7], [0.24, -13], [0.31, -18], [0.4, -3], [0.52, 36], [0.64, 66], [0.75, 74], [0.85, 61], [0.94, 45]],
  diz: [[0, 23], [0.07, 34], [0.13, 34], [0.23, 15], [0.31, 40], [0.42, 92], [0.53, 124], [0.63, 112], [0.75, 66], [0.86, 29], [0.94, 19]],
  bilek: [[0, -5], [0.07, 14], [0.13, 18], [0.24, -28], [0.32, -22], [0.48, 3], [0.65, 9], [0.85, 4]],
};
const N = 96;
/** Kapalı eğriyi (Catmull-Rom) eşit aralıklı tabloya döker, radyan */
function tablo(p: Egri): Float32Array {
  const t = new Float32Array(N);
  const n = p.length;
  const al = (i: number): [number, number] => [p[((i % n) + n) % n][0] + Math.floor(i / n), p[((i % n) + n) % n][1]];
  for (let k = 0; k < N; k++) {
    const x = k / N;
    let i = n - 1;
    while (i > 0 && p[i][0] > x) i--;
    const [a, b, c, d] = [al(i - 1), al(i), al(i + 1), al(i + 2)];
    const u = (x - b[0]) / (c[0] - b[0]);
    const h = c[0] - b[0];
    const m0 = ((c[1] - a[1]) / (c[0] - a[0])) * h;
    const m1 = ((d[1] - b[1]) / (d[0] - b[0])) * h;
    const [u2, u3] = [u * u, u * u * u];
    t[k] = (((2 * u3 - 3 * u2 + 1) * b[1] + (u3 - 2 * u2 + u) * m0 + (3 * u2 - 2 * u3) * c[1] + (u3 - u2) * m1) * Math.PI) / 180;
  }
  return t;
}
const T = [HAFIF, SURAT].map((q) => ({ kalca: tablo(q.kalca), diz: tablo(q.diz), bilek: tablo(q.bilek) }));
const oku = (a: Float32Array, f: number): number => {
  const x = (f - Math.floor(f)) * N;
  const i = Math.floor(x);
  return a[i % N] + (a[(i + 1) % N] - a[i % N]) * (x - i);
};
const kar = (a: number, b: number, t: number): number => a + (b - a) * t;
const evre = (ad: 'kalca' | 'diz' | 'bilek', f: number, k: number): number => kar(oku(T[0][ad], f), oku(T[1][ad], f), k);

/** Bütün eklemler (radyan). Uyluk açıları yere göredir; + öne. x, y: kalçanın yana ve yukarı kayması (m) */
export interface Poz {
  x: number; y: number;
  kalX: number; kalY: number; kalZ: number;
  gvX: number; gvY: number; gvZ: number;
  basX: number; basY: number;
  uL: number; uR: number; uzL: number; uzR: number; uyL: number; uyR: number;
  dL: number; dR: number;
  aL: number; aR: number;
  kL: number; kR: number; kyL: number; kyR: number; kzL: number; kzR: number;
  oL: number; oR: number;
  kuX: number; kuZ: number;
}
const SIFIR: Poz = { x: 0, y: 0, kalX: 0, kalY: 0, kalZ: 0, gvX: 0, gvY: 0, gvZ: 0, basX: 0, basY: 0, uL: 0, uR: 0, uzL: 0, uzR: 0, uyL: 0, uyR: 0, dL: 0, dR: 0, aL: 0, aR: 0, kL: 0, kR: 0, kyL: 0, kyR: 0, kzL: 0, kzR: 0, oL: 0, oR: 0, kuX: 0, kuZ: 0 };
const ADLAR = Object.keys(SIFIR) as (keyof Poz)[];
const AYAK = { topuk: 0.05, burun: 0.13 };

export interface Durum {
  hal: 'kos' | 'hava' | 'kay' | 'uc' | 'dur' | 'yoruldu';
  /** Koşu hızı (m/sn, oyun ölçüsü) */
  hiz: number;
  /** Düşey hız */
  vy: number;
  /** Yana yatış */
  yan: number;
  /** Kolunda sepet var: sol kol az sallanır */
  sepet: boolean;
}

export class Hareket {
  /** Adım evresi (tam adım çifti 0–1) */
  f = 0;
  p: Poz = { ...SIFIR };
  private once: Poz = { ...SIFIR };
  private gec = 1;
  private hal: Durum['hal'] = 'dur';
  /** Yere inişin sönmesi (1 → 0) ve inişin sertliği */
  private inis = 0;
  private sert = 0;
  private sonVy = 0;
  private sende = 0;
  private onde: 'L' | 'R' = 'L';
  private t = 0;
  private h: Poz = { ...SIFIR };
  private k: Kisi;
  constructor(k: Kisi) {
    this.k = k;
  }

  /** Koşuyorsa adımın evresi: 0'da sol, 0,5'te sağ ayak yere değer; koşmuyorsa -1 (ayak sesi ve müzik buna uyar) */
  get evre(): number {
    return this.hal === 'kos' ? this.f : -1;
  }

  /** Bir şeye çarptı: yarım saniye dengesini toplar */
  sendele(): void {
    this.sende = 1;
  }

  /** Uyluk, diz ve bilek açısına göre kalçanın yerden yüksekliği (m) */
  private derin(u: number, d: number, a: number): number {
    const { uyluk, baldir, bilek } = this.k.olcu;
    const s = u + d;
    const c = s + a;
    return uyluk * Math.cos(u) + baldir * Math.cos(s) + Math.max(bilek * Math.cos(c) + AYAK.topuk * Math.sin(c), bilek * Math.cos(c) - AYAK.burun * Math.sin(c));
  }

  private kosu(h: Poz, g: Durum): void {
    const k = THREE.MathUtils.clamp((g.hiz - 11) / 13, 0, 1);
    const st = kar(0.35, 0.24, k);
    const f = this.f;
    const ez = this.inis * this.sert;
    for (const [y, q] of [['L', f], ['R', f + 0.5]] as const) {
      h[`u${y}`] = evre('kalca', q, k) + ez * 0.3;
      h[`d${y}`] = -evre('diz', q, k) - ez * 0.62;
      h[`a${y}`] = evre('bilek', q, k) + ez * 0.25;
      const z = y === 'L' ? 1 : -1;
      h[`uz${y}`] = z * 0.05;
      h[`uy${y}`] = 0;
    }
    // Kalça: basan ayak yerde, iki ayak da havadayken top gibi süzülür
    const yer = (q: number) => this.derin(evre('kalca', q, k) + ez * 0.3, -evre('diz', q, k) - ez * 0.62, evre('bilek', q, k) + ez * 0.25);
    const q = f % 0.5;
    let y: number;
    if (q < st) y = f < 0.5 ? yer(f) : yer(f + 0.5);
    else {
      const u = (q - st) / (0.5 - st);
      y = kar(yer(st), yer(0), u) + kar(0.022, 0.05, k) * 4 * u * (1 - u);
    }
    h.y = Math.max(y, this.derin(h.uL, h.dL, h.aL), this.derin(h.uR, h.dR, h.aR)) - this.k.olcu.kalca;
    const P2 = Math.PI * 2;
    // Sol bacak öndeyken +1
    const on = Math.cos(P2 * (f - kar(0.79, 0.74, k)));
    const bas = Math.cos(P2 * (f - st * 0.5));
    const iki = Math.cos(P2 * 2 * (f - st * 0.45));
    h.x = -bas * 0.014;
    h.kalX = kar(-0.07, -0.11, k);
    h.kalY = -on * kar(0.1, 0.14, k);
    h.kalZ = -bas * 0.055;
    h.gvX = kar(-0.05, -0.1, k) - iki * 0.025 - ez * 0.16;
    h.gvY = on * kar(0.24, 0.32, k);
    h.gvZ = bas * 0.075;
    h.basX = -(h.kalX + h.gvX) * 0.8 + 0.02;
    h.basY = -(h.kalY + h.gvY) * 0.92;
    const sal = kar(0.52, 0.82, k);
    const orta = kar(-0.24, -0.2, k);
    const sol = g.sepet ? 0.22 : 1;
    h.kL = (g.sepet ? 0.1 : orta) - on * sal * sol;
    h.kR = orta + on * sal;
    h.oL = kar(1.5, 1.62, k) - on * 0.32 * sol;
    h.oR = kar(1.5, 1.62, k) + on * 0.32;
    h.kyL = -0.28;
    h.kyR = 0.28;
    h.kzL = 0.05;
    h.kzR = -0.05;
    h.kuX = kar(-0.3, -0.62, k) + 0.2 * Math.sin(P2 * 2 * f - 0.6);
    h.kuZ = 0.22 * Math.sin(P2 * f - 0.5);
  }

  private hedef(g: Durum): Poz {
    const h = Object.assign(this.h, SIFIR);
    const t = this.t;
    if (g.hal === 'kos') this.kosu(h, g);
    else if (g.hal === 'hava') {
      // Çıkarken uzun adım; inerken bacaklar yere uzanır, kollar dengeyi tutar
      const c = THREE.MathUtils.smoothstep(g.vy, -9, 9);
      const [a, b] = this.onde === 'L' ? (['L', 'R'] as const) : (['R', 'L'] as const);
      h[`u${a}`] = kar(0.62, 1.2, c);
      h[`d${a}`] = kar(-0.5, -1.55, c);
      h[`a${a}`] = kar(-0.12, 0.05, c);
      h[`u${b}`] = kar(0.12, -0.42, c);
      h[`d${b}`] = kar(-0.75, -0.62, c);
      h[`a${b}`] = kar(-0.2, -0.55, c);
      h.uzL = 0.02;
      h.uzR = -0.02;
      h.kalX = kar(-0.16, -0.04, c);
      h.gvX = kar(-0.16, -0.02, c);
      h.basX = kar(0.12, 0.05, c);
      const z = a === 'L' ? 1 : -1;
      h.kalY = -z * 0.12;
      h.gvY = z * 0.26;
      h.basY = -z * 0.13;
      h[`k${a}`] = kar(-0.35, -0.75, c);
      h[`k${b}`] = kar(0.35, 1.25, c);
      h[`o${a}`] = kar(0.8, 1.25, c);
      h[`o${b}`] = kar(0.85, 1.35, c);
      h.kzL = kar(-0.55, 0.02, c);
      h.kzR = kar(0.55, -0.02, c);
      if (g.sepet) [h.kL, h.oL, h.kzL] = [0.3, 1.5, 0.05];
      h.kuX = kar(0.9, -0.75, c);
    } else if (g.hal === 'kay') {
      // Ayak önde yere kayış: bir bacak uzanır, öbürü altta bükülür, el geride dengeler
      h.y = 0.2 - this.k.olcu.kalca;
      h.kalX = 0.62;
      h.gvX = 0.12;
      h.gvY = -0.22;
      h.basX = -0.52;
      h.basY = 0.18;
      h.uL = 1.5;
      h.dL = -0.12;
      h.aL = 0.05 + Math.sin(t * 40) * 0.02;
      h.uR = 1.42;
      h.dR = -1.85;
      h.aR = -0.4;
      h.uzR = 0.32;
      h.uyR = -0.5;
      h.kL = 1.15;
      h.oL = 0.5;
      h.kzL = -0.25;
      h.kR = -0.55;
      h.oR = 0.35;
      h.kzR = 0.35;
      h.kuX = 0.3;
    } else if (g.hal === 'uc') {
      // Kilimin üstünde bağdaş: eller kilime dayalı, dönüşlere yatar
      const d = Math.sin(t * 2.1);
      h.y = 0.2 - this.k.olcu.kalca + d * 0.012;
      h.kalX = -0.04;
      h.gvX = -0.16 + d * 0.015;
      h.gvZ = g.yan * 1.1;
      h.kalZ = g.yan * 0.4;
      h.basX = 0.2;
      h.basY = Math.sin(t * 0.8) * 0.28;
      h.uL = 1.52;
      h.uR = 1.52;
      h.uzL = -0.1;
      h.uzR = 0.1;
      h.uyL = 0.98;
      h.uyR = -0.98;
      h.dL = -2.28;
      h.dR = -2.12;
      h.aL = -0.5;
      h.aR = -0.5;
      h.kL = h.kR = 0.2 + d * 0.02;
      h.oL = h.oR = 0.3;
      h.kzL = -0.02 - g.yan;
      h.kzR = 0.02 - g.yan;
      if (g.sepet) [h.kL, h.oL, h.kzL] = [0.35, 1.45, 0.05];
      h.kuX = -0.7 + 0.18 * Math.sin(t * 7);
      h.kuZ = 0.16 * Math.sin(t * 5);
    } else if (g.hal === 'yoruldu') {
      // Elleri dizlerinde soluklanır
      const n = Math.sin(t * 5.2);
      h.uL = h.uR = 0.5;
      h.dL = h.dR = -0.78;
      h.aL = h.aR = 0.28;
      h.uzL = -0.09;
      h.uzR = 0.09;
      h.y = this.derin(0.5, -0.78, 0.28) - this.k.olcu.kalca;
      h.kalX = -0.42;
      h.gvX = -0.5 + n * 0.045;
      h.basX = 0.52 - n * 0.05;
      h.kL = h.kR = 1.12 - n * 0.04;
      h.oL = h.oR = 0.28;
      h.kzL = 0.12;
      h.kzR = -0.12;
      h.kuX = 0.2;
    } else {
      // Ağırlık bir bacakta, omuzlar solukla kalkar, bakış gezinir
      const n = Math.sin(t * 1.7);
      const w = Math.sin(t * 0.55);
      h.x = w * 0.022;
      h.kalZ = w * 0.035;
      h.gvZ = -w * 0.045;
      h.gvX = n * 0.012;
      h.kalY = w * 0.05;
      h.basY = Math.sin(t * 0.43) * 0.3;
      h.basX = 0.02 - n * 0.01;
      h.uzL = -0.03 - w * 0.03;
      h.uzR = 0.03 - w * 0.03;
      h.uyL = 0.14;
      h.uyR = -0.14;
      h.dL = -0.05 - Math.max(0, w) * 0.2;
      h.uL = 0.03 + Math.max(0, w) * 0.11;
      h.aL = 0.02 + Math.max(0, w) * 0.09;
      h.dR = -0.05 - Math.max(0, -w) * 0.2;
      h.uR = 0.03 + Math.max(0, -w) * 0.11;
      h.aR = 0.02 + Math.max(0, -w) * 0.09;
      h.kL = 0.02 + n * 0.012;
      h.kR = 0.05 - n * 0.012;
      h.oL = 0.26;
      h.oR = 0.34;
      h.kyL = -0.25;
      h.kyR = 0.25;
      h.kzL = 0.1 - n * 0.01;
      h.kzR = -0.1 + n * 0.01;
      h.kuZ = -w * 0.05;
    }
    return h;
  }

  /** Bir kare ilerletir ve kemiklere işler */
  guncelle(g: Durum, dt: number): void {
    this.t += dt;
    this.f = (this.f + dt * (1.5 + Math.max(0, g.hiz - 10) * 0.058)) % 1;
    if (g.hal !== this.hal) {
      Object.assign(this.once, this.p);
      this.gec = 0;
      if (g.hal === 'hava') this.onde = this.f > 0.45 && this.f < 0.95 ? 'L' : 'R';
      if (this.hal === 'hava' && g.hal === 'kos') {
        // Öndeki ayağın üstüne iner, dizler yaylanır
        this.f = this.onde === 'L' ? 0.02 : 0.52;
        this.inis = 1;
        this.sert = THREE.MathUtils.clamp(-this.sonVy / 13, 0.25, 1.1);
      }
      this.hal = g.hal;
    }
    this.sonVy = g.vy;
    this.inis = Math.max(0, this.inis - dt * 4.6);
    this.sende = Math.max(0, this.sende - dt * 1.7);
    const h = this.hedef(g);
    const sure = g.hal === 'kay' ? 0.12 : g.hal === 'uc' ? 0.35 : g.hal === 'kos' ? 0.11 : g.hal === 'hava' ? 0.1 : 0.3;
    this.gec = Math.min(1, this.gec + dt / sure);
    const u = this.gec * this.gec * (3 - 2 * this.gec);
    const p = this.p;
    for (const a of ADLAR) p[a] = kar(this.once[a], h[a], u);
    if (this.sende > 0 && g.hal !== 'uc') {
      // Öne savrulur, kollarını açıp toplar
      const w = this.sende * this.sende * (3 - 2 * this.sende);
      const s = Math.sin(this.t * 17);
      p.gvX -= 0.42 * w;
      p.basX += 0.3 * w;
      p.gvZ += s * 0.12 * w;
      p.kzL -= (0.85 + s * 0.3) * w;
      p.kzR += (0.85 - s * 0.3) * w;
      p.oL *= 1 - 0.45 * w;
      p.oR *= 1 - 0.45 * w;
    }
    this.uygula(p);
  }

  private uygula(p: Poz): void {
    const k = this.k;
    const d = (ad: Kemik, x: number, y = 0, z = 0) => k.don(ad, x, y, z);
    const kok = k.tam ? p.kalX : p.kalX + p.gvX;
    if (k.tam) {
      d('Kalca', p.kalX, p.kalY, p.kalZ);
      d('Govde', p.gvX, p.gvY, p.gvZ);
      d('Bas', p.basX, p.basY, 0);
      d('Ayak_L', p.aL);
      d('Ayak_R', p.aR);
      d('Kuyruk', p.kuX, 0, p.kuZ);
    } else d('Govde', kok, p.kalY + p.gvY, 0);
    // Uyluk yere göre verilir: kalçanın eğimi, dönüşü ve yatması geri alınır
    const [ky, kz] = k.tam ? [p.kalY, p.kalZ] : [p.kalY + p.gvY, 0];
    d('Bacak_L', p.uL - kok, p.uyL - ky, p.uzL - kz);
    d('Bacak_R', p.uR - kok, p.uyR - ky, p.uzR - kz);
    d('Baldir_L', p.dL);
    d('Baldir_R', p.dR);
    // Yeni karakterlerin kolları 17° açık modellenmiştir
    const a = k.tam ? 0 : 0.2;
    d('Kol_L', p.kL, p.kyL, p.kzL - a);
    d('Kol_R', p.kR, p.kyR, p.kzR + a);
    d('Onkol_L', p.oL);
    d('Onkol_R', p.oR);
  }
}
