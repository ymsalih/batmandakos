/**
 * Telefonda açılışı hızlandıran hazır resimler. Tabela, reklam ve zemin tuvallerini telefon her açılışta kendisi çizmez;
 * önceden çizilmiş kopyaları (public/m/t, assets_src/gulistan/doku.mjs üretir) indirilir. Bilgisayar her zaman çizer.
 */
import * as THREE from 'three';

/** Telefon, tablet ve belleği az bilgisayar: küçük dokulu modeller (public/m), yakın ayrıntı, seyrek gölge */
export const HAFIF = matchMedia('(pointer: coarse)').matches || ((navigator as { deviceMemory?: number }).deviceMemory ?? 8) <= 4;

const adres = new URLSearchParams(location.search);
/** Resimler doku kodundan eskiyse liste boş gelir (vite.config.js) ve telefon da kendisi çizer. Geliştirirken ?hazir ile denenir */
const LISTE: string[] = HAFIF && (!import.meta.env.DEV || adres.has('hazir')) ? __HAZIR__ : [];
export const HAZIR = LISTE.length > 0;
export const SURUM = `?v=${__SURUM__}`;

const resimler = new Map<string, ImageBitmap>();
/** doku.mjs buradan okur: adı olan her tuval */
export const cizilen = new Map<string, HTMLCanvasElement>();

/** Hazır resimleri indirir; açılamayanı oyun kendisi çizer */
export const resimleriAl = (kok: string, bitti: () => void): Promise<void>[] =>
  LISTE.map(async (ad) => {
    try {
      const b = await (await fetch(`${kok}m/t/${ad}.webp${SURUM}`)).blob();
      resimler.set(ad, await createImageBitmap(b, { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }));
    } catch {}
    bitti();
  });

/** Tuvalden doku. Adı varsa ve hazır resmi inmişse çizmeden onu kullanır */
export function tuvalDoku(ad: string, w: number, h: number, ciz: (c: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const b = resimler.get(ad);
  let t: THREE.CanvasTexture;
  if (b) {
    resimler.delete(ad);
    t = new THREE.CanvasTexture(b) as unknown as THREE.CanvasTexture;
    t.flipY = false;
  } else {
    const cv = document.createElement('canvas');
    [cv.width, cv.height] = [w, h];
    ciz(cv.getContext('2d')!);
    t = new THREE.CanvasTexture(cv);
    if (ad && import.meta.env.DEV) cizilen.set(ad, cv);
  }
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Zemin ekranın yarısını kaplar: telefonda kabartmasız ve parlamasız çizilir */
export const yerMat = (p: THREE.MeshStandardMaterialParameters): THREE.Material =>
  HAFIF ? new THREE.MeshLambertMaterial(Object.fromEntries(Object.entries(p).filter(([k]) => /^(map|color|polygonOffset.*)$/.test(k)))) : new THREE.MeshStandardMaterial(p);
