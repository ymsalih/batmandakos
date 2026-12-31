# Kararlar

Oyunun sahibinin verdiği ve hâlâ geçerli olan kararlar. **Her yeni işten önce okunur.** Yeni iş buradaki bir maddeyi bozacaksa önce sorulur; sorulmadan hiçbir şey kaldırılmaz, birleştirilmez, geri getirilmez. Yeni karar verilince buraya bir satır eklenir, değişen satır silinir. Son güncelleme: 29.12.2026.

## Engeller

- **Her engel kendi bölgesine özeldir.** Aynı engel iki bölgede kullanılmaz; her yere konan ortak bariyer, konteyner ya da moloz yoktur. `npm run dizilis` bunu denetler.

| Yer | Üstünden atla | Altından kay | Yanından kaç | Üstünde koşulan |
|---|---|---|---|---|
| Elma Sokağı | peynir tenekesi, işkembe leğeni | askıda bumbar ve işkembe | peynir bidonları, kelle paça masası, işkembe masası (hepsi küçük ve alçak) | yok |
| Alo Tevşo Çarşısı | çuval, karpuz, sebze kasası | branda örtü | tablacı, yeşillikçi, meyve tablası (dört tekerlekli, mavi örtülü) | yok |
| Gülistan | çiçeklik, boyacı sandığı | mağaza brandası | mısırcı, pamuk şekerci, çiçekçi, manken, havuz, ayaklı pano | yok |
| Atatürk Bulvarı | alçak pano | askı pano | otomobil | dolmuş, otobüs |
| Turgut Özal | ışıklı pano | ışıklı kemer | dev ekran, otomobil | dolmuş, otobüs |
| İstiklal Parkı | bank | flama | bisiklet durağı, baloncu, çardak, kitaplık | park sahnesi |
| Batıraman Yolu | boru hattı | turuncu boru | varil, karpuzcu, pamuk çuvalları | istiflenmiş borular |
| Stadyum çevresi | turnike, gazoz kasası | Yarasalar pankartı | köfteci, gişe, formacı, bayrakçı | yok |
| Saha | antrenman engeli, küçük kale | file | baraj, top kafesi, yedek kulübesi | yok |
| Site | çalı çiti, tahterevalli | gül kemeri, çamaşır ipi | çay masası, kaydırak, posta kutuları | yok |
| Kıra Dağı | mangal, taş duvar, odun | dal | kovan, çadır, dağ çeşmesi | saman balyası |
| Malabadi | sandal | balık ağı | balıkçı, çaycı, ağ askısı | köprünün altında iskele |
| Hasankeyf | çömlek, taş blok | kilim | hediyelik, dokuma tezgâhı, küp | mağaralı kaya basamak |

- İkinci turdan başlayarak her yere bir yeni engel daha katılır, ilk turda çıkmaz: Elma tulum peyniri (atla), Çarşı baharat tezgâhı (kaç), Gülistan ayakkabı rafı (kaç), Atatürk ilan kulesi (kaç), Turgut Özal gelin arabası (kaç), İstiklal satranç masası (atla), Batıraman kablo makarası (kaç), stadyum çevresi kupa (kaç), saha taktik tahtası (kaç), Site kum havuzu (atla), Kıra yayık (kaç), Malabadi kelek (atla), Hasankeyf bakırcı (kaç).
- **Toplanan, engelin önünü kapatmaz:** küçüktür (yaklaşık yarım metre), alçakta durur, atlanacak ya da eğilinecek engelin önüne dizilmez. Koşarken ekranın ortasında aynı anda tek yazı çıkar.
- Ne yapılacağı bakınca anlaşılır: kırmızı-beyaz şerit atla, sarı-siyah kapı eğil, büyük şey kaç. Toplananı kırmızı olan yerde şerit mavi-beyazdır.
- Engel canlı renklidir ve zeminden ayrılır; altına ışık konmaz. Üstünden geçilmiş görünen hiçbir şey yakmaz.
- Ne olduğu anlaşılmayan şey yola konmaz (sahadaki mavi minder kalktı).
- Toplanan mal engel olmaz. Toplananın çevresine yıldız konmaz.
- Yolda çocuk gibi küçük engel ve tek başına duran insan yoktur. **İki bulvarın yolunda araçtan ve reklam panosundan başka bir şey yoktur:** simitçi, midyeci, kestaneci, büfe, durak, saksı, duba, bariyer, bahçıvan geri konmaz; simitçi ile midyeci kaldırımdan da kalktı. Stadyum yolunda petrol pompası (at başı) şimdilik yoktur. Nazar boncuğu yoktur.

## Araçlar

- **Motorlu araç yalnız Atatürk ve Turgut Özal bulvarlarındadır** (aradaki fıskiyeli dörtyol dahil). Başka hiçbir yerde, yol kenarında ve otoparkta bile araç yoktur. `npm run dizilis` yolu denetler.
- Çarşı'da ve Gülistan'da yalnız ayakta satış yapan, dört tekerlekli arabalı seyyar satıcılar vardır; Gülistan'da bunlar mısırcı ve pamuk şekercidir. **Tablanın üstünde koşulmaz**, yanından geçilir.
- **Elma Sokağı'nda seyyar satıcı da yoktur.** Her dükkânın önünde temizlenmiş işkembe, kelle ya da peynir bidonu durur; elmacı, kaynayan kazan, meyve olmaz. Engeller oradaki gerçek tezgâh boyundadır, büyütülmez.
- Bulvarda araç sıktır, hepsi koşanla aynı yöne yürür, üstüne çıkılır. Karşıdan gelen, bir ileri bir geri giden yoktur.
- **Araçlar birbirine yapışık gitmez:** arada en az 2, çoğu yerde 4,5 metreden çok boşluk vardır; üstünden koşan, birinden öbürüne zıplar. Art arda ikiden çok dolmuş gelmez. Otobüs sıktır (iki bulvarda koşu başına 8 kadar).
- **Bulvarda rampa hiçbir araca bağlı değildir**, tek başına gider ve koşanı havaya fırlatır. O an önünden otobüs ya da dolmuş geçiyorsa üstünden aşılır, geçmiyorsa uçulup koşmaya devam edilir.
- **Dolmuş ile otobüs birbirine benzemez.** Dolmuş küçük ve beyazdır, tepesinde beyaz MOBİL PETROLKENT ya da yeşil İPRAGAZ levhası vardır; otobüs uzun, siyah ve sarıdır. Dolmuşun hattı okunur. İPRAGAZ'ı oyunun sahibi istedi: durak adı gibi düz yazıdır, şirketin logosu ve renkleri kullanılmaz.

## Yol

- Koşu hep Elma Sokağı'ndan başlar; sokak seçimi ve kaldığı yerden başlama yoktur. Köşe dönüşü ve elde çay taşıma yoktur.
- Sıra: Elma → Alo Tevşo Çarşısı → Gülistan → Atatürk Bulvarı → fıskiyeli dörtyol → Turgut Özal (akşam) → İstiklal Parkı → Batıraman Yolu → Şehir Stadyumu (önce çevresi, sonra içi) → Site → Kıra Dağı → Malabadi → Hasankeyf.
- El heykeli Gülistan'ın iki başında da durur. Gülistan'da güvercin olmaz. Zeynel Bey Türbesi yalnız Hasankeyf'tedir.
- Toplananlar: peynir ve işkembe, portakal, çay (Gülistan'da, ince belli bardakta), altın (iki bulvarda), mısır, kırmızı-beyaz 72 parası (atkının yerine; iki yüzünde de 72 yazar, kulüp adı ve arması yoktur), futbol topu, dondurma, gelincik, balık, incir.
- **Her tur öncekinden farklıdır:** ikinci turdan başlayarak yeni engeller, turun kendi dizilişleri (üç şeritte birden zıpla-eğil, zikzak, koridor) ve sokaktan sokağa yeri değişen hızlı koşular gelir. Yeni turun ilk 50 metresi boştur.
- **Hız dengelidir:** her metrede biraz artar, hiç durmaz; hep yavaş ya da hep hızlı değildir. Hızlı koşu ile soluklanma birbirini izler, hızlı koşu her turda biraz daha hızlıdır. İlk turda Elma ile Çarşı'da hızlı koşu yoktur.
- **Elma ile Çarşı boş değildir:** ilk turda da 100 metrede 8 kadar engel vardır, hepsi oranın kendi engelidir ve bir şerit hep açıktır. İlk 80 metre seyrektir. Yeni oynayan hemen yanmaz ama hep çarpan yanar: ilk çarpmada esnaf 2 saniye kadar kovalar, art arda her çarpmada daha uzun; kovalarken yeniden çarpan yakalanır. 100 metre temiz koşan bir çarpmayı unutturur.
- Oyun ilk andan hızlı başlar, sağlı sollu engel vardır. Uçan kilim yalnız üstü açık yerlerde çıkar.

## Görünüş ve koşanlar

- İnsanlar, giysiler ve sokak gerçekçi ve soluk renklidir. Kutu gibi, şematik görüntü olmaz.
- Beş koşan: topçu, genç erkek, genç kız, şalvarlı dayı, teyze. **Açılışta ilk görünen topçudur** (kırmızı-beyaz, 72 numara); oyuncu başkasını seçerse sonraki açılışta seçtiği çıkar.
- Açılış ekranı yalnız resimdir, canlı model yoktur; seçilen koşanın boydan resmi durur. Bütün ekranlar telefonda da büyük ekranda da orantılı büyür.
- Koşanın gölgesi her karede yeniden çizilmez, ayağının altında yumuşak bir leke durur.
- Açılışta "Elma Sokağı'ndan başlar" yazar.
- Koşu sırasında yükleme yapılmaz, her şey menüde hazırlanır.
- Yakılınca reklam izleyip devam hakkı koşu başına bir kezdir.

## Esnaf reklamı

- **Reklam vermek isteyen Instagram'dan yazar.** Oyunda telefon numarası görünmez; hesap `batmandakos`tur, panelden değiştirilir.
- **Reklam bölgeye göre değil, oyunda görünen panoya göre satılır.** Her pano türü ayrı bir reklam alanıdır (açılış, tam ekran, tavan, bina duvarı, ayaklı pano, dev ekran, otobüs arkası, dev tak, askılı pano, yol panosu, saha kenarı) ve hepsi panele bağlıdır. Yer sayısı bellidir, dolu alan bir daha satılmaz. Bronz, Gümüş, Altın paketi yoktur.
- Oyuna yeni pano konursa ya bu alanlardan birine bağlanır ya da yeni alan olur; satılan pano şansa bırakılmaz, bulvarları koşan oyuncuların çoğu her esnafın reklamını görür (ölçülen en düşük oran yol panosunda dörtte üç).

## Ad, söz ve izin

- Oyunun hakları Atic Yazılım'ındır: açılışta küçük harfle yalnız "© 2027 Tüm hakları saklıdır." yazar, şirket adı yazmaz. Simge at başı petrol pompasıdır: arkasında güneş, zeminde kırmızı-beyaz forma çizgileri (kulüp adı ve arması yoktur); link paylaşılınca topçulu resim çıkar.
- Gerçek marka, işletme, AVM adı ve logosu yazılmaz. Kulüp adı ve arması ile belediye yazısı için yazılı izin gerekir.
- Batman ağzı ölçülü kullanılır: erkeğe "lo", kadına "le"; "ma" azdır; "kurban olayım" denir.
- **Ses de Batman'a özgü olur:** her yerin kendi ritmi, çalgısı ve sokak sesi vardır; her şehirde duyulabilecek düz müzik konmaz. Çarşıda davulla bağlama ve zurna, Gülistan'da erbane ve çay kaşığı, bulvarda düğün konvoyu ve elektro bağlama, Batıraman'da petrol pompası, Kıra'da bılur ve keklik, Malabadi ile Hasankeyf'te mey; sevinçte zılgıt. İnsan sözü bilgisayara söyletilmez, kayıtla gelir.
- **Açılış şarkısı granî govend havasındadır:** sözü tamamen Kürtçedir (Kurmancî), oyunun yerlerini sırayla anlatır; ağır ve vakur halay, Kürt kemençesi (rebab, kemaçe) öndedir. Karadeniz kemençesi ve horon gibi hızlı, zıplayan hava olmaz.
- Fotoğraflara yalnız bakılır, oyuna konmaz. Bilinen türkü ya da kayıt kullanılmaz. Freesound'dan alınan zurna, davul, bağlama ve zılgıt denendi, beğenilmedi, geri konmaz.

## Çalışma düzeni

- Bir yer yapılırken öbürleri bozulmaz. Sorunun nedeni kanıtlanmadan düzeltmeye girilmez.
- Her düzenleme oyuncu gözüyle (UI/UX) denenir: gerçek dokunuşla baştan sona oynanır, telefon (dik ve yan) ile bilgisayar ekranına bakılır, zorluk ölçülür.
- GitHub'a sahibi isteyince gönderilir. Yayın Cloudflare'dedir (Vercel'in ücretsiz planı ticari kullanıma kapalı); hesabı, şifreyi ve yayını sahibi yönetir.
- Kullanılmayan dosya bırakılmaz.
