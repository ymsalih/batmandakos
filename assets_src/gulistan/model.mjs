// Gülistan Caddesi modelleri: Sculta-Pipe betiklerini üretir (sculta/*.sculta) ve GLB'ye çevirir (ara/*.glb).
// Kullanım: node model.mjs <sculta-3d klasörü> [ad ad ...]
// Parça adı "malzeme__sıra": Blender'daki pisir.py malzemeyi bu addan seçer.
// Yerel eksen: x cadde boyunca, -y caddeye doğru, z yukarı. Cephe y=0'da.
import { mkdirSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { join } from 'node:path';

const sculta = await import(pathToFileURL(join(process.argv[2], 'lib/index.mjs')).href).catch(async () => {
  const { createRequire } = await import('node:module');
  const r = createRequire(join(process.argv[2], 'package.json'));
  return import(pathToFileURL(r.resolve('sculta-3d')).href);
});
const f = (v) => String(Math.round(v * 1000) / 1000);
const pt = (a) => `(${a.map(f).join(',')})`;

class M {
  constructor() { this.s = []; this.n = 0; this.r = 12345; }
  rnd() { this.r = (this.r * 1103515245 + 12345) % 2147483648; return this.r / 2147483648; }
  pick(a) { return a[Math.floor(this.rnd() * a.length)]; }
  p(mat, e) { this.s.push(`${mat}__${this.n++} = ${e}`); }
  /** İki köşeden kutu */
  b(mat, x0, y0, z0, x1, y1, z1, op = '') { this.p(mat, `box(${f(x1 - x0)},${f(y1 - y0)},${f(z1 - z0)},at=${pt([(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2])})${op}`); }
  c(mat, x, y, z, r, h, ax = 'z', seg = 12) { this.p(mat, `cyl(${f(r)},${f(h)},${seg},axis=${ax},at=${pt([x, y, z])})`); }
  s_(mat, x, y, z, sx, sy, sz, seg = 10) { this.p(mat, `sphere(1,${seg},rings=${Math.max(3, Math.round(seg * 0.55))}) | scale(${pt([sx, sy, sz]).slice(1, -1)}) | move(${pt([x, y, z]).slice(1, -1)})`); }
  tube(mat, pts, r) { this.p(mat, `tube([${pts.map(pt).join(',')}],r=${f(r)})`); }
  /** x-z düzleminde çizilen, y0..y1 kalınlığında levha */
  lev(mat, out, y0, y1, holes = []) {
    const P = (q) => `[${q.map(pt).join(',')}]`;
    this.p(mat, `extrude2d(${P(out)},${f(-y1)},${f(-y0)}${holes.length ? `,holes=[${holes.map(P).join(',')}]` : ''}) | rot(90,0,0)`);
  }
  /** y-z kesiti x boyunca uzatılır */
  kes(mat, prof, x0, x1) { this.p(mat, `extrude2d([${prof.map(pt).join(',')}],${f(x0)},${f(x1)}) | rot(90,0,90)`); }
}
const dik = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

function klima(m, x, z, y = 0) {
  m.b('klima', x, y - 0.42, z, x + 0.85, y - 0.1, z + 0.6);
  m.c('koyu', x + 0.32, y - 0.425, z + 0.3, 0.23, 0.03, 'y', 14);
  m.b('metal', x + 0.05, y - 0.4, z - 0.06, x + 0.8, y, z - 0.01);
}

function manken(m, x, y, kumas, etek, z = 0.12) {
  const e = (a, b) => `[${Array.from({ length: 8 }, (_, i) => pt([Math.cos((i * Math.PI) / 4) * a, Math.sin((i * Math.PI) / 4) * b])).join(',')}]`;
  const l = (mat, k) => m.p(mat, `loft([${k.map(([h, a, b]) => `(${f(h + z)},${e(a, b)})`).join(',')}]) | move(${f(x)},${f(y)},0)`);
  m.c('koyu', x, y, z + 0.02, 0.17, 0.03);
  l('manken', [[0.05, 0.1, 0.07], [0.5, 0.09, 0.07], [0.95, 0.15, 0.11]]);
  l(kumas, [[0.86, 0.17, 0.12], [1.05, 0.13, 0.1], [1.3, 0.19, 0.12], [1.42, 0.2, 0.1], [1.48, 0.07, 0.06]]);
  if (etek) l(etek, [[0.35, 0.27, 0.22], [0.7, 0.2, 0.16], [0.98, 0.14, 0.11]]);
  for (const s of [-1, 1]) m.tube(kumas, [[x + s * 0.19, y, z + 1.4], [x + s * 0.25, y - 0.02, z + 1.12], [x + s * 0.22, y - 0.08, z + 0.88]], 0.045);
  m.c('manken', x, y, z + 1.51, 0.05, 0.1);
  m.s_('manken', x, y, z + 1.65, 0.085, 0.1, 0.125);
}

/** Askılık: boru ve üstünde sıra sıra giysi */
function askilik(m, x0, x1, y, h, adet, z = 0) {
  m.tube('metal', [[x0, y, z + h], [x1, y, z + h]], 0.02);
  if (z < 0.3) for (const x of [x0, x1]) { m.tube('metal', [[x, y, z], [x, y, z + h]], 0.02); m.b('metal', x - 0.02, y - 0.25, z, x + 0.02, y + 0.25, z + 0.04); }
  for (let i = 0; i < adet; i++) {
    const x = x0 + ((i + 0.5) * (x1 - x0)) / adet;
    const k = `kumas${1 + Math.floor(m.rnd() * 8)}`;
    const L = 0.65 + m.rnd() * 0.35;
    m.p(k, `extrude2d([(-0.22,${f(-L)}),(0.22,${f(-L)}),(0.23,-0.12),(0.04,-0.03),(-0.04,-0.03),(-0.23,-0.12)],-0.024,0.024) | rot(90,0,90) | rot(0,0,${f(-35 + m.rnd() * 70)}) | move(${f(x)},${f(y)},${f(z + h)})`);
  }
}

// ------------------------------------------------------------------ Dükkânlar (5 m)

const W = 5;
function govde(m, o) {
  const { duvar = 'ic_beyaz', zemin = 'ic_zemin', cerceve = 'aluminyum', kapi = 1.9, kapiG = 1.1, tente = null, camAlt = 0.35, ic = 2.6 } = o;
  // İç mekân ("ic_" ile başlayan ve "urun" parçaları oyunda kendi ışığıyla parlar)
  m.b(zemin, 0.1, 0.25, 0.02, W - 0.1, ic, 0.12);
  m.b(duvar, 0.1, ic, 0.1, W - 0.1, ic + 0.08, 3.2);
  m.b(duvar, 0.02, 0.3, 0.1, 0.12, ic, 3.2);
  m.b(duvar, W - 0.12, 0.3, 0.1, W - 0.02, ic, 3.2);
  m.b('ic_tavan', 0.1, 0.3, 3.15, W - 0.1, ic, 3.25);
  for (const x of [0.7, 2.0, 3.3]) m.b('ic_lamba', x, 1.0, 3.1, x + 1.0, 1.25, 3.16);
  // Cephe
  m.b('sove', 0, -0.02, 0, 0.16, 0.4, 3.3);
  m.b('sove', W - 0.16, -0.02, 0, W, 0.4, 3.3);
  m.b('esik', 0.1, -0.12, 0, W - 0.1, 0.35, 0.12);
  const k0 = kapi, k1 = kapi + kapiG;
  for (const [a, b] of [[0.16, k0], [k1, W - 0.16]]) {
    if (b - a < 0.3) continue;
    m.b({ aluminyum: 'mermer', pirinc: 'koyu' }[cerceve] ?? cerceve, a, 0.1, 0.12, b, 0.22, camAlt);
    m.b(cerceve, a, 0.1, camAlt, b, 0.18, camAlt + 0.05);
    m.b('cam', a, 0.13, camAlt + 0.05, b, 0.145, 3.0);
  }
  for (const x of [0.16, k0, k1 - 0.06, W - 0.22]) m.b(cerceve, x, 0.1, 0.12, x + 0.06, 0.19, 3.05);
  m.b(cerceve, 0.16, 0.1, 2.98, W - 0.16, 0.19, 3.08);
  m.b(cerceve, k0, 0.1, 2.3, k1, 0.18, 2.36);
  m.b('sove', 0, -0.05, 3.05, W, 0.4, 3.3);
  m.b('kepenk', 0.1, -0.12, 3.08, W - 0.1, 0.1, 3.3);
  // Tabela kasası: yüzü oyunda ayrı çizilir (değişebilir reklam yeri)
  m.b('tabela_kasa', 0.05, -0.28, 3.28, W - 0.05, 0.05, 4.3);
  if (tente) {
    m.kes(tente, [[-0.12, 3.3], [-1.35, 2.72], [-1.35, 2.66], [-0.12, 3.24]], 0.1, W - 0.1);
    m.b(tente, 0.1, -1.37, 2.44, W - 0.1, -1.34, 2.7);
    for (const x of [0.16, W - 0.16]) m.tube('metal', [[x, -1.3, 2.68], [x, -0.05, 2.5]], 0.018);
  }
}

const D = {};
D.butik = (m) => {
  govde(m, { tente: null, duvar: 'ic_krem' });
  manken(m, 0.6, 0.75, 'kumas1', 'kumas2'); manken(m, 1.35, 0.7, 'kumas3', 'kumas3');
  manken(m, 3.6, 0.75, 'kumas4', 'kumas5'); manken(m, 4.35, 0.7, 'kumas6', 'kumas1');
  manken(m, 0.55, -0.75, 'kumas5', 'kumas5', 0); manken(m, 1.3, -0.65, 'kumas2', 'kumas7', 0);
  askilik(m, 0.4, 4.6, 2.3, 1.75, 24, 0.12); askilik(m, 0.4, 4.6, 2.35, 2.75, 22, 0.3);
  askilik(m, 3.3, 4.7, -0.7, 1.5, 12);
};
D.kot = (m) => {
  govde(m, { cerceve: 'koyu', duvar: 'ic_gri', kapi: 3.4, tente: 'tente_bordo' });
  manken(m, 0.7, 0.75, 'kumas8', null); manken(m, 1.5, 0.7, 'kumas2', null); manken(m, 2.4, 0.75, 'kumas6', null);
  askilik(m, 0.4, 4.6, 2.2, 1.7, 26, 0.12);
  for (let z = 1.9; z < 3; z += 0.42) { m.b('ic_raf', 0.3, 2.2, z, 4.7, 2.6, z + 0.03); for (let x = 0.4; x < 4.5; x += 0.46) m.b(m.pick(['kumas8', 'kumas2', 'kumas6', 'kumas4']), x, 2.25, z + 0.03, x + 0.36, 2.55, z + 0.15 + m.rnd() * 0.12); }
  askilik(m, 0.3, 1.7, -0.7, 1.45, 13); askilik(m, 1.9, 3.1, -0.75, 1.45, 11);
};
D.kuyumcu = (m) => {
  govde(m, { cerceve: 'pirinc', duvar: 'ic_kadife', zemin: 'ic_mermer', camAlt: 0.8, kapi: 2.0, kapiG: 1.0 });
  for (const [a, b] of [[0.25, 1.95], [3.05, 4.75]]) for (let k = 0; k < 4; k++) {
    const z = 0.8 + k * 0.42, y = 0.35 + k * 0.17;
    m.b('ic_kadife', a, y, z - 0.4, b, y + 0.2, z);
    for (let x = a + 0.12; x < b - 0.05; x += 0.2) {
      if (k % 2) m.p('altin', `torus(0.07,0.014,segs=7,rings=3) | rot(75,0,0) | move(${f(x)},${f(y + 0.06)},${f(z + 0.08)})`);
      else { m.s_('ic_kadife', x, y + 0.1, z + 0.12, 0.06, 0.045, 0.12, 7); m.p('altin', `torus(0.055,0.016,segs=7,rings=3) | rot(60,0,0) | move(${f(x)},${f(y + 0.06)},${f(z + 0.12)})`); }
    }
    m.b('ic_lamba', a, y + 0.01, z - 0.02, b, y + 0.03, z - 0.005);
  }
  for (let r = 0; r < 4; r++) { m.b('ic_lamba', 0.4, 2.5, 1.1 + r * 0.48, 4.6, 2.55, 1.13 + r * 0.48); for (let x = 0.5; x < 4.5; x += 0.26) m.c('altin', x, 2.45, 1.3 + r * 0.48, 0.08, 0.02, 'y', 8); }
};
D.ayakkabi = (m) => {
  govde(m, { duvar: 'ic_beyaz', kapi: 1.95, tente: 'tente_mavi' });
  const cift = (x, y, z) => { const k = m.pick(['siyah_deri', 'taba', 'beyaz_mat', 'kirmizi', 'kumas2']); for (const d of [0, 0.11]) { m.s_(k, x + d, y - 0.03, z + 0.045, 0.045, 0.13, 0.05, 5); m.s_(k, x + d, y + 0.06, z + 0.08, 0.04, 0.05, 0.06, 5); } };
  for (const [a, b] of [[0.25, 1.85], [3.15, 4.8]]) for (let k = 0; k < 3; k++) { const z = 0.4 + k * 0.45, y = 0.45 + k * 0.22; m.b('ic_raf', a, y - 0.12, z - 0.03, b, y + 0.14, z); for (let x = a + 0.12; x < b - 0.2; x += 0.33) cift(x, y, z); }
  for (let z = 0.5; z < 3; z += 0.42) { m.b('ic_raf', 0.3, 2.3, z, 4.7, 2.6, z + 0.03); for (let x = 0.4; x < 4.5; x += 0.38) m.b(m.pick(['kutu_a', 'kutu_b', 'kutu_c']), x, 2.32, z + 0.03, x + 0.32, 2.58, z + 0.16 + (m.rnd() > 0.5 ? 0.13 : 0)); }
  for (let k = 0; k < 3; k++) { const z = 0.35 + k * 0.3, y = -0.95 + k * 0.25; m.b('metal', 3.2, y - 0.13, z - 0.03, 4.7, y + 0.13, z); for (let x = 3.3; x < 4.5; x += 0.3) cift(x, y, z); }
  for (const x of [3.22, 4.68]) m.b('metal', x - 0.02, -1.08, 0, x + 0.02, -0.3, 0.33);
};
D.gozluk = (m) => {
  govde(m, { duvar: 'ic_beyaz', cerceve: 'beyaz_mat', kapi: 3.5, kapiG: 1.1 });
  const gz = (x, y, z) => { const k = m.pick(['siyah_deri', 'altin', 'taba', 'koyu']); for (const d of [-0.05, 0.05]) m.p(k, `torus(0.042,0.008,segs=6,rings=3) | rot(90,0,0) | move(${f(x + d)},${f(y)},${f(z)})`); };
  for (let z = 0.8; z < 2.8; z += 0.46) { m.b('ic_cam_raf', 0.4, 2.35, z, 4.6, 2.6, z + 0.02); for (let x = 0.6; x < 4.5; x += 0.3) gz(x, 2.4, z + 0.07); }
  for (const x of [0.35, 1.35, 2.35]) { m.b('beyaz_mat', x, 0.4, 0.4, x + 0.85, 0.85, 0.95); for (let i = 0; i < 3; i++) gz(x + 0.18 + i * 0.25, 0.5, 1.02); m.b(m.pick(['afis1', 'afis2']), x, 0.9, 1.15, x + 0.85, 0.93, 2.6); }
};
D.telefon = (m) => {
  govde(m, { duvar: 'ic_gri', cerceve: 'koyu', kapi: 0.3, kapiG: 1.2, camAlt: 0.5 });
  for (let z = 0.8; z < 3; z += 0.21) for (let x = 0.35; x < 4.6; x += 0.17) if (m.rnd() > 0.06) m.b(`kilif${1 + Math.floor(m.rnd() * 6)}`, x, 2.52, z, x + 0.1, 2.56, z + 0.17);
  m.b('beyaz_mat', 1.8, 0.5, 0.12, 4.7, 1.0, 0.95); m.b('ic_lamba', 1.8, 0.48, 0.9, 4.7, 0.5, 0.94);
  for (let x = 1.95; x < 4.6; x += 0.28) m.b('siyah_deri', x, 0.6, 0.96, x + 0.1, 0.8, 0.98);
  m.b('afis3', 1.8, 0.24, 1.6, 2.9, 0.26, 2.85); m.b('afis1', 3.6, 0.24, 1.6, 4.6, 0.26, 2.85);
};
D.cay = (m) => {
  govde(m, { duvar: 'ic_ahsap', cerceve: 'ahsap', kapi: 1.6, kapiG: 1.8, tente: 'tente_kirmizi', camAlt: 0.8 });
  m.b('ahsap', 0.4, 1.8, 0.12, 4.6, 2.3, 1.1); m.b('mermer', 0.35, 1.75, 1.1, 4.65, 2.35, 1.15);
  for (const x of [1.1, 2.6]) { m.c('pirinc', x, 2.05, 1.45, 0.2, 0.6, 'z', 16); m.p('pirinc', `cone(0.2,0.06,0.18,16) | move(${f(x)},2.05,1.8)`); m.s_('beyaz_mat', x, 2.05, 1.98, 0.11, 0.11, 0.1); }
  for (let x = 3.2; x < 4.5; x += 0.16) for (const y of [1.9, 2.1]) m.c('cay', x, y, 1.2, 0.035, 0.09, 'z', 7);
  for (let z = 1.9; z < 3; z += 0.4) { m.b('ic_raf', 0.4, 2.35, z, 4.6, 2.6, z + 0.03); for (let x = 0.5; x < 4.5; x += 0.22) m.c(m.pick(['cam_mat', 'beyaz_mat', 'kirmizi', 'pirinc']), x, 2.45, z + 0.12, 0.06, 0.18, 'z', 8); }
  for (const x of [0.85, 4.1]) {
    m.b('ahsap', x - 0.3, -1.1, 0.42, x + 0.3, -0.5, 0.46); for (const [a, b] of [[-0.25, -1.05], [0.25, -1.05], [-0.25, -0.55], [0.25, -0.55]]) m.b('ahsap', x + a - 0.02, b - 0.02, 0, x + a + 0.02, b + 0.02, 0.42);
    m.c('beyaz_mat', x - 0.1, -0.8, 0.47, 0.06, 0.015); m.c('cay', x - 0.1, -0.8, 0.52, 0.033, 0.09, 'z', 8);
    for (const d of [-0.55, 0.55]) tabure(m, x + d, -0.8);
  }
};
D.baharat = (m) => {
  govde(m, { duvar: 'ic_ahsap', cerceve: 'ahsap', kapi: 1.7, kapiG: 1.6, tente: 'tente_yesil', camAlt: 0.6 });
  const T = ['toz_kirmizi', 'toz_sari', 'toz_yesil', 'toz_kahve', 'toz_krem', 'toz_mor'];
  let i = 0;
  for (const [x, y] of [[0.4, -0.95], [0.98, -0.95], [0.4, -0.4], [0.98, -0.4], [3.75, -0.95], [4.35, -0.95], [3.75, -0.4], [4.35, -0.4]]) {
    m.p('cuval', `loft([${[[0, 0.2], [0.1, 0.26], [0.4, 0.25], [0.55, 0.24], [0.6, 0.27]].map(([h, r]) => `(${h},[${Array.from({ length: 10 }, (_, k) => pt([Math.cos((k * Math.PI) / 5) * r, Math.sin((k * Math.PI) / 5) * r])).join(',')}])`).join(',')}]) | move(${f(x)},${f(y)},0)`);
    m.p(T[i++ % 6], `cone(0.24,0.03,0.17,12) | move(${f(x)},${f(y)},0.66)`);
  }
  for (let x = 0.4; x < 4.8; x += 0.24) { const k = m.pick(['biber', 'patlican', 'biber']); for (let j = 0; j < 6; j++) m.s_(k, x + (j % 2) * 0.04, -1.28, 2.38 - j * 0.1, 0.035, 0.035, 0.065, 5); }
  for (let z = 0.6; z < 3; z += 0.38) { m.b('ic_raf', 0.3, 2.3, z, 4.7, 2.6, z + 0.03); for (let x = 0.42; x < 4.6; x += 0.21) m.c(m.pick(T), x, 2.44, z + 0.14, 0.08, 0.21, 'z', 8); }
};
D.manav = (m) => { // Çarşı manavı: önde basamaklı kasalarda portakal, mandalina, limon
  govde(m, { duvar: 'ic_krem', cerceve: 'ahsap', kapi: 1.75, kapiG: 1.5, tente: 'tente_krem', camAlt: 0.6 });
  const kasa = (x, y, z, t, w = 0.62, l = 0.46) => {
    m.b('kasa_tahta', x, y, z, x + w, y + l, z + 0.02);
    for (const h of [0.03, 0.12]) { for (const q of [0, l]) m.b('kasa_tahta', x, y + q - 0.008, z + h, x + w, y + q + 0.008, z + h + 0.07); for (const q of [0, w]) m.b('kasa_tahta', x + q - 0.008, y, z + h, x + q + 0.008, y + l, z + h + 0.07); }
    m.b(t, x + 0.03, y + 0.03, z + 0.02, x + w - 0.03, y + l - 0.03, z + 0.13);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) m.s_(t, x + 0.1 + i * (w - 0.2) / 3 + (j % 2) * 0.02, y + 0.09 + j * (l - 0.18) / 2, z + 0.17 + m.rnd() * 0.035, 0.078, 0.078, 0.074, 7);
  };
  const T = [['portakal', 'portakal', 'mandalina'], ['portakal', 'limon', 'portakal'], ['mandalina', 'portakal', 'elma']];
  for (const [x0, k] of [[0.18, 0], [3.2, 1]]) for (let r = 0; r < 3; r++) {
    m.b('ahsap', x0 - 0.03, -1.3 + r * 0.42, 0, x0 + 1.62, -0.86 + r * 0.42, 0.3 + r * 0.24);
    for (let i = 0; i < (k ? 2.5 : 2.5) - 0.5; i++) kasa(x0 + 0.04 + i * 0.8, -1.3 + r * 0.42, 0.3 + r * 0.24, T[r][(i + k) % 3], 0.74, 0.4);
  }
  for (let i = 0; i < 5; i++) m.tube('file', [[0.6 + i * 0.95, -1.2, 2.45], [0.6 + i * 0.95, -1.2, 2.3]], 0.008), m.s_('portakal', 0.6 + i * 0.95, -1.2, 2.14, 0.11, 0.11, 0.18, 8);
  for (let z = 0.5; z < 3; z += 0.5) { m.b('ic_raf', 0.3, 2.2, z, 4.7, 2.6, z + 0.03); for (let x = 0.4; x < 4.4; x += 0.72) m.b(m.pick(['karton', 'karton2', 'portakal', 'limon', 'kasa_tahta']), x, 2.22, z + 0.03, x + 0.62, 2.55, z + 0.22 + m.rnd() * 0.1); }
};
D.berber = (m) => {
  govde(m, { duvar: 'ic_krem', cerceve: 'beyaz_mat', kapi: 3.5, kapiG: 1.1, camAlt: 0.5 });
  for (const x of [0.9, 2.3]) {
    m.b('ayna', x - 0.45, 2.5, 1.2, x + 0.45, 2.55, 2.5); m.b('ic_lamba', x - 0.5, 2.46, 2.55, x + 0.5, 2.55, 2.62); m.b('mermer', x - 0.5, 2.2, 0.95, x + 0.5, 2.6, 1.0);
    m.c('metal', x, 1.4, 0.35, 0.07, 0.45); m.c('metal', x, 1.4, 0.15, 0.28, 0.05, 'z', 16);
    m.b('siyah_deri', x - 0.28, 1.12, 0.55, x + 0.28, 1.7, 0.7, ' | bevel(sharp,0.04,1)'); m.b('siyah_deri', x - 0.27, 1.0, 0.65, x + 0.27, 1.14, 1.35, ' | bevel(sharp,0.04,1)');
    for (const d of [-0.33, 0.33]) m.b('metal', x + d - 0.03, 1.1, 0.85, x + d + 0.03, 1.6, 0.9);
    for (let i = 0; i < 6; i++) m.c(m.pick(['kirmizi', 'cam_mat', 'altin', 'kumas2']), x - 0.35 + i * 0.13, 2.4, 1.1, 0.03, 0.18, 'z', 7);
  }
  // Döner berber direği
  m.c('beyaz_mat', 4.86, -0.2, 2.1, 0.09, 0.8, 'z', 12); for (let i = 0; i < 5; i++) m.p(i % 2 ? 'kirmizi' : 'mavi', `cyl(0.094,0.06,12) | rot(0,20,0) | move(4.86,-0.2,${f(1.8 + i * 0.15)})`);
  m.b('afis2', 0.3, 0.24, 1.7, 1.2, 0.26, 2.85);
};
function tabure(m, x, y, h = 0.36) {
  m.b('kilim', x - 0.17, y - 0.17, h - 0.03, x + 0.17, y + 0.17, h + 0.03, ' | bevel(sharp,0.02,1)');
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) m.b('ahsap', x + a * 0.15 - 0.018, y + b * 0.15 - 0.018, 0, x + a * 0.15 + 0.018, y + b * 0.15 + 0.018, h - 0.03);
  for (const a of [-1, 1]) m.b('ahsap', x + a * 0.15 - 0.01, y - 0.15, 0.12, x + a * 0.15 + 0.01, y + 0.15, 0.15);
}

// ------------------------------------------------------------------ Bina üstleri (z = 4.3'ten yukarı)

const Z0 = 4.3;
/** Pencereli duvar. pen: [x0, z0, x1, z1, bölme] listesi (kat içi değil, mutlak) */
function duvar(m, mat, w, h, pen, o = {}) {
  m.lev(mat, dik(0, Z0, w, h), 0, 0.3, pen.map(([a, b, c, d]) => dik(a, b, c, d)));
  m.b(mat, 0, 0.3, Z0, 0.25, 8, h); m.b(mat, w - 0.25, 0.3, Z0, w, 8, h); m.b('cati', 0, 0.3, h - 0.3, w, 8, h - 0.1);
  m.b(mat, 0, 0, h, w, 0.2, h + 0.7); m.b('beton', -0.03, -0.06, h + 0.7, w + 0.03, 0.26, h + 0.78);
  pen.forEach(([a, b, c, d, n = 2, tur = 'cam_ust']) => {
    // Her kanat ayrı: karanlık, perdeli ya da yarı çekili
    const perde = m.pick(['cam_perde', 'cam_perde2', 'cam_ust']);
    for (let i = 0; i < n; i++) { const p0 = a + ((c - a) * i) / n, p1 = a + ((c - a) * (i + 1)) / n, u = m.rnd(); m.b(tur !== 'cam_ust' ? tur : u < 0.45 ? 'cam_ust' : perde, p0, 0.2, b, p1, 0.23, d); if (u > 0.8) m.b('cam_ust', p0, 0.195, b, p1, 0.2, b + (d - b) * 0.45); }
    const F = o.cerceve ?? 'beyaz_pvc', t = 0.06;
    m.b(F, a, 0.12, b, c, 0.22, b + t); m.b(F, a, 0.12, d - t, c, 0.22, d);
    for (let i = 0; i <= n; i++) { const x = a + ((c - a - t) * i) / n; m.b(F, x, 0.13, b + t, x + t, 0.215, d - t); }
    if (o.ust) m.b(F, a, 0.13, d - (d - b) * 0.3, c, 0.21, d - (d - b) * 0.3 + t);
    if (o.denizlik !== false) m.b('beton', a - 0.06, -0.08, b - 0.07, c + 0.06, 0.15, b);
  });
}
function cati(m, w, h) {
  // Güneş enerjisi depoları ve çanaklar: Batman çatılarının değişmezi
  for (let x = 1.5; x < w - 1.5; x += 2.8) { m.c('metal', x + 0.7, 2.2, h + 1.7, 0.3, 1.5, 'x', 14); m.kes('panel', [[0.6, h + 0.4], [2, h + 1.4], [2, h + 1.34], [0.6, h + 0.34]], x, x + 1.4); m.b('metal', x + 0.1, 2.1, h, x + 0.16, 2.2, h + 1.5); m.b('metal', x + 1.24, 2.1, h, x + 1.3, 2.2, h + 1.5); }
}
const B = {};
// Fotoğraf 2 sol: somon çerçeveli, geniş mavi pencereli bina; asma katta korkuluklu kafe
B.somon = (m) => {
  const w = 15, pen = [];
  for (let k = 0; k < 4; k++) for (let i = 0; i < 4; i++) pen.push([0.6 + i * 3.6, 8.2 + k * 3.3, 3.6 + i * 3.6, 10.3 + k * 3.3, 3]);
  pen.push([0.5, 5.0, w - 0.5, 7.2, 8, 'cam_ust']);
  const h = 21.4;
  duvar(m, 'siva_somon', w, h, pen, { cerceve: 'beyaz_pvc', ust: true });
  for (let i = 0; i <= 4; i++) m.b('siva_kiremit', Math.min(w - 0.4, 0.1 + i * 3.6), -0.12, 7.6, Math.min(w, 0.5 + i * 3.6), 0.02, h);
  for (let k = 0; k <= 4; k++) m.b('siva_krem', 0, -0.06, 7.45 + k * 3.3, w, 0.02, 7.8 + k * 3.3);
  m.b('beton', 0, -1.2, 4.3, w, 0, 4.5);
  m.tube('koyu', [[0.05, -1.15, 5.45], [w - 0.05, -1.15, 5.45]], 0.03); for (let x = 0.05; x < w; x += 0.3) m.b('koyu', x, -1.16, 4.5, x + 0.025, -1.135, 5.45);
  klima(m, 3.7, 8.4); klima(m, 11, 11.8);
};
// Fotoğraf 2 sağ: açık mavi bina, üst üste yarım yuvarlak beyaz balkonlar
B.mavi = (m) => {
  const w = 10, pen = [], h = 23.2;
  for (let k = 0; k < 6; k++) { pen.push([0.7, 5.5 + k * 3, 2.5, 7.2 + k * 3, 2]); pen.push([7.6, 5.5 + k * 3, 9.3, 7.2 + k * 3, 2]); pen.push([4.0, 4.75 + k * 3, 6.0, 7.2 + k * 3, 2]); }
  duvar(m, 'siva_mavi', w, h, pen);
  for (let k = 0; k < 6; k++) {
    const z = 4.5 + k * 3, y = (r) => Array.from({ length: 11 }, (_, i) => { const a = (i * Math.PI) / 10; return [5 + Math.cos(a) * r, -Math.sin(a) * r * 0.85]; });
    m.p('siva_beyaz', `extrude2d([${y(1.55).reverse().map(pt).join(',')}],${f(z)},${f(z + 0.16)})`);
    const dis = y(1.55), ic = y(1.45).reverse();
    m.p('siva_beyaz', `extrude2d([${[...dis, ...ic].reverse().map(pt).join(',')}],${f(z + 0.16)},${f(z + 0.95)})`);
  }
  m.b('siva_lacivert', 2.75, -0.1, 4.3, 3.05, 0.02, h); m.b('siva_lacivert', 6.95, -0.1, 4.3, 7.25, 0.02, h);
  for (const [x, z] of [[1.1, 7.55], [8, 10.6], [1.2, 13.6], [8, 16.5]]) klima(m, x, z);
};
// Fotoğraf 2 en sağ: krem cephe, hardal dikey bant; ilk katta dev reklam panosu yeri
B.hardal = (m) => {
  const w = 15, pen = [], h = 20.2;
  for (let k = 0; k < 4; k++) for (const x of [0.8, 3.6, 9.4, 12.2]) pen.push([x, 8.6 + k * 3, x + 1.9, 10.5 + k * 3, 2]);
  duvar(m, 'siva_krem', w, h, pen);
  m.b('siva_hardal', 6.2, -0.18, 4.3, 8.8, 0.02, h + 0.5); m.b('siva_hardal', 0, -0.12, 7.7, w, 0.02, 8.1);
  m.b('tabela_kasa', 0.3, -0.3, 4.5, 5.9, 0, 7.5); m.b('tabela_kasa', 9.1, -0.3, 4.5, 14.7, 0, 7.5);
  for (const [x, z] of [[2.75, 9], [11.4, 12], [2.75, 15.1]]) klima(m, x, z);
};
// Fotoğraf 1 sağ: gri mavi, çıkmalı ve çapraz gölgeli apartman
B.gri = (m) => {
  const w = 15, pen = [], h = 22.4;
  for (let k = 0; k < 5; k++) for (const [x, g] of [[0.6, 2.2], [6.4, 2.4], [12.2, 2.2]]) pen.push([x, 6 + k * 3.2, x + g, 7.7 + k * 3.2, 2]);
  for (let k = 0; k < 5; k++) for (const x of [3.6, 9.7]) pen.push([x, 5.2 + k * 3.2, x + 1.7, 7.7 + k * 3.2, 2]);
  duvar(m, 'siva_grimavi', w, h, pen);
  for (let k = 0; k < 5; k++) for (const x of [3.1, 9.2]) { const z = 4.95 + k * 3.2; m.b('beton', x, -1.15, z, x + 2.7, 0, z + 0.16); m.b('siva_grimavi', x, -1.15, z + 0.16, x + 2.7, -1.05, z + 0.75); m.tube('metal', [[x, -1.1, z + 1.02], [x + 2.7, -1.1, z + 1.02]], 0.025); for (const d of [0, 2.62]) m.b('siva_grimavi', x + d, -1.1, z + 0.16, x + d + 0.08, 0, z + 0.75); if (k % 2) klima(m, x + 0.2, z + 0.2, -0.05); }
  m.b('siva_krem', 0, -0.05, 4.3, w, 0.02, 4.9);
};
B.tugla = (m) => {
  const w = 10, pen = [], h = 16.6;
  for (let k = 0; k < 3; k++) for (const x of [0.8, 4.0, 7.2]) pen.push([x, 5.9 + k * 3.4, x + 2, 7.8 + k * 3.4, 2]);
  duvar(m, 'tugla', w, h, pen, { cerceve: 'koyu' });
  for (let k = 0; k <= 3; k++) m.b('beton', 0, -0.05, 4.7 + k * 3.4, w, 0.02, 5.05 + k * 3.4);
  for (const x of [0, 3.25, 6.45, 9.7]) m.b('beton', x, -0.04, 4.3, x + 0.3, 0.02, h);
  klima(m, 3, 9.6); klima(m, 6.2, 6.4);
};
// Çarşının iki katlı eski binaları: saç çatı, paslı korkuluk
B.alcak = (m) => {
  const w = 10, h = 8.6;
  duvar(m, 'siva_eski', w, h, [[0.8, 5.3, 2.5, 7.1, 2], [7.4, 5.3, 9.2, 7.1, 2], [4.1, 4.7, 5.7, 7.1, 2]], { cerceve: 'ahsap' });
  m.kes('sac', [[-1.3, 9.3], [6, 10.2], [6, 10.25], [-1.3, 9.35]], -0.2, w + 0.2); for (const x of [0.2, 5, 9.7]) m.b('metal', x, -1.1, h, x + 0.07, -1.03, 9.35);
  m.b('beton', 3.2, -1.0, 4.5, 6.8, 0, 4.64); m.tube('pas', [[3.2, -0.97, 5.6], [6.8, -0.97, 5.6]], 0.025); for (let x = 3.2; x < 6.85; x += 0.16) m.b('pas', x, -0.98, 4.64, x + 0.02, -0.96, 5.6);
  klima(m, 2.7, 5.6);
};
B.beyaz = (m) => {
  const w = 10, h = 14.4, pen = [];
  for (let k = 0; k < 2; k++) for (let i = 0; i < 3; i++) pen.push([0.7 + i * 3, 8.6 + k * 3, 3.3 + i * 3, 10.8 + k * 3, 2]);
  duvar(m, 'kompozit', w, h, pen, { cerceve: 'koyu' });
  m.b('tabela_kasa', 0.4, -0.35, 4.6, w - 0.4, 0, 7.9); m.b('siva_kirmizi', 0, -0.1, 8.05, w, 0.02, 8.3);
};
for (const [k, [w, h]] of Object.entries({ somon: [15, 21.4], mavi: [10, 23.2], hardal: [15, 20.2], gri: [15, 22.4], tugla: [10, 16.6], beyaz: [10, 14.4] })) { const g = B[k]; B[k] = (m) => { g(m); cati(m, w, h); }; }

// ------------------------------------------------------------------ Sokak eşyaları ve engeller (merkez x=0,y=0; -y koşana bakar)

const E = {};
E.direk = (m) => { // Fotoğraf 1: beton ayaklı, kıvrık çift kollu direk. Kollar x yönünde açılır
  m.p('beton', 'cyl(0.42,0.12,8) | move(0,0,0.06)'); m.p('galvaniz', 'cone(0.2,0.16,1.5,10) | move(0,0,0.85)');
  for (const s of [-1, 1]) {
    const L = s < 0 ? 1 : 0.8;
    m.p('galvaniz', `tube([(${s * 0.06},0,1.4),(${s * 0.12},0,3),(${s * 0.4 * L},0,${4.6 * L + 0.4}),(${s * 1.1 * L},0,${6 * L + 0.5}),(${s * 2.2 * L},0,${7 * L + 0.5})],r=0.075)`);
    m.p('galvaniz', `box(0.95,0.3,0.09) | bevel(sharp,0.03,1) | rot(0,${s * -8},0) | move(${f(s * 1.55 * L)},0,${f(5.95 * L + 0.5)})`);
    m.p('ic_lamba', `box(0.7,0.22,0.02) | rot(0,${s * -8},0) | move(${f(s * 1.55 * L)},0,${f(5.89 * L + 0.5)})`);
  }
};
E.havuz = (m) => { // Fotoğraf 1: gri taş kaplı uzun havuz (y boyunca)
  m.p('tas_kaplama', 'extrude2d([(-0.75,-3),(0.75,-3),(0.75,3),(-0.75,3)],0,0.8,holes=[[(-0.5,-2.75),(0.5,-2.75),(0.5,2.75),(-0.5,2.75)]])');
  m.p('beton', 'extrude2d([(-0.82,-3.07),(0.82,-3.07),(0.82,3.07),(-0.82,3.07)],0.8,0.88,holes=[[(-0.48,-2.73),(0.48,-2.73),(0.48,2.73),(-0.48,2.73)]])');
  m.b('su', -0.5, -2.75, 0.5, 0.5, 2.75, 0.62);
};
E.su = (m) => { // Yoldaki kısa havuz (engel): gri taş duvar, üstü düz taş, içi su
  m.p('tas_kaplama', 'extrude2d([(-0.72,-1.5),(0.72,-1.5),(0.72,1.5),(-0.72,1.5)],0,0.56,holes=[[(-0.5,-1.28),(0.5,-1.28),(0.5,1.28),(-0.5,1.28)]])');
  m.p('beton', 'extrude2d([(-0.78,-1.56),(0.78,-1.56),(0.78,1.56),(-0.78,1.56)],0.56,0.63,holes=[[(-0.48,-1.26),(0.48,-1.26),(0.48,1.26),(-0.48,1.26)]])');
  m.b('su', -0.5, -1.28, 0.3, 0.5, 1.28, 0.42);
};
E.baba = (m) => m.p('dokum', 'revolve([(0,0),(0.17,0),(0.17,0.06),(0.13,0.1),(0.11,0.16),(0.09,0.2),(0.085,0.55),(0.12,0.6),(0.12,0.65),(0.07,0.7),(0.06,0.76),(0.09,0.82),(0.08,0.9),(0,0.95)],14)');
E.bank = (m) => { for (const y of [-0.7, 0.7]) m.b('dokum', -0.22, y - 0.04, 0, 0.22, y + 0.04, 0.42); for (let i = 0; i < 5; i++) m.b('ahsap', -0.24 + i * 0.1, -0.95, 0.42, -0.16 + i * 0.1, 0.95, 0.46); };
E.saksi = (m) => { m.p('tas_kaplama', 'box(2.0,0.7,0.6) | bevel(vertical,0.06,1) | move(0,0,0.3)'); m.b('toprak', -0.9, -0.27, 0.58, 0.9, 0.27, 0.62); };
E.ekran = (m) => { // Fotoğraftaki dev LED ekran: yüzü oyunda ayrı çizilir
  for (const x of [-1.3, 1.3]) m.b('galvaniz', x - 0.14, -0.14, 0, x + 0.14, 0.14, 4.4);
  m.b('koyu', -2.75, -0.28, 4.2, 2.75, 0.3, 7.3, ' | bevel(sharp,0.12,2)'); m.b('galvaniz', -2.85, -0.05, 4.1, 2.85, 0.4, 7.4, ' | bevel(sharp,0.15,2)');
};
E.tabure = (m) => { for (const x of [-0.5, 0, 0.5]) tabure(m, x, x ? 0.06 : -0.1, 0.42); };
E.kasa = (m) => { // Meyve kasaları
  const k = (x, y, z, meyve) => { for (const s of [-1, 1]) for (const h of [0.03, 0.14]) { m.b('kasa_tahta', x - 0.4, y + s * 0.26 - 0.01, z + h, x + 0.4, y + s * 0.26 + 0.01, z + h + 0.08); m.b('kasa_tahta', x + s * 0.4 - 0.01, y - 0.26, z + h, x + s * 0.4 + 0.01, y + 0.26, z + h + 0.08); } m.b('kasa_tahta', x - 0.4, y - 0.26, z, x + 0.4, y + 0.26, z + 0.02); for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) m.s_(meyve, x - 0.31 + i * 0.155, y - 0.16 + j * 0.16, z + 0.2 + (i + j) % 2 * 0.02, 0.075, 0.075, 0.07, 7); };
  k(-0.43, 0, 0, 'portakal'); k(0.43, 0, 0, 'domates'); k(0, 0, 0.27, 'elma');
};
E.cuval = (m) => { for (const [x, y, t] of [[-0.55, 0, 'toz_kirmizi'], [0, 0.05, 'toz_sari'], [0.55, -0.02, 'toz_kahve']]) { m.p('cuval', `loft([${[[0, 0.21], [0.1, 0.28], [0.35, 0.27], [0.5, 0.25], [0.56, 0.28]].map(([h, r]) => `(${h},[${Array.from({ length: 12 }, (_, k) => pt([Math.cos((k * Math.PI) / 6) * r, Math.sin((k * Math.PI) / 6) * r])).join(',')}])`).join(',')}]) | move(${x},${y},0)`); m.p(t, `cone(0.25,0.03,0.16,12) | move(${x},${y},0.62)`); } };
E.branda = (m) => { // Eğilerek geçilen: yola taşmış askılık, giysiler 1.2 m'den yukarıda
  for (const x of [-1.02, 1.02]) { m.tube('metal', [[x, 0, 0], [x, 0, 2.2]], 0.025); m.b('metal', x - 0.03, -0.3, 0, x + 0.03, 0.3, 0.05); }
  m.tube('metal', [[-1.02, 0, 2.2], [1.02, 0, 2.2]], 0.028); for (let i = 0; i < 10; i++) {
    // Önden görünen tişört, gömlek ve elbiseler: askı kancası, omuz, kol, etek
    const x = -0.86 + i * 0.191, elbise = i % 3 === 1, L = elbise ? 0.95 : 0.68 + m.rnd() * 0.14, uzun = i % 2 === 0, et = elbise ? 0.27 : 0.185, bel = elbise ? 0.135 : 0.175;
    const kol = uzun ? [[0.31, -0.6], [0.225, -0.63]] : [[0.32, -0.29], [0.215, -0.36]];
    const sag = [[et, -L], [bel, -0.45], ...(elbise ? [[0.15, -0.25], [0.13, -0.1]] : [[0.18, -0.3], kol[1], kol[0], [0.19, -0.105]]), [0.07, -0.065], [0.035, -0.1]];
    const yer = `rot(90,0,0) | rot(0,0,${f(-32 + m.rnd() * 64)}) | move(${f(x)},${f(i % 2 ? 0.07 : -0.05)},2.17)`;
    m.p(`kumas${1 + Math.floor(m.rnd() * 8)}`, `extrude2d([${[...sag, ...sag.map(([a, b]) => [-a, b]).reverse()].map(pt).join(',')}],-0.022,0.022) | ${yer}`);
    m.p('metal', `extrude2d([(-0.008,-0.09),(0.008,-0.09),(0.008,0.05),(-0.008,0.05)],-0.006,0.006) | ${yer}`);
  }
};
E.cam = (m) => { m.b('cam', -1.25, -0.02, 1.02, 1.25, 0.02, 2.08); for (const z of [1.02, 2.06]) m.b('ahsap', -1.27, -0.04, z, 1.27, 0.04, z + 0.05); for (const x of [-1.27, 1.22]) m.b('ahsap', x, -0.04, 1.02, x + 0.05, 0.04, 2.1); };
E.tezgah = (m) => { // Meyve-sebze el arabası, çizgili şemsiye
  m.b('ahsap_boya', -0.8, -1.0, 0.72, 0.8, 1.0, 0.92); for (const s of [-1, 1]) m.b('ahsap_boya', s * 0.8 - 0.02, -1, 0.9, s * 0.8 + 0.02, 1, 1.02);
  for (const [x, y] of [[-0.72, -0.62], [0.72, -0.62], [-0.72, 0.62], [0.72, 0.62]]) { m.c('lastik', x, y, 0.33, 0.33, 0.07, 'x', 18); m.c('galvaniz', x, y, 0.33, 0.24, 0.08, 'x', 14); }
  for (const s of [-1, 1]) m.b('galvaniz', s * 0.6 - 0.03, -0.9, 0.55, s * 0.6 + 0.03, 0.9, 0.72);
  ['domates', 'portakal', 'elma', 'biber', 'patlican', 'toz_sari'].forEach((k, i) => { const x0 = i % 2 ? 0.04 : -0.76, y0 = -0.95 + Math.floor(i / 2) * 0.65; for (let a = 0; a < 5; a++) for (let b = 0; b < 4; b++) m.s_(k, x0 + 0.08 + a * 0.14, y0 + 0.08 + b * 0.15, 0.98 + (1 - Math.abs(a - 2) / 2.5) * 0.13, 0.075, 0.075, 0.07, 6); });
  m.tube('galvaniz', [[0, 0.1, 0.9], [0, 0.1, 2.3]], 0.025);
  for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4, b = a + Math.PI / 4, P = (t, r, z) => pt([Math.cos(t) * r, Math.sin(t) * r + 0.1, z]); m.p(i % 2 ? 'beyaz_kumas' : 'kirmizi_kumas', `sheet([[${P(a, 1.15, 1.98)},${P(b, 1.15, 1.98)}],[${P(a, 0.6, 2.24)},${P(b, 0.6, 2.24)}],[${P(a, 0.04, 2.36)},${P(b, 0.04, 2.36)}]],t=0.015)`); }
};
E.araba = (m) => { // Hamal arabası: koli yüklü
  m.b('ahsap', -0.7, -0.9, 0.5, 0.7, 0.9, 0.58); for (const s of [-1, 1]) { m.c('lastik', s * 0.76, 0.1, 0.36, 0.36, 0.08, 'x', 18); m.c('kirmizi', s * 0.76, 0.1, 0.36, 0.26, 0.09, 'x', 14); m.tube('galvaniz', [[s * 0.45, 0.8, 0.54], [s * 0.45, 1.25, 0.95]], 0.025); }
  m.tube('galvaniz', [[-0.45, 1.25, 0.95], [0.45, 1.25, 0.95]], 0.025);
  for (const [x, y, z, a, b, c, k] of [[-0.66, -0.85, 0.58, 0.64, 0.8, 0.5, 'karton'], [0.02, -0.85, 0.58, 0.64, 0.7, 0.62, 'karton2'], [-0.66, 0, 0.58, 0.6, 0.75, 0.6, 'karton2'], [0, -0.1, 0.58, 0.64, 0.8, 0.45, 'karton'], [-0.55, -0.7, 1.2, 0.6, 0.7, 0.45, 'karton'], [0.05, -0.55, 1.22, 0.5, 0.6, 0.5, 'karton2'], [-0.4, 0.05, 1.2, 0.7, 0.55, 0.4, 'karton']]) { m.b(k, x, y, z, x + a, y + b, z + c); m.b('bant', x + a / 2 - 0.03, y - 0.004, z - 0.002, x + a / 2 + 0.03, y + b + 0.004, z + c + 0.004); }
};
E.motor = (m) => { // Kuryeli küçük motosiklet; öne (-y) gider
  for (const y of [-0.65, 0.6]) { m.p('lastik', `torus(0.25,0.055,segs=18,rings=7) | rot(0,90,0) | move(0,${y},0.3)`); m.c('galvaniz', 0, y, 0.3, 0.2, 0.05, 'x', 12); }
  m.p('kirmizi_boya', 'loft([(-0.55,[(-0.05,0.35),(0.05,0.35),(0.07,0.6),(-0.07,0.6)]),(0,[(-0.13,0.3),(0.13,0.3),(0.15,0.62),(-0.15,0.62)]),(0.75,[(-0.08,0.5),(0.08,0.5),(0.1,0.72),(-0.1,0.72)])]) | rot(90,0,0) | mirror(y)');
  m.b('siyah_deri', -0.13, -0.05, 0.72, 0.13, 0.62, 0.82, ' | bevel(sharp,0.03,1)'); m.b('kirmizi_boya', -0.2, 0.42, 0.84, 0.2, 0.86, 1.25, ' | bevel(sharp,0.03,1)');
  for (const s of [-1, 1]) { m.tube('galvaniz', [[s * 0.07, -0.66, 0.3], [s * 0.07, -0.45, 0.95]], 0.022); m.tube('koyu', [[0, -0.44, 0.98], [s * 0.34, -0.36, 1.04]], 0.018); m.tube('galvaniz', [[s * 0.3, -0.38, 1.04], [s * 0.36, -0.42, 1.25]], 0.008); m.c('ayna', s * 0.37, -0.42, 1.28, 0.06, 0.015, 'y', 10); }
  m.b('kirmizi_boya', -0.12, -0.6, 0.78, 0.12, -0.44, 1.02, ' | bevel(sharp,0.03,1)'); m.c('ic_lamba', 0, -0.61, 0.9, 0.08, 0.02, 'y', 12); m.tube('galvaniz', [[0.15, 0, 0.28], [0.16, 0.75, 0.36]], 0.04);
};
E.rampa = (m) => { // Dolmuşa dayanan yükleme rampası (y: +2.2 ön ... -2.2 arka uç yüksek); oyunda ileri = -y
  m.kes('ahsap', [[2.2, 0], [-2.2, 2.3], [-2.2, 2.2], [2.0, 0]], -0.93, 0.93); for (let i = 1; i < 9; i++) m.p('ahsap_boya', `box(1.86,0.05,0.03) | rot(-27.6,0,0) | move(0,${f(2.2 - i * 0.49)},${f(i * 0.256 + 0.02)})`);
  for (const x of [-0.8, 0.8]) for (const y of [-1.9, -0.6]) m.b('galvaniz', x - 0.04, y - 0.04, 0, x + 0.04, y + 0.04, f((2.2 - y) * 0.52 - 0.1));
};
E.dolmus = (m) => { // Krem, mor-beyaz damalı Batman dolmuşu; 13 m'lik engel için arka arkaya iki dolmuş (biri ±3.25)
  for (const o of [-3.28, 3.28]) {
    const mv = ` | move(0,${o},0)`;
    m.p('krem_boya', `extrude2d([(-3.12,0.45),(3.0,0.45),(3.17,0.75),(3.12,1.25),(2.75,2.05),(2.55,2.28),(-2.95,2.3),(-3.1,2.15)],-0.95,0.95) | rot(90,0,-90) | bevel(sharp,0.07,2)${mv}`);
    for (const s of [-1, 1]) {
      for (let i = 0; i < 4; i++) m.b('cam_arac', s * 0.955 - 0.01, o - 1.9 + i * 1.18, 1.42, s * 0.955 + 0.01, o - 0.85 + i * 1.18, 2.02);
      for (let i = 0; i < 26; i++) for (const k of [0, 1]) m.b((i + k) % 2 ? 'mor' : 'beyaz_mat', s * 0.955 - 0.008, o - 2.9 + i * 0.22, 1.18 + k * 0.08, s * 0.955 + 0.008, o - 2.68 + i * 0.22, 1.26 + k * 0.08);
      for (const y of [-1.95, 1.9]) { m.c('lastik', s * 0.86, o + y, 0.38, 0.38, 0.22, 'x', 18); m.c('galvaniz', s * 0.965, o + y, 0.38, 0.22, 0.03, 'x', 12); }
    }
    m.b('cam_arac', -0.8, o + 3.07, 1.45, 0.8, o + 3.13, 2.0); for (const s of [-1, 1]) m.b('kirmizi', s * 0.78 - 0.09, o + 3.1, 0.85, s * 0.78 + 0.09, o + 3.15, 1.2);
    m.b('koyu', -0.93, o + 3.05, 0.45, 0.93, o + 3.2, 0.65); m.b('beyaz_mat', -0.26, o + 3.12, 0.7, 0.26, o + 3.16, 0.82);
  }
};
E.tepsi = (m) => { m.p('pirinc', 'revolve([(0,0),(0.4,0),(0.47,0.05),(0.485,0.05),(0.41,-0.015),(0,-0.015)],24)'); };
E.bardak = (m) => { // İnce belli
  m.p('beyaz_porselen', 'revolve([(0,0),(0.07,0.004),(0.105,0.022),(0.107,0.026),(0.07,0.012),(0,0.01)],16)'); m.p('cay', 'revolve([(0,0.02),(0.044,0.02),(0.05,0.05),(0.034,0.1),(0.036,0.12),(0.05,0.17),(0,0.17)],12)'); m.p('cam_mat', 'revolve([(0.05,0.17),(0.056,0.205),(0.052,0.205),(0.046,0.17)],12)');
};
E.sise = null; delete E.sise;


// ------------------------------------------------------------------ Elma Sokağı (üstü kapalı): 5 m'lik dükkânlar
// Cephe y=0, tezgâhlar -1.5'e kadar taşar, saçak -1.3'e kadar uzanır. Tavan ve tabela yüzü oyunda çizilir.
const S = {};
function kapali(m, o = {}) {
  const { duvar = 'ic_beyaz', ayak = 'ic_beyaz' } = o;
  m.b('ic_zemin', 0, -0.05, 0, W, 2.6, 0.08);
  m.b(duvar, 0, 2.6, 0, W, 2.66, 3.45);
  for (const x of [0, W - 0.05]) m.b(duvar, x, 0, 0.08, x + 0.05, 2.6, 3.45);
  m.b('ic_tavan', 0, -1.3, 3.45, W, 2.66, 3.53);
  for (const x of [0.8, 2.5, 4.2]) { m.c('ic_lamba', x, -0.6, 3.445, 0.12, 0.02, 'z', 10); m.c('ic_lamba', x, 1.2, 3.445, 0.12, 0.02, 'z', 10); }
  m.b('tabela_kasa', 0, -1.36, 3.43, W, -1.28, 4.62);
  m.b('koyu', 0, -1.3, 4.6, W, -1.2, 5.1);
  if (ayak === 'serit') for (let i = 0; i < 11; i++) m.b(i % 2 ? 'ic_beyaz' : 'ic_kirmizi', -0.2, -0.12, i * 0.314, 0.2, 0.2, (i + 1) * 0.314);
  else m.b(ayak, -0.16, -0.12, 0, 0.16, 0.2, 3.45);
}
/** Mal dolu raf: katlar arasına rastgele paket, kavanoz, teneke dizilir */
function raf(m, x0, x1, y, z0, kat, ara, mal, der = 0.3) {
  for (let k = 0; k <= kat; k++) m.b('ic_raf', x0, y - der, z0 + k * ara, x1, y, z0 + k * ara + 0.025);
  for (const x of [x0, x1]) m.b('ic_raf', x - 0.015, y - der, z0, x + 0.015, y, z0 + kat * ara);
  for (let k = 0; k < kat; k++) {
    const z = z0 + k * ara + 0.025;
    for (let x = x0 + 0.04; x < x1 - 0.1;) {
      const w = 0.11 + m.rnd() * 0.1; const h = ara * (0.55 + m.rnd() * 0.3); const n = 1 + Math.floor(m.rnd() * 3); const a = m.pick(mal);
      for (let i = 0; i < n && x < x1 - w; i++, x += w + 0.012) {
        if (a.startsWith('k_')) { m.c(a.slice(2), x + w / 2, y - der * 0.6, z + h * 0.42, w * 0.44, h * 0.84, 'z', 8); m.c('ic_koyu', x + w / 2, y - der * 0.6, z + h * 0.88, w * 0.4, h * 0.1, 'z', 8); }
        else m.b(a, x, y - der * 0.9, z, x + w, y - 0.03, z + h);
      }
    }
  }
}
const PAKET = ['pk1', 'pk2', 'pk3', 'pk4', 'pk5', 'pk6'];
/** Açık karton kutu ya da tava, içinde tümsek yapmış kuru gıda */
function kutu(m, x, y, z, w, d, h, tane, kab = 'karton') {
  m.b(kab, x, y, z, x + w, y + 0.02, z + h); m.b(kab, x, y + d - 0.02, z, x + w, y + d, z + h + 0.03);
  m.b(kab, x, y, z, x + 0.02, y + d, z + h); m.b(kab, x + w - 0.02, y, z, x + w, y + d, z + h);
  m.b(tane, x + 0.02, y + 0.02, z, x + w - 0.02, y + d - 0.02, z + h - 0.03);
  m.s_(tane, x + w / 2, y + d / 2, z + h - 0.05, w * 0.5, d * 0.5, 0.11, 10);
}
function sak(m, x, y, r, h, bez, tane) {
  const e = (a) => `[${Array.from({ length: 9 }, (_, i) => pt([Math.cos((i * Math.PI * 2) / 9) * a, Math.sin((i * Math.PI * 2) / 9) * a])).join(',')}]`;
  m.p(bez, `loft([${[[0, r * 0.9], [h * 0.12, r * 1.06], [h * 0.6, r * 1.03], [h * 0.93, r * 0.93], [h, r]].map(([z, a]) => `(${f(z)},${e(a)})`).join(',')}]) | move(${f(x)},${f(y)},0)`);
  m.s_(tane, x, y, h - 0.02, r * 0.93, r * 0.93, 0.13, 10);
}
/** Camlı soğutmalı tezgâh, önü renkli */
function dolap(m, x0, x1, y, on, mal) {
  m.b(on, x0, y, 0.06, x1, y + 0.75, 0.82); m.b('ic_beyaz', x0, y - 0.01, 0.5, x1, y, 0.6); m.b('ic_celik', x0 - 0.02, y - 0.02, 0.82, x1 + 0.02, y + 0.77, 0.87);
  for (let x = x0 + 0.05; x < x1 - 0.3; x += 0.42) mal(x, y + 0.12, 0.87);
  m.b('cam', x0, y - 0.01, 0.87, x1, y, 1.22); m.b('ic_celik', x0, y - 0.02, 1.22, x1, y + 0.3, 1.24);
}
/** Kancada asılı but */
function but(m, x, y, z, l) {
  const e = (a, b) => `[${Array.from({ length: 7 }, (_, i) => pt([Math.cos((i * Math.PI * 2) / 7) * a, Math.sin((i * Math.PI * 2) / 7) * b])).join(',')}]`;
  const g = (mat, k) => m.p(mat, `loft([${k.map(([h, a, b]) => `(${f(z - l + h * l)},${e(a, b)})`).join(',')}]) | move(${f(x)},${f(y)},0)`);
  g('et', [[0, 0.05, 0.04], [0.12, 0.13, 0.09], [0.35, 0.155, 0.1], [0.6, 0.1, 0.07]]); g('yag', [[0.55, 0.108, 0.078], [0.75, 0.055, 0.045], [1, 0.03, 0.03]]);
  m.tube('ic_celik', [[x, y, z], [x, y, z + 0.12]], 0.008);
}
function ampul(m, x, y, z) { m.tube('ic_koyu', [[x, y, 3.45], [x, y, z + 0.08]], 0.008); m.s_('ic_lamba', x, y, z, 0.07, 0.07, 0.09, 8); }

S.kuruyemis = (m) => { // Fotoğraf 1, sol: kademeli karton kutularda ceviz, fındık, kuru meyve
  kapali(m, { duvar: 'ic_ahsap' });
  raf(m, 0.15, 4.85, 2.6, 0.5, 6, 0.42, [...PAKET, 'k_ceviz', 'k_kayisi', 'k_ic_beyaz', 'k_kilif1']);
  const T = ['ceviz', 'ceviz', 'findik', 'badem', 'leblebi', 'kayisi', 'fistik', 'incir', 'ceviz', 'nohut'];
  for (let r = 0; r < 4; r++) { m.b('ahsap', 0.3, -1.5 + r * 0.5, 0.05, 4.7, -1.03 + r * 0.5, 0.42 + r * 0.17); for (let i = 0; i < 6; i++) kutu(m, 0.33 + i * 0.73, -1.5 + r * 0.5, 0.42 + r * 0.17, 0.68, 0.46, 0.2, m.pick(T), i % 3 ? 'karton' : 'ic_beyaz'); }
  for (let i = 0; i < 5; i++) m.b(PAKET[i % 3], 4.35, -1.55, 0.95 + i * 0.07, 4.8, -1.15, 1.015 + i * 0.07);
};
S.bakliyat = (m) => { // Fotoğraf 1, sağ: ağzı açık büyük çuvallar, arkada bez örtülü tezgâh
  kapali(m, { duvar: 'ic_krem' });
  raf(m, 0.15, 4.85, 2.6, 0.6, 5, 0.46, [...PAKET, 'k_mercimek', 'k_ic_beyaz']);
  const T = [['cuval_pembe', 'mercimek'], ['cuval_pembe', 'mercimek'], ['beyaz_kumas', 'pirinc_t'], ['cuval', 'bulgur'], ['beyaz_kumas', 'nohut'], ['cuval', 'toz_kirmizi'], ['cuval_pembe', 'mercimek'], ['beyaz_kumas', 'fasulye']];
  for (let i = 0; i < 7; i++) sak(m, 0.42 + i * 0.69, -1.18 + (i % 2) * 0.08, 0.32, 0.78, ...T[i]);
  m.b('beyaz_kumas', 0.2, -0.8, 0.05, 4.8, 0.35, 0.82);
  for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) kutu(m, 0.25 + i * 0.76, -0.8 + r * 0.56, 0.82 + r * 0.14, 0.7, 0.52, 0.18, m.pick(['leblebi', 'nohut', 'bulgur', 'fasulye', 'ceviz', 'mercimek', 'toz_sari']), i % 2 ? 'ic_beyaz' : 'karton');
};
S.aktar = (m) => { // Baharat tepsileri, kuru biber dizileri, renkli paketler
  kapali(m, { duvar: 'ic_ahsap', ayak: 'ic_yesil' });
  raf(m, 0.15, 4.85, 2.6, 0.5, 6, 0.42, ['k_toz_kirmizi', 'k_toz_sari', 'k_toz_yesil', 'k_toz_kahve', 'k_ic_beyaz', ...PAKET]);
  for (let r = 0; r < 3; r++) { m.b('ahsap', 0.35, -1.45 + r * 0.52, 0.05, 4.65, -0.95 + r * 0.52, 0.62 + r * 0.16); for (let i = 0; i < 7; i++) { const x = 0.68 + i * 0.61; const y = -1.2 + r * 0.52; const z = 0.62 + r * 0.16; const t = ['toz_kirmizi', 'toz_sari', 'toz_yesil', 'toz_kahve', 'toz_krem', 'toz_mor', 'biber'][(i + r * 2) % 7]; m.c('ic_celik', x, y, z + 0.04, 0.27, 0.08, 'z', 12); m.p(t, `cone(0.25,0,0.24,12) | move(${f(x)},${f(y)},${f(z + 0.19)})`); } }
  for (let i = 0; i < 9; i++) { const x = 0.5 + i * 0.5; const t = i % 3 === 2 ? 'patlican' : 'biber'; for (let k = 0; k < 7; k++) m.s_(t, x + (k % 2 ? 0.04 : -0.04), -1.12, 3.28 - k * 0.13, 0.045, 0.045, 0.085, 6); }
};
S.kasap = (m) => { // Fotoğraf 2, sol: kırmızı-beyaz çizgili ayak, fayans, askıda et, kırmızı dolap
  kapali(m, { duvar: 'fayans', ayak: 'serit' });
  for (let i = 0; i < 5; i++) m.b('ic_kirmizi', 0.05, 2.57, 0.9 + i * 0.5, 4.95, 2.6, 1.15 + i * 0.5);
  m.tube('ic_celik', [[0.3, 0.55, 2.75], [4.7, 0.55, 2.75]], 0.025); for (let i = 0; i < 7; i++) but(m, 0.55 + i * 0.64, 0.55, 2.63, 1.0 + (i % 3) * 0.16);
  dolap(m, 0.35, 3.2, -1.2, 'ic_kirmizi', (x, y, z) => { m.b('ic_celik', x, y, z, x + 0.38, y + 0.5, z + 0.03); for (let i = 0; i < 3; i++) m.s_(i % 2 ? 'et' : 'et2', x + 0.09 + i * 0.1, y + 0.25, z + 0.07, 0.07, 0.2, 0.06, 7); });
  m.b('ic_beyaz', 3.5, -0.9, 0, 4.7, -0.2, 0.86); m.c('ahsap', 4.1, -0.55, 0.92, 0.3, 0.14, 'z', 14); m.b('ic_celik', 3.95, -0.6, 0.99, 4.25, -0.5, 1.0);
  for (const x of [1, 2.5, 4]) ampul(m, x, -0.7, 2.6);
};
S.sarkuteri = (m) => { // Fotoğraf 2, sağ: peynir leğenleri, kalıplar, bidonlar, koliler
  kapali(m, { duvar: 'ic_beyaz' });
  raf(m, 0.15, 4.85, 2.6, 0.9, 5, 0.42, ['k_teneke', 'k_pk1', 'k_zeytin', 'pk3', 'pk5', 'k_ic_beyaz'], 0.34);
  dolap(m, 0.3, 2.6, -0.95, 'ic_beyaz', (x, y, z) => { for (let i = 0; i < 2; i++) m.b('peynir', x, y + i * 0.28, z, x + 0.36, y + 0.24 + i * 0.28, z + 0.13 + m.rnd() * 0.1); });
  m.b('kasa_tahta', 2.8, -1.45, 0.05, 4.8, -0.35, 0.5);
  for (let i = 0; i < 6; i++) { const x = 3.12 + (i % 3) * 0.66; const y = -1.15 + Math.floor(i / 3) * 0.55; m.c(['ic_beyaz', 'ic_mavi', 'ic_kirmizi'][i % 3], x, y, 0.62, 0.29, 0.24, 'z', 12); m.s_(i % 3 === 2 ? 'zeytin' : 'peynir', x, y, 0.74, 0.27, 0.27, 0.12, 9); }
  for (let i = 0; i < 3; i++) m.b(['pk4', 'karton', 'pk1'][i], 0.35 + i * 0.55, -1.45, 0, 0.82 + i * 0.55, -1.02, 0.36 + (i % 2) * 0.3);
  for (const x of [0.5, 1.1]) { m.c('ic_mavi', x + 2.2, 0.3, 0.45, 0.24, 0.75, 'z', 12); m.c('ic_mavi', x + 2.2, 0.3, 0.86, 0.17, 0.08, 'z', 12); }
  for (const x of [0.9, 1.9, 3.4, 4.2]) ampul(m, x, -0.65, 2.5);
  for (let i = 0; i < 6; i++) m.tube('sucuk', [[3 + i * 0.3, 0.2, 3.1], [2.96 + i * 0.3, 0.2, 2.7], [3.04 + i * 0.3, 0.2, 2.3]], 0.035);
};
S.zuccaciye = (m) => { // Fotoğraf 1, orta: tencere, kova, leğen, güğüm
  kapali(m, { duvar: 'ic_gri', ayak: 'ic_mavi' });
  raf(m, 0.15, 4.85, 2.6, 0.5, 5, 0.5, ['k_ic_celik', 'k_ic_celik', 'k_bakir', 'k_ic_beyaz', 'k_ic_mavi'], 0.36);
  const te = (x, y, z, r, h, t) => { m.c(t, x, y, z + h / 2, r, h, 'z', 14); m.c('ic_koyu', x, y, z + h + 0.005, r * 0.9, 0.01, 'z', 14); };
  for (let i = 0; i < 6; i++) { const x = 0.5 + i * 0.8; let z = 0; for (let k = 0; k < 4 - (i % 2); k++) { const r = 0.33 - k * 0.055; te(x, -1.12, z, r, 0.24 - k * 0.02, ['ic_celik', 'bakir', 'ic_kirmizi', 'ic_celik', 'ic_mavi', 'ic_celik'][i]); z += 0.25 - k * 0.02; } }
  m.b('ahsap', 0.3, -0.7, 0, 4.7, -0.1, 0.7); for (let i = 0; i < 7; i++) te(0.6 + i * 0.63, -0.4, 0.7, 0.24, 0.2 + (i % 3) * 0.1, ['bakir', 'ic_celik', 'ic_beyaz'][i % 3]);
  for (let i = 0; i < 8; i++) m.c(['kilif1', 'kilif2', 'kilif5', 'kilif6'][i % 4], 0.5 + i * 0.57, -1.05, 2.95 - (i % 2) * 0.2, 0.2, 0.26, 'z', 10);
};
S.kepenk = (m) => { // Kapalı dükkân: sac kepenk, önünde istif
  kapali(m); for (let i = 0; i < 30; i++) m.b(i % 2 ? 'kepenk' : 'metal', 0.16, -0.03 + (i % 2) * 0.02, i * 0.112, 4.84, 0.04, (i + 1) * 0.112);
  m.b('koyu', 2.2, -0.07, 0.05, 2.8, -0.02, 0.14);
  for (let i = 0; i < 3; i++) m.b(['karton', 'karton2', 'karton'][i], 3.4 + (i % 2) * 0.55, -0.62, i > 1 ? 0.4 : 0, 3.92 + (i % 2) * 0.55, -0.12, i > 1 ? 0.75 : 0.4);
};
/** Kancadan sarkan mumbar demeti: iç içe halkalar */
function mumbar(m, x, y, z, l, n = 5) {
  for (let i = 0; i < n; i++) { const a = i * 1.26; const g = 0.055 + (i % 3) * 0.018; const L = l * (0.72 + m.rnd() * 0.28); const [c, d] = [Math.cos(a), Math.sin(a)];
    const P = (u, h) => [x + c * u, y + d * u * 0.8 + (i - n / 2) * 0.012, z - h];
    m.tube(i % 3 === 1 ? 'mumbar2' : 'mumbar', [P(-g * 0.55, 0), P(-g * 0.95, L * 0.4), P(-g * 1.25, L * 0.88), P(-g * 0.55, L), P(g * 0.55, L), P(g * 1.25, L * 0.88), P(g * 0.95, L * 0.4), P(g * 0.55, 0)], 0.026); }
  m.tube('ic_celik', [[x, y, z - 0.03], [x, y, z + 0.13]], 0.008);
}
/** Örgü peynir: birbirine dolanan iki kalın tel */
function orgu(m, x, y, z, l) { for (const k of [0, Math.PI]) m.tube('peynir', Array.from({ length: 12 }, (_, i) => [x + Math.cos(i * 1.15 + k) * 0.035, y + Math.sin(i * 1.15 + k) * 0.035, z - (i / 11) * l]), 0.034); }
S.mumbar = (m) => { // Mumbarcı: önde sarkan mumbar demetleri, tezgâhta işkembe
  kapali(m, { duvar: 'fayans', ayak: 'serit' });
  for (let i = 0; i < 3; i++) m.b('ic_kirmizi', 0.05, 2.57, 0.9 + i * 0.8, 4.95, 2.6, 1.1 + i * 0.8);
  m.tube('ic_celik', [[0.35, -0.55, 3.12], [4.65, -0.55, 3.12]], 0.022); for (let i = 0; i < 8; i++) mumbar(m, 0.6 + i * 0.54, -0.55, 3.0, 1.1 + (i % 3) * 0.14);
  m.tube('ic_celik', [[0.35, 1.0, 2.9], [4.65, 1.0, 2.9]], 0.022); for (let i = 0; i < 6; i++) mumbar(m, 0.7 + i * 0.72, 1.0, 2.8, 1.2, 4);
  dolap(m, 0.35, 3.0, -1.3, 'ic_kirmizi', (x, y, z) => { m.b('ic_celik', x, y, z, x + 0.38, y + 0.5, z + 0.03); for (let i = 0; i < 3; i++) m.s_('iskembe', x + 0.19, y + 0.12 + i * 0.13, z + 0.08 + i * 0.025, 0.18, 0.1, 0.06, 9); });
  m.b('ic_beyaz', 3.25, -1.4, 0, 4.75, -0.75, 0.55); for (let i = 0; i < 2; i++) { const x = 3.62 + i * 0.75; m.c(i ? 'ic_kirmizi' : 'ic_mavi', x, -1.08, 0.66, 0.32, 0.22, 'z', 14); m.s_('iskembe', x, -1.08, 0.78, 0.29, 0.29, 0.13, 11); m.s_('iskembe', x + 0.06, -1.1, 0.88, 0.17, 0.2, 0.07, 9); }
  for (const x of [1.7, 3.3]) ampul(m, x, -0.95, 2.55);
};
S.peynir = (m) => { // Peynirci: leğen leğen beyaz peynir, asılı örgü peynir, mavi bidonlar
  kapali(m, { duvar: 'ic_beyaz', ayak: 'ic_mavi' });
  raf(m, 0.15, 4.85, 2.6, 1.0, 4, 0.5, ['k_teneke', 'peynir', 'k_ic_mavi', 'k_zeytin', 'k_kayisi', 'k_ic_beyaz'], 0.34);
  m.tube('ic_celik', [[0.35, -0.75, 3.15], [4.65, -0.75, 3.15]], 0.022); for (let i = 0; i < 10; i++) orgu(m, 0.55 + i * 0.43, -0.75, 3.12, 0.62 + (i % 3) * 0.12);
  for (let r = 0; r < 2; r++) {
    m.b('kasa_tahta', 0.3, -1.5 + r * 0.72, 0.03, 4.7, -0.8 + r * 0.72, 0.45 + r * 0.27);
    for (let i = 0; i < 6; i++) { const x = 0.68 + i * 0.73; const y = -1.15 + r * 0.72; const z = 0.45 + r * 0.27; m.c(['ic_mavi', 'ic_beyaz', 'ic_kirmizi', 'ic_beyaz'][(i + r) % 4], x, y, z + 0.1, 0.33, 0.2, 'z', 14);
      if ((i + r) % 3 === 2) m.s_('otlu', x, y, z + 0.2, 0.3, 0.3, 0.14, 10); else for (let k = 0; k < 5; k++) m.b('peynir', x - 0.2 + (k % 2) * 0.21, y - 0.17 + (k >> 1) * 0.12, z + 0.16, x - 0.01 + (k % 2) * 0.21, y - 0.06 + (k >> 1) * 0.12, z + 0.3 + m.rnd() * 0.06); }
  }
  for (let i = 0; i < 4; i++) { const x = 0.55 + i * 0.6; m.c('ic_mavi', x, 0.55, 0.45, 0.25, 0.75, 'z', 14); m.c('ic_beyaz', x, 0.55, 0.86, 0.18, 0.07, 'z', 12); }
  for (const x of [1.2, 2.5, 3.8]) ampul(m, x, -1.05, 2.6);
};
E.sucuk = (m) => { // Eğilerek geçilen: yola kurulmuş askıda sucuk, pastırma, kuru biber
  for (const x of [-1, 1]) { m.tube('metal', [[x, 0, 0], [x, 0, 2.35]], 0.03); m.b('metal', x - 0.04, -0.35, 0, x + 0.04, 0.35, 0.05); }
  for (const y of [-0.12, 0.12]) m.tube('metal', [[-1, y, 2.32], [1, y, 2.32]], 0.022);
  for (let i = 0; i < 11; i++) { const x = -0.86 + i * 0.172; const y = i % 2 ? 0.12 : -0.12;
    if (i % 4 === 1) m.b('pastirma', x - 0.07, y - 0.03, 1.32, x + 0.07, y + 0.03, 2.2);
    else if (i % 4 === 3) for (let k = 0; k < 8; k++) m.s_('biber', x + (k % 2 ? 0.035 : -0.035), y, 2.22 - k * 0.125, 0.045, 0.045, 0.08, 6);
    else if (i % 4 === 2 || i === 0) mumbar(m, x, y, 2.3, 1.0, 4);
    else m.tube('sucuk', [[x - 0.05, y, 2.3], [x - 0.06, y, 1.7], [x - 0.035, y, 1.32], [x + 0.035, y, 1.32], [x + 0.06, y, 1.7], [x + 0.05, y, 2.3]], 0.036); }
};

// ------------------------------------------------------------------ Batman Çarşısı tablaları (fotoğraf: referans/carsi_1.jpg)
// 2.5 m boy; önü y=-1.6 (yola bakar), arkası y=0 (tablacı durur)
const Z = {};
const ZW = 2.5;
/** Yola doğru eğimli yığın: altında dolgu, üstünde sıra sıra ürün */
function yigin(m, t, x0, x1, y0, y1, z0, z1, r, { sx = 1, sy = 1, sz = 0.95, seg = 7, ax = 1, ay = 1 } = {}) {
  const w = x1 - x0; const l = y1 - y0; const nx = Math.max(1, Math.round(w / (r * sx * 1.85 * ax))); const ny = Math.max(1, Math.round(l / (r * sy * 1.8 * ay)));
  m.kes(t, [[y0, z0 - 0.12], [y0, z0], [y1, z1], [y1, z0 - 0.12]], x0, x1);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const k = (j + 0.5) / ny; const tum = Math.sin(((i + 0.5) / nx) * Math.PI) * 0.05;
    m.s_(t, x0 + ((i + 0.5 + (j % 2 ? 0.2 : -0.2)) * w) / nx, y0 + k * l, z0 + k * (z1 - z0) + r * 0.35 + tum + m.rnd() * r * 0.5, r * sx, r * sy, r * sz, seg);
  }
}
/** Masa örtüsü: önden dalgalı iner */
function ortu(m, t, x0, x1, z0, z1, y = -1.6) {
  const n = 16; const P = Array.from({ length: n + 1 }, (_, i) => [x0 + ((x1 - x0) * i) / n, y + 0.03 * Math.sin(i * 2.1) - 0.01]);
  m.p(t, `extrude2d([${[...P, [x1, y + 0.08], [x0, y + 0.08]].map(pt).join(',')}],${f(z0)},${f(z1)})`);
  for (const x of [x0, x1 - 0.02]) m.b(t, x, y + 0.05, z0, x + 0.02, -0.1, z1);
}
function siyahKasa(m, x, y, z, w, l, h, t, r, o) {
  for (const [a, b, c, d] of [[0, 0, w, 0.02], [0, l - 0.02, w, l], [0, 0, 0.02, l], [w - 0.02, 0, w, l]]) { m.b('kasa_siyah', x + a, y + b, z, x + c, y + d, z + h * 0.42); m.b('kasa_siyah', x + a, y + b, z + h * 0.56, x + c, y + d, z + h * 0.72); m.b('kasa_siyah', x + a - 0.006, y + b - 0.006, z + h * 0.86, x + c + 0.006, y + d + 0.006, z + h); }
  if (t) yigin(m, t, x + 0.03, x + w - 0.03, y + 0.03, y + l - 0.03, z + h * 0.8, z + h * 0.95, r, o); else m.b('koyu', x + 0.02, y + 0.02, z, x + w - 0.02, y + l - 0.02, z + h * 0.9);
}
function cuvalAc(m, x, y, z, t, r = 0.29, h = 0.55) {
  m.p('cuval', `loft([${[[0, 0.75], [0.12, 1], [0.6, 0.98], [0.85, 0.9], [1, 1.02]].map(([k, q]) => `(${f(k * h)},[${Array.from({ length: 10 }, (_, i) => pt([Math.cos((i * Math.PI) / 5) * r * q, Math.sin((i * Math.PI) / 5) * r * q])).join(',')}])`).join(',')}]) | move(${f(x)},${f(y)},${f(z)})`);
  m.s_(t, x, y, z + h - 0.02, r * 0.93, r * 0.93, 0.11, 12);
}
const UZUN = { sx: 1.0, sy: 3.2, seg: 5, ax: 1.05, ay: 0.72 };
Z.sebze = (m) => { // Lacivert örtülü masa: domates, salatalık, biber, havuç
  ortu(m, 'ortu_mavi', 0.03, ZW - 0.03, 0.08, 0.8); m.b('ortu_mavi', 0.03, -1.62, 0.78, ZW - 0.03, -0.1, 0.83);
  [['domates', 0.058], ['salatalik', 0.026, UZUN], ['havuc', 0.026, UZUN], ['biber_yesil', 0.03, { sy: 2.2, seg: 5, ay: 0.8 }]].forEach(([t, r, o], i) => { yigin(m, t, 0.08 + i * 0.6, 0.62 + i * 0.6, -1.55, -0.25, 0.9, 1.22, r, o); m.b('kasa_tahta', 0.63 + i * 0.6, -1.58, 0.83, 0.655 + i * 0.6, -0.2, 1.0); });
  m.b('kasa_tahta', 0.05, -1.62, 0.83, ZW - 0.05, -1.59, 0.95);
};
Z.yesil = (m) => { // Yeşillik: maydanoz demetleri, marul, lahana, taze soğan
  ortu(m, 'ortu_bej', 0.03, ZW - 0.03, 0.05, 0.74); m.b('ortu_yesil', 0.03, -1.62, 0.72, ZW - 0.03, -0.1, 0.77);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) m.s_('maydanoz', 0.17 + i * 0.17, -1.48 + j * 0.27, 0.86 + j * 0.06 + m.rnd() * 0.03, 0.1, 0.17, 0.09, 8);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 5; j++) { const x = 0.93 + i * 0.25; const y = -1.46 + j * 0.27; const z = 0.88 + j * 0.06; m.s_('marul', x, y, z, 0.13, 0.13, 0.12, 9); m.s_('marul_ic', x, y - 0.03, z + 0.05, 0.075, 0.075, 0.085, 7); }
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) m.s_('lahana', 1.7 + i * 0.15 * 1.0, -0.95 + j * 0.3, 0.92 + j * 0.09, 0.13, 0.15, 0.13, 9);
  for (let i = 0; i < 9; i++) { const x = 1.64 + i * 0.09; m.s_('peynir', x, -1.54, 0.83, 0.018, 0.03, 0.018, 5); m.p('maydanoz', `cyl(0.014,0.42,5,axis=y,at=${pt([x, -1.32, 0.84 + (i % 2) * 0.03])})`); }
  for (let j = 0; j < 4; j++) m.s_('maydanoz', 2.3, -1.0 + j * 0.27, 0.94 + j * 0.06, 0.12, 0.16, 0.1, 8);
};
Z.meyve = (m) => { // Basamaklı tahta kasalar: portakal, elma, nar, limon
  const T = [['portakal', 'elma_k', 'portakal'], ['mandalina', 'limon', 'nar'], ['elma', 'portakal', 'elma_k']];
  for (let r = 0; r < 3; r++) {
    m.b('ahsap', 0.05, -1.6 + r * 0.5, 0, ZW - 0.05, -1.14 + r * 0.5, 0.42 + r * 0.24);
    for (let i = 0; i < 3; i++) { const x = 0.08 + i * 0.79; const y = -1.6 + r * 0.5; const z = 0.42 + r * 0.24; for (const [a, b, c, d] of [[0, 0, 0.75, 0.015], [0, 0.45, 0.75, 0.465], [0, 0, 0.015, 0.465], [0.735, 0, 0.75, 0.465]]) for (const h of [0.02, 0.11]) m.b('kasa_tahta', x + a, y + b, z + h, x + c, y + d, z + h + 0.07);
      yigin(m, T[r][i], x + 0.02, x + 0.73, y + 0.02, y + 0.445, z + 0.14, z + 0.2, 0.066); }
  }
};
Z.kasa = (m) => { // Üst üste siyah plastik kasalar: kabak, patlıcan, domates, mısır
  const T = [['kabak', 0.036, { sy: 3, seg: 6, ay: 0.8 }], ['patlican', 0.04, { sy: 2.6, seg: 6, ay: 0.8 }], ['domates', 0.06], ['misir', 0.032, { sy: 3, seg: 6, ay: 0.8 }], ['biber', 0.03, { sy: 2.4, seg: 5, ay: 0.8 }], ['kabak', 0.036, { sy: 3, seg: 6, ay: 0.8 }]];
  for (let r = 0; r < 2; r++) for (let i = 0; i < 4; i++) { const x = 0.06 + i * 0.61; const y = -1.6 + r * 0.66; const kat = 2 + r + ((i + r) % 3 === 0 ? 1 : 0) * (r ? 1 : 0); for (let k = 0; k < kat; k++) siyahKasa(m, x, y, k * 0.3, 0.57, 0.6, 0.29, k === kat - 1 ? T[(i + r * 2) % 6][0] : null, T[(i + r * 2) % 6][1], T[(i + r * 2) % 6][2]); }
};
Z.cuval = (m) => { // Fotoğrafın sağı: ağzı açık çuvallarda bakliyat, isot, biber; arkada şişeler
  const T = ['toz_kirmizi', 'nohut', 'toz_kahve', 'mercimek', 'bulgur', 'toz_mor', 'fasulye', 'toz_kirmizi'];
  for (let i = 0; i < 4; i++) cuvalAc(m, 0.35 + i * 0.6, -1.3, 0, T[i]);
  m.b('ahsap', 0.05, -0.98, 0, ZW - 0.05, -0.1, 0.4); for (let i = 0; i < 4; i++) cuvalAc(m, 0.35 + i * 0.6, -0.68, 0.4, T[4 + i], 0.27, 0.42);
  for (let i = 0; i < 12; i++) { const x = 0.2 + i * 0.19; const t = ['sise_sari', 'pekmez', 'ic_beyaz', 'sise_sari'][i % 4]; m.c(t, x, -0.24, 0.56, 0.05, 0.3, 'z', 8); m.c('ic_beyaz', x, -0.24, 0.74, 0.02, 0.05, 'z', 6); }
};
Z.patates = (m) => { // Yere serili patates, fileli soğan çuvalları, karpuz
  m.b('ortu_bej', 0.05, -1.6, 0, ZW - 0.05, -0.1, 0.03);
  yigin(m, 'patates', 0.1, 1.15, -1.55, -0.6, 0.12, 0.5, 0.058, { sx: 1.15, sy: 0.95 });
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) m.p('sogan_file', `sphere(1,10,rings=6) | scale(0.17,0.15,0.29) | rot(${j ? 0 : -14},0,0) | move(${f(1.42 + i * 0.36)},${f(-1.35 + j * 0.33)},0.29)`);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) m.s_('karpuz_k', 0.28 + i * 0.4, -0.42 + j * 0.05, 0.24 + j * 0.3, 0.2, 0.19, 0.19, 12);
  for (let i = 0; i < 2; i++) siyahKasa(m, 1.75, -0.75, i * 0.3, 0.62, 0.55, 0.29, i ? 'sogan' : null, 0.05);
};
Z.tabla = (m) => { // Tekerlekli tablacı arabası, solmuş şemsiye
  m.b('ahsap', 0.15, -1.55, 0.74, 2.35, -0.25, 0.8); for (const y of [-1.55, -0.27]) m.b('ahsap', 0.15, y, 0.8, 2.35, y + 0.025, 0.93); for (const x of [0.15, 2.325]) m.b('ahsap', x, -1.55, 0.8, x + 0.025, -0.25, 0.93);
  for (const x of [0.55, 1.95]) for (const y of [-1.45, -0.35]) { m.c('lastik', x, y, 0.32, 0.32, 0.06, 'y', 16); m.c('galvaniz', x, y, 0.32, 0.23, 0.07, 'y', 12); m.b('ahsap', x - 0.04, y - 0.03, 0.3, x + 0.04, y + 0.03, 0.75); }
  yigin(m, 'mandalina', 0.2, 1.22, -1.5, -0.3, 0.92, 1.16, 0.06); yigin(m, 'elma_k', 1.27, 1.78, -1.5, -0.3, 0.92, 1.14, 0.06);
  for (let i = 0; i < 4; i++) for (let k = 0; k < 6; k++) m.s_('muz', 1.88 + (i % 2) * 0.24 + k * 0.032, -1.35 + i * 0.28, 0.98 + Math.sin(k) * 0.02, 0.02, 0.11, 0.03, 5);
  m.tube('galvaniz', [[1.25, -0.8, 0.8], [1.25, -0.8, 2.62]], 0.022);
  for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; const b = a + Math.PI / 4; const P = (t, r, z) => pt([1.25 + Math.cos(t) * r, -0.8 + Math.sin(t) * r, z]); m.p(i % 2 ? 'semsiye_a' : 'semsiye_b', `sheet([[${P(a, 1.2, 2.3)},${P(b, 1.2, 2.3)}],[${P(a, 0.62, 2.55)},${P(b, 0.62, 2.55)}],[${P(a, 0.04, 2.66)},${P(b, 0.04, 2.66)}]],t=0.015)`); }
};

// ------------------------------------------------------------------ Turgut Özal Bulvarı (akşam): v_*
// Binalar yerden başlar, zemin katı ışıklı büyük vitrindir. "ic_" parçaları oyunda kendi ışığıyla parlar.

const V = {};
const VZ = 5.6; // zemin katın üstü (tabela 4.45–5.55)
const pencereIsik = (m, oran = 0.42) => { const u = m.rnd(); return u < oran * 0.55 ? 'ic_pen1' : u < oran * 0.8 ? 'ic_pen2' : u < oran ? 'ic_pen3' : u < oran + 0.12 ? 'cam_gece2' : 'cam_gece'; };
/** Işıklı zemin kat: 5 m'lik bölmeler, içi tur'a göre dolu */
function vitrin(m, w, tur, cephe = 'koyu') {
  const D0 = 3.4;
  m.b('ic_vzemin', 0.1, 0.2, 0, w - 0.1, D0, 0.14); m.b('ic_vduvar', 0.1, D0, 0.1, w - 0.1, D0 + 0.1, 4.4); m.b('ic_vtavan', 0.1, 0.2, 4.3, w - 0.1, D0, 4.4);
  for (const x of [0.02, w - 0.14]) m.b('ic_vduvar', x, 0.25, 0.1, x + 0.12, D0, 4.4);
  for (let x = 1.2; x < w - 1; x += 2.5) m.b('ic_lamba', x, 1.0, 4.24, x + 1.3, 1.25, 4.3);
  for (let i = 0; i <= w / 5; i++) { const x = Math.min(w - 0.45, i * 5 ? i * 5 - 0.22 : 0); m.b(cephe, x, -0.1, 0, x + 0.45, 0.35, VZ); }
  for (let x = 0; x < w; x += 5) {
    const kapi = x === 5 || w < 11;
    for (let k = 1; k < 3; k++) m.b('koyu', x + k * 1.66, 0.08, 0.14, x + k * 1.66 + 0.06, 0.16, 4.3);
    m.b('mermer', x + 0.2, 0.02, 0, x + (kapi ? 1.7 : 4.8), 0.2, 0.3); if (kapi) { m.b('mermer', x + 3.4, 0.02, 0, x + 4.8, 0.2, 0.3); m.b('koyu', x + 1.7, 0.06, 2.55, x + 3.4, 0.16, 2.62); m.b('esik', x + 1.5, -0.3, 0, x + 3.6, 0.2, 0.08); }
    m.b('cam', x + 0.2, 0.11, 0.3, x + 4.8, 0.13, 4.3);
  }
  m.b(cephe, 0, -0.12, 4.36, w, 0.4, VZ);
  if (tur !== 'market') m.b({ lokanta: 'ic_kirmizi', mobilya: 'ic_ahsap', tatli: 'ic_ahsap', magaza: 'ic_gri' }[tur], 0.15, D0 - 0.03, 0.14, w - 0.15, D0, 1.25);
  if (tur === 'lokanta') {
    for (let x = 1.4; x < w - 1; x += 2.1) for (const y of [0.95, 2.0]) { m.b('ic_ahsap', x - 0.4, y - 0.3, 0.86, x + 0.4, y + 0.3, 0.9); m.b('ic_koyu', x - 0.04, y - 0.04, 0.14, x + 0.04, y + 0.04, 0.86); for (const s of [-1, 1]) { m.b('ic_kirmizi', x + s * 0.62 - 0.2, y - 0.2, 0.56, x + s * 0.62 + 0.2, y + 0.2, 0.62); m.b('ic_kirmizi', x + s * 0.8 - 0.03, y - 0.2, 0.56, x + s * 0.8 + 0.03, y + 0.2, 1.05); } }
    m.b('ic_celik', w - 4.4, 2.7, 0.14, w - 0.4, 3.2, 1.15); for (const x of [w - 3.6, w - 2.4]) { m.p('ic_doner', `revolve([(0,0),(0.1,0),(0.16,0.2),(0.3,0.75),(0.3,0.9),(0,0.95)],12) | move(${x},2.9,1.3)`); m.b('ic_kor', x - 0.3, 3.2, 1.25, x + 0.3, 3.25, 2.3); }
    for (let x = 1.4; x < w - 5; x += 2.1) { m.tube('ic_koyu', [[x, 1.5, 4.25], [x, 1.5, 2.5]], 0.012); m.p('ic_lamba', `cone(0.24,0.06,0.2,10) | move(${f(x)},1.5,2.42)`); }
    for (let x = 1; x < w - 5; x += 2.6) m.b(m.pick(['afis1', 'afis2', 'kilim', 'ic_ahsap']), x, D0 - 0.06, 1.7, x + 1.5, D0 - 0.02, 2.8);
  } else if (tur === 'mobilya') {
    for (let x = 0.8, n = 0; x < w - 2.6; x += 3.1, n++) { const k = ['ic_yesil', 'ic_krem', 'ic_mavi', 'ic_gri'][n % 4]; m.b(k, x, 1.1, 0.25, x + 2.1, 1.95, 0.6, ' | bevel(sharp,0.06,1)'); m.b(k, x, 1.8, 0.4, x + 2.1, 2.05, 1.05, ' | bevel(sharp,0.06,1)'); for (const s of [0, 1.9]) m.b(k, x + s, 1.1, 0.4, x + s + 0.2, 1.95, 0.8, ' | bevel(sharp,0.05,1)'); m.c('ic_koyu', x + 2.45, 1.6, 0.95, 0.02, 1.6); m.p('ic_lamba', `cone(0.2,0.12,0.26,10) | move(${f(x + 2.45)},1.6,1.85)`); m.b('ic_ahsap', x + 0.5, 0.5, 0.42, x + 1.6, 0.9, 0.47); }
  } else if (tur === 'tatli') {
    for (let x = 0.6; x < w - 2; x += 2.5) { if (x > 5.5 && x < 8.6) continue; m.b('ic_beyaz', x, 0.55, 0.14, x + 2.1, 1.15, 0.8); for (const z of [0.82, 1.16]) for (let i = 0; i < 4; i++) m.b(['baklava', 'baklava2', 'kadayif', 'baklava'][(i + Math.round(z)) % 4], x + 0.06 + i * 0.51, 0.62, z, x + 0.5 + i * 0.51, 1.08, z + 0.07); m.b('ic_lamba', x, 0.56, 1.5, x + 2.1, 0.62, 1.54); m.b('ic_celik', x, 0.55, 1.13, x + 2.1, 1.15, 1.15); }
    for (let z = 1.2; z < 3.6; z += 0.55) { m.b('ic_raf', 0.4, 3.0, z, w - 0.4, 3.38, z + 0.04); for (let x = 0.5; x < w - 0.6; x += 0.62) m.b(m.pick(['ic_kirmizi', 'pirinc', 'ic_krem', 'ic_yesil']), x, 3.05, z + 0.04, x + 0.42, 3.35, z + 0.2 + m.rnd() * 0.16); }
  } else if (tur === 'magaza') {
    for (let x = 0.8; x < w - 0.6; x += 1.25) { if (x > 6.3 && x < 8.8) continue; manken(m, x, 0.7 + m.rnd() * 0.3, `kumas${1 + Math.floor(m.rnd() * 8)}`, m.rnd() < 0.5 ? `kumas${1 + Math.floor(m.rnd() * 8)}` : null); }
    askilik(m, 0.5, w - 0.5, 2.7, 1.8, Math.round(w * 2.4), 0.12);
  } else for (let x = 0.5; x < w - 1; x += 1.6) for (let z = 0.35; z < 3; z += 0.6) { m.b('ic_raf', x, 1.7, z, x + 1.4, 2.2, z + 0.04); for (let i = 0; i < 4; i++) m.b(m.pick(['pk1', 'pk2', 'pk3', 'pk4', 'pk5', 'pk6']), x + 0.04 + i * 0.34, 1.75, z + 0.04, x + 0.34 + i * 0.34, 2.15, z + 0.28 + m.rnd() * 0.18); }
}
const govdeV = (m, mat, w, h) => { m.b(mat, 0, 0.3, VZ, 0.25, 8, h); m.b(mat, w - 0.25, 0.3, VZ, w, 8, h); m.b('cati', 0, 0.3, h - 0.3, w, 8, h - 0.1); };
// Mavi camlı iş hanı: düşey beyaz-gri bantlar
V.kule = (m) => {
  const w = 20, h = 33; vitrin(m, w, 'mobilya', 'kompozit'); govdeV(m, 'kompozit', w, h);
  const kat = 3.3, n = 8; m.b('cam_gece', 0, 0.24, VZ, w, 0.3, h);
  for (let k = 0; k < n; k++) for (let b = 0; b < 4; b++) for (let i = 0; i < 3; i++) { const x = b * 5 + 0.75 + i * 1.18; m.b(pencereIsik(m, 0.36), x, 0.14, VZ + 0.5 + k * kat, x + 1.12, 0.2, VZ + 0.3 + (k + 1) * kat); }
  for (let k = 0; k <= n; k++) m.b('cam_kat', 0, 0.06, VZ + k * kat, w, 0.2, VZ + 0.45 + k * kat);
  for (let b = 0; b <= 4; b++) { m.b('kompozit', Math.max(0, b * 5 - 0.45), -0.22, VZ, Math.min(w, b * 5 + 0.62), 0.2, h + 0.9); if (b < 4) m.b('siva_grimavi', b * 5 + 4.35, -0.05, VZ, b * 5 + 4.55, 0.2, h); }
  m.b('kompozit', 0, -0.1, h - 0.4, w, 0.4, h + 0.9); m.b('ic_serit', 0.6, -0.14, h + 0.25, w - 0.6, -0.1, h + 0.4);
};
// Lacivert bina: beyaz dik çizgiler, bordo yan
V.lacivert = (m) => {
  const w = 15, h = 30.2, pen = []; vitrin(m, w, 'lokanta', 'siva_gece'); govdeV(m, 'siva_bordo', w, h);
  m.b('siva_gece', 2.6, 0, VZ, w, 0.3, h); m.b('siva_bordo', 0, -0.35, VZ, 2.6, 0.3, h + 1.2);
  for (let k = 0; k < 8; k++) { const z = VZ + 0.55 + k * 3.05; for (const x of [3.4, 6.35, 9.3, 12.25]) { const g = 1.95; m.b(pencereIsik(m), x, -0.03, z, x + g, 0.02, z + 1.75); m.b('beyaz_pvc', x - 0.05, -0.07, z - 0.05, x + g + 0.05, 0.02, z); m.b('beyaz_pvc', x + g / 2 - 0.03, -0.06, z, x + g / 2 + 0.03, 0, z + 1.75); } m.b(pencereIsik(m, 0.3), 0.8, -0.38, z + 0.2, 1.8, -0.33, z + 1.5); }
  for (const x of [2.95, 5.75, 8.7, 11.65, 14.55]) m.b('siva_beyaz', x, -0.16, VZ, x + 0.18, 0.02, h + 0.6);
  m.b('siva_gece', 2.6, 0, h, w, 0.25, h + 0.7); for (const [x, k] of [[5.4, 1], [11.3, 3], [8.4, 5]]) klima(m, x - 0.05, VZ + 0.6 + k * 3.05);
};
// Krem taş otel: kemerli pencereler, camlı üst kat
V.tas = (m) => {
  const w = 20, h = 25.4; vitrin(m, w, 'tatli', 'tas_krem'); govdeV(m, 'tas_krem', w, h);
  const kemer = (x, z, g, y) => [[x, z], [x + g, z], ...Array.from({ length: 9 }, (_, i) => { const a = (i * Math.PI) / 8; return [x + g / 2 + (Math.cos(a) * g) / 2, z + y + (Math.sin(a) * g) / 2]; })];
  const hs = []; for (let k = 0; k < 6; k++) for (let i = 0; i < 6; i++) hs.push([1.0 + i * 3.2, VZ + 0.75 + k * 3.2, 2.0, 1.15]);
  for (let k = 0; k < 6; k++) m.lev('tas_krem', dik(0, VZ + k * 3.2, w, k === 5 ? h : VZ + (k + 1) * 3.2), 0, 0.3, hs.slice(k * 6, k * 6 + 6).map((q) => kemer(...q)));
  for (const [x, z, g, y] of hs) { m.b(pencereIsik(m), x, 0.2, z, x + g, 0.24, z + y + g / 2); m.b('ahsap', x + g / 2 - 0.04, 0.14, z, x + g / 2 + 0.04, 0.2, z + y + g / 2); m.b('ahsap', x, 0.14, z + y - 0.04, x + g, 0.2, z + y + 0.04); m.b('beton', x - 0.12, -0.12, z - 0.1, x + g + 0.12, 0.1, z); }
  for (let k = 0; k <= 6; k += 2) m.b('beton', 0, -0.16, VZ + k * 3.2, w, 0.02, VZ + 0.22 + k * 3.2);
  m.b('beton', -0.1, -0.45, h, w + 0.1, 0.4, h + 0.35); m.b('ic_pen3', 0.8, 1.0, h + 0.35, w - 0.8, 1.05, h + 3.1); for (let x = 0.8; x <= w - 0.8; x += 1.84) m.b('koyu', x - 0.04, 0.93, h + 0.35, x + 0.04, 1, h + 3.1); m.b('koyu', 0.4, 0.4, h + 3.1, w - 0.4, 6, h + 3.35); m.tube('koyu', [[0.1, -0.3, h + 1.3], [w - 0.1, -0.3, h + 1.3]], 0.03);
};
// Yuvarlak camlı balkonlar
V.kavis = (m) => {
  const w = 15, h = 30; vitrin(m, w, 'magaza', 'siva_beyaz'); govdeV(m, 'siva_beyaz', w, h); m.b('siva_beyaz', 0, 0.02, VZ, w, 0.3, h + 0.6);
  const yay = (r, d) => Array.from({ length: 13 }, (_, i) => { const u = i / 12; return [0.5 + u * (w - 1), -Math.sin(u * Math.PI) * r - d]; });
  for (let k = 0; k < 8; k++) {
    const z = VZ + 0.1 + k * 3.0; const on = yay(1.25, 0.25);
    m.p('siva_beyaz', `extrude2d([${[[0.5, 0.02], ...on, [w - 0.5, 0.02]].map(pt).join(',')}],${f(z)},${f(z + 0.2)})`);
    m.p('cam_balkon', `extrude2d([${[...on.map(([x, y]) => [x, y + 0.04]), ...on.map(([x, y]) => [x, y + 0.09]).reverse()].map(pt).join(',')}],${f(z + 0.2)},${f(z + 1.05)})`);
    m.tube('metal', on.map(([x, y]) => [x, y + 0.06, z + 1.1]), 0.03);
    for (const x of [1.0, 4.35, 7.7, 11.05]) { m.b(pencereIsik(m, 0.5), x, -0.02, z + 0.25, x + 2.9, 0.03, z + 2.45); m.b('koyu', x + 1.42, -0.05, z + 0.25, x + 1.48, 0, z + 2.45); }
  }
  m.b('siva_gece', 0, -0.06, VZ, 0.5, 0.05, h + 0.6); m.b('siva_gece', w - 0.5, -0.06, VZ, w, 0.05, h + 0.6);
};
// Açık kahve - turuncu apartman; ilk kat dev reklam yeri
V.turuncu = (m) => {
  const w = 20, h = 27.4, pen = []; vitrin(m, w, 'market', 'siva_kahve'); govdeV(m, 'siva_kahve', w, h); m.b('siva_kahve', 0, 0, VZ, w, 0.3, h + 0.7);
  for (let k = 0; k < 7; k++) { const z = VZ + 0.6 + k * 3.05; m.b('siva_turuncu', 0, -0.06, z - 0.6, w, 0.02, z - 0.15); for (const x of [0.8, 3.7, 7.0, 10.9, 14.2, 17.1]) { if (k < 2 && x > 5 && x < 13) continue; m.b(pencereIsik(m), x, -0.03, z, x + 2.1, 0.02, z + 1.7); m.b('beyaz_pvc', x - 0.05, -0.07, z - 0.06, x + 2.15, 0.02, z); m.b('beyaz_pvc', x + 1.02, -0.06, z, x + 1.08, 0, z + 1.7); } }
  for (const x of [6.0, 13.4]) m.b('siva_turuncu', x, -0.2, VZ, x + 0.6, 0.02, h + 0.9);
  for (let k = 2; k < 7; k++) { const z = VZ + 0.15 + k * 3.05; m.b('beton', 6.6, -1.1, z, 13.4, 0, z + 0.14); m.tube('metal', [[6.65, -1.05, z + 1.0], [13.35, -1.05, z + 1.0]], 0.025); m.b('siva_kahve', 6.6, -1.1, z + 0.14, 13.4, -1.03, z + 0.6); }
  m.b('tabela_kasa', 6.75, -0.3, VZ + 0.3, 13.25, 0, VZ + 5.6); klima(m, 5.8, VZ + 1); klima(m, 16.35, VZ + 7.1); klima(m, 2.95, VZ + 13); cati(m, w, h);
};
V.lamba = (m) => { // Refüjdeki V kollu ince direk; kolların altı beyaz ışık şeridi
  m.p('beton', 'cyl(0.3,0.16,8) | move(0,0,0.08)'); m.p('lamba_gri', 'cone(0.11,0.06,7.4,10) | move(0,0,3.8)');
  for (const s of [-1, 1]) { m.p('lamba_gri', `box(3.1,0.16,0.09) | rot(0,${s * -24},0) | move(${s * 1.42},0,8.1)`); m.p('ic_beyazisik', `box(2.7,0.1,0.03) | rot(0,${s * -24},0) | move(${f(s * 1.5)},0,8.06)`); }
  for (let i = 0; i < 7; i++) m.p('ic_mavisik', `torus(0.125,0.022,segs=10,rings=4) | move(0,0,${f(1.6 + i * 0.42)})`);
};
/** Trafik ışığı kolunun yolu: kaldırımdan yolun üstüne kıvrılır (x eksi yöne) */
const KOL = [[0, 0, 1.5], [-0.05, 0, 3.4], [-0.35, 0, 4.9], [-1.1, 0, 5.75], [-2.2, 0, 6.0], [-5.6, 0, 6.05]];
V.isik = (m) => { // Kırmızı direk, çatal ayak
  for (const s of [-1, 1]) m.tube('kirmizi_boya', [[0, s * 0.42, 0], [0, s * 0.3, 0.6], [0, s * 0.04, 1.5]], 0.075); m.tube('kirmizi_boya', KOL, 0.085); m.b('beton', -0.3, -0.6, 0, 0.3, 0.6, 0.1);
  for (const [x, z] of [[-2.9, 5.15], [-5.3, 5.15], [0.02, 2.5]]) { m.b('koyu', x - 0.17, -0.2, z - 0.5, x + 0.17, 0.02, z + 0.5, ' | bevel(sharp,0.04,1)'); for (const k of [-0.32, 0, 0.32]) m.c('siyah_deri', x, -0.215, z + k, 0.12, 0.03, 'y', 14); if (z > 4) m.b('koyu', x - 0.03, -0.1, z + 0.5, x + 0.03, -0.04, 6.0); }
};
V.kol = (m) => { m.tube('ic_kol', KOL.map(([x, , z]) => [x, -0.09, z]), 0.05); }; // yanan şerit: rengini oyun verir
V.refuj = (m) => { // 10 m'lik refüj: beton kenar, kızıl toprak, çalılar. y boyunca
  for (const s of [-1, 1]) m.p('beton', `extrude2d([(-0.16,0),(0.16,0),(0.1,0.42),(-0.1,0.42)],-5,5) | rot(90,0,0) | move(${s * 1.42},0,0)`);
  m.b('toprak_kizil', -1.3, -5, 0.1, 1.3, 5, 0.26);
  for (let i = 0; i < 22; i++) { const r = 0.2 + m.rnd() * 0.2; m.s_(m.pick(['cali', 'cali2', 'cali']), -1.05 + m.rnd() * 2.1, -4.7 + m.rnd() * 9.4, 0.3 + r * 0.5, r, r, r * 0.95, 9); }
};
V.cit = (m) => { // Mavi alçak demir çit, 2.5 m, y boyunca
  for (const y of [-1.25, 0, 1.25]) m.b('demir_mavi', -0.03, y - 0.03, 0, 0.03, y + 0.03, 0.95); for (const z of [0.25, 0.9]) m.b('demir_mavi', -0.02, -1.25, z, 0.02, 1.25, z + 0.04); for (let y = -1.1; y < 1.2; y += 0.2) m.b('demir_mavi', -0.012, y - 0.012, 0.27, 0.012, y + 0.012, 0.9);
};
V.fidan = (m) => { for (const x of [-0.3, 0.3]) m.b('ahsap', x - 0.03, -0.03, 0, x + 0.03, 0.03, 1.7); m.tube('kabuk', [[0, 0, 0], [0.03, 0, 1.4], [0, 0.03, 2.4]], 0.035); m.tube('beyaz_kumas', [[-0.3, 0, 1.3], [0.3, 0, 1.3]], 0.015); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.15 + (i % 3) * 0.16; m.s_(i % 2 ? 'cali2' : 'cali', Math.cos(a) * r, Math.sin(a) * r, 2.1 + (i % 4) * 0.27, 0.27, 0.27, 0.25, 7); } };
V.durak = (m) => { // Otobüs durağı: ışıklı tavan, bank, afiş panosu (x boyunca, -y yola)
  for (const x of [-1.9, 1.9]) m.b('koyu', x - 0.05, 0.95, 0, x + 0.05, 1.05, 2.5); m.b('koyu', -2.1, -0.55, 2.5, 2.1, 1.15, 2.62); m.b('ic_beyazisik', -1.8, 0.1, 2.46, 1.8, 0.25, 2.5); m.b('cam', -1.85, 0.98, 0.35, 1.85, 1.0, 2.45);
  for (let i = 0; i < 4; i++) m.b('ahsap', -1.2, 0.42 + i * 0.1, 0.46, 1.2, 0.5 + i * 0.1, 0.5); for (const x of [-1, 1]) m.b('koyu', x - 0.04, 0.45, 0, x + 0.04, 0.8, 0.46); m.b('koyu', 2.0, -0.5, 0.2, 2.16, 0.95, 2.35);
};
// Araçlar: -y arkası (koşana bakar), +y önü
const kes2 = (m, mat, prof, x0, x1, bev = 0.05) => m.p(mat, `extrude2d([${prof.map(pt).join(',')}],${f(x0)},${f(x1)}) | rot(90,0,90)${bev ? ` | bevel(sharp,${bev},2)` : ''}`);
function teker(m, y, x = 0.8, r = 0.33) { for (const s of [-1, 1]) { m.c('siyah_deri', s * (x - 0.06), y, r, r + 0.05, 0.22, 'x', 18); m.c('lastik', s * x, y, r, r, 0.2, 'x', 18); m.c('galvaniz', s * (x + 0.09), y, r, r * 0.62, 0.04, 'x', 12); } }
function binek(m, boya, o = {}) {
  const { hb = false, taksi = false } = o;
  const arka = hb ? [[-1.98, 0.36], [2.05, 0.3], [2.14, 0.55], [2.02, 0.8], [1.05, 0.98], [-1.95, 1.02], [-2.05, 0.75]] : [[-2.12, 0.36], [2.05, 0.3], [2.16, 0.55], [2.04, 0.8], [1.05, 0.97], [-1.5, 1.0], [-2.1, 0.98], [-2.18, 0.7]];
  kes2(m, boya, arka, -0.87, 0.87, 0.07); m.b('koyu', -0.8, -1.9, 0.2, 0.8, 1.9, 0.4);
  const c = hb ? [[-1.9, 0.98], [1.1, 0.94], [0.3, 1.42], [-0.2, 1.47], [-1.55, 1.42]] : [[-1.62, 0.96], [1.1, 0.94], [0.3, 1.42], [-0.2, 1.46], [-0.95, 1.42]];
  kes2(m, 'cam_arac', c, -0.72, 0.72, 0.05);
  const u = c.slice(2); kes2(m, boya, [[u[0][0], 1.4], [u[1][0], 1.45], [u[2][0], 1.4], [u[2][0], 1.44], [u[1][0], 1.5], [u[0][0], 1.44]].reverse(), -0.7, 0.7, 0);
  for (const s of [-1, 1]) { for (const y of [0.25, hb ? -0.75 : -0.62]) m.p(boya, `box(0.03,0.09,0.47) | move(${s * 0.725},${y},1.2)`); m.b('koyu', s * 0.95 - 0.09, 0.62, 0.98, s * 0.95 + 0.09, 0.74, 1.1); m.b('koyu', s * 0.875 - 0.008, -0.5, 0.86, s * 0.875 + 0.008, -0.34, 0.89); }
  const ay = hb ? -2.03 : -2.17; for (const s of [-1, 1]) { m.b('ic_stop', s * 0.68 - 0.17, ay - 0.02, 0.72, s * 0.68 + 0.17, ay + 0.1, 0.88); m.b('ic_far', s * 0.66 - 0.17, 2.0, 0.62, s * 0.66 + 0.17, 2.16, 0.76); }
  m.b('ic_stop', -0.3, ay + (hb ? 0.33 : 0.02), hb ? 1.36 : 0.93, 0.3, ay + (hb ? 0.4 : 0.09), hb ? 1.39 : 0.95); m.b('beyaz_mat', -0.26, ay - 0.035, 0.52, 0.26, ay + 0.05, 0.63); m.b('koyu', -0.8, ay - 0.02, 0.3, 0.8, ay + 0.1, 0.44); m.b('koyu', -0.6, 2.1, 0.36, 0.6, 2.17, 0.54);
  teker(m, -1.3); teker(m, 1.32); if (taksi) { m.b('ic_taksi', -0.3, -0.25, 1.49, 0.3, -0.05, 1.66); for (const s of [-1, 1]) for (let i = 0; i < 16; i++) m.b(i % 2 ? 'koyu' : 'beyaz_mat', s * 0.872 - 0.006, -1.0 + i * 0.12, 0.68, s * 0.872 + 0.006, -0.88 + i * 0.12, 0.76); }
}
V.oto0 = (m) => binek(m, 'oto_beyaz');
V.oto1 = (m) => binek(m, 'oto_gri', { hb: true });
V.oto2 = (m) => binek(m, 'oto_lacivert', { hb: true });
V.taksi = (m) => binek(m, 'oto_sari', { taksi: true });
/** Jant: parlak kapak ve kollarının arasındaki delikler */
function jant(m, y, x, r, kol = 5) { for (const s of [-1, 1]) { m.c('siyah_deri', s * (x - 0.05), y, r, r + 0.075, 0.2, 'x', 22); m.c('lastik', s * (x - 0.02), y, r, r, 0.22, 'x', 22); m.c('krom', s * (x + 0.075), y, r, r * 0.64, 0.05, 'x', 18); for (let i = 0; i < kol; i++) { const a = (i / kol) * Math.PI * 2 + 0.3; m.c('koyu', s * (x + 0.099), y + Math.cos(a) * r * 0.4, r + Math.sin(a) * r * 0.4, r * 0.13, 0.008, 'x', 8); } m.c('galvaniz', s * (x + 0.1), y, r, r * 0.15, 0.03, 'x', 10); } }
V.dolmus = (m) => { // Beyaz Batman dolmuşu (referans/dolmus_*.jpg), 6,6 m: yuksek kubbeli tavan, katlanir kapi, cift yuvarlak far. Tepe levhasi ve yazilar oyunda takilir
  const W = 0.97, on = (y0, y1) => (z) => y0 + ((y1 - y0) * (z - 1.3)) / 0.98; const cam = on(2.72, 2.14);
  kes2(m, 'oto_beyaz', [[-3.26, 0.42], [3.12, 0.36], [3.3, 0.5], [3.28, 0.8], [3.2, 1.08], [2.74, 1.3], [2.13, 2.3], [-3.2, 2.3], [-3.3, 2.0]], -W, W, 0.09);
  // Fiberglas tavan basligi: kesiti kemer, onu one dogru egik
  const kes = (y, w, c) => '(' + f(-y) + ',[' + [[-w, 2.2], [w, 2.2], [w, 2.36], [w * 0.97, c - 0.17], [w * 0.86, c - 0.05], [w * 0.55, c], [-w * 0.55, c], [-w * 0.86, c - 0.05], [-w * 0.97, c - 0.17], [-w, 2.36]].map(pt).join(',') + '])';
  m.p('oto_beyaz', 'loft([' + [kes(2.42, 0.86, 2.4), kes(2.28, 0.93, 2.52), kes(1.95, 0.965, 2.66), kes(1.4, 0.975, 2.72), kes(-2.9, 0.975, 2.72), kes(-3.18, 0.96, 2.66), kes(-3.29, 0.92, 2.52)].join(',') + ']) | rot(90,0,0)');
  m.b('sac_golge', -0.984, -3.24, 2.225, 0.984, 2.2, 2.25); // basligin ek cizgisi
  m.b('oto_beyaz', -0.32, -1.6, 2.7, 0.32, -0.95, 2.78, ' | bevel(sharp,0.03,1)'); m.b('klima', -0.42, -2.75, 2.7, 0.42, -2.0, 2.8, ' | bevel(sharp,0.04,1)');
  for (const s of [-1, 1]) m.tube('galvaniz', [[s * 0.78, -2.6, 2.68], [s * 0.78, -2.5, 2.77], [s * 0.78, 1.1, 2.77], [s * 0.78, 1.2, 2.68]], 0.014);
  // On cam: siyah cerceve, buyuk cam, silecekler
  const egik = (mat, w, h, d, z) => m.p(mat, 'box(' + f(w) + ',0.03,' + f(h) + ') | rot(30.4,0,0) | move(0,' + f(cam(z) + d) + ',' + f(z) + ')');
  egik('koyu', 1.8, 1.1, 0.0, 1.8); egik('cam_arac', 1.66, 0.95, 0.012, 1.8);
  for (const x of [-0.62, 0.12]) m.tube('siyah_deri', [[x, cam(1.36) + 0.06, 1.36], [x + 0.52, cam(1.46) + 0.05, 1.46]], 0.012);
  // Kaput katlari, izgara, farlar
  for (const s of [-1, 1]) { m.tube('sac_golge', [[s * 0.72, 2.86, 1.26], [s * 0.56, 3.24, 1.05], [s * 0.5, 3.3, 0.72]], 0.008);
    m.c('koyu', s * 0.63, 3.27, 0.93, 0.135, 0.06, 'y', 18); m.c('ic_far', s * 0.63, 3.3, 0.93, 0.105, 0.04, 'y', 16); m.c('koyu', s * 0.835, 3.22, 0.95, 0.105, 0.07, 'y', 16); m.c('ic_far', s * 0.835, 3.255, 0.95, 0.075, 0.04, 'y', 14);
    m.p('koyu', 'box(0.36,0.025,0.03) | rot(0,' + s * -11 + ',0) | move(' + s * 0.71 + ',3.262,1.068)'); m.c('koyu', s * 0.7, 3.31, 0.55, 0.075, 0.05, 'y', 14); m.c('ic_far', s * 0.7, 3.33, 0.55, 0.05, 0.03, 'y', 12); }
  m.b('koyu', -0.44, 3.24, 0.74, 0.44, 3.305, 1.05); for (let i = 0; i < 4; i++) m.b('galvaniz', -0.44, 3.29, 0.755 + i * 0.075, 0.44, 3.33, 0.785 + i * 0.075);
  m.b('oto_beyaz', -0.95, 3.12, 0.36, 0.95, 3.35, 0.7, ' | bevel(sharp,0.06,2)'); m.b('koyu', -0.4, 3.335, 0.4, 0.4, 3.36, 0.47); m.b('beyaz_mat', -0.27, 3.345, 0.53, 0.27, 3.365, 0.65);
  // Yan camlar: boydan boya siyah bant; aksamlari ici aydinlik
  for (const s of [-1, 1]) { const X = (a, b) => (s > 0 ? [a, b] : [-b, -a]); const yan = (mat, y0, z0, y1, z1, d = 0) => { const [a, b] = X(W - 0.01, W + 0.012 + d); m.b(mat, a, y0, z0, b, y1, z1); };
    yan('cam_arac', -3.12, 1.3, 1.92, 2.17); m.p('cam_arac', 'extrude2d([(1.9,1.3),(2.5,1.3),(2.1,2.17),(1.9,2.17)],' + (s > 0 ? W - 0.01 : -W - 0.012) + ',' + (s > 0 ? W + 0.012 : -W + 0.01) + ') | rot(90,0,90)');
    for (const [a, b] of s > 0 ? [[-3.05, -2.2], [-2.12, -1.3], [-1.22, -0.35], [-0.27, 0.42]] : [[-3.05, -2.2], [-2.12, -1.3], [-1.22, -0.35], [-0.27, 0.6], [0.68, 1.5]]) yan('ic_otobus', a, 1.37, b, 2.1, 0.006);
    for (const y of [-2.16, -0.31]) yan('koyu', y - 0.012, 1.36, y + 0.012, 2.11, 0.012);
    m.tube('sac_golge', [[s * (W + 0.004), 1.86, 0.5], [s * (W + 0.004), 1.86, 1.3]], 0.006); yan('koyu', 1.94, 1.12, 2.08, 1.16, 0.02); yan('sac_golge', -3.2, 0.62, 3.0, 0.635, 0.002);
    // Buyuk siyah aynalar
    m.tube('koyu', [[s * 0.95, 2.42, 1.62], [s * 1.08, 2.62, 1.66]], 0.022); m.b('koyu', s * 1.13 - 0.085, 2.56, 1.38, s * 1.13 + 0.085, 2.68, 1.78, ' | bevel(sharp,0.035,2)'); m.b('ayna', s * 1.13 - 0.06, 2.548, 1.43, s * 1.13 + 0.06, 2.562, 1.73);
    // Arka stoplar
    m.b('koyu', s * 0.84 - 0.085, -3.335, 0.82, s * 0.84 + 0.085, -3.25, 1.36); m.b('ic_stop', s * 0.84 - 0.065, -3.35, 1.1, s * 0.84 + 0.065, -3.27, 1.33); m.b('beyaz_mat', s * 0.84 - 0.065, -3.35, 0.97, s * 0.84 + 0.065, -3.27, 1.08); m.b('oto_sari', s * 0.84 - 0.065, -3.35, 0.85, s * 0.84 + 0.065, -3.27, 0.95); }
  // Sagda katlanir kapi
  m.b('koyu', W - 0.01, 0.55, 0.34, W + 0.02, 1.7, 2.24); for (const y of [0.6, 1.15]) { m.b('ic_otobus', W, y + 0.04, 0.62, W + 0.03, y + 0.46, 2.14); m.b('aluminyum', W, y, 0.4, W + 0.034, y + 0.025, 2.18); } m.tube('oto_sari', [[W + 0.045, 1.09, 0.9], [W + 0.045, 1.09, 1.6]], 0.012); m.b('galvaniz', 0.9, 0.6, 0.24, W + 0.05, 1.65, 0.29);
  // Arka yuz: iki kanatli kapi, camlar, plaka
  m.b('koyu', -0.76, -3.325, 1.4, 0.76, -3.24, 2.14); for (const s of [-1, 1]) m.b('ic_otobus', s * 0.385 - 0.33, -3.335, 1.46, s * 0.385 + 0.33, -3.25, 2.08);
  m.b('sac_golge', -0.008, -3.325, 0.66, 0.008, -3.24, 1.4); m.b('koyu', 0.07, -3.35, 1.16, 0.13, -3.27, 1.3); m.b('beyaz_mat', -0.62, -3.34, 0.9, -0.1, -3.28, 1.03); m.b('oto_beyaz', -0.95, -3.4, 0.4, 0.95, -3.2, 0.66, ' | bevel(sharp,0.05,2)'); m.b('koyu', -0.6, -3.41, 0.44, 0.6, -3.3, 0.5); m.b('ic_stop', -0.3, -3.3, 2.2, 0.3, -3.2, 2.23);
  jant(m, -1.92, 0.885, 0.36); jant(m, 2.28, 0.885, 0.36);
};
V.otobus = (m) => { // Koruklu belediye otobusu (referans/belediye_otobusu.jpg), 17,4 m: alti sari, ustu siyah. Yazilar oyunda takilir
  const W = 1.02;
  const govde = (y0, y1) => { m.b('oto_belsari', -W, y0, 0.34, W, y1, 1.24, ' | bevel(sharp,0.05,2)'); m.b('cam_siyah', -W + 0.005, y0 + 0.01, 1.2, W - 0.005, y1 - 0.01, 2.98, ' | bevel(sharp,0.1,1)'); m.b('koyu', -0.96, y0 + 0.04, 0.24, 0.96, y1 - 0.04, 0.4); };
  govde(-8.66, -2.5); govde(-1.15, 8.62);
  for (let i = 0; i < 12; i++) { const y = -2.52 + i * 0.116, q = i % 2 ? 0.07 : 0; m.b(i % 2 ? 'siyah_deri' : 'koruk', -W + 0.02 + q, y, 0.42 + q, W - 0.02 - q, y + 0.12, 2.92 - q); }
  for (const [a, b] of [[-7.6, -5.4], [2.2, 5.4]]) m.b('koyu', -0.72, a, 2.96, 0.72, b, 3.035);
  for (const s of [-1, 1]) { const yan = (mat, y0, z0, y1, z1, d = 0) => { const [a, b] = s > 0 ? [W - 0.02, W + d] : [-W - d, -W + 0.02]; m.b(mat, a, y0, z0, b, y1, z1); };
    // Pencereler: siyah bantta ince dikmeler; aksamlari ici aydinlik
    const kapi = s > 0 ? [[-6.0, -4.75], [1.75, 3.0], [6.95, 8.1]] : []; for (const [a, b, n] of s > 0 ? [[-8.42, -6.06, 2], [-4.69, -2.62, 2], [-1.02, 1.69, 2], [3.06, 6.89, 3]] : [[-8.42, -2.62, 5], [-1.02, 8.2, 8]]) for (let i = 0; i < n; i++) { const g = (b - a) / n; yan('ic_otobus', a + i * g + 0.04, 1.42, a + (i + 1) * g - 0.04, 2.48, 0.004); }
    for (const [a, b] of [[-8.6, -2.55], [-1.1, 8.5]]) { yan('sac_golge', a, 0.7, b, 0.712, 0.004); }
    for (const [a, b] of kapi) { const o = (a + b) / 2; yan('koyu', a, 0.36, b, 2.62, 0.012); for (const [c, e] of [[a + 0.05, o - 0.02], [o + 0.02, b - 0.05]]) { yan('ic_otobus', c, 0.62, e, 2.5, 0.02); } yan('aluminyum', o - 0.015, 0.42, o + 0.015, 2.55, 0.028); for (const q of [-0.09, 0.09]) m.tube('oto_sari', [[W + 0.04, o + q, 0.95], [W + 0.04, o + q, 1.75]], 0.014); }
    // Sari ayna kollari one uzanir
    m.tube('koyu', [[s * 0.98, 8.5, 2.72], [s * 1.12, 8.86, 2.76], [s * 1.14, 8.9, 2.6]], 0.026); m.b('oto_belsari', s * 1.14 - 0.1, 8.82, 2.1, s * 1.14 + 0.1, 8.96, 2.62, ' | bevel(sharp,0.04,2)'); m.b('ayna', s * 1.14 - 0.075, 8.808, 2.15, s * 1.14 + 0.075, 8.822, 2.57);
    // Kose far grubu, arka stoplar
    m.b('koyu', s * 0.83 - 0.17, 8.58, 0.62, s * 0.83 + 0.17, 8.68, 0.98, ' | bevel(sharp,0.03,1)'); for (const [z, h] of [[0.84, 0.09], [0.7, 0.07]]) m.b('ic_far', s * 0.83 - 0.13, 8.62, z, s * 0.83 + 0.13, 8.695, z + h); m.c('ic_far', s * 0.8, 8.67, 0.48, 0.06, 0.04, 'y', 12);
    m.b('koyu', s * 0.9 - 0.1, -8.72, 0.78, s * 0.9 + 0.1, -8.6, 1.62); m.b('ic_stop', s * 0.9 - 0.075, -8.74, 1.2, s * 0.9 + 0.075, -8.64, 1.58); m.b('oto_sari', s * 0.9 - 0.075, -8.74, 1.0, s * 0.9 + 0.075, -8.64, 1.16); m.b('beyaz_mat', s * 0.9 - 0.075, -8.74, 0.82, s * 0.9 + 0.075, -8.64, 0.96); }
  // On yuz: boydan cam, ustunde isikli yazi yeri, altta siyah yazi bandi ve sari tampon
  m.p('cam_arac', 'box(1.9,0.05,1.32) | bevel(vertical,0.02,1) | rot(3,0,0) | move(0,8.64,1.83)'); m.b('siyah_deri', -0.9, 8.55, 2.5, 0.9, 8.66, 2.86); m.b('klima', -0.92, 8.55, 1.1, 0.92, 8.665, 1.2); m.b('koyu', -0.64, 8.58, 0.72, 0.64, 8.68, 1.1); m.b('oto_belsari', -0.99, 8.5, 0.32, 0.99, 8.72, 0.66, ' | bevel(sharp,0.06,2)'); m.b('koyu', -0.5, 8.68, 0.36, 0.5, 8.735, 0.46); m.b('beyaz_mat', -0.27, 8.7, 0.5, 0.27, 8.735, 0.61);
  for (const x of [-0.7, 0.1]) m.tube('siyah_deri', [[x, 8.7, 1.24], [x + 0.6, 8.69, 1.38]], 0.014);
  // Arka yuz: cam, isikli hat, reklam yeri, motor izgarasi
  m.b('ic_otobus', -0.8, -8.69, 2.12, 0.8, -8.6, 2.5); m.b('siyah_deri', -0.6, -8.7, 2.58, 0.6, -8.6, 2.84); m.b('koyu', -0.76, -8.7, 0.56, 0.76, -8.6, 1.02); for (let i = 0; i < 5; i++) m.b('sac_golge', -0.7, -8.715, 0.6 + i * 0.085, 0.7, -8.65, 0.63 + i * 0.085); m.b('oto_belsari', -0.99, -8.76, 0.32, 0.99, -8.55, 0.54, ' | bevel(sharp,0.05,2)'); m.b('beyaz_mat', -0.27, -8.775, 0.38, 0.27, -8.7, 0.49); m.b('ic_stop', -0.35, -8.7, 2.9, 0.35, -8.6, 2.93);
  for (const y of [-5.35 - 1.6, 0.3, 6.1]) jant(m, y, 0.93, 0.47, 8);
};
V.midyeci = (m) => { // Eski sarı arabanın üstüne kurulmuş midye tezgâhı
  kes2(m, 'oto_sari2', [[-1.95, 0.4], [1.95, 0.36], [2.0, 0.62], [1.95, 0.86], [0.85, 0.95], [-1.95, 0.95], [-2.0, 0.7]], -0.82, 0.82, 0.04); kes2(m, 'cam_arac', [[-0.4, 0.94], [0.95, 0.93], [0.4, 1.36], [-0.35, 1.38]], -0.7, 0.7, 0.04); m.b('oto_sari2', -0.7, -0.38, 1.36, 0.7, 0.42, 1.42); teker(m, -1.25, 0.78, 0.3); teker(m, 1.25, 0.78, 0.3);
  for (const s of [-1, 1]) { m.c('ic_stop', s * 0.6, -2.0, 0.72, 0.09, 0.04, 'y', 12); m.tube('metal', [[s * 0.78, -1.9, 0.95], [s * 0.78, -1.9, 2.1]], 0.02); }
  m.b('ahsap', -0.88, -2.05, 0.95, 0.88, -0.45, 1.02); m.b('ic_celik', -0.8, -1.98, 1.02, 0.8, -0.95, 1.08);
  for (let i = 0; i < 11; i++) for (let j = 0; j < 6; j++) m.s_(m.rnd() < 0.8 ? 'midye' : 'midye2', -0.7 + i * 0.14 + (j % 2) * 0.05, -1.88 + j * 0.16, 1.1 + (j % 2) * 0.03, 0.075, 0.045, 0.035, 6);
  for (let i = 0; i < 6; i++) m.s_('limon', -0.62 + i * 0.25, -0.78, 1.12, 0.07, 0.055, 0.055, 7); m.b('beyaz_mat', 0.45, -0.7, 1.02, 0.7, -0.5, 1.3);
  m.tube('metal', [[-0.78, -1.9, 2.1], [0.78, -1.9, 2.1]], 0.02); for (let i = 0; i < 7; i++) m.s_('ic_ampul', -0.72 + i * 0.24, -1.9, 2.03, 0.045, 0.045, 0.06, 7);
  m.tube('galvaniz', [[0, -0.6, 1.0], [0, -0.6, 2.7]], 0.025); for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4, b = a + Math.PI / 4, P = (t, r, z) => pt([Math.cos(t) * r, Math.sin(t) * r - 0.9, z]); m.p(i % 2 ? 'beyaz_kumas' : 'tente_mavi', `sheet([[${P(a, 1.05, 2.3)},${P(b, 1.05, 2.3)}],[${P(a, 0.55, 2.58)},${P(b, 0.55, 2.58)}],[${P(a, 0.04, 2.7)},${P(b, 0.04, 2.7)}]],t=0.015)`); }
};
V.kalp = (m) => { // Atatürk Parkı: ışıklı kalp önünde BATMAN harfleri
  m.p('tas_kaplama', 'box(6.6,1.7,0.55) | bevel(vertical,0.08,1) | move(0,0.2,0.27)'); m.b('beton', -3.4, -0.75, 0.55, 3.4, 1.15, 0.64);
  const K = Array.from({ length: 31 }, (_, i) => { const t = 0.45 + (i * (Math.PI * 2 - 0.9)) / 30; return [0.178 * 16 * Math.sin(t) ** 3, 0.75, 4.1 + 0.178 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))]; }).filter((_, i) => i < 13 || i === 15 || i > 17); K.unshift([0, 0.75, 4.99]); K.push([0, 0.75, 4.99]);
  m.tube('kirmizi', K.map(([x, y, z]) => [x, y + 0.08, z]), 0.13); m.tube('ic_kalp', K, 0.085); for (const s of [-1, 1]) m.b('koyu', s * 1.1 - 0.05, 0.85, 0.6, s * 1.1 + 0.05, 0.95, 2.4);
  const H = { // birim harfler 1×1.3
    B: [[[0, 0], [0.62, 0], [0.86, 0.12], [0.94, 0.36], [0.86, 0.58], [0.7, 0.67], [0.84, 0.78], [0.9, 0.97], [0.82, 1.2], [0.6, 1.3], [0, 1.3]], [[0.26, 0.22], [0.56, 0.22], [0.67, 0.36], [0.56, 0.54], [0.26, 0.54]], [[0.26, 0.76], [0.54, 0.76], [0.63, 0.92], [0.54, 1.08], [0.26, 1.08]]],
    A: [[[0, 0], [0.27, 0], [0.35, 0.28], [0.65, 0.28], [0.73, 0], [1, 0], [0.64, 1.3], [0.36, 1.3]], [[0.41, 0.5], [0.59, 0.5], [0.5, 0.92]]],
    T: [[[0.37, 0], [0.63, 0], [0.63, 1.06], [0.98, 1.06], [0.98, 1.3], [0.02, 1.3], [0.02, 1.06], [0.37, 1.06]]],
    M: [[[0, 0], [0.24, 0], [0.24, 0.82], [0.43, 0.3], [0.57, 0.3], [0.76, 0.82], [0.76, 0], [1, 0], [1, 1.3], [0.74, 1.3], [0.5, 0.66], [0.26, 1.3], [0, 1.3]]],
    N: [[[0, 0], [0.25, 0], [0.25, 0.85], [0.72, 0], [1, 0], [1, 1.3], [0.75, 1.3], [0.75, 0.45], [0.28, 1.3], [0, 1.3]]],
  };
  const harf = (h, x, z) => { const [d, ...del] = H[h].map((q) => q.map(([a, b]) => [x + a, z + b])); m.lev('kirmizi', d, -0.1, 0.25, del); m.lev('ic_harf', d, -0.16, -0.1, del); };
  harf('B', -0.5, 3.56); harf('A', -1.08, 2.1); harf('T', 0.08, 2.1); harf('M', -1.66, 0.64); harf('A', -0.5, 0.64); harf('N', 0.66, 0.64);
};

// ---- AVM'ler ve Batman'ın simgeleri. AVM 50 m'dir, yoldan 7,5 m geride durur, önü meydandır. x=0 ucu koşana uzak uçtur.
const seritli = (m, x0, x1, z0, z1, ara, oran = 0.8) => { // içi ışıklı cam şerit
  m.b('koyu', x0 - 0.15, -0.12, z0 - 0.15, x1 + 0.15, 0.1, z0); m.b('koyu', x0 - 0.15, -0.12, z1, x1 + 0.15, 0.1, z1 + 0.15);
  m.b('ic_kafe', x0, 0, z0, x1, 0.04, z1); for (let x = x0; x < x1 + 0.1; x += ara) m.b('koyu', x - 0.04, -0.1, z0, x + 0.04, 0, z1);
  // Camın ardında oturanlar, masalar ve sarkan lambalar
  for (let x = x0 + 0.7; x < x1 - 1; x += 1.3 + m.rnd()) { const u = m.rnd(), h = u < 0.55 ? 0.75 : 1.2; m.b(m.pick(['kumas2', 'kumas5', 'kumas1', 'kumas8']), x, -0.03, z0, x + 0.42, 0.02, z0 + h); m.s_('manken', x + 0.21, 0, z0 + h + 0.13, 0.12, 0.03, 0.14, 8); if (u < 0.55) m.b('ahsap', x + 0.5, -0.03, z0 + 0.5, x + 1.1, 0.02, z0 + 0.56); m.b('koyu', x + 0.78, -0.02, z1 - 0.7, x + 0.8, 0.01, z1); m.s_('ic_beyazisik', x + 0.79, 0, z1 - 0.78, 0.13, 0.03, 0.1, 8); }
};
/** İşi x'te kaydırarak çizer: AVM'nin altında yan yana ayrı mağazalar */
const kaydir = (m, dx, is) => { const n = m.s.length; is(); for (let i = n; i < m.s.length; i++) m.s[i] += ` | move(${f(dx)},0,0)`; };
V.avmpark = (m) => { // Beyaz gövde turkuazdan mora yıkanır; uzak uçta kavisli kule
  const w = 50, h = 15.6; vitrin(m, 25, 'magaza', 'kompozit'); kaydir(m, 25, () => vitrin(m, 25, 'lokanta', 'kompozit'));
  m.b('kompozit', 0, 0.3, VZ, w, 9, h); m.b('ic_yika', 0, 0, VZ, w, 0.3, h - 0.5); m.b('kompozit', -0.05, -0.35, h - 0.5, w + 0.05, 0.4, h + 0.3); m.b('ic_turkuaz', 0.1, -0.4, h - 0.62, w - 0.1, -0.3, h - 0.5);
  for (let x = 2.5; x < w; x += 2.5) m.b('siva_gri', x - 0.02, -0.015, VZ, x + 0.02, 0.01, h - 0.6);
  for (const z of [8.1, 13.6]) m.b('siva_gri', 0, -0.015, z - 0.02, w, 0.01, z + 0.02);
  seritli(m, 19, 47.5, 9.6, 12.4, 1.9); m.b('ic_turkuaz', 18.8, -0.16, 12.56, 47.7, -0.08, 12.68); m.b('ic_morisik', 18.8, -0.16, 9.3, 47.7, -0.08, 9.4);
  m.b('koyu', 3.4, -0.3, 6.5, 15.6, 0, 13.6); // mağaza adları panosu
  // Giriş: beyaz portal
  m.b('siva_beyaz', 21.2, -1.5, 0, 21.9, 0.3, 6.6); m.b('siva_beyaz', 28.1, -1.5, 0, 28.8, 0.3, 6.6); m.b('siva_beyaz', 21.2, -1.5, 6.0, 28.8, 0.3, 6.7); m.b('ic_beyazisik', 21.95, -1.4, 5.92, 28.05, -0.4, 6.0); for (const x of [21.9, 28.02]) m.b('ic_morisik', x, -1.52, 0.1, x + 0.08, -1.46, 5.95);
  const yay = (r, d, x0, x1) => Array.from({ length: 13 }, (_, i) => { const u = i / 12; return [x0 + u * (x1 - x0), -Math.sin(u * Math.PI) * r - d]; });
  const kat = (mat, z0, z1, r, x0 = 2, x1 = 17) => m.p(mat, `extrude2d([${[[x0, 6], ...yay(r, 0, x0, x1), [x1, 6]].map(pt).join(',')}],${f(z0)},${f(z1)})`);
  kat('siva_gece', h, 27, 0.9);
  for (const z of [17.2, 20.4, 23.6]) { const o = yay(0.97, 0, 2, 17); for (let i = 1; i < 11; i++) { const [a, b] = [o[i], o[i + 1]]; m.p(pencereIsik(m, 0.7), `extrude2d([${[a, b, [b[0], b[1] - 0.05], [a[0], a[1] - 0.05]].reverse().map(pt).join(',')}],${f(z)},${f(z + 1.7)})`); } }
  kat('kompozit', 27, 27.5, 1.15, 1.7, 17.3); m.tube('ic_turkuaz', yay(1.0, 0.12, 2, 17).map(([x, y]) => [x, y, 26.8]), 0.07); m.tube('ic_turkuaz', yay(1.0, 0.12, 2, 17).map(([x, y]) => [x, y, 16.0]), 0.07);
  for (const x of [2.1, 16.9]) m.b('ic_turkuaz', x - 0.1, -0.14, 15.9, x + 0.1, 0, 27);
  for (let x = 21; x < 40; x += 3) { m.b('koyu', x - 0.05, 0.3, h, x + 0.05, 0.4, h + 3.2); m.b('koyu', x - 0.05, 0.3, h, x + 0.05, 1.6, h + 0.1); } for (const z of [16.4, 18.4]) m.b('koyu', 20.5, 0.28, z, 39.5, 0.34, z + 0.08); // çatı yazısının iskeleti
};
V.avmkuyu = (m) => { // Gri gövde; uzak uçta boy boy yeşil ışık çubukları, saçakta buz ışıkları
  const w = 50, h = 14.6; vitrin(m, 25, 'mobilya', 'siva_gri'); kaydir(m, 25, () => vitrin(m, 25, 'market', 'siva_gri'));
  m.b('siva_gri', 0, 0.3, VZ, w, 9, h); m.b('kompozit', 0, -0.5, VZ, w, 0.3, 8.7); m.b('koyu', 0, -0.9, VZ - 0.12, w, 0.3, VZ); m.b('ic_beyazisik', 0.2, -0.75, VZ - 0.17, w - 0.2, -0.65, VZ - 0.12);
  for (let x = 0.3; x < w; x += 0.42) m.b('ic_serit', x, -0.9, VZ - 0.2 - 0.12 - m.rnd() * 0.5, x + 0.03, -0.87, VZ - 0.1);
  m.b('siva_gri', 0, -0.1, 8.7, 21.5, 0.3, h + 0.5); let x = 0.4;
  while (x < 21) { let z = 8.95 + m.rnd() * 1.2; while (z < h - 0.4) { const l = Math.min(h + 0.2 - z, 1.1 + m.rnd() * 2.6); m.b(m.rnd() < 0.8 ? 'ic_yesilisik' : 'ic_beyazisik', x, -0.2, z, x + 0.13, -0.08, z + l); z += l + 0.35 + m.rnd() * 0.5; } x += 0.62; }
  m.b('kompozit', 21.5, -0.35, 11.9, w, 0.3, 12.6); seritli(m, 22, 43.4, 9.1, 11.7, 2.14, 0.95); m.b('ic_yesilisik', 21.5, -0.4, 12.6, w, -0.32, 12.7);
  m.b('siva_gri', 21.5, 1.5, 12.6, 43.5, 9, h); for (let q = 22.5; q < 43; q += 1.8) m.b(pencereIsik(m, 0.6), q, 1.42, 12.9, q + 1.5, 1.52, 14.2); m.b('koyu', 21.5, 0.5, h, 43.5, 9, h + 0.25);
  m.b('koyu', 43.6, -0.6, 8.7, 49.8, 0.3, h + 3.4); // köşe panosu
  for (const q of [22, 28]) m.b('kompozit', q - 0.3, -2.3, 0, q + 0.3, -1.8, 4.6); m.b('kompozit', 21.2, -2.4, 4.6, 28.8, 0.2, 5.2); m.b('ic_yesilisik', 21.2, -2.46, 4.85, 28.8, -2.4, 4.95); m.b('ic_beyazisik', 21.8, -2.1, 4.54, 28.2, -1.9, 4.6);
};
V.totem = (m) => { m.b('mermer', -1.25, -0.5, 0, 1.25, 0.5, 0.35); m.b('koyu', -1.1, -0.18, 0.35, 1.1, 0.18, 6.9, ' | bevel(vertical,0.06,1)'); for (const x of [-1.13, 1.1]) m.b('ic_serit', x, -0.12, 0.4, x + 0.03, 0.12, 6.85); };
// Petrol pompası: x boyunca, at başı -x ucunda. Kiriş, krank, kol ve çubuk ayrı parçadır, oyunda döner. Mil (0.3, 5), krank (2.9, 2)
V.pompa = (m) => {
  m.b('beton', -3.6, -1.25, 0, 3.9, 1.25, 0.45); m.b('kirmizi_boya', -1.7, -0.75, 0.45, 3.8, 0.75, 0.75);
  for (const s of [-1, 1]) {
    for (const [a, b] of [[-1.25, 0.05], [1.75, 0.5]]) { m.tube('oto_beyaz', [[a, s * 0.72, 0.75], [b, s * 0.2, 4.75]], 0.1); m.tube('ic_beyazisik', [[a, s * 0.72 - 0.11, 0.8], [b, s * 0.2 - 0.11, 4.7]], 0.045); }
    for (const t of [0.3, 0.6]) m.tube('oto_beyaz', [[-1.25 + 1.3 * t, s * (0.72 - 0.52 * t), 0.75 + 4 * t], [1.75 - 1.25 * t, s * (0.72 - 0.52 * t), 0.75 + 4 * t]], 0.05);
  }
  m.b('koyu', -0.55, -0.75, 4.25, 1.15, 0.75, 4.32); for (const s of [-0.74, 0.74]) { for (const z of [4.65, 5.0]) m.tube('koyu', [[-0.54, s, z], [1.14, s, z]], 0.02); for (const x of [-0.54, 0.3, 1.14]) m.tube('koyu', [[x, s, 4.3], [x, s, 5.0]], 0.02); }
  m.c('koyu', 0.3, 0, 4.85, 0.13, 0.9, 'y', 14); m.b('kirmizi_boya', 0.05, -0.28, 4.6, 0.55, 0.28, 4.8);
  m.b('kirmizi_boya', 2.35, -0.36, 0.75, 3.45, 0.36, 2.35, ' | bevel(sharp,0.05,1)'); m.c('koyu', 2.9, 0, 2, 0.12, 1.5, 'y', 14); m.b('demir_mavi', 3.0, -0.3, 0.75, 3.7, 0.3, 1.2); m.c('kirmizi_boya', 3.45, -0.5, 1.5, 0.45, 0.1, 'y', 18);
  for (const s of [-1, 1]) m.tube('ic_kirmiziisik', [[-1.7, s * 0.77, 0.76], [3.8, s * 0.77, 0.76]], 0.045);
  m.c('kirmizi_boya', -2.78, 0, 0.95, 0.13, 1.0); m.c('koyu', -2.78, 0, 1.45, 0.1, 0.3); m.tube('kirmizi_boya', [[-3.2, 0, 0.95], [-2.35, 0, 0.95]], 0.07); m.c('siyah_deri', -3.2, 0, 0.95, 0.17, 0.05, 'x', 12); m.c('siyah_deri', -2.35, 0, 0.95, 0.17, 0.05, 'x', 12);
  for (let i = 0; i < 9; i++) m.tube('koyu', [[-1.05 + i * 0.13, -0.86 + i * 0.0, 0.9 + i * 0.42], [-1.05 + i * 0.13, -0.56, 0.9 + i * 0.42]], 0.015);
};
V.pkiris = (m) => {
  m.b('oto_beyaz', -2.6, -0.14, -0.05, 2.75, 0.14, 0.4); m.b('kirmizi_boya', 2.45, -0.5, -0.1, 2.75, 0.5, 0.1);
  const yay = (r, a0, a1) => Array.from({ length: 11 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / 10; return [-r * Math.cos(a), r * Math.sin(a)]; });
  const dis = yay(3.05, -0.3, 0.42); m.lev('kirmizi_boya', [...dis, [-2.35, 0.75], [-2.3, -0.12]], -0.2, 0.2);
  for (const y of [-0.21, 0.21]) { m.tube('ic_kirmiziisik', [...dis, [-2.35, 0.75], [-2.3, -0.12]].map(([x, z]) => [x, y, z]), 0.05); for (const z of [-0.04, 0.39]) m.tube('ic_beyazisik', [[-2.3, y * 0.72, z], [2.7, y * 0.72, z]], 0.035); }
};
V.pkrank = (m) => { for (const s of [-1, 1]) { m.lev('kirmizi_boya', [[-0.14, 0.6], [0.14, 0.6], [0.2, -0.2], [0.62, -0.5], [0.5, -1.05], [-0.5, -1.05], [-0.62, -0.5], [-0.2, -0.2]], s * 0.56 - 0.07, s * 0.56 + 0.07); m.c('koyu', 0, s * 0.56, 0.45, 0.07, 0.24, 'y', 10); } };
V.pkol = (m) => { for (const s of [-1, 1]) { m.tube('kirmizi_boya', [[0, s * 0.46, 0], [0, s * 0.46, -3]], 0.06); } m.tube('kirmizi_boya', [[0, -0.46, 0], [0, 0.46, 0]], 0.06); };
V.pcubuk = (m) => { for (const s of [-0.07, 0.07]) m.tube('metal', [[0, s, 0], [0, s, -1.9]], 0.026); m.b('koyu', -0.08, -0.14, -2.0, 0.08, 0.14, -1.88); m.tube('metal', [[0, 0, -1.9], [0, 0, -4.2]], 0.05); };
// ------------------------------------------------------------------ Külliye (akşam): Batman'daki külliyenin benzeri; ışığı pisir.py GECE'de projektörlerle işlenir
// Merkez x=0,y=0; -y yola, -x koşana bakar. Ölçüler gerçeğin 0,8'i kadardır.
const kemerli = (x, g, z0, z1, n = 8, sivri = 1.12) => [[x - g, z0], [x + g, z0], [x + g, z1], ...Array.from({ length: n - 1 }, (_, i) => { const a = ((i + 1) * Math.PI) / n; return [x + Math.cos(a) * g, z1 + Math.sin(a) * g * sivri]; }), [x - g, z1]];
/** fn içinde kurulan parçaları merkez çevresinde döndürür */
const dondur = (m, aci, fn) => { const p = m.p; m.p = (mat, e) => p.call(m, mat, `${e} | rot(0,0,${f(aci)})`); fn(); m.p = p; };
const kare = (h) => `[(${f(-h)},${f(-h)}),(${f(h)},${f(-h)}),(${f(h)},${f(h)}),(${f(-h)},${f(h)})]`;
const alem = (m, x, y, z, b) => { for (const [d, r] of [[0.12, 0.2], [0.42, 0.13], [0.64, 0.09]]) m.s_('altin', x, y, z + b * d, b * r, b * r, b * r, 8); m.c('altin', x, y, z + b * 0.4, b * 0.03, b * 0.8, 'z', 6); m.p('altin', `torus(${f(b * 0.13)},${f(b * 0.035)},segs=12,rings=5) | rot(90,0,0) | move(${f(x)},${f(y)},${f(z + b * 0.9)})`); };
/** Yola ya da koşana bakan cephe: beş göz, ayaklar arasında ışık çizgileri */
function kulCephe(m, y, alt, mihrap) {
  const G = 7.2;
  for (let i = 0; i < 5; i++) {
    const x = -14.4 + i * G, orta = mihrap && i === 2;
    const ust = [-1.35, 0, 1.35].map((d) => kemerli(x + d, 0.45, 7.9, 10.6, 6));
    if (orta) { // mihrap çıkıntısı: iç içe çerçeveli yüksek niş
      m.lev('tas_kul', dik(x - 3.1, 0, x + 3.1, 12.9), y, y + 0.5, [dik(x - 2.2, 0.8, x + 2.2, 12)]);
      for (let k = 0; k < 3; k++) { const [g, z] = [2.2 - k * 0.55, 12 - k * 0.7]; m.lev(k % 2 ? 'tas_kul' : 'ahsap_koyu', dik(x - g, 0.8, x + g, z), y + 0.2 + k * 0.2, y + 0.45 + k * 0.2, [dik(x - g + 0.42, 0.8, x + g - 0.42, z - 0.45)]); if (k < 2) for (const s of [-1, 1]) m.b('ic_bal', x + s * (g - 0.46) - 0.04, y + 0.16 + k * 0.2, 0.9, x + s * (g - 0.46) + 0.04, y + 0.21 + k * 0.2, z - 0.5); }
      m.b('ahsap_koyu', x - 0.8, y + 0.8, 0.8, x + 0.8, y + 0.9, 10.2);
    } else {
      m.lev('tas_kul', dik(x - 3.1, alt ? 0 : 6.4, x + 3.1, 12.9), y, y + 0.5, [...ust, ...(alt ? [kemerli(x, 1.5, 0.9, 3.9, 10)] : [])]);
      m.lev('tas_kul2', dik(x - 2.35, alt ? 0.55 : 7.0, x + 2.35, 12.1), y - 0.08, y, [dik(x - 2.1, alt ? 0.55 : 7.0, x + 2.1, 11.85)]);
      if (alt) { m.lev('tas_kul2', kemerli(x, 1.72, 0.9, 3.9, 10), y - 0.06, y + 0.02, [kemerli(x, 1.5, 0.9, 3.9, 10)]); m.b('ahsap_koyu', x - 0.7, y + 0.28, 0.9, x + 0.7, y + 0.34, 3.6); for (const d of [-0.75, 0, 0.75]) m.b('demir_siyah', x + d - 0.035, y + 0.24, 0.9, x + d + 0.035, y + 0.3, 5.5); m.b('demir_siyah', x - 1.5, y + 0.24, 3.65, x + 1.5, y + 0.3, 3.75); }
      for (const d of [-1.35, 0, 1.35]) { m.b('demir_siyah', x + d - 0.02, y + 0.26, 7.9, x + d + 0.02, y + 0.3, 11.1); for (let z = 8.4; z < 11; z += 0.5) m.b('demir_siyah', x + d - 0.45, y + 0.26, z, x + d + 0.45, y + 0.3, z + 0.035); }
    }
    if (!orta) m.b('cam_gece', x - 3, y + 0.45, alt ? 0.6 : 7, x + 3, y + 0.5, 12);
    for (const s of [-1, 1]) m.b('ic_bal', x + s * 2.72 - 0.06, y - 0.07, alt ? 0.5 : 7, x + s * 2.72 + 0.06, y - 0.01, 12.25);
    m.b('ic_bal', x - 2.72, y - 0.07, 12.17, x + 2.72, y - 0.01, 12.29);
  }
  for (let i = 0; i < 6; i++) { const x = Math.max(-17.6, Math.min(17.6, -18 + i * G)); m.b('tas_kul', x - 0.55, y - 0.3, alt ? 0 : 6.4, x + 0.55, y + 0.4, 12.9); for (const d of [-0.22, 0.22]) m.tube('koyu', [[x + d, y - 0.3, 10.7], [x + d, y - 2.3, 13]], 0.07); }
}
V.kulliye = (m) => {
  const H = 18;
  m.b('tas_kul', -H + 0.45, -H + 0.45, 0, H - 0.1, H - 0.1, 12.9); m.b('kaldirim_kul', -H - 2.6, -H - 6.4, -0.5, H + 2.6, H + 2, 0.02);
  kulCephe(m, -H, false, false); dondur(m, -90, () => kulCephe(m, -H, true, true)); // -90: -y yüzü -x'e döner
  // Geniş saçak: ahşap alt yüz, metal çatı
  m.p('ahsap_sac', `loft([(12.9,${kare(18.2)}),(13.15,${kare(20.9)}),(13.2,${kare(20.9)})])`); m.p('kompozit_ak', `loft([(13.2,${kare(21.05)}),(13.5,${kare(21.05)})])`); m.p('cati_kul', `loft([(13.5,${kare(20.9)}),(14.9,${kare(12.6)})])`);
  // Kubbeyi taşıyan küp; dört yüzünde kafesli yarım daire pencere
  m.b('tas_kul', -12.6, -12.6, 14.4, 12.6, 12.6, 19); m.b('tas_kul2', -12.9, -12.9, 19, 12.9, 12.9, 19.35);
  for (const a of [0, -90]) dondur(m, a, () => {
    const R = 7.2, Rz = 4.0, z0 = 14.85, y = -12.6;
    const yay = (r, rz, n = 20) => Array.from({ length: n + 1 }, (_, i) => { const t = (i * Math.PI) / n; return [Math.cos(t) * r, z0 + Math.sin(t) * rz]; });
    m.lev('ic_loca', yay(R, Rz), y - 0.04, y); m.lev('tas_kul2', [...yay(R + 0.35, Rz + 0.3), ...yay(R, Rz).reverse()], y - 0.3, y);
    for (const e of [1, -1]) for (let c = -12; c <= 12; c += 1.05) { const P = []; for (let k = 0; k <= 60; k++) { const x = -R + (k * 2 * R) / 60, z = z0 + (x - c) * e * 0.85; if (z >= z0 && (x / R) ** 2 + ((z - z0) / Rz) ** 2 <= 1) P.push([x, z]); } if (P.length > 2) m.tube('tas_kul2', [[P[0][0], y - 0.12, P[0][1]], [P.at(-1)[0], y - 0.12, P.at(-1)[1]]], 0.07); }
  });
  // Kasnak ve pencereleri, dilimli kubbe
  m.c('tas_kul', 0, 0, 20.2, 11.0, 1.9, 'z', 64); m.p('tas_kul2', 'cyl(11.5,0.3,64) | move(0,0,19.5)'); m.p('tas_kul2', 'cyl(11.65,0.35,64) | move(0,0,21.25)');
  for (let i = 0; i < 36; i++) m.p('cam_gece', `box(0.16,1.15,1.2) | move(11.0,0,20.35) | rot(0,0,${i * 10 + 5})`);
  const dil = 32, hal = (r) => `[${Array.from({ length: dil * 3 }, (_, i) => { const k = r * (i % 3 ? 1 : 0.945); const a = (i * 2 * Math.PI) / (dil * 3); return pt([Math.cos(a) * k, Math.sin(a) * k]); }).join(',')}]`;
  m.p('kubbe_ak', `loft([${Array.from({ length: 11 }, (_, i) => { const a = (i / 10) * 1.5; return `(${f(21.4 + Math.sin(a) * 10.2)},${hal(Math.cos(a) * 11.2 + 0.05)})`; }).join(',')}])`); m.p('kubbe_ak', 'cone(0.95,0.25,0.5,16) | move(0,0,31.75)'); alem(m, 0, 0, 31.9, 2.4);
  // Zemin kat, yola doğru çıkar: kemerli gözler, kendi saçağı
  const y1 = -21.4;
  for (const s of [-1, 1]) for (const k of [0, 1]) { const x = s * (14.4 - k * 7.2); m.lev('tas_kul', dik(x - 3.6, 0, x + 3.6, 5.6), y1, y1 + 0.5, [-1.65, 1.65].map((d) => kemerli(x + d, 1.05, 0.7, 3.4, 8))); m.b('ic_loca', x - 3.2, y1 + 0.42, 0.6, x + 3.2, y1 + 0.46, 4.9); for (const d of [-1.65, 1.65]) { m.lev('tas_kul2', kemerli(x + d, 1.22, 0.7, 3.4, 8), y1 - 0.06, y1 + 0.02, [kemerli(x + d, 1.05, 0.7, 3.4, 8)]); m.b('demir_siyah', x + d - 0.03, y1 + 0.25, 0.7, x + d + 0.03, y1 + 0.3, 4.5); for (const z of [1.6, 2.5, 3.4]) m.b('demir_siyah', x + d - 1.05, y1 + 0.25, z, x + d + 1.05, y1 + 0.3, z + 0.05); } for (const d of [-3.45, 0, 3.45]) { m.b('tas_kul', x + d - 0.22, y1 - 0.14, 0, x + d + 0.22, y1, 5.6); m.b('ic_bal', x + d - 0.04, y1 - 0.18, 0.4, x + d + 0.04, y1 - 0.14, 5.3); } }
  for (const s of [-1, 1]) m.b('tas_kul', s * 17.75 - 0.25, y1 + 0.4, 0, s * 17.75 + 0.25, -H, 5.6);
  m.kes('ahsap_sac', [[y1 - 1.9, 5.72], [-H, 5.62], [-H, 5.75], [y1 - 1.9, 5.8]], -19.4, 19.4); m.kes('cati_kul', [[y1 - 2, 5.8], [-H, 5.8], [-H, 7.0], [y1 - 2, 6.05]], -19.5, 19.5);
  // Taç kapı: yüksek çerçeve, iç içe kemer, süsleme kuşağı, üstünde kırma saçak
  m.lev('tas_kul2', dik(-4, 0, 4, 9.2), -23.4, -21.3, [kemerli(0, 2.5, 0, 4.6, 12)]); m.lev('tas_kul', kemerli(0, 2.5, 0, 4.6, 12), -22.6, -22.2, [kemerli(0, 1.9, 0, 4.2, 12)]); m.b('ahsap_kapi', -2, -22.1, 0, 2, -22, 6.4);
  for (const x of [-0.95, 0.95]) for (const z of [0.4, 2.3]) m.b('altin', x - 0.6, -22.13, z, x + 0.6, -22.1, z + 0.08); m.b('altin', -0.04, -22.14, 0, 0.04, -22.1, 4.4);
  m.b('cini_kul', -3.3, -23.46, 7.75, 3.3, -23.4, 8.75); for (let i = 0; i < 16; i++) m.p('altin', `torus(0.17,0.03,segs=8,rings=4) | rot(90,0,0) | move(${f(-3 + i * 0.4)},-23.48,8.25)`);
  for (const s of [-1, 1]) { m.b('ic_bal', s * 3.72 - 0.06, -23.48, 0.3, s * 3.72 + 0.06, -23.4, 8.9); m.b('tas_kul', s * 3.05 - 0.28, -23.55, 0, s * 3.05 + 0.28, -23.4, 7.4); m.tube('koyu', [[s * 3.7, -23.4, 7.8], [s * 4.6, -24.9, 9.5]], 0.07); }
  m.b('ic_bal', -3.78, -23.48, 8.9, 3.78, -23.4, 9.02); m.b('ahsap_sac', -5.2, -25.4, 9.45, 5.2, -18.2, 9.55); m.lev('cati_kul', [[-5.4, 9.55], [5.4, 9.55], [5.4, 9.75], [0, 11.1], [-5.4, 9.75]], -25.6, -18.2);
  // Merdiven: yoldan taç kapıya
  for (let i = 0; i < 20; i++) m.b(i % 2 ? 'tas_kul' : 'tas_kul2', -4.6, -24.4 - (i + 1) * 0.5, -3.2, 4.6, -24.4 - i * 0.5, -i * 0.15); for (const s of [-1, 1]) { m.kes('tas_kul2', [[-34.6, -3.2], [-24.4, -3.2], [-24.4, 0.45], [-34.6, -2.55]], s * 4.95 - 0.35, s * 4.95 + 0.35); m.kes('ic_bal', [[-34.4, -2.62], [-24.5, 0.3], [-24.5, 0.38], [-34.4, -2.54]], s * 4.57 - 0.03, s * 4.57 + 0.03); }
};
V.minare = (m) => { // Çatıdan yükselen iki şerefeli minare; ayak z=0 çatıdadır
  const S = 'rot(0,0,22.5)', sek = (mat, r0, r1, z0, z1) => m.p(mat, `cone(${f(r0)},${f(r1)},${f(z1 - z0)},8) | ${S} | move(0,0,${f((z0 + z1) / 2)})`);
  sek('tas_kul', 1.9, 1.9, 0, 2.2); sek('tas_kul2', 2.05, 2.05, 2.2, 2.5); sek('tas_kul', 1.75, 1.5, 2.5, 3.2);
  const bol = (r, z0, z1, k) => { sek('tas_kul', r, r, z0, z1); const b = (z1 - z0 - 0.4) / k, g = r * 0.27; for (let i = 0; i < 8; i++) for (let j = 0; j < k; j++) { const z = z0 + 0.35 + j * b; dondur(m, i * 45, () => m.lev('tas_kul2', dik(-r * 0.38, z, r * 0.38, z + b - 0.15), -r * 0.924 - 0.1, -r * 0.92, [kemerli(0, g, z + 0.18, z + b - 0.45 - g, 6)])); } };
  bol(1.5, 3.2, 14.2, 3); const serefe = (z, r) => { sek('tas_kul2', r, r + 0.35, z, z + 0.3); sek('tas_kul', r + 0.25, r + 0.85, z + 0.3, z + 1.0); sek('tas_kul2', r + 0.95, r + 0.95, z + 1.0, z + 1.15); for (let i = 0; i < 8; i++) dondur(m, i * 45, () => m.lev('tas_kul2', dik(-(r + 0.95) * 0.385, z + 1.15, (r + 0.95) * 0.385, z + 1.95), -(r + 0.95) * 0.924, -(r + 0.95) * 0.924 + 0.09, [-1, 0, 1].map((d) => dik(d * r * 0.26 - r * 0.09, z + 1.28, d * r * 0.26 + r * 0.09, z + 1.8)))); };
  serefe(14.2, 1.5); bol(1.28, 15.3, 23.4, 2); serefe(23.4, 1.28);
  // Üst bölüm: kemerli fener, koyu külah
  sek('tas_kul', 0.75, 0.75, 24.5, 29.4); for (let i = 0; i < 8; i++) dondur(m, i * 45, () => m.lev('tas_kul2', dik(-0.43, 24.5, 0.43, 29.4), -1.04, -0.9, [kemerli(0, 0.24, 25.4, 28.4, 6)])); sek('tas_kul2', 1.3, 1.3, 29.4, 29.75);
  m.p('kursun', 'revolve([(0,0),(1.1,0),(1.08,0.4),(0.9,0.9),(0.55,1.35),(0.15,1.65),(0,1.7)],16) | move(0,0,29.75)'); alem(m, 0, 0, 31.3, 1.9);
};
V.kultur = (m) => { // Külliyenin konferans salonu ve kütüphanesi: geniş saçak, beyaz ayaklar, arkasında ışıklı cam
  const [X0, X1, X2] = [-16, 3, 16];
  m.b('tas_kul', X0, -4, 0, X1, 12, 9); m.b('tas_kul', X1, -1, 0, X2, 12, 6.8); m.b('kaldirim_kul', X0 - 1, -9, -0.5, X2 + 1, 12, 0.02);
  m.b('ic_pen1', X0 + 0.6, -4.06, 0.3, X1 - 0.6, -4, 8.2); for (let x = X0 + 0.6; x < X1; x += 1.12) m.b('demir_siyah', x - 0.04, -4.14, 0.2, x + 0.04, -4.05, 8.3); for (const z of [0.3, 2.9, 5.6, 8.2]) m.b('demir_siyah', X0 + 0.5, -4.14, z - 0.05, X1 - 0.5, -4.05, z + 0.05);
  for (let i = 0; i < 5; i++) { const x = X0 + 0.5 + i * 4.5; m.b('tas_kul2', x - 0.55, -6.6, 0, x + 0.55, -5.4, 9); m.b('ic_bal', x - 0.6, -6.05, 0.3, x - 0.55, -5.95, 8.8); }
  m.b('ahsap_sac', X0 - 2, -8.2, 9, X1 + 1.4, 12, 9.12); m.b('kompozit_ak', X0 - 2.1, -8.3, 9.12, X1 + 1.5, 12, 9.55);
  for (let i = 0; i < 5; i++) { const x = X1 + 1.7 + i * 2.5; m.lev(i % 2 ? 'ic_pen1' : 'ic_pen3', kemerli(x, 0.75, 0.6, 2.4, 8), -1.05, -1); m.b(i % 3 ? 'ic_pen1' : 'cam_gece', x - 0.7, -1.05, 4.3, x + 0.7, -1, 6); m.b('demir_siyah', x - 0.03, -1.1, 0.6, x + 0.03, -1.04, 6); m.b('tas_kul2', x + 1.1, -1.25, 0, x + 1.4, -1, 6.8); }
  m.b('ahsap_sac', X1, -3, 6.8, X2 + 1.4, 12, 6.92); m.b('kompozit_ak', X1, -3.1, 6.92, X2 + 1.5, 12, 7.25);
  // Koşana bakan yan duvar
  dondur(m, -90, () => { for (let i = 0; i < 4; i++) { const x = -9.6 + i * 3.9; m.b('ic_pen1', x - 1.1, X0 - 0.05, 1, x + 1.1, X0, 7.8); for (const d of [-0.37, 0.37]) m.b('demir_siyah', x + d - 0.03, X0 - 0.1, 1, x + d + 0.03, X0 - 0.04, 7.8); m.b('demir_siyah', x - 1.1, X0 - 0.1, 4.3, x + 1.1, X0 - 0.04, 4.42); } });
};

// ------------------------------------------------------------------ Atatürk Bulvarı (gündüz)
// Binalar B gibi yalnız üst katlardır (z = 4.3'ten yukarı); altlarına D dükkânları gelir.
const A = {};
/** Balkon: döşeme, korkuluk (dolu ya da demir), bazen camla kapatılmış, bazen çamaşırlı */
function balkon(m, x0, x1, z, der, o = {}) {
  const { mat = 'siva_beyaz', tur = 'dolu' } = o;
  m.b('beton', x0 - 0.05, -der, z, x1 + 0.05, 0, z + 0.16);
  const on = (a, b, k, zz0, zz1) => { m.b(k, a, -der, zz0, b, -der + 0.07, zz1); for (const s of [a, b - 0.07]) m.b(k, s, -der + 0.07, zz0, s + 0.07, 0, zz1); };
  if (tur === 'demir') { on(x0, x1, 'demir_siyah', z + 0.98, z + 1.04); for (let x = x0 + 0.05; x < x1; x += 0.17) m.b('demir_siyah', x, -der + 0.02, z + 0.16, x + 0.022, -der + 0.042, z + 1); }
  else if (tur === 'camli') { on(x0, x1, 'cam_korkuluk', z + 0.2, z + 1.02); on(x0, x1, 'aluminyum', z + 1.02, z + 1.07); }
  else on(x0, x1, mat, z + 0.16, z + 0.95);
  const u = m.rnd();
  if (tur !== 'camli' && u < 0.2) { // sonradan camla kapatılmış
    m.b('cam_balkon', x0 + 0.04, -der + 0.02, z + 0.95, x1 - 0.04, -der + 0.05, z + 2.7); for (let i = 0; i <= 4; i++) { const x = x0 + ((x1 - x0 - 0.06) * i) / 4; m.b('beyaz_pvc', x, -der, z + 0.95, x + 0.06, -der + 0.06, z + 2.7); } m.b('beyaz_pvc', x0, -der, z + 1.9, x1, -der + 0.055, z + 1.96);
  } else if (u < 0.42) for (let x = x0 + 0.3; x < x1 - 0.5; x += 0.52) m.b(`kumas${1 + Math.floor(m.rnd() * 8)}`, x, -der - 0.09, z + 0.42 + m.rnd() * 0.2, x + 0.42, -der - 0.07, z + 1.12); // çamaşır
  else if (u < 0.62) canak(m, x0 + 0.5, -der - 0.12, z + 1.25);
}
function canak(m, x, y, z) { m.p('klima', `cone(0.36,0.06,0.12,14) | rot(65,0,20) | move(${f(x)},${f(y)},${f(z)})`); m.tube('metal', [[x, y, z], [x + 0.05, y - 0.3, z + 0.12]], 0.012); m.tube('metal', [[x, y + 0.05, z], [x, y + 0.12, z - 0.4]], 0.02); }

A.krem = (m) => { // Krem apartman, 6 kat: iki sıra geniş balkon
  const w = 20, h = 23.4, pen = [], K = 3.05;
  for (let k = 0; k < 6; k++) { const z = 4.75 + k * K; for (const x of [0.8, 9.0, 17.2]) pen.push([x, z + 0.95, x + 2, z + 2.35, 2]); for (const x of [4.0, 12.6]) pen.push([x, z + 0.16, x + 3.6, z + 2.35, 4]); }
  duvar(m, 'siva_krem', w, h, pen, { denizlik: false });
  for (let k = 0; k < 6; k++) for (const x of [3.6, 12.2]) balkon(m, x, x + 4.4, 4.65 + k * K, 1.25, { mat: k % 2 ? 'siva_krem' : 'siva_kahve' });
  for (const x of [0, 8.35, 11.45, 19.65]) m.b('siva_kahve', x, -0.1, 4.3, x + 0.35, 0.02, h);
  for (const [x, k] of [[1, 1], [9.3, 2], [17.5, 0], [9.3, 5], [1.2, 4]]) klima(m, x, 5.55 + k * K);
  cati(m, w, h);
};
A.pembe = (m) => { // Pembe apartman, 6 kat: köşeleri yuvarlak balkonlar
  const w = 15, h = 23.2, pen = [], K = 3.05;
  for (let k = 0; k < 6; k++) { const z = 4.75 + k * K; for (const x of [0.7, 12.1]) pen.push([x, z + 0.9, x + 2.2, z + 2.35, 2]); for (const x of [4.0, 8.9]) pen.push([x, z + 0.16, x + 2.1, z + 2.35, 3]); }
  duvar(m, 'siva_pembe', w, h, pen, { ust: true });
  for (let k = 0; k < 6; k++) for (const c of [5.05, 9.95]) {
    const z = 4.65 + k * K, y = (r) => Array.from({ length: 13 }, (_, i) => { const a = (i * Math.PI) / 12, p = (v) => Math.sign(v) * Math.sqrt(Math.abs(v)); return [c + p(Math.cos(a)) * r, -p(Math.sin(a)) * r * 0.66]; });
    m.p('beton', `extrude2d([${y(2.05).reverse().map(pt).join(',')}],${f(z)},${f(z + 0.16)})`);
    m.p('siva_beyaz', `extrude2d([${[...y(2.05), ...y(1.95).reverse()].reverse().map(pt).join(',')}],${f(z + 0.16)},${f(z + 0.92)})`);
    if ((k + c) % 3 < 1) for (let i = 0; i < 4; i++) m.b(`kumas${1 + Math.floor(m.rnd() * 8)}`, c - 1 + i * 0.52, -1.46, z + 0.5, c - 0.58 + i * 0.52, -1.44, z + 1.1);
  }
  for (let k = 0; k <= 6; k++) m.b('siva_beyaz', 0, -0.07, 4.42 + k * K, w, 0.02, 4.66 + k * K);
  for (const [x, k] of [[2.2, 1], [12.4, 3], [1.2, 4]]) klima(m, x, 5.5 + k * K); canak(m, 13.2, -0.15, 12.2);
  cati(m, w, h);
};
A.gri = (m) => { // Yeni apartman: gri gövde, ahşap görünümlü dikey bant, cam korkuluk
  const w = 15, h = 29.2, pen = [], K = 3.05;
  for (let k = 0; k < 8; k++) { const z = 4.75 + k * K; pen.push([0.9, z + 0.7, 3.5, z + 2.4, 2]); pen.push([5.0, z + 0.16, 8.4, z + 2.4, 3]); pen.push([11.0, z + 0.16, 14.2, z + 2.4, 3]); }
  duvar(m, 'siva_bej', w, h, pen, { cerceve: 'koyu', denizlik: false });
  m.b('ahsap_kap', 8.8, -0.35, 4.3, 10.5, 0.02, h + 0.9); for (let k = 0; k < 8; k++) m.b('cam_ust', 9.25, -0.37, 5.9 + k * K, 10.05, -0.34, 7.0 + k * K);
  m.b('siva_antrasit', 3.95, -0.22, 4.3, 4.55, 0.02, h + 0.4); m.b('siva_antrasit', 0, -0.12, h - 0.2, w, 0.02, h + 0.75);
  for (let k = 0; k < 8; k++) { balkon(m, 4.6, 8.7, 4.65 + k * K, 1.35, { tur: 'camli' }); balkon(m, 10.6, 14.6, 4.65 + k * K, 1.1, { tur: 'camli' }); }
  for (const k of [1, 4, 6]) klima(m, 2.2, 5.35 + k * K);
  cati(m, w, h);
};
A.ofis = (m) => { // Yeşil-mavi camlı iş hanı
  const w = 20, h = 23.6, K = 3.2;
  m.b('siva_gri', 0, 0.05, 4.3, w, 8, h); m.b('cam_ofis', 0.6, -0.02, 4.9, w - 0.6, 0.06, h - 0.7);
  for (let k = 0; k < 6; k++) for (let i = 0; i < 12; i++) if (m.rnd() < 0.45) { const x = 0.6 + i * 1.5667; m.b(m.pick(['cam_ofis2', 'cam_ofis3', 'cam_perde2']), x, -0.03, 4.95 + k * K, x + 1.5667, 0, 4.95 + k * K + (m.rnd() < 0.5 ? 2.3 : 1.2)); }
  for (let i = 0; i <= 12; i++) m.b('aluminyum', 0.56 + i * 1.5667, -0.09, 4.9, 0.64 + i * 1.5667, 0.02, h - 0.7);
  for (let k = 0; k <= 6; k++) { m.b('siva_gri', 0.5, -0.07, 4.62 + k * K * 0.985, w - 0.5, 0.02, 4.98 + k * K * 0.985); if (k < 6) m.b('aluminyum', 0.6, -0.06, 7.2 + k * K, w - 0.6, 0.02, 7.26 + k * K); }
  for (const x of [0, w - 0.6]) m.b('kompozit', x, -0.35, 4.3, x + 0.6, 0.1, h + 0.5); m.b('kompozit', 0, -0.4, h - 0.7, w, 0.1, h + 0.5); m.b('kompozit', 0, -0.4, 4.3, w, 0.1, 4.62);
  for (const x of [4, 9, 14]) m.b('klima', x, 3, h + 0.1, x + 2.2, 4.6, h + 1.5);
};
A.eski = (m) => { // Eski üç katlı ev: sarı sıva, demir balkon, saç saçak
  const w = 10, h = 14.0, pen = [];
  for (let k = 0; k < 3; k++) { const z = 4.7 + k * 3; pen.push([0.8, z + 0.9, 2.5, z + 2.3, 2]); pen.push([7.5, z + 0.9, 9.2, z + 2.3, 2]); pen.push([4.1, z + 0.16, 5.9, z + 2.3, 2]); }
  duvar(m, 'siva_sari', w, h, pen, { cerceve: 'ahsap' });
  for (let k = 0; k < 3; k++) balkon(m, 3.3, 6.7, 4.55 + k * 3, 1.05, { tur: 'demir' });
  m.kes('sac', [[-0.9, h + 0.6], [3, h + 1.7], [3, h + 1.75], [-0.9, h + 0.66]], -0.15, w + 0.15); klima(m, 2.7, 5.7); klima(m, 6.6, 11.8);
};
A.cami = (m) => { // Bulvarın gerisinde görünen cami: ana kubbe, son cemaat yeri, tek minare. Merkez x=0, ön cephe y=0
  m.b('tas_krem', -9, 3.5, 0, 9, 21, 8.2); m.b('mermer', -9.2, 3.3, 8.2, 9.2, 21.2, 8.6); m.p('tas_krem', 'cyl(7.2,1.9,16) | move(0,12.2,9.5)');
  const kubbe = (x, y, z, r, s = 18) => { m.p('kursun', `revolve([${Array.from({ length: 8 }, (_, i) => { const a = (i * Math.PI) / 14; return pt([Math.cos(a) * r, Math.sin(a) * r * 0.86]); }).join(',')}],${s}) | move(${f(x)},${f(y)},${f(z)})`); m.p('altin', `cone(${f(r * 0.035 + 0.03)},0.01,${f(0.5 + r * 0.14)},6) | move(${f(x)},${f(y)},${f(z + r * 0.86 + 0.25 + r * 0.07)})`); };
  kubbe(0, 12.2, 10.46, 7.3, 28); for (const x of [-7, 7]) for (const y of [5.6, 18.8]) { m.c('tas_krem', x, y, 8.9, 1.9, 0.9, 'z', 12); kubbe(x, y, 9.36, 1.95); }
  for (let i = 0; i < 16; i++) { const a = (i * Math.PI) / 8 + 0.2; m.p('cam_ust', `box(0.8,0.1,1.1) | rot(0,0,${f((a * 180) / Math.PI + 90)}) | move(${f(Math.cos(a) * 7.12)},${f(12.2 + Math.sin(a) * 7.12)},9.55)`); }
  // Son cemaat yeri: beş kemer, beş küçük kubbe
  const kem = Array.from({ length: 5 }, (_, i) => { const x = -8 + i * 3.6; return [[x, 0.3], [x + 2.4, 0.3], [x + 2.4, 3], ...Array.from({ length: 9 }, (_, q) => { const a = (q * Math.PI) / 8; return [x + 1.2 + Math.cos(a) * 1.2, 3 + Math.sin(a) * 1.5]; }).slice(1, -1), [x, 3]]; });
  m.lev('tas_krem', dik(-9, 0, 9.0, 5.4), 0, 0.5, kem); m.b('tas_krem', -9, 0.5, 5.0, 9, 3.6, 5.4); m.b('koyu', -8.6, 3.35, 0.3, 8.6, 3.45, 4.9); m.b('mermer', -9.3, -0.5, 0, 9.3, 3.6, 0.3);
  for (let i = 0; i < 5; i++) kubbe(-6.8 + i * 3.6 - 0.2, 1.9, 5.4, 1.5, 14);
  for (const x of [-7.6, -3.8, 3.8, 7.6]) m.b('cam_ust', x - 0.6, 3.42, 6.0, x + 0.6, 3.5, 7.7);
  // Yan duvar pencereleri: altta uzun, üstte küçük
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const y = 5 + i * 3.4; m.b('cam_ust', s * 9.02 - 0.04, y, 1.4, s * 9.02 + 0.04, y + 1.3, 3.9); m.b('mermer', s * 9.02 - 0.08, y - 0.15, 1.2, s * 9.02 + 0.08, y + 1.45, 1.4); m.b('mermer', s * 9.02 - 0.08, y - 0.15, 3.9, s * 9.02 + 0.08, y + 1.45, 4.15); m.b('cam_ust', s * 9.02 - 0.04, y + 0.2, 5.6, s * 9.02 + 0.04, y + 1.1, 7.2); }
  // Minare
  const M_ = [11.2, 5]; const c = (mat, r0, r1, z0, z1, s = 14) => m.p(mat, `cone(${r0},${r1},${f(z1 - z0)},${s}) | move(${M_[0]},${M_[1]},${f((z0 + z1) / 2)})`);
  m.b('tas_krem', 9.7, 3.5, 0, 12.7, 6.5, 7.5); c('tas_krem', 1.7, 1.05, 7.5, 9.2, 8); c('tas_krem', 1.02, 0.95, 9.2, 23); c('mermer', 0.95, 1.75, 23, 24, 16); c('mermer', 1.75, 1.75, 24, 24.9, 16); c('tas_krem', 0.8, 0.76, 24.9, 28.6); c('kursun', 0.98, 0.04, 28.6, 33.4); c('altin', 0.09, 0.02, 33.4, 34.6, 6);
};
A.refuj = (m) => { // 10 m'lik refüj: beyaz ve toprak sarısı boyalı bordür, çimen, tarh toprağı (çiçekleri ve ağaçları oyun çizer), arkada alçak siyah demir korkuluk
  for (const s of [-1, 1]) for (let i = 0; i < 10; i++) m.p(i % 2 ? 'boya_beyaz' : 'boya_okra', `extrude2d([(-0.15,0),(0.15,0),(0.12,0.36),(-0.12,0.36)],${-5 + i},${-4.02 + i}) | rot(90,0,0) | move(${s * 1.42},0,0)`);
  m.b('cim', -1.3, -5, 0.08, 1.3, 5, 0.24); m.b('toprak', 0.45, -4.6, 0.2, 1.12, 4.6, 0.27);
  for (const z of [0.34, 0.86]) m.b('demir_siyah', -1.17, -5, z, -1.13, 5, z + 0.04); for (let y = -4.9; y < 5; y += 0.28) m.b('demir_siyah', -1.16, y - 0.012, 0.24, -1.136, y + 0.012, 0.98); for (const y of [-4.95, -1.65, 1.65, 4.93]) m.b('demir_siyah', -1.19, y - 0.04, 0.2, -1.11, y + 0.04, 1.06);
};
A.simitaraba = (m) => { // Kırmızı simit arabası: camlı dolapta raf raf simit, çizgili tente
  m.b('kirmizi_boya', -0.72, -0.85, 0.42, 0.72, 0.75, 0.98, ' | bevel(sharp,0.03,1)'); m.b('beyaz_mat', -0.735, -0.86, 0.62, 0.735, 0.76, 0.72); m.b('ahsap', -0.76, -0.9, 0.98, 0.76, 0.8, 1.03);
  for (const s of [-1, 1]) { m.c('lastik', s * 0.77, 0.1, 0.36, 0.36, 0.06, 'x', 18); m.c('galvaniz', s * 0.78, 0.1, 0.36, 0.27, 0.07, 'x', 12); m.tube('galvaniz', [[s * 0.5, 0.75, 0.9], [s * 0.5, 1.15, 1.0]], 0.022); m.b('koyu', s * 0.5 - 0.03, -0.75, 0, s * 0.5 + 0.03, -0.69, 0.42); }
  m.tube('galvaniz', [[-0.5, 1.15, 1.0], [0.5, 1.15, 1.0]], 0.022);
  for (const x of [-0.7, 0.7]) for (const y of [-0.82, 0.7]) m.b('aluminyum', x - 0.02, y - 0.02, 1.03, x + 0.02, y + 0.02, 2.02);
  for (const z of [1.05, 1.38, 1.7]) { m.b('ahsap', -0.7, -0.78, z, 0.7, 0.66, z + 0.02); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (const k of [0, 1]) if (k === 0 || (i + j) % 2) m.p(m.pick(['simit', 'simit', 'simit2']), `torus(0.13,0.036,segs=10,rings=5) | move(${f(-0.5 + i * 0.335)},${f(-0.62 + j * 0.36)},${f(z + 0.055 + k * 0.065)})`); }
  for (let i = 0; i < 6; i++) { const x = -0.84 + i * 0.28; m.kes(i % 2 ? 'beyaz_kumas' : 'kirmizi_boya', [[-1.12, 1.98], [-0.05, 2.22], [0.95, 1.98], [0.95, 2.0], [-0.05, 2.25], [-1.12, 2.0]], x, x + 0.28); m.b(i % 2 ? 'beyaz_kumas' : 'kirmizi_boya', x, -1.125, 1.84, x + 0.28, -1.11, 2.0); }
};
A.cop = (m) => { m.c('boya_yesil', 0, 0, 0.62, 0.2, 0.55, 'z', 14); m.c('koyu', 0, 0, 0.9, 0.215, 0.05, 'z', 14); m.b('demir_siyah', -0.27, -0.03, 0, -0.21, 0.03, 1.05); m.b('demir_siyah', 0.21, -0.03, 0, 0.27, 0.03, 1.05); };

// ------------------------------------------------------------------ Şehir dışı (gündüz): İstiklal Parkı, Kıra Dağı, Malabadi, Hasankeyf. Arazi ve kayalar oyunda, gezi.ts'te kurulur
// -y koşana (köprü, kapı) ya da yola (yapılar) bakar. Anıtların ölçüsü gerçeğe yakındır.
const G = {};
/** İki merkezli sivri kemer: sağ üzengiden sol üzengiye noktalar. g: yarı açıklık, c: sivrilik, z0: üzengi */
const sivri = (x, g, c, z0, n = 10) => { const R = g + c, a1 = Math.acos(c / R), l = []; for (let i = 0; i <= n; i++) { const a = (i / n) * a1; l.push([x - c + R * Math.cos(a), z0 + R * Math.sin(a)]); } for (let i = n - 1; i >= 0; i--) { const a = (i / n) * a1; l.push([x + c - R * Math.cos(a), z0 + R * Math.sin(a)]); } return l; };
const kapiDelik = (x, g, z0, z1, c = g * 0.35, n = 5) => [[x - g, z0], [x + g, z0], ...sivri(x, g, c, z1, n)];
/** Kemer halkası: iç kenar g, kalınlık t */
const halka = (m, mat, x, g, c, z0, t, y0, y1, n = 16) => m.lev(mat, [...sivri(x, g, c, z0, n), ...sivri(x, g + t, c, z0, n).reverse()], y0, y1);
G.malabadi = (m) => { // Kemer ortası x=0; açıklık 38,6 m; z=0 yolun yüzü, su -0,6'da. Boy -95..55
  const [g, c, z0, Y] = [19.3, 1.8, -1.6, 7];
  const ust = [[-95, 3.2], [-73, 11.4], [-54, 18], [-28, 20], [-17, 21.4], [-7, 23.3], [0, 24], [7, 23.1], [16, 20.6], [27, 17], [55, 11.2]];
  m.lev('tas_mala', [[-95, -4], ...ust, [55, -4], [g, -4], ...sivri(0, g, c, z0, 18), [-g, -4]], 0, Y, [kapiDelik(-37, 2.7, 0.3, 4.6), kapiDelik(-61, 3, 0.3, 8), kapiDelik(-73, 2.6, 0.3, 5)]);
  halka(m, 'tas_mala2', 0, g - 0.02, c, z0, 1.15, -0.16, Y + 0.16, 22); halka(m, 'tas_mala', 0, g + 1.13, c, z0, 0.4, -0.34, Y + 0.34, 22);
  for (const [x, w, z] of [[-37, 2.7, 4.6], [-61, 3, 8], [-73, 2.6, 5]]) halka(m, 'tas_mala2', x, w - 0.01, w * 0.35, z, 0.55, -0.1, Y + 0.1, 6);
  // Korkuluk ve altındaki silme
  for (const [a, b] of [[-0.05, 0.4], [Y - 0.4, Y + 0.05]]) for (let i = 0; i < ust.length - 1; i++) { const [p, q] = [ust[i], ust[i + 1]]; m.lev('tas_mala', [p, q, [q[0], q[1] + 0.95], [p[0], p[1] + 0.95]], a, b); m.lev('tas_mala2', [[p[0], p[1] + 0.93], [q[0], q[1] + 0.93], [q[0], q[1] + 1.12], [p[0], p[1] + 1.12]], a - 0.1, b + 0.1); m.lev('tas_mala2', [[p[0], p[1] - 0.35], [q[0], q[1] - 0.35], [q[0], q[1] - 0.05], [p[0], p[1] - 0.05]], a - 0.14, b + 0.14); }
  // Orta ayağın iki yanındaki kör nişler
  for (const x of [-44, -30]) { halka(m, 'tas_mala2', x, 2.2, 0.8, 4.6, 0.5, -0.3, 0.05, 6); for (const s of [-1, 1]) m.b('tas_mala2', x + s * 2.45 - 0.25, -0.3, 0, x + s * 2.45 + 0.25, 0.05, 4.65); m.lev('tas_mala_k', kapiDelik(x, 2.2, 0, 4.6), -0.03, 0.02); }
  // Selyaranlar: üstü piramit
  for (const [x, w, d, h] of [[-23.4, 3.6, 4.2, 5.4], [23.6, 3.6, 3.4, 4.2], [-51, 2.6, 2.6, 4]]) for (const y of [0, 1]) { const Q = (k) => (y ? `[(${f(-w * k)},${f(Y - 0.1)}),(${f(w * k)},${f(Y - 0.1)}),(0,${f(Y + d * k)})]` : `[(${f(-w * k)},0.1),(0,${f(-d * k)}),(${f(w * k)},0.1)]`); m.p('tas_mala', `loft([(-4,${Q(1)}),(${f(h)},${Q(0.94)}),(${f(h + 0.12)},${Q(1.04)}),(${f(h + 0.4)},${Q(1.02)}),(${f(h + 3)},${Q(0.06)})]) | move(${f(x)},0,0)`); }
  // Yolcu odalarının pencereleri, kabartmalar
  for (const y of [0, 1]) for (const x of [-17.6, 16.4]) { const [a, b] = y ? [Y - 0.03, Y + 0.03] : [-0.03, 0.03]; m.b('koyu', x - 0.6, a, 12.9, x + 0.6, b, 14.4); for (const [p, q, r, s] of [[-0.85, 12.65, 0.85, 12.9], [-0.85, 14.4, 0.85, 14.65], [-0.85, 12.9, -0.6, 14.4], [0.6, 12.9, 0.85, 14.4]]) m.b('tas_mala2', x + p, y ? Y : -0.12, q, x + r, y ? Y + 0.12 : 0, s); }
  for (const [x, z] of [[-24.5, 15.4], [-31, 13]]) { m.b('tas_mala2', x - 0.9, -0.12, z - 0.9, x + 0.9, 0.02, z + 0.9); m.c('tas_mala', x, -0.16, z, 0.5, 0.12, 'y', 16); for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; m.b('tas_mala', x + Math.cos(a) * 0.68 - 0.07, -0.18, z + Math.sin(a) * 0.68 - 0.07, x + Math.cos(a) * 0.68 + 0.07, -0.1, z + Math.sin(a) * 0.68 + 0.07); } }
  // Tablalı kapı kulesi
  m.lev('tas_mala', dik(-28.4, 19.6, -23.9, 26.2), -0.05, 1.5, [kapiDelik(-26.15, 1.1, 21, 23.6)]); m.b('tas_mala2', -28.7, -0.3, 26.1, -23.6, 1.75, 26.5); halka(m, 'tas_mala2', -26.15, 1.1, 0.4, 23.6, 0.35, -0.15, 1.6, 5);
};
G.kopru55 = (m) => { // Malabadi'nin arkasındaki 1955 köprüsü: açık gözlü beton kemer
  m.b('beton', -62, 0, 13.4, 62, 8, 14.3); m.b('beton', -62, -0.3, 14.3, 62, 0.1, 14.7); m.b('beton', -62, 7.9, 14.3, 62, 8.3, 14.7);
  const K = Array.from({ length: 21 }, (_, i) => { const x = -40 + i * 4; return [x, 12.4 - 11.4 * (x / 40) ** 2]; });
  for (const [a, b] of [[0.6, 1.8], [6.2, 7.4]]) { m.lev('beton', [...K.map(([x, z]) => [x, z]), ...[...K].reverse().map(([x, z]) => [x, z + 1.1 + Math.abs(x) / 50])], a, b); for (let x = -56; x <= 56; x += 5.6) { const z = Math.abs(x) < 40 ? 13 - 11.4 * (x / 40) ** 2 : -3; if (13.4 - z > 1) m.b('beton', x - 0.28, a + 0.15, z, x + 0.28, b - 0.15, 13.4); } }
  for (const y of [0, 8]) { for (let x = -61; x <= 61; x += 3) m.b('demir_mavi', x - 0.05, y - 0.05, 14.7, x + 0.05, y + 0.05, 15.8); for (const z of [15.2, 15.78]) m.b('demir_mavi', -62, y - 0.03, z, 62, y + 0.03, z + 0.06); }
};
G.turbe = (m) => { // Zeynel Bey Türbesi: 15 m; sırlı tuğla gövde, sivri kemerli iki taçkapı, dilimli kubbe
  m.p('tas_yeni', 'cyl(5.9,0.45,32) | move(0,0,0.225)'); m.p('tas_yeni', 'cyl(5.4,0.45,32) | move(0,0,0.65)'); m.p('tas_hk', 'cone(4.95,4.6,1.7,40) | move(0,0,1.7)');
  m.c('cini_buyuk', 0, 0, 6.35, 4.35, 7.7, 'z', 48);
  for (const [z, r, h, k] of [[2.62, 4.55, 0.22, 'tugla_ham'], [9.35, 4.45, 0.24, 'cini_mavi'], [9.75, 4.42, 0.5, 'cini_yazi'], [10.15, 4.52, 0.22, 'tugla_ham']]) m.c(k, 0, 0, z, r, h, 'z', 48);
  m.p('tugla_ham', 'cone(4.4,3.35,0.6,48) | move(0,0,10.5)'); m.c('tugla_ham', 0, 0, 11.4, 3.24, 1.5, 'z', 40); m.c('cini_mavi', 0, 0, 12.1, 3.3, 0.2, 'z', 40); m.c('cini_mavi', 0, 0, 10.85, 3.3, 0.14, 'z', 40);
  for (let i = 0; i < 8; i++) dondur(m, i * 45 + 22.5, () => { m.lev('koyu', kapiDelik(0, 0.32, 10.95, 11.45), -3.28, -3.2); halka(m, 'tugla_ham', 0, 0.32, 0.11, 11.45, 0.16, -3.38, -3.15, 5); });
  // Dilimli soğan kubbe
  const N = 18, halkaP = (r) => `[${Array.from({ length: N * 4 }, (_, i) => { const a = (i * Math.PI) / (N * 2), k = r * 0.885 * [1, 0.985, 0.945, 0.985][i % 4]; return pt([Math.cos(a) * k, Math.sin(a) * k]); }).join(',')}]`;
  m.p('kubbe_tugla', `loft([${[[0, 3.66], [0.5, 3.92], [1.1, 4.02], [1.8, 3.88], [2.5, 3.45], [3.1, 2.8], [3.6, 1.95], [3.95, 1.05], [4.12, 0.3]].map(([z, r]) => `(${f(12.2 + z)},${halkaP(r)})`).join(',')}])`);
  for (let i = 0; i < N; i++) { const a = (i * 2 * Math.PI) / N; m.tube(i % 6 ? 'tugla_ham' : 'cini_mavi', [[3.7, 12.2], [3.98, 12.8], [4.05, 13.4], [3.9, 14.05], [3.46, 14.7], [2.82, 15.3], [1.97, 15.8], [1.06, 16.15]].map(([r, z]) => [Math.cos(a) * r * 0.885, Math.sin(a) * r * 0.885, z]), 0.06); }
  // Taçkapılar: çini çerçeve, sivri kemerli eyvan, alçak kapı
  for (const k of [0, 180]) dondur(m, k, () => {
    m.lev('cini_kufi', dik(-2, 2.4, 2, 9.3), -5.1, -3.6, [kapiDelik(0, 1.25, 2.4, 6.2, 0.6, 7)]); m.lev('tugla_ham', dik(-2.15, 2.4, 2.15, 9.45), -5, -3.7, [dik(-1.98, 2.3, 1.98, 9.28)]);
    halka(m, 'cini_mavi', 0, 1.25, 0.6, 6.2, 0.2, -5.18, -4.9, 7); for (const s of [-1, 1]) m.b('cini_mavi', s * 1.35 - 0.1, -5.18, 2.4, s * 1.35 + 0.1, -4.9, 6.2);
    m.lev('cini_kufi', kapiDelik(0, 1.24, 2.4, 6.2, 0.6, 7), -4.42, -4.3); m.lev('koyu', kapiDelik(0, 0.62, 2.45, 4.1), -4.5, -4.41); halka(m, 'tas_hk', 0, 0.62, 0.22, 4.1, 0.2, -4.6, -4.4, 5); for (const s of [-1, 1]) m.b('tas_hk', s * 0.72 - 0.1, -4.6, 2.45, s * 0.72 + 0.1, -4.4, 4.1);
    for (let i = 0; i < 5; i++) m.b('tas_yeni', -1.1, -5.5 - i * 0.32, 0.45, 1.1, -5, 2.35 - i * 0.38);
  });
};
G.rizk = (m) => { // Er-Rızk Camii: taşınan minare, taçkapı ve yeniden örülen revaklı cami
  const cephe = (x0, x1, y, h, n) => { const w = (x1 - x0) / n; m.lev('tas_yeni', dik(x0, 0, x1, h), y, y + 0.7, Array.from({ length: n }, (_, i) => kapiDelik(x0 + (i + 0.5) * w, w * 0.34, 0.2, h * 0.46))); for (let i = 0; i < n; i++) halka(m, 'tas_hk', x0 + (i + 0.5) * w, w * 0.34, w * 0.12, h * 0.46, 0.28, y - 0.08, y + 0.1, 6); m.b('tas_hk', x0 - 0.15, y - 0.2, h, x1 + 0.15, y + 0.85, h + 0.35); };
  m.b('tas_hk', -17, -0.6, -0.1, 18, 17, 0.2); cephe(4, 18, 0, 5.2, 4); cephe(-17, -6.4, 0, 5.2, 3);
  m.b('tas_yeni', -17, 4.2, 0.2, 18, 4.6, 6); for (let i = 0; i < 7; i++) m.lev('koyu', kapiDelik(-14.6 + i * 4.9, 0.8, 0.3, 2.4), 4.15, 4.21); m.b('tas_yeni', -17, 0.5, 5.2, 18, 4.4, 5.45); m.b('tas_yeni', -17, 4.4, 5.8, 18, 17, 6.2); m.b('tas_yeni', -17, 4.4, 0, -16.5, 17, 6); m.b('tas_yeni', 17.5, 4.4, 0, 18, 17, 6);
  m.p('tas_yeni', 'cyl(4.4,1.6,8) | rot(0,0,22.5) | move(3,10.5,6.9)'); m.p('kubbe_tas', 'revolve([(0,0),(4.1,0),(3.95,1.2),(3.3,2.5),(2.1,3.4),(0.8,3.85),(0,3.95)],32) | move(3,10.5,7.7)');
  // Taçkapı: dört dilimli kemer, oyma çerçeve
  m.lev('tas_hk', dik(-1.9, 0, 4, 9.6), -0.8, 0.9, [kapiDelik(1.05, 1.6, 0.2, 4.7, 0.8, 8)]); for (const [g, t, y] of [[1.6, 0.3, -0.95], [2.1, 0.22, -0.9]]) halka(m, 'tas_oyma', 1.05, g, 0.8, 4.7, t, y, -0.7, 8);
  for (const s of [-1, 1]) { m.b('tas_oyma', 1.05 + s * 2.55 - 0.22, -0.95, 0.2, 1.05 + s * 2.55 + 0.22, -0.7, 9.2); } m.b('tas_oyma', -1.7, -0.95, 8.3, 3.8, -0.7, 9.1); m.b('tas_hk', -2.05, -1, 9.5, 4.15, 1, 9.85); m.lev('tas_yeni', kapiDelik(1.05, 1.58, 0.2, 4.7, 0.8, 8), 0.5, 0.6); m.lev('ahsap_kapi', kapiDelik(1.05, 0.95, 0.2, 2.7), 0.42, 0.5);
  // Minare: kare kaide, damla ve kemer oymalı gövde, dar petek, tepede leylek yuvası
  const [X, Y] = [-4.3, 0.6]; const M2 = (fn) => { const p = m.p; m.p = (mat, e) => p.call(m, mat, `${e} | move(${X},${Y},0)`); fn(); m.p = p; };
  M2(() => {
    m.b('tas_hk', -2.25, -2.25, 0, 2.25, 2.25, 7.2); for (const z of [0.6, 6.6]) m.b('tas_oyma', -2.36, -2.36, z, 2.36, 2.36, z + 0.45);
    for (let k = 0; k < 4; k++) dondur(m, k * 90, () => { m.lev('tas_oyma', dik(-1.9, 1.3, 1.9, 6.3), -2.36, -2.2, [kapiDelik(0, 1.25, 1.7, 3.9, 0.5, 6)]); m.lev('tas_hk', kapiDelik(0, 0.75, 1.9, 3.8, 0.3, 6), -2.33, -2.2); });
    m.p('tas_hk', `loft([(7.2,${kare(2.25)}),(8.3,[${Array.from({ length: 4 }, (_, i) => { const a = (i * Math.PI) / 2 + Math.PI / 4 + Math.PI; return pt([Math.cos(a) * 2.35, Math.sin(a) * 2.35]); }).join(',')}])])`);
    m.p('tas_minare', 'cone(1.92,1.62,14.6,36) | move(0,0,15.2)');
    for (const [z, h, r] of [[8.2, 0.4, 2.02], [11.3, 0.7, 1.96], [12.2, 0.18, 1.94], [15.4, 0.7, 1.88], [16.3, 0.18, 1.86], [19.4, 0.7, 1.8], [20.3, 0.18, 1.76], [21.9, 0.35, 1.84], [22.35, 0.35, 2.02]]) m.c(h > 0.5 ? 'tas_yazi' : 'tas_oyma', 0, 0, z, r, h, 'z', 36);
    for (const [z, r] of [[9.1, 1.92], [13.2, 1.84], [17.3, 1.76]]) for (let i = 0; i < 10; i++) dondur(m, i * 36, () => { halka(m, 'tas_oyma', 0, 0.42, 0.18, z + 0.9, 0.1, -r - 0.08, -r + 0.12, 5); for (const s of [-1, 1]) m.b('tas_oyma', s * 0.47 - 0.05, -r - 0.08, z, s * 0.47 + 0.05, -r + 0.12, z + 0.9); m.p('tas_hk', `sphere(1,8,rings=5) | scale(0.2,0.08,0.34) | move(0,${f(-r - 0.02)},${f(z + 0.75)})`); });
    m.p('tas_minare', 'cone(1.24,1.16,4.6,28) | move(0,0,24.8)'); for (let i = 0; i < 4; i++) dondur(m, i * 90 + 20, () => { m.lev('koyu', kapiDelik(0, 0.34, 23.6, 24.9), -1.27, -1.1); halka(m, 'tas_oyma', 0, 0.34, 0.12, 24.9, 0.14, -1.34, -1.1, 5); });
    m.c('tas_oyma', 0, 0, 27, 1.36, 0.3, 'z', 28); m.p('tas_hk', 'revolve([(0,0),(1.2,0),(1.15,0.6),(0.85,1.2),(0.4,1.6),(0,1.7)],24) | move(0,0,27.1)');
    for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 0.35 + (i % 5) * 0.12; m.tube('kabuk', [[Math.cos(a) * r, Math.sin(a) * r, 28.55 + (i % 4) * 0.08], [Math.cos(a + 1) * (r + 0.25), Math.sin(a + 1) * (r + 0.25), 28.75 + (i % 4) * 0.08]], 0.035); } m.c('kabuk', 0, 0, 28.65, 0.75, 0.3, 'z', 12);
  });
};
G.hamam = (m) => { // Artuklu Hamamı: moloz taş duvar, küçük kubbeler, cam gözler
  m.b('moloz', -9.5, 0, 0, 9.5, 14, 4.2); m.b('tas_hk', -9.7, -0.2, 4.1, 9.7, 14.2, 4.4);
  m.lev('tas_hk', dik(-8.2, 0, -3.8, 5.6), -0.5, 0.2, [kapiDelik(-6, 1.35, 0.1, 2.9)]); halka(m, 'tas_yeni', -6, 1.35, 0.47, 2.9, 0.3, -0.6, -0.4, 6); m.lev('ahsap_kapi', kapiDelik(-6, 0.9, 0.1, 2.1), 0.02, 0.1); m.lev('koyu', kapiDelik(-6, 1.34, 0.1, 2.9), 0.1, 0.15);
  for (const x of [0, 3.6, 7.2]) { m.lev('koyu', kapiDelik(x, 0.4, 2.1, 2.8), -0.02, 0.02); halka(m, 'tas_hk', x, 0.4, 0.14, 2.8, 0.2, -0.08, 0.05, 5); }
  for (const [x, y, r] of [[-5.4, 5, 3.3], [2.6, 4, 2.4], [7, 4.4, 1.8], [2.4, 10, 2.9], [-5, 11, 1.9], [7.2, 10, 1.9]]) { m.p('moloz', `cyl(${f(r * 1.08)},0.9,8) | rot(0,0,22.5) | move(${f(x)},${f(y)},4.7)`); m.p('kubbe_tas', `revolve([(0,0),(${f(r)},0),(${f(r * 0.93)},${f(r * 0.36)}),(${f(r * 0.7)},${f(r * 0.68)}),(${f(r * 0.38)},${f(r * 0.87)}),(0,${f(r * 0.93)})],24) | move(${f(x)},${f(y)},5.1)`); for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3; m.s_('ic_celik', x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, 5.1 + r * 0.72, 0.16, 0.16, 0.12, 6); } }
};
G.zaviye = (m) => { // İmam Abdullah Zaviyesi: kubbeli kare yapı, eyvan kapı, yanında kesik kule
  m.b('moloz', -4.8, 0, 0, 4.8, 9.6, 7.2); for (const s of [-1, 1]) m.b('tas_hk', s * 4.6 - 0.35, -0.12, 0, s * 4.6 + 0.35, 0.5, 7.2); m.b('tas_hk', -5, -0.2, 7.1, 5, 9.8, 7.45);
  m.p('moloz', 'cyl(4.5,1.5,8) | rot(0,0,22.5) | move(0,4.8,8.1)'); m.p('kubbe_tas', 'revolve([(0,0),(4.05,0),(3.85,1.3),(3.1,2.6),(1.9,3.4),(0.7,3.8),(0,3.9)],32) | move(0,4.8,8.8)');
  m.lev('tas_hk', dik(-2.4, 0, 2.4, 6.3), -0.5, 0.1, [kapiDelik(0, 1.5, 0.1, 3.2)]); halka(m, 'tas_yeni', 0, 1.5, 0.5, 3.2, 0.32, -0.62, -0.4, 6); m.lev('tas_hk', kapiDelik(0, 1.49, 0.1, 3.2), 0.05, 0.12); m.lev('ahsap_kapi', kapiDelik(0, 0.75, 0.1, 2), -0.02, 0.05); for (const x of [-3.4, 3.4]) { m.lev('koyu', kapiDelik(x, 0.4, 2.2, 3.3), -0.02, 0.02); halka(m, 'tas_hk', x, 0.4, 0.14, 3.3, 0.22, -0.1, 0.05, 5); }
  m.b('moloz', 5.2, 1, 0, 9.2, 5, 11.2); for (const z of [3.8, 7.6, 11]) m.b('tas_hk', 5.05, 0.85, z, 9.35, 5.15, z + 0.3); for (const z of [4.6, 8.4]) m.lev('koyu', kapiDelik(7.2, 0.45, z, z + 1.2), 0.97, 1.02); m.b('moloz', 5.4, 1.2, 11.3, 7, 4.8, 12.2); m.b('moloz', 7.6, 1.2, 11.3, 9, 2.6, 11.9);
  m.b('moloz', -10, 2, 0, -4.8, 2.7, 1.6); m.b('moloz', -10, 2, 0, -9.3, 9, 1.1); m.b('moloz', 9.2, 4, 0, 14, 4.7, 1.3);
};
G.yaya = (m) => { // Arkeopark'ın yaya köprüsü: eski Hasankeyf köprüsü gibi üç sivri göz
  const ust = [[-46, 1.2], [-30, 5.6], [-10, 10.2], [0, 11], [10, 10.2], [30, 5.6], [46, 1.2]];
  m.lev('tas_yeni', [[-46, -5], ...ust, [46, -5]], 0, 5, [kapiDelik(0, 11, -4.9, -2, 1.2, 12), kapiDelik(-23, 6, -4.9, -2.5, 1, 9), kapiDelik(23, 6, -4.9, -2.5, 1, 9)]);
  halka(m, 'tas_hk', 0, 11, 1.2, -2, 0.7, -0.12, 5.12, 12); for (const x of [-23, 23]) halka(m, 'tas_hk', x, 6, 1, -2.5, 0.5, -0.12, 5.12, 9);
  for (const [a, b] of [[-0.1, 0.25], [4.75, 5.1]]) for (let i = 0; i < ust.length - 1; i++) { const [p, q] = [ust[i], ust[i + 1]]; m.lev('tas_hk', [p, q, [q[0], q[1] + 1], [p[0], p[1] + 1]], a, b); }
  for (const x of [-14, 14]) m.p('tas_yeni', `loft([(-5,[(-2.2,0.1),(0,-3),(2.2,0.1)]),(1.5,[(-2.2,0.1),(0,-3),(2.2,0.1)]),(3.6,[(-0.2,0.1),(0,-0.2),(0.2,0.1)])]) | move(${x},0,0)`);
};
G.kapi = (m) => { // Kale kapısı: koşan altından geçer. Açıklık 11,4 m, tepe 6,4 m
  m.lev('tas_hk', [[-9.4, 0], [-9.4, 12.6], [9.4, 12.6], [9.4, 0], [5.7, 0], ...sivri(0, 5.7, 0.5, 0.9, 14), [-5.7, 0]], -1.6, 3); for (const [g, t, y] of [[5.7, 0.7, -1.8], [6.4, 0.35, -2]]) halka(m, g < 6 ? 'tas_oyma' : 'tas_yeni', 0, g, 0.5, 0.9, t, y, -1.5, 14); for (const s of [-1, 1]) m.b('tas_oyma', s * 6.05 - 0.35, -1.8, 0, s * 6.05 + 0.35, -1.5, 0.95);
  m.lev('tas_oyma', dik(-8.4, 8.1, 8.4, 9.9), -1.75, -1.5); m.lev('tas_yazi', dik(-7.8, 8.4, 7.8, 9.6), -1.8, -1.7); m.b('tas_yeni', -9.7, -1.95, 12.4, 9.7, 3.2, 12.9); for (let i = 0; i < 9; i++) m.b('tas_hk', -9.3 + i * 2.2, -1.8, 12.9, -8.1 + i * 2.2, -0.9, 14.1);
  for (const s of [-1, 1]) { m.p('tas_hk', `cone(3.5,3.1,15.5,20) | move(${f(s * 12)},0.6,7.75)`); m.c('tas_yeni', s * 12, 0.6, 15.6, 3.4, 0.45, 'z', 20); for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5; m.b('tas_hk', s * 12 + Math.cos(a) * 2.9 - 0.4, 0.6 + Math.sin(a) * 2.9 - 0.4, 15.8, s * 12 + Math.cos(a) * 2.9 + 0.4, 0.6 + Math.sin(a) * 2.9 + 0.4, 17); } for (const z of [6, 11]) m.b('koyu', s * 12 - 0.14, -2.85, z, s * 12 + 0.14, -2.4, z + 1.3); }
};
G.kamelya = (m) => { // İstiklal Parkı'nın ahşap kamelyası: masa, bank, kırma çatı
  m.b('kaldirim_kul', -2.3, -2.3, 0, 2.3, 2.3, 0.1); for (const x of [-1.9, 1.9]) for (const y of [-1.9, 1.9]) m.b('ahsap_kizil', x - 0.08, y - 0.08, 0.1, x + 0.08, y + 0.08, 2.5);
  for (const s of [-1, 1]) { m.b('ahsap_kizil', -2.1, s * 1.9 - 0.07, 2.4, 2.1, s * 1.9 + 0.07, 2.58); m.b('ahsap_kizil', s * 1.9 - 0.07, -2.1, 2.4, s * 1.9 + 0.07, 2.1, 2.58); m.b('ahsap_kizil', s * 1.9 - 0.03, -1.9, 0.85, s * 1.9 + 0.03, 1.9, 0.95); for (let i = 0; i < 9; i++) m.b('ahsap_kizil', s * 1.9 - 0.02, -1.72 + i * 0.43, 0.1, s * 1.9 + 0.02, -1.66 + i * 0.43, 0.86); m.b('ahsap', -1.4, s * 1.05 - 0.2, 0.5, 1.4, s * 1.05 + 0.2, 0.56); for (const x of [-1.1, 1.1]) m.b('koyu', x - 0.04, s * 1.05 - 0.16, 0.1, x + 0.04, s * 1.05 + 0.16, 0.5); }
  m.b('ahsap', -1.4, -0.45, 0.8, 1.4, 0.45, 0.87); for (const x of [-1, 1]) m.b('koyu', x - 0.05, -0.3, 0.1, x + 0.05, 0.3, 0.8);
  m.p('cati_koyu', 'loft([(2.52,[(-2.7,-2.7),(2.7,-2.7),(2.7,2.7),(-2.7,2.7)]),(2.62,[(-2.7,-2.7),(2.7,-2.7),(2.7,2.7),(-2.7,2.7)]),(3.75,[(-0.15,-0.15),(0.15,-0.15),(0.15,0.15),(-0.15,0.15)])])');
};
G.cardak = (m) => { // Kıra Dağı'nın sekiz köşe çardağı
  const S = (r) => `[${Array.from({ length: 8 }, (_, i) => pt([Math.cos((i + 0.5) * Math.PI / 4) * r, Math.sin((i + 0.5) * Math.PI / 4) * r])).join(',')}]`;
  m.p('beton', 'cyl(2.6,0.3,8) | rot(0,0,22.5) | move(0,0,0.05)');
  for (let i = 0; i < 8; i++) dondur(m, i * 45, () => { m.b('ahsap_koyu', -0.96, -2.3, 0.2, -0.82, -2.16, 2.45); m.b('ahsap_koyu', -0.95, -2.29, 2.3, 0.95, -2.17, 2.46); if (i !== 0) { m.b('ahsap', -0.9, -2.26, 0.9, 0.9, -2.18, 1.0); for (let k = 0; k < 4; k++) m.b('ahsap', -0.84 + k * 0.45, -2.25, 0.2, -0.5 + k * 0.45, -2.2, 0.9); m.b('ahsap', -0.8, -2.15, 0.55, 0.8, -1.78, 0.6); } });
  m.p('cati_koyu', `loft([(2.42,${S(2.95)}),(2.54,${S(2.95)}),(3.5,${S(1.25)}),(3.56,${S(1.4)}),(4.2,${S(0.1)})])`); m.c('ahsap', 0, 0, 0.78, 0.7, 0.07, 'z', 16); m.c('koyu', 0, 0, 0.5, 0.08, 0.6);
};
G.tesis = (m) => { // Kıra Dağı'ndaki iki katlı beyaz tesis: kolonlu saçak, boydan cam
  m.b('kompozit_ak', -16, 0, 0, 16, 10, 7.4); m.b('kompozit_ak', -16.8, -2.8, 7.2, 16.8, 10.4, 7.7); m.b('kompozit_ak', -16.6, -2.4, 3.55, 16.6, 0.1, 3.85);
  for (let i = 0; i < 9; i++) { const x = -16 + i * 4; m.b('kompozit_ak', x - 0.2, -2.6, 0, x + 0.2, -2.2, 7.2); if (i < 8) for (const z of [0.3, 4.2]) { m.b('cam_ust', x + 0.3, -0.05, z, x + 3.7, 0.02, z + 2.6); for (const k of [1.4, 2.6]) m.b('koyu', x + k - 0.03, -0.1, z, x + k + 0.03, 0, z + 2.6); } }
  for (let i = 0; i < 33; i++) m.b('aluminyum', -16.4 + i * 1.025 - 0.02, -2.35, 3.85, -16.4 + i * 1.025 + 0.02, -2.31, 4.8); m.b('aluminyum', -16.5, -2.36, 4.8, 16.5, -2.3, 4.86); m.b('beton', -17, -5, 0, 17, 0, 0.18); for (const x of [-6, 8]) m.b('klima', x, 4, 7.7, x + 2.4, 6, 8.7);
};
G.oyun = (m) => { // Çocuk parkı: turuncu kaydırak kuleleri
  for (const x of [-1.6, 1.6]) { for (const a of [-0.7, 0.7]) for (const y of [-0.7, 0.7]) m.c('demir_mavi', x + a, y, 1.6, 0.06, 3.2, 'z', 8); m.b('oto_sari', x - 0.8, -0.8, 1.35, x + 0.8, 0.8, 1.45); m.p(x < 0 ? 'kirmizi' : 'duba', `cone(1.25,0.05,1.1,8) | move(${f(x)},0,3.7)`); for (const y of [-0.75, 0.75]) m.b('boya_yesil', x - 0.7, y - 0.03, 1.5, x + 0.7, y + 0.03, 2.1); }
  m.b('oto_sari', -0.8, -0.35, 1.36, 0.8, 0.35, 1.44); for (const s of [-1, 1]) { m.p('duba', `tube([(${f(s * 2.3)},0,1.45),(${f(s * 2.9)},0,1.35),(${f(s * 3.7)},0,0.7),(${f(s * 4.3)},0,0.3),(${f(s * 4.8)},0,0.25)],r=0.34)`); m.b('kirmizi', s * 0.55 - 0.04, -0.4, 2, s * 0.55 + 0.04, 0.4, 2.1); }
  for (const x of [3.4, 7.4]) for (const y of [-1, 1]) m.tube('demir_mavi', [[x + 1, y, 0], [x + 1, 0, 2.6]], 0.05); m.tube('demir_mavi', [[4.4, 0, 2.6], [8.4, 0, 2.6]], 0.05); for (const x of [5.6, 7.2]) { for (const d of [-0.2, 0.2]) m.tube('koyu', [[x + d, 0, 2.6], [x + d, 0, 0.6]], 0.012); m.b('kirmizi', x - 0.24, -0.1, 0.55, x + 0.24, 0.1, 0.6); }
};
G.tekne = (m) => { // Hasankeyf'in iki katlı tur teknesi; burnu -x'e bakar
  const K = (a, b, c) => `[(${f(-8.6 - c)},0),(${f(-5.5)},${f(-b)}),(${f(6.8 + a)},${f(-b)}),(${f(7 + a)},${f(b)}),(${f(-5.5)},${f(b)})]`;
  m.p('oto_mavi', `loft([(-0.7,${K(-0.6, 1.6, -1.6)}),(0.35,${K(0, 2.25, 0)})])`); m.p('boya_beyaz', `loft([(0.35,${K(0, 2.25, 0)}),(1.15,${K(0.15, 2.4, 0.7)})])`); m.b('ahsap', -5.4, -2.2, 1.1, 6.9, 2.2, 1.2);
  for (const y of [-1, 1]) { for (let i = 0; i < 8; i++) m.b('boya_beyaz', -4.6 + i * 1.6, y * 2.1 - 0.05, 1.2, -4.5 + i * 1.6, y * 2.1 + 0.05, 3.3); for (const z of [1.55, 1.9]) m.b('boya_beyaz', -5, y * 2.1 - 0.02, z, 6.8, y * 2.1 + 0.02, z + 0.04); for (let i = 0; i < 9; i++) m.b('boya_beyaz', -4.4 + i * 1.4, y * 2.1 - 0.03, 3.5, -4.35 + i * 1.4, y * 2.1 + 0.03, 4.4); m.b('boya_beyaz', -4.4, y * 2.1 - 0.03, 4.4, 6.9, y * 2.1 + 0.03, 4.46); for (let i = 0; i < 4; i++) { m.b('ahsap', -3 + i * 2.3, y * 1.2 - 0.6, 1.6, -2.4 + i * 2.3, y * 1.2 + 0.6, 1.66); m.b('ahsap', -3 + i * 2.3, y * 1.2 - 0.6, 3.9, -2.4 + i * 2.3, y * 1.2 + 0.6, 3.96); } }
  m.b('boya_beyaz', -4.8, -2.3, 3.3, 7, 2.3, 3.5); m.b('boya_beyaz', -4.6, -1.2, 1.2, -3, 1.2, 3.3); m.b('cam_ust', -4.65, -1, 2.1, -4.55, 1, 3); for (const x of [-2.5, 6]) for (const y of [-1.9, 1.9]) m.c('boya_beyaz', x, y, 4.6, 0.04, 2.3, 'z', 6); m.b('oto_mavi', -3.2, -2.3, 5.7, 6.8, 2.3, 5.78); m.c('koyu', 6.8, 0, 6.4, 0.03, 3.2, 'z', 6); for (const y of [-2.2, 2.2]) for (const x of [-1, 3]) m.p('duba', `torus(0.28,0.08,segs=12,rings=5) | rot(90,0,0) | move(${x},${f(y * 1.02)},2.6)`);
};

// ------------------------------------------------------------------ Yol engelleri (engel.glb): işi rengiyle belli olur
// Kırmızı-beyaz üstünden atlanır, sarı-siyah ve turuncu boru altından kayılır, iri tek renk olanın yanından geçilir. Koşan -y'den gelir
const X = {};
/** x-z düzleminde yatık şeritli levha: iki renk sırayla */
function verevli(m, a, b, x0, x1, z0, z1, y0, y1, en = 0.2, yon = 1) {
  const e = (z1 - z0) * 0.9 * yon, n = Math.ceil((x1 - x0 + Math.abs(e)) / en);
  for (let i = 0; i < n; i++) {
    const p = x0 - Math.max(0, e) + i * en, k = (x) => Math.min(x1, Math.max(x0, x));
    // Kenarda kesilen şerit: dört köşe yerine altı köşe
    const q = [[p, 0], [p + en, 0], [p + en + e, 1], [p + e, 1]];
    const kes = (P, sinir, isaret) => P.flatMap((c, j) => { const d = P[(j + 1) % P.length], ic = (v) => isaret * (v[0] - sinir) >= 0; const ara = () => { const t = (sinir - c[0]) / (d[0] - c[0]); return [sinir, c[1] + (d[1] - c[1]) * t]; }; return ic(c) ? (ic(d) ? [c] : [c, ara()]) : ic(d) ? [ara()] : []; });
    const P = kes(kes(q, x0, 1), x1, -1);
    if (P.length > 2 && k(p) < x1) m.lev(i % 2 ? a : b, P.map(([x, t]) => [x, z0 + (z1 - z0) * t]).filter((c, j, l) => { const o = l[(j + 1) % l.length]; return Math.hypot(c[0] - o[0], c[1] - o[1]) > 0.002; }), y0, y1);
  }
}
const donel = (m, mat, x, y, z, prof, seg = 20) => m.p(mat, `revolve([${prof.map(pt).join(',')}],${seg}) | move(${f(x)},${f(y)},${f(z)})`);
X.plasbar = (m) => { // Birbirine geçen plastik yol bariyeri
  const K = [[-0.27, 0], [0.27, 0], [0.27, 0.13], [0.15, 0.3], [0.115, 0.78], [-0.115, 0.78], [-0.15, 0.3], [-0.27, 0.13]];
  for (let i = 0; i < 3; i++) {
    const x = -0.99 + i * 0.66, mt = i % 2 ? 'bar_beyaz' : 'bar_kirmizi', o = i % 2 ? 'bar_kirmizi' : 'bar_beyaz';
    kes2(m, mt, K, x + 0.012, x + 0.648, 0.035);
    for (const y of [-1, 1]) m.b(o, x + 0.1, y * 0.137 - 0.012, 0.5, x + 0.56, y * 0.137 + 0.012, 0.64, ' | bevel(sharp,0.01,1)');
    m.c('koyu', x + 0.33, 0, 0.78, 0.055, 0.03, 'z', 14); for (const y of [-1, 1]) m.b('koyu', x + 0.18, y * 0.268 - 0.006, 0.03, x + 0.48, y * 0.268 + 0.006, 0.1);
  }
  for (const x of [-0.5, 0.5]) { m.c('koyu', x, 0, 0.87, 0.05, 0.16, 'z', 12); m.b('serit_sari', x - 0.08, -0.06, 0.93, x + 0.08, 0.06, 1.0, ' | bevel(sharp,0.02,1)'); m.c('ic_ikaz', x, 0, 1.06, 0.07, 0.12, 'z', 14); }
};
X.koni = (m) => { // Üç koni, arasında kırmızı-beyaz çubuk
  for (const x of [-0.74, 0, 0.74]) {
    m.b('koyu', x - 0.23, -0.23, 0, x + 0.23, 0.23, 0.05, ' | bevel(sharp,0.02,1)');
    const r = (z) => 0.185 - 0.15 * (z / 0.76); const D = (mat, a, b, k = 0) => donel(m, mat, x, 0, 0.05, [[0, a], [r(a) + k, a], [r(b) + k, b], [0, b]]);
    D('koni_t', 0, 0.2); D('bar_beyaz', 0.2, 0.36, 0.004); D('koni_t', 0.36, 0.47); D('bar_beyaz', 0.47, 0.58, 0.004); D('koni_t', 0.58, 0.76);
  }
  for (let i = 0; i < 10; i++) m.c(i % 2 ? 'bar_beyaz' : 'bar_kirmizi', -0.9 + i * 0.2, 0, 0.7, 0.04, 0.2, 'x', 12);
};
X.meyve = (m) => { // Renkli plastik kasalar, içi dolu
  const kasa = (x, y, z, mat, dolu, w = 0.6, d = 0.42, h = 0.3) => {
    for (const s of [-1, 1]) { m.b(mat, x - w / 2, y + s * d / 2 - 0.015, z, x + w / 2, y + s * d / 2 + 0.015, z + h, ' | bevel(sharp,0.008,1)'); m.b(mat, x + s * w / 2 - 0.015, y - d / 2, z, x + s * w / 2 + 0.015, y + d / 2, z + h); m.b('koyu', x - 0.1, y + s * (d / 2 + 0.012) - 0.006, z + h - 0.1, x + 0.1, y + s * (d / 2 + 0.012) + 0.006, z + h - 0.055); for (let i = 0; i < 5; i++) m.b('koyu', x - w / 2 + 0.08 + i * 0.1, y + s * (d / 2 + 0.012) - 0.005, z + 0.06, x - w / 2 + 0.12 + i * 0.1, y + s * (d / 2 + 0.012) + 0.005, z + 0.15); }
    m.b(mat, x - w / 2, y - d / 2, z, x + w / 2, y + d / 2, z + 0.03);
    if (dolu) for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) m.s_(dolu, x - w / 2 + 0.07 + i * 0.092 + (j % 2) * 0.03, y - d / 2 + 0.08 + j * 0.088, z + h - 0.015 + m.rnd() * 0.05, 0.055, 0.055, 0.05, 8);
  };
  kasa(-0.63, 0, 0, 'kont_mavi', null); kasa(0, 0, 0, 'bar_kirmizi', null); kasa(0.63, 0, 0, 'kont_yesil', null);
  kasa(-0.63, 0, 0.31, 'bar_kirmizi', 'pk3'); kasa(0, 0, 0.31, 'kont_yesil', 'domates'); kasa(0.63, 0, 0.31, 'kont_mavi', 'portakal');
};
X.boybar = (m) => { // Yükseklik bariyeri: iki direk, sarı-siyah şeritli kiriş, yuvarlak levha
  for (const s of [-1, 1]) { m.b('koyu', s * 1.0 - 0.17, -0.3, 0, s * 1.0 + 0.17, 0.3, 0.07, ' | bevel(sharp,0.02,1)'); for (let i = 0; i < 12; i++) m.c(i % 2 ? 'koyu' : 'serit_sari', s * 1.0, 0, 0.17 + i * 0.2, 0.07, 0.2, 'z', 14); m.c('serit_sari', s * 1.0, 0, 2.5, 0.08, 0.06, 'z', 14); }
  verevli(m, 'serit_sari', 'koyu', -1.0, 1.0, 1.22, 1.54, -0.07, 0.07, 0.2); m.tube('serit_sari', [[-1, 0, 2.38], [1, 0, 2.38]], 0.055);
  for (const x of [-0.78, -0.52, 0.52, 0.78]) m.c('bar_kirmizi', x, 0, 1.95, 0.028, 0.86, 'z', 10);
  m.c('bar_kirmizi', 0, -0.03, 1.94, 0.37, 0.05, 'y', 30); m.c('bar_beyaz', 0, -0.06, 1.94, 0.27, 0.03, 'y', 30);
  for (const k of [-1, 1]) m.lev('koyu', k > 0 ? [[-0.12, 2.17], [0.12, 2.17], [0, 2.04]] : [[-0.12, 1.71], [0, 1.84], [0.12, 1.71]], -0.085, -0.07); m.b('koyu', -0.15, -0.085, 1.915, 0.15, -0.07, 1.965);
};
X.boru = (m) => { // Yolu aşan turuncu petrol borusu: flanşlı iki hat, vana, kırmızı-beyaz sehpalar
  for (const [z, r] of [[1.42, 0.2], [1.98, 0.17]]) { m.c('boru_t', 0, 0, z, r, 2.14, 'x', 26); for (const x of [-0.5, 0.5]) for (const d of [-0.035, 0.035]) { m.c('kont_mavi', x + d, 0, z, r + 0.075, 0.05, 'x', 26); } for (const x of [-0.5, 0.5]) for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; m.c('galvaniz', x, Math.cos(a) * (r + 0.045), z + Math.sin(a) * (r + 0.045), 0.02, 0.17, 'x', 6); } for (const x of [-0.9, 0, 0.9]) m.c('bar_beyaz', x, 0, z, r + 0.006, 0.1, 'x', 26); }
  for (const s of [-1, 1]) { for (const y of [-1, 1]) for (let i = 0; i < 8; i++) { const a = i / 8, b = (i + 1) / 8, P = (t) => [s * 1.02, y * (0.42 - 0.32 * t), 0.05 + 2.2 * t]; m.tube(i % 2 ? 'bar_beyaz' : 'bar_kirmizi', [P(a), P(b)], 0.042); } m.tube('bar_kirmizi', [[s * 1.02, -0.33, 0.6], [s * 1.02, 0.33, 0.6]], 0.03); for (const y of [-0.42, 0.42]) m.b('koyu', s * 1.02 - 0.1, y - 0.1, 0, s * 1.02 + 0.1, y + 0.1, 0.05); }
  m.c('koyu', 0, 0, 2.22, 0.05, 0.2, 'z', 10); m.p('bar_kirmizi', `torus(0.2,0.03) | move(0,0,2.33)`); for (let i = 0; i < 2; i++) m.b('bar_kirmizi', i ? -0.02 : -0.19, i ? -0.19 : -0.02, 2.315, i ? 0.02 : 0.19, i ? 0.19 : 0.02, 2.345);
};
X.konteyner = (m) => { // Tekerlekli iri çöp konteyneri: kapağı açık, torbalar taşmış
  const H = (w, d) => `[(${f(-w)},${f(-d)}),(${f(w)},${f(-d)}),(${f(w)},${f(d)}),(${f(-w)},${f(d)})]`;
  m.p('kont_mavi', `loft([(0.24,${H(0.72, 0.42)}),(1.32,${H(0.88, 0.56)})]) | bevel(sharp,0.05,2)`);
  for (const x of [-0.5, 0, 0.5]) for (const s of [-1, 1]) m.p('kont_mavi', `loft([(0.34,[(${f(x - 0.07)},${f(s * 0.47 - 0.02)}),(${f(x + 0.07)},${f(s * 0.47 - 0.02)}),(${f(x + 0.07)},${f(s * 0.47 + 0.02)}),(${f(x - 0.07)},${f(s * 0.47 + 0.02)})]),(1.18,[(${f(x - 0.07)},${f(s * 0.575 - 0.02)}),(${f(x + 0.07)},${f(s * 0.575 - 0.02)}),(${f(x + 0.07)},${f(s * 0.575 + 0.02)}),(${f(x - 0.07)},${f(s * 0.575 + 0.02)})])])`);
  m.b('kont_koyu', -0.94, -0.62, 1.27, 0.94, 0.62, 1.37, ' | bevel(sharp,0.03,2)'); for (const s of [-1, 1]) { m.c('koyu', s * 0.96, 0, 1.18, 0.05, 0.16, 'x', 14); verevli(m, 'bar_kirmizi', 'bar_beyaz', s > 0 ? 0.56 : -0.86, s > 0 ? 0.86 : -0.56, 1.02, 1.2, -0.61, -0.585, 0.1, s); }
  for (const x of [-0.58, 0.58]) for (const y of [-0.32, 0.32]) { m.c('koyu', x, y, 0.11, 0.11, 0.07, 'x', 16); m.b('galvaniz', x - 0.06, y - 0.03, 0.1, x + 0.06, y + 0.03, 0.27); }
  // Kapak geriye açık: bombeli sırtı ileride
  m.p('kont_mavi', `extrude2d([(0.5,1.36),(0.62,1.36),(0.74,1.62),(0.78,1.94),(0.7,2.14),(0.62,2.12),(0.68,1.92),(0.63,1.64)],-0.9,0.9) | rot(90,0,90) | bevel(sharp,0.03,1)`);
  for (const [x, y, z, a, mt] of [[-0.5, -0.12, 1.5, 0.34, 'koyu'], [0.12, -0.16, 1.55, 0.36, 'serit_sari'], [0.58, 0.08, 1.48, 0.3, 'koyu'], [-0.12, 0.24, 1.66, 0.34, 'koyu']]) { m.s_(mt, x, y, z, a, a * 0.85, a * 0.72, 12); m.s_(mt, x, y, z + a * 0.72, 0.07, 0.07, 0.09, 8); }
  m.p('karton', 'box(0.5,0.34,0.42) | rot(14,18,24) | move(-0.42,0.2,1.86)');
};
X.moloz = (m) => { // Sarı moloz kabı: içi tepeleme, tahtalar çıkmış
  kes2(m, 'moloz_sari', [[-0.6, 0.06], [0.6, 0.06], [0.98, 1.12], [-0.98, 1.12]], -0.92, 0.92, 0.03); m.b('moloz_koyu', -0.98, -1.02, 1.08, 0.98, 1.02, 1.2, ' | bevel(sharp,0.03,1)');
  for (const s of [-1, 1]) { for (const y of [-0.36, 0.36]) { m.b('moloz_koyu', s * 0.94 - 0.03, y - 0.05, 0.1, s * 0.94 + 0.03, y + 0.05, 1.1); m.c('koyu', s * 0.99, y, 0.8, 0.06, 0.14, 'x', 12); } }
  for (const x of [-0.45, 0.45]) m.p('moloz_koyu', `box(0.08,0.05,1.08) | rot(-19.7,0,0) | move(${x},-0.81,0.6)`);
  // Eğik ön yüzde uyarı şeridi
  m.p('bar_beyaz', 'box(1.7,0.02,0.24) | rot(-19.7,0,0) | move(0,-0.875,0.74)'); for (let i = 0; i < 6; i++) m.p('bar_kirmizi', `extrude2d([(-0.13,-0.12),(0.03,-0.12),(0.13,0.12),(-0.03,0.12)],-0.012,0.012) | rot(90,0,0) | rot(-19.7,0,0) | move(${f(-0.7 + i * 0.28)},-0.885,0.74)`);
  for (let i = 0; i < 46; i++) { const a = m.rnd() * 6.28, q = Math.sqrt(m.rnd()), x = Math.cos(a) * q * 0.84, y = Math.sin(a) * q * 0.88, z = 1.16 + (1 - q) * 0.62, k = 0.13 + m.rnd() * 0.14; m.p(m.pick(['moloz_a', 'moloz_a', 'moloz_b', 'tugla']), `box(${f(k * 1.7)},${f(k * 1.2)},${f(k)}) | rot(${f(m.rnd() * 60)},${f(m.rnd() * 60)},${f(m.rnd() * 180)}) | move(${f(x)},${f(y)},${f(z)})`); }
  for (const [x, a, b, h] of [[-0.4, 16, -14, 0.66], [0.1, -10, 9, 0.8], [0.5, 12, 20, 0.6]]) m.p('kasa_tahta', `box(0.16,0.035,${f(h * 2)}) | rot(${a},${b},0) | move(${x},0.1,${f(1.4 + h * 0.4)})`);
};
X.triportor = (m) => { // Üç tekerlekli yük motoru, 3 m: arkası tenteli kasa, sürücüsü oyunda oturur
  m.b('bar_kirmizi', -0.64, -1.5, 0.52, 0.64, 0.2, 0.6); for (const s of [-1, 1]) m.b('bar_kirmizi', s * 0.62 - 0.025, -1.5, 0.58, s * 0.62 + 0.025, 0.2, 0.98, ' | bevel(sharp,0.015,1)'); m.b('bar_kirmizi', -0.64, 0.16, 0.58, 0.64, 0.2, 1.1); m.b('bar_kirmizi', -0.64, -1.53, 0.56, 0.64, -1.48, 0.98, ' | bevel(sharp,0.015,1)');
  m.b('bar_beyaz', -0.5, -1.545, 0.7, 0.5, -1.525, 0.84); m.b('beyaz_mat', -0.2, -1.55, 0.44, 0.2, -1.52, 0.55); for (const s of [-1, 1]) { m.b('ic_stop', s * 0.56 - 0.06, -1.56, 0.6, s * 0.56 + 0.06, -1.52, 0.72); m.b('serit_sari', s * 0.64 - 0.008, -1.4, 0.74, s * 0.64 + 0.012, 0.1, 0.84); }
  for (const s of [-1, 1]) { m.c('siyah_deri', s * 0.56, -0.95, 0.3, 0.3, 0.15, 'x', 20); m.c('krom', s * 0.64, -0.95, 0.3, 0.17, 0.03, 'x', 14); m.b('koyu', s * 0.56 - 0.1, -1.28, 0.58, s * 0.56 + 0.1, -0.62, 0.63); }
  m.tube('koyu', [[0, 0.1, 0.45], [0, 0.6, 0.42], [0, 1.0, 0.72], [0, 0.98, 1.0]], 0.045); m.b('siyah_deri', -0.17, 0.1, 0.8, 0.17, 0.62, 0.92, ' | bevel(sharp,0.04,2)'); m.b('bar_kirmizi', -0.13, 0.55, 0.62, 0.13, 0.92, 0.9, ' | bevel(sharp,0.05,2)'); m.b('koyu', -0.16, 0.3, 0.3, 0.16, 0.66, 0.6, ' | bevel(sharp,0.04,1)');
  m.c('siyah_deri', 0, 1.24, 0.3, 0.3, 0.12, 'x', 22); m.c('krom', 0, 1.24, 0.3, 0.18, 0.14, 'x', 14); for (const s of [-1, 1]) m.tube('krom', [[s * 0.09, 1.24, 0.3], [s * 0.09, 1.0, 1.02]], 0.022); m.p('bar_kirmizi', 'extrude2d([(1.0,0.56),(1.24,0.66),(1.5,0.5),(1.54,0.42),(1.22,0.58),(0.98,0.48)],-0.09,0.09) | rot(90,0,90)');
  m.tube('koyu', [[-0.36, 0.78, 1.08], [-0.2, 0.96, 1.06], [0.2, 0.96, 1.06], [0.36, 0.78, 1.08]], 0.02); m.c('ic_far', 0, 1.13, 0.92, 0.1, 0.06, 'y', 18); m.c('krom', 0, 1.08, 0.92, 0.12, 0.08, 'y', 18);
  // Tente: kırmızı-beyaz çizgili, kemerli
  for (const x of [-0.6, 0.6]) for (const y of [-1.45, 0.14]) m.tube('krom', [[x, y, 0.95], [x, y, 1.92]], 0.018);
  for (let i = 0; i < 7; i++) { const y0 = -1.6 + i * 0.27, y1 = y0 + 0.27; m.p(i % 2 ? 'bar_beyaz' : 'bar_kirmizi', `sheet([${[-0.72, -0.7, -0.4, 0, 0.4, 0.7, 0.72].map((x) => { const z = Math.abs(x) > 0.71 ? 1.76 : 1.94 + 0.14 * Math.cos((x / 0.7) * 1.57); return `[${pt([x, y0, z])},${pt([x, y1, z])}]`; }).join(',')}],t=0.015)`); }
  // Yük: karpuz ve renkli kasalar
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) m.s_(i % 2 ? 'karpuz_a' : 'karpuz_b', -0.38 + i * 0.38, -1.22 + j * 0.38, 0.8, 0.19, 0.2, 0.17, 12); for (let i = 0; i < 2; i++) m.s_('karpuz_a', -0.2 + i * 0.4, -1.05, 1.06, 0.18, 0.19, 0.16, 12);
  for (const [x, mt, d] of [[-0.31, 'kont_mavi', 'portakal'], [0.31, 'kont_yesil', 'domates']]) { m.b(mt, x - 0.28, -0.46, 0.6, x + 0.28, 0.12, 1.05, ' | bevel(sharp,0.02,1)'); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) m.s_(d, x - 0.2 + i * 0.13, -0.38 + j * 0.13, 1.07, 0.07, 0.07, 0.06, 8); }
};
// Üstüne çıkılan yeni araçlar (bulvar.glb): ölçüleri sim.ts UST ile aynıdır
V.oto3 = (m) => binek(m, 'ara_kirmizi');
V.oto4 = (m) => binek(m, 'ara_turkuaz', { hb: true });
V.kamyonet = (m) => { // Mavi kamyonet, kasası karpuz dolu; 4,8 m
  const W = 0.93;
  kes2(m, 'ara_mavi', [[0.42, 0.42], [2.2, 0.38], [2.36, 0.52], [2.36, 0.9], [2.24, 1.06], [1.62, 1.14], [1.14, 1.72], [0.98, 1.84], [0.5, 1.86], [0.42, 1.8]], -0.88, 0.88, 0.06); m.b('koyu', -0.6, -2.25, 0.34, 0.6, 2.1, 0.5);
  m.p('cam_arac', 'box(1.5,0.03,0.66) | rot(39.5,0,0) | move(0,1.415,1.43)'); m.b('cam_arac', -0.62, 0.4, 1.34, 0.62, 0.425, 1.72); for (const s of [-1, 1]) { m.p('cam_arac', `extrude2d([(0.56,1.2),(1.44,1.2),(1.06,1.68),(0.56,1.7)],${f(s > 0 ? 0.872 : -0.892)},${f(s > 0 ? 0.892 : -0.872)}) | rot(90,0,90)`); m.b('koyu', s * 0.99 - 0.08, 1.4, 1.16, s * 0.99 + 0.08, 1.5, 1.42, ' | bevel(sharp,0.03,1)'); m.b('bar_beyaz', s * 0.885 - 0.006, 0.45, 0.86, s * 0.885 + 0.006, 2.2, 0.93); m.c('koyu', s * 0.64, 2.36, 0.78, 0.15, 0.04, 'y', 18); m.c('ic_far', s * 0.64, 2.38, 0.78, 0.115, 0.04, 'y', 18); }
  m.b('koyu', -0.42, 2.34, 0.66, 0.42, 2.38, 0.9); for (let i = 0; i < 4; i++) m.b('krom', -0.4, 2.36, 0.68 + i * 0.055, 0.4, 2.39, 0.7 + i * 0.055); m.b('krom', -0.9, 2.3, 0.4, 0.9, 2.44, 0.54, ' | bevel(sharp,0.03,1)');
  // Kasa: boyalı ahşap yanlar, demir dikmeler
  m.b('ara_mavi', -W, -2.36, 0.68, W, 0.36, 0.8); for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) m.b(i === 1 ? 'bar_beyaz' : 'ara_mavi', s * W - 0.03, -2.36, 0.82 + i * 0.17, s * W + 0.03, 0.36, 0.97 + i * 0.17, ' | bevel(sharp,0.012,1)'); for (const y of [-2.3, -1.4, -0.5, 0.3]) m.b('koyu', s * (W + 0.035) - 0.015, y - 0.03, 0.76, s * (W + 0.035) + 0.015, y + 0.03, 1.36); }
  for (let i = 0; i < 3; i++) m.b(i === 1 ? 'bar_beyaz' : 'ara_mavi', -W, -2.4, 0.82 + i * 0.17, W, -2.34, 0.97 + i * 0.17, ' | bevel(sharp,0.012,1)'); m.b('ara_mavi', -W, 0.3, 0.8, W, 0.36, 1.42); for (const x of [-0.6, 0.6]) m.b('koyu', x - 0.03, -2.42, 0.76, x + 0.03, -2.39, 1.34);
  m.b('koyu', -0.92, -2.4, 0.46, 0.92, -2.3, 0.66); for (const s of [-1, 1]) { m.b('ic_stop', s * 0.72 - 0.15, -2.43, 0.5, s * 0.72 + 0.15, -2.38, 0.63); m.b('oto_sari', s * 0.48 - 0.07, -2.43, 0.5, s * 0.48 + 0.07, -2.38, 0.63); } m.b('beyaz_mat', -0.26, -2.42, 0.5, 0.26, -2.39, 0.62);
  for (let k = 0; k < 2; k++) for (let i = 0; i < 5 - k; i++) for (let j = 0; j < 7 - k; j++) { const q = 0.18 + m.rnd() * 0.02; m.s_(m.rnd() < 0.55 ? 'karpuz_a' : 'karpuz_b', (i - (4 - k) / 2) * 0.37 + (m.rnd() - 0.5) * 0.03, -2.1 + k * 0.18 + j * 0.37, 1.08 + k * 0.26, q, q * 1.08, q * 0.92, 11); }
  jant(m, -1.5, 0.82, 0.36); jant(m, 1.52, 0.82, 0.36);
};
V.traktor = (m) => { // Kırmızı traktör ve saman balyalı römork, 7,4 m
  // Römork
  const W = 0.98; m.b('trak_yesil', -W, -3.7, 0.72, W, -0.34, 0.84); for (const s of [-1, 1]) for (let i = 0; i < 2; i++) m.b(i ? 'serit_sari' : 'trak_yesil', s * W - 0.03, -3.7, 0.86 + i * 0.19, s * W + 0.03, -0.34, 1.03 + i * 0.19, ' | bevel(sharp,0.012,1)'); for (const y of [-3.7, -0.34]) for (let i = 0; i < 2; i++) m.b(i ? 'serit_sari' : 'trak_yesil', -W, y - 0.03, 0.86 + i * 0.19, W, y + 0.03, 1.03 + i * 0.19, ' | bevel(sharp,0.012,1)');
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const x = j ? 0.47 : -0.47, y = -3.28 + i * 0.84; m.p('saman', `box(0.9,0.8,0.72) | bevel(sharp,0.07,2) | move(${x},${f(y)},1.22)`); for (const d of [-0.2, 0.2]) m.p('bar_kirmizi', `box(0.92,0.022,0.745) | bevel(sharp,0.06,1) | move(${x},${f(y + d)},1.22)`); }
  m.b('koyu', -0.5, -3.5, 0.6, 0.5, -0.4, 0.72); m.b('koyu', -0.9, -3.76, 0.52, 0.9, -3.7, 0.7); for (const s of [-1, 1]) { m.b('ic_stop', s * 0.72 - 0.15, -3.79, 0.54, s * 0.72 + 0.15, -3.75, 0.68); m.lev('ic_stop', [[s * 0.32 - 0.1, 0.52], [s * 0.32 + 0.1, 0.52], [s * 0.32, 0.7]], -3.79, -3.76); } for (const y of [-2.7, -1.5]) jant(m, y, 0.82, 0.34); m.tube('koyu', [[0, -0.4, 0.62], [0, 0.2, 0.55]], 0.05);
  // Traktör
  for (const s of [-1, 1]) { m.c('siyah_deri', s * 0.76, 0.86, 0.72, 0.72, 0.36, 'x', 28); for (let i = 0; i < 18; i++) { const a = (i / 18) * 6.2832; m.p('siyah_deri', `box(0.38,0.09,0.07) | rot(${f((a * 180) / Math.PI)},0,0) | move(${s * 0.76},${f(0.86 + Math.cos(a) * 0.73)},${f(0.72 + Math.sin(a) * 0.73)})`); } m.c('serit_sari', s * 0.93, 0.86, 0.72, 0.4, 0.05, 'x', 22); m.c('koyu', s * 0.96, 0.86, 0.72, 0.13, 0.05, 'x', 12);
    m.c('siyah_deri', s * 0.68, 2.92, 0.42, 0.42, 0.24, 'x', 22); m.c('serit_sari', s * 0.81, 2.92, 0.42, 0.23, 0.04, 'x', 18);
    m.p('ara_kirmizi', `tube([(${f(s * 0.72)},0.02,1.06),(${f(s * 0.72)},0.28,1.4),(${f(s * 0.72)},0.86,1.54),(${f(s * 0.72)},1.4,1.36)],r=0.09)`); m.b('ara_kirmizi', s * 0.72 - 0.2, 0.3, 1.38, s * 0.72 + 0.2, 1.3, 1.5, ' | bevel(sharp,0.05,2)'); }
  m.b('koyu', -0.28, 0.2, 0.5, 0.28, 3.1, 0.86); kes2(m, 'ara_kirmizi', [[1.5, 0.84], [3.36, 0.8], [3.44, 0.92], [3.4, 1.22], [3.2, 1.34], [1.5, 1.4]], -0.36, 0.36, 0.06); m.b('koyu', -0.28, 3.4, 0.84, 0.28, 3.45, 1.2); for (const s of [-1, 1]) { m.c('ic_far', s * 0.2, 3.45, 1.08, 0.08, 0.05, 'y', 14); m.b('bar_beyaz', s * 0.365 - 0.006, 1.7, 1.08, s * 0.365 + 0.006, 3.2, 1.16); } m.c('koyu', 0.24, 2.35, 1.62, 0.045, 0.6, 'z', 12);
  m.b('siyah_deri', -0.27, 0.42, 0.96, 0.27, 0.92, 1.08, ' | bevel(sharp,0.04,2)'); m.b('siyah_deri', -0.27, 0.34, 1.06, 0.27, 0.45, 1.42, ' | bevel(sharp,0.04,2)'); m.p('koyu', 'torus(0.2,0.02) | rot(35,0,0) | move(0,1.34,1.42)');
  for (const x of [-0.56, 0.56]) for (const y of [0.12, 1.5]) m.tube('koyu', [[x, y, 1.3], [x, y, 1.95]], 0.025); m.b('bar_beyaz', -0.76, -0.1, 1.94, 0.76, 1.66, 2.04, ' | bevel(sharp,0.04,2)'); m.b('ic_ikaz', -0.07, 0.0, 2.04, 0.07, 0.12, 2.12);
};
V.kamyon = (m) => { // Brandalı kamyon, 9 m: üstü boydan boya koşulur
  const W = 1.02, d = (y0, y1) => { m.b('ara_kirmizi', -W, y0, 0.98, W, y1, 2.96, ' | bevel(sharp,0.05,2)'); };
  d(-4.5, 2.35); m.b('koyu', -0.6, -4.3, 0.62, 0.6, 4.1, 0.9); m.b('galvaniz', -W - 0.01, -4.52, 0.92, W + 0.01, 2.37, 1.04, ' | bevel(sharp,0.015,1)'); m.b('galvaniz', -W - 0.01, -4.52, 2.86, W + 0.01, 2.37, 2.97, ' | bevel(sharp,0.02,1)');
  for (const s of [-1, 1]) { for (let i = 0; i < 9; i++) { m.b('bar_beyaz', s * (W + 0.008) - 0.012, -4.1 + i * 0.76, 1.0, s * (W + 0.008) + 0.012, -4.04 + i * 0.76, 2.88); m.b('koyu', s * (W + 0.02) - 0.012, -4.1 + i * 0.76, 0.86, s * (W + 0.02) + 0.012, -4.04 + i * 0.76, 1.06); } m.b('bar_beyaz', s * (W + 0.004) - 0.008, -4.45, 1.7, s * (W + 0.004) + 0.008, 2.3, 2.14); }
  // Arka: iki kanat, kilit çubukları, kırmızı-beyaz uyarı şeritleri
  for (const s of [-1, 1]) { m.b('bar_beyaz', s * 0.5 - 0.47, -4.54, 1.1, s * 0.5 + 0.47, -4.49, 2.84, ' | bevel(sharp,0.02,1)'); for (const x of [0.2, 0.62]) { m.c('galvaniz', s * x, -4.57, 1.97, 0.02, 1.74, 'z', 8); m.b('galvaniz', s * x - 0.05, -4.6, 1.5, s * x + 0.05, -4.56, 1.56); } verevli(m, 'bar_kirmizi', 'serit_sari', s > 0 ? 0.04 : -0.96, s > 0 ? 0.96 : -0.04, 1.14, 1.42, -4.555, -4.535, 0.18, s); verevli(m, 'bar_kirmizi', 'serit_sari', s > 0 ? 0.04 : -0.96, s > 0 ? 0.96 : -0.04, 2.52, 2.8, -4.555, -4.535, 0.18, -s);
    m.b('ic_stop', s * 0.78 - 0.2, -4.58, 0.68, s * 0.78 + 0.2, -4.5, 0.84); m.b('oto_sari', s * 0.48 - 0.07, -4.58, 0.68, s * 0.48 + 0.07, -4.5, 0.84); m.b('koyu', s * 0.76 - 0.2, -3.9, 0.14, s * 0.76 + 0.2, -3.86, 0.6); }
  m.b('koyu', -0.98, -4.54, 0.62, 0.98, -4.46, 0.9); m.b('beyaz_mat', -0.26, -4.56, 0.7, 0.26, -4.53, 0.82);
  // Kabin
  kes2(m, 'bar_beyaz', [[2.5, 0.6], [4.32, 0.56], [4.46, 0.72], [4.46, 1.3], [4.28, 2.3], [4.0, 2.5], [2.5, 2.52]], -0.98, 0.98, 0.07); m.p('cam_arac', 'box(1.76,0.04,0.9) | rot(10,0,0) | move(0,4.385,1.83)'); m.b('ara_kirmizi', -0.985, 4.4, 0.98, 0.985, 4.475, 1.2); m.b('koyu', -0.6, 4.44, 0.68, 0.6, 4.49, 0.94); for (const s of [-1, 1]) { m.b('ic_far', s * 0.78 - 0.14, 4.44, 0.72, s * 0.78 + 0.14, 4.5, 0.9); m.b('cam_arac', s * 0.985 - 0.012, 3.1, 1.36, s * 0.985 + 0.012, 4.1, 2.2); m.tube('koyu', [[s * 0.96, 4.2, 2.1], [s * 1.14, 4.36, 2.1]], 0.025); m.b('koyu', s * 1.14 - 0.08, 4.3, 1.6, s * 1.14 + 0.08, 4.42, 2.1, ' | bevel(sharp,0.03,1)'); }
  for (const y of [-3.3, -2.4, 3.4]) jant(m, y, 0.88, 0.46, 8);
};
V.rampa = (m) => { // Araba taşıyan çekici: kasası yere inmiş, üstüne koşularak çıkılır; 8,6 m
  const Y0 = -4.3, Y1 = 1.72, Z0 = 0.07, Z1 = 2.02, z = (y) => Z0 + ((Z1 - Z0) * (y - Y0)) / (Y1 - Y0), a = (Math.atan2(Z1 - Z0, Y1 - Y0) * 180) / Math.PI;
  // Eğik tabla: açık gri sac, sarı ok işaretleri, kırmızı-beyaz kenar
  const tab = (mat, x0, x1, u0, u1, h0, h1) => { const y = Y0 + (Y1 - Y0) * ((u0 + u1) / 2), L = Math.hypot(Y1 - Y0, Z1 - Z0) * (u1 - u0); m.p(mat, `box(${f(x1 - x0)},${f(L)},${f(h1 - h0)}) | rot(${f(a)},0,0) | move(${f((x0 + x1) / 2)},${f(y)},${f(z(y) + (h0 + h1) / 2)})`); };
  tab('tabla', -0.98, 0.98, 0, 1, -0.09, 0); for (let i = 0; i < 24; i++) for (const s of [-1, 1]) tab(i % 2 ? 'bar_beyaz' : 'bar_kirmizi', s > 0 ? 0.9 : -1.02, s > 0 ? 1.02 : -0.9, i / 24, (i + 1) / 24, -0.12, 0.07);
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { const u = 0.08 + i * 0.155, y = Y0 + (Y1 - Y0) * u; m.p('serit_sari', `extrude2d([(0,0.34),(0,0.1),(${s * 0.62},-0.26),(${s * 0.62},-0.02)],0,0.014) | rot(${f(a)},0,0) | move(0,${f(y)},${f(z(y) + 0.004)})`); }
  // Şase, taşıyıcı ayaklar, tekerlekler
  m.b('koyu', -0.55, -1.5, 0.5, 0.55, 4.1, 0.72); for (const s of [-1, 1]) { for (const y of [-1.4, -0.3, 0.8, 1.55]) m.b('ara_turuncu', s * 0.86 - 0.05, y - 0.05, 0.6, s * 0.86 + 0.05, y + 0.05, z(y) - 0.06); m.b('ara_turuncu', s * 0.86 - 0.05, -1.5, 0.6, s * 0.86 + 0.05, 1.7, 0.74); m.tube('krom', [[s * 0.5, 1.2, 0.72], [s * 0.5, 0.2, z(0.2) - 0.1]], 0.05); }
  // Kabin: turuncu, tepesinde çakar
  kes2(m, 'ara_turuncu', [[1.9, 0.6], [4.1, 0.56], [4.26, 0.72], [4.26, 1.2], [3.98, 2.02], [3.74, 2.18], [1.9, 2.2]], -0.96, 0.96, 0.07); m.p('cam_arac', 'box(1.7,0.04,0.78) | rot(18.8,0,0) | move(0,4.13,1.62)'); m.b('cam_arac', -0.7, 1.875, 1.45, 0.7, 1.9, 1.98); m.b('bar_beyaz', -0.965, 4.2, 0.92, 0.965, 4.275, 1.1); m.b('koyu', -0.55, 4.24, 0.66, 0.55, 4.29, 0.88);
  for (const s of [-1, 1]) { m.b('ic_far', s * 0.76 - 0.13, 4.24, 0.68, s * 0.76 + 0.13, 4.3, 0.86); m.b('cam_arac', s * 0.965 - 0.012, 2.5, 1.26, s * 0.965 + 0.012, 3.7, 1.92); m.b('bar_beyaz', s * 0.968 - 0.008, 1.95, 0.92, s * 0.968 + 0.008, 4.1, 1.08); m.b('koyu', s * 1.08 - 0.08, 3.96, 1.4, s * 1.08 + 0.08, 4.06, 1.8, ' | bevel(sharp,0.03,1)'); m.b('ic_ikaz', s * 0.62 - 0.22, 2.06, 2.18, s * 0.62 + 0.22, 2.22, 2.3); m.b('ic_stop', s * 0.8 - 0.1, -2.66, 0.3, s * 0.8 + 0.1, -2.6, 0.44); }
  jant(m, -1.7, 0.84, 0.4, 6); jant(m, 3.2, 0.84, 0.42, 6);
};

const hepsi = {};
for (const [k, v] of Object.entries(X)) hepsi[`x_${k}`] = v;
for (const [k, v] of Object.entries(G)) hepsi[`g_${k}`] = v;
for (const [k, v] of Object.entries(A)) hepsi[`a_${k}`] = v;
for (const [k, v] of Object.entries(V)) hepsi[`v_${k}`] = v;
for (const [k, v] of Object.entries(Z)) hepsi[`z_${k}`] = v;
for (const [k, v] of Object.entries(S)) hepsi[`s_${k}`] = v;
for (const [k, v] of Object.entries(D)) hepsi[`d_${k}`] = v;
for (const [k, v] of Object.entries(B)) hepsi[`b_${k}`] = v;
for (const [k, v] of Object.entries(E)) hepsi[`e_${k}`] = v;
mkdirSync('sculta', { recursive: true }); mkdirSync('ara', { recursive: true });
const sec = process.argv.slice(3);
for (const [ad, kur] of Object.entries(hepsi)) {
  if (sec.length && !sec.some((q) => ad.startsWith(q))) continue;
  const m = new M(); kur(m);
  const kod = `# ${ad} (model.mjs üretir)\n${m.s.join('\n')}\n`;
  writeFileSync(`sculta/${ad}.sculta`, kod);
  const t = performance.now();
  try {
    const s = sculta.createSession ? await sculta.createSession() : null;
    let glb;
    if (s) { s.eval(kod, { strict: false }); glb = s.exportSceneBytes('glb'); } else glb = await sculta.exportMesh(kod, 'glb', { strict: false, scene: true });
    writeFileSync(`ara/${ad}.glb`, glb); console.log(ad.padEnd(12), String(m.n).padStart(4), 'parça', `${(glb.length / 1024).toFixed(0)} KB`.padStart(9), `${(performance.now() - t).toFixed(0)} ms`);
  } catch (e) { console.log('HATA', ad, String(e.message ?? e).slice(0, 400)); }
}
