/**
 * Engeller seçiliyor mu? Tarayıcıda (?debug): import('/test/engel.ts') → ENGEL(sokak) her engeli kendi yerinde, koşanın
 * gözünden çizer; arkasındaki boş görüntüyle renk farkını (Lab, 20 altı zor seçilir) yazar. SAYFA([sokak, …]) hepsini yan yana koyar.
 * KARISIK([sokak, …]) her engelin yanına o yerde toplanan malı dizer ve ikisinin renk ortaklığını (%) yazar; 25 üstü karışır.
 */
import './tarayici.ts';
import { GEZI_KUR, LANE_W, SOKAKLAR, araclar } from '../src/sim.ts';
import type { Kind, Mal } from '../src/sim.ts';
const w = window as any;
const YER: Record<string, [number, Kind[]]> = {
  elma: [120, []], carsi: [120, []], gulistan: [334, []], ata: [150, []], ozal: [200, []], istiklal: [150, []], batiraman: [60, []], stadyum: [450, []], site: [200, []], kira: [200, []], malabadi: [120, []], hasankeyf: [200, []],
};
const lab = (r: number, g: number, b: number): number[] => {
  const [R, G, B] = [r, g, b].map((v) => ((v /= 255) > 0.04045 ? ((v + 0.055) / 1.055) ** 2.4 : v / 12.92));
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const [x, y, z] = [f((0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.9505), f(0.2126 * R + 0.7152 * G + 0.0722 * B), f((0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.089)];
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
};
const T = { en: 300, boy: 270 };
const kare = document.createElement('canvas');
const oku = (x: number, y: number, en: number, boy: number) => {
  const c = kare.getContext('2d', { willReadFrequently: true })!;
  [kare.width, kare.height] = [T.en, T.boy];
  w.game.render();
  c.drawImage(w.game.view.renderer.domElement, x, y, en, boy, 0, 0, T.en, T.boy);
  return c.getImageData(0, 0, T.en, T.boy);
};
/** Bir sokağın engelleri: [ad, fark, görüntü] */
w.ENGEL = (id: string, kinds: Kind[], uzak = 17): [string, number, ImageData][] => {
  const i = SOKAKLAR.findIndex((k) => k.id === id);
  w.KUR(4, i);
  const g = w.game.sim;
  const s0 = g.s;
  w.GIT((s: any) => ((s.sendeT = 0), (s.over = false), (s.inv = 0), s.s - s0 >= YER[id][0]));
  const v = w.game.view;
  const cv = v.renderer.domElement;
  const [en, boy] = [cv.width, cv.height];
  // Koşanın önündeki orta bölge
  const k = Math.min(en, boy * 0.62);
  const kes = [(en - k) / 2, boy * 0.24, k, k * (T.boy / T.en)] as const;
  const ayak = g.s;
  const cek = (kind?: Kind) => {
    g.obs = [];
    g.guller = [];
    g.s = ayak;
    if (kind) {
      const o = g.ob(kind, ayak + uzak, 0);
      o.s += o.halfL;
      o.x = kind === 'halay' ? LANE_W / 2 : 0;
    }
    g.sendeT = 0;
    v.player.visible = false;
    v.engeller(g, 0);
    v.topla(g);
    v.player.visible = false;
    return oku(...kes);
  };
  cek();
  const bos = cek();
  return kinds.map((kind) => {
    cek(kind);
    const d = cek(kind);
    let [t, n] = [0, 0];
    for (let q = 0; q < d.data.length; q += 4) {
      const [a, b] = [d.data, bos.data];
      if (Math.abs(a[q] - b[q]) + Math.abs(a[q + 1] - b[q + 1]) + Math.abs(a[q + 2] - b[q + 2]) < 18) continue;
      const [e, f] = [lab(a[q], a[q + 1], a[q + 2]), lab(b[q], b[q + 1], b[q + 2])];
      t += Math.hypot(e[0] - f[0], e[1] - f[1], e[2] - f[2]);
      n++;
    }
    return [`${id} ${kind}`, n ? +(t / n).toFixed(0) : 0, d];
  });
};
export const ENGELLER: Record<string, Kind[]> = {
  elma: ['tabure', 'meyve', 'cuval', 'triportor', 'bidon', 'sucuk', 'merdiven', 'araba', 'hamal', 'cekcek', 'kedi'],
  carsi: ['tabure', 'meyve', 'cuval', 'triportor', 'karpuz', 'ortu', 'hali', 'tezgah', 'araba', 'hamal', 'motor'],
  gulistan: ['tabure', 'meyve', 'plasbar', 'koni', 'branda', 'boybar', 'konteyner', 'moloz', 'triportor', 'hali', 'cam', 'tezgah', 'araba', 'baloncu', 'motor'],
  ata: ['plasbar', 'koni', 'boybar', 'kamyonet', 'kamyon', 'rampa', 'alcakpano', 'askipano', 'takpano', 'oto', 'dolmus', 'otobus', 'kurye'],
  ...Object.fromEntries(Object.entries(GEZI_KUR).map(([k, q]) => [k, [...new Set([...q!.alcak, ...q!.asili, ...q!.engel, ...(q!.hayvan ? [q!.hayvan] : []), ...araclar(k as 'kira', 100)])]])),
};
const MAL: Record<string, Mal[]> = { elma: ['peynir', 'iskembe'], carsi: ['portakal'], gulistan: ['gul'], ata: ['altin'], ozal: ['altin'], batiraman: ['atki'], stadyum: ['top'] };
/** Rengin payı: Lab kutuları (parlaklık 25, renk 16 basamak) */
const dagilim = (a: ImageData, bos: ImageData): Map<string, number> => {
  const m = new Map<string, number>();
  let n = 0;
  for (let q = 0; q < a.data.length; q += 4) {
    const [d, b] = [a.data, bos.data];
    if (Math.abs(d[q] - b[q]) + Math.abs(d[q + 1] - b[q + 1]) + Math.abs(d[q + 2] - b[q + 2]) < 40) continue;
    const [l, u, v] = lab(d[q], d[q + 1], d[q + 2]);
    const k = [Math.round(l / 25), Math.round(u / 16), Math.round(v / 16)].join();
    m.set(k, (m.get(k) ?? 0) + 1);
    n++;
  }
  for (const [k, v] of m) m.set(k, v / n);
  return m;
};
w.KARISIK = (idler: string[], sutun = 6, uzak = 15) => {
  const l = idler.flatMap((id) => {
    w.ENGEL(id, [], uzak);
    const g = w.game.sim;
    const v = w.game.view;
    const cv = v.renderer.domElement;
    const [en, boy] = [cv.width, cv.height];
    const k = Math.min(en, boy * 0.62);
    const kes = [(en - k) / 2, boy * 0.24, k, k * (T.boy / T.en)] as const;
    const ayak = g.s;
    return (MAL[id] ?? [GEZI_KUR[id as 'kira']!.mal]).flatMap((mal) => {
      const cek = (kind?: Kind, dizi = false) => {
        [g.obs, g.guller, g.s, g.sendeT] = [[], [], ayak, 0];
        if (kind) {
          const o = g.ob(kind, ayak + uzak, 0);
          o.s += o.halfL;
          o.x = kind === 'halay' ? LANE_W / 2 : 0;
        }
        if (dizi) g.guller = [0, 2.4, 4.8, 7.2].map((q) => ({ s: ayak + uzak - 5 + q, x: -LANE_W, y: 0.7, got: false, mal }));
        v.engeller(g, 0);
        v.topla(g);
        v.player.visible = false;
        return oku(...kes);
      };
      cek();
      const bos = cek();
      const m = dagilim(cek(undefined, true), bos);
      return ENGELLER[id].map((kind): [string, number, ImageData] => {
        cek(kind);
        const e = dagilim(cek(kind), bos);
        let t = 0;
        for (const [q, a] of m) t += Math.min(a, e.get(q) ?? 0);
        return [`${mal} / ${kind}`, Math.round(t * 100), cek(kind, true)];
      });
    });
  });
  return ciz(l, sutun, (f) => f > 25);
};
w.SAYFA = (idler: string[], sutun = 6, uzak = 17) => ciz(idler.flatMap((id) => w.ENGEL(id, ENGELLER[id], uzak) as [string, number, ImageData][]), sutun, (f) => f < 20);
const ciz = (l: [string, number, ImageData][], sutun: number, kotu: (f: number) => boolean) => {
  document.getElementById('izg')?.remove();
  const cv = document.createElement('canvas');
  cv.id = 'izg';
  [cv.width, cv.height] = [T.en * sutun, (T.boy + 26) * Math.ceil(l.length / sutun)];
  cv.style.cssText = 'position:fixed;inset:0;z-index:9999;width:100vw;height:100vh;object-fit:contain;background:#111';
  document.body.append(cv);
  const c = cv.getContext('2d')!;
  c.font = '700 19px sans-serif';
  l.forEach(([ad, f, d], i) => {
    const [x, y] = [(i % sutun) * T.en, Math.floor(i / sutun) * (T.boy + 26)];
    c.putImageData(d, x, y + 26);
    c.fillStyle = kotu(f) ? '#ff6a5a' : '#fff';
    c.fillText(`${ad}  ${f}`, x + 6, y + 19);
  });
  return l.map(([a, f]) => `${a} ${f}`).join(', ');
};

