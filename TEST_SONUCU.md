# GitHub Pages 2.0 doğrulama sonucu

Tarih: 14 Aralık 2026.

Ortam: Node.js 24.24.0; PDF.js 6.5.438, PDF-LIB 1.17.1, JSZip 3.10.2.
Karşılaştırma için ayrıca bağımsız PyMuPDF okuyucusu kullanıldı.

## Otomatik kontroller

- 39 JavaScript testi geçti.
- Öğrenci/sayfa sırası, değişken sayfa sayıları, eksik ve yinelenen sayfalar,
  aynı adlı öğrenciler, Türkçe isimler ve dosya adı çakışmaları kontrol edildi.
- Gerçek PDF okuma, sayfa kopyalama, ZIP üretimi ve ZIP bütünlüğü kontrol edildi.
- Şifreli ve bozuk PDF'ler için anlaşılır hata üretildi.
- Kaynak PDF'nin inceleme sonrasında değişmesi ve PDF.js'in kaynak buffer'ını
  ayırmaması kontrol edildi.
- DOM arayüz testlerinde liste, ZIP indirme bağlantısı, yeni işlem, başka dosya
  seçimi ve hatadan sonra eski sonucun temizlenmesi kontrol edildi.
- PDF'den gelen metinlerin HTML olarak çalıştırılmaması kontrol edildi.
- Kaynak dosyalar, Pages alt klasöründeki göreli yollar, yerel kütüphane sürümleri,
  script global adları ve dış CDN kullanılmaması statik kontrolden geçti.

## Kullanıcının verdiği örnek belge

12-B sınıfının 91 sayfalık toplu PDF'si yeni JavaScript çekirdeğiyle işlendi:

- 20 öğrenci için `12-B/Ad Soyad.pdf` dosyaları üretildi.
- 11 karne 5 sayfa, 9 karne 4 sayfa olarak ayrıldı.
- 91 sayfanın tamamı, tam bir kez doğru öğrenci dosyasına alındı.
- Bağımsız PDF okuyucusuyla tüm sayfaların metni, boyutu ve sırası kaynakla karşılaştırıldı: aynı.
- 91 sayfanın aynı ölçekteki kaynak ve çıktı piksel görüntüleri karşılaştırıldı: aynı.
- Türkçe adlar ve çok isimli öğrencilerin tam adları korundu.

Gerçek kaynak belge ve öğrenci çıktıları proje paketine eklenmedi.
`tests-js/fixtures/encrypted.pdf` kurgusal, sabit şifreli test dosyasıdır.

## Yayın ve tarayıcı durumu

Bu paket henüz kullanıcının GitHub deposuna gönderilmedi. Tam tarayıcı ve canlı
GitHub Pages üzerinden dosya seçme/indirme testi, paket yayımlandıktan sonra
yapılmalıdır. Bu ortamda çalışan kontroller Node.js ve DOM testleridir.
Windows önizleme BAT dosyası Windows üzerinde çalıştırılmadı.

Mevcut depodaki Python/Streamlit dosyaları değiştirilmedi veya silinmedi.
