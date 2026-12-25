package id.duniaku.game;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.pm.ApplicationInfo;
import android.os.Build;
import android.os.Bundle;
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
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.Collections;
import java.util.HashMap;
import java.util.Map;

/** Satu layar berisi game. Semua berkasnya ada di dalam APK; satu-satunya alamat internet yang boleh dihubungi adalah server DuniaKu. */
public final class LayarUtama extends Activity {
    // Jangan diubah: map pemain tersimpan di localStorage untuk alamat ini.
    private static final String ASAL = "https://duniaku.invalid/";
    // Sama dengan SERVER di src/awan.js. Permintaan HTTP (akun) ke sini diteruskan ke internet, yang lain ditolak.
    private static final String SERVER = "https://duniaku.asterix13.workers.dev/";
    private static final Map<String, String> JENIS = new HashMap<>();
    static {
        JENIS.put("html", "text/html"); JENIS.put("js", "text/javascript"); JENIS.put("jpg", "image/jpeg"); JENIS.put("mp3", "audio/mpeg"); JENIS.put("woff2", "font/woff2");
    }
    private WebView web;
    private Jembatan jembatan;
    private long matiTerakhir;
    private int matiBeruntun;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        if (Build.VERSION.SDK_INT >= 28) getWindow().getAttributes().layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
        setVolumeControlStream(android.media.AudioManager.STREAM_MUSIC);
        jembatan = new Jembatan(this);
        pasangWeb();
        layarPenuh();
    }

    @SuppressLint("SetJavaScriptEnabled")
    private void pasangWeb() {
        // hanya di versi debug: bisa diperiksa dari komputer
        WebView.setWebContentsDebuggingEnabled((getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0);
        web = new WebView(this);
        web.setBackgroundColor(getColor(R.color.langit));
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
            @Override public boolean onRenderProcessGone(WebView w, RenderProcessGoneDetail d) { // memori HP habis: muat ulang, map sudah tersimpan
                jembatan.tutupSemua();
                w.destroy();
                web = null;
                long kini = SystemClock.elapsedRealtime();
                matiBeruntun = kini - matiTerakhir < 60_000 ? matiBeruntun + 1 : 1;
                matiTerakhir = kini;
                if (matiBeruntun < 3) pasangWeb(); else menyerah();
                return true;
            }
        });
        web.addJavascriptInterface(jembatan, "DuniaKuAndroid");
        setContentView(web);
        web.loadUrl(ASAL + "index.html");
    }

    private void menyerah() {
        TextView t = new TextView(this);
        t.setText("DuniaKu belum bisa jalan di HP ini.\n\nBuka Play Store, perbarui \"Android System WebView\" dan \"Chrome\", lalu buka DuniaKu lagi. Map kamu tetap aman.");
        t.setTextSize(20);
        t.setGravity(Gravity.CENTER);
        t.setPadding(64, 64, 64, 64);
        setContentView(t);
    }

    /** null berarti biarkan WebView mengambilnya dari internet. */
    private WebResourceResponse berkas(String url) {
        if (url.startsWith(SERVER)) return null;
        String jalur = url.startsWith(ASAL) ? url.substring(ASAL.length()).replaceAll("[?#].*", "") : "";
        try {
            String jenis = JENIS.get(jalur.substring(jalur.lastIndexOf('.') + 1));
            if (jenis == null) throw new IOException(url);
            return new WebResourceResponse(jenis, jenis.startsWith("text/") ? "utf-8" : null, getAssets().open("www/" + jalur));
        } catch (IOException e) {
            return new WebResourceResponse("text/plain", "utf-8", 404, "Tidak ada", Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
        }
    }

    void jalankan(String js) { if (web != null) web.evaluateJavascript(js, null); }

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

    @Override public void onWindowFocusChanged(boolean fokus) { super.onWindowFocusChanged(fokus); if (fokus) layarPenuh(); }
    @Override protected void onPause() { super.onPause(); jembatan.suara.diam(); if (web != null) web.onPause(); }
    @Override protected void onResume() { super.onResume(); if (web != null) web.onResume(); jembatan.suara.periksaLagi(); }
    @Override protected void onDestroy() { jembatan.suara.tutup(); jembatan.tutupSemua(); if (web != null) web.destroy(); web = null; super.onDestroy(); }
    @Override public void onRequestPermissionsResult(int kode, String[] izin, int[] hasil) { super.onRequestPermissionsResult(kode, izin, hasil); if (kode == Jembatan.MINTA_IZIN) jembatan.hasilIzin(); }

    @SuppressWarnings("deprecation")
    @Override public void onBackPressed() {
        if (web == null) { finish(); return; }
        web.evaluateJavascript("!!(window.__kembali&&__kembali())", h -> { if (!"true".equals(h)) moveTaskToBack(true); });
    }
}
