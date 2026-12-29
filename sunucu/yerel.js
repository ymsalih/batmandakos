/** Bilgisayarda denerken: Cloudflare'in deposu yerine bir SQLite dosyası (ya da ':memory:') */
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { depoAc } from './depo.js';

export function yerelDepo(dosya) {
  if (dosya !== ':memory:') mkdirSync(dirname(dosya), { recursive: true });
  const db = new DatabaseSync(dosya);
  const depo = depoAc({
    exec(s, ...a) {
      const l = db.prepare(s).all(...a);
      return { toArray: () => l };
    },
  }, () => setImmediate(() => depo.bosalt()));
  return depo;
}
