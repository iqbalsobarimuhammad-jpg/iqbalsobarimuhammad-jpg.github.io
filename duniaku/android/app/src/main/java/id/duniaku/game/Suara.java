package id.duniaku.game;

import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.os.Handler;
import android.os.Looper;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.speech.tts.Voice;
import android.util.Log;
import java.util.Collections;
import java.util.List;
import java.util.Locale;
import java.util.Set;

/**
 * Membacakan bahasa Inggris dengan mesin suara bawaan HP, tanpa internet.
 * Keadaannya dikirim ke window.__bicara: siap, kurang (suara Inggris belum terpasang), tidak (tidak ada mesin suara), atau gagal.
 */
final class Suara {
    private final LayarUtama layar;
    private final Handler antre = new Handler(Looper.getMainLooper());
    private TextToSpeech mesin;
    private boolean hidup;
    private boolean lengkap;
    private boolean dipakai; // baru dinyalakan saat ada pelajaran bahasa Inggris
    private String tunda;
    private boolean diulang;
    private String paket; // mesin yang sedang dipakai

    Suara(LayarUtama layar) { this.layar = layar; }

    void siapkan() {
        dipakai = true;
        if (mesin != null) { if (hidup) periksa(); return; }
        nyalakan(null);
    }

    /** nama: mesin tertentu, atau null untuk mesin bawaan HP. */
    private void nyalakan(String nama) {
        final TextToSpeech[] ini = new TextToSpeech[1];
        // Jawabannya bisa datang sebelum konstruktor selesai (misalnya HP tanpa mesin suara bawaan), jadi selalu
        // diantrekan; runOnUiThread tidak cukup karena langsung berjalan kalau sudah di utas layar.
        ini[0] = new TextToSpeech(layar, s -> antre.post(() -> { if (mesin == ini[0] && mesin != null) jadi(s, nama); }), nama);
        mesin = ini[0];
    }

    private void jadi(int hasil, String nama) {
        if (hasil != TextToSpeech.SUCCESS) {
            // Android hanya otomatis memilih mesin bawaan pabrik; yang dipasang dari Play Store dicoba sendiri di sini.
            List<TextToSpeech.EngineInfo> lain = nama == null ? mesin.getEngines() : Collections.<TextToSpeech.EngineInfo>emptyList();
            buang();
            if (lain.isEmpty()) kabar("tidak"); else nyalakan(lain.get(0).name);
            return;
        }
        hidup = true;
        paket = nama != null ? nama : mesin.getDefaultEngine();
        mesin.setSpeechRate(0.8f);
        mesin.setOnUtteranceProgressListener(new UtteranceProgressListener() {
            @Override public void onStart(String id) { }
            @Override public void onDone(String id) { }
            @Override public void onError(String id) { layar.runOnUiThread(() -> { lengkap = false; kabar("gagal"); }); }
        });
        periksa();
        String t = tunda;
        tunda = null;
        if (t != null) ucap(t);
    }

    private void periksa() {
        lengkap = pilihSuara();
        kabar(lengkap ? "siap" : "kurang");
    }

    /** Suara Amerika yang sudah ada di HP didahulukan; suara yang butuh internet tidak dihitung. */
    private boolean pilihSuara() {
        try {
            if (mesin.setLanguage(Locale.US) < TextToSpeech.LANG_AVAILABLE && mesin.setLanguage(Locale.UK) < TextToSpeech.LANG_AVAILABLE) return false;
            Set<Voice> semua = mesin.getVoices();
            if (semua == null || semua.isEmpty()) return true; // mesin lama tidak punya daftar suara
            Voice kini = mesin.getVoice();
            if (kini != null && nilai(kini) >= 0) return true;
            Voice baik = null;
            for (Voice v : semua) if (nilai(v) >= 0 && (baik == null || nilai(v) > nilai(baik))) baik = v;
            return baik != null && mesin.setVoice(baik) == TextToSpeech.SUCCESS;
        } catch (RuntimeException e) { // beberapa mesin suara bawaan pabrik bermasalah saat ditanya daftarnya
            Log.w("DuniaKu", "Suara", e);
            return mesin.isLanguageAvailable(Locale.US) >= TextToSpeech.LANG_AVAILABLE;
        }
    }

    private static int nilai(Voice v) {
        if (v.getLocale() == null || !(v.getLocale().getLanguage().equals("en") || v.getLocale().getLanguage().equals("eng")) || v.isNetworkConnectionRequired()) return -1;
        if (v.getFeatures() != null && v.getFeatures().contains(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED)) return -1;
        String n = v.getLocale().getCountry();
        return v.getQuality() + (n.equals("US") || n.equals("USA") ? 1000 : 0);
    }

    void ucap(String teks) {
        if (!hidup) { tunda = teks; siapkan(); return; }
        if (mesin.speak(teks, TextToSpeech.QUEUE_FLUSH, null, "kata") == TextToSpeech.SUCCESS) { diulang = false; return; }
        // Mesin suaranya bisa mati atau diperbarui saat game terbuka: sambungkan ulang sekali sebelum menyerah.
        if (diulang) { diulang = false; lengkap = false; kabar("gagal"); return; }
        diulang = true;
        buang();
        tunda = teks;
        siapkan();
    }

    void diam() { tunda = null; if (hidup) mesin.stop(); }

    /** Mesinnya ada: buka halaman pemasangan suaranya. Tidak ada: buka mesin suara Google di Play Store. Cadangannya pengaturan suara HP. */
    void pasang() {
        Intent data = new Intent(TextToSpeech.Engine.ACTION_INSTALL_TTS_DATA);
        if (hidup) data.setPackage(paket);
        Intent toko = new Intent(Intent.ACTION_VIEW, Uri.parse("market://details?id=com.google.android.tts"));
        Intent atur = new Intent("com.android.settings.TTS_SETTINGS");
        for (Intent i : hidup ? new Intent[] {data, atur} : new Intent[] {toko, atur}) {
            try { layar.startActivity(i); return; } catch (ActivityNotFoundException | SecurityException e) { Log.w("DuniaKu", "Suara", e); }
        }
    }

    /** Kembali ke game, mungkin sesudah memasang suara. Mesinnya dibuat ulang supaya daftar suaranya baru. */
    void periksaLagi() { if (dipakai && !lengkap) { buang(); siapkan(); } }

    void tutup() { buang(); }
    private void buang() { if (mesin != null) mesin.shutdown(); mesin = null; hidup = false; lengkap = false; }
    private void kabar(String s) { layar.jalankan("window.__bicara&&__bicara('" + s + "')"); }
}
