/** Reklam paneli: giriş, reklam ekleme, düzenleme, silme, Instagram adı ve sayılar. Sayfası yetistir/panel içindedir */
import { createHash, randomBytes } from 'node:crypto';
import { ALANLAR, KATEGORILER, RENKLER, dolu } from '../yetistir/src/esnaflar.js';
import { ayniSite, bugun, cevap, cikisCerezi, girili, girisCerezi, sifreDogru } from './depo.js';

const hata = (yazi, status = 400) => cevap({ hata: yazi }, status);
const EN_AZ = 10;
const GORSEL_ENCOK = 200_000;

/** Şifre denemesi: bütün dünyadan dakikada en çok bu kadar */
const DENEME = 10;
let deneme = { dakika: 0, kez: 0 };

const yazi = (v, n) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
const gun = (v) => (/^\d{4}-\d\d-\d\d$/.test(v ?? '') ? v : '');

/** @ad, ad ya da profilin bağlantısı yazılabilir; yalnız kullanıcı adı kalır */
const instagramAdi = (v) => yazi(v, 200).replace(/^(https?:\/\/)?(www\.)?instagram\.com\//i, '').replace(/^@/, '').split(/[/?#]/)[0].toLowerCase();

function temizle(v) {
  const r = {
    ad: yazi(v.ad, 40),
    kategori: Object.hasOwn(KATEGORILER, v.kategori) ? v.kategori : 'diger',
    alanlar: Object.keys(ALANLAR).filter((a) => Array.isArray(v.alanlar) && v.alanlar.includes(a)),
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
  if (!r.alanlar.length) return 'En az bir reklam alanı seç.';
  if (r.adres && !(URL.canParse(r.adres) && new URL(r.adres).protocol === 'https:')) return 'Bağlantı https:// ile başlamalı.';
  if (r.bas && r.son && r.son < r.bas) return 'Bitiş günü başlangıçtan önce olamaz.';
  return r;
}

const resimMi = (b) => (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) || (b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP');
const sade = (s) => s.toLocaleLowerCase('tr').replace(/[çğıöşüâîû]/g, (c) => 'cgiosuaiu'['çğıöşüâîû'.indexOf(c)]).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 24);

/** Reklamlar ve son üç ayın sayıları: esnaf → gün → olay */
function hepsi({ depo, yerel }) {
  const [y, a] = bugun().split('-').map(Number);
  const sayilar = {};
  for (const q of depo.sayilar(new Date(Date.UTC(y, a - 3, 1)).toISOString().slice(0, 10))) ((sayilar[q.id] ??= {})[q.gun] ??= {})[q.olay] = q.kez;
  return { bugun: bugun(), yerel: !!yerel, instagram: depo.instagram(), esnaflar: depo.esnaflar(), sayilar };
}

function islem(req, v, o) {
  const { depo } = o;
  switch (v.is) {
    case 'liste':
      return cevap(hepsi(o));
    case 'cikis':
      return cevap({}, 200, { 'set-cookie': cikisCerezi(req) });
    case 'ayar': {
      const n = instagramAdi(v.instagram);
      if (n && !/^[a-z0-9._]{1,30}$/.test(n)) return hata('Instagram adında yalnız İngilizce harf, rakam, nokta ve alt çizgi olur. Örneğin batmandakos gibi yaz.');
      depo.instagramYaz(n);
      return cevap(hepsi(o));
    }
    case 'kaydet': {
      const r = temizle(v.esnaf ?? {});
      if (typeof r === 'string') return hata(r);
      const id = v.esnaf.id;
      const e = id ? depo.esnaf(String(id)) : null;
      if (id && !e) return hata('Bu reklam silinmiş.', 404);
      const yersiz = r.acik ? r.alanlar.filter((a) => dolu(depo.esnaflar(), a, r.bas, r.son, id) >= ALANLAR[a].adet) : [];
      if (yersiz.length) return hata(`Bu günlerde boş yer yok: ${yersiz.map((a) => ALANLAR[a].ad).join(', ')}.`);
      r.id = e?.id ?? `${sade(r.ad) || 'esnaf'}-${randomBytes(3).toString('hex')}`;
      r.eklendi = e?.eklendi ?? bugun();
      // gorsel: yazılmamışsa eskisi kalır, boşsa kalkar, doluysa yenisi yüklenir
      r.gorsel = v.gorsel === undefined ? (e?.gorsel ?? '') : '';
      if (v.gorsel) {
        const b = Buffer.from(String(v.gorsel), 'base64');
        if (b.length > GORSEL_ENCOK || !resimMi(b)) return hata('Görsel yüklenemedi, başka bir resim dene.');
        r.gorsel = createHash('sha256').update(b).digest('hex').slice(0, 24);
        depo.gorselYaz(r.gorsel, b.toString('base64'));
      }
      depo.esnafYaz(r);
      artikSil(depo, e?.gorsel);
      return cevap({ ...hepsi(o), id: r.id });
    }
    case 'sil': {
      const e = depo.esnaf(String(v.id));
      if (e) {
        depo.esnafSil(e.id);
        artikSil(depo, e.gorsel);
      }
      return cevap(hepsi(o));
    }
  }
  return hata('Bilinmeyen istek.');
}

/** Hiçbir reklamda kullanılmayan görsel depoda yer tutmasın */
function artikSil(depo, k) {
  if (k && !depo.esnaflar().some((e) => e.gorsel === k)) depo.gorselSil(k);
}

export async function POST(req, o) {
  if (!ayniSite(req)) return hata('Bu sayfadan girilemez.', 403);
  const { sifre } = o;
  if (sifre.length < EN_AZ) return hata(`Panel şifresi yok ya da kısa. Cloudflare’de PANEL_SIFRE adıyla en az ${EN_AZ} karakterlik bir şifre yaz.`, 503);
  let v;
  try {
    v = await req.json();
  } catch {
    return hata('İstek anlaşılmadı.');
  }
  if (v?.is === 'giris') {
    const dakika = Math.floor(Date.now() / 60000);
    if (deneme.dakika !== dakika) deneme = { dakika, kez: 0 };
    if (++deneme.kez > DENEME) return hata('Çok deneme oldu, bir dakika bekle.', 429);
    if (!sifreDogru(v.sifre, sifre)) return hata('Şifre yanlış.', 401);
    return cevap(hepsi(o), 200, { 'set-cookie': girisCerezi(req, sifre) });
  }
  if (!girili(req, sifre)) return hata('', 401);
  return islem(req, v ?? {}, o);
}
