/** Oyuna giden liste: bugün yayında olan reklamlar ve Instagram adı */
import { bugun, cevap } from './depo.js';

const GIDEN = ['id', 'ad', 'kategori', 'alanlar', 'aciklama', 'satir', 'telefon', 'adres', 'renk', 'gorsel', 'bas', 'son'];

export function GET(_req, { depo }) {
  const g = bugun();
  const acik = depo.esnaflar().filter((r) => r.acik && (!r.bas || r.bas <= g) && (!r.son || g <= r.son));
  return cevap({ instagram: depo.instagram(), esnaflar: acik.map((r) => Object.fromEntries(GIDEN.map((k) => [k, r[k]]))) });
}
