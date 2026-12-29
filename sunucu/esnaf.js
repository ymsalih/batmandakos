/** Görülme sayacı: oyundan { id, olay } gelir, o günün sayısı bir artar. Oyuncuya ait hiçbir şey saklanmaz */
import { OLAYLAR } from '../yetistir/src/esnaflar.js';
import { ayniSite, bugun } from './depo.js';

/** Aynı yerden dakikada en çok bu kadar olay. Adres yalnız bellekte ve o dakika tutulur */
const DAKIKADA = 40;
let dakika = 0;
let gelen = new Map();

const bitti = (status) => new Response(null, { status });

export async function POST(req, { depo }) {
  if (!ayniSite(req)) return bitti(403);
  const m = Math.floor(Date.now() / 60000);
  if (m !== dakika) [dakika, gelen] = [m, new Map()];
  const kim = req.headers.get('cf-connecting-ip') ?? '';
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
  if (v.id !== 'bos' && !depo.esnaf(v.id)) return bitti(400);
  depo.say(v.id, bugun(), v.olay);
  return bitti(204);
}
