# KlarMathe

Avusturya'daki Mittelschule öğrencileri için, özel ders (Nachhilfe) alıyormuş gibi kendi
başına matematik çalışılabilecek bir web uygulaması. Uygulamanın tamamı Almanca
(Avusturya Almancası) hazırlanır.

> **Durum:** Pilot, 2. adım tamam (kesir hesabı ve cevap kontrolü). İlk ünite olan
> "Bruchzahlen darstellen und vergleichen" (1. Klasse) henüz yapım aşamasında.
>
> **Canlı sürüm:** https://edutek2027-bot.github.io/KlarMathe/
> (her değişiklikten birkaç dakika sonra otomatik güncellenir)

---

## 1. Bilgisayarınıza bir kez kurmanız gerekenler

1. **Node.js** (sürüm 20 veya daha yeni): https://nodejs.org adresinden "LTS" sürümünü
   indirip normal bir program gibi kurun.
2. **Git**: https://git-scm.com adresinden indirip kurun.
3. (Önerilir) **Visual Studio Code**: https://code.visualstudio.com. İçerik dosyalarını
   düzenlemek için iyi bir editördür.

Kurulumu kontrol etmek için bir terminal açın (Windows: "Eingabeaufforderung" veya
"PowerShell", Mac: "Terminal") ve şu komutu yazın:

```bash
node -v
```

`v20...` veya daha büyük bir sayı görmelisiniz.

## 2. Projeyi indirmek (bir kez)

```bash
git clone https://github.com/edutek2027-bot/KlarMathe.git
```

```bash
cd KlarMathe
```

Şu an geliştirme şu dalda (branch) yapılıyor:

```bash
git checkout claude/happy-meitner-jmgqqj
```

Gerekli kütüphaneleri yükleyin. Bu komut bir kez ve her yeni kütüphane eklendiğinde
çalıştırılır:

```bash
npm install
```

## 3. Uygulamayı başlatmak

```bash
npm run dev
```

Terminalde `http://localhost:5173/` gibi bir adres çıkar. Bu adresi tarayıcıda açın.
Bir dosyayı değiştirdiğinizde sayfa kendiliğinden yenilenir.
Durdurmak için terminalde **Ctrl + C** tuşlarına basın.

**Telefonda veya tablette denemek:** Bilgisayar ve telefon aynı Wi-Fi ağındaysa

```bash
npm run dev -- --host
```

komutunu çalıştırın. Terminalde çıkan `Network: http://192.168...` adresini telefonun
tarayıcısında açın.

## 4. Otomatik testler

```bash
npm test
```

Sonuçta `Tests ... passed` yazmalı. Kırmızı `failed` yazısı bir sorun olduğunu gösterir.

**Cevap kontrolünü tarayıcıda denemek:** Sayfanın en altındaki "Testseite: Antwortprüfung"
bağlantısına tıklayın (veya adresin sonuna `#/probieren` ekleyin). Doğru çözümü, istenen
biçimi ve öğrencinin cevabını yazıp "Prüfen"e basın. Bu sayfa geçicidir.

### Cevap kontrolü neyi kabul ediyor?

| Öğrencinin yazdığı | Anlamı |
|---|---|
| `3/4`, `3 / 4`, `3:4` | Kesir (`:` Avusturya'daki bölme işareti) |
| `1 1/2` | Tam sayılı kesir (gemischte Zahl) |
| `0,75`, `,75`, `0.75` | Ondalık sayı (nokta kabul edilir ama "Österreich: Komma" ipucu verilir) |
| `2`, `-3` | Tam sayı |

Değerler kesin hesaplanır: `1/2 = 2/4 = 0,5` aynı sayıdır. Görev isterse biçim de kontrol
edilir (örn. "tamamen sadeleştirilmiş kesir"). Değer doğru ama biçim eksikse sonuç
**"Fast richtig"** olur ve öğrenci neyi düzeltmesi gerektiğini öğrenir. Cevap hiçbir zaman
doğrudan söylenmez.

## 5. Yayına hazır sürüm (Bildungsportal için)

```bash
npm run build
```

Bu komut `dist/` klasörünü oluşturur. Bu klasörün **içindeki her şeyi** web sitenizde
herhangi bir klasöre yükleyebilirsiniz. Sunucu tarafında bir ayar veya veritabanı
gerekmez. Yüklemeden önce yerelde denemek için:

```bash
npm run preview
```

## 6. Klasör yapısı (kısaca)

| Klasör | İçerik |
|---|---|
| `inhalte/` | **Bütün öğretim içeriği.** Programlama bilmeden düzenlenebilir. |
| `inhalte/lehrplan/` | Lehrplan yetkinlik tablosu (sonraki adımda) |
| `inhalte/lernpakete/` | Her ünite için bir dosya (sonraki adımlarda) |
| `src/` | Uygulamanın kodu |
| `src/mathe/` | Kesin kesir hesabı, öğrenci girdisini okuma, Avusturya yazımı (0,5) |
| `src/bewertung/` | Cevap kontrolü (bütün soru tipleri) |
| `src/seiten/` | Sayfalar |
| `public/` | Simge gibi sabit dosyalar |

## 7. Yeni ünite eklemek

*Bu bölüm 3. adımda (şema ve doğrulama) tamamlanacak.* Plan şöyle: `inhalte/lernpakete/`
içine yeni bir dosya koymak yeterli olacak. `npm run pruefen` komutu dosyayı kontrol
edip eksik veya hatalı alanları anlaşılır şekilde gösterecek.

## 8. Gizlilik (DSGVO)

Pilotta sunucu ve giriş sistemi yok. Öğrencinin ilerlemesi yalnızca kendi tarayıcısında
(localStorage) saklanır, internete hiçbir veri gönderilmez.
