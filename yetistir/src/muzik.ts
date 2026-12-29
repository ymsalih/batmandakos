/**
 * Oyunun müziği: ezgiler bu oyun için yazıldı, kimsenin kaydı ya da türküsü değildir. Sesler tini.ts'ten gelir.
 * Çalgı ve ritim yörenindir: çarşıda davulla bağlama, sonra zurna (govend, iki dörtlük); Gülistan'da erbane ile on zamanlı aksak;
 * bulvarda düğün: elektro bağlama, davul, el çırpma (çepik); parkta erbane; Kıra Dağı'nda altı zamanlı bılur; stadyumda tribün davulu
 * ile zurna; Malabadi ve Hasankeyf'te mey, uzun hava gibi yüksekten başlayıp iner. Davulun vuruşu koşanın adımıyla aynı hızdadır.
 */
import { PERDE } from './tini.ts';

export type Parca = 'carsi' | 'gulistan' | 'bulvar' | 'kir' | 'dag' | 'stat' | 'tarih' | 'halay' | 'menu';
export interface Vurus {
  ad: string;
  /** Çalma hızı (perde) */
  hiz: number;
  g: number;
  /** Kaç on altılık sürer; 0: kendi kendine söner */
  boy: number;
  /** Vuruşun içinde ne kadar gecikir (sn) */
  gec: number;
}

const RE = 293.66;
/** Yedi perdenin koma ayarı (sent). Hüseyni: ikinci ve altıncı perde tam arada durur, piyanoda yoktur */
const MAKAM = { huseyni: [0, 155, 300, 500, 700, 860, 1000], hicaz: [0, 105, 390, 500, 700, 800, 1000] };
export const perde = (d: number, m: keyof typeof MAKAM = 'huseyni'): number => RE * 2 ** ((MAKAM[m][((d % 7) + 7) % 7] + 1200 * Math.floor(d / 7)) / 1200);

/** Ezgi: her satır bir ölçü (16 adım; aksakta 20, altı zamanlıda 12), "perde:kaç on altılık"; "." sus */
const E = {
carsi: ['4 4 3 4 5:2 4:2 3 3 2 3 4:4', '4 4 3 4 5:2 4:2 3 2 1 2 0:4', '2 2 1 2 3:2 2:2 1 1 0 1 2:4', '3 3 2 1 2:2 1:2 0 1 0 -1 0:4', '7:2 6 5 6:2 5 4 5 4 3 4 5:4', '6:2 5 4 5:2 4 3 4 3 2 3 4:4', '4 5 4 3 4 3 2 1 3 2 1 0 2:4', '3 2 1 2 1:2 0:2 0 1 0 -1 0:4'],
  // 3+2+2+3
  gulistan: ['4:2 5 4 3:2 4:4 3:2 2:2 3:2 2 1 2:2', '3:2 4 3 2:2 3:4 2:2 1:2 2:2 1 0 1:2', '0:2 1:2 2:2 4:4 3 4 3 2 3:2 2 1 2:2', '3 2 1:2 2:2 1:2 0:2 1 0 -1 1 0:6', '7:4 6:2 5 6 5 4 5:4 4:2 5 4 3:2', '6:4 5:2 4 5 4 3 4:4 3:2 4 3 2:2', '4:2 3:2 2:2 3:2 2:2 1 2 3 2 1:2 2 1 0:2', '1:2 0 1 2:2 1:2 0:2 1 0 -1 1 0:6'],
  dag: ['4:4 5:2 4:3 3:3', '2:4 3:2 4:6', '5:4 4:2 3:3 2:3', '1:4 2:2 0:6', '7:4 6:2 5:3 4:3', '5:4 6:2 4:6', '3:2 4:2 3:2 2:3 1:3', '2:2 1:2 -1:2 0:6'],
  halay: ['4:2 4 5 4 3 4:2 5:2 5 6 5 4 5:2', '6:2 5 4 5:2 4 3 4 3 2 3 4:4', '2 3 4:2 2 3 4:2 5 4 3 2 3:4', '3 2 1:2 2 1 0:2 1 0 -1 1 0:4'],
  bulvar: ['4 4 4:2 5 4 3:2 4:2 3 2 3:4', '3 3 3:2 4 3 2:2 3:2 2 1 2:4', '2 3 4:2 5 6 5:2 4 5 4 3 2:4', '3 2 1:2 2 1 0:2 1 0 0:2 0:4', '7:2 6 5 6:2 5 4 5:2 4 3 4:4', '4 5 6:2 5 4 3:2 4 3 2:2 3:4', '2 3 4:2 5 6 5:2 4 5 4 3 2:4', '3 2 1:2 2 1 0:2 1 0 0:2 0:4'],
  kir: ['0:3 2:3 3:2 4:3 3:3 2:2', '3:3 2:3 1:2 2:6 .:2', '4:3 5:3 6:2 7:3 6:3 4:2', '5:3 4:3 3:2 4:6 .:2', '7:2 6:2 5:2 4:2 6:3 5:3 4:2', '5:2 4:2 3:2 2:2 4:3 3:3 2:2', '3:2 2:2 1:2 2:2 3:3 2:3 1:2', '1:2 0:2 1:2 -1:2 0:6 .:2'],
  stat: ['4:2 4:2 5:2 4:2 3:2 3:2 4:4', '3:2 3:2 4:2 3:2 2:2 2:2 3:4', '2:2 3:2 4:2 5:2 4:4 2:4', '1:2 2:2 1:2 0:6 .:4'],
  tarih: ['7:8 6:2 7:2 6:4', '6:2 5:2 6:6 5:2 4:4', '5:6 4:2 5 4 3 4 3:4', '4:12 .:4', '4:6 3:2 4:2 3:2 2:4', '3:6 2:2 3 2 1 2 1:4', '2:4 1:2 0:2 1:4 -1:4', '0:12 .:4'],
};
const coz = (l: string[], olcu: number) => l.map((o) => {
  const m = new Map<number, [number, number]>();
  let t = 0;
  for (const n of o.split(' ')) {
    const [p, b = '1'] = n.split(':');
    if (p !== '.') m.set(t, [Number(p), Number(b)]);
    t += Number(b);
  }
  if (t !== olcu) throw Error(`Ölçü ${olcu} değil (${t}): ${o}`);
  return m;
});

type Calgi = 'baglama' | 'esaz' | 'zurna' | 'kaval' | 'mey';
interface Duzen {
  ezgi: Map<number, [number, number]>[];
  makam: keyof typeof MAKAM;
  calgi: Calgi;
  /** Sekiz ölçüde bir sözü alan ikinci çalgı ve gücü */
  cevap?: [Calgi, number];
  /** Ölçünün boyu, on altılık */
  olcu: number;
  /** Ezginin sekizlisi (7 = bir sekizli tiz) */
  ust: number;
  g: number;
  /** Vurmalılar: çalgı → ölçü boyunca düzen (1–9 güç, "." sus) */
  vur: Record<string, string>;
  /** Pes tel: ölçünün başında ve ortasında */
  dem: string[];
}
const D = (ezgi: string[], o: Omit<Duzen, 'ezgi' | 'olcu'>, olcu = 16): Duzen => {
  for (const v of Object.values(o.vur)) if (v.length !== olcu) throw Error(`Vuruş ${olcu} değil (${v.length}): ${v}`);
  return { ezgi: coz(ezgi, olcu), olcu, ...o };
};
const DUZEN: Record<Parca, Duzen> = {
  carsi: D(E.carsi, { makam: 'huseyni', calgi: 'baglama', cevap: ['zurna', 0.2], ust: 0, g: 0.62, vur: { gum: '9..6..7.9..6....', cubuk: '.23.45.3.23.4545', zil: '....3.......3...' }, dem: ['0 0', '-1 0', '0 -2', '-1 0'] }),
  gulistan: D(E.gulistan, { makam: 'huseyni', calgi: 'baglama', ust: 0, g: 0.62, vur: { erdum: '9.....6...8.........', ertek: '..3.5...4.3...7.3.5.', erhalka: '..2.2.2.2.2.2.2.2.2.' }, dem: ['0 0', '-1 0', '0 -3', '-1 0'] }, 20),
  bulvar: D(E.bulvar, { makam: 'hicaz', calgi: 'esaz', ust: 0, g: 0.4, vur: { gum: '9..7..6.9..7..6.', cubuk: '.34.34.4.34.34.5', alkis: '....8.......8.7.', zil: '2.2.2.2.2.2.2.2.' }, dem: ['0 0', '-1 0', '0 -3', '-1 0'] }),
  kir: D(E.kir, { makam: 'huseyni', calgi: 'baglama', ust: 0, g: 0.6, vur: { erdum: '9.....7...8.....', ertek: '...5..4.5...5.43', erhalka: '..3...3...3...3.' }, dem: ['0 3', '-1 0', '0 3', '-1 0'] }),
  dag: D(E.dag, { makam: 'huseyni', calgi: 'kaval', ust: 7, g: 0.32, vur: { erdum: '9.....7.....', ertek: '...35..4.5.3', erhalka: '..2.2.2.2.2.' }, dem: ['0 0', '-1 0', '0 3', '-1 0'] }, 12),
  stat: D(E.stat, { makam: 'hicaz', calgi: 'zurna', ust: 0, g: 0.27, vur: { gum: '9...9...9.9.9...', cubuk: '..3...3..3.3..33', alkis: '9...9...9.9.9...' }, dem: [] }),
  tarih: D(E.tarih, { makam: 'huseyni', calgi: 'mey', ust: 0, g: 0.34, vur: { erdum: '7.........5.....', ertek: '......3.......2.' }, dem: ['0 4', '-1 0', '0 3', '-1 0'] }),
  halay: D(E.halay, { makam: 'huseyni', calgi: 'zurna', ust: 0, g: 0.27, vur: { gum: '9..7..8.9..7..8.', cubuk: '.45.45.6.45.45.7', alkis: '....8.......9...', zil: '3.3.3.3.3.3.3.3.' }, dem: ['0 0', '-1 0', '0 -2', '-1 0'] }),
  menu: D(E.gulistan, { makam: 'huseyni', calgi: 'baglama', ust: 0, g: 0.6, vur: { erdum: '7.....4...6.........', ertek: '....3.........4...3.' }, dem: ['0 0', '-1 0', '0 -3', '-1 0'] }, 20),
};
export const olcuBoyu = (p: Parca): number => DUZEN[p].olcu;
/** Tarihî yerlerde müzik yarı hızda akar: iki adıma bir vuruş */
export const agirlik = (p: Parca): number => (p === 'tarih' ? 2 : 1);
export const olcuSayisi = (p: Parca): number => DUZEN[p].ezgi.length;

/** Çalgının o perdeye en yakın kaydı */
function nota(calgi: string, hz: number, g: number, boy: number, gec = 0): Vurus {
  const l = PERDE[calgi];
  let i = 0;
  for (let k = 1; k < l.length; k++) if (Math.abs(Math.log(hz / l[k])) < Math.abs(Math.log(hz / l[i]))) i = k;
  return { ad: `${calgi}${i}`, hiz: hz / l[i], g, boy, gec };
}

/**
 * Bir on altılıkta çalınacaklar. n: parçanın başından beri kaçıncı ölçü. hizli (0–1): koşu hızlandıkça düzen dolar.
 * pesinde: esnaf kovalıyor, çubuk sıklaşır.
 */
export function vuruslar(p: Parca, n: number, adim: number, hizli = 0, pesinde = false): Vurus[] {
  const z = DUZEN[p];
  const l: Vurus[] = [];
  const ikinci = !!z.cevap && n % 16 >= 8;
  const [calgi, guc] = ikinci ? z.cevap! : [z.calgi, z.g];
  const oyna = (k: number) => 0.9 + 0.1 * Math.sin((n * z.olcu + adim) * k);
  const son = n % 8 === 7;
  for (const [ad, d] of Object.entries(z.vur)) {
    let g = Number(d[adim].replace('.', '0')) / 9;
    // Zil ve alkış koşu ısınınca girer; sekiz ölçüde bir davul geçişi
    if ((ad === 'zil' || ad === 'alkis') && p !== 'stat' && p !== 'halay') g *= n < 4 ? 0 : 0.4 + 0.6 * hizli;
    if (son && adim >= z.olcu - 4 && (ad === 'cubuk' || ad === 'ertek')) g = 0.4 + (adim - z.olcu + 4) * 0.12;
    if (g) l.push({ ad, hiz: 1 + 0.012 * Math.sin(adim * 5 + n), g: g * oyna(3.7) * ({ gum: 0.62, erdum: 0.6, cubuk: 0.75, ertek: 0.72, erhalka: 0.4, zil: 0.3, alkis: 0.5 }[ad] ?? 0.4), boy: 0, gec: 0 });
  }
  if (pesinde && p !== 'stat' && p !== 'halay') l.push({ ad: 'cubuk', hiz: 1.1, g: adim % 4 === 0 ? 0.3 : 0.17, boy: 0, gec: 0 });
  // Stadyumda davul önce tek başına, sonra zurna girer: iki ölçü soru, iki ölçü cevap
  const e = p === 'stat' && n % 8 < 4 ? undefined : z.ezgi[n % z.ezgi.length].get(adim);
  if (e) {
    const hz = perde(e[0] + z.ust, z.makam);
    const g = guc * oyna(2.3) * (adim % 4 === 0 ? 1 : 0.82);
    if (calgi === 'baglama' || calgi === 'esaz') {
      l.push(nota(calgi, hz, g, e[1] + 1));
      // Çarpma: uzun notanın başına üst perdeden bir dokunuş; uzun nota tezeneyle tazelenir
      if (e[1] >= 4) l.push(nota(calgi, perde(e[0] + z.ust + 1, z.makam), g * 0.35, 0.5, -0.045));
    } else {
      // Üflemelide uzun nota üst perdeden çarpılarak girilir
      const carp = e[1] >= 4 && calgi !== 'kaval' ? 0.06 : 0;
      if (carp) l.push(nota(calgi, perde(e[0] + z.ust + 1, z.makam), g * 0.7, 0.35));
      l.push(nota(calgi, hz, g, e[1] - (calgi === 'zurna' ? 0.25 : 0), carp));
    }
  } else if ((calgi === 'baglama' || calgi === 'esaz') && adim % 2 === 0) {
    for (const [t, [d, b]] of z.ezgi[n % z.ezgi.length]) if (b >= 4 && adim > t && adim < t + b) l.push(nota(calgi, perde(d + z.ust, z.makam), guc * 0.42, 3));
  }
  // Davul-zurnada ikinci zurna karar sesinde dem tutar
  if (calgi === 'zurna' && adim === 0 && e !== undefined) l.push(nota('zurna', perde(0, z.makam), guc * 0.3, z.olcu));
  if (z.dem.length && adim % (z.olcu / 2) === 0) {
    const d = Number(z.dem[n % z.dem.length].split(' ')[adim / (z.olcu / 2)]);
    l.push(nota('baglama', perde(d, z.makam) / 2, p === 'tarih' ? 0.4 : 0.34, 8));
  }
  // Tarihî yerlerde bağlama meyin altında tel tel gezinir
  if (p === 'tarih' && adim % 2 === 0) l.push(nota('baglama', perde([0, 4, 7, 4, 2, 4, 7, 4][adim / 2], z.makam), 0.15 * oyna(1.9), 5));
  return l;
}

/** Koşanın bir çift adımı bir vuruştur (bkz. kosu.ts, evre hızı) */
export const vurusHz = (hiz: number): number => 1.5 + Math.max(0, hiz - 10) * 0.058;

/** Çalar: her karede az ilerisini sıraya koyar; ses saati işlediği için kare atlasa da ritim şaşmaz */
export class Muzik {
  private c: AudioContext;
  private cik: GainNode;
  private oda: GainNode;
  private tini: Map<string, AudioBuffer>;
  private p: Parca | null = null;
  private n = 0;
  private adim = 0;
  /** Sıradaki on altılığın saati */
  private t = 0;
  private kisik = 0;
  constructor(c: AudioContext, cikis: AudioNode, tini: Map<string, AudioBuffer>) {
    this.c = c;
    this.tini = tini;
    this.cik = c.createGain();
    this.cik.gain.value = 0;
    this.cik.connect(cikis);
    // Vadide yankı: mey taşa çarpıp döner
    this.oda = c.createGain();
    this.oda.gain.value = 0;
    const y = c.createDelay(1);
    y.delayTime.value = 0.33;
    const geri = c.createGain();
    geri.gain.value = 0.38;
    const f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 2200;
    this.cik.connect(this.oda).connect(y).connect(f).connect(cikis);
    f.connect(geri).connect(y);
  }

  /** Kutlama ya da çarpma duyulsun diye müzik sn boyunca geri çekilir */
  kis(sn: number): void {
    this.kisik = Math.max(this.kisik, this.c.currentTime + sn);
  }

  /** Baştan başlar (yeni koşu) */
  bastan(): void {
    this.p = null;
  }

  /** g: 0 sus; hiz: koşu hızı; evre: adımın evresi (0–1) ya da ayak yerde değilse -1 */
  ilerle(ist: Parca, g: number, hiz: number, evre = -1, pesinde = false): void {
    const c = this.c;
    const simdi = c.currentTime;
    this.cik.gain.setTargetAtTime(g * (simdi < this.kisik ? 0.3 : 1), simdi, simdi < this.kisik ? 0.03 : 0.25);
    if (g <= 0 || !this.tini.has('baglama5') || !this.tini.has('alkis')) return;
    if (!this.p) [this.p, this.n, this.adim, this.t] = [ist, 0, 0, simdi + 0.06];
    // Sekme uyudu ya da telefon takıldı: kaçanlar üst üste çalınmaz
    if (this.t < simdi - 0.03) this.t = simdi + 0.05;
    const bas = 1 / vurusHz(hiz);
    while (this.t < simdi + 0.22) {
      // Güç hemen, sokak değişimi ölçü başında duyulur
      if (ist !== this.p && (this.adim === 0 || ((ist === 'halay' || this.p === 'halay') && this.adim % 4 === 0))) {
        this.p = ist;
        this.n = this.adim = 0;
        this.oda.gain.setTargetAtTime(ist === 'tarih' ? 0.5 : 0, this.t, 0.3);
      }
      for (const v of vuruslar(this.p, this.n, this.adim, Math.min(1, Math.max(0, (hiz - 14) / 9)), pesinde)) this.cal(v, (bas / 4) * agirlik(this.p));
      let on = (bas / 4) * agirlik(this.p);
      // Vuruş yavaşça adıma oturur: ayak yere değerken davul vurur
      if (evre >= 0) {
        const f = ((((this.adim * agirlik(this.p)) / 4 - evre - (this.t - simdi) / bas) * 2) % 1 + 1.5) % 1 - 0.5;
        on *= 1 + Math.max(-0.03, Math.min(0.03, f * 0.2));
      }
      this.t += on;
      if (++this.adim === olcuBoyu(this.p)) (this.adim = 0), this.n++;
    }
  }

  private cal(v: Vurus, onalti: number): void {
    const b = this.tini.get(v.ad);
    if (!b) return;
    const c = this.c;
    const s = c.createBufferSource();
    s.buffer = b;
    s.playbackRate.value = v.hiz;
    const g = c.createGain();
    const t = Math.max(c.currentTime, this.t + v.gec);
    g.gain.setValueAtTime(v.g, t);
    s.connect(g).connect(this.cik);
    s.start(t);
    if (!v.boy) return;
    const son = t + Math.min(v.boy * onalti, b.duration / v.hiz - 0.05);
    g.gain.setTargetAtTime(0, son, 0.035);
    s.stop(son + 0.22);
  }
}
