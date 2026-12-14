import("./app.mjs").then(module => module.mount(document)).catch(() => {
  const error = document.getElementById("error");
  error.textContent = "Uygulama dosyaları yüklenemedi. Sayfayı yenileyin. Depoda src ve vendor klasörlerinin bulunduğunu kontrol edin.";
  error.hidden = false;
});
