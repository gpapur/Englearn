package com.gpapur.englearn;

import android.annotation.SuppressLint;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.webkit.SslErrorHandler;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.net.http.SslError;

import androidx.activity.OnBackPressedCallback;
import androidx.annotation.Nullable;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.content.FileProvider;
import androidx.webkit.WebViewAssetLoader;

import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.nio.charset.StandardCharsets;

public class MainActivity extends AppCompatActivity {

    private static final String APP_HOST = "appassets.androidplatform.net";
    private static final String START_URL =
            "https://appassets.androidplatform.net/assets/www/index.html";
    private static final int MAX_PNG_BYTES = 8 * 1024 * 1024;
    private static final byte[] PNG_MAGIC = new byte[] {
            (byte) 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A
    };

    private WebView webView;
    private WebViewAssetLoader assetLoader;

    @Override
    protected void onCreate(@Nullable Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_main);

        webView = findViewById(R.id.webview);
        assetLoader = new WebViewAssetLoader.Builder()
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();

        configureWebView(webView);
        webView.loadUrl(START_URL);

        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (webView != null && webView.canGoBack()) {
                    webView.goBack();
                } else {
                    setEnabled(false);
                    getOnBackPressedDispatcher().onBackPressed();
                }
            }
        });
    }

    @SuppressLint("SetJavaScriptEnabled")
    @SuppressWarnings("deprecation")
    private void configureWebView(WebView view) {
        WebSettings settings = view.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        // API 30 öncesi WebView için dosya URL çapraz erişimi kapalı tutulur.
        settings.setAllowFileAccessFromFileURLs(false);
        settings.setAllowUniversalAccessFromFileURLs(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setMediaPlaybackRequiresUserGesture(true);
        settings.setSupportMultipleWindows(false);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        settings.setGeolocationEnabled(false);
        settings.setSaveFormData(false); // eski WebView sürümlerinde form verisi saklanmasın

        view.addJavascriptInterface(new ShareBridge(), "EngLearnAndroid");

        view.setWebViewClient(new SecureAssetClient());
        view.setDownloadListener((url, userAgent, contentDisposition, mimeType, contentLength) -> {
            // İndirme başlatılmaz.
        });
    }

    private boolean isAllowedLocalUrl(@Nullable Uri uri) {
        if (uri == null) {
            return false;
        }
        String scheme = uri.getScheme();
        String host = uri.getHost();
        return "https".equalsIgnoreCase(scheme) && APP_HOST.equalsIgnoreCase(host);
    }

    private WebResourceResponse blockedResponse() {
        byte[] body = "Engellendi".getBytes(StandardCharsets.UTF_8);
        return new WebResourceResponse(
                "text/plain",
                "utf-8",
                403,
                "Forbidden",
                null,
                new ByteArrayInputStream(body)
        );
    }

    private class SecureAssetClient extends WebViewClient {
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            Uri url = request.getUrl();
            if (!isAllowedLocalUrl(url)) {
                return blockedResponse();
            }
            WebResourceResponse local = assetLoader.shouldInterceptRequest(url);
            if (local != null) {
                return local;
            }
            return blockedResponse();
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            Uri url = request.getUrl();
            if (isAllowedLocalUrl(url)) {
                return false;
            }
            if (isAllowedExternalShareUrl(url)) {
                openExternal(url);
            }
            return true;
        }

        @Override
        public void onReceivedSslError(WebView view, SslErrorHandler handler, SslError error) {
            // SSL hataları yok sayılmaz; bağlantı iptal edilir.
            handler.cancel();
        }
    }

    private boolean isTrustedPage() {
        if (webView == null) {
            return false;
        }
        String current = webView.getUrl();
        return current != null && isAllowedLocalUrl(Uri.parse(current));
    }

    private boolean isAllowedExternalShareUrl(@Nullable Uri uri) {
        if (uri == null || !"https".equalsIgnoreCase(uri.getScheme())) {
            return false;
        }
        String host = uri.getHost();
        if (host == null) {
            return false;
        }
        host = host.toLowerCase();
        return "x.com".equals(host)
                || "www.facebook.com".equals(host)
                || "facebook.com".equals(host)
                || "www.threads.net".equals(host)
                || "threads.net".equals(host);
    }

    private void openExternal(Uri uri) {
        Intent intent = new Intent(Intent.ACTION_VIEW, uri);
        intent.addCategory(Intent.CATEGORY_BROWSABLE);
        startActivity(intent);
    }

    private String safeFileName(String raw) {
        String name = raw == null ? "" : raw.replaceAll("[^A-Za-z0-9._-]", "");
        if (!name.endsWith(".png") || name.length() < 5 || name.length() > 80) {
            return "englearn-kart.png";
        }
        return name;
    }

    private boolean isPng(byte[] data) {
        if (data == null || data.length < PNG_MAGIC.length) {
            return false;
        }
        for (int i = 0; i < PNG_MAGIC.length; i += 1) {
            if (data[i] != PNG_MAGIC[i]) {
                return false;
            }
        }
        return true;
    }

    private final class ShareBridge {
        @JavascriptInterface
        public void sharePng(String base64, String filename, String title, String text) {
            runOnUiThread(() -> {
                if (!isTrustedPage() || base64 == null) {
                    return;
                }
                try {
                    String payload = base64;
                    int comma = payload.indexOf(',');
                    if (payload.startsWith("data:") && comma >= 0) {
                        payload = payload.substring(comma + 1);
                    }
                    if (payload.length() > (MAX_PNG_BYTES * 4) / 3 + 8) {
                        return;
                    }
                    byte[] data = Base64.decode(payload, Base64.DEFAULT);
                    if (data.length == 0 || data.length > MAX_PNG_BYTES || !isPng(data)) {
                        return;
                    }
                    File dir = new File(getCacheDir(), "share");
                    if (!dir.exists() && !dir.mkdirs()) {
                        return;
                    }
                    File out = new File(dir, safeFileName(filename));
                    try (FileOutputStream stream = new FileOutputStream(out)) {
                        stream.write(data);
                    }
                    Uri uri = FileProvider.getUriForFile(
                            MainActivity.this,
                            getPackageName() + ".fileprovider",
                            out
                    );
                    Intent send = new Intent(Intent.ACTION_SEND);
                    send.setType("image/png");
                    send.putExtra(Intent.EXTRA_STREAM, uri);
                    send.putExtra(Intent.EXTRA_SUBJECT, title == null ? "English Learn" : title);
                    send.putExtra(Intent.EXTRA_TEXT, text == null ? "" : text);
                    send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                    startActivity(Intent.createChooser(send, title == null ? "English Learn" : title));
                } catch (Exception ignored) {
                    // Bozuk veri paylaşılmaz.
                }
            });
        }

        @JavascriptInterface
        public void openExternal(String url) {
            runOnUiThread(() -> {
                if (!isTrustedPage() || url == null) {
                    return;
                }
                Uri uri = Uri.parse(url);
                if (isAllowedExternalShareUrl(uri)) {
                    MainActivity.this.openExternal(uri);
                }
            });
        }
    }

    @Override
    protected void onDestroy() {
        if (webView != null) {
            webView.loadUrl("about:blank");
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }
}
