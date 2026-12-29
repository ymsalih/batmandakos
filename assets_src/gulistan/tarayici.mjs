// Oyunu görünmez bir tarayıcıda açar (doku.mjs ve kabartma.mjs ve alan.mjs kullanır). TARAYICI ortam değişkeniyle başka tarayıcı seçilir
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

export const KOK = join(dirname(fileURLToPath(import.meta.url)), '../..');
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
export const ev = async (x) => {
  const r = (await cmd('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true, replMode: true })).result;
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
  return r.result.value;
};
export const ac = async (telefon, esnaf = 'yok') => {
  await cmd('Emulation.setDeviceMetricsOverride', { width: telefon ? 750 : 1280, height: telefon ? 1000 : 720, deviceScaleFactor: 1, mobile: telefon });
  await cmd('Emulation.setTouchEmulationEnabled', { enabled: telefon });
  await cmd('Page.navigate', { url: `http://localhost:5199/?debug&esnaf=${esnaf}` });
  for (let i = 0; i < 400; i++) {
    await bekle(150);
    if (await ev('!!(window.game && game.view.hazir)').catch(() => false)) break;
  }
  await ev('window.DUR = true; while (!game.view.tam) { game.view.calis(50); await new Promise((r) => setTimeout(r)); } 0');
};
/** Ekranın bir köşesini (x, y, en, boy) webp olarak dosyaya yazar; olcek: küçültme */
export const cek = async (f, [x, y, width, height], olcek) => writeFileSync(f, Buffer.from((await cmd('Page.captureScreenshot', { format: 'webp', quality: 78, clip: { x, y, width, height, scale: olcek } })).result.data, 'base64'));
export const yaz = (f, veri) => writeFileSync(f, Buffer.from(veri.split(',')[1], 'base64'));
await cmd('Page.enable');
await cmd('Runtime.enable');
export const kapat = async () => {
  w.close();
  p.kill();
  await sunucu.close();
  await bekle(600);
  try {
    rmSync(profil, { recursive: true, force: true });
  } catch {}
  process.exit(0);
};
