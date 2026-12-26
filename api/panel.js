/** Reklam paneli: giriş, reklam ekleme, düzenleme, silme, WhatsApp numarası ve sayılar. Sayfası yetistir/panel içindedir */
import { createHash, randomBytes } from 'node:crypto';
import { KATEGORILER, PAKETLER, RENKLER } from '../yetistir/src/esnaflar.js';
import { AYAR, ESNAF, ayAdi, ayniSite, bugun, cevap, cikisCerezi, depo, depoVar, girili, girisCerezi, gorselAdi, nesne, sifre, sifreDogru } from './_depo.js';

const hata = (yazi, status = 400) => cevap({ hata: yazi }, status);
const EN_AZ = 10;
const GORSEL_ENCOK = 200_000;

/** Panel açılabilir mi; açılamazsa ne yapılacağını söyler */
const kapali = () =>
  !depoVar() ? hata('Depo bağlı değil. Vercel’de Storage bölümünden Upstash Redis ekleyip projeye bağla, sonra yeniden yayınla.', 503)
  : sifre().length < EN_AZ ? hata(`Panel şifresi yok ya da kısa. Vercel’de PANEL_SIFRE adıyla en az ${EN_AZ} karakterlik bir şifre yaz, sonra yeniden yayınla.`, 503)
  : null;

const yazi = (v, n) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
const gun = (v) => (/^\d{4}-\d\d-\d\d$/.test(v ?? '') ? v : '');

/** 0532 … ve 532 … biçimindeki numaraları WhatsApp'ın istediği 90532… yapar */
export const numara = (v) => {
  const r = String(v ?? '').replace(/\D/g, '').replace(/^00/, '');
  return /^0?5\d{9}$/.test(r) ? `90${r.slice(-10)}` : r;
};

function temizle(v) {
  const r = {
    ad: yazi(v.ad, 40),
    kategori: Object.hasOwn(KATEGORILER, v.kategori) ? v.kategori : 'diger',
    paket: Object.hasOwn(PAKETLER, v.paket) ? v.paket : 'bronz',
    aciklama: yazi(v.aciklama, 90),
    satir: yazi(v.satir, 80),
    telefon: yazi(v.telefon, 20).replace(/[^\d+ ()-]/g, ''),
    adres: yazi(v.adres, 300),
    renk: RENKLER[v.renk] ? Number(v.renk) : 0,
    bas: gun(v.bas),
    son: gun(v.son),
    acik: v.acik !== false,
  };
  if (!r.ad) return 'Dükkânın adını yaz.';
  if (r.adres && !(URL.canParse(r.adres) && new URL(r.adres).protocol === 'https:')) return 'Bağlantı https:// ile başlamalı.';
  if (r.bas && r.son && r.son < r.bas) return 'Bitiş günü başlangıçtan önce olamaz.';
  return r;
}

const resimMi = (b) => (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) || (b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP');
const sade = (s) => s.toLocaleLowerCase('tr').replace(/[çğıöşüâîû]/g, (c) => 'cgiosuaiu'['çğıöşüâîû'.indexOf(c)]).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 24);

/** Üç ayın sayıları: esnaf → gün → olay */
async function hepsi() {
  const [y, a] = bugun().split('-').map(Number);
  const aylar = [0, 1, 2].map((k) => ayAdi(new Date(Date.UTC(y, a - 1 - k, 1)).toISOString()));
  const [e, ay, ...s] = await depo(['HGETALL', ESNAF], ['HGETALL', AYAR], ...aylar.map((k) => ['HGETALL', k]));
  const sayilar = {};
  for (const [k, n] of s.flatMap((q) => Object.entries(nesne(q)))) {
    const [id, g, olay] = k.split('|');
    ((sayilar[id] ??= {})[g] ??= {})[olay] = Number(n);
  }
  return { bugun: bugun(), yerel: !!process.env.KOS_YEREL, whatsapp: nesne(ay).whatsapp ?? '', esnaflar: Object.values(nesne(e)).map((q) => JSON.parse(q)), sayilar };
}

async function islem(req, v) {
  switch (v.is) {
    case 'liste':
      return cevap(await hepsi());
    case 'cikis':
      return cevap({}, 200, { 'set-cookie': cikisCerezi(req) });
    case 'ayar': {
      const n = numara(v.whatsapp);
      if (n && !/^\d{10,15}$/.test(n)) return hata('Numara eksik görünüyor. Örneğin 0532 000 00 00 gibi yaz.');
      await depo(['HSET', AYAR, 'whatsapp', n]);
      return cevap(await hepsi());
    }
    case 'kaydet': {
      const r = temizle(v.esnaf ?? {});
      if (typeof r === 'string') return hata(r);
      const id = v.esnaf.id;
      const [eski] = id ? await depo(['HGET', ESNAF, String(id)]) : [null];
      if (id && !eski) return hata('Bu reklam silinmiş.', 404);
      const e = eski ? JSON.parse(eski) : null;
      r.id = e?.id ?? `${sade(r.ad) || 'esnaf'}-${randomBytes(3).toString('hex')}`;
      r.eklendi = e?.eklendi ?? bugun();
      // gorsel: yazılmamışsa eskisi kalır, boşsa kalkar, doluysa yenisi yüklenir
      r.gorsel = v.gorsel === undefined ? (e?.gorsel ?? '') : '';
      const k = [];
      if (v.gorsel) {
        const b = Buffer.from(String(v.gorsel), 'base64');
        if (b.length > GORSEL_ENCOK || !resimMi(b)) return hata('Görsel yüklenemedi, başka bir resim dene.');
        r.gorsel = createHash('sha256').update(b).digest('hex').slice(0, 24);
        k.push(['SET', gorselAdi(r.gorsel), b.toString('base64')]);
      }
      await depo(...k, ['HSET', ESNAF, r.id, JSON.stringify(r)]);
      await artikSil(e?.gorsel);
      return cevap({ ...(await hepsi()), id: r.id });
    }
    case 'sil': {
      const [eski] = await depo(['HGET', ESNAF, String(v.id)]);
      if (eski) {
        await depo(['HDEL', ESNAF, String(v.id)]);
        await artikSil(JSON.parse(eski).gorsel);
      }
      return cevap(await hepsi());
    }
  }
  return hata('Bilinmeyen istek.');
}

/** Hiçbir reklamda kullanılmayan görsel depoda yer tutmasın */
async function artikSil(k) {
  if (!k) return;
  const [e] = await depo(['HGETALL', ESNAF]);
  if (!Object.values(nesne(e)).some((q) => JSON.parse(q).gorsel === k)) await depo(['DEL', gorselAdi(k)]);
}

export async function POST(req) {
  if (!ayniSite(req)) return hata('Bu sayfadan girilemez.', 403);
  const k = kapali();
  if (k) return k;
  let v;
  try {
    v = await req.json();
  } catch {
    return hata('İstek anlaşılmadı.');
  }
  try {
    if (v?.is === 'giris') {
      // Şifre denemesi: bütün dünyadan dakikada en çok 10
      const m = `kos:deneme:${Math.floor(Date.now() / 60000)}`;
      const [n] = await depo(['INCR', m], ['EXPIRE', m, 120]);
      if (n > 10) return hata('Çok deneme oldu, bir dakika bekle.', 429);
      if (!sifreDogru(v.sifre)) return hata('Şifre yanlış.', 401);
      return cevap(await hepsi(), 200, { 'set-cookie': girisCerezi(req) });
    }
    if (!girili(req)) return hata('', 401);
    return await islem(req, v ?? {});
  } catch (h) {
    console.error(h);
    return hata('Depoya ulaşılamadı, birazdan yeniden dene.', 502);
  }
}
