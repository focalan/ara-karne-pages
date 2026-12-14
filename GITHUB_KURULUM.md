# Mevcut GitHub Pages adresine geçiş

Bu paket doğrudan GitHub Pages'te çalışan 2.0 sürümüdür.
Streamlit hesabı veya Python sunucusu gerektirmez.

## 1. Paketi yerel depoya kopyalayın

1. ZIP'i tamamen çıkartın.
2. GitHub Desktop'ta **ara-karne-ayirici-web** deposunu seçin.
3. **Repository → Show in Explorer** ile mevcut yerel depo klasörünü açın.
4. ZIP'ten çıkan klasörün **içindeki** bütün dosya ve klasörleri depoya kopyalayın.
5. Aynı adlı dosyaları değiştirin; `vendor` klasörünü de eksiksiz kopyalayın.

Doğru konum örnekleri:

- `ara-karne-ayirici-web/index.html`
- `ara-karne-ayirici-web/src/app.mjs`
- `ara-karne-ayirici-web/vendor/pdfjs/pdf.worker.mjs`

`index.html` bir ilave alt klasörün içinde kalmamalıdır.

Önceki `app.py`, `karne/`, `requirements.txt` ve Python testlerini silmeniz gerekmez.
Yeni sürüm bunları kullanmaz; mevcut Streamlit yayını da bunları kullanmaya devam edebilir.
Bu paketteki `.github/workflows/pages-tests.yml` JavaScript testlerini ayrıca ekler.

## 2. Commit ve Push yapın

1. GitHub Desktop'ın **Changes** alanında yeni dosyaları kontrol edin.
2. **Summary** alanına `GitHub Pages tarayici surumu` yazın.
3. **Commit to main** seçin.
4. **Push origin** düğmesine basın.

Bu paket birden fazla kütüphane dosyası içerdiği için dosya sayısı yüksek görünebilir.
`vendor` içindeki dosyalar uygulamanın yerel bağımlılıklarıdır.
`node_modules`, gerçek öğrenci PDF'leri ve üretilen ZIP'ler gönderilmez.

## 3. Pages ayarını kontrol edin

GitHub deposunda **Settings → Pages → Build and deployment** bölümünde:

| Ayar | Değer |
| --- | --- |
| Source | Deploy from a branch |
| Branch | main |
| Folder | / (root) |

Gerekirse **Save** seçin. Depodaki `.nojekyll` dosyası doğrudan statik dosya
yayınını sağlar. Actions bölümündeki Pages yayını tamamlanınca adresi açın:

https://focalan.github.io/ara-karne-ayirici-web/

Eski açıklama sayfası görünürse, yayının son commit'i içerdiğini kontrol edin
ve tarayıcıda **Ctrl+F5** ile yenileyin.

## 4. Uygulamayı deneyin

1. **Örnekle dene** seçin.
2. Listede 3 öğrenci, 2 sınıf, 6 sayfa görünmelidir.
3. **PDF'leri ayır ve ZIP hazırla** seçin.
4. **ZIP'i indir** ile dosyayı indirin.
5. ZIP'te `12-B` ve `11-A` klasörleri, toplam 3 öğrenci PDF'si bulunmalıdır.

Ardından kendi toplu PDF'nizle deneyebilirsiniz. Dosya tarayıcınızda işlenir.

## Arkadaşların katkısı

Arkadaşlarınız aynı GitHub deposunda branch/pull request yoluyla katkı yapabilir.
Bir değişiklik main dalına birleştirilip Pages yayını tamamlanınca uygulama
aynı adresten güncellenir. Ayrıntılar CONTRIBUTING.md dosyasındadır.
