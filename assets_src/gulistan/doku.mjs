// Telefonun hazır resimleri: `npm run doku`. Oyunu görünmez bir tarayıcıda açar; tabela, reklam, zemin tuvallerini,
// göğü, koşanların yüzünü ve açılış görüntülerini yetistir/public/m altına yazar. Dokulardan, koşanlardan ya da Elma Sokağı'ndan sonra çalıştırılır.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { dokuOzeti } from '../../yetistir/vite.config.js';

const KOK = join(dirname(fileURLToPath(import.meta.url)), '../..');
const M = join(KOK, 'yetistir/public/m');
const T = join(M, 't');
mkdirSync(T, { recursive: true });
const TARAYICI = [process.env.TARAYICI, 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome'].find((y) => y && existsSync(y));
const sunucu = await createServer({ root: join(KOK, 'yetistir'), server: { port: 5199, strictPort: true }, logLevel: 'error' });
await sunucu.listen();
const profil = mkdtempSync(join(tmpdir(), 'bk-doku-'));
const p = spawn(TARAYICI, ['--headless=new', '--remote-debugging-port=9477', `--user-data-dir=${profil}`, '--no-first-run', '--mute-audio', 'about:blank'], { stdio: 'ignore' });
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
let ws;
for (let i = 0; i < 80 && !ws; i++) {
  await bekle(150);
  try {
    ws = (await (await fetch('http://127.0.0.1:9477/json')).json()).find((q) => q.type === 'page')?.webSocketDebuggerUrl;
  } catch {}
}
for (const o of ['uncaughtException', 'unhandledRejection']) process.on(o, (e) => (console.error(e), p.kill(), process.exit(1)));
const w = new WebSocket(ws);
await new Promise((r) => (w.onopen = r));
let id = 0;
const bek = new Map();
w.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (m.id) bek.get(m.id)(m);
};
const cmd = (method, params = {}) => new Promise((r) => (bek.set(++id, r), w.send(JSON.stringify({ id, method, params }))));
const ev = async (x) => {
  const r = (await cmd('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true, replMode: true })).result;
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
  return r.result.value;
};
const ac = async (telefon) => {
  await cmd('Emulation.setDeviceMetricsOverride', { width: telefon ? 750 : 1280, height: telefon ? 1000 : 720, deviceScaleFactor: 1, mobile: telefon });
  await cmd('Emulation.setTouchEmulationEnabled', { enabled: telefon });
  await cmd('Page.navigate', { url: 'http://localhost:5199/?debug' });
  for (let i = 0; i < 400; i++) {
    await bekle(150);
    if (await ev('!!(window.game && game.view.hazir)').catch(() => false)) break;
  }
  await ev('window.DUR = true; while (game.view.isinma.length) game.view.isinma.shift()(); 0');
};
const yaz = (f, veri) => writeFileSync(f, Buffer.from(veri.split(',')[1], 'base64'));
await cmd('Page.enable');
await cmd('Runtime.enable');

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

// 2. Açılış görüntüleri (telefon görünümü): dik ve yan
await ac(true);
for (const [yon, en, boy] of [['dik', 750, 1000], ['yan', 1200, 540]])
  for (const k of kosanlar)
    yaz(join(T, `giris_${k}_${yon}.webp`), await ev(`(() => {
      const v = game.view;
      v.renderer.setPixelRatio(1);
      v.resize(${en}, ${boy});
      v.kosanSec('${k}');
      for (let i = 0; i < 240; i++) game.update(1 / 60);
      game.render();
      return v.renderer.domElement.toDataURL('image/webp', 0.8);
    })()`));

writeFileSync(join(T, 'liste.json'), JSON.stringify({ ozet: dokuOzeti(), adlar }, null, 1));
const boy = [...adlar.map((a) => join(T, `${a}.webp`)), join(M, 'gok.webp')].reduce((t, f) => t + statSync(f).size, 0);
console.log(`${adlar.length} doku ve gök: ${(boy / 1048576).toFixed(2)} MB; bir açılış görüntüsü ${(statSync(join(T, `giris_${kosanlar[0]}_dik.webp`)).size / 1024) | 0} KB`);
w.close();
p.kill();
await sunucu.close();
await bekle(600);
try {
  rmSync(profil, { recursive: true, force: true });
} catch {}
process.exit(0);
