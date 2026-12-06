# KlarMathe

Avusturya'daki Mittelschule öğrencileri için, özel ders (Nachhilfe) alıyormuş gibi kendi
başına matematik çalışılabilecek bir web uygulaması. Uygulamanın tamamı Almanca
(Avusturya Almancası) hazırlanır.

> **Durum:** Pilot, 3. adım tamam (içerik şeması, Lehrplan tablosu, `npm run pruefen`). İlk ünite olan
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
| `inhalte/lehrplan/mittelschule.json` | Lehrplan yetkinlik tablosu (1. Klasse, RIS metinleri sizin tarafınızdan doldurulacak) |
| `inhalte/einstellungen.json` | Not anahtarı ve "gefestigt/sicher" eşikleri |
| `inhalte/lernpakete/` | Her ünite için bir dosya |
| `schema/` | Otomatik üretilen şemalar (VS Code bunlarla yazarken yardım eder). Elle değiştirmeyin. |
| `src/inhalt/` | Şema (`schema.ts`) ve kontrol kuralları (`validieren.ts`) |
| `scripts/` | `npm run pruefen` ve `npm run schema` komutlarının kodu |
| `src/` | Uygulamanın kodu |
| `src/mathe/` | Kesin kesir hesabı, öğrenci girdisini okuma, Avusturya yazımı (0,5) |
| `src/bewertung/` | Cevap kontrolü (bütün soru tipleri) |
| `src/seiten/` | Sayfalar |
| `public/` | Simge gibi sabit dosyalar |

## 7. İçerik dosyaları ve yeni ünite eklemek

Bütün öğretim içeriği `inhalte/` klasöründeki **JSON** dosyalarında durur. Kodda içerik yoktur.
En kolay yol, dosyaları **VS Code** ile açmaktır: VS Code alan adlarını önerir (Ctrl + Boşluk),
hatalı yerlerin altını kırmızı çizer ve fareyi üzerine getirince açıklamayı gösterir.

### 7.1 Lehrplan metinlerini doldurmak
`inhalte/lehrplan/mittelschule.json` dosyasında 1. Klasse için 14 yetkinlik var. Örneğin
`MS1-ZM-04` = Bruchzahlen darstellen und vergleichen. Her yetkinlikte
`"lehrplantext": "PRÜFEN: Text aus RIS übernehmen"` yazıyor. Bu metni RIS'teki resmi metinle
değiştirin. Başlıklar (`arbeitstitel`) ve yetkinliklere ayırma benim önerim, resmi değil.
Lütfen RIS ile karşılaştırın. Kodlar (`MS1-ZM-04`) değişirse ünite dosyalarındaki kodları
da değiştirmeniz gerekir, `npm run pruefen` size nerede değiştirmeniz gerektiğini gösterir.

### 7.2 Yeni ünite (Lernpaket) eklemek
1. Var olan bir ünite dosyasını kopyalayın (ilk ünite 6. adımda gelecek), örneğin
   `inhalte/lernpakete/1-klasse/yeni-unite.json` adıyla.
2. `id` (küçük harf ve tire, örn. `dezimalzahlen-vergleichen`), `titel`, `lehrplanBezug`
   ve içerikleri değiştirin. `status` olarak `"Entwurf"` veya `"zu prüfen (Lehrkraft)"` yazın.
3. Kontrol edin:

```bash
npm run pruefen
```

4. `Alles in Ordnung` yazıyorsa ünite uygulamada kendiliğinden görünür. Kod değiştirmeye gerek yoktur.

### 7.3 Bir ünite dosyasının bölümleri

| Alan | Anlamı | Kural |
|---|---|---|
| `status` | `Entwurf` / `zu prüfen (Lehrkraft)` / `geprüft` | zorunlu |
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
| `zahlenstrahl` | Sayı doğrusunda yer gösterme | `ziel`, `von`, `bis`, `einteilung` |
| `markieren` | Kesir modelinde boyama ("Markiere 3/4") | `ziel`, `modell`: `kreis`/`streifen`/`rechteck`, `teile` |

Görseller (`bilder`): `{"art": "kreis", "teile": 4, "gefaerbt": 3}` veya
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

Alıştırma listesinde kullanımı: `{ "vorlage": "vergleich-zufall", "anzahl": 3 }`.
Yer tutucular: `{a}` kesrin tamamı, `{a.z}` pay (Zähler), `{a.n}` payda (Nenner).
(Diğer yer tutucular ve üretim kuralları 4. adımda eklenecek.)

### 7.6 Ayarlar (`inhalte/einstellungen.json`)
Not anahtarı (Richtwert), örneğin `"1": 0.89` = %89'dan itibaren 1. "gefestigt" ve "sicher"
eşikleri ve "Standard AHS" seviyesi için gereken oran da bu dosyada. Bunlar benim önerim,
dilediğiniz gibi değiştirebilirsiniz.

### 7.7 Hata olursa
- `npm run pruefen` hatanın **yerini** (örn. `ueben.grundlagen[0].hilfen (bei ID „g-1")`)
  ve **nedenini** (örn. "Jede Aufgabe braucht mindestens 2 Hilfen.") Almanca olarak gösterir.
- `[0]` listedeki 1. eleman, `[1]` 2. eleman demektir (saymaya 0'dan başlanır).
- Hatalı bir dosya uygulamada kırmızı bir kutuda gösterilir ve kullanılmaz.
- **Yayın koruması:** Hatalı bir dosya varken internetteki sürüm güncellenmez. Eski
  (çalışan) sürüm yayında kalır.

## 8. Gizlilik (DSGVO)

Pilotta sunucu ve giriş sistemi yok. Öğrencinin ilerlemesi yalnızca kendi tarayıcısında
(localStorage) saklanır, internete hiçbir veri gönderilmez.
