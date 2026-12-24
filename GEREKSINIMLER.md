# Batman'da Koş — Gereksinim Dokümanı

**Sürüm:** v0.2 · **Tarih:** 12.12.2026

## Alınan kararlar (12.12.2026)

| Konu | Karar |
|---|---|
| Kodu kim yazacak | Claude |
| Sanat yönü | Stilize gerçekçilik onaylandı. Performans sorun olursa detay düşürülür. |
| Hasankeyf | Tarihi hali (baraj öncesi) kullanılacak |
| Petrolspor | Kulüp izni alındı; resmi forma kullanılabilir |
| Karakter yetenekleri | Olacak (bkz. 4) |
| Normal toplanabilir | İçli köfte |
| Uçma güçlendirmesi | Şırdan |
| Diğer güçlendirme | Güveç (etkisi öneri: mıknatıs) |
| Alan adı ve iletişim | En sona bırakıldı |
| Reklam paketleri ve fiyat | Sahibi kendisi belirleyecek ve esnafla kendisi görüşecek |

---

## 1. Vizyon

Batman şehrinde geçen, tarayıcıdan oynanan, 3 şeritli sonsuz koşu oyunu. Oyuncu Batman'ın sokaklarında, petrol sahalarında ve Hasankeyf'te koşar; otobüslerden ve engellerden kaçar, petrol ve yöresel yemek toplar.

Oyunun iki temel amacı var:
1. **Şehri tanıtmak:** Batmanlının "bu bizim şehrimiz" diyeceği, gerçekçi ve özenli bir şehir yansıması.
2. **Gelir:** Yerel esnafa süreli olarak satılan, oyun içinde **gerçekten görünen** reklam alanları.

## 2. Hedef kitle ve platform

- **Birincil kitle:** Batmanlılar ve Batman'la bağı olanlar (gurbetçiler dahil), her yaştan.
- **Platform:** Web, mobil tarayıcı öncelikli. Masaüstünde de çalışır.
- **Kurulum:** Ana ekrana eklenebilir (PWA), uygulama mağazası gerekmez.
- **Kontroller:** Mobilde parmak kaydırma, masaüstünde ok tuşları veya WASD.

## 3. Oynanış

### 3.1 Temel mekanik
- 3 şerit: sağa/sola geçiş, zıplama, kayma (eğilme).
- Yol, parçalar (chunk) halinde sonsuz üretilir ve hız zamanla artar.
- Engele çarpınca oyun biter. Oyuncu "devam et" hakkını içli köfteyle ya da (ileride) ödüllü reklamla alabilir.
- Skor = koşulan mesafe × çarpan + toplanan içli köfte.

> Tür mekaniği serbesttir. Başka oyunların (Subway Surfers vb.) adı, karakterleri, görselleri ve arayüzü **kopyalanmaz**; tüm kimlik özgündür.

### 3.2 Toplanabilirler
| Öğe | İşlev |
|---|---|
| İçli köfte | Yol üzerindeki normal toplanabilir; ana para birimi (karakter ve kostüm açmak için) |
| Petrol varili (nadir) | Büyük puan bonusu |

### 3.3 Güçlendirmeler (yöresel yemekler)

| Yemek | Etki | Süre | Durum |
|---|---|---|---|
| **Şırdan** | Uçma: karakter havalanır, engellerin üstünden geçer, havadaki köfteleri toplar | 8 sn | Kararlaştırıldı |
| **Güveç** | Mıknatıs: yakındaki içli köfteleri kendine çeker | 10 sn | Yemek kararlaştırıldı, etki öneri |
| (İleride) | Puan çarpanı, kalkan, süper zıplama | — | Açık |

### 3.4 Engeller
- **Belediye otobüsü:** Duran ya da karşıdan gelen otobüs; üstüne çıkılıp üzerinde koşulabilir.
- **Dolmuş / minibüs:** Daha kısa, hızlı gelen engel.
- **Petrol tankeri:** Uzun engel.
- **Traktör:** Kırsal bölgelerde.
- **Yol çalışması bariyerleri:** Alçak (zıplanır) veya yüksek (altından kayılır).
- **Petrol boru hattı:** Raman bölgesinde zıplanması ya da altından kayılması gereken borular.

## 4. Karakterler

Her karakterin kendi modeli, animasyon seti (koşu, zıplama, kayma, çarpma, bekleme, kutlama) ve ses efektleri olur.

| Karakter | Tanım | Özel yetenek (öneri) | Nasıl açılır |
|---|---|---|---|
| **Petrolman** | Petrolden oluşmuş, parlak ve akışkan görünümlü bir adam; oyunun maskotu | **Akışkan:** Oyun başına bir kez, çarpınca petrole dönüşüp engelin içinden geçer | Başlangıç karakteri |
| **Petrolsporlu Genç** | Resmi Petrolspor formalı genç taraftar | **Forvet:** %20 daha yüksek zıplar | İçli köfteyle |
| **Şalvarlı Dayı** | Geleneksel şalvarlı, bıyıklı, güleç bir dayı | **Tecrübe:** Güçlendirmeler %30 daha uzun sürer | İçli köfteyle |
| **Nene** | Yazmalı, hızlı ve kararlı bir nene | **Usta eli:** Her içli köfte 2 sayılır | İçli köfteyle |
| (İleride) | Yeni karakterler, bayram ve etkinlik kostümleri | — | Etkinlik / içli köfte |

**Kurallar:**
- Karakterler saygılı ve sevimli olmalı; alay ya da klişe karikatür olmamalı.
- **Petrolspor forması:** Kulüp izni alındı. Arma ve formanın resmi görselleri (vektör logo, renk kodları, forma tasarımı) kulüpten istenecek. İznin yazılı olarak saklanması önerilir.
- Yetenekler birbirini dengelemeli; hiçbir karakter açıkça "en iyi" olmamalı. Değerler oyun testine göre ayarlanacak.

## 5. Bölgeler ve simge yapılar

Her bölge kendi yol parçası setine, arka planına, ışığına ve engel karışımına sahiptir. Oyuncu koştukça bölgeler arasında geçiş olur.

| Bölge | İçerik |
|---|---|
| **Şehir merkezi** | Caddeler, belediye otobüsleri, esnaf dükkanları, reklam panoları |
| **Raman petrol sahası** | Petrol kuyuları (at başı pompalar), boru hatları, tankerler, Raman Dağı silueti |
| **Rafineri yolu** | Rafineri silueti, bacalar, endüstriyel atmosfer (genel görünüm, marka logosu yok) |
| **Hasankeyf** | Kale ve kayalıklar, Zeynel Bey Türbesi, El-Rızk minaresi, eski köprü ayakları, Dicle |
| **Batman Çayı / Malabadi** | Malabadi Köprüsü, nehir kıyısı |

**Gerçekçilik:**
- Simge yapılar referans fotoğraflardan, oranları ve dokuları doğru şekilde modellenir.
- Gerekirse yerinde fotoğrafla 3D tarama (fotogrametri) yapılır, sonra web için sadeleştirilir.
- **Hasankeyf:** Tarihi hali (Ilısu Barajı öncesi) gösterilecek: kale, kayalıklar, Zeynel Bey Türbesi'nin özgün yeri, eski köprü ayakları ve Dicle kıyısındaki çarşı. Referans olarak baraj öncesi fotoğraflar kullanılacak.
- TPAO, TÜPRAŞ gibi kurumların logoları izinsiz kullanılmaz. Genel petrol ve rafineri görüntüleri serbesttir.

## 6. Görsel kalite ve sanat yönü

- **Stil önerisi: stilize gerçekçilik.** Yapılar ve şehir gerçekçi oran ve dokularla, karakterler hafif abartılı ve sevimli olur. Bu, Petrolman gibi fantastik bir karakterin gerçekçi bir şehirde sırıtmamasını sağlar ve mobilde performansı korur.
- Tutarlı renk paleti: gün batımı / altın saat ışığı varsayılan; ileride gece modu.
- Petrolman için özel parlak, akışkan malzeme (shader).
- **Arayüz:** Ana menü, karakter seçimi, mağaza, oyun içi skor ekranı, oyun sonu ekranı. Yerel motiflerden esinlenen özgün bir tasarım dili; okunaklı, büyük dokunma alanları.
- **Ses:** Yöresel ezgilerden esinlenen özgün müzik (telifli müzik kullanılmaz), şehir ambiyansı, karakter sesleri.

## 7. Reklam sistemi

### 7.1 İlke
Reklamveren parasını **görünürlük** için verir. Bu yüzden reklam alanları, oyuncunun bakış açısına göre yerleştirilir.

**Önemli tespit:** Kamera oyuncunun arkasında ve ileriye bakar. Bu yüzden otobüslerin **yan yüzü** çoğunlukla dar açıyla ve kısa süre görünür. Otobüslerde en çok görülen yüzeyler **arka/ön yüz** ve **tavan**dır (oyuncu tavanda koşar).

### 7.2 Reklam alanları (slotlar)

| Alan | Görünürlük | Konum | Önerilen boyut |
|---|---|---|---|
| **Yol üstü köprü pano** | Çok yüksek | Yolun üzerinden geçen dev pano; oyuncu altından geçer | 2048×512 (4:1) |
| **Yol kenarı pano** | Yüksek | Her ~150–250 m'de bir, kameraya 20–30° dönük, büyük | 1536×768 (2:1) |
| **Otobüs arka/ön yüz** | Yüksek | Oyuncunun önünde duran ya da gelen otobüsün kameraya bakan yüzü | 1024×768 (4:3) |
| **Otobüs tavanı** | Orta-yüksek | Oyuncu üzerinde koşarken görünür | 1024×2048 (1:2, dikey) |
| **Otobüs yanı** | Orta | Yan şeritteki otobüslerde | 2048×512 (4:1) |
| **Dükkan tabelaları** | Orta | Şehir merkezindeki dükkanların cepheleri | 1024×256 (4:1) |
| **Yükleme ekranı sponsoru** | Garantili | Oyun açılırken tam ekran logo | 1080×1080 |
| **Oyun sonu sponsoru** | Garantili | Her oyun bitiminde görünen alan; dokununca ara / WhatsApp / yol tarifi | 1080×360 |

### 7.3 Süreli reklam kuralları
- Her reklamın **başlangıç ve bitiş tarihi** olur. Süresi dolunca otomatik kalkar.
- Bir slot birden fazla reklamveren arasında dönüşümlü gösterilebilir. Her reklamın bir "ağırlık" değeri olur; ağırlığı yüksek olan daha sık görünür. Paketlerin adı, içeriği ve fiyatı oyun sahibince belirlenir; sistem yalnızca slot, tarih ve ağırlık bilgisini tutar.
- Boş slotlarda "Reklamınız burada olabilir — İletişim: …" görseli çıkar. Bu ilanın kendisi de satış aracıdır.
- Her reklam yayına girmeden önce yönetici onayından geçer. Yasaklı içerik: alkol, tütün, kumar, siyasi propaganda, yetişkin içerik (çocuk oyuncular olduğu için).

### 7.4 Okunabilirlik
- Esnafa hazır şablon verilir: büyük logo, kısa metin (en fazla 5–6 kelime), yüksek kontrast.
- Yönetim panelinde reklamın oyun içinde nasıl görüneceğinin önizlemesi olur.

### 7.5 Gösterim ölçümü ve rapor
- **Gösterim tanımı:** Reklam yüzeyinin en az %50'si ekranda en az 1 saniye görünür kaldıysa bir gösterim sayılır.
- Sayımlar oyun içinde biriktirilir, toplu halde sunucuya gönderilir.
- Sahte sayıma karşı oturum başına üst sınır ve oran kontrolü uygulanır.
- **Reklamveren raporu:** Günlük/haftalık gösterim sayısı, oyun sonu ekranından gelen dokunma sayısı ve oyun içi ekran görüntüsü. PDF olarak veya paylaşılabilir bir linkle sunulur.

## 8. Yönetim paneli

- Güvenli giriş (yalnızca sen ve yetki verdiğin kişiler).
- **Reklamverenler:** Ad, telefon, işletme bilgisi.
- **Reklamlar:** Görsel yükleme, slot seçimi, başlangıç/bitiş tarihi, paket, onay durumu, önizleme.
- **Takvim:** Hangi slotun hangi tarihte dolu/boş olduğu.
- **Raporlar:** Reklam bazında gösterim ve dokunma; rapor dışa aktarma.
- **Oyun istatistikleri:** Günlük oyuncu, oturum, ortalama süre.
- Yaklaşan bitiş tarihleri için hatırlatma (yenileme satışı için).

## 9. Teknik mimari

| Katman | Seçim |
|---|---|
| Oyun motoru | Three.js + TypeScript + Vite |
| 3D içerik | Blender; glTF/GLB formatı, Draco/meshopt sıkıştırma, KTX2 dokular |
| Karakter rig ve animasyon | Blender (gerekirse Mixamo ile otomatik rig ve temel animasyonlar) |
| Sunucu ve veritabanı | Supabase (PostgreSQL, dosya depolama, yönetici girişi) |
| Yönetim paneli | Ayrı küçük web uygulaması (React) |
| Barındırma | Statik oyun dosyaları CDN üzerinden (Cloudflare Pages, Vercel vb.) |
| Reklam görselleri | Sunucudan çekilir, cihazda önbelleğe alınır; çevrimdışında son bilinen reklam gösterilir |

## 10. Performans bütçesi

| Hedef | Değer |
|---|---|
| Kare hızı | Orta seviye Android telefonda 60 FPS (en kötü 30 FPS) |
| İlk açılış indirmesi | < 20 MB; bölgeler oynarken arka planda yüklenir |
| Açılış süresi | 4G'de < 8 sn |
| Ekrandaki üçgen sayısı | ~200 bin |
| Draw call | < 150 |
| Karakter modeli | ~10–15 bin üçgen |
| Kalite ayarı | Düşük / Orta / Yüksek; cihaza göre otomatik seçim |

## 11. Hukuki gereksinimler

- **KVKK:** Aydınlatma metni, çerez/analitik onayı, gizlilik politikası.
- **Reklam içerik kuralları:** Bkz. 7.3; Reklam Kurulu mevzuatına uyum.
- **Lisanslar:** Kullanılan tüm 3D model, ses ve fontların lisansları kayıt altına alınır.
- **Petrolspor ve diğer kurum logoları:** Yalnızca yazılı izinle.
- **Ticari yapı:** Esnafa fatura kesebilmek için şirket (örneğin şahıs şirketi) ve reklam sözleşmesi şablonu.

## 12. Yol haritası

| Aşama | Kapsam |
|---|---|
| **0. Prototip** | Gri kutularla oynanış: şeritler, zıplama, kayma, otobüs engeli, petrol toplama. Hissin doğru olduğunu doğrulamak için. |
| **1. MVP** | Şehir merkezi bölgesi, Petrolman, 2 güçlendirme, yol üstü + yol kenarı + otobüs reklam slotları (görseller elle yüklenir), ana menü ve oyun sonu ekranı |
| **2. Reklam altyapısı** | Yönetim paneli, süreli reklamlar, gösterim ölçümü, reklamveren raporu. Bu aşamadan sonra satış başlayabilir. |
| **3. İçerik** | Formalı Genç, Şalvarlı Dayı, Nene; Raman ve Hasankeyf bölgeleri; mağaza |
| **4. Büyüme** | Skor tablosu, günlük görevler, sponsorlu turnuvalar, bayram etkinlikleri, ödüllü reklam |

## 13. Açık sorular

1. 3D modeller: Prototipte modeller kodla üretilen basit şekillerdir. Son kalite için karakter ve simge yapı modellerinin nasıl üretileceği (freelance 3D sanatçı, hazır paket, fotogrametri) belirlenecek.
2. Güveç etkisi (öneri: mıknatıs) ve karakter yeteneklerinin onayı.
3. Oyunun alan adı (domain) ve iletişim bilgileri (boş pano ilanları için) — en sona bırakıldı.
