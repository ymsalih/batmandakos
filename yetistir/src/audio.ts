/**
 * Oyun sesleri: hepsi Web Audio ile anında üretilir (dosya indirmez, telefonda hafif).
 * Bölgeye özgü renk: seri ve rekorlarda davul vuruşu ve hicaz makamında kısa bir zurna nağmesi.
 * Seslendirilmiş tepkiler (Batman ağzıyla, yerel seslendirmenlerle kaydedilecek; erkeğe "lo", kadına "le") public/ses/tepki altına
 * konup liste.json'a yazılınca kendiliğinden çalınır; liste boşsa yalnız yazılı tepki gösterilir.
 */
const LS_MUTE = 'bk_sessiz';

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

  constructor() {
    // Tarayıcılar sesi ancak ilk dokunuştan/tuştan sonra açar
    const unlock = () => {
      this.ensure();
      if (this.ctx?.state === 'suspended') void this.ctx.resume();
    };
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

  private ensure(): AudioContext | null {
    if (this.ctx) return this.ctx;
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.55;
    // Ani tepeleri yumuşatır (davul + para sesi üst üste gelince cızırdamasın)
    const comp = this.ctx.createDynamicsCompressor();
    this.master.connect(comp).connect(this.ctx.destination);
    const len = this.ctx.sampleRate * 0.5;
    this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const ch = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
    return this.ctx;
  }

  setMuted(m: boolean): void {
    this.muted = m;
    localStorage.setItem(LS_MUTE, m ? '1' : '0');
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(m ? 0 : 0.55, this.ctx.currentTime, 0.02);
    if (m) this.voiceEl?.pause();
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

  /** Davul: kalın tokmak (güm) ya da ince çubuk (tek). */
  private davul(t0: number, kalin: boolean, vol = 1): void {
    if (kalin) {
      this.tone(110, t0, 0.32, { type: 'sine', vol: 0.75 * vol, slide: 0.45 });
      this.noise(t0, 0.12, 180, 0.35 * vol, 'lowpass');
    } else {
      this.noise(t0, 0.07, 2600, 0.28 * vol, 'bandpass');
      this.tone(320, t0, 0.06, { type: 'triangle', vol: 0.12 * vol });
    }
  }

  // ------------------------------------------------------------------ Oyun olayları

  /** Para toplama: seri uzadıkça perde yükselir (bir oktava kadar, sonra döner). */
  coin(streak: number): void {
    const c = this.ready();
    if (!c) return;
    const t = c.currentTime;
    // Çok sık gelirse (uçuşta) sesleri seyrelt: kulak yorulmasın
    if (t - this.lastCoin < 0.045) return;
    this.lastCoin = t;
    const step = streak % 13;
    const f = 880 * Math.pow(2, step / 12);
    this.tone(f, t, 0.09, { type: 'square', vol: 0.07 });
    this.tone(f * 1.5, t + 0.035, 0.12, { type: 'sine', vol: 0.11 });
  }

  /** Altın/bonus eşya: parlak arpej. */
  bonus(): void {
    const c = this.ready();
    if (!c) return;
    const t = c.currentTime;
    [0, 4, 7, 12, 16].forEach((s, i) => this.tone(660 * Math.pow(2, s / 12), t + i * 0.055, 0.22, { type: 'triangle', vol: 0.16 }));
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
    this.tone(180, t, 0.18, { type: 'square', vol: 0.08, slide: 0.6 });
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

  private suG: GainNode | null = null;
  /** Fıskiye şırıltısı; k: 0 uzak, 1 yanında */
  su(k: number): void {
    if (!this.suG) {
      const c = k > 0 ? this.ready() : null;
      if (!c) return;
      const s = c.createBufferSource();
      s.buffer = this.noiseBuf;
      s.loop = true;
      const f = c.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.value = 2100;
      f.Q.value = 0.4;
      this.suG = c.createGain();
      this.suG.gain.value = 0;
      s.connect(f).connect(this.suG).connect(this.master!);
      s.start();
    }
    this.suG.gain.setTargetAtTime(0.2 * k * k, this.ctx!.currentTime, 0.12);
  }

  private trG: GainNode | null = null;
  private trT = 0;
  /** Tribün uğultusu ve davul; k: 0 dışarıda, 1 sahanın içinde */
  tribun(k: number): void {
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
    // Güm, güm, güm-güm-güm: tribün davulu
    if (k > 0.3 && this.ready() && t > this.trT) {
      const b = t + 0.05;
      for (const d of [0, 0.5, 1, 1.25, 1.5]) this.tone(92, b + d, 0.16, { type: 'sine', vol: 0.17 * k, slide: 0.55 });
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
    this.tone(150, t, 0.5, { type: 'sawtooth', vol: 0.14, slide: 0.35 });
    // Hüzünlü iniş: zurna gibi iki nota
    this.tone(HICAZ[4], t + 0.45, 0.28, { type: 'sawtooth', vol: 0.05, vibrato: 0.012, attack: 0.03 });
    this.tone(HICAZ[2], t + 0.72, 0.5, { type: 'sawtooth', vol: 0.05, vibrato: 0.012, attack: 0.03 });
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
    for (const [i, k] of ritim) this.davul(t + i * b, k, level === 1 ? 0.7 : 1);
    if (level === 1) return;
    // Zurna: genizden gelen keskin ses (testere dişi + titreşim), hicaz dizisinde koşan nağme
    const nag = level === 3 ? [0, 1, 2, 3, 4, 3, 2, 4, 7] : [2, 3, 4, 3, 4];
    nag.forEach((n, i) => this.tone(HICAZ[n], t + 0.1 + i * 0.11, i === nag.length - 1 ? 0.5 : 0.13, { type: 'sawtooth', vol: 0.06, vibrato: 0.01, attack: 0.012 }));
  }

  /** Davul-zurna coşkusu: sn boyunca halay ritmi ve hicaz nağmesi */
  halay(sn: number): void {
    const c = this.ready();
    if (!c) return;
    const t = c.currentTime;
    const b = 0.145;
    // güm . tek güm tek . güm tek
    const R: [number, boolean][] = [[0, true], [2, false], [3, true], [4, false], [6, true], [7, false]];
    const N = [4, 4, 5, 4, 3, 2, 3, 4, 2, 3, 2, 1, 0, 1, 2, 0];
    for (let k = 0; k * 8 * b < sn; k++) {
      for (const [i, d] of R) this.davul(t + (k * 8 + i) * b, d, 0.8);
      for (let i = 0; i < 4; i++) this.tone(HICAZ[N[(k * 4 + i) % 16]], t + (k * 8 + i * 2) * b, b * 1.9, { type: 'sawtooth', vol: 0.055, vibrato: 0.012, attack: 0.015 });
    }
  }

  /** Uçan kilim: rüzgâr uğultusu ve kavala benzeyen ağır nağme */
  ucus(sn: number): void {
    const c = this.ready();
    if (!c) return;
    const t = c.currentTime;
    this.noise(t, 0.9, 500, 0.3, 'bandpass', 2600);
    this.noise(t + 0.5, sn, 900, 0.14, 'bandpass', 700);
    const N = [2, 3, 4, 7, 6, 4, 5, 4, 3, 4, 2, 3, 1, 2, 0, 2];
    for (let i = 0; i * 0.42 < sn - 0.6; i++) this.tone(HICAZ[N[i % 16]] * 2, t + 0.35 + i * 0.42, 0.5, { type: 'sine', vol: 0.1, vibrato: 0.012, attack: 0.07 });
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
