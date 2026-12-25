import './style.css';
import { Sfx } from './audio.ts';
import { ARAC, AYAR, CAN, GEZI, SABIT, SOKAKLAR, STAT, Sim, sokakta } from './sim.ts';
import type { Ev, Guc, Kind, Mal } from './sim.ts';
import { KOSANLAR } from './kosanlar.ts';
import { HAZIR, SURUM } from './hazir.ts';
import { View } from './view.ts';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const pick = <T>(a: T[]): T => a[Math.floor(Math.random() * a.length)];

/**
 * Çarpılan şeyin sahibi ve sözü. Batman ağzı kuralları: sonda erkeğe "lo"; "ma" yalnız "sanki" anlamında; "-isan" eki yok.
 */
const SOZ: Record<Kind, [string, string[]]> = {
  tezgah: ['Pazarcı', ['Tezgâhı devirdin lo!', 'Domatesler gitti lo!']],
  kasa: ['Manav', ['Portakallar yola saçıldı lo!']],
  cuval: ['Baharatçı', ['İsotum yere döküldü lo!']],
  karpuz: ['Karpuzcu', ['Karpuzlarım gitti lo!', 'En tatlısını kırdın lo!']],
  tabure: ['Nene', ['Taburemi devirdin lo!']],
  branda: ['Butikçi', ['Elbiseleri yeni asmıştım!']],
  cam: ['Camcı', ['Cam var lo, cam!']],
  hali: ['Halıcı', ['Halıyı düşürdün lo!']],
  araba: ['Hamal', ['Yol ver lo, yük var!']],
  baloncu: ['Baloncu', ['Balonlar uçtu lo!']],
  halay: ['Halaybaşı', ['Halaya girecektin haber vereydin lo!', 'Halayı bozdun lo!']],
  yaya: ['Nene', ['Yavaş lo, düşüyordum!']],
  simitci: ['Simitçi', ['Simitler yere döküldü lo!']],
  motor: ['Motorcu', ['Önüne bak lo!']],
  cocuk: ['Nene', ['Çocuğa dikkat et lo!']],
  bidon: ['Peynirci', ['Peynir bidonum gitti lo!', 'Otlu peynir yere döküldü lo!']],
  kedi: ['Peynirci', ['Kedi peyniri kaptı, tut lo!']],
  sucuk: ['Mumbarcı', ['Mumbarları yeni asmıştım lo!', 'Mumbarlar yere düştü lo!']],
  merdiven: ['Usta', ['Merdiveni görmedin mi lo!']],
  hamal: ['Hamal', ['Sırtımda yük var lo!', 'Belim gitti lo!']],
  cekcek: ['Çırak', ['Yeri yeni yıkadım lo!']],
  ortu: ['Tablacı', ['Brandayı başıma yıktın lo!', 'Brandayı yeni germiştim lo!']],
  pano: ['Reklamcı', ['Panoyu görmedin mi lo!', 'Panoyu yeni diktik lo!']],
  havuz: ['Amca', ['Havuza düştün lo!', 'Üstün başın ıslandı lo!']],
  heykel: ['Amca', ['Koca heykeli görmedin mi lo!']],
  oto: ['Şoför', ['Arabayı çizdin lo!', 'Yolun ortasında ne işin var lo!']],
  otobus: ['Otobüsçü', ['Durak ileride lo!', 'Otobüsün önüne atlama lo!']],
  alcakpano: ['Reklamcı', ['Panoyu yeni diktik lo!', 'Üstünden atlasaydın ya lo!']],
  askipano: ['Reklamcı', ['Panoyu başıma yıktın lo!', 'Eğilseydin ya lo!']],
  takpano: ['Reklamcı', ['Koca panoyu görmedin mi lo!', 'Eğilseydin ya lo!']],
  dolmus: ['Dolmuşçu', ['Bineceksen el et lo!', 'Dolmuşu çizdin lo!']],
  kurye: ['Kurye', ['Pide soğuyor lo, çekil!', 'Siparişler döküldü lo!']],
  yolcu: ['Yolcu', ['Dolmuşu kaçırdım lo!', 'Önüme çıkma lo!']],
  bank: ['Amca', ['Bankı devirdin lo!', 'Şurada iki dakika oturacaktım lo!']],
  piknik: ['Nene', ['Sofrayı dağıttın lo!', 'Çayımız döküldü lo!']],
  flama: ['Genç', ['Süsleri yeni astık lo!']],
  misirci: ['Mısırcı', ['Mısırlar yere döküldü lo!', 'Kazanı devirdin lo!']],
  pamukcu: ['Pamuk şekerci', ['Şekerlerim gitti lo!']],
  bisikletli: ['Bisikletli', ['Önüne bak lo!']],
  mangal: ['Mangalcı', ['Mangalı devirdin lo!', 'Ciğerler yere düştü lo!']],
  kutuk: ['Çoban', ['Koca kütüğü görmedin mi lo!']],
  dal: ['Bekçi', ['Dalı kırdın lo!']],
  esek: ['Çoban', ['Eşeği ürküttün lo!', 'Odunlar döküldü lo!']],
  odun: ['Oduncu', ['Odunları yeni dizdim lo!']],
  koyun: ['Çoban', ['Sürüyü dağıttın lo!', 'Koyunlar kaçtı lo!']],
  balikkasa: ['Balıkçı', ['Balıklar yere döküldü lo!']],
  kaya: ['Amca', ['Koca kayayı görmedin mi lo!']],
  ag: ['Balıkçı', ['Ağımı yırttın lo!', 'Ağı yeni ördüm lo!']],
  balikci: ['Balıkçı', ['Alabalıklar gitti lo!', 'Tezgâhı devirdin lo!']],
  kayik: ['Kayıkçı', ['Kayığı yeni boyadım lo!']],
  kaz: ['Nene', ['Kazlarımı ürküttün lo!']],
  comlek: ['Çömlekçi', ['Çömleklerim kırıldı lo!']],
  kilim: ['Kilimci', ['Kilimlerimi yere serdin lo!', 'O kilimi elde dokudum lo!']],
  hediyelik: ['Hediyelikçi', ['Tabaklar kırıldı lo!', 'Tezgâhı devirdin lo!']],
  keci: ['Çoban', ['Keçileri ürküttün lo!']],
  yuvarkaya: ['Rehber', ['Kayadan taş düşüyor lo, dikkat!']],
  calicit: ['Bahçıvan', ['Çiti yeni budadım lo!']],
  elarabasi: ['Bahçıvan', ['Arabayı devirdin lo!', 'Çimleri yeni topladım lo!']],
  gulkemer: ['Bahçıvan', ['Güllerimi kırdın lo!']],
  cimbicme: ['Bahçıvan', ['Çim biçiyorum lo, görmüyor musun!']],
  caymasa: ['Çaycı', ['Çaylar döküldü lo!', 'Masayı devirdin lo!']],
  bariyer: ['Görevli', ['Bariyeri devirdin lo!', 'Sıraya gir lo!']],
  atkiip: ['Atkıcı', ['Atkılarım yere düştü lo!']],
  kofteci: ['Köfteci', ['Köfteler yere döküldü lo!', 'Ekmek arası yapıyordum lo!']],
  atkici: ['Atkıcı', ['Atkıları yeni dizdim lo!', 'Atkısız maça mı gidilir lo!']],
  engelcik: ['Antrenör', ['Zıpla dedim, yıkma lo!', 'Dizlerini kaldır lo!']],
  huni: ['Antrenör', ['Hunileri yeni dizdim lo!', 'Hunilerin içinden değil lo!']],
  filet: ['Antrenör', ['Fileyi yırttın lo!', 'Eğilseydin ya lo!']],
  baraj: ['Antrenör', ['Barajı dağıttın lo!', 'Frikik çalışıyorduk lo!']],
  topkafes: ['Malzemeci', ['Topları yeni topladım lo!', 'Toplar sahaya dağıldı lo!']],
  futbolcu: ['Topçu', ['Isınıyorduk lo!', 'Sen de takıma gel lo!']],
  calim: ['Topçu', ['Çalımımı bozdun lo!', 'Faul lo, faul!']],
  toplar: ['Malzemeci', ['Toplar kaçtı lo, tut!']],
};
/** Kilime binince aşağıdan bağırılanlar */
const UCUS = ['Ma uçuyorsun lo!', 'Kilim nereye gidiyor lo!', 'Yavaş git, düşme lo!', 'Kurban olayım, bizi de al lo!'];
const OVGU = ['Rüzgâr gibisin lo!', 'Maşallah lo!', 'Kurban olayım, böyle koş!', 'Helal olsun lo!'];
/** Aracın üstüne çıkınca şoförün dediği */
const CIKTI = ['İn arabamın üstünden lo!', 'Tepede ne işin var lo!', 'Kurban olayım, in aşağı lo!', 'Bileti yukarıdan mı kestin lo!'];
const GUC: Record<Guc, [string, string]> = {
  nazar: ['Nazar boncuğu', 'Bir çarpmadan korur'],
  sepet: ['Toplama sepeti', 'Yakındakileri kendine çeker'],
  davul: ['Davul zurna', 'Kimse durduramaz, her şey iki kat!'],
  ucus: ['Uçan kilim', 'Bağdaş kur, havadakileri topla!'],
};

/** On tanesi bir araya gelince: [yazı, saçılan renkler] */
const DEMET: Record<Mal, [string, number[]]> = {
  peynir: ['KİLO PEYNİR', [0xece2c6, 0xffffff, 0xb9a67c]],
  iskembe: ['KİLO İŞKEMBE', [0xd9bd90, 0xe9dcc6, 0xb08a5a]],
  portakal: ['KİLO PORTAKAL', [0xd0701c, 0xe09a4a, 0x3f6b35]],
  gul: ['DEMET GÜL', [0xb91f2b, 0xc9707a, 0xe6c8cb]],
  altin: ['BEŞİBİRYERDE', [0xf0b63a, 0xffdf8a, 0xb3121c]],
  misir: ['KOÇAN MISIR', [0xe0b03a, 0x7f9a45, 0xf0d080]],
  atki: ['TANE ATKI', [0xb01f2a, 0xefece4, 0xb01f2a]],
  top: ['TANE TOP', [0xf2f1ec, 0x26282a, 0x6a9a47]],
  dondurma: ['KÜLAH DONDURMA', [0xefe6d0, 0x9fb56c, 0xc08a48]],
  gelincik: ['DEMET GELİNCİK', [0xc4241a, 0x2f3a22, 0xe07a60]],
  balik: ['KASA BALIK', [0xb9bdb4, 0xc27a70, 0xcfe0e6]],
  incir: ['KİLO İNCİR', [0x54304e, 0xa83a48, 0x55803a]],
};
const MALLAR = Object.keys(DEMET) as Mal[];

const KALP = '<svg viewBox="0 0 24 22"><path d="M12 21C5 15.500 1 11.700 1 7a6 6 0 0 1 11-3.300A6 6 0 0 1 23 7c0 4.700-4 8.500-11 14z"/></svg>';
/** Telefonun hazır resimleri (doku.mjs) */
const HAZIR_KOK = `${import.meta.env.BASE_URL}m/t/`;
const LS = { best: 'bk2_rekor', ipucu: 'bk2_ipucu', kosan: 'bk2_kosan' };

/** Adresteki ?sokak= (yerlere bakmak için); yoksa Elma Sokağı */
const ADRES_SOKAK = Math.max(0, SOKAKLAR.findIndex((s) => s.id === new URLSearchParams(location.search).get('sokak')));

class Game {
  sim = new Sim(1);
  view = new View($<HTMLCanvasElement>('c'));
  sfx = new Sfx();
  state: 'giris' | 'oyun' | 'ara' | 'son' = 'giris';
  private best = Number(localStorage.getItem(LS.best) ?? 0);
  /** Her ipucu en çok iki kez gösterilir */
  private ipuclari: Record<string, number> = JSON.parse(localStorage.getItem(LS.ipucu) ?? '{}');
  private ipucuId = '';
  private kosan = KOSANLAR.find((k) => k.id === localStorage.getItem(LS.kosan)) ?? KOSANLAR[0];
  private balonT = 0;
  /** Şoförün son bağırdığı an */
  private ciktiT = -99;
  private sonT = 0;
  /** Sayaçta son toplanan şey görünür */
  private sonMal: Mal = 'peynir';
  /** Kovalayanın gecikmeli sözü */
  private bekleyen: { kim: string; soz: string; t: number } | null = null;

  constructor() {
    $('can').innerHTML = KALP.repeat(CAN);
    this.view.reset(this.sim);
    this.view.kosanSec(this.kosan.id);
    this.rekorYaz();
    $('degistir').onclick = () => this.menu();
    $('tekrar').onclick = () => this.start();
    $('basla').onclick = () => {
      if (this.bekliyor) return;
      this.bekliyor = true;
      if (this.view.hazir) this.kalaniBekle();
      else $('basla').textContent = 'HAZIRLANIYOR';
    };
    $('devam').onclick = () => this.pause(false);
    $('dur').onclick = () => this.pause(true);
    const ses = () => ($('ses').textContent = this.sfx.muted ? '🔇' : '🔊');
    ses();
    $('ses').onclick = () => {
      this.sfx.setMuted(!this.sfx.muted);
      ses();
    };
    document.addEventListener('visibilitychange', () => document.hidden && this.pause(true));
    this.bindInput();
    const fit = () => {
      this.view.resize(innerWidth, innerHeight);
      // Boyut değişince tuval silinir; sonraki kareyi beklemeden çiz
      if (this.view.hazir) this.render();
      else if (HAZIR) this.vitrinResmi();
    };
    addEventListener('resize', fit);
    fit();
  }

  /** BAŞLA'ya basıldı ama yol daha hazır değil: menü kullanılmaya devam eder, oyun hazır olunca kendiliğinden başlar */
  private bekliyor = false;
  /**
   * Yolun kalanı menüde hazırlanır ki koşarken yükleme yapılmasın, oyun takılmasın. BAŞLA'ya erken basan ilerlemeyi
   * düğmede görür. Bağlantı çok yavaşsa beklemenin sonu vardır: koşu başlar, yolun uzak yerleri o sırada iner.
   */
  private async kalaniBekle(): Promise<void> {
    const b = $('basla');
    for (const t = performance.now(); !this.view.tam && performance.now() - t < 12000; ) {
      this.view.calis(40);
      b.textContent = `HAZIRLANIYOR %${Math.round(this.view.oran * 100)}`;
      await new Promise((r) => setTimeout(r));
    }
    this.bekliyor = false;
    b.textContent = 'BAŞLA';
    this.start();
  }
  private vitrinResmi(): void {
    $<HTMLImageElement>('vitrin').src = `${HAZIR_KOK}giris_${this.kosan.id}_${innerHeight > innerWidth ? 'dik' : 'yan'}.webp${SURUM}`;
  }

  async yukle(): Promise<void> {
    const b = $<HTMLButtonElement>('basla');
    if (HAZIR) {
      this.vitrinResmi();
      this.yuzleriDiz(KOSANLAR.map((k) => `${HAZIR_KOK}yuz_${k.id}.webp${SURUM}`));
      for (const i of ['vitrin', 'yukle']) $(i).classList.remove('gizli');
      const cizgi = $('yukle').firstElementChild as HTMLElement;
      // Dosyalar inerken işlemci boştur: ses düzeneği o arada kurulur
      setTimeout(() => this.sfx.hazirla(), 150);
      await this.view.yukle((o) => {
        cizgi.style.transform = `scaleX(${o})`;
        if (this.bekliyor) b.textContent = `HAZIRLANIYOR %${Math.round(o * 100)}`;
      }, ADRES_SOKAK > 2);
      // İlk kare çizildikten sonra görüntü yerini canlı sahneye bırakır
      this.view.kosanSec(this.kosan.id);
      this.view.update(this.sim, 1 / 60);
      this.render();
      if (this.bekliyor) void this.kalaniBekle();
      else b.textContent = 'BAŞLA';
      for (const i of ['vitrin', 'yukle']) {
        $(i).classList.add('git');
        setTimeout(() => $(i).classList.add('gizli'), 400);
      }
      return;
    }
    b.disabled = true;
    // Ses düzeneği ilk toplananla, koşunun ortasında kurulup oyunu dondurmasın
    setTimeout(() => this.sfx.hazirla(), 150);
    await this.view.yukle((o) => (b.textContent = `YÜKLENİYOR %${Math.round(o * 100)}`), ADRES_SOKAK > 2);
    this.yuzleriDiz(this.view.yuzler());
    b.disabled = false;
    b.textContent = 'BAŞLA';
  }

  private yuzleriDiz(yuz: string[]): void {
    $('kosanlar').append(
      ...KOSANLAR.map((k, i) => {
        const d = document.createElement('button');
        d.role = 'radio';
        d.ariaLabel = k.ad;
        d.innerHTML = `<img src="${yuz[i]}" alt="" draggable="false">`;
        d.onclick = () => this.sec(i);
        return d;
      }),
    );
    this.sec(KOSANLAR.indexOf(this.kosan));
  }

  private rekorYaz(): void {
    $('rekor').textContent = this.best ? `En iyi: ${this.best} puan` : '';
  }

  /** Koşanı seçer ve akılda tutar */
  private sec(i: number): void {
    const k = KOSANLAR[(i + KOSANLAR.length) % KOSANLAR.length];
    if (k !== this.kosan) this.sfx.whoosh();
    this.kosan = k;
    localStorage.setItem(LS.kosan, k.id);
    this.view.kosanSec(k.id);
    if (HAZIR && !this.view.hazir) this.vitrinResmi();
    $('kAd').textContent = k.ad;
    $('kNe').textContent = k.ne;
    [...$('kosanlar').children].forEach((d, n) => (d.ariaChecked = String(KOSANLAR[n] === k)));
  }

  /** Başlama ekranına döner */
  menu(): void {
    this.sim = new Sim(1);
    this.view.reset(this.sim);
    this.view.vitrin = true;
    this.state = 'giris';
    this.rekorYaz();
    for (const i of ['son', 'ara', 'hud']) $(i).classList.add('gizli');
    $('giris').classList.remove('gizli');
  }

  /** Koşu hep Elma Sokağı'ndan başlar. Adresin sonuna ?sokak=hasankeyf yazılırsa oradan başlar (yerlere bakmak için) */
  start(seed = Math.floor(Math.random() * 1e9), sokak = ADRES_SOKAK): void {
    this.sim = new Sim(seed, sokak, this.kosan.hal);
    this.view.reset(this.sim);
    this.view.basla();
    this.state = 'oyun';
    for (const i of ['giris', 'son', 'ara']) $(i).classList.add('gizli');
    $('hud').classList.remove('gizli');
    this.ipucuId = '';
    this.ciktiT = -99;
    this.balonT = 0;
    this.bekleyen = null;
    $('balon').classList.remove('gor');
    this.ucan(SOKAKLAR[sokak].ad);
  }

  pause(on: boolean): void {
    if (on && this.state !== 'oyun') return;
    this.state = on ? 'ara' : 'oyun';
    $('ara').classList.toggle('gizli', !on);
  }

  private bindInput(): void {
    const keys: Record<string, 'left' | 'right' | 'jump' | 'slide'> = {
      ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'jump', KeyW: 'jump', Space: 'jump', ArrowDown: 'slide', KeyS: 'slide',
    };
    addEventListener('keydown', (e) => {
      if (e.repeat) return;
      if (this.state === 'giris' && this.view.hazir) {
        const y = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1 }[e.code];
        if (y) this.sec(KOSANLAR.indexOf(this.kosan) + y);
        // Boşluk ve Enter, üstünde durulan düğmeyi zaten çalıştırır
        else if (e.code === 'Enter' && !(e.target instanceof HTMLButtonElement)) $('basla').click();
        return;
      }
      if (e.code === 'Escape' || e.code === 'KeyP') return this.pause(this.state === 'oyun');
      const a = keys[e.code];
      if (!a || this.state !== 'oyun') return;
      e.preventDefault();
      this.sim.press(a);
    });
    // Parmak kalkmadan yön değiştirerek art arda komut verilebilir (sağ, sonra yukarı)
    const c = $('c');
    let x = 0;
    let y = 0;
    let down = false;
    let bekle = 0;
    let son = '';
    c.addEventListener('pointerdown', (e) => {
      [x, y, down, bekle, son] = [e.clientX, e.clientY, true, 0, ''];
    });
    c.addEventListener('pointermove', (e) => {
      if (!down || this.state !== 'oyun') return;
      // Bir kaydırmanın devamı ikinci komut sayılmasın
      if (e.timeStamp < bekle) {
        [x, y] = [e.clientX, e.clientY];
        return;
      }
      const dx = e.clientX - x;
      const dy = e.clientY - y;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 30) return;
      [x, y] = [e.clientX, e.clientY];
      const a = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'jump' : 'slide';
      // Uzun kaydırma tek komuttur; parmak kalkmadan yalnız yön değişirse yenisi verilir
      if (a !== son) this.sim.press(a);
      son = a;
      bekle = e.timeStamp + 90;
    });
    const up = () => (down = false);
    c.addEventListener('pointerup', up);
    c.addEventListener('pointercancel', up);
  }

  // -------------------------------------------------------------- Ekran

  private balon(kim: string, soz: string, sn = 1.7): void {
    $('kim').textContent = kim;
    // Sözler erkeğe göre yazıldı; kadına "le" denir
    $('soz').textContent = soz.replace(/\blo\b/g, this.kosan.hitap);
    $('balon').classList.add('gor');
    this.balonT = sn;
  }

  private ucan(t: string, tip = ''): void {
    const s = document.createElement('span');
    s.textContent = t;
    s.className = tip;
    const k = $('ucan');
    // Yazılar üst üste binmesin
    while (k.children.length > 1) k.firstElementChild!.remove();
    k.append(s);
    setTimeout(() => s.remove(), 1100);
  }

  private on(e: Ev): void {
    const { sfx, view, sim } = this;
    switch (e.t) {
      case 'serit': return sfx.whoosh();
      case 'zipla': return sfx.jump();
      case 'kay': return sfx.slide();
      case 'gul':
        this.sonMal = e.mal;
        return sfx.coin(e.seri);
      case 'demet':
        sfx.kutlama(e.n % 5 === 0 ? 2 : 1);
        view.sac(DEMET[e.mal][1], 14, sim.x, sim.y + 1.2, sim.s);
        this.ucan(`${e.n > 1 ? e.n : 'BİR'} ${DEMET[e.mal][0]}!`, 'gul');
        if (e.n % 3 === 0) this.balon(sokakta(sim.s).sokak.id === 'stadyum' ? 'Taraftar' : 'Esnaf', pick(OVGU));
        return;
      case 'guc':
        if (e.guc === 'davul') sfx.halay(sim.davulT);
        else if (e.guc === 'sepet') sfx.magnet();
        else if (e.guc === 'ucus') {
          sfx.ucus(sim.ucusT);
          this.balon(sokakta(sim.s).sokak.id === 'stadyum' ? 'Taraftar' : 'Esnaf', pick(UCUS), 1.8);
        }
        else sfx.bonus();
        $('gucAd').textContent = GUC[e.guc][0];
        $('gucNe').textContent = GUC[e.guc][1];
        $('gucYazi').classList.add('gor');
        this.gucT = 1.8;
        return;
      case 'nazar':
        sfx.bonus();
        return this.ucan('NAZAR BONCUĞU KORUDU!', 'mavi');
      case 'kirdi':
        sfx.stumble();
        view.carpma(sim, e.kind, false);
        return;
      case 'carp': {
        view.carpma(sim, e.kind, !SABIT.includes(e.kind));
        sfx.stumble();
        if (ARAC.includes(e.kind)) sfx.korna();
        const [kim, l] = SOZ[e.kind];
        this.balon(kim, pick(l), 1.5);
        if (!SABIT.includes(e.kind) && e.can > 0) this.bekleyen = { kim, soz: pick(e.can === 1 ? ['Yakalarsam görürsün lo!', 'Az kaldı, yakalıyorum!'] : ['Dur lo, kaçma!', 'Gel lo buraya!']), t: 1.5 };
        return;
      }
      case 'cikti':
        sfx.tavan();
        view.sac([0xd8d4c8, 0xffe2a0], 6, sim.x, sim.y + 0.1, sim.s, 0.5);
        // Şoför her seferinde değil, arada bir bağırır
        if (sim.time - this.ciktiT > 9) {
          this.ciktiT = sim.time;
          this.balon(SOZ[e.kind][0], pick(CIKTI), 1.4);
        }
        return;
      case 'indi': return sfx.slide();
      case 'can': return sfx.bonus();
      case 'sokak':
        this.ucan(e.sokak.ad);
        if (e.sokak.id === 'gulistan') sfx.kutlama(2);
        if (e.sokak.id === 'stadyum') this.balon('Taraftar', 'Haydi Batman, haydi!', 2.2);
        return;
      case 'son':
        sfx.kutlama(3);
        view.sac([0xffc53d, 0xd8202c, 0xffffff, 0x35b34a], 60, sim.x, 1.6, sim.s + 2, 1.4);
        if (e.sokak.id === 'gulistan') {
          this.ucan('HEYKELE VARDIN! +50 GÜL', 'gul');
          return this.balon('Amca', 'Helal olsun lo! Şimdi bulvara koş!', 2.4);
        }
        if (e.sokak.id === 'ata') {
          this.ucan('DÖRTYOLA VARDIN! +50 ALTIN', 'gul');
          return this.balon('Dolmuşçu', 'Maşallah lo! Akşam oldu, parka koş!', 2.4);
        }
        const [ne, kim, soz] = {
          ozal: ['BULVAR BİTTİ! +50 ALTIN', 'Amca', 'Gün doğuyor lo, çay kenarına koş!'],
          istiklal: ['PARKI GEÇTİN! +50 MISIR', 'Mısırcı', 'Maşallah lo! Bugün antrenman var, stadyuma koş!'],
          batiraman: ['STADYUMA VARDIN! +50 ATKI', 'Atkıcı', 'Hoş geldin lo! Kapı öbür tarafta, etrafını dolan!'],
          stadyum: ['SAHAYI GEÇTİN! +50 TOP', 'Antrenör', 'Helal olsun lo! Şimdi Site’ye koş, orası serindir!'],
          site: ['SİTE’Yİ GEÇTİN! +50 DONDURMA', 'Bahçıvan', 'Maşallah lo! Şimdi Kıra Dağı’na çık!'],
          kira: ['DAĞI AŞTIN! +50 GELİNCİK', 'Çoban', 'Helal olsun lo! Malabadi aşağıda!'],
          malabadi: ['MALABADİ’Yİ GEÇTİN! +50 BALIK', 'Balıkçı', 'Koca köprüyü geçtin lo! Hasankeyf’e koş!'],
          hasankeyf: ['HASANKEYF’E VARDIN! +50 İNCİR', 'Amca', 'Kurban olayım! Çarşıya dön, bir daha koşalım!'],
        }[e.sokak.id as string]!;
        this.ucan(ne, 'gul');
        return this.balon(kim, soz, 2.4);
      case 'bitti':
        sfx.crash();
        this.sonT = 1.7;
        return;
    }
  }
  private gucT = 0;

  private hudEski: Record<string, unknown> = {};
  /** Ekrandaki yazı yalnız değişince yazılır; telefonda her karede sayfa yeniden hesaplanmasın */
  private degisti(ad: string, v: unknown): boolean {
    if (this.hudEski[ad] === v) return false;
    this.hudEski[ad] = v;
    return true;
  }
  private hud(): void {
    const g = this.sim;
    const { sokak, q } = sokakta(g.s);
    const yaz = (id: string, v: string) => this.degisti(id, v) && ($(id).textContent = v);
    const goster = (id: string, v: boolean) => this.degisti(`${id}?`, v) && $(id).classList.toggle('gizli', !v);
    const oran = (id: string, k: number) => {
      const v = Math.round(Math.min(1, Math.max(0, k)) * 50) / 50;
      if (this.degisti(`${id}%`, v)) $(id).style.setProperty('--k', String(v));
    };
    const m = Math.max(0, Math.round((sokak.hedef - q) / 10) * 10);
    yaz('cadde', sokak.ad);
    yaz('metre', m ? `${sokak.hedefYazi} ${m} m` : `${sokak.hedefAd}!`);
    const yol = Math.round(Math.min(1, q / sokak.hedef) * 200) / 200;
    if (this.degisti('yol', yol)) $('yol').style.transform = `scaleX(${yol})`;
    // Sokak değişince sayaç o sokağın malına döner
    const burada = { elma: ['peynir', 'iskembe'], carsi: ['portakal'], gulistan: ['gul'], ata: ['altin'], ozal: ['altin'], istiklal: ['misir'], batiraman: ['atki'], stadyum: q < STAT.on ? ['atki', 'top'] : ['top', 'atki'], site: ['dondurma'], kira: ['gelincik'], malabadi: ['balik'], hasankeyf: ['incir'] }[sokak.id] as Mal[];
    if (!burada.includes(this.sonMal)) this.sonMal = burada[0];
    yaz('gul', String(g.sayi[this.sonMal]));
    if (this.degisti('mal', this.sonMal)) for (const k of MALLAR) $(`ic_${k}`).classList.toggle('gizli', k !== this.sonMal);
    yaz('puan', `${g.puan} puan`);
    if (this.degisti('can', g.can)) [...$('can').children].forEach((c, i) => c.classList.toggle('bos', i >= g.can));
    // Çalışan güçler
    goster('gSepet', g.sepetT > 0);
    goster('gDavul', g.davulT > 0);
    goster('gUcus', g.ucusT > 0);
    goster('gNazar', !!g.kalkan);
    oran('gUcus', g.ucusT / AYAR.ucusSure);
    oran('gSepet', g.sepetT / AYAR.sepetSure);
    oran('gDavul', g.davulT / AYAR.davulSure);
    this.ipucu();
  }

  /** İlk koşularda yaklaşan engelin nasıl geçileceğini yazar. */
  private ipucu(): void {
    const g = this.sim;
    let id = '';
    let t = '';
    const o = g.obs.find((q) => !q.hit && q.s - g.s > 0 && (q.s - g.s) / (g.speed - q.vs) < 1.2 && Math.abs(q.x - g.x) < q.halfW + 0.4);
    if (o && g.y < 0.8) [id, t] = o.kind === 'oto' ? [`bin${o.id}`, 'Yukarı kaydır, arabanın üstüne çık'] : o.top < 1 ? [`zipla${o.id}`, 'Yukarı kaydır, zıpla'] : o.bottom > 0.9 ? [`egil${o.id}`, 'Aşağı kaydır, eğil'] : [`kac${o.id}`, 'Yana kaydır, kaç'];
    if (id !== this.ipucuId) {
      this.ipucuId = id;
      const tur = id.replace(/\d+$/, '');
      const n = this.ipuclari[tur] ?? 0;
      const goster = !!id && n < 3;
      if (goster) {
        this.ipuclari[tur] = n + 1;
        localStorage.setItem(LS.ipucu, JSON.stringify(this.ipuclari));
        $('ipucu').textContent = t;
      }
      $('ipucu').classList.toggle('gor', goster);
    }
  }

  private finish(): void {
    const g = this.sim;
    this.state = 'son';
    const rekor = g.puan > this.best;
    if (rekor) localStorage.setItem(LS.best, String((this.best = g.puan)));
    $('hud').classList.add('gizli');
    $('son').classList.remove('gizli');
    const [kim] = SOZ[g.sonKind];
    const m = Math.round(g.metre);
    const { sokak } = sokakta(g.s);
    $('manset').textContent = g.tur > 3 ? `BATMAN BU KOŞUYU KONUŞUYOR: ŞEHRİ ${g.tur - 1} KEZ DOLAŞTI!` : g.tur > 1 ? 'HASANKEYF’E VARDI, DÖNÜŞTE YAKALANDI!' : GEZI.includes(sokak.id) ? `ŞEHRİ AŞTI, ${sokak.yer.toLocaleUpperCase('tr')} YAKALANDI!` : g.heykel ? 'HEYKELİ GEÇTİ, BULVARDA YAKALANDI!' : m < 120 ? 'DAHA SOKAĞIN BAŞINDA YAKALANDI!' : `${sokak.yer.toLocaleUpperCase('tr')} KOVALAMACA!`;
    $('haber').textContent = `${kim}, ${this.kosan.kimi} ${sokak.yer} yakaladı.`;
    for (const k of MALLAR) {
      $(`s_${k}`).textContent = String(g.sayi[k]);
      $(`s_${k}`).parentElement!.classList.toggle('gizli', !g.sayi[k]);
    }
    $('sYol').textContent = String(m);
    $('sPuan').textContent = String(g.puan);
    $('sRekor').textContent = rekor ? 'Yeni rekor!' : `En iyi: ${this.best} puan`;
  }

  // -------------------------------------------------------------- Döngü

  /** Bağlantı çok yavaşsa ve ilerideki yol daha inmediyse koşan olduğu yerde koşar; yol gelince kendiliğinden sürer */
  private yolBekle = false;

  update(dt: number): void {
    this.yolBekle = this.state === 'oyun' && this.view.yolYok(this.sim.s);
    if (this.state === 'oyun' && !this.yolBekle) {
      this.sim.step(dt);
      for (const e of this.sim.events) this.on(e);
      this.sim.events.length = 0;
      this.hud();
      if ((this.balonT -= dt) <= 0) $('balon').classList.remove('gor');
      if ((this.gucT -= dt) <= 0) $('gucYazi').classList.remove('gor');
      if (this.bekleyen && (this.bekleyen.t -= dt) <= 0) {
        if (!this.sim.over) this.balon(this.bekleyen.kim, this.bekleyen.soz, 1.4);
        this.bekleyen = null;
      }
      if (this.sim.over && (this.sonT -= dt) <= 0) this.finish();
    }
    if (this.state !== 'ara') this.view.update(this.sim, dt);
    this.sfx.su(this.state === 'oyun' ? Math.max(0, 1 - Math.abs(this.view.fiskiyeS - this.sim.s) / 55, this.view.suSesi(this.sim.s)) : 0);
    this.sfx.tribun(this.state === 'oyun' ? this.view.tribunde(this.sim.s) : 0);
  }

  render(): void {
    this.view.render(this.state !== 'oyun' || this.yolBekle);
  }
}

const game = new Game();
game.yukle().catch((e) => {
  console.error(e);
  // Bağlantı koptuysa düğme yeniden dener
  const b = $<HTMLButtonElement>('basla');
  b.disabled = false;
  b.textContent = 'YENİDEN DENE';
  b.onclick = () => location.reload();
});
let last = performance.now();
const loop = (t: number) => {
  const dt = Math.min(1 / 30, (t - last) / 1000);
  last = t;
  if (!(window as unknown as { DUR?: boolean }).DUR) {
    game.update(dt);
    game.render();
  }
  requestAnimationFrame(loop);
};
requestAnimationFrame(loop);
if (import.meta.env.DEV && new URLSearchParams(location.search).has('debug')) Object.assign(window, { game });
