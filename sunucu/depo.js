/** Reklamların, WhatsApp numarasının, görsellerin ve sayıların deposu (SQLite) ile panel girişinin imzası */
import { createHash, createHmac, timingSafeEqual } from 'node:crypto';

const TABLOLAR = [
  'CREATE TABLE IF NOT EXISTS esnaf (id TEXT PRIMARY KEY, veri TEXT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS ayar (ad TEXT PRIMARY KEY, deger TEXT NOT NULL) WITHOUT ROWID',
  'CREATE TABLE IF NOT EXISTS gorsel (k TEXT PRIMARY KEY, veri TEXT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS sayi (id TEXT, gun TEXT, olay TEXT, kez INTEGER NOT NULL, PRIMARY KEY (id, gun, olay)) WITHOUT ROWID',
];

/** sql: Cloudflare'in ctx.storage.sql'i ya da bilgisayardaki karşılığı (yerel.js) */
export function depoAc(sql) {
  const al = (s, ...a) => sql.exec(s, ...a).toArray();
  for (const t of TABLOLAR) al(t);
  return {
    esnaflar: () => al('SELECT veri FROM esnaf ORDER BY rowid').map((q) => JSON.parse(q.veri)),
    esnaf: (id) => al('SELECT veri FROM esnaf WHERE id = ?', id).map((q) => JSON.parse(q.veri))[0],
    esnafYaz: (e) => al('INSERT INTO esnaf VALUES (?, ?) ON CONFLICT (id) DO UPDATE SET veri = excluded.veri', e.id, JSON.stringify(e)),
    esnafSil: (id) => al('DELETE FROM esnaf WHERE id = ?', id),
    whatsapp: () => al("SELECT deger FROM ayar WHERE ad = 'whatsapp'")[0]?.deger ?? '',
    whatsappYaz: (n) => al("INSERT INTO ayar VALUES ('whatsapp', ?) ON CONFLICT (ad) DO UPDATE SET deger = excluded.deger", n),
    gorsel: (k) => al('SELECT veri FROM gorsel WHERE k = ?', k)[0]?.veri,
    gorselYaz: (k, veri) => al('INSERT INTO gorsel VALUES (?, ?) ON CONFLICT (k) DO NOTHING', k, veri),
    gorselSil: (k) => al('DELETE FROM gorsel WHERE k = ?', k),
    say: (id, gun, olay) => al('INSERT INTO sayi VALUES (?, ?, ?, 1) ON CONFLICT (id, gun, olay) DO UPDATE SET kez = kez + 1', id, gun, olay),
    /** O günden bugüne: [{ id, gun, olay, kez }] */
    sayilar: (gunden) => al('SELECT id, gun, olay, kez FROM sayi WHERE gun >= ?', gunden),
  };
}

/** Batman'da bugün, YYYY-AA-GG */
export const bugun = (t = Date.now()) => new Date(t).toLocaleDateString('sv-SE', { timeZone: 'Europe/Istanbul' });

export const cevap = (v, status = 200, baslik = {}) => new Response(JSON.stringify(v), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...baslik } });
/** İstek oyunun kendi sayfasından mı geliyor */
export const ayniSite = (req) => req.headers.get('origin') === new URL(req.url).origin;

// Panel girişi: şifre Cloudflare'de PANEL_SIFRE adıyla durur. Doğru şifre 7 gün geçerli, imzalı bir çerez kazandırır
const ozet = (s) => createHash('sha256').update(String(s)).digest();
const GUN7 = 7 * 86400;
export const sifreDogru = (s, sifre) => timingSafeEqual(ozet(s), ozet(sifre));
const imza = (son, sifre) => createHmac('sha256', ozet(`kos-panel:${sifre}`)).update(String(son)).digest('hex');
const cerez = (v, sure, req) => `kos_panel=${v}; Path=/api/panel; HttpOnly; SameSite=Strict; Max-Age=${sure}${req.url.startsWith('https:') ? '; Secure' : ''}`;
export const girisCerezi = (req, sifre) => {
  const son = Math.floor(Date.now() / 1000) + GUN7;
  return cerez(`${son}.${imza(son, sifre)}`, GUN7, req);
};
export const cikisCerezi = (req) => cerez('', 0, req);
export const girili = (req, sifre) => {
  const [son, i] = (/(?:^|;\s*)kos_panel=([^;]+)/.exec(req.headers.get('cookie') ?? '')?.[1] ?? '').split('.');
  return !!i && sifre.length > 0 && Number(son) > Date.now() / 1000 && timingSafeEqual(ozet(i), ozet(imza(son, sifre)));
};
