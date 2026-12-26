import { Sfx } from './audio.ts';
import { ARAC, AYAR, BAS, DONGU, GEZI, SOKAKLAR, STAT, Sim, cikilir, sokakta } from './sim.ts';
import type { Ev, Guc, Kind, Mal } from './sim.ts';
import { KOSANLAR } from './kosanlar.ts';
import { SURUM } from './hazir.ts';
import { MANZARA, durak, manzaraAdres } from './giris.ts';
import { DEVAM_ENAZ, DEVAM_HAKKI, REKLAM_SN, bosMu, boslukSay, esnaflariAl, gorselYolu, reklamSec, resimleriIndir, say, sokaktakiler, waAdres, waNumara } from './esnaf.ts';
import { KATEGORILER, RENKLER } from './esnaflar.js';
import type { Esnaf } from './esnaflar.js';
import { View } from './view.ts';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const pick = <T>(a: T[]): T => a[Math.floor(Math.random() * a.length)];

/**
 * Çarpılan şeyin sahibi ve sözü. Batman ağzı kuralları: sonda erkeğe "lo"; "ma" yalnız "sanki" anlamında; "-isan" eki yok.
 */
const SOZ: Record<Kind, [string, string[]]> = {
  tezgah: ['Pazarcı', ['Tezgâhı devirdin lo!', 'Domatesler gitti lo!']],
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
  plasbar: ['Usta', ['Bariyeri devirdin lo!', 'Üstünden atlasaydın ya lo!']],
  koni: ['Usta', ['Konileri dağıttın lo!', 'Yolu yeni kapattık lo!']],
  meyve: ['Manav', ['Portakallar yola saçıldı lo!', 'Kasaları devirdin lo!']],
  boybar: ['Usta', ['Eğilseydin ya lo!', 'Koca bariyeri görmedin mi lo!']],
  boru: ['Petrolcü', ['Boruya çarptın lo!', 'Petrol hattı bu lo, eğil!']],
  konteyner: ['Temizlikçi', ['Çöpü yola döktün lo!', 'Konteyneri görmedin mi lo!']],
  moloz: ['Usta', ['Molozu yeni doldurduk lo!']],
  triportor: ['Triportörcü', ['Karpuzlar gitti lo!', 'Önüme atlama lo!']],
  kamyonet: ['Karpuzcu', ['Karpuzları ezdin lo!', 'Kamyoneti çizdin lo!']],
  traktor: ['Çiftçi', ['Saman yola döküldü lo!', 'Traktörün önüne çıkma lo!']],
  kamyon: ['Kamyoncu', ['Yolu kapatma lo!', 'Koca kamyonu görmedin mi lo!']],
  rampa: ['Çekici', ['Rampadan çıkacaktın lo!']],
  heykel: ['Amca', ['Koca heykeli görmedin mi lo!']],
  oto: ['Şoför', ['Arabayı çizdin lo!', 'Yolun ortasında ne işin var lo!']],
  otobus: ['Otobüsçü', ['Durak ileride lo!', 'Otobüsün önüne atlama lo!']],
  alcakpano: ['Reklamcı', ['Panoyu yeni diktik lo!', 'Üstünden atlasaydın ya lo!']],
  askipano: ['Reklamcı', ['Panoyu başıma yıktın lo!', 'Eğilseydin ya lo!']],
  takpano: ['Reklamcı', ['Koca panoyu görmedin mi lo!', 'Eğilseydin ya lo!']],
  dolmus: ['Dolmuşçu', ['Bineceksen el et lo!', 'Dolmuşu çizdin lo!']],
  kurye: ['Kurye', ['Pide soğuyor lo, çekil!', 'Siparişler döküldü lo!']],
  yolcu: ['Yolcu', ['Dolmuşu kaçırdım lo!', 'Önüme çıkma lo!']],
  piknik: ['Nene', ['Sofrayı dağıttın lo!', 'Çayımız döküldü lo!']],
  flama: ['Genç', ['Süsleri yeni astık lo!']],
  misirci: ['Mısırcı', ['Mısırlar yere döküldü lo!', 'Kazanı devirdin lo!']],
  pamukcu: ['Pamuk şekerci', ['Şekerlerim gitti lo!']],
  bisikletli: ['Bisikletli', ['Önüne bak lo!']],
  mangal: ['Mangalcı', ['Mangalı devirdin lo!', 'Ciğerler yere düştü lo!']],
  koyun: ['Çoban', ['Sürüyü dağıttın lo!', 'Koyunlar kaçtı lo!']],
  balikci: ['Balıkçı', ['Alabalıklar gitti lo!', 'Tezgâhı devirdin lo!']],
  kayik: ['Kayıkçı', ['Kayığı yeni boyadım lo!']],
  comlek: ['Çömlekçi', ['Çömleklerim kırıldı lo!']],
  kilim: ['Kilimci', ['Kilimlerimi yere serdin lo!', 'O kilimi elde dokudum lo!']],
  hediyelik: ['Hediyelikçi', ['Tabaklar kırıldı lo!', 'Tezgâhı devirdin lo!']],
  keci: ['Çoban', ['Keçileri ürküttün lo!']],
  calicit: ['Bahçıvan', ['Çiti yeni budadım lo!']],
  gulkemer: ['Bahçıvan', ['Güllerimi kırdın lo!']],
  cimbicme: ['Bahçıvan', ['Çim biçiyorum lo, görmüyor musun!']],
  caymasa: ['Çaycı', ['Çaylar döküldü lo!', 'Masayı devirdin lo!']],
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
/** Çarpılan şeyin sahibi kovalarken, sonra da soluğu kesilince */
const KOVALA = ['Dur lo, kaçma!', 'Gel lo buraya!', 'Yakalarsam görürsün lo!', 'Az kaldı, yakalıyorum lo!'];
const ATLATTI = ['Soluğum kesildi lo!', 'Bir daha buradan geçme lo!', 'Çok hızlısın lo, kurban olayım!', 'Git lo git, yetişemedim!'];
/** Aracın üstüne çıkınca şoförün dediği */
const CIKTI = ['İn arabamın üstünden lo!', 'Tepede ne işin var lo!', 'Kurban olayım, in aşağı lo!', 'Bileti yukarıdan mı kestin lo!'];
const GUC: Record<Guc, [string, string]> = {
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

/** Telefonun hazır resimleri (doku.mjs) */
const HAZIR_KOK = `${import.meta.env.BASE_URL}m/t/`;
const LS = { best: 'bk2_rekor', uzak: 'bk2_uzak', ipucu: 'bk2_ipucu', kosan: 'bk2_kosan' };

/** Adresteki ?sokak= (yerlere bakmak için); yoksa Elma Sokağı */
const ADRES_SOKAK = Math.max(0, SOKAKLAR.findIndex((s) => s.id === new URLSearchParams(location.search).get('sokak')));

/** 3-2-1 sayarken her sayının süresi (sn) */
const SAYIM = 0.7;

class Game {
  sim = new Sim(1);
  view = new View($<HTMLCanvasElement>('c'));
  sfx = new Sfx();
  /** teklif: yakalandı, devam soruluyor; reklam: esnaf reklamı açık; say: 3-2-1, koşu birazdan sürer */
  state: 'giris' | 'oyun' | 'ara' | 'teklif' | 'reklam' | 'say' | 'son' = 'giris';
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
    this.view.reset(this.sim);
    this.view.kosanSec(this.kosan.id);
    this.rekorYaz();
    $('degistir').onclick = () => this.menu();
    $('tekrar').onclick = () => this.start();
    $('basla').onclick = () => {
      if (this.bekliyor) return;
      this.bekliyor = true;
      if (this.view.hazir) this.kalaniBekle();
    };
    $('devam').onclick = () => this.pause(false);
    $('dur').onclick = () => this.pause(true);
    const sesler = [$('ses'), $('sesG')];
    const ses = () => {
      for (const b of sesler) [b.textContent, b.ariaLabel] = this.sfx.muted ? ['🔇', 'Sesi aç'] : ['🔊', 'Sesi kapat'];
    };
    ses();
    for (const b of sesler)
      b.onclick = () => {
        this.sfx.setMuted(!this.sfx.muted);
        ses();
      };
    $('onceki').onclick = () => this.sec(KOSANLAR.indexOf(this.kosan) - 1);
    $('sonraki').onclick = () => this.sec(KOSANLAR.indexOf(this.kosan) + 1);
    this.kaydirSec();
    this.gununuYaz();
    void esnaflariAl().then(() => {
      say(this.gununuYaz(), 'giris');
      this.listeGeldi = true;
    });
    $('izle').onclick = () => this.reklamAc();
    $('surdur').onclick = () => this.surdur();
    $('bitir').onclick = $('vazgec').onclick = () => this.finish();
    for (const a of [$('rAra'), $('rGit')]) a.onclick = () => this.ilan && say(this.ilan, 'tik');
    document.addEventListener('visibilitychange', () => document.hidden && this.pause(true));
    this.bindInput();
    const fit = () => {
      this.view.resize(innerWidth, innerHeight);
      // Boyut değişince tuval silinir; sonraki kareyi beklemeden çiz
      if (this.view.hazir) this.render();
      else this.vitrinResmi();
    };
    addEventListener('resize', fit);
    fit();
  }

  /** Karşılama ekranındaki "Günün esnafı"; satılmamışsa WhatsApp'a çağırır */
  private gununuYaz(): Esnaf {
    const e = reklamSec('giris');
    const bos = bosMu(e);
    const adres = bos ? waAdres() : e.adres;
    const g = $<HTMLAnchorElement>('gunun');
    const [ad, yazi] = g.querySelectorAll<HTMLElement>('b, span');
    g.querySelector('small')!.textContent = bos ? 'REKLAM' : 'GÜNÜN ESNAFI';
    ad.textContent = bos ? 'Buraya reklam ver' : e.ad;
    yazi.textContent = bos ? adres && 'WhatsApp’tan yaz' : e.aciklama || e.satir;
    if (adres) Object.assign(g, { href: adres, target: '_blank', rel: 'noopener sponsored', onclick: () => say(e, 'tik') });
    else g.removeAttribute('href');
    return e;
  }

  /** Sokakta hangi gözde kimin reklamı asılı; bu koşuda önünden geçilenler koşu bitince birer kez sayılır */
  private asili = new Map<string, Esnaf>();
  private gorulen = new Set<string>();
  private gorulenSay(): void {
    const l = new Set([...this.gorulen].map((g) => this.asili.get(g)));
    this.gorulen.clear();
    for (const e of l) e ? say(e, 'sokak') : boslukSay('sokak');
  }

  /** BAŞLA'ya basıldı ama yol daha hazır değil: menü kullanılmaya devam eder, oyun hazır olunca kendiliğinden başlar */
  private bekliyor = false;
  /**
   * Yolun kalanı menüde hazırlanır ki koşarken yükleme yapılmasın, oyun takılmasın. BAŞLA'ya erken basan ilerlemeyi
   * düğmede görür. Bağlantı çok yavaşsa beklemenin sonu vardır: koşu başlar, yolun uzak yerleri o sırada iner.
   */
  private async kalaniBekle(): Promise<void> {
    for (const t = performance.now(); !this.view.tam && performance.now() - t < 12000; ) {
      this.view.calis(40);
      this.baslaYaz(0.8 + 0.2 * this.view.oran);
      await new Promise((r) => setTimeout(r));
    }
    this.bekliyor = false;
    this.baslaYaz();
    this.start();
  }
  private vitrinResmi(): void {
    $<HTMLImageElement>('vitrin').src = `${HAZIR_KOK}giris_${this.kosan.id}_${innerHeight > innerWidth ? 'dik' : 'yan'}.webp${SURUM}`;
  }

  /** Düğmedeki yazı; yüzde verilirse düğmenin altındaki çubuk da dolar */
  private baslaYaz(oran?: number): void {
    const y = this.bekliyor && oran !== undefined ? `HAZIRLANIYOR %${Math.round(oran * 100)}` : 'BAŞLA';
    if ($('baslaYazi').textContent !== y) $('baslaYazi').textContent = y;
    $('basla').classList.toggle('bekler', y !== 'BAŞLA');
    if (oran !== undefined) $('yukle').style.transform = `scaleX(${oran})`;
  }

  async yukle(): Promise<void> {
    this.vitrinResmi();
    this.yuzleriDiz(KOSANLAR.map((k) => `${HAZIR_KOK}yuz_${k.id}.webp${SURUM}`));
    // Ses düzeneği ilk toplananla, koşunun ortasında kurulup oyunu dondurmasın; dosyalar inerken işlemci boştur
    setTimeout(() => this.sfx.hazirla(), 150);
    await this.view.yukle((o) => this.baslaYaz(o * 0.8), ADRES_SOKAK > 2);
    this.view.kosanSec(this.kosan.id);
    this.view.update(this.sim, 1 / 60);
    // Koşunun ilk karesi burada bir kez çizilir, başlayınca takılmasın; sonra canlı sahne resimlerin yerini alır
    this.view.render(true);
    const m = $<HTMLImageElement>('manzara');
    await m.decode().then(() => this.view.perde.koy(m, MANZARA[0].ak), () => 0);
    this.view.update(this.sim, 1 / 60);
    this.render();
    $('acilis').classList.add('git');
    setTimeout(() => $('acilis').classList.add('gizli'), 400);
    if (this.bekliyor) void this.kalaniBekle();
    else this.baslaYaz(0.8);
  }

  /** Oyun hazır olduktan sonra öbür manzaralar tek tek iner ve sırayla geçer */
  private manzaraN = 0;
  private manzaraT = 5;
  private manzaraIner = false;
  /** Reklam listesi indi, sokağa asılmayı bekliyor */
  private listeGeldi = false;
  private manzaralar(dt: number): void {
    if (this.view.tam) $('yukle').classList.add('git');
    else if (!this.bekliyor) this.baslaYaz(0.8 + 0.2 * this.view.oran);
    if (this.view.tam && this.listeGeldi) {
      this.listeGeldi = false;
      resimleriIndir();
      void this.view.esnafAs(sokaktakiler).then((l) => (this.asili = l));
    }
    if (!this.view.tam || this.manzaraIner || (this.manzaraT -= dt) > 0) return;
    this.manzaraIner = true;
    const n = (this.manzaraN + 1) % MANZARA.length;
    const r = new Image();
    r.src = manzaraAdres(MANZARA[n], innerHeight > innerWidth);
    r.decode().then(
      () => {
        this.manzaraN = n;
        this.manzaraT = 6.5;
        this.view.perde.koy(r, MANZARA[n].ak);
        this.durakGoster();
      },
      () => (this.manzaraT = 15),
    ).finally(() => (this.manzaraIner = false));
  }

  /** Güzergâh: arkada görünen yer ve en uzağa varılan durak */
  private durakGoster(): void {
    const uzak = Number(localStorage.getItem(LS.uzak) ?? 0);
    const son = uzak ? sokakta(Math.min(uzak + BAS, DONGU - 1)).i : -1;
    const n = durak(MANZARA[this.manzaraN]);
    if (!$('duraklar').childElementCount) $('duraklar').append(...SOKAKLAR.map(() => document.createElement('li')));
    [...$('duraklar').children].forEach((d, i) => (d.className = `${i <= son ? 'var' : ''}${i === n ? ' simdi' : ''}`));
    $('gYer').textContent = SOKAKLAR[n].ad;
    $('gUzak').textContent = son < 0 ? `${SOKAKLAR.length} durak, Hasankeyf’e ${(SOKAKLAR.slice(0, -1).reduce((t, q) => t + q.uzunluk, -BAS) / 1000).toLocaleString('tr', { maximumFractionDigits: 1 })} km` : son === SOKAKLAR.length - 1 ? 'Hasankeyf’e vardın!' : `En uzağın: ${SOKAKLAR[son].ad}`;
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
    $('rekor').classList.toggle('gizli', !this.best);
    $('rekorN').textContent = this.best.toLocaleString('tr');
    this.durakGoster();
  }

  /** Koşanı seçer ve akılda tutar */
  private sec(i: number): void {
    const k = KOSANLAR[(i + KOSANLAR.length) % KOSANLAR.length];
    if (k !== this.kosan) this.sfx.whoosh();
    this.kosan = k;
    localStorage.setItem(LS.kosan, k.id);
    this.view.kosanSec(k.id);
    if (!this.view.hazir) this.vitrinResmi();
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
    this.devamN = 0;
    this.gorulen.clear();
    this.eskiRekor = this.best;
    for (const i of ['giris', 'son', 'ara']) $(i).classList.add('gizli');
    $('hud').classList.remove('gizli');
    // Kısa bir kararma sahne değişimini örter
    $('gec').classList.remove('ac');
    void $('gec').offsetWidth;
    $('gec').classList.add('ac');
    this.ipucuId = '';
    this.ciktiT = -99;
    this.balonT = 0;
    this.bekleyen = null;
    $('balon').classList.remove('gor');
    this.ucan(SOKAKLAR[sokak].ad);
  }

  pause(on: boolean): void {
    if (this.state !== (on ? 'oyun' : 'ara')) return;
    this.state = on ? 'ara' : 'oyun';
    $('ara').classList.toggle('gizli', !on);
  }

  /** Karşılama ekranında parmağı yana kaydırmak koşanı değiştirir */
  private kaydirSec(): void {
    let x = NaN;
    const g = $('giris');
    g.addEventListener('pointerdown', (e) => (x = (e.target as HTMLElement).closest('#basla, a') ? NaN : e.clientX));
    g.addEventListener('pointermove', (e) => {
      const d = e.clientX - x;
      if (!(Math.abs(d) > 45)) return;
      x = NaN;
      this.sec(KOSANLAR.indexOf(this.kosan) + (d < 0 ? 1 : -1));
    });
    for (const o of ['pointerup', 'pointercancel']) g.addEventListener(o, () => (x = NaN));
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
      if (e.code === 'Enter' && this.state === 'teklif' && !(e.target instanceof HTMLButtonElement)) return this.reklamAc();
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
      case 'kirdi':
        sfx.stumble();
        view.carpma(sim, e.kind, false);
        return;
      case 'carp': {
        view.carpma(sim, e.kind, true);
        sfx.stumble();
        if (ARAC.includes(e.kind)) sfx.korna();
        const [kim, l] = SOZ[e.kind];
        this.balon(kim, pick(l), 1.5);
        if (sim.over) return;
        this.bekleyen = { kim, soz: pick(KOVALA), t: 1.5 };
        $('gEsnaf').textContent = `${kim} peşinde!`;
        // İlk çarpmalarda kural yazılır
        const n = this.ipuclari.sendele ?? 0;
        if (n < 3) {
          localStorage.setItem(LS.ipucu, JSON.stringify(Object.assign(this.ipuclari, { sendele: n + 1 })));
          $('gucAd').textContent = `${kim} peşinde!`;
          $('gucNe').textContent = 'Toparlanana kadar çarpma, yakalar';
          $('gucYazi').classList.add('gor');
          this.gucT = 2;
        }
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
      case 'korna':
        // Art arda gelenler kulağı yormasın
        if (sim.time - this.kornaT > 2.2) {
          this.kornaT = sim.time;
          sfx.korna();
        }
        return;
      case 'atlatti':
        sfx.bonus();
        this.ucan('ATLATTIN!', 'mavi');
        this.balon(SOZ[sim.sonKind][0], pick(ATLATTI), 1.4);
        return;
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
  private kornaT = -9;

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
    // Çalışan güçler
    goster('gEsnaf', g.sendeT > 0);
    oran('gEsnaf', g.sendeT / g.sendeTam);
    if (this.degisti('peste', g.sendeT > 0)) $('hud').classList.toggle('peste', g.sendeT > 0);
    goster('gSepet', g.sepetT > 0);
    goster('gDavul', g.davulT > 0);
    goster('gUcus', g.ucusT > 0);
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
    if (o && g.y < 0.8) [id, t] = o.kind === 'rampa' ? [`rampa${o.id}`, 'Rampaya koş, yukarı çık'] : cikilir(o) ? [`bin${o.id}`, 'Yukarı kaydır, aracın üstüne çık'] : o.top < 1 ? [`zipla${o.id}`, 'Yukarı kaydır, zıpla'] : o.bottom > 0.9 ? [`egil${o.id}`, 'Aşağı kaydır, eğil'] : [`kac${o.id}`, 'Yana kaydır, kaç'];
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

  // -------------------------------------------------------------- Yakalanınca: esnaf reklamı izle, kaldığın yerden devam et

  /** Bu koşuda kaç kez devam edildi */
  private devamN = 0;
  /** Koşu başlarkenki rekor */
  private eskiRekor = 0;
  /** Açık olan reklam, ne kadardır açık */
  private ilan: Esnaf | null = null;
  private ilanT = 0;
  private sayT = 0;

  /** Rekor yakalanır yakalanmaz yazılır; sayfa reklam açıkken kapatılsa da kaybolmaz */
  private kaydet(): void {
    const g = this.sim;
    if (g.puan > this.best) localStorage.setItem(LS.best, String((this.best = g.puan)));
    if (ADRES_SOKAK === 0 && g.metre > Number(localStorage.getItem(LS.uzak) ?? 0)) localStorage.setItem(LS.uzak, String(Math.round(g.metre)));
  }

  private teklif(): void {
    const g = this.sim;
    this.kaydet();
    this.state = 'teklif';
    $('hud').classList.add('gizli');
    $('teklif').classList.remove('gizli');
    $('tKim').textContent = `${SOZ[g.sonKind][0]}, seni ${sokakta(g.s).sokak.yer} yakaladı.`;
    const kaldi = this.eskiRekor - g.puan;
    $('tYol').textContent = `${g.puan.toLocaleString('tr')} puandasın${!this.eskiRekor ? '' : kaldi > 0 ? `, rekoruna ${kaldi.toLocaleString('tr')} kaldı` : ', bu yeni rekorun'}.`;
  }

  private reklamAc(): void {
    if (this.state !== 'teklif') return;
    const r = (this.ilan = reklamSec('tam'));
    this.state = 'reklam';
    this.ilanT = 0;
    $('teklif').classList.add('gizli');
    $('dukkan').classList.remove('gizli');
    const bos = bosMu(r);
    $('tente').style.setProperty('--z', RENKLER[r.renk][0]);
    $('tente').style.setProperty('--y', RENKLER[r.renk][1]);
    $('rKat').textContent = bos ? 'REKLAM' : `REKLAM: ${KATEGORILER[r.kategori] ?? ''}`;
    $('rAd').textContent = r.ad;
    $('rSoz').textContent = r.aciklama;
    $('rSatir').textContent = bosMu(r) ? waNumara() : r.satir;
    const bag = (id: string, href?: string) => (href ? $(id).setAttribute('href', href) : $(id).removeAttribute('href'));
    bag('rAra', r.telefon && `tel:${r.telefon.replace(/[^\d+]/g, '')}`);
    bag('rGit', bos ? waAdres() : r.adres);
    $('rGit').textContent = bos ? 'WhatsApp’tan yaz' : 'Yol tarifi / sayfa';
    $('rResim').classList.toggle('gizli', !r.gorsel);
    if (r.gorsel) $<HTMLImageElement>('rResim').src = gorselYolu(r);
    $<HTMLButtonElement>('surdur').disabled = true;
    say(r, 'acildi');
    this.reklamAkis(0);
  }

  /** Süre yalnız reklam ekrandayken işler */
  private reklamAkis(dt: number): void {
    const b = $<HTMLButtonElement>('surdur');
    if (!b.disabled) return;
    this.ilanT += dt;
    const kaldi = REKLAM_SN - this.ilanT;
    $('rDol').style.transform = `scaleX(${Math.min(1, this.ilanT / REKLAM_SN)})`;
    const yazi = kaldi > 0 ? `${Math.ceil(kaldi)} saniye sonra devam` : 'KOŞUYA DÖN';
    if ($('rYazi').textContent !== yazi) $('rYazi').textContent = yazi;
    if (kaldi > 0) return;
    b.disabled = false;
    say(this.ilan!, 'izlendi');
  }

  private surdur(): void {
    if (this.state !== 'reklam') return;
    this.devamN++;
    this.sim.devamEt();
    this.bekleyen = null;
    $('balon').classList.remove('gor');
    $('dukkan').classList.add('gizli');
    $('hud').classList.remove('gizli');
    $('sayim').classList.remove('gizli');
    this.state = 'say';
    this.sayT = 3 * SAYIM;
    this.hud();
    this.sayimAkis(0);
  }

  private sayimAkis(dt: number): void {
    this.sayT -= dt;
    const n = String(Math.ceil(this.sayT / SAYIM));
    if (this.sayT <= 0) {
      $('sayim').classList.add('gizli');
      $('sayim').textContent = '';
      this.state = 'oyun';
      return;
    }
    if ($('sayim').textContent === n) return;
    const b = document.createElement('b');
    b.textContent = n;
    $('sayim').replaceChildren(b);
    this.sfx.coin(4 - Number(n));
  }

  private finish(): void {
    const g = this.sim;
    this.kaydet();
    this.gorulenSay();
    this.state = 'son';
    const rekor = g.puan > this.eskiRekor;
    for (const i of ['hud', 'teklif', 'dukkan']) $(i).classList.add('gizli');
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
      const once = this.sim.s;
      this.sim.step(dt);
      for (const g of this.view.gecilen(once, this.sim.s)) this.gorulen.add(g);
      for (const e of this.sim.events) this.on(e);
      this.sim.events.length = 0;
      this.hud();
      if ((this.balonT -= dt) <= 0) $('balon').classList.remove('gor');
      if ((this.gucT -= dt) <= 0) $('gucYazi').classList.remove('gor');
      if (this.bekleyen && (this.bekleyen.t -= dt) <= 0) {
        if (!this.sim.over) this.balon(this.bekleyen.kim, this.bekleyen.soz, 1.4);
        this.bekleyen = null;
      }
      if (this.sim.over && (this.sonT -= dt) <= 0) {
        if (this.devamN < DEVAM_HAKKI && this.sim.metre >= DEVAM_ENAZ) this.teklif();
        else this.finish();
      }
    } else if (this.state === 'reklam') this.reklamAkis(dt);
    else if (this.state === 'say') this.sayimAkis(dt);
    if (this.state === 'giris' && this.view.hazir) this.manzaralar(dt);
    // Reklam ekranı bütün sahneyi örter; arkası boşuna çizilmez
    if (this.state !== 'ara' && this.state !== 'reklam') this.view.update(this.sim, dt);
    this.sfx.su(this.state === 'oyun' ? Math.max(0, 1 - Math.abs(this.view.fiskiyeS - this.sim.s) / 55, this.view.suSesi(this.sim.s)) : 0);
    this.sfx.tribun(this.state === 'oyun' ? this.view.tribunde(this.sim.s) : 0);
  }

  render(): void {
    if (this.state !== 'reklam') this.view.render(this.state !== 'oyun' || this.yolBekle);
  }
}

const game = new Game();
game.yukle().catch((e) => {
  console.error(e);
  // Bağlantı koptuysa düğme yeniden dener
  const b = $<HTMLButtonElement>('basla');
  $('baslaYazi').textContent = 'YENİDEN DENE';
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
