package id.duniaku.game;

import java.io.BufferedInputStream;
import java.io.BufferedOutputStream;
import java.io.DataInputStream;
import java.io.DataOutputStream;
import java.io.IOException;
import java.net.DatagramPacket;
import java.net.DatagramSocket;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.InterfaceAddress;
import java.net.NetworkInterface;
import java.net.ServerSocket;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * Main bareng lewat WiFi atau hotspot yang sama, tanpa internet dan tanpa Google Play.
 * Mencari ruang: tamu berteriak lewat UDP, tuan rumah menjawab. Data: TCP, tiap pesan diawali panjangnya.
 * Sengaja tanpa kelas Android supaya bisa dites di komputer (lihat android/uji).
 */
final class JalaWifi {
    /** Di Android: arahkan soket ke WiFi, bukan ke data seluler. */
    interface Pengikat {
        void ikat(Socket s) throws IOException;
        void ikat(DatagramSocket s) throws IOException;
    }

    static final int PORT_CARI = 45871;
    private static final byte[] TANYA = "DUNIAKU?1".getBytes(StandardCharsets.US_ASCII);
    private static final String JAWAB = "DUNIAKU!";
    private static final int MAKS_PESAN = 2 << 20, MAKS_TAMU = 12, DENYUT = 2000, SABAR = 9000;

    private final Jala on;
    private final Pengikat pengikat;
    private final int portCari;
    private final Map<String, Kabel> kabel = new ConcurrentHashMap<>();
    private final AtomicInteger nomor = new AtomicInteger();
    private volatile String info;
    private volatile ServerSocket pintu;
    private volatile DatagramSocket telinga, mulut;

    JalaWifi(Jala on, Pengikat pengikat, int portCari) {
        this.on = on;
        this.pengikat = pengikat;
        this.portCari = portCari;
    }

    private static void jalan(String nama, Runnable r) {
        Thread t = new Thread(r, nama);
        t.setDaemon(true);
        t.start();
    }

    // ---- tuan rumah ----
    synchronized void buat(String infoRuang) throws IOException {
        tutup();
        info = infoRuang;
        ServerSocket p = new ServerSocket();
        p.setReuseAddress(true);
        p.bind(new InetSocketAddress(0));
        pintu = p;
        jalan("dk-pintu", () -> {
            while (!p.isClosed()) {
                try {
                    Socket s = p.accept();
                    if (kabel.size() >= MAKS_TAMU) { s.close(); continue; }
                    pasang("w:tamu" + nomor.incrementAndGet(), s);
                } catch (IOException e) { if (p.isClosed()) return; }
            }
        });
        DatagramSocket d = new DatagramSocket(null);
        d.setReuseAddress(true);
        d.bind(new InetSocketAddress(portCari));
        try { pengikat.ikat(d); } catch (IOException e) { /* lihat cari() */ } // balasan jangan lewat data seluler
        telinga = d;
        jalan("dk-telinga", () -> {
            byte[] b = new byte[256];
            while (!d.isClosed()) {
                try {
                    DatagramPacket q = new DatagramPacket(b, b.length);
                    d.receive(q);
                    String i = info;
                    if (i == null || !Arrays.equals(Arrays.copyOf(b, q.getLength()), TANYA)) continue;
                    byte[] j = (JAWAB + p.getLocalPort() + " " + i).getBytes(StandardCharsets.UTF_8);
                    d.send(new DatagramPacket(j, j.length, q.getSocketAddress()));
                } catch (IOException e) { if (d.isClosed()) return; }
            }
        });
    }

    void ubah(String infoRuang) { if (info != null) info = infoRuang; }

    // ---- tamu ----
    synchronized void cari() throws IOException {
        berhentiCari();
        DatagramSocket d = new DatagramSocket();
        d.setBroadcast(true);
        d.setSoTimeout(1000);
        try { pengikat.ikat(d); } catch (IOException e) { /* tanpa WiFi: coba saja lewat jalur biasa (HP ini mungkin yang jadi hotspot) */ }
        mulut = d;
        jalan("dk-cari", () -> {
            Map<String, Long> terlihat = new ConcurrentHashMap<>();
            Map<String, String> isi = new ConcurrentHashMap<>();
            long teriak = 0;
            byte[] b = new byte[2048];
            while (!d.isClosed()) {
                long kini = System.nanoTime() / 1_000_000;
                if (kini - teriak >= 1000 || teriak == 0) {
                    teriak = kini;
                    for (InetAddress a : alamatSiar()) {
                        try { d.send(new DatagramPacket(TANYA, TANYA.length, a, portCari)); } catch (IOException e) { /* jaringan ini tidak bisa, coba yang lain */ }
                    }
                }
                try {
                    DatagramPacket q = new DatagramPacket(b, b.length);
                    d.receive(q);
                    String s = new String(b, 0, q.getLength(), StandardCharsets.UTF_8);
                    int spasi = s.indexOf(' ');
                    if (s.startsWith(JAWAB) && spasi > 0) {
                        int port = Integer.parseInt(s.substring(JAWAB.length(), spasi));
                        String id = "w:" + q.getAddress().getHostAddress() + "|" + port, i = s.substring(spasi + 1);
                        terlihat.put(id, kini);
                        if (!i.equals(isi.put(id, i))) on.ketemu(id, i);
                    }
                } catch (NumberFormatException e) { /* bukan jawaban kita */
                } catch (IOException e) { if (d.isClosed()) return; }
                for (Map.Entry<String, Long> t : terlihat.entrySet()) {
                    if (kini - t.getValue() > 5000) { terlihat.remove(t.getKey()); isi.remove(t.getKey()); on.hilang(t.getKey()); }
                }
            }
        });
    }

    synchronized void berhentiCari() { DatagramSocket d = mulut; mulut = null; if (d != null) d.close(); }

    void sambung(String id) {
        jalan("dk-sambung", () -> {
            Socket s = new Socket();
            try {
                int g = id.lastIndexOf('|');
                try { pengikat.ikat(s); } catch (IOException e) { /* lihat cari() */ }
                s.connect(new InetSocketAddress(InetAddress.getByName(id.substring(2, g)), Integer.parseInt(id.substring(g + 1))), 5000);
                pasang(id, s);
            } catch (IOException | RuntimeException e) {
                try { s.close(); } catch (IOException x) { /* sudah tertutup */ }
                on.gagal(id);
            }
        });
    }

    // ---- dua-duanya ----
    void kirim(String id, String teks) { Kabel k = kabel.get(id); if (k != null) k.antre.offer(teks.getBytes(StandardCharsets.UTF_8)); }

    void putus(String id) { Kabel k = kabel.remove(id); if (k != null) k.selesai(); }

    synchronized void tutup() {
        berhentiCari();
        info = null;
        if (pintu != null) try { pintu.close(); } catch (IOException e) { /* sudah tertutup */ }
        if (telinga != null) telinga.close();
        pintu = null;
        telinga = null;
        for (String id : new ArrayList<>(kabel.keySet())) putus(id);
    }

    private void pasang(String id, Socket s) throws IOException {
        s.setTcpNoDelay(true);
        s.setSoTimeout(SABAR);
        Kabel k = new Kabel(id, s);
        kabel.put(id, k);
        on.sambung(id);
        jalan("dk-tulis", k::tulis);
        jalan("dk-baca", k::baca);
    }

    private final class Kabel {
        final String id;
        final Socket s;
        final LinkedBlockingQueue<byte[]> antre = new LinkedBlockingQueue<>();

        Kabel(String id, Socket s) { this.id = id; this.s = s; }

        void selesai() { try { s.close(); } catch (IOException e) { /* sudah tertutup */ } }

        /** Putus karena jaringan atau lawan, bukan karena kita yang menutup. */
        void lepas() { selesai(); if (kabel.remove(id, this)) on.terputus(id); }

        void tulis() {
            try {
                DataOutputStream o = new DataOutputStream(new BufferedOutputStream(s.getOutputStream()));
                while (!s.isClosed()) {
                    byte[] b = antre.poll(DENYUT, TimeUnit.MILLISECONDS);
                    if (b == null) o.writeInt(0); // tanda masih hidup
                    while (b != null) { if (b.length > 0) { o.writeInt(b.length); o.write(b); } b = antre.poll(); }
                    o.flush();
                }
            } catch (IOException e) { lepas(); } catch (InterruptedException e) { lepas(); }
        }

        void baca() {
            try {
                DataInputStream i = new DataInputStream(new BufferedInputStream(s.getInputStream()));
                while (true) {
                    int n = i.readInt();
                    if (n < 0 || n > MAKS_PESAN) throw new IOException("bukan DuniaKu");
                    if (n == 0) continue;
                    byte[] b = new byte[n];
                    i.readFully(b);
                    on.pesan(id, new String(b, StandardCharsets.UTF_8));
                }
            } catch (IOException e) { lepas(); }
        }
    }

    private static List<InetAddress> alamatSiar() {
        List<InetAddress> l = new ArrayList<>();
        try {
            l.add(InetAddress.getByAddress(new byte[] {-1, -1, -1, -1}));
            for (NetworkInterface n : Collections.list(NetworkInterface.getNetworkInterfaces())) {
                if (!n.isUp()) continue;
                for (InterfaceAddress a : n.getInterfaceAddresses()) if (a.getBroadcast() != null) l.add(a.getBroadcast());
            }
        } catch (IOException e) { /* pakai yang sudah ada */ }
        return l;
    }
}
