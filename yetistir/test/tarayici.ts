/** Tarayıcıda (?debug) otomatik oyuncuyla ileri sarma: import('/test/tarayici.ts') → KUR(tohum), GIT(koşul) */
import { Oyuncu } from './bot.ts';
import type { Bot } from './bot.ts';
import type { Sim } from '../src/sim.ts';
const w = window as any;
w.DUR = true;
for (let i = 0; i < 200 && !w.game.view.hazir; i++) await new Promise((r) => setTimeout(r, 100));
// Arkadaki yerler de hazır olsun
while (!w.game.view.tam) {
  w.game.view.calis(50);
  await new Promise((r) => setTimeout(r));
}
let b: Oyuncu;
w.KUR = (seed: number, sokak = 0, bot: Bot = { ad: 'x', tepki: 1, hata: 0 }) => {
  w.game.start(seed, sokak);
  b = new Oyuncu(bot, seed);
};
w.GIT = (f: (g: Sim) => boolean, max = 9000) => {
  for (let i = 0; !f(w.game.sim) && i < max && w.game.state === 'oyun'; i++) {
    b.oyna(w.game.sim, 1 / 60);
    w.game.update(1 / 60);
  }
  document.getElementById('ucan')!.innerHTML = '';
  w.game.render();
  const g: Sim = w.game.sim;
  return { t: +g.time.toFixed(1), s: Math.round(g.s), can: g.can, ...g.sayi, tur: g.tur, durum: w.game.state, ...w.game.view.info };
};
export {};
