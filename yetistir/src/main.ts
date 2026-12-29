import { Sfx } from './audio.ts';
import { YURUR, AYAR, BAS, DONGU, GEZI, SOKAKLAR, STAT, Sim, cikilir, rampaMi, sokakta } from './sim.ts';
import type { Ev, Guc, Kind, Mal } from './sim.ts';
import { SURUM } from './hazir.ts';
import { KOSANLAR } from './kosanlar.ts';
import { DEVAM_ENAZ, DEVAM_HAKKI, REKLAM_SN, bosMu, esnaflariAl, gecilenSay, gorselYolu, reklamSec, resimleriIndir, say, sokaktakiler, waAdres, waNumara } from './esnaf.ts';
import { KATEGORILER, RENKLER } from './esnaflar.js';
import type { Esnaf } from './esnaflar.js';
import type { View } from './view.ts';

/** Sahne ve three.js ayrı dosyadadır: açılış ekranı bir resimdir, onları beklemeden görünür */
const gorunum = import('./view.ts');

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const pick = <T>(a: T[]): T => a[Math.floor(Math.random() * a.length)];

/**
 * Çarpılan şeyin sahibi ve sözü. Batman ağzı kuralları: sonda erkeğe "lo"; "ma" yalnız "sanki" anlamında; "-isan" eki yok.
 */
const SOZ: Record<Kind, [string, string[]]> = {
  tabla: ['Tablacı', ['Tablaya çarptın lo!', 'Meyveler ezildi lo!']],
  sebzekasa: ['Manav', ['Patlıcanlar yola saçıldı lo!', 'Kasaları yeni dizdim lo!']],
  boyaci: ['Boyacı', ['Boyalar döküldü lo!', 'Sandığımı devirdin lo!']],
  kitaplik: ['Öğretmen', ['Kitaplar yere saçıldı lo!']],
  sahne: ['Müzisyen', ['Sahneye çarpma lo, üstüne çık!']],
  pamuk: ['Çiftçi', ['Pamuklar uçtu lo!', 'Balyayı yeni sarmıştım lo!']],
  borular: ['Petrolcü', ['Borulara çarpma lo, üstüne çık!']],
  gazoz: ['Bakkal', ['Gazozlar kırıldı lo!', 'Üstünden atlasaydın ya lo!']],
  bayrakci: ['Bayrakçı', ['Bayrakları yere düşürdün lo!']],
  minikale: ['Antrenör', ['Kaleyi devirdin lo!', 'Topu at dedim, kendini değil lo!']],
  yedek: ['Antrenör', ['Yedeklere çarptın lo!']],
  posta: ['Kapıcı', ['Mektuplar uçtu lo!']],
  camasir: ['Komşu', ['Çamaşırları yeni astım!', 'Çarşafı yere düşürdün!']],
  odun: ['Köylü', ['Odunları yeni kırdım lo!']],
  cesme: ['Çoban', ['Çeşmeye çarptın lo, su içseydin!']],
  aglik: ['Balıkçı', ['Ağı yeni gerdim lo!']],
  kup: ['Çömlekçi', ['Küpler kırıldı lo!', 'Dedemden kalma küptü lo!']],
  basamak: ['Taş ustası', ['Kayaya çarpma lo, üstüne çık!']],
  tablaci: ['Tablacı', ['Tablayı devirdin lo!', 'Narlar gitti lo!']],
  yesillikci: ['Tablacı', ['Lahanalar yola yuvarlandı lo!', 'Yeşillikler ezildi lo!']],
  cuval: ['Baharatçı', ['İsotum yere döküldü lo!']],
  branda: ['Butikçi', ['Elbiseleri yeni asmıştım!']],
  mumbar: ['Mumbarcı', ['Mumbarları yeni asmıştım lo!', 'Mumbarlar yere düştü lo!']],
  ortu: ['Tablacı', ['Brandayı başıma yıktın lo!', 'Brandayı yeni germiştim lo!']],
  pano: ['Reklamcı', ['Panoyu görmedin mi lo!', 'Panoyu yeni diktik lo!']],
  havuz: ['Amca', ['Havuza düştün lo!', 'Üstün başın ıslandı lo!']],
  boru: ['Petrolcü', ['Boruya çarptın lo!', 'Petrol hattı bu lo, eğil!']],
  rampa: ['Çekici', ['Rampadan uçacaktın lo!']],
  kalas: ['Esnaf', ['Kalası yeni dayamıştım lo!', 'Çıkacaksan düzgün çık lo!']],
  heykel: ['Amca', ['Koca heykeli görmedin mi lo!']],
  oto: ['Şoför', ['Arabayı çizdin lo!', 'Yolun ortasında ne işin var lo!']],
  otobus: ['Otobüsçü', ['Durak ileride lo!', 'Otobüsün önüne atlama lo!']],
  alcakpano: ['Reklamcı', ['Panoyu yeni diktik lo!', 'Üstünden atlasaydın ya lo!']],
  askipano: ['Reklamcı', ['Panoyu başıma yıktın lo!', 'Eğilseydin ya lo!']],
  takpano: ['Reklamcı', ['Koca panoyu görmedin mi lo!', 'Eğilseydin ya lo!']],
  dolmus: ['Dolmuşçu', ['Bineceksen el et lo!', 'Dolmuşu çizdin lo!']],
  flama: ['Genç', ['Süsleri yeni astık lo!']],
  misirci: ['Mısırcı', ['Mısırlar yere döküldü lo!', 'Kazanı devirdin lo!']],
  mangal: ['Mangalcı', ['Mangalı devirdin lo!', 'Ciğerler yere düştü lo!']],
  balikci: ['Balıkçı', ['Alabalıklar gitti lo!', 'Tezgâhı devirdin lo!']],
  comlek: ['Çömlekçi', ['Çömleklerim kırıldı lo!']],
  kilim: ['Kilimci', ['Kilimlerimi yere serdin lo!', 'O kilimi elde dokudum lo!']],
  hediyelik: ['Hediyelikçi', ['Tabaklar kırıldı lo!', 'Tezgâhı devirdin lo!']],
  calicit: ['Bahçıvan', ['Çiti yeni budadım lo!']],
  gulkemer: ['Bahçıvan', ['Güllerimi kırdın lo!']],
  caymasa: ['Çaycı', ['Çaylar döküldü lo!', 'Masayı devirdin lo!']],
  kofteci: ['Köfteci', ['Köfteler yere döküldü lo!', 'Ekmek arası yapıyordum lo!']],
  engelcik: ['Antrenör', ['Zıpla dedim, yıkma lo!', 'Dizlerini kaldır lo!']],
  filet: ['Antrenör', ['Fileyi yırttın lo!', 'Eğilseydin ya lo!']],
  baraj: ['Antrenör', ['Barajı dağıttın lo!', 'Frikik çalışıyorduk lo!']],
  topkafes: ['Malzemeci', ['Topları yeni topladım lo!', 'Toplar sahaya dağıldı lo!']],
  teneke: ['Peynirci', ['Peynir tenekelerini devirdin lo!', 'Üstünden atlasaydın ya lo!']],
  legen: ['Sakatatçı', ['İşkembeleri yeni yıkadım lo!', 'Leğeni devirdin lo!']],
  kelleci: ['Kelleci', ['Kelleler yere düştü lo!', 'Masayı devirdin lo!']],
  iskembeci: ['İşkembeci', ['İşkembeleri yeni temizledim lo!', 'Leğeni devirdin lo!']],
  bidon: ['Peynirci', ['Bidonları yeni dizdim lo!']],
  karpuz: ['Manav', ['Karpuzlar yarıldı lo!']],
  cicek: ['Çiçekçi', ['Çiçekleri ezdin lo!']],
  cicekci: ['Çiçekçi', ['Kovaları devirdin lo!', 'Çiçekler yere serildi lo!']],
  manken: ['Butikçi', ['Mankeni devirdin lo!', 'Elbiseler kirlendi lo!']],
  isikpano: ['Elektrikçi', ['Işıkları söndürdün lo!']],
  isikkemer: ['Elektrikçi', ['Ampulleri yeni taktım lo!', 'Eğilseydin ya lo!']],
  ledpano: ['Reklamcı', ['Ekranı çatlattın lo!']],
  bank: ['Amca', ['Bankta oturuyordum lo!']],
  pamukcu: ['Şekerci', ['Pamuk şekerler yere yapıştı lo!']],
  bisiklet: ['Bisikletçi', ['Bisikletleri devirdin lo!']],
  baloncu: ['Baloncu', ['Balonlar uçtu lo!', 'Balonlarımı patlattın lo!']],
  cardak: ['Amca', ['Çardağı başımıza yıktın lo!']],
  boruhat: ['Petrolcü', ['Petrol hattı bu lo, üstünden atla!']],
  varil: ['Petrolcü', ['Variller yuvarlandı lo!']],
  karpuzcu: ['Karpuzcu', ['Karpuzları ezdin lo!', 'Daha yeni dizmiştim lo!']],
  turnike: ['Görevli', ['Biletin nerede lo!', 'Turnikeden atladın lo!']],
  pankart: ['Taraftar', ['Pankartı yırttın lo!', 'Eğilseydin ya lo!']],
  gise: ['Gişeci', ['Sıraya gir lo!', 'Gişeye çarptın lo!']],
  formaci: ['Formacı', ['Formalar yere düştü lo!']],
  tahterevalli: ['Komşu', ['Tahterevalliyi kırdın lo!']],
  kaydirak: ['Komşu', ['Kaydırağa ters çıkılmaz lo!']],
  tasduvar: ['Çoban', ['Duvarı yeni örmüştüm lo!']],
  dal: ['Çoban', ['Dala kafanı vurdun lo!']],
  kovan: ['Arıcı', ['Arılar kızdı, kaç lo!', 'Kovanı devirdin lo!']],
  cadir: ['Yaylacı', ['Çadırı başıma yıktın lo!']],
  sandal: ['Balıkçı', ['Sandalı yeni boyadım lo!']],
  agkapi: ['Balıkçı', ['Ağa takıldın lo!', 'Ağı yırttın lo!']],
  cayci: ['Çaycı', ['Semaveri devirdin lo!', 'Çaylar döküldü lo!']],
  tasblok: ['Taş ustası', ['Taşı daha yeni oydum lo!']],
  dokuma: ['Kilimci', ['İpler karıştı lo!', 'Tezgâhı devirdin lo!']],
  iskele: ['Taş ustası', ['İskeleye çarpma lo, üstüne çık!']],
  balya: ['Çiftçi', ['Balyaları yeni dizdim lo!', 'Saman yola döküldü lo!']],
  tulum: ['Peynirci', ['Tulumları yeni bağladım lo!']],
  baharat: ['Baharatçı', ['İsotla kimyon birbirine karıştı lo!']],
  ayakkabi: ['Ayakkabıcı', ['Çiftleri karıştırdın lo!']],
  ilankule: ['Reklamcı', ['Afişleri yeni yapıştırdım lo!']],
  gelin: ['Damadın kardeşi', ['Gelin arabasını çizdin lo!', 'Düğüne geç kaldık lo!']],
  satranc: ['Amca', ['Tam mat ediyordum lo!', 'Taşlar yere saçıldı lo!']],
  makara: ['Petrolcü', ['Kablo çözüldü lo!']],
  kupa: ['Taraftar', ['Kupaya dikkat lo!']],
  taktik: ['Antrenör', ['Taktiği bozdun lo!']],
  kumhavuz: ['Komşu', ['Çocuğun kalesini yıktın lo!']],
  yayik: ['Yaylacı', ['Ayran yere döküldü lo!']],
  kelek: ['Balıkçı', ['Kelekler patladı lo!']],
  bakirci: ['Bakırcı', ['Tepsileri yeni dövdüm lo!', 'İbrikler ezildi lo!']],
};
/** Açılıştaki koşanın boydan resmi: önce seçili olan iner, ötekiler sayfa boşa çıkınca */
const boyAdres = (id: string): string => `${import.meta.env.BASE_URL}m/t/boy_${id}.webp${SURUM}`;
function boydan(id: string): void {
  const m = $('boydan') as HTMLImageElement;
  if (m.src.endsWith(boyAdres(id))) return;
  m.src = boyAdres(id);
  m.getAnimations().forEach((a) => a.cancel());
  m.animate([{ opacity: 0, transform: 'translateX(5%)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'ease-out' });
}
/** Menü ve göstergeler ekranla büyür: dizüstünde 1, dev ekranda 4 kata kadar */
const olcekle = (): void => {
  const [w, h] = [innerWidth, innerHeight];
  const o = w > h ? Math.min(w / 1366, h / 768) : Math.min(w / 460, h / 900);
  document.documentElement.style.setProperty('--o', Math.max(1, Math.min(4, o)).toFixed(3));
};
/** Kilime binince aşağıdan bağırılanlar */
const UCUS = ['Ma uçuyorsun lo!', 'Kilim nereye gidiyor lo!', 'Yavaş git, düşme lo!', 'Kurban olayım, bizi de al lo!'];
const OVGU = ['Rüzgâr gibisin lo!', 'Maşallah lo!', 'Kurban olayım, böyle koş!', 'Helal olsun lo!'];
/** Çarpılan şeyin sahibi kovalarken, sonra da soluğu kesilince */
const KOVALA = ['Dur lo, kaçma!', 'Gel lo buraya!', 'Yakalarsam görürsün lo!', 'Az kaldı, yakalıyorum lo!'];
const ATLATTI = ['Soluğum kesildi lo!', 'Bir daha buradan geçme lo!', 'Çok hızlısın lo, kurban olayım!', 'Git lo git, yetişemedim!'];
/** Aracın üstüne çıkınca şoförün dediği */
const CIKTI = ['İn arabamın üstünden lo!', 'Tepede ne işin var lo!', 'Kurban olayım, in aşağı lo!', 'Bileti yukarıdan mı kestin lo!'];
/** Yığının, sahnenin üstüne çıkınca */
const TIRMANDI = ['Tepede ne işin var lo!', 'Kurban olayım, in aşağı lo!', 'Düşeceksin lo, yavaş!'];
const GUC: Record<Guc, [string, string]> = {
  sepet: ['Toplama sepeti', 'Yakındakileri kendine çeker'],
  davul: ['Davul zurna', 'Kimse durduramaz, her şey iki kat!'],
  ucus: ['Uçan kilim', 'Bağdaş kur, havadakileri topla!'],
};

/** On tanesi bir araya gelince çıkan yazı */
const DEMET: Record<Mal, string> = {
  peynir: 'KİLO PEYNİR',
  iskembe: 'KİLO İŞKEMBE',
  portakal: 'KİLO PORTAKAL',
  cay: 'TEPSİ ÇAY',
  altin: 'BEŞİBİRYERDE',
  misir: 'KOÇAN MISIR',
  para72: 'TANE 72’LİK',
  top: 'TANE TOP',
  dondurma: 'KÜLAH DONDURMA',
  gelincik: 'DEMET GELİNCİK',
  balik: 'KASA BALIK',
  incir: 'KİLO İNCİR',
};
/** Toplayınca saçılanların rengi: engel renkleriyle karışmaz */
const SACI_RENK = [0x35d6cf, 0xfff0c4, 0x12b3b0];
const MALLAR = Object.keys(DEMET) as Mal[];

const LS = { best: 'bk2_rekor', uzak: 'bk2_uzak', ipucu: 'bk2_ipucu', kosan: 'bk3_kosan' };

/** Adresteki ?sokak= ve ?tur= (yerlere bakmak için); yoksa Elma Sokağı, ilk tur */
const ADRES_SOKAK = Math.max(0, SOKAKLAR.findIndex((s) => s.id === new URLSearchParams(location.search).get('sokak'))) + SOKAKLAR.length * Math.max(0, Number(new URLSearchParams(location.search).get('tur') ?? 1) - 1 || 0);

/** 3-2-1 sayarken her sayının süresi (sn) */
const SAYIM = 0.7;

class Game {
  sim = new Sim(1);
  /** Dosyası inince kurulur (yukle) */
  view!: View;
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
    olcekle();
    this.yuzleriBagla();
    this.rekorYaz();
    $('degistir').onclick = () => this.menu();
    $('tekrar').onclick = () => this.start();
    $('basla').onclick = () => {
      if (this.bekliyor) return;
      this.bekliyor = true;
      if (this.view?.hazir) void this.kalaniBekle();
      else this.baslaYaz(this.yuklenen);
    };
    $('devam').onclick = () => this.pause(false);
    // Koşarken kaydırmanın hemen ardından gelen dokunuşta tarayıcı bazen tıklama üretmez: parmak değince durulur
    $('dur').onclick = $('dur').onpointerdown = () => this.pause(true);
    const sesler = document.querySelectorAll<HTMLElement>('.muzikD, .sesD');
    const ses = () => {
      for (const b of sesler) b.ariaChecked = String(!(b.matches('.muzikD') ? this.sfx.muziksiz : this.sfx.muted));
    };
    ses();
    for (const b of sesler)
      b.onclick = () => {
        if (b.matches('.muzikD')) this.sfx.setMuziksiz(!this.sfx.muziksiz);
        else this.sfx.setMuted(!this.sfx.muted);
        ses();
      };
    this.kaydirSec();
    this.gununuYaz();
    void esnaflariAl().then(() => {
      say([this.gununuYaz(), 'giris']);
      this.listeGeldi = true;
    });
    $('izle').onclick = () => this.reklamAc();
    $('surdur').onclick = () => this.surdur();
    $('bitir').onclick = $('vazgec').onclick = () => this.finish();
    for (const a of [$('rAra'), $('rGit')]) a.onclick = () => this.ilan && say([this.ilan, 'tik']);
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) return;
      this.pause(true);
      // Telefonda oyun çoğu kez böyle kapanır, görülen reklamlar kaybolmasın
      this.gorulenSay();
    });
    this.bindInput();
    addEventListener('resize', () => this.sigdir());
  }

  private sigdir(): void {
    olcekle();
    this.view?.resize(innerWidth, innerHeight);
    // Boyut değişince tuval silinir; sonraki kareyi beklemeden çiz
    if (this.view?.hazir) this.render();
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
    if (adres) Object.assign(g, { href: adres, target: '_blank', rel: 'noopener sponsored', onclick: () => say([e, 'tik']) });
    else g.removeAttribute('href');
    return e;
  }

  /** Sokakta hangi gözde kimin reklamı asılı; bu koşuda önünden geçilenler koşu bitince ya da oyun arkaya atılınca birer kez sayılır */
  private asili = new Map<string, Esnaf>();
  private gorulen = new Set<string>();
  private sayilan = new Set<string>();
  private gorulenSay(): void {
    gecilenSay(this.gorulen, this.asili, this.sayilan);
    this.gorulen.clear();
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
    if (this.view.tam) this.isit();
    // Esnaf reklamları koşu başlamadan asılsın; yavaş bağlantı oyuncuyu bekletmez
    await Promise.race([this.reklamAs(), new Promise((r) => setTimeout(r, 1200))]);
    this.bekliyor = false;
    this.baslaYaz();
    this.start();
  }
  private yuklenen = 0;
  /** Düğmedeki yazı; yüzde verilirse düğmenin altındaki çubuk da dolar */
  private baslaYaz(oran?: number): void {
    const y = this.bekliyor && oran !== undefined ? `HAZIRLANIYOR %${Math.round(oran * 100)}` : 'BAŞLA';
    if ($('baslaYazi').textContent !== y) $('baslaYazi').textContent = y;
    $('basla').classList.toggle('bekler', y !== 'BAŞLA');
    if (oran !== undefined) this.yuklenen = oran;
    if (oran !== undefined) $('yukle').style.transform = `scaleX(${oran})`;
  }

  async yukle(): Promise<void> {
    // Ses düzeneği ilk toplananla, koşunun ortasında kurulup oyunu dondurmasın; dosyalar inerken işlemci boştur
    setTimeout(() => this.sfx.hazirla(), 150);
    this.view = new (await gorunum).View($<HTMLCanvasElement>('c'));
    this.view.reset(this.sim);
    this.sigdir();
    await this.view.yukle((o) => this.baslaYaz(o * 0.8), ADRES_SOKAK > 2);
    this.view.kosanSec(this.kosan.id);
    this.sfx.uret();
    this.view.update(this.sim, 1 / 60);
    // Koşunun ilk karesi burada, resmin arkasında bir kez çizilir; başlayınca takılmasın
    this.view.render(true);
    if (this.bekliyor) void this.kalaniBekle();
    else this.baslaYaz(0.8);
  }

  /** Reklam listesi indi, sokağa asılmayı bekliyor */
  private listeGeldi = false;
  private async reklamAs(): Promise<void> {
    if (!this.listeGeldi || !this.view.tam) return;
    this.listeGeldi = false;
    resimleriIndir();
    this.asili = await this.view.esnafAs(sokaktakiler);
  }
  private isindi = false;
  /** Koşunun ilk karesi resmin arkasında çizilir; BAŞLA'ya basınca takılmasın */
  private isit(): void {
    if (this.isindi) return;
    this.isindi = true;
    this.view.update(this.sim, 1 / 60);
    this.view.render(true);
  }
  /** Açılış ekranı dururken yolun kalanı hazırlanır; sahne çizilmediği için bütün süre hazırlığa kalır */
  private hazirlik(): void {
    // BAŞLA'ya basıldıysa kalaniBekle hazırlar
    if (this.bekliyor) return;
    if (!this.view.tam) {
      this.view.calis(45);
      return this.baslaYaz(0.8 + 0.2 * this.view.oran);
    }
    this.isit();
    $('yukle').classList.add('git');
    void this.reklamAs();
  }

  /** Güzergâh: en uzağa varılan durak */
  private durakGoster(): void {
    const uzak = Number(localStorage.getItem(LS.uzak) ?? 0);
    const son = uzak ? sokakta(Math.min(uzak + BAS, DONGU - 1)).i : -1;
    if (!$('duraklar').childElementCount) $('duraklar').append(...SOKAKLAR.map(() => document.createElement('li')));
    [...$('duraklar').children].forEach((d, i) => (d.className = `${i <= son ? 'var' : ''}${i === son ? ' simdi' : ''}`));
    $('gUzak').textContent = son < 0 ? `${SOKAKLAR.length} durak, ${(SOKAKLAR.slice(0, -1).reduce((t, q) => t + q.uzunluk, -BAS) / 1000).toLocaleString('tr', { maximumFractionDigits: 1 })} km` : son === SOKAKLAR.length - 1 ? 'Hasankeyf’e vardın!' : `En uzağın: ${SOKAKLAR[son].ad}`;
  }

  private yuzleriBagla(): void {
    [...$('kosanlar').children].forEach((d, i) => ((d as HTMLElement).onclick = () => this.sec(i)));
    this.sec(KOSANLAR.indexOf(this.kosan));
    // Ötekilerin resmi, sayfanın işi bitince: seçince beklenmesin
    addEventListener('load', () => setTimeout(() => KOSANLAR.forEach((k) => (new Image().src = boyAdres(k.id))), 2500));
  }

  private rekorYaz(): void {
    $('rekor').classList.toggle('gizli', !this.best);
    $('rekorN').textContent = this.best.toLocaleString('tr');
    this.durakGoster();
  }

  /** Koşanı seçer ve akılda tutar */
  private sec(i: number): void {
    const k = KOSANLAR[(i + KOSANLAR.length) % KOSANLAR.length];
    // Yalnız oyuncunun seçtiği akılda kalır; seçmeyene hep ilk sıradaki çıkar
    if (k !== this.kosan) {
      this.sfx.whoosh();
      localStorage.setItem(LS.kosan, k.id);
    }
    this.kosan = k;
    this.view?.kosanSec(k.id);
    boydan(k.id);
    $('kAd').textContent = k.ad;
    $('kNe').textContent = k.ne;
    [...$('kosanlar').children].forEach((d, n) => (d.ariaChecked = String(KOSANLAR[n] === k)));
  }

  /** Başlama ekranına döner */
  menu(): void {
    this.sim = new Sim(1);
    this.view.reset(this.sim);
    this.view.menude = true;
    this.state = 'giris';
    this.rekorYaz();
    for (const i of ['son', 'ara', 'hud']) $(i).classList.add('gizli');
    for (const i of ['acilis', 'giris']) $(i).classList.remove('gizli');
  }

  /** Koşu hep Elma Sokağı'ndan başlar. Adresin sonuna ?sokak=hasankeyf yazılırsa oradan başlar (yerlere bakmak için) */
  start(seed = Math.floor(Math.random() * 1e9), sokak = ADRES_SOKAK): void {
    this.sim = new Sim(seed, sokak, this.kosan.hal);
    this.sfx.basla();
    this.view.reset(this.sim);
    this.view.menude = false;
    this.state = 'oyun';
    this.devamN = 0;
    this.gorulen.clear();
    this.sayilan.clear();
    this.eskiRekor = this.best;
    for (const i of ['acilis', 'giris', 'son', 'ara']) $(i).classList.add('gizli');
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
    this.ucan(SOKAKLAR[sokak % SOKAKLAR.length].ad);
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
      if (this.state === 'giris') {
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
    // Hep tek yazı durur: üst üste binmez, yolu kapatmaz
    k.replaceChildren(s);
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
        view.sac(SACI_RENK, 14, sim.x, sim.y + 1.2, sim.s);
        // 72 parası ve top tane tane sayılır, ötekilerin onu bir kilo, bir tepsi eder
        this.ucan(`${DEMET[e.mal].startsWith('TANE') ? e.n * 10 : e.n > 1 ? e.n : 'BİR'} ${DEMET[e.mal]}!`, 'gul');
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
        this.duyur(...GUC[e.guc]);
        return;
      case 'kirdi':
        sfx.stumble();
        view.carpma(sim, e.kind, false);
        return;
      case 'carp': {
        view.carpma(sim, e.kind, true);
        sfx.stumble();
        if (YURUR.includes(e.kind)) sfx.korna();
        const [kim, l] = SOZ[e.kind];
        this.balon(kim, pick(l), 1.5);
        if (sim.over) return;
        this.bekleyen = { kim, soz: pick(KOVALA), t: 1.5 };
        $('gEsnaf').textContent = `${kim} peşinde!`;
        // İlk çarpmalarda kural yazılır
        const n = this.ipuclari.sendele ?? 0;
        if (n < 3) {
          localStorage.setItem(LS.ipucu, JSON.stringify(Object.assign(this.ipuclari, { sendele: n + 1 })));
          this.duyur(`${kim} peşinde!`, 'Toparlanana kadar çarpma, yakalar', 2);
        }
        return;
      }
      case 'cikti':
        sfx.tavan();
        view.sac([0xd8d4c8, 0xffe2a0], 6, sim.x, sim.y + 0.1, sim.s, 0.5);
        // Sahibi her seferinde değil, arada bir bağırır
        if (sim.time - this.ciktiT > 9) {
          this.ciktiT = sim.time;
          this.balon(SOZ[e.kind][0], pick(YURUR.includes(e.kind) ? CIKTI : TIRMANDI), 1.4);
        }
        return;
      case 'firla':
        sfx.bonus();
        view.sac([0xffffff, 0xffe2a0], 10, sim.x, sim.y + 0.1, sim.s, 0.7);
        return this.ucan(e.ust === 'otobus' ? 'OTOBÜSÜ AŞTIN!' : e.ust ? 'DOLMUŞU AŞTIN!' : 'UÇTUN!', 'mavi');
      case 'indi': return sfx.slide();
      case 'atlatti':
        sfx.bonus();
        this.ucan('ATLATTIN!', 'mavi');
        this.balon(SOZ[sim.sonKind][0], pick(ATLATTI), 1.4);
        return;
      case 'tur':
        this.duyur(`${e.tur}. TUR`, `+50 incir, ${e.tur === 2 ? 'yeni engeller, hızlı koşular' : 'daha sık engel, daha hızlı koşu'}`, 2.6);
        return;
      case 'hizlan':
        if (sim.ucuyor) return;
        sfx.bonus();
        this.ucan('HIZLAN!', 'mavi');
        return;
      case 'sokak':
        // Ödül yazısı çıktıysa sokağın adı yalnız üstteki kartta yazar
        if (this.odulT !== sim.time) this.ucan(e.sokak.ad);
        if (e.sokak.id === 'gulistan') sfx.kutlama(2);
        if (e.sokak.id === 'stadyum') this.balon('Taraftar', 'Haydi Batman, haydi!', 2.2);
        return;
      case 'son':
        this.odulT = sim.time;
        sfx.kutlama(3);
        view.sac([0xffc53d, 0xd8202c, 0xffffff, 0x35b34a], 60, sim.x, 1.6, sim.s + 2, 1.4);
        if (e.sokak.id === 'gulistan') {
          this.ucan('HEYKELE VARDIN! +50 ÇAY', 'gul');
          return this.balon('Amca', 'Helal olsun lo! Şimdi bulvara koş!', 2.4);
        }
        if (e.sokak.id === 'ata') {
          this.ucan('DÖRTYOLA VARDIN! +50 ALTIN', 'gul');
          return this.balon('Dolmuşçu', 'Maşallah lo! Akşam oldu, parka koş!', 2.4);
        }
        const [ne, kim, soz] = {
          ozal: ['BULVAR BİTTİ! +50 ALTIN', 'Amca', 'Gün doğuyor lo, çay kenarına koş!'],
          istiklal: ['PARKI GEÇTİN! +50 MISIR', 'Mısırcı', 'Maşallah lo! Bugün antrenman var, stadyuma koş!'],
          batiraman: ['STADYUMA VARDIN! +50 72’LİK', 'Bayrakçı', 'Hoş geldin lo! Kapı öbür tarafta, etrafını dolan!'],
          stadyum: ['SAHAYI GEÇTİN! +50 TOP', 'Antrenör', 'Helal olsun lo! Şimdi Site’ye koş, orası serindir!'],
          site: ['SİTE’Yİ GEÇTİN! +50 DONDURMA', 'Bahçıvan', 'Maşallah lo! Şimdi Kıra Dağı’na çık!'],
          kira: ['DAĞI AŞTIN! +50 GELİNCİK', 'Çoban', 'Helal olsun lo! Malabadi aşağıda!'],
          malabadi: ['MALABADİ’Yİ GEÇTİN! +50 BALIK', 'Balıkçı', 'Koca köprüyü geçtin lo! Hasankeyf’e koş!'],
          hasankeyf: ['', 'Amca', 'Kurban olayım! Çarşıya dön, bir daha koşalım!'],
        }[e.sokak.id as string]!;
        // Hasankeyf'ten sonra ödülü yeni turun duyurusu yazar
        if (e.sokak.id !== 'hasankeyf') this.ucan(ne, 'gul');
        return this.balon(kim, soz, 2.4);
      case 'bitti':
        sfx.crash();
        this.sonT = 1.7;
        return;
    }
  }
  private gucT = 0;
  /** Son sokak ödülünün verildiği an */
  private odulT = -1;
  /** Ortadaki iki satırlık yazı */
  private duyur(ad: string, ne: string, t = 1.8): void {
    $('gucAd').textContent = ad;
    $('gucNe').textContent = ne;
    $('gucYazi').classList.add('gor');
    this.gucT = t;
  }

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
    yaz('cadde', g.tur > 1 ? `${g.tur}. tur · ${sokak.ad}` : sokak.ad);
    yaz('metre', m ? `${sokak.hedefYazi} ${m} m` : `${sokak.hedefAd}!`);
    const yol = Math.round(Math.min(1, q / sokak.hedef) * 200) / 200;
    if (this.degisti('yol', yol)) $('yol').style.transform = `scaleX(${yol})`;
    // Sokak değişince sayaç o sokağın malına döner
    const burada = { elma: ['peynir', 'iskembe'], carsi: ['portakal'], gulistan: ['cay'], ata: ['altin'], ozal: ['altin'], istiklal: ['misir'], batiraman: ['para72'], stadyum: q < STAT.on ? ['para72', 'top'] : ['top', 'para72'], site: ['dondurma'], kira: ['gelincik'], malabadi: ['balik'], hasankeyf: ['incir'] }[sokak.id] as Mal[];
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
    const o = g.obs.find((q) => !q.hit && q.s - g.s > 0 && (q.s - g.s) / g.speed < 1.2 && Math.abs(q.x - g.x) < q.halfW + 0.4);
    if (o && g.y < 0.8) [id, t] = rampaMi(o) ? [`rampa${o.id}`, o.uc ? 'Rampaya koş, uç' : 'Rampaya koş, yukarı çık'] : cikilir(o) ? [`bin${o.id}`, 'Yukarı kaydır, üstüne çık'] : o.top < 1 ? [`zipla${o.id}`, 'Yukarı kaydır, zıpla'] : o.bottom > 0.9 ? [`egil${o.id}`, 'Aşağı kaydır, eğil'] : [`kac${o.id}`, 'Yana kaydır, kaç'];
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
    say([r, 'acildi']);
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
    say([this.ilan!, 'izlendi']);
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
    if (this.state === 'giris') {
      if (this.view?.hazir) this.hazirlik();
      // Yükleme bitmeden müzik girmez: işlemci doluyken takılırdı
      if (this.view?.tam) this.sesAkis();
      return;
    }
    this.yolBekle = this.state === 'oyun' && this.view.yolYok(this.sim.s);
    if (this.state === 'oyun' && !this.yolBekle) {
      const once = this.sim.s;
      this.sim.step(dt);
      this.view.gecilen(this.sim, once, this.gorulen);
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
    // Reklam ekranı bütün sahneyi örter; arkası boşuna çizilmez
    if (this.state !== 'ara' && this.state !== 'reklam') this.view.update(this.sim, dt);
    this.sesAkis();
  }

  /** Müzik, sokağın sesi ve ayak sesi */
  private sesAkis(): void {
    const { sim: g, view: v, state } = this;
    const { sokak, q } = sokakta(g.s);
    const cim = sokak.id === 'stadyum' && q > STAT.ic0 && q < STAT.ic1;
    this.sfx.akis({
      hal: state === 'giris' || state === 'son' ? 'menu' : state === 'oyun' || state === 'say' ? 'kos' : state === 'reklam' ? 'sus' : 'dur',
      yer: sokak.id,
      hiz: g.speed,
      evre: state === 'oyun' ? v.evre : -1,
      pesinde: g.sendeT > 0 && !g.over,
      davul: g.davulT > 0,
      ucus: g.ucusT > 0,
      zemin: g.ustte ? 'sac' : cim ? 'cim' : 'tas',
      su: Math.max(0, 1 - Math.abs(v.fiskiyeS - g.s) / 55, v.suSesi(g.s)),
      tribun: v.tribunde(g.s),
    });
  }

  render(): void {
    // Açılış ekranı ve reklam bütün sahneyi örter; arkası boşuna çizilmez
    if (this.state !== 'giris' && this.state !== 'reklam') this.view.render(this.state !== 'oyun' || this.yolBekle);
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
