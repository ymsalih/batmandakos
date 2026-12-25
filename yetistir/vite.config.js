import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { defineConfig } from 'vite';

const K = import.meta.dirname;
/** Doku çizen dosyalar: biri değişince public/m/t eskir */
export const DOKU_KODU = ['afis', 'ata', 'bulvar', 'dortyol', 'esya', 'gezi', 'geziesya', 'kulliye', 'site', 'stat', 'yol'];
export const dokuOzeti = () => {
  const h = createHash('sha1');
  for (const a of DOKU_KODU) h.update(readFileSync(join(K, `src/${a}.ts`), 'utf8').replace(/\r\n/g, '\n'));
  return h.digest('hex').slice(0, 12);
};

export default defineConfig(() => {
  const L = join(K, 'public/m/t/liste.json');
  const liste = existsSync(L) ? JSON.parse(readFileSync(L, 'utf8')) : { ozet: '', adlar: [] };
  const guncel = liste.ozet === dokuOzeti();
  if (!guncel) console.warn('\n  Doku kodu değişmiş, telefondaki hazır resimler eski. Telefon bunları kendisi çizer ve geç açılır.\n  Yenilemek için: npm run doku\n');
  const h = createHash('sha1');
  for (const f of readdirSync(join(K, 'public'), { recursive: true, withFileTypes: true }))
    if (f.isFile()) h.update(f.name).update(readFileSync(join(f.parentPath, f.name)));
  return { define: { __HAZIR__: JSON.stringify(guncel ? liste.adlar : []), __SURUM__: JSON.stringify(h.digest('hex').slice(0, 8)) } };
});
