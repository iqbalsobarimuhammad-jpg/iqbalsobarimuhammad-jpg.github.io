package id.duniaku.game;

import android.Manifest;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.net.wifi.WifiManager;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import java.io.IOException;
import java.net.DatagramSocket;
import java.net.Socket;
import java.util.ArrayList;
import java.util.List;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** Penghubung game (JavaScript, lihat src/jala.js) dengan Android. */
final class Jembatan implements Jala {
    static final int MINTA_IZIN = 7;
    private final LayarUtama layar;
    private final Handler utama = new Handler(Looper.getMainLooper());
    private final JalaWifi wifi;
    private final JalaNearby nearby;
    private final WifiManager.MulticastLock kunciSiar;
    private JSONArray antre = new JSONArray();
    private Runnable sesudahIzin;

    Jembatan(LayarUtama layar) {
        this.layar = layar;
        suara = new Suara(layar);
        wifi = new JalaWifi(this, new JalaWifi.Pengikat() {
            @Override public void ikat(Socket s) throws IOException { Network n = jaringanWifi(); if (n != null) n.bindSocket(s); }
            @Override public void ikat(DatagramSocket s) throws IOException { Network n = jaringanWifi(); if (n != null) n.bindSocket(s); }
        }, JalaWifi.PORT_CARI);
        nearby = new JalaNearby(layar, this);
        WifiManager w = (WifiManager) layar.getApplicationContext().getSystemService(Context.WIFI_SERVICE);
        kunciSiar = w == null ? null : w.createMulticastLock("duniaku");
        if (kunciSiar != null) kunciSiar.setReferenceCounted(false);
    }

    /** WiFi tanpa internet (hotspot teman) bukan jaringan bawaan Android, jadi harus ditunjuk langsung. */
    @SuppressWarnings("deprecation")
    private Network jaringanWifi() {
        ConnectivityManager c = (ConnectivityManager) layar.getSystemService(Context.CONNECTIVITY_SERVICE);
        for (Network n : c.getAllNetworks()) {
            NetworkCapabilities k = c.getNetworkCapabilities(n);
            if (k != null && k.hasTransport(NetworkCapabilities.TRANSPORT_WIFI) && !k.hasTransport(NetworkCapabilities.TRANSPORT_VPN)) return n;
        }
        return null;
    }

    // ---- izin ----
    private static String[] izinPerlu() {
        if (Build.VERSION.SDK_INT >= 33) return new String[] {Manifest.permission.BLUETOOTH_ADVERTISE, Manifest.permission.BLUETOOTH_CONNECT, Manifest.permission.BLUETOOTH_SCAN, Manifest.permission.NEARBY_WIFI_DEVICES};
        if (Build.VERSION.SDK_INT >= 31) return new String[] {Manifest.permission.BLUETOOTH_ADVERTISE, Manifest.permission.BLUETOOTH_CONNECT, Manifest.permission.BLUETOOTH_SCAN, Manifest.permission.ACCESS_COARSE_LOCATION, Manifest.permission.ACCESS_FINE_LOCATION};
        return new String[] {Manifest.permission.ACCESS_COARSE_LOCATION, Manifest.permission.ACCESS_FINE_LOCATION};
    }

    private boolean diizinkan() {
        for (String i : izinPerlu()) if (layar.checkSelfPermission(i) != PackageManager.PERMISSION_GRANTED) return false;
        return true;
    }

    /** Jalur WiFi tidak butuh izin, jadi jalan duluan. Nearby menyusul setelah izinnya diberikan. */
    private void denganIzin(Runnable r) {
        if (diizinkan()) { r.run(); return; }
        sesudahIzin = r;
        layar.requestPermissions(izinPerlu(), MINTA_IZIN);
    }

    void hasilIzin() {
        Runnable r = sesudahIzin;
        sesudahIzin = null;
        if (r == null) return;
        if (diizinkan()) r.run(); else kabar("izin");
    }

    // ---- dipanggil dari game ----
    @JavascriptInterface public void buatRuang(String info) {
        utama.post(() -> {
            siaran(true);
            latar(() -> { try { wifi.buat(info); } catch (IOException e) { android.util.Log.w("DuniaKu", "WiFi", e); } });
            infoTerakhir = info;
            denganIzin(() -> nearby.buat(ringkas(infoTerakhir)));
        });
    }
    private String infoTerakhir = "";
    @JavascriptInterface public void ubahRuang(String info) { utama.post(() -> { infoTerakhir = info; wifi.ubah(info); nearby.ubah(ringkas(info)); }); }
    @JavascriptInterface public void cariRuang() {
        utama.post(() -> {
            siaran(true);
            latar(() -> { try { wifi.cari(); } catch (IOException e) { android.util.Log.w("DuniaKu", "WiFi", e); } });
            denganIzin(nearby::cari);
        });
    }
    @JavascriptInterface public void berhentiCari() { utama.post(() -> { sesudahIzin = null; latar(wifi::berhentiCari); nearby.berhentiCari(); }); }
    @JavascriptInterface public void sambung(String id, String nama) { utama.post(() -> { if (id.startsWith("n:")) nearby.sambung(id.substring(2), nama); else wifi.sambung(id); }); }
    @JavascriptInterface public void kirim(String id, String teks) { if (id.startsWith("n:")) utama.post(() -> nearby.kirim(id.substring(2), teks)); else wifi.kirim(id, teks); }
    @JavascriptInterface public void putus(String id) { utama.post(() -> { if (id.startsWith("n:")) nearby.putus(id.substring(2)); else latar(() -> wifi.putus(id)); }); }
    @JavascriptInterface public void tutup() { utama.post(this::tutupSemua); }
    @JavascriptInterface public void layarNyala(boolean ya) {
        utama.post(() -> { if (ya) layar.getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); else layar.getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); });
    }
    @JavascriptInterface public void salin(String teks) {
        utama.post(() -> ((ClipboardManager) layar.getSystemService(Context.CLIPBOARD_SERVICE)).setPrimaryClip(ClipData.newPlainText("Kode map DuniaKu", teks)));
    }

    /** Papan berbagi bawaan Android (WhatsApp, SMS, dan lainnya) untuk mengirim kode ruang. */
    @JavascriptInterface public void bagikan(String teks) {
        utama.post(() -> layar.startActivity(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, teks), "Kirim kode ruang")));
    }

    /** Hasilnya kembali ke window.__google, lihat src/akun.js. */
    @JavascriptInterface public void masukGoogle(String klien, String nonce) {
        utama.post(() -> MasukGoogle.mulai(layar, klien, nonce, new MasukGoogle.Hasil() {
            @Override public void oke(String token, String email) { balas("token", token, "email", email); }
            @Override public void gagal(String kode, String rinci) { balas("gagal", kode, "rinci", rinci); }
            private void balas(String a, String x, String b, String y) {
                try { layar.jalankan("window.__google&&__google(" + new JSONObject().put(a, x).put(b, y) + ")"); } catch (JSONException e) { throw new IllegalStateException(e); }
            }
        }));
    }

    // ---- suara bahasa Inggris, lihat src/bicara.js ----
    final Suara suara;
    @JavascriptInterface public void siapkanSuara() { utama.post(suara::siapkan); }
    @JavascriptInterface public void bicara(String teks) { utama.post(() -> suara.ucap(teks)); }
    @JavascriptInterface public void diamSuara() { utama.post(suara::diam); }
    @JavascriptInterface public void pasangSuara() { utama.post(suara::pasang); }

    void tutupSemua() { sesudahIzin = null; siaran(false); latar(wifi::tutup); nearby.tutup(); }

    // Urutan buat/cari/tutup harus terjaga, jadi satu utas saja.
    private final java.util.concurrent.ExecutorService pekerja = java.util.concurrent.Executors.newSingleThreadExecutor();
    private void latar(Runnable r) { pekerja.execute(r); }
    private void siaran(boolean ya) { if (kunciSiar == null) return; if (ya) kunciSiar.acquire(); else if (kunciSiar.isHeld()) kunciSiar.release(); }

    static String ringkas(String info) {
        try { JSONObject o = new JSONObject(info); return o.optString("ruang") + "\n" + o.optString("nama") + "\n" + o.optString("map"); } catch (JSONException e) { return ""; }
    }
    static String urai(String ringkas) throws JSONException {
        String[] a = ringkas.split("\n", 3);
        return new JSONObject().put("ruang", a[0]).put("nama", a.length > 1 ? a[1] : "").put("map", a.length > 2 ? a[2] : "").toString();
    }

    // ---- ke game. Dikumpulkan dulu supaya puluhan pesan per detik cukup sekali panggil. ----
    private void lapor(String jenis, String a, String b) {
        List<String> l = new ArrayList<>();
        l.add(jenis); l.add(a); if (b != null) l.add(b);
        synchronized (this) {
            antre.put(new JSONArray(l));
            if (antre.length() > 1) return;
        }
        utama.post(() -> {
            JSONArray q;
            synchronized (this) { q = antre; antre = new JSONArray(); }
            layar.jalankan("window.__jala&&__jala(" + q + ")");
        });
    }
    @Override public void ketemu(String id, String info) {
        try { lapor("ketemu", id, id.startsWith("n:") ? urai(info) : info); } catch (JSONException e) { /* bukan ruang DuniaKu */ }
    }
    @Override public void hilang(String id) { lapor("hilang", id, null); }
    @Override public void sambung(String id) { lapor("sambung", id, null); }
    @Override public void gagal(String id) { lapor("gagal", id, null); }
    @Override public void terputus(String id) { lapor("putus", id, null); }
    @Override public void pesan(String id, String teks) { lapor("pesan", id, teks); }
    @Override public void kabar(String kode) { lapor("kabar", kode, null); }
}
