// Pişmiş dokuların rengini sokaktaki gibi soluklaştırır: node renk.mjs <glb> ... | node renk.mjs <webp> ...
// Doygunluk parça adına göre: çarşı eşyası en çok, binalar az, insanlar hiç değişmez.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import sharp from 'sharp';
import { readFileSync, writeFileSync } from 'node:fs';
const DOY = [[/^s_zuccaciye/, 0.3], [/^s_/, 0.55], [/^z_/, 0.85], [/^v_(kulliye|minare|kultur)/, 1], [/^v_(oto3|oto4|kamyonet|traktor|kamyon|rampa)/, 0.95], [/^v_/, 0.82], [/^a_(krem|pembe|gri|ofis|eski|cami)/, 0.78], [/^a_/, 0.85], [/^d_manav/, 0.85], [/^d_/, 0.62], [/^e_(kasa|tezgah)/, 0.82], [/^e_/, 0.66], [/^b_/, 0.72], [/Yaprak/, 0.72], [/^g_turbe/, 0.72], [/^g_/, 0.86], [/^uzak_elma/, 0.6], [/^uzak_carsi/, 0.85], [/^uzak_bina/, 0.72], [/^uzak/, 0.62]];
const k = (ad) => DOY.find(([r]) => r.test(ad))?.[1] ?? 1;
const cevir = (b, q) => sharp(b).modulate({ saturation: q }).webp({ quality: 84 }).toBuffer();
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
await Promise.all(process.argv.slice(2).map(async (yol) => {
  if (yol.endsWith('.webp')) return writeFileSync(yol, await cevir(readFileSync(yol), k(yol.split('/').pop())));
  const d = await io.read(yol);
  const is = new Map();
  for (const m of d.getRoot().listMaterials()) { const t = m.getBaseColorTexture(); if (t) is.set(t, k(m.getName())); }
  await Promise.all([...is].filter(([, q]) => q < 1).map(async ([t, q]) => t.setImage(new Uint8Array(await cevir(t.getImage(), q))).setMimeType('image/webp')));
  await io.write(yol, d);
}));
