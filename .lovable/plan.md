# Kalan 23 parkın yeni sayfa tasarımına geçirilmesi

## Mevcut durum (bu turda kontrol edildi)

- Yeni tasarım 38 parkta açık; NPS listesindeki 61 yerden 23'ü kaldı.
- 23 parkın hiçbirinde resmi ücret ve kamp alanı dosyası yok. Asıl iş budur.
- 23 parkın tamamında giriş/rezervasyon kuralı satırı var.
- Havalimanı ve sürüş süresi satırı 14 parkta var, 9 parkta yok:
  - Yola bağlı olmayan 6 park (tekne/uçak): Channel Islands, Dry Tortugas, Gates of the Arctic, Isle Royale, Katmai, Lake Clark.
  - İnceleme bekleyen 3 park: Great Basin, Petrified Forest, Wrangell-St. Elias.
  - Hiç satırı olmayan 1 yer: Padre Island.
- Geçiş kuralı bugün dört şey ister: havalimanı satırı, giriş kuralı, kaynaklı ücret, en az bir kaynaklı kamp alanı. Bu kural, karayolu olmayan veya park içinde kamp alanı bulunmayan parkları olduğu gibi geçiremez.

## İlke

Hiçbir bilgi uydurulmaz. Bir parkta kamp alanı ya da karayolu yoksa, bu durum NPS sayfasındaki cümleyle kaynak gösterilerek kaydedilir; kaynak bulunamazsa park beklemede kalır ve raporda nedeniyle listelenir.

## Adımlar

Her dalga ayrı kaydedilir; iş yarıda kalırsa tamamlanan dalgalar geçerli kalır ve sonraki dalgadan devam edilir.

### 1. Resmi veri toplama (23 park)

- Her park için nps.gov ücret ve kamp sayfaları indirilir, kalıcı önbelleğe yazılır.
- Park başına bir dosya: giriş ücretleri (sezonlu fiyatlar dahil), yıllık kart, "giriş ücreti yok" ifadesi, kamp alanı adları ve resmi adresleri.
- Her değer kaynak adresi ve alınma tarihiyle saklanır; sayfada birebir bulunamayan değer yazılmaz.
- Eksik kalan alanlar eksikler listesine işlenir.

### 2. Geçiş kuralının iki dürüst istisnası

- Kamp alanı: park kendi sayfasında araçla ulaşılan kamp alanı olmadığını söylüyorsa, bu cümle kaynaklı "kamp alanı yok" bilgisi olarak sayılır (ücretsiz parklardaki "giriş ücreti yok" kuralının aynısı). Sayfada kamp kutusu yerine bu cümle ve kaynağı görünür.
- Havalimanı: yola bağlı olmayan 6 parkta sürüş süresi istenmez; sayfa zaten kayıtlı "Nasıl gidilir" kartını kullanır, araç ve karavan kiralama blokları gösterilmez.

### 3. Dalga A — havalimanı satırı olan 14 park

Biscayne, Carlsbad Caverns, Cuyahoga Valley, Gateway Arch, Glacier Bay, Hawaii Volcanoes, Kenai Fjords, New River Gorge, North Cascades, Redwood, Saguaro, Voyageurs, White Sands (+ kuralı geçen diğerleri).

- Kuralı geçen her park yeni tasarıma alınır.
- Arama başlığı ve açıklaması her parkın kendi verisinden üretilir (araç/karavan kelimesi yalnızca sayfada o seçenek varsa).
- Almanca ve Fransızca sayfalar aynı tasarımı kullanır; eksik sabit ifadeler çeviri tablolarına eklenir.

### 4. Dalga B — havalimanı verisi eksik 4 yer

Great Basin, Petrified Forest, Wrangell-St. Elias, Padre Island.

- Her biri için tarifeli sefer alan en yakın havalimanı kayıtlı havalimanı listesinden seçilir, sürüş süresi "tahmin" olarak etiketlenir ve aralık olarak gösterilir (mevcut kural).
- Bu dört satır raporda ayrıca listelenir; onayınız olmadan havalimanı tablosu sayfasına eklenmez, yalnızca park sayfasında kullanılır. Padre Island ulusal deniz kıyısı olarak işaretli kalır.

### 5. Dalga C — tekne/uçakla ulaşılan 6 park

Channel Islands, Dry Tortugas, Gates of the Arctic, Isle Royale, Katmai, Lake Clark.

- "Nasıl gidilir" kartı, kaynaklı ücret, kaynaklı kamp bilgisi; araç, karavan ve "doğrudan sür" kartı yok.
- Arama metninde araç kiralama geçmez.

### 6. Kontrol ve rapor

- Testler: 23 parkın her biri için geçiş kuralı sonucu, başlık ≤ 60 ve açıklama 70–160 karakter, bağlantı hedeflerinin azalmadığı, sayfada "undefined/NaN/No verified" kalmadığı.
- Önizlemede dalga başına en az 3 park masaüstü ve telefon boyutunda açılır (her dalgadan bir Almanca sayfa dahil).
- Rapor: park başına geçti/bekliyor, bekleyenlerin nedeni, tahmin olarak eklenen havalimanı satırları, bulunamayan alanlar.

## Sizin kararınıza bağlı iki nokta (plan bu varsayımlarla yazıldı)

1. "Kamp alanı yok" ve "karayolu yok" durumları kaynaklı cümleyle geçerli sayılır. Onaylamazsanız bu parklar eski tasarımda kalır.
2. Dalga B'deki dört havalimanı süresi tahmin olarak eklenir. Onaylamazsanız bu dört yer beklemede kalır.

## Kapsam dışı

- Yeni adres veya yeni dizine girecek sayfa açılmaz.
- Hazırlık tablosundaki 134 inceleme bekleyen kural satırı yayınlanmaz.
- Recreation.gov sayfaları okunmaz; kamp alanı ayrıntıları (yer sayısı, sezon) yalnızca NPS sayfasında yazıyorsa alınır.
- Resmi fotoğraf varlığı park başına raporlanır, engel sayılmaz (mevcut kural).

## Teknik ayrıntılar

- Veri: `scripts/park-facts/` (fetch/extract, `sources.json`, `gaps.md`, yeni `WAVE4.md`), çıktı `src/data/park-facts/<slug>.json`; şemaya `campgrounds_none` (verbatim, source_url, retrieved_on) alanı.
- Kural: `pilotGate.ts` — `hasCampground` kaynaklı `campgrounds_none` ile, `hasAirportRow` `isNonRoadDestination`/`accessKind` ile sağlanabilir; `pilotFacts.ts` içerik bayrakları ve `InsideThePark` kamp kutusu buna göre.
- Havalimanı: `scripts/airport-park/build_airport_park.py` içinde dört slug için `editorial_estimate` satırı; `needs_review` listesinden çıkarma yalnızca onay sonrası tablo sayfası için.
- Açma: `placePilot.ts` `PLACE_TRUST_PILOT` listesine dalga yorumlarıyla ekleme; `pilotSearchText` değişmeden kullanılır.
- Testler: `scripts/audits/pilot-wave-4/{audit,gate}.test.ts`, mevcut `seoInvariants`, `ux/placePage`, `phrasesIntegrity`, `linkGraph`.
- Notlar: `src/lib/data` altındaki AGENTS.md'ye kural istisnaları; kök dosya boyut sınırında.
