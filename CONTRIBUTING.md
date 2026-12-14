# Katkıda bulunma

Bu 2.0 sürümü HTML/CSS/JavaScript kullanır. Kullanıcıların uygulamayı çalıştırmak
için Node kurması gerekmez. Geliştirme ve testler için Node.js 24 kullanın.

1. Depoyu klonlayın veya fork oluşturun.
2. Değişiklik için ayrı branch açın.
3. `npm ci`, ardından `npm test` ve `npm run check` çalıştırın.
4. `npm start` ile yerel önizlemeyi açın.
5. Sorunu, yeni davranışı ve test sonucunu açıklayan pull request gönderin.

Arayüz `index.html`, `assets/style.css` ve `src/app.mjs` içindedir.
Kimlik/sayfa kuralları `src/core.mjs`; PDF ve ZIP işlemleri `src/pdf-service.mjs` içindedir.

Yeni şablon eklerseniz kurgusal belgelerle test ekleyin. Kimliği okunamayan
sayfaları atlayarak devam etmeyin. Öğrenciye başka öğrencinin sayfasının
eklenmesini önleyen sıra, okul numarası ve sayfa sayacı kontrollerini koruyun.

Gerçek öğrenci dosyası, ad listesi, fotoğraf veya erişim anahtarı göndermeyin.
`tests-js/fixtures/encrypted.pdf` yalnızca kurgusal, sabit şifreli bir test belgesidir.

Kütüphane değişirse package.json ve package-lock.json dosyalarını güncelleyin,
`npm run vendor` çalıştırın ve vendor dosyalarını da commit edin.
Uygulama CDN kullanmaz; PDF dosyaları tarayıcıdan dışarı gönderilmemelidir.

Bir fork'u başka adreste yayımlarsanız index.html içindeki kaynak GitHub
bağlantısını kendi deponuza göre düzenleyin. Lisans AGPL v3 olarak korunur.
