package id.duniaku.game;

import android.app.Activity;
import android.os.Bundle;
import android.os.CancellationSignal;
import androidx.credentials.Credential;
import androidx.credentials.CredentialManager;
import androidx.credentials.CredentialManagerCallback;
import androidx.credentials.CustomCredential;
import androidx.credentials.GetCredentialRequest;
import androidx.credentials.GetCredentialResponse;
import androidx.credentials.exceptions.GetCredentialCancellationException;
import androidx.credentials.exceptions.GetCredentialException;
import androidx.credentials.exceptions.GetCredentialProviderConfigurationException;
import androidx.credentials.exceptions.GetCredentialUnsupportedException;
import androidx.credentials.exceptions.NoCredentialException;
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption;
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential;

/** Jendela pilih akun Google. Hanya menghasilkan bukti "ini akun siapa"; tidak minta akses ke data Google apa pun. */
final class MasukGoogle {
    interface Hasil { void oke(String token, String email); void gagal(String kode, String rinci); }

    static void mulai(Activity layar, String klien, String nonce, Hasil h) {
        try {
            GetCredentialRequest minta = new GetCredentialRequest.Builder()
                .addCredentialOption(new GetSignInWithGoogleOption.Builder(klien).setNonce(nonce).build()).build();
            CredentialManager.create(layar).getCredentialAsync(layar, minta, new CancellationSignal(), r -> layar.runOnUiThread(r),
                new CredentialManagerCallback<GetCredentialResponse, GetCredentialException>() {
                    @Override public void onResult(GetCredentialResponse r) { baca(r.getCredential(), h); }
                    @Override public void onError(GetCredentialException e) { h.gagal(kode(e), rinci(e)); }
                });
        } catch (RuntimeException e) { h.gagal("lain", rinci(e)); }
    }

    private static void baca(Credential c, Hasil h) {
        if (!(c instanceof CustomCredential) || !GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL.equals(c.getType())) { h.gagal("lain", c.getType()); return; }
        try {
            Bundle b = c.getData();
            GoogleIdTokenCredential g = GoogleIdTokenCredential.createFrom(b);
            h.oke(g.getIdToken(), g.getId());
        } catch (RuntimeException e) { h.gagal("lain", rinci(e)); }
    }

    private static String kode(GetCredentialException e) {
        // Pendaftaran yang salah di Google Cloud juga dilaporkan sebagai "dibatalkan", dengan nomor di depan pesannya.
        if (e instanceof GetCredentialCancellationException) return rinci(e).matches("^\\[\\d+].*") && !rinci(e).startsWith("[16]") ? "lain" : "batal";
        if (e instanceof NoCredentialException) return "takada";
        if (e instanceof GetCredentialProviderConfigurationException || e instanceof GetCredentialUnsupportedException) return "layanan";
        return "lain";
    }

    private static String rinci(Exception e) {
        String s = String.valueOf(e.getMessage());
        return s.length() > 120 ? s.substring(0, 120) : s;
    }
}
