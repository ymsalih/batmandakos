/** Esnaf paneli (/panel): reklamları ekler, düzenler, sayılarını gösterir. Sunucu tarafı sunucu/panel.js */
import { ALANLAR, KATEGORILER, OLAYLAR, RENKLER, dolu } from './esnaflar.js';
import type { Alan, Esnaf, Olay } from './esnaflar.js';

type Kayit = Esnaf & { acik: boolean; eklendi: string };
type Sayi = Partial<Record<Olay, number>>;
interface Veri {
  bugun: string;
  yerel: boolean;
  instagram: string;
  esnaflar: Kayit[];
  sayilar: Record<string, Record<string, Sayi>>;
}
const $ = <T extends HTMLElement = HTMLElement>(s: string, k: ParentNode = document) => k.querySelector<T>(s)!;
const ALAN = Object.entries(ALANLAR) as [Alan, (typeof ALANLAR)[Alan]][];
const OLAY = { ...Object.fromEntries(ALAN.map(([k, a]) => [k, a.ad])), acildi: 'Tam ekran açıldı', izlendi: 'Tam ekran sonuna dek izlendi', tik: 'Düğmesine dokunuldu' } as Record<Olay, string>;
/** Alanın görülmesi hangi olayla sayılır */
const gorulme = (a: Alan): Olay => (a === 'tam' ? 'acildi' : a);
const DURUM = { yayinda: 'Yayında', bekliyor: 'Başlamadı', bitti: 'Süresi bitti', kapali: 'Kapalı' };
let veri: Veri;

function el<K extends keyof HTMLElementTagNameMap>(ad: K, oz: Partial<HTMLElementTagNameMap[K]> = {}, ...ic: (Node | string)[]): HTMLElementTagNameMap[K] {
  const e = Object.assign(document.createElement(ad), oz);
  e.append(...ic);
  return e;
}
const sayi = (n = 0) => n.toLocaleString('tr');
const tarih = (g: string) => g.split('-').reverse().join('.');
const gorselYolu = (k: string) => `/api/gorsel?k=${k}`;

async function iste(v: object): Promise<Veri & { id?: string }> {
  let c: Response;
  try {
    c = await fetch('/api/panel', { method: 'POST', body: JSON.stringify(v) });
  } catch {
    throw new Error('Bağlantı yok, yeniden dene.');
  }
  const r = await c.json().catch(() => ({ hata: 'Panel sunucusuna ulaşılamadı.' }));
  if (c.ok && !r.hata) return r;
  if (c.status === 401 && !r.hata) girisAc();
  throw new Error(r.hata || 'Yeniden gir.');
}

const durum = (e: Kayit): keyof typeof DURUM => (!e.acik ? 'kapali' : e.bas && e.bas > veri.bugun ? 'bekliyor' : e.son && e.son < veri.bugun ? 'bitti' : 'yayinda');
/** Son 30 günün toplamı */
function toplam(id: string): Sayi {
  const ilk = new Date(Date.parse(veri.bugun) - 29 * 864e5).toISOString().slice(0, 10);
  const t: Sayi = {};
  for (const [g, s] of Object.entries(veri.sayilar[id] ?? {})) if (g >= ilk) for (const o of OLAYLAR) t[o] = (t[o] ?? 0) + (s[o] ?? 0);
  return t;
}

// ---------------------------------------------------------------- Giriş

function girisAc(hata = ''): void {
  for (const d of document.querySelectorAll('dialog')) d.close();
  $('#panel').hidden = true;
  $('#girisF').hidden = false;
  $('#girisF .hata').textContent = hata;
}
function goster(v: Veri): void {
  veri = v;
  $('#girisF').hidden = true;
  $('#panel').hidden = false;
  $('#yerel').hidden = !v.yerel;
  $<HTMLInputElement>('#ayarF input').value = v.instagram ? `@${v.instagram}` : '';
  $('#ayarNot').textContent = v.instagram ? 'Boş reklam yerlerindeki “Instagram’dan yaz” düğmesi bu sayfaya gider.' : 'Instagram adı yazılmamış: boş reklam yerlerinde “Instagram’dan yaz” düğmesi çıkmaz.';
  alanlariYaz();
  listele();
}
$('#girisF').onsubmit = async (e) => {
  e.preventDefault();
  const i = $<HTMLInputElement>('#girisF input');
  try {
    goster(await iste({ is: 'giris', sifre: i.value }));
    i.value = '';
  } catch (h) {
    $('#girisF .hata').textContent = (h as Error).message;
  }
};
$('#cikis').onclick = async () => {
  await iste({ is: 'cikis' }).catch(() => 0);
  girisAc();
};
$('#ayarF').onsubmit = async (e) => {
  e.preventDefault();
  try {
    goster(await iste({ is: 'ayar', instagram: $<HTMLInputElement>('#ayarF input').value }));
    $('#ayarNot').textContent = `Kaydedildi. ${$('#ayarNot').textContent}`;
  } catch (h) {
    $('#ayarNot').textContent = (h as Error).message;
  }
};

// ---------------------------------------------------------------- Liste

const secenek = (s: HTMLSelectElement, l: [string, string][]) => s.append(...l.map(([value, textContent]) => el('option', { value, textContent })));
const KAT = Object.entries(KATEGORILER);
const [sKat, sAlan, sDur] = ['#sKat', '#sAlan', '#sDur'].map((i) => $<HTMLSelectElement>(i));
secenek(sKat, [['', 'Hepsi'], ...KAT]);
secenek(sAlan, [['', 'Hepsi'], ...ALAN.map(([k, a]): [string, string] => [k, a.ad])]);
secenek(sDur, [['', 'Hepsi'], ...Object.entries(DURUM)]);
for (const s of [sKat, sAlan, sDur]) s.onchange = listele;

/** Hangi alanda kaç yer var, kaçı dolu, kim ne zaman çıkıyor */
function alanlariYaz(): void {
  const yayinda = veri.esnaflar.filter((e) => durum(e) === 'yayinda');
  const bos = toplam('bos');
  const doluluk = ALAN.map(([k, a]) => [k, a, yayinda.filter((e) => e.alanlar.includes(k))] as const);
  const [yer, satilan] = [ALAN.reduce((t, [, a]) => t + a.adet, 0), doluluk.reduce((t, [, , l]) => t + l.length, 0)];
  $('#ozet').textContent = `${yer} yerin ${satilan} tanesi dolu, ${yer - satilan} tanesi boş.`;
  $('#alanlar').replaceChildren(...doluluk.map(([k, a, l]) => {
    const n = [bos, ...l.map((e) => toplam(e.id))].reduce((t, s) => t + (s[gorulme(k)] ?? 0), 0);
    return el('li', {},
      el('img', { src: `/alan/${k}.webp?v=${__SURUM__}`, alt: `${a.ad}, oyunda`, loading: 'lazy' }),
      el('div', { className: 'bilgi' },
        el('p', { className: 'ad' }, el('b', { textContent: a.ad }), el('span', { className: l.length < a.adet ? 'yer' : 'yer tamam', textContent: l.length < a.adet ? `${a.adet} yerin ${l.length} tanesi dolu` : 'Hepsi dolu' })),
        el('p', { textContent: a.nerede }),
        el('p', { className: 'sayi', textContent: `Son 30 günde ${sayi(n)} kez göründü` }),
        ...l.map((e) => el('p', { className: 'kim', textContent: `${e.ad}${e.son ? `, son gün ${tarih(e.son)}` : ''}` }))));
  }));
}
function sayiYazisi(e: { id: string; alanlar: Alan[] }): string {
  const t = toplam(e.id);
  const l = e.alanlar.map((a) => `${ALANLAR[a].ad.toLocaleLowerCase('tr')} ${sayi(t[gorulme(a)])}`);
  return `Son 30 gün: ${[...l, `dokunma ${sayi(t.tik)}`].join(', ')}`;
}

function listele(): void {
  const l = veri.esnaflar.filter((e) => (!sKat.value || e.kategori === sKat.value) && (!sAlan.value || e.alanlar.includes(sAlan.value as Alan)) && (!sDur.value || durum(e) === sDur.value));
  l.sort((a, b) => a.ad.localeCompare(b.ad, 'tr'));
  const satirlar = l.map((e) => {
    const k = el('div', { className: 'kucuk' }, e.gorsel ? el('img', { src: gorselYolu(e.gorsel), alt: '' }) : e.ad);
    [k.style.background, k.style.color] = RENKLER[e.renk];
    const d = durum(e);
    const sure = e.bas || e.son ? `, ${[e.bas && `ilk gün ${tarih(e.bas)}`, e.son && `son gün ${tarih(e.son)}`].filter(Boolean).join(', ')}` : '';
    const git = el('a', { href: `/?esnaf=${e.id}`, target: '_blank', textContent: 'Oyunda gör' });
    git.hidden = d !== 'yayinda';
    return el('li', {}, k,
      el('div', { className: 'bilgi' }, el('b', { textContent: e.ad }), el('span', { className: `durum ${d}`, textContent: DURUM[d] }),
        el('p', { textContent: `${KATEGORILER[e.kategori]}${sure}` }), el('p', { className: 'sayi', textContent: sayiYazisi(e) })),
      el('div', { className: 'isler' }, el('button', { textContent: 'Düzenle', onclick: () => formAc(e) }), git, el('button', { textContent: 'Rapor', onclick: () => raporAc(e.id, e.ad) }), el('button', { textContent: 'Sil', onclick: () => sil(e) })));
  });
  if (!satirlar.length) satirlar.push(el('li', { className: 'bos', textContent: veri.esnaflar.length ? 'Bu süzgeçte reklam yok.' : 'Henüz reklam yok. “Yeni reklam” ile ilkini ekle; o zamana kadar yerlerde “Reklamın burada” yazar.' }));
  if (!sKat.value && !sAlan.value && !sDur.value) {
    const k = el('div', { className: 'kucuk', textContent: 'Reklamın burada' });
    [k.style.background, k.style.color] = RENKLER[0];
    satirlar.push(el('li', {}, k, el('div', { className: 'bilgi' }, el('b', { textContent: 'Boş yerler' }), el('p', { textContent: 'Satılmamış yerler kaç kez göründü' }), el('p', { className: 'sayi', textContent: sayiYazisi({ id: 'bos', alanlar: ALAN.map(([k]) => k) }) })), el('div', { className: 'isler' }, el('button', { textContent: 'Rapor', onclick: () => raporAc('bos', 'Boş yerler') }))));
  }
  $('#liste').replaceChildren(...satirlar);
}
async function sil(e: Kayit): Promise<void> {
  if (!confirm(`“${e.ad}” reklamı silinsin mi? Geri alınamaz. Yalnız durdurmak için Düzenle’den “Yayında olsun” işaretini kaldır.`)) return;
  try {
    goster(await iste({ is: 'sil', id: e.id }));
  } catch (h) {
    alert((h as Error).message);
  }
}
// ---------------------------------------------------------------- Ekleme ve düzenleme

const F = $<HTMLFormElement>('#esnafF');
const alan = (ad: string) => F.elements.namedItem(ad) as HTMLInputElement;
secenek(F.elements.namedItem('kategori') as HTMLSelectElement, KAT);
$('#secim').append(...ALAN.map(([k, a]) => el('label', {}, el('input', { type: 'checkbox', name: 'alan', value: k }), el('span', {}, el('b', { textContent: a.ad }), el('small', { textContent: a.nerede }), el('em')))));
const secili = (): Alan[] => new FormData(F).getAll('alan') as Alan[];
$('#renkler').append(
  ...RENKLER.map(([z, y], i) => {
    const l = el('label', {}, el('input', { type: 'radio', name: 'renk', value: String(i), ariaLabel: `Renk ${i + 1}` }), 'A');
    [l.style.background, l.style.color] = [z, y];
    return l;
  }),
);
let acik: Kayit | null = null;
/** undefined: görsele dokunulmadı; '': kaldırıldı; dolu: yeni görsel (base64) */
let yeniGorsel: string | undefined;

function onizle(): void {
  const o = $('#onizle');
  const [z, y] = RENKLER[Number(new FormData(F).get('renk') ?? 0)];
  o.style.setProperty('--z', z);
  o.style.setProperty('--y', y);
  $('b', o).textContent = alan('ad').value || 'Dükkânın adı';
  $('p', o).textContent = alan('aciklama').value;
  $('small', o).textContent = alan('satir').value;
  const i = $<HTMLImageElement>('img', o);
  const k = yeniGorsel ?? acik?.gorsel;
  i.hidden = !k;
  if (yeniGorsel === undefined && acik?.gorsel) i.src = gorselYolu(acik.gorsel);
  $('#gorselSil').hidden = !k;
  const [bas, son] = [alan('bas').value, alan('son').value];
  for (const k of F.querySelectorAll<HTMLInputElement>('[name=alan]')) {
    const a = k.value as Alan;
    const kalan = ALANLAR[a].adet - dolu(veri.esnaflar, a, bas, son, acik?.id);
    k.disabled = kalan <= 0;
    if (k.disabled) k.checked = false;
    $('em', k.parentElement!).textContent = kalan > 0 ? `${kalan} boş yer` : 'Bu günlerde dolu';
  }
  // Aynı işten iki esnaf aynı alanda yan yana düşebilir: satmadan önce bilinsin
  const n = veri.esnaflar.filter((e) => e.id !== acik?.id && e.kategori === alan('kategori').value && durum(e) === 'yayinda')
    .map((e) => [e.ad, e.alanlar.filter((a) => secili().includes(a)).map((a) => ALANLAR[a].ad)] as const).filter(([, l]) => l.length);
  $('#rakip').textContent = n.length ? `Aynı alanda aynı işten reklam var: ${n.map(([ad, l]) => `${ad} (${l.join(', ')})`).join('; ')}.` : '';
}
function formAc(e: Kayit | null): void {
  acik = e;
  yeniGorsel = undefined;
  F.reset();
  $('h2', F).textContent = e ? 'Reklamı düzenle' : 'Yeni reklam';
  $('.hata', F).textContent = '';
  for (const a of ['ad', 'aciklama', 'satir', 'telefon', 'adres', 'bas', 'son'] as const) alan(a).value = e?.[a] ?? '';
  alan('kategori').value = e?.kategori ?? 'yeme';
  for (const k of F.querySelectorAll<HTMLInputElement>('[name=alan]')) k.checked = !!e?.alanlar.includes(k.value as Alan);
  alan('acik').checked = e?.acik ?? true;
  F.querySelector<HTMLInputElement>(`[name=renk][value="${e?.renk ?? 0}"]`)!.checked = true;
  onizle();
  $<HTMLDialogElement>('#esnafD').showModal();
}
$('#yeni').onclick = () => formAc(null);
F.oninput = onizle;

/** Resmi 4:3 kırpıp küçültür: telefonda çabuk insin diye en çok ~120 KB */
async function kucult(f: File): Promise<Blob> {
  const b = await createImageBitmap(f);
  const [w, h] = [800, 600];
  const k = Math.max(w / b.width, h / b.height);
  const cv = el('canvas', { width: w, height: h });
  const c = cv.getContext('2d')!;
  c.fillStyle = '#fff';
  c.fillRect(0, 0, w, h);
  c.imageSmoothingQuality = 'high';
  c.drawImage(b, (w - b.width * k) / 2, (h - b.height * k) / 2, b.width * k, b.height * k);
  const yap = (tur: string, q: number) => new Promise<Blob | null>((r) => cv.toBlob(r, tur, q));
  let son: Blob | null = null;
  for (const q of [0.82, 0.7, 0.55, 0.4]) {
    son = await yap('image/webp', q);
    // Bazı tarayıcılar webp yazamaz
    if (son?.type !== 'image/webp') son = await yap('image/jpeg', q);
    if (son && son.size < 120_000) break;
  }
  if (!son) throw new Error();
  return son;
}
$('#dosya').onchange = async () => {
  const f = $<HTMLInputElement>('#dosya').files?.[0];
  if (!f) return;
  $('.hata', F).textContent = '';
  try {
    const b = await kucult(f);
    const u = new Uint8Array(await b.arrayBuffer());
    let s = '';
    for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192));
    yeniGorsel = btoa(s);
    const i = $<HTMLImageElement>('#onizle img');
    if (i.src.startsWith('blob:')) URL.revokeObjectURL(i.src);
    i.src = URL.createObjectURL(b);
    onizle();
  } catch {
    $('.hata', F).textContent = 'Bu dosya açılamadı. JPG ya da PNG bir resim seç.';
  }
};
$('#gorselSil').onclick = () => {
  yeniGorsel = '';
  $<HTMLInputElement>('#dosya').value = '';
  onizle();
};
F.onsubmit = async (o) => {
  o.preventDefault();
  const d = Object.fromEntries(new FormData(F));
  const b = $<HTMLButtonElement>('.son .ana', F);
  b.disabled = true;
  try {
    goster(await iste({ is: 'kaydet', esnaf: { ...d, alanlar: secili(), id: acik?.id, renk: Number(d.renk), acik: alan('acik').checked }, gorsel: yeniGorsel }));
    $<HTMLDialogElement>('#esnafD').close();
  } catch (h) {
    $('.hata', F).textContent = (h as Error).message;
  } finally {
    b.disabled = false;
  }
};
for (const v of document.querySelectorAll<HTMLButtonElement>('.vazgec')) v.onclick = () => v.closest('dialog')!.close();

// ---------------------------------------------------------------- Rapor

function raporAc(id: string, ad: string): void {
  const D = $<HTMLDialogElement>('#raporD');
  $('h2', D).textContent = `${ad}, gün gün`;
  const gunler = Object.entries(veri.sayilar[id] ?? {}).sort((a, b) => b[0].localeCompare(a[0]));
  const t = toplam(id);
  const olaylar = OLAYLAR.filter((o) => gunler.some(([, s]) => s[o]));
  const satir = (b: string, s: Sayi) => el('tr', {}, el('td', { textContent: b }), ...olaylar.map((o) => el('td', { textContent: sayi(s[o]) })));
  $('table', D).replaceChildren(...(olaylar.length ? [el('tr', {}, el('th'), ...olaylar.map((o) => el('th', { textContent: OLAY[o] }))), satir('Son 30 gün', t), ...gunler.map(([g, s]) => satir(tarih(g), s))] : [el('tr', {}, el('td', { textContent: 'Henüz gösterim yok.' }))]));
  const b = $<HTMLButtonElement>('#kopya');
  b.hidden = id === 'bos';
  b.textContent = 'Esnafa gönderilecek yazıyı kopyala';
  b.onclick = async () => {
    const l = OLAYLAR.filter((o) => t[o]).map((o) => `${OLAY[o]}: ${sayi(t[o])}`);
    await navigator.clipboard.writeText([`${ad}, Batman'da Koş reklam raporu`, `Son 30 gün (${tarih(veri.bugun)} itibarıyla)`, ...(l.length ? l : ['Henüz gösterim yok']), 'Bunlar gösterim sayısıdır, kişi sayısı değildir.'].join('\n'));
    b.textContent = 'Kopyalandı';
  };
  D.showModal();
}

iste({ is: 'liste' }).then(goster, (h: Error) => girisAc(h.message === 'Yeniden gir.' ? '' : h.message));
