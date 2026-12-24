/**
 * Zorluk ölçümü: `npm run yetistir:denge`
 * Farklı ustalıkta otomatik oyuncular oyunu çok kez oynar; koşu süresi, gül sayısı ve bitiş sebebi raporlanır.
 */
import { Sim } from '../src/sim.ts';
import { Oyuncu } from './bot.ts';
import type { Bot } from './bot.ts';

/** `denge.ts 100 3 4`: koşu 5. sokaktan (Turgut Özal) başlar */
const sokak = Number(process.argv[4] ?? 0);
function oyna(seed: number, bot: Bot, maxT = 600): Sim {
  const g = new Sim(seed, sokak);
  const o = new Oyuncu(bot, seed);
  const dt = 1 / 60;
  while (!g.over && g.time < maxT) {
    g.events.length = 0;
    o.oyna(g, dt);
    g.step(dt);
  }
  return g;
}

const med = (a: number[]) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];
const N = Number(process.argv[2] ?? 200);
const botlar: Bot[] = [
  { ad: 'Hiç dokunmayan', tepki: 0, hata: 1 },
  { ad: 'İlk kez oynayan', tepki: 0.55, hata: 0.3 },
  { ad: 'Alışan', tepki: 0.7, hata: 0.13 },
  { ad: 'İyi', tepki: 0.85, hata: 0.05 },
  { ad: 'Hatasız', tepki: 1.0, hata: 0 },
];
console.log('oyuncu            süre(ortanca)  %10–%90          metre     gül   heykele varan   parka  600 sn dolan   en çok neye çarpıp bitti');
// `denge.ts 100 3` yalnız 3. oyuncuyu ölçer (paralel çalıştırmak için)
const tek = Number(process.argv[3] ?? -1);
for (const b of botlar.filter((_, i) => tek < 0 || i === tek)) {
  const r = Array.from({ length: N }, (_, i) => oyna(i + 1, b));
  const t = r.map((g) => g.time).sort((x, y) => x - y);
  const pc = (f: (g: Sim) => boolean) => `${Math.round((100 * r.filter(f).length) / N)}%`.padStart(5);
  const son: Record<string, number> = {};
  for (const g of r) if (g.over) son[g.sonKind] = (son[g.sonKind] ?? 0) + 1;
  console.log(
    b.ad.padEnd(17),
    `${med(t).toFixed(0)} sn`.padStart(8),
    `${t[Math.floor(N * 0.1)].toFixed(0)}–${t[Math.floor(N * 0.9)].toFixed(0)} sn`.padStart(16),
    String(Math.round(med(r.map((g) => g.metre)))).padStart(9),
    String(med(r.map((g) => g.toplam))).padStart(8),
    pc((g) => g.heykel > 0).padStart(12),
    pc((g) => g.tur > 1).padStart(8),
    pc((g) => !g.over).padStart(13),
    '  ' + Object.entries(son).sort((x, y) => y[1] - x[1]).slice(0, 5).map(([k, n]) => `${k} ${n}`).join(', '),
  );
}
