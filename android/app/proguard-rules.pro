# English Learn — yayın (release) R8/ProGuard kuralları.
# WebView JavaScript köprüsü kullanılmadığı için ek keep kuralı gerekmez.

-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}

-keep class androidx.webkit.** { *; }
-dontwarn androidx.webkit.**

# Kaynak dosya adlarını ve satır numaralarını gizle; hata ayıklama için
# mapping.txt dosyasını yerelde saklayın, depoya koymayın.
-renamesourcefileattribute SourceFile
-keepattributes SourceFile,LineNumberTable
