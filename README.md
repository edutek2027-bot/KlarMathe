# KlarMathe

Avusturya'daki Mittelschule öğrencileri için, özel ders (Nachhilfe) alıyormuş gibi kendi
başına matematik çalışılabilecek bir web uygulaması. Uygulamanın tamamı Almanca
(Avusturya Almancası) hazırlanır.

> **Durum:** Pilot tamam (9 adım). Kırk dört ünite baştan sona çalışılabiliyor.
> **1. Klasse (14):** "Natürliche Zahlen darstellen und ordnen", "Mit natürlichen Zahlen rechnen", "Teiler und Vielfache", "Geometrische Grundbegriffe", "Winkel", "Rechteck und Quadrat", "Quader und Würfel", "Daten erheben und darstellen", "Bruchzahlen darstellen und vergleichen", "Dezimalzahlen darstellen und vergleichen",
> "Mit Dezimalzahlen rechnen", "Größen und Maßeinheiten", "Variablen als Platzhalter verwenden", "Zuordnungen in Tabellen darstellen".
> **2. Klasse (10):** "Brüche addieren und subtrahieren", "Brüche multiplizieren und dividieren", "Prozent: Grundbegriffe",
> "Terme und einfache Gleichungen", "Direkte und indirekte Proportionalität", "Dreiecke", "Vierecke und Symmetrie",
> "Flächeninhalt von Dreieck, Parallelogramm und Trapez", "Prismen: Oberfläche und Volumen", "Mittelwert und relative Häufigkeit".
> **3. Klasse (10):** "Negative Zahlen", "Rationale Zahlen multiplizieren und dividieren", "Potenzen, Zehnerpotenzen und Quadratwurzeln",
> "Prozentrechnung", "Terme umformen", "Lineare Gleichungen lösen", "Der Satz des Pythagoras", "Kreis: Umfang und Flächeninhalt",
> "Ähnlichkeit und Maßstab", "Zufall und Wahrscheinlichkeit".
> **4. Klasse (10):** "Quadratwurzeln und reelle Zahlen", "Zinsen und Zinseszins", "Formeln umformen", "Lineare Funktionen",
> "Lineare Gleichungssysteme", "Zylinder: Oberfläche und Volumen", "Pyramide und Kegel", "Kugel",
> "Median, Quartile und Boxplot", "Kreisdiagramme und Diagramme kritisch lesen".
> Her ünitede açıklama, alıştırma, Hausübung, test,
> sonuç, aralıklı tekrar ve öğrenci/veli ilerleme sayfası var. Uygulama, öğrencinin kendi başına
> (gerekirse Claude gibi bir yapay zekâ yardımıyla) çalışması için tasarlandı.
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

## 4. Otomatik testler ve içerik kontrolü

İçerik dosyalarını kontrol etmek için:

```bash
npm run pruefen
```

Kodun otomatik testleri için:

```bash
npm test
```

Sonuçta `Tests ... passed` yazmalı. Kırmızı `failed` yazısı bir sorun olduğunu gösterir.

**Önizleme (bütün içerik tek sayfada):** Adresin sonuna `#/vorschau` ekleyin
(örn. https://edutek2027-bot.github.io/KlarMathe/#/vorschau). Bu sayfa öğrencilere
gösterilmez. Bir ünitenin bütün bölümleri tek sayfada görünür: Lehrplan-Bezug, Vorwissen,
Erklärung, Musterbeispiele, üç Üben seviyesi, Hausübung, Wiederholung, Lernzielkontrolle ve
Fehlerkatalog. Her soru denenebilir. "Lösungsweg und Tipps" açılabilir. Şablondan gelen sorular
"Neue Zahlen" ile yeni sayılar alır. İçerik kontrolü için en kolay yol budur.

### Cevap kontrolü neyi kabul ediyor?

| Öğrencinin yazdığı | Anlamı |
|---|---|
| `3/4`, `3 / 4`, `3:4` | Kesir (`:` Avusturya'daki bölme işareti) |
| `1 1/2` | Tam sayılı kesir (gemischte Zahl) |
| `0,75`, `,75`, `0.75` | Ondalık sayı (nokta kabul edilir ama "Österreich: Komma" ipucu verilir) |
| `2`, `-3` | Tam sayı |
| `3 600`, `12 000,5` | Büyük sayılar (üçlü gruplar arasında boşluk) |
| `250 cm` | Görevin birimi `cm` ise birim yazılabilir (birim zaten kutunun yanında gösterilir) |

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
| `inhalte/lehrplan/mittelschule.json` | Lehrplan yetkinlik tablosu (1. Klasse, RIS metinleri sizin tarafınızdan doldurulacak) |
| `inhalte/einstellungen.json` | Not anahtarı ve "gefestigt/sicher" eşikleri |
| `inhalte/lernpakete/` | Her ünite için bir dosya |
| `schema/` | Otomatik üretilen şemalar (VS Code bunlarla yazarken yardım eder). Elle değiştirmeyin. |
| `src/inhalt/` | Şema (`schema.ts`) ve kontrol kuralları (`validieren.ts`) |
| `scripts/` | `npm run pruefen` ve `npm run schema` komutlarının kodu |
| `src/` | Uygulamanın kodu |
| `src/mathe/` | Kesin kesir hesabı, öğrenci girdisini okuma, Avusturya yazımı (0,5) |
| `src/bewertung/` | Cevap kontrolü (bütün soru tipleri) ve Fehlerkatalog |
| `src/aufgaben/` | Şablonlardan soru üretimi, yer tutucular, tekrarlanabilir rastgele sayılar |
| `src/komponenten/` | Görseller (kesir, daire/şerit/dikdörtgen modeli, sayı doğrusu) ve metin gösterimi |
| `src/komponenten/aufgaben/` | Soru tiplerinin ekranları ve soru kartı (ipuçları, geri bildirim) |
| `src/lernen/` | Öğrencinin ilerlemesi (kaydetme), not, Leistungsniveau, Lernstand ve tekrar planı |
| `src/seiten/` | Sayfalar: `Einheit.tsx` (ünite), `Wiederholung.tsx` (tekrar), `Lernfortschritt.tsx` (ilerleme), `Vorschau.tsx` (önizleme) |
| `public/` | Simge gibi sabit dosyalar |

## 7. İçerik dosyaları ve yeni ünite eklemek

Bütün öğretim içeriği `inhalte/` klasöründeki **JSON** dosyalarında durur. Kodda içerik yoktur.
En kolay yol, dosyaları **VS Code** ile açmaktır: VS Code alan adlarını önerir (Ctrl + Boşluk),
hatalı yerlerin altını kırmızı çizer ve fareyi üzerine getirince açıklamayı gösterir.

### 7.2a 2. Klasse – Brüche addieren und subtrahieren
Dosya: `inhalte/lernpakete/2-klasse/brueche-addieren-subtrahieren.json` (yetkinlik `MS2-ZM-01`)

- **Erklärung:** 6 bölüm (çizimli): paydaları eşit kesirler, "paydalar toplanmaz!" uyarısı, ortak payda (EKOK),
  sonucu sadeleştirme, tam sayılı kesirler (gemischte Zahlen), "geriye ne kaldı?" problemleri
- **Üben:** 9 şablon: eşit paydalı toplama/çıkarma, genişletme, farklı paydalı toplama/çıkarma, pizza problemi;
  Standard AHS'de tam sayılı kesirler ve eksik kesri bulma
- **Fehlerkatalog:** 12 tipik hata, ör. payları ve paydaları ayrı ayrı toplamak ([[1/2]] + [[1/3]] = [[2/5]]),
  sadece paydayı genişletmek, tam kısımları unutmak, "kalan" yerine "yenen" kısmı vermek
- Sonuçların sadeleştirilmesi istenir (sadeleştirilmemiş doğru cevap "fast richtig" sayılır).
- **Lernzielkontrolle:** 10 soru, üç seviyeden

### 7.2b 2. Klasse – Brüche multiplizieren und dividieren
Dosya: `inhalte/lernpakete/2-klasse/brueche-multiplizieren-dividieren.json` (yetkinlik `MS2-ZM-02`)

- **Erklärung:** 6 bölüm: kesir × sayı, bir büyüklüğün kesri ("20 €'nun [[3/4]]'ü"), kesir × kesir (çapraz sadeleştirme),
  ters kesir (Kehrwert), bölme = ters kesirle çarpma, tam sayılı kesirler
- **Üben:** 9 şablon (ters kesir, çarpma, bölme, pay hesabı, şişe problemi; AHS'de tam sayılı kesir ve "kalanın kesri")
- **Fehlerkatalog:** 12 tipik hata, ör. sayıyla çarparken payı ve paydayı birlikte çarpmak (= genişletmek),
  bölmede ters kesir almamak veya yanlış kesri ters çevirmek, "kalanın" yerine "tamamın" kesrini almak
- **Lernzielkontrolle:** 10 soru, üç seviyeden

### 7.2c 2. Klasse – Prozent: Grundbegriffe
Dosya: `inhalte/lernpakete/2-klasse/prozent-grundbegriffe.json` (yetkinlik `MS2-ZM-03`)

- **Erklärung:** 6 bölüm: yüzde = yüzde bir (yüzlük karede gösterim), önemli yüzdeler tablosu, yüzde ↔ kesir ↔ ondalık,
  yüzde değeri (Prozentwert), yüzde oranı (Prozentsatz), indirim ve ana değer (Grundwert)
- **Üben:** 10 şablon (yüzlük kareden okuma, çevirmeler, "G'nin %p'si", "yüzde kaç?", indirim;
  AHS'de ana değer ve kesir/yüzde karşılaştırma)
- **Fehlerkatalog:** 10 tipik hata, ör. yüzdeyi onda bir sanmak, %20 indirimi "20 € indirim" sanmak,
  sadece indirimi vermek, adedi doğrudan yüzde sanmak
- **Lernzielkontrolle:** 10 soru, üç seviyeden

### 7.2d 2. Klasse – Terme und einfache Gleichungen
Dosya: `inhalte/lernpakete/2-klasse/terme-und-gleichungen.json` (yetkinlik `MS2-VF-01`)

- **Erklärung:** 7 bölüm: benzer terimler, terim sadeleştirme, parantez açma (dağılma özelliği), denklem = terazi (çizimli),
  denklem çözme adımları ve sağlama, iki tarafta x, problem kurma
- **Üben:** 9 şablon (benzer terimler, sadeleştirme ve parantez açma çoktan seçmeli, terim değeri, ax − b = c, k(x + c) = r,
  telefon tarifesi; AHS'de iki tarafta x ve yaş problemi)
- **Fehlerkatalog:** 9 tipik hata, ör. 3x + 5x'i 15x yapmak, "3a" yı a = 4 için 34 okumak, ters işlemi yanlış yapmak,
  parantezdeki ikinci terimi çarpmamak, sabit ücreti çıkarmayı unutmak
- **Lernzielkontrolle:** 10 soru, üç seviyeden

### 7.2e 2. Klasse – Direkte und indirekte Proportionalität
Dosya: `inhalte/lernpakete/2-klasse/direkte-indirekte-proportionalitaet.json` (yetkinlik `MS2-VF-02`)

- **Erklärung:** 4 bölüm (grafikli): doğru orantı (orijinden geçen doğru), ters orantı (azalan eğri, çarpım sabit),
  orantılı olmayan ilişkiler (taksi örneği), birim üzerinden hesap (Schlussrechnung / Dreisatz)
- **Üben:** 7 şablon (doğru/ters orantı problemleri, tablo tamamlama, orantı katsayısı; AHS'de hız–süre ve yem stoku)
  + "Hangi tür ilişki?" soruları ve seçenekleri grafik olan bir soru
- **Fehlerkatalog:** 8 tipik hata, ör. doğru orantıyı ters orantı gibi hesaplamak (ve tersi), farkı eklemek,
  yeni gelen hayvanlarla tek başına hesaplamak
- **Lernzielkontrolle:** 10 soru, üç seviyeden

### 7.2f 2. Klasse – Dreiecke
Dosya: `inhalte/lernpakete/2-klasse/dreiecke.json` (yetkinlik `MS2-FK-01`)

- **Erklärung:** 7 bölüm (çizimli): köşe/kenar/açı adları (A, B, C – a, b, c – α, β, γ), iç açılar toplamı 180°,
  kenarlarına göre türler (eşkenar, ikizkenar, çeşitkenar), açılarına göre türler (dar, dik, geniş açılı),
  çevre, üçgen eşitsizliği, üç kenarı verilen üçgenin çizimi (SSS)
- **Üben:** 11 şablon (üçüncü açı, taban açıları, tepe açısı, üçgen türünü bulma, çevre; AHS'de çevreden kenar,
  "Bu çubuklarla üçgen olur mu?", "β, α'nın iki katı")
- **Fehlerkatalog:** 7 tipik hata, ör. 180° yerine 360° kullanmak, ikiye bölmeyi unutmak, tek taban açısını çıkarmak
- **Lernzielkontrolle:** 10 soru, üç seviyeden

### 7.2g 2. Klasse – Vierecke und Symmetrie
Dosya: `inhalte/lernpakete/2-klasse/vierecke-und-symmetrie.json` (yetkinlik `MS2-FK-02`)

- **Erklärung:** 7 bölüm (çizimli): kare, dikdörtgen, eşkenar dörtgen, paralelkenar, yamuk, deltoid; "dörtgenler evi"
  (hangi dörtgen hangisinin özel hâli), iç açılar toplamı 360°, paralelkenarda açılar, simetri eksenleri, eksene göre yansıtma
- **Üben:** 7 şablon (dördüncü açı, paralelkenarda komşu/karşı açı, noktayı yansıtma, eşkenar dörtgen çevresi;
  AHS'de ikizkenar yamuk ve deltoid açıları) + "Hangi dörtgen?" ve simetri ekseni soruları
- **Fehlerkatalog:** 10 tipik hata, ör. 360° yerine 180° kullanmak, komşu açıları eşit sanmak,
  yansıtmada noktayı eksenin üstüne koymak
- **Lernzielkontrolle:** 10 soru, üç seviyeden

### 7.2h 2. Klasse – Flächeninhalt von Dreieck, Parallelogramm und Trapez
Dosya: `inhalte/lernpakete/2-klasse/flaechen-dreieck-parallelogramm-trapez.json` (yetkinlik `MS2-FK-03`)

- **Erklärung:** 6 bölüm (çizimli): yükseklik nedir, paralelkenar = dikdörtgene dönüştürme (A = a · h),
  üçgen = paralelkenarın yarısı (A = g · h : 2), yamuk (A = (a + c) : 2 · h), eşkenar dörtgen/deltoid (A = e · f : 2),
  bileşik şekiller
- **Üben:** 7 şablon (paralelkenar, üçgen, dik üçgen, yamuk; AHS'de eşkenar dörtgen, alandan yükseklik bulma,
  çatılı ev duvarı) – çizimlerde yükseklik kesikli çizgi ve dik açı işaretiyle gösteriliyor
- **Fehlerkatalog:** 10 tipik hata, ör. üçgende 2'ye bölmeyi unutmak, paralelkenarda gereksiz yere bölmek,
  yamukta sadece uzun kenarı almak, alandan yükseklikte alanı ikiyle çarpmamak
- **Lernzielkontrolle:** 10 soru, üç seviyeden

### 7.2i 2. Klasse – Prismen: Oberfläche und Volumen
Dosya: `inhalte/lernpakete/2-klasse/prismen.json` (yetkinlik `MS2-FK-04`)

- **Erklärung:** 5 bölüm (çizimli): prizma nedir (taban, yanal yüz = Mantel), hacim V = G · h,
  açınım ve yanal alan M = u · h, yüzey alanı O = 2 · G + M, birimler (1 dm³ = 1 litre)
- **Üben:** 6 şablon (G ve h'den hacim, üçgen prizma hacmi – eğik izdüşüm çizimli, yanal alan, yüzey alanı;
  AHS'de yamuk kesitli su kanalı (litre) ve hacimden yükseklik) + sabit sorular (altıgen prizma, çadır)
- **Fehlerkatalog:** 7 tipik hata, ör. üçgen tabanı 2'ye bölmemek, tabanı bir kez saymak, sadece yanal alanı almak
- **Lernzielkontrolle:** 10 soru, üç seviyeden

### 7.2j 2. Klasse – Mittelwert und relative Häufigkeit
Dosya: `inhalte/lernpakete/2-klasse/mittelwert-relative-haeufigkeit.json` (yetkinlik `MS2-DZ-01`)

- **Erklärung:** 5 bölüm: ortalama (toplam : adet, sütun grafiğiyle), "eşitleme" fikri, açıklık (en büyük − en küçük),
  mutlak ve bağıl sıklık (kesir, ondalık, yüzde), farklı büyüklükteki grupları karşılaştırma
- **Üben:** 7 şablon (beş değerin ortalaması, grafikten ortalama, açıklık, bağıl sıklık kesir/yüzde olarak;
  AHS'de ortalamadan eksik değeri bulma ve farklı büyüklükteki iki sınıfın ortak ortalaması)
- **Fehlerkatalog:** 9 tipik hata, ör. toplamı bölmeyi unutmak, yanlış adede bölmek, mutlak sıklığı vermek,
  kesri ters yazmak, iki ortalamanın düz ortalamasını almak
- **Lernzielkontrolle:** 10 soru, üç seviyeden
- Kod: sütun grafiğinde değerler gösterildiğinde en üstteki sayı artık eksen başlığıyla çakışmıyor.

### 7.3a 3. Klasse – Negative Zahlen: darstellen, ordnen, addieren und subtrahieren
Dosya: `inhalte/lernpakete/3-klasse/negative-zahlen.json` (yetkinlik `MS3-ZM-01`)

- **Erklärung:** 5 bölüm: negatif sayılar ve sayı doğrusu, mutlak değer ve ters sayı, sıralama,
  sayı doğrusunda toplama/çıkarma (+ sağa, − sola), negatif sayı çıkarmak = tersini eklemek
- **Üben:** 10 şablon (sayı doğrusunda işaretleme, karşılaştırma, sıralama, sıcaklık farkı, toplama, çıkarma,
  eksi-eksi; AHS'de üç sayının toplamı, banka hesabı, deniz seviyesine göre yükseklik farkı)
- **Fehlerkatalog:** 7 tipik hata, ör. işaretleri farklı sayılarda mutlak değerleri toplamak, sonucun işaretini yanlış almak,
  − (−3) yerine − 3 hesaplamak
- **Lernzielkontrolle:** 10 soru, üç seviyeden
- Kod: yeni yer tutucular `{neg: …}` ve `{kl: …}`; düz sayılarda eksi işareti artık tipografik "−" olarak gösteriliyor.

### 7.3b 3. Klasse – Rationale Zahlen multiplizieren und dividieren
Dosya: `inhalte/lernpakete/3-klasse/rationale-zahlen-multiplizieren.json` (yetkinlik `MS3-ZM-02`)

- **Erklärung:** 5 bölüm: artı çarpı eksi, "eksi çarpı eksi artıdır" (sayı dizisiyle gerekçe), işaret kuralları
  (bölmede de aynı), çok çarpanlı işlemlerde eksi sayısını saymak, işlem önceliği
- **Üben:** 9 şablon (farklı/aynı işaretle çarpma ve bölme, üç çarpan, işlem önceliği, negatif kesirlerle çarpma;
  AHS'de düzenli düşen sıcaklık ve negatif sıcaklıkların ortalaması)
- **Fehlerkatalog:** 9 tipik hata, ör. işareti unutmak, "eksi çarpı eksi"yi negatif almak, işlem önceliğini atlamak
- **Lernzielkontrolle:** 10 soru, üç seviyeden
- Kod: kalın yazının (`**…**`) içindeki kesirler (`[[1/2]]`) artık da üst üste gösteriliyor (önceden düz metin olarak kalıyordu).

### 7.3c 3. Klasse – Potenzen, Zehnerpotenzen und Quadratwurzeln
Dosya: `inhalte/lernpakete/3-klasse/potenzen-und-wurzeln.json` (yetkinlik `MS3-ZM-03`)

- **Erklärung:** 6 bölüm: üs nedir (taban, üs), kare ve küp, negatif taban, onun kuvvetleri ve bilimsel gösterim
  (büyük ve küçük sayılar), karekök, aynı tabanlı kuvvetlerin çarpımı
- **Üben:** 9 şablon (kare sayı, kuvvet, negatif taban, 10'un kuvvetini açık yazma, üssü bulma, karekök;
  AHS'de ondalıklı bilimsel gösterim, negatif üs, üslerin toplanması kuralı)
- **Fehlerkatalog:** 11 tipik hata, ör. 5³'ü 5 · 3 sanmak, sıfırları yanlış saymak, kökü sayının yarısı sanmak,
  üsleri çarpmak
- **Lernzielkontrolle:** 10 soru, üç seviyeden
- Kod: formüllerde `^` (üs) ve üst simge için `{hoch: …}` eklendi.

### 7.3d 3. Klasse – Prozentrechnung: Grundwert, Prozentwert, Prozentsatz
Dosya: `inhalte/lernpakete/3-klasse/prozentrechnung.json` (yetkinlik `MS3-ZM-04`)

- **Erklärung:** 5 bölüm: üç kavram (ana değer, yüzde oranı, yüzde değeri), %1 üzerinden hesap (tablolu),
  formüller, artırılmış/azaltılmış ana değer (indirim, KDV, geriye doğru hesap tuzağı), faiz
- **Üben:** 8 şablon (yüzde değeri, yüzde oranı, ana değer, indirimli fiyat, %20 KDV; AHS'de yüzde değişim,
  indirimden önceki fiyat, faizli birikim)
- **Fehlerkatalog:** 9 tipik hata, ör. 100'e bölmeyi unutmak, sadece indirimi vermek, indirimi eklemek,
  geriye hesapta yüzdeyi yeni fiyata eklemek
- **Lernzielkontrolle:** 10 soru, üç seviyeden
- Kod: sayı ile birimi (`80 €`, `20 %`, `5 cm²`) artık satır sonunda ayrılmıyor.

### 7.3e 3. Klasse – Terme umformen
Dosya: `inhalte/lernpakete/3-klasse/terme-umformen.json` (yetkinlik `MS3-VF-01`)

- **Erklärung:** 5 bölüm: işaretlerle benzer terimleri toplama, parantez önünde eksi, dağıtma (iki toplamın çarpımı
  dikdörtgen alanıyla gösteriliyor), üç özdeşlik (binomische Formeln), ortak çarpan parantezine alma
- **Üben:** 9 şablon ("☐" boşluğu doldurma: toplama, eksi parantez, negatif çarpanla dağıtma, iki toplamın çarpımı,
  1./2./3. özdeşlik; AHS'de negatif sayı yerine koyma ve ortak çarpana ayırma); değişken harfi (x, y, a, b, z) değişiyor
- **Fehlerkatalog:** 10 tipik hata, ör. eksi parantezde işaret değiştirmemek, orta terimde 2'yi unutmak,
  (x − a)²'de orta terimin işaretini unutmak, (−x)²'yi negatif almak
- **Lernzielkontrolle:** 10 soru, üç seviyeden

### 7.3f 3. Klasse – Lineare Gleichungen lösen
Dosya: `inhalte/lernpakete/3-klasse/lineare-gleichungen.json` (yetkinlik `MS3-VF-02`)

- **Erklärung:** 5 bölüm: denk dönüşümleri (terazi), 5 adımlı çözüm planı (doğrulama dahil), örnek çözüm,
  negatif çözümler, problemlerde denklem kurma
- **Üben:** 9 şablon (negatif çözümlü denklem, iki tarafta x, eksi parantez, parantezli denklem, x : a, çevreden
  kenar bulma, sayı bilmecesi; AHS'de ardışık sayılar ve karşılıklı hareket problemi)
- **Fehlerkatalog:** 11 tipik hata, ör. karşıya geçirirken işareti değiştirmemek, parantezde sadece ilk terimi çarpmak,
  ": a"nın tersini bölme sanmak, ortanca sayıyı vermek
- **Lernzielkontrolle:** 10 soru, üç seviyeden
- Kod: yeni yer tutucu `{vz: …}` ("+ 3" / "− 3").

### 7.3g 3. Klasse – Der Satz des Pythagoras
Dosya: `inhalte/lernpakete/3-klasse/satz-des-pythagoras.json` (yetkinlik `MS3-FK-01`)

- **Erklärung:** 6 bölüm (çizimli): dik kenarlar ve hipotenüs, a² + b² = c², hipotenüs ve dik kenar hesabı,
  günlük hayatta Pisagor, üçgenin dik olup olmadığını kontrol (Pisagor üçlüleri)
- **Üben:** 6 şablon (hipotenüs, dik kenar, dikdörtgen köşegeni, duvara dayalı merdiven; AHS'de ikizkenar üçgenin alanı
  ve kutunun cisim köşegeni) – sayılar Pisagor üçlülerinden seçildiği için sonuçlar tam sayı
- **Fehlerkatalog:** 8 tipik hata, ör. kenarları doğrudan toplamak, karekök almayı unutmak, eğik kenarı yükseklik sanmak
- **Lernzielkontrolle:** 10 soru, üç seviyeden

### 7.3h 3. Klasse – Kreis: Umfang und Flächeninhalt
Dosya: `inhalte/lernpakete/3-klasse/kreis.json` (yetkinlik `MS3-FK-02`)

- **Erklärung:** 5 bölüm (çizimli): yarıçap ve çap, π sayısı, çevre (u = d · π), alan (A = r² · π),
  daire dilimi ve halka
- **Üben:** 8 şablon (çaptan/yarıçaptan çevre, yarıçaptan/çaptan alan, çevreden yarıçap, tekerleğin aldığı yol;
  AHS'de daire halkası ve daire dilimi) – her yerde π ≈ 3,14 ile hesaplanıyor, sonuçlar tam ondalık sayı
- **Fehlerkatalog:** 9 tipik hata, ör. çapı yarıçap gibi kullanmak, r'nin karesini almamak, alan yerine çevreyi hesaplamak,
  halkada (R − r)² almak, dilim yerine bütün daire
- **Lernzielkontrolle:** 10 soru, üç seviyeden
- Kod: geometri çizimlerinde yeni öğe `kreis` (merkez, yarıçap; isteğe bağlı `ausschnitt` = dilim açısı, `leer` = içi boş).

### 7.3i 3. Klasse – Ähnlichkeit und Maßstab
Dosya: `inhalte/lernpakete/3-klasse/aehnlichkeit-und-massstab.json` (yetkinlik `MS3-FK-03`)

- **Erklärung:** 5 bölüm (çizimli): benzer şekiller (aynı açılar, aynı çarpan), "toplama değil çarpma",
  ölçek (1 : 25 000 ve 5 : 1), haritadan gerçeğe / gerçekten haritaya hesap, büyütmede alanın k² katı olması
- **Üben:** 7 şablon (haritadan gerçek uzunluk, gerçekten harita uzunluğu, ölçeği bulma, benzer üçgende eksik kenar,
  gölgeden yükseklik; AHS'de büyütmede alan ve plandan gerçek alan)
- **Fehlerkatalog:** 8 tipik hata, ör. birimleri eşitlememek, cm→m'de 1000'e bölmek, benzer şekillerde farkı eklemek
  (toplamsal düşünme), alanı sadece k ile çarpmak
- **Lernzielkontrolle:** 10 soru, üç seviyeden

### 7.3j 3. Klasse – Zufall und Wahrscheinlichkeit
Dosya: `inhalte/lernpakete/3-klasse/zufall-und-wahrscheinlichkeit.json` (yetkinlik `MS3-DZ-01`)

- **Erklärung:** 5 bölüm (çark çizimli): rastgele deney, sonuç ve olay, Laplace olasılığı (uygun : olası durumlar),
  0 ile 1 arası ve tümleyen olay, denemelerle tahmin (büyük sayılar yasası), iki aşamalı deneyler ve yol kuralı
- **Üben:** 7 şablon (torbadan top, sayı kartları, tümleyen olay (%), deneylerden olasılık tahmini, beklenen sayı;
  AHS'de iki kez çevirme (yol kuralı) ve geri koymadan iki kez çekme)
- **Fehlerkatalog:** 9 tipik hata, ör. paydaya sadece "diğerlerini" yazmak, olasılık yerine sayıyı vermek,
  yol boyunca toplamak, geri koymadan çekmeyi geri koyarak hesaplamak
- **Lernzielkontrolle:** 10 soru, üç seviyeden

### 7.4a 4. Klasse – Quadratwurzeln und reelle Zahlen
Dosya: `inhalte/lernpakete/4-klasse/wurzeln-und-reelle-zahlen.json` (yetkinlik `MS4-ZM-01`)

- **Erklärung:** 5 bölüm: kökü iki tam sayı arasına sıkıştırma, rasyonel/irrasyonel/reel sayılar,
  kurallar (√a · √b = √(a · b), ama √a + √b ≠ √(a + b)), kısmen kök alma (√50 = 5√2), x² = a'nın iki çözümü
- **Üben:** 6 şablon (kökü tahmin etme, kök çarpma, kısmen kök alma, ondalık sayının kökü;
  AHS'de kök toplamı ve x² = n'nin negatif çözümü)
- **Fehlerkatalog:** 7 tipik hata, ör. √a + √b'yi √(a + b) gibi hesaplamak, kökü "yarısı" sanmak,
  negatif çözümü unutmak, ondalık kökte virgülü yanlış koymak
- **Lernzielkontrolle:** 10 soru, üç seviyeden

### 7.4b 4. Klasse – Zinsen und Zinseszins
Dosya: `inhalte/lernpakete/4-klasse/zinsen-und-zinseszins.json` (yetkinlik `MS4-ZM-02`)

- **Erklärung:** 5 bölüm: kavramlar (sermaye, faiz oranı, faiz), bir yıl sonra ve faiz çarpanı (1,03),
  aylık faiz, KESt (Avusturya'da faizden %25 vergi), bileşik faiz (Kₙ = K₀ · qⁿ)
- **Üben:** 7 şablon (yıllık faiz, bir yıl sonraki bakiye, aylık faiz, KESt sonrası faiz, faiz oranını bulma;
  AHS'de iki yıllık bileşik faiz ve başlangıç sermayesini geri hesaplama)
- **Fehlerkatalog:** 9 tipik hata, ör. faiz yerine toplam bakiyeyi vermek, aylık yerine yıllık faiz,
  KESt'i düşmemek, bileşik faizde ikinci yılı basit faizle hesaplamak
- **Yeni yer tutucu:** `{eur: …}` para tutarını iki ondalıkla ve binlik boşlukla yazar (ör. "2 652,25")
- **Lernzielkontrolle:** 10 soru, üç seviyeden

### 7.4c 4. Klasse – Formeln umformen
Dosya: `inhalte/lernpakete/4-klasse/formeln-umformen.json` (yetkinlik `MS4-VF-01`)

- **Erklärung:** 5 bölüm: formül = denklem, ters işlemler (· → :, : 2 → · 2, + → −), tek adımlı dönüşüm,
  çok adımlı dönüşüm (ters sırayla), sağlama
- **Üben:** 7 şablon (A = a · b, s = v · t, üçgen alanı, y = kx + d, prizma hacmi;
  AHS'de yamuk formülü ve Fahrenheit–Celsius)
- **Fehlerkatalog:** 9 tipik hata, ör. bölmek yerine çarpmak, ": 2"yi unutmak, işlemleri yanlış sırada geri almak
- **Kod:** `[[…]]` artık harfli formül kesirlerini de üst üste gösterir, ör. `[[g · h/2]]`, `[[(a + c) · h/2]]`
  (ekran okuyucu "g · h durch 2" diye okur)
- **Lernzielkontrolle:** 10 soru, üç seviyeden

### 7.4d 4. Klasse – Lineare Funktionen
Dosya: `inhalte/lernpakete/4-klasse/lineare-funktionen.json` (yetkinlik `MS4-VF-02`)

- **Erklärung:** 5 bölüm (grafikli): f(x) = k · x + d, grafik bir doğru (d = y eksenini kestiği yer,
  k = eğim), k > 0 artan / k < 0 azalan, iki noktadan eğim (Δy : Δx), sıfır noktası, günlük hayattan tarife örneği
- **Üben:** 8 şablon (fonksiyon değeri, grafikten d ve eğim üçgeniyle k okuma, iki noktadan k, sıfır noktası,
  taksi/scooter tarifesi; AHS'de bir nokta ve k'dan d bulma, eriyen mum)
- **Fehlerkatalog:** 13 tipik hata, ör. d yerine x eksenini kestiği yeri okumak, k'nın işaretini ters almak,
  Δx : Δy hesaplamak, sabit ücreti unutmak
- **Kod:** koordinat sistemine `ursprung` seçeneği eklendi: eksenler kesişim noktası kaydırılabiliyor,
  böylece negatif x ve y değerleri de gösteriliyor (ör. `"ursprung": [6, 5]` → x: −6…6, y: −5…5)
- **Lernzielkontrolle:** 10 soru, üç seviyeden

### 7.4e 4. Klasse – Lineare Gleichungssysteme
Dosya: `inhalte/lernpakete/4-klasse/lineare-gleichungssysteme.json` (yetkinlik `MS4-VF-03`)

- **Erklärung:** 5 bölüm: çözüm nedir (iki denklemde de sağlama), eşitleme, yerine koyma, toplama yöntemi,
  grafik çözüm (kesişim noktası; paralel → çözüm yok, çakışık → sonsuz çözüm; grafikli)
- **Üben:** 7 şablon (eşitleme, yerine koyma, basit ve katsayılı toplama yöntemi, sinema biletleri;
  AHS'de grafikten kesişim okuma ve "kafa ve bacak" problemi)
- **Fehlerkatalog:** 7 tipik hata, ör. x yerine y'yi vermek, 2x'i 2'ye bölmeyi unutmak, yetişkin sayısını vermek,
  bacakları 4'e bölmek
- **Kod:** şablonlara yeni koşul `nichtNull`: verilen hesaplar asla 0 olmaz (ör. denklemde "+ 0" çıkmasın diye):
  `{"art": "nichtNull", "parameter": ["q-a*x"]}`
- **Lernzielkontrolle:** 10 soru, üç seviyeden

### 7.4f 4. Klasse – Zylinder: Oberfläche und Volumen
Dosya: `inhalte/lernpakete/4-klasse/zylinder.json` (yetkinlik `MS4-FK-01`)

- **Erklärung:** 5 bölüm (silindir çizimli): r ve h, açılmış yüzey bir dikdörtgen (M = 2 · r · π · h),
  yüzey alanı (O = 2 · r² · π + M), hacim (V = r² · π · h), dikkat: çap verilirse önce r = d : 2; 1 dm³ = 1 litre
- **Üben:** 7 şablon (taban alanı, yanal alan, yüzey alanı, çaptan hacim, litre cinsinden hacim;
  AHS'de hacimden yükseklik ve boru (içi boş silindir)); π ≈ 3,14 ile hesaplanır
- **Fehlerkatalog:** 8 tipik hata, ör. alan yerine çevre, tek daire saymak, çapla hesaplamak, r'nin karesini almamak,
  a² − b² yerine (a − b)²
- **Kod:** yeni geometri öğesi `koerper` (silindir, koni, küre; eğik görünüm, gizli kenarlar kesik çizgi)
- **Lernzielkontrolle:** 10 soru, üç seviyeden

### 7.4g 4. Klasse – Pyramide und Kegel
Dosya: `inhalte/lernpakete/4-klasse/pyramide-und-kegel.json` (yetkinlik `MS4-FK-02`)

- **Erklärung:** 5 bölüm (piramit ve koni çizimli): piramit, hacim prizmanın üçte biri (V = G · h : 3),
  koni (V = r² · π · h : 3, ana doğru s, M = r · π · s), yüzey alanı, cisim içinde Pisagor (hₐ² = h² + (a/2)², s² = h² + r²)
- **Üben:** 7 şablon (kare ve dikdörtgen tabanlı piramit hacmi, koni hacmi, piramit yüzey alanı, koni yanal alanı;
  AHS'de Pisagor ile yan yüz yüksekliği ve koni yanal alanı)
- **Fehlerkatalog:** 9 tipik hata, ör. 3'e bölmeyi unutmak (prizma/silindir hacmi), tabanı unutmak,
  üçgenleri yarıya bölmemek, koni yanal alanında "2 ·", s yerine h kullanmak
- **Lernzielkontrolle:** 10 soru, üç seviyeden

### 7.4h 4. Klasse – Kugel
Dosya: `inhalte/lernpakete/4-klasse/kugel.json` (yetkinlik `MS4-FK-03`)

- **Erklärung:** 5 bölüm (küre çizimli): merkez, yarıçap, çap; yüzey alanı (O = 4 · r² · π, bir dairenin 4 katı),
  hacim (V = 4/3 · r³ · π), yarım küre, dikkat: çap verilirse r = d : 2; iki kat yarıçap → 4 kat yüzey, 8 kat hacim
- **Üben:** 6 şablon (yüzey alanı, hacim, çaptan yüzey alanı, yarım küre kâse; AHS'de yüzey alanından yarıçap,
  küpün içindeki kürenin dışında kalan boşluk); π ≈ 3,14
- **Fehlerkatalog:** 9 tipik hata, ör. tek daire hesaplamak, 4/3'ü unutmak, r³ yerine r², çapla hesaplamak,
  r² bulup kök almamak
- **Lernzielkontrolle:** 10 soru, üç seviyeden

### 7.4i 4. Klasse – Median, Quartile und Boxplot
Dosya: `inhalte/lernpakete/4-klasse/median-quartile-boxplot.json` (yetkinlik `MS4-DZ-01`)

- **Erklärung:** 5 bölüm (kutu grafikli): medyan (tek ve çift sayıda değer), medyan mı ortalama mı (aykırı değer),
  çeyrekler, açıklık ve çeyrekler açıklığı, kutu grafiği (her bölüm ≈ %25), iki kutu grafiğini karşılaştırma
- **Üben:** 7 şablon (7 ve 6 değerde medyan, açıklık, alt çeyrek, kutu grafiğinden medyan ve çeyrekler açıklığı okuma;
  AHS'de kutu grafiğinden yüzde tahmini)
- **Fehlerkatalog:** 11 tipik hata, ör. sıralamadan ortadaki değeri almak, çift sayıda tek bir orta değer vermek,
  kutunun kenarını medyan sanmak, açıklık ile çeyrekler açıklığını karıştırmak
- **Kod:** yeni görsel türü `boxplot` (kutu grafiği, en fazla 3 tanesi karşılaştırmalı) ve diyagramda yeni biçim
  `kreis` (daire grafiği, yüzdeli)
- **Lernzielkontrolle:** 10 soru, üç seviyeden

### 7.4j 4. Klasse – Kreisdiagramme und Diagramme kritisch lesen
Dosya: `inhalte/lernpakete/4-klasse/kreisdiagramme-kritisch-lesen.json` (yetkinlik `MS4-DZ-02`)

- **Erklärung:** 5 bölüm (daire ve sütun grafikli): daire grafiği = %100, açı hesabı (%1 = 3,6°),
  hangi veri için hangi grafik, kesik eksen (fark olduğundan büyük görünür), yüzdeleri eleştirel okuma
- **Üben:** 7 şablon (yüzdeden açı, açıdan yüzde, daire grafiğinden kişi sayısı, sütun grafiğinden yüzde ve açı;
  AHS'de kesik eksenli grafikte gerçek artış ve farklı büyüklükteki iki grubun toplamı)
- **Fehlerkatalog:** 7 tipik hata, ör. yüzdeyi derece sanmak, sayı yerine yüzde vermek, sütun yüksekliğine aldanmak,
  farklı grupların yüzdelerini toplamak
- **Lernzielkontrolle:** 10 soru, üç seviyeden

### 7.0 İlk ünite: Bruchzahlen darstellen und vergleichen
Dosya: `inhalte/lernpakete/1-klasse/bruchzahlen-darstellen-vergleichen.json`

İçindekiler:
- **Vorwissen-Check:** 5 soru (bütünün eşit parçaları, sayı doğrusu, 1'den büyük/küçük)
- **Erklärung:** 9 kısa bölüm (Zähler/Nenner, Stammbrüche, sayı doğrusu, genişletme/kısaltma,
  aynı payda/aynı pay ile karşılaştırma, eşit paydaya getirerek karşılaştırma)
- **Musterbeispiele:** 3 adım adım çözülmüş örnek
- **Üben:** 3 seviye (Grundlagen / Standard / Standard AHS), 15 şablondan her seferinde yeni sayılar
- **Fehlerkatalog:** 12 tipik hata (ör. "payda büyükse kesir de büyüktür", sadece paydayı genişletmek)
- **Hausübung:** 3 Textaufgabe (pizza, çikolata, koşu yolu)
- **Wiederholung:** 1, 3, 7 ve 14 gün sonra
- **Lernzielkontrolle:** 11 soru, üç seviyeden

Dosyayı değiştirdikten sonra `npm run pruefen` ve `npm test` çalıştırın: testler her şablondan
300 soru üretip hepsinin çözülebilir ve doğru kontrol edildiğini denetler.

### 7.0b İkinci ünite: Dezimalzahlen darstellen und vergleichen
Dosya: `inhalte/lernpakete/1-klasse/dezimalzahlen-darstellen-vergleichen.json` (yetkinlik `MS1-ZM-05`)

İçindekiler:
- **Vorwissen-Check:** 5 soru (Zehnerbrüche, onluk bölünmüş sayı doğrusu, basamak değeri).
  Başarısızlıkta `MS1-ZM-04` (Bruchzahlen) ve `MS1-ZM-01` önerilir.
- **Erklärung:** 9 bölüm (Zehntel, Hundertstel, Tausendstel, Stellenwerttafel, Zehnerbrüche,
  sondaki sıfırlar, sayı doğrusu (büyütülmüş parça ile), karşılaştırma, yuvarlama)
- **Musterbeispiele:** 3 örnek (karşılaştırma, sıralama, yuvarlama)
- **Üben:** 3 seviye, 17 şablon: 100'lük karede okuma/boyama, Zehnerbruch ↔ Dezimalzahl,
  basamak değeri, sayı doğrusu, karşılaştırma (tuzaklı: 0,5 ve 0,45 gibi), sıralama, yuvarlama.
  **Tausendstel** sadece Standard AHS seviyesinde.
- **Fehlerkatalog:** 12 tipik hata (ör. "daha uzun sayı daha büyüktür", "virgülden sonraki
  kısım tam sayı gibi okunur", yuvarlamak yerine kesip atmak, basamak kayması, `1/4 → 1,4`)
- **Hausübung:** 3 Textaufgabe (silgi fiyatları, uzun atlama, koşu süreleri)
- **Wiederholung:** 5 soru; **Lernzielkontrolle:** 11 soru, üç seviyeden


### 7.0c Üçüncü ünite: Mit Dezimalzahlen rechnen
Dosya: `inhalte/lernpakete/1-klasse/mit-dezimalzahlen-rechnen.json` (yetkinlik `MS1-ZM-06`)

İçindekiler:
- **Vorwissen-Check:** 5 soru (natürliche Zahlen ile yazılı toplama, ·100, bölme; ondalık
  karşılaştırma, Zehnerbruch). Başarısızlıkta `MS1-ZM-05` ve `MS1-ZM-02` önerilir.
- **Erklärung:** 9 bölüm: toplama ("Komma unter Komma"), çıkarma, onda birleri akılda toplama,
  ·10/100/1000, :10/100/1000, doğal sayı ile çarpma ve bölme, Überschlag (tahmini hesap),
  "Für Profis": ondalık · ondalık
- **Musterbeispiele:** 3 (alışveriş ve para üstü, süt fiyatı, ip bölme)
- **Üben:** 3 seviye, 16 şablon. Ondalık · ondalık ve eksik sayıyı bulma sadece Standard AHS'de.
- **Fehlerkatalog:** 11 tipik hata, ör. sayıları sağa hizalamak (2,5 + 1,25 = 1,50),
  0,7 + 0,5 = 0,12, 5 − 1,35 = 4,35, 2,5 · 10 = 2,50, virgülü yanlış yöne kaydırmak,
  2,4 · 3 = 6,12, Überschlag yerine tam hesap
- **Hausübung:** 3 Textaufgabe (para üstü, bayrak yarışı süreleri, pizza hesabını bölmek)
- **Wiederholung:** 5 soru; **Lernzielkontrolle:** 12 soru, üç seviyeden


### 7.0d Dördüncü ünite: Größen und Maßeinheiten
Dosya: `inhalte/lernpakete/1-klasse/groessen-und-masseinheiten.json` (yetkinlik `MS1-ZM-07`)

İçindekiler:
- **Vorwissen-Check:** 5 soru (·100, :10, 4 · 60, ondalık karşılaştırma ve toplama).
  Başarısızlıkta `MS1-ZM-06`, `MS1-ZM-05` ve `MS1-ZM-02` önerilir.
- **Erklärung:** 9 bölüm: büyüklük nedir (Maßzahl + Maßeinheit), uzunluk (mm–km),
  kütle (g, dag, kg, t), birim dönüştürme, ondalık sayılarla dönüştürme, çok birimli
  büyüklükler (2 m 5 cm = 2,05 m), zaman (s, min, h, Tag), zaman aralıkları, büyüklüklerle hesap
- **Musterbeispiele:** 3 (3 kg 25 dag, gezi süresi, hediye kurdelesi)
- **Üben:** 3 seviye, 10 şablon (birimler her seferinde rastgele seçilir) ve tahmin soruları
  (kapı, elma, kurşun kalem). Farklı birimlerle çıkarma sadece Standard AHS'de.
- **Fehlerkatalog:** 11 tipik hata, ör. yanlış yön (bölmek yerine çarpmak), 2,5 m = 25 cm,
  2 m 5 cm = 2,5 m, zamanda 100 ile dönüştürmek (2 h 15 min = 215 min),
  birimleri dönüştürmeden toplamak, yanlış dönüşüm sayısı
- **Hausübung:** 3 Textaufgabe (okul çantası, tren yolculuğu, hediye kurdelesi)
- **Wiederholung:** 5 soru; **Lernzielkontrolle:** 12 soru, üç seviyeden


### 7.0e Beşinci ünite: Variablen als Platzhalter verwenden
Dosya: `inhalte/lernpakete/1-klasse/variablen-als-platzhalter.json` (yetkinlik `MS1-VF-01`)

İçindekiler:
- **Vorwissen-Check:** 5 soru (çıkarma, bölme, işlem önceliği, parantez, ters işlemle sağlama).
  Başarısızlıkta `MS1-ZM-02` önerilir.
- **Erklärung:** 9 bölüm: kutucuk (☐) yer tutucu, değişken (x, a), ters işlemle denklem çözme
  (+/−, ·/:), sağlama (Probe), terimler ve "3a = 3 · a", parantez, formüller
  (dikdörtgenin çevresi, bisiklet kiralama), sayı bilmeceleri (geriye doğru hesap)
- **Musterbeispiele:** 3 (x − 15 = 27, 4 · a + 5 için a = 6, sayı bilmecesi)
- **Üben:** 3 seviye, 12 şablon. İki adımlı denklemler, sayı bilmeceleri ve "4a" yazımı
  sadece Standard AHS'de.
- **Fehlerkatalog:** 12 tipik hata, ör. ters işlemi karıştırmak (x + 38 = 102 için 140),
  işlem önceliğini unutmak, parantezi görmezden gelmek, "4a"yı 46 diye okumak,
  çevre yerine a + b ya da a · b hesaplamak, geriye hesapta sırayı karıştırmak
- **Hausübung:** 3 Textaufgabe (koleksiyon kartları, sinema biletleri, bisiklet kiralama)
- **Wiederholung:** 5 soru; **Lernzielkontrolle:** 12 soru, üç seviyeden

### 7.0n On dördüncü ünite: Daten erheben und darstellen
Dosya: `inhalte/lernpakete/1-klasse/daten-erheben-darstellen.json` (yetkinlik `MS1-DZ-01`)

İçindekiler:
- **Vorwissen-Check:** 5 soru (toplama, fark, beşlik sayma, büyük sayı, yarım).
- **Erklärung:** 6 bölüm, grafikli: veri toplama (anket), çetele (Strichliste, beşli demet),
  tablo, sütun grafiği (Säulendiagramm), çubuk grafiği (Balkendiagramm), grafik okuma (ölçeğe dikkat!)
- **Musterbeispiele:** 2 (anketten çeteleye, sütun grafiğini yorumlama)
- **Üben:** 3 seviye, 7 şablon (6 farklı konu: spor, hayvan, renk, meyve, okul yolu, dondurma);
  "Hangi grafik tabloya uyuyor?" sorusunda seçenekler grafiktir
- **Fehlerkatalog:** 7 tipik hata, ör. beşli demeti 4 saymak, "kaç fazla" sorusunda toplamak,
  iki çizgi arasında biten sütunu alttaki/üstteki çizgiden okumak, ölçeğe bölmeyi unutmak
- **Hausübung:** 2 Textaufgabe (hava durumu, kırmızı arabalar)
- **Wiederholung:** 5 soru; **Lernzielkontrolle:** 10 soru, üç seviyeden

### 7.0m On üçüncü ünite: Quader und Würfel
Dosya: `inhalte/lernpakete/1-klasse/quader-und-wuerfel.json` (yetkinlik `MS1-FK-04`)

İçindekiler:
- **Vorwissen-Check:** 5 soru (dikdörtgen/kare alanı, alan birimi çevirme). Başarısızlıkta `MS1-FK-03` önerilir.
- **Erklärung:** 7 bölüm, çizimli: dikdörtgenler prizması (8 köşe, 12 kenar, 6 yüz), küp,
  eğik çizim (Schrägriss: arka kenarlar 45° ve yarı boy, görünmeyen kenarlar kesik çizgi),
  açınımlar (Netz), kenar toplamı ve yüzey alanı, hacim (birim küplerle), hacim birimleri
  (**çarpan 1000**, 1 l = 1 dm³, 1 ml = 1 cm³)
- **Musterbeispiele:** 3 (hacim ve yüzey, birim çevirme, akvaryum kaç litre)
- **Üben:** 3 seviye, 9 şablon + "Bu bir küp açınımı mı?" soruları (çizimli)
- **Fehlerkatalog:** 20 tipik hata, ör. hacimde toplamak, yüzey ile hacmi karıştırmak,
  küpte 3·a hesaplamak, 1000 yerine 100 veya 10 ile çevirmek, litre yerine cm³ vermek
- **Hausübung:** 3 Textaufgabe (kum havuzu, süt kutusu, küplerden küp)
- **Wiederholung:** 5 soru; **Lernzielkontrolle:** 11 soru, üç seviyeden

### 7.0l On ikinci ünite: Rechteck und Quadrat (Umfang und Flächeninhalt)
Dosya: `inhalte/lernpakete/1-klasse/rechteck-und-quadrat.json` (yetkinlik `MS1-FK-03`)

İçindekiler:
- **Vorwissen-Check:** 5 soru (çarpım tablosu, m–cm, formüle yerine koyma, dik açı).
- **Erklärung:** 8 bölüm, çizimli: dikdörtgen ve kare, çevre (u = 2·a + 2·b, u = 4·a),
  alan (A = a·b, kareleri sayarak), çevre mi alan mı?, alan birimleri (mm² … km², a, ha),
  alan birimi çevirme (**çarpan 100**, uzunluktaki gibi 10 değil), birleşik şekiller, eksik kenar
- **Musterbeispiele:** 3 (çevre ve alan, m² → dm², banyo fayansı)
- **Üben:** 3 seviye, 11 şablon (kareli kâğıtta sayma, formüller, kare, birim çevirme;
  Standard AHS'de alandan/çevreden kenar bulma, L-şekli, bahçe çiti)
- **Fehlerkatalog:** 15 tipik hata, ör. çevre ile alanı karıştırmak, sadece a + b toplamak,
  karede a·2 hesaplamak, alan çevirisinde 100 yerine 10 kullanmak, kapıyı (Tor) çıkarmayı unutmak
- **Hausübung:** 3 Textaufgabe (resim çerçevesi, çim gübresi, kare oyun alanı)
- **Wiederholung:** 5 soru; **Lernzielkontrolle:** 12 soru, üç seviyeden

Not: Şekillerdeki kenar yazıları ("8 cm") artık çizginin yanından başlıyor, çizginin üstüne binmiyor.

### 7.0k On birinci ünite: Winkel
Dosya: `inhalte/lernpakete/1-klasse/winkel.json` (yetkinlik `MS1-FK-02`)

İçindekiler:
- **Vorwissen-Check:** 5 soru (ışın, diklik, 180/360/90 ile hesap). Başarısızlıkta `MS1-FK-01`, `MS1-ZM-02` önerilir.
- **Erklärung:** 6 bölüm, çizimli: açı, köşe (Scheitel) ve kollar (Schenkel), açı türleri (dar, dik,
  geniş, doğru, yansıyan/erhaben, tam), Geodreieck ile ölçme (iki ölçek!), açı çizme,
  eksik açıyı hesaplama (90°, 180°, 360°), saat kollarının açısı
- **Musterbeispiele:** 3 (açı ölçme, eksik açı, saat 4)
- **Üben:** 3 seviye, 6 şablon. Ölçme sorularında ekranda açıölçer (Winkelmesser) çizili.
- **Fehlerkatalog:** 7 tipik hata, ör. açıölçerde yanlış ölçekten okumak (50° yerine 130°),
  180° yerine 360° veya 90° ile hesaplamak, saatte saat başına 6° saymak
- **Hausübung:** 3 Textaufgabe (kapı, pizza dilimi, yelkovan)
- **Wiederholung:** 5 soru; **Lernzielkontrolle:** 11 soru, üç seviyeden

### 7.0j Onuncu ünite: Geometrische Grundbegriffe
Dosya: `inhalte/lernpakete/1-klasse/geometrische-grundbegriffe.json` (yetkinlik `MS1-FK-01`)

İçindekiler:
- **Vorwissen-Check:** 5 soru (cm–mm, adım sayma, yatay, yarım). Başarısızlıkta `MS1-ZM-07` önerilir.
- **Erklärung:** 7 bölüm, çizimli: nokta, doğru parçası (Strecke), ışın (Strahl), doğru (Gerade);
  ölçme (bir kare 5 mm); paralel (∥); dik (normal, ⊥); noktanın doğruya uzaklığı; koordinat sistemi
- **Musterbeispiele:** 3 (nokta yerleştirme, uzaklık, 4 nokta arasındaki doğru parçaları)
- **Üben:** 3 seviye, 8 şablon (koordinat okuma, doğru parçası uzunluğu, uzaklık, dikdörtgenin
  4. köşesi ve orta nokta sadece Standard AHS'de)
- **Fehlerkatalog:** 7 tipik hata, ör. x ve y'yi karıştırmak, kareler yerine çizgileri saymak,
  kare sayısını cm sanmak
- **Hausübung:** 3 Textaufgabe (şehir planı, çit direkleri, hazine haritası)
- **Wiederholung:** 5 soru; **Lernzielkontrolle:** 12 soru, üç seviyeden

### 7.0i Dokuzuncu ünite: Teiler und Vielfache
Dosya: `inhalte/lernpakete/1-klasse/teiler-und-vielfache.json` (yetkinlik `MS1-ZM-03`)

İçindekiler:
- **Vorwissen-Check:** 5 soru (çarpım tablosu, bölme, kalan, katlar, çift sayılar). Başarısızlıkta `MS1-ZM-02` önerilir.
- **Erklärung:** 9 bölüm: bölen, tüm bölenleri çiftler halinde bulma, katlar, bölünebilme kuralları
  (2, 5, 10 son rakam; 4 son iki rakam; 3 ve 9 rakamlar toplamı), asal sayılar, EBOB (ggT), EKOK (kgV)
- **Musterbeispiele:** 3 (48'in bölenleri, 5 832'nin bölünebilirliği, iki yanıp sönen ışık)
- **Üben:** 3 seviye, 11 şablon. Otobüs (kgV) ve kurdele (ggT) problemleri sadece Standard AHS'de.
- **Fehlerkatalog:** 6 tipik hata, ör. 1'i ve sayının kendisini bölen saymamak, ggT ile kgV'yi
  karıştırmak, kgV yerine iki sayıyı çarpmak. Bölünebilme sorularında tuzak seçenekler var
  (çift ama 4'e bölünmeyen, 3'e bölünen ama 9'a bölünmeyen, tek ama asal olmayan sayılar).
- **Hausübung:** 3 Textaufgabe (kurabiye tabakları, antrenman günleri, ekmek poşetleri)
- **Wiederholung:** 5 soru; **Lernzielkontrolle:** 12 soru, üç seviyeden

### 7.0h Sekizinci ünite: Mit natürlichen Zahlen rechnen
Dosya: `inhalte/lernpakete/1-klasse/mit-natuerlichen-zahlen-rechnen.json` (yetkinlik `MS1-ZM-02`)

İçindekiler:
- **Vorwissen-Check:** 5 soru (çarpım tablosu, bölme, zihinden toplama, yuvarlama, sonraki sayı).
  Başarısızlıkta `MS1-ZM-01` önerilir.
- **Erklärung:** 10 bölüm: terimler (Summe, Differenz, Produkt, Quotient), yazılı toplama (elde),
  yazılı çıkarma (borç alma), yazılı çarpma (tek ve iki basamaklı, kaydırma), sıfırlı sayılarla çarpma,
  yazılı bölme (sonuçta 0, kalanlı bölme), 0 ve 1 ile hesap (0'a bölünmez), işlem önceliği,
  hesap kuralları ve akıllı hesap, tahmini hesap (Überschlag) ve sağlama (Probe)
- **Musterbeispiele:** 3 (6 403 − 2 768, 5 628 : 7 = 804, çok adımlı problem)
- **Üben:** 3 seviye, 11 şablon. Akıllı hesap (m · 99) ve gezi problemi sadece Standard AHS'de.
- **Fehlerkatalog:** 11 tipik hata, ör. eldeyi unutmak, çıkarmada "büyükten küçüğü" çıkarmak,
  borç aldıktan sonra üstteki onluğu azaltmamak, iki basamaklı çarpmada kaydırmamak,
  bölmede sonuçtaki 0'ı unutmak, kalan yerine bölümü yazmak, işlem önceliğini unutmak
- **Hausübung:** 3 Textaufgabe (harçlık biriktirme, yumurta kutuları, sinema)
- **Wiederholung:** 5 soru; **Lernzielkontrolle:** 12 soru, üç seviyeden

### 7.0g Yedinci ünite: Natürliche Zahlen darstellen und ordnen
Dosya: `inhalte/lernpakete/1-klasse/natuerliche-zahlen-darstellen-ordnen.json` (yetkinlik `MS1-ZM-01`).
Lehrplan'daki ilk konu olduğu için uygulamada listenin en başında görünür.

İçindekiler:
- **Vorwissen-Check:** 5 soru (ilkokul konuları: basamaklar, 0'lı sayılar, karşılaştırma, 999 + 1, onluğa yuvarlama)
- **Erklärung:** 9 bölüm: rakam ve sayı, basamak tablosu (E, Z, H, T, ZT, HT, M), büyük sayıları
  okuma/yazma (üçlü gruplar), sayıyı ayırma, önceki/sonraki sayı, sayı doğrusu, karşılaştırma
  ve sıralama, yuvarlama, Roma rakamları
- **Musterbeispiele:** 3 (basamak tablosu, sıralama, eldeli yuvarlama 59 712 ≈ 60 000)
- **Üben:** 3 seviye, 17 şablon. Eldeli yuvarlama ve Roma rakamları sadece Standard AHS'de.
- **Fehlerkatalog:** 20 tipik hata, ör. boş basamaktaki 0'ı unutmak, rakam ile basamak değerini
  karıştırmak, sadece ilk rakama bakarak karşılaştırmak, sayı doğrusunda her aralığı 10 saymak,
  yanlış yuvarlamak, Roma rakamlarında her şeyi toplamak (IV = 6)
- **Hausübung:** 3 Textaufgabe (şehir nüfusu, Großglockner–Wildspitze, Mozart'ın doğum yılı MDCCLVI)
- **Wiederholung:** 5 soru; **Lernzielkontrolle:** 12 soru, üç seviyeden

### 7.0f Altıncı ünite: Zuordnungen in Tabellen darstellen
Dosya: `inhalte/lernpakete/1-klasse/zuordnungen-in-tabellen.json` (yetkinlik `MS1-VF-02`)

İçindekiler:
- **Vorwissen-Check:** 5 soru (çarpma, bölme, sayı dizisi, terimde yerine koyma, basit denklem).
  Başarısızlıkta `MS1-ZM-02` ve `MS1-VF-01` önerilir.
- **Erklärung:** 8 bölüm: eşleme (Zuordnung) nedir, değer tablosu, tablodan değer okuma,
  düzenli eşleme ("iki katı → iki katı"), birime indirgeme (önce 1 tanesi), kural bulma
  (y = 3 · x, y = x + 5, y = 2 · x + 1), sık yapılan tuzak (çarpmak yerine eklemek)
- **Musterbeispiele:** 3 (tablo tamamlama, birime indirgeme, kural bulma)
- **Üben:** 3 seviye, 8 şablon (tablo tamamlama, birim fiyat, kuruşlu fiyatlar, kural bulma,
  kural uygulama, zaman–yol, "a tane … € ise b tane kaç €?" sadece Standard AHS'de)
- **Fehlerkatalog:** 10 tipik hata, ör. sadece bir sonraki sütunu yazmak, çarpmak yerine
  toplamak, birim fiyat yerine fark almak, kuralı sadece ilk sütunda denemek,
  "2 defter fazla → 2 € fazla" hatası, virgülü yanlış koymak
- **Hausübung:** 3 Textaufgabe (dondurma, musluk, yürüyüş)
- **Wiederholung:** 5 soru; **Lernzielkontrolle:** 12 soru, üç seviyeden

### 7.1 Lehrplan metinlerini doldurmak
`inhalte/lehrplan/mittelschule.json` dosyasında 1. Klasse için 14 yetkinlik var. Örneğin
`MS1-ZM-04` = Bruchzahlen darstellen und vergleichen. Her yetkinlikte
`"lehrplantext": "PRÜFEN: Text aus RIS übernehmen"` yazıyor. Bu metni RIS'teki resmi metinle
değiştirin. Başlıklar (`arbeitstitel`) ve yetkinliklere ayırma benim önerim, resmi değil.
Lütfen RIS ile karşılaştırın. Kodlar (`MS1-ZM-04`) değişirse ünite dosyalarındaki kodları
da değiştirmeniz gerekir, `npm run pruefen` size nerede değiştirmeniz gerektiğini gösterir.

### 7.2 Yeni ünite (Lernpaket) eklemek
1. Var olan bir ünite dosyasını kopyalayın (örneğin `bruchzahlen-darstellen-vergleichen.json`), yeni adı örneğin
   `inhalte/lernpakete/1-klasse/yeni-unite.json` adıyla.
2. `id` (küçük harf ve tire, örn. `dezimalzahlen-vergleichen`), `titel`, `lehrplanBezug`
   ve içerikleri değiştirin. Hazır değilse `status` olarak `"Entwurf"`, hazırsa `"fertig"` yazın.
3. Kontrol edin:

```bash
npm run pruefen
```

4. `Alles in Ordnung` yazıyorsa ünite uygulamada kendiliğinden görünür. Kod değiştirmeye gerek yoktur.

### 7.3 Bir ünite dosyasının bölümleri

| Alan | Anlamı | Kural |
|---|---|---|
| `status` | `Entwurf` / `fertig` | zorunlu |
| `lehrplanBezug` | Klasse, Kompetenzbereich, yetkinlik kodları, Handlungsbereiche | kodlar Lehrplan tablosunda olmalı |
| `vorwissenCheck` | Ön bilgi testi + başarısızlıkta önerilecek yetkinlikler | 3–5 soru |
| `erklaerung` | Anlatım bölümleri, görseller, günlük hayattan örnek | — |
| `musterbeispiele` | Adım adım çözülmüş örnekler, her adım gerekçeli | 2–3 tane |
| `ueben` | `grundlagen`, `standard`, `standardAHS` | her kademede en az 1 |
| `vorlagen` | Sayıları her seferinde yeniden üretilen soru şablonları | — |
| `fehlerkatalog` | Tipik hatalar ve hedefli geri bildirim | — |
| `hausuebung` | Karışık görevler | en az 3, en az 1 Textaufgabe |
| `wiederholung` | Aralıklı tekrar soruları ve gün aralıkları (örn. `[1, 3, 7]`) | en az 2 |
| `lernzielkontrolle` | Test; her soruda `niveau` | 8–12 soru |

Her soruda **2–3 `hilfen`** (ipucu) ve bir **`loesungsweg`** (çözüm yolu) zorunludur.

### 7.4 Soru tipleri (`typ`)

| `typ` | Ne yapar | Önemli alanlar |
|---|---|---|
| `zahl` | Sayı/kesir girişi | `antwort`: `"3/4"`; `format`: `beliebig`, `gekuerzt`, `bruch`, `dezimal`, `gemischt`; isteğe bağlı `nenner` |
| `vergleich` | <, > veya = seçmek | `links`, `rechts` |
| `auswahl` | Çoktan seçmeli | `optionen` (`id` + `text` veya `bild`), `richtig`, `mehrfach` |
| `ordnen` | Sürükle-bırak ile sıralama | `zahlen`, `richtung`: `aufsteigend`/`absteigend` |
| `zahlenstrahl` | Sayı doğrusunda yer gösterme (nokta en yakın çizgiye oturur) | `ziel`, `von`, `bis`, `einteilung`; hedef bir çizginin üzerinde olmalı |
| `markieren` | Kesir modelinde boyama ("Markiere 3/4") | `ziel`, `modell`: `kreis`/`streifen`/`rechteck`, `teile` |

Yazılı hesap görseli ("Komma unter Komma"):
`{"art": "rechnung", "zahlen": ["3,5", "1,25"], "rechenzeichen": "+", "ergebnis": "4,75"}`
(`rechenzeichen`: `+` veya `−`; `ergebnis` yazılmazsa çizginin altı boş kalır; eksik basamaklar
soluk sıfırlarla gösterilir). `npm run pruefen` gösterilen sonucun doğru olduğunu kontrol eder.

Geometri görseli (kareli kâğıt veya koordinat sistemi):
`{"art": "geometrie", "breite": 8, "hoehe": 6, "hintergrund": "koordinaten", "elemente": [{"typ": "punkt", "bei": [3, 2], "name": "P"}], "beschreibung": "Koordinatensystem mit Punkt P bei (3|2)."}`
- `hintergrund`: `raster` (kareli), `koordinaten` (eksenli ve sayılı) veya `leer` (boş).
  `koordinaten` ile `ursprung: [6, 5]` eksenlerin kesiştiği kareyi seçer (negatif değerler için).
- `elemente`: `punkt` (`bei`), `strecke` (`von`, `bis`, isteğe bağlı `gestrichelt`), `strahl` (`von`, `durch`),
  `gerade` (`durch`: iki nokta), `rechterWinkel` (`bei`, `a`, `b`), `winkel` (yay, `bei`, `a`, `b`),
  `vieleck` (`punkte`), `winkelGrad` (derece ile açı: `bei`, `grad`, `start`, `laenge`),
  `winkelmesser` (açıölçer: `bei`, `radius`), `kreis` (`mitte`, `radius`, isteğe bağlı `ausschnitt`, `leer`),
  `koerper` (cisim: `form` = `zylinder`/`kegel`/`kugel`, `mitte` = taban merkezi, `radius`, `hoehe`,
  etiketler `rText`, `hText`; arkada kalan kenarlar kesik çizgi). Noktaların adı için `namenSeite` (ör. `unten-links`). Koordinatlar kare cinsindendir; şablonlarda `"{a}"` gibi yer tutucular olabilir.
- `beschreibung` **zorunludur**: ekran okuyucular için resimde ne olduğunu anlatır.

Diyagram görseli (Strichliste, sütun veya çubuk grafik):
`{"art": "diagramm", "form": "saeulen", "achse": "Anzahl der Kinder", "kategorien": [{"name": "Hund", "wert": 7}, {"name": "Katze", "wert": 12}]}`
- `form`: `strichliste` (çetele tablosu, beşli demetler), `saeulen` (dikey sütunlar) veya `balken` (yatay çubuklar)
- `kategorien`: 2–7 adet, her birinin `name` (en fazla 14 harf) ve `wert` (0–1000 tam sayı; şablonlarda `"{a}"`)
- isteğe bağlı: `skala` (çizgiler arası adım; yazılmazsa otomatik), `achse` (eksen adı), `werteZeigen` (sayıları da yaz)
- Ekran okuyucu açıklaması otomatik oluşturulur (tüm değerlerle). Cevap seçeneklerinde de (`optionen[].bild`) kullanılabilir.
- `form: "kreis"` daire grafiği çizer: dilimler değerlerle orantılı, renk açıklaması yanda; `werteZeigen` yüzdeleri yazar.

Kutu grafiği (Boxplot):
`{"art": "boxplot", "von": 0, "bis": 40, "schritt": 2, "reihen": [{"werte": [4, 10, 16, 20, 30]}], "achse": "Punkte"}`
- `werte`: minimum, alt çeyrek (q₁), medyan, üst çeyrek (q₃), maksimum – küçükten büyüğe
- en fazla 3 kutu üst üste karşılaştırılabilir (`name` ile, ör. "4a", "4b")

Değer tablosu görseli:
`{"art": "tabelle", "zeilen": [{"titel": "Anzahl Hefte", "werte": ["1", "2", "3"]}, {"titel": "Preis in €", "werte": ["2", "4", "☐"]}]}`
(2 veya 3 satır, her satırda 1–8 değer; tüm satırlarda değer sayısı aynı olmalı. `☐` turuncu
bir "?" boşluk olarak gösterilir. Şablonlarda `{n*p}` gibi yer tutucular kullanılabilir.)

Görseller (`bilder`): `{"art": "kreis", "teile": 4, "gefaerbt": 3}` (100 parçaya kadar;
24'ten fazla parça sadece `rechteck` için, örn. 100'lük kare `{"art": "rechteck", "teile": 100, "gefaerbt": 35}`) veya
`{"art": "zahlenstrahl", "einteilung": 4, "punkte": [{"wert": "3/4"}]}`.

Metinlerde `**fett**` kalın yazı, `[[3/4]]` ise güzel dizilmiş bir kesir olarak gösterilir.

### 7.5 Soru şablonları (`vorlagen`)
Şablonda sayılar kurallara göre üretilir. Örnek: "Nenner 2–12, sadeleştirilemez,
iki kesrin paydaları farklı":

```json
{
  "id": "vergleich-zufall",
  "parameter": {
    "a": { "art": "bruch", "nenner": { "min": 2, "max": 12 }, "kuerzbar": false },
    "b": { "art": "bruch", "nenner": { "min": 2, "max": 12 }, "kuerzbar": false }
  },
  "bedingungen": [{ "art": "verschiedenerNenner", "parameter": ["a", "b"] }],
  "aufgabe": { "id": "vergleich-zufall-aufgabe", "typ": "vergleich",
    "frage": "Vergleiche {a} und {b}.", "links": "{a}", "rechts": "{b}",
    "hilfen": ["Schau dir die Nenner {a.n} und {b.n} an.", "Mach die Nenner gleich."],
    "loesungsweg": "Erweitere beide Brüche auf denselben Nenner." }
}
```

Alıştırma listesinde kullanımı: `{ "vorlage": "vergleich-zufall", "anzahl": 3 }`
(isteğe bağlı `"niveau": "standardAHS"`). Aynı listede aynı soru iki kez gelmez.

**Parametreler**

| Tür | Alanlar |
|---|---|
| `"art": "bruch"` | `nenner`: aralık `{ "min": 2, "max": 12 }` veya liste `[2, 4, 8]`; isteğe bağlı `zaehler` aralığı; `kuerzbar`: `true` (her zaman sadeleşir) / `false` (hiç sadeleşmez) / yazılmazsa ikisi de; `echt`: `true` (varsayılan, kesir < 1) / `false` |
| `"art": "ganz"` | `min`, `max` (tam sayı, örn. genişletme çarpanı) **veya** bir liste: `"werte": [10, 100, 1000]` |
| `"art": "wahl"` | bir listeden rastgele bir seçenek, örn. birim çifti: `"optionen": [{"von": "m", "nach": "cm", "f": 100}, …]`. Metinde `{e.von}`, `{e.nach}`; sayı alanları hesapta da kullanılabilir: `{k*e.f}`. Bütün seçeneklerde aynı alanlar olmalı. |
| `"art": "dezimal"` | `stellen`: virgülden sonra kaç basamak (1–3); isteğe bağlı `ganze` (tam kısım aralığı, varsayılan 0) ve `nachkomma` (virgülden sonraki kısım aralığı, örn. `{ "min": 11, "max": 99 }`). Son basamak hiçbir zaman 0 olmaz (0,50 değil 0,5). |

**Koşullar (`bedingungen`)**: `verschieden` (yazılışları farklı), `nichtGleichwertig`
(değerleri farklı), `gleicherNenner`, `verschiedenerNenner`, `gleicherZaehler`, `verschiedenerZaehler`; ondalık sayılar için ayrıca
`aufsteigend` / `absteigend` (değerler bu sırayla, kesin büyür/küçülür) ve `gleicheGanze`
(tam kısımlar aynı, örn. 3,4 ve 3,15).
`nichtNull`: `parameter` listesindeki her hesap (ör. `"q-a*x"`) 0 olmamalı.

**Yer tutucular**

| Yazım | Sonuç (a = 6/8, k = 3 için) |
|---|---|
| `{a}` | `6/8` (üretildiği gibi, sadeleştirilmemiş) |
| `{a.z}` / `{a.n}` | `6` / `8` |
| `{a.gekuerzt}` | `3/4` |
| `{a.dezimal}` | `0,75` |
| `{a.gemischt}` | tam sayılı kesir, örn. `1 3/4` |
| `{k}` | `3` |
| `{d}` (ondalık parametre, d = 0,35) | `0,35`; `{d.z}` / `{d.n}` = `35` / `100` (Zehnerbruch) |
| `{d.runden1}` … `{d.runden3}`, `{d.runden0}` | yuvarlanmış, örn. `0,4` (5'ten itibaren yukarı) |
| `{d.abschneiden1}` … | yuvarlamadan kesilmiş, örn. `0,3` (tipik hatalar için) |
| `{dez: d*10}` | hesap sonucu ondalık yazılır, örn. `3,5` |
| `{gem: g+a+b}` | hesap sonucu tam sayılı kesir yazılır, örn. `1 1/4` |
| `{neg: a-b}` | negatif sonuç gerçek eksi işaretiyle yazılır, örn. `−3` |
| `{kl: a-b}` | negatifse parantez içinde, örn. `(−3)`; pozitifse sadece `3` (örn. `5 − {kl: 0-a}`) |
| `{a^n}` | üs alma (tam sayı üs, en çok 30), örn. `{10^n}`, `{(0-a)^3}` |
| `{hoch: n}` | üst simge olarak yazar, örn. `10{hoch: n}` → `10⁶` |
| `{eur: …}` | para tutarı: iki ondalık ve binlik boşluk, örn. `2 652,25` (tam sente denk gelmeli) |
| `{vz: c}` | işaret ve değer: `+ 3` ya da `− 3`, örn. `5x {vz: c} = 12` |
| `{tsd: a*1000}` | tam sayı binlik boşluklarla yazılır, örn. `12 345` (satır sonunda bölünmez) |
| `{a.n*k}`, `{a+b}`, `{1-a}` | küçük hesaplar (+ − · : ve parantez), sonuç sadeleştirilmiş |

Sayı alanları (`nenner`, `teile`, `einteilung`) şablonlarda yer tutucu da olabilir, örn.
`"teile": "{a.n*2}"`. Normal (sabit) sorularda yer tutucu kullanılamaz.

`npm run pruefen` her şablondan **30 örnek soru üretip** kontrol eder. Kurallar çelişkiliyse
(örn. "payda 2 veya 3 ve her zaman sadeleşir" imkânsızdır) ya da üretilen bir soru
anlamsızsa (örn. 5 parçalık bir resimde 1/2 işaretlemek) hata verir.

### 7.6 Fehlerkatalog (tipik hatalar)

```json
{ "id": "nur-nenner",
  "beschreibung": "Größerer Nenner = größerer Bruch",
  "erkennung": { "art": "vergleichNachNenner" },
  "rueckmeldung": "Du hast nur die Nenner verglichen – schau dir die Bruchstreifen an." }
```

| `erkennung.art` | Tanıdığı hata | Soru tipi |
|---|---|---|
| `vergleichNachNenner` | "Payda büyükse kesir de büyüktür" (1/3 < 1/5) | vergleich |
| `vergleichNachZaehler` | Sadece paylar karşılaştırılmış (1/3 = 1/5) | vergleich |
| `kehrwert` | Pay ve payda yer değiştirmiş (4/3 yerine 3/4) | zahl |
| `bruchstrichAlsKomma` | 1/4 → `1,4` | zahl |
| `markiertZaehlerStattAnteil` | 8 parçalık resimde 3/4 için 3 parça boyanmış | markieren |
| `zahlenstrahlFalscheEinteilung` | Çizgiler sayılmış, ölçek dikkate alınmamış (3/4 yerine 3/8) | zahlenstrahl |
| `reihenfolgeNachNenner` | Paydaya göre sıralanmış | ordnen |
| `reihenfolgeUmgekehrt` | Doğru sıra ama ters yönde | ordnen |
| `vergleichNachLaenge` | "Daha çok basamak = daha büyük" (0,45 > 0,5) | vergleich |
| `vergleichKuerzerGroesser` | "Daha az basamak = daha büyük" (0,7 > 0,73) | vergleich |
| `reihenfolgeNachNachkomma` | Virgülden sonraki kısım tam sayı gibi sıralanmış (0,5 < 0,12) | ordnen |
| `stellenwertVerschoben` | Basamak kaymış, örn. 0,3 yerine 0,03 veya 3 | zahl |
| `vergleichNachErsterZiffer` | Sadece ilk rakama bakılmış, basamak sayısı unutulmuş (9 876 > 12 345) | vergleich |
| `antwortGleich` | Cevap belli bir değere eşit; `wert` alanı şablon yer tutucularını kullanabilir, örn. `"{a.z+b.z}/{a.n+b.n}"` | zahl |

- Bir soruda `"fehler": ["nur-nenner"]` yazılırsa sadece bu hatalar aranır. Yazılmazsa
  katalogdaki bütün uygun hatalar aranır.
- Bir cevap iki hataya birden uyuyorsa katalogda **önce yazılan** geçerli olur. Örneğin
  2/3 < 3/5 cevabı hem "paydaları karşılaştırdı" hem de "payları karşılaştırdı" ile açıklanabilir.
- Geri bildirimler (`rueckmeldung`) şablon yer tutucularını içerebilir. **Cevabı söylememelidir.**

### 7.7 Ayarlar (`inhalte/einstellungen.json`)
Not anahtarı (Richtwert), örneğin `"1": 0.89` = %89'dan itibaren 1. "gefestigt" ve "sicher"
eşikleri ve "Standard AHS" seviyesi için gereken oran da bu dosyada. Bunlar benim önerim,
dilediğiniz gibi değiştirebilirsiniz.

### 7.8 Hata olursa
- `npm run pruefen` hatanın **yerini** (örn. `ueben.grundlagen[0].hilfen (bei ID „g-1")`)
  ve **nedenini** (örn. "Jede Aufgabe braucht mindestens 2 Hilfen.") Almanca olarak gösterir.
- `[0]` listedeki 1. eleman, `[1]` 2. eleman demektir (saymaya 0'dan başlanır).
- Hatalı bir dosya uygulamada kırmızı bir kutuda gösterilir ve kullanılmaz.
- **Yayın koruması:** Hatalı bir dosya varken internetteki sürüm güncellenmez. Eski
  (çalışan) sürüm yayında kalır.

## 8. Öğrenci akışı ve değerlendirme

Ana sayfada önce **sınıf seçilir** (1.–4. Klasse düğmeleri; seçim cihazda hatırlanır). Sonra o sınıfın üniteleri, Lehrplan sırasıyla ve yetkinlik alanına göre gruplanmış olarak görünür (Zahlen und Maße, Variablen und Funktionen, Figuren und Körper, Daten und Zufall). Henüz ünitesi olmayan sınıflar için "in Arbeit" notu çıkar. Üniteye "Starten" ile girilir. Üstteki adım çubuğu (1–7) nerede olunduğunu gösterir;
daha önce gelinen adımlara geri dönülebilir (örneğin Erklärung'a tekrar bakmak için).

| Adım | Ne olur? |
|---|---|
| Vorwissen | 3–5 soru. İlk denemede ve ipucusuz çözülenler sayılır. Sınır altındaysa tekrar önerisi çıkar, yine de devam edilebilir. |
| Erklärung | Bölüm bölüm açıklama, görseller ve "Im Alltag" örnekleri |
| Beispiele | Musterbeispiele adım adım açılır (her adım gerekçesiyle) |
| Üben | Grundlagen → Standard → Standard AHS (sonuncusu atlanabilir). İpuçları var, cevap doğrudan verilmez. "Noch eine Runde" yeni sayılarla tekrar ettirir. |
| Hausübung | Textaufgaben dahil, ipuçlarıyla |
| Test | Lernzielkontrolle: ipucu yok, her soruda tek deneme, doğru/yanlış sonda gösterilir |
| Ergebnis | Puan, not (yalnızca **Richtwert**), Leistungsniveau, Lernstand, her sorunun Lösungsweg'i, bir sonraki tekrar tarihi |

**Kurallar** (eşikler `inhalte/einstellungen.json` içinde, değiştirilebilir):
- **Not:** test yüzdesi ve not anahtarı (1: %89, 2: %76, 3: %63, 4: %50, altı 5).
- **Leistungsniveau:** test geçildiyse (not 4 veya daha iyi) "Standard"; ayrıca Standard-AHS
  sorularının en az %60'ı doğruysa "Standard AHS". Test geçilmediyse ama Grundlagen soruları
  geçildiyse "Grundlagen", yoksa "Noch nicht erreicht".
- **Lernstand:** "begonnen" (başladı) → "gefestigt" (Üben'de çözme oranı ≥ %70 veya testte ≥ %70)
  → "sicher" (testte ≥ %85 **ve** sonraki bir tekrarda başarılı).
  Lernstand hiçbir zaman geri düşmez.
- Sayfa kapatılsa bile ilerleme kaybolmaz; aynı soruya geri dönülür.

### Tekrar (Wiederholung, aralıklı tekrar)
- İlk testten sonra planlanır. Ünite dosyasındaki `wiederholung.abstaendeTage` (şu an 1, 3, 7, 14 gün)
  kullanılır. Her tekrarda `wiederholung.aufgaben` listesinden **yeni sayılarla** kısa bir set gelir.
- Ana sayfadaki **"Heute wiederholen"** kutusu o gün (veya geçmiş günlerde) zamanı gelen üniteleri gösterir.
- Bir soru "gewusst" (bilindi) sayılır: doğru, ipucusuz, Lösungsweg'e bakmadan, en fazla 2 denemede.
- Soruların en az %70'i (`gefestigtAb`) bilindiyse tekrar **başarılı**: bir sonraki aralık uzar
  (1 → 3 → 7 → 14 → 14 … gün). Başarısızsa yeniden 1 günden başlar.
- İlk başarılı tekrar, "sicher" için gereken şartı yerine getirir.

### Mein Fortschritt (öğrenci ve veli sayfası)
Üstteki **"Mein Fortschritt"** bağlantısı: her ünite için Lernstand, şu an hangi adımda olduğu,
Üben ve Hausübung sonuçları, tüm testler (tarih, yüzde, not Richtwert, Leistungsniveau),
tekrarlar ve bir sonraki tekrar tarihi, sık yapılan tipik hatalar (Fehlerkatalog'dan).
"Drucken" ile yazdırılabilir; "Alle Lerndaten löschen" bu cihazdaki tüm verileri siler.

## 9. Gizlilik (DSGVO)

Pilotta sunucu ve giriş sistemi yok. Öğrencinin ilerlemesi yalnızca kendi tarayıcısında
(localStorage, anahtar `klarmathe.v1.einheit.<ünite-id>`) saklanır, internete hiçbir veri
gönderilmez. İsim veya başka kişisel bilgi sorulmaz. İlerlemeyi silmek için "Mein Fortschritt"
sayfasındaki "Alle Lerndaten löschen" düğmesi veya tarayıcıda bu sitenin verilerini silmek yeterlidir.

## 10. Erişilebilirlik ve son kontroller (9. adım)

Otomatik olarak kontrol edilenler (320 piksel telefon genişliğinde ve bilgisayar ekranında, bütün sayfalarda):
- Her düğme, bağlantı ve seçeneğin ekran okuyucu için bir adı var (sadece resimden oluşan cevaplar dahil).
- Yatay kaydırma yok, her sayfada tek bir ana başlık var, konsolda hata yok.
- Bütün metin renklerinin kontrastı WCAG AA'ya uygun (en az 4,5:1).
- Uygulama sadece klavyeyle kullanılabiliyor (Tab, Boşluk, Enter, ok tuşları). "Weiter"den sonra
  odak yeni soruya geçer, böylece klavye ve ekran okuyucu kullananlar sayfanın başından başlamak zorunda kalmaz.
- Dokunma hedefleri en az 44–48 piksel. "Hareketi azalt" ayarı açıksa animasyonlar durur.
- Geçici test sayfaları (`#/probieren`, `#/aufgabentypen`) kaldırıldı, yerine önizleme sayfası (`#/vorschau`) geldi.

## 11. İsteğe bağlı işler

1. **Lehrplan metinleri:** `inhalte/lehrplan/mittelschule.json` dosyasındaki konu listesi benim
   önerim. "PRÜFEN: Text aus RIS übernehmen" yazan yerler RIS'teki resmî metinle değiştirilebilir;
   bir kez karşılaştırmak, eksik konu olup olmadığını görmek için faydalıdır.
2. **Kurallar:** Not anahtarı ve Lernstand/tekrar eşikleri bir öneridir
   (`inhalte/einstellungen.json`, bölüm 8). İstenirse değiştirilebilir.
3. **Gerçek cihazlarda deneme:** Telefon/tablette, özellikle iPad'de sürükle-bırak ve sayı doğrusu.
4. **İçerik geri bildirimi:** Kullanırken anlaşılmayan bir açıklama, fazla zor bir soru ya da
   hatalı görünen bir şey fark edilirse not alınıp düzeltilebilir.

### Sonraki olası adımlar
- Yeni üniteler: çoğu zaman yalnızca yeni bir JSON dosyası gerekir (bölüm 7.2).
  Dezimalzahlen ünitesi için küçük kod eklemeleri yapıldı (ondalık parametre, yeni hata tanıyıcılar),
  "Mit Dezimalzahlen rechnen" için de liste parametresi (`werte`) ve yazılı hesap görseli (`rechnung`),
  "Größen und Maßeinheiten" için seçim parametresi (`wahl`).
- Yapay zekâ (LLM) desteği: cevap kontrolü `Bewerter` arayüzü üzerinden yapılıyor. Örneğin
  "Begründen" soruları için ileride bir yapay zekâ kontrolü eklenebilir. Bunun için
  veri koruma (DSGVO) açısından ayrıca karar verilmesi gerekir.
