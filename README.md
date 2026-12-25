# Batman'da Koş

Batman'ın sokaklarında geçen, tarayıcıda oynanan koşu oyunu: Elma Sokağı → Alo Tevşo Çarşısı → Gülistan Caddesi → Atatürk Bulvarı → fıskiyeli dörtyol → Turgut Özal Bulvarı (akşam) → İstiklal Parkı ve Batman Çayı → Batıraman Yolu → Şehir Stadyumu (etrafı, pisti ve sahası) → Site → Kıra Dağı → Malabadi → Hasankeyf. Kararlar ve plan: [YENI-OYUN-PLANI.md](YENI-OYUN-PLANI.md)

## Çalıştırma

`OYUNU-AC.bat` dosyasına çift tıkla. (İlk kurulumda bir kez `npm install` gerekir.)

| Hareket | Klavye | Telefon |
|---|---|---|
| Koşan seç (başlama ekranı) | ← → | Yüze dokun |
| Şerit değiştir | ← → / A D | Yana kaydır |
| Zıpla (bulvarlarda araçların üstüne de) | ↑ / W / Boşluk | Yukarı kaydır |
| Eğil | ↓ / S | Aşağı kaydır |
| Duraklat | Esc / P | Sağ üstteki düğme |

## Klasörler

| Yer | Ne |
|---|---|
| `yetistir/src` | Oyunun kodu: kurallar `sim.ts`, görüntü `view.ts`, ekranlar `main.ts`, koşanlar `kosanlar.ts`, koşu hareketi `kosu.ts`, tabela ve reklamlar `afis.ts`, bulvarlar `ata.ts` ve `bulvar.ts`, araç yazıları ve yol panoları `yol.ts`, dörtyol `dortyol.ts`, şehir dışı `gezi.ts` ve `geziesya.ts`, Batıraman Yolu ile stadyum `stat.ts`, Site `site.ts`, stadyumdaki virajlar `kivrim.ts`, telefondaki bina resimleri `kabartma.ts` (yazılar ve reklam panoları `yaziDokusu` içinde) |
| `yetistir/public` | Oyunun yüklediği modeller ve dokular |
| `yetistir/public/m` | Aynı modellerin telefon takımı: dokular yarı boy. `assets_src/gulistan/mobil.mjs` üretir (`paketle.sh` sonunda kendiliğinden) |
| `yetistir/test` | Zorluk ölçümü (`npm run denge`) ve otomatik oyuncu |
| `assets_src/gulistan` | Modellerin kaynağı: `model.mjs` (Sculta), `kisi.py` ve `giysi.py` (bütün insanlar; `kbak.sh ad ad …` ile üretilir), `heykel.py` (avuç heykeli), `pisir.py` (gölge pişirme), `paketle.sh` (oyuna koyma) |
| `referans` | Sokak fotoğrafları; yalnız bakmak için, oyuna girmez |

## İnsanlar

Koşanlar ve sokaktaki insanlar `assets_src/gulistan/kisi.py` ile üretilir: gövde, yüz, saç ve hazır giysiler MakeHuman paketlerinden (CC0), şalvar, kuşak, poşu, kasket, başörtüsü, etek ve forma koddan gelir. Kişinin tarifi `giysi.py` içindeki `KISI` listesindedir.

- Yalnız modeli yeniden üretmek için gerekir: Blender 5.3, MPFB 2 eklentisi ve MakeHuman "system assets" ile "bodyparts05" paketleri (`blender-paketleri/paket`; başka yerdeyse `MH` değişkeni). Oyunu açmak için gerekmez.
- `TASLAK=1 ./kbak.sh teyze` hızlı bakış resmi, `./kbak.sh teyze` oyun modelini üretir. Sonra `paketle.sh` ve `npm run doku`.

## Telefon ve hız

- Dokunmatik ya da 4 GB ve altı bellekli cihaz `public/m` takımını yükler; doku belleği yaklaşık 280 MB (bilgisayarda 914 MB). Bilgisayar büyük takımla açılır.
- Gölge hesabına yalnız ilk 46 metredekiler girer. Telefonda gölge iki karede bir yenilenir.
- Toplananların uzaktaki kopyaları sade modeldir.
- Açılışta yalnız Elma Sokağı ile Çarşı hazırlanır ve menü açılır; Gülistan, bulvarlar ve şehir dışı oyuncu menüdeyken arkada küçük adımlarla kurulur (`view.ts` `kalanYerler`; her `yield` bir adımın sonudur). Koşarken yükleme yapılmaz: BAŞLA'ya erken basılırsa düğme "HAZIRLANIYOR %" gösterir, bitince oyun başlar (`main.ts` `kalaniBekle`). Bağlantı çok yavaşsa en çok 12 saniye beklenir, kalanı koşuda iner; koşan 965. metreye geldiğinde hâlâ inmediyse yazı çıkmadan olduğu yerde koşar. Yeni engel eklenirse `ILK_ENGEL`, `GULISTAN_ENGEL` ya da `BULVAR_ENGEL` listesine de yazılır. `?sokak=kira` gibi ileriden başlatınca her yer yüklenince açılır.
- Telefonda dükkân, tezgâh, bina ve bulvar cepheleri model değil hazır resimdir (`public/m/kabartma_*`); hareketliler modeldir. Bu modellerden biri (`*.glb`) değişince `npm run kabartma` çalıştırılır. Bilgisayar modellerin kendisini çizer.
- Telefon, tabela, yol ve gök resimlerini kendisi çizmez; hazır `public/m/t` resimlerini ve `gok.webp` göğünü yükler. `afis`, `ata`, `bulvar`, `dortyol`, `esya`, `gezi`, `geziesya`, `kulliye`, `site`, `stat` ya da `yol` dosyası, koşanlar ya da Elma Sokağı'nın görünüşü değişince `npm run doku` çalıştırılır. Unutulursa derleme uyarı verir; telefon resimleri kendisi çizer, oyun bozulmaz ama geç açılır.
- Telefonda başlama ekranı hemen gelir; oyun arkada yüklenirken koşan seçilir. BAŞLA'ya erken basılırsa hazır olunca kendiliğinden başlar.
- Engellerin altındaki kehribar çerçeve tek çizimdir (`esya.ts` `isaretMat`, `view.ts` `isaretler`); kesik çizgi altından kayılacağını gösterir. Engelin eşyası da biraz aydınlatılır (`belirgin`; telefonda yeni çizim programı açmaz).
- Telefon ilk açılışta gücünü ölçer, çözünürlük ve gölge ayarını seçip hatırlar (`view.ts` içindeki `KALITE`). Koşarken kare hızı 45'in altında kalırsa bir basamak iner; hızlanma olmazsa geri çıkar.
- `localhost:5173/?hazir` adresi telefon biçiminde açılan geliştirme sayfasında hazır resimleri kullanır (deneme için).
- `vercel.json` model ve resimleri telefonda saklatır; ikinci açılışta yeniden inmezler. Dosya değişince adresindeki sürüm de değişir.
