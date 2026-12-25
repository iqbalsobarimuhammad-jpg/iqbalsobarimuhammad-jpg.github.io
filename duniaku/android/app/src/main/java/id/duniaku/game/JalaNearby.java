package id.duniaku.game;

import android.content.Context;
import com.google.android.gms.common.ConnectionResult;
import com.google.android.gms.common.GoogleApiAvailability;
import com.google.android.gms.common.api.ApiException;
import com.google.android.gms.nearby.Nearby;
import com.google.android.gms.nearby.connection.AdvertisingOptions;
import com.google.android.gms.nearby.connection.ConnectionInfo;
import com.google.android.gms.nearby.connection.ConnectionLifecycleCallback;
import com.google.android.gms.nearby.connection.ConnectionResolution;
import com.google.android.gms.nearby.connection.ConnectionsClient;
import com.google.android.gms.nearby.connection.ConnectionsStatusCodes;
import com.google.android.gms.nearby.connection.DiscoveredEndpointInfo;
import com.google.android.gms.nearby.connection.DiscoveryOptions;
import com.google.android.gms.nearby.connection.EndpointDiscoveryCallback;
import com.google.android.gms.nearby.connection.Payload;
import com.google.android.gms.nearby.connection.PayloadCallback;
import com.google.android.gms.nearby.connection.PayloadTransferUpdate;
import com.google.android.gms.nearby.connection.Strategy;
import java.nio.charset.StandardCharsets;
import java.util.HashSet;
import java.util.Set;

/** Main bareng lewat Bluetooth dan WiFi langsung (Google Nearby Connections). Semua dipanggil dari utas utama. */
final class JalaNearby {
    private static final String LAYANAN = "id.duniaku.game";
    private final Jala on;
    private final Context konteks;
    private final ConnectionsClient klien;
    private final Set<String> tersambung = new HashSet<>();
    private boolean iklan;

    JalaNearby(Context c, Jala on) {
        this.on = on;
        konteks = c.getApplicationContext();
        klien = Nearby.getConnectionsClient(konteks);
    }

    private boolean bisa() {
        boolean ada = GoogleApiAvailability.getInstance().isGooglePlayServicesAvailable(konteks) == ConnectionResult.SUCCESS;
        if (!ada) on.kabar("tanpaLayanan");
        return ada;
    }

    private void gagal(Exception e) {
        int k = e instanceof ApiException ? ((ApiException) e).getStatusCode() : ConnectionsStatusCodes.STATUS_ERROR;
        android.util.Log.w("DuniaKu", "Nearby: " + ConnectionsStatusCodes.getStatusCodeString(k), e);
        if (k == ConnectionsStatusCodes.STATUS_ALREADY_ADVERTISING || k == ConnectionsStatusCodes.STATUS_ALREADY_DISCOVERING) return;
        if (k == ConnectionsStatusCodes.MISSING_SETTING_LOCATION_MUST_BE_ON) on.kabar("lokasi");
        else if (k >= 8026 && k <= 8039) on.kabar("izin");
        else on.kabar("radio");
    }

    /** Nama pengenal dibatasi Nearby, jadi dipadatkan: ruang, nama, map. */
    void buat(String ringkas) {
        if (!bisa()) return;
        iklan = true;
        klien.startAdvertising(ringkas, LAYANAN, siklus, new AdvertisingOptions.Builder().setStrategy(Strategy.P2P_STAR).build()).addOnFailureListener(this::gagal);
    }

    /** Info ruang ikut di nama pengenal, jadi iklannya dipasang ulang. Yang sudah tersambung tidak terganggu. */
    void ubah(String ringkas) { if (iklan) { klien.stopAdvertising(); buat(ringkas); } }

    void cari() {
        if (!bisa()) return;
        klien.startDiscovery(LAYANAN, new EndpointDiscoveryCallback() {
            @Override public void onEndpointFound(String id, DiscoveredEndpointInfo i) { on.ketemu("n:" + id, i.getEndpointName()); }
            @Override public void onEndpointLost(String id) { on.hilang("n:" + id); }
        }, new DiscoveryOptions.Builder().setStrategy(Strategy.P2P_STAR).build()).addOnFailureListener(this::gagal);
    }

    void berhentiCari() { klien.stopDiscovery(); }

    void sambung(String id, String nama) {
        klien.stopDiscovery(); // mencari sambil menyambung bikin sambungan sering gagal
        klien.requestConnection(nama, id, siklus).addOnFailureListener(e -> { gagal(e); on.gagal("n:" + id); });
    }

    void kirim(String id, String teks) {
        if (tersambung.contains(id)) klien.sendPayload(id, Payload.fromBytes(teks.getBytes(StandardCharsets.UTF_8)));
    }

    void putus(String id) { tersambung.remove(id); klien.disconnectFromEndpoint(id); }

    void tutup() {
        iklan = false;
        klien.stopAdvertising();
        klien.stopDiscovery();
        klien.stopAllEndpoints();
        tersambung.clear();
    }

    private final PayloadCallback muatan = new PayloadCallback() {
        @Override public void onPayloadReceived(String id, Payload p) {
            byte[] b = p.getType() == Payload.Type.BYTES ? p.asBytes() : null;
            if (b != null) on.pesan("n:" + id, new String(b, StandardCharsets.UTF_8));
        }
        @Override public void onPayloadTransferUpdate(String id, PayloadTransferUpdate u) { }
    };

    private final ConnectionLifecycleCallback siklus = new ConnectionLifecycleCallback() {
        // Sambungan radio langsung diterima; izin masuk ditanyakan ke tuan rumah di dalam game.
        @Override public void onConnectionInitiated(String id, ConnectionInfo i) { klien.acceptConnection(id, muatan).addOnFailureListener(JalaNearby.this::gagal); }
        @Override public void onConnectionResult(String id, ConnectionResolution r) {
            if (r.getStatus().isSuccess()) { tersambung.add(id); on.sambung("n:" + id); } else on.gagal("n:" + id);
        }
        @Override public void onDisconnected(String id) { if (tersambung.remove(id)) on.terputus("n:" + id); }
    };
}
