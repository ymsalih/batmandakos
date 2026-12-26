/**
 * Çalgı, ayak ve sokak sesleri: hepsi burada hesaplanır, ses dosyası indirilmez. Oyunda arkada bir işçide (tini-isci.ts)
 * menü dururken bir kez üretilir; koşarken yalnız hazır sesler çalınır. Tarayıcıya bağlı değildir, test/ses.ts bilgisayarda dinletir.
 */
export interface Tini {
  ad: string;
  hz: number;
  v: Float32Array<ArrayBuffer>;
}
/** Çalgıların ve sokak seslerinin örnek hızı */
export const HZ = 32000;
export const HZ_ORTAM = 22050;
const P2 = Math.PI * 2;

/** Ezgi çalgılarının kaydı alınan perdeler (Hz); aradakiler en yakınından kaydırılır, tını bozulmaz */
export const PERDE: Record<string, number[]> = {
  baglama: [146.83, 196, 261.63, 329.63, 440, 587.33],
  zurna: [293.66, 392, 523.25],
  kaval: [440, 587.33, 783.99],
};

type Rast = () => number;
const rast = (t: number): Rast => () => {
  t = (t + 0x6d2b79f5) | 0;
  let r = Math.imul(t ^ (t >>> 15), 1 | t);
  r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
  return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
};
const yer = (sn: number, hz = HZ) => new Float32Array(Math.round(sn * hz));

/** İki kutuplu süzgeç: 'b' yalnız f çevresini, 'a' f'nin altını, 'u' üstünü geçirir */
function suz(v: Float32Array, hz: number, tip: 'a' | 'u' | 'b', f: number, q = 0.7): Float32Array {
  const w = (P2 * Math.min(f, hz * 0.48)) / hz;
  const al = Math.sin(w) / (2 * q);
  const c = Math.cos(w);
  const [b0, b1, b2] = tip === 'a' ? [(1 - c) / 2, 1 - c, (1 - c) / 2] : tip === 'u' ? [(1 + c) / 2, -1 - c, (1 + c) / 2] : [al, 0, -al];
  let [x1, x2, y1, y2] = [0, 0, 0, 0];
  for (let i = 0; i < v.length; i++) {
    const x = v[i];
    const y = (b0 * x + b1 * x1 + b2 * x2 + 2 * c * y1 - (1 - al) * y2) / (1 + al);
    [x2, x1, y2, y1] = [x1, x, y1, y];
    v[i] = y;
  }
  return v;
}
/** Ekler: a'nın üstüne b, k katı, i0'dan başlayarak; sar: sonu aşan başa döner (kesintisiz dönen sesler) */
function kat(a: Float32Array, b: Float32Array, k = 1, i0 = 0, sar = false): Float32Array {
  for (let i = 0; i < b.length; i++) {
    const n = i0 + i;
    if (n < a.length) a[n] += b[i] * k;
    else if (sar) a[n % a.length] += b[i] * k;
    else break;
  }
  return a;
}
/** Tepeyi ayarlar, sonu tıklamadan söndürür */
function bitir(v: Float32Array, tepe: number, son = 0.02): Float32Array<ArrayBuffer> {
  let m = 0;
  for (const x of v) m = Math.max(m, Math.abs(x));
  const n = Math.min(v.length, Math.round(son * HZ));
  for (let i = 0; i < v.length; i++) v[i] *= (tepe / (m || 1)) * Math.min(1, (v.length - i) / n);
  return v as Float32Array<ArrayBuffer>;
}
const gurultu = (sn: number, R: Rast, hz = HZ) => yer(sn, hz).map(() => R() * 2 - 1);
/** Vuruş: gürültüyü söndürerek süzer */
const vur = (sn: number, R: Rast, sonme: number, tip: 'a' | 'u' | 'b', f: number, q = 0.7) => suz(gurultu(sn, R).map((x, i) => x * Math.exp(-i / HZ / sonme)), HZ, tip, f, q);

// ------------------------------------------------------------------ Çalgılar

/** Gerilmiş tel (Karplus-Strong): çekilen telin titreşimi, tiz kısmı önce söner */
function tel(f: number, sn: number, R: Rast, parlak: number, omur: number): Float32Array {
  const v = yer(sn);
  const a = 1 - parlak;
  // Döngüdeki süzgecin gecikmesi telin boyundan düşülür, yoksa perde kalın kalır
  const boy = HZ / f - a / (1 - a);
  const N = Math.floor(boy);
  const k = boy - N;
  const g = Math.pow(0.001, 1 / (f * omur));
  // Tezenenin vurduğu yer: telin beşte biri (o sesin beşinci doğuşkanı zayıf çıkar)
  const it = gurultu(N / HZ + 0.001, R);
  suz(it, HZ, 'a', 5200);
  const p = Math.round(N * 0.19);
  for (let i = 0; i < Math.min(N, v.length); i++) v[i] = it[i] - (i >= p ? it[i - p] : 0);
  let s = 0;
  for (let i = N + 1; i < v.length; i++) {
    const x = (1 - k) * v[i - N] + k * v[i - N - 1];
    s = (1 - a) * x + a * s;
    v[i] += g * s;
  }
  return v;
}
/** Bağlama: her perde iki tel, araları kıl kadar ayrı; tekne kısa bir tahta tınısı katar */
function baglama(f: number, R: Rast): Float32Array<ArrayBuffer> {
  const sn = 1.7;
  const v = tel(f * 1.0012, sn, R, 0.74, 2.1);
  kat(v, tel(f * 0.9986, sn, R, 0.7, 1.8), 0.8, Math.round(0.004 * HZ));
  if (f > 180) kat(v, tel(f / 2, sn, R, 0.62, 1.2), 0.22, 40);
  const tekne = v.slice();
  kat(v, suz(tekne.slice(), HZ, 'b', 310, 2.2), 0.9);
  kat(v, suz(tekne, HZ, 'b', 760, 2), 0.7);
  kat(v, vur(0.03, R, 0.005, 'b', 2900, 1), 0.9);
  return bitir(suz(v, HZ, 'u', 95), 0.8, 0.25);
}
/** Üflemeliler: doğuşkanların toplamı; güc(n, hz) her doğuşkanın gücü */
function ufle(f: number, sn: number, giris: number, titre: [number, number, number], guc: (h: number, hz: number) => number, adet: number): Float32Array {
  const v = yer(sn);
  const g = Array.from({ length: adet }, (_, n) => (f * (n + 1) < HZ * 0.45 ? guc(n + 1, f * (n + 1)) : 0));
  let e = 0;
  for (let i = 0; i < v.length; i++) {
    const t = i / HZ;
    const acil = 1 - Math.exp(-t / giris);
    // Nota biraz aşağıdan girer, sonra titremeye başlar
    e += (f / HZ) * (1 - 0.035 * Math.exp(-t / 0.028) + titre[1] * Math.min(1, Math.max(0, t - titre[2]) / 0.25) * Math.sin(P2 * titre[0] * t));
    let y = 0;
    for (let n = 0; n < adet; n++) if (g[n]) y += g[n] * Math.pow(acil, 1 + n * 0.12) * Math.sin(P2 * (n + 1) * e);
    v[i] = y * acil;
  }
  return v;
}
/** Zurna: keskin, genizden; tınısı 1,1 ve 2,8 kHz çevresinde toplanır */
function zurna(f: number, R: Rast): Float32Array<ArrayBuffer> {
  const tepe = (hz: number, o: number, w: number) => Math.exp(-(((hz - o) / w) ** 2));
  const v = ufle(f, 2.1, 0.018, [5.8, 0.008, 0.16], (n, hz) => (0.35 / n + 1.1 * tepe(hz, 1150, 480) + 0.6 * tepe(hz, 2800, 700)) * (n === 1 ? 0.6 : 1), 16);
  kat(v, suz(gurultu(2.1, R), HZ, 'b', 2600, 1.2), 0.22);
  return bitir(v, 0.7, 0.05);
}
/** Kaval: yumuşak, nefesli */
function kaval(f: number, R: Rast): Float32Array<ArrayBuffer> {
  const v = ufle(f, 3.6, 0.07, [4.6, 0.007, 0.45], (n) => [1, 0.42, 0.2, 0.07, 0.03][n - 1], 5);
  const nefes = suz(gurultu(3.6, R), HZ, 'b', f * 2, 3);
  for (let i = 0; i < nefes.length; i++) nefes[i] *= 0.5 + 1.6 * Math.exp(-i / HZ / 0.06);
  return bitir(kat(v, nefes, 0.55), 0.7, 0.1);
}
/** Gerili deri: perde vuruşta tiz başlar, hemen oturur */
function deri(f0: number, f1: number, inis: number, sonme: number, sn: number): Float32Array {
  const v = yer(sn);
  let e = 0;
  for (let i = 0; i < v.length; i++) {
    const t = i / HZ;
    e += (f1 + (f0 - f1) * Math.exp(-t / inis)) / HZ;
    // Derinin ikinci tınısı (1,59 katı) telefon hoparlöründe de duyulsun diye güçlüce
    v[i] = Math.exp(-t / sonme) * (Math.sin(P2 * e) + 0.5 * Math.exp(-t / (sonme * 0.45)) * Math.sin(P2 * 1.59 * e) + 0.28 * Math.exp(-t / (sonme * 0.3)) * Math.sin(P2 * 2.3 * e)) * Math.min(1, t / 0.0015);
  }
  return v;
}
const ziller = (R: Rast, sn: number, sonme: number) => {
  const v = yer(sn);
  for (let k = 0; k < 5; k++) {
    const f = 4200 + R() * 6500;
    const t0 = R() * 0.02;
    for (let i = Math.round(t0 * HZ); i < v.length; i++) v[i] += Math.sin((P2 * f * i) / HZ) * Math.exp(-(i / HZ - t0) / sonme) * 0.3;
  }
  return kat(v, vur(sn, R, sonme * 0.7, 'u', 6500), 0.6);
};
const alkis = (R: Rast) => {
  const v = yer(0.3);
  // Birkaç kişi aynı anda vurmaz: her biri birkaç milisaniye kayar
  for (let k = 0; k < 7; k++) kat(v, vur(0.16, R, 0.014 + R() * 0.02, 'b', 950 + R() * 900, 1.1), 0.5 + R() * 0.5, Math.round(R() * 0.022 * HZ));
  return bitir(v, 0.7);
};

// ------------------------------------------------------------------ Ayak

/** Bastığı yere göre: taş kuru ve kısa, çim yumuşak */
function adim(yerTipi: 'tas' | 'cim', R: Rast): Float32Array<ArrayBuffer> {
  const sap = { tas: [150, 0.022, 2300, 0.018, 0.55], cim: [100, 0.03, 900, 0.05, 0.6] }[yerTipi];
  const kay = 0.92 + R() * 0.16;
  const v = deri(sap[0] * 1.5 * kay, sap[0] * kay, 0.01, sap[1], 0.2);
  kat(v, vur(0.2, R, sap[3], 'b', sap[2] * kay, 0.8), sap[4] * 2);
  // Topuktan sonra parmak ucu
  kat(v, vur(0.1, R, sap[3] * 0.7, 'b', sap[2] * 1.5 * kay, 0.8), sap[4] * 0.8, Math.round((0.028 + R() * 0.012) * HZ));
  return bitir(v, 0.7);
}

// ------------------------------------------------------------------ Sokak: kesintisiz dönen sesler

const DONUS = 9;
/** Dönen gürültü: son yarım saniyesi başına karışır, dikişi duyulmaz */
function doner(R: Rast, isle: (v: Float32Array) => Float32Array, sn = DONUS): Float32Array {
  const ek = Math.round(0.6 * HZ_ORTAM);
  const h = isle(gurultu(sn + 0.6, R, HZ_ORTAM));
  const v = h.slice(0, h.length - ek);
  for (let i = 0; i < ek; i++) v[i] = v[i] * Math.sqrt(i / ek) + h[v.length + i] * Math.sqrt(1 - i / ek);
  return v;
}
/** Yavaş iniş çıkış: dönüşün başı ile sonu tutar */
function dalga(v: Float32Array, R: Rast, az: number, cok: number, sik = 4): Float32Array {
  const e = Array.from({ length: sik }, (_, k) => [k + 1, R() * P2, R()]);
  const top = e.reduce((t, q) => t + q[2], 0);
  return v.map((x, i) => {
    let s = 0;
    for (const [k, f, g] of e) s += g * Math.sin((P2 * k * i) / v.length + f);
    return x * (az + (cok - az) * (0.5 + s / top / 2));
  });
}
/** Uzaktan gelen kalabalık uğultusu: söz seçilmez, hece hece konuşan bir sürü insan */
function kalabalik(R: Rast): Float32Array<ArrayBuffer> {
  const v = yer(DONUS, HZ_ORTAM);
  const UNLU = [[730, 1150], [500, 1750], [300, 2200], [560, 900], [330, 760], [430, 1450]];
  for (let k = 0; k < 30; k++) {
    const kadin = k % 3 === 0;
    const f0 = (kadin ? 185 : 105) * (0.85 + R() * 0.4);
    const uzak = 0.25 + R() * 0.75;
    for (let t = R() * 2; t < DONUS; ) {
      // Cümle: 4–11 hece, ortasında yükselir, sonunda düşer; sonra susar, karşıdaki konuşur
      const hece = 4 + Math.floor(R() * 8);
      for (let h = 0; h < hece; h++) {
        const sn = 0.1 + R() * 0.13;
        const b = yer(sn, HZ_ORTAM);
        const [a1, a2] = UNLU[Math.floor(R() * 6)];
        const p = f0 * (1.12 - (0.3 * h) / hece + R() * 0.12);
        let e = R();
        for (let i = 0; i < b.length; i++) {
          e = (e + (p * (1 - (0.08 * i) / b.length)) / HZ_ORTAM) % 1;
          b[i] = (e < 0.6 ? e / 0.6 : (1 - e) / 0.4) - 0.5 + (R() - 0.5) * 0.12;
        }
        const s = kat(suz(b.slice(), HZ_ORTAM, 'b', a1 * (kadin ? 1.15 : 1), 5), suz(b, HZ_ORTAM, 'b', a2 * (kadin ? 1.15 : 1), 7), 0.7);
        for (let i = 0; i < s.length; i++) s[i] *= Math.sin((Math.PI * i) / s.length) ** 0.7;
        kat(v, s, uzak * (0.7 + R() * 0.5), Math.round(t * HZ_ORTAM), true);
        t += sn * (0.9 + R() * 0.35);
      }
      t += 0.5 + R() * 2.2;
    }
  }
  kat(v, suz(doner(R, (g) => suz(g, HZ_ORTAM, 'b', 480, 0.6)), HZ_ORTAM, 'a', 1800), 0.5);
  return bitir(suz(suz(v, HZ_ORTAM, 'a', 3200), HZ_ORTAM, 'u', 230), 0.8, 0) as Float32Array<ArrayBuffer>;
}
/** Cadde: uzak uğultu, arada geçen arabalar */
function trafik(R: Rast): Float32Array<ArrayBuffer> {
  const v = dalga(doner(R, (g) => suz(suz(g, HZ_ORTAM, 'a', 420), HZ_ORTAM, 'u', 90)), R, 0.5, 1);
  for (let k = 0; k < 5; k++) {
    const sn = 2.2 + R() * 1.4;
    const lastik = suz(gurultu(sn, R, HZ_ORTAM), HZ_ORTAM, 'b', 750 + R() * 500, 0.7);
    const mf = 62 + R() * 40;
    let e = 0;
    for (let i = 0; i < lastik.length; i++) {
      const u = i / lastik.length;
      // Yaklaşırken tiz, geçince pes
      e += (mf * (1.06 - 0.12 / (1 + Math.exp(-(u - 0.5) * 18)))) / HZ_ORTAM;
      lastik[i] = (lastik[i] * 1.1 + 0.16 * Math.sin(P2 * 2 * e) + 0.12 * Math.sin(P2 * 3 * e) + 0.08 * Math.sin(P2 * 5 * e)) * Math.exp(-(((u - 0.5) / 0.17) ** 2));
    }
    kat(v, lastik, 0.5 + R() * 0.5, Math.round(((k + R() * 0.7) / 5) * v.length), true);
  }
  return bitir(v, 0.8, 0) as Float32Array<ArrayBuffer>;
}
const ruzgar = (R: Rast) => bitir(dalga(kat(doner(R, (g) => suz(g, HZ_ORTAM, 'b', 330, 0.8)), dalga(doner(R, (g) => suz(g, HZ_ORTAM, 'b', 820, 1.6)), R, 0, 0.6, 7)), R, 0.25, 1, 5), 0.8, 0);
/** Akan su: hışırtı ve kabarcıklar */
function su(R: Rast): Float32Array<ArrayBuffer> {
  const v = doner(R, (g) => suz(g, HZ_ORTAM, 'b', 1900, 0.4)).map((x) => x * 0.5);
  for (let k = 0; k < 520; k++) {
    const f = 420 + R() ** 2 * 1700;
    const sn = 0.02 + R() * 0.05;
    const b = yer(sn, HZ_ORTAM);
    let e = 0;
    for (let i = 0; i < b.length; i++) {
      e += (f * (1 + (0.5 * i) / b.length)) / HZ_ORTAM;
      b[i] = Math.sin(P2 * e) * Math.exp((-4 * i) / b.length) * Math.min(1, i / 30);
    }
    kat(v, b, 0.1 + R() * 0.3, Math.round(R() * v.length), true);
  }
  return bitir(v, 0.8, 0) as Float32Array<ArrayBuffer>;
}
/** Serçe cıvıltıları ve bir iki uzun ötüş */
function kus(R: Rast): Float32Array<ArrayBuffer> {
  const v = yer(DONUS, HZ_ORTAM);
  const ot = (t: number, f0: number, f1: number, sn: number, g: number) => {
    const b = yer(sn, HZ_ORTAM);
    let e = 0;
    for (let i = 0; i < b.length; i++) {
      const u = i / b.length;
      e += (f0 + (f1 - f0) * u + 260 * Math.sin(P2 * 2.5 * u)) / HZ_ORTAM;
      b[i] = Math.sin(P2 * e) * Math.sin(Math.PI * u) ** 1.4;
    }
    kat(v, b, g, Math.round(t * HZ_ORTAM), true);
  };
  for (let k = 0; k < 15; k++) {
    const t0 = R() * DONUS;
    const f = 3300 + R() * 1900;
    const g = 0.15 + R() * 0.6;
    const n = 2 + Math.floor(R() * 5);
    for (let i = 0; i < n; i++) ot(t0 + i * (0.12 + R() * 0.05), f * (1 + R() * 0.12), f * (0.72 + R() * 0.2), 0.05 + R() * 0.04, g);
  }
  for (let k = 0; k < 3; k++) for (let i = 0, t0 = R() * DONUS, f = 2300 + R() * 700; i < 4; i++) ot(t0 + i * 0.24, f, f * (i % 2 ? 1.25 : 0.86), 0.19, 0.3);
  return bitir(v, 0.7, 0) as Float32Array<ArrayBuffer>;
}
/** Kıra Dağı: ağustos böceği ve sürüden gelen çan */
function dag(R: Rast): Float32Array<ArrayBuffer> {
  const bocek = doner(R, (g) => suz(suz(g, HZ_ORTAM, 'b', 5200, 6), HZ_ORTAM, 'b', 5200, 4));
  const vurus = Math.round(17 * DONUS);
  const v = dalga(bocek.map((x, i) => x * (0.25 + 0.75 * Math.max(0, Math.sin((P2 * vurus * i) / bocek.length)))), R, 0.1, 0.9, 3).map((x) => x * 0.9);
  for (let k = 0; k < 11; k++) {
    const f = [610, 700, 830, 545][k % 4] * (1 + R() * 0.01);
    const b = yer(0.6, HZ_ORTAM);
    for (const [m, g, d] of [[1, 1, 0.16], [2.1, 0.7, 0.08], [2.93, 0.5, 0.06], [4.4, 0.3, 0.03]]) for (let i = 0; i < b.length; i++) b[i] += g * Math.sin((P2 * f * m * i) / HZ_ORTAM) * Math.exp(-i / HZ_ORTAM / d);
    kat(v, b, 0.1 + R() * 0.16, Math.round(R() * v.length), true);
  }
  return bitir(v, 0.7, 0) as Float32Array<ArrayBuffer>;
}

// ------------------------------------------------------------------ Hepsi

/** Sırayla üretir; önce müzik ve ayak, sonra sokak */
export function* tinilar(): Generator<Tini> {
  const R = rast(72);
  for (const [i, f] of PERDE.baglama.entries()) yield { ad: `baglama${i}`, hz: HZ, v: baglama(f, R) };
  // Tokmağın tok "güm"ü telefon hoparlöründen çıkmaz; deriye çarpışı (350–1100 Hz) duyurur
  yield { ad: 'gum', hz: HZ, v: bitir(kat(kat(kat(deri(150, 78, 0.03, 0.12, 0.6), deri(520, 345, 0.012, 0.045, 0.3), 0.55), vur(0.2, R, 0.035, 'b', 560, 0.8), 2.2), vur(0.03, R, 0.007, 'b', 1700), 1.6), 0.95) };
  yield { ad: 'cubuk', hz: HZ, v: bitir(kat(kat(vur(0.16, R, 0.016, 'b', 2500, 0.8), deri(480, 330, 0.008, 0.022, 0.16), 0.35), vur(0.16, R, 0.03, 'b', 900, 1.2), 0.5), 0.6) };
  yield { ad: 'dum', hz: HZ, v: bitir(kat(kat(kat(deri(200, 122, 0.02, 0.12, 0.6), deri(560, 400, 0.012, 0.04, 0.3), 0.4), vur(0.15, R, 0.025, 'b', 750, 0.8), 1.6), ziller(R, 0.5, 0.05), 0.06), 0.85) };
  yield { ad: 'tek', hz: HZ, v: bitir(kat(kat(deri(560, 430, 0.01, 0.03, 0.4), vur(0.1, R, 0.012, 'b', 2600), 1), ziller(R, 0.4, 0.07), 0.25), 0.6) };
  yield { ad: 'zil', hz: HZ, v: bitir(ziller(R, 0.35, 0.06), 0.4) };
  yield { ad: 'alkis', hz: HZ, v: alkis(R) };
  for (const y of ['tas', 'cim'] as const) for (let i = 0; i < 4; i++) yield { ad: `${y}${i}`, hz: HZ, v: adim(y, R) };
  for (const [i, f] of PERDE.zurna.entries()) yield { ad: `zurna${i}`, hz: HZ, v: zurna(f, R) };
  for (const [i, f] of PERDE.kaval.entries()) yield { ad: `kaval${i}`, hz: HZ, v: kaval(f, R) };
  for (const [ad, uret] of Object.entries({ su, ruzgar, trafik, kus, dag, kalabalik })) yield { ad, hz: HZ_ORTAM, v: uret(R) };
}
