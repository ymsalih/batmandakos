/** Oyuna giden liste: bugün yayında olan reklamlar ve WhatsApp numarası */
import { bugun, cevap } from './depo.js';

const ALANLAR = ['id', 'ad', 'kategori', 'paket', 'aciklama', 'satir', 'telefon', 'adres', 'renk', 'gorsel', 'bas', 'son'];

export function GET(_req, { depo }) {
  const g = bugun();
  const acik = depo.esnaflar().filter((r) => r.acik && (!r.bas || r.bas <= g) && (!r.son || g <= r.son));
  return cevap({ whatsapp: depo.whatsapp(), esnaflar: acik.map((r) => Object.fromEntries(ALANLAR.map((k) => [k, r[k]]))) });
}
