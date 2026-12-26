// Telefon takımı: yetistir/public → yetistir/public/m. Dokular yarı boya iner, koşanlarla ağaçlar sadeleşir. `node mobil.mjs [ad ...]`
import { mkdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Logger, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { draco, prune, simplifyPrimitive, weldPrimitive } from '@gltf-transform/functions';
import draco3d from 'draco3dgltf';
import { MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';

const P = join(dirname(fileURLToPath(import.meta.url)), '../../yetistir/public');
mkdirSync(join(P, 'm'), { recursive: true });
await MeshoptSimplifier.ready;
const io = new NodeIO().setLogger(new Logger(Logger.Verbosity.ERROR)).registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'draco3d.decoder': await draco3d.createDecoderModule(), 'draco3d.encoder': await draco3d.createEncoderModule() });
const yarim = async (q) => {
  const { width: w, height: h } = await sharp(q).metadata();
  const k = Math.max(w, h) > 256 ? 0.5 : 1;
  return sharp(q).resize(Math.round(w * k), Math.round(h * k), { kernel: 'lanczos3' }).webp({ quality: 84, alphaQuality: 90 }).toBuffer();
};
const mb = (f) => (statSync(f).size / 1048576).toFixed(2);

/** Duran binalar telefonda model değil hazır resimdir (kabartma.mjs) */
const RESIM = /^(s_|d_|b_|z_|a_(krem|pembe|gri|ofis|eski)__|v_(kule|lacivert|tas|kavis|turuncu|avmpark|avmkuyu|kulliye|minare)__)/;

async function model(ad) {
  const d = await io.read(join(P, `${ad}.glb`));
  for (const n of d.getRoot().listNodes()) if (RESIM.test(n.getName())) n.dispose();
  await d.transform(prune());
  let [once, sonra] = [0, 0];
  for (const m of d.getRoot().listMeshes())
    for (const p of m.listPrimitives()) {
      const n = p.getIndices().getCount() / 3;
      once += n;
      // Hata payı modelin boyunun binde 1,2'si (insanda 2 mm). Binalara dokunulmaz: gölgesi dokuya işlidir, köşeleri kararır
      if (n > 700 && (ad === 'kosan' || /^(a_cam|a_palmiye|v_refuj|v_agac)/.test(m.getName()))) {
        weldPrimitive(p);
        simplifyPrimitive(p, { simplifier: MeshoptSimplifier, ratio: 0.45, error: 0.0012 });
      }
      // Kaldırımdaki insanlar kameradan uzak: 4 mm hata seçilmez
      else if (n > 300 && ad === 'gulistan' && /^kisi/.test(p.getMaterial()?.getName() ?? '')) {
        weldPrimitive(p);
        simplifyPrimitive(p, { simplifier: MeshoptSimplifier, ratio: 0.5, error: 0.0022 });
      }
      sonra += p.getIndices().getCount() / 3;
    }
  await Promise.all(d.getRoot().listTextures().map(async (t) => t.setImage(await yarim(Buffer.from(t.getImage()))).setMimeType('image/webp')));
  await d.transform(draco({ method: 'edgebreaker' }));
  await io.write(join(P, 'm', `${ad}.glb`), d);
  console.log(ad.padEnd(9), `${Math.round(once / 1000)} → ${Math.round(sonra / 1000)} bin üçgen`, `${mb(join(P, `${ad}.glb`))} → ${mb(join(P, 'm', `${ad}.glb`))} MB`);
}
const sec = process.argv.slice(2);
await Promise.all((sec.length ? sec : ['gulistan', 'elma', 'bulvar', 'ata', 'gezi', 'kosan', 'engel']).map(model));
if (!sec.length) for (const a of ['zemin_ana', 'zemin_ana_n']) await sharp(await yarim(join(P, `${a}.webp`))).toFile(join(P, 'm', `${a}.webp`));
