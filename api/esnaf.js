/** Görülme sayacı: oyundan { id, olay } gelir, o günün sayısı bir artar. Oyuncuya ait hiçbir şey saklanmaz */
import { OLAYLAR } from '../yetistir/src/esnaflar.js';
import { ESNAF, ayAdi, ayniSite, bugun, depo, depoVar } from './_depo.js';

/** Aynı yerden dakikada en çok bu kadar olay. Adres yalnız bellekte ve o dakika tutulur */
const DAKIKADA = 40;
let dakika = 0;
let gelen = new Map();
/** Bilinen reklamlar; dakikada bir tazelenir */
let bilinen = { t: 0, l: new Set() };

const bitti = (status) => new Response(null, { status });

export async function POST(req) {
  if (!ayniSite(req)) return bitti(403);
  const m = Math.floor(Date.now() / 60000);
  if (m !== dakika) [dakika, gelen] = [m, new Map()];
  const kim = req.headers.get('x-forwarded-for')?.split(',')[0] ?? '';
  const n = (gelen.get(kim) ?? 0) + 1;
  gelen.set(kim, n);
  if (n > DAKIKADA) return bitti(429);
  let v;
  try {
    const t = await req.text();
    v = t.length < 200 ? JSON.parse(t) : null;
  } catch {
    return bitti(400);
  }
  if (typeof v?.id !== 'string' || !OLAYLAR.includes(v.olay)) return bitti(400);
  if (!depoVar()) return bitti(503);
  try {
    if (v.id !== 'bos' && !bilinen.l.has(v.id) && (process.env.KOS_YEREL || Date.now() - bilinen.t > 60000)) bilinen = { t: Date.now(), l: new Set((await depo(['HKEYS', ESNAF]))[0]) };
    if (v.id !== 'bos' && !bilinen.l.has(v.id)) return bitti(400);
    const g = bugun();
    await depo(['HINCRBY', ayAdi(g), `${v.id}|${g}|${v.olay}`, 1]);
  } catch (h) {
    console.error(h.message);
    return bitti(502);
  }
  return bitti(204);
}
