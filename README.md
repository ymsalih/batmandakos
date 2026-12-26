# Batman'da Koş

Batman'ın sokaklarında geçen, tarayıcıda oynanan koşu oyunu: Elma Sokağı → Alo Tevşo Çarşısı → Gülistan Caddesi → Atatürk Bulvarı → fıskiyeli dörtyol → Turgut Özal Bulvarı (akşam) → İstiklal Parkı ve Batman Çayı → Batıraman Yolu → Şehir Stadyumu (etrafı, pisti ve sahası) → Site → Kıra Dağı → Malabadi → Hasankeyf. Kararlar ve plan: [YENI-OYUN-PLANI.md](YENI-OYUN-PLANI.md)

## Çalıştırma

`OYUNU-AC.bat` dosyasına çift tıkla. (İlk kurulumda bir kez `npm install` gerekir.)

| Hareket | Klavye | Telefon |
|---|---|---|
| Koşan seç (karşılama ekranı) | ← → | Yana kaydır ya da yüze dokun |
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
| `yetistir/test` | Zorluk ölçümü (`npm run denge`), engel dizilişinin denetimi (`npm run dizilis`) ve otomatik oyuncu |
| `assets_src/gulistan` | Modellerin kaynağı: `model.mjs` (Sculta), `kisi.py` ve `giysi.py` (bütün insanlar; `kbak.sh ad ad …` ile üretilir), `heykel.py` (avuç heykeli), `pisir.py` (gölge pişirme), `paketle.sh` (oyuna koyma) |
| `referans` | Sokak fotoğrafları; yalnız bakmak için, oyuna girmez |

## İnsanlar

Koşanlar ve sokaktaki insanlar `assets_src/gulistan/kisi.py` ile üretilir: gövde, yüz, saç ve hazır giysiler MakeHuman paketlerinden (CC0), şalvar, kuşak, poşu, kasket, başörtüsü, etek ve forma koddan gelir. Kişinin tarifi `giysi.py` içindeki `KISI` listesindedir.

- Yalnız modeli yeniden üretmek için gerekir: Blender 5.3, MPFB 2 eklentisi ve MakeHuman "system assets" ile "bodyparts05" paketleri (`blender-paketleri/paket`; başka yerdeyse `MH` değişkeni). Oyunu açmak için gerekmez.
- `TASLAK=1 ./kbak.sh teyze` hızlı bakış resmi, `./kbak.sh teyze` oyun modelini üretir. Sonra `paketle.sh` ve `npm run doku`.

## Engel dizilişi

- Engeller `yetistir/src/sim.ts` içindeki `KALIP` ve `BULVAR_KALIP` listelerinden, 2–5 sıralık kalıplarla gelir; kalıbın ardından nefes payı vardır. Harflerin anlamı listenin üstünde yazar. Yeni kalıp bir satırdır; `npm run dizilis` geçilebildiğini denetler.
- Kalıptaki `A` araç, `G` karşıdan gelen araç, `R` rampalı çekicidir (üstüne koşarak çıkılır, oradan öndeki aracın üstüne atlanır). Bulvarlarda aynı işi `gelen`, `makas` ve `rampa` görür.
- Sıra araları süreyle ölçülür (`AYAR.vurus`): ölçümde başta ortanca 1,6 sn, 3 km'den sonra 1 sn.
- Engel, rengi ve biçimiyle seçilir, altına ışık konmaz: kırmızı-beyaz üstünden atlanır, sarı-siyah ya da turuncu boru altından kayılır, tek renkli büyük şeyin yanından geçilir. Yeni engelin zeminden ayrılması tarayıcıda ölçülür: `?debug&esnaf=yok` ile açıp `import('/test/engel.ts')`, sonra `SAYFA(['kira'], 7)`; 20'nin altı zayıftır.
- Modelleri `assets_src/gulistan/model.mjs` içindedir (`X` engeller, `V` araçlar); `pisir.py` ile pişer, `paketle.sh` ile paketlenir.
- Karşıdan gelen, yuvarlanan ve yürüyenler koşanla hesaplanan yerde buluşur (`bulus`). Yana yürüyenler koşan varmadan en az 1,25 sn önce yerinde durur (`cikan`).
- Toplananlar hep geçilecek şeridi gösterir. Hepsi turkuaz, sekiz köşeli çini yıldızının önünde durur (`esya.ts` `yildizGeo`); **turkuaz ve bu yıldız hiçbir engelde kullanılmaz, toplanan mal da engel olmaz** (atkı ipi, atkı tezgâhı bu yüzden kalktı). Yeni mal ya da engel eklenince `KARISIK(['kira'])` ile ikisinin renk ortaklığı ölçülür; 25'in üstü karışır.

## Telefon ve hız

- Dokunmatik ya da 4 GB ve altı bellekli cihaz `public/m` takımını yükler; doku belleği yaklaşık 280 MB (bilgisayarda 914 MB). Bilgisayar büyük takımla açılır.
- Gölge hesabına yalnız ilk 46 metredekiler girer. Telefonda gölge iki karede bir yenilenir.
- Toplananların uzaktaki kopyaları sade modeldir.
- Açılışta yalnız Elma Sokağı ile Çarşı hazırlanır ve menü açılır; Gülistan, bulvarlar ve şehir dışı oyuncu menüdeyken arkada küçük adımlarla kurulur (`view.ts` `kalanYerler`; her `yield` bir adımın sonudur). Koşarken yükleme yapılmaz: BAŞLA'ya erken basılırsa düğme "HAZIRLANIYOR %" gösterir, bitince oyun başlar (`main.ts` `kalaniBekle`). Bağlantı çok yavaşsa en çok 12 saniye beklenir, kalanı koşuda iner; koşan 965. metreye geldiğinde hâlâ inmediyse yazı çıkmadan olduğu yerde koşar. Yeni engel eklenirse `ILK_ENGEL`, `GULISTAN_ENGEL` ya da `BULVAR_ENGEL` listesine de yazılır. `?sokak=kira` gibi ileriden başlatınca her yer yüklenince açılır.
- Telefonda dükkân, tezgâh, bina ve bulvar cepheleri model değil hazır resimdir (`public/m/kabartma_*`); hareketliler modeldir. Bu modellerden biri (`*.glb`) değişince `npm run kabartma` çalıştırılır. Bilgisayar modellerin kendisini çizer.
- Telefon, tabela, yol ve gök resimlerini kendisi çizmez; hazır `public/m/t` resimlerini ve `gok.webp` göğünü yükler. `afis`, `ata`, `bulvar`, `dortyol`, `esya`, `gezi`, `geziesya`, `kulliye`, `site`, `stat` ya da `yol` dosyası, koşanlar ya da Elma Sokağı'nın görünüşü değişince `npm run doku` çalıştırılır. Unutulursa derleme uyarı verir; telefon resimleri kendisi çizer, oyun bozulmaz ama geç açılır.
- Karşılama ekranı tek resimdir: gün batımında petrol kuyusu ve kırmızı-beyaz takım. Orada model çizilmez; bütün süre oyunun hazırlığına kalır. Resmi `assets_src/gulistan/acilis.sh` Blender'da çizer (`public/m/t/acilis_dik.webp`, `acilis_yan.webp`; taslak için `acilis.sh .4 40 klasör`). `three.js` ve sahne ayrı dosyadadır (`main.ts` `gorunum`), ekran onları beklemez.
- Karşılama ekranı hemen gelir; oyun arkada yüklenirken koşan seçilir. BAŞLA'ya erken basılırsa hazır olunca kendiliğinden başlar.
- Engel ve araç modelleri `engel.glb` ile `bulvar.glb` içindedir ve ilk açılışta yüklenir. Telefondakiler `public/m` altında küçültülmüş hâlleridir (`mobil.mjs`).
- Telefon ilk açılışta gücünü ölçer, çözünürlük ve gölge ayarını seçip hatırlar (`view.ts` içindeki `KALITE`). Koşarken kare hızı 45'in altında kalırsa bir basamak iner; hızlanma olmazsa geri çıkar.
- `localhost:5173/?hazir` adresi telefon biçiminde açılan geliştirme sayfasında hazır resimleri kullanır (deneme için).
- `vercel.json` model ve resimleri telefonda saklatır; ikinci açılışta yeniden inmezler. Dosya değişince adresindeki sürüm de değişir.

## Esnaf reklamları ve sayaç

- Reklamlar panelden girilir: oyunun adresinin sonuna `/panel`. Her reklamın adı, açıklaması, görseli, kategorisi, görünürlüğü, rengi, bağlantısı ve yayın günleri vardır. Görsel tarayıcıda 4:3 kırpılıp küçültülür.
- Görünürlük: Bronz yalnız sokak panoları ve duvarlar; Gümüş buna ek karşılama ekranındaki "Günün esnafı"; Altın buna ek yakalanınca çıkan 6 saniyelik tam ekran reklam. Kategoriler, paketler ve renkler `yetistir/src/esnaflar.js` dosyasındadır.
- Birden çok reklam varsa eşit döner, aynı kategoriden ikisi mümkünse art arda gelmez. Sokakta aynı anda en çok 4 reklam asılıdır, her açılışta karışık seçilir. Satılmamış yerde "Buraya reklam vermek için WhatsApp'tan iletişime geçin" yazar; düğmesi panelde yazılan numaraya gider.
- Esnafa göstermek için adresin sonuna `?esnaf=ornek` yazılır, uydurma bir reklam görünür. Örnek reklam sayılmaz.
- Yakalanan, reklamdan sonra kaldığı yerden sürer; bir koşuda yalnız 1 kez, ilk 150 metreden sonra (`src/esnaf.ts`). Önündeki kısa yol boşalır, ilk 2,5 saniye çarpan yakalanmaz (`sim.ts` `devamEt`).
- Sayaç: `api/esnaf.js` gösterimleri günlük sayar, panelde gün gün görünür ve esnafa gönderilecek yazı olarak kopyalanır. Oyuncuya ait bilgi saklanmaz. Sayılan şey gösterimdir, kişi değildir; sokak panosu bir koşuda reklam başına bir kez sayılır.
- Yayında çalışması için Vercel projesinde bir kez: Storage bölümünden Upstash Redis eklenip projeye bağlanır (adresi ve anahtarı kendiliğinden gelir), Environment Variables bölümüne `PANEL_SIFRE` adıyla en az 10 harflik panel şifresi yazılır, sonra yeniden yayınlanır. Depo bağlı değilken oyun etkilenmez, yalnız panel açılmaz.
- Bilgisayarda (`npm run dev`) `http://localhost:5173/panel/` deneme panelidir, şifresi `batman-deneme`. Verisi `.yerel/` klasöründe durur, yayındaki reklamlara dokunmaz. Reklamı oyunda görmek için adrese `?esnaf=<reklam adı>` (paneldeki "Oyunda gör"), uydurma örnek için `?esnaf=ornek`, reklamsız açmak için `?esnaf=yok`.
- Dosya, adres ve kutu (id) adlarında "reklam", "sponsor", "sayac" kullanılmaz: reklam engelleyiciler bu adları keser, sayfa bozulur ya da reklam ekranı görünmez olur.
- `npm run esnaf` paneli, listeyi ve sayacı sahte bir depoyla dener.

## Ses

- Hiçbiri dosyadan gelmez. `src/tini.ts` çalgı, ayak ve sokak seslerini hesaplar; oyun açıldıktan sonra arkada bir işçide (`src/tini-isci.ts`) bir kez üretilir.
- `src/muzik.ts`: ezgiler (`E`), bölge düzenleri (`DUZEN`) ve çalan. Ezgiler bu oyun için yazıldı, bilinen türkü ya da kayıt konmaz. Tempo koşanın adımına bağlıdır.
- `src/audio.ts`: kısa efektler, sokak sesleri (`ORTAM`), hangi bölgede hangi müzik (`PARCA`). Müzik ile seslerin düğmesi ayrıdır (açılışta ve duraklatınca).
- `npm run ses` perdeleri, seviyeleri ve dönen seslerin dikişini denetler; sonuna klasör yazılırsa dinlenecek dosyaları oraya koyar.
- Seslendirilecek cümleler: `KAYIT-LISTESI.md`.
