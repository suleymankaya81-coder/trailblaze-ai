# Günlük 30 e-postalık tanıtım sistemi (info@wildparkroutes.com)

## Kontrol ettiğim durum

- Bağlı Gmail hesabı hâlâ **info@minialife.com**. Bu hesapta info@wildparkroutes.com gönderen adresi olarak tanımlı değil.
- Yani şu an taslak oluşturursam eski adresin kutusuna düşer ve eski adresten gider. Geçen seferki 46 taslak da bu adresle hazırlanmıştı.
- Taslaklar klasörü şu an boş.
- Bağlantının taslak oluşturma ve okuma izinleri var; yalnızca hesap yanlış.

## Hedef

Her gün Gmail'de (info@wildparkroutes.com) 30 hazır taslak: alıcı, konu ve kişiye özel metin dolu. Siz okuyup "Gönder"e basarsınız. Hiçbir e-postayı ben göndermem.

## Adımlar

1. **Doğru Gmail hesabını bağlama.** Onaydan sonra bir bağlantı kartı açacağım; orada info@wildparkroutes.com ile giriş yaparsınız. Eski minialife bağlantısına dokunmuyorum, yalnızca bir daha kullanmıyorum.
2. **Hesap kontrolü.** Her partiden önce bağlı hesabın adresini okurum. info@wildparkroutes.com değilse tek taslak oluşturmam.
3. **Aday havuzu.** İlk odak: ABD park ve road trip blogları. Her aday için siteyi kendim açıp şunları kaydederim: site, yazar adı, bağlantımızın uyacağı yazı, iletişim adresi ve o adresi gördüğüm sayfa, son yazı tarihi.
4. **Eleme kuralları.**
   - E-posta adresi sitenin kendi sayfasında görülmüş olmalı; tahmin edilen adres (info@, hello@ gibi) kullanılmaz.
   - Yalnızca iletişim formu olan siteler taslak olmaz; "formdan yazılacaklar" listesine girer.
   - Bağlantı satan ya da bağlantı takası isteyen siteler çıkarılır.
   - Aynı siteye ikinci kez yazılmaz; eski 46 e-postanın alıcıları da listeye alınır.
5. **E-posta metni.** İngilizce, kısa, yazarın kendi yazısına atıf yapan bir giriş; ardından tek bir kaynak önerisi. Ücretli tanıtım ya da karşılıklı bağlantı teklifi yok; sitenin iş ortaklığı bağlantılarıyla gelir elde ettiği açıkça yazılır. İmza: "WildParkRoutes Editorial Team", info@wildparkroutes.com, https://wildparkroutes.com.
6. **Adres doğruluğu.** Metne giren her bağlantı taslak oluşturulmadan hemen önce canlı sitede denenir: doğrudan açılmalı, yönlendirme ya da hata vermemeli. Metinde geçen sayılar (63 park, 60 park gibi) o an sayfadan okunur. Karşı tarafın yazı adresi de açılıyor olmalı. Biri bile tutmazsa o e-posta partiden çıkar.
7. **Taslak oluşturma.** Geçen 30 e-posta Gmail Taslaklar klasörüne yazılır; sonra klasörü sayıp 30 olduğunu ve gönderen adresini doğrularım.
8. **Takip dosyası.** Files'ta tek bir takip tablosu: kime, hangi gün taslak hazırlandı, gönderildi mi, yanıt geldi mi, geri döndü mü. Her yeni partiden önce Gönderilenler ve Gelen Kutusu okunup tablo güncellenir.
9. **Günlük akış.** Siz "bugünün partisi" yazarsınız; ben 2–8 arasını çalıştırıp 30 taslağı hazırlarım ve kısa bir liste veririm.

## Bilmeniz gerekenler

- Sistem kendi kendine her sabah çalışmaz; her parti sizin mesajınızla başlar. Aday bulmak ve doğrulamak elle araştırma gerektirdiği için güvenilir biçimde otomatiğe bağlanamıyor.
- Günde 30 doğrulanmış aday bulmak kredi harcar. Daha ucuz yol: bir seferde 4–5 günlük havuzu (120–150 aday) çıkarmak, günlük partide yalnızca son kontrolleri ve taslakları yapmak. Önerim bu.
- Seçtiğiniz kitlede uygun aday sayısı sınırlı. Havuz daralınca RV/kamp blogları ve bölgesel turizm kaynaklarına geçmeyi ayrıca sorarım.
- Yeni bir adresten günde 30 soğuk e-posta gönderimi için ilk hafta 15–20 ile başlamak daha güvenli olur; yine de her gün 30 taslak hazır olur, kaçını göndereceğiniz size kalır.
- Önceki mesajda adı geçen 5 örnek hedef yeniden doğrulanmadan partiye girmez.

## Teknik ayrıntılar

- Yeni bağlantı: Gmail, proje ile ilişkilendirilmeden (yalnızca sohbet için). İzinler: okuma, taslak oluşturma, etiket.
- Hesap kontrolü: `users/me/profile` yanıtındaki adres `info@wildparkroutes.com` olmalı.
- Her mesaj: `From: WildParkRoutes <info@wildparkroutes.com>`, düz metin + HTML birlikte, başlıkta ASCII dışı karakter varsa kodlanır.
- Depoda `scripts/outreach/`: adres denetleyici (durum 200, yönlendirme yok, canonical kendisi), alan adı posta kaydı kontrolü, tekrar kontrolü, mesaj oluşturucu. Bu dosyalar siteyi değiştirmez.
- Takip tablosu: `/mnt/documents/outreach/prospects.csv` ve günlük parti özeti.
- Her partinin taslakları Gmail'de tarihli bir etiket alır (ör. `Outreach/2026-12-18`).
