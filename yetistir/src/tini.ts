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
  mey: [261.63, 329.63, 440],
  esaz: [293.66, 392, 523.25],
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
/** Mey: kalın kamıştan, boğuk ve insan sesine yakın; ağır titrer */
function mey(f: number, R: Rast): Float32Array<ArrayBuffer> {
  const tepe = (hz: number, o: number, w: number) => Math.exp(-(((hz - o) / w) ** 2));
  const v = ufle(f, 3.8, 0.06, [5, 0.011, 0.3], (n, hz) => (n % 2 ? 1 : 0.45) / n ** 1.15 + 0.5 * tepe(hz, 620, 230) + 0.22 * tepe(hz, 1500, 420), 11);
  return bitir(kat(v, suz(gurultu(3.8, R), HZ, 'b', 1300, 1.5), 0.12), 0.7, 0.12);
}
/** Düğünün elektro bağlaması: manyetikten hoparlöre, hafif çatlak ve uzun */
function esaz(f: number, R: Rast): Float32Array<ArrayBuffer> {
  const sn = 1.9;
  const v = tel(f * 1.0016, sn, R, 0.8, 3.4);
  kat(v, tel(f * 0.9984, sn, R, 0.78, 3.1), 0.9, Math.round(0.003 * HZ));
  bitir(v, 1, 0.02);
  for (let i = 0; i < v.length; i++) v[i] = Math.tanh(v[i] * 3.6) * 0.8;
  return bitir(kat(suz(suz(v.slice(), HZ, 'a', 4200), HZ, 'u', 160), suz(v, HZ, 'b', 1500, 1.1), 0.6), 0.75, 0.25);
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
/** Erbanenin kasnağındaki halkalar: vuruştan sonra şıngırdayarak durulur */
const halkalar = (R: Rast, sn: number, sonme: number) => {
  const v = yer(sn);
  for (let k = 0; k < 16; k++) {
    const t0 = R() ** 1.7 * sonme * 2.2;
    const f = 3100 + R() * 4200;
    for (let i = Math.round(t0 * HZ); i < v.length; i++) v[i] += (Math.sin((P2 * f * i) / HZ) + 0.6 * Math.sin((P2 * f * 1.47 * i) / HZ)) * Math.exp(-(i / HZ - t0) / 0.022) * (1 - (0.6 * k) / 16) * 0.3;
  }
  return v;
};
const alkis = (R: Rast) => {
  const v = yer(0.3);
  // Birkaç kişi aynı anda vurmaz: her biri birkaç milisaniye kayar
  for (let k = 0; k < 7; k++) kat(v, vur(0.16, R, 0.014 + R() * 0.02, 'b', 950 + R() * 900, 1.1), 0.5 + R() * 0.5, Math.round(R() * 0.022 * HZ));
  return bitir(v, 0.7);
};

// ------------------------------------------------------------------ Batman'ın sesleri: arada bir duyulanlar

/** Zılgıt: birkaç kadın, dil damağa vurdukça ses ikiye bölünür; tepeye çıkıp sonunda düşer */
function zilgit(R: Rast): Float32Array<ArrayBuffer> {
  const v = yer(1.9);
  for (let k = 0; k < 4; k++) {
    const [f0, hiz, bas, sn] = [820 + R() * 260, 10.5 + R() * 2.5, k * 0.07 + R() * 0.1, 1.35 + R() * 0.3];
    let [e, dil] = [R(), R()];
    const b = yer(sn);
    for (let i = 0; i < b.length; i++) {
      const u = i / b.length;
      dil += hiz / HZ;
      const vurus = 0.5 + 0.5 * Math.sin(P2 * dil);
      e += (f0 * (0.86 + 0.14 * Math.min(1, u * 7) - 0.16 * Math.max(0, u - 0.86) * 7) * (1 + 0.075 * vurus)) / HZ;
      b[i] = (Math.sin(P2 * e) + (0.55 - 0.2 * vurus) * Math.sin(P2 * 2 * e) + 0.4 * vurus * Math.sin(P2 * 3 * e) + 0.12 * Math.sin(P2 * 4 * e)) * (0.22 + 0.78 * vurus ** 1.5) * Math.min(1, u * 14) * Math.min(1, (1 - u) * 9);
    }
    // Biri önde çeker, ötekiler arkadan katılır; yoksa titreme birbirine karışıp silinir
    kat(v, b, k ? 0.28 + R() * 0.14 : 1.2, Math.round(bas * HZ));
  }
  return bitir(v, 0.8);
}
/** Kasabın satırı: kütükte dört beş vuruş, arkasından bıçak bilemesi */
function satir(R: Rast, bile: boolean): Float32Array<ArrayBuffer> {
  const v = yer(2.3);
  const n = bile ? 3 : 6;
  for (let i = 0; i < n; i++) {
    const g = 0.7 + R() * 0.4;
    const t = Math.round((0.02 + i * 0.21 + R() * 0.025) * HZ);
    kat(v, deri(640, 410, 0.008, 0.035, 0.3), 0.7 * g, t);
    kat(v, vur(0.12, R, 0.012, 'b', 1700, 1), 1.6 * g, t);
    kat(v, celik(R, 2900, 0.05, 0.25), 0.12 * g, t);
  }
  if (bile) for (let i = 0; i < 4; i++) {
    const b = celik(R, i % 2 ? 3500 : 3000, 0.09, 0.3);
    const s = suz(gurultu(0.3, R), HZ, 'b', 4300, 1.6);
    for (let k = 0; k < b.length; k++) b[k] = (b[k] * 0.35 + s[k] * 0.9) * Math.sin(Math.PI * Math.min(1, k / b.length)) ** 0.6;
    kat(v, b, 0.8, Math.round((0.85 + i * 0.32) * HZ));
  }
  return bitir(v, 0.75);
}
/** Vurulan çelik ya da cam: birbirinin katı olmayan tınılar */
function celik(R: Rast, f: number, sonme: number, sn: number): Float32Array {
  const v = yer(sn);
  for (const [m, g, k] of [[1, 1, 1], [2.32, 0.5, 0.6], [2.76, 0.4, 0.55], [4.1, 0.2, 0.35]]) {
    const w = (P2 * f * m * (1 + (R() - 0.5) * 0.01)) / HZ;
    if (w < 3) for (let i = 0; i < v.length; i++) v[i] += g * Math.sin(w * i) * Math.exp(-i / HZ / (sonme * k));
  }
  return v;
}
/** İnce belli bardakta kaşık: karıştırır, kenara iki kez vurur, tabağa bırakır */
function bardak(R: Rast): Float32Array<ArrayBuffer> {
  const v = yer(2.2);
  const f = 2350 + R() * 500;
  const n = 7 + Math.floor(R() * 3);
  for (let i = 0; i < n; i++) kat(v, celik(R, f * (i % 2 ? 1.04 : 1), 0.05, 0.25), 0.45 + R() * 0.3, Math.round((i * 0.118 + R() * 0.02) * HZ));
  for (const t of [0.1, 0.27]) kat(v, celik(R, f * 0.97, 0.16, 0.7), 1, Math.round((n * 0.118 + t) * HZ));
  kat(v, celik(R, 1500, 0.05, 0.3), 0.7, Math.round((n * 0.118 + 0.58) * HZ));
  return bitir(v, 0.7);
}
/** Çarşı: tablanın tekeri taşta takırdar, kefeli terazi şangırdar */
function tabla(R: Rast): Float32Array<ArrayBuffer> {
  const v = yer(2.4);
  for (let t = 0; t < 1.3; t += 0.085 + R() * 0.05) {
    kat(v, deri(420, 300, 0.01, 0.025, 0.15), 0.3 + R() * 0.4, Math.round(t * HZ));
    kat(v, vur(0.08, R, 0.012, 'b', 900 + R() * 700, 1.2), 0.5 + R() * 0.7, Math.round(t * HZ));
  }
  for (const [t, f] of [[1.45, 1250], [1.6, 1420], [1.86, 1250]]) kat(v, celik(R, f, 0.11, 0.5), 0.55, Math.round(t * HZ));
  return bitir(v, 0.7);
}
/** Düğün konvoyu: gelin arabasının peşinde "dıt dıt, dı-dı-dıt" diye korna çalanlar, biraz uzaktan */
function konvoy(R: Rast): Float32Array<ArrayBuffer> {
  const v = yer(3.1);
  const bas = (t: number, sn: number, f: number, g: number) => {
    const b = yer(sn);
    for (const [m, k] of [[1, 1], [1.26, 0.9]]) for (let n = 1; n < 8; n++) for (let i = 0; i < b.length; i++) b[i] += (k / n) * Math.sin((P2 * f * m * n * i) / HZ);
    for (let i = 0; i < b.length; i++) b[i] *= Math.min(1, i / 160, (b.length - i) / 260);
    kat(v, b, g, Math.round(t * HZ));
  };
  const D: [number, number][] = [[0, 0.17], [0.32, 0.17], [0.64, 0.09], [0.8, 0.09], [0.96, 0.24]];
  const f = 370 + R() * 50;
  for (const [t, sn] of D) bas(t, sn, f, 1);
  for (const [t, sn] of D) bas(1.32 + t, sn, f * 1.19, 0.6);
  suz(suz(v, HZ, 'a', 2300), HZ, 'u', 300);
  // Binaların arasında yankılanır
  return bitir(kat(v, v.slice(), 0.28, Math.round(0.19 * HZ)), 0.7, 0.1);
}
/** Kınalı keklik: "gıg gıg gıg gıgırak" diye hızlanan ötüş */
function keklik(R: Rast): Float32Array<ArrayBuffer> {
  const v = yer(2.6);
  const f0 = 560 + R() * 80;
  const ot = (t: number, sn: number, k: number, g: number) => {
    const b = yer(sn);
    let e = 0;
    for (let i = 0; i < b.length; i++) {
      const u = i / b.length;
      e = (e + (f0 * k * (0.86 + 0.3 * Math.sin(Math.PI * u))) / HZ) % 1;
      b[i] = (e * 2 - 1 + (R() - 0.5) * 0.5) * Math.sin(Math.PI * u) ** 0.6;
    }
    kat(v, kat(suz(b.slice(), HZ, 'b', 1650, 2.4), suz(b, HZ, 'b', 2900, 3), 0.6), g, Math.round(t * HZ));
  };
  let t = 0;
  for (let i = 0; i < 5; i++, t += 0.27 - i * 0.022) ot(t, 0.085, 1, 0.5 + i * 0.09);
  for (let i = 0; i < 3; i++, t += 0.36) ot(t, 0.07, 1.05, 0.85), ot(t + 0.1, 0.17, 1.22, 1);
  return bitir(v, 0.7);
}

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
/** Dönen sesi süzer: süzgeç önce bir tur ısınır, başa dönerken tıklamaz */
function suzDon(v: Float32Array, tip: 'a' | 'u' | 'b', f: number, q = 0.7): Float32Array {
  const c = new Float32Array(v.length * 2);
  c.set(v);
  c.set(v, v.length);
  return suz(c, HZ_ORTAM, tip, f, q).slice(v.length);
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
  kat(v, doner(R, (g) => suz(suz(g, HZ_ORTAM, 'b', 480, 0.6), HZ_ORTAM, 'a', 1800)), 0.5);
  return bitir(suzDon(suzDon(v, 'a', 3200), 'u', 230), 0.8, 0) as Float32Array<ArrayBuffer>;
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

/** At başlı petrol pompası: üç inip kalkış; yatağı gıcırdar, motoru pat pat atar, dibe varınca tok vurur */
function pompa(R: Rast): Float32Array<ArrayBuffer> {
  const v = yer(DONUS, HZ_ORTAM);
  const boy = DONUS / 3;
  for (let k = 0; k < 6; k++) {
    // Gıcırtı: tutunup kayan demir
    const [sn, f0, f1] = k % 2 ? [1.0, 150, 95] : [1.15, 88, 165];
    const b = yer(sn, HZ_ORTAM);
    let e = 0;
    for (let i = 0; i < b.length; i++) {
      const u = i / b.length;
      e += (f0 + (f1 - f0) * u + 9 * Math.sin(P2 * 6 * u)) / HZ_ORTAM;
      if (e >= 1) (e -= 1), (b[i] = 0.7 + R() * 0.6);
    }
    const c = kat(suz(b.slice(), HZ_ORTAM, 'b', k % 2 ? 1050 : 1250, 9), suz(b, HZ_ORTAM, 'b', k % 2 ? 2100 : 2450, 11), 0.7);
    for (let i = 0; i < c.length; i++) c[i] *= Math.sin((Math.PI * i) / c.length) * 5;
    kat(v, c, 1, Math.round((k * (boy / 2) + 0.2) * HZ_ORTAM), true);
    const t = yer(0.4, HZ_ORTAM);
    for (let i = 0; i < t.length; i++) t[i] = (Math.sin((P2 * 190 * i) / HZ_ORTAM) + 0.7 * Math.sin((P2 * 455 * i) / HZ_ORTAM)) * Math.exp(-i / HZ_ORTAM / 0.06);
    kat(v, t, 0.55, Math.round((k * (boy / 2) + 1.38) * HZ_ORTAM), true);
  }
  return bitir(patpat(v, R, 63, 0.3, 480), 0.8, 0) as Float32Array<ArrayBuffer>;
}
/** Motorun atışları: dönüşe tam sığan sayıda */
function patpat(v: Float32Array, R: Rast, adet: number, g: number, f: number): Float32Array {
  for (let k = 0; k < adet; k++) {
    const b = suz(gurultu(0.09, R, HZ_ORTAM).map((x, i) => x * Math.exp(-i / HZ_ORTAM / 0.016)), HZ_ORTAM, 'b', f, 1.3);
    kat(v, b, g * 3 * (k % 4 ? 0.75 : 1), Math.round((k / adet) * v.length + R() * 60), true);
  }
  return v;
}
/** Dicle'de gezi teknesi: uzaktan pat pat motor, gövdeye çarpan su */
const tekne = (R: Rast) => bitir(patpat(dalga(doner(R, (g) => suz(g, HZ_ORTAM, 'b', 700, 0.6)), R, 0.02, 0.12, 5), R, 81, 0.7, 560), 0.8, 0) as Float32Array<ArrayBuffer>;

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
  // Erbane: koca kasnak, ortası tok, kenarı şak; ikisinde de halkalar şıngırdar
  yield { ad: 'erdum', hz: HZ, v: bitir(kat(kat(kat(deri(190, 108, 0.022, 0.16, 0.7), deri(500, 370, 0.012, 0.05, 0.3), 0.45), vur(0.15, R, 0.025, 'b', 700, 0.8), 1.5), halkalar(R, 0.6, 0.11), 0.3), 0.85) };
  yield { ad: 'ertek', hz: HZ, v: bitir(kat(kat(deri(620, 470, 0.008, 0.035, 0.4), vur(0.1, R, 0.012, 'b', 2300), 1.1), halkalar(R, 0.4, 0.07), 0.45), 0.65) };
  yield { ad: 'erhalka', hz: HZ, v: bitir(halkalar(R, 0.4, 0.08), 0.42) };
  yield { ad: 'zil', hz: HZ, v: bitir(ziller(R, 0.35, 0.06), 0.4) };
  yield { ad: 'alkis', hz: HZ, v: alkis(R) };
  for (const y of ['tas', 'cim'] as const) for (let i = 0; i < 4; i++) yield { ad: `${y}${i}`, hz: HZ, v: adim(y, R) };
  for (const [i, f] of PERDE.zurna.entries()) yield { ad: `zurna${i}`, hz: HZ, v: zurna(f, R) };
  for (const [i, f] of PERDE.esaz.entries()) yield { ad: `esaz${i}`, hz: HZ, v: esaz(f, R) };
  for (const [i, f] of PERDE.kaval.entries()) yield { ad: `kaval${i}`, hz: HZ, v: kaval(f, R) };
  for (const [i, f] of PERDE.mey.entries()) yield { ad: `mey${i}`, hz: HZ, v: mey(f, R) };
  for (let i = 0; i < 2; i++) for (const [ad, uret] of Object.entries({ zilgit, bardak, tabla, konvoy, keklik, satir: (r: Rast) => satir(r, i > 0) })) yield { ad: `${ad}${i}`, hz: HZ, v: uret(R) };
  for (const [ad, uret] of Object.entries({ su, ruzgar, trafik, kus, dag, kalabalik, pompa, tekne })) yield { ad, hz: HZ_ORTAM, v: uret(R) };
}
