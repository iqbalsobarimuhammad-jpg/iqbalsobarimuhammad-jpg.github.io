package id.warungcilik.game;

/** Kejadian dari sambungan antar HP, sama untuk jalur WiFi dan Nearby. id sudah berawalan "w:" atau "n:". */
interface Jala {
    void ketemu(String id, String info);
    void hilang(String id);
    void sambung(String id);
    void gagal(String id);
    void terputus(String id); // terputus oleh jaringan atau lawan
    void pesan(String id, String teks);
    void kabar(String kode);
}
