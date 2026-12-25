// Telefonda duran binaların resimleri: `npm run kabartma [-- sokak ata ozal]`. Çekimi yetistir/test/kabartma.ts yapar, burası dosyalara yazar.
// Dükkân, tezgâh, bina ya da bulvar modeli (*.glb) değişince çalıştırılır.
import { statSync } from 'node:fs';
import { join } from 'node:path';
import { KOK, ac, ev, kapat, yaz } from './tarayici.mjs';

await ac(false);
const sec = process.argv.slice(2);
for (const ad of sec.length ? sec : await ev(`Object.keys((await import('/src/kabartma.ts')).KABARTMA)`)) {
  const r = await ev(`await (await import('/test/kabartma.ts')).kabart('${ad}')`);
  const f = (son) => join(KOK, `yetistir/public/m/kabartma_${ad}.${son}`);
  yaz(f('webp'), r.resim);
  yaz(f('bin'), r.veri);
  console.log(ad, r.ozet, ['webp', 'bin'].map((s) => `${s} ${(statSync(f(s)).size / 1024) | 0} KB`).join(', '));
}
await kapat();
