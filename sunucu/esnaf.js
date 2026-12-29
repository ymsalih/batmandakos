/** Görülme sayacı: oyundan [[id, olay], …] gelir, o günün sayıları birer artar. Oyuncuya ait hiçbir şey saklanmaz */
import { OLAYLAR } from '../yetistir/src/esnaflar.js';
import { ayniSite, bugun } from './depo.js';

/** Aynı yerden dakikada en çok bu kadar istek. Adres yalnız bellekte ve o dakika tutulur */
const DAKIKADA = 40;
/** Bir istekte en çok bu kadar olay: bütün alanların bütün yerleri ve boşları */
const ISTEKTE = 60;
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
    v = t.length < 5000 ? JSON.parse(t) : null;
  } catch {
    return bitti(400);
  }
  if (!Array.isArray(v) || !v.length || v.length > ISTEKTE) return bitti(400);
  const bilinen = new Set(['bos', ...depo.esnaflar().map((e) => e.id)]);
  if (!v.every((q) => Array.isArray(q) && bilinen.has(q[0]) && OLAYLAR.includes(q[1]))) return bitti(400);
  for (const [id, olay] of v) depo.say(id, bugun(), olay);
  return bitti(204);
}
