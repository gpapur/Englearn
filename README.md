# English Learn

Türkçe konuşanlar için hazırlanmış A1 İngilizce öğrenme projesidir. Aynı ders içeriği hem sade bir web sitesinde hem de Android WebView uygulamasında kullanılır.

Dersler hesap olmadan da çalışır. İsteğe bağlı giriş/kayıt ile ilerleme PHP/MySQL API üzerinden eşitlenebilir. API anahtarı veya dış CDN yoktur. Çevrimdışı ilerleme cihazdaki `localStorage` içinde tutulur.

## Klasör yapısı

```
.
├── README.md
├── scripts/
│   └── sync-web-to-android.sh    # web/ içeriğini Android assets klasörüne kopyalar
├── web/                          # Saf HTML / CSS / JS site
│   ├── index.html                # Ana sayfa
│   ├── lessons.html              # A1 ders listesi
│   ├── flashcards.html           # Kelime kartları ve telaffuz
│   ├── exercises.html            # Ünite alıştırmaları
│   ├── progress.html             # İlerleme takibi
│   ├── account.html              # Giriş / kayıt
│   ├── css/styles.css
│   ├── js/                       # Güvenli DOM, depolama, ses, hesap, sayfa mantığı
│   ├── data/units.js             # 5 ünite, kelimeler ve alıştırmalar
│   └── assets/icons/             # Yerel SVG ikonlar
├── server/                       # PHP/MySQL API (şifre içermez)
│   ├── schema.sql
│   ├── db.php.example
│   ├── htaccess.example
│   └── api/                      # csrf, login, register, logout, me, progress
└── android/                      # WebView tabanlı Android Gradle projesi
    ├── app/src/main/assets/www/  # web/ dosyalarının kopyası
    ├── app/src/main/java/.../MainActivity.java
    └── app/src/main/res/xml/network_security_config.xml
```

## Web önizleme

Dosyaları doğrudan çift tıklamak yerine yerel bir sunucu kullanın:

```bash
cd web
python3 -m http.server 8080
```

Tarayıcıda `http://127.0.0.1:8080` adresini açın.

Sayfalar:

- Ana sayfa: tanıtım, genel ilerleme, sıradaki üniteye hızlı başlama
- Dersler: 5 A1 ünitesi, kelime/alıştırma sayısı, tamamlanma durumu
- Kartlar: çevirme, okunuş, Türkçe anlam, örnek cümle, Öğrendim / Tekrar Et
- Alıştırma: çoktan seçmeli ve boşluk doldurma, anlık geri bildirim, puan kaydı
- İlerleme: tamamlanan üniteler, öğrenilen kelimeler, skorlar, sıfırlama
- Hesap: giriş, kayıt, çıkış ve isteğe bağlı ilerleme eşitlemesi

Telaffuz, tarayıcının `speechSynthesis` motorunu kullanır. Normal ve yavaş hız seçilebilir. Ses motoru yoksa okunuş ipucu görsel yedek olarak gösterilir.

## Ders içeriği

`web/data/units.js` içinde A1 seviyesinde beş ünite vardır:

1. Tanışma ve Selamlaşma
2. Günlük Rutin ve Zaman
3. Aile ve İnsanlar
4. Yiyecek, İçecek ve Alışveriş
5. Yerler, Yönler ve Ulaşım

Her ünitede kısa Türkçe konu özeti, en az 10 kelime (İngilizce, okunuş ipucu, Türkçe anlam, İngilizce ve Türkçe örnek cümle) ve en az 5 etkileşimli alıştırma bulunur.

## PHP/MySQL API

Canlı kurulum `https://gurcanhoca.com/englearn/` altındadır. `server/schema.sql` tabloları oluşturur. Gerçek bağlantı bilgileri `server/db.php.example` dosyasından kopyalanıp `public_html` dışındaki `englearn-config/db.php` içine yazılır. Gerçek şifre depoya eklenmez.

`server/htaccess.example` HTTPS yönlendirmesi, dizin listelemeyi kapatma ve `bootstrap.php` doğrudan erişimini engelleme kurallarını içerir. API; CSRF, kaynak kontrolü, oturum çerezi ve giriş denemesi sınırlaması kullanır.

## Android APK derleme

Gereksinimler: JDK 17+, Android SDK (API 35), Android Studio veya komut satırı araçları.

1. Web dosyalarını Android paketine kopyalayın:

```bash
bash scripts/sync-web-to-android.sh
```

2. Android klasöründe SDK yolunu yerelde belirtin (`local.properties` depoya eklenmez):

```bash
cd android
echo "sdk.dir=/YEREL/ANDROID/SDK" > local.properties
```

3. Hata ayıklama APK:

```bash
./gradlew assembleDebug
```

Çıktı: `android/app/build/outputs/apk/debug/app-debug.apk`

4. Yayın APK (R8 açık, `debuggable false`):

```bash
./gradlew assembleRelease
```

Yayın imzası için `android/keystore.properties.example` dosyasını `android/keystore.properties` olarak kopyalayın ve **kendi yerel** değerlerinizi yazın. Keystore, parola ve gerçek `keystore.properties` dosyası depoya konmamalıdır. İmza dosyası yoksa yayın derlemesi imzasız üretilir; mağazaya yüklemeden önce yerel imza gerekir.

Uygulama, yerel `assets/www` içeriğini `WebViewAssetLoader` ile `https://appassets.androidplatform.net` üzerinden sunar. `file://` erişimi kapalıdır.

## MEB / Fatih ağı uyumluluğu

- Google Fonts, harici CDN, uzak CSS/JS/ikon yoktur.
- Font yığını sistem yazı tipleridir.
- İkonlar yerel SVG / vektör çizimlerdir.
- Ders verileri uygulama paketinin içindedir.
- Dersler internet olmadan çalışır. İsteğe bağlı hesap eşitlemesi yalnızca aynı kaynaklı `api/` uçlarına gider.
- Android tarafında `INTERNET` izni istenmez; WebView yalnızca yerel paket içeriğini yükler.

Okul ağında dış siteler kapalı olsa bile dersler açılır.

## Güvenlik notları

- Her HTML sayfasında sıkı CSP vardır: `default-src 'self'`, `script-src 'self'`, `style-src 'self'`, `img-src 'self' data:`, `object-src 'none'`, `base-uri 'self'`. Satır içi script ve stil kullanılmaz.
- Dinamik metin `textContent` ve `createElement` ile yazılır; `innerHTML` kullanılmaz.
- Depoda API anahtarı, parola, token veya gizli değer yoktur. `server/db.php.example` yalnızca yer tutucu içerir.
- API oturum çerezleri `Secure`, `HttpOnly` ve `SameSite=Lax` kullanır; durum değiştiren isteklerde CSRF doğrulaması vardır.
- `AndroidManifest.xml`: `usesCleartextTraffic="false"`, `allowBackup="false"`, ağ güvenlik yapılandırması bağlıdır.
- `network_security_config.xml` şifresiz trafiği kapatır ve yalnızca sistem CA deposuna güvenir. Tüm sertifikaları kabul eden bir TrustManager yoktur.
- MEB / Fatih ağında TLS denetimi varsa kurumun resmi CA sertifikası cihazın sistem deposunda olmalıdır. Uygulama SSL hatalarını yok saymaz.
- `MainActivity`: `setAllowFileAccess(false)`, `setAllowContentAccess(false)`, `addJavascriptInterface` yok, dış URL’ler engelli, geri tuşu WebView geçmişini kullanır.

## Lisans

Bu başlangıç kod tabanı eğitim amaçlıdır. İçerik yerelde tutulur ve üçüncü taraf servise veri göndermez.
