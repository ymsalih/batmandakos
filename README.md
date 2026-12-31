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

Geçerli bütün kararlar [KARARLAR.md](KARARLAR.md) dosyasındadır; her işten önce okunur.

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

- Bütün yol `sim.ts` içindeki `BOLUM` listesinden, üç şeritli bölümlerle gelir: `z` atla (altında kırmızı-beyaz şerit), `e` eğil (sarı-siyah iki ayaklı kapı), `D` kaç, `=` üstünde koşulan (bulvarda araç kuyruğu), `R` kalas. Yeni bölüm bir satırdır; `npm run dizilis` her girişten geçilebildiğini denetler.
- Her yerin toplananı, engelleri ve araçları `KURLAR` tablosundadır. **Bir engel yalnız bir yerde kullanılır**, `npm run dizilis` ortak engeli hata sayar. Yerel engellerin modeli `yerlesya.ts`, ortak çizim araçları `bicim.ts` içindedir. Gülistan'da havuz ve panoların arasına `KISA` listesindeki kısa bölümler sığar.
- Motorlu araç yalnız iki bulvardadır (`MOTORLU`); `npm run dizilis` başka yerde aracı hata sayar. Üstünde koşulacak şeyi olmayan yerler (`arac` boş) `DUZ` listesinden dizilir; listenin ilk basamağı seyrektir, ilk 620 metrede (Elma ve Çarşı) o kullanılır. Elma'da dükkân önündeki kelle, işkembe ve bidonlar `DUKKAN_ONU` içindedir.
- Bulvarlarda araçlar koşanla aynı yöne yürür (`yurut`). Yerleri zamana değil koşanın yerine bağlıdır: koşan aracı hep tasarlanan noktada yakalar, bölüm her hızda geçilebilir kalır. Üstündeki mal da araçla gider. `npm run dizilis` giden aracın hiçbir şeyin içinden geçmediğine ve bulvarlarda görüldüğüne bakar.
- Üstünden geçilmiş görünen hiçbir şey yakmaz: ayak engelin boyunun onda altısına yetişince aşılmış sayılır (`asildi`).
- Toplananı kırmızı olan yerlerde (Gülistan, Batıraman, Kıra Dağı) atlanan engeller mavi-beyazdır; çay, 72 parası ve gelincikle karışmaz.
- Engel, rengi ve biçimiyle seçilir, altına ışık konmaz: kırmızı-beyaz üstünden atlanır, sarı-siyah ya da turuncu boru altından kayılır, tek renkli büyük şeyin yanından geçilir. Yeni engelin zeminden ayrılması tarayıcıda ölçülür: `?debug&esnaf=yok` ile açıp `import('/test/engel.ts')`, sonra `SAYFA(['kira'], 7)`; 20'nin altı zayıftır.
- Araçların modeli `assets_src/gulistan/model.mjs` içindedir (`V`); `pisir.py` ile pişer, `paketle.sh` ile paketlenir. Engellerin çoğu kodla çizilir (`yerlesya.ts`, `geziesya.ts`).
- Bulvarın rampası `BULVAR` bölümlerindeki `U`'dur; uçuşun yüksekliği `ucY`'dedir ve zamana değil yola bağlıdır. `npm run dizilis` uçarken otobüse değilmediğini de denetler. Öbür yerlerde yığına çıkaran kalas `R`'dir.
- Toplananın boyu `view.ts` `MAL_BOY`'dadır (yazılmayan 0,5 m); yerden yüksekliği ve atlanan engelin üstündeki yay `sim.ts` `MAL_Y` ve `yay`'dadır. Atlanan ya da eğilinen engelin önüne mal dizilmez.
- İkinci tur ve sonrası: yeni engeller `KURLAR`'daki `yeni`, turun kendi bölümleri `TUR_DUZ` ve `TUR_BOLUM`, hızlı koşuların yeri `hizliKosu`'dadır. `npm run dizilis -- 5 2` ikinci turu denetler; `?tur=2` (isterse `&sokak=site` ile) oyunu o turdan başlatır. Yol yeniden kurulmaz, ilk turun parçaları ileri kaydırılır (`view.ts` `hazirAl`).
- Toplananlar hep geçilecek yolu gösterir, arkalarında işaret yoktur; toplanan mal engel olmaz. Yeni mal ya da engel eklenince `KARISIK(['kira'])` ile ikisinin renk ortaklığı ölçülür; 25'in üstü karışır.

## Telefon ve hız

- Dokunmatik ya da 4 GB ve altı bellekli cihaz `public/m` takımını yükler; doku belleği yaklaşık 280 MB (bilgisayarda 914 MB). Bilgisayar büyük takımla açılır.
- Gölge hesabına yalnız ilk 46 metredekiler girer. Telefonda gölge iki karede bir yenilenir.
- Toplananların uzaktaki kopyaları sade modeldir.
- Açılışta yalnız Elma Sokağı ile Çarşı hazırlanır ve menü açılır; Gülistan, bulvarlar ve şehir dışı oyuncu menüdeyken arkada küçük adımlarla kurulur (`view.ts` `kalanYerler`; her `yield` bir adımın sonudur). Koşarken yükleme yapılmaz: BAŞLA'ya erken basılırsa düğme "HAZIRLANIYOR %" gösterir, bitince oyun başlar (`main.ts` `kalaniBekle`). Bağlantı çok yavaşsa en çok 12 saniye beklenir, kalanı koşuda iner; koşan 965. metreye geldiğinde hâlâ inmediyse yazı çıkmadan olduğu yerde koşar. Yeni engel eklenirse `ILK_ENGEL`, `GULISTAN_ENGEL` ya da `BULVAR_ENGEL` listesine de yazılır. `?sokak=kira` gibi ileriden başlatınca her yer yüklenince açılır.
- Telefonda dükkân, tezgâh, bina ve bulvar cepheleri model değil hazır resimdir (`public/m/kabartma_*`); hareketliler modeldir. Bu modellerden biri (`*.glb`) değişince `npm run kabartma` çalıştırılır. Bilgisayar modellerin kendisini çizer.
- Telefon, tabela, yol ve gök resimlerini kendisi çizmez; hazır `public/m/t` resimlerini ve `gok.webp` göğünü yükler. `afis`, `ata`, `bulvar`, `dortyol`, `esya`, `gezi`, `geziesya`, `kulliye`, `site`, `stat`, `yerlesya` ya da `yol` dosyası, koşanlar ya da Elma Sokağı'nın görünüşü değişince `npm run doku` çalıştırılır. Unutulursa derleme uyarı verir; telefon resimleri kendisi çizer, oyun bozulmaz ama geç açılır.
- Karşılama ekranında iki resim vardır: gün batımında petrol kuyusu ve takım, önünde seçilen koşanın boydan resmi (`boy_*.webp`, `npm run doku` çeker). Menü ve göstergeler ekranla büyür (`main.ts` `olcekle`). Orada model çizilmez; bütün süre oyunun hazırlığına kalır. Resmi `assets_src/gulistan/acilis.sh` Blender'da çizer (`public/m/t/acilis_dik.webp`, `acilis_yan.webp`; taslak için `acilis.sh .4 40 klasör`). `three.js` ve sahne ayrı dosyadadır (`main.ts` `gorunum`), ekran onları beklemez.
- Karşılama ekranı hemen gelir; oyun arkada yüklenirken koşan seçilir. BAŞLA'ya erken basılırsa hazır olunca kendiliğinden başlar.
- Araç modelleri `bulvar.glb` içindedir ve ilk açılışta yüklenir. Telefondakiler `public/m` altında küçültülmüş hâlleridir (`mobil.mjs`).
- Telefon ilk açılışta gücünü ölçer, çözünürlük ve gölge ayarını seçip hatırlar (`view.ts` içindeki `KALITE`). Koşarken kare hızı 45'in altında kalırsa bir basamak iner; hızlanma olmazsa geri çıkar.
- `localhost:5173/?hazir` adresi telefon biçiminde açılan geliştirme sayfasında hazır resimleri kullanır (deneme için).
- `yetistir/public/_headers` (Vercel'de `vercel.json`) model ve resimleri telefonda saklatır; ikinci açılışta yeniden inmezler. Dosya değişince adresindeki sürüm de değişir.

## Esnaf reklamları ve sayaç

- Reklamlar panelden girilir: oyunun adresinin sonuna `/panel`. Her reklamın adı, açıklaması, görseli, kategorisi, reklam alanları, rengi, bağlantısı ve yayın günleri vardır. Görsel tarayıcıda 4:3 kırpılıp küçültülür.
- Oyundaki her görünen pano türü ayrı satılan bir **reklam alanıdır**. Bir esnaf bir ya da birkaç alan alır; alanın yer sayısı kadar esnaf aynı günlerde reklam verebilir, dolunca panel kaydetmez.

| Alan | Yer | Nerede |
|---|---|---|
| Günün esnafı | 4 | Açılış ekranı, sırayla |
| Tam ekran reklam | 4 | Yakalanan devam etmek isteyince 6 saniye, sırayla |
| Tavan panosu | 2 | Elma Sokağı ve Çarşı |
| Bina duvarı | 4 | Gülistan ve Turgut Özal |
| Ayaklı pano | 4 | Gülistan, iki bulvarda kaldırım ve duraklar |
| Dev ekran | 2 | Gülistan ve iki bulvar |
| Otobüs arkası | 2 | İki bulvar |
| Dev tak | 2 | Atatürk Bulvarı; her geçişte çıkar (`sim.ts` `TAK_YER`) |
| Askılı pano | 2 | Atatürk Bulvarı |
| Yol panosu | 3 | Atatürk Bulvarı |
| Saha kenarı | 6 | Stadyum |

- Alanlar, yer sayıları, kategoriler ve renkler `yetistir/src/esnaflar.js` dosyasındadır; panoların resimdeki yeri `yetistir/src/esnafpano.ts` `GOZLER`'dedir. Paneldeki alan resimleri `npm run alan` ile oyundan çekilir (`yetistir/public/alan`); panoların görünüşü değişince yenilenir.
- Açılışta ve tam ekranda reklamlar eşit döner, aynı kategoriden ikisi mümkünse art arda gelmez. Yoldaki panolarda her esnafın kendi yüzü vardır. Satılmamış tam ekranda "Reklamın burada" yazar; düğmesi panelde yazılan Instagram sayfasına gider.
- Esnafa göstermek için adresin sonuna `?esnaf=ornek` yazılır, uydurma bir reklam görünür. Örnek reklam sayılmaz.
- Yakalanan, reklamdan sonra kaldığı yerden sürer; bir koşuda yalnız 1 kez, ilk 150 metreden sonra (`src/esnaf.ts`). Önündeki kısa yol boşalır, ilk 2,5 saniye çarpan yakalanmaz (`sim.ts` `devamEt`).
- Sayaç: `sunucu/esnaf.js` gösterimleri günlük sayar, panelde gün gün görünür ve esnafa gönderilecek yazı olarak kopyalanır. Oyuncuya ait bilgi saklanmaz. Sayılan şey gösterimdir, kişi değildir; yoldaki her alan ayrı sayılır, bir koşuda reklam başına bir kez. Bir koşunun sayıları tek istekte gider; sunucuda birikip en geç 30 saniyede depoya yazılır.
- Reklamlar, görseller ve sayılar Cloudflare'de, `Depo` nesnesinin (`sunucu/index.js`) içindeki SQLite'ta durur; ayrıca depo kurulmaz. Panel şifresi yalnız Cloudflare'dedir (`PANEL_SIFRE`), kodda yazmaz. Şifre konmamışken oyun etkilenmez, yalnız panel açılmaz.
- Bilgisayarda (`npm run dev`) `http://localhost:5173/panel/` deneme panelidir, şifresi `batman-deneme`. Verisi `.yerel/` klasöründe durur, yayındaki reklamlara dokunmaz. Reklamı oyunda görmek için adrese `?esnaf=<reklam adı>` (paneldeki "Oyunda gör"), uydurma örnek için `?esnaf=ornek`, reklamsız açmak için `?esnaf=yok`.
- Dosya, adres ve kutu (id) adlarında "reklam", "sponsor", "sayac" kullanılmaz: reklam engelleyiciler bu adları keser, sayfa bozulur ya da reklam ekranı görünmez olur.
- `npm run esnaf` paneli, listeyi ve sayacı bellekteki bir depoyla dener. Cloudflare'deki hâlini bilgisayarda görmek için `npm run build`, ardından `npx wrangler dev --var PANEL_SIFRE:batman-deneme`.

## Yayın (Cloudflare)

Ayarı `wrangler.jsonc` içindedir. Bir kez yapılır, sonra GitHub'daki `main` dalına her gönderişte site kendiliğinden yenilenir:

1. Cloudflare'de **Workers & Pages → Create application → GitHub**, depo olarak `batmandakos` seçilir.
2. Ad `batmandakos` (`wrangler.jsonc`'deki adla aynı olmalı), Build command `npm run build`, Deploy command `npx wrangler deploy`, dal `main`. **Save and Deploy**.
3. Yayından sonra **Settings → Variables and Secrets → Add**: tür Secret, ad `PANEL_SIFRE`, değer en az 10 harflik panel şifresi. **Deploy**.
4. Sitenin adresinin sonuna `/panel` yazıp girilir, reklamlar eklenir (boş yerlerdeki Instagram adı `batmandakos`tur, panelden değiştirilir).

Vercel'deki eski sitede panel ve reklam yoktur; Cloudflare'deki çalışınca kapatılır ve `vercel.json` silinir.

## Ses

- Hiçbiri dosyadan gelmez. `src/tini.ts` çalgı, ayak ve sokak seslerini hesaplar; oyun açıldıktan sonra arkada bir işçide (`src/tini-isci.ts`) bir kez üretilir.
- `src/muzik.ts`: ezgiler (`E`), bölge düzenleri (`DUZEN`) ve çalan. Ezgiler bu oyun için yazıldı, bilinen türkü ya da kayıt konmaz. Tempo koşanın adımına bağlıdır.
- `src/audio.ts`: kısa efektler, kesintisiz sokak sesleri (`ORTAM`), arada bir duyulanlar (`ARADA`: satır, çay kaşığı, konvoy, keklik…), hangi bölgede hangi müzik (`PARCA`). Müzik ile seslerin düğmesi ayrıdır (açılışta ve duraklatınca).
- Ölçü her parçada 16 adım değildir: Gülistan ve menü 20 (3+2+2+3), Kıra Dağı 12 (`muzik.ts` `olcu`). Yeni ezgi yazılınca ölçü tutmazsa oyun açılırken hata verir.
- `npm run ses` perdeleri, seviyeleri ve dönen seslerin dikişini denetler; sonuna klasör yazılırsa dinlenecek dosyaları oraya koyar.
- Seslendirilecek cümleler: `KAYIT-LISTESI.md`.

## Simge, link önizlemesi ve telif

- Sekme ve ana ekran simgesi ile link paylaşılınca çıkan resim (`public/paylas.jpg`) `npm run simge` ile üretilir: simge `assets_src/gulistan/simge.mjs` içinde çizilir, link resmi açılıştaki logoyu kullanır. Logo ya da açılış resmi değişince yeniden çalıştırılır.
- Önizleme sitenin tam adresini ister. Alan adı değişince `vite.config` içindeki `SITE` değişir.

© 2027 Atic Yazılım. Tüm hakları saklıdır. Kod, görseller, müzik ve oyunun adı izinsiz kopyalanamaz, dağıtılamaz, ticari olarak kullanılamaz. Kullanılan açık kaynak kütüphaneler (three.js ve ötekiler) kendi lisanslarına bağlıdır.
