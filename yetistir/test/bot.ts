/** Otomatik oyuncu: hem denge ölçümünde (node) hem tarayıcı denemesinde kullanılır. */
import { LANE_W, Sim, UST, cikilir, mulberry32, ustte } from '../src/sim.ts';
import type { Ob } from '../src/sim.ts';

export interface Bot {
  ad: string;
  /** Tepki: engeli kaç saniye önceden görüp karar verir */
  tepki: number;
  /** Bir engelde donup kalma olasılığı */
  hata: number;
}

function lanePenalty(g: Sim, lane: number, obs: Ob[]): { cost: number; act: 'jump' | 'slide' | null; at: number } {
  let cost = 0;
  let act: 'jump' | 'slide' | null = null;
  /** Engele varış süresi (sn) */
  let at = 1e9;
  for (const o of obs) {
    const v = Math.max(4, g.speed - o.vs);
    const t = Math.max(0, (o.s - g.s) / v);
    const ox = o.varis ?? o.x;
    if (Math.abs(ox - lane * LANE_W) > o.halfW + 0.42) continue;
    const d = (o.s - o.halfL - g.s) / v;
    // Aracın üstündeysek ya da üstüne inebiliyorsak engel sayılmaz
    if (UST[o.kind] && g.y >= ustte(o, Math.min(g.s, o.s + o.halfL)) - 0.4) continue;
    // Rampaya ucundan, koşarak girilir
    if (o.kind === 'rampa' && g.s < o.s - o.halfL + 1) continue;
    if (o.top < 1 || cikilir(o)) {
      // Arabanın üstüne ancak yanı kapalıysa ya da altın varsa çıkılır
      if (cikilir(o)) cost += 0.5;
      cost += 0.3;
      if (d < at) [act, at] = ['jump', d];
    } else if (o.bottom > 0.9) {
      cost += 0.3;
      if (d < at) [act, at] = ['slide', d];
    } else cost += 5;
  }
  return { cost, act, at };
}

export class Oyuncu {
  private donuk = new Map<number, boolean>();
  private think = 0;
  private bot: Bot;
  private R: () => number;
  constructor(bot: Bot, seed: number) {
    this.bot = bot;
    this.R = mulberry32(seed * 7 + 13);
  }
  /** Oyuna gereken tuşa basar; adımı çağıran atar. */
  oyna(g: Sim, dt: number): void {
    if ((this.think -= dt) > 0) return;
    this.think = 0.05;
    const see = g.speed * this.bot.tepki;
    // Kilimde engel yoktur, yalnız havadakilere gider
    const obs = (g.ucuyor ? [] : g.obs).filter((o) => {
      const d = o.s - g.s;
      if (o.hit || d + o.halfL < 0 || d - o.halfL > see * (o.vs < 0 ? 1.4 : 1)) return false;
      if (!this.donuk.has(o.id)) this.donuk.set(o.id, this.R() < this.bot.hata);
      return !this.donuk.get(o.id);
    });
    const c3 = [-1, 0, 1].map((l) => {
      // Tehlike yoksa güllü şeridi, gücü olan şeridi seçer
      const gul = g.guller.filter((c) => !c.got && c.s > g.s && c.s < g.s + see && Math.abs(c.x - l * LANE_W) < 0.9);
      return lanePenalty(g, l, obs).cost - Math.min(0.6, gul.length * 0.12) - (gul.some((c) => c.guc) ? 1 : 0);
    });
    let hedef = g.lane;
    let bc = 1e9;
    for (const l of [-1, 0, 1]) {
      const c = c3[l + 1] + Math.abs(l - g.lane) * 0.25;
      if (c < bc) [bc, hedef] = [c, l];
    }
    // İki şerit ötesine giderken ortadaki şerit o an kapalıysa bekler
    let best = g.lane + Math.sign(hedef - g.lane);
    const dar = !g.ucuyor && g.obs.some((o) => !o.hit && o.top > 1 && o.bottom < 0.9 && !(UST[o.kind] && g.y >= ustte(o, g.s) - 0.4) && Math.abs(o.x - best * LANE_W) < o.halfW + 0.42 && o.s + o.halfL > g.s - 0.5 && o.s - o.halfL < g.s + (g.speed - o.vs) * 0.16);
    if (dar && (c3[g.lane + 1] < 5 || best !== hedef)) best = g.lane;
    if (best !== g.lane) g.press(best < g.lane ? 'left' : 'right');
    const me = lanePenalty(g, g.lane, obs);
    if (me.act === 'jump' && me.at < 0.2 && g.grounded) g.press('jump');
    else if (me.act === 'slide' && me.at < 0.16 && g.slideT < 0.15) g.press('slide');
  }
}
