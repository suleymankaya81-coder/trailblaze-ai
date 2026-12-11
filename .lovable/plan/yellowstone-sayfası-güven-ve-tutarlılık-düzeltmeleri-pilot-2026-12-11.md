# Yellowstone sayfası: güven ve tutarlılık düzeltmeleri (pilot)

Kapsam: yalnızca `/destinations/us/wyoming/yellowstone` (en/de/fr). Diğer yer sayfaları bu turda değişmez; Yellowstone onaylanınca aynı kurallar diğer parklara açılır.

## Doğrulanan mevcut durum

| Sorun | Bulunan neden |
|---|---|
| Üstte "US$165 / day", altta "Budget estimate isn't available" | Alt kutu sabit metin; hiçbir veri okumuyor. "4 days · 2 travelers" de sabit yazılmış. |
| Üç farklı süre (5–7 / 3 / 4 gün) | Üst bilgi kayıtlı "5–7 days", gezi planı kayıtlı 3 günlük plan, bütçe kutusu sabit "4 days". |
| Scenic 10/10, Camping 9/10 | Kayıtlı sayılar; kaynağı veya yöntemi yok. |
| Harvest Hosts "Est. from US$150/day" | Fiyat tahmini "RV" kelimesini görüp karavan kiralama fiyatını üyelik kartına basıyor. |
| MINIALIFE20 | Harvest Hosts'un verdiği gerçek ortaklık kodu; eski marka adını taşıyor. |
| Giriş ücreti ve park içi kamp alanları görünmüyor | Veri var (elle doğrulanmış: 3 ücret + yıllık kart, 10 park içi kamp alanı; NPS: 11 ücret, 12 kamp alanı). Yer sayfası "elle doğrulanmış veri öncelikli" kuralıyla NPS bloklarını gizliyor ama elle doğrulanmış veriyi yalnızca rehber sayfalarında gösteriyor. Sonuç: yer sayfasında ikisi de yok, yalnızca ziyaretçi merkezleri var. |
| Park içi konaklama yok | Kayıtlı park içi teklifler (Old Faithful Lodge Cabins, Madison Campground, Fishing Bridge RV Park) onaylanmamış ortaklara bağlı olduğu için gizli; resmî lodge bilgisi hiç kayıtlı değil. |
| Güncelleme tarihi / kaynak satırı yok | Sayfada "son güncelleme" satırı bulunmuyor. |

## Yapılacaklar (sırayla)

1. **Giriş ücretleri ve park içi kamp alanları**: "Official information" bölümünde ilk iki blok olarak gösterilir (elle doğrulanmış veriden; kaynak bağlantısı ve alınma tarihiyle). Ziyaretçi merkezleri üçüncü sıraya iner ve kısaltılır (ad + bağlantı), uzun NPS metni kaldırılır.
2. **Park içi konaklama**: "Where you'll want to sleep" bölümünün başına komisyonsuz "Inside the park" kutusu: resmî lodge sayfası ve park içi kamp alanları için Recreation.gov bağlantıları. Lodge listesi NPS'in resmî konaklama sayfasından bir kez alınır, kaynak ve tarihle kaydedilir; fiyat yazılmaz. Mevcut ortak kartları altında "Outside the park" olarak kalır.
3. **Süre**: tek kaynak kayıtlı "5–7 days" olur. Gezi planı başlığı "3-day core route" + "5–7 günlük kalışın çekirdeği" notu. Bütçe kutusundaki sabit "4 days" kalkar.
4. **Bütçe**: boş kutu, sayfada zaten bulunan doğrulanabilir kalemlerle dolar: giriş ücreti (araç başı, 7 gün), park içi kamp gecelik ücreti (NPS), kayıtlı araç/karavan "Est. from" fiyatları. Toplam uydurulmaz. Üstteki kaynaksız "US$165 / day" etiketi kaldırılır.
5. **Puanlar**: Scenic/Camping puanları üst bilgiden kaldırılır (kaynak yok). Veriler silinmez.
6. **Harvest Hosts**: fiyat etiketi yerine "Annual membership · see current price"; "RV Park" etiketi "Membership" olur. Bağlantı ve takip aynı kalır.
7. **İndirim kodu**: kod çalışan gerçek kod olduğu için değiştirilmez; yanına "Partner code" etiketi eklenir. Yeni bir kod Harvest Hosts'tan istenirse tek satırda değişir.
8. **Uyarılar tekrarı**: "Park alerts" kutusu "Know before you go" kartlarının üstünde tek başlık altında kalır; aynı konuyu tekrarlayan sabit kart cümlesi Yellowstone'da gizlenir.
9. **Güncelleme satırı**: sayfa sonunda "Facts checked: <tarih> · Sources: NPS, Recreation.gov" satırı; tarih kayıtlı verinin en eski alınma tarihidir, bağlantı `/data-sources` sayfasına gider.
10. **Kontrol**: Yellowstone sayfası tarayıcıda masaüstü + telefon genişliğinde, en/de/fr; ortak bağlantı sayısının azalmadığı mevcut testle doğrulanır; tüm test paketi çalıştırılır. Yayın sizin onayınızdan sonra.

## Bu turda yapılmayacaklar

- Diğer destinasyonlara yayma, yeni sayfa/URL, sitemap/robots değişikliği.
- Ortak kartlarının sayısını azaltma (ayrı karar; önce tıklama ölçümü gerekir).
- Yazar/yöntem sayfası ve backlink çalışması.

## Teknik ayrıntılar

- Pilot kapısı: `src/lib/data/placePilot.ts` içinde `PLACE_TRUST_PILOT = ["yellowstone"]`; tüm yeni davranışlar bu listeye bağlı, liste büyütülerek yayılır.
- `DestinationPageView.tsx`: `Hero` istatistikleri (bütçe/puan), `TripBudget` (props alır), `StayCard` Harvest Hosts fiyat/etiket, gezi planı başlığı.
- `OfficialInformation.tsx` + `officialPlace.server.ts`: yer sayfasına `ParkFactsView` ücret/kamp alanı blokları eklenir; "park-facts wins, never shown twice" kuralı korunur.
- `src/data/park-facts/yellowstone.json`: `lodging` alanı (ad, resmî URL, source_url, retrieved_on); şema ve `parkFacts.server.ts` güncellenir.
- `servicePhotos.ts` fiyat çapası: `harvest_hosts` hariç tutulur.
- Yeni metinler `<T>` ile sarılır; `phrases.de/fr` eklenir (`phrasesIntegrity` testi).
- Testler: bütçe kutusu boş metni göstermez; tek süre değeri; Harvest Hosts'ta günlük fiyat yok; ücret + kamp blokları mevcut; `placePage.test.ts` bağlantı karşılaştırması değişmeden geçer; `seoInvariants`, `linkGraph` dokunulmaz.
- JSON-LD: TouristTrip adı yeni başlıkla aynı olur (görünen plan ile eşleşme kuralı).
- AGENTS.md: pilot kapısı için tek satır kural.
