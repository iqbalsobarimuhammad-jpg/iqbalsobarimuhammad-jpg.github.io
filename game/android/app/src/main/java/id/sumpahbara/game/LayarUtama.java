package id.sumpahbara.game;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageInfo;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.view.Gravity;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.TextView;
import android.window.OnBackInvokedCallback;
import android.window.OnBackInvokedDispatcher;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.Collections;
import java.util.HashMap;
import java.util.Map;

/** Satu layar berisi game. Semua berkas ada di dalam APK dan tidak ada sambungan internet. */
public final class LayarUtama extends Activity {
    // Jangan diubah: simpanan pemain ada di localStorage untuk alamat ini.
    private static final String ASAL = "https://sumpahbara.invalid/";
    // Game memakai top-level await dan modul ES: butuh mesin Chrome/WebView 89 ke atas.
    private static final int WEBVIEW_MIN = 89;
    private static final Map<String, String> JENIS = new HashMap<>();
    static {
        JENIS.put("html", "text/html"); JENIS.put("js", "text/javascript"); JENIS.put("css", "text/css");
        JENIS.put("json", "application/json"); JENIS.put("webp", "image/webp"); JENIS.put("png", "image/png");
        JENIS.put("jpg", "image/jpeg"); JENIS.put("svg", "image/svg+xml"); JENIS.put("woff2", "font/woff2");
        JENIS.put("mp3", "audio/mpeg"); JENIS.put("ogg", "audio/ogg"); JENIS.put("wav", "audio/wav");
    }
    private final Handler jam = new Handler(Looper.getMainLooper());
    private WebView web;
    private long matiTerakhir;
    private int matiBeruntun;
    private OnBackInvokedCallback kembali;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        if (Build.VERSION.SDK_INT >= 28) getWindow().getAttributes().layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        setVolumeControlStream(android.media.AudioManager.STREAM_MUSIC);
        if (Build.VERSION.SDK_INT >= 33) {
            kembali = this::tombolKembali;
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, kembali);
        }
        if (webViewTerlaluLama()) menyerah(); else pasangWeb();
        layarPenuh();
    }

    /** Android 8 ke atas bisa memberi tahu versi WebView; di bawah itu diperiksa lewat penjaga muat. */
    private boolean webViewTerlaluLama() {
        if (Build.VERSION.SDK_INT < 26) return false;
        try {
            PackageInfo p = WebView.getCurrentWebViewPackage();
            if (p == null || p.versionName == null) return false;
            return Integer.parseInt(p.versionName.split("\\.")[0]) < WEBVIEW_MIN;
        } catch (RuntimeException e) {
            return false;
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    private void pasangWeb() {
        WebView.setWebContentsDebuggingEnabled((getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0);
        web = new WebView(this);
        web.setBackgroundColor(getColor(R.color.malam));
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setTextZoom(100);
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView w, WebResourceRequest r) { return berkas(r.getUrl().toString()); }
            @Override public boolean shouldOverrideUrlLoading(WebView w, WebResourceRequest r) { return !r.getUrl().toString().startsWith(ASAL); }
            @Override public void onPageFinished(WebView w, String url) { jagaMuat(w); }
            @Override public boolean onRenderProcessGone(WebView w, RenderProcessGoneDetail d) { // memori HP habis: muat ulang dari simpanan terakhir
                w.destroy();
                web = null;
                long kini = SystemClock.elapsedRealtime();
                matiBeruntun = kini - matiTerakhir < 60_000 ? matiBeruntun + 1 : 1;
                matiTerakhir = kini;
                if (matiBeruntun < 3) pasangWeb(); else menyerah();
                return true;
            }
        });
        setContentView(web);
        web.loadUrl(ASAL + "index.html");
    }

    /** Kalau tulisan "Memuat..." belum hilang setelah 40 detik, mesin WebView HP ini terlalu tua. */
    private void jagaMuat(WebView w) {
        jam.postDelayed(() -> {
            if (web != w) return;
            w.evaluateJavascript("!!document.getElementById('loading')", h -> { if (web == w && "true".equals(h)) { w.destroy(); web = null; menyerah(); } });
        }, 40_000);
    }

    private void menyerah() {
        TextView t = new TextView(this);
        t.setText("Sumpah Bara belum bisa jalan di HP ini.\n\nBuka Play Store, perbarui \"Android System WebView\" dan \"Chrome\", lalu buka lagi. Simpananmu tetap aman.");
        t.setTextSize(20);
        t.setTextColor(0xFFF6F0E2);
        t.setBackgroundColor(getColor(R.color.bara));
        t.setGravity(Gravity.CENTER);
        t.setPadding(64, 64, 64, 64);
        setContentView(t);
    }

    private WebResourceResponse berkas(String url) {
        String jalur = url.startsWith(ASAL) ? url.substring(ASAL.length()).replaceAll("[?#].*", "") : "";
        try {
            if (jalur.isEmpty() || jalur.contains("..")) throw new IOException(url);
            String jenis = JENIS.get(jalur.substring(jalur.lastIndexOf('.') + 1).toLowerCase(java.util.Locale.ROOT));
            if (jenis == null) throw new IOException(url);
            return new WebResourceResponse(jenis, jenis.startsWith("text/") ? "utf-8" : null, getAssets().open("www/" + jalur));
        } catch (IOException e) {
            return new WebResourceResponse("text/plain", "utf-8", 404, "Tidak ada", Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
        }
    }

    @SuppressWarnings("deprecation")
    private void layarPenuh() {
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            WindowInsetsController c = getWindow().getDecorView().getWindowInsetsController();
            if (c != null) { c.hide(WindowInsets.Type.systemBars()); c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE); }
        } else {
            getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        }
    }

    /** Tombol kembali menutup menu game yang terbuka; kalau tidak ada, game ditaruh di latar belakang (tidak ditutup). */
    private void tombolKembali() {
        if (web == null) { finish(); return; }
        web.evaluateJavascript("!!(window.__kembali&&__kembali())", h -> { if (!"true".equals(h)) moveTaskToBack(true); });
    }

    @Override public void onWindowFocusChanged(boolean fokus) { super.onWindowFocusChanged(fokus); if (fokus) layarPenuh(); }
    @Override protected void onPause() { super.onPause(); if (web != null) { web.evaluateJavascript("window.__simpan&&__simpan()", null); web.onPause(); } }
    @Override protected void onResume() { super.onResume(); if (web != null) web.onResume(); }
    @Override protected void onDestroy() {
        jam.removeCallbacksAndMessages(null);
        if (Build.VERSION.SDK_INT >= 33 && kembali != null) getOnBackInvokedDispatcher().unregisterOnBackInvokedCallback(kembali);
        if (web != null) web.destroy();
        web = null;
        super.onDestroy();
    }

    @SuppressWarnings("deprecation")
    @Override public void onBackPressed() { tombolKembali(); }
}
