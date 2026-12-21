# Açılış Çalışma Tahtası

Lichess'in Çalışma ve Alıştırma ekranlarına benzeyen, tamamen tarayıcıda çalışan bir açılış antrenman uygulaması.
Arka uç yok; ilk açılıştan sonra internetsiz de çalışır.

Yayındaki adres: https://yusufoemerkaratas.github.io/acilis-calisma/

## Kurulum

```sh
npm install
npm run dev      # yerel geliştirme sunucusu (adres terminalde yazar)
npm test         # repertuvar doğrulama, ağaç ve antrenman testleri
npm run build    # dist/ klasörüne derler
npm run deploy   # test + derleme, sonra dist/ klasörünü gh-pages dalına gönderir (GitHub Pages)
```

## Kullanım

- **Ana sayfa:** her bölüm için bir kart, öğrenilen hat yüzdesi ve "Bugün tekrar edilecek" kutusu.
- **Çalış:** hamle ağacı, her hamlenin yorumu, varyantın fikri (karakter, neden, dikkat), devam seçenekleri ve hat listesi.
  Klavye: ← → bir hamle geri ve ileri, ↑ ↓ varyant seçimi, Home ve End başa ve sona, `f` tahtayı çevir, `e` motoru aç ve kapat.
  Tahtada kitap dışı bir hamle yapınca "Kitap dışı" rozeti çıkar; **Kitaba dön** son kitap pozisyonuna götürür.
- **Antrenman:** bölümün tarafını sen oynarsın, rakip kitaptan oynar. Tek bir hat da seçilebilir.
  İkinci yanlışta oynayacak taşın karesi, üçüncüde doğru hamle okla gösterilir.
  Kaçınılacak hamleler (avoid hatları ve `?`, `?!`, `??` işaretli hamleler) senden hiç beklenmez.
- **Tuzaklar:** tuzak hattı rakibin hatasından hemen sonra başlar; cezalandırma hamlelerini sen bulursun.
- **Tekrar:** Leitner kutuları (1–5). Hatasız biten hat bir kutu yukarı, hatalı biten hat 1. kutuya iner.
  Tekrar aralıkları 1, 2, 4, 8 ve 16 gün; 5. kutudaki hat "öğrenildi" sayılır.
- **Analiz:** serbest tahta, FEN veya PGN yükleme, Stockfish ve "Bu pozisyon kitapta mı?" bilgisi.
- **Ayarlar:** tema, tahta rengi, koordinatlar, ses, oklar, motor derinliği, rakip gecikmesi, yorum süresi;
  ilerlemeyi dışa aktar, içe aktar ve sıfırla.

İlerleme ve ayarlar tarayıcının `localStorage`'ında durur; başka bir cihaza taşımak için Ayarlar'dan dışa aktar.

## Veri dosyaları

| Dosya | İçerik |
| --- | --- |
| `src/data/repertuvar.json` | Asıl repertuvar (4 bölüm, 48 hat); olduğu gibi kullanılır. |
| `src/data/ek-repertuvar.json` | Sonradan eklenen bölümler; hamleler Stockfish ile en az 18 derinlikte kontrol edildi. |
| `src/data/aciklamalar.json` | Bölüm ve hat açıklamaları (karakter, plan, dikkat); motorla doğrulanmamış strateji notları. |

## Yeni hat ekleme

Her hat bir ebeveyn hattan ayrılır. Tam hamle yolu şöyle hesaplanır:
`yol(hat) = yol(ebeveyn).slice(0, fromPly) + hat.moves`. Gövde hatlarında `parent: null` ve `fromPly: 0`.
Yeni hattın ilk hamlesi, ebeveynin aynı yarım hamledeki hamlesinden farklı olmalıdır
(ebeveyn o yarım hamlede bitiyorsa hat onu uzatır).

```json
{
  "id": "ital-qe7-h6",
  "chapter": "italyan-c3d4",
  "title": "4...Qe7 5.d4 h6",
  "parent": "ital-qe7",
  "fromPly": 9,
  "moves": [
    { "san": "h6", "comment": "Bu hamlenin ana fikri." },
    { "san": "O-O", "comment": "Cevabın fikri.", "nag": "!" }
  ]
}
```

Alanlar: `trap: true` hattı Tuzaklar listesine koyar; `avoid: true` hattı kaçınılacak olarak işaretler
(senin tarafının hatası; antrenmanda senden beklenmez, ağaçta kırmızı görünür). `nag` değerleri: `!`, `?`, `!?`, `?!`, `??`.

Bir hattın açıklamasını `src/data/aciklamalar.json` içindeki `lines` nesnesine aynı `id` ile ekle
(`fikir`, `neden`, `dikkat`). Ekledikten sonra `npm test` çalıştır: her hamlenin yasallığını, `fromPly` değerini,
dalların gerçekten ayrıldığını ve her hattın açıklaması olduğunu kontrol eder. Uygulama da açılışta aynı doğrulamayı
yapar; hatalı hatlar üstte kırmızı kutuda listelenir, geri kalanı çalışır.

Hamleleri motorla kontrol etmek için:

```sh
node scripts/sf.cjs top   "e4 e5 Nf3 Nc6 Bc4 Bc5 b4"          # son pozisyonda en iyi 3 hamle (derinlik 18)
FROM=7 ONLY=w node scripts/sf.cjs check "e4 e5 ... Qa2"         # 7. yarım hamleden sonra Beyaz'ın hamlelerini en iyisiyle karşılaştırır
```

## Lisans notu

Tahta için [chessground](https://github.com/lichess-org/chessground) (GPL-3.0), motor için
[Stockfish.js](https://github.com/nmrugg/stockfish.js) (GPL-3.0) kullanılır.
