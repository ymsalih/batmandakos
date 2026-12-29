// Oyunun simgesi ve linkte görünen resim: `npm run simge`. Simge burada çizilir, linkin resmi açılıştaki logoyu (yetistir/index.html) kullanır:
// sekme simgesi (simge.svg, favicon.ico), telefonun ana ekranı (simge-*.png), linkin resmi (paylas.jpg)
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { KOK, ev, kapat, yaz } from './tarayici.mjs';

const P = join(KOK, 'yetistir/public');
const logo = readFileSync(join(KOK, 'yetistir/index.html'), 'utf8').match(/<svg class="logo".*?<\/svg>/)[0];
// Simge: petrol kuyusunun at başı pompası, arkasında güneş, zeminde kırmızı-beyaz forma çizgileri. 256 birimlik karede çizilir
const [KOYU, BEYAZ, KIRMIZI] = ['#14202a', '#fbf4e4', '#d42a1c'];
const yol = (l) => 'M' + l.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L') + 'z';
/** Mil, kirişin eğimi ve boyu */
const [MX, MY, EGIM, BOY] = [112, 92, -16, 112];
const kutup = (derece, r) => [MX + r * Math.cos((derece * Math.PI) / 180), MY + r * Math.sin((derece * Math.PI) / 180)];
const eksen = (u, v) => {
  const e = (EGIM * Math.PI) / 180;
  return [MX + u * Math.cos(e) - v * Math.sin(e), MY + u * Math.sin(e) + v * Math.cos(e)];
};
const KIRIS = yol([eksen(-78, -12.6), eksen(72, -15), eksen(72, 15), eksen(-78, 12.6)]);
const AGIRLIK = yol([eksen(-88, -20), eksen(-50, -20), eksen(-50, 30), eksen(-88, 30)]);
/** At başının dış yüzü mile göre çember yayıdır, gerçeğinde de öyledir */
const BAS = yol([kutup(-25, 66), kutup(-27, 83.5), kutup(-37, 102.8), ...Array.from({ length: 21 }, (_, i) => kutup(-34 + 2.7 * i, BOY)), kutup(20, 92.7), kutup(-5, 66)]);
const CUBUK = 'M215 110h8v96h-8z';
const AYAK = yol([[100, 92], [124, 92], [172, 212], [140, 212], [112, 136], [84, 212], [52, 212]]) + yol([[30, 204], [232, 204], [232, 224], [30, 224]]);
/** Küçük boyda çubuk ve taban okunmaz: yalnız iri ayak ve baş */
const AYAK_KUCUK = yol([[96, 92], [128, 92], [178, 224], [138, 224], [112, 146], [86, 224], [46, 224]]);
const pompa = (kucuk) => {
  const ayak = kucuk ? AYAK_KUCUK : AYAK + CUBUK;
  const d = ayak + KIRIS + BAS + AGIRLIK;
  const golge = `<path d="${d}"/><path d="${d}" transform="translate(-1 ${kucuk ? 3 : 7})"/>`;
  return `<g fill="${KOYU}" stroke="${KOYU}" stroke-width="${kucuk ? 20 : 17}" stroke-linejoin="round">${golge}</g><path d="${ayak}${KIRIS}" fill="${BEYAZ}"/><path d="${AGIRLIK}${BAS}" fill="${KIRMIZI}"/>${kucuk ? '' : `<circle cx="${MX}" cy="${MY}" r="11" fill="#ffc53d" stroke="${KOYU}" stroke-width="6"/>`}`;
};
/** r: köşe yuvarlağı; olcek: ortadaki resmin büyüklüğü (telefon simgeyi kendisi yuvarlar, kenardan pay ister) */
const simge = (r, olcek = 1, kucuk = false) => {
  const zemin = kucuk ? `<rect width="256" height="256" fill="${KIRMIZI}"/>` : Array.from({ length: 7 }, (_, i) => `<rect x="${((i * 256) / 7).toFixed(1)}" width="37" height="256" fill="${i % 2 ? BEYAZ : KIRMIZI}"/>`).join('') + '<rect width="256" height="256" fill="url(#i)"/>';
  const gunes = kucuk ? '<circle cx="132" cy="122" r="106" fill="url(#g)"/>' : `<circle cx="128" cy="131" r="103" fill="${KOYU}"/><circle cx="128" cy="126" r="103" fill="${KOYU}"/><circle cx="128" cy="126" r="96" fill="url(#g)"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="256" height="256"><defs><clipPath id="k"><rect width="256" height="256" rx="${r}"/></clipPath><linearGradient id="g" x2="0" y2="1"><stop stop-color="#ffd968"/><stop offset="1" stop-color="#f29a1f"/></linearGradient><linearGradient id="i" x2="0" y2="1"><stop stop-color="#fff" stop-opacity=".1"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#3a0803" stop-opacity=".3"/></linearGradient></defs><g clip-path="url(#k)">${zemin}<g transform="translate(128 128) scale(${olcek}) translate(-128 -128)">${gunes}<g transform="translate(${kucuk ? '124 128' : '128 132'}) scale(${kucuk ? 0.96 : 0.86}) skewX(-6) translate(-128 -138)">${pompa(kucuk)}</g></g></g></svg>`;
};
writeFileSync(join(P, 'simge.svg'), simge(56, 1, true));

await ev(`location.href = 'http://localhost:5199/panel/'; 0`);
await new Promise((r) => setTimeout(r, 1500));
await ev(`window.RESIM = async (u) => { const m = new Image(); m.src = u; await m.decode(); return m; };
window.SVG = (s) => RESIM('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s)); 0`);
const png = (svg, n) => ev(`await (async () => { const c = Object.assign(document.createElement('canvas'), { width: ${n}, height: ${n} }), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(await SVG(${JSON.stringify(svg)}), 0, 0, ${n}, ${n}); return c.toDataURL('image/png'); })()`);
for (const [ad, n, olcek] of [['simge-180', 180, 0.96], ['simge-192', 192, 0.96], ['simge-512', 512, 0.96], ['simge-maske', 512, 0.8]]) yaz(join(P, `${ad}.png`), await png(simge(0, olcek), n));

// favicon.ico: üç boy PNG tek dosyada
const l = await Promise.all([16, 32, 48].map(async (n) => [n, Buffer.from((await png(simge(56, 1, n < 48), n)).split(',')[1], 'base64')]));
const bas = Buffer.alloc(6 + 16 * l.length);
bas.writeUInt16LE(1, 2);
bas.writeUInt16LE(l.length, 4);
let yer = bas.length;
l.forEach(([n, b], i) => {
  const q = 6 + 16 * i;
  bas.writeUInt8(n, q);
  bas.writeUInt8(n, q + 1);
  bas.writeUInt16LE(1, q + 4);
  bas.writeUInt16LE(32, q + 6);
  bas.writeUInt32LE(b.length, q + 8);
  bas.writeUInt32LE(yer, q + 12);
  yer += b.length;
});
writeFileSync(join(P, 'favicon.ico'), Buffer.concat([bas, ...l.map(([, b]) => b)]));

// Linkin resmi: WhatsApp, Instagram, X 1200×630 ister; küçük tutulur, yoksa WhatsApp göstermez
const renkli = logo.replace('<svg class="logo"', '<svg xmlns="http://www.w3.org/2000/svg" width="974" height="600" overflow="visible"').replace('viewBox="0 -4 487 300"', 'viewBox="-24 -8 503 310"')
  .replace('</g>', '</g><style>.lg path{fill:#14202a;stroke:#14202a;stroke-width:15}.l1{fill:#fbf4e4}.l2{fill:#ffc53d}.l3{fill:#c8321f}</style>');
yaz(join(P, 'paylas.jpg'), await ev(`await (async () => {
  const [W, H] = [1200, 630], c = Object.assign(document.createElement('canvas'), { width: W, height: H }), x = c.getContext('2d');
  const [arka, kosan, logo] = await Promise.all([RESIM('/m/t/acilis_yan.webp'), RESIM('/m/t/boy_topcu.webp'), SVG(${JSON.stringify(renkli)})]);
  x.imageSmoothingQuality = 'high';
  x.drawImage(arka, 0, -30, W, W * 9 / 16);
  const g = x.createLinearGradient(0, 0, W, 0);
  g.addColorStop(0, 'rgba(13,21,28,.9)'); g.addColorStop(0.36, 'rgba(13,21,28,.62)'); g.addColorStop(0.6, 'rgba(13,21,28,0)');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.shadowColor = 'rgba(20,10,6,.45)'; x.shadowBlur = 26;
  x.drawImage(kosan, 560, 14, 330, 660);
  x.shadowBlur = 0;
  x.drawImage(logo, 44, 66, 500, 308);
  x.fillStyle = '#fff'; x.font = "700 34px 'Segoe UI', Arial, sans-serif"; x.fillText('Elma Sokağı’ndan Hasankeyf’e', 58, 446);
  x.fillStyle = '#ffc53d'; x.beginPath(); x.roundRect(58, 484, 330, 74, 14); x.fill();
  x.fillStyle = '#231a05'; x.font = "800 32px 'Segoe UI', Arial, sans-serif"; x.textAlign = 'center'; x.fillText('ÜCRETSİZ OYNA', 223, 533);
  return c.toDataURL('image/jpeg', 0.86);
})()`));
await kapat();
