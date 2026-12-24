# Batman'da Koş

Batman'ın sokaklarında geçen, tarayıcıda oynanan koşu oyunu: Elma Sokağı → Alo Tevşo Çarşısı → Gülistan Caddesi → Atatürk Bulvarı → fıskiyeli dörtyol → Turgut Özal Bulvarı (akşam) → İstiklal Parkı ve Batman Çayı → Kıra Dağı → Malabadi → Hasankeyf. Kararlar ve plan: [YENI-OYUN-PLANI.md](YENI-OYUN-PLANI.md)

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
| `yetistir/src` | Oyunun kodu: kurallar `sim.ts`, görüntü `view.ts`, ekranlar `main.ts`, koşanlar `kosanlar.ts`, koşu hareketi `kosu.ts`, tabela ve reklamlar `afis.ts`, bulvarlar `ata.ts` ve `bulvar.ts`, araç yazıları ve yol panoları `yol.ts`, dörtyol `dortyol.ts`, şehir dışı `gezi.ts` ve `geziesya.ts` |
| `yetistir/public` | Oyunun yüklediği modeller ve dokular |
| `yetistir/public/m` | Aynı modellerin telefon takımı: dokular yarı boy. `assets_src/gulistan/mobil.mjs` üretir (`paketle.sh` sonunda kendiliğinden) |
| `yetistir/test` | Zorluk ölçümü (`npm run denge`) ve otomatik oyuncu |
| `assets_src/gulistan` | Modellerin kaynağı: `model.mjs` (Sculta), `insan.py` (kalabalık), `kosan.py` ve `kbak.sh` (oynanan beş karakter), `pisir.py` (gölge pişirme), `paketle.sh` (oyuna koyma) |
| `referans` | Sokak fotoğrafları; yalnız bakmak için, oyuna girmez |

## Telefon ve hız

- Dokunmatik ya da 4 GB ve altı bellekli cihaz `public/m` takımını yükler; doku belleği yaklaşık 280 MB (bilgisayarda 914 MB). Bilgisayar büyük takımla açılır.
- Gölge hesabına yalnız ilk 46 metredekiler girer. Telefonda gölge iki karede bir yenilenir.
- Toplananların uzaktaki kopyaları sade modeldir.
- Bütün dokular, engeller ve yol parçaları menüdeyken hazırlanır; koşarken yükleme yapılmaz. Yeni engel eklenirse `view.ts` içindeki `SEHIR_ENGEL` listesine de yazılır.
- Telefon, tabela, yol ve gök resimlerini kendisi çizmez; hazır `public/m/t` resimlerini ve `gok.webp` göğünü yükler. `afis`, `ata`, `bulvar`, `dortyol`, `esya`, `gezi`, `geziesya`, `kulliye` ya da `yol` dosyası, koşanlar ya da Elma Sokağı'nın görünüşü değişince `npm run doku` çalıştırılır. Unutulursa derleme uyarı verir; telefon resimleri kendisi çizer, oyun bozulmaz ama geç açılır.
- Telefonda başlama ekranı hemen gelir; oyun arkada yüklenirken koşan seçilir. BAŞLA'ya erken basılırsa hazır olunca kendiliğinden başlar.
- Telefon ilk açılışta gücünü ölçer, çözünürlük ve gölge ayarını seçip hatırlar (`view.ts` içindeki `KALITE`). Koşarken kare hızı 45'in altında kalırsa bir basamak iner; hızlanma olmazsa geri çıkar.
- `localhost:5173/?hazir` adresi telefon biçiminde açılan geliştirme sayfasında hazır resimleri kullanır (deneme için).
- `vercel.json` model ve resimleri telefonda saklatır; ikinci açılışta yeniden inmezler. Dosya değişince adresindeki sürüm de değişir.
