import { Muzik, perde, type Parca } from './muzik.ts';
import type { Sokak } from './sim.ts';
import type { Tini } from './tini.ts';

/**
 * Oyun sesleri: hiçbiri dosyadan gelmez. Çalgılar, ayak ve sokak sesleri menüde arkada üretilir (tini.ts), kısa efektler anında.
 * Müzik (muzik.ts) ile efektlerin düğmeleri ayrıdır.
 * Seslendirilmiş tepkiler (Batman ağzıyla, yerel seslendirmenlerle kaydedilecek; erkeğe "lo", kadına "le") public/ses/tepki altına
 * konup liste.json'a yazılınca kendiliğinden çalınır; liste boşsa yalnız yazılı tepki gösterilir.
 */
const LS_MUTE = 'bk_sessiz';
const LS_MUZIK = 'bk_muziksiz';
const EFEKT = 0.55;
const MUZIK = 0.62;

type Yer = Sokak['id'];
/** Sokağın müziği ve arkadan duyulanlar */
const PARCA: Record<Yer, Parca> = { elma: 'carsi', carsi: 'carsi', gulistan: 'gulistan', ata: 'bulvar', ozal: 'bulvar', istiklal: 'kir', batiraman: 'kir', stadyum: 'stat', site: 'kir', kira: 'dag', malabadi: 'tarih', hasankeyf: 'tarih' };
const DONENLER = ['su', 'ruzgar', 'trafik', 'kus', 'dag', 'kalabalik', 'pompa', 'tekne'] as const;
type Donen = (typeof DONENLER)[number];
const ORTAM: Record<Yer, Partial<Record<Donen, number>>> = {
  elma: { kalabalik: 0.15 },
  carsi: { kalabalik: 0.24 },
  gulistan: { kalabalik: 0.14, kus: 0.05 },
  ata: { trafik: 0.17, kalabalik: 0.06 },
  ozal: { trafik: 0.17 },
  istiklal: { kus: 0.13, kalabalik: 0.07 },
  batiraman: { pompa: 0.42, ruzgar: 0.12 },
  stadyum: { kalabalik: 0.1 },
  site: { kus: 0.15, ruzgar: 0.05 },
  kira: { dag: 0.2, ruzgar: 0.16 },
  malabadi: { su: 0.16, ruzgar: 0.12, kus: 0.05 },
  hasankeyf: { ruzgar: 0.14, su: 0.1, tekne: 0.42 },
};
/** Arada bir duyulan, o yeri ele veren sesler: her birinin iki hali vardır (tini.ts) */
const ARADA: Partial<Record<Yer, [string, number][]>> = {
  elma: [['satir', 0.5]],
  carsi: [['tabla', 0.42], ['tabla', 0.42], ['satir', 0.25]],
  gulistan: [['bardak', 0.42]],
  ata: [['konvoy', 0.36]],
  ozal: [['konvoy', 0.4], ['zilgit', 0.28]],
  kira: [['keklik', 0.42]],
  malabadi: [['keklik', 0.42], ['bardak', 0.4]],
  hasankeyf: [['keklik', 0.48]],
};

/** Her karede oyunun hali */
export interface Akis {
  hal: 'menu' | 'kos' | 'dur' | 'sus';
  yer: Yer;
  hiz: number;
  /** Adımın evresi (0–1), ayak yerde değilse -1 */
  evre: number;
  pesinde: boolean;
  davul: boolean;
  ucus: boolean;
  zemin: 'tas' | 'cim' | 'sac';
  /** Fıskiye ve havuz (0–1) */
  su: number;
  tribun: number;
}

/** Hicaz dizisi (Re üzerinden, Hz): zurna nağmeleri bundan seçilir. */
const HICAZ = [293.66, 311.13, 369.99, 392.0, 440.0, 466.16, 523.25, 587.33];

export class Sfx {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noiseBuf: AudioBuffer | null = null;
  private voices = new Map<string, string[]>();
  private voiceEl: HTMLAudioElement | null = null;
  private lastCoin = 0;
  muted = localStorage.getItem(LS_MUTE) === '1';
  /** Eskiden tek düğme vardı: sesi kapatmış olana müzik de çalmaz */
  muziksiz = (localStorage.getItem(LS_MUZIK) ?? localStorage.getItem(LS_MUTE)) === '1';
  private cikis: AudioNode | null = null;
  private muzikG: GainNode | null = null;
  private muzik: Muzik | null = null;
  private tini = new Map<string, AudioBuffer>();
  private makam: 'huseyni' | 'hicaz' = 'huseyni';

  constructor() {
    // Tarayıcılar sesi ancak ilk dokunuştan/tuştan sonra açar
    const unlock = () => {
      this.ensure();
      if (this.ctx && this.ctx.state !== 'running' && !document.hidden) void this.ctx.resume();
    };
    // Başka uygulamaya geçince oyun arkada ses çıkarmaz
    document.addEventListener('visibilitychange', () => {
      if (this.ctx) void (document.hidden ? this.ctx.suspend() : this.ctx.resume());
    });
    window.addEventListener('pointerdown', unlock, { passive: true });
    // Telefonda dokunma ancak parmak kalkınca sayılır
    window.addEventListener('pointerup', unlock, { passive: true });
    window.addEventListener('keydown', unlock);
    void this.loadVoices();
  }

  /** Ses düzeneği yükleme sırasında kurulur; ilk seste oyun takılmasın */
  hazirla(): void {
    this.ensure();
  }

  /** Çalgıları arkada üretir; oyunun dosyaları indikten sonra çağrılır ki yüklemeyle yarışmasın */
  uret(): void {
    const c = this.ensure();
    if (!c) return;
    const w = new Worker(new URL('./tini-isci.ts', import.meta.url), { type: 'module' });
    w.onmessage = ({ data }: MessageEvent<Tini | null>) => {
      if (!data) return w.terminate();
      const b = c.createBuffer(1, data.v.length, data.hz);
      b.copyToChannel(data.v, 0);
      this.tini.set(data.ad, b);
    };
  }

  private ensure(): AudioContext | null {
    if (this.ctx) return this.ctx;
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : EFEKT;
    // Ani tepeleri yumuşatır (davul + para sesi üst üste gelince cızırdamasın)
    const comp = this.ctx.createDynamicsCompressor();
    this.master.connect(comp).connect(this.ctx.destination);
    this.cikis = comp;
    this.muzikG = this.ctx.createGain();
    this.muzikG.gain.value = this.muziksiz ? 0 : MUZIK;
    this.muzikG.connect(this.cikis);
    this.muzik = new Muzik(this.ctx, this.muzikG, this.tini);
    const len = this.ctx.sampleRate * 0.5;
    this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const ch = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
    return this.ctx;
  }

  setMuted(m: boolean): void {
    this.muted = m;
    localStorage.setItem(LS_MUTE, m ? '1' : '0');
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(m ? 0 : EFEKT, this.ctx.currentTime, 0.02);
    if (m) this.voiceEl?.pause();
  }

  setMuziksiz(m: boolean): void {
    this.muziksiz = m;
    localStorage.setItem(LS_MUZIK, m ? '1' : '0');
    if (this.muzikG && this.ctx) this.muzikG.gain.setTargetAtTime(m ? 0 : MUZIK, this.ctx.currentTime, 0.05);
  }

  // ------------------------------------------------------------------ Yapı taşları

  private ready(): AudioContext | null {
    if (this.muted) return null;
    const c = this.ensure();
    return c && c.state === 'running' ? c : null;
  }

  /** Zarflı tek nota. */
  private tone(freq: number, t0: number, dur: number, opts: { type?: OscillatorType; vol?: number; slide?: number; attack?: number; vibrato?: number } = {}): void {
    const c = this.ctx!;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = opts.type ?? 'sine';
    o.frequency.setValueAtTime(freq, t0);
    if (opts.slide) o.frequency.exponentialRampToValueAtTime(freq * opts.slide, t0 + dur);
    if (opts.vibrato) {
      const lfo = c.createOscillator();
      const lg = c.createGain();
      lfo.frequency.value = 6.5;
      lg.gain.value = freq * opts.vibrato;
      lfo.connect(lg).connect(o.frequency);
      lfo.start(t0);
      lfo.stop(t0 + dur + 0.05);
    }
    const vol = opts.vol ?? 0.3;
    const a = opts.attack ?? 0.005;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(this.master!);
    o.start(t0);
    o.stop(t0 + dur + 0.02);
  }

  /** Süzgeçli gürültü patlaması (vuruş, rüzgâr, çarpma). */
  private noise(t0: number, dur: number, freq: number, vol: number, type: BiquadFilterType = 'bandpass', sweepTo?: number): void {
    const c = this.ctx!;
    const s = c.createBufferSource();
    s.buffer = this.noiseBuf;
    s.loop = true;
    const f = c.createBiquadFilter();
    f.type = type;
    f.frequency.setValueAtTime(freq, t0);
    if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, t0 + dur);
    f.Q.value = type === 'bandpass' ? 1.2 : 0.7;
    const g = c.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(f).connect(g).connect(this.master!);
    s.start(t0);
    s.stop(t0 + dur + 0.02);
  }

  /** Üretilmiş bir sesi çalar; son: o kadar sn sonra söner; yan: soldan (-1) sağa (1) */
  private cal(ad: string, t: number, g: number, hiz = 1, son = 0, yan = 0): void {
    const b = this.tini.get(ad);
    if (!b) return;
    const c = this.ctx!;
    const s = c.createBufferSource();
    s.buffer = b;
    s.playbackRate.value = hiz;
    const k = c.createGain();
    k.gain.setValueAtTime(g, t);
    s.connect(k);
    if (yan && c.createStereoPanner) {
      const p = c.createStereoPanner();
      p.pan.value = yan;
      k.connect(p).connect(this.master!);
    } else k.connect(this.master!);
    s.start(t);
    if (!son) return;
    k.gain.setTargetAtTime(0, t + son, 0.03);
    s.stop(t + son + 0.2);
  }

  /** Davul: kalın tokmak (güm) ya da ince çubuk (tek). */
  private davul(t0: number, kalin: boolean, vol = 1): void {
    this.cal(kalin ? 'gum' : 'cubuk', t0, (kalin ? 0.85 : 0.8) * vol);
  }
  private zurna(t0: number, hz: number, sn: number, g = 0.34): void {
    this.cal('zurna1', t0, g, hz / 392, sn);
  }

  // ------------------------------------------------------------------ Akış: müzik, sokak, ayak

  private sonAyak = -1;
  private aradaT = 0;
  private zilgitT = 0;
  private yan = 0.55;
  private havada = 0;
  private donen = new Map<Donen, { g: GainNode; s: AudioBufferSourceNode; hedef: number }>();
  /** Yeni koşu: müzik baştan girer */
  basla(): void {
    this.muzik?.bastan();
  }

  akis(a: Akis): void {
    const c = this.ctx;
    if (!c || c.state !== 'running') return;
    const parca = a.hal === 'menu' ? 'menu' : a.davul ? 'halay' : a.ucus ? 'tarih' : PARCA[a.yer];
    this.makam = PARCA[a.yer] === 'bulvar' || PARCA[a.yer] === 'stat' ? 'hicaz' : 'huseyni';
    this.muzik!.ilerle(parca, this.muziksiz ? 0 : { menu: 0.6, kos: 1, dur: 0.25, sus: 0 }[a.hal], a.hal === 'menu' ? 10 : a.hiz, a.evre, a.pesinde);
    if (this.muted) return;
    this.ortam(a);
    if (a.hal !== 'kos') return;
    // Sokağın kendi sesi: 4–9 saniyede bir, bir sağdan bir soldan
    const l = ARADA[a.yer];
    if (l && !a.ucus && c.currentTime > this.aradaT) {
      if (this.aradaT) {
        const [ad, g] = l[Math.floor(Math.random() * l.length)];
        this.cal(`${ad}${Math.random() < 0.5 ? 0 : 1}`, c.currentTime, g * (this.muziksiz ? 1.2 : 1), 0.95 + Math.random() * 0.1, 0, (this.yan = -this.yan));
      }
      this.aradaT = c.currentTime + (this.aradaT ? 4 + Math.random() * 5 : 2);
    }
    // Ayak: sol 0'da, sağ 0,5'te basar; uzun süre havada kalan ilk basışta daha tok iner
    const ayak = a.evre < 0 ? -1 : a.evre < 0.5 ? 0 : 1;
    if (ayak < 0) this.havada++;
    else if (ayak !== this.sonAyak) {
      const inis = this.havada > 8 ? 1.7 : 1;
      this.havada = 0;
      const y = a.zemin === 'sac' ? 'tas' : a.zemin;
      this.cal(`${y}${Math.floor(Math.random() * 4)}`, c.currentTime, 0.5 * inis * (0.85 + Math.random() * 0.3), (ayak ? 1.04 : 0.97) * (a.zemin === 'sac' ? 0.85 : 1));
      if (a.zemin === 'sac') this.cal('tek', c.currentTime, 0.3, 0.55);
    }
    this.sonAyak = ayak;
  }

  /** Sokağın sesi; bölge değişince biri sönerken öteki açılır. Duyulmayan ses çalınmaz */
  private ortam(a: Akis): void {
    const c = this.ctx!;
    const o = a.hal === 'kos' ? ORTAM[a.yer] : {};
    for (const ad of DONENLER) {
      let h = o[ad] ?? 0;
      if (a.hal === 'kos') {
        if (ad === 'su') h = Math.max(h, 0.32 * a.su * a.su);
        if (ad === 'kalabalik') h = Math.max(h, 0.22 * a.tribun);
        // Kilimde yer uzaklaşır, rüzgâr kalır
        if (a.ucus) h = ad === 'ruzgar' ? Math.max(h, 0.3) : h * 0.4;
      }
      // Müzik kapalıysa sokak öne çıkar
      if (this.muziksiz) h *= 1.5;
      let d = this.donen.get(ad);
      if (!d) {
        const b = h > 0 ? this.tini.get(ad) : undefined;
        if (!b) continue;
        const s = c.createBufferSource();
        s.buffer = b;
        s.loop = true;
        const g = c.createGain();
        g.gain.value = 0;
        s.connect(g).connect(this.master!);
        s.start(0, Math.random() * b.duration);
        this.donen.set(ad, (d = { g, s, hedef: 0 }));
      }
      if (Math.abs(h - d.hedef) > 0.006 || (h === 0 && d.hedef > 0)) {
        d.hedef = h;
        d.g.gain.setTargetAtTime(h, c.currentTime, ad === 'su' ? 0.2 : 0.7);
        if (h === 0) {
          d.s.stop(c.currentTime + 4);
          this.donen.delete(ad);
        }
      }
    }
    this.tribun(a.hal === 'kos' ? a.tribun : 0);
  }

  // ------------------------------------------------------------------ Oyun olayları

  /** Toplama: seri uzadıkça perde yükselir (bir sekizli, sonra döner). */
  coin(streak: number): void {
    const c = this.ready();
    if (!c) return;
    const t = c.currentTime;
    // Çok sık gelirse (uçuşta) sesleri seyrelt: kulak yorulmasın
    if (t - this.lastCoin < 0.045) return;
    this.lastCoin = t;
    // Müziğin perdelerinden merdiven gibi çıkar: art arda toplamak ezgiye karışır
    const f = perde(7 + (streak % 8), this.makam);
    this.cal('baglama5', t, 0.34, f / 587.33, 0.16);
    this.tone(f * 2, t, 0.14, { type: 'sine', vol: 0.1 });
    this.tone(f * 4, t + 0.02, 0.07, { type: 'sine', vol: 0.03 });
  }

  /** Altın/bonus eşya: parlak arpej. */
  bonus(): void {
    const c = this.ready();
    if (!c) return;
    const t = c.currentTime;
    [7, 9, 11, 14, 16].forEach((s, i) => {
      this.cal('baglama5', t + i * 0.055, 0.4, perde(s, this.makam) / 587.33, 0.3);
      this.tone(perde(s, this.makam) * 2, t + i * 0.055, 0.2, { type: 'sine', vol: 0.07 });
    });
  }

  /** Uçuş gücü: yükselen hışırtı + yükselen nota. */
  fly(): void {
    const c = this.ready();
    if (!c) return;
    const t = c.currentTime;
    this.noise(t, 0.9, 400, 0.25, 'bandpass', 3200);
    this.tone(220, t, 0.7, { type: 'sawtooth', vol: 0.07, slide: 4, attack: 0.08 });
  }

  /** Mıknatıs gücü: titreyen çekim sesi. */
  magnet(): void {
    const c = this.ready();
    if (!c) return;
    const t = c.currentTime;
    this.tone(330, t, 0.6, { type: 'triangle', vol: 0.14, slide: 1.5, vibrato: 0.05 });
    this.tone(495, t + 0.08, 0.5, { type: 'sine', vol: 0.1, slide: 1.5, vibrato: 0.05 });
  }

  whoosh(): void {
    const c = this.ready();
    if (!c) return;
    this.noise(c.currentTime, 0.16, 900, 0.12, 'bandpass', 2400);
  }

  jump(): void {
    const c = this.ready();
    if (!c) return;
    this.tone(300, c.currentTime, 0.16, { type: 'sine', vol: 0.12, slide: 2 });
  }

  slide(): void {
    const c = this.ready();
    if (!c) return;
    this.noise(c.currentTime, 0.25, 1400, 0.1, 'bandpass', 500);
  }

  stumble(): void {
    const c = this.ready();
    if (!c) return;
    const t = c.currentTime;
    this.noise(t, 0.2, 300, 0.4, 'lowpass');
    this.cal('gum', t, 0.5, 1.3);
    // Devrilen kasa takırtısı
    for (const [d, h] of [[0.03, 0.8], [0.11, 1.05], [0.17, 0.7]]) this.cal('tek', t + d, 0.45, h);
  }

  /** Aracın sac tavanına basış */
  tavan(): void {
    const c = this.ready();
    if (!c) return;
    const t = c.currentTime;
    this.tone(150, t, 0.16, { type: 'triangle', vol: 0.3, slide: 0.6 });
    this.tone(610, t, 0.09, { type: 'square', vol: 0.03, slide: 0.8 });
    this.noise(t, 0.1, 900, 0.16, 'bandpass', 300);
  }

  private trG: GainNode | null = null;
  private trT = 0;
  /** Tribün uğultusu ve davul; k: 0 dışarıda, 1 sahanın içinde */
  private tribun(k: number): void {
    if (!this.trG) {
      const c = k > 0 ? this.ready() : null;
      if (!c) return;
      const s = c.createBufferSource();
      s.buffer = this.noiseBuf;
      s.loop = true;
      s.playbackRate.value = 0.7;
      this.trG = c.createGain();
      this.trG.gain.value = 0;
      // İnsan sesinin iki tınısı; dalga dalga yükselir
      for (const [hz, q, v] of [[520, 1.1, 1], [1150, 1.6, 0.5]]) {
        const f = c.createBiquadFilter();
        f.type = 'bandpass';
        f.frequency.value = hz;
        f.Q.value = q;
        const g = c.createGain();
        g.gain.value = v;
        s.connect(f).connect(g).connect(this.trG);
      }
      this.trG.connect(this.master!);
      s.start();
    }
    const t = this.ctx!.currentTime;
    this.trG.gain.setTargetAtTime(k * (0.2 + 0.07 * Math.sin(t * 0.8) + 0.04 * Math.sin(t * 2.1)), t, 0.35);
    // Güm, güm, güm-güm-güm: tribün davulu (müzik açıkken onu müzik çalar)
    if (k > 0.3 && this.muziksiz && this.ready() && t > this.trT) {
      const b = t + 0.05;
      for (const d of [0, 0.5, 1, 1.25, 1.5]) this.davul(b + d, true, 0.4 * k);
      this.trT = t + 2;
    }
  }

  /** Araba kornası: iki sesli, iki kısa basış */
  korna(): void {
    const c = this.ready();
    if (!c) return;
    const t = c.currentTime + 0.12;
    for (const [d, n] of [[0, 0.16], [0.24, 0.34]]) for (const f of [392, 494]) this.tone(f, t + d, n, { type: 'sawtooth', vol: 0.055, attack: 0.012 });
  }

  crash(): void {
    const c = this.ready();
    if (!c) return;
    const t = c.currentTime;
    this.noise(t, 0.6, 700, 0.6, 'lowpass', 120);
    this.muzik?.kis(2);
    this.cal('gum', t, 1);
    for (const [d, h] of [[0.05, 0.7], [0.14, 0.95], [0.2, 0.6], [0.31, 0.8]]) this.cal('tek', t + d, 0.5, h);
    // Hüzünlü iniş: zurna iki nota
    this.zurna(t + 0.45, HICAZ[4], 0.26, 0.24);
    this.zurna(t + 0.72, HICAZ[2], 0.55, 0.24);
  }

  /**
   * Seri ve rekor kutlaması: davul vuruşları ve hicaz makamında kısa zurna nağmesi.
   * @param level 1 küçük (10'lu seri), 2 orta, 3 büyük (rekor)
   */
  kutlama(level: 1 | 2 | 3): void {
    const c = this.ready();
    if (!c) return;
    const t = c.currentTime;
    const b = 0.13; // vuruş aralığı
    // Davul: güm . tek tek güm
    const ritim: [number, boolean][] = [
      [0, true],
      [2, false],
      [3, false],
      [4, true],
    ];
    if (level >= 2) ritim.push([5, false], [6, true]);
    for (const [i, k] of ritim) this.davul(t + i * b, k, level === 1 ? 0.6 : 0.9);
    if (level === 1) return;
    // Nağme müziğin perdesine çarpmasın
    this.muzik?.kis(level === 3 ? 1.6 : 1.1);
    const nag = level === 3 ? [0, 1, 2, 3, 4, 3, 2, 4, 7] : [2, 3, 4, 3, 4];
    this.zilgit(0.5);
    nag.forEach((n, i) => this.zurna(t + 0.1 + i * 0.11, HICAZ[n], i === nag.length - 1 ? 0.5 : 0.1));
  }

  /** Sevinince kadınlar zılgıt çeker */
  zilgit(gec = 0): void {
    const c = this.ready();
    // Az olunca güzeldir: 14 saniyede birden sık çekilmez
    if (!c || c.currentTime < this.zilgitT) return;
    this.zilgitT = c.currentTime + 14;
    this.cal(`zilgit${Math.random() < 0.5 ? 0 : 1}`, c.currentTime + gec, 0.34, 0.96 + Math.random() * 0.08);
  }

  /** Davul-zurna coşkusu: sn boyunca halay. Müzik açıkken onu müzik çalar, efekt yalnız haber verir */
  halay(sn: number): void {
    const c = this.ready();
    if (!c) return;
    this.zilgit(0.35);
    if (!this.muziksiz) return this.bonus();
    const t = c.currentTime;
    const b = 0.145;
    // güm . tek güm tek . güm tek
    const R: [number, boolean][] = [[0, true], [2, false], [3, true], [4, false], [6, true], [7, false]];
    const N = [4, 4, 5, 4, 3, 2, 3, 4, 2, 3, 2, 1, 0, 1, 2, 0];
    for (let k = 0; k * 8 * b < sn; k++) {
      for (const [i, d] of R) this.davul(t + (k * 8 + i) * b, d, 0.8);
      for (let i = 0; i < 4; i++) this.zurna(t + (k * 8 + i * 2) * b, HICAZ[N[(k * 4 + i) % 16]], b * 1.8, 0.28);
    }
  }

  /** Uçan kilim: havalanış; müzik kapalıysa kaval da efektle gelir */
  ucus(sn: number): void {
    const c = this.ready();
    if (!c) return;
    const t = c.currentTime;
    this.noise(t, 0.9, 500, 0.3, 'bandpass', 2600);
    if (!this.muziksiz) return;
    const N = [2, 3, 4, 7, 6, 4, 5, 4, 3, 4, 2, 3, 1, 2, 0, 2];
    for (let i = 0; i * 0.42 < sn - 0.6; i++) this.cal('kaval1', t + 0.35 + i * 0.42, 0.3, (HICAZ[N[i % 16]] * 2) / 587.33, 0.42);
  }

  // ------------------------------------------------------------------ Seslendirilmiş tepkiler

  private async loadVoices(): Promise<void> {
    try {
      const r = await fetch(`${import.meta.env.BASE_URL}ses/tepki/liste.json`, { cache: 'no-cache' });
      if (!r.ok) return;
      const list = (await r.json()) as Record<string, string[]>;
      for (const [k, v] of Object.entries(list)) if (Array.isArray(v) && v.length) this.voices.set(k, v);
    } catch {
      /* kayıt yoksa yalnız yazılı tepki */
    }
  }

  /**
   * Kayıtlı ses varsa çalar. Anahtar sırası: "karakter/olay", "olay/lo" ya da "olay/le" (hitaba göre), "olay".
   */
  voice(char: string, event: string, hitap: 'lo' | 'le'): boolean {
    if (this.muted) return false;
    const files = this.voices.get(`${char}/${event}`) ?? this.voices.get(`${event}/${hitap}`) ?? this.voices.get(event);
    if (!files) return false;
    const f = files[Math.floor(Math.random() * files.length)];
    this.voiceEl?.pause();
    this.voiceEl = new Audio(`${import.meta.env.BASE_URL}ses/tepki/${f}`);
    this.voiceEl.volume = 0.9;
    void this.voiceEl.play().catch(() => undefined);
    return true;
  }
}
