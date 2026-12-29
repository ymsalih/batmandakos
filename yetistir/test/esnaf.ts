/** Paneli, sayacı ve listeyi (sunucu/) bellekteki bir depoyla dener: npm run esnaf */
import assert from 'node:assert/strict';

// @ts-ignore: sunucu dosyaları düz JavaScript
const [{ bugun }, { yonlendir }, { yerelDepo }] = await Promise.all(['depo', 'yol', 'yerel'].map((a) => import(`../../sunucu/${a}.js`)));
const o0 = { depo: yerelDepo(':memory:'), sifre: '' };
const git = (r: Request): Promise<Response> => yonlendir(r, o0);

const SITE = 'https://oyun.test';
let cerez = '';
let ip = 0;
const istek = (yol: string, v: unknown, bas: Record<string, string> = {}): Request =>
  new Request(SITE + yol, { method: 'POST', body: typeof v === 'string' ? v : JSON.stringify(v), headers: { origin: SITE, 'cf-connecting-ip': `10.0.0.${ip++}`, cookie: cerez, ...bas } });
const say = (id: string, olay: string, bas = {}): Promise<Response> => git(istek('/api/esnaf', { id, olay }, bas));
const p = async (v: unknown, bas = {}) => {
  const r: Response = await git(istek('/api/panel', v, bas));
  return { d: r.status, c: r.headers.get('set-cookie') ?? '', v: await r.json() };
};
const oyunda = async () => (await git(new Request(`${SITE}/api/liste`))).json();

// Şifre konmamışken oyun çalışır, panel açılmaz
assert.deepEqual(await oyunda(), { whatsapp: '', esnaflar: [] });
assert.equal((await say('bos', 'izlendi')).status, 204);
assert.equal((await p({ is: 'giris', sifre: '' })).d, 503, 'boş şifreyle girilemez');
o0.sifre = 'kisa';
assert.equal((await p({ is: 'giris', sifre: 'kisa' })).d, 503, 'kısa şifre kabul edilmez');
o0.sifre = 'sahte-sifre-1';
assert.equal((await git(new Request(`${SITE}/api/yok`))).status, 404);
assert.equal((await git(new Request(`${SITE}/api/panel`))).status, 405);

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
const r: Response = await git(new Request(`${SITE}/api/gorsel?k=${k}`));
assert.equal(r.headers.get('content-type'), 'image/webp');
assert.deepEqual(Buffer.from(await r.arrayBuffer()), webp);
assert.equal((await git(new Request(`${SITE}/api/gorsel?k=../x`))).status, 404);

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
assert.equal((await git(istek('/api/esnaf', '{bozuk'))).status, 400);
assert.equal((await git(istek('/api/esnaf', 'null'))).status, 400);
assert.equal((await say(id, 'izlendi', { origin: 'https://baska.test' })).status, 403);
const l: number[] = [];
for (let i = 0; i < 45; i++) l.push((await say('bos', 'acildi', { 'cf-connecting-ip': '10.9.9.9' })).status);
assert.equal(l.filter((x) => x === 204).length, 40);
assert.equal((await p({ is: 'liste' })).v.sayilar[id][bugun()].izlendi, 3);

// Silme: görseli de gider, sayıları kalır
assert.equal((await p({ is: 'sil', id })).d, 200);
assert.equal((await oyunda()).esnaflar.length, 0);
assert.equal((await git(new Request(`${SITE}/api/gorsel?k=${k}`))).status, 404);
assert.equal((await p({ is: 'liste' })).v.sayilar[id][bugun()].izlendi, 3);

// Şifre denemesi sınırı
let son = 0;
for (let i = 0; i < 12; i++) son = (await p({ is: 'giris', sifre: `x${i}` })).d;
assert.equal(son, 429);
console.log('panel, sayaç ve liste doğru');
