# Yellowstone sayfası: sadeleştirme ve araç/karavan odağı (pilot)

Kapsam: yalnızca Yellowstone yer sayfası (en/de/fr). Diğer yerler değişmez; her şey onaylandığında aynı kurallar pilot listesine yer eklenerek açılır. Yayınlama, senin onayından sonra.

## 1. İlk ekran: yalnızca araç ve karavan
- Üstteki "Top tour" kartı Yellowstone'da kaldırılır. Turlar sayfanın aşağısındaki tur bölümünde kalır (ilk tur da orada görünür, kayıp olmaz).
- "Pick up at BZN airport" kartı tam genişliğe çıkar ve iki seçenekli karar kartına dönüşür:

```text
+------------------------------+------------------------------+
| Car or SUV                   | RV / campervan               |
| Lodge veya otelde kalanlar   | Park kamp alanlarında        |
| için                         | uyanmak isteyenler için      |
| Est. from US$… / day         | Est. from US$… / day         |
| [Compare cars at BZN]        | [See RVs near BZN]           |
+------------------------------+------------------------------+
  BZN · Bozeman Yellowstone Intl · 1 h 56 min · 80 miles (kayıtlı rota)
  Which vehicle? (kayıtlı not)
```

- Metinler yalnızca kayıtlı verilerden gelir: havalimanı adı, kayıtlı sürüş süresi/mesafesi, kayıtlı araç notu, mevcut "typical rate" fiyatları. "Kuzey Kapısı 1 sa 20 dk" gibi kayıtlı olmayan rakamlar yazılmaz.
- Bağlantılar aynı kalır (Airport Rentals, Motorhome Republic; aynı takip).

## 2. Ekipman
- "Curated Trip Essentials" bölümü Yellowstone sayfasından kaldırılır; üstteki "Book in this order" şeridinden ve alt gezinme çubuğundan "trip essentials" adımı da çıkar.
- Tüm sitedeki ekipman sayfaları (menü, ana sayfa bölümü, /gear adresleri) bu pilotta değişmez. Pilot onaylanınca ayrı adım: menüden ve ana sayfadan kaldırma, site haritasından çıkarma, adreslere "kalıcı olarak kaldırıldı" yanıtı.

## 3. Konaklama bölümü
- "Outside the park" altındaki Harvest Hosts, Campspot ve RoverPass kartları Yellowstone'da gösterilmez.
- Harita altındaki "Stays near the end of your drive" listesi kalır (bu üç ortağa bağlantı orada duruyor).
- Vrbo ve Expedia kartları kalır. Kapı kasabası adı yalnızca kayıtlı planda geçiyorsa kullanılır; yoksa mevcut metin kalır.

## 4. "Inside the park" kutusu
- Kalır, ama küçülür: tek satır açıklama + lodge adları virgüllü tek paragraf + iki resmî bağlantı (NPS konaklama sayfası, Recreation.gov). Kamp alanı listesi bu kutudan çıkar (aşağıdaki bölümde zaten var).

## 5. "Campgrounds inside the park"
- Varsayılan 3 kamp alanı görünür; kalanlar "Show all N campgrounds" ile açılır (sayfada yine yer alır, arama motorları okur).
- İlk üçün seçimi: kayıtlı NPS verisindeki en çok kamp yeri olan üç alan (elle seçilmiş isim listesi yok).

## 6. "More photos"
- Izgara yerine yan yana kayan şerit (sitedeki mevcut kaydırma bileşeni); fotoğrafçı ve NPS kaynak satırları her fotoğrafta kalır.

## 7. "A few things worth knowing"
- Kalır. İki soru eklenir, yanıtlar yalnızca kayıtlı gerçeklerden:
  - "Which airport is closest to Yellowstone?" (kayıtlı havalimanı + sürüş süresi)
  - "Can I camp in an RV inside Yellowstone?" (NPS kamp alanı verisi: sayı, gecelik ücret aralığı, rezervasyon bağlantısı)
- Görünen sorular ile arama motoruna giden soru listesi aynı kalır.

## 8. Başlık ve açıklama (arama sonucu metni)
- Başlık: `Yellowstone Trip Planner: BZN Airport, Car & RV, Map` (≤ 60 karakter; sığmazsa marka adı düşer).
- Açıklama: `Fly into Bozeman (BZN) for Yellowstone: 3-day core route map, car and RV rental from the airport, park campgrounds, in-park lodges and entrance fees.` (≤ 160 karakter)
- Almanca/Fransızca için aynı içerikte karşılıklar.

## 9. Kontrol
- Tarayıcıda masaüstü + telefon, en/de/fr: tur kartı yok, araç kartı tam genişlik, ekipman yok, üç konaklama kartı yok, kamp 3 + açılır liste, fotoğraf şeridi, yeni sorular, yeni başlık.
- Tüm test paketi; ortak bağlantıları koruyan testler pilot için açıklamayla güncellenir.
- Sonuç tablosu gösterilir, onayınla yayınlanır.

## Teknik ayrıntılar
- Kapı: `src/lib/data/placePilot.ts` (`isTrustPilot`) — tüm yeni davranış buradan okunur.
- `TopShowcase.tsx`: pilot için `TourShowcase` atlanır, yeni `VehicleDecision` düzeni (aynı `corridorPartnerLinks`, `estimateFor`, `formatPrice`); `ViatorPlaceBlock` pilot için `skip=1` yerine tüm listeyi yükler.
- `DestinationPageView.tsx`: pilot için `TripEssentials` ve `#stays` içindeki harvest_hosts/campspot/roverpass kartları render edilmez; `BookingPath.tsx` gear adımı pilot için gizlenir.
- `InsideThePark.tsx` kompakt; `OfficialInformation.tsx` kamp listesi `<details>` ile, fotoğraflar `SwipeRow` ile.
- `destinationAnswers.ts` + `visibleAnswers.ts`: iki yeni soru (FAQPage ile eşit).
- `routeSeo.ts`: pilot yerler için havalimanı kodlu başlık varyantı; `place-meta-descriptions.json`'a Yellowstone girdisi.
- `phrases.de.ts` / `phrases.fr.ts`: yeni sabit metinler.
- Testler: `placeTrustPilot.test.ts` genişletilir; `src/test/ux/placePage.test.ts` bağlantı karşılaştırması ve `seoInvariants` pilot değişikliğine göre açıklamayla güncellenir.
- Kayıt: `src/components/destination/AGENTS.md` pilot kuralı; proje belleğinde "beş ekipman önerisi" ve "ilk ekranda en iyi tur" kararları Yellowstone pilotu için güncellenir.
