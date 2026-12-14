# Ara Karne Ayırıcı · GitHub Pages · 2.0

Toplu ara karne PDF'sini **tamamen tarayıcıda** öğrenci PDF'lerine ayırır.
GitHub Pages üzerinde doğrudan çalışır. Kullanıcıların Python, Node.js veya
Streamlit kurması ve ayrı bir sunucu hesabı açması gerekmez.

**PDF seç → öğrencileri listele → ZIP hazırla → indir.**

Her öğrencinin tüm sayfaları aynı PDF'de kalır. ZIP içinde sınıf klasörleri ve
`Ad Soyad.pdf` dosyaları oluşturulur. Türkçe karakterler ve birden fazla isim
korunur. Aynı adlı öğrenciler için `(2)`, `(3)` eklenir.

## Mevcut GitHub deponuzu güncelleyin

1. ZIP'i tamamen çıkartın.
2. GitHub Desktop'ta **ara-karne-ayirici-web** deposunu seçin.
3. **Repository → Show in Explorer** ile deponun bilgisayarınızdaki klasörünü açın.
4. Bu paketin **içindeki** dosya ve klasörleri o klasöre kopyalayın.
   Klasörü ayrıca bir alt klasör olarak eklemeyin: `index.html` deponun kökünde olmalıdır.
5. Aynı adlı dosyalarda değiştirmeyi onaylayın.
6. GitHub Desktop'ta açıklamaya `GitHub Pages tarayici surumu` yazın;
   **Commit to main**, ardından **Push origin** seçin.
7. GitHub Pages yayını tamamlanınca mevcut adresinizi açın:
   **https://focalan.github.io/ara-karne-ayirici-web/**

`index.html`, `src`, `assets`, `vendor` ve `.nojekyll` mutlaka yüklenmelidir.
Önceki Python/Streamlit dosyalarını silmeniz gerekmez. GitHub Pages yeni
`index.html` dosyasını ana sayfa olarak açar. Eski Streamlit uygulaması ayrı
adresinde çalışmaya devam edebilir.

Ayrıntılı adımlar [GITHUB_KURULUM.md](GITHUB_KURULUM.md) dosyasındadır.

## Veriler nerede işlenir?

- Dosya tarayıcının dosya seçicisiyle okunur; PDF içeriği sunucuya gönderilmez.
- Metin okuma, PDF sayfalarını kopyalama ve ZIP oluşturma tarayıcı belleğinde yapılır.
- PDF içeriği bir veri tabanına, GitHub deposuna veya ortak önbelleğe yazılmaz.
- Kütüphaneler `vendor/` altında yereldir. Harici CDN, font, analiz veya reklam servisi kullanılmaz.
- **Yeni işlem** eski indirme bağlantısını ve uygulamanın dosya/sonuç referanslarını temizler.

GitHub Pages sayfayı ve kütüphaneleri tarayıcıya ulaştırır. İndirilen ZIP ise
kullanıcının tarayıcısının normal indirme konumuna kaydedilir.

## Desteklenen karne düzeni

Her sayfanın altında şu bilgiler bulunmalıdır:

`Ad Soyad · No 123 · 12-B · Ara karne` ve `Sayfa 1 / 5`.

Öğrencinin sayfaları eksiksiz, ardışık ve kendi içinde sıralı olmalıdır.
Kimlik, sayfa sayacı veya sıra tutarsızsa işlem durur; sayfa atlanarak devam edilmez.
Şifreli PDF'ler ve metin içermeyen taramalar doğrudan desteklenmez.
Farklı bir karne şablonu için okuyucu uyarlanmalıdır.

Sınırlar: 25 MB giriş, 1000 kaynak sayfa, 250 öğrenci,
250 MB toplam öğrenci çıktısı ve 150 MB ZIP. Büyük dosyalarda tarayıcının
bellek kapasitesi de belirleyicidir.

**Örnekle dene** düğmesi kurgusal 3 öğrenci, 2 sınıf, 6 sayfalık dosyayla çalışır.
Projeye gerçek öğrenci PDF'si veya fotoğrafı dahil edilmemiştir.

## Yerel önizleme — isteğe bağlı

GitHub Pages'te kullanım için bilgisayarınızda kurulum gerekmez.
Geliştirirken yerel önizleme istiyorsanız, Python zaten kurulu bir Windows
bilgisayarda **BASLAT_YEREL.bat** çalıştırıp **http://localhost:8080** adresini açın.
Paket kurulumu yapılmaz; Python burada sadece statik dosyaları sunar.

Node.js 24 ile alternatif: `npm start`. Bunun için de `npm install` gerekmez.
Dosyayı doğrudan çift tıklayarak `file://` adresiyle açmayın; JavaScript modülleri
ve PDF çalışma işçisi HTTP/HTTPS üzerinden sunulmalıdır.

## Kod ve testler

| Dosya/klasör | İşlev |
| --- | --- |
| `index.html`, `assets/` | Türkçe arayüz ve duyarlı ekran düzeni |
| `src/app.mjs` | Dosya seçimi, liste, işlem durumu ve indirme |
| `src/core.mjs` | Öğrenci/sayfa kuralları ve güvenli dosya adları |
| `src/pdf-service.mjs` | PDF.js ile okuma, PDF-LIB ile ayırma, JSZip ile paketleme |
| `vendor/` | Sabit sürümlü, yerel kütüphaneler ve lisansları |
| `tests-js/` | JavaScript, PDF işlemleri ve DOM arayüz testleri |
| `.github/workflows/pages-tests.yml` | GitHub'a gönderilen değişikliklerin testleri |

Geliştirici kurulumu — Node.js 24:

```bash
npm ci
npm test
npm run check
```

Kütüphane sürümü değişirse `package-lock.json` ile birlikte güncelleyin ve
`npm run vendor` çalıştırın. Yüklenmiş `vendor/` klasörü yeni sürümle uyumlu olmalıdır.
`node_modules/` depoya gönderilmez. `vendor/` ise uygulamanın çalışması için depoda tutulur.

Gerçek bir dosyayla yerel test için:

```bash
npm run test:sample -- kaynak.pdf sonuc.zip
```

Gerçek dosyaları veya çıktıları commit etmeyin. Otomatik testler yalnızca
kurgusal belgeler kullanır. Doğrulama sonucu [TEST_SONUCU.md](TEST_SONUCU.md) dosyasındadır.

## Lisans

Önceki projenin AGPL v3 lisansı korunmuştur; [LICENSE](LICENSE) dosyasına bakın.
PDF.js Apache 2.0, PDF-LIB MIT lisanslıdır; JSZip MIT seçeneğiyle dağıtılır.
Kütüphane lisansları ve yazı tipi lisansları `vendor/` içinde korunmuştur.

Teknik kaynaklar:

- [PDF.js](https://mozilla.github.io/pdf.js/examples/)
- [PDF-LIB](https://pdf-lib.js.org/)
- [JSZip](https://stuk.github.io/jszip/documentation/api_jszip/generate_async.html)
