/**
 * Batıraman Yolu ve şehir stadyumu. İkisi tek düzlüktür: yer içi ölçü t = yolun başından ileri (yol 0–300, stadyum 300–1200).
 * Çevre yolu CATAL'da sola kıvrılır; koşan düz gidip sağda kalan stadyumun duvarı boyunca etrafını dolanır (viraj: kivrim.ts),
 * kapıdan girer, tribünün önündeki pistte bir tur atar, sahayı geçip karşı tünelden çıkar. Stadyum: beyaz çatı, dışında eğik direkler,
 * kırmızı koltuklar, projektörler. Koşanın hiç görmediği yüzler (arka cephe, girişin üstündeki tribün) yapılmaz.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { boya, doku, kutu, silindir } from './gezi.ts';
import type { Ekle, GeziMat, Koy } from './gezi.ts';
import { CATAL, PIST, STAT, mulberry32 } from './sim.ts';

type G = THREE.BufferGeometry;
type N3 = [number, number, number];
type UV = [number, number, number, number];
const HEP: [number, number] = [-99, 480];
const SANS = "'Segoe UI', Arial, sans-serif";

/** Saha duvarının sol ve sağ yeri, sahanın ortası ve yarı eni. Orta, yolun sağındadır: kaleler koşunun yanında kalır */
const S = { sol: -27, sag: 51, orta: 12.5, en: 34, q0: PIST + 9, q1: STAT.ic1 - 10 };
/** Pist: sol ve sağ kenarı, sekiz kulvar; sağında yakın tribünün duvarı */
const P8 = { sol: -4.9, sag: 7.42, duvar: 11.2 };
/** Etrafı dolanılan dış duvar: yolun sağında, yolun başından kapının cephesine kadar */
const DUVAR = { x: 11.5, q0: 34 };
/** Tribün: sıra sayısı, sıranın derinliği ve yükselişi, ilk sıranın yüksekliği */
const T = { n: 22, d: 0.8, h: 0.45, y: 1.3 };
/** Tünelin yarı eni ve yüksekliği; tribünün altında tamamen kapandığı derinlik */
const TU = { en: 5.2, h: 5.6, d: 8.8 };
const CATI = { d0: 3.5, d1: 31, h0: 15.3, h1: 14 };

/** Tribünün ve bayrakların saati (sn) */
export const zaman = { value: 0 };

// ------------------------------------------------------------------ Yüzey yazıcısı
class Yuzey {
  /** Virajda uzun yüzler boyuna dilimlenir (bkz. dilimle) */
  constructor(private dilim = false) {}
  p: number[] = [];
  n: number[] = [];
  c: number[] = [];
  u: number[] = [];
  /** Dört köşe sırayla dolaşılır; yüz n yönüne bakar */
  dort(k: [N3, N3, N3, N3], n: N3, renk: THREE.Color, g = 1, uv: UV = [0, 0, 0, 0]): this {
    if (this.dilim) {
      // Boyuna uzanan kenar çifti: 0→1 ile 3→2 ya da 0→3 ile 1→2
      const [e, f] = [k[1][2] - k[0][2], k[3][2] - k[0][2]];
      const en = Math.abs(e) >= Math.abs(f);
      const [z0, z1] = [k[0][2], en ? k[1][2] : k[3][2]];
      if (Math.abs(z1 - z0) > DILIM) {
        const F = [0];
        const y = Math.sign(z1 - z0);
        for (let z = y > 0 ? (Math.floor(z0 / DILIM + 1e-6) + 1) * DILIM : (Math.ceil(z0 / DILIM - 1e-6) - 1) * DILIM; y * (z1 - z) > 1e-4; z += y * DILIM) F.push((z - z0) / (z1 - z0));
        F.push(1);
        const ara = (p: N3, q: N3, o: number): N3 => [p[0] + (q[0] - p[0]) * o, p[1] + (q[1] - p[1]) * o, p[2] + (q[2] - p[2]) * o];
        this.dilim = false;
        for (let i = 0; i < F.length - 1; i++) {
          const [a, b] = [F[i], F[i + 1]];
          const [U, V] = [(o: number) => uv[0] + (uv[2] - uv[0]) * o, (o: number) => uv[1] + (uv[3] - uv[1]) * o];
          if (en) this.dort([ara(k[0], k[1], a), ara(k[0], k[1], b), ara(k[3], k[2], b), ara(k[3], k[2], a)], n, renk, g, [U(a), uv[1], U(b), uv[3]]);
          else this.dort([ara(k[0], k[3], a), ara(k[1], k[2], a), ara(k[1], k[2], b), ara(k[0], k[3], b)], n, renk, g, [uv[0], V(a), uv[2], V(b)]);
        }
        this.dilim = true;
        return this;
      }
    }
    const [a, b, c] = k;
    const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const yon = (e1[1] * e2[2] - e1[2] * e2[1]) * n[0] + (e1[2] * e2[0] - e1[0] * e2[2]) * n[1] + (e1[0] * e2[1] - e1[1] * e2[0]) * n[2];
    const U = [[uv[0], uv[1]], [uv[2], uv[1]], [uv[2], uv[3]], [uv[0], uv[3]]];
    for (const i of yon >= 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) {
      this.p.push(k[i][0], k[i][1], k[i][2]);
      this.n.push(n[0], n[1], n[2]);
      this.c.push(renk.r * g, renk.g * g, renk.b * g);
      this.u.push(U[i][0], U[i][1]);
    }
    return this;
  }
  get dolu(): boolean {
    return this.p.length > 0;
  }
  geo(): G {
    const g = new THREE.BufferGeometry();
    for (const [ad, l, k] of [['position', this.p, 3], ['normal', this.n, 3], ['color', this.c, 3], ['uv', this.u, 2]] as const) g.setAttribute(ad, new THREE.BufferAttribute(new Float32Array(l), k));
    return g;
  }
}
const C = (h: number) => new THREE.Color(h);
const R = {
  beton: C(0x9b9890), koltuk: C(0x94222b), koltukK: C(0x64161c), beyaz: C(0xe6e5e0), gri: C(0xb4b5b3), koyu: C(0x3b3f42), cati: C(0x7d8580), cam: C(0x33444e), kirmizi: C(0x80242b), sari: C(0xc9a32e), lamba: C(0xfff6e0),
  cim: C(0x4e6c3b), cim2: C(0x627f48), cimK: C(0x4b6338), hali: C(0x3d5c3c), cizgi: C(0xf0f1ea), pist: C(0x7a3a2b),
};

/** Virajda görüntü köşe köşe bükülür (kivrim.ts): uzun üçgenler boyuna 6 m'lik dilimlere bölünür ki yüzey düz kalıp yanındakini kesmesin */
const DILIM = 6;
function dilimle(g: G): G {
  const A = Object.entries(g.attributes) as [string, THREE.BufferAttribute][];
  const poz = g.getAttribute('position').array;
  const n = g.index ? g.index.count : poz.length / 3;
  const ix = (i: number) => (g.index ? g.index.getX(i) : i);
  // Her köşenin bütün değerleri art arda durur; kesilen kenarda hepsi birlikte ortalanır
  const B = A.reduce((s, [, a]) => s + a.itemSize, 0);
  const Zi = A.slice(0, A.findIndex(([ad]) => ad === 'position')).reduce((s, [, a]) => s + a.itemSize, 2);
  const cik: number[] = [];
  const nokta = (i: number, l: number[]) => {
    for (const [, a] of A) for (let k = 0; k < a.itemSize; k++) l.push(a.array[i * a.itemSize + k]);
  };
  const kes = (l: number[], z: number, alt: boolean): number[] => {
    const r: number[] = [];
    for (let i = 0; i < l.length; i += B) {
      const j = (i + B) % l.length;
      const [a, b] = [l[i + Zi] - z, l[j + Zi] - z];
      if (alt ? a <= 1e-6 : a >= -1e-6) for (let k = 0; k < B; k++) r.push(l[i + k]);
      if ((a > 1e-6 && b < -1e-6) || (a < -1e-6 && b > 1e-6)) for (let k = 0; k < B; k++) r.push(l[i + k] + ((l[j + k] - l[i + k]) * a) / (a - b));
    }
    return r;
  };
  const yaz = (l: number[]) => {
    for (let i = B; i < l.length - B; i += B) for (const o of [0, i, i + B]) for (let k = 0; k < B; k++) cik.push(l[o + k]);
  };
  for (let t = 0; t < n; t += 3) {
    const [a, b, c] = [ix(t), ix(t + 1), ix(t + 2)];
    const [z0, z1] = [Math.min(poz[a * 3 + 2], poz[b * 3 + 2], poz[c * 3 + 2]), Math.max(poz[a * 3 + 2], poz[b * 3 + 2], poz[c * 3 + 2])];
    if (z1 - z0 <= DILIM) {
      for (const i of [a, b, c]) nokta(i, cik);
      continue;
    }
    let kalan: number[] = [];
    for (const i of [a, b, c]) nokta(i, kalan);
    for (let z = (Math.floor(z0 / DILIM) + 1) * DILIM; z < z1 - 1e-6 && kalan.length > 2 * B; z += DILIM) {
      yaz(kes(kalan, z, true));
      kalan = kes(kalan, z, false);
    }
    yaz(kalan);
  }
  const say = cik.length / B;
  const r = new THREE.BufferGeometry();
  let bas = 0;
  for (const [ad, a] of A) {
    const d = new Float32Array(say * a.itemSize);
    for (let i = 0; i < say; i++) for (let k = 0; k < a.itemSize; k++) d[i * a.itemSize + k] = cik[i * B + bas + k];
    r.setAttribute(ad, new THREE.BufferAttribute(d, a.itemSize));
    bas += a.itemSize;
  }
  return r;
}
/** Bu 100 metre virajdan görünür mü: pistten bakınca ilerideki sahanın tribünleri de bükülür */
const virajda = (sira: number) => sira * 100 < PIST + 230;

// ------------------------------------------------------------------ Dokular
const px = (x: number, y: number, w: number, h: number): UV => [x / 2048, 1 - (y + h) / 1024, (x + w) / 2048, 1 - y / 1024];
export const YAZI = {
  ad: px(0, 0, 2048, 168), yol: px(0, 172, 1022, 126), saha: px(1026, 172, 1022, 126), duvar: px(0, 302, 1022, 156), duvar2: px(1026, 302, 1022, 156),
  pano: [0, 1, 2, 3, 4, 5].map((i) => px((i % 2) * 1026, 462 + (i >> 1) * 126, 1022, 122)),
  cizgili: px(2, 844, 380, 176), pankart: px(386, 844, 700, 176), kofte: px(1090, 844, 470, 86), atki: px(1090, 934, 470, 86), bayrak: px(1564, 844, 240, 176), bez: px(1808, 844, 238, 176),
};
/** Uçan yarasa: taraftar grubu Yarasalar'ın işareti (kanat açıklığı 2) */
export const YARASA: [number, number][] = (() => {
  const y: [number, number][] = [[0.04, 0.2], [0.07, 0.38], [0.14, 0.22], [0.17, 0.06], [0.34, 0.16], [0.52, 0.4], [0.74, 0.36], [0.92, 0.16], [1, -0.14], [0.85, -0.04], [0.72, -0.22], [0.58, -0.08], [0.43, -0.3], [0.3, -0.12], [0.16, -0.24], [0.07, -0.46]];
  return [...y, ...y.map(([a, b]): [number, number] => [-a, b]).reverse()];
})();
const yarasaCiz = (c: CanvasRenderingContext2D, x: number, y: number, r: number, renk: string) => {
  c.fillStyle = renk;
  c.beginPath();
  for (const [a, b] of YARASA) c.lineTo(x + a * r, y - b * r);
  c.fill();
};
const yp = (x: number, y: number, w: number, h: number): UV => [x / 1024, 1 - (y + h) / 512, (x + w) / 1024, 1 - y / 512];
const YAR = { buyuk: yp(0, 0, 1024, 250), ince: yp(0, 254, 1024, 130), bayrak: yp(0, 388, 180, 122), bayrak2: yp(184, 388, 180, 122) };
/** Yarasalar'ın bez pankartları ve bayrakları: elle boyanmış, siyah-kırmızı-beyaz */
const yarasaDokusu = (aniso: number) => {
  const t = doku('yarasa', 1024, 512, aniso, (c, Q) => {
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineJoin = 'round';
    /** Bezin kırışığı ve boyanın lekesi */
    const bez = (x: number, y: number, w: number, h: number) => {
      for (let i = 0; i < w / 34; i++) {
        const [X, G] = [x + Q() * w, 14 + Q() * 34];
        const g = c.createLinearGradient(X - G, 0, X + G, 0);
        const k = Q() < 0.55 ? '0,0,0' : '255,255,255';
        g.addColorStop(0, `rgba(${k},0)`);
        g.addColorStop(0.5, `rgba(${k},${k[0] === '0' ? 0.2 : 0.09})`);
        g.addColorStop(1, `rgba(${k},0)`);
        c.fillStyle = g;
        c.fillRect(Math.max(x, X - G), y, Math.min(x + w, X + G) - Math.max(x, X - G), h);
      }
    };
    c.fillStyle = '#131316';
    c.fillRect(0, 0, 1024, 250);
    c.fillStyle = '#b01f2a';
    c.fillRect(0, 0, 1024, 20);
    c.fillRect(0, 230, 1024, 20);
    for (const x of [92, 932]) yarasaCiz(c, x, 122, 82, '#c8232e');
    c.font = `900 150px ${SANS}`;
    c.strokeStyle = '#c8232e';
    c.lineWidth = 16;
    c.strokeText('YARASALAR', 512, 132, 660);
    c.fillStyle = '#f6f3ec';
    c.fillText('YARASALAR', 512, 132, 660);
    bez(0, 0, 1024, 250);
    c.fillStyle = '#efece4';
    c.fillRect(0, 254, 1024, 130);
    c.fillStyle = '#b01f2a';
    c.font = `900 92px ${SANS}`;
    c.fillText('YARASALAR BURADA', 512, 324, 800);
    for (const x of [58, 966]) yarasaCiz(c, x, 320, 48, '#17171a');
    bez(0, 254, 1024, 130);
    for (const [x, z, y] of [[0, '#131316', '#f1eee6'], [184, '#b01f2a', '#131316']] as const) {
      c.fillStyle = z;
      c.fillRect(x, 388, 180, 122);
      yarasaCiz(c, x + 90, 448, 72, y);
    }
  });
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
};

/** Stadyumun bütün yazıları; reklamlar uydurmadır, işletme gelince yalnız burası değişir. Kulüp adı ve arması yoktur */
const yaziDokusu = (aniso: number) => {
  const t = doku('stat', 2048, 1024, aniso, (c) => {
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const goz = (uv: UV, zemin: string, yazi: string, renk: string, boy: number, alt?: string) => {
      const [x, y, w, h] = [uv[0] * 2048, (1 - uv[3]) * 1024, (uv[2] - uv[0]) * 2048, (uv[3] - uv[1]) * 1024];
      c.fillStyle = zemin;
      c.fillRect(x, y, w, h);
      c.fillStyle = renk;
      c.font = `900 ${boy}px ${SANS}`;
      c.fillText(yazi, x + w / 2, y + h * (alt ? 0.4 : 0.54), w * 0.94);
      if (alt) {
        c.font = `600 ${boy * 0.34}px ${SANS}`;
        c.fillText(alt, x + w / 2, y + h * 0.82, w * 0.9);
      }
    };
    goz(YAZI.ad, '#a51f28', 'BATMAN  ŞEHİR  STADI', '#ffffff', 142);
    goz(YAZI.yol, '#a51f28', 'YOLUN AÇIK OLSUN', '#ffffff', 96);
    goz(YAZI.saha, '#8f1c25', 'SAHAYA ÇIKIŞ', '#ffffff', 100);
    goz(YAZI.duvar, '#a51f28', 'HAYDİ BATMAN!', '#ffffff', 128);
    goz(YAZI.duvar2, '#efece4', 'BİR ŞEHİR, BİR SEVDA', '#a51f28', 96);
    ([['#12324a', 'RAMAN NAKLİYAT', '#ffffff'], ['#f3e3c0', 'TAVŞAN KANI ÇAY', '#8a1f14'], ['#0f1012', 'REKLAMIN BURADA', '#ffc93c'], ['#1f5a36', 'BAĞ BAHÇE MANAV', '#fff6da'], ['#e9e6df', 'SPOR DOSTLUKTUR', '#1d2a3c'], ['#a51f28', 'ELMA SOKAĞI PEYNİRCİSİ', '#ffffff']] as const).forEach(([z, y, r], i) => goz(YAZI.pano[i], z, y, r, 84));
    const cizgi = (uv: UV, n: number, dik: boolean) => {
      const [x, y, w, h] = [uv[0] * 2048, (1 - uv[3]) * 1024, (uv[2] - uv[0]) * 2048, (uv[3] - uv[1]) * 1024];
      for (let i = 0; i < n; i++) {
        c.fillStyle = i % 2 ? '#f0ede6' : '#b01f2a';
        if (dik) c.fillRect(x + (i * w) / n, y, w / n + 1, h);
        else c.fillRect(x, y + (i * h) / n, w, h / n + 1);
      }
    };
    cizgi(YAZI.cizgili, 5, false);
    cizgi(YAZI.bez, 7, true);
    goz(YAZI.bayrak, '#b01f2a', '72', '#ffffff', 150);
    goz(YAZI.pankart, '#efece4', 'ON İKİNCİ ADAM', '#a51f28', 92, 'HEP DESTEK, TAM DESTEK');
    goz(YAZI.kofte, '#7a2412', 'KÖFTE EKMEK', '#ffe2ae', 66);
    goz(YAZI.atki, '#a51f28', 'ATKI · BAYRAK', '#ffffff', 60);
  });
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
};
/** Çevre yolunun baş üstü levhası */
const levhaDokusu = (aniso: number) =>
  doku('stat_levha', 1024, 256, aniso, (c) => {
    c.fillStyle = '#1b4f9c';
    c.fillRect(0, 0, 1024, 256);
    c.strokeStyle = '#f4f4f0';
    c.lineWidth = 7;
    for (const x of [8, 520]) c.strokeRect(x, 8, 496, 240);
    c.fillStyle = '#f4f4f0';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `800 66px ${SANS}`;
    c.fillText('DİYARBAKIR', 256, 70, 460);
    c.fillText('ŞEHİR STADI', 768, 70, 460);
    const ok = (x: number, a: number) => {
      c.save();
      c.translate(x, 178);
      c.rotate(a);
      c.fillRect(-9, -26, 18, 74);
      c.beginPath();
      c.moveTo(-32, -18);
      c.lineTo(0, -58);
      c.lineTo(32, -18);
      c.fill();
      c.restore();
    };
    ok(256, -0.8);
    ok(768, 0);
  });

/** Tribün şeridi: 20.48 m; altı kalabalık, bir beyaz, bir kırmızı karton sırası. Her sıra 1.28 m */
const seyirciDokusu = (aniso: number) => {
  const t = doku('seyirci', 2048, 1024, aniso, (c, Q) => {
    const W = 2048;
    const sec = <X,>(l: readonly X[]): X => l[Math.floor(Q() * l.length)];
    const TEN = ['#c99a78', '#b98663', '#d6ab8a', '#a87451', '#c08e6c'];
    const SAC = ['#15110f', '#1d1714', '#2a211c', '#0f0e0e', '#4a4744', '#8b8883'];
    // Fotoğraftaki tribün: çoğu beyaz, siyah, koyu; araya kırmızı forma karışır
    const UST = ['#e4e2dc', '#d8d6d0', '#efede8', '#1c1d20', '#26282c', '#17181a', '#a51f28', '#b3242e', '#8f1a22', '#a51f28', '#2c3a52', '#3d4a3c', '#77797c', '#4a4f57', '#b7a98c', '#5b2a2c'];
    const kisi = (x: number, Y: number, kart: string | null) => {
      const b = 0.92 + Q() * 0.16;
      const y = Y + 44 + Q() * 7;
      const ten = sec(TEN);
      const ust = sec(UST);
      const g = c.createLinearGradient(x - 22, 0, x + 22, 0);
      // Omuzlar ve gövde: sağdan gelen ışık
      c.fillStyle = ust;
      c.beginPath();
      c.moveTo(x - 21 * b, Y + 128);
      c.lineTo(x - 22 * b, y + 30);
      c.quadraticCurveTo(x - 20 * b, y + 17, x - 7, y + 14);
      c.lineTo(x + 7, y + 14);
      c.quadraticCurveTo(x + 20 * b, y + 17, x + 22 * b, y + 30);
      c.lineTo(x + 21 * b, Y + 128);
      c.fill();
      g.addColorStop(0, 'rgba(0,0,0,.34)');
      g.addColorStop(0.6, 'rgba(0,0,0,0)');
      g.addColorStop(1, 'rgba(255,255,255,.12)');
      c.fillStyle = g;
      c.fillRect(x - 21 * b, y + 18, 42 * b, 128 - (y + 18 - Y));
      if (Q() < 0.24 && !kart) {
        // Boyunda kırmızı atkı: ucu siyah çubuklu, beyaz püsküllü
        c.fillStyle = '#c01f28';
        c.fillRect(x - 12, y + 12, 24, 9);
        c.fillRect(x + 2, y + 18, 11, 34);
        c.fillStyle = '#17171a';
        for (const k of [2, 6, 10]) c.fillRect(x + k, y + 38, 2.4, 12);
        c.fillStyle = '#f4f1ea';
        c.fillRect(x + 4, y + 25, 7, 7);
        c.fillRect(x + 2, y + 51, 11, 5);
      }
      // Bir kısmı 72 atkısını başının üstünde gerer
      const gerer = !kart && Q() < 0.085;
      const kol = gerer || (!kart && Q() < 0.3);
      if (kol || kart) {
        // Kalkan kollar
        c.strokeStyle = ust;
        c.lineWidth = 9;
        c.lineCap = 'round';
        for (const s of kart || gerer || Q() < 0.6 ? [-1, 1] : [1]) {
          const [ex, ey] = [x + s * (kart ? 20 : 20 + Q() * 9), y - (kart ? 14 : 12 + Q() * 16)];
          c.strokeStyle = ust;
          c.beginPath();
          c.moveTo(x + s * 18, y + 24);
          c.lineTo(x + s * 25, y + 8);
          c.stroke();
          c.strokeStyle = ten;
          c.lineWidth = 7;
          c.beginPath();
          c.moveTo(x + s * 25, y + 8);
          c.lineTo(ex, ey);
          c.stroke();
        }
      } else {
        // Kucakta ya da alkışta eller
        c.fillStyle = ten;
        c.beginPath();
        c.ellipse(x + (Q() - 0.5) * 8, y + 52, 10, 6, 0, 0, 7);
        c.fill();
      }
      c.fillStyle = ten;
      c.fillRect(x - 4.5, y + 6, 9, 11);
      c.beginPath();
      c.ellipse(x, y - 2, 9, 12, 0, 0, 7);
      c.fill();
      c.fillStyle = 'rgba(40,18,8,.28)';
      c.beginPath();
      c.ellipse(x - 4, y + 1, 5, 10, 0, 0, 7);
      c.fill();
      // Saç, şapka ya da başörtüsü; bir kısmı sakallı
      const h = Q();
      if (h < 0.1) {
        c.fillStyle = sec(['#d9d3c6', '#5c2a36', '#2f3d52', '#8d8578']);
        c.beginPath();
        c.ellipse(x, y - 2, 12, 15, 0, 0, 7);
        c.fill();
        c.fillStyle = ten;
        c.beginPath();
        c.ellipse(x + 1, y, 7, 9, 0, 0, 7);
        c.fill();
      } else {
        c.fillStyle = h < 0.2 ? sec(['#a51f28', '#e4e2dc', '#1c1d20']) : sec(SAC);
        c.beginPath();
        c.ellipse(x, y - 7, 9.8, 8.6, 0, Math.PI, 0);
        c.fill();
        c.fillRect(x - 9.6, y - 8, 3, 7);
        if (h > 0.5) {
          c.globalAlpha = 0.62;
          c.beginPath();
          c.ellipse(x, y + 5, 7.5, 5.5, 0, 0, Math.PI);
          c.fill();
          c.globalAlpha = 1;
        }
      }
      if (gerer) {
        c.fillStyle = '#c01f28';
        c.fillRect(x - 27, y - 34, 54, 15);
        for (const s of [-1, 1]) {
          c.fillRect(x + s * 26 - 5, y - 34, 10, 30);
          c.fillStyle = '#17171a';
          c.fillRect(x + s * 26 - 5, y - 12, 10, 8);
          c.fillStyle = '#c01f28';
        }
        c.fillStyle = '#f4f1ea';
        c.font = `900 14px ${SANS}`;
        c.textAlign = 'center';
        c.fillText('72', x, y - 21.5);
      }
      c.fillStyle = 'rgba(20,10,6,.75)';
      c.fillRect(x - 4.5, y - 2, 2.6, 2);
      c.fillRect(x + 2.6, y - 2, 2.6, 2);
      if (kart) {
        c.save();
        c.translate(x, y - 14 + Q() * 4);
        c.rotate((Q() - 0.5) * 0.12);
        c.fillStyle = kart;
        c.fillRect(-25.5, -26, 51, 46);
        c.fillStyle = `rgba(0,0,0,${Q() * 0.13})`;
        c.fillRect(-25.5, -26, 51, 46);
        c.fillStyle = 'rgba(0,0,0,.2)';
        c.fillRect(-25.5, 17, 51, 3);
        c.restore();
      }
    };
    c.clearRect(0, 0, W, 1024);
    for (let j = 0; j < 8; j++) {
      const n = 39;
      const Y = j * 128;
      c.save();
      c.beginPath();
      c.rect(0, Y + 1, W, 126);
      c.clip();
      for (let i = 0; i < n; i++) {
        if (j < 6 && Q() < 0.1) continue;
        const x = ((i + 0.5) * W) / n + (Q() - 0.5) * 12;
        kisi(x, Y, j === 6 ? '#efece4' : j === 7 ? '#ab1f29' : null);
      }
      c.restore();
    }
  });
  t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
};
/** Kale ve antrenman filesi */
let fileM: THREE.MeshLambertMaterial | undefined;
export const fileMat = (): THREE.MeshLambertMaterial => {
  if (fileM) return fileM;
  const t = doku('', 64, 64, 4, (c) => {
    c.clearRect(0, 0, 64, 64);
    c.strokeStyle = '#f2f2ee';
    c.lineWidth = 5;
    c.strokeRect(0, 0, 64, 64);
  });
  return (fileM = new THREE.MeshLambertMaterial({ map: t, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false }));
};

/** Yolların zemini (gezi.ts yolDokusu buradan çizdirir). a–b: yolun enine sınırları */
export function yolCiz(id: 'batiraman' | 'stadyum', c: CanvasRenderingContext2D, Q: () => number, W: number, H: number, a: number, b: number): void {
  const X = (x: number) => ((x - a) / (b - a)) * W;
  const M = W / (b - a);
  if (id === 'stadyum') {
    // Beton kilit parke, enine kırmızı kuşak
    const [n, m] = [56, 32];
    for (let j = 0; j < m; j++)
      for (let i = -1; i < n; i++) {
        const k = (Q() - 0.5) * 24;
        const kir = j % 16 < 2;
        c.fillStyle = kir ? `rgb(${150 + k},${74 + k * 0.6},${66 + k * 0.6})` : `rgb(${170 + k},${167 + k},${160 + k})`;
        c.fillRect(((i + (j % 2) * 0.5) * W) / n, (j * H) / m, W / n - 1.5, H / m - 1.5);
      }
    return;
  }
  c.fillStyle = '#6f7073';
  c.fillRect(0, 0, W, H);
  for (let i = 0; i < 30000; i++) {
    const g = 78 + Q() * 66;
    c.fillStyle = `rgba(${g},${g},${g + 3},.5)`;
    c.fillRect(Q() * W, Q() * H, 2, 2);
  }
  for (const x of [-2.75, -1.5, -0.65, 0.65, 1.5, 2.75]) {
    const g = c.createLinearGradient(X(x) - 30, 0, X(x) + 30, 0);
    g.addColorStop(0, 'rgba(28,28,32,0)');
    g.addColorStop(0.5, 'rgba(28,28,32,.2)');
    g.addColorStop(1, 'rgba(28,28,32,0)');
    c.fillStyle = g;
    c.fillRect(X(x) - 30, 0, 60, H);
  }
  c.strokeStyle = 'rgba(40,40,44,.45)';
  c.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    let [x, y] = [Q() * W, Q() * H * 0.7];
    c.beginPath();
    c.moveTo(x, y);
    for (let k = 0; k < 8; k++) c.lineTo((x += (Q() - 0.5) * 30), (y += 16 + Q() * 16));
    c.stroke();
  }
  c.fillStyle = 'rgba(232,230,220,.9)';
  for (const x of [-3.35, 3.35]) c.fillRect(X(x) - M * 0.06, 0, M * 0.12, H);
  for (const x of [-1.05, 1.05]) for (let i = 0; i < 3; i++) c.fillRect(X(x) - M * 0.06, (i * H) / 3, M * 0.12, H * 0.15);
  // Kenarlarda toz ve çakıl
  for (const [x, y] of [[a, 1], [b, -1]]) {
    const g = c.createLinearGradient(X(x), 0, X(x + y * 0.7), 0);
    g.addColorStop(0, 'rgba(150,130,100,.85)');
    g.addColorStop(1, 'rgba(150,130,100,0)');
    c.fillStyle = g;
    c.fillRect(Math.min(X(x), X(x + y * 0.7)), 0, M * 0.7, H);
  }
}

// ------------------------------------------------------------------ Malzemeler
export interface StatMat { yazi: THREE.MeshBasicMaterial; levha: THREE.MeshLambertMaterial; seyirci: THREE.MeshBasicMaterial; isik: THREE.MeshBasicMaterial; pist: THREE.MeshLambertMaterial; bez: THREE.MeshLambertMaterial; yarasa: THREE.MeshBasicMaterial; yarasaB: THREE.MeshLambertMaterial; cizgi: THREE.MeshLambertMaterial }
export function statMalzeme(aniso: number): StatMat {
  const yazi = new THREE.MeshBasicMaterial({ map: yaziDokusu(aniso), color: 0xdedbd6 });
  const seyirci = new THREE.MeshBasicMaterial({ map: seyirciDokusu(aniso), vertexColors: true, alphaTest: 0.45 });
  // Tribün yerinde durmaz: kıpırdar, arada baştan başa Meksika dalgası geçer
  seyirci.onBeforeCompile = (s) => {
    s.uniforms.zaman = zaman;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float zaman;').replace('#include <begin_vertex>', `#include <begin_vertex>
      transformed.y += max(0.0, sin(zaman * 1.5 + position.z * 0.035 + position.x * 0.04) - 0.7) * 1.5 + abs(sin(zaman * 5.5 + position.x * 2.3 + position.z * 1.7 + position.y * 3.0)) * 0.05;`);
  };
  seyirci.customProgramCacheKey = () => 'seyirci';
  // Yarasalar'ın tribünde elde tutulan pankartı, tutanlarla birlikte hafifçe inip kalkar
  const yarasa = new THREE.MeshBasicMaterial({ map: yarasaDokusu(aniso), color: 0xe6e3de, side: THREE.DoubleSide });
  yarasa.onBeforeCompile = (s) => {
    s.uniforms.zaman = zaman;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float zaman;').replace('#include <begin_vertex>', `#include <begin_vertex>
      transformed.y += sin(zaman * 3.1 + position.x * 0.55 + position.z * 0.45) * 0.09;`);
  };
  yarasa.customProgramCacheKey = () => 'yarasa';
  const bez = new THREE.MeshLambertMaterial({ map: yazi.map, side: THREE.DoubleSide });
  const yarasaB = new THREE.MeshLambertMaterial({ map: yarasa.map, side: THREE.DoubleSide });
  // Bayrak: direğe bağlı kenarı (x = 0) durur, ucu dalgalanır
  bez.onBeforeCompile = yarasaB.onBeforeCompile = (s) => {
    s.uniforms.zaman = zaman;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float zaman;').replace('#include <begin_vertex>', `#include <begin_vertex>
      float faz = 0.0;
      #ifdef USE_INSTANCING
        faz = instanceMatrix[3].x * 1.7 + instanceMatrix[3].z * 0.9;
      #endif
      transformed.z += sin(position.x * 2.6 - zaman * 6.0 + faz) * 0.16 * min(1.0, position.x);
      transformed.y -= position.x * position.x * 0.05 + sin(position.x * 2.0 - zaman * 5.0 + faz) * 0.05 * position.x;`);
  };
  bez.customProgramCacheKey = yarasaB.customProgramCacheKey = () => 'bez';
  return {
    yazi, seyirci, bez, yarasa, yarasaB,
    levha: new THREE.MeshLambertMaterial({ map: levhaDokusu(aniso), emissive: 0xffffff, emissiveIntensity: 0.08 }),
    isik: new THREE.MeshBasicMaterial({ vertexColors: true }),
    pist: new THREE.MeshLambertMaterial({ vertexColors: true }),
    cizgi: new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }),
  };
}

// ------------------------------------------------------------------ Çevre yolunun kıvrımı
const YAY = { R: 150, a: 0.82 };
/** Ana yolda baştan s kadar ileride, orta çizginin x kadar yanındaki nokta: [x, q, yönün açısı]. CATAL'a kadar düz, sonra sola döner */
export function yolda(s: number, x: number): [number, number, number] {
  if (s <= CATAL) return [x, s, 0];
  const a = Math.min(YAY.a, (s - CATAL) / YAY.R);
  const son = Math.max(0, s - CATAL - YAY.R * YAY.a);
  return [-YAY.R + (YAY.R + x) * Math.cos(a) - Math.sin(a) * son, CATAL + (YAY.R + x) * Math.sin(a) + Math.cos(a) * son, a];
}
/** Karşıdan gelenlerin ve ana yolda kalanların şeritleri */
export const KARSI = [-10.9, -13, -15.1];
const ORTA_K = -13.1;

/** Yol şeridi: ana yol boyunca s0–s1, x0–x1 */
function kurdele(s0: number, s1: number, x0: number, x1: number, y: number, kay: number, tex: (s: number) => [number, number]): G {
  const [p, n, u, c] = [[] as number[], [] as number[], [] as number[], [] as number[]];
  const ix: number[] = [];
  const m = Math.max(1, Math.ceil((s1 - s0) / (s0 >= CATAL - 1 ? 6 : 50)));
  for (let i = 0; i <= m; i++) {
    const s = s0 + ((s1 - s0) * i) / m;
    const [ua, v] = tex(s);
    for (const [x, uu] of [[x0, ua], [x1, 1 - ua]]) {
      const [X, q] = yolda(s, x);
      p.push(X, y, -(q - kay));
      n.push(0, 1, 0);
      u.push(uu, v);
      c.push(0.36, 0.45, 0.24);
    }
    if (i < m) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n), 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(u), 2));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(c), 3));
  g.setIndex(ix);
  return g;
}

// ------------------------------------------------------------------ Tribün
/** yakin: pistin yanındaki, sag: sahanın öbür yanındaki tribün */
type Yan = 'sol' | 'sag' | 'yakin' | 'son';
/** Tribün ölçüsünden (boyuna u, geriye d, yükseklik) yere */
const yer = (yan: Yan, u: number, d: number, h: number): N3 => (yan === 'sol' ? [S.sol - d, h, -u] : yan === 'sag' ? [S.sag + d, h, -u] : yan === 'yakin' ? [P8.duvar + d, h, -u] : [u, h, -(STAT.ic1 + d)]);
const IC: Record<Yan, N3> = { sol: [1, 0, 0], sag: [-1, 0, 0], yakin: [-1, 0, 0], son: [0, 0, 1] };
/** 5×7 noktalı harfler */
export const HARF: Record<string, number[]> = { B: [30, 17, 17, 30, 17, 17, 30], A: [14, 17, 17, 31, 17, 17, 17], T: [31, 4, 4, 4, 4, 4, 4], M: [17, 27, 21, 21, 17, 17, 17], N: [17, 25, 21, 19, 17, 17, 17] };
/** Karşı tribündeki karton gösterisi: tünelin solunda BAT, sağında MAN. 0 yok, 1 kırmızı, 2 beyaz */
const [HK, HB] = [1.15, 6.9];
function karton(x: number, r: number): 0 | 1 | 2 {
  if (Math.abs(x) > 27.6 || r > 21) return 0;
  const [yazi, b] = x < 0 ? ['BAT', x + 26.2] : ['MAN', x - 6.7];
  const i = Math.floor(b / HB);
  if (b < 0 || i > 2) return 1;
  const k = Math.floor((b - i * HB) / HK);
  const s = 6 - Math.floor(r / 3);
  return k < 5 && s >= 0 && (HARF[yazi[i]][s] >> (4 - k)) & 1 ? 2 : 1;
}

interface Tribun { yapi: G; seyirci: G }
/** Yarasalar'ın pankartları: tribün, boyunca yeri, eni, boyu, açıldığı sıra. Koşanın karşısındaki, karton yazının sağındaki bloktadır */
const YARASALAR: [Yan, number, number, number, number, UV][] = [['son', 39.4, 21.5, 6, 1, YAR.buyuk], ['yakin', 446, 22, 3, 2, YAR.ince], ['yakin', 512, 30, 7, 2, YAR.buyuk], ['sag', 664, 30, 5.6, 3, YAR.buyuk], ['sol', 640, 30, 5.6, 3, YAR.buyuk], ['sol', 748, 34, 4.2, 2, YAR.ince]];
const depo = new Map<string, Tribun>();
function* tribunKur(yan: Yan, sira: number): Generator<void, Tribun> {
  const Y = new Yuzey(virajda(sira));
  const K = new Yuzey();
  const Q = mulberry32(sira * 31 + yan.length * 7 + yan.charCodeAt(1));
  const n = IC[yan];
  const ust: N3 = [0, 1, 0];
  const son = yan === 'son';
  const [a0, a1] = son ? [S.sol, S.sag] : yan === 'yakin' ? [STAT.ic0, PIST - 6] : yan === 'sag' ? [PIST - 4, STAT.ic1] : [STAT.ic0, STAT.ic1];
  const [Q0, Q1] = son ? [-1e9, 1e9] : [sira * 100, sira * 100 + 100];
  /** Sıranın bu parçaya düşen, tünelin iki yanındaki aralıkları */
  const aralik = (d: number, r: number): [number, number][] => {
    const [a, b] = [Math.max(Q0, a0 - d), Math.min(Q1, a1 + d)];
    if (b <= a) return [];
    return son && r * T.d < TU.d ? [[a, -TU.en], [TU.en, b]] : [[a, b]];
  };
  const P = (u: number, d: number, h: number) => yer(yan, u, d, h);
  const dik = (u0: number, u1: number, d: number, h0: number, h1: number, c: THREE.Color, g: number, uv?: UV) => Y.dort([P(u0, d, h0), P(u1, d, h0), P(u1, d, h1), P(u0, d, h1)], n, c, g, uv);
  const yat = (u0: number, u1: number, d0: number, d1: number, h: number, c: THREE.Color, g: number, y = ust) => Y.dort([P(u0, d0, h), P(u1, d0, h), P(u1, d1, h), P(u0, d1, h)], y, c, g);
  /** Bloklar arasındaki merdiven: 15.4 m'de bir 1.4 m */
  const [BL, ME] = [15.4, 1.4];
  for (let r = 0; r < T.n; r++) {
    if (r % 6 === 5) yield;
    const [d, h] = [r * T.d, T.y + r * T.h];
    // Çatının altına doğru kararır
    const g = 0.92 - 0.42 * THREE.MathUtils.smoothstep(r, 2, 18);
    for (const [a, b] of aralik(d, r)) {
      yat(a, b, d, d + T.d, h, R.beton, g * 0.8);
      dik(a, b, d, r ? h - T.h : 0, h, r ? R.beton : R.kirmizi, g * (r ? 0.62 : 0.9));
      for (let i = Math.floor(a / BL); i * BL < b; i++) {
        const m0 = Math.max(a, i * BL);
        const m1 = Math.min(b, i * BL + ME);
        if (m1 > m0) Y.dort([P(m0, d + 0.01, h + 0.012), P(m1, d + 0.01, h + 0.012), P(m1, d + 0.13, h + 0.012), P(m0, d + 0.13, h + 0.012)], ust, R.sari, g);
        const [b0, b1] = [Math.max(a, i * BL + ME), Math.min(b, (i + 1) * BL)];
        if (b1 - b0 < 0.6) continue;
        dik(b0, b1, d + 0.6, h, h + 0.44, R.koltuk, g * 0.9);
        yat(b0, b1, d + 0.24, d + 0.6, h + 0.3, R.koltukK, g);
        // Seyirciler: dalga geçsin diye 2.6 m'lik parçalar
        const kay = Q();
        const cesit = Math.floor(Q() * 6);
        const kart = (u: number, k0: number, k1: number, j: number) =>
          K.dort([P(k0, d + 0.42, h + 0.12), P(k1, d + 0.42, h + 0.12), P(k1, d + 0.5, h + 1.39), P(k0, d + 0.5, h + 1.39)], n, R.beyaz, g * 1.08, n[0] < 0 ? [kay + (u - k0) / 20.48, 1 - (j + 1) / 8 + 0.002, kay + (u - k1) / 20.48, 1 - j / 8 - 0.002] : [kay + (k0 - u) / 20.48, 1 - (j + 1) / 8 + 0.002, kay + (k1 - u) / 20.48, 1 - j / 8 - 0.002]);
        for (let k = b0; k < b1 - 0.01; ) {
          let e = Math.min(b1, k + 2.6);
          let j = cesit;
          if (son) {
            // Aynı renkteki kartonlar birlikte
            const z = karton(k + 0.05, r);
            if (z) {
              e = k + 0.2;
              while (e < b1 && e < k + 4.8 && karton(e + 0.05, r) === z) e += 0.2;
              e = Math.min(e, b1);
              j = z === 2 ? 6 : 7;
            }
          }
          kart(b0, k, e, j);
          k = e;
        }
      }
    }
    // Tünelin yanındaki kesik: basamak basamak yan duvar
    if (son && d < TU.d) for (const y of [-1, 1]) Y.dort([[y * TU.en, 0, -(STAT.ic1 + d)], [y * TU.en, 0, -(STAT.ic1 + d + T.d)], [y * TU.en, h + 0.5, -(STAT.ic1 + d + T.d)], [y * TU.en, h + 0.5, -(STAT.ic1 + d)]], [-y, 0, 0], R.beyaz, 0.62);
  }
  // Üst geçit, arka duvar, çatının altı ve önü
  const dU = T.n * T.d;
  const hU = T.y + T.n * T.h;
  for (const [a, b] of aralik(dU, 99)) {
    dik(a, b, dU, hU - T.h, hU + 0.9, R.gri, 0.5);
    dik(a, b, dU + 3.4, hU, CATI.h0, R.koyu, 0.7);
    dik(a, b, dU + 3.36, hU + 1.2, hU + 2.6, R.gri, 0.5);
  }
  const [c0, c1] = [aralik(CATI.d0, 99)[0], aralik(dU + 4, 99)[0]];
  if (c0 && c1) {
    Y.dort([P(c0[0], CATI.d0, CATI.h0), P(c0[1], CATI.d0, CATI.h0), P(c1[1], dU + 4, CATI.h1 + 0.6), P(c1[0], dU + 4, CATI.h1 + 0.6)], [0, -1, 0], R.cati, 1.35);
    dik(c0[0], c0[1], CATI.d0, CATI.h0 - 0.35, CATI.h0 + 1.5, R.beyaz, 0.86);
    dik(c0[0], c0[1], CATI.d0 - 0.03, CATI.h0 - 0.35, CATI.h0 - 0.1, R.kirmizi, 0.9);
    // Makaslar ve aşıklar
    for (let u = Math.ceil(c0[0] / 7.7) * 7.7; u < c0[1]; u += 7.7) {
      const alt = (d: number) => CATI.h0 + ((CATI.h1 + 0.6 - CATI.h0) * (d - CATI.d0)) / (dU + 4 - CATI.d0);
      for (const y of [-1, 1]) {
        const yo: N3 = son ? [y, 0, 0] : [0, 0, y];
        const o = y * 0.12;
        Y.dort([P(u + o, CATI.d0 + 0.2, alt(CATI.d0) - 0.45), P(u + o, dU + 3, alt(dU + 3) - 1.1), P(u + o, dU + 3, alt(dU + 3)), P(u + o, CATI.d0 + 0.2, alt(CATI.d0))], yo, R.gri, 0.78);
      }
      Y.dort([P(u - 0.12, CATI.d0 + 0.2, alt(CATI.d0) - 0.45), P(u + 0.12, CATI.d0 + 0.2, alt(CATI.d0) - 0.45), P(u + 0.12, dU + 3, alt(dU + 3) - 1.1), P(u - 0.12, dU + 3, alt(dU + 3) - 1.1)], [0, -1, 0], R.gri, 0.62);
    }
    for (const d of [7, 11, 15, 19]) yat(c0[0], c0[1], d, d + 0.22, CATI.h0 - 0.3 - (d - 3.5) * 0.04, R.gri, 0.6, [0, -1, 0]);
  }
  yield;
  const yapi = Y.geo();
  yield;
  return { yapi, seyirci: K.geo() };
}
const SON_P = Math.floor(STAT.ic1 / 100);
const yanlar = (sira: number): Yan[] => (sira * 100 + 100 <= STAT.ic0 ? [] : sira === SON_P ? ['sol', 'sag', 'son'] : sira * 100 + 100 < PIST - 20 ? ['sol', 'yakin'] : sira * 100 < PIST ? ['sol', 'yakin', 'sag'] : ['sol', 'sag']);
const tribun = (yan: Yan, sira: number): Tribun => {
  const ad = `${yan}${sira}`;
  if (!depo.has(ad)) {
    const w = tribunKur(yan, sira);
    for (;;) {
      const r = w.next();
      if (r.done) {
        depo.set(ad, r.value);
        break;
      }
    }
  }
  return depo.get(ad)!;
};
/** Tribünler koşu takılmasın diye adım adım, önden hesaplanır */
export function* tribunAdim(sira: number): Generator<void> {
  for (const yan of yanlar(sira)) {
    const ad = `${yan}${sira}`;
    if (depo.has(ad)) continue;
    const g = yield* tribunKur(yan, sira);
    if (!depo.has(ad)) depo.set(ad, g);
    yield;
  }
}

// ------------------------------------------------------------------ Parçalar
/** İki nokta arasında kare kesitli direk */
function kiris(a: N3, b: N3, w: number, t: number, h: number, k = 1): G {
  const [A, B] = [new THREE.Vector3(...a), new THREE.Vector3(...b)];
  const m = new THREE.Matrix4().lookAt(A, B, Math.abs(B.y - A.y) > A.distanceTo(B) * 0.9 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0));
  return boya(new THREE.BoxGeometry(w, t, A.distanceTo(B)).applyMatrix4(m).translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2), h, k);
}
/** Yazılı yüz: ortası x, y; -q'ya (koşana) bakar. ry ile döner */
export function yaziYuz(uv: UV, w: number, h: number, x: number, y: number, q: number, ry = 0): G {
  const g = new THREE.PlaneGeometry(w, h);
  const a = g.getAttribute('uv');
  for (let i = 0; i < a.count; i++) a.setXY(i, uv[0] + a.getX(i) * (uv[2] - uv[0]), uv[1] + a.getY(i) * (uv[3] - uv[1]));
  return g.rotateY(ry).translate(x, y, -q);
}
/** Uzaktan görülen park etmiş otomobil: önü -z */
function otoGeo(renk: number): G {
  const yan = new THREE.Shape([[-2.05, 0.3], [2.05, 0.3], [2.1, 0.75], [1.2, 0.9], [0.55, 1.38], [-1.1, 1.4], [-1.75, 0.95], [-2.1, 0.88]].map(([x, y]) => new THREE.Vector2(x, y)));
  const cam = new THREE.Shape([[1.1, 0.9], [0.52, 1.32], [-1.05, 1.34], [-1.6, 0.95]].map(([x, y]) => new THREE.Vector2(x, y)));
  const e = (s: THREE.Shape, w: number, h: number) => boya(new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }).translate(0, 0, -w / 2).rotateY(Math.PI / 2), h);
  return mergeGeometries([e(yan, 1.68, renk), e(cam, 1.72, 0x20272c), ...[-1, 1].flatMap((x) => [-1.3, 1.3].map((z) => boya(new THREE.CylinderGeometry(0.31, 0.31, 0.2, 9).rotateZ(Math.PI / 2).translate(x * 0.76, 0.31, z), 0x17181a))), boya(new THREE.BoxGeometry(1.4, 0.36, 0.02).rotateX(0.62).translate(0, 1.13, -0.9), 0x20272c), boya(new THREE.BoxGeometry(1.5, 0.12, 0.02).translate(0, 0.72, 2.1), 0x8a1a16)].map((g) => (g.index ? g.toNonIndexed() : g)))!;
}
/** Baraj mankeni: sarı, delikli gövde, yaylı ayak */
export const mankenGeo = (h = 0xd8b52a): G[] => {
  const s = new THREE.Shape();
  s.moveTo(-0.2, 0.28).lineTo(-0.26, 1.2).quadraticCurveTo(-0.26, 1.42, -0.09, 1.46).lineTo(-0.09, 1.52).absarc(0, 1.66, 0.14, 4, 5.42 + Math.PI * 2 - Math.PI * 4, true).lineTo(0.09, 1.46).quadraticCurveTo(0.26, 1.42, 0.26, 1.2).lineTo(0.2, 0.28);
  for (const [x, y, w, b] of [[0, 1.12, 0.13, 0.13], [0, 0.78, 0.12, 0.1], [0, 0.5, 0.1, 0.08]]) {
    const d = new THREE.Path().absellipse(x, y, w, b, 0, Math.PI * 2, true);
    s.holes.push(d);
  }
  return [boya(new THREE.ExtrudeGeometry(s, { depth: 0.045, bevelEnabled: false, curveSegments: 8 }).translate(0, 0, -0.022), h), boya(new THREE.CylinderGeometry(0.03, 0.03, 0.3, 7).translate(0, 0.17, 0), 0x3b3f42), boya(new THREE.CylinderGeometry(0.2, 0.24, 0.05, 14).translate(0, 0.025, 0), 0x26282a)];
};
export const canakGeo = (h: number): G => boya(new THREE.CylinderGeometry(0.035, 0.1, 0.055, 12, 1, true).translate(0, 0.03, 0), h);

/** Tek geometrili çoklular */
export function statSuruler(M: GeziMat): [string, { geo: G; mat: THREE.Material; golge?: boolean }[], number][] {
  const st = M.st;
  const ray = mergeGeometries([kutu(-0.03, 0.42, 0, 0.03, 0.5, 4, 0x9ba1a3), kutu(-0.05, 0.5, 0, 0.0, 0.62, 4, 0xaeb4b6), kutu(-0.03, 0.62, 0, 0.03, 0.72, 4, 0xa3a9ab), kutu(0.0, 0, 0.1, 0.1, 0.7, 0.2, 0x82888b)])!;
  const lamba = mergeGeometries([silindir(0, 0, 0, 0.07, 0.13, 10, 0x8d9497, 8), ...[-1, 1].flatMap((y) => [kiris([0, 9.7, 0], [y * 2.2, 10.3, 0], 0.08, 0.08, 0x8d9497), kutu(y * 2.5 - 0.4, 10.22, -0.14, y * 2.5 + 0.4, 10.36, 0.14, 0xd5d8d8)])])!;
  // Projektör kulesi: kafes direk, üstünde lamba panosu
  const K: G[] = [];
  const Lm: G[] = [];
  const KOSE = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  const en = (y: number) => 1.5 - (y / 40) * 0.85;
  for (let y = 0; y < 40; y += 5)
    for (let i = 0; i < 4; i++) {
      const [a, b] = [KOSE[i], KOSE[(i + 1) % 4]];
      const [e0, e1] = [en(y), en(y + 5)];
      K.push(kiris([a[0] * e0, y, a[1] * e0], [a[0] * e1, y + 5, a[1] * e1], 0.2, 0.2, 0xc3c8c8), kiris([a[0] * e0, y, a[1] * e0], [b[0] * e1, y + 5, b[1] * e1], 0.1, 0.1, 0xaeb4b5));
    }
  K.push(kutu(-4, 39.5, -0.25, 4, 46, 0.2, 0x9ba1a3));
  for (let i = 0; i < 7; i++) for (let j = 0; j < 5; j++) Lm.push(boya(new THREE.CircleGeometry(0.42, 10).translate(-3.3 + i * 1.1, 40.3 + j * 1.22, 0.27), 0xf4f3ec));
  const direk = mergeGeometries([silindir(0, 0, 0, 0.045, 0.07, 8.4, 0xd9dbd9, 7), silindir(0, 0, 0, 0.22, 0.26, 0.35, 0xb4b1a8, 10), boya(new THREE.SphereGeometry(0.09, 8, 6).translate(0, 8.45, 0), 0xc9a32e)].map((g) => (g.index ? g.toNonIndexed() : g)))!;
  const bez = (uv: UV, w: number, h: number, y: number) => {
    const g = new THREE.PlaneGeometry(w, h, 8, 2).translate(w / 2, y, 0);
    const a = g.getAttribute('uv');
    for (let i = 0; i < a.count; i++) a.setXY(i, uv[0] + a.getX(i) * (uv[2] - uv[0]), uv[1] + a.getY(i) * (uv[3] - uv[1]));
    return g;
  };
  const sopa = silindir(0, 0, 0, 0.018, 0.022, 2.5, 0x9a7a50, 5);
  const kale = mergeGeometries([...[-1.2, 1.2].map((x) => silindir(x, 0, 0, 0.045, 0.045, 1.5, 0xf0f0ec, 8)), kiris([-1.2, 1.5, 0], [1.2, 1.5, 0], 0.09, 0.09, 0xf0f0ec)])!;
  const file = new THREE.PlaneGeometry(2.4, 1.75).rotateX(0.55).translate(0, 0.75, -0.48);
  const fu = file.getAttribute('uv');
  for (let i = 0; i < fu.count; i++) fu.setXY(i, fu.getX(i) * 18, fu.getY(i) * 13);
  const l: ReturnType<typeof statSuruler> = [
    ['st_ray', [{ geo: ray, mat: M.duz }], 90], ['st_lamba', [{ geo: lamba, mat: M.duz, golge: true }], 14], ['st_kule', [{ geo: mergeGeometries(K.map((g) => (g.index ? g.toNonIndexed() : g)))!, mat: M.duz }, { geo: mergeGeometries(Lm)!, mat: st.isik }], 6],
    ['st_manken', [{ geo: mergeGeometries(mankenGeo().map((g) => (g.index ? g.toNonIndexed() : g)))!, mat: M.duz, golge: true }], 24], ['st_kale', [{ geo: kale, mat: M.duz, golge: true }, { geo: file, mat: fileMat() }], 6],
    ['st_direk0', [{ geo: direk, mat: M.duz }, { geo: bez(YAZI.cizgili, 2.6, 1.7, 7.3), mat: st.bez }], 34], ['st_direk1', [{ geo: direk, mat: M.duz }, { geo: bez(YAZI.bayrak, 2.6, 1.8, 7.3), mat: st.bez }], 34],
    ['st_el0', [{ geo: sopa, mat: M.duz }, { geo: bez(YAZI.cizgili, 1.7, 1.15, 1.9), mat: st.bez }], 60], ['st_el1', [{ geo: sopa, mat: M.duz }, { geo: bez(YAZI.bez, 1.6, 1.15, 1.9), mat: st.bez }], 60],
    ['st_yar0', [{ geo: sopa, mat: M.duz }, { geo: bez(YAR.bayrak, 1.9, 1.3, 1.9), mat: st.yarasaB }], 24], ['st_yar1', [{ geo: sopa, mat: M.duz }, { geo: bez(YAR.bayrak2, 1.9, 1.3, 1.9), mat: st.yarasaB }], 24],
  ];
  [0xd8d9d8, 0x54595e, 0x1f2326, 0x7c1f24].forEach((h, i) => l.push([`st_oto${i}`, [{ geo: otoGeo(h), mat: M.duz }], 90]));
  [0xd9742a, 0xe6e4dc].forEach((h, i) => l.push([`st_canak${i}`, [{ geo: canakGeo(h), mat: M.duz }], 90]));
  return l;
}

export function statParca(id: 'batiraman' | 'stadyum', sira: number, k: Koy, ekleDuz: Ekle, M: GeziMat): void {
  const bukuk = id === 'stadyum' && virajda(sira);
  /** dilimli: yüzey yazıcısı uzun yüzleri zaten dilimledi */
  const ekle = (g: G, m: THREE.Material, dilimli = false): THREE.Mesh => {
    const q = ekleDuz(bukuk && !dilimli ? dilimle(g) : g, m);
    // Bükülünce ekrana girebilir: yerine bakılarak elenmez
    if (id === 'stadyum') q.frustumCulled = false;
    return q;
  };
  const Q = sira * 100;
  const st = M.st;
  const Z = mulberry32(sira * 311 + id.length);
  const duz: G[] = [];
  const yazi: G[] = [];
  const Y = new Yuzey(bukuk);
  const CZ = new Yuzey(bukuk);
  const IS = new Yuzey(bukuk);
  const CIM = new Yuzey(bukuk);
  const PI = new Yuzey(bukuk);
  const kisalt = (a: number, b: number): [number, number] | null => (b <= Q || a >= Q + 100 ? null : [Math.max(a, Q), Math.min(b, Q + 100)]);
  const icinde = (q: number) => q >= Q && q < Q + 100;
  const ust: N3 = [0, 1, 0];
  const yatay = (y: Yuzey, x0: number, x1: number, q0: number, q1: number, h: number, c: THREE.Color, g = 1) => {
    const s = kisalt(q0, q1);
    if (s) y.dort([[x0, h, -s[0]], [x1, h, -s[0]], [x1, h, -s[1]], [x0, h, -s[1]]], ust, c, g, [x0 / 4, s[0] / 4, x1 / 4, s[1] / 4]);
  };
  const yolPlan = (x0: number, x1: number, a: number, b: number, q0: number, q1: number, boy: number, y = 0) => {
    const s = kisalt(q0, q1);
    if (!s) return;
    const g = new THREE.PlaneGeometry(x1 - x0, s[1] - s[0]).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, y, -(s[0] + s[1]) / 2);
    const [p, u] = [g.getAttribute('position'), g.getAttribute('uv')];
    for (let i = 0; i < u.count; i++) u.setXY(i, (p.getX(i) - a) / (b - a), -p.getZ(i) / boy);
    ekle(g, M.yol[id]).receiveShadow = true;
  };
  /** Park etmiş arabalar: sıralar yola paralel; yakındakiler ayrıntılı */
  const otopark = (x0: number, n: number, q0: number, q1: number, yakindan = true) => {
    for (let i = 0; i < n; i++)
      for (let q = q0; q < q1; q += 2.8) {
        const r = Z();
        if (r < 0.14 || !icinde(q)) continue;
        const x = x0 + Math.floor(i / 2) * 16.5 + (i % 2) * 5.4;
        const ry = (i % 2 ? 1 : -1) * (Math.PI / 2) + (Z() - 0.5) * 0.06;
        const j = Math.floor(Z() * 4);
        if (yakindan && i < 1) k(`a_park${j % 3}`, x, 0, q, ry, 3, 1, [-99, 42]);
        k(`st_oto${j}`, x, -0.02, q, ry, 3, 1 + Z() * 0.06, [yakindan && i < 1 ? 42 : -99, i < 2 ? 330 : 240]);
      }
  };

  /**
   * Dış cephe: gri zemin kat, kapılar, pencere kuşağı, beyaz üst; çatının alnı ve dışa yaslanan eğik direkler.
   * 'on': koşana bakar, yer = q, u enine; 'yan': sola (yola) bakar, yer = x, u boyuna
   */
  const cephe = (yon: 'on' | 'yan', yer0: number, u0: number, u1: number) => {
    const on = yon === 'on';
    const P = (u: number, y: number, d: number): N3 => (on ? [u, y, -(yer0 - d)] : [yer0 - d, y, -u]);
    const n: N3 = on ? [0, 0, 1] : [-1, 0, 0];
    const [a, b] = on ? [u0, u1] : [Math.max(u0, Q), Math.min(u1, Q + 100)];
    if (b <= a) return;
    const D = (ua: number, ub: number, y0: number, y1: number, c: THREE.Color, g = 1, d = 0) => ub > ua && Y.dort([P(ua, y0, d), P(ub, y0, d), P(ub, y1, d), P(ua, y1, d)], n, c, g);
    const kut = (ua: number, ub: number, y0: number, y1: number, d0: number, d1: number, h: number) => duz.push(on ? kutu(ua, y0, yer0 - d1, ub, y1, yer0 - d0, h) : kutu(yer0 - d1, y0, ua, yer0 - d0, y1, ub, h));
    const kapida = on && yer0 > 100;
    if (kapida) (D(a, -TU.en, 0, TU.h, R.gri, 0.98), D(TU.en, b, 0, TU.h, R.gri, 0.98));
    else D(a, b, 0, TU.h, R.gri, 0.98);
    D(a, b, TU.h, CATI.h1, R.beyaz, 0.96);
    const G0 = 7.62;
    for (let i = 0, u = u0 + 1.2; u < u1 - 6; i++, u += G0) {
      if (!on && !icinde(u)) continue;
      const ust2 = () => {
        D(u, u + 6.4, 7.2, 9.4, R.cam, 1, 0.03);
        for (const o of [2.1, 4.2]) D(u + o - 0.06, u + o + 0.06, 7.2, 9.4, R.beyaz, 0.9, 0.05);
      };
      ust2();
      if (kapida && u > -TU.en - 7 && u < TU.en + 0.5) continue;
      const kapi = i % 3 === 1;
      D(u, u + 6.4, kapi ? 0 : 1.2, kapi ? 3 : 3.4, kapi ? R.kirmizi : R.cam, kapi ? 0.7 : 1, 0.03);
      if (kapi) for (let j = 1; j < 4; j++) D(u + j * 1.6 - 0.05, u + j * 1.6 + 0.05, 0, 3, R.gri, 0.8, 0.05);
      if (kapi && !on) kut(u - 0.3, u + 6.7, 3.15, 3.35, 0, 1.5, 0xa3202a);
    }
    kut(a, b, 5.75, 6.25, 0, 0.5, 0xc9c8c3);
    kut(a, b, 10.2, 10.55, 0, 0.35, 0xc9c8c3);
    const [ca, cb] = on ? [a - (yer0 > 100 ? 2 : 0), b] : [a, b];
    kut(ca, cb, CATI.h1 - 0.5, CATI.h1 + 1.5, on ? -5 : -14, 3, 0xe9e9e5);
    kut(ca, cb, CATI.h1 - 0.62, CATI.h1 - 0.4, 0, 3.1, 0xa3202a);
    // Eğik direkler yan duvarda pencerelerin arasına gelir
    const ara = on ? (u1 - u0 - 6) / Math.round((u1 - u0 - 6) / 9) : G0 * 2;
    for (let u = on ? u0 + 3 : u0 + 0.6; u < u1 - 1; u += ara) {
      if ((!on && !icinde(u)) || (kapida && Math.abs(u) < TU.en + 1.2)) continue;
      duz.push(kiris(P(u, 0, 0.8), P(u, 20.5, 5.2), 0.75, 0.75, 0xdcdcd8), kiris(P(u, 15.2, 4.6), P(u, 15.2, -2), 0.3, 0.3, 0xb9bbb8));
      kut(u - 0.7, u + 0.7, 0, 0.6, 0.1, 1.8, 0xa8a69f);
    }
  };

  if (id === 'batiraman') {
    const [a, b] = [-4.5, 4.9];
    yolPlan(a, b, a, b, Q, Q + 100, 20);
    // Sağda kaldırım: maça gidenler buradan yürür
    const s = kisalt(6, 300);
    if (s) duz.push(kutu(4.9, -0.2, s[0], 5.1, 0.14, s[1], 0xa8a49b), kutu(5.1, -0.2, s[0], 7.6, 0.12, s[1], 0xa39d92));
    // Karşı yol, refüj ve ikisinin kıvrımı
    const duzU = (q: number): [number, number] => [0, q / 20];
    const kes = kisalt(8, CATAL);
    if (kes) {
      ekle(kurdele(kes[0], kes[1], ORTA_K - 4.7, ORTA_K + 4.7, 0, 0, duzU), M.yol.batiraman).receiveShadow = true;
      if (kes[1] > 16) ekle(kurdele(Math.max(16, kes[0]), kes[1], -8.2, -4.6, 0.16, 0, (q) => [0, q / 6]), M.toprak).receiveShadow = true;
      duz.push(kutu(-4.72, -0.1, Math.max(16, kes[0]), -4.5, 0.2, kes[1], 0xb1ada4), kutu(-8.4, -0.1, Math.max(16, kes[0]), -8.18, 0.2, kes[1], 0xb1ada4));
    }
    if (sira === 0) duz.push(kutu(-300, -0.3, 5, -4.5, -0.004, 17, 0x6c6d70));
    if (sira === 1) ekle(kurdele(CATAL, 200, ORTA_K - 4.7, ORTA_K + 4.7, 0, 0, duzU), M.yol.batiraman).receiveShadow = true;
    if (sira === 2) ekle(kurdele(200, CATAL + YAY.R * YAY.a + 6, ORTA_K - 4.7, ORTA_K + 4.7, 0, 0, duzU), M.yol.batiraman).receiveShadow = true;
    if (sira > 0) {
      const [u, v] = sira === 1 ? [CATAL, 206] : [206, CATAL + YAY.R * YAY.a + 6];
      ekle(kurdele(u, v, a, b, 0.016, 0, duzU), M.yol.batiraman).receiveShadow = true;
      ekle(kurdele(u, v, -8.2, -4.6, 0.12, 0, (q) => [0, q / 6]), M.toprak).receiveShadow = true;
    }
    for (let q = 20; q < CATAL - 4; q += 4) k('st_ray', -4.95, 0.1, q, 0, 4, 1, [-99, 120]);
    for (let q = 24; q < 186; q += 32) {
      k('st_lamba', -6.4, 0.1, q, 0, 8, 1, HEP);
      k('agac', -6.4, 0.1, q + 10, Z() * 6, 4, 0.44 + Z() * 0.1, [-99, 260]);
      k('agac', -6.4, 0.1, q + 20, Z() * 6, 4, 0.4 + Z() * 0.12, [-99, 260]);
    }
    for (let q = 215; q < 300; q += 28) k('st_lamba', -7.6, 0, q, 0, 8, 1, HEP);
    for (let i = 0; i < 46; i++) k(Z() < 0.2 ? 'gz_ot1' : 'gz_ot0', Z() < 0.5 ? 8 + Z() ** 1.6 * 30 : -18.4 - Z() ** 1.6 * 26, -0.1, Q + Z() * 100, Z() * 6, 1, 0.7 + Z() * 0.7, [-99, 85]);
    // Baş üstü levhası
    if (icinde(150)) {
      ekle(yaziYuz([0, 0, 1, 1], 9.6, 2.4, 0, 7.5, 150), st.levha);
      duz.push(silindir(6.4, 0, 150.2, 0.16, 0.2, 8.6, 0x9aa0a2, 10), kutu(-5, 8, 150.05, 6.5, 8.16, 150.2, 0x9aa0a2), kutu(-5, 6.9, 150.05, 6.5, 7.04, 150.2, 0x9aa0a2), kutu(-4.84, 6.26, 150.02, 4.84, 8.74, 150.06, 0x7d8386));
    }
    // Batıraman'ın petrolü: tarlada at başı pompa
    k('v_pompa', 21, -0.05, 82, 0, 6, 1.15, [-99, 300]);
    if (icinde(82)) duz.push(kutu(14, -0.1, 76, 28, 0.02, 90, 0x9a8a70));
    // Kaba inşaatı süren yerleşke ve vinci, uzakta mahalleler
    if (sira === 1)
      for (const [x, q, w, h, d] of [[126, 150, 26, 17, 18], [156, 146, 24, 21, 16], [132, 178, 30, 14, 20], [168, 176, 22, 18, 22], [150, 205, 34, 15, 14]]) {
        duz.push(kutu(x, -0.5, q, x + w, h, q + d, 0xa9a69f));
        for (let y = 1.4; y < h - 1; y += 3.4) duz.push(kutu(x - 0.1, y, q - 0.1, x + w + 0.1, y + 1.7, q + d + 0.1, 0x565b5e));
      }
    if (sira === 1) duz.push(kutu(120, 0, 168, 121.2, 38, 169.2, 0xc9962e), kutu(98, 38, 168.2, 152, 39, 169, 0xc9962e), kutu(120.3, 39, 168.4, 120.9, 44, 168.9, 0xc9962e), kiris([120.6, 44, -168.6], [146, 39, -168.6], 0.14, 0.14, 0x8a6a24), kiris([120.6, 44, -168.6], [100, 39, -168.6], 0.14, 0.14, 0x8a6a24));
    for (let i = 0; i < 7; i++) k('gz_bina', -120 - Z() * 150, -0.5, Q + Z() * 100, Math.floor(Z() * 4) * 1.57 + 0.2, 14, 0.8 + Z() * 0.4, HEP);
    for (let i = 0; i < 4; i++) k('gz_bina', 190 + Z() * 90, -0.5, Q + Z() * 100, Math.floor(Z() * 4) * 1.57 + 0.2, 14, 0.8 + Z() * 0.4, HEP);
    for (let i = 0; i < 9; i++) k('gz_agac', (Z() < 0.6 ? 1 : -1) * (40 + Z() * 90), -0.1, Q + Z() * 100, Z() * 6, 4, 0.6 + Z() * 0.5, HEP);
    // Atletizm sahası: kiremit rengi pist, içi çim
    if (sira === 1) {
      const [cx, cq, L] = [62, 158, 26];
      const halka = (r0: number, r1: number, y: number, c: THREE.Color) => {
        const N = 40;
        const P = (i: number, r: number): N3 => {
          const f = (i / N) * Math.PI * 2;
          return [cx + Math.cos(f) * r, y, -(cq + Math.sin(f) * r + (Math.sin(f) >= -1e-9 ? L : -L))];
        };
        for (let i = 0; i < N; i++) Y.dort([P(i, r0), P(i + 1, r0), P(i + 1, r1), P(i, r1)], ust, c);
      };
      halka(20, 28, 0.02, R.pist);
      halka(0.01, 20, 0.01, R.cimK);
      for (const r of [22, 24, 26]) halka(r, r + 0.14, 0.035, R.beyaz);
      for (const y of [-1, 1]) for (const [x0, x1, c] of [[20, 28, R.pist], [0, 20, R.cimK]] as const) Y.dort([[cx + y * x0, 0.015, -(cq - L)], [cx + y * x1, 0.015, -(cq - L)], [cx + y * x1, 0.015, -(cq + L)], [cx + y * x0, 0.015, -(cq + L)]], ust, c);
    }
    // Stadyumun otoparkı ve bayraklı yolu
    yatay(Y, 9.5, 82, 216, 300, -0.02, C(0x77777a));
    otopark(13.5, 8, 220, 300);
    for (let q = 214, i = 0; q < 300; q += 14, i++) for (const y of [-1, 1]) k(`st_direk${(i + (y > 0 ? 1 : 0)) % 2}`, y > 0 ? 8.4 : -6.2, 0, q, 0, 5, 1, HEP);
  } else {
    const [a, b] = [-7, 7];
    for (const [q0, q1] of [[0, STAT.ic0], [STAT.ic1, 900]]) yolPlan(a, b, a, b, q0, q1, 8);
    for (const [x, q] of [[46, 56], [34, 300], [-80, STAT.on - 4], [104, PIST - 40], [-80, STAT.son + 4], [104, STAT.son + 4]]) k('st_kule', x, 0, q, x < 0 ? 0.5 : -0.5, 14, 1, HEP);
    if (sira === 0) {
      ekle(kurdele(CATAL + YAY.R * YAY.a, 560, -4.5, 4.9, 0.016, 300, (q) => [0, q / 20]), M.yol.batiraman);
      ekle(kurdele(CATAL + YAY.R * YAY.a, 560, ORTA_K - 4.7, ORTA_K + 4.7, 0, 300, (q) => [0, q / 20]), M.yol.batiraman);
      yatay(Y, 7, 82, 0, DUVAR.q0, -0.02, C(0x77777a));
      otopark(13.5, 8, 0, 25);
      // Dolanılan stadyumun yola bakan ucu
      cephe('on', DUVAR.q0, DUVAR.x, S.sag + 45);
      yazi.push(yaziYuz(YAZI.ad, 26, 2.13, DUVAR.x + 24, 12.1, DUVAR.q0 - 0.1), yaziYuz(YAZI.pankart, 11, 2.75, DUVAR.x + 17, 4.55, DUVAR.q0 - 0.1), yaziYuz(YAZI.duvar2, 11, 1.7, DUVAR.x + 36, 4.6, DUVAR.q0 - 0.1));
    }
    if (Q < STAT.on) {
      // Duvarın dibi: solda ağaçlı kaldırım ve otopark, sağda beton yol
      yatay(Y, 7, DUVAR.x, DUVAR.q0, STAT.on, -0.02, C(0x9d9a93));
      yatay(Y, -13, -7, 4, STAT.on, -0.02, C(0x9a968d));
      yatay(Y, -60, -13, 30, STAT.on - 30, -0.03, C(0x77777a));
      yatay(Y, -60, -13, STAT.on - 30, STAT.on, -0.02, C(0x9a968d));
      otopark(-50, 6, 36, STAT.on - 34, false);
      cephe('yan', DUVAR.x, DUVAR.q0, STAT.on + 1);
      for (let q = 14, i = 0; q < STAT.on - 4; q += 13, i++) {
        if (i % 2) k('agac', -9.6, -0.02, q, Z() * 6, 4, 0.5 + Z() * 0.12, [-99, 260]);
        else k(`st_direk${(i >> 1) % 2}`, -8.4, 0, q, 0, 5, 1, HEP);
      }
      // Duvardaki büyük yazılar ve direklerin arasına gerilen, koşana bakan bezler
      for (const [i, q] of [78, 140, 202, 264].entries()) if (icinde(q)) yazi.push(yaziYuz([YAZI.ad, YAZI.duvar, YAZI.pankart, YAZI.duvar2][i], i ? 13 : 26, [2.13, 1.98, 3.25, 1.98][i], DUVAR.x - 0.12, 12.05, q, -Math.PI / 2));
      for (let i = 0, q = DUVAR.q0 + 20; q < STAT.on - 12; q += 30.48, i++)
        if (icinde(q)) {
          yazi.push(yaziYuz(i % 2 ? YAZI.duvar2 : YAZI.duvar, 3.9, 0.6, DUVAR.x - 2.3, 5.9, q));
          duz.push(kutu(DUVAR.x - 4.4, 5.52, q + 0.02, DUVAR.x, 6.26, q + 0.1, 0x8f1c25));
        }
    }
    if (icinde(STAT.on)) {
      // Kapının cephesi: sağ ucu, boyunca koşulan duvara dayanır
      const [x0, x1] = [S.sol - 29, DUVAR.x];
      cephe('on', STAT.on + 1, x0, x1);
      Y.dort([[x0 - 2, CATI.h1 + 1.5, -(STAT.on - 2)], [x1, CATI.h1 + 1.5, -(STAT.on - 2)], [x1, CATI.h0 + 3, -(STAT.ic0 + 3)], [S.sol + 3, CATI.h0 + 3, -(STAT.ic0 + 3)]], ust, R.beyaz);
      const f = STAT.on + 1;
      // Girişin üstündeki saçak ve yazılar
      duz.push(kutu(-TU.en - 1.4, TU.h, STAT.on - 2.6, TU.en + 1.4, TU.h + 1.15, STAT.on + 1, 0xa3202a), ...[-1, 1].map((y) => kutu(y * (TU.en + 0.7) - 0.4, 0, STAT.on - 2.4, y * (TU.en + 0.7) + 0.4, TU.h, STAT.on - 1.6, 0xe6e5e0)));
      yazi.push(yaziYuz(YAZI.ad, 21, 1.72, 0, 12.2, f - 0.1), yaziYuz(YAZI.saha, 7.4, 0.92, 0, TU.h + 0.58, STAT.on - 2.63));
      for (const [i, x] of [-19, -36].entries()) yazi.push(yaziYuz(i ? YAZI.duvar2 : YAZI.pankart, 11, i ? 1.7 : 2.75, x, i ? 4.6 : 4.55, f - 0.1));
    }
    // Tüneller: girişte tribünün altı baştan sona, çıkışta tribün kapandıktan sonra
    for (const [q0, q1] of [[STAT.on - 1.6, STAT.ic0], [STAT.ic1 + TU.d, STAT.son]]) {
      if (!icinde(q0)) continue;
      for (const y of [-1, 1]) {
        const D = (h0: number, h1: number, c: THREE.Color, g: number, x = TU.en) => Y.dort([[y * x, h0, -q0], [y * x, h0, -q1], [y * x, h1, -q1], [y * x, h1, -q0]], [-y, 0, 0], c, g);
        D(0, 1.25, R.kirmizi, 0.72);
        D(1.25, 1.4, R.beyaz, 0.9);
        D(1.4, TU.h, R.gri, 0.62);
        for (let q = q0 + 2; q < q1; q += 6) Y.dort([[y * (TU.en - 0.02), 0, -q], [y * (TU.en - 0.02), 0, -(q + 0.4)], [y * (TU.en - 0.02), TU.h, -(q + 0.4)], [y * (TU.en - 0.02), TU.h, -q]], [-y, 0, 0], R.beyaz, 0.55);
        // Tavan lambaları
        for (let q = q0 + 3; q < q1 - 1; q += 5) IS.dort([[y * 2.1 - 0.16, TU.h - 0.03, -q], [y * 2.1 + 0.16, TU.h - 0.03, -q], [y * 2.1 + 0.16, TU.h - 0.03, -(q + 2.6)], [y * 2.1 - 0.16, TU.h - 0.03, -(q + 2.6)]], [0, -1, 0], R.lamba);
        yazi.push(yaziYuz(y < 0 ? YAZI.duvar : YAZI.duvar2, 13, 1.98, y * (TU.en - 0.04), 2.9, (q0 + q1) / 2, (-y * Math.PI) / 2));
      }
      Y.dort([[-TU.en, TU.h, -q0], [TU.en, TU.h, -q0], [TU.en, TU.h, -q1], [-TU.en, TU.h, -q1]], [0, -1, 0], C(0x9aa3ad), 0.9);
    }
    // Saha: biçilmiş çim kuşakları, kenarda koyu halı, duvar dibinde yürüme yolu
    const ic = kisalt(STAT.ic0, STAT.ic1);
    if (ic) {
      // Pist: kiremit rengi, sekiz kulvar; içi çim, dışı duvara kadar beton
      yatay(PI, P8.sol, P8.sag, STAT.ic0, PIST, 0, R.pist);
      for (let q = STAT.ic0, i = 0; q < PIST; q += 9.5, i++) yatay(CIM, S.sol + 2.4, P8.sol, q, Math.min(PIST, q + 9.5), 0, i & 1 ? R.cim : R.cim2);
      yatay(Y, P8.sag, P8.duvar, STAT.ic0, PIST, 0, C(0x8f8d88));
      yatay(CIM, S.sol + 2.4, S.sag - 2.4, PIST, S.q0 - 3, 0, R.hali);
      for (let i = 0; i <= 8; i++) yatay(CZ, P8.sol + i * 1.54 - 0.04, P8.sol + i * 1.54 + 0.04, STAT.ic0, PIST, 0.02, R.cizgi);
      for (const q of [STAT.ic0 + 22, PIST - 30]) for (const [o, w] of q < 450 ? [[0, 0.1]] : [[0, 0.12], [1.2, 0.05], [2.4, 0.05]]) yatay(CZ, P8.sol, P8.sag, q + o - w, q + o + w, 0.025, R.cizgi);
      for (let q = STAT.ic0 + 1; q < PIST; q += 2) if (icinde(q)) duz.push(kutu(P8.sol - 0.12, 0, q, P8.sol, 0.05, q + 1.6, 0xe6e4dc));
      if (icinde(PIST)) duz.push(kutu(P8.sol, 0, PIST - 0.05, P8.duvar, 0.02, PIST + 0.05, 0xe6e4dc));
      // Pistin içi: uzun atlama kumu, yüksek atlama minderi, gülle dairesi
      yatay(Y, -11.4, -8.6, 420, 429, 0.02, C(0xcdb98c));
      yatay(PI, -10.6, -9.4, 385, 420, 0.015, R.pist);
      if (icinde(470)) duz.push(kutu(-15.4, 0, 466, -10.4, 0.7, 470, 0x2c4a7c), kutu(-15.4, 0.7, 466, -10.4, 0.78, 470, 0xd8d6cc), ...[-15.6, -10.2].map((x) => silindir(x, 0, 465.7, 0.03, 0.03, 2, 0xe9e7df, 6)), kutu(-15.6, 1.72, 465.68, -10.2, 1.76, 465.72, 0xd8b52a));
      yatay(PI, -18, -8, 452, 465, 0.015, R.pist);
      yatay(CIM, S.sol + 2.4, S.sag - 2.4, S.q1 + 3, STAT.ic1 - 2.4, 0, R.hali);
      for (const [x0, x1] of [[S.sol + 2.4, S.orta - S.en - 1.5], [S.orta + S.en + 1.5, S.sag - 2.4]]) yatay(CIM, x0, x1, S.q0 - 3, S.q1 + 3, 0, R.hali);
      const n = 20;
      const boy = (S.q1 - S.q0) / n;
      for (let i = -1; i <= n; i++) yatay(CIM, S.orta - S.en - 1.5, S.orta + S.en + 1.5, i < 0 ? S.q0 - 3 : S.q0 + i * boy, i === n ? S.q1 + 3 : S.q0 + (i + 1) * boy, 0, i & 1 ? R.cim : R.cim2);
      for (const [x0, x1, q0, q1] of [[S.sol, S.sol + 2.4, STAT.ic0, STAT.ic1], [S.sag - 2.4, S.sag, PIST, STAT.ic1], [S.sol, S.sag, STAT.ic1 - 2.4, STAT.ic1]]) yatay(Y, x0, x1, q0, q1, 0, C(0x8f8d88));
      // Çizgiler
      const L = (x0: number, x1: number, q0: number, q1: number) => yatay(CZ, x0, x1, q0, q1, 0.02, R.cizgi);
      const e = 0.09;
      const yay = (cx: number, cq: number, r: number, a0: number, a1: number) => {
        if (!icinde(cq)) return;
        const m = Math.ceil(((a1 - a0) * r) / 1.4);
        const P = (f: number, z: number): N3 => [cx + Math.cos(f) * z, 0.02, -(cq + Math.sin(f) * z)];
        for (let i = 0; i < m; i++) {
          const [f0, f1] = [a0 + ((a1 - a0) * i) / m, a0 + ((a1 - a0) * (i + 1)) / m];
          CZ.dort([P(f0, r - e), P(f1, r - e), P(f1, r + e), P(f0, r + e)], ust, R.cizgi);
        }
      };
      const o = S.orta;
      for (const x of [o - S.en, o + S.en]) L(x - e, x + e, S.q0, S.q1);
      const ort = (S.q0 + S.q1) / 2;
      L(o - S.en, o + S.en, ort - e, ort + e);
      yay(o, ort, 9.15, 0, Math.PI * 2);
      yay(o, ort, 0.25, 0, Math.PI * 2);
      for (const [q, y] of [[S.q0, 1], [S.q1, -1]] as const) {
        L(o - S.en, o + S.en, q - e, q + e);
        for (const [w, d] of [[20.2, 16.5], [9.2, 5.5]]) {
          for (const x of [o - w, o + w]) L(x - e, x + e, Math.min(q, q + y * d), Math.max(q, q + y * d));
          L(o - w, o + w, q + y * d - e, q + y * d + e);
        }
        yay(o, q + y * 11, 9.15, y > 0 ? 0.6 : Math.PI + 0.6, y > 0 ? Math.PI - 0.6 : Math.PI * 2 - 0.6);
        // Kale: direkleri koşunun hemen sağındadır
        if (icinde(q)) {
          const [w, h, d] = [4.6, 3, 2.4];
          for (const x of [-w, w]) duz.push(silindir(o + x, 0, q, 0.075, 0.075, h, 0xf2f2ee, 10), kiris([o + x, h, -q], [o + x, 0, -(q - y * d)], 0.05, 0.05, 0xb9bcbc));
          duz.push(kiris([o - w - 0.07, h, -q], [o + w + 0.07, h, -q], 0.15, 0.15, 0xf2f2ee));
          const F = new Yuzey();
          const uz = Math.hypot(h, d);
          F.dort([[o - w, 0, -(q - y * d)], [o + w, 0, -(q - y * d)], [o + w, h, -q], [o - w, h, -q]], [0, 0.6, y * 0.8], R.beyaz, 1, [0, 0, w * 14, uz * 7]);
          for (const x of [-w, w]) F.dort([[o + x, 0, -(q - y * d)], [o + x, 0, -q], [o + x, h, -q], [o + x, 0.01, -(q - y * d)]], [Math.sign(x), 0, 0], R.beyaz, 1, [0, 0, d * 7, h * 7]);
          ekle(F.geo(), fileMat()).renderOrder = 2;
        }
      }
      // Saha kenarı reklam panoları
      const pano = (i: number, x: number, q: number, ry: number) => {
        yazi.push(yaziYuz(YAZI.pano[((i % 6) + 6) % 6], 8.4, 1, x + Math.sin(ry) * 0.13, 0.6, q, ry));
        const w = Math.abs(Math.sin(ry)) > 0.5;
        duz.push(kutu(x - (w ? 0.1 : 4.25), 0, q - (w ? 4.25 : 0.0) + (w ? 0 : 0.03), x + (w ? 0.1 : 4.25), 1.14, q + (w ? 4.25 : 0.2), 0x2b2d30));
      };
      for (let q = STAT.ic0 + 8, i = 0; q < STAT.ic1 - 4; q += 8.6, i++)
        if (icinde(q)) {
          pano(i, S.sol + 3.1, q, Math.PI / 2);
          if (q > PIST) pano(i + 3, S.sag - 3.1, q, -Math.PI / 2);
        }
      if (sira === SON_P) for (let i = 0; i < 2; i++) for (const y of [-1, 1]) pano(i * 2 + (y > 0 ? 1 : 0), y * (TU.en + 4.9 + i * 8.6), STAT.ic1 - 3.2, 0);
      if (sira === SON_P) for (let i = 2; i < 4; i++) pano(i, TU.en + 4.9 + i * 8.6, STAT.ic1 - 3.2, 0);
      // Yedek kulübeleri
      for (const q of [664, 706])
        if (icinde(q)) {
          duz.push(kutu(S.sol + 3.6, 0, q - 5, S.sol + 5.8, 0.25, q + 5, 0x8f8d88), kutu(S.sol + 3.6, 0.25, q - 5, S.sol + 3.75, 2.2, q + 5, 0xc4d0d4), kutu(S.sol + 3.6, 2.2, q - 5, S.sol + 5.6, 2.3, q + 5, 0x8f1c25), kutu(S.sol + 4, 0.25, q - 4.6, S.sol + 4.7, 0.8, q + 4.6, 0xa3202a));
          for (const y of [-5, 4.9]) duz.push(kutu(S.sol + 3.6, 0.25, q + y, S.sol + 5.4, 2.2, q + y + 0.1, 0x6d7f88));
        }
      // Antrenman düzeni: koşu şeritlerini gösteren çanaklar, yanlarda mankenler ve küçük kaleler
      for (let q = S.q0 + 4, i = 0; q < STAT.ic1 - 12; q += 4, i++) for (const x of [-3.2, -1.05, 1.05, 3.2]) k(`st_canak${(i + (Math.abs(x) > 2 ? 1 : 0)) % 2}`, x, 0, q, 0, 1, 1, [-99, 62]);
      for (const [x, q] of [[-9, 112], [-9.8, 112.2], [-10.6, 112.4], [-11.4, 112.6], [19, 128], [19.8, 128.2], [20.6, 128.4], [-13, 176], [-12.2, 176], [-11.4, 176], [14, 236], [14.8, 236], [15.6, 236], [16.4, 236], [-10, 268], [-10.8, 268], [-11.6, 268]]) k('st_manken', x, 0, q + 500, 0, 1, 1, [-99, 130]);
      for (const [x, q, ry] of [[-13, 398, 0.3], [-16, 520, 0.5], [-14, 640, 0.4], [-15, 714, 0.3], [20, 668, -0.4], [24, 762, -0.5]]) k('st_kale', x, 0, q, ry, 3, 1.2, [-99, 160]);
      for (const yan of yanlar(sira)) {
        const t = tribun(yan, sira);
        const m = ekle(t.yapi, M.duz, true);
        m.receiveShadow = false;
        ekle(t.seyirci, st.seyirci, true);
        // Tribünde sallanan bayraklar, duvara gerilen pankartlar
        for (let i = 0; i < (yan === 'son' ? 0 : 9); i++) {
          const r = 1 + Math.floor(Z() * 17);
          const [u0, u1] = yan === 'yakin' ? [STAT.ic0 + 3, PIST - 9] : yan === 'sag' ? [PIST, STAT.ic1 - 3] : [STAT.ic0 + 3, STAT.ic1 - 3];
          const q = Math.max(u0, Math.min(u1, Q + Z() * 100));
          if (icinde(q)) k(`st_el${i % 2}`, yer(yan, 0, r * T.d + 0.5, 0)[0], T.y + r * T.h + 0.5, q, (Z() - 0.5) * 0.8, 2, 1.25, HEP);
        }
        // Yarasalar: tribünün önünde baştan başa açılmış pankart, iki ucunda sopaları, arkasında yarasalı bayraklar
        for (const [kim, q, en, boy, sr, uv] of YARASALAR) {
          if (kim !== yan || (yan !== 'son' && !icinde(q))) continue;
          const d = sr * T.d + 0.1;
          const h = T.y + sr * T.h + 0.35;
          const at = (u: number, e = d, y = h) => (yan === 'son' ? [u, y, -(STAT.ic1 + e)] : [yer(yan, 0, e, 0)[0], y, -u]) as N3;
          const [x, y, z] = at(q);
          const g = new THREE.PlaneGeometry(en, boy, 16, 1);
          const a = g.getAttribute('uv');
          for (let i = 0; i < a.count; i++) a.setXY(i, uv[0] + a.getX(i) * (uv[2] - uv[0]), uv[1] + a.getY(i) * (uv[3] - uv[1]));
          ekle(g.rotateY(yan === 'son' ? 0 : yan === 'sol' ? Math.PI / 2 : -Math.PI / 2).translate(x, y + boy / 2, z), st.yarasa);
          for (const s of [-1, 1]) {
            const [a, b, c] = at(q + (s * en) / 2);
            duz.push(silindir(a, b - 0.4, -c, 0.04, 0.05, boy + 0.8, 0x9a7a50, 6));
          }
          for (let i = 0; i < 9; i++) {
            const [a, b, c] = at(q + ((i - 4) / 4) * en * 0.56, d + 0.8 + boy * 1.5 + (i % 3) * 1.6, 0);
            const f = d + 0.8 + boy * 1.5 + (i % 3) * 1.6;
            k(`st_yar${i % 2}`, a, b + T.y + Math.floor(f / T.d) * T.h + 0.5, -c, (Z() - 0.5) * 0.6, 2, 1.3, HEP);
          }
        }
        if (yan !== 'son') for (const [q, u] of [[Q + 24, YAZI.duvar], [Q + 62, YAZI.duvar2]] as const) if (q > (yan === 'sag' ? PIST + 4 : STAT.ic0 + 8) && q < (yan === 'yakin' ? PIST - 12 : STAT.ic1 - 8)) yazi.push(yaziYuz(u, 7.6, 1.16, yer(yan, 0, -0.05, 0)[0], 0.66, q, yan === 'sol' ? Math.PI / 2 : -Math.PI / 2));
      }
    }
    if (sira === SON_P) {
      // Çıkışın alnı ve karşı çatıdaki ad
      const q = STAT.ic1 + TU.d;
      Y.dort([[-TU.en, TU.h, -q], [TU.en, TU.h, -q], [TU.en, T.y + 11 * T.h + 0.95, -q], [-TU.en, T.y + 11 * T.h + 0.95, -q]], [0, 0, 1], R.beyaz, 0.7);
      yazi.push(yaziYuz(YAZI.yol, 8.4, 1.04, 0, TU.h + 0.52, q - 0.03), yaziYuz(YAZI.ad, 34, 2.79, 0, CATI.h0 + 3.1, STAT.ic1 + CATI.d0 - 0.05));
      duz.push(kutu(-17.4, CATI.h0 + 1.5, STAT.ic1 + CATI.d0, 17.4, CATI.h0 + 4.6, STAT.ic1 + CATI.d0 + 0.3, 0x7d1a22));
      for (const x of [-21, 21]) {
        duz.push(silindir(x, CATI.h0 + 1, STAT.ic1 + CATI.d0 + 0.5, 0.05, 0.07, 6.4, 0xd9dbd9, 7));
        const g = new THREE.PlaneGeometry(4.2, 2.8, 10, 1);
        const p = g.getAttribute('position');
        for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 1.7) * 0.25);
        g.computeVertexNormals();
        ekle(g.translate(x + 2.1, CATI.h0 + 5.9, -(STAT.ic1 + CATI.d0 + 0.5)), M.bayrak);
      }
      // Dışarısı: Kıra Dağı'na çıkan yolun başı
      for (const [i, y] of [-1, 1].entries()) for (const z of [844, 856]) k(`st_direk${(i + z / 12) & 1}`, y * 8, 0, z, 0, 5, 1, HEP);
      for (let i = 0; i < 10; i++) k('agac', (Z() < 0.5 ? -1 : 1) * (10 + Z() * 26), null as unknown as number, 846 + Z() * 50, Z() * 6, 4, 0.6 + Z() * 0.3, [-99, 260]);
    }
  }
  const uvli = (g: G) => (g.index ? g.toNonIndexed() : g);
  if (duz.length) {
    const m = ekle(mergeGeometries(duz.map(uvli).map((g) => (g.hasAttribute('uv') || g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.getAttribute('position').count * 2), 2)), g)))!, M.duz);
    m.castShadow = m.receiveShadow = true;
  }
  if (yazi.length) ekle(mergeGeometries(yazi)!, st.yazi);
  if (Y.dolu) {
    const m = ekle(Y.geo(), M.duz, true);
    m.castShadow = m.receiveShadow = true;
  }
  if (CIM.dolu) ekle(CIM.geo(), M.toprak, true).receiveShadow = true;
  if (PI.dolu) ekle(PI.geo(), st.pist, true).receiveShadow = true;
  if (CZ.dolu) ekle(CZ.geo(), st.cizgi, true).receiveShadow = true;
  if (IS.dolu) ekle(IS.geo(), st.isik, true);
}
