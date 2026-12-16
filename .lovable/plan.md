# Sade, araç odaklı sayfa düzeni: ABD dışındaki tüm ülkeler

## Hedef
ABD'de kullanılan sade düzen, tek hamlede kalan 39 ülkedeki yaklaşık 2.730 destinasyon sayfasına (İngilizce, Almanca, Fransızca) uygulanır. Yeni adres açılmaz, veritabanı değişmez, yeni içerik üretilmez, API gerekmez.

## Ziyaretçinin göreceği değişiklikler
1. İlk ekran: tur kartı yerine iki seçenekli araç kartı (Otomobil/SUV – Karavan). Turlar kendi bölümünde eksiksiz kalır.
2. Ekipman bölümü ve rezervasyon sırasındaki "Ekipman" adımı kalkar (üst çubuk ve telefon alt çubuğu dahil).
3. Kaynağı olmayan günlük bütçe, manzara puanı ve kamp puanı üst bilgi şeridinden kalkar.
4. Diğer her şey aynı kalır: uçuş, harita, günlük plan, konaklama, turlar, yola çıkmadan önce hizmetleri, iklim tablosu, yakın yerler.

## Değişmeyenler (bilinçli olarak)
- Adaya/tekneyle veya uçakla ulaşılan yerler (ör. Capri, Auyuittuq): "Nasıl gidilir" kartı ve yanındaki tur kartı aynen kalır; araç kartı gösterilmez.
- Resmi park bilgileri, kaynaklı ücret/kamp blokları, üretilen SSS ve arama başlıkları yalnızca 60 ABD parkında kalır. Başka ülkelere resmi veri eklenmez.
- Arama başlıkları, açıklamalar, site haritası ve adresler değişmez.
- Maliyet kutusu yalnızca ABD'de kalır (diğer ülkeler için kayıtlı bütçe verisi yok, uydurulmaz).
- Rehber sayfalarındaki (rota, kamp, uçuş+araç) ekipman önerileri bu işin dışında.
- Yeni Zelanda resmi park verisi (DOC) bu adımın parçası değil; ayrı bir iş.

## Ülke bazında araç bağlantıları (mevcut kayıtlarla aynı)
- 18 ülke (Kanada, Birleşik Krallık, Almanya, Avusturya, İsviçre, İtalya, İspanya, Fransa, Portekiz, Yunanistan, Norveç, İzlanda, İsveç, Finlandiya, Danimarka, Hollanda, Yeni Zelanda, Avustralya — yaklaşık 2.040 yer): karavan seçeneği o ülkenin Motorhome Republic sayfasına, otomobil Airport Rentals'a gider.
- 21 ülke (İrlanda, Polonya, Slovakya, Estonya, Belçika, Bosna, Romanya, Hırvatistan vb. — yaklaşık 690 yer): bugün olduğu gibi otomobil Airport Rentals'a, karavan Motorhome Republic'in genel sayfasına gider. Bağlantılar değişmez, yalnızca kartın biçimi değişir.

## Uygulama adımları
1. Düzen kuralını tek noktadan tüm ülkelere aç; gerekirse tek tek yer hariç tutabilmek için boş bir hariç listesi bırak.
2. Artık hiçbir yerde kullanılmayan eski üç satırlı araç kartını ve destinasyon sayfasındaki ekipman bloğu dalını kaldır.
3. Araç kartındaki metinlerin Almanca ve Fransızca karşılıklarını kontrol et, eksik olanı ekle.
4. Görünen plan ile yapılandırılmış veri arasında fark oluşmadığını kontrol et (kaldırılan puan/bütçe orada da geçmemeli).
5. Testleri güncelle: ortak bağlantı koruma testinde yalnızca sahibin onayladığı iki kaldırma (ekipman ürün bağlantıları, ilk ekran tur kartı) kayda geçer; diğer tüm ortak bağlantıları korunmaya devam eder. Kanada, İtalya, Avustralya örnekleri için yeni düzen beklentileri eklenir.
6. Proje kurallarını ve hafıza notlarını güncelle (düzen artık tüm ülkelerde; destinasyon sayfasında ekipman yok).
7. Doğrulama: tüm test paketi + tarayıcıda Banff (Kanada), bir Yeni Zelanda, bir Avustralya, bir Birleşik Krallık, bir Almanya, bir İtalya, bir İrlanda sayfası; Capri (feribot); bir Almanca ve bir Fransızca sayfa; bir telefon görünümü.

## Teknik ayrıntılar
- `isLeanLayout()` (`src/lib/data/placePilot.ts`) her yer için true döner; çağıran yerler: `DestinationPageView.tsx` (üst şerit, konaklama filtresi, tur çerçevesi `skipTop`, harita altı, ekipman bloğu, `BookingPathNav`/`BookingStepsStrip` `gear`), `TopShowcase.tsx`.
- `TopShowcase.tsx`: `VehicleShowcase` kaldırılır; yol erişimli yerler `VehicleDecision`, diğerleri `HowToGetThere` + `TourShowcase`.
- Testler: `src/test/ux/placePage.test.ts` (`#trip-gear`, "Gear" öğesi, `?limit=1`/`?skip=1`, "Pick up at YSJ airport" beklentileri; `rockbros-pick` için onaylı istisna), `placeTrustPilot.test.ts` (banff/capri false beklentisi), `phrasesIntegrity.test.ts`.
- Belgeler: `src/components/destination/AGENTS.md`, hafıza `design/destination-layout.md` ve `features/destination-plan-sections.md`.

## Açık konu (bu planın dışında, karar sizde)
ABD ve Kanada dışındaki sayfalarda araç fiyatları şu an ABD ortalamalarından geliyor (Birleşik Krallık'ta "Fiyatı kontrol et" yazıyor). Yeni kart bu fiyatları daha görünür yapar. İsterseniz ayrı bir adımda bu ülkelerde de "Fiyatı kontrol et" gösterilebilir ya da ülke bazlı kaynaklı ortalamalar toplanabilir.
