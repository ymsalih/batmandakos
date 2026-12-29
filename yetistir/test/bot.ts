/** Otomatik oyuncu: hem denge ölçümünde (node) hem tarayıcı denemesinde kullanılır. */
import { LANE_W, Sim, UST, bulus, cikilir, mulberry32, rampaMi, ustte } from '../src/sim.ts';
import type { Ob } from '../src/sim.ts';

export interface Bot {
  ad: string;
  /** Tepki: engeli kaç saniye önceden görüp karar verir */
  tepki: number;
  /** Bir engelde donup kalma olasılığı */
  hata: number;
}

/** Koşulan şeritte sıradaki iş: ne yapılacağı ve engele kaç saniye kaldığı */
function sirada(g: Sim, obs: Ob[]): { act: 'jump' | 'slide' | null; at: number } {
  let [act, at]: ['jump' | 'slide' | null, number] = [null, 1e9];
  for (const o of obs) {
    if (Math.abs(o.x - g.lane * LANE_W) > o.halfW + 0.42) continue;
    const d = (o.s - o.halfL - g.s) / Math.max(4, g.speed);
    // Aracın üstündeysek ya da üstüne inebiliyorsak engel sayılmaz; rampaya ucundan, koşarak girilir
    if (UST[o.kind] && g.y >= ustte(o, Math.min(g.s, o.s + o.halfL)) - 0.4) continue;
    if (rampaMi(o) && g.s < o.s - o.halfL + 1) continue;
    if (d < at && (o.top < 1 || cikilir(o))) [act, at] = ['jump', d];
    else if (d < at && o.bottom > 0.9) [act, at] = ['slide', d];
  }
  return { act, at };
}

/** Kuyrukların ve rampaların arasında ileriye bakarak yol seçer: her şeritte yerden ve araçların üstünden giden hâl ayrı tutulur */
function planla(g: Sim, obs: Ob[], ufuk: number): { yon: number; atla: boolean } {
  const ADIM = 1.5;
  const n = Math.ceil(ufuk / ADIM);
  // hücre: 0 boş, 1 zıpla ya da eğil, 2 kapalı, 3 araç, 4 rampa
  const h = [-1, 0, 1].map((l) => {
    const r = new Uint8Array(n + 1);
    for (const o of obs) {
      if (Math.abs(o.x - l * LANE_W) > o.halfW + 0.4) continue;
      const k = rampaMi(o) ? 4 : UST[o.kind] ? 3 : o.top < 1 || o.bottom > 0.9 ? 1 : 2;
      for (let i = Math.max(0, Math.floor((o.s - o.halfL - 0.4 - g.s) / ADIM)); i <= Math.min(n, Math.floor((o.s + o.halfL + 0.4 - g.s) / ADIM)); i++) r[i] = Math.max(r[i], k);
    }
    return r;
  });
  const altin = [-1, 0, 1].map((l) => g.guller.filter((c) => !c.got && (c.yol?.bul ?? c.s) > g.s + 2 && (c.yol?.bul ?? c.s) < g.s + ufuk && Math.abs(c.x - l * LANE_W) < 0.9));
  // hâl: şerit × (0 yerde, 1 üstte); değer: bedel ve ilk şerit değişimi
  type H = { m: number; ilk: number; son: number } | null;
  let hal: H[] = Array(6).fill(null);
  hal[(g.lane + 1) * 2 + (g.ustte || g.y > 1.9 ? 1 : 0)] = { m: 0, ilk: 0, son: -9 };
  const HAVA = Math.floor((g.speed * 0.6) / ADIM);
  for (let i = 1; i <= n; i++) {
    const y: H[] = Array(6).fill(null);
    const koy = (k: number, m: number, q: NonNullable<H>, d: number) => {
      if (!y[k] || y[k]!.m > m) y[k] = { m, ilk: q.ilk || (d && !q.ilk ? d : 0), son: d ? i : q.son };
    };
    hal.forEach((q, k) => {
      if (!q) return;
      const [l, u] = [k >> 1, k & 1];
      for (const d of [0, -1, 1]) {
        const t = l + d;
        if (t < 0 || t > 2 || (d && i - q.son < 3)) continue;
        const c = h[t][i];
        // Zıplanacak ya da eğilinecek yerin dibinde şerit değiştirilmez
        const dip = d && [...h[t].slice(i, i + Math.ceil((g.speed * 0.32) / ADIM))].some((w) => w === 1) ? 4 : 0;
        const a = q.m + (d ? 0.3 + dip + 0.02 * i : 0) + (i === n ? -0.02 * altin[t].length : 0);
        if (u) {
          // Önünde yakın bir araç varsa boşluğun üstünden atlanır
          const uste = c >= 3 || [...h[t].slice(i, i + HAVA)].some((w) => w >= 3);
          if (uste && !(d && h[l][i] === 2)) koy(t * 2 + 1, a, q, d);
          else if (c < 2) koy(t * 2, a + 0.3 + c, q, d);
          else koy(t * 2, a + 30, q, d);
        } else if (c === 4) koy(t * 2 + 1, a + (!d && h[t][i - 1] === 4 ? 0 : h[t][i - 1] >= 2 ? 30 : 0), q, d);
        else koy(t * 2, a + (c === 1 ? 0.3 : c ? 30 : 0) + (d && h[t][i - 1] >= 2 ? 30 : 0), q, d);
      }
    });
    hal = y;
  }
  const en = hal.filter((q): q is NonNullable<H> => !!q).reduce((a, q) => (q.m < a.m ? q : a));
  // Kuyruğun ucuna gelince, önde bir kuyruk daha varsa zıplanır
  const r = h[g.lane + 1];
  const uc = Math.ceil((g.speed * 0.1) / ADIM);
  const atla = !!g.ustte && r[uc] < 3 && [...r.slice(uc, uc + HAVA + 1)].some((w) => w >= 3);
  return { yon: en.ilk, atla };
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
    // Giden araç, koşanın onunla karşılaşacağı yerde sayılır: göz de öyle kestirir
    const hepsi = g.obs.map((o) => (o.yol ? { ...o, ...bulus(o) } : o));
    // Kilimde engel yoktur, yalnız havadakilere gider
    const obs = (g.ucuyor ? [] : hepsi).filter((o) => {
      const d = o.s - g.s;
      if (o.hit || d + o.halfL < 0 || d - o.halfL > see * 2.4) return false;
      if (d - o.halfL <= see && !this.donuk.has(o.id)) {
        // Kuyruk tek engeldir: başı görüldüyse arkası da görülür
        const once = UST[o.kind] ? hepsi.find((k) => k !== o && UST[k.kind] && k.x === o.x && Math.abs(o.s - o.halfL - k.s - k.halfL) < 1.5) : undefined;
        this.donuk.set(o.id, once ? !!this.donuk.get(once.id) : this.R() < this.bot.hata);
      }
      return !this.donuk.get(o.id);
    });
    const { yon, atla } = planla(g, obs, see * 2.4);
    const t = g.lane + yon;
    // Yanı doluysa bekler
    const yanDolu = yon && hepsi.some((o) => !o.hit && o.top > 1 && o.bottom < 0.9 && !(UST[o.kind] && g.y >= ustte(o, g.s) - (g.ustte ? 0.9 : 0.35)) && Math.abs(o.x - t * LANE_W) < o.halfW + 0.3 && o.s + o.halfL > g.s - 0.4 && o.s - o.halfL < g.s + g.speed * 0.13 && !(rampaMi(o) && g.s < o.s - o.halfL + 1));
    const me = sirada(g, obs.filter((o) => o.s - o.halfL - g.s < see));
    if ((atla || (me.act === 'jump' && me.at < 0.24)) && g.grounded) g.press('jump');
    else if (me.act === 'slide' && me.at < 0.2 && g.slideT < 0.15) g.press('slide');
    else if (yon && !yanDolu) g.press(yon < 0 ? 'left' : 'right');
  }
}
