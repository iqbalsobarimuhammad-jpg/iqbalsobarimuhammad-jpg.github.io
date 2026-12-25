package id.duniaku.game;

import java.io.OutputStream;
import java.net.*;
import java.util.*;
import java.util.concurrent.*;

/** Tes jalur WiFi dengan soket sungguhan. Jalankan: android/uji/jalan.sh */
public class UjiWifi {
    static class HP implements Jala {
        final BlockingQueue<String> k = new LinkedBlockingQueue<>();
        final JalaWifi w = new JalaWifi(this, new JalaWifi.Pengikat() { public void ikat(Socket s) { } public void ikat(DatagramSocket s) { } }, 45999);
        public void ketemu(String i, String n) { k.add("ketemu " + i + " " + n); }
        public void hilang(String i) { k.add("hilang " + i); }
        public void sambung(String i) { k.add("sambung " + i); }
        public void gagal(String i) { k.add("gagal " + i); }
        public void terputus(String i) { k.add("putus " + i); }
        public void pesan(String i, String t) { k.add("pesan " + i + " " + t); }
        public void kabar(String c) { k.add("kabar " + c); }
        String tunggu(String awal, int detik) throws Exception {
            long b = System.nanoTime() + detik * 1_000_000_000L;
            while (true) { String s = k.poll(Math.max(1, b - System.nanoTime()), TimeUnit.NANOSECONDS); if (s == null) throw new AssertionError("tidak datang: " + awal); if (s.startsWith(awal)) return s; }
        }
        String id(String awal, int d) throws Exception { return tunggu(awal, d).split(" ")[1]; }
    }
    static void cek(boolean b, String n) { if (!b) throw new AssertionError(n); System.out.println("ok   " + n); }

    public static void main(String[] a) throws Exception {
        HP tuan = new HP(), t1 = new HP(), t2 = new HP();
        t1.w.cari(); t2.w.cari();
        tuan.w.buat("{\"ruang\":\"x1\",\"nama\":\"Budi é\"}");
        String r1 = t1.tunggu("ketemu", 4), r2 = t2.tunggu("ketemu", 4); cek(r1.endsWith("{\"ruang\":\"x1\",\"nama\":\"Budi é\"}"), "ruang ditemukan lewat siaran");
        tuan.w.ubah("{\"ruang\":\"x1\",\"map\":\"Balapan\"}"); cek(t1.tunggu("ketemu", 4).contains("Balapan"), "info ruang diperbarui");
        t1.w.sambung(r1.split(" ")[1]); String s1 = t1.id("sambung", 3), h1 = tuan.id("sambung", 3);
        t2.w.sambung(r2.split(" ")[1]); String s2 = t2.id("sambung", 3), h2 = tuan.id("sambung", 3); cek(!h1.equals(h2), "dua tamu tersambung");
        StringBuilder besar = new StringBuilder(); Random acak = new Random(1); while (besar.length() < 600_000) besar.append((char) ('a' + acak.nextInt(26))); besar.append("é☃");
        tuan.w.kirim(h1, besar.toString()); for (int i = 0; i < 500; i++) tuan.w.kirim(h1, "n" + i);
        cek(t1.tunggu("pesan", 5).equals("pesan " + s1 + " " + besar), "map besar utuh"); boolean urut = true; for (int i = 0; i < 500; i++) urut &= t1.tunggu("pesan", 5).endsWith(" n" + i); cek(urut, "500 pesan datang berurutan");
        long t = System.nanoTime(); for (int i = 0; i < 200; i++) { t2.w.kirim(s2, "p"); tuan.tunggu("pesan " + h2, 3); tuan.w.kirim(h2, "q"); t2.tunggu("pesan", 3); }
        System.out.printf("     bolak-balik rata-rata %.2f ms%n", (System.nanoTime() - t) / 2e8);
        String port = r1.split(" ")[1]; port = port.substring(port.indexOf('|') + 1);
        try (Socket s = new Socket("127.0.0.1", Integer.parseInt(port))) { s.getOutputStream().write("GET / HTTP/1.1\r\n\r\n".getBytes()); String g = tuan.id("sambung", 3); cek(tuan.id("putus", 3).equals(g), "tamu asing yang bukan DuniaKu diputus"); }
        try (DatagramSocket d = new DatagramSocket()) { byte[] b = new byte[200]; new Random(2).nextBytes(b); d.send(new DatagramPacket(b, 200, InetAddress.getLoopbackAddress(), 45999)); }
        Thread.sleep(6000); tuan.w.kirim(h1, "masih"); cek(t1.tunggu("pesan", 2).endsWith("masih"), "sambungan diam tetap hidup");
        t1.w.putus(s1); cek(tuan.id("putus", 3).equals(h1), "tamu keluar diketahui tuan rumah");
        tuan.w.tutup(); cek(t2.id("putus", 3).equals(s2), "ruang ditutup diketahui tamu"); t2.tunggu("hilang", 8); cek(true, "ruang yang tutup hilang dari daftar");
        t2.w.sambung(r2.split(" ")[1]); t2.tunggu("gagal", 7); cek(true, "menyambung ke ruang mati dilaporkan gagal");
        tuan.w.buat("{}"); tuan.w.buat("{}"); tuan.w.tutup(); cek(true, "buat ulang aman"); System.out.println("Semua lolos."); System.exit(0);
    }
}
