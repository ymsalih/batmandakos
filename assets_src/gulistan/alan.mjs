// Paneldeki reklam alanlarının resimleri: `npm run alan`. Oyunu örnek reklamla görünmez bir tarayıcıda oynatır,
// her alanın önünde durup ekranı yetistir/public/alan altına yazar. Panoların görünüşü değişince çalıştırılır.
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { KOK, ac, cek, ev, kapat } from './tarayici.mjs';

const K = process.argv[2] ?? join(KOK, 'yetistir/public/alan');
mkdirSync(K, { recursive: true });
await ac(false, 'ornek');
/** 1280×720 ekrandan alınan 16:10 kare: reklam ortada, çevresi de görünür */
const kare = (x, y, en = 640) => [x, y, en, en / 1.6];
const yaz = (alan, kare) => cek(join(K, `${alan}.webp`), kare, 480 / kare[2]);
await yaz('giris', kare(40, 385, 536));

await ev(`await (async () => {
  await import('/test/tarayici.ts');
  const { SOKAKLAR, sokakta } = await import('/src/sim.ts');
  game.listeGeldi = true;
  await game.reklamAs();
  document.getElementById('hud').style.visibility = 'hidden';
  // Aranan görüntü o sokakta çıkana kadar başka tohumlarla koşulur; bak(sim): görüntü tamam mı
  window.ARA = (sokak, bak) => {
    for (let t = 1; t <= 12; t++) {
      KUR(t, SOKAKLAR.findIndex((s) => s.id === sokak));
      let oldu = false;
      const disari = (g) => sokakta(g.s).sokak.id !== sokak;
      GIT((g) => ((g.sendeT = 0), (oldu = !disari(g) && bak(g)) || disari(g)));
      if (oldu) return true;
    }
    return false;
  };
  // Koşanın önündeki uzaklık: yol kenarındaki yüz ya da engel
  window.YUZ = (alan, a, b) => (g) => [...game.view.parcaV.values()].some((p) => p.gozler?.some((q) => q.goz.startsWith(alan) && q.s - g.s > a && q.s - g.s < b));
  window.ENGEL = (tur, a, b) => (g) => g.y < 0.1 && g.obs.some((o) => o.kind === tur && Math.abs(o.x - g.x) < 2.6 && o.s - o.halfL - g.s > a && o.s - o.halfL - g.s < b);
  window.Q = (a) => (g) => sokakta(g.s).q > a;
})()`);
for (const [alan, sokak, bak, yer] of [
  ['tavan', 'elma', "YUZ('tavan', 6, 7.5)", kare(260, 60)],
  ['duvar', 'gulistan', "YUZ('duvar', 14, 18)", kare(616, 0)],
  ['ayakli', 'gulistan', "YUZ('ayakli', 6, 8)", kare(370, 190)],
  ['ekran', 'ata', "YUZ('ekran', 5, 7)", kare(560, 40)],
  ['otobus', 'ata', "ENGEL('otobus', 5, 9)", kare(260, 210)],
  ['tak', 'ata', "ENGEL('takpano', 5, 8)", kare(250, 160)],
  ['aski', 'ata', "ENGEL('askipano', 4, 6)", kare(320, 180)],
  ['atla', 'ata', "ENGEL('alcakpano', 3.5, 5.5)", kare(330, 230)],
  ['saha', 'stadyum', 'Q(624)', kare(560, 180)],
]) {
  if (!(await ev(`ARA('${sokak}', ${bak})`))) console.log(`${alan} bulunamadı`);
  // Menünün kararması geçsin
  await new Promise((r) => setTimeout(r, 700));
  await yaz(alan, yer);
}
await ev("game.state = 'teklif'; document.getElementById('izle').click(); 0");
await new Promise((r) => setTimeout(r, 700));
await yaz('tam', kare(64, 0, 1152));
await kapat();
