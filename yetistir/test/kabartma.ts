/** kabartma.mjs buradan kullanır: oyunun modellerinin resmini koşanın baktığı açıdan çeker, derinliğinden hafif yüzey çıkarır */
import { MeshoptSimplifier } from 'meshoptimizer/simplifier';
import * as THREE from 'three';
import { DONUS, KABARTMA } from '../src/kabartma.ts';
import type { Kayit, Tanim, Yon } from '../src/kabartma.ts';

/** Bakış cepheyle 30° yapar */
const ACI = (30 * Math.PI) / 180;
const EN = 2048;
/** Resmin çevresindeki boşluk (piksel) */
const PAY = 3;
/** Derinlik, sadeleştirmede üç kat hoş görülür: bakış yönünde kayma az belli olur */
const DERIN = 0.33;

interface Is {
  ad: string;
  t: Tanim;
  w: number;
  h: number;
  px: Uint8ClampedArray;
  n: Float32Array;
  yakin: Uint32Array;
  uzak: Uint32Array;
  /** Dünya → piksel */
  U: number[];
  V: number[];
}

export async function kabart(dosya: string): Promise<{ resim: string; veri: string; ozet: string }> {
  await MeshoptSimplifier.ready;
  const v = (window as any).game.view;
  const r: THREE.WebGLRenderer = v.renderer;
  const { ak, kat, l } = KABARTMA[dosya];
  const isler: Is[] = [];
  const dMat = new THREE.ShaderMaterial({ vertexShader: 'varying float d; void main(){ vec4 p = modelViewMatrix * vec4(position,1.); d = -p.z; gl_Position = projectionMatrix * p; }', fragmentShader: 'varying float d; void main(){ gl_FragColor = vec4(d,1.,0.,1.); }', side: THREE.DoubleSide });
  const adlar = [...new Set([...v.modeller.keys()].map((k: string) => k.split('__')[0]))] as string[];
  for (const t of l)
    for (const ad of adlar.filter((k) => t.ad.test(k) && !k.endsWith('_uzak')))
      for (const yon of [...t.yon] as Yon[]) {
        const sc = new THREE.Scene();
        const gok = v.gok.clone();
        const gun = v.sun.clone();
        v.aksamIsigi(ak, gok, gun);
        gun.castShadow = false;
        // Soldaki yüksek cepheler oyunda karşı binaların gölgesindedir
        if (yon === 'L' && t.egim < -10) gun.intensity *= 0.3;
        gun.position.set(11, 42, 17);
        sc.add(gok, gun, gun.target);
        sc.environment = v.scene.environment;
        sc.environmentIntensity = 0.45 - 0.3 * ak;
        const k = new THREE.Group();
        k.rotation.y = t.duz ? 0 : DONUS[yon];
        for (const p of v.parcalar(new RegExp(`^${ad}__`))) k.add(new THREE.Mesh(p.geo, p.mat));
        sc.add(k);
        k.updateMatrixWorld(true);
        const ters = k.matrixWorld.clone().invert();
        // Bakış yönü ve resmin eksenleri
        const y = yon === 'O' ? 0 : yon === 'R' ? 1 : -1;
        const EGIM = (t.egim * Math.PI) / 180;
        const f = new THREE.Vector3(y * Math.sin(ACI) * Math.cos(EGIM), -Math.sin(EGIM), -(y ? Math.cos(ACI) : 1) * Math.cos(EGIM)).normalize();
        const sag = new THREE.Vector3().crossVectors(f, new THREE.Vector3(0, 1, 0)).normalize();
        const ust = new THREE.Vector3().crossVectors(sag, f);
        let [u0, u1, v0, v1, d0, d1] = [1e9, -1e9, 1e9, -1e9, 1e9, -1e9];
        const q = new THREE.Vector3();
        for (const m of k.children as THREE.Mesh[]) {
          const a = m.geometry.getAttribute('position');
          for (let i = 0; i < a.count; i++) {
            q.fromBufferAttribute(a, i).applyMatrix4(k.matrixWorld);
            const [u, w, d] = [q.dot(sag), q.dot(ust), q.dot(f)];
            [u0, u1, v0, v1, d0, d1] = [Math.min(u0, u), Math.max(u1, u), Math.min(v0, w), Math.max(v1, w), Math.min(d0, d), Math.max(d1, d)];
          }
        }
        const cam = new THREE.OrthographicCamera(0, 1, 1, 0, 0.5, d1 - d0 + 2);
        cam.position.copy(f).multiplyScalar(d0 - 1);
        cam.up.copy(ust);
        cam.lookAt(q.copy(cam.position).add(f));
        const cek = (rt: THREE.WebGLRenderTarget, a: number, b: number, w: number, h: number) => {
          Object.assign(cam, { left: a, right: a + w, bottom: b, top: b + h });
          cam.updateProjectionMatrix();
          r.setRenderTarget(rt);
          r.setClearColor(0, 0);
          r.clear();
          r.render(sc, cam);
        };
        // Derinlik: her piksele bir ölçü. Saydam camlar yalnız istenirse girer
        const g = 1 / t.ppm;
        const W = Math.ceil((u1 - u0) / g) + 2 * PAY;
        const H = Math.ceil((v1 - v0) / g) + 2 * PAY;
        [u0, v0] = [u0 - PAY * g, v0 - PAY * g];
        const cam2 = t.cam ? [] : k.children.filter((m) => ((m as THREE.Mesh).material as THREE.Material).transparent);
        for (const m of cam2) m.visible = false;
        const rd = new THREE.WebGLRenderTarget(W, H, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
        sc.overrideMaterial = dMat;
        cek(rd, u0, v0, W * g, H * g);
        const D = new Float32Array(W * H * 4);
        r.readRenderTargetPixels(rd, 0, 0, W, H, D);
        sc.overrideMaterial = null;
        for (const m of cam2) m.visible = true;
        const rr = new THREE.WebGLRenderTarget(W, H, { type: THREE.FloatType, samples: 4 });
        cek(rr, u0, v0, W * g, H * g);
        const C = new Float32Array(W * H * 4);
        r.readRenderTargetPixels(rr, 0, 0, W, H, C);
        r.setRenderTarget(null);
        rd.dispose();
        rr.dispose();
        // Kenar bir piksel büyütülür: yan yana dükkânların arasında çizgi kalmaz
        const z = new Float32Array(W * H).fill(-1);
        for (let i = 0; i < W * H; i++) {
          if (D[i * 4 + 1] < 0.5) continue;
          if (t.komsu) {
            q.copy(cam.position).addScaledVector(sag, u0 + ((i % W) + 0.5) * g).addScaledVector(ust, v0 + (((i / W) | 0) + 0.5) * g).addScaledVector(f, D[i * 4]).applyMatrix4(ters);
            if (q.z < -0.12 && (q.x < 0.04 || q.x > t.komsu - 0.04 || q.y > 4.2)) continue;
          }
          z[i] = D[i * 4];
        }
        const z2 = z.slice();
        for (let y2 = 1; y2 < H - 1; y2++)
          for (let x = 1; x < W - 1; x++) {
            const i = y2 * W + x;
            if (z[i] >= 0) continue;
            for (const o of [1, -1, W, -W]) if (z[i + o] >= 0) z2[i] = Math.max(z2[i], z[i + o]);
          }
        // Kullanılan dikdörtgene kırpılır
        let [x0, x1, y0, y1] = [W, 0, H, 0];
        for (let i = 0; i < W * H; i++)
          if (z2[i] >= 0) {
            const [x, y2] = [i % W, (i / W) | 0];
            [x0, x1, y0, y1] = [Math.min(x0, x), Math.max(x1, x), Math.min(y0, y2), Math.max(y1, y2)];
          }
        // Resim: saydamlık bölünür, boş yerler komşu renkle doldurulur
        const [w, h] = [x1 - x0 + 1, y1 - y0 + 1];
        const px = new Uint8ClampedArray(w * h * 4);
        const srgb = (x: number) => 255 * (x <= 0.0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - 0.055);
        const dolu = new Uint8Array(w * h);
        for (let b = 0; b < h; b++)
          for (let a = 0; a < w; a++) {
            const i = ((b + y0) * W + a + x0) * 4;
            const al = C[i + 3];
            if (al < 0.4) continue;
            for (let c = 0; c < 3; c++) px[(b * w + a) * 4 + c] = srgb(Math.min(1, Math.max(0, C[i + c] / al / kat)));
            dolu[b * w + a] = 1;
          }
        for (let kez = 0; kez < 10; kez++) {
          const yeni: number[] = [];
          for (let b = 0; b < h; b++)
            for (let a = 0; a < w; a++) {
              const i = b * w + a;
              if (dolu[i]) continue;
              const kom = [a > 0 && i - 1, a < w - 1 && i + 1, b > 0 && i - w, b < h - 1 && i + w].filter((o): o is number => o !== false && !!dolu[o]);
              if (!kom.length) continue;
              for (let c = 0; c < 3; c++) px[i * 4 + c] = kom.reduce((s, o) => s + px[o * 4 + c], 0) / kom.length;
              yeni.push(i);
            }
          for (const i of yeni) dolu[i] = 1;
        }
        for (let i = 3; i < px.length; i += 4) px[i] = 255;
        // Derinlikten yüzey: nokta her pikselin ortasında; üçgenler yalnız dolu yerde
        const no = new Int32Array(W * H).fill(-1);
        const N: number[] = [];
        for (let i = 0; i < W * H; i++) if (z2[i] >= 0) (no[i] = N.length / 3), N.push((i % W) * g, ((i / W) | 0) * g, z2[i] * DERIN);
        const T: number[] = [];
        for (let i = 0; i < W * (H - 1); i++) {
          if (i % W === W - 1) continue;
          const [a, b, c, d] = [no[i], no[i + 1], no[i + W], no[i + W + 1]];
          const uc = (...e: number[]) => e.every((o) => o >= 0) && T.push(...e);
          // Köşegen derinliği yakın iki noktayı birleştirir
          if (a >= 0 && d >= 0 && (b < 0 || c < 0 || Math.abs(z2[i] - z2[i + W + 1]) < Math.abs(z2[i + 1] - z2[i + W]))) uc(a, b, d), uc(a, d, c);
          else uc(a, b, c), uc(b, d, c);
        }
        const nokta = new Float32Array(N);
        const sade = (hata: number, en: number) => MeshoptSimplifier.simplify(new Uint32Array(T), nokta, 3, en * 3, hata, ['ErrorAbsolute', 'Prune'])[0];
        const yakin = sade(t.hata[0], 24);
        const uzak = sade(t.hata[1], 8);
        // Kullanılan noktalar modelin kendi eksenlerine döner
        const yer = new Map<number, number>();
        const K: number[] = [];
        const cev = (I: Uint32Array) =>
          I.map((i) => {
            let s = yer.get(i);
            if (s === undefined) {
              yer.set(i, (s = K.length / 3));
              q.copy(cam.position).addScaledVector(sag, u0 + nokta[i * 3] + g / 2).addScaledVector(ust, v0 + nokta[i * 3 + 1] + g / 2).addScaledVector(f, nokta[i * 3 + 2] / DERIN).applyMatrix4(ters);
              K.push(q.x, q.y, q.z);
            }
            return s;
          });
        const [Y2, U2] = [cev(yakin), cev(uzak)];
        // Modelin noktasından piksele: u = dünya·sag
        const eks = (e: THREE.Vector3, bas: number, p0: number) => {
          const m = e.clone().transformDirection(ters);
          return [m.x / g, m.y / g, m.z / g, -bas / g - p0];
        };
        isler.push({ ad: `${ad}_${yon}`, t, w, h, px, n: new Float32Array(K), yakin: Y2, uzak: U2, U: eks(sag, u0, x0), V: eks(ust, v0, y0) });
        await new Promise((c) => setTimeout(c));
      }
  // Yan yana dizilir: uzundan kısaya raflar
  isler.sort((a, b) => b.h - a.h);
  const yer = new Map<Is, [number, number]>();
  let [x, y, raf] = [0, 0, 0];
  for (const i of isler) {
    if (x + i.w + 2 * PAY > EN) [x, y, raf] = [0, y + raf, 0];
    yer.set(i, [x + PAY, y + PAY]);
    x += i.w + 2 * PAY;
    raf = Math.max(raf, i.h + 2 * PAY);
  }
  const BOY = Math.ceil((y + raf) / 4) * 4;
  const cv = new OffscreenCanvas(EN, BOY);
  const cx = cv.getContext('2d')!;
  cx.fillStyle = '#555';
  cx.fillRect(0, 0, EN, BOY);
  const kayit: Record<string, Kayit> = {};
  const P: number[] = [];
  const I: number[] = [];
  for (const i of isler) {
    const [a, b] = yer.get(i)!;
    // Kenarı çevresine taşırılır ki küçülünce komşusu karışmasın. Tuval yukarıdan, resim aşağıdan başlar
    const im = new ImageData(i.w + 2 * PAY, i.h + 2 * PAY);
    for (let q = 0; q < im.width * im.height; q++) {
      const sx = Math.min(i.w - 1, Math.max(0, (q % im.width) - PAY));
      const sy = Math.min(i.h - 1, Math.max(0, im.height - 1 - ((q / im.width) | 0) - PAY));
      im.data.set(i.px.subarray((sy * i.w + sx) * 4, (sy * i.w + sx) * 4 + 4), q * 4);
    }
    cx.putImageData(im, a - PAY, BOY - (b - PAY) - im.height);
    const bas = P.length / 3;
    for (const o of i.n) P.push(Math.round(o * 500));
    kayit[i.ad] = {
      n: [bas, i.n.length / 3],
      y: [I.push(...i.yakin) - i.yakin.length, i.yakin.length],
      u: [I.push(...i.uzak) - i.uzak.length, i.uzak.length],
      uv: [...i.U.map((o, k) => (o + (k === 3 ? a : 0)) / EN), ...i.V.map((o, k) => (o + (k === 3 ? b : 0)) / BOY)].map((o) => +o.toPrecision(7)),
    };
  }
  let js = JSON.stringify(kayit);
  js += ' '.repeat((4 - (js.length % 4)) % 4);
  const metin = new TextEncoder().encode(js);
  const dolgu = P.length % 2 ? [0] : [];
  const b = new Blob([new Uint32Array([metin.length]), metin, new Int16Array(P), new Uint16Array([...I, ...dolgu])]);
  const url = (c: Blob) => new Promise<string>((s) => { const o = new FileReader(); o.onload = () => s(o.result as string); o.readAsDataURL(c); });
  const uc = (k: 'yakin' | 'uzak', re: string) => { const s = isler.filter((i) => i.ad.startsWith(re)); return Math.round(s.reduce((t, i) => t + i[k].length / 3, 0) / s.length); };
  return {
    resim: await url(await cv.convertToBlob({ type: 'image/webp', quality: 0.82 })),
    veri: await url(b),
    ozet: `${isler.length} resim, ${EN}×${BOY}; üçgen (yakın/uzak): ${[...new Set(isler.map((i) => i.ad.slice(0, 2)))].map((k) => `${k} ${uc('yakin', k)}/${uc('uzak', k)}`).join(', ')}`,
  };
}
