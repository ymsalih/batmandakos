/**
 * Engel dizilişinin denetimi: `node test/dizilis.ts [koşu]`
 * Önce her kalıbın geçilebildiğini, sonra gerçek koşularda sıraların arasını, son anda yer değiştiren engeli ve
 * ilerledikçe değişen zorluğu ölçer. Bir kural bozulursa hata koduyla çıkar.
 */
import { AYAR, KALIP, LANE_W, Sim, UST, gecit } from '../src/sim.ts';
import { Oyuncu } from './bot.ts';

let hata = 0;
for (const l of KALIP)
  for (const k of l) {
    const r = k.split('|');
    if (r.some((q) => q.length !== 3) || ![0, 1, 2].every((b) => gecit(r, b))) console.log('GEÇİLEMEZ:', k), hata++;
  }

const N = Number(process.argv[2] ?? 40);
const DT = 1 / 60;
const BANT = [0, 300, 600, 1200, 1800, 2400, 3100, 4000, 4900, 5900];
const bant = (m: number) => BANT.findIndex((b, i) => m >= b && m < (BANT[i + 1] ?? 1e9));
const bos = () => BANT.map(() => [] as number[]);
const [ara, hiz] = [bos(), bos()];
const [kayan, kapali, carpma, metre] = [1, 2, 3, 4].map(() => BANT.map(() => 0));
const [engel, siralar] = [1, 2].map(() => BANT.map(() => 0));
const kapaliOrnek: string[] = [];

for (let tohum = 1; tohum <= N; tohum++) {
  // Güçler ölçümü bozmasın diye toplanmaz; koşan hiç yakalanmaz
  const g = new Sim(tohum, 0);
  const o = new Oyuncu({ ad: '', tepki: 1, hata: 0 }, tohum);
  const ilk = new Map<number, number>();
  const oldu = new Set<number>();
  const sira: { t: number; s: number; son: number; e: { l: number[]; sert: boolean; is: string; kind: string }[] }[] = [];
  while (g.metre < 5850 && g.time < 600) {
    [g.sendeT, g.events.length] = [0, 0];
    g.guller = g.guller.filter((c) => !c.guc);
    o.oyna(g, DT);
    g.step(DT);
    const b = bant(g.metre);
    hiz[b].push(g.speed);
    for (const q of g.obs) {
      const kala = (q.s - q.halfL - g.s) / Math.max(3, g.speed - q.vs);
      if (kala < 1 && !ilk.has(q.id)) ilk.set(q.id, q.x);
      if (kala > 0 || oldu.has(q.id)) continue;
      oldu.add(q.id);
      engel[b]++;
      if (Math.abs(q.x - ilk.get(q.id)!) > 0.5) kayan[b]++;
      const e = { l: [-1, 0, 1].filter((l) => Math.abs(q.x - l * LANE_W) < q.halfW + 0.34), sert: q.top >= 1 && q.bottom < 0.9 && !UST[q.kind], is: q.top < 1 ? 'z' : 'e', kind: q.kind };
      // Pano, havuz, pano: ortada tek bir uzun engel gibidir
      const cik = q.kind === 'pano' || q.kind === 'havuz' ? g.time + 0.8 : g.time + (2 * q.halfL) / Math.max(3, g.speed - q.vs);
      const s = sira[sira.length - 1];
      // Aynı takımın (araç konvoyu, pano ve havuz) parçaları tek iştir
      if (s && (g.time - s.t < 0.22 || (g.time < s.son && (UST[q.kind] || q.kind === 'havuz' || q.kind === 'pano')))) [s.son, s.e] = [Math.max(s.son, cik), [...s.e, e]];
      else sira.push({ t: g.time, s: g.metre, son: cik, e: [e] });
    }
  }
  sira.forEach((r, i) => {
    const b = bant(r.s);
    siralar[b]++;
    if ([-1, 0, 1].every((l) => r.e.some((e) => e.sert && e.l.includes(l)) || new Set(r.e.filter((e) => !e.sert && !UST[e.kind as 'oto'] && e.l.includes(l)).map((e) => e.is)).size > 1)) {
      kapali[b]++;
      if (kapaliOrnek.length < 6) kapaliOrnek.push(`tohum ${tohum} ${Math.round(r.s)} m: ${r.e.map((e) => e.kind + e.l).join(' ')}`);
    }
    if (i) ara[b].push(r.t - sira[i - 1].t);
  });
}
// Yeni oyuncu 100 metrede kaç kez çarpıyor: zorluk eğrisi
for (let tohum = 1; tohum <= N * 2; tohum++) {
  const g = new Sim(tohum, 0);
  const o = new Oyuncu({ ad: '', tepki: 0.6, hata: 0.2 }, tohum);
  while (g.metre < 5850 && g.time < 600) {
    [g.sendeT, g.events.length] = [0, 0];
    const b = bant(g.metre);
    metre[b] += g.speed * DT;
    o.oyna(g, DT);
    g.step(DT);
    carpma[b] += g.events.filter((e) => e.t === 'carp').length;
  }
}
const pay = (a: number[], p: number) => ([...a].sort((x, y) => x - y)[Math.floor(a.length * p)] ?? 0).toFixed(2);
console.log('metre        hız   sıra arası (sn) %5 / ortanca / %95   yarım sn altı   son anda kayan   kapalı sıra   100 m çarpma');
BANT.forEach((b, i) => {
  if (!ara[i].length) return;
  const y = (n: number, t: number) => `${((100 * n) / t).toFixed(1)}%`.padStart(6);
  console.log(`${b}–${BANT[i + 1] ?? ''}`.padEnd(12), pay(hiz[i], 0.5), `   ${pay(ara[i], 0.05)} / ${pay(ara[i], 0.5)} / ${pay(ara[i], 0.95)}`.padEnd(36), y(ara[i].filter((a) => a < 0.5).length, ara[i].length), '        ', y(kayan[i], engel[i]), '       ', y(kapali[i], siralar[i]), '      ', ((100 * carpma[i]) / metre[i]).toFixed(2));
});
if (kapaliOrnek.length) console.log(kapaliOrnek.join('\n')), hata++;
if (kayan.some((k, i) => k / Math.max(1, engel[i]) > 0.01)) console.log('Son saniyede yer değiştiren engel var, yerles:', AYAR.yerles), hata++;
process.exitCode = hata ? 1 : 0;
