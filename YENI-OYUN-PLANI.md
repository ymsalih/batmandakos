# Batman'da Koş: baştan analiz ve yeni plan

23.12.2026. Kod yazılmadan önce yapılan araştırma, eleştiri ve adım adım plan.

## Güncel karar (23.12.2026 akşam) — aşağıdaki eski maddelerin yerine geçer

- Çay taşıma, sipariş ve köşe dönüşü **kalktı**. Karakter dümdüz caddede normal koşar.
- Sıra: **Elma Sokağı → Alo Tevşo Çarşısı → Gülistan Caddesi → Atatürk Bulvarı → Turgut Özal Bulvarı → İstiklal Parkı (Batman Çayı) → Kıra Dağı → Malabadi → Hasankeyf**, sonra yeniden Elma Sokağı. Her sokak bir sonrakine açılır. (Kullanıcı 24.12.2026: Gülistan'dan sonra "Diyarbakır Caddesi" yerine bu iki bulvar.)
- Başlama ekranında **koşan seçilir** (hepsi baştan açık): Genç Erkek, Genç Kız, Topçu (kırmızı-beyaz, 72), Şalvarlı Dayı, Teyze (24.12.2026, kullanıcı). Topçunun formasında kulüp adı ve arması yoktur; Petrolspor adı yazılı izinle eklenir. Her birinin küçük bir üstünlüğü var (`yetistir/src/kosanlar.ts`). Kadın koşana "le", erkeğe "lo" denir.
- Gülistan uzun ve düzdür; el heykeli hem caddenin girişinde hem öbür başındadır.
- Her sokağın kendi topladığı vardır: Elma Sokağı'nda **peynir ve işkembe**, Çarşı'da **portakal**, Gülistan'da **gül**, Atatürk'te ve Turgut Özal'da **altın (kurdeleli çeyrek)**, İstiklal'de **mısır**, Kıra Dağı'nda **gelincik**, Malabadi'de **balık**, Hasankeyf'te **incir**.
- Başlangıç sokağı seçilmez, koşu hep Elma Sokağı'ndan başlar. Uzunluklar: Elma 300 m, Çarşı 300 m, Gülistan 600 m, Atatürk 600 m, Turgut Özal 600 m, İstiklal 400 m, Kıra Dağı 400 m, Malabadi 400 m, Hasankeyf 600 m (bir tur 4200 m).
- Renkler ve kıyafetler gerçek sokaktaki gibi soluktur (`assets_src/gulistan/renk.mjs`, `giysi.py`). Güvercin yoktur.
- Engeller canlıdır: halay, yuvarlanan karpuzlar, halı ve cam taşıyanlar, baloncu, simitçi, top peşindeki çocuk, motor, pazarcı.
- Can yok: ilk çarpmada koşan sendeler, çarpılan esnaf terlikle peşine düşer; toparlanmadan (başta 6, ileride 13 sn) yeniden çarpan yakalanır. Engeller elle yazılmış kalıplarla gelir (README: Engel dizilişi). Güçler: gül sepeti, davul zurna, **uçan kilim** (nazar boncuğu 26.12.2026'da kullanıcının isteğiyle kalktı).
- **Tempo (26.12.2026, kullanıcı):** "tam bir subway surfers tadı". Araç çoğaldı, karşıdan gelenler ve rampalı çekici eklendi, her yerde araç var. Engeller altlarındaki ışıkla değil, kendi rengi ve biçimiyle belli olur. Reklamla devam koşu başına 1 kez.
- **Uçan kilim (24.12.2026, kullanıcı):** 7 saniye bağdaş kurup uçulur, engeller altta kalır, havaya dizilen mallar toplanır. Yalnız üstü açık yerlerde çıkar; Elma Sokağı'nda ve Alo Tevşo Çarşısı'nda çıkmaz, Hasankeyf bitmeden yere iner. Yükseklik yere göredir (`sim.ts` `ucusY`): Gülistan'da asılı levhaların altı ve heykelin üstü, bulvarlarda araçlarla yol levhalarının arası. Konacağı yer önceden boşaltılır.
- **Koşu hareketi** `yetistir/src/kosu.ts`: kalça, diz ve bilek açıları koşu eğrilerinden gelir, hıza göre hafif koşudan sürate geçer; basan ayak yere tam değer. Zıplama, iniş, kayma, tökezleme, soluklanma ve kilimde oturma da oradadır.
- Reklam yeri olarak köşe cephesi ve teslimat dükkânı düştü; **koşu yolundaki ayaklı pano (4 afiş, aynı zamanda engel; Gülistan'ın ortasında 8 takım pano, su havuzu, pano, yani 16 pano; havuzun iki yanında, üstünden koşulan yere gömülü su yolları)**, bez afiş, sokak ekranı, bina panoları ve sonuç ekranı kaldı.
- Diğer sokaklar kullanıcının vereceği fotoğraflara göre yapılır. Elma Sokağı yapıldı (üstü kapalı, çoğu dükkân peynirci ve mumbarcı). Alo Tevşo Çarşısı fotoğrafa göre yapıldı (dar yol, sağlı sollu tablalar, sarkan brandalar, ıslak kilit taşı; `carsi.glb`, `z_*`).
- **Turgut Özal Bulvarı oyunda (24.12.2026), akşam vaktidir:** Atatürk Bulvarı'nın son 170 m'sinde güneş batar, bulvarda lambalar, vitrinler, pencereler, trafik ışığı kolları ve farlar yanar. Koşulan yol sağ taraftır; solda ağaçlı refüj ve karşıdan gelen trafik akar. Sonunda Atatürk Parkı'nın ışıklı kalpli BATMAN yazısı vardır, varınca +50 altın; oradan İstiklal Parkı'na çıkılır ve gün doğar.
- Bulvarın reklam yerleri: otobüsün arkası, durak panosu, ilk kat dev pano, sokak ekranı ve bina boyu ışıklı tabelalar (`yetistir/src/bulvar.ts`).

- **Atatürk Bulvarı oyunda (24.12.2026), gündüzdür:** balkonlu apartmanlar, siyah döküm babalar, beyaz ve hardal bordürlü çamlı ve çiçekli refüj, ayçiçekli duvar resmi, minareli cami (gerçek bir caminin kopyası değil), sonunda trafik ışıkları. Reklam yerleri: dükkân tabelaları, yol panoları, ayaklı panolar, durak, sokak ekranı ve "Bu duvar senin olsun" duvarı (`yetistir/src/ata.ts`). Kullanıcının fotoğrafı beklenmeden, 2026 haber fotoğraflarına bakılarak yapıldı ([Batman Rehber](https://batmanrehbergazetesi.com), [Batman Çağdaş](https://www.batmancagdas.com)); fotoğraf gelirse düzeltilecek.

- **İki bulvarın yolu ve trafiği (24.12.2026, kullanıcının 6 fotoğrafına göre):**
  - Yol iki yönlüdür. Koşulan tarafta iki ana şerit ve sağda, ayraçla ayrılmış **yan yol** vardır. Otomobil ve taksi ana şeritte, **dolmuş ve belediye otobüsü yan yolda** gider; karşı yönde de aynıdır.
  - Araçlar akar ve **üstlerine çıkılır**: arabaya zıplanır, oradan yan yoldaki dolmuşun ya da otobüsün tavanına geçilir. Altınların çoğu tavanlardadır. Araca arkadan yetişen koşan çarpmaz, üstüne sıçrar (kurallar `sim.ts`: `UST`, `bulvarDuzen`).
  - Dolmuş beyazdır; tepe levhası beyazsa **MOBİL / PETROLKENT**, yeşilse **ÇARŞI** yazar (yeşil levhanın yazısı fotoğrafta okunmuyordu, kaputtaki ÇARŞI yazısından alındı). Belediye otobüsü sarı siyah ve körüklüdür. Marka ve belediye amblemi yoktur.
  - Engeller **reklam panosudur**: alçak pano (üstünden atla), ayaklı pano ve bütün yolu kaplayan tak (altından kay). 12 ayrı reklam yüzü vardır, hepsi uydurma adlı (`yol.ts`: `reklamYol`). Bir de kurye ve yolcu çıkar.
  - Atatürk ile Turgut Özal'ın arasında **ışıklı fıskiyeli dörtyol** vardır (`dortyol.ts`); trafik adanın çevresinden dolanır, yaklaşınca su sesi duyulur.
  - Yayından önce otobüsteki "BATMAN BELEDİYESİ" yazısı için belediyeden izin alınmalı.

## Atatürk ve Turgut Özal bulvarları: bugünkü hâli (araştırma, 24.12.2026)

Fotoğraflara yalnız bakıldı, hiçbiri indirilmedi ve oyuna girmez. Google Earth / Street View kullanılmaz: Google, görüntülerinden 3D model yapılmasını yasaklıyor. Gerçek işletme adı kullanılmaz.

**Yer (OpenStreetMap):** Gülistan'ın kuzey ucu Atatürk Bulvarı'nın yanına çıkar. Atatürk yaklaşık 0,9 km, Turgut Özal yaklaşık 1,7 km; ikisi aynı doğrultuda, gidiş ve geliş ayrı.

**Turgut Özal (fotoğraflar 2021–Aralık 2026)**
- Geniş asfalt, ortada topraklı ve bodur çalılı refüj. Kenarında beton bariyer; ucu sarı beyaz boyalı.
- Refüjde ve kaldırımda sık ağaç; olgun ağaçlar yolun üstünü neredeyse kapatıyor, yeni dikilenler ince fidan.
- 8–10 katlı binalar: mavi cam cepheli iş merkezi, lacivert beyaz dikey çizgili blok, krem taş kaplı otel, kıvrımlı balkonlu cam bina. Altları büyük vitrinli mağaza.
- Trafik ışığı direği kırmızı, kemer gibi yola uzanıyor; akşam direğin tamamı ışığın rengiyle yanıyor. V biçimli sokak lambaları akşam beyaz şerit gibi parlıyor. Bulvarın en ayırt edici görüntüsü bu.
- Beyaz halk otobüsü ve minibüs, kamyonet, sıkışık trafik; geniş yaya geçitleri; Atatürk Parkı'nda ışıklı kalpli BATMAN yazısı; araba tezgâhlı midyeci.

**Atatürk Bulvarı (önce yalnız 2016–2017 fotoğrafı bulunmuştu; sonra Şubat ve Mart 2026 haber fotoğrafları da bulundu)**
- Çam ve çınar karışık ağaçlar, 5–8 katlı krem ve pembe balkonlu apartmanlar, altında küçük esnaf, yol kenarında park etmiş arabalar, sarı taksi.

**İleride:** BATRAY tramvayının iki bulvardan geçmesi planlanıyor (hedef 2029).

**AVM'ler ve simgeler (24.12.2026, oyunda):** iki AVM yoldan 7,5 m geride, önleri meydan (`bulvar.ts` AVMLER). Adlar uydurma, gerçek AVM adı ve logosu kullanılmaz.
- *Raman Park*: turkuaz-mor ışıklı beyaz gövde; meydanda fıskiyeli havuz, yan duvarda Hasankeyf resmi. (Türbe 24.12.2026'da kullanıcının isteğiyle şehirden kaldırıldı, Hasankeyf'e kondu.)
- *Kuyubaşı AVM*: yeşil ışık çubuklu gri gövde; meydanda çalışan petrol pompası ("Kara Altın · 1940"), yan duvarda petrol resmi.
- *Külliye* (24.12.2026, kullanıcı istedi): Batman Park ile Petrol City arasında solda kalan Necat Nasıroğlu Külliyesi'nin akşam hâli; oyunda da iki AVM'nin arasında, solda. Dört minareli, dilimli kubbeli cami, taç kapı ve merdiven, kültür binası, ışık şeritli yamaç (`yetistir/src/kulliye.ts`, `model.mjs` kulliye/minare/kultur). Projektör ışığı Blender'da dokuya işlenir (`pisir.py` GECE). Adı oyunda yazmaz. Yerleşim OpenStreetMap'ten, görünüş haber fotoğraflarından ([Batman Rehber](https://batmanrehbergazetesi.com), [A Haber](https://www.ahaber.com.tr/ozel-haberler/2023/05/10/baskan-erdogan-batmanda-ak-parti-mitinginde-halka-bulusacak-necat-nasiroglu-kulliyesini-acacak)); ölçüler tahminidir, küçültülmüştür.
- Yeni reklam yerleri: her AVM'de mağaza adları panosu, yol kenarındaki ışıklı kule; iki dev duvar resmi de kiralanabilir.

Kaynaklar: [Batman Rehber, Mayıs 2026](https://batmanrehbergazetesi.com/batmanda-turgut-ozal-bulvari-eski-duzenine-kavustu-orta-refuj-ve-trafik-isiklari-yeniden-kuruldu), [Batman'da Bugün, Aralık 2026](https://www.batmandabugun.com/batman-turgut-ozal-bulvari-agac-budama), [Batman Çağdaş, 2025](https://www.batmancagdas.com/yeni-trafik-akisi-icin-kaldirimlar-daraltiliyor), [BATRAY](https://www.batmancagdas.com/batray-icin-tarih-verildi-2029da-hizmete-girecek), [Mapillary](https://www.mapillary.com/app/?lat=37.8850&lng=41.1281&z=16.6), [Commons: kavşak](https://commons.wikimedia.org/wiki/File:Street_intersection,_traffic_lights_in_Batman.jpg), [Commons: bulvar](https://commons.wikimedia.org/wiki/File:Batman_Merkez.jpg), [Commons: Atatürk Parkı](https://commons.wikimedia.org/wiki/File:BATMAN_ATAT%C3%9CRK_PARKI.jpg)

## Şehir dışı: İstiklal Parkı, Kıra Dağı, Malabadi, Hasankeyf (24.12.2026, oyunda, hepsi gündüz)

Kod: `yetistir/src/gezi.ts` (arazi, su, kayalık, yerleşim), `geziesya.ts` (engeller, hayvanlar, toplananlar); kurallar `sim.ts` GEZI_KUR; modeller `model.mjs` `g_*` → `gezi.glb`. Bir yeri doğrudan görmek için adres sonuna `?sokak=istiklal`, `kira`, `malabadi` ya da `hasankeyf` eklenir (oyunda seçim ekranı yok).

| Yer | Konum | Oyundaki simgeler | Engeller |
|---|---|---|---|
| İstiklal Parkı | 37.9159, 41.0936 | Solda Batman Çayı ve yeşil korkuluk, basamaklı oturma yerleri, kamelyalar, oyun alanı, çayın üstünden geçen karayolu köprüsü | bank, piknik, flama, mısırcı, pamuk şekerci, bisikletli |
| Kıra Dağı | tepe 37.9035, 41.2592 | Çamlı yamaç, tesis, anfi, havuz, seyir çardakları, petrol pompası, aşağıda ova | mangal, kütük, dal, odun, eşek; koyun sürüsü |
| Malabadi | 38.1536, 41.2036 | Köprü (tek büyük kemer, içinden koşulur), arkasında 1955 köprüsü, rıhtım, kazlar | balık kasası, ağ, balıkçı, kayık; kazlar |
| Hasankeyf | türbe 37.7250, 41.4227 | Kale kayalığı ve mağaralar, baraj gölü, tur tekneleri, eski köprü ayakları, Zeynel Bey Türbesi, Artuklu Hamamı, zaviye, Er-Rızk Camii ve minaresi, kanyon, kale kapısı | çömlek, kilim, hediyelik tezgâhı, kaya, eşek; keçiler |

- Hasankeyf bugünkü hâlidir: anıtlar taşındıkları kültür parkındaki sırayla, göl kenarında. Sıkıştırılmıştır; gerçek mesafeler değildir.
- Malabadi'nin ölçüleri kaynaktan (açıklık 38,6 m, yükseklik 19 m, boy yaklaşık 150 m). Türbe ve minarenin kesin ölçüsü bulunamadı, oranları fotoğraftan.
- Açılışta menü beklerken kaplama ve çizim programları ısıtılır (`view.ts` isinmaKur); yoksa yeni bir yer ilk görününce 50–90 ms takılıyordu.
- Kaynaklar: [Malabadi](https://en.wikipedia.org/wiki/Malabadi_Bridge), [Columbia Üniversitesi](https://mcid.mcah.columbia.edu/mapping-mesopotamian-monuments/malabadi-bridge), [TDV: Zeynel Bey Türbesi](https://islamansiklopedisi.org.tr/zeynel-bey-turbesi), [NTV](https://www.ntv.com.tr/yerel-haberler/galeri-552-yillik-turbe-turistlerin-ilgi-odagi-oldu-anadoluda-tek-ornek-1695983), [Hasankeyf inciri](https://www.benguturk.com/batmanda-uretimi-yapilan-benati-incirinde-hasat-basladi), [Batman Rehber](https://batmanrehbergazetesi.com), OpenStreetMap. Fotoğraflara yalnız bakıldı.

## 1. Eleştiri: bugünkü oyun neden tutmuyor

| Sorun | Kanıt |
|---|---|
| Batman yolun kenarında, oyunun içinde değil | Oyuncu geniş bir araç yolunda koşuyor. Dükkânlar 8 metre yanda. Yoldaki otobüs, bariyer ve rampa her şehirde olabilir. |
| Reklam tabelaları telefonda okunmuyor | Dükkân tabelası dikey telefonda **0 saniye**, yol kenarı pano yaklaşık **0,2 saniye** okunuyor (hesap). Telefon boyutunda alınan iki karede de okunan tabela yok; dükkân tarafını harita kapatıyor. |
| Yanlış yeri seçtik | Turgut Özal Bulvarı bir araç yolu. İnsanın yürüdüğü, esnafın sıralandığı yer Gülistan, 1. Cadde ve çevresi. |
| Her yer aynı izlenimi veriyor | Aynı yol genişliği, aynı kamera, aynı engeller. Yalnız kenardaki modeller değişiyor. |
| Koşmanın sebebi yok | Hikâye, hedef, bitiş çizgisi ve toplananı harcayacak bir yer yok. |
| Ağır | Bulvarda masaüstü kalitesiyle 692 çizim ve 713 bin üçgen ölçüldü (telefon kalitesi daha düşük, 17 Aralık'ta 580 çizimdi). Hedef 150 çizim ve 200 bin üçgendi. |

## 2. Araştırma: Batman'ın içi

### Sokakların kimliği (OpenStreetMap kayıtları, sokağa 28 m içindeki işyerleri)

| Sokak | Uzunluk | Kayıtlı işyeri | Ne satılıyor |
|---|---|---|---|
| Gülistan Caddesi (yaya) | 401 m | 98 | 43 giyim, 10 ayakkabı, 6 gözlükçü, 6 telefoncu, 4 kuyumcu |
| Hasankeyf Sokağı (yaya) | 330 m | 42 | giyim, 6 terzi, lokanta |
| Balıkçılar Caddesi | 143 m | 25 | 5 kasap, balıkçı, telefoncu |
| Sanat Sokak (yaya) | 247 m | 20 | 5 lokanta, 4 çay ocağı, cafe |
| Elma Sokağı (yaya) | 184 m | 14 | 4 peynirci, baharatçı, kasap; yanında Alo Tevşo köy pazarı |

Merkezde incelenen alanda toplam 921 işyeri kayıtlı. Gerçek sayı daha yüksektir, çünkü OSM'ye her dükkân girilmemiştir.

### Şehrin hafızası ve gündemi

- **1. Cadde (eski Ofis Caddesi):** Batman'ın ilk caddesi. Gar'dan çarşıya açılır, bugün trafiğe kapalı. Esnaf Odası 2025'te canlandırılmasını istedi, belediye ve valilik rapor hazırlayacağını söyledi.
- **Pasajlar:** Yerel yazarlar Japon Pasajı, Paris Pasajı, Çankaya ve Şen İşhanı'nı anıyor.
- **Batman Petrolspor 24 yıl sonra 1. Lig'e çıktı** (2026). Valilik önünden başlayan korteje on binler katıldı. 13 Aralık haftasında takım 33 puanla ilk dörtteydi.
- **Yeni yerler:** İluh Parkı açıldı, Batman Şehir Stadı yenilendi (Ağustos 2026).
- **Sokak lezzetleri:** nohutlu etli pilav, midye dolma, ciğer şiş, kuzu çevirme.

### Fotoğraflardan çıkan görsel notlar

- 1. Cadde dar; tabelalar iki yanda, göz hizasında ve üst üste. Yerde gri parke, önlerde tabure var.
- Gülistan'ın girişinde dev bir reklam ekranı ve çizgili zemin var.
- Meydanda mavi şemsiyeli çay ocakları, kırmızı tente, çuvalla satılan kuruyemiş ve saat kulesi görünüyor.
- Midyeci, eski bir arabayı tezgâha çevirmiş.
- Dolmuş krem renkli ve damalı şeritli.
- Trafik ışıklarının direkleri de ışıklı kemer gibi yanıyor.

Fotoğraflar yalnız referanstır, oyuna girmez. Gerçek işletme adı ancak o işletme reklam verirse kullanılır.

## 3. Yeni oyun: "Yetiştir!"

**Tek cümle:** Çarşıda çıraksın; siparişi dökmeden, soğutmadan, vaktinde yetiştir.

- **Akış:** Bir esnaf seslenir: "Bu çayları kuyumcuya yetiştir lo!" Kalabalığın içinden koşarsın, kapıya teslim edersin. Esnaf sana süre ve bahşiş verir, hemen yeni sipariş gelir.
- **Can yerine tepsi:** Tepside 6 çay var. Çarpınca oyun bitmez, bir çay dökülür. Tepsi boşalırsa ya da süre biterse koşu biter.
- **Köşe dönüşleri:** Sokak sonunda sağa ya da sola dönülür. Böylece yol düz bir şerit olmaktan çıkar.
- **Kestirme:** Pasajın içinden geçilir, tentenin üstünden zıplanır.
- **Engeller:** el arabası, tabure, karpuz yığını, çuvallar, bisiklet, dolmuş, vitrin taşıyan iki kişi, düğün halayı.
- **Para:** bahşiş. Yeni karakter, kıyafet ve tepsi açar.
- **Yük türleri:** çay tepsisi, ekmek, pilav tenceresi, gelinlik, forma. Her biri farklı davranır.

**Neden Subway Surfers'ın kopyası değil:** hedefi, müşterisi ve taşıdığı yükü var. Kaydırma, zıplama ve eğilme aynı kaldığı için öğrenmesi kolaydır.

**Geri getiren şeyler**
- Mahalleler yarışı: oyuncu mahallesini seçer, haftalık puan mahallesine yazılır.
- Sonuç ekranı gazete manşeti gibi çıkar ("Çırak Gülistan'ı 48 saniyede geçti!") ve WhatsApp'ta paylaşılır.
- Maç günü: Petrolspor'un maçı olduğunda sokaklar kırmızı-beyaz olur, görev "formayı stada yetiştir" olur.

## 4. Gelir: reklam oyunun kendisi olacak

Telefonda okunma süresi (dikey ekran, saniyede 16 metre hız, hesap):

| Reklam yeri | Okunma |
|---|---|
| Bugünkü dükkân tabelası | 0 sn |
| Bugünkü yol kenarı pano | 0,2 sn |
| Dar sokakta dışa çıkan dönük tabela | 0,7 sn |
| Sokağın üstüne gerilen bez afiş | 2,1 sn |
| Köşe dönüşünde karşıdaki cephe | 2,4 sn |
| Meydan ekranı | 2,6 sn |

**Kural:** Bir yüzey ancak telefonda en az 1,5 saniye okunuyorsa tek başına satılır. Diğerleri dekor ya da pakete ektir. Hesap ilk bölümde gerçek telefonda ölçülerek doğrulanacak.

**Satılacak yerler (değer sırasıyla)**
1. **Teslimat dükkânı:** Sipariş reklamverenin dükkânından çıkar ya da oraya gider. Oyuncu adını okur, kapısına koşar, içeri girer.
2. **Sonuç ekranı:** Dükkânın kuponu, WhatsApp ve yol tarifi düğmesi. Esnaf gelen müşteriyi sayabilir.
3. **Köşe cephesi ve meydan ekranı**
4. **Bez afiş ve Şemsiyeli Sokak'ın şemsiyeleri**
5. **Haftalık mahalle kupası sponsorluğu** (ödül verilecekse önce hukuki kontrol)
6. **İsteğe bağlı ödüllü video:** Dökülen tepsiyi tazelemek için. Yayından sonra eklenir.

Batman için oyun içi reklam ya da pano fiyatı bulamadım. Fiyatı ilk 3-5 esnafla görüşerek sen belirleyeceksin; ben her reklam için gösterim, okunma süresi ve tıklama raporu vereceğim.

## 5. Modelleme: Sculta ile

Sculta 0.4.7 denendi ve bu bilgisayarda çalışıyor (2 MB). Deneme dolmuşu 0,1 saniyeden kısa sürede üretildi, dosyası 58 KB (`assets_src/sculta/`).

| İş | Araç |
|---|---|
| Bina parçaları, tabela, tente, tezgâh, tabure, araç, engel | Sculta |
| Tabela yazıları ve reklam görselleri | Oyunun içinde çizilir |
| Güneş ve gölge | Oyunun kendi ışığı |
| Karakterler, kumaş ve yüz gibi organik biçimler | Blender (eldeki karakterler kalır) |
| Dokuya işlenmiş gölge ve ışık | Blender; gerektiğinde açman için haber vereceğim |

**Aynılık olmasın diye:** Her sokağın genişliği, zemini, üst örtüsü, renkleri, engelleri ve sesi ayrı olacak.

| Bölüm | Kimliği |
|---|---|
| 1. Cadde | Dar, eski dükkânlar, gri parke, kahve tabureleri |
| Elma Sokağı ve köy pazarı | Peynir, baharat çuvalları, sebze kasaları, bez gölgelikler |
| Gülistan | Geniş, kalabalık, vitrinler, dev ekran |
| Şemsiyeli Sokak | Tepede renkli şemsiyeler |
| Sanat Sokak | Akşam ışıkları, çay ocakları, masalar |

Hasankeyf ve Malabadi 24.12.2026'da yola girdi (aşağıda "Şehir dışı"). Petrol sahası sonraya kaldı.

**Bütçe:** ekranda en çok 200 bin üçgen, 150 çizim.

## 6. Adımlar

Her adım bitince telefonda denenir. Sen onaylamadan sonrakine geçilmez.

1. **Eğlence denemesi:** Gülistan'ın 400 metresi, düz kutularla. Tepsi, süre, köşe dönüşü ve teslimat. Soru: "Bir daha oynamak istiyor muyum?"
2. **Gülistan'ın gerçek hali:** Sculta ile sokak parçaları ve engeller. Soru: "Bakınca Gülistan olduğu anlaşılıyor mu?"
3. **Reklam yerleri:** Teslimat dükkânı, köşe cephesi, afiş ve kuponlu sonuç ekranı. Gerçek telefonda okunma ölçümü. Bununla esnafa gösterilecek örnek hazır olur.
4. **Diğer sokaklar:** 1. Cadde, Elma Sokağı, Şemsiyeli Sokak, Sanat Sokak.
5. **Geri getiren sistemler:** bahşiş dükkânı, mahalleler yarışı, gazete manşeti.
6. **Maç günü** (Petrolspor'un yazılı izniyle).
7. **Yayın:** alan adı, KVKK metni, reklam paneli, ilk esnaflar.

Eski oyun silinmez, yenisi ayrı klasörde kurulur. Koşu mekaniği, sesler, Batman ağzı, karakterler ve reklam sayacı oradan taşınır.

## 7. Senden gerekenler

- **Gülistan'da yürürken çekilmiş 1-2 dakikalık video.** Yatay, göz hizasından. Şemsiyeli Sokak için de bir video iyi olur.
- **1. Cadde haritada hangisi?** Haritada bu adla kayıtlı değil. Gar'a yakın olan "Selahaddin Eyyubi Caddesi" olduğunu sanıyorum.
- **Kürtçe söz olsun mu?** Şampiyonluk gecesinde sahnede iki dil de vardı.
- **Petrolspor izninin yazılı hali** (6. adımdan önce).

## Kaynaklar

- 1. Cadde: [Batman Pusula](https://www.batmanpusula.com/batmanin-ilk-caddesi-atil-durumda-esnaf-cozum-ariyor), [Batman Pusula, dönüşüm](https://www.batmanpusula.com/batmanin-1-caddesi-icin-buyuk-donusum-hamlesi), [Batman Çağdaş](https://www.batmancagdas.com/eski-gunlerini-arayan-cadde)
- Eski çarşı: [Batman Çağdaş, eski çarşı](https://www.batmancagdas.com/batmanin-eski-carsisi), [İçimizi ısıtan o cadde](https://www.batmancagdas.com/icimizi-isitan-o-cadde)
- Gülistan ve Şemsiyeli Sokak: [Aile İl Müdürlüğü, Ekim 2026](https://aile.gov.tr/batman/haberler/bagimlilikla-mucadelede-batman-modeli-sahada-vatandaslarla-farkindalik-bulusmasi/)
- Petrolspor: [Batman Sonsöz](https://www.batmansonsoz.net/haber/batman-da-tarihi-gece-petrolspor-a-gorkemli-sampiyonluk-toreni-106871.html), [Batman Çağdaş](https://www.batmancagdas.com/batmanda-tarihi-gece), [Habertürk](https://www.haberturk.com/spor/umraniyespor-batman-petrolspor-mac-sonucu-iste-umraniyespor-batman-petrolspor-maci-ozeti-ve-golleri-1-lig-3934654)
- Stat ve park: [Batman Valiliği](https://www.batman.gov.tr/70-milyon-tllik-dev-yatirim-batman-sehir-stadi-dunya-standartlarina-ulasti), [Batman Burada](https://www.batmanburada.com.tr/batman-belediyesi-iluh-deresinin-degisimini-paylasti/)
- Sokak lezzetleri: [Yeni Bakış](https://www.yenibakishaber.com/batmanda-mutlaka-denemeniz-gereken-5-sokak-lezzeti)
- Sculta: [GitHub](https://github.com/wrong-nebula/sculta)
- Harita: © OpenStreetMap katkıda bulunanlar
