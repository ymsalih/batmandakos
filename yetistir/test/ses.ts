/**
 * Sesleri bilgisayarda ölçer ve dinlenecek dosya yazar: node yetistir/test/ses.ts [klasör]
 * Perde doğruluğu, tepe, dönen seslerin dikişi ve her parçanın karışımında kırpılma.
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { agirlik, olcuBoyu, olcuSayisi, vurusHz, vuruslar, type Parca } from '../src/muzik.ts';
import { HZ, PERDE, tinilar } from '../src/tini.ts';

const kl = process.argv[2];
const T = new Map<string, Float32Array>();
const t0 = performance.now();
let bayt = 0;
for (const { ad, hz, v } of tinilar()) {
  T.set(ad, v);
  bayt += v.byteLength;
  const [m, r] = [v.reduce((a, x) => Math.max(a, Math.abs(x)), 0), Math.sqrt(v.reduce((a, x) => a + x * x, 0) / v.length)];
  if (!Number.isFinite(r) || m > 1) throw Error(`${ad}: bozuk ses (tepe ${m})`);
  if (hz !== HZ) {
    // Dikiş: son ile ilk örneğin farkı, sesin olağan adımından büyük olmamalı
    let adim = 0;
    for (let i = 1; i < v.length; i++) adim = Math.max(adim, Math.abs(v[i] - v[i - 1]));
    const dikis = Math.abs(v[0] - v[v.length - 1]);
    if (dikis > adim) throw Error(`${ad}: dikiş duyulur (${dikis.toFixed(3)} > ${adim.toFixed(3)})`);
  }
  if (kl && (hz !== HZ || /^(zilgit|bardak|tabla|konvoy|keklik|satir|mey|esaz|er)/.test(ad))) wav(ad, v, hz);
}
console.log(`${T.size} ses, ${(bayt / 1e6).toFixed(1)} MB bellek, ${Math.round(performance.now() - t0)} ms`);

/** Kendine benzerlikten temel perde */
const temel = (v: Float32Array, f: number) => {
  const [a, n] = [Math.round(0.3 * HZ), 6000];
  let [en, k] = [-1, 0];
  const s = (L: number) => {
    let t = 0;
    for (let i = 0; i < n; i++) t += v[a + i] * v[a + i + L];
    return t;
  };
  for (let L = Math.floor(HZ / f / 1.06); L <= Math.ceil((HZ / f) * 1.06); L++) if (s(L) > en) [en, k] = [s(L), L];
  const [x, y, z] = [s(k - 1), s(k), s(k + 1)];
  return HZ / (k + (x - z) / (2 * (x - 2 * y + z)));
};
for (const [c, l] of Object.entries(PERDE))
  console.log(c, l.map((f, i) => {
    const sent = 1200 * Math.log2(temel(T.get(`${c}${i}`)!, f) / f);
    if (Math.abs(sent) > 12) throw Error(`${c} ${f} Hz: ${sent.toFixed(0)} sent kaymış`);
    return `${sent.toFixed(1)}`;
  }).join(' '), 'sent');

function wav(ad: string, v: Float32Array, hz: number): void {
  const b = Buffer.alloc(44 + v.length * 2);
  b.write('RIFF', 0), b.writeUInt32LE(36 + v.length * 2, 4), b.write('WAVEfmt ', 8), b.writeUInt32LE(16, 16), b.writeUInt16LE(1, 20), b.writeUInt16LE(1, 22);
  b.writeUInt32LE(hz, 24), b.writeUInt32LE(hz * 2, 28), b.writeUInt16LE(2, 32), b.writeUInt16LE(16, 34), b.write('data', 36), b.writeUInt32LE(v.length * 2, 40);
  v.forEach((x, i) => b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, x)) * 32767), 44 + i * 2));
  writeFileSync(join(kl, `${ad}.wav`), b);
}
for (const [p, hiz] of [['menu', 10], ['carsi', 14], ['gulistan', 17], ['bulvar', 19], ['kir', 20], ['dag', 22], ['stat', 21], ['tarih', 23], ['halay', 18]] as [Parca, number][]) {
  const on = (agirlik(p) / vurusHz(hiz)) / 4;
  const N = p === 'carsi' ? 16 : Math.max(8, olcuSayisi(p));
  const O = olcuBoyu(p);
  const cik = new Float32Array(Math.ceil((N * O * on + 1.5) * HZ));
  let sayi = 0;
  for (let n = 0; n < N; n++)
    for (let a = 0; a < O; a++)
      for (const v of vuruslar(p, n, a, (hiz - 14) / 9)) {
        const s = T.get(v.ad);
        if (!s) throw Error(`${p}: ${v.ad} yok`);
        sayi++;
        const i0 = Math.max(0, Math.round(((n * O + a) * on + v.gec) * HZ));
        const son = v.boy ? Math.min(v.boy * on, s.length / HZ / v.hiz - 0.05) * HZ : Infinity;
        for (let i = 0; i * v.hiz < s.length - 1 && i0 + i < cik.length && i < son + 0.22 * HZ; i++) {
          const x = i * v.hiz;
          const k = Math.floor(x);
          cik[i0 + i] += v.g * (s[k] + (s[k + 1] - s[k]) * (x - k)) * (i > son ? Math.exp(-(i - son) / HZ / 0.035) : 1);
        }
      }
  const m = cik.reduce((t, x) => Math.max(t, Math.abs(x)), 0);
  const r = Math.sqrt(cik.reduce((t, x) => t + x * x, 0) / cik.length);
  console.log(`${p}: ${Math.round(vurusHz(hiz) * 60)} vuruş/dk, ${(N * O * on).toFixed(0)} sn, saniyede ${(sayi / (N * O * on)).toFixed(0)} ses, tepe ${m.toFixed(2)}, ortalama ${(20 * Math.log10(r)).toFixed(1)} dB`);
  if (kl) wav(`muzik_${p}`, cik.map((x) => x * (0.9 / Math.max(0.9, m))), HZ);
}
