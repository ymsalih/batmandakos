/**
 * Sokakların görüntüsü: üstü kapalı Elma Sokağı, Alo Tevşo Çarşısı, Gülistan Caddesi, Atatürk Bulvarı (ata.ts) ve akşam vakti Turgut Özal Bulvarı (bulvar.ts). Binalar Sculta'da çizildi, gölgeleri Blender'da dokuya işlendi (assets_src/gulistan);
 * küçük eşyalar esya.ts'te üretilir. Yakındaki dükkân ve binalar gerçek model, uzaktakiler önden resimdir.
 * Cadde 100 m'lik parçalar hâlinde kurulur, dünya yeri: x yana, -z ileri.
 */
import * as THREE from 'three';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { MeshoptSimplifier } from 'three/addons/libs/meshopt_simplifier.module.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { ELMA_TURLER, TURLER, bulanik, etiketDokusu, panoDokusu, panoUV, parkeDokusu, reklamDokusu, reklamUV, sokakZemini, tabelaDokusu, tabelaUV, takDokusu, tavanDokusu } from './afis.ts';
import type { ElmaTur, Tur } from './afis.ts';
import * as A from './ata.ts';
import * as B from './bulvar.ts';
import { DORTYOL, dolan, dortyol } from './dortyol.ts';
import type { Dortyol } from './dortyol.ts';
import * as E from './esya.ts';
import * as Q from './kulliye.ts';
import * as D from './gezi.ts';
import * as ST from './stat.ts';
import * as DE from './geziesya.ts';
import { Kisi } from './kisi.ts';
import { Hareket } from './kosu.ts';
import * as Y from './yol.ts';
import { Perde } from './giris.ts';
import type { Esnaf } from './esnaflar.js';
import { gorselAl, gozlereBas } from './esnafpano.ts';
import { HAFIF, SURUM, resimleriAl, yerMat } from './hazir.ts';
import { siteSuruler } from './site.ts';
import { ARAC, CATAL, CEPHE, DONGU, GEZI, GEZI_KUR, LANE_W, ORTA, SABIT, SOKAKLAR, STAT, UST, mulberry32, sokakta } from './sim.ts';
import { KABARTMA, kabartmaAl, topla } from './kabartma.ts';
import type { Kabartma, Yon, Yuzey } from './kabartma.ts';
import { viraj } from './kivrim.ts';
import { KOSANLAR } from './kosanlar.ts';
import { Sim } from './sim.ts';
import type { Guc, Gul, Kind, Mal, Ob, Sokak } from './sim.ts';

const PARCA = 100;
const DUKKAN_W = 5;
/** Elma Sokağı: dükkân cephesi orta çizgiden 5.7 m, tezgâhlar 1.5 m yola taşar, tavan 5.05 m */
const CEPHE_E = 5.7;
const TAVAN = 5.05;
/** Alo Tevşo Çarşısı: tablaların önü orta çizgiden 2.85 m, arkası 4.45 m; her tabla 2.5 m boy */
const TABLA_X = 4.45;
/** Çarşı dardır: orada şeritler görüntüde birbirine yaklaşır (oyun kuralı aynı kalır). Girişte ve çıkışta yumuşak geçer */
function dar(s: number): number {
  const y = sokakta(s);
  const [a, b] = y.sokak.id === 'carsi' ? [y.q, y.sokak.uzunluk - y.q] : [y.sokak.uzunluk - y.q, y.q];
  const k = y.sokak.id === 'carsi' ? THREE.MathUtils.smoothstep(Math.min(a, b), -3, 3) : sokakta(s + 3).sokak.id === 'carsi' ? 1 - THREE.MathUtils.smoothstep(a, -3, 3) : s > 3 && sokakta(s - 3).sokak.id === 'carsi' ? 1 - THREE.MathUtils.smoothstep(b, -3, 3) : 0;
  return 1 - 0.18 * k;
}
const INSANLI = new Set<Kind>(['yaya', 'simitci', 'baloncu', 'halay', 'cocuk', 'hamal', 'pamukcu', 'bisikletli', 'koyun', 'keci', 'futbolcu', 'calim']);
const TABLALAR = ['sebze', 'yesil', 'meyve', 'kasa', 'cuval', 'patates', 'tabla'];
/** Genişlik, yükseklik, uzaktaki yan duvar rengi */
const BINA: Record<string, [number, number, number]> = {
  somon: [15, 22, 0xb97f6e], mavi: [10, 24, 0x9ab4c8], hardal: [15, 21, 0xc9bd9f], gri: [15, 23, 0x7d8a9c], tugla: [10, 17, 0x8f5c46], alcak: [10, 9.5, 0xa8987c], beyaz: [10, 15, 0xc9c7c1],
};
const BINALAR = Object.keys(BINA);
const YAYALAR = ['adam1', 'kadin1', 'adam2', 'kadin3', 'dayi', 'kadin2', 'adam3', 'nene'];
/** Kovalayan: çarpılan şeyin sahibi */
const SAHIP: Partial<Record<Kind, string>> = { tabure: 'nene', baloncu: 'dayi', simitci: 'adam1', halay: 'dayi', cam: 'adam2', hali: 'adam3', motor: 'adam3', yaya: 'nene', cocuk: 'nene', araba: 'adam2', branda: 'kadin1', kedi: 'nene', merdiven: 'adam3', hamal: 'dayi', cekcek: 'adam2', ortu: 'dayi', pano: 'adam1', havuz: 'dayi', oto: 'adam1', otobus: 'adam2', dolmus: 'dayi', alcakpano: 'adam1', askipano: 'adam3', takpano: 'adam3', kurye: 'adam3', yolcu: 'adam1', piknik: 'nene', flama: 'adam3', misirci: 'esnaf', pamukcu: 'adam2', bisikletli: 'adam1', mangal: 'adam2', koyun: 'dayi', balikci: 'esnaf', kayik: 'esnaf', comlek: 'dayi', kilim: 'kadin1', hediyelik: 'kadin1', keci: 'dayi', atkiip: 'adam3', kofteci: 'esnaf', atkici: 'adam3', engelcik: 'adam1', huni: 'adam1', filet: 'adam1', baraj: 'adam1', topkafes: 'adam2', futbolcu: 'topcu', calim: 'topcu', toplar: 'adam2', calicit: 'dayi', gulkemer: 'dayi', cimbicme: 'dayi', caymasa: 'esnaf', plasbar: 'adam2', koni: 'adam3', meyve: 'esnaf', boybar: 'adam2', boru: 'adam1', konteyner: 'adam3', moloz: 'adam2', triportor: 'adam3', kamyonet: 'esnaf', traktor: 'dayi', kamyon: 'adam1', rampa: 'adam2' };
/** Bulvarlarda akan otomobiller */
const OTOLAR = ['oto3', 'oto0', 'taksi', 'oto4', 'oto2', 'oto3', 'oto1'];
/** engel.glb'deki yol engelleri */
const ENGEL_GLB: Kind[] = ['plasbar', 'koni', 'meyve', 'boybar', 'boru', 'konteyner', 'moloz', 'triportor'];
/** Trafik ışıklı yaya geçitlerinin bulvardaki yeri */
const GECIT = [70, 270, 470];
/** Görünme aralığı (m): [en yakın, en uzak] */
const UZAK = 235;
const MENZIL: [RegExp, number, number][] = [[/^a_(krem|pembe|gri|ofis|eski)$/, -99, 78], [/^au_/, 78, UZAK], [/^a_(refuj|tarh)/, -99, 110], [/^a_(cam|palmiye)$/, -99, 160], [/^a_cop/, -99, 60], [/^e_baba/, -99, 60], [/^y_flama/, -99, 150], [/^y_/, -99, 90], [/^a_simitaraba/, -99, 90], [/^v_(kule|lacivert|tas|kavis|turuncu)/, -99, 78], [/^vu_/, 78, UZAK], [/^v_(refuj|cit|fidan|durak)/, -99, 120], [/^v_(pompa|totem)/, -99, 170], [/^i_/, -99, 115], [/^(v_|vt_|vr_)/, -99, UZAK], [/^z_/, -6, 15], [/^uz_/, 15, 170], [/^f_/, -99, 45], [/^s_/, -99, 46], [/^us_/, 46, UZAK], [/^ys_/, -99, 62], [/^yt_/, -99, 80], [/^d_/, -99, 29], [/^u_/, 29, UZAK], [/^b_/, -99, 52], [/^ub_/, 52, UZAK], [/^p_/, -99, 140], [/^agac/, -99, 150], [/^e_direk/, -99, 130], [/^e_/, -99, 95]];
/** Toplu cephelerin ayrıntılı yüzeyi bu uzaklığa kadar çizilir */
const YAKIN_T = 30;
const SIS = 0xd5dfe4;
// Küçük ekranda ayrıntılı model daha yakında başlar
if (HAFIF) for (const q of MENZIL) for (const i of [1, 2] as const) if (q[i] > 10 && q[i] < UZAK) q[i] *= 0.74;
/** Güneşin gölge alanı bu kadar ileriyi kaplar; ötesindekiler gölge hesabına girmez */
const GOLGE_S = 46;
/** Göğün ışığı ve telefondaki gök resminin bölündüğü sayı (doku.mjs'teki KAT) */
const CEVRE = 0.45;
const GOK_KAT = 4;
/** Görüntü ayarları: [çözünürlük sınırı, gölge] */
const KALITE: [number, boolean][] = HAFIF ? [[1.5, true], [1.25, true], [1.25, false], [1, false], [0.8, false], [0.65, false]] : [[2, true], [1.5, true], [1.2, true], [1, false], [0.8, false]];
/** Gülistan'ın ilk yol parçası ve yüklenmesi arkaya kalan ilk yolun (Atatürk Bulvarı) başı */
const basi = (id: Sokak['id']) => SOKAKLAR.slice(0, SOKAKLAR.findIndex((k) => k.id === id)).reduce((t, k) => t + k.uzunluk, 0);
const GULISTAN = basi('gulistan') / PARCA;
const ILK_YOL = basi('ata');
const CEVRE_YOLU = basi('batiraman');
/** Gülistan'ın su yollarının ortası, havuzun ortasından bu kadar uzaktadır */
const YALAK_Q = 5.15;
/** Önden hazırlanan engeller: oyun açılmadan, Gülistan'dan önce, bulvarlardan önce */
const ILK_ENGEL: Kind[] = ['meyve', 'triportor', 'tabure', 'cuval', 'karpuz', 'tezgah', 'araba', 'yaya', 'bidon', 'kedi', 'sucuk', 'merdiven', 'hamal', 'cekcek', 'ortu', 'motor', 'cocuk', 'hali'];
const GULISTAN_ENGEL: Kind[] = ['plasbar', 'koni', 'boybar', 'konteyner', 'moloz', 'branda', 'cam', 'baloncu', 'halay', 'simitci'];
const BULVAR_ENGEL: Kind[] = ['oto', 'dolmus', 'otobus', 'kamyonet', 'kamyon', 'traktor', 'rampa', 'boru', 'kurye', 'yolcu', 'alcakpano', 'askipano', 'takpano', 'koyun', 'keci', 'pamukcu', 'bisikletli', 'futbolcu', 'calim', 'toplar'];

type UV = [number, number, number, number];
/** Yan yüz: x-y düzleminde, +z'ye bakar */
function yuz(w: number, h: number, x: number, y: number, z: number, uv: UV): THREE.BufferGeometry {
  const g = new THREE.PlaneGeometry(w, h);
  const a = g.getAttribute('uv');
  for (let i = 0; i < a.count; i++) a.setXY(i, uv[0] + a.getX(i) * (uv[2] - uv[0]), uv[1] + a.getY(i) * (uv[3] - uv[1]));
  return g.translate(x, y, z);
}

/** Yerin altındaki yansıma: ters çevrilmiş kopya (üçgen yönleri düzeltilir) */
function ayna(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const q = (g.index ? g.toNonIndexed() : g.clone()).scale(1, -1, 1);
  for (const a of Object.values(q.attributes) as THREE.BufferAttribute[])
    for (let i = 0; i < a.count; i += 3)
      for (let k = 0; k < a.itemSize; k++) {
        const t = a.getComponent(i + 1, k);
        a.setComponent(i + 1, k, a.getComponent(i + 2, k));
        a.setComponent(i + 2, k, t);
      }
  return q;
}

/** Toplananların uzak kopyası: rengi ve biçimi aynı, yaklaşık 220 üçgen */
const MAL_YAKIN = HAFIF ? 11 : 20;
function sade(g: THREE.BufferGeometry, hedef = 220): THREE.BufferGeometry {
  const k = g.clone();
  k.deleteAttribute('uv');
  k.deleteAttribute('normal');
  const m = mergeVertices(k, 1e-4);
  const ix = new Uint32Array(m.index!.array);
  const [yeni] = MeshoptSimplifier.simplify(ix, new Float32Array(m.getAttribute('position').array), 3, Math.min(ix.length, hedef * 3), 0.06);
  m.setIndex(new THREE.BufferAttribute(yeni, 1));
  m.computeVertexNormals();
  return m;
}

/** Telefonda büyük tuvalleri (tabela, reklam, yol) yarı boya indirir; ekran kartı belleği dörtte bire düşer */
function kucult(t: THREE.Texture): void {
  const c = t.image as HTMLCanvasElement;
  if (!(c instanceof HTMLCanvasElement) || c.width * c.height < 1.5e6) return;
  const k = document.createElement('canvas');
  [k.width, k.height] = [c.width >> 1, c.height >> 1];
  const x = k.getContext('2d')!;
  x.imageSmoothingQuality = 'high';
  x.drawImage(c, 0, 0, k.width, k.height);
  t.source.data = k;
  c.width = c.height = 0;
  t.needsUpdate = true;
}

function kucukGok(t: THREE.Texture): THREE.Texture {
  const k = document.createElement('canvas');
  [k.width, k.height] = [256, 128];
  k.getContext('2d')!.drawImage(t.image as HTMLImageElement, 0, 0, 256, 128);
  const g = new THREE.CanvasTexture(k);
  g.colorSpace = THREE.SRGBColorSpace;
  g.mapping = THREE.EquirectangularReflectionMapping;
  return g;
}

/** Aynı parçanın çok kopyası: her karede değil, liste değişince doldurulur */
class Suru {
  readonly p: THREE.InstancedMesh[] = [];
  n = 0;
  /** Baştan kaçı gölge alanında */
  private yakin = Infinity;
  constructor(scene: THREE.Scene, parca: { geo: THREE.BufferGeometry; mat: THREE.Material; golge?: boolean }[], max: number) {
    for (const q of parca) {
      const m = new THREE.InstancedMesh(q.geo, q.mat, max);
      m.frustumCulled = m.matrixAutoUpdate = false;
      m.castShadow = !!q.golge;
      m.receiveShadow = !(q.mat as THREE.MeshBasicMaterial).isMeshBasicMaterial;
      m.count = 0;
      m.visible = false;
      if (q.mat.transparent) m.renderOrder = 2;
      if (q.golge) {
        m.onBeforeShadow = () => void (m.count = Math.min(this.n, this.yakin));
        m.onAfterShadow = () => void (m.count = this.n);
      }
      scene.add(m);
      this.p.push(m);
    }
  }
  get ucgen(): number {
    return this.p.reduce((t, m) => t + this.n * (m.castShadow ? 2 : 1) * ((m.geometry.index?.count ?? m.geometry.getAttribute('position').count) / 3), 0);
  }
  bas(): void {
    this.n = 0;
    this.yakin = Infinity;
  }
  /** Buraya kadar eklenenler gölge düşürür, sonrakiler uzaktadır */
  yakinBitti(): void {
    this.yakin = this.n;
  }
  /** Bir önceki doldurmada sırayla konan yerler; değişmeyen liste ekran kartına yeniden gönderilmez */
  private eski: (THREE.Matrix4 | null)[] = [];
  private degisti = false;
  /** sabit: matrisin içeriği hiç değişmez (yol parçalarının yerleri) */
  ekle(m: THREE.Matrix4, sabit = false): void {
    if (this.n >= this.p[0].instanceMatrix.count) return;
    if (!sabit || this.eski[this.n] !== m) {
      for (const q of this.p) q.setMatrixAt(this.n, m);
      this.eski[this.n] = sabit ? m : null;
      this.degisti = true;
    }
    this.n++;
  }
  bitir(): void {
    if (!this.n && !this.p[0].visible) return;
    for (const q of this.p) {
      q.count = this.n;
      q.visible = this.n > 0;
      if (this.degisti && this.n) {
        q.instanceMatrix.addUpdateRange(0, this.n * 16);
        q.instanceMatrix.needsUpdate = true;
      }
    }
    if (this.n) this.degisti = false;
  }
}

interface Yer {
  suru: string;
  m: THREE.Matrix4;
  /** Koşu yolundaki yeri ve yarı boyu */
  s: number;
  r: number;
  min: number;
  max: number;
}
interface Parca {
  group: THREE.Group;
  yerler: Yer[];
  owned: THREE.BufferGeometry[];
  /** Reklam yüzleri: hangi gözü gösterir (r0–r3 duvar, p0–p3 pano), yolun neresinde */
  gozler?: { goz: string; s: number }[];
  /** Telefonda bir çizimde toplanmış duran cepheler; yakından ve uzaktan görünüşü aynı geometridedir */
  toplu?: { m: THREE.Mesh; bas: number; yakin: number; uzak: number }[];
}
interface Gezen {
  k: Kisi;
  s: number;
  x: number;
  v: number;
  f: number;
  /** Tablanın arkasında durup müşteri çağırır */
  satici: boolean;
}

/** Kol sepetinde ne olduğu: stadyumun dışında atkı, içinde top */
const sepetYeri = (s: number): Sokak['id'] => {
  const { sokak, q } = sokakta(s);
  return sokak.id === 'stadyum' && q < STAT.on ? 'batiraman' : sokak.id;
};

export class View {
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(68, 1, 0.25, 1100);
  hazir = false;
  private renderer: THREE.WebGLRenderer;
  private aniso = 1;
  private mats = new Map<string, THREE.Material>();
  private duzMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  private modeller = new Map<string, THREE.Object3D>();
  private suruler = new Map<string, Suru>();
  private tabela!: THREE.MeshLambertMaterial;
  private reklam!: THREE.MeshLambertMaterial;
  private uzakMat!: THREE.MeshBasicMaterial;
  private uzakCarsi!: THREE.MeshBasicMaterial;
  private uzakBina!: THREE.MeshLambertMaterial;
  /** Gülistan'ın açık taşı ve Çarşı'nın koyu taşı */
  private zemin!: Record<'gulistan' | 'carsi', THREE.Material>;
  private asfalt!: THREE.Material;
  private gecit!: THREE.MeshBasicMaterial;
  private cimen = new THREE.MeshLambertMaterial({ color: 0x5c7440 });
  private vTabela!: THREE.MeshBasicMaterial;
  private uzakBlok!: THREE.MeshBasicMaterial;
  private yamac!: THREE.MeshLambertMaterial;
  /** Atatürk Bulvarı: açık asfalt, tabelalar, uzaktaki apartmanlar, yan duvar resimleri */
  private asfaltGun!: THREE.Material;
  private aTabela!: THREE.MeshLambertMaterial;
  private uzakApt!: THREE.MeshBasicMaterial;
  private duvarR!: THREE.MeshLambertMaterial;
  /** Akşam yanan ışıklar: parlaklığı akşamla artar */
  /** Gündüz sönük, akşam parlak yüzler */
  private gececi: { m: THREE.MeshBasicMaterial; gunduz: number; guc: number }[] = [];
  private tasitIsik!: THREE.MeshBasicMaterial;
  private tasitDuz!: THREE.MeshLambertMaterial;
  private yolReklam!: THREE.MeshLambertMaterial;
  private dortyol!: Dortyol;
  private isiklar: { m: THREE.MeshBasicMaterial; c: THREE.Color }[] = [];
  private kubbe = B.gokKubbe();
  /** 1: akşam (Turgut Özal), 0: gündüz */
  private ak = 0;
  private yeni = true;
  private pano!: THREE.MeshLambertMaterial;
  private tabelaE!: THREE.MeshBasicMaterial;
  /** Islak zemindeki bulanık yansımalar */
  private tabelaY!: THREE.MeshBasicMaterial;
  private uzakY!: THREE.MeshBasicMaterial;
  private tavanY!: THREE.MeshBasicMaterial;
  private uzakE!: THREE.MeshBasicMaterial;
  private tak!: THREE.MeshBasicMaterial;
  /** [kuru, ıslak] */
  private zeminE!: THREE.Material[];
  private tavanE!: THREE.MeshBasicMaterial[];
  private isik = new THREE.MeshBasicMaterial({ color: 0x626b70 });
  private siyah = new THREE.MeshBasicMaterial({ color: 0x050607 });
  private gok = new THREE.HemisphereLight(0xdbe8f5, 0xb09a80, 2.1);
  /** 1: kapalı çarşının içi, 0: açık hava */
  private ic = 0;
  /** 1: brandaların altı */
  private los = 0;
  private parcaV = new Map<number, Parca>();
  private obs = new Map<Ob, THREE.Object3D>();
  private mallar: Record<Mal, THREE.InstancedMesh> = {
    gul: new THREE.InstancedMesh(E.gulGeo(), E.renkli, 90),
    peynir: new THREE.InstancedMesh(E.peynirGeo(), E.renkli, 70),
    iskembe: new THREE.InstancedMesh(E.iskembeGeo(), E.iskembeMat(), 70),
    portakal: new THREE.InstancedMesh(E.portakalGeo(), E.renkli, 90),
    altin: new THREE.InstancedMesh(E.altinGeo(), E.altinMat, 90),
    misir: new THREE.InstancedMesh(DE.misirGeo(), E.renkli, 90),
    gelincik: new THREE.InstancedMesh(DE.gelincikGeo(), E.renkli, 90),
    balik: new THREE.InstancedMesh(DE.balikGeo(), E.renkli, 90),
    incir: new THREE.InstancedMesh(DE.incirGeo(), E.renkli, 90),
    atki: new THREE.InstancedMesh(DE.atkiGeo(), E.renkli, 90),
    top: new THREE.InstancedMesh(DE.topGeo(), E.renkli, 90),
    dondurma: new THREE.InstancedMesh(DE.dondurmaGeo(), E.renkli, 90),
  };
  /** Telefonda gök yansıması olan malzemeler ve göğün yerine geçen ışık */
  private parlak: THREE.MeshStandardMaterial[] = [];
  private gokIsik = new THREE.HemisphereLight(0xffffff, 0xffffff, CEVRE);
  private malUzak = {} as Record<Mal, THREE.InstancedMesh>;
  private hale = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.25, 1.25), E.haleMat(0xfff0d2), 90);
  private gucler = new Map<Gul, THREE.Object3D>();
  private gucModel: Record<Exclude<Guc, 'sepet'>, () => THREE.Object3D> = {
    davul: E.davul,
    ucus: () => {
      const { kok } = DE.ucanKilim();
      kok.scale.setScalar(0.5);
      kok.rotation.x = 0.55;
      return new THREE.Group().add(kok);
    },
  };
  /** Altına serilen uçan kilim; ucusG: 0 yerde – 1 havada */
  private kilim = DE.ucanKilim();
  private ucusG = 0;
  /** İnince kilim önden uçup gider */
  private kilimGit = 1;
  private gezenler: Gezen[] = [];
  private gezenS = 0;
  private gezenR = mulberry32(5);
  private sun = new THREE.DirectionalLight(0xfff0d8, 3.1);
  private player = new THREE.Group();
  private kosan?: Kisi;
  /** Koldaki sepet, sokağın malıyla dolu */
  private kolSepet: Record<Sokak['id'], THREE.Object3D> = { elma: E.sepet(E.peynirGeo(), 0.6), carsi: E.sepet(E.portakalGeo(), 0.6), gulistan: E.sepet(), ata: E.sepet(E.altinGeo(), 0.6), ozal: E.sepet(E.altinGeo(), 0.6), istiklal: E.sepet(DE.misirGeo(), 0.55), batiraman: E.sepet(DE.atkiGeo(), 0.5), stadyum: E.sepet(DE.topGeo(), 0.6), site: E.sepet(DE.dondurmaGeo(), 0.55), kira: E.sepet(DE.gelincikGeo(), 0.55), malabadi: E.sepet(DE.balikGeo(), 0.55), hasankeyf: E.sepet(DE.incirGeo(), 0.55) };
  /** Şehir dışı: malzemeler, ufuktaki dağlar, 0 şehir – 1 açık arazi */
  private gz!: D.GeziMat;
  private ufuk!: ReturnType<typeof D.ufuk>;
  private tasD!: THREE.Texture;
  private bukum = 0;
  private bakis = 0;
  private dogal = 0;
  private kovalayan: { k: Kisi; h: Hareket; t: number; kacti: number; iz: { s: number; x: number; y: number; hal: 'kay' | 'kos' | 'hava'; vy: number }[]; terlik: THREE.Object3D } | null = null;
  private terlik = E.terlik();
  private blob: THREE.Mesh;
  /** Gölgesiz ayarda engellerin ve yürüyenlerin altındaki yumuşak lekeler */
  private leke = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), E.golgeMat(), 64);
  private camX = 0;
  private camY = 0;
  private lean = 0;
  private shake = 0;
  private t = 0;
  private kare = 0;
  private parM: THREE.InstancedMesh;
  private par: { p: THREE.Vector3; v: THREE.Vector3; life: number }[] = [];
  private parI = 0;
  private portrait = true;
  private havuz = new Map<string, Kisi[]>();

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, KALITE[HAFIF ? 1 : 0][0]));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.shadowMap.autoUpdate = !HAFIF;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.02;
    this.aniso = Math.min(HAFIF ? 4 : 8, this.renderer.capabilities.getMaxAnisotropy());
    this.scene.background = new THREE.Color(SIS);
    this.scene.fog = new THREE.Fog(SIS, 55, 245);
    this.scene.add(this.gok, this.sun, this.sun.target, this.perde.m);
    this.perde.m.visible = false;
    for (const o of [this.gok, this.sun, this.gokIsik]) o.layers.enable(1);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(HAFIF ? 1024 : 2048, HAFIF ? 1024 : 2048);
    const sc = this.sun.shadow.camera;
    [sc.left, sc.right, sc.top, sc.bottom, sc.near, sc.far] = [-19, 19, 26, -17, 1, 95];
    this.sun.shadow.bias = -0.0006;
    this.sun.shadow.normalBias = 0.04;
    this.blob = new THREE.Mesh(new THREE.CircleGeometry(0.36, 16).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.16, depthWrite: false }));
    this.parM = new THREE.InstancedMesh(new THREE.BoxGeometry(0.08, 0.08, 0.03), new THREE.MeshLambertMaterial(), 140);
    for (let i = 0; i < 140; i++) {
      this.par.push({ p: new THREE.Vector3(), v: new THREE.Vector3(), life: 0 });
      this.parM.setColorAt(i, new THREE.Color(1, 1, 1));
    }
    for (const m of [...Object.values(this.mallar), this.hale, this.parM]) {
      m.frustumCulled = false;
      m.count = 0;
    }
    for (const m of Object.values(this.mallar)) m.castShadow = true;
    for (const k of Object.values(this.kolSepet)) k.scale.setScalar(0.85);
    this.leke.frustumCulled = this.leke.visible = false;
    this.scene.add(this.leke, this.player, this.blob, ...Object.values(this.mallar), this.hale, this.parM, ...Object.values(this.kolSepet), this.kilim.kok, this.kubbe);
  }

  // -------------------------------------------------------------- Yükleme

  /**
   * Açılışta yalnız Elma Sokağı ve Çarşı yüklenir, oyun açılır; kalan yerler oyun sürerken arkada hazırlanır.
   * hepsi: her yer yüklenmeden açılmaz (koşu ileriki bir sokaktan başlatılacaksa).
   */
  async yukle(ilerle: (oran: number) => void, hepsi = false): Promise<void> {
    const kok = import.meta.env.BASE_URL;
    const mk = HAFIF ? `${kok}m/` : kok;
    const tl = new THREE.TextureLoader();
    const gl = new GLTFLoader().setDRACOLoader(new DRACOLoader().setDecoderPath(`${kok}draco/`));
    let bitti = 0;
    let toplam = HAFIF ? 8 : 11;
    // Yolun yarısı indirme, yarısı hazırlık (telefonda); bilgisayarda hazırlık menüde sürer
    const pay = HAFIF ? 0.6 : 1;
    const say = <T>(p: Promise<T>) => p.then((v) => (ilerle((pay * ++bitti) / toplam), v));
    const resimler = resimleriAl(kok, true).map(say);
    toplam += resimler.length;
    /** Uzun hazırlığın arasında menü dokunuşa cevap versin */
    const nefes = (oran: number) => (HAFIF ? (ilerle(oran), new Promise<void>((r) => setTimeout(r))) : undefined);
    const renk = (t: THREE.Texture) => {
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = this.aniso;
      return t;
    };
    const indir = async (a: string) => {
      const c = await fetch(`${mk}${a}.glb${SURUM}`);
      if (!c.ok) throw new Error(`${a}.glb ${c.status}`);
      return c.arrayBuffer();
    };
    const coz = async (b: ArrayBuffer) => (await gl.parseAsync(b, '')).scene.children.slice().forEach((o) => this.modeller.set(o.name, o));
    const model = async (a: string) => coz(await indir(a));
    const [gok, uelma, zm, zn, uzak, ucarsi, ubina] = await Promise.all([
      say<THREE.Texture>(HAFIF ? tl.loadAsync(`${mk}gok.webp${SURUM}`) : new HDRLoader().loadAsync(`${kok}sky.hdr${SURUM}`)),
      ...['uzak_elma', 'zemin_ana', 'zemin_ana_n', 'uzak', 'uzak_carsi', 'uzak_bina'].slice(0, HAFIF ? 3 : 6).map((a) => say(tl.loadAsync(`${a.startsWith('zemin') ? mk : kok}${a}.webp${SURUM}`))),
      ...resimler,
      // Telefonda dükkânların, tezgâhların ve binaların modeli yoktur; hazır resimleri iner
      ...(HAFIF ? ['gulistan', 'elma', 'kosan', 'engel'] : ['gulistan', 'elma', 'carsi', 'kosan', 'engel']).map((a) => say(model(a))),
      ...(HAFIF ? [say(this.kabartmaEkle(kok, 'sokak'))] : []),
    ] as Promise<THREE.Texture>[]);
    // Bulvarlar ve şehir dışı, ilk yerler hazırlanırken iner ama oyun açılınca çözülür. Bağlantı koparsa gelene kadar yeniden denenir
    const inat = async <T>(f: () => Promise<T>): Promise<T> => {
      for (let n = 0; ; n++)
        try {
          return await f();
        } catch {
          await new Promise((r) => setTimeout(r, Math.min(8000, 1000 * 2 ** n)));
        }
    };
    let acildi = () => {};
    const acilis = new Promise<void>((r) => (acildi = r));
    let sira = acilis;
    const kalan = Promise.all([
      ...['ata', 'bulvar', 'gezi'].map(async (a) => {
        const b = await inat(() => indir(a));
        // Dosyalar sırayla, aralıklı çözülür: her biri koşuda kısa bir takılma yapabilir
        await (sira = sira.then(() => coz(b)).then(() => new Promise((r) => setTimeout(r, this.vitrin ? 0 : 400))));
      }),
      ...resimleriAl(kok, false, acilis),
      ...(HAFIF ? ['ata', 'ozal'].map((a) => inat(() => this.kabartmaEkle(kok, a))) : []),
    ]);
    await nefes((pay * bitti) / toplam);
    for (const t of [zm, zn]) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    zn.anisotropy = 4;
    const parke = parkeDokusu(this.aniso);
    this.zemin = {
      gulistan: yerMat({ map: renk(zm), normalMap: zn, roughness: 0.62, normalScale: new THREE.Vector2(0.7, 0.7), envMapIntensity: 0.35 }),
      carsi: yerMat({ color: 0xfff0e0, map: parke.map, roughnessMap: parke.kaba, roughness: 1, bumpMap: parke.tumsek, bumpScale: 1.6, envMapIntensity: 0.75 }),
    };
    gok.mapping = THREE.EquirectangularReflectionMapping;
    if (HAFIF) gok.colorSpace = THREE.SRGBColorSpace;
    const pm = new THREE.PMREMGenerator(this.renderer);
    // Telefonda yansıma yalnız küçük parıltılardadır; 256 piksellik gök yeter
    const cevre = (this.cevre = pm.fromEquirectangular(HAFIF ? kucukGok(gok) : gok).texture);
    this.scene.environmentIntensity = CEVRE;
    this.scene.background = gok;
    // Telefonun göğü 8 bitliktir (doku.mjs), parlaklığı GOK_KAT'a bölünmüş saklanır
    this.scene.backgroundIntensity = 1.35 * (HAFIF ? GOK_KAT : 1);
    // Telefonda göğün yansıması yalnız parlak şeylere işlenir; geri kalan her şey aynı ışığı düz gök ışığından alır
    if (HAFIF) {
      // doku.mjs'in gökten hesapladığı ışık: yukarıdan ve aşağıdan
      this.gokIsik.color.setRGB(1.073, 1.383, 1.84);
      this.gokIsik.groundColor.setRGB(0.513, 0.637, 0.811);
      this.scene.add(this.gokIsik);
    } else this.scene.environment = cevre;
    pm.dispose();
    if (!HAFIF) {
      this.uzakMat = new THREE.MeshBasicMaterial({ map: renk(uzak) });
      this.uzakBina = new THREE.MeshLambertMaterial({ map: renk(ubina), alphaTest: 0.5 });
      this.uzakCarsi = new THREE.MeshBasicMaterial({ map: renk(ucarsi) });
    }
    this.tabela = new THREE.MeshLambertMaterial({ map: tabelaDokusu(this.aniso), color: 0xd4d0ca, emissive: 0xffffff, emissiveIntensity: 0.1 });
    this.tabela.emissiveMap = this.tabela.map;
    this.reklam = new THREE.MeshLambertMaterial({ map: reklamDokusu(this.aniso), emissive: 0xffffff, emissiveIntensity: 0.18, side: THREE.DoubleSide });
    this.reklam.emissiveMap = this.reklam.map;
    this.pano = new THREE.MeshLambertMaterial({ map: panoDokusu(this.aniso), emissive: 0xffffff, emissiveIntensity: 0.3 });
    this.pano.emissiveMap = this.pano.map;
    const duz = (map: THREE.Texture, color = 0xffffff) => new THREE.MeshBasicMaterial({ map, color });
    this.tabelaE = duz(tabelaDokusu(this.aniso, 'elma'), 0xe4e2de);
    this.uzakE = duz(renk(uelma), 0xe6dfd2);
    this.tabelaY = duz(bulanik(this.tabelaE.map!, 384), 0xb0b0b0);
    this.uzakY = duz(bulanik(uelma, 150), 0x8d8a84);
    this.uzakY.map!.flipY = uelma.flipY;
    this.tavanY = duz(tavanDokusu(this.aniso, true, true));
    this.tak = duz(takDokusu(this.aniso));
    this.tavanE = [false, true].map((p) => duz(tavanDokusu(this.aniso, p)));
    this.zeminE = [false, true].map((i) => new THREE.MeshLambertMaterial({ map: sokakZemini(this.aniso, i), transparent: i }));
    await MeshoptSimplifier.ready;
    for (const ad of ['peynir', 'iskembe', 'portakal'] as const) this.uzakMal(ad);
    await nefes(pay);
    this.suruKur();
    await nefes(pay);
    this.kisileriKur();
    if (HAFIF) this.yansit(E.altinMat, E.suMat(), E.parlakMat());
    // İlk açılış gölgesiz başlar; telefon güçlü çıkarsa gölge bir sonraki açılışta gelir (programlar iki kez derlenmesin)
    const k = this.kaliteOku();
    if (HAFIF) this.kaliteKur(k < 0 ? 2 : k);
    this.ilkYerler();
    // Telefonda ilk iki sokağın hazırlığı koşuya kalmaz
    /** hep: arkadan gelen yerler de beklenir; onlar ancak acildi() sonrası başlar */
    const bitir = async (bas: number, son: number, hep = false) => {
      for (let n = 0; this.isinma.length || (hep && !this.tam); ) {
        n += this.calis(24);
        await nefes(bas + (son - bas) * (n / (n + this.isinma.length + 1)));
        if (!HAFIF) await new Promise<void>((r) => setTimeout(r));
      }
    };
    if (HAFIF) {
      await bitir(pay, 0.95);
      this.kaliteSec();
    }
    this.gulistanYeri();
    void kalan.then(() => (this.surec = this.kalanYerler()));
    acildi();
    if (hepsi) await bitir(0.95, 1, true);
    this.hazir = true;
  }

  // -------------------------------------------------------------- Arkada hazırlık

  /** Her yer hazır */
  tam = false;
  /** Açılıştan sonraki hazırlığın ne kadarı bitti (0–1). Toplam iş sayısı önceden bilinmez, yaklaşıktır */
  get oran(): number {
    return this.tam ? 1 : Math.min(0.99, this.isN / 1000);
  }
  private isN = 0;
  /** Bulvarların ve şehir dışının malzemeleri ve modelleri kuruldu */
  private kuruldu = false;
  private surec?: Generator<boolean | void>;
  private cevre!: THREE.Texture;

  /** Koşu, daha yüklenmemiş yola yaklaştı mı (bulvarın araçları 262 m önden belirir) */
  yolYok(s: number): boolean {
    return !this.kuruldu && s > ILK_YOL - 275;
  }

  /** En çok ms kadar (en az bir) hazırlık işi görür, kaç iş gördüğünü döndürür. İş true döndürürse daha beklenecektir */
  calis(ms: number): number {
    let n = 0;
    for (const t = performance.now(); performance.now() - t < ms; n++) {
      const is = this.isinma.shift();
      if (is) {
        if (is() !== true) continue;
        this.isinma.push(is);
        break;
      }
      if (!this.surec) break;
      const r = this.surec.next();
      if (r.done) {
        this.surec = undefined;
        this.tam = true;
      } else if (r.value === true) break;
    }
    if (this.hazir) this.isN += n;
    return n;
  }

  /** Telefonda göğün yansıması yalnız bu parlak malzemelere işlenir */
  private yansit(...l: THREE.Material[]): void {
    for (const m of l as THREE.MeshStandardMaterial[]) {
      m.envMap = this.cevre;
      this.parlak.push(m);
    }
  }

  /** Toplananın uzaktaki sade kopyası */
  private uzakMal(ad: Mal): void {
    const m = this.mallar[ad];
    // Yazısı, çizgisi olanlar kendiliğinden sadeleşince bozulur; onların sadesi ayrıca kurulur
    const g = ad === 'atki' ? DE.atkiGeo(true) : ad === 'balik' ? DE.balikGeo(true) : sade(m.geometry);
    const u = (this.malUzak[ad] = new THREE.InstancedMesh(g, m.material, m.instanceMatrix.count));
    u.frustumCulled = false;
    u.castShadow = true;
    u.count = 0;
    this.scene.add(u);
  }

  /** Bulvarlar ve şehir dışı. Koşu takılmasın diye küçük adımlarla kurulur; her yield bir adımın sonudur */
  private *kalanYerler(): Generator<boolean | void> {
    const duz = (map: THREE.Texture) => new THREE.MeshBasicMaterial({ map });
    this.asfalt = yerMat({ map: B.yolZemini(this.aniso), roughness: 0.5, envMapIntensity: 0.5 });
    yield;
    this.gecit = new THREE.MeshBasicMaterial({ map: B.gecitDokusu(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    yield;
    this.asfaltGun = yerMat({ map: A.zemin(this.aniso), roughness: 0.85, envMapIntensity: 0.35 });
    yield;
    this.aTabela = new THREE.MeshLambertMaterial({ map: tabelaDokusu(this.aniso, A.TABELA, 0.75), color: 0xd4d0ca, emissive: 0xffffff, emissiveIntensity: 0.1 });
    yield;
    this.aTabela.emissiveMap = this.aTabela.map;
    this.duvarR = new THREE.MeshLambertMaterial({ map: A.duvarResmi(this.aniso), color: 0xe6e2dc });
    yield;
    this.vTabela = duz(B.bulvarTabela(this.aniso));
    yield;
    const yazi = Y.tasitDokusu(this.aniso);
    yield;
    this.tasitIsik = new THREE.MeshBasicMaterial({ map: yazi });
    this.tasitDuz = new THREE.MeshLambertMaterial({ map: yazi, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    const yr = Y.reklamYol(this.aniso);
    yield;
    this.yolReklam = new THREE.MeshLambertMaterial({ map: yr, emissiveMap: yr, emissive: 0xffffff, emissiveIntensity: 0.18 });
    this.dortyol = yield* dortyol(this.aniso, this.duzMat, E.suMat(), this.cimen);
    yield;
    this.scene.add(this.dortyol.kok);
    this.vTabela.color.setScalar(1.25);
    this.tasD = D.tasD(this.aniso);
    yield;
    for (const ad of Object.keys(this.mallar) as Mal[]) {
      if (this.malUzak[ad]) continue;
      this.uzakMal(ad);
      yield;
    }
    yield* this.ataSuru();
    yield* this.bulvarSuru();
    yield* this.geziSuru();
    this.kuruldu = true;
    // Araziler ilk görünecek olandan başlayarak hesaplanır
    for (const id of GEZI as D.Yer[])
      for (let i = 0; i < SOKAKLAR.find((k) => k.id === id)!.uzunluk / PARCA; i++) {
        yield* D.araziAdim(id, i);
        yield;
      }
    yield* this.kalanIsinma();
  }

  /** Isınma: bir yer ilk kez görününce ekran kartı beklemesin diye kaplamalar ve çizim programları menüdeyken kare kare yüklenir */
  private isinma: (() => boolean | void)[] = [];
  private hazirParca = new Map<number, Parca>();
  private gorulen = new Set<unknown>();
  private derlenen = new Set<string>();
  private sorulan = new WeakSet<object>();

  private kaplama(m: THREE.Material): void {
    for (const t of Object.values(m)) {
      if (!(t instanceof THREE.Texture) || this.gorulen.has(t) || t.isRenderTargetTexture || !t.image) continue;
      this.gorulen.add(t);
      if (HAFIF) kucult(t);
      this.isinma.push(() => this.renderer.initTexture(t));
    }
  }

  private derle = (o: THREE.Object3D): void => {
    let yeni = false;
    o.traverse((q) => {
      const m = q as THREE.InstancedMesh;
      for (const w of m.material ? [m.material].flat() : []) {
        const k = [w.uuid, m.isInstancedMesh, !!m.instanceColor, (q as THREE.SkinnedMesh).isSkinnedMesh, m.receiveShadow, m.geometry.hasAttribute('color'), m.geometry.hasAttribute('normal')].join();
        if (this.derlenen.has(k)) continue;
        this.derlenen.add(k);
        this.kaplama(w);
        yeni = true;
      }
    });
    if (!yeni) return;
    this.isinma.push(() => void this.renderer.compile(o, this.camera, this.scene), this.sorgula);
  };

  /** Çizim programı hazır olunca ilk kullanımdaki yavaş sorgular önden yapılır; her seferinde bir program */
  private sorgula = (): boolean | void => {
    for (const q of this.renderer.info.programs as unknown as { isReady(): boolean; getUniforms(): unknown; getAttributes(): unknown }[]) {
      if (this.sorulan.has(q)) continue;
      if (!q.isReady()) return true;
      q.getUniforms();
      q.getAttributes();
      this.sorulan.add(q);
      this.isinma.unshift(this.sorgula);
      return;
    }
  };

  /** Engeller ve yoldan geçenler: ilk göründükleri karede yüklenip takılma yapmasınlar */
  private engelIsin(l: Kind[]): void {
    for (const kind of l)
      for (let id = 0; id < (kind === 'oto' ? OTOLAR.length : kind === 'dolmus' ? 3 : 1); id++)
        this.isinma.push(() => {
          const o = this.obYap({ kind, id, x: 0, s: 0, vs: 0, ters: kind === 'triportor' } as Ob);
          this.derle(o);
          this.isinma.push(() => this.obSil(o));
        });
  }

  /** Yolun ilk turu önden kurulur ve saklanır: koşarken parça kurmak için durulmaz */
  private parcaIsin(bas: number, son: number): void {
    for (let i = bas; i < son; i++)
      this.isinma.push(() => {
        const q = this.parcaV.get(i) ?? this.parcaKur(i);
        this.hazirParca.set(i, q);
        if (!this.parcaV.has(i)) this.scene.remove(q.group);
        q.group.traverse((o) => {
          o.updateMatrix();
          o.matrixAutoUpdate = false;
        });
        this.derle(q.group);
      });
  }

  /** Verilen yol parçalarında geçen çoğaltılmış modeller */
  private suruIsin(bas: number, son: number): void {
    this.isinma.push(() => {
      const l = new Set<string>();
      for (let i = bas; i < son; i++) for (const y of this.hazirParca.get(i)?.yerler ?? []) l.add(y.suru);
      for (const ad of l) this.suruler.get(ad)?.p.forEach(this.derle);
    });
  }

  /** Oyun açılmadan: Elma Sokağı ve Çarşı */
  private ilkYerler(): void {
    this.parcaIsin(0, GULISTAN);
    this.suruIsin(0, GULISTAN);
    for (const m of [this.mallar.peynir, this.mallar.iskembe, this.mallar.portakal, this.malUzak.peynir, this.malUzak.iskembe, this.malUzak.portakal, this.hale, this.parM, this.leke, this.kolSepet.elma, this.kolSepet.carsi, this.blob]) this.derle(m);
    if (this.kosan) this.derle(this.kosan.root);
    this.engelIsin(ILK_ENGEL);
    for (const ad of new Set([...YAYALAR, 'esnaf', 'nene']))
      this.isinma.push(() => {
        const k = this.kisi(ad);
        this.derle(k.root);
        this.isinma.push(() => this.birak(k));
      });
    for (const kur of Object.values(this.gucModel)) this.isinma.push(() => this.derle(kur()));
  }

  /** Oyun açılınca ilk iş: Gülistan (modelleri Çarşı'yla aynı dosyadadır) */
  private gulistanYeri(): void {
    this.parcaIsin(GULISTAN, ILK_YOL / PARCA);
    this.suruIsin(GULISTAN, ILK_YOL / PARCA);
    for (const m of [this.kilim.kok, this.mallar.gul, this.kolSepet.gulistan]) this.derle(m);
    this.engelIsin(GULISTAN_ENGEL);
  }

  private *kalanIsinma(): Generator<boolean | void> {
    // Araziler, sular, yollar
    const g = new THREE.PlaneGeometry(1, 1);
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(12), 3));
    this.parcaIsin(ILK_YOL / PARCA, DONGU / PARCA);
    for (const m of [this.gz.toprak, this.gz.arazi, this.gz.su, this.gz.kaya, ...Object.values(this.gz.yol), this.gz.levha, this.gz.ot, this.gz.tasli, this.gz.bayrak, ...Object.values(this.gz.st), ST.fileMat()]) this.derle(new THREE.Mesh(g, m));
    for (const m of Object.values(this.ufuk)) this.derle(m);
    this.derle(this.dortyol.kok);
    yield;
    // Çoğaltılan modeller: programı aynı olan bir kez derlenir
    for (const q of [...this.scene.children]) if ((q as THREE.InstancedMesh).isInstancedMesh) this.derle(q);
    for (const m of Object.values(this.kolSepet)) this.derle(m);
    yield;
    this.engelIsin(BULVAR_ENGEL);
    for (const kind of new Set(Object.values(GEZI_KUR).flatMap((k) => [...k.alcak, ...k.asili, ...k.engel, ...(k.hayvan ? [k.hayvan] : [])])))
      this.isinma.push(() => {
        const o = DE.esyaGezi(kind);
        if (o) this.derle(o);
      });
    yield;
  }

  private mat = (m: THREE.Material): THREE.Material => {
    let q = this.mats.get(m.name + m.uuid);
    if (q) return q;
    const s = m as THREE.MeshStandardMaterial;
    if (s.map) s.map.anisotropy = 4;
    if (/^cam(\.\d+)?$/.test(m.name)) q = new THREE.MeshStandardMaterial({ color: 0xbfd0d6, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.2, depthWrite: false, envMapIntensity: 2.4 });
    // Dükkân içi kendi lambasıyla aydınlık işlendi, güneşten etkilenmez
    else if (m.name.startsWith('v_') && m.name.endsWith('_ic')) {
      // Bulvarın lambaları, pencereleri ve far-stop ışıkları: beyazı taşacak kadar parlak
      q = new THREE.MeshBasicMaterial({ map: s.map });
      const guc = /^v_(kulliye|minare|kultur)/.test(m.name) ? 1.3 : /^v_avm/.test(m.name) || B.BLOKLAR.some((b) => m.name.startsWith(`v_${b}`)) ? 1.15 : /otobus|dolmus/.test(m.name) ? 0.8 : 1.9;
      (q as THREE.MeshBasicMaterial).color.setScalar(guc);
      // Gündüz araçların camı koyu, farı sönüktür; akşam yanar
      if (/^v_(oto|taksi|dolmus)/.test(m.name)) this.gececi.push({ m: q as THREE.MeshBasicMaterial, gunduz: /^v_(otobus|dolmus)/.test(m.name) ? 0.3 : 0.62, guc });
    } else if (m.name.endsWith('_ic')) q = new THREE.MeshBasicMaterial({ map: s.map, color: 0xe6dfd2 });
    // Saç, kaş, bıyık: telleri saydam dokudan kesilir
    else if (m.name.startsWith('kisi_sac')) q = new THREE.MeshLambertMaterial({ map: s.map, alphaTest: 0.4, side: THREE.DoubleSide });
    else if (m.name.includes('Yaprak')) q = new THREE.MeshLambertMaterial({ map: s.map, alphaTest: 0.5, side: THREE.DoubleSide, color: 0xe2d8b8 });
    else q = new THREE.MeshLambertMaterial({ map: s.map, color: s.map ? 0xffffff : s.color });
    // Taş anıtlar yakından bakınca da taş taş görünsün
    if (/^g_(malabadi|rizk|hamam|zaviye|yaya|kapi)/.test(m.name)) D.tasEkle(q as THREE.MeshLambertMaterial, this.tasD);
    if (HAFIF && (q as THREE.MeshStandardMaterial).isMeshStandardMaterial) this.yansit(q);
    this.mats.set(m.name + m.uuid, q);
    return q;
  };

  /** Modelin parçaları (düğüm dönüşümü geometriye işlenmiş) */
  private parcalar(ad: RegExp, golge = false): { geo: THREE.BufferGeometry; mat: THREE.Material; golge?: boolean }[] {
    const r: { geo: THREE.BufferGeometry; mat: THREE.Material; golge?: boolean }[] = [];
    for (const [n, o] of this.modeller) {
      if (!ad.test(n)) continue;
      o.updateMatrixWorld(true);
      o.traverse((q) => {
        const m = q as THREE.Mesh;
        if (!m.isMesh) return;
        const mat = this.mat(m.material as THREE.Material);
        r.push({ geo: m.geometry.clone().applyMatrix4(m.matrixWorld), mat, golge: golge && !mat.transparent && !(mat as THREE.MeshBasicMaterial).isMeshBasicMaterial });
      });
    }
    // Telefonda duran binaların modeli yoktur (kabartma.ts)
    if (!r.length && !HAFIF) console.warn('Model yok', ad);
    return r;
  }

  private suruEkle = (ad: string, p: ConstructorParameters<typeof Suru>[1], max: number): void => void (p.length && this.suruler.set(ad, new Suru(this.scene, p, max)));

  private suruKur(): void {
    const S = this.suruEkle;
    TURLER.forEach((t, i) => {
      S(`d_${t}`, this.parcalar(new RegExp(`^d_${t}__`)), 14);
      // Uzak görünüş: tek yüzey, dokudaki göz 340×292 (1024 üstünden)
      const g = t === 'manav' ? 0 : i;
      const x = (g % 3) * 340;
      const y = Math.floor(g / 3) * 292;
      if (!HAFIF) S(`u_${t}`, [{ geo: yuz(5, 4.3, 2.5, 2.15, 0.02, [x / 1024, y / 1024, (x + 340) / 1024, (y + 292) / 1024]), mat: t === 'manav' ? this.uzakCarsi : this.uzakMat }], 34);
      for (const k of [0, 1]) {
        // Tabela yüzü + caddeye dik çıkma tabela (iki yüzlü)
        const uv = tabelaUV(t, k, true);
        const cik = [yuz(0.8, 0.8, 0, 0, 0.05, uv), yuz(0.8, 0.8, 0, 0, 0.05, uv).rotateY(Math.PI)].map((g) => g.rotateY(Math.PI / 2).translate(k ? 0.4 : 4.6, 3.75, 0.85));
        S(`t_${t}${k}`, [{ geo: mergeGeometries([yuz(4.86, 0.98, 2.5, 3.79, 0.295, tabelaUV(t, k, false)), ...cik])!, mat: this.tabela }], 24);
      }
    });
    const etiket = new THREE.MeshLambertMaterial({ map: etiketDokusu(this.aniso) });
    ELMA_TURLER.forEach((t, i) => {
      S(`s_${t}`, this.parcalar(new RegExp(`^s_${t}__`)), 20);
      const [x, y] = [(i % 3) * 340, Math.floor(i / 3) * 292];
      const uv: UV = [(x + 1) / 1024, y / 1024, (x + 339) / 1024, (y + 292) / 1024];
      if (!HAFIF) S(`us_${t}`, [{ geo: yuz(5, 4.3, 2.5, 2.15, 1.3, uv), mat: this.uzakE }], 40);
      S(`ys_${t}`, [{ geo: ayna(yuz(5, 4.3, 2.5, 2.15, 1.3, uv)), mat: this.uzakY }], 20);
      for (const k of [0, 1]) {
        const on = yuz(4.94, 1.14, 2.5, 4.02, 1.375, tabelaUV(t, k, false));
        // Yola dik asılan iki yüzlü küçük levha (fotoğraf 2)
        const uk = tabelaUV(t, k, false);
        const as = [0, Math.PI].map((a) => yuz(1.15, 0.46, 0, 0, 0.03, uk).rotateY(a + Math.PI / 2).translate(k ? 0.5 : 4.5, 3.1, 1.75));
        S(`te_${t}${k}`, [{ geo: mergeGeometries([on, ...as])!, mat: this.tabelaE }], 24);
        S(`yt_${t}${k}`, [{ geo: ayna(on), mat: this.tabelaY }], 14);
      }
    });
    TABLALAR.forEach((t, i) => {
      S(`z_${t}`, this.parcalar(new RegExp(`^z_${t}__`)), 14);
      S(`uz_${t}`, this.parcalar(new RegExp(`^z_${t}_uzak__`)), 40);
      // Çubuğa takılı karton etiket, yürüyene bakar
      const uv: UV = [(i % 4) / 4, i < 4 ? 0.5 : 0, (i % 4) / 4 + 0.25, i < 4 ? 1 : 0.5];
      S(`f_${t}`, [{ geo: mergeGeometries([0, Math.PI].map((a) => yuz(0.46, 0.34, 0, 0, 0.012, uv).rotateY(a)))!, mat: etiket }], 16);
    });
    const golge = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
    BINALAR.forEach((b, i) => {
      const [w, h, duvar] = BINA[b];
      const kutu = new THREE.BoxGeometry(w, h, 7).translate(w / 2, h / 2, -3.6);
      S(`b_${b}`, [...this.parcalar(new RegExp(`^b_${b}__`)), { geo: kutu, mat: golge, golge: true }], 14);
      // Uzak görünüş (pisir.py uzakbina): göz 256×341 px, 17 px/m; arkasında düz renkli gövde
      const [x, y] = [(i % 4) * 256, Math.floor(i / 4) * 341];
      const on = yuz(w, h - 4.3, w / 2, (h + 4.3) / 2, 0.05, [(x + 0.5) / 1024, (y + 0.5) / 1024, (x + w * 17 - 0.5) / 1024, (y + (h - 4.3) * 17 - 1) / 1024]);
      const govde = kutu.clone();
      const c = new THREE.Color(duvar);
      govde.setAttribute('color', new THREE.BufferAttribute(new Float32Array(govde.getAttribute('position').count * 3).map((_, q) => [c.r, c.g, c.b][q % 3]), 3));
      if (!HAFIF) S(`ub_${b}`, [{ geo: on, mat: this.uzakBina }, { geo: govde.translate(0, -0.3, 0), mat: this.duzMat }], 34);
    });
    for (const [e, n] of [['direk', 22], ['saksi', 16], ['bank', 12], ['ekran', 3]] as const) S(`e_${e}`, this.parcalar(new RegExp(`^e_${e}__`), true), n);
    S('e_su', [...this.parcalar(/^e_su__/, true), { geo: this.suG, mat: E.suMat() }], 8);
    // Gülistan'ın havuzu ayrıca kaynar; iki yanındaki su yollarının üstünden koşulur
    S('e_kaynak', [{ geo: E.kaynakGeo([[0, -1.3, 0.42], [0, 0, 0.56], [0, 1.3, 0.42]], 0.47), mat: E.kaynakMat() }], 8);
    S('e_yalak', [{ geo: E.yalakGeo(), mat: E.renkli }, { geo: E.suGeo(E.YALAK.en - 0.3, E.YALAK.boy, 0.036), mat: E.suMat() }, { geo: E.kaynakGeo([-1.8, -0.6, 0.6, 1.8].map((z) => [0, z, 0.17]), 0.036), mat: E.kaynakMat() }], 14);
    for (const i of [0, 1, 2, 3]) S(`p_${i}`, [{ geo: this.panoG, mat: E.renkli, golge: true }, { geo: this.panoYuz(i), mat: this.pano }], 10);
    S('agac', this.parcalar(/^Agac_1/, true), 60);
    // Avuçların arasından fışkıran su telleri
    const tel = Array.from({ length: 22 }, (_, i) => {
      const a = i * 2.4;
      const r = 0.35 + (i % 5) * 0.2;
      const h = 4.9 - (i % 5) * 0.17;
      const P = (q: number, y: number) => new THREE.Vector3(Math.cos(a) * q, y, Math.sin(a) * q * 0.8);
      return new THREE.TubeGeometry(new THREE.CatmullRomCurve3([P(0.05, 2.5), P(r * 0.35, h - 0.7), P(r * 0.75, h), P(r * 1.15, h - 0.22), P(r * 1.35, h - 0.6)]), 9, 0.011, 3);
    });
    S('heykel', [...this.parcalar(/^(heykel|kaide)/, true), { geo: mergeGeometries(tel)!, mat: new THREE.MeshLambertMaterial({ color: 0xe9eff2 }) }], 1);
    // Işıkta parlayan reklam yüzleri
    for (const i of [0, 1, 2, 3]) {
      S(`r_dar${i}`, [{ geo: yuz(5.4, 2.8, 0, 0, 0, reklamUV(i)), mat: this.reklam }], 16);
      S(`r_genis${i}`, [{ geo: yuz(8.4, 3.25, 0, 0, 0, [reklamUV(i)[0], reklamUV(i)[1] + 0.04, reklamUV(i)[2], reklamUV(i)[3] - 0.04]), mat: this.reklam }], 8);
      S(`r_bez${i}`, [{ geo: yuz(5.2, 1.7, 0, 0, 0, [reklamUV(i)[0], reklamUV(i)[1] + 0.07, reklamUV(i)[2], reklamUV(i)[3] - 0.07]), mat: this.reklam }], 6);
    }
  }

  /** Akşam yanan leke ya da parıltı malzemesi */
  private isikM(renk: number, guc: number, tur?: 'yuvarlak' | 'uzun' | 'duvar'): THREE.MeshBasicMaterial {
    const m = B.isikMat(renk, guc, tur);
    this.isiklar.push({ m, c: m.color.clone() });
    return m;
  }
  private beyazIsik = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.65, 1.8) });
  private parla!: Record<'kure' | 'far' | 'stop' | 'yesil' | 'kirmizi' | 'stopYer' | 'farYer' | 'ikaz', THREE.MeshBasicMaterial>;

  /** Uzaktaki binaların resmi: sahneye yan yana konur, verilen ışıkta (0 gündüz, 1 akşam) bir kez önden çizilir */
  private uzakCek(en: number, boy: number, K: number, ak: number): { sc: THREE.Scene; hedef: THREE.WebGLRenderTarget; cek: () => Generator<boolean | void> } {
    const hedef = new THREE.WebGLRenderTarget(en * K, Math.round(boy * K), { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, samples: 4 });
    hedef.texture.anisotropy = this.aniso;
    const sc = new THREE.Scene();
    const gok = this.gok.clone();
    const gun = this.sun.clone();
    this.aksamIsigi(ak, gok, gun);
    gun.castShadow = false;
    gun.position.set(6, 42, 17);
    sc.add(gok, gun);
    const programlar = this.renderer.info.programs as unknown as { isReady(): boolean }[];
    const cek = function* (this: View): Generator<boolean | void> {
      const kam = new THREE.OrthographicCamera(0, en, boy, 0, 0.1, 60);
      kam.position.z = 30;
      const r = this.renderer;
      // Kaplamalar tek tek, programlar beklemeden hazırlanır; resim ancak hepsi hazır olunca çekilir
      sc.traverse((q) => (q as THREE.Mesh).isMesh && this.kaplama((q as THREE.Mesh).material as THREE.Material));
      yield;
      r.setRenderTarget(hedef);
      r.compile(sc, kam);
      r.setRenderTarget(null);
      yield;
      while (!programlar.every((q) => q.isReady())) yield true;
      this.isinma.push(this.sorgula);
      yield;
      const [renk, al] = [r.getClearColor(new THREE.Color()), r.getClearAlpha()];
      r.setClearColor(0, 0);
      r.setRenderTarget(hedef);
      r.clear();
      r.render(sc, kam);
      r.setRenderTarget(null);
      r.setClearColor(renk, al);
    }.bind(this);
    return { sc, hedef, cek };
  }

  /** Atatürk Bulvarı: apartmanlar, cami, refüj ve bitkiler */
  private *ataSuru(): Generator<boolean | void> {
    const S = this.suruEkle;
    const golge = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
    const [N, HM] = [A.APTLAR.length, 33];
    const { sc, hedef, cek } = this.uzakCek(N * 20, HM, 16, 0);
    this.uzakApt = new THREE.MeshBasicMaterial({ map: hedef.texture, alphaTest: 0.5 });
    for (const [i, b] of A.APTLAR.entries()) {
      const [w, h] = A.APT[b];
      const p = this.parcalar(new RegExp(`^a_${b}__`));
      S(`a_${b}`, [...p, { geo: new THREE.BoxGeometry(w, h - 2, 7).translate(w / 2, h / 2 - 1, -3.6), mat: golge, golge: true }], 10);
      if (!HAFIF) S(`au_${b}`, [{ geo: yuz(w, h - 4.3, w / 2, (h + 4.3) / 2, 0.05, [(i * 20) / (N * 20), 4.3 / HM, (i * 20 + w) / (N * 20), h / HM]), mat: this.uzakApt }], 24);
      for (const q of p) {
        const m = new THREE.Mesh(q.geo, q.mat);
        m.position.x = i * 20;
        sc.add(m);
      }
      yield;
    }
    if (!HAFIF) yield* cek();
    yield;
    for (const t of TURLER)
      for (const k of [0, 1]) {
        const uv = tabelaUV(t, k, true);
        const cik = [yuz(0.8, 0.8, 0, 0, 0.05, uv), yuz(0.8, 0.8, 0, 0, 0.05, uv).rotateY(Math.PI)].map((g) => g.rotateY(Math.PI / 2).translate(k ? 0.4 : 4.6, 3.75, 0.85));
        S(`at_${t}${k}`, [{ geo: mergeGeometries([yuz(4.86, 0.98, 2.5, 3.79, 0.295, tabelaUV(t, k, false)), ...cik])!, mat: this.aTabela }], 24);
      }
    yield;
    const b = A.bitkiler();
    yield;
    S('a_cam', b.cam, 110);
    S('a_palmiye', b.palmiye, 16);
    b.tarh.forEach((p, i) => S(`a_tarh${i}`, p, 8));
    S('a_refuj', this.parcalar(/^a_refuj__/), 14);
    S('a_cami', this.parcalar(/^a_cami__/, true), 1);
    S('a_cop', this.parcalar(/^a_cop__/, true), 8);
    S('e_baba', [{ geo: A.babaGeo(), mat: this.duzMat, golge: true }], 48);
    for (const i of [0, 1, 2]) S(`a_park${i}`, this.parcalar(new RegExp(`^v_oto${i}__`), true), 4);
    for (const i of [0, 1]) S(`a_resim${i}`, [{ geo: yuz(8, 8, 4, 4.1, 0, [i / 2, 0, i / 2 + 0.5, 1]), mat: this.duvarR }], 1);
    S('a_simitaraba', this.parcalar(/^a_simitaraba__/, true), 3);
    yield;
    const f = Y.flama();
    S('y_flama', [{ geo: f.ip, mat: this.duzMat }, { geo: f.bez, mat: new THREE.MeshLambertMaterial({ map: Y.flamaDokusu(), side: THREE.DoubleSide }) }], 8);
    S('y_ayrac', [{ geo: Y.ayrac(), mat: this.duzMat }], 14);
    S('y_cit', [{ geo: Y.ayracCit(), mat: this.duzMat }], 14);
    for (const i of [0, 1]) S(`y_yazi${i}`, [{ geo: Y.yerYazi(i), mat: this.tasitDuz }], 4);
  }

  /** Atatürk Bulvarı: altı dükkân balkonlu apartmanlar, siyah babalar, çamlı ve çiçekli refüj; sonunda trafik ışıkları */
  private ataKur(i: number, sira: number): Parca {
    const R = mulberry32((i % 30) * 613 + 5);
    const s0 = i * PARCA;
    const yerler: Yer[] = [];
    const koy = (suru: string, x: number, y: number, q: number, ry: number, r = 3, olc = 1, menzil?: [number, number]) => {
      const m = new THREE.Matrix4().makeRotationY(ry).scale(new THREE.Vector3(olc, olc, olc)).setPosition(x, y, -(s0 + q));
      const [min, max] = menzil ?? MENZIL.find(([re]) => re.test(suru))?.slice(1) as [number, number] ?? [-99, UZAK];
      yerler.push({ suru, m, s: s0 + q, r, min, max });
    };
    const kose = A.KOSELER.find((k) => k.sira === sira);
    const cami = A.CAMI.sira === sira;
    const { sag, sol, ref } = B.YOL;
    // Her satır 100 m eder (köşe boşluğu 20 m, cami bahçesi 40 m)
    const L = [
      ['krem', 'pembe', 'eski', 'gri', 'ofis', 'krem'], ['gri', 'eski', 'pembe', '', 'krem', 'ofis'], ['ofis', 'gri', 'krem', 'eski', 'pembe', 'krem'],
      ['pembe', 'krem', 'gri', 'ofis', 'eski', 'krem'], ['krem', 'eski', '', 'pembe', 'gri', 'ofis'], ['gri', 'krem', 'pembe', 'krem', 'gri', 'pembe'],
    ];
    const bosluk = (y: number, q: number) => (y > 0 ? !!kose && q >= kose.q && q < kose.q + 20 : cami && q >= A.CAMI.q && q < A.CAMI.q + A.CAMI.boy);
    let once: Tur | '' = '';
    const dukkan = (x: number, q: number, y: number, uzaktan: boolean) => {
      let t = TURLER[Math.floor(R() * TURLER.length)];
      while (t === once) t = TURLER[Math.floor(R() * TURLER.length)];
      once = t;
      const k = y < 0 ? q : q + DUKKAN_W;
      const ry = (-y * Math.PI) / 2;
      if (!uzaktan) koy(`d_${t}`, x, 0, k, ry);
      koy(`u_${t}`, x, 0, k, ry, 3, 1, uzaktan ? [-99, UZAK] : undefined);
      koy(`at_${t}${R() < 0.5 ? 0 : 1}`, x, 0, k, ry);
    };
    for (const y of [-1, 1]) {
      const x = y > 0 ? sag : sol;
      for (let q = 0; q < PARCA; q += DUKKAN_W) if (!bosluk(y, q)) dukkan(x, q, y, y < 0);
      let q = 0;
      for (const b of y > 0 ? L[sira] : cami ? ['krem', 'eski', 'eski', '', 'ofis'] : [L[3], L[5], L[0], L[0], L[2], L[3]][sira]) {
        const w = b ? A.APT[b][0] : y > 0 ? 20 : A.CAMI.boy;
        const k = y < 0 ? q : q + w;
        if (b) for (const on of ['a_', 'au_']) koy(on + b, x, 0, k, (-y * Math.PI) / 2, w);
        q += w;
      }
    }
    const group = new THREE.Group();
    const owned: THREE.BufferGeometry[] = [];
    const ekle = (g: THREE.BufferGeometry, m: THREE.Material) => {
      const f = new THREE.Mesh(g, m);
      group.add(f);
      owned.push(g);
      return f;
    };
    const w = sag - sol;
    const yer = new THREE.PlaneGeometry(w, PARCA).rotateX(-Math.PI / 2).translate((sag + sol) / 2, 0, -(s0 + PARCA / 2));
    const uv = yer.getAttribute('uv');
    for (let n = 0; n < uv.count; n++) uv.setY(n, uv.getY(n) * (PARCA / 20));
    ekle(yer, this.asfaltGun).receiveShadow = true;
    /** Taş döşeli ek alan: kaldırım dokusunun sade kısmı */
    const tas = (x0: number, x1: number, q0: number, boy: number) => {
      const n = Math.ceil((x1 - x0) / 2.5);
      const X = (x: number) => (x - sol) / w;
      for (let k = 0; k < n; k++) {
        const g = new THREE.PlaneGeometry((x1 - x0) / n, boy).rotateX(-Math.PI / 2).translate(x0 + ((k + 0.5) * (x1 - x0)) / n, 0, -(s0 + q0 + boy / 2));
        const a = g.getAttribute('uv');
        for (let v = 0; v < a.count; v++) a.setXY(v, a.getX(v) ? X(9.38) : X(6.88), (a.getY(v) * boy) / 20);
        ekle(g, this.asfaltGun).receiveShadow = true;
      }
    };
    if (kose) {
      // Köşe boşluğu: birkaç araba, iki çam, bank; karşıda resimli duvar, arkada başka bir apartman
      tas(sag, sag + 13, kose.q, 20);
      koy(`a_resim${kose.resim}`, sag, 0, kose.q + 19.93, 0);
      for (const q of [0, 5, 10, 15]) dukkan(sag + 13, kose.q + q, 1, true);
      koy('au_krem', sag + 13, 0, kose.q + 20, -Math.PI / 2, 9, 1, [-99, UZAK]);
      koy(`a_park${kose.resim}`, sag + 3.2, 0, kose.q + 3.2, 0.12);
      koy(`a_park${kose.resim + 1}`, sag + 6, 0, kose.q + 3.6, 0.05);
      koy(`a_park${(kose.resim + 2) % 3}`, sag + 9.4, 0, kose.q + 11, 0);
      koy('e_bank', sag + 1, 0, kose.q + 13, -Math.PI / 2, 2);
    }
    if (cami) {
      const [q0, boy] = [A.CAMI.q, A.CAMI.boy];
      tas(sol - 10, sol, q0, boy);
      ekle(new THREE.PlaneGeometry(40, boy).rotateX(-Math.PI / 2).translate(sol - 31, -0.02, -(s0 + q0 + boy / 2)), this.cimen).receiveShadow = true;
      koy('a_cami', sol - 1.5, 0, q0 + 27, Math.PI / 2, 14);
      for (const [x, q, o] of [[-15, 3, 0.9], [-19, 8, 1.05], [-26, 5, 1], [-24, 13, 1.1], [-33, 9, 1]]) koy('a_cam', sol + x, 0, q0 + q, R() * 6, 4, o);
      for (const [x, q] of [[-3, 5], [-7, 11], [-3, 14]]) koy('a_palmiye', sol + x, 0, q0 + q, R() * 6, 4);
      koy('e_bank', sol - 5, 0, q0 + 8, Math.PI / 2, 2);
      for (const q of [0, 20]) koy(q ? 'au_krem' : 'au_ofis', sol - 38, 0, q0 + q, Math.PI / 2, 20, 1, [-99, UZAK]);
      // Bahçeye bakan yan duvarın alt katı
      const d = new THREE.PlaneGeometry(8, 4.32).translate(sol - 4, 2.16, -(s0 + q0 + boy) + 0.02);
      const c = new THREE.Color(0x6d7072);
      d.setAttribute('color', new THREE.BufferAttribute(new Float32Array([c.r, c.g, c.b, c.r, c.g, c.b, c.r, c.g, c.b, c.r, c.g, c.b]), 3));
      ekle(d, this.duzMat);
    }
    // Refüj: çam, palmiye, çınar; çiçek tarhları. Geçitlerde kesilir
    const gecit = A.GECIT.filter((g) => Math.floor(g / PARCA) === sira).map((g) => g - sira * PARCA);
    const acik = (q: number, d: number) => !gecit.some((g) => Math.abs(g - q) < d);
    for (let k = 5, n = 0; k < PARCA; k += 10, n++)
      if (acik(k, 6.5)) {
        koy('a_refuj', ref, 0, k, 0, 5);
        koy(`a_tarh${(n + sira) % 4}`, ref + 0.78, 0.24, k, 0, 5);
      }
    for (let k = 12, n = sira; k < PARCA; k += 25, n++) {
      koy('e_direk', ref, 0.1, k, 0, 5, 1.22);
      // Caminin önünde refüj alçak kalır, uzaktan görünsün
      const cam = cami && k < 80 ? 'a_palmiye' : 'a_cam';
      if (acik(k - 7.5, 6)) koy(cam, ref - 0.35, 0.2, k - 7.5, R() * 6, 4, 0.82 + R() * 0.16);
      if (acik(k + 7, 6)) koy(cami ? cam : n % 3 === 1 ? 'agac' : n % 3 ? 'a_palmiye' : 'a_cam', ref - 0.35, 0.2, k + 7, R() * 6, 4, n % 3 === 1 ? 0.78 : 0.88);
      // Resimli duvarın önü açık kalsın
      if (!kose || k + 5 < kose.q - 34 || k + 5 > kose.q + 20) koy('agac', 6.8, 0, k + 5, R() * 6, 5, 0.56 + R() * 0.08);
      if (n % 2) koy('e_bank', 6.3, 0, k + 9, 0, 2);
      else koy('a_cop', 5, 0, k + 1, 0, 1);
      if (!bosluk(-1, k + 2)) koy('agac', -16, 0, k + 2, R() * 6, 5, cami ? 0.6 : 0.8);
    }
    this.yolSus(koy, sira, (k) => acik(k, 5));
    for (const k of [20, 60, 97]) koy('y_flama', 0, 0, k, 0, 1);
    if (sira % 2 && !kose) koy('a_simitaraba', 7.9, 0, 44, -Math.PI / 2, 2);
    for (let k = 0.9; k < PARCA; k += 1.82) if (acik(k, 2.4)) koy('e_baba', 4.36, 0, k, 0, 1);
    for (const k of [28, 78]) if (!kose || k > kose.q + 20 || k < kose.q - 20) koy(`p_${(sira * 2 + (k > 50 ? 1 : 0)) % 4}`, 6.8, 0, k, 0, 2);
    for (const g of gecit) {
      koy(`v_isik_${sira === 5 ? 'kirmizi' : 'yesil'}`, 4.75, 0, g + 3.2, 0, 4);
      ekle(new THREE.PlaneGeometry(7.9, 3.6).rotateX(-Math.PI / 2).translate(-0.1, 0.012, -(s0 + g)), this.gecit);
      ekle(new THREE.PlaneGeometry(7.5, 3.6).rotateX(-Math.PI / 2).translate(-11.05, 0.012, -(s0 + g)), this.gecit);
    }
    if (sira % 2 === 0) koy(`v_durak${(sira >> 1) % 4}`, 6.6, 0, 62, -Math.PI / 2, 3);
    if (sira === 3) {
      koy('e_ekran', 7.2, 0, 60, 0, 4, 0.62);
      koy('r_dar0', 7.2, 5.75 * 0.62, 60 - 0.21, 0, 4, 0.585);
    }
    this.scene.add(group);
    return { group, yerler, owned };
  }

  /** İki bulvarın ortak yol süsleri: yan yolun ayraçları ve asfalt yazıları */
  private yolSus(koy: (suru: string, x: number, y: number, q: number, ry: number, r?: number) => void, sira: number, acik: (q: number) => boolean): void {
    for (let k = 5; k < PARCA; k += 10)
      if (acik(k)) {
        koy('y_ayrac', 0, 0, k, 0, 5);
        koy('y_cit', 0, 0, k, 0, 5);
      }
    for (const [k, i] of [[24, 0], [82, 1]]) if (acik(k)) koy(`y_yazi${(i + sira) % 2}`, 2.5, 0, k, 0, 2);
  }

  private *bulvarSuru(): Generator<boolean | void> {
    const S = this.suruEkle;
    const golge = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
    const lamba = this.isikM(0xfff0d8, 0.3);
    this.parla = {
      far: this.isikM(0xfff1d6, 1.5), stop: this.isikM(0xff2a18, 0.95), yesil: this.isikM(0x20ff80, 0.55), kirmizi: this.isikM(0xff2a20, 0.6),
      stopYer: this.isikM(0xff2a18, 0.34, 'uzun'), farYer: this.isikM(0xfff0d0, 0.42, 'uzun'), ikaz: this.isikM(0xffa020, 0.9), kure: this.isikM(0xe4ecff, 0.7),
    };
    const vitrin = this.isikM(0xffd9a0, 0.42, 'duvar');
    yield;
    // Uzaktaki binalar: akşam ışığında bir kez resme çizilir, yakına gelince gerçek model geçer
    const N = B.BLOKLAR.length;
    const [K, HM] = [20, 34.5];
    const { sc, hedef, cek } = this.uzakCek(N * 20, HM, K, 1);
    for (const [i, b] of B.BLOKLAR.entries()) {
      const [w, h] = B.BLOK[b];
      const p = this.parcalar(new RegExp(`^v_${b}__`));
      const kutu = new THREE.BoxGeometry(w, h, 7).translate(w / 2, h / 2, -3.6);
      S(`v_${b}`, [...p, { geo: kutu, mat: golge, golge: true }, { geo: B.leke(w, 5.4, 0.035).translate(w / 2, 0, 2.7), mat: vitrin }], 14);
      const [u0, u1] = [(i * 20) / (N * 20), (i * 20 + w) / (N * 20)];
      this.uzakBlok ??= new THREE.MeshBasicMaterial({ map: hedef.texture, alphaTest: 0.5 });
      if (!HAFIF) S(`vu_${b}`, [{ geo: yuz(w, h, w / 2, h / 2, 0.05, [u0, 0, u1, h / HM]), mat: this.uzakBlok }], 26);
      for (const q of p) {
        if (q.mat.transparent) continue;
        const m = new THREE.Mesh(q.geo, q.mat);
        m.position.x = i * 20;
        sc.add(m);
      }
      for (const k of [0, 1]) {
        const g = yuz(Math.min(w - 1, 13), 1.06, w / 2, 4.97, 0.14, B.bulvarUV(b, k));
        S(`vt_${b}${k}`, [{ geo: g, mat: this.vTabela }], 16);
        if (!k) {
          const m = new THREE.Mesh(g, this.vTabela);
          m.position.x = i * 20;
          sc.add(m);
        }
      }
      yield;
    }
    if (!HAFIF) yield* cek();
    yield;
    for (const i of [0, 1, 2, 3]) S(`vr_${i}`, [{ geo: yuz(6.2, 3.1, 10, 8.55, 0.32, reklamUV(i)), mat: this.reklam }], 6);

    for (const [ad, n, gol] of [['refuj', 30, false], ['cit', 40, false], ['fidan', 30, true], ['lamba', 24, true]] as const) S(`v_${ad}`, this.parcalar(new RegExp(`^v_${ad}__`), gol), n);
    S('v_kalp', [...this.parcalar(/^v_kalp__/, true), { geo: new THREE.PlaneGeometry(11, 9).translate(0, 3.6, -1.1), mat: this.isikM(0xff4a38, 0.42) }, { geo: B.leke(12, 9, 0.05).translate(0, 0, 2), mat: this.isikM(0xff6a50, 0.4) }], 2);
    yield;
    // Durak: yandaki afiş ışıklıdır (modelde x ekseni yol boyunca)
    const afis = (i: number) => mergeGeometries([Math.PI / 2, -Math.PI / 2].map((a) => yuz(1.25, 1.95, 0, 0, 0.09, panoUV(i)).rotateY(a).translate(2.08, 1.28, -0.22)))!;
    for (const i of [0, 1, 2, 3]) S(`v_durak${i}`, [...this.parcalar(/^v_durak__/, true), { geo: afis(i), mat: this.pano }], 4);
    yield;
    // Sokak lambası: iki kolun ucunda parıltı, iki yolda ışık havuzu
    S('i_lamba', [{ geo: mergeGeometries([-1, 1].map((y) => new THREE.PlaneGeometry(4.4, 2.4).rotateZ(y * 0.42).translate(y * 1.55, 8.1, 0.12)))!, mat: this.isikM(0xe8f0ff, 0.55) }, { geo: mergeGeometries([B.leke(13, 21, 0.028).translate(5.2, 0, 0), B.leke(12, 21, 0.028).translate(-5.6, 0, 0)])!, mat: lamba }], 24);
    // Trafik ışığı: kol baştan başa yanar, asfalta rengi vurur
    for (const [ad, c, g] of [['yesil', [0.1, 1.7, 0.55], 0], ['kirmizi', [2, 0.16, 0.1], 1]] as const) {
      const kol = this.parcalar(/^v_kol__/).map((p) => ({ geo: p.geo, mat: new THREE.MeshBasicMaterial({ color: new THREE.Color(...c) }) }));
      const goz = mergeGeometries([[-2.9, 5.15], [-5.3, 5.15], [0.02, 2.5]].map(([x, z]) => new THREE.CircleGeometry(0.115, 14).translate(x, z + (g ? 0.32 : -0.32), 0.24)))!;
      const isi = mergeGeometries([[-2.9, 5.15], [-5.3, 5.15], [0.02, 2.5]].map(([x, z]) => new THREE.PlaneGeometry(1.5, 1.5).translate(x, z + (g ? 0.32 : -0.32), 0.27)))!;
      S(`v_isik_${ad}`, [...this.parcalar(/^v_isik__/, true), ...kol, { geo: goz, mat: kol[0].mat }, { geo: isi, mat: this.parla[ad] }, { geo: new THREE.PlaneGeometry(7.6, 1.9).translate(-3, 5.95, 0.16), mat: this.parla[ad] }, { geo: B.leke(7.5, 15, 0.04).translate(-3, 0, 3), mat: this.isikM(g ? 0xff3020 : 0x20ff80, 0.22) }], 5);
    }
    yield;
    yield* this.avmSuru(S, golge);
    yield;
    for (const [ad, n] of [['kulliye', 1], ['minare', 4], ['kultur', 1]] as const) S(`v_${ad}`, this.parcalar(new RegExp(`^v_${ad}__`)), n);
    this.yamac = Q.yamacMat(this.aniso);
    S('v_midyeci', [...this.parcalar(/^v_midyeci__/, true), { geo: yuz(1.5, 0.3, 0, 1.79, 1.93, B.MIDYE_UV), mat: this.vTabela }, { geo: new THREE.PlaneGeometry(3.4, 2.2).translate(0, 1.75, 1.95), mat: this.parla.ikaz }], 3);
    // Karşıdan gelen trafik: farlar koşana bakar
    yield;
    for (const o of ['oto0', 'oto1', 'oto2', 'taksi', 'dolmus', 'dolmusy', 'otobus']) {
      const [y, b, x] = o === 'otobus' ? [0.8, 8.8, 0.83] : o.startsWith('dolmus') ? [0.93, 3.42, 0.7] : [0.69, 2.2, 0.68];
      const far = mergeGeometries([-1, 1].map((k) => new THREE.PlaneGeometry(1.7, 1.7).translate(k * x, y, b)))!;
      const ek = o === 'otobus' ? this.aracEk('otobus') : o.startsWith('dolmus') ? this.aracEk('dolmus', o === 'dolmusy' ? 1 : 0) : [];
      S(`k_${o}`, [...[...this.parcalar(new RegExp(`^v_${o.replace('dolmusy', 'dolmus')}__`)), ...ek].map((p) => ({ ...p, geo: p.geo.clone().rotateY(Math.PI) })), { geo: far, mat: this.parla.far }, { geo: B.leke(2.6, 10, 0.036).translate(0, 0, b + 4.4), mat: this.parla.farYer }], 9);
      yield;
    }
  }

  /** AVM'ler, önlerindeki meydanın simgeleri ve yan duvar resimleri */
  private *avmSuru(S: (ad: string, p: ConstructorParameters<typeof Suru>[1], max: number) => void, golge: THREE.Material): Generator<void> {
    const yazi = new THREE.MeshBasicMaterial({ map: B.avmTabela(this.aniso), transparent: true, depthWrite: false });
    yazi.color.setScalar(1.3);
    const resim = new THREE.MeshBasicMaterial({ map: B.duvarResmi(this.aniso), color: 0xb8b0a8 });
    const U = B.AVM_UV;
    yield;
    const isik = { avmpark: this.isikM(0x8a7cff, 0.5, 'duvar'), avmkuyu: this.isikM(0xe8ffd8, 0.42, 'duvar') };
    const yazilar = {
      avmpark: [yuz(18.5, 2.31, 30, 17.45, -0.2, U.raman), yuz(11.6, 1.45, 9.5, 12.68, 0.34, U.raman), yuz(11.8, 4.98, 9.5, 9.15, 0.34, U.pano)],
      avmkuyu: [yuz(20, 1.96, 11.5, 7.2, 0.56, U.kuyu), ...[0, 1].map((k) => { const o = (U.kose[2] - U.kose[0]) / 2; return yuz(5.9, 4.5, 46.7, 15.6 - k * 4.5, 0.66, [U.kose[0] + k * o, U.kose[1], U.kose[0] + (k + 1) * o, U.kose[3]]); })],
    };
    for (const a of ['avmpark', 'avmkuyu'] as const) {
      S(`v_${a}`, [
        ...this.parcalar(new RegExp(`^v_${a}__`)),
        { geo: new THREE.BoxGeometry(50, 15, 8).translate(25, 7.5, -4.2), mat: golge, golge: true },
        { geo: mergeGeometries(yazilar[a])!, mat: yazi },
        { geo: B.leke(50, B.MEYDAN + 1, 0.036).translate(25, 0, (B.MEYDAN + 1) / 2), mat: isik[a] },
      ], 1);
    }
    for (const i of [0, 1]) {
      S(`v_resim${i}`, [{ geo: yuz(B.MEYDAN, B.MEYDAN * 3, 0, B.MEYDAN * 1.5, 0, [i / 2, 0, i / 2 + 0.5, 1]), mat: resim }], 1);
      S(`v_totem${i}`, [...this.parcalar(/^v_totem__/, true), { geo: yuz(2.12, 6.3, 0, 3.62, 0.2, U.kule[i]), mat: yazi }], 1);
    }
    S('v_pompa', [...this.parcalar(/^v_pompa__/, true), { geo: yuz(3.0, 0.4, 0.2, 0.23, 1.27, U.yazi.pompa), mat: yazi }, { geo: B.leke(11, 7, 0.045), mat: this.isikM(0xff7060, 0.42) }], 1);
    S('m_kiris', [...this.parcalar(/^v_pkiris__/, true), { geo: yuz(1.75, 0.3, -1.42, 0.175, 0.17, U.batman), mat: yazi }], 1);
    for (const k of ['krank', 'kol', 'cubuk']) S(`m_${k}`, this.parcalar(new RegExp(`^v_p${k}__`), k !== 'cubuk'), 1);
  }

  /** Petrol pompası: krank döner, kol kirişi iter, at başı inip kalkar. Ölçüler model.mjs'teki pompa ile aynıdır */
  private pompa(sim: Sim): void {
    const M = ['kiris', 'krank', 'kol', 'cubuk'].map((k) => this.suruler.get(`m_${k}`)!);
    for (const q of M) q.bas();
    for (const v of this.parcaV.values())
      for (const y of v.yerler) {
        if (y.suru !== 'v_pompa' || y.s - sim.s > y.max || y.s - sim.s < -15) continue;
        const a = this.t * 1.5;
        const [px, py] = [2.9 + Math.sin(a) * 0.45, 2 + Math.cos(a) * 0.45];
        const egim = Math.asin((Math.cos(a) * 0.45) / 2.6);
        const [ux, uy] = [0.3 + 2.6 * Math.cos(egim), 5 + 2.6 * Math.sin(egim)];
        const koy = (i: number, x: number, yy: number, r: number) => M[i].ekle(new THREE.Matrix4().makeRotationZ(r).setPosition(x, yy, 0).premultiply(y.m));
        koy(0, 0.3, 5, egim);
        koy(1, 2.9, 2, -a);
        koy(2, ux, uy, Math.atan2(px - ux, uy - py));
        koy(3, -2.78, 5 - 3.05 * Math.sin(egim), 0);
      }
    for (const q of M) q.bitir();
  }

  /** Tribün sesi: stadyuma yaklaştıkça artar, sahada tamdır */
  tribunde(s: number): number {
    const { sokak, q } = sokakta(s);
    const t = sokak.id === 'batiraman' ? q - 300 : sokak.id === 'stadyum' ? q : -999;
    const S = THREE.MathUtils.smoothstep;
    return 0.34 * S(t, -110, 60) + 0.66 * S(t, STAT.on, STAT.ic0 + 6) - 0.66 * S(t, STAT.ic1, STAT.son) - 0.34 * S(t, STAT.son, STAT.son + 60);
  }

  /** Fıskiyenin yolun neresinde olduğu (su sesi için) */
  fiskiyeS = 1e9;
  private ozalBas = SOKAKLAR.slice(0, SOKAKLAR.findIndex((k) => k.id === 'ozal')).reduce((t, k) => t + k.uzunluk, 0);

  /** Aracın yazıları ve levhaları, malzemesiyle */
  private aracEk(arac: 'dolmus' | 'otobus', tur = 0): { geo: THREE.BufferGeometry; mat: THREE.Material }[] {
    return Y.aracYazi(arac, tur).map(({ geo, mat }) => ({ geo, mat: mat === 'boya' ? this.duzMat : mat === 'isikli' ? this.tasitIsik : this.tasitDuz }));
  }

  /** Karşı yolda ve dörtyolda akan araçlar: yalnız bulvarlarda ve yalnız görüntüde vardır */
  private trafik(sim: Sim): void {
    const adlar = ['oto0', 'taksi', 'oto1', 'oto2'];
    /** Karşının yan yolundan gidenler */
    const yan = ['dolmus', 'otobus', 'dolmusy', 'dolmus', 'dolmusy', 'otobus'];
    const hepsi = [...adlar, 'dolmus', 'dolmusy', 'otobus'];
    for (const a of hepsi) this.suruler.get(`k_${a}`)!.bas();
    // İki bulvar art ardadır, trafik ikisinde de kesilmeden akar
    const [ata, ozal] = ['ata', 'ozal'].map((id) => Math.floor(sim.s / DONGU) * DONGU + SOKAKLAR.slice(0, SOKAKLAR.findIndex((k) => k.id === id)).reduce((t, k) => t + k.uzunluk, 0));
    const m = new THREE.Matrix4();
    if (ata - sim.s < UZAK && sim.s < ozal + 625) {
      const L = 250;
      for (let i = 0; i < 18; i++) {
        const serit = i % 3;
        const v = [7.5, 9.6, 6.6][serit];
        // Her araba yolda sabit hızla gelir; 250 m'lik kuyruk koşanın çevresinde döner
        const s = i * 13.9 + serit * 5 - this.t * v;
        const d = ((((s - sim.s) % L) + L) % L) - 18;
        const q = sim.s + d;
        if (q < ata + 4) continue;
        const ad = serit === 2 ? yan[(i - 2) / 3] : adlar[(i * 7) % 4];
        // Bulvarın ucunda arabalar çay boyundaki yoldan gelir; dörtyolda adanın öbür yanından dolanır
        const donus = q - (ozal + 603);
        if (donus > 0) m.makeRotationY(Math.PI / 2).setPosition(B.YOL.karsi[serit] - donus, 0, -(ozal + 603));
        else {
          const { x, a } = dolan(serit, q - ozal - DORTYOL.q);
          m.makeRotationY(-a).setPosition(x, 0, -q);
        }
        this.suruler.get(`k_${ad}`)!.ekle(m);
      }
    }
    // Çevre yolunda karşıdan gelenler: önce kıvrımdan çıkar, sonra düz yolda yaklaşır
    const cevre = Math.floor(sim.s / DONGU) * DONGU + CEVRE_YOLU;
    if (cevre - sim.s < UZAK && sim.s < cevre + CATAL + 60)
      for (let i = 0; i < 15; i++) {
        const v = [13, 15.5, 11.5][i % 3];
        const L = 330;
        const s = i * 22 + (i % 3) * 6 - this.t * v;
        const q = sim.s - cevre - 18 + ((((s - sim.s) % L) + L) % L);
        if (q < 22 || q > CATAL + 115) continue;
        const [x, d, a] = ST.yolda(q, ST.KARSI[i % 3]);
        m.makeRotationY(a).setPosition(x, 0, -(cevre + d));
        this.suruler.get(`k_${i % 5 === 4 ? yan[i % 6] : adlar[(i * 7) % 4]}`)!.ekle(m);
      }
    // Dörtyolda adanın çevresini dönenler
    const orta = ozal + DORTYOL.q;
    if (orta - sim.s < UZAK && sim.s < orta + 60)
      for (let i = 0; i < 5; i++) {
        const a = this.t * 0.46 + i * 1.257 + (i % 2) * 0.2;
        m.makeRotationY(a + Math.PI).setPosition(DORTYOL.x + Math.cos(a) * DORTYOL.tur, 0, -orta - Math.sin(a) * DORTYOL.tur);
        this.suruler.get(`k_${adlar[(i * 3 + 1) % 4]}`)!.ekle(m);
      }
    for (const a of hepsi) this.suruler.get(`k_${a}`)!.bitir();
  }

  /** Turgut Özal Bulvarı: sağda ışıklı vitrinler, solda ağaçlı refüj ve karşı yol; sonunda Atatürk Parkı */
  private bulvarKur(i: number, sira: number): Parca {
    const R = mulberry32((i % 30) * 449 + 3);
    const s0 = i * PARCA;
    const son = sira === SOKAKLAR.find((q) => q.id === 'ozal')!.uzunluk / PARCA - 1;
    const yerler: Yer[] = [];
    const koy = (suru: string, x: number, y: number, q: number, ry: number, r = 3, olc = 1, menzil?: [number, number]) => {
      const m = new THREE.Matrix4().makeRotationY(ry).scale(new THREE.Vector3(olc, olc, olc)).setPosition(x, y, -(s0 + q));
      const [, min, max] = menzil ? [0, ...menzil] : (MENZIL.find(([re]) => re.test(suru)) ?? [0, -99, UZAK]);
      yerler.push({ suru, m, s: s0 + q, r, min, max });
    };
    /** Binayı, tabelasını ve reklamını koyar; x: cephenin yeri, yan: -1 sol, 1 sağ, 0 yolun karşısında */
    const bina = (b: string, x: number, q: number, yan: number) => {
      const w = B.BLOK[b][0];
      const k = yan > 0 ? q + w : q;
      const t = R() < 0.5 ? 0 : 1;
      for (const on of ['v_', 'vu_']) koy(on + b, x, 0, k, (-yan * Math.PI) / 2, yan ? w : 3);
      koy(`vt_${b}${t}`, x, 0, k, (-yan * Math.PI) / 2, yan ? w : 3);
      if (b === 'turuncu') koy(`vr_${Math.floor(R() * 4)}`, x, 0, k, (-yan * Math.PI) / 2, w);
    };
    const A = [['kule', 'lacivert', 'kavis', 'tas', 'lacivert', 'kavis'], ['turuncu', 'tas', 'kule', 'turuncu', 'tas'], ['tas', 'kavis', 'lacivert', 'turuncu', 'kavis', 'lacivert']];
    /** Dörtyol bulvarın başındadır: orada bina, refüj ve ağaç yok */
    const meydan = sira ? 0 : DORTYOL.meydan;
    let q = meydan;
    // Külliyenin önü açıktır: solda bina, kaldırımda ve refüjde görüşü kapatan ağaç yok
    const kul = sira * PARCA - Q.KULLIYE.bas;
    const kulAcik = (k: number, pay = 0) => kul + k > Q.KULLIYE.acik[0] - pay && kul + k < Q.KULLIYE.acik[1];
    for (const b of meydan ? ['tas', 'kule'] : A[sira % 3]) {
      if (!kulAcik(q + 1)) bina(b, B.YOL.sol, q, -1);
      q += B.BLOK[b][0];
    }
    if (meydan) {
      // Meydanı çeviren binalar; ara sokaklar aralarından geçer
      const { sol } = DORTYOL;
      bina('turuncu', B.YOL.sag, 0, 1);
      bina('kavis', sol, 0, -1);
      bina('lacivert', sol, meydan - 18, -1);
      bina('kavis', B.YOL.sol - 15, meydan, 0);
      bina('lacivert', sol, meydan, 0);
      bina('kule', B.YOL.sag, 42, 0);
      bina('tas', B.YOL.sag + 20, 42, 0);
      for (const [b, x, k, ry] of [['tas', 75, 40, -1], ['kavis', sol - 60, 22, 1], ['kule', sol - 15, meydan - 18, 0], ['tas', sol - 35, meydan - 18, 0], ['turuncu', sol - 55, meydan - 18, 0]] as const) koy(`vu_${b}`, x, 0, k, (ry * Math.PI) / 2, 20, 1, [-99, UZAK]);
      for (const [x, k, o] of [[-41, 5, 0.8], [-33, 4, 0.7], [-42.5, 53, 0.8], [-35, 56, 0.75], [-25, 56, 0.7]]) koy('agac', x, 0, k, k, 5, o);
    }
    q = meydan ? 42 : 0;
    const avm = B.AVMLER.find((a) => a.bas === sira * PARCA);
    if (avm) {
      koy(`v_${avm.model}`, B.YOL.sag + B.MEYDAN, 0, 50, -Math.PI / 2, 50);
      koy(`v_resim${avm.resim}`, B.YOL.sag + B.MEYDAN / 2, 0, 49.9, 0);
      koy(`v_totem${avm.resim}`, B.YOL.sag + 1.3, 0, 45, 0);
      if (avm.simge === 'havuz') for (const k of [22, 25.4, 28.8]) koy('e_su', B.YOL.sag + 3.4, 0, k, 0, 3);
      else koy('v_pompa', B.YOL.sag + 3.7, 0, 16, 0, 4) /* pompa AVM'nin giriş saçağına değmesin */;
      for (const k of [6, 33, 40]) koy('e_saksi', B.YOL.sag + 0.4, 0, k, 0, 1);
      for (const k of [36.5]) koy('e_bank', B.YOL.sag + 1, 0, k, -Math.PI / 2, 2);
      q = 50;
    }
    for (const b of meydan ? ['lacivert', 'tas', 'turuncu'] : son ? ['turuncu', 'kule'] : avm ? (sira === 1 ? ['turuncu', 'kavis', 'lacivert'] : ['kule', 'lacivert', 'kavis']) : A[(sira + 1) % 3]) {
      bina(b, B.YOL.sag, q, 1);
      q += B.BLOK[b][0];
    }
    // Refüj: ağaç, lamba, ağaç; geçitlerde açık ve mavi çitli
    const gecit = GECIT.filter((g) => Math.floor(g / PARCA) === sira).map((g) => g - sira * PARCA);
    this.yolSus(koy, sira, (k) => k > meydan && !gecit.some((g) => Math.abs(g - k) < 5));
    for (let k = 5; k < PARCA; k += 10) if (!(k > 8 && k < meydan - 8) && !gecit.some((g) => Math.abs(g - k) < 6)) koy('v_refuj', B.YOL.ref, 0, k, 0, 5);
    if (sira % 2 && !son) koy('v_midyeci', 8.2, 0, avm ? 92 : 70, 0, 2);
    for (let k = 12; k < PARCA; k += 25) {
      if (k < meydan) continue;
      koy('v_lamba', B.YOL.ref, 0.1, k, 0, 9);
      koy('i_lamba', B.YOL.ref, 0, k, 0, 9);
      for (const d of [-7.5, 6.5]) if (!gecit.some((g) => Math.abs(g - k - d) < 6)) {
        // Yaprakları koşanın önüne sarkmasın diye tepesi budanmış çınarlar; arada bir boşluk kalır
        if ((d < 0 || R() < 0.45) && !(kulAcik(k + d, 50) && kul + k < 55)) koy('agac', B.YOL.ref - 0.25, 0.2, k + d, R() * 6, 5, 0.72 + R() * 0.14);
      }
      if (!(son && k > 30)) {
        if (!(avm && k < 45)) koy('v_fidan', 4.75, 0, k + 4, R() * 6, 1);
        if (R() < 0.4 && !(avm && k < 62) && !(k > 70 && B.AVMLER.some((a) => a.bas === (sira + 1) * PARCA))) koy('agac', 6.9, 0, k - 8, R() * 6, 5, 0.6 + R() * 0.08);
      }
      if (!kulAcik(k + 2, 25)) koy('agac', -15.7, 0, k + 2, R() * 6, 5, 0.85);
    }
    for (const g of gecit) {
      koy(`v_isik_${sira % 4 ? 'yesil' : 'kirmizi'}`, 4.7, 0, g + 3.2, 0, 4);
      for (const d of [-13, -10.5, -8, 8, 10.5, 13]) koy('v_cit', B.YOL.ref + 1.75, 0, g + d, 0, 2);
    }
    if (sira % 2 === 1 && !son) koy(`v_durak${(sira >> 1) % 4}`, 6.4, 0, avm ? 84 : 48, -Math.PI / 2, 3);
    if (sira === 2) {
      koy('e_ekran', 7.4, 0, 20, 0, 4, 0.62);
      koy('r_dar1', 7.4, 5.75 * 0.62, 20 - 0.21, 0, 4, 0.585);
    }
    const group = new THREE.Group();
    const owned: THREE.BufferGeometry[] = [];
    const ekle = (g: THREE.BufferGeometry, m: THREE.Material) => {
      const f = new THREE.Mesh(g, m);
      group.add(f);
      owned.push(g);
      return f;
    };
    const w = B.YOL.sag - B.YOL.sol;
    const yer = new THREE.PlaneGeometry(w, PARCA).rotateX(-Math.PI / 2).translate((B.YOL.sag + B.YOL.sol) / 2, 0, -(s0 + PARCA / 2));
    const uv = yer.getAttribute('uv');
    for (let n = 0; n < uv.count; n++) uv.setY(n, uv.getY(n) * (PARCA / 20));
    ekle(yer, this.asfalt).receiveShadow = true;
    for (const g of gecit) {
      ekle(new THREE.PlaneGeometry(7.9, 3.6).rotateX(-Math.PI / 2).translate(-0.1, 0.012, -(s0 + g)), this.gecit);
      ekle(new THREE.PlaneGeometry(7.5, 3.6).rotateX(-Math.PI / 2).translate(-11.05, 0.012, -(s0 + g)), this.gecit);
    }
    if (kul === 0) {
      const { cami, kultur, yukseklik: y, minare, cati } = Q.KULLIYE;
      koy('v_kulliye', cami.x, y, cami.q, Math.PI / 2, 32);
      for (const a of [-1, 1]) for (const b of [-1, 1]) koy('v_minare', cami.x + a * minare, y + cati, cami.q + b * minare, 0, 4);
      koy('v_kultur', kultur.x, y, kultur.q, Math.PI / 2, 20);
      for (const [x, k, o] of [[-34, 16, 0.8], [-34, 66, 0.75], [-70, 14, 1], [-79, 30, 1.15], [-82, 52, 1.1], [-76, 72, 1.2], [-68, 92, 1.1], [-84, 8, 1.2], [-82, -10, 1.1]]) koy('a_cam', x, Q.yer(x, k), k, k, 4, o);
      // Arkada kalan mahalle: yalnız resim
      const hep: [number, number] = [-99, UZAK];
      ['tas', 'kavis', 'turuncu', 'lacivert', 'tas', 'kule', 'kavis', 'tas'].reduce((k, b) => (koy(`vu_${b}`, -98, 0, k, Math.PI / 2, 20, 1, hep), k + B.BLOK[b][0]), -40);
      ['tas', 'kule', 'lacivert', 'turuncu'].reduce((x, b) => (koy(`vu_${b}`, x - B.BLOK[b][0], 0, 106, 0, 20, 1, hep), x - B.BLOK[b][0]), -27);
      ekle(new THREE.PlaneGeometry(82, 160).rotateX(-Math.PI / 2).translate(B.YOL.sol - 41, -0.03, -(s0 + 30)), this.cimen);
      const yam = (g: THREE.BufferGeometry, m: THREE.Material) => ekle(g.translate(0, 0, -s0), m);
      yam(Q.yamacGeo(), this.yamac).receiveShadow = true;
      yam(Q.duvarGeo(), this.duzMat);
      yam(Q.kureGeo(), this.beyazIsik);
      yam(Q.pariltiGeo(), this.parla.kure).renderOrder = 3;
    }
    if (avm) {
      // Meydanın karoları: kaldırım dokusunun sade kısmı üç şerit yan yana
      const X = (x: number) => (x - B.YOL.sol) / w;
      for (let n = 0; n < 3; n++) {
        const g = new THREE.PlaneGeometry(B.MEYDAN / 3, 50).rotateX(-Math.PI / 2).translate(B.YOL.sag + (n + 0.5) * (B.MEYDAN / 3), 0, -(s0 + 25));
        const a = g.getAttribute('uv');
        for (let i = 0; i < a.count; i++) a.setXY(i, a.getX(i) ? X(9.38) : X(6.88), a.getY(i) * 2.5);
        ekle(g, this.asfalt).receiveShadow = true;
      }
    }
    if (son) {
      // Atatürk Parkı: çimen, ağaçlar, ışıklı kalp; yolun ucu İstiklal Parkı'na açılır
      ekle(new THREE.PlaneGeometry(26, 60).rotateX(-Math.PI / 2).translate(B.YOL.sag + 13, 0.02, -(s0 + 70)), this.cimen).receiveShadow = true;
      for (let k = 0; k < 3; k++) bina(['tas', 'kule', 'turuncu'][k], 34, 40 + k * 20, 1);
      for (let k = 0; k < 13; k++) koy('agac', 11.5 + ((k * 7) % 13) * 1.5, 0, 46 + k * 4.1, k * 2, 5, 0.8 + (k % 4) * 0.12);
      koy('v_kalp', 9.9, 0, 73, 0, 4, 1.05);
    }
    this.scene.add(group);
    return { group, yerler, owned };
  }

  /** Işığın rengi ve gücü: gündüzden (0) akşama (1). Arada gün batımı sarısı */
  private aksamIsigi(a: number, gok: THREE.HemisphereLight, gun: THREE.DirectionalLight): void {
    const kar = (x: number, orta: number, y: number) => (a < 0.5 ? new THREE.Color(x).lerp(new THREE.Color(orta), a * 2) : new THREE.Color(orta).lerp(new THREE.Color(y), a * 2 - 1));
    gun.color.copy(kar(0xfff0d8, 0xffb070, 0xffe6c4));
    gok.color.copy(kar(0xdbe8f5, 0xb9a8b8, 0x8f97c0));
    gok.groundColor.copy(kar(0xb09a80, 0x9a7866, 0xa88a70));
    gun.intensity = THREE.MathUtils.lerp(3.1, 1.35, a);
    gok.intensity = THREE.MathUtils.lerp(2.1, 1.85, a);
  }

  private *geziSuru(): Generator<boolean | void> {
    const S = this.suruEkle;
    this.gz = D.malzemeler(this.aniso, this.duzMat, E.suMat().normalMap!, this.tasD);
    if (HAFIF) this.yansit(this.gz.su);
    yield;
    for (const [ad, n] of [['malabadi', 1], ['kopru55', 1], ['turbe', 1], ['rizk', 1], ['hamam', 1], ['zaviye', 1], ['yaya', 1], ['kapi', 1], ['kamelya', 60], ['cardak', 20], ['tesis', 1], ['oyun', 3], ['tekne', 4]] as const) {
      S(`g_${ad}`, this.parcalar(new RegExp(`^g_${ad}__`), true), n);
      yield;
    }
    yield;
    for (const [ad, p, n] of D.suruler(this.gz)) S(ad, p, n);
    yield;
    for (const [ad, p, n] of siteSuruler(this.gz)) S(ad, p, n);
    yield;
    for (const [ad, p, n] of ST.statSuruler(this.gz)) S(ad, p, n);
    yield;
    this.ufuk = D.ufuk();
    this.scene.add(...Object.values(this.ufuk));
  }

  /** Şehir dışı: arazi, su ve anıtlar (gezi.ts) */
  private geziKur(i: number, sira: number, id: D.Yer): Parca {
    const s0 = i * PARCA;
    const yerler: Yer[] = [];
    const group = new THREE.Group();
    const owned: THREE.BufferGeometry[] = [];
    group.position.z = -(s0 - sira * PARCA);
    D.parca(
      id,
      sira,
      (suru, x, y, q, ry, r = 3, olc = 1, menzil = [-99, UZAK]) => {
        const m = new THREE.Matrix4().makeRotationY(ry).scale(new THREE.Vector3(olc, olc, olc)).setPosition(x, y, -(s0 + q));
        yerler.push({ suru, m, s: s0 + q, r, min: menzil[0], max: menzil[1] });
      },
      (g, m) => {
        const f = new THREE.Mesh(g, m);
        group.add(f);
        owned.push(g);
        return f;
      },
      this.gz,
    );
    this.scene.add(group);
    return { group, yerler, owned };
  }

  /** Hasankeyf'te gölde gezen tur tekneleri */
  private tekneler(sim: Sim): void {
    const S = this.suruler.get('g_tekne')!;
    S.bas();
    const tur = Math.floor(sim.s / DONGU) * DONGU;
    const bas = tur + SOKAKLAR.slice(0, SOKAKLAR.findIndex((k) => k.id === 'hasankeyf')).reduce((t, k) => t + k.uzunluk, 0);
    if (sim.s > bas - D.UZAK_G)
      for (const [x, q, v, f] of [[-24, 130, 2.2, 0], [-70, 90, -1.8, 1], [-44, 250, 1.6, 2], [-30, 390, -1.4, 3]]) {
        const s = q + ((((this.t * v + f * 40) % 90) + 90) % 90) - 45;
        const y = D.SU + 0.12 + Math.sin(this.t * 1.1 + f) * 0.06;
        S.ekle(new THREE.Matrix4().makeRotationY(v > 0 ? -Math.PI / 2 : Math.PI / 2).multiply(new THREE.Matrix4().makeRotationX(Math.sin(this.t * 0.9 + f) * 0.02)).setPosition(x, y, -(bas + s)));
      }
    S.bitir();
  }

  private panoG = E.panoGeo();
  /** Panonun iki yüzündeki afiş */
  private panoYuz(i: number): THREE.BufferGeometry {
    const { w, h, y, z } = E.PANO;
    return mergeGeometries([0, Math.PI].map((a) => yuz(w, h, 0, 0, z - 0.03, panoUV(i)).rotateY(a).translate(0, y, 0)))!;
  }

  private kisi(ad: string): Kisi {
    const l = this.havuz.get(ad);
    if (l?.length) return l.pop()!;
    const k = new Kisi(this.modeller.get(`${ad}_kemik`)!, this.mat);
    k.root.userData.ad = ad;
    return k;
  }
  private birak(k: Kisi): void {
    k.root.removeFromParent();
    k.root.rotation.set(0, 0, 0);
    k.root.visible = true;
    k.golge(true);
    k.sifirla();
    const ad = k.root.userData.ad as string;
    this.havuz.set(ad, [...(this.havuz.get(ad) ?? []), k]);
  }

  private esya(ad: string, on = 'e_'): THREE.Mesh[] {
    return this.parcalar(new RegExp(`^${on}${ad}__`), true).map((p) => {
      const m = new THREE.Mesh(p.geo, p.mat);
      m.castShadow = !!p.golge;
      m.receiveShadow = true;
      return m;
    });
  }

  private kosanlar = new Map<string, Kisi>();
  private hareket!: Hareket;
  private kisileriKur(): void {
    for (const { id } of KOSANLAR) this.kosanlar.set(id, new Kisi(this.modeller.get(`${id}_kemik`)!, this.mat));
    this.kosanSec(this.kosanAd);
  }
  private kosanAd = KOSANLAR[0].id;
  /** Koşanı değiştirir; başlama ekranında yeni gelen şöyle bir döner */
  kosanSec(id: string): void {
    this.kosanAd = id;
    const k = this.kosanlar.get(id);
    if (!k) return;
    this.kosan?.root.removeFromParent();
    this.kosan = k;
    this.hareket = new Hareket(k);
    this.player.add(k.root);
    // Karşılama ekranında yalnız 1. katman çizilir: koşan, ışıklar ve manzara
    k.root.traverse((o) => o.layers.enable(1));
    this.donus = 1;
  }
  private donus = 0;
  /** Başlarken kamera vitrinden koşunun arkasına süzülür (1 → 0) */
  private gecis = 0;
  basla(): void {
    if (this.vitrin) this.gecis = 1;
    this.vitrin = false;
  }
  /** Karşılama ekranı: koşan kameraya doğru koşar, arkasında manzaralar geçer */
  vitrin = true;
  readonly perde = new Perde();
  private perdeCiz(): void {
    const { scene, camera, renderer, perde } = this;
    const zemin = scene.background;
    scene.background = null;
    perde.m.visible = true;
    camera.layers.set(1);
    renderer.render(scene, camera);
    camera.layers.set(0);
    perde.m.visible = false;
    scene.background = zemin;
  }
  /** Açılış resmi için koşanın kendisi, arkası saydam (doku.mjs): kara ve ak zemindeki farktan saydamlık bulunur */
  kesit(w: number, h: number): HTMLCanvasElement {
    const cv = [0x000000, 0xffffff].map((renk) => {
      const c = document.createElement('canvas');
      [c.width, c.height] = [w, h];
      const x = c.getContext('2d', { willReadFrequently: true })!;
      this.renderer.setClearColor(renk, 1);
      this.renderer.shadowMap.needsUpdate = true;
      this.perde.m.layers.set(2);
      this.perdeCiz();
      this.perde.m.layers.set(1);
      x.drawImage(this.renderer.domElement, 0, 0);
      return { c, x, d: x.getImageData(0, 0, w, h) };
    });
    const [k, a] = cv;
    for (let i = 0; i < k.d.data.length; i += 4) {
      const al = 255 - Math.max(0, a.d.data[i + 1] - k.d.data[i + 1]);
      for (let j = 0; j < 3; j++) k.d.data[i + j] = al ? Math.min(255, (k.d.data[i + j] * 255) / al) : 0;
      k.d.data[i + 3] = al;
    }
    k.x.putImageData(k.d, 0, 0);
    return k.c;
  }

  /** Seçme düğmelerindeki yüzler: her koşan bir kez küçük resme çizilir */
  yuzler(n = 160): string[] {
    const sc = new THREE.Scene();
    sc.add(new THREE.HemisphereLight(0xffffff, 0x9a948a, 2.4));
    const g = new THREE.DirectionalLight(0xfff2e0, 2.2);
    g.position.set(-1.5, 2.5, -3);
    sc.add(g);
    const kam = new THREE.PerspectiveCamera(20, 1, 0.1, 10);
    kam.position.set(-0.45, 1.72, -1.5);
    kam.lookAt(0, 1.66, 0);
    const hedef = new THREE.WebGLRenderTarget(n, n, { samples: 4, colorSpace: THREE.SRGBColorSpace });
    const px = new Uint8Array(n * n * 4);
    const cv = document.createElement('canvas');
    cv.width = cv.height = n;
    const c = cv.getContext('2d')!;
    const r = this.renderer;
    const [renk, al] = [r.getClearColor(new THREE.Color()), r.getClearAlpha()];
    const l = KOSANLAR.map(({ id }) => {
      const k = this.kosanlar.get(id)!;
      const ata = k.root.parent;
      k.root.rotation.set(0, 0, 0);
      // Kısa boylunun da yüzü ortaya gelsin
      k.root.position.set(0, 1.66 * (1 - k.olcu.kalca / 0.92), 0);
      k.sifirla();
      sc.add(k.root);
      r.setRenderTarget(hedef);
      r.setClearColor(0x000000, 0);
      r.clear();
      r.render(sc, kam);
      r.readRenderTargetPixels(hedef, 0, 0, n, n, px);
      k.root.removeFromParent();
      ata?.add(k.root);
      const im = c.createImageData(n, n);
      for (let y = 0; y < n; y++) im.data.set(px.subarray((n - 1 - y) * n * 4, (n - y) * n * 4), y * n * 4);
      c.putImageData(im, 0, 0);
      return cv.toDataURL('image/webp', 0.9);
    });
    r.setRenderTarget(null);
    r.setClearColor(renk, al);
    hedef.dispose();
    return l;
  }

  resize(w: number, h: number): void {
    this.renderer.setSize(w, h, false);
    this.portrait = h > w;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.camera.projectionMatrix.elements[3] = this.bukum;
  }

  reset(sim: Sim): void {
    for (const i of [...this.parcaV.keys()]) this.drop(i);
    for (const o of this.obs.values()) this.obSil(o);
    this.obs.clear();
    for (const o of this.gucler.values()) o.removeFromParent();
    this.gucler.clear();
    for (const q of this.gezenler) this.birak(q.k);
    this.gezenler = [];
    this.gezenS = sim.s - 8;
    this.ic = sokakta(sim.s).sokak.id === 'elma' ? 1 : 0;
    this.los = sokakta(sim.s).sokak.id === 'carsi' ? 1 : 0;
    this.yeni = true;
    this.kovalayanSil();
    this.camX = this.camY = this.lean = 0;
    this.kare = 0;
  }

  /** Bu karede önünden geçilen reklam gözleri */
  gecilen(once: number, s: number): string[] {
    const g = this.parcaV.get(Math.floor(s / PARCA))?.gozler;
    return g?.length ? g.filter((q) => q.s > once && q.s <= s).map((q) => q.goz) : [];
  }
  /** Panelden gelen reklamlar sokağa asılır. En göz önündeki gözler önce dolar; dönen: göz → reklam */
  async esnafAs(sec: (n: number) => Esnaf[]): Promise<Map<string, Esnaf>> {
    const l = new Map<string, Esnaf>();
    for (const [t, mat, sutun, satir, sira] of [['r', this.reklam, 2, 2, [0, 3, 1, 2]], ['p', this.pano, 4, 1, [1, 0, 3, 2]]] as const) {
      const e = sec(4);
      if (!e.length) continue;
      const g = await Promise.all(e.map(gorselAl));
      gozlereBas(mat.map!, sutun, satir, e.map((q, i) => [sira[i], q, g[i]]));
      e.forEach((q, i) => l.set(t + sira[i], q));
    }
    return l;
  }

  private drop(i: number): void {
    const v = this.parcaV.get(i);
    if (!v) return;
    this.scene.remove(v.group);
    if (!this.hazirParca.has(i)) v.owned.forEach((g) => g.dispose());
    this.parcaV.delete(i);
  }

  // -------------------------------------------------------------- Cadde

  private parcaKur(i: number): Parca {
    const p = this.parcaYap(i);
    p.gozler = p.yerler.flatMap((y) => {
      const m = /^(r_(?:dar|genis|bez)|vr_|p_|v_durak)([0-3])$/.exec(y.suru);
      return m ? [{ goz: (/^v?r_/.test(m[1]) ? 'r' : 'p') + m[2], s: y.s }] : [];
    });
    if (HAFIF) this.toplaP(p, i);
    return p;
  }

  private kabartma = new Map<string, Kabartma>();
  private async kabartmaEkle(kok: string, ad: string): Promise<void> {
    const k = await kabartmaAl(kok, ad, this.aniso);
    k.mat.color.setScalar(k.kat);
    this.kabartma.set(ad, k);
  }
  private yuzeyler = new Map<THREE.BufferGeometry, Yuzey>();

  /** Telefonda parçadaki cepheler, tabelalar ve bina gölgeleri 50 metrede bir, malzeme başına tek çizimde toplanır */
  private toplaP(p: Parca, i: number): void {
    const l = new Map<string, { mat: THREE.Material; golge: boolean; bas: number; l: { y: Yuzey; m: THREE.Matrix4 }[] }>();
    const koy = (s: number, mat: THREE.Material, y: Yuzey, m: THREE.Matrix4, golge = false) => {
      const yari = Math.min(1, Math.max(0, Math.floor((s / PARCA - i) * 2)));
      const k = `${yari}${mat.uuid}${golge}`;
      if (!l.has(k)) l.set(k, { mat, golge, bas: (i + yari / 2) * PARCA, l: [] });
      l.get(k)!.l.push({ y, m });
    };
    const UZAKTAN: Record<string, string> = { us_: 's_', u_: 'd_', uz_: 'z_', ub_: 'b_', au_: 'a_', vu_: 'v_' };
    p.yerler = p.yerler.filter((y) => {
      const on = /^[a-z]+_/.exec(y.suru)?.[0] ?? '';
      let ad = y.suru;
      if (UZAKTAN[on]) {
        // Yakındaki eşi zaten konur; hep uzaktan görünenlerin yerine de aynı resim geçer
        if (y.min > 0) return false;
        ad = UZAKTAN[on] + ad.slice(on.length);
      }
      const e = y.m.elements;
      const yon: Yon = Math.abs(e[2]) < 0.5 * Math.abs(e[0]) ? 'O' : e[2] < 0 ? 'L' : 'R';
      for (const k of this.kabartma.values()) {
        const r = k.parca.get(`${ad}_${yon}`) ?? (ad === 'v_minare' ? k.parca.get(`${ad}_L`) : undefined);
        if (r) koy(y.s, k.mat, r, y.m);
      }
      if (UZAKTAN[on]) return false;
      if (!/^(s|d|z|b|te|yt|ys|t|at|vt|vr|r|a_(krem|pembe|gri|ofis|eski)$|v_(kule|lacivert|tas|kavis|turuncu)$)/.test(on === 'a_' || on === 'v_' ? ad : on.slice(0, -1))) return this.suruler.has(ad);
      for (const m of this.suruler.get(ad)?.p ?? []) {
        let r = this.yuzeyler.get(m.geometry);
        if (!r) {
          const g = m.geometry;
          const n = g.getAttribute('position').count;
          const ix = g.index?.array ?? Uint16Array.from({ length: n }, (_, q) => q);
          this.yuzeyler.set(g, (r = { konum: g.getAttribute('position').array as Float32Array, uv: (g.getAttribute('uv')?.array ?? new Float32Array(n * 2)) as Float32Array, yakin: ix, uzak: ix }));
        }
        koy(y.s, m.material as THREE.Material, r, y.m, m.castShadow);
      }
      return false;
    });
    p.toplu = [];
    for (const { mat, golge, bas, l: y } of l.values()) {
      const { geo, yakin, uzak } = topla(y);
      if (!(mat as THREE.MeshBasicMaterial).isMeshBasicMaterial) geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, mat);
      m.castShadow = golge;
      m.receiveShadow = !(mat as THREE.MeshBasicMaterial).isMeshBasicMaterial;
      if (mat.transparent) m.renderOrder = 2;
      p.group.add(m);
      p.owned.push(geo);
      p.toplu.push({ m, bas, yakin, uzak });
    }
  }

  private parcaYap(i: number): Parca {
    const yerde = sokakta(i * PARCA + 1);
    const sira = Math.round((i * PARCA - yerde.bas) / PARCA);
    if (yerde.sokak.id === 'elma') return this.elmaKur(i, sira);
    if (yerde.sokak.id === 'ata') return this.ataKur(i, sira);
    if (yerde.sokak.id === 'ozal') return this.bulvarKur(i, sira);
    if (GEZI.includes(yerde.sokak.id)) return this.geziKur(i, sira, yerde.sokak.id as D.Yer);
    const carsi = yerde.sokak.id === 'carsi';
    /** Çarşıda en çok manav ve baharatçı; Gülistan'da giyim, kuyum, gözlük */
    const L: Tur[] = carsi ? ['manav', 'manav', 'manav', 'baharat', 'baharat', 'cay', 'ayakkabi', 'kot', 'berber', 'telefon'] : TURLER.filter((t) => t !== 'manav');
    const R = mulberry32((i % 30) * 977 + 11);
    const sec = <T>(a: readonly T[]): T => a[Math.floor(R() * a.length)];
    const s0 = i * PARCA;
    /** Bu parçadaki el heykelinin yeri */
    const hs = yerde.sokak.heykel.map((h) => h - sira * PARCA).find((h) => h >= 0 && h < PARCA) ?? -99;
    const heykelde = hs >= 0;
    const giris = heykelde && sira === 0;
    const yerler: Yer[] = [];
    /** q: parça içinde ileri mesafe */
    const koy = (suru: string, x: number, y: number, q: number, ry: number, r = 3, olc = 1, boy = 1) => {
      const m = new THREE.Matrix4().makeRotationY(ry).scale(new THREE.Vector3(olc, olc, olc * boy)).setPosition(x, y, -(s0 + q));
      const [, min, max] = MENZIL.find(([re]) => re.test(suru)) ?? [0, -99, UZAK];
      yerler.push({ suru, m, s: s0 + q, r, min, max });
    };
    for (const y of [-1, 1]) {
      const ry = (-y * Math.PI) / 2;
      let once: Tur | '' = '';
      for (let q = 0; q < PARCA; q += DUKKAN_W) {
        let tur = sec(L);
        while (tur === once) tur = sec(L);
        once = tur;
        // Modelin x ekseni sokağa bakınca soldan sağa: sağ cephede koşana ters
        const k = y < 0 ? q : q + DUKKAN_W;
        for (const on of ['d', 'u']) koy(`${on}_${tur}`, y * CEPHE, 0, k, ry);
        koy(`t_${tur}${R() < 0.5 ? 0 : 1}`, y * CEPHE, 0, k, ry);
      }
      // Heykelin iki yanında fotoğraftaki binalar: solda somon, sağda mavi
      const l = carsi ? Array.from({ length: 10 }, (_, n) => ['alcak', 'beyaz', 'tugla', 'beyaz', 'alcak', 'tugla'][(n + (y > 0 ? 3 : 0) + sira * 2) % 6]) : giris ? (y < 0 ? ['hardal', 'gri', 'beyaz', 'somon'] : ['gri', 'tugla', 'hardal', 'mavi']) : heykelde ? (y < 0 ? ['tugla', 'gri', 'mavi', 'hardal', 'beyaz', 'somon', 'tugla', 'hardal'] : ['gri', 'tugla', 'beyaz', 'hardal', 'tugla', 'mavi', 'hardal', 'gri']) : [];
      let q = 0;
      let onceki = '';
      while (q < PARCA) {
        const kalan = (PARCA - q) / DUKKAN_W;
        const w = kalan === 2 || kalan === 4 ? 10 : kalan === 3 ? 15 : R() < 0.5 ? 10 : 15;
        const b = l.shift() ?? sec(['somon', 'mavi', 'hardal', 'gri', 'beyaz', 'tugla'].filter((n) => BINA[n][0] === w && n !== onceki));
        onceki = b;
        const en = BINA[b][0];
        const k = y < 0 ? q : q + en;
        const afis = (d: number, y2: number, on: number, ad: string) => koy(`${ad}${sec([0, 1, 2])}`, y * (CEPHE - on), y2, y < 0 ? k + d : k - d, ry, 6);
        koy(`b_${b}`, y * CEPHE, 0, k, ry, en);
        koy(`ub_${b}`, y * CEPHE, 0, k, ry, 0);
        if (b === 'hardal') {
          afis(3.1, 6, 0.32, 'r_dar');
          afis(11.9, 6, 0.32, 'r_dar');
        } else if (b === 'beyaz') afis(5, 6.25, 0.37, 'r_genis');
        q += en;
      }
    }
    // Ağaçlık şeridi; heykelin çevresi açık meydan
    const acik = (q: number) => heykelde && Math.abs(q - hs) < 13;
    for (let q = 4, n = i; q < PARCA - 6; q += 13, n++) {
      const y = n % 2 ? 1 : -1;
      if (carsi) break;
      koy('e_direk', y * 5, 0, q, 0);
      if (acik(q + 3)) continue;
      if (n % 3 < 2) {
        koy('agac', -y * 5.45, 0.42, q + 3, R() * 6, 5, 0.6 + R() * 0.15);
        koy('e_saksi', -y * 5.3, 0, q + 3, Math.PI / 2, 2, 0.8);
      } else {
        koy('e_bank', -y * 5.2, 0, q + 1, y > 0 ? 0 : Math.PI, 2);
      }
    }
    if (!carsi && sira % 2 === 1) {
      koy('e_ekran', 5.35, 0, 48, 0, 4, 0.62);
      koy('r_dar1', 5.35, 5.75 * 0.62, 48 - 0.21, 0, 4, 0.585);
    }
    if (carsi) this.tablaKur(koy, R, sira);
    const bez = giris ? 88 : heykelde ? 20 : 78;
    if (!carsi) koy(`r_bez${heykelde ? 3 : sec([0, 1, 2])}`, 0, 7.1, bez, 0, 4);
    if (heykelde) koy('heykel', 0, 0, hs, 0);
    // Caddenin ortasında sıra sıra pano, su havuzu, pano
    if (!carsi)
      for (let n = 0; n < ORTA.adet; n++) {
        const t = ORTA.ilk + n * ORTA.ara - sira * PARCA;
        [`p_${(n * 2) % 4}`, 'e_su', `p_${(n * 2 + 1) % 4}`].forEach((ad, k) => {
          const q = t + [0, ORTA.havuz, ORTA.boy][k];
          if (q >= 0 && q < PARCA) koy(ad, 0, 0, q, 0, 3, 1, k === 1 ? 1.5 : 1);
          if (k === 1) for (const [su, y] of [['e_kaynak', 0], ['e_yalak', -YALAK_Q], ['e_yalak', YALAK_Q]] as const) if (q + y >= 0 && q + y < PARCA) koy(su, 0, 0, q + y, 0, 3);
        });
      }

    const group = new THREE.Group();
    const yer = new THREE.PlaneGeometry(CEPHE * 2 + 0.6, PARCA).rotateX(-Math.PI / 2).translate(0, 0, -(s0 + PARCA / 2));
    const p = yer.getAttribute('position');
    const uv = yer.getAttribute('uv');
    // Doku 14 m'de bir yinelenir; büyük sayılarda titremesin diye başlangıç kırpılır
    const D = carsi ? 4 : 14;
    for (let n = 0; n < p.count; n++) uv.setXY(n, p.getX(n) / D + 0.5, (-p.getZ(n) - s0 + (s0 % D)) / D);
    const f = new THREE.Mesh(yer, this.zemin[carsi ? 'carsi' : 'gulistan']);
    f.receiveShadow = true;
    group.add(f);
    // Bez afişin ipleri ve caddenin üstünden geçen teller
    const ip = (carsi ? [] : [7.93, 6.27]).map((y) => new THREE.BoxGeometry(14, 0.025, 0.025).translate(0, y, -(s0 + bez) - 0.02));
    for (let q = 8; q < PARCA; q += 19) ip.push(new THREE.BoxGeometry(14.4, 0.03, 0.03).rotateY((R() - 0.5) * 0.5).translate(0, 9 + R() * 2, -(s0 + q)));
    const tel = mergeGeometries(ip)!;
    tel.setAttribute('color', new THREE.BufferAttribute(new Float32Array(tel.getAttribute('position').count * 3).fill(0.05), 3));
    group.add(new THREE.Mesh(tel, this.duzMat));
    const owned: THREE.BufferGeometry[] = [yer, tel];
    if (carsi) {
      const sonda = sira === yerde.sokak.uzunluk / PARCA - 1;
      const g = this.brandalar(s0, R, sira === 0 ? 3 : 0, sonda ? PARCA - 7 : PARCA);
      const m = new THREE.Mesh(g, E.brandaMat());
      m.castShadow = true;
      group.add(m);
      owned.push(g);
      if (sonda) {
        const lev = yuz(4.6, 0.86, 0, 4.4, -(s0 + PARCA - 2), [0, 1 / 3, 1, 2 / 3]);
        group.add(new THREE.Mesh(lev, this.tak));
        owned.push(lev);
      }
    }
    this.scene.add(group);
    return { group, yerler, owned };
  }

  /** Alo Tevşo Çarşısı: sağlı sollu sebze meyve tablaları, etiketleri ve alçak reklam bezleri */
  private tablaKur(koy: (suru: string, x: number, y: number, q: number, ry: number, r?: number, olc?: number) => void, R: () => number, sira: number): void {
    for (const y of [-1, 1]) {
      let once = '';
      // Fotoğraftaki gibi solda masa ve kasalar, sağda çuvallar daha çok
      const L = y < 0 ? ['sebze', 'sebze', 'kasa', 'kasa', 'yesil', 'meyve', 'tabla', 'patates'] : ['cuval', 'cuval', 'meyve', 'yesil', 'kasa', 'tabla', 'sebze', 'patates'];
      for (let q = sira === 0 ? 2 : 0.2; q < PARCA - 2.6; ) {
        let t = L[Math.floor(R() * L.length)];
        while (t === once) t = L[Math.floor(R() * L.length)];
        once = t;
        const x = y * (TABLA_X + R() * 0.18);
        const k = y < 0 ? q : q + 2.5;
        for (const on of ['z_', 'uz_']) koy(on + t, x, 0, k, (-y * Math.PI) / 2, 2);
        if (R() < 0.75) koy(`f_${t}`, y * (3.6 + R() * 0.5), 1.38 + (t === 'kasa' ? 0.25 : 0), q + 0.5 + R() * 1.5, y * -0.35, 1);
        // Arada bir geçit kalır
        q += 2.56 + (R() < 0.16 ? 0.9 + R() * 0.6 : 0);
      }
    }
    for (const q of [31, 73]) koy(`r_dar${Math.floor(R() * 4)}`, 0, 4.36, q, 0, 3, 0.36);
  }

  /** Tepede üst üste binen eski brandalar: kenarı tablaların önüne iner, aralarından gün ışığı düşer; altlarında direkler */
  private brandalar(s0: number, R: () => number, bas: number, son: number): THREE.BufferGeometry {
    const RENK = [0xc2b9a8, 0xd0cabf, 0xa9a08e, 0xdad6cd, 0xb8b09f, 0x7c8ea3, 0xc8c0b2, 0x8a5c55];
    const l: THREE.BufferGeometry[] = [];
    const c = new THREE.Color();
    for (let q = bas, n = 0; q < son - 4; n++) {
      const boy = Math.min(son - q, 6.5 + R() * 4);
      const g = new THREE.PlaneGeometry(1, 1, 22, 14);
      const p = g.getAttribute('position');
      const uv = g.getAttribute('uv');
      const renk = new Float32Array(p.count * 3);
      // Bir yanı yüksek, öbür yanı alçak; yolun üstünde hep 4.5 m'den yukarıda
      const yan = R() < 0.5 ? -1 : 1;
      const [ust, alt, sar, kay] = [5.5 + R() * 0.5, 4.75 + R() * 0.3, 0.12 + R() * 0.16, (R() - 0.5) * 1.6];
      const f = R() * 6;
      const [xa, xb] = [-6.4 + R() * 0.9, 6.4 - R() * 0.9];
      c.set(RENK[Math.floor(R() * RENK.length)]);
      for (let i = 0; i < p.count; i++) {
        const u = p.getX(i) + 0.5;
        const v = p.getY(i) + 0.5;
        const x = xa + (xb - xa) * u;
        const egim = alt + (ust - alt) * (0.5 + (yan * x) / 12.8);
        const kenar = Math.max(0, Math.abs(x) - 3.1);
        const y = egim - sar * Math.sin(v * Math.PI) - kenar * 0.42 + 0.07 * Math.sin(x * 1.7 + v * 7 + f) + 0.05 * Math.sin(v * 19 + x * 0.8) * (0.4 + kenar * 0.4);
        p.setXYZ(i, x, y, -(s0 + q + v * boy + kay * (u - 0.5) - 0.25 * Math.sin(u * Math.PI) * (v - 0.5) * 2));
        uv.setXY(i, 0.5 + (yan * x) / 13.2, 0.04 + (v * boy) / 13);
        // Kenarları ve kıvrımı koyu
        const k = 0.72 + 0.28 * Math.sin(v * Math.PI) - kenar * 0.05;
        renk.set([c.r * k, c.g * k, c.b * k], i * 3);
      }
      g.setAttribute('color', new THREE.BufferAttribute(renk, 3));
      g.computeVertexNormals();
      l.push(g);
      // Direkler ve ipleri
      for (const y of [-1, 1]) {
        const d = new THREE.CylinderGeometry(0.03, 0.036, 4.4, 6).translate(y * (2.86 + R() * 0.08), 2.2, -(s0 + q + 0.3));
        const say = d.getAttribute('position').count;
        d.setAttribute('color', new THREE.BufferAttribute(new Float32Array(say * 3).map((_, i) => [0.13, 0.09, 0.06][i % 3]), 3));
        l.push(d);
      }
      q += boy + (R() < 0.45 ? 0.7 + R() * 1.6 : -0.5);
    }
    return mergeGeometries(l)!;
  }

  /** Üstü kapalı Elma Sokağı: önce kuru zemin, sonra ıslak siyah zemin; en çok peynirci ve mumbarcı */
  private elmaKur(i: number, sira: number): Parca {
    const R = mulberry32((i % 30) * 613 + 5);
    const s0 = i * PARCA;
    const son = SOKAKLAR[0].uzunluk / PARCA - 1;
    const islak = sira >= 1;
    const yerler: Yer[] = [];
    const koy = (suru: string, x: number, y: number, q: number, ry: number, r = 3, olc = 1) => {
      const m = new THREE.Matrix4().makeRotationY(ry).scale(new THREE.Vector3(olc, olc, olc)).setPosition(x, y, -(s0 + q));
      const [, min, max] = MENZIL.find(([re]) => re.test(suru)) ?? [0, -99, UZAK];
      yerler.push({ suru, m, s: s0 + q, r, min, max });
    };
    const L: ElmaTur[] = islak ? ['mumbar', 'peynir', 'mumbar', 'sarkuteri', 'peynir', 'kasap', 'mumbar', 'kepenk'] : ['peynir', 'kuruyemis', 'mumbar', 'bakliyat', 'peynir', 'aktar', 'bakliyat', 'zuccaciye'];
    for (const y of [-1, 1]) {
      let once = '';
      for (let q = 0; q < PARCA; q += DUKKAN_W) {
        let t = L[Math.floor(R() * L.length)];
        while (t === once) t = L[Math.floor(R() * L.length)];
        once = t;
        const k = y < 0 ? q : q + DUKKAN_W;
        const ry = (-y * Math.PI) / 2;
        const ad = `${t}${R() < 0.5 ? 0 : 1}`;
        for (const on of islak ? ['s_', 'us_', 'ys_'] : ['s_', 'us_']) koy(on + t, y * CEPHE_E, 0, k, ry);
        for (const on of islak ? ['te_', 'yt_'] : ['te_']) koy(on + ad, y * CEPHE_E, 0, k, ry);
      }
    }
    for (const q of [26, 76]) koy(`r_dar${Math.floor(R() * 4)}`, 0, 4.42, q, 0, 3, 0.4);

    const group = new THREE.Group();
    const owned: THREE.BufferGeometry[] = [];
    const ekle = (g: THREE.BufferGeometry, m: THREE.Material, sira2 = 0) => {
      const f = new THREE.Mesh(g, m);
      f.renderOrder = sira2;
      group.add(f);
      owned.push(g);
      return f;
    };
    /** Doku en boy metreye göre döşenir */
    const levha = (w: number, m: number) => {
      const g = new THREE.PlaneGeometry(w, PARCA);
      const uv = g.getAttribute('uv');
      for (let n = 0; n < uv.count; n++) uv.setXY(n, (uv.getX(n) * w) / m, (uv.getY(n) * PARCA) / m);
      return g;
    };
    const z = -(s0 + PARCA / 2);
    const k = islak ? 1 : 0;
    ekle(levha(CEPHE_E * 2 + 0.2, islak ? 4 : 5).rotateX(-Math.PI / 2).translate(0, 0, z), this.zeminE[k]).receiveShadow = true;
    ekle(levha(9, 5).rotateX(Math.PI / 2).translate(0, TAVAN, z), this.tavanE[k]);
    if (islak) {
      // Yerin altında tavanın yansıması ve karanlık
      ekle(levha(9, 5).rotateX(-Math.PI / 2).translate(0, -TAVAN, z), this.tavanY);
      ekle(new THREE.PlaneGeometry(30, PARCA).rotateX(-Math.PI / 2).translate(0, -8, z), this.siyah);
      // Çıkıştaki gün ışığının yerdeki solgun yansıması
      if (sira === son) ekle(new THREE.PlaneGeometry(12, TAVAN).translate(0, -TAVAN / 2, -(s0 + PARCA)), this.isik);
      for (const y of [-1, 1]) ekle(new THREE.PlaneGeometry(PARCA, 8).rotateY((-y * Math.PI) / 2).translate(y * 5.75, -4, z), this.siyah);
    }
    if (sira === 0 && i > 0) {
      // Hasankeyf'in kale kapısından çıkınca çarşının kapısı: iki yanında ayak ve adı
      const ayak = [-1, 1].map((y) => new THREE.BoxGeometry(2.4, TAVAN, 0.5).translate(y * 6.7, TAVAN / 2, -s0));
      const kap = mergeGeometries([...ayak, new THREE.BoxGeometry(15.4, 0.7, 0.6).translate(0, TAVAN + 0.3, -s0)])!;
      kap.setAttribute('color', new THREE.BufferAttribute(new Float32Array(kap.getAttribute('position').count * 3).fill(0.55), 3));
      ekle(kap, this.duzMat);
      ekle(yuz(8.6, 1.6, 0, TAVAN + 0.95, -s0 + 1.35, [0, 2 / 3, 1, 1]), this.tak);
    }
    if (sira === son) ekle(yuz(4.2, 0.78, 0, 4.5, -(s0 + PARCA - 1), [0, 0, 1, 1 / 3]), this.tak);
    this.scene.add(group);
    return { group, yerler, owned };
  }

  /** Görünen parçaları seçer (saniyede ~10 kez yeter) */
  private sec(sim: Sim): void {
    for (const s of this.suruler.values()) s.bas();
    const en = Math.tan(((this.camera.fov + 6) * Math.PI) / 360) * this.camera.aspect;
    // Önce gölge alanındakiler, sonra uzaktakiler
    for (const uzak of [false, true]) {
      for (const v of this.parcaV.values())
        for (const y of v.yerler) {
          const d = y.s - sim.s;
          if (d - y.r > GOLGE_S !== uzak || d < -12 - y.r || d <= y.min || d > y.max) continue;
          // Dar ekranın yanında kalan ağaç, kaya, direk çizilmez; pay, gölgesi ve iki doldurma arası içindir
          if (HAFIF && y.r <= 6 && Math.abs(y.m.elements[12] + this.bukum * Math.max(0, d) ** 2 - Math.tan(this.bakis) * (d + 5)) > 12 + Math.max(0, d + y.r + 9) * en) continue;
          this.suruler.get(y.suru)?.ekle(y.m, true);
        }
      if (!uzak) for (const s of this.suruler.values()) s.yakinBitti();
    }
    for (const s of this.suruler.values()) s.bitir();
    for (const v of this.parcaV.values())
      for (const { m, bas, yakin, uzak } of v.toplu ?? []) {
        const d = bas - sim.s;
        m.visible = d > -PARCA / 2 - 14 && d < UZAK;
        m.geometry.setDrawRange(d < YAKIN_T ? 0 : yakin, d < YAKIN_T ? yakin : uzak);
      }
  }

  // -------------------------------------------------------------- Engeller

  /** Engeli kurar; eşyası çevresinden biraz aydınlık olur (insanlar ve üstüne çıkılan araçlar olduğu gibi kalır) */
  private obYap(o: Ob): THREE.Object3D {
    const g = this.obKur(o);
    // Karşıdan gelenin önü koşana dönüktür
    if (o.ters) g.rotation.y = Math.PI;
    if (UST[o.kind] || ENGEL_GLB.includes(o.kind)) return g;
    const kisiler = new Set(((g.userData.k as Kisi[] | undefined) ?? []).map((k) => k.root as THREE.Object3D));
    const gez = (q: THREE.Object3D) => {
      if (kisiler.has(q)) return;
      const m = q as THREE.Mesh;
      if (m.isMesh) m.material = Array.isArray(m.material) ? m.material.map(E.belirgin) : E.belirgin(m.material);
      q.children.forEach(gez);
    };
    gez(g);
    return g;
  }

  private obKur(o: Ob): THREE.Object3D {
    const g = new THREE.Group();
    const u = g.userData;
    if (SABIT.includes(o.kind)) return g; // caddeyle birlikte çizilir
    const ek = (ad: string, x: number, z: number, ry: number) => {
      const k = this.kisi(ad);
      k.root.position.set(x, 0, z);
      k.root.rotation.y = ry;
      g.add(k.root);
      (u.k ??= []).push(k);
      return k;
    };
    const parca = (m: THREE.Object3D) => (g.add(m), ((u.parca ??= []) as THREE.Object3D[]).push(m), m);
    const ad = YAYALAR[o.id % YAYALAR.length];
    const gezi = DE.esyaGezi(o.kind);
    if (gezi) {
      g.add(gezi);
      if (o.kind === 'misirci' || o.kind === 'balikci') ek(o.kind === 'misirci' ? 'dayi' : 'esnaf', 0.1, -0.95, Math.PI);
      if (o.kind === 'caymasa') ek('adam2', 1.0, -0.45, Math.PI * 1.1);
      if (o.kind === 'hediyelik') ek('kadin1', 1.05, -0.5, Math.PI * 0.95);
      if (o.kind === 'kofteci' || o.kind === 'atkici') {
        const kof = o.kind === 'kofteci';
        ek(kof ? 'esnaf' : 'adam3', kof ? 0.1 : 0, kof ? -0.95 : -0.8, Math.PI);
        g.add(new THREE.Mesh(ST.yaziYuz(kof ? ST.YAZI.kofte : ST.YAZI.atki, kof ? 1.45 : 1.4, 0.26, 0, kof ? 0.72 : 0.6, -(kof ? 0.475 : 0.435)), this.gz.st.yazi));
      }
      return g;
    }
    switch (o.kind) {
      case 'yaya':
        ek(ad, 0, 0, o.vs < 0 ? Math.PI : 0);
        return g;
      case 'yolcu':
        ek(['adam1', 'adam2', 'adam3'][o.id % 3], 0, 0, 0);
        return g;
      case 'futbolcu':
        ek('topcu', 0, 0, 0);
        return g;
      case 'calim':
        ek('topcu', 0, 0, 0);
        parca(DE.futbolTopu());
        return g;
      case 'toplar':
        g.add(DE.toplar());
        return g;
      case 'alcakpano':
      case 'askipano':
      case 'takpano': {
        const p = Y.yolPano(o.kind, o.id);
        g.add(new THREE.Mesh(p.iskelet, E.renkli), new THREE.Mesh(p.yuz, this.yolReklam));
        for (const m of g.children) m.castShadow = true;
        return g;
      }
      case 'simitci':
        ek('adam1', 0, 0, o.vs < 0 ? Math.PI : 0);
        parca(E.simitTepsisi()).position.y = 1.87;
        return g;
      case 'baloncu':
        ek('dayi', 0, 0, Math.PI);
        parca(E.balonlar());
        return g;
      case 'karpuz':
        g.add(E.karpuzlar());
        return g;
      case 'bidon':
        parca(E.bidon());
        return g;
      case 'kedi':
        g.add(E.kedi());
        return g;
      case 'koyun':
      case 'keci':
        g.add(DE[o.kind]());
        return g;
      case 'pamukcu':
        ek('adam2', 0, 0, Math.PI);
        parca(DE.pamukSeker());
        return g;
      case 'bisikletli': {
        parca(DE.bisiklet());
        const k = ek(['adam1', 'adam3', 'adam2'][o.id % 3], 0, -0.24, Math.PI);
        k.root.position.y = 0.1;
        return g;
      }
      case 'hamal':
        ek(o.id % 2 ? 'adam2' : 'dayi', 0, 0, o.vs <= 0 ? Math.PI : 0);
        parca(E.yuk());
        return g;
      case 'cekcek':
        ek('adam1', 0, -0.35, Math.PI);
        parca(E.cekcek());
        parca(E.kova()).position.set(0.55, 0, -0.5);
        return g;
      case 'merdiven':
        for (const y of [-1, 1]) ek(y < 0 ? 'adam3' : 'adam2', y * 1.25, 0, 0);
        parca(E.merdiven()).position.set(0, 1.5, 0);
        return g;
      case 'cocuk': {
        const k = ek('cocuk', 0, 0, 0);
        k.root.scale.setScalar(0.7);
        parca(E.top());
        return g;
      }
      case 'halay':
        ['kadin3', 'adam1', 'dayi', 'kadin1', 'adam3', 'adam2'].slice((o.id % 2) * 3, (o.id % 2) * 3 + 3).forEach((n, i) => ek(n, (i - 1) * 0.92, 0, Math.PI));
        parca(E.mendil());
        return g;
      case 'hali': {
        for (const y of [-1, 1]) ek(y < 0 ? 'adam3' : 'adam1', y * 1.25, 0, 0);
        const h = parca(E.hali());
        h.position.set(0, 1.56, 0);
        return g;
      }
    }
    if (o.kind === 'ortu') {
      const f = new THREE.Mesh(E.ortuGeo(), E.brandaMat());
      f.castShadow = true;
      g.add(f);
      return g;
    }
    // Bulvarların araçları bulvar.glb'dedir (v_)
    const on = UST[o.kind] ? 'v_' : ENGEL_GLB.includes(o.kind) ? 'x_' : 'e_';
    const model = o.kind === 'oto' ? OTOLAR[o.id % OTOLAR.length] : o.kind === 'kurye' ? 'motor' : o.kind;
    // Beş dolmuştan ikisi yeşil levhalı (Çarşı), üçü beyaz (Mobil - Petrolkent)
    const tur = o.kind === 'dolmus' && o.id % 5 < 2 ? 1 : 0;
    const ad2 = `${model}${tur}${o.ters ? 'k' : ''}`;
    let q = this.obGeo.get(ad2);
    if (!q) this.obGeo.set(ad2, (q = [...this.esya(model, on), ...this.obIsik(o.kind, tur, o.ters)]));
    q.forEach((w) => g.add(w.clone()));
    if (o.kind === 'araba') {
      const k = ek('adam2', 0, 1.45, 0);
      k.don('Kol_L', 0.75);
      k.don('Kol_R', 0.75);
      k.don('Govde', -0.18);
    } else if (o.kind === 'triportor' || o.kind === 'traktor') this.surucu(o.kind === 'traktor' ? ek('dayi', 0, -0.72, Math.PI) : ek(['adam3', 'adam1', 'esnaf'][o.id % 3], 0, -0.3, Math.PI), o.kind === 'traktor' ? 0.3 : 0.06);
    else if (o.kind === 'tezgah') ek('esnaf', 0, -1.45, Math.PI);
    else if (o.kind === 'motor' || o.kind === 'kurye') {
      if (o.kind === 'kurye') parca(A.kuryeKutu().clone()).position.set(0, 1.12, -0.68);
      const k = ek('adam3', 0, -0.28, Math.PI);
      this.surucu(k, -0.12);
    } else if (o.kind === 'cam') for (const y of [-1, 1]) ek(y < 0 ? 'adam1' : 'adam2', y * 1.55, 0, 0);
    return g;
  }
  /** Oturmuş, gidonu tutan sürücü */
  private surucu(k: Kisi, y0: number): void {
    k.root.position.y = y0;
    for (const [a, y] of [['L', -1], ['R', 1]] as const) {
      k.don(`Bacak_${a}`, 1.25, 0, y * 0.22);
      k.don(`Baldir_${a}`, -1.35);
      k.don(`Kol_${a}`, 0.85, 0, y * 0.12);
      k.don(`Onkol_${a}`, 0.5);
    }
    k.don('Govde', -0.1);
  }
  private obGeo = new Map<string, THREE.Mesh[]>();
  /** Araçların yanan stopları ve yazılı levhalar */
  private obIsik(k: Kind, tur: number, ters = false): THREE.Mesh[] {
    const l: THREE.Mesh[] = [];
    const ek = (g: THREE.BufferGeometry, m: THREE.Material) => l.push(new THREE.Mesh(g, m));
    if (k === 'dolmus' || k === 'otobus') for (const { geo, mat } of this.aracEk(k, tur)) ek(geo, mat);
    // Otobüsün arkası reklam yeridir
    if (k === 'otobus') ek(yuz(1.5, 0.75, 0, 1.68, 8.705, reklamUV(0)), this.reklam);
    const stop: Partial<Record<Kind, [number, number, number]>> = { oto: [0.68, 0.8, 2.2], dolmus: [0.84, 1.21, 3.37], otobus: [0.9, 1.39, 8.76], kamyonet: [0.72, 0.57, 2.46], kamyon: [0.78, 0.76, 4.62], rampa: [0.8, 0.37, 2.7] };
    if (ters) {
      // Yanan farlar: karşıdan geleni uzaktan belli eder
      const [x, y, z] = ({ oto: [0.66, 0.69, 2.2], dolmus: [0.7, 0.93, 3.42], kamyonet: [0.64, 0.78, 2.44], triportor: [0, 0.92, 1.2] } as Partial<Record<Kind, number[]>>)[k] ?? [0.7, 0.8, 2.4];
      ek(mergeGeometries((x ? [-1, 1] : [0]).map((i) => new THREE.PlaneGeometry(1.5, 1.5).rotateY(Math.PI).translate(i * x, y, -z)))!, this.far());
      return l;
    }
    const q = stop[k];
    if (q) {
      ek(mergeGeometries([-1, 1].map((x) => new THREE.PlaneGeometry(1.15, 1.15).translate(x * q[0], q[1], q[2])))!, this.parla.stop);
      ek(B.leke(2.6, 5, 0.03).translate(0, 0, q[2] + 0.7), this.parla.stopYer);
    }
    return l;
  }
  private farM?: THREE.MeshBasicMaterial;
  /** Triportör ilk sokakta da gelir; ışığı bulvarın malzemelerini beklemez */
  private far = (): THREE.MeshBasicMaterial => (this.farM ??= this.isikM(0xfff1d6, 1.1));
  private suG = E.suGeo(1, 2.56, 0.47);
  private obSil(o: THREE.Object3D): void {
    for (const k of (o.userData.k as Kisi[] | undefined) ?? []) {
      k.root.scale.setScalar(1);
      this.birak(k);
    }
    o.removeFromParent();
  }

  /** Halay adımı: omuz omuza, el ele; üç say, bir tekme */
  private halayAdim(k: Kisi, faz: number): void {
    const a = (faz / (Math.PI * 2)) % 1;
    const tek = Math.max(0, Math.sin(a * Math.PI * 4)) * (a < 0.5 ? 1 : 0);
    const tek2 = Math.max(0, Math.sin(a * Math.PI * 4)) * (a < 0.5 ? 0 : 1);
    k.don('Bacak_L', tek * 0.85);
    k.don('Baldir_L', -tek * 0.7);
    k.don('Bacak_R', tek2 * 0.85);
    k.don('Baldir_R', -tek2 * 0.7);
    const o = Math.sin(faz * 2) * 0.12;
    k.don('Govde', -0.04 + o * 0.3, 0, Math.sin(faz) * 0.05);
    // İki yana açılmış, yukarı kıvrık kollar
    k.don('Kol_L', 0.1 + o, 0, -0.32);
    k.don('Kol_R', 0.1 + o, 0, 0.32);
    k.don('Onkol_L', 0.45, 0, -0.75);
    k.don('Onkol_R', 0.45, 0, 0.75);
    k.root.position.y = Math.abs(Math.sin(faz * 2)) * 0.07;
  }

  private canlandir(o: Ob, m: THREE.Object3D): void {
    const ks = (m.userData.k as Kisi[] | undefined) ?? [];
    const pr = (m.userData.parca as THREE.Object3D[] | undefined) ?? [];
    const t = this.t;
    /** Yola çıkıp yerine varan (bkz. sim.ts varis) */
    const durdu = o.varis !== undefined && Math.abs(o.vx) < 0.01;
    switch (o.kind) {
      case 'yaya':
        return ks[0].yuru(t * 5.2 + o.id);
      case 'futbolcu':
        // Isınma koşusu: dizler yüksek, kollar bükülü
        ks[0].yuru(t * 9 + o.id, 0.72);
        for (const a of ['L', 'R'] as const) ks[0].don(`Onkol_${a}`, 1.45);
        ks[0].don('Govde', -0.1);
        ks[0].root.position.y = Math.abs(Math.cos(t * 9 + o.id)) * 0.05;
        return;
      case 'calim': {
        // Topu ayağında sürerek enine geçer
        const y = Math.sign(o.vx) || 1;
        durdu ? ks[0].dur(t + o.id) : ks[0].yuru(t * 10 + o.id, 0.8);
        for (const a of ['L', 'R'] as const) ks[0].don(`Onkol_${a}`, 1.2);
        ks[0].don('Govde', -0.16);
        ks[0].root.position.x = -y * 0.3;
        ks[0].root.rotation.y = -y * Math.PI * 0.5;
        pr[0].position.set(y * (0.42 + (durdu ? 0 : Math.abs(Math.sin(t * 5 + o.id / 2)) * 0.22)), 0.17, 0);
        pr[0].rotation.z = -o.x * 5;
        return;
      }
      case 'toplar':
        m.children[0].children.forEach((k, i) => {
          k.rotation.x = -o.s * 4 + i * 2;
          k.position.y = 0.24 + Math.abs(Math.sin(o.s * 1.1 + i * 1.3)) * 0.12;
        });
        return;
      case 'pamukcu':
        ks[0].dur(t + o.id);
        ks[0].don('Kol_R', 0.6, 0, 0.15);
        ks[0].don('Onkol_R', 0.9);
        pr[0].position.set(-0.24, 0, 0.36);
        pr[0].rotation.set(0.05, 0, Math.sin(t * 1.6 + o.id) * 0.03);
        return;
      case 'bisikletli': {
        // Pedal çevirir
        for (const [a, y] of [['L', 0], ['R', Math.PI]] as const) {
          const f = t * 7 + y;
          ks[0].don(`Bacak_${a}`, 0.95 + Math.sin(f) * 0.38);
          ks[0].don(`Baldir_${a}`, -1.25 + Math.cos(f) * 0.42);
          ks[0].don(`Kol_${a}`, 0.95, 0, a === 'L' ? -0.12 : 0.12);
          ks[0].don(`Onkol_${a}`, 0.35);
        }
        ks[0].don('Govde', -0.32);
        return;
      }
      case 'misirci':
      case 'balikci':
      case 'hediyelik':
      case 'caymasa':
      case 'kofteci':
      case 'atkici':
        ks[0].dur(t + o.id);
        ks[0].don('Kol_R', 0.4, 0, 2.0 + Math.sin(t * 6 + o.id) * 0.3);
        return;
      case 'koyun':
      case 'keci': {
        const k = m.children[0];
        const f = durdu ? 0 : t * 7 + o.id;
        k.rotation.y = o.vx > 0 ? 0 : Math.PI;
        k.position.y = Math.abs(Math.sin(f)) * 0.025;
        k.children.slice(1).forEach((b, i) => (b.rotation.z = Math.sin(f + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.42));
        return;
      }
      case 'yolcu':
        // Dolmuşa el ederek koşar
        durdu ? ks[0].dur(t) : ks[0].yuru(t * 12, 0.8);
        ks[0].don('Kol_R', 0.5, 0, 2.2 + Math.sin(t * 9) * 0.35);
        ks[0].don('Onkol_R', 0.3);
        ks[0].root.rotation.y = o.vx > 0 ? -Math.PI / 2 : Math.PI / 2;
        return;
      case 'oto':
      case 'dolmus':
      case 'otobus':
        // Giden araç hafifçe yaylanır
        if (o.vs) m.position.y = Math.abs(Math.sin(t * 7 + o.id)) * 0.012;
        return;
      case 'simitci':
        ks[0].yuru(t * 5.2 + o.id);
        // Bir eliyle başındaki tepsiyi tutar
        ks[0].don('Kol_R', 0.3, 0, 2.35);
        ks[0].don('Onkol_R', 0, 0, 0.75);
        pr[0].position.y = 1.87 + Math.abs(Math.sin(t * 5.2 + o.id)) * 0.02;
        return;
      case 'tezgah':
        // Pazarcı elini sallayarak bağırır
        ks[0].dur(t);
        ks[0].don('Kol_R', 0.4, 0, 2.1 + Math.sin(t * 7) * 0.3);
        return;
      case 'baloncu':
        ks[0].dur(t + o.id);
        ks[0].don('Kol_L', 0.55, 0, -0.1);
        ks[0].don('Onkol_L', 1);
        pr[0].rotation.set(Math.sin(t * 1.3) * 0.03, 0, Math.sin(t * 1.7 + o.id) * 0.05);
        return;
      case 'karpuz':
        m.children[0].children.forEach((k, i) => {
          k.rotation.x = (o.vs ? -o.s : t) * 3.6 * (o.vs < 0 ? -1 : 1) + i;
          k.position.y = 0.29 + Math.abs(Math.sin(o.s * 1.4 + i)) * 0.07;
        });
        return;
      case 'cocuk': {
        const y = Math.sign(o.vx);
        // Yolun ortasında durunca topunu olduğu yerde sektirir
        durdu ? ks[0].dur(t + o.id) : ks[0].yuru(t * 13, 0.85);
        const kol = durdu ? 0 : Math.sin(t * 13) * 0.4;
        ks[0].don('Kol_L', 0.9 + kol, 0, -0.3);
        ks[0].don('Kol_R', 0.9 - kol, 0, 0.3);
        ks[0].root.position.x = -y * 0.4;
        ks[0].root.rotation.y = -y * Math.PI * 0.5;
        pr[0].position.set(y * 0.55, 0.17 + Math.abs(Math.sin(t * 6)) * 0.4, 0);
        pr[0].rotation.z = -o.x * 4;
        return;
      }
      case 'halay': {
        const f = t * 5.4;
        ks.forEach((k) => this.halayAdim(k, f));
        // Halaybaşı mendil sallar
        pr[0].position.set(1.42, 1.62 + Math.sin(t * 11) * 0.12, 0.1);
        pr[0].rotation.set(0.3, 0.4, Math.sin(t * 11) * 0.7);
        return;
      }
      case 'bidon':
        pr[0].position.y = 0.3 + Math.abs(Math.sin(o.s * 1.1)) * 0.05;
        pr[0].rotation.x = -o.s * 3.3;
        return;
      case 'kedi': {
        const k = m.children[0];
        k.rotation.y = o.vx > 0 ? 0 : Math.PI;
        const f = durdu ? 0 : t * 13;
        k.position.y = Math.abs(Math.sin(f)) * 0.06;
        k.rotation.z = Math.sin(f) * 0.12;
        k.children.slice(1).forEach((b, i) => (b.rotation.z = Math.sin(f + (i < 2 ? 0 : 2.2) + (i % 2) * 0.5) * 0.85));
        return;
      }
      case 'hamal': {
        // İki büklüm yürür, çuval sırtında, elleriyle arkadan tutar
        const f = o.vs <= 0 ? 1 : -1;
        if (o.vs) ks[0].yuru(t * 5 + o.id, 0.6);
        else ks[0].dur(t);
        ks[0].don('Govde', -0.42);
        ks[0].don('Bacak_L', 0.42 + (o.vs ? Math.sin(t * 5 + o.id) * 0.45 : 0.1));
        ks[0].don('Bacak_R', 0.42 - (o.vs ? Math.sin(t * 5 + o.id) * 0.45 : 0));
        ks[0].don('Kol_L', 0.5, 0, -0.75);
        ks[0].don('Kol_R', 0.5, 0, 0.75);
        ks[0].don('Onkol_L', 2.1);
        ks[0].don('Onkol_R', 2.1);
        pr[0].position.set(0, 1.5 + Math.abs(Math.sin(t * 5 + o.id)) * 0.03, -f * 0.2);
        pr[0].rotation.set(f * 0.5, 0, 0);
        return;
      }
      case 'cekcek': {
        // Suyu sağa sola çeker
        const a = Math.sin(t * 2.6 + o.id) * 0.5;
        ks[0].dur(t);
        ks[0].don('Govde', -0.2, a * 0.5, 0);
        ks[0].don('Kol_L', 0.85, 0, 0.15);
        ks[0].don('Kol_R', 0.85, 0, -0.15);
        ks[0].don('Onkol_L', 0.7);
        ks[0].don('Onkol_R', 0.7);
        pr[0].position.set(a * 0.9, 0, 0.55);
        pr[0].rotation.set(-0.45, 0, a * 0.4);
        return;
      }
      case 'cam':
      case 'hali':
      case 'merdiven':
        ks.forEach((k, i) => {
          durdu ? k.dur(t + i) : k.yuru(t * 7 + i * 2, 0.35);
          k.root.rotation.y = o.vx > 0 ? -Math.PI / 2 : Math.PI / 2;
          for (const a of ['L', 'R'] as const) {
            const omuz = o.kind !== 'cam' && a === 'R';
            k.don(`Kol_${a}`, omuz ? 2.2 : 0.5);
            k.don(`Onkol_${a}`, omuz ? 0.9 : 1.1);
          }
          // Halı sağ omuzda taşınır
          if (o.kind !== 'cam') k.root.position.z = o.vx > 0 ? -0.2 : 0.2;
        });
    }
  }

  private engeller(sim: Sim, dt: number): void {
    const var_ = new Set(sim.obs);
    for (const [o, m] of this.obs)
      if (o.s < sim.s - 12 || !var_.has(o)) {
        this.obSil(m);
        this.obs.delete(o);
      }
    for (const o of sim.obs) {
      const d = o.s - sim.s;
      if (d > 85 || d < -12) continue;
      let m = this.obs.get(o);
      if (!m) {
        this.obs.set(o, (m = this.obYap(o)));
        this.scene.add(m);
      }
      const D = dar(o.s);
      const ox = o.x * D;
      m.position.set(ox, 0, -o.s);
      if (!INSANLI.has(o.kind)) m.scale.x = D;
      if (!o.hit || SABIT.includes(o.kind) || ARAC.includes(o.kind) || o.kind === 'takpano') {
        this.canlandir(o, m);
        continue;
      }
      // Çarpılan eşya savrulur, insan sendeler, balonlar uçar
      const t = (m.userData.t = (m.userData.t ?? 0) + dt);
      const y = (m.userData.y ??= o.x >= sim.x ? 1 : -1) as number;
      const pr = (m.userData.parca as THREE.Object3D[] | undefined) ?? [];
      const sendele = Math.sin(Math.min(1, t * 1.5) * Math.PI) * -0.35 * y;
      if (['yaya', 'yolcu', 'simitci', 'baloncu', 'pamukcu', 'halay', 'cocuk', 'hali', 'merdiven', 'hamal', 'cekcek', 'futbolcu', 'calim'].includes(o.kind)) {
        for (const k of m.userData.k as Kisi[]) {
          k.root.rotation.z = sendele;
          k.root.position.x += y * dt * Math.max(0, 1.6 - t * 3);
        }
        for (const p of pr)
          if (o.kind === 'baloncu') p.position.set(Math.sin(t * 2) * 0.3, t * 2.2 + t * t, -t);
          else {
            p.position.y = Math.max(0.12, p.position.y + (3 - t * 14) * dt);
            p.position.x += y * dt * 2.4;
            p.position.z -= dt * 3;
            p.rotation.x += dt * 5;
          }
      } else if (o.kind === 'karpuz') m.visible = false;
      // Hayvana bir şey olmaz: sıçrayıp kaçar
      else if (['kedi', 'koyun', 'keci'].includes(o.kind)) m.position.set(ox + y * t * 5, Math.max(0, t * 3.6 - t * t * 7), -o.s - t * 5);
      else {
        m.position.set(ox + y * t * 2.4, Math.max(0, t * 3 - t * t * 7), -o.s - t * 2);
        m.rotation.z = -y * t * 1.6;
        if (t > 0.9) m.visible = false;
      }
    }
  }

  // -------------------------------------------------------------- Güller, güçler, sokağın canlıları

  private topla(sim: Sim): void {
    const q = new THREE.Matrix4();
    const e = new THREE.Euler();
    let n = 0;
    const sayU: Partial<Record<Mal, number>> = {};
    const say: Record<Mal, number> = { peynir: 0, iskembe: 0, portakal: 0, gul: 0, altin: 0, misir: 0, atki: 0, top: 0, dondurma: 0, gelincik: 0, balik: 0, incir: 0 };
    const gorunen = new Set<Gul>();
    for (const c of sim.guller) {
      const d = c.s - sim.s;
      // Geride kalanlar kameranın önünü kapatmasın
      if (c.got || d > 95 || d < -1.6) continue;
      const y = c.y + Math.sin(this.t * 3 + c.s * 0.6) * 0.05;
      const cx = c.x * dar(c.s);
      if (c.guc) {
        gorunen.add(c);
        let m = this.gucler.get(c);
        if (!m) {
          this.gucler.set(c, (m = c.guc === 'sepet' ? this.kolSepet[sepetYeri(c.s)].clone() : this.gucModel[c.guc]()));
          m.scale.setScalar(1.35);
          m.visible = true;
          this.scene.add(m);
        }
        m.position.set(cx, y + 0.1, -c.s);
        m.rotation.y = Math.sin(this.t * 2) * 0.7;
      }
      if (n >= 90) continue;
      const mm = this.mallar[c.mal];
      if (!c.guc && Math.max(say[c.mal], sayU[c.mal] ?? 0) < mm.instanceMatrix.count) {
        // Atkı ve balık hep yandan görünür, dönmez: atkı sallanır, balık kuyruğunu çırpar gibi kıvrılır
        if (c.mal === 'balik') q.makeRotationFromEuler(e.set(0, Math.sin(this.t * 7 + c.s) * 0.28, Math.sin(this.t * 3.5 + c.s) * 0.2));
        else q.makeRotationFromEuler(c.mal === 'atki' ? e.set(0.12, Math.sin(this.t * 2.2 + c.s * 0.5) * 0.45, Math.sin(this.t * 1.7 + c.s) * 0.06) : e.set(c.mal === 'gul' ? 0.6 : 0.25, this.t * 2 + c.s, 0));
        q.setPosition(cx, y + 0.12, -c.s);
        q.scale(new THREE.Vector3().setScalar(c.mal === 'balik' ? 1.55 : 1.25));
        const uzak = d > MAL_YAKIN && this.malUzak[c.mal];
        if (uzak) uzak.setMatrixAt((sayU[c.mal] = (sayU[c.mal] ?? 0) + 1) - 1, q);
        else mm.setMatrixAt(say[c.mal]++, q);
      }
      const h = c.guc ? 1.9 + Math.sin(this.t * 5) * 0.15 : 0.9;
      this.hale.setMatrixAt(n, q.makeScale(h, h, h).setPosition(cx, y + 0.1, -c.s - 0.25));
      n++;
    }
    for (const k of Object.keys(say) as Mal[]) {
      this.mallar[k].count = say[k];
      if (this.malUzak[k]) this.malUzak[k].count = sayU[k] ?? 0;
    }
    this.hale.count = n;
    for (const m of [...Object.values(this.mallar), ...Object.values(this.malUzak), this.hale]) {
      // Boş liste çizim sırasına hiç girmesin
      if ((m.visible = m.count > 0)) m.instanceMatrix.needsUpdate = true;
    }
    for (const [c, m] of this.gucler)
      if (!gorunen.has(c)) {
        m.removeFromParent();
        this.gucler.delete(c);
      }
  }

  private canlilar(sim: Sim, dt: number): void {
    const R = this.gezenR;
    while (this.gezenS < sim.s + 48) {
      const { sokak: { id: yer }, q: yq } = sokakta(this.gezenS);
      // Dörtyolun solu araç yoludur, yürüyen olmaz
      const y = R() < 0.5 && !(yer === 'ozal' && yq < DORTYOL.meydan + 8) && !(yer === 'ata' && yq > 588) && yer !== 'batiraman' ? -1 : 1;
      // Stadyum: dışarıda ve tünelde taraftar, sahanın kenarında takım arkadaşları
      const saha = yer === 'stadyum' && yq > STAT.ic0 && yq < STAT.ic1;
      const tunel = yer === 'stadyum' && !saha && yq > STAT.on - 3 && yq < STAT.son + 2;
      // Çarşıda üç kişiden biri tablacı: tablanın arkasında, yüzü yola dönük
      const satici = yer === 'carsi' && R() < 0.36;
      const k = this.kisi(saha ? ['topcu', 'topcu', 'adam1', 'topcu', 'adam3'][Math.floor(R() * 5)] : satici ? ['esnaf', 'dayi', 'adam1', 'esnaf', 'nene'][Math.floor(R() * 5)] : YAYALAR[Math.floor(R() * YAYALAR.length)]);
      const v = satici || tunel || R() < (yer === 'carsi' ? 0.55 : 0.3) ? 0 : (R() < 0.5 ? 1 : -1) * (0.8 + R() * 0.5);
      const x = satici ? 4.78 : yer === 'elma' ? 3.55 + R() * 0.2 : yer === 'carsi' ? 2.55 + R() * 0.1 : yer === 'ata' ? (y < 0 ? 15.9 + R() : v ? 5 + R() * 0.9 : 7 + R() * 0.7) : saha ? 4.5 + R() * 2 : tunel ? 4.55 + R() * 0.25 : yer === 'stadyum' ? 4.8 + R() * 1.6 : yer === 'batiraman' ? 5.5 + R() * 1.7 : yer === 'istiklal' ? (y < 0 ? 4.35 : v ? 5 + R() * 0.6 : 5.6 + R() * 0.6) : yer === 'kira' || yer === 'site' ? 4.2 + R() * 0.4 : yer === 'malabadi' ? (y < 0 ? 4.3 : 4.4 + R()) : yer === 'hasankeyf' ? (y < 0 ? 4.4 + R() * 1.6 : 4.6 + R() * 2.4) : yer === 'ozal' ? (y < 0 ? 16 : sokakta(this.gezenS).q > 535 ? 4.5 : v ? 5.4 : 8) + R() * 1.2 : v ? 4.25 + R() * 0.3 : 5.6 + R() * 0.25;
      this.scene.add(k.root);
      this.gezenler.push({ k, s: this.gezenS, x: y * x, v, f: R() * 6, satici });
      this.gezenS += (yer === 'carsi' ? 2 + R() * 3.4 : 3.2 + R() * 4) * (HAFIF ? 1.45 : 1);
    }
    this.gezenler = this.gezenler.filter((q) => {
      const d = q.s - sim.s;
      if (d < -7) {
        this.birak(q.k);
        return false;
      }
      q.k.golge(d < 16);
      q.k.root.rotation.y = q.v > 0 ? 0 : q.v < 0 ? Math.PI : q.x > 0 !== q.satici ? -Math.PI / 2 : Math.PI / 2;
      // Davul çalınca çarşı halaya durur
      if (sim.davulT > 0) {
        this.halayAdim(q.k, this.t * 5.4);
        q.k.root.rotation.y = q.x > 0 ? Math.PI * 0.6 : -Math.PI * 0.6;
      } else if (HAFIF && d > 16 && (this.kare + Math.round(q.f * 10)) % 3) {
        // Uzaktakinin adımı üç karede bir yenilenir, kendisi her karede ilerler
        q.s += q.v * dt;
      } else {
        q.k.root.position.y = 0;
        if (q.v) {
          q.s += q.v * dt;
          q.k.yuru(this.t * 5 * Math.abs(q.v) + q.f);
        } else {
          q.k.dur(this.t + q.f);
          // Arada elini kaldırıp bağırır
          const el = q.satici ? Math.max(0, Math.sin(this.t * 0.9 + q.f)) ** 2 : 0;
          if (el > 0.02) {
            q.k.don('Kol_R', 0.12 + el * 0.5, 0, 0.1 + el * 1.7);
            q.k.don('Onkol_R', 0.5, 0, el * (0.3 + 0.25 * Math.sin(this.t * 8)));
          }
        }
      }
      q.k.root.position.set(q.x, q.k.root.position.y, -q.s);
      return true;
    });
  }

  // -------------------------------------------------------------- Kovalayan

  private kovalayanSil(): void {
    if (this.kovalayan) this.birak(this.kovalayan.k);
    this.terlik.removeFromParent();
    this.kovalayan = null;
  }

  private kovala(sim: Sim, dt: number): void {
    const q = this.kovalayan;
    if (!q) return;
    q.t += dt;
    // Koşan toparlanana kadar enseden kovalar, sonra soluğu kesilip geride kalır
    const kacti = sim.sendeT <= 0 || sim.ucuyor;
    if (kacti) q.kacti += dt;
    const geri = sim.over ? 0.75 : 1.5 + (1 - Math.max(0, sim.sendeT) / sim.sendeTam) * 0.9 + q.kacti * 4 + Math.max(0, 0.35 - q.t) * 6;
    if (geri > 6) return this.kovalayanSil();
    // Koşanın geçtiği yerden geçer: o zıplayınca zıplar, eğilince eğilir, aracın üstüne çıkar
    q.iz.push({ s: sim.s, x: sim.x, y: sim.y, hal: sim.slideT > 0 ? 'kay' : sim.grounded ? 'kos' : 'hava', vy: sim.vy });
    while (q.iz.length > 1 && q.iz[1].s <= sim.s - geri) q.iz.shift();
    const iz = q.iz[0];
    const y = sim.x > 0.5 ? -1 : 1;
    const r = q.k.root;
    r.position.set(THREE.MathUtils.damp(r.position.x, iz.x * dar(sim.s) + y * (sim.over ? 0.8 : 0.72), 9, dt), r.position.y, -(sim.s - geri));
    r.rotation.y = sim.over ? y * 0.9 : 0;
    // Arkadan koşar; yakalayınca durup terliği sallar
    q.h.guncelle({ hal: sim.over ? 'dur' : iz.hal, hiz: sim.speed * 0.9, vy: iz.vy, yan: 0, sepet: false }, dt);
    r.position.y = q.h.p.y + iz.y;
    q.k.don('Kol_R', 0.5, 0, 2.5 + Math.sin(this.t * 13) * 0.35);
    q.k.don('Onkol_R', 0.3, 0, 0.3);
    q.k.uc('Onkol_R', 0.33, this.terlik.position);
    this.terlik.rotation.set(1.2, 0, Math.sin(this.t * 13) * 0.5);
  }

  // -------------------------------------------------------------- Olay efektleri

  /** Renkli parçacıklar */
  sac(renkler: number[], n: number, x: number, y: number, s: number, guc = 1): void {
    for (let i = 0; i < n; i++) {
      this.parI = (this.parI + 1) % this.par.length;
      const q = this.par[this.parI];
      q.life = 0.9;
      q.p.set(x + (Math.random() - 0.5) * 0.7, y + (Math.random() - 0.5) * 0.4, -s);
      q.v.set((Math.random() - 0.5) * 6 * guc, 2 + Math.random() * 4 * guc, -7 - Math.random() * 6);
      this.parM.setColorAt(this.parI, new THREE.Color(renkler[i % renkler.length]));
    }
    this.parM.instanceColor!.needsUpdate = true;
  }

  carpma(sim: Sim, kind: Kind, kovala: boolean): void {
    if (kovala || SABIT.includes(kind)) this.hareket.sendele();
    const RENK: Partial<Record<Kind, number[]>> = {
      karpuz: [0xd8202c, 0xe8404a, 0x2f6a2c, 0xf2e6d0], meyve: [0xe07a12, 0xc42a16, 0x1c5fb4], plasbar: [0xd2241a, 0xf3f1ea], koni: [0xf0601a, 0xf3f1ea], boybar: [0xf4c01c, 0x24272a], boru: [0xea6a1a, 0xf3f1ea], konteyner: [0x1c5fb4, 0x24272a, 0xb08655], moloz: [0xb9b2a6, 0x9c5138, 0xf0ac18], triportor: [0x2f6b34, 0xd8202c, 0xf2e6d0], kamyonet: [0x2f6b34, 0xd8202c, 0x8fb060], traktor: [0xdcb856, 0xf0d080], tezgah: [0xe07a12, 0xc42a16, 0x9fb02a, 0xb8281e], cuval: [0xa5240f, 0xd99a1a, 0x6b4122],
      simitci: [0xb8661c, 0xd99a4a], branda: [0xa3343f, 0x54708f, 0xc98a3a, 0x8b6fa3], araba: [0xb08655, 0xa0764a], cam: [0xdff0f6, 0xbfd8e2], bidon: [0x1f5fb0, 0xfbf3da, 0xffffff], sucuk: [0x6b1d14, 0xb03020], hamal: [0xbfa574, 0xdc7f5c], cekcek: [0x9fc4cc, 0xdff0f6], misirci: [0xe0b03a, 0x9aae58, 0xc98f2c], pamukcu: [0xe0a4b8, 0xa9c8d8, 0xffffff], mangal: [0xc4491c, 0x3a2a24, 0x7a3a22], piknik: [0xa8322a, 0xe4ddce, 0x3b6636], balikci: [0xcfe0e6, 0xb9bdb4, 0xd9b83a], koyun: [0xe2d8c3], comlek: [0xb0683c, 0xa35c34, 0xc48a58], kilim: [0x8a2a22, 0x22304e, 0xd9c49a], hediyelik: [0x8a2a22, 0x2c5a8c, 0xb0683a], atkiip: [0xab1f29, 0xe9e6de], atkici: [0xab1f29, 0xe9e6de], kofteci: [0x5f3420, 0xc98d4c, 0xb52a1c], engelcik: [0xe07a1c, 0xe8d23a], huni: [0xdd6a1c, 0xf2f1ec], filet: [0xf0f0ec, 0xd8b52a], baraj: [0xd8b52a, 0xb3222c], topkafes: [0xf2f1ec, 0x26282a], toplar: [0xf2f1ec, 0x26282a], calicit: [0x4b6632, 0x5e7a3d], gulkemer: [0xa3262c, 0xc98a92, 0x557038], cimbicme: [0x6d8a3e, 0xb5502c], caymasa: [0x9c2f14, 0xe2dccd, 0xb9bfc2], kedi: [0xfbf3da], baloncu: [0xa83a40, 0xc9a24a, 0x4a6f94], ortu: [0x8f8572, 0x6b543a, 0xb9b0a0], havuz: [0xc9dcdc, 0xeaf4f4, 0x9fbcbc], pano: [0x3a3d40, 0xcfc8ba],
    };
    this.sac(RENK[kind] ?? [0xcfc8ba, 0x9a9184], kind === 'karpuz' || kind === 'tezgah' || kind === 'havuz' ? 34 : 20, sim.x * dar(sim.s), 0.8, sim.s + 0.6);
    this.shake = 0.3;
    if (!kovala) return;
    this.kovalayanSil();
    const k = this.kisi(SAHIP[kind] ?? 'esnaf');
    k.root.position.set(sim.x * dar(sim.s), 0, -(sim.s - 5));
    this.scene.add(k.root, this.terlik);
    this.kovalayan = { k, h: new Hareket(k), t: 0, kacti: 0, iz: [], terlik: this.terlik };
  }

  /** Koşanın kemikleri (kosu.ts), yönü ve altındaki kilim */
  private kosPoz(sim: Sim, dt: number): void {
    const { root } = this.kosan!;
    const m = this.hareket;
    const hal = this.vitrin ? 'kos' : sim.over ? 'yoruldu' : sim.ucusT > 0 && this.ucusG > 0.12 ? 'uc' : sim.slideT > 0 ? 'kay' : sim.grounded ? 'kos' : 'hava';
    m.guncelle({ hal, hiz: this.vitrin ? 13 : sim.speed, vy: sim.vy, yan: this.lean, sepet: sim.sepetT > 0 && !this.vitrin }, dt);
    if (this.vitrin) {
      this.donus = Math.max(0, this.donus - dt * 1.6);
      root.position.set(m.p.x, m.p.y, 0);
      root.rotation.set(0, Math.PI + (this.portrait ? 0.1 : -0.24) + Math.sin(this.t * 0.5) * 0.07 - Math.PI * 2 * this.donus ** 3, 0);
    } else {
      root.position.set(m.p.x, m.p.y, 0);
      // Şerit değiştirirken gideceği yana döner ve yatar
      root.rotation.set(0, (Math.PI + (this.portrait ? 0.1 : -0.24)) * Math.max(0, this.gecis * 2 - 1) + this.lean * 1.25, hal === 'uc' ? 0 : this.lean * 0.8);
    }
    // Uçan kilim: binerken altına serilir, inince önden süzülüp gider
    const ucta = sim.ucusT > 0 && !sim.over;
    this.ucusG += ((ucta ? 1 : 0) - this.ucusG) * (1 - Math.exp(-dt * 5));
    this.kilimGit = ucta ? 0 : Math.min(1, this.kilimGit + dt * 1.1);
    const { kok, dalga } = this.kilim;
    kok.visible = this.kilimGit < 1 && !this.vitrin;
    if (kok.visible) {
      dalga(this.t);
      const g = this.kilimGit;
      kok.position.set(this.player.position.x, this.player.position.y + 0.02 + g * 2.5, this.player.position.z - g * g * 22);
      kok.rotation.set(THREE.MathUtils.clamp(ucta ? sim.vy * 0.05 : 0.25, -0.35, 0.35), this.lean * 1.2, this.lean * 1.5);
      kok.scale.setScalar(ucta ? Math.min(1, 0.25 + this.ucusG) : 1 - g * 0.6);
    }
  }

  private lekeler(sim: Sim): void {
    const m = new THREE.Matrix4();
    let n = 0;
    const koy = (x: number, s: number, w: number, l: number) => n < 64 && this.leke.setMatrixAt(n++, m.makeScale(w, 1, l).setPosition(x, 0.025, -s));
    for (const o of sim.obs) {
      const d = o.s - sim.s;
      if (d > -6 && d < 70 && o.bottom < 0.9 && o.kind !== 'havuz' && !o.hit) koy(o.x * dar(o.s), o.s, o.halfW * 3, o.halfL * 2.6 + 0.3);
    }
    for (const q of this.gezenler) if (q.s - sim.s < 30) koy(q.x, q.s, 1.1, 0.9);
    this.leke.count = n;
    this.leke.instanceMatrix.needsUpdate = true;
  }

  /** Su yolundan geçerken ayağın altından su sıçrar; havuzun kaynağı yaklaşınca duyulur (0–1) */
  private sicraS = 0;
  suSesi(s: number): number {
    const d = s - GULISTAN * PARCA - ORTA.ilk - ORTA.havuz;
    if (d < -30 || d > (ORTA.adet - 1) * ORTA.ara + 30) return 0;
    const n = Math.min(ORTA.adet - 1, Math.max(0, Math.round(d / ORTA.ara)));
    return 0.4 * Math.max(0, 1 - Math.abs(d - n * ORTA.ara) / 26);
  }
  private sicrat(sim: Sim): void {
    const d = sim.s - GULISTAN * PARCA - ORTA.ilk - ORTA.havuz;
    if (this.vitrin || !sim.grounded || Math.abs(sim.x) > 0.75 || d < -10 || d > ORTA.adet * ORTA.ara || Math.abs(sim.s - this.sicraS) < 1.1) return;
    const k = Math.abs(((d + ORTA.ara / 2) % ORTA.ara) - ORTA.ara / 2);
    if (Math.abs(k - YALAK_Q) > E.YALAK.boy / 2) return;
    this.sicraS = sim.s;
    this.sac([0xe6f1f4, 0xffffff, 0xb9d3da], 5, sim.x, 0.08, sim.s);
  }

  // -------------------------------------------------------------- Kare

  update(sim: Sim, dt: number): void {
    if (!this.hazir) return;
    this.t += dt;
    E.suZaman.value = this.t;
    const ilk = Math.max(0, Math.floor((sim.s - 20) / PARCA));
    let son = Math.floor((sim.s + UZAK) / PARCA);
    // Açık arazide daha uzak görünür
    while ((son + 1) * PARCA < sim.s + D.UZAK_G && GEZI.includes(sokakta((son + 1) * PARCA + 1).sokak.id)) son++;
    let degisti = false;
    for (const i of [...this.parcaV.keys()]) if (i < ilk || i > son) this.drop(i);
    for (let i = ilk; i <= son; i++)
      if (!this.parcaV.has(i)) {
        const h = this.hazirParca.get(i);
        if (h) this.scene.add(h.group);
        this.parcaV.set(i, h ?? this.parcaKur(i));
        degisti = true;
        // Uzaktakiler kare kare kurulur, takılma olmasın
        if (!this.yeni && i > ilk + 2) break;
      }
    if (this.kare++ % 6 === 0 || degisti) this.sec(sim);
    this.engeller(sim, dt);
    this.topla(sim);
    this.canlilar(sim, dt);
    if (this.leke.visible) this.lekeler(sim);
    this.sicrat(sim);

    // Koşan
    const pz = -sim.s;
    const px = sim.x * dar(sim.s);
    this.player.position.set(px, sim.y, pz);
    this.blob.position.set(px, (sim.ustte ? sim.y : 0) + 0.03, pz);
    this.lean += (-(sim.lane * LANE_W - sim.x) * 0.14 - this.lean) * (1 - Math.exp(-dt * 12));
    this.kosPoz(sim, dt);
    this.player.visible = sim.inv <= 0 || Math.floor(sim.inv * 12) % 2 === 0 || sim.over;
    this.kovala(sim, dt);
    // Güçler koşanın üstünde görünür: kolunda sepet
    for (const k of Object.values(this.kolSepet)) k.visible = false;
    if (sim.sepetT > 0) {
      const k = this.kolSepet[sepetYeri(sim.s)];
      k.visible = true;
      this.kosan!.uc('Onkol_L', 0.2, k.position);
      k.position.y -= 0.24;
      k.position.x -= 0.12;
    }
    if (sim.davulT > 0 && this.kare % 3 === 0) this.sac([0xffc53d, 0xe5263a, 0xffffff, 0x35b34a], 2, px, sim.y + 1.1, sim.s, 0.6);

    ST.zaman.value = this.t;
    if (this.kuruldu) this.gz.su.normalMap!.offset.set(Math.sin(this.t * 0.2) * 0.04, this.t * 0.035);
    E.suMat().normalMap!.offset.set(Math.sin(this.t * 0.3) * 0.05, this.t * 0.06);

    // Parçacıklar
    const m = new THREE.Matrix4();
    let n = 0;
    this.par.forEach((p, i) => {
      if (p.life > 0) {
        p.life -= dt;
        p.v.y -= 14 * dt;
        p.p.addScaledVector(p.v, dt);
        if (p.p.y < 0) p.life = 0;
      }
      const k = p.life > 0 ? 1 : 0;
      n += k;
      this.parM.setMatrixAt(i, m.makeRotationFromEuler(new THREE.Euler(p.life * 14, p.life * 9, 0)).scale(new THREE.Vector3(k, k, k)).setPosition(p.p));
    });
    this.parM.count = n ? this.par.length : 0;
    if (n) this.parM.instanceMatrix.needsUpdate = true;

    // Kamera
    const back = this.portrait ? 5.6 : 5.0;
    const up = this.portrait ? 3.15 : 2.75;
    this.camX += (px * 0.7 - this.camX) * (1 - Math.exp(-dt * 10));
    // Uçarken kamera kilimin arkasına iner, aşağıda sokak görünür
    this.camY += (sim.y * THREE.MathUtils.lerp(0.7, 0.56, this.ucusG) - this.camY) * (1 - Math.exp(-dt * 7));
    // Stadyumun etrafında kamera virajın içine bakar; geniş ekran zaten yanları görür
    const vr = this.vitrin ? viraj(-1) : viraj(sim.s);
    const bakis = (this.portrait ? 0.27 : 0.13) * vr.dis - (this.portrait ? 0.1 : 0.04) * vr.ic;
    this.camera.position.set(this.camX - Math.sin(bakis) * back, up + this.camY, pz + Math.cos(bakis) * back);
    if (this.shake > 0) {
      this.shake = Math.max(0, this.shake - dt);
      this.camera.position.x += (Math.random() - 0.5) * this.shake * 0.7;
      this.camera.position.y += (Math.random() - 0.5) * this.shake * 0.7;
    }
    this.camera.lookAt(this.camX + Math.sin(bakis) * 7, 1.75 + this.camY, pz - Math.cos(bakis) * 7);
    let fov = (this.portrait ? 70 : 58) + sim.tempo * 6 + (sim.davulT > 0 ? 6 : 0) + this.ucusG * 7;
    this.gecis = Math.max(0, this.gecis - dt * 1.5);
    if (this.vitrin || this.gecis > 0) {
      // Geniş ekranda koşan sağda, yazılar solda; dik ekranda ortada, dizden yukarısı görünür
      const [x, y, z, bx, by] = this.portrait ? [0, 1.22, 4.2, 0, 1.22] : [-0.72, 1.12, 3.3, -0.72, 1.12];
      const u = this.vitrin ? 1 : THREE.MathUtils.smoothstep(this.gecis, 0, 1);
      const bak = new THREE.Vector3(this.camX, 1.75 + this.camY, pz - 7).lerp(new THREE.Vector3(px + bx, by, pz), u);
      this.camera.position.lerp(new THREE.Vector3(px + x, y, pz + z), u);
      this.camera.lookAt(bak);
      this.camera.fov = fov = THREE.MathUtils.lerp(fov, 34, u);
      this.camera.updateProjectionMatrix();
    }
    if (Math.abs(fov - this.camera.fov) > 0.05) {
      this.camera.fov += (fov - this.camera.fov) * (1 - Math.exp(-dt * 4));
      this.camera.updateProjectionMatrix();
    }
    // Kapalı çarşıda güneş söner, tavan lambası gibi tepeden hafif ışık kalır
    const yer = sokakta(sim.s + 6);
    this.ic += ((yer.sokak.id === 'elma' && !this.vitrin ? 1 : 0) - this.ic) * (1 - Math.exp(-dt * 2.6));
    // Çarşıda brandaların altı loştur; güneş aralardan düşer
    this.los += ((yer.sokak.id === 'carsi' ? 1 : 0) - this.los) * (1 - Math.exp(-dt * 2));
    // Atatürk Bulvarı'nın sonuna doğru güneş batar, Turgut Özal'da akşamdır; Elma Sokağı'na girince yeniden gündüz
    const kala = yer.sokak.id === 'ozal' ? 0 : SOKAKLAR[yer.i + 1]?.id === 'ozal' ? yer.sokak.uzunluk - yer.q : 999;
    // İstiklal Parkı'nın başında gün doğar
    const ak = this.vitrin ? this.perde.ak * 0.7 : yer.sokak.id === 'istiklal' ? 1 - THREE.MathUtils.smoothstep(yer.q, 0, 130) : THREE.MathUtils.smoothstep(170 - kala, 0, 170);
    this.ak = this.yeni ? ak : this.ak + (ak - this.ak) * (1 - Math.exp(-dt * 2.6));
    const ilkKare = this.yeni;
    this.yeni = false;
    this.aksamIsigi(this.ak, this.gok, this.sun);
    this.sun.intensity += -2.2 * this.ic * (1 - this.ak) + 0.5 * this.los;
    this.gok.intensity += 0.5 * this.ic - 0.75 * this.los;
    const sis = this.scene.fog as THREE.Fog;
    sis.color.set(SIS).lerp(new THREE.Color(B.AKSAM_SIS), this.ak);
    // Açık arazide sis geriye çekilir, ufukta o yerin dağları belirir
    const acik = GEZI.includes(yer.sokak.id);
    const yakin = acik ? 1 : SOKAKLAR[yer.i + 1]?.id === 'istiklal' ? THREE.MathUtils.smoothstep(yer.q, yer.sokak.uzunluk - 240, yer.sokak.uzunluk - 40) : 0;
    this.dogal = ilkKare ? yakin : this.dogal + (yakin - this.dogal) * (1 - Math.exp(-dt * 2));
    sis.near = 55 + 55 * this.dogal;
    sis.far = 245 + 365 * this.dogal;
    if (this.kuruldu) for (const id of Object.keys(this.ufuk) as D.UfukYeri[]) {
      const h = this.ufuk[id];
      const o = (id === (acik ? D.ufukYeri(yer.sokak.id as D.Yer) : 'istiklal') ? this.dogal : 0) * (1 - 0.75 * this.ak);
      h.material.opacity = ilkKare ? o : h.material.opacity + (o - h.material.opacity) * (1 - Math.exp(-dt * 1.2));
      h.visible = h.material.opacity > 0.01;
      h.position.set(this.camX, 0, pz);
      h.rotation.y = vr.yon;
    }
    this.scene.environmentIntensity = CEVRE - 0.3 * this.ak;
    // Telefonda çarşının yeri fazla koyu kalmasın
    this.gokIsik.intensity = this.scene.environmentIntensity + 0.3 * this.los;
    for (const m of this.parlak) m.envMapIntensity = this.scene.environmentIntensity * GOK_KAT;
    this.kubbe.visible = this.ak > 0.002;
    this.kubbe.material.uniforms.ak.value = this.ak;
    this.kubbe.position.set(this.camX, 0, pz);
    this.tabela.emissiveIntensity = 0.1 + 0.65 * this.ak;
    // Işıksız çizilen uzak görünüşler de akşamla kararır
    if (HAFIF) {
      this.kabartma.get('sokak')!.mat.color.setScalar(KABARTMA.sokak.kat * (1 - 0.35 * this.ak));
      this.kabartma.get('ata')?.mat.color.setScalar(KABARTMA.ata.kat * (1 - 0.68 * this.ak));
    } else {
      this.uzakMat.color.setScalar(1 - 0.35 * this.ak);
      this.uzakCarsi.color.setScalar(1 - 0.35 * this.ak);
    }
    this.reklam.emissiveIntensity = 0.18 + 0.75 * this.ak;
    this.pano.emissiveIntensity = 0.3 + 0.6 * this.ak;
    if (this.kuruldu) this.sonrakiler(sim);
    this.sun.target.position.set(this.camX, 0, pz - 9);
    this.sun.position.copy(this.sun.target.position).add(new THREE.Vector3(11 - 9 * this.ic, 42, 17 - 14 * this.ic).applyAxisAngle(this.camera.up, vr.yon));
    this.scene.backgroundRotation.y = vr.yon;
    this.camera.projectionMatrix.elements[3] = this.bukum = vr.k;
    this.bakis = bakis;
    if (this.vitrin) this.perde.guncelle(dt, this.camera.aspect);
  }

  /** Oyun açıldıktan sonra yüklenen yerlerin her karede değişen şeyleri */
  private sonrakiler(sim: Sim): void {
    this.aTabela.emissiveIntensity = 0.1 + 0.65 * this.ak;
    if (!HAFIF) this.uzakApt.color.setScalar(1 - 0.68 * this.ak);
    this.yolReklam.emissiveIntensity = 0.18 + 0.7 * this.ak;
    this.tasitIsik.color.setScalar(0.82 + 0.45 * this.ak);
    for (const { m, gunduz, guc } of this.gececi) m.color.setScalar(gunduz + (guc - gunduz) * this.ak);
    // Dörtyol: bir sonraki turun yerine taşınır
    const dy = Math.ceil((sim.s - 60 - this.ozalBas - DORTYOL.q) / DONGU) * DONGU + this.ozalBas + DORTYOL.q;
    this.fiskiyeS = dy;
    this.dortyol.kok.position.set(DORTYOL.x, 0, -dy);
    this.dortyol.kok.visible = dy - sim.s < UZAK;
    if (this.dortyol.kok.visible) this.dortyol.guncelle(this.t, this.ak, this.renderer.domElement.height / (2 * Math.tan((this.camera.fov * Math.PI) / 360)));
    for (const { m, c } of this.isiklar) {
      m.color.copy(c).multiplyScalar(this.ak);
      m.visible = this.ak > 0.004; // gündüz sönük ışık çizilmez
    }
    this.gecit.color.setScalar(1 - 0.72 * this.ak);
    this.trafik(sim);
    this.pompa(sim);
    this.tekneler(sim);
  }

  private cizK = 0;
  /** bos: koşu durmuşken (menü, duraklatma, yol beklenirken) arkadaki hazırlığa daha çok süre ayrılır */
  render(bos = false): void {
    if (!this.hazir) return;
    // Çarpınca yanıp sönerken durulursa koşan görünmez kalmasın
    if (bos) this.player.visible = true;
    // Koşarken iki karede bir kısa bir iş yapılır, oyun akıcı kalır; bulvara az kaldıysa ya da koşu durmuşsa hızlanır
    const acele = bos || this.player.position.z < -ILK_YOL / 2;
    const is = this.tam || (!acele && this.cizK % 2) ? 0 : this.calis(bos ? 20 : acele ? 4 : 2);
    // Telefonda gölge iki karede bir yenilenir
    if (HAFIF) this.renderer.shadowMap.needsUpdate = KALITE[this.kalite][1] && this.cizK % 2 === 0;
    this.cizK++;
    if (this.vitrin && this.perde.dolu) this.perdeCiz();
    else this.renderer.render(this.scene, this.camera);
    this.kaliteOlc(is > 0);
  }

  /** Görüntü ayarı: 0 en iyi. Ekran çözünürlüğü üst sınırı ve gölge */
  private kalite = 0;
  private kaliteKur(k: number): void {
    this.kalite = Math.min(KALITE.length - 1, k);
    const [oran, golge] = KALITE[this.kalite];
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, oran));
    // Koşarken ışığın gölgesini kapatmak bütün çizim programlarını yeniden derletir, oyun donar.
    // O yüzden koşuda gölge yalnız söner; ışıktan bir sonraki açılışta çıkar
    if (!this.hazir) this.sun.castShadow = golge;
    this.sun.shadow.intensity = golge ? 1 : 0;
    // Gölge yokken engeller ve insanlar havada durmasın: altlarına yumuşak koyu leke konur
    this.leke.visible = !golge;
  }
  /** Bir karenin gerçek süresi (ms): ekran kartının bitirmesi beklenir, ekranın 30 ya da 60 kareye kilidi ölçüyü bozmaz */
  private kareSuresi(n: number): number {
    const gl = this.renderer.getContext();
    const px = new Uint8Array(4);
    const l: number[] = [];
    for (let i = 0; i < n; i++) {
      const t = performance.now();
      this.renderer.shadowMap.needsUpdate = KALITE[this.kalite][1];
      this.renderer.render(this.scene, this.camera);
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      l.push(performance.now() - t);
    }
    return l.sort((a, b) => a - b)[n >> 1];
  }
  private kaliteOku(): number {
    try {
      return Number(localStorage.getItem('bk2_kalite2') ?? -1);
    } catch {
      return -1;
    }
  }
  private kaliteYaz(k = this.kalite): void {
    try {
      localStorage.setItem('bk2_kalite2', String(k));
    } catch {}
  }
  /** Telefon ilk açılışta gücünü ölçer ve ayarını ona göre seçer; sonraki açılışlar aynı ayarla başlar */
  private kaliteSec(): void {
    const k = this.kaliteOku();
    if (k >= 0) return this.kaliteKur(k);
    this.hazir = true;
    this.update(new Sim(1), 1 / 60);
    this.hazir = false;
    this.kareSuresi(2);
    // Bulvarlar Elma Sokağı'ndan ağırdır, telefon da ısındıkça yavaşlar: 16 ms'lik karenin yarısı boş kalsın
    let t = this.kareSuresi(5);
    if (t < 6) return this.kaliteYaz(t < 4 ? 0 : 1);
    while (t > 8.5 && this.kalite < KALITE.length - 1) {
      const once = this.kalite;
      this.kaliteKur(once + 1);
      this.kareSuresi(1);
      const y = this.kareSuresi(3);
      // Çözünürlük düşünce hızlanmıyorsa yavaş olan ekran kartı değil işlemcidir: görüntüyü boşuna bozma
      if (y > t * 0.9) {
        this.kaliteKur(once);
        break;
      }
      t = y;
    }
    this.kaliteYaz();
  }

  private olcT = 0;
  private olcN = 0;
  private olcS = 0;
  private olcBitti = false;
  /** Son hafiflemeden önceki gerçek kare süresi */
  private olcOnce = 0;
  /** Koşarken 45 karenin altına düşerse bir basamak hafifler */
  private kaliteOlc(mesgul: boolean): void {
    const n = performance.now();
    const d = n - this.olcS;
    this.olcS = n;
    if (mesgul || d > 400 || this.vitrin || this.olcBitti || document.hidden) return; // hazırlıkta, arka planda ya da duraklamada ölçme
    this.olcT += d;
    // Çok yavaşsa 90 kare beklemez
    if (++this.olcN < 90 && !(this.olcN >= 20 && this.olcT > 1600)) return;
    const ort = this.olcT / this.olcN;
    this.olcT = this.olcN = 0;
    if (ort < 22) return;
    // Kare aslında çabuk çiziliyorsa ekran 30 kareye kilitlidir (pil tasarrufu); görüntüyü boşuna düşürme
    const sure = this.kareSuresi(3);
    // Son basamak hızlandırmadıysa yavaş olan işlemcidir: görüntü geri gelir
    const bosuna = this.olcOnce > 0 && sure > this.olcOnce * 0.92;
    if (bosuna || this.kalite === KALITE.length - 1 || sure < 9) {
      if (bosuna) {
        this.kaliteKur(this.kalite - 1);
        this.kaliteYaz();
      }
      this.olcBitti = true;
      return;
    }
    this.olcOnce = sure;
    this.kaliteKur(this.kalite + 1);
    this.kaliteYaz();
  }

  /** Hangi parça kaç üçgen çiziyor (hata ayıklama) */
  get dokum(): Record<string, number> {
    const r: Record<string, number> = {};
    for (const [ad, s] of this.suruler) if (s.n) r[`${ad}×${s.n}`] = s.ucgen;
    return r;
  }

  get info(): { cizim: number; ucgen: number } {
    return { cizim: this.renderer.info.render.calls, ucgen: this.renderer.info.render.triangles };
  }
}
