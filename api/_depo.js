/**
 * Depo (Upstash Redis, REST ile). Adresi ve anahtarı Vercel'de depo bağlanınca kendiliğinden gelir.
 * Bilgisayarda denerken (KOS_YEREL, bkz. vite.config.js) onun yerine bir dosya kullanılır.
 */
import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

const adres = () => process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
export const depoVar = () => !!(process.env.KOS_YEREL || adres());

/** Kullanılan birkaç Redis komutunun sade karşılığı */
export function yurut(db, [k, ad, ...a]) {
  const h = () => (db[ad] ??= {});
  switch (k) {
    case 'SET': return (db[ad] = String(a[0])), 'OK';
    case 'GET': return db[ad] ?? null;
    case 'DEL': return Number(delete db[ad]);
    case 'INCR': return Number((db[ad] = String(Number(db[ad] ?? 0) + 1)));
    case 'EXPIRE': return 1;
    case 'HSET': return (h()[a[0]] = String(a[1])), 1;
    case 'HGET': return db[ad]?.[a[0]] ?? null;
    case 'HDEL': return Number(delete h()[a[0]]);
    case 'HKEYS': return Object.keys(db[ad] ?? {});
    case 'HINCRBY': return Number((h()[a[0]] = String(Number(h()[a[0]] ?? 0) + Number(a[1]))));
    case 'HGETALL': return Object.entries(db[ad] ?? {}).flat();
  }
  throw new Error(`bilinmeyen komut ${k}`);
}

export async function depo(...komutlar) {
  const yerel = process.env.KOS_YEREL;
  if (yerel) {
    const db = existsSync(yerel) ? JSON.parse(readFileSync(yerel, 'utf8')) : {};
    const l = komutlar.map((k) => yurut(db, k));
    mkdirSync(dirname(yerel), { recursive: true });
    writeFileSync(yerel, JSON.stringify(db));
    return l;
  }
  const anahtar = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  const c = await fetch(`${adres()}/pipeline`, { method: 'POST', headers: { Authorization: `Bearer ${anahtar}` }, body: JSON.stringify(komutlar), signal: AbortSignal.timeout(6000) });
  if (!c.ok) throw new Error(`depo ${c.status}`);
  const l = await c.json();
  const hata = l.find((q) => q.error);
  if (hata) throw new Error(`depo: ${hata.error}`);
  return l.map((q) => q.result);
}

/** HGETALL düz bir liste verir: [alan, değer, alan, değer] */
export const nesne = (l) => Object.fromEntries(Array.from({ length: (l?.length ?? 0) / 2 }, (_, i) => [l[i * 2], l[i * 2 + 1]]));

/** Batman'da bugün, YYYY-AA-GG */
export const bugun = (t = Date.now()) => new Date(t).toLocaleDateString('sv-SE', { timeZone: 'Europe/Istanbul' });
export const ESNAF = 'kos:esnaf';
export const AYAR = 'kos:ayar';
export const gorselAdi = (k) => `kos:gorsel:${k}`;
/** Sayaç: her ay bir liste, içinde "esnaf|gün|olay" → kaç kez */
export const ayAdi = (gun) => `kos:sayi:${gun.slice(0, 7)}`;

export const cevap = (v, status = 200, baslik = {}) => new Response(v === null ? null : JSON.stringify(v), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...baslik } });
/** İstek oyunun kendi sayfasından mı geliyor */
export const ayniSite = (req) => {
  const k = req.headers.get('origin');
  return !!k && URL.canParse(k) && new URL(k).host === req.headers.get('host');
};

// Panel girişi: şifre Vercel'de PANEL_SIFRE adıyla durur. Doğru şifre 7 gün geçerli, imzalı bir çerez kazandırır
const ozet = (s) => createHash('sha256').update(String(s)).digest();
const GUN7 = 7 * 86400;
export const sifre = () => process.env.PANEL_SIFRE ?? '';
export const sifreDogru = (s) => timingSafeEqual(ozet(s), ozet(sifre()));
const imza = (son) => createHmac('sha256', ozet(`kos-panel:${sifre()}`)).update(String(son)).digest('hex');
const cerez = (v, sure, req) => `kos_panel=${v}; Path=/api/panel; HttpOnly; SameSite=Strict; Max-Age=${sure}${req.url.startsWith('https:') ? '; Secure' : ''}`;
export const girisCerezi = (req) => {
  const son = Math.floor(Date.now() / 1000) + GUN7;
  return cerez(`${son}.${imza(son)}`, GUN7, req);
};
export const cikisCerezi = (req) => cerez('', 0, req);
export const girili = (req) => {
  const [son, i] = (/(?:^|;\s*)kos_panel=([^;]+)/.exec(req.headers.get('cookie') ?? '')?.[1] ?? '').split('.');
  return !!i && sifre().length > 0 && Number(son) > Date.now() / 1000 && timingSafeEqual(ozet(i), ozet(imza(son)));
};
