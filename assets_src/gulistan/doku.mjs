// Telefonun hazır resimleri: `npm run doku`. Oyunu görünmez bir tarayıcıda açar; tabela, reklam, zemin tuvallerini,
// göğü, koşanların yüzünü ve açılış görüntülerini yetistir/public/m altına yazar. Dokulardan, koşanlardan ya da Elma Sokağı'ndan sonra çalıştırılır.
import { mkdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { dokuOzeti } from '../../yetistir/vite.config.js';
import { KOK, ac, ev, kapat, yaz } from './tarayici.mjs';

const M = join(KOK, 'yetistir/public/m');
const T = join(M, 't');
mkdirSync(T, { recursive: true });
// 1. Tuvaller, gök ve yüzler (bilgisayar görünümü)
await ac(false);
const adlar = await ev(`[...(await import('/src/hazir.ts')).cizilen.keys()]`);
for (const ad of adlar)
  yaz(join(T, `${ad}.webp`), await ev(`await (async () => {
    const c = (await import('/src/hazir.ts')).cizilen.get('${ad}');
    const k = c.width * c.height >= 1.5e6 ? 0.5 : 1; // büyükler telefonda yarı boy
    const q = new OffscreenCanvas(c.width * k, c.height * k);
    const x = q.getContext('2d');
    x.imageSmoothingQuality = 'high';
    x.drawImage(c, 0, 0, q.width, q.height);
    const b = await q.convertToBlob({ type: 'image/webp', quality: 0.84 });
    return await new Promise((r) => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b); });
  })()`));
const gok = await ev(`(() => {
  const KAT = 4; // view.ts GOK_KAT
  const { data, width: W, height: H } = game.view.scene.background.image;
  const yari = (h) => { const s = (h & 0x7c00) >> 10, f = h & 0x3ff; return s ? 2 ** (s - 15) * (1 + f / 1024) : (2 ** -14 * f) / 1024; };
  const d = data instanceof Uint16Array ? yari : (x) => x;
  const cv = document.createElement('canvas'); [cv.width, cv.height] = [W, H];
  const c = cv.getContext('2d'), im = c.createImageData(W, H);
  const ust = [0, 0, 0], alt = [0, 0, 0];
  const ters = !game.view.scene.background.flipY; // HDR satırları
  for (let y = 0; y < H; y++) {
    const teta = ((y + 0.5) / H) * Math.PI, ny = Math.cos(teta), al = Math.sin(teta) * (Math.PI / H) * ((2 * Math.PI) / W);
    for (let x = 0; x < W; x++) {
      const i = ((ters ? H - 1 - y : y) * W + x) * 4;
      for (let k = 0; k < 3; k++) {
        const v = d(data[i + k]);
        (ny > 0 ? ust : alt)[k] += Math.min(v, 60) * Math.abs(ny) * al;
        const s = Math.min(1, v / KAT);
        im.data[(y * W + x) * 4 + k] = 255 * (s <= 0.0031308 ? s * 12.92 : 1.055 * s ** (1 / 2.4) - 0.055);
      }
      im.data[(y * W + x) * 4 + 3] = 255;
    }
  }
  c.putImageData(im, 0, 0);
  return { url: cv.toDataURL('image/webp', 1), ust, alt, W, H };
})()`);
yaz(join(M, 'gok.webp'), gok.url);
console.log('gök ışığı (view.ts gokIsik):', gok.ust.map((v) => v.toFixed(3)).join(' '), '|', gok.alt.map((v) => v.toFixed(3)).join(' '), `${gok.W}×${gok.H}`);
const kosanlar = await ev(`(await import('/src/kosanlar.ts')).KOSANLAR.map((k) => k.id)`);
const yuzler = await ev('game.view.yuzler()');
kosanlar.forEach((k, i) => yaz(join(T, `yuz_${k}.webp`), yuzler[i]));

// 2. Karşılama ekranının manzaraları (src/giris.ts): oyunun kendi yerlerinden, hafif bulanık
const manzaralar = await ev(`(await import('/src/giris.ts')).MANZARA`);
for (const [yon, en, boy] of [['dik', 720, 1280], ['yan', 1600, 900]])
  for (const m of manzaralar)
    yaz(join(T, `manzara_${m.yer}_${yon}.webp`), await ev(`await (async () => {
      const { SOKAKLAR } = await import('/src/sim.ts');
      const v = game.view, i = SOKAKLAR.findIndex((q) => q.id === '${m.yer}');
      game.start(4, i);
      const s = game.sim;
      s.s = SOKAKLAR.slice(0, i).reduce((t, q) => t + q.uzunluk, 0) + ${m.q};
      [s.obs, s.guller] = [[], []];
      v.renderer.setPixelRatio(1);
      v.resize(${en}, ${boy});
      for (let k = 0; k < 90; k++) v.update(s, 1 / 60);
      const gizli = [v.player, v.isaret, v.leke, v.blob, v.parM].filter((o) => o?.visible);
      gizli.forEach((o) => (o.visible = false));
      const [x, y, bx, by, f] = ${JSON.stringify(m[yon])}, c = v.camera;
      c.fov = f;
      c.updateProjectionMatrix();
      c.position.set(x, y, -s.s);
      c.lookAt(x + bx, y + by, -s.s - 10);
      v.renderer.shadowMap.needsUpdate = true;
      v.renderer.render(v.scene, c);
      gizli.forEach((o) => (o.visible = true));
      const q = document.createElement('canvas');
      [q.width, q.height] = [${en}, ${boy}];
      const k = q.getContext('2d');
      k.filter = 'blur(${boy > en ? 1.1 : 1.3}px) saturate(1.12)';
      k.drawImage(v.renderer.domElement, -4, -4, ${en + 8}, ${boy + 8});
      return q.toDataURL('image/webp', 0.7);
    })()`));

// 3. Koşanın açılış görüntüsü (telefon görünümü), arkası saydam: dik ve yan
await ac(true);
for (const [yon, en, boy] of [['dik', 750, 1000], ['yan', 1200, 540]])
  for (const k of kosanlar)
    yaz(join(T, `giris_${k}_${yon}.webp`), await ev(`await (async () => {
      const v = game.view;
      v.renderer.setPixelRatio(1);
      v.resize(${en}, ${boy});
      v.kosanSec('${k}');
      for (let i = 0; i < 130; i++) v.update(game.sim, 1 / 60);
      return v.kesit(${en}, ${boy}).toDataURL('image/webp', 0.82);
    })()`));

writeFileSync(join(T, 'liste.json'), JSON.stringify({ ozet: dokuOzeti(), adlar }, null, 1));
const boy = [...adlar.map((a) => join(T, `${a}.webp`)), join(M, 'gok.webp')].reduce((t, f) => t + statSync(f).size, 0);
console.log(`${adlar.length} doku ve gök: ${(boy / 1048576).toFixed(2)} MB; bir açılış görüntüsü ${(statSync(join(T, `giris_${kosanlar[0]}_dik.webp`)).size / 1024) | 0} KB`);
await kapat();
