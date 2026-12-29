# 6 Dil

Altı dil arasında çalışan çok dilli bir öğrenme sitesidir: Türkçe, İngilizce, Almanca, Arapça, Çince ve İspanyolca. Aynı ders içeriği hem sade bir web sitesinde hem de Android WebView uygulamasında kullanılır.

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
│   ├── js/                       # Güvenli DOM, depolama, ses, hesap, paylaşım, sayfa mantığı
│   ├── assets/og-image.png       # Bağlantı önizleme görseli
│   ├── data/units.js             # dilden bağımsız ünite iskeleti
│   ├── data/lang/                # tr, en, de, ar, zh, es içerik dosyaları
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
- Dersler: 10 ünite, kelime/cümle/alıştırma sayısı, tamamlanma durumu, ünite ayrıntısı
- Kartlar: çevirme, okunuş, Türkçe anlam, iki örnek cümle, Öğrendim / Tekrar Et
- Alıştırma: çoktan seçmeli, boşluk doldurma ve cümle kurma, anlık geri bildirim, puan kaydı
- İlerleme: tamamlanan üniteler, öğrenilen kelimeler, skorlar, sıfırlama
- Hesap: giriş, kayıt, çıkış ve isteğe bağlı ilerleme eşitlemesi

Telaffuz, tarayıcının `speechSynthesis` motorunu kullanır. Normal ve yavaş hız seçilebilir. Ses motoru yoksa okunuş ipucu görsel yedek olarak gösterilir.

## Ders içeriği

`web/data/units.js` ünite iskeletini tutar. Kelime, örnek cümle, kalıp cümle, başlık ve özet `web/data/lang/` altındaki dil dosyalarındadır. 10 ünite vardır:

1. Tanışma ve Selamlaşma (A1)
2. Günlük Rutin ve Zaman (A1)
3. Aile ve İnsanlar (A1)
4. Yiyecek, İçecek ve Alışveriş (A1)
5. Yerler, Yönler ve Ulaşım (A1)
6. Ev ve Odalar (A1)
7. Okul ve Dersler (A1)
8. Hobiler ve Serbest Zaman (A1)
9. Hava Durumu ve Mevsimler (A2)
10. Sağlık ve Vücut (A2)

Her ünitede 24 kelime (her dilde iki örnek cümle), 15 kalıp cümle ve seçilen dil çiftine göre üretilen 15 alıştırma bulunur. Varsayılan çift Türkçe → İngilizcedir. İlerleme hedef dile göre ayrı tutulur; İngilizce için eski `u1` kayıtları korunur.

## PHP/MySQL API

Canlı kurulum `https://gurcanhoca.com/6dil/` altındadır. Eski `/englearn/` adresi `server/htaccess-englearn-redirect.example` ile yeni yola yönlendirilir. `server/schema.sql` tabloları oluşturur. Gerçek bağlantı bilgileri `server/db.php.example` dosyasından kopyalanıp `public_html` dışındaki `englearn-config/db.php` içine yazılır. Gerçek şifre depoya eklenmez.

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

- Her HTML sayfasında sıkı CSP vardır: `default-src 'self'`, `script-src 'self'`, `style-src 'self'`, `img-src 'self' blob: data:`, `object-src 'none'`, `base-uri 'self'`. Satır içi script ve stil kullanılmaz.
- Dinamik metin `textContent` ve `createElement` ile yazılır; `innerHTML` kullanılmaz.
- Depoda API anahtarı, parola, token veya gizli değer yoktur. `server/db.php.example` yalnızca yer tutucu içerir.
- API oturum çerezleri `Secure`, `HttpOnly` ve `SameSite=Lax` kullanır; durum değiştiren isteklerde CSRF doğrulaması vardır.
- `AndroidManifest.xml`: `usesCleartextTraffic="false"`, `allowBackup="false"`, ağ güvenlik yapılandırması bağlıdır.
- `network_security_config.xml` şifresiz trafiği kapatır ve yalnızca sistem CA deposuna güvenir. Tüm sertifikaları kabul eden bir TrustManager yoktur.
- MEB / Fatih ağında TLS denetimi varsa kurumun resmi CA sertifikası cihazın sistem deposunda olmalıdır. Uygulama SSL hatalarını yok saymaz.
- `MainActivity`: `setAllowFileAccess(false)`, `setAllowContentAccess(false)`, geri tuşu WebView geçmişini kullanır. Paylaşım köprüsü yalnızca yerel `WebViewAssetLoader` sayfasından PNG kabul eder. X, Facebook ve Threads bağlantıları dış tarayıcıda açılır.

## Paylaşım kartları

Kelime kartında ve ders sayfasındaki her kelime ile kalıp cümlede **Paylaş** vardır. Kart `<canvas>` ile çizilir ve PNG olarak iner. Kare 1080×1080, dikey 1080×1920 boyutundadır. Telefonda cihazın paylaşım menüsü, Android uygulamada ise yerel paylaşım köprüsü kullanılır.

## Yayınlama

Her yayında HTML sayfalarındaki `?v=` değerini artırın. Android WebView de aynı `web/` dosyalarını kullanır; sürüm değişince uygulama içindeki eski önbellek yeni dosyalarla karışmaz. HTML için sunucuda `Cache-Control: no-cache, must-revalidate` kullanın (`server/htaccess.example`).

## Lisans

Bu başlangıç kod tabanı eğitim amaçlıdır. İçerik yerelde tutulur ve üçüncü taraf servise veri göndermez.
