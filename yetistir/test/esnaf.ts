/** Paneli, sayacı ve listeyi (api/) sahte bir depoyla dener: npm run esnaf */
import assert from 'node:assert/strict';
import { createServer } from 'node:http';

// @ts-ignore: sunucu dosyaları düz JavaScript
const { bugun, yurut } = await import('../../api/_depo.js');
const db: Record<string, unknown> = {};
const s = createServer(async (q, c) => {
  let g = '';
  for await (const p of q) g += p;
  assert.equal(q.headers.authorization, 'Bearer deneme');
  assert.equal(q.url, '/pipeline');
  c.end(JSON.stringify((JSON.parse(g) as unknown[]).map((k) => ({ result: yurut(db, k) }))));
});
await new Promise<void>((r) => s.listen(0, '127.0.0.1', r));
const { port } = s.address() as { port: number };
// @ts-ignore
const [sayac, panel, liste, gorsel] = await Promise.all(['esnaf', 'panel', 'liste', 'gorsel'].map((a) => import(`../../api/${a}.js`)));

const SITE = 'https://oyun.test';
let cerez = '';
let ip = 0;
const istek = (yol: string, v: unknown, bas: Record<string, string> = {}): Request =>
  new Request(SITE + yol, { method: 'POST', body: typeof v === 'string' ? v : JSON.stringify(v), headers: { origin: SITE, host: 'oyun.test', 'x-forwarded-for': `10.0.0.${ip++}`, cookie: cerez, ...bas } });
const say = (id: string, olay: string, bas = {}): Promise<Response> => sayac.POST(istek('/api/esnaf', { id, olay }, bas));
const p = async (v: unknown, bas = {}) => {
  const r: Response = await panel.POST(istek('/api/panel', v, bas));
  return { d: r.status, c: r.headers.get('set-cookie') ?? '', v: await r.json() };
};
const oyunda = async () => (await liste.GET()).json();

// Kurulum eksikken
assert.equal((await say('bos', 'izlendi')).status, 503);
assert.equal((await p({ is: 'giris', sifre: '' })).d, 503);
assert.deepEqual(await oyunda(), { whatsapp: '', esnaflar: [] });
process.env.KV_REST_API_URL = `http://127.0.0.1:${port}`;
process.env.KV_REST_API_TOKEN = 'deneme';
assert.equal((await p({ is: 'giris', sifre: '' })).d, 503, 'şifre konmamışken boş şifreyle girilemez');
process.env.PANEL_SIFRE = 'kisa';
assert.equal((await p({ is: 'giris', sifre: 'kisa' })).d, 503, 'kısa şifre kabul edilmez');
process.env.PANEL_SIFRE = 'sahte-sifre-1';

// Giriş
assert.equal((await p({ is: 'liste' })).d, 401);
assert.equal((await p({ is: 'giris', sifre: 'yanlis' })).d, 401);
assert.equal((await p({ is: 'giris', sifre: 'sahte-sifre-1' }, { origin: 'https://baska.test' })).d, 403);
const g = await p({ is: 'giris', sifre: 'sahte-sifre-1' });
assert.equal(g.d, 200);
assert.match(g.c, /HttpOnly; SameSite=Strict; Max-Age=604800; Secure/);
cerez = g.c.split(';')[0];
assert.equal((await p({ is: 'liste' })).d, 200);
assert.equal((await p({ is: 'liste' }, { cookie: cerez.replace(/.$/, (c) => (c === 'a' ? 'b' : 'a')) })).d, 401, 'bozuk çerez');
assert.equal((await p({ is: 'liste' }, { cookie: `kos_panel=9999999999.${cerez.split('.')[1]}` })).d, 401, 'süresi uzatılmış çerez');

// Reklam ekleme
const webp = Buffer.concat([Buffer.from('RIFF\0\0\0\0WEBPVP8 '), Buffer.alloc(50)]);
assert.equal((await p({ is: 'kaydet', esnaf: { ad: ' ' } })).d, 400);
assert.equal((await p({ is: 'kaydet', esnaf: { ad: 'X', adres: 'javascript:alert(1)' } })).d, 400);
assert.equal((await p({ is: 'kaydet', esnaf: { ad: 'X', bas: '2027-02-01', son: '2027-01-01' } })).d, 400);
assert.equal((await p({ is: 'kaydet', esnaf: { ad: 'X' }, gorsel: Buffer.from('<svg onload=1>').toString('base64') })).d, 400);
const e = await p({ is: 'kaydet', esnaf: { ad: 'Çağrı Kebap', kategori: 'yeme', paket: 'altin', aciklama: 'Ayran bizden!', renk: 2 }, gorsel: webp.toString('base64') });
assert.equal(e.d, 200);
const id: string = e.v.id;
assert.match(id, /^cagri-kebap-[0-9a-f]{6}$/);
let o = await oyunda();
assert.equal(o.esnaflar.length, 1);
assert.equal(o.esnaflar[0].eklendi, undefined, 'oyuna yalnız gereken alanlar gider');
const k = o.esnaflar[0].gorsel;
const r: Response = await gorsel.GET(new Request(`${SITE}/api/gorsel?k=${k}`));
assert.equal(r.headers.get('content-type'), 'image/webp');
assert.deepEqual(Buffer.from(await r.arrayBuffer()), webp);
assert.equal((await gorsel.GET(new Request(`${SITE}/api/gorsel?k=../x`))).status, 404);

// Düzenleme görseli korur; tarih ve kapatma yayından kaldırır
assert.equal((await p({ is: 'kaydet', esnaf: { ...o.esnaflar[0], aciklama: 'Yeni söz' } })).d, 200);
o = await oyunda();
assert.deepEqual([o.esnaflar[0].aciklama, o.esnaflar[0].gorsel], ['Yeni söz', k]);
await p({ is: 'kaydet', esnaf: { ...o.esnaflar[0], son: '2020-01-01' } });
assert.equal((await oyunda()).esnaflar.length, 0, 'süresi biten görünmez');
await p({ is: 'kaydet', esnaf: { ...o.esnaflar[0], bas: bugun(), son: bugun(), acik: false } });
assert.equal((await oyunda()).esnaflar.length, 0, 'kapalı olan görünmez');
await p({ is: 'kaydet', esnaf: { ...o.esnaflar[0], bas: bugun(), son: bugun() } });
assert.equal((await oyunda()).esnaflar.length, 1);

// WhatsApp
assert.equal((await p({ is: 'ayar', whatsapp: '123' })).d, 400);
await p({ is: 'ayar', whatsapp: '0500 000 00 00' });
assert.equal((await oyunda()).whatsapp, '905000000000');

// Sayaç
for (let i = 0; i < 3; i++) assert.equal((await say(id, 'izlendi')).status, 204);
assert.equal((await say('bos', 'giris')).status, 204);
assert.equal((await say('yok-boyle-esnaf', 'izlendi')).status, 400);
assert.equal((await say(id, 'uydurma')).status, 400);
assert.equal((await sayac.POST(istek('/api/esnaf', '{bozuk'))).status, 400);
assert.equal((await sayac.POST(istek('/api/esnaf', 'null'))).status, 400);
assert.equal((await say(id, 'izlendi', { origin: 'https://baska.test' })).status, 403);
const l: number[] = [];
for (let i = 0; i < 45; i++) l.push((await say('bos', 'acildi', { 'x-forwarded-for': '10.9.9.9' })).status);
assert.equal(l.filter((x) => x === 204).length, 40);
assert.equal((await p({ is: 'liste' })).v.sayilar[id][bugun()].izlendi, 3);

// Silme: görseli de gider, sayıları kalır
assert.equal((await p({ is: 'sil', id })).d, 200);
assert.equal((await oyunda()).esnaflar.length, 0);
assert.equal((await gorsel.GET(new Request(`${SITE}/api/gorsel?k=${k}`))).status, 404);
assert.equal((await p({ is: 'liste' })).v.sayilar[id][bugun()].izlendi, 3);

// Şifre denemesi sınırı
let son = 0;
for (let i = 0; i < 12; i++) son = (await p({ is: 'giris', sifre: `x${i}` })).d;
assert.equal(son, 429);
s.close();
console.log('panel, sayaç ve liste doğru');
