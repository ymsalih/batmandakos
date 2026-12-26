/** Oyuna giden liste: bugün yayında olan reklamlar ve WhatsApp numarası. Bir dakika önbellekte durur */
import { AYAR, ESNAF, bugun, cevap, depo, depoVar, nesne } from './_depo.js';

const ALANLAR = ['id', 'ad', 'kategori', 'paket', 'aciklama', 'satir', 'telefon', 'adres', 'renk', 'gorsel', 'bas', 'son'];

export async function GET() {
  if (!depoVar()) return cevap({ whatsapp: '', esnaflar: [] });
  try {
    const [e, a] = await depo(['HGETALL', ESNAF], ['HGETALL', AYAR]);
    const g = bugun();
    const l = Object.values(nesne(e)).map((s) => JSON.parse(s));
    const esnaflar = l.filter((r) => r.acik && (!r.bas || r.bas <= g) && (!r.son || g <= r.son)).map((r) => Object.fromEntries(ALANLAR.map((k) => [k, r[k]])));
    return cevap({ whatsapp: nesne(a).whatsapp ?? '', esnaflar }, 200, { 'cache-control': process.env.KOS_YEREL ? 'no-store' : 'public, max-age=0, s-maxage=60, stale-while-revalidate=600' });
  } catch (h) {
    console.error(h.message);
    return cevap({ hata: 'depo' }, 502);
  }
}
