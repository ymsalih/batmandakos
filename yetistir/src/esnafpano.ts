/** Panelden gelen reklamları sokaktaki pano ve duvar gözlerine çizer. Gözlerin eski resmi (uydurma dükkânlar) altta kalır */
import * as THREE from 'three';
import { gorselYolu } from './esnaf.ts';
import { RENKLER } from './esnaflar.js';
import type { Esnaf } from './esnaflar.js';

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
  if (w > h) {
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

/** Dokunun gözlerine basar: [göz sırası, reklam, görseli]; doku sutun×satir göze bölünüdür */
export function gozlereBas(t: THREE.Texture, sutun: number, satir: number, l: [number, Esnaf, ImageBitmap | null][]): void {
  const eski = t.image as HTMLCanvasElement | ImageBitmap;
  const cv = document.createElement('canvas');
  const [W, H] = ([cv.width, cv.height] = [eski.width, eski.height]);
  const c = cv.getContext('2d')!;
  c.drawImage(eski, 0, 0);
  // Telefonun hazır resimleri baş aşağı durur
  if (!t.flipY) c.setTransform(1, 0, 0, -1, 0, H);
  const [w, h] = [W / sutun, H / satir];
  for (const [i, e, g] of l) ciz(c, e, g, (i % sutun) * w, Math.floor(i / sutun) * h, w, h);
  t.image = cv;
  t.needsUpdate = true;
}
