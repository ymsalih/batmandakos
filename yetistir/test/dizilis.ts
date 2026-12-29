/**
 * Engel dizilişinin denetimi: `node test/dizilis.ts [koşu] [tur]` (tur verilmezse ilki)
 * Önce her bölümün geçilebildiğini (bölümler yol sonunda kısalabilir, her boyu ve her girişi denenir), sonra gerçek
 * koşularda her yerin hızını, giden araçların görünme payını ve hiçbir şeyin içinden geçmediğini, araç üstü payını ve üç ustalıkta 100 metredeki çarpmayı ölçer. Bir kural bozulursa hata koduyla çıkar.
 */
import { BOLUM, BOLUM_B, BULVAR, CARSI, DUZ, ILK, KISA, KURLAR, LANE_W, MOTORLU, SOKAKLAR, Sim, TAK, TUR_BOLUM, TUR_BOLUM_B, TUR_DUZ, UST, YURUR, bolumYol, bulus, kes, sokakta, ucY } from '../src/sim.ts';
import { Oyuncu } from './bot.ts';

let hata = 0;
for (const k of [...BOLUM.flat(), ...BULVAR.flat(), ...DUZ.flat(), ...ILK, ...CARSI, ...TUR_BOLUM.flat(), ...TUR_DUZ.flat(), ...KISA, TAK.join('|')]) {
  const b = k.split('|');
  if (b.length !== 3 || new Set(b.map((q) => q.length)).size !== 1 || /[^.zeDR=Ubo]/.test(b.join(''))) console.log('BOZUK BÖLÜM:', k), hata++;
  for (let n = Math.min(3, b[0].length); n <= b[0].length; n++)
    for (const l of [0, 1, 2]) if (!bolumYol(kes(k, n), l)) console.log('GEÇİLEMEZ BÖLÜM:', k, 'ilk', n), hata++;
}
for (const [ad, l] of Object.entries({ BOLUM_B: BOLUM_B.slice(2), TUR_BOLUM_B }))
  l.forEach((q, i) => { if (q.length < 3) console.log('BULVARDA AZ BÖLÜM:', ad, i, q.length), hata++; });

// Her engel tek bir yere özgüdür; ortak olan yalnız iki bulvarda giden araçlar ve rampadır (köprü Malabadi'nin parçasıdır)
const yeri = new Map<string, string>();
for (const [id, k] of Object.entries(KURLAR)) {
  if (id === 'kopru') continue;
  for (const o of new Set([...k.atla, ...k.egil, ...k.kac, ...k.arac.map(([a]) => a), k.yeni.ad])) {
    if (YURUR.includes(o)) {
      if (!MOTORLU.includes(id as never)) console.log('BULVAR DIŞINDA MOTORLU ARAÇ:', o, id), hata++;
      continue;
    }
    if (yeri.has(o)) console.log('ORTAK ENGEL:', o, yeri.get(o), id), hata++;
    yeri.set(o, id);
  }
}

const N = Number(process.argv[2] ?? 10);
const TUR = Number(process.argv[3] ?? 1);
const DT = 1 / 60;
const BOTLAR = [
  { ad: 'hatasız', tepki: 1, hata: 0 },
  { ad: 'alışan', tepki: 0.7, hata: 0.13 },
  { ad: 'yeni', tepki: 0.55, hata: 0.3 },
];
type Say = { m: number; t: number; ust: number; engel: number; carp: number[]; yol: number[] };
const say = new Map<string, Say>(SOKAKLAR.map((k) => [k.id, { m: 0, t: 0, ust: 0, engel: 0, carp: [0, 0, 0], yol: [0, 0, 0] }]));
const kapali: string[] = [];
const icice = new Set<string>();
const motorlu = new Set<string>();
/** Rampadan uçuşlar: hepsi, altından araç geçen ve o aracı tam aşamayan */
const uc = { hepsi: 0, arac: 0, degen: 0 };
/** Yerine göre giden araç görülen süre */
const akis = new Map<string, number>();
BOTLAR.forEach((bot, b) => {
  for (let tohum = 1; tohum <= N; tohum++) {
    // Güçler ölçümü bozmasın diye toplanmaz; koşan hiç yakalanmaz
    const g = new Sim(tohum, (TUR - 1) * SOKAKLAR.length);
    const o = new Oyuncu(bot, tohum);
    const oldu = new Set<number>();
    while (g.metre < 5850 && g.time < 600) {
      [g.sendeT, g.events.length] = [0, 0];
      g.guller = g.guller.filter((c) => !c.guc);
      o.oyna(g, DT);
      g.step(DT);
      for (const q of g.obs) if (YURUR.includes(q.kind) && !MOTORLU.includes(sokakta(q.s).sokak.id)) motorlu.add(`${q.kind} ${sokakta(q.s).sokak.id} ${tohum}`);
      const y = say.get(sokakta(g.s).sokak.id)!;
      y.yol[b] += g.speed * DT;
      y.carp[b] += g.events.filter((e) => e.t === 'carp').length;
      if (b) continue;
      for (const e of g.events) if (e.t === 'firla') {
        const r = g.obs.find((q) => q.uc && Math.abs(q.s + q.halfL - g.s) < 1)!;
        uc.hepsi++;
        if (!e.ust) continue;
        uc.arac++;
        const son = Math.max(...g.obs.filter((q) => q.x === r.x && q.kind === e.ust && bulus(q).s > g.s && bulus(q).s + bulus(q).halfL < g.s + r.uc! * 0.8).map((q) => bulus(q).s + bulus(q).halfL - g.s));
        if (ucY(son + 0.5, r.uc!) < UST[e.ust]![0][1] + 0.1) uc.degen++;
      }
      const gor = g.obs.filter((q) => q.s - g.s > 1 && q.s - g.s < 80);
      if (gor.some((q) => q.yol && q.yol.kalk <= g.s)) akis.set(sokakta(g.s).sokak.id, (akis.get(sokakta(g.s).sokak.id) ?? 0) + DT);
      // Giden araç, görünen hiçbir şeyin içinden geçmez
      if (Math.round(g.time * 60) % 6 === 0) for (const q of gor) if (q.yol) for (const k of gor) if (k !== q && !(k.yol && k.yol.kalk === q.yol.kalk) && Math.abs(k.x - q.x) < k.halfW + q.halfW - 0.1 && Math.abs(k.s - q.s) < k.halfL + q.halfL - 0.2) icice.add(`${q.kind}+${k.kind} ${sokakta(q.s).sokak.id} ${(k.s - q.s).toFixed(1)}`);
      [y.m, y.t, y.ust] = [y.m + g.speed * DT, y.t + DT, y.ust + (g.ustte ? DT : 0)];
      for (const q of g.obs) {
        if (oldu.has(q.id) || q.s > g.s) continue;
        oldu.add(q.id);
        y.engel++;
      }
      // Üç şerit birden, üstüne çıkılamayan engelle kapanmasın
      const dolu = (l: number) => g.obs.some((q) => q.top >= 1 && q.bottom < 0.9 && !UST[q.kind] && Math.abs(q.x - l * LANE_W) < q.halfW + 0.3 && Math.abs(q.s - g.s - 20) < q.halfL);
      if ([-1, 0, 1].every(dolu)) kapali.push(`tohum ${tohum} ${Math.round(g.metre)} m`);
    }
  }
});
console.log('yer         yürüyen    hız   100 m engel   araç üstünde   100 m çarpma: hatasız / alışan / yeni');
let [m, c] = [0, 0];
for (const [id, y] of say) {
  const p = (b: number) => ((100 * y.carp[b]) / Math.max(1, y.yol[b])).toFixed(2);
  console.log(id.padEnd(11), `akan %${((100 * (akis.get(id) ?? 0)) / y.t).toFixed(0)}`.padEnd(10), (y.m / y.t).toFixed(1).padStart(5), ((100 * y.engel) / y.m).toFixed(1).padStart(10), `%${((100 * y.ust) / y.t).toFixed(0)}`.padStart(14), ' '.repeat(20), `${p(0)} / ${p(1)} / ${p(2)}`);
  [m, c] = [m + y.yol[0], c + y.carp[0]];
}
console.log(`hatasız oyuncu 100 m'de ${((100 * c) / m).toFixed(3)} çarpma`);
if ((100 * c) / m > 0.25) console.log('Hatasız oyuncu çok çarpıyor: bir bölüm fazla sıkışık'), hata++;
console.log(`rampadan uçuş ${uc.hepsi}, altından araç geçen ${uc.arac}`);
if (uc.degen) console.log('UÇARKEN ARACA DEĞEN', uc.degen), hata++;
if (motorlu.size) console.log('BULVAR DIŞINDA MOTORLU ARAÇ', [...motorlu].slice(0, 6).join(', ')), hata++;
for (const [id, y] of say) if (MOTORLU.includes(id as never) && (akis.get(id) ?? 0) / y.t < 0.25) console.log('YOLDA GİDEN ARAÇ AZ:', id), hata++;
if (icice.size) console.log('İÇ İÇE GEÇEN', icice.size, [...icice].slice(0, 8).join(', ')), hata++;
if (kapali.length) console.log('KAPALI YOL', kapali.slice(0, 6).join(', ')), hata++;
process.exitCode = hata ? 1 : 0;
