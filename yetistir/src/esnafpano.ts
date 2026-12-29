/** Panelden gelen reklamları sokaktaki pano ve duvar gözlerine çizer. Gözlerin eski resmi (uydurma dükkânlar) altta kalır */
import * as THREE from 'three';
import { DUVAR_UV, EKRAN_UV, OTOBUS_UV, TAVAN_UV, panoUV } from './afis.ts';
import { gorselYolu } from './esnaf.ts';
import { RENKLER } from './esnaflar.js';
import type { Esnaf, SokakAlan } from './esnaflar.js';
import type { Kind } from './sim.ts';
import { YAZI as STAT_YAZI } from './stat.ts';
import { YOL_UV } from './yol.ts';

type UV = [number, number, number, number];
/** Her alanın yüzleri hangi resmin neresinde ve hangi sırayla dolar (en göz önündeki önce) */
export const GOZLER: Record<SokakAlan, { resim: 'reklam' | 'pano' | 'yol' | 'stat'; uv: UV[]; sira: number[] }> = {
  tavan: { resim: 'reklam', uv: TAVAN_UV, sira: [0, 1] },
  duvar: { resim: 'reklam', uv: DUVAR_UV, sira: [0, 1, 2, 3] },
  ayakli: { resim: 'pano', uv: [0, 1, 2, 3].map(panoUV), sira: [1, 0, 3, 2] },
  ekran: { resim: 'reklam', uv: EKRAN_UV, sira: [0, 1] },
  otobus: { resim: 'reklam', uv: OTOBUS_UV, sira: [0, 1] },
  tak: { resim: 'yol', uv: YOL_UV.takpano, sira: [0, 1] },
  aski: { resim: 'yol', uv: YOL_UV.askipano, sira: [0, 1, 2, 3] },
  atla: { resim: 'yol', uv: YOL_UV.alcakpano, sira: [0, 1, 2, 3, 4, 5] },
  saha: { resim: 'stat', uv: STAT_YAZI.pano, sira: [2, 0, 1, 3, 4, 5] },
};
/** Üstünde reklam olan engeller; yüzleri koşu boyunca sırayla değişir (Ob.kac) */
export const PANOLU: Partial<Record<Kind, SokakAlan>> = { alcakpano: 'atla', askipano: 'aski', takpano: 'tak', otobus: 'otobus', ledpano: 'ekran' };
export const panoluGoz = (alan: SokakAlan, kac: number): number => kac % GOZLER[alan].uv.length;

type C = CanvasRenderingContext2D;
const YAZI = "'Segoe UI', Arial, sans-serif";

/** Yazıyı kutuya sığan en iri boyda, gerekirse satırlara bölerek ortalar; kapladığı yüksekliği döner */
function sigdir(c: C, t: string, x: number, y: number, w: number, h: number, enCok: number, kalin: number, satir: number): number {
  const kelime = t.split(' ');
  for (let px = enCok; px > 10; px -= 2) {
    c.font = `${kalin} ${px}px ${YAZI}`;
    const l: string[] = [];
    for (const k of kelime) {
      const s = l.length ? `${l[l.length - 1]} ${k}` : k;
      if (l.length && c.measureText(s).width <= w) l[l.length - 1] = s;
      else l.push(k);
    }
    const boy = l.length * px * 1.12;
    if (l.length > satir || boy > h || l.some((s) => c.measureText(s).width > w)) continue;
    l.forEach((s, i) => c.fillText(s, x, y + (i + 0.5) * px * 1.12));
    return boy;
  }
  return 0;
}

function kapla(c: C, g: ImageBitmap, x: number, y: number, w: number, h: number): void {
  const k = Math.max(w / g.width, h / g.height);
  c.save();
  c.beginPath();
  c.rect(x, y, w, h);
  c.clip();
  c.drawImage(g, x + (w - g.width * k) / 2, y + (h - g.height * k) / 2, g.width * k, g.height * k);
  c.restore();
}

function ciz(c: C, e: Esnaf, g: ImageBitmap | null, x: number, y: number, w: number, h: number): void {
  const [z, f] = RENKLER[e.renk];
  c.fillStyle = z;
  c.fillRect(x, y, w, h);
  c.fillStyle = f;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  if (w > h * 4) {
    // Dev tak (5:1) ve saha kenarı (8:1): görsel solda, ad ortada, söz sağda
    const gw = g ? h * 1.5 : 0;
    if (g) kapla(c, g, x, y, gw, h);
    const bosluk = h * 0.2;
    const en = w - gw - bosluk * (e.aciklama ? 3 : 2);
    const aw = e.aciklama ? en * 0.55 : en;
    const orta = (t: string, ox: number, ow: number, oh: number, enCok: number, kalin: number) => {
      // Satır sayısı değişir, yazı yüzün ortasında kalsın
      c.save();
      c.globalAlpha = 0;
      const boy = sigdir(c, t, ox, y, ow, oh, enCok, kalin, 2);
      c.restore();
      sigdir(c, t, ox, y + (h - boy) / 2, ow, oh, enCok, kalin, 2);
    };
    orta(e.ad, x + gw + bosluk + aw / 2, aw, h * 0.8, h * 0.6, 800);
    if (e.aciklama) orta(e.aciklama, x + w - bosluk - (en - aw) / 2, en - aw, h * 0.72, h * 0.3, 600);
  } else if (w > h) {
    // Duvar (2:1): görsel solda, yazı sağda
    const gw = g ? w * 0.46 : 0;
    if (g) kapla(c, g, x, y, gw, h);
    const [ox, ow] = [x + gw + (w - gw) / 2, (w - gw) * 0.88];
    const a = e.aciklama ? 0.44 : 0.7;
    sigdir(c, e.ad, ox, y + h * 0.14, ow, h * a, h * 0.34, 800, 3);
    if (e.aciklama) sigdir(c, e.aciklama, ox, y + h * 0.62, ow, h * 0.26, h * 0.13, 600, 3);
  } else {
    // Ayaklı pano (1:1,6): görsel üstte
    const gh = g ? h * 0.44 : 0;
    if (g) kapla(c, g, x, y, w, gh);
    else c.fillRect(x + w * 0.1, y + h * 0.14, w * 0.8, h * 0.012);
    const us = g ? gh + h * 0.04 : h * 0.2;
    const boy = sigdir(c, e.ad, x + w / 2, y + us, w * 0.88, g ? h * 0.26 : h * 0.36, w * 0.24, 800, 3);
    if (e.aciklama) sigdir(c, e.aciklama, x + w / 2, y + us + boy + h * 0.03, w * 0.86, h * 0.2, w * 0.11, 600, 4);
  }
  // Baskı güneşte biraz solmuş, kenarı gölgeli
  const s = c.createLinearGradient(x, y, x, y + h);
  s.addColorStop(0, 'rgba(0,0,0,.16)');
  s.addColorStop(0.1, 'rgba(0,0,0,0)');
  s.addColorStop(1, 'rgba(40,30,20,.12)');
  c.fillStyle = s;
  c.fillRect(x, y, w, h);
}

export const gorselAl = async (e: Esnaf): Promise<ImageBitmap | null> => {
  if (!e.gorsel) return null;
  try {
    const c = await fetch(gorselYolu(e));
    return c.ok ? await createImageBitmap(await c.blob()) : null;
  } catch {
    return null;
  }
};

/** Reklamları resimdeki yerlerine basar */
export function gozlereBas(t: THREE.Texture, l: { uv: UV; e: Esnaf; g: ImageBitmap | null }[]): void {
  const eski = t.image as HTMLCanvasElement | ImageBitmap;
  const cv = document.createElement('canvas');
  const [W, H] = ([cv.width, cv.height] = [eski.width, eski.height]);
  const c = cv.getContext('2d')!;
  c.drawImage(eski, 0, 0);
  // Telefonun hazır resimleri baş aşağı durur
  if (!t.flipY) c.setTransform(1, 0, 0, -1, 0, H);
  for (const { uv, e, g } of l) ciz(c, e, g, uv[0] * W, (1 - uv[3]) * H, (uv[2] - uv[0]) * W, (uv[3] - uv[1]) * H);
  t.image = cv;
  t.needsUpdate = true;
}
