# Açılış Çalışma Tahtası

Lichess'in Çalışma ve Alıştırma ekranlarına benzeyen, tamamen tarayıcıda çalışan bir açılış antrenman uygulaması.
Repertuvar `src/data/repertuvar.json` dosyasında; her bölüm ve hat için strateji açıklamaları `src/data/aciklamalar.json` dosyasında.

Yayındaki adres: https://yusufoemerkaratas.github.io/acilis-calisma/

## Kurulum

```sh
npm install
npm run dev      # yerel geliştirme sunucusu
npm test         # repertuvar doğrulama ve ağaç testleri
npm run build    # dist/ klasörüne derler
npm run deploy   # test + derleme, sonra dist/ klasörünü gh-pages dalına gönderir (GitHub Pages)
```

Kullanım ve yeni hat ekleme bölümleri sonraki aşamalarda eklenecek.
