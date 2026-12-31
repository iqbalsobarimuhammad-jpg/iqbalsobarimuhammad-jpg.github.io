#!/usr/bin/env python3
"""Naskah cerita (teks biasa di naskah/*.txt) -> berkas data game.
  python3 alat/naskah.py            naskah/dasar.txt -> aset/cerita/dasar.json ; sisanya -> aset/cerita/kisah.json
Naskah selain dasar.txt dan kisah.json tidak ikut repo yang terbuka.

  @var / @tokoh id / @barang id / @jadwal id / @adegan id / @dialog id / @pesan id / @agenda id / @obrol id
Percakapan:
  darma: Berapa semuanya, Dik?          kamu: = tokoh utama       darma(sedih): = raut muka
  * Saya catat ya, Pak. {utang=catat, nama+2}      pilihan; baris menjorok di bawahnya = lanjutan pilihan itu
      darma: Iya, catat aja.
  ? utang==catat                        baris menjorok di bawahnya hanya kalau syaratnya benar
  #nama   -> nama   -> selesai          penanda dan loncatan
"""
import json, re, sys, pathlib
AKAR = pathlib.Path(__file__).resolve().parent.parent
HARI = {n: i for i, n in enumerate(["sen", "sel", "rab", "kam", "jum", "sab", "min"])}

def nilai(t):
    t = t.strip()
    if t in ("ya", "tidak") and False: return t
    if re.fullmatch(r"-?\d+", t): return int(t)
    if re.fullmatch(r"-?\d*\.\d+", t): return float(t)
    if t == '""' or t == "kosong": return ""
    return t.strip('"')

def syarat(t):
    R = []
    for s in filter(None, (x.strip() for x in t.split(","))):
        m = re.fullmatch(r"(!?)(sudah:\w+)", s)
        if m: R.append([m[2], "==", m[1] == ""]); continue
        m = re.fullmatch(r"([\w:]+)\s+di\s+(.+)", s)
        if m: R.append([m[1], "in", [nilai(x) for x in m[2].split("|")]]); continue
        m = re.fullmatch(r"([\w:]+)\s*(==|!=|>=|<=)\s*(.*)", s)
        if not m: raise SystemExit("syarat tidak terbaca: " + s)
        R.append([m[1], m[2], nilai(m[3])])
    return R

def ubahan(t):
    R = {}
    for s in filter(None, (x.strip() for x in t.split(","))):
        m = re.fullmatch(r"(\w+)([+-])([\d.]+)", s)
        if m: R["+" + m[1]] = nilai(m[3]) * (1 if m[2] == "+" else -1); continue
        m = re.fullmatch(r"(\w+)=(.*)", s)
        if not m: raise SystemExit("ubahan tidak terbaca: " + s)
        R[m[1]] = nilai(m[2])
    return R

def petik(t):   # pisahkan {ubahan} di ujung baris
    m = re.fullmatch(r"(.*?)\s*\{([^{}]*[=+-][^{}]*)\}", t)
    return (m[1].strip(), ubahan(m[2])) if m else (t.strip(), None)

def pohon(B):   # [(jorok, teks)] -> [(teks, [anak])]
    R = []
    while B:
        j, t = B.pop(0); A = []
        while B and B[0][0] > j: A.append(B.pop(0))
        R.append((t, pohon(A)))
    return R

class Percakapan:
    def __init__(s, nama): s.G = []; s.n = 0; s.nama = nama
    def label(s): s.n += 1; return "_%d" % s.n
    def tulis(s, P, akhir, syr=None):
        """P = pohon baris; akhir = tujuan sesudah habis ('' = simpul berikutnya)."""
        i = 0; tunda = None   # tunda: nama label yang harus ditempel di simpul berikutnya
        def tambah(x):
            if syr: x["if"] = syr + x.get("if", [])
            s.G.append(x)
        mulai = len(s.G)
        while i < len(P):
            t, A = P[i]
            if t.startswith("#"): s.tanda(t[1:].strip()); i += 1; continue
            if t.startswith("->"):
                ke = t[2:].strip(); ke = "fin" if ke == "selesai" else ke
                if not s.G or len(s.G) == mulai: raise SystemExit(s.nama + ": loncatan tanpa baris: " + t)
                s.G[-1]["ke"] = ke; s.G[-1]["_loncat"] = True; i += 1; continue
            if t.startswith("?"):
                l = s.label(); k = len(s.G); s.tulis(A, l, None); c = syarat(t[1:]); s.G[k]["if"] = c + s.G[k].get("if", []); s.G[k]["lw"] = l; s.tanda(l); i += 1; continue
            if t.startswith("*"):
                pil = []; l = s.label(); cab = []
                while i < len(P) and P[i][0].startswith("*"):
                    q, anak = P[i]; q = q[1:].strip(); m = re.match(r"\[(.*?)\]\s*", q); c = None
                    if m: c = syarat(m[1]); q = q[m.end():]
                    q, st = petik(q); x = {"t": q}
                    if c: x["if"] = c
                    if st: x["set"] = st
                    if anak and anak[0][0].startswith("->"): k = anak[0][0][2:].strip(); x["ke"] = "fin" if k == "selesai" else k
                    elif anak: x["ke"] = s.label(); cab.append((x["ke"], anak))
                    else: x["ke"] = l
                    pil.append(x); i += 1
                if s.G and "p" not in s.G[-1] and "ke" not in s.G[-1] and len(s.G) > mulai and "if" not in s.G[-1]: s.G[-1]["p"] = pil   # pilihan menempel ke kalimat sebelumnya
                else: tambah({"s": "dika", "t": "", "p": pil})
                for a, anak in cab: s.tanda(a); s.tulis(anak, l)
                s.tanda(l); continue
            lc = re.search(r"\s->\s*(\w+)$", t); t = t[:lc.start()] if lc else t; t, st = petik(t); m = re.match(r"(\w+)(?:\((\w+)\))?:\s*(.*)", t)
            if not m: raise SystemExit("%s: baris tidak terbaca: %s" % (s.nama, t))
            x = {"s": "dika" if m[1] == "kamu" else m[1], "t": m[3]}
            if m[2]: x["m"] = m[2]
            if st: x["set"] = st
            tambah(x); i += 1
            if lc: x["ke"] = "fin" if lc[1] == "selesai" else lc[1]
        if akhir and len(s.G) > mulai and "p" not in s.G[-1] and "ke" not in s.G[-1]: s.G[-1]["ke"] = akhir
    def tanda(s, l): s.__dict__.setdefault("T", {}).setdefault(len(s.G), []).append(l)
    def jadi(s):
        T = s.__dict__.get("T", {}); ganti = {}
        for i, L in T.items():
            if i >= len(s.G):
                for l in L: ganti[l] = "fin"
            else:
                s.G[i]["id"] = L[0]
                for l in L[1:]: ganti[l] = L[0]
        for x in s.G:
            x.pop("_loncat", None)
            for y in [x] + x.get("p", []):
                for k in ("ke", "lw"):
                    if y.get(k) in ganti: y[k] = ganti[y[k]]
        pakai = {y.get(k) for x in s.G for y in [x] + x.get("p", []) for k in ("ke", "lw")}
        for x in s.G:
            if x.get("id") not in pakai: x.pop("id", None)
        return s.G

def percakapan(nama, B): p = Percakapan(nama); p.tulis(pohon(B), ""); return p.jadi()

def jam(t): a, b = t.split("-"); return [float(a), float(b)]
def hari(t):
    R = []
    for s in t.lower().split("|"):
        a = [HARI[x.strip()[:3]] for x in s.split("-")]; R += range(a[0], a[-1] + 1)
    return R
def tempat(t):
    t = t.strip()
    if t.startswith("["): return [float(x) for x in t[1:-1].split(",")]
    return t.split(".")

def blok(teks):
    R = []
    for n, l in enumerate(teks.splitlines(), 1):
        if l.strip().startswith("//") or not l.strip(): continue
        if l.startswith("@"): k = l[1:].split(None, 1); R.append((k[0], k[1].strip() if len(k) > 1 else "", [])); continue
        R[-1][2].append((len(l) - len(l.lstrip(" ")), l.strip()))
    return R

def baca(berkas, D):
    D["_asal"] = berkas.stem
    for j, id_, B in blok(berkas.read_text()):
        di = "%s @%s %s" % (berkas.name, j, id_)
        try: _satu(D, j, id_, B)
        except (KeyError, ValueError, IndexError) as e: raise SystemExit("%s: %r" % (di, e))

def bagian(B):   # "kunci: isi" lalu bagian "kunci:" yang isinya menjorok
    H = {}; i = 0
    while i < len(B):
        j, t = B[i]; k, _, v = t.partition(":"); k = k.strip(); i += 1; A = []
        while i < len(B) and B[i][0] > j: A.append(B[i]); i += 1
        if k in H: raise ValueError("bagian dobel " + k)
        H[k] = (v.strip(), A)
    return H

def _satu(D, j, id_, B):
    if j == "var":
        for _, t in B: k, v = t.split("=", 1); v = v.strip(); D["var"][k.strip()] = json.loads(v) if v[:1] in "{[\"" else nilai(v)
    elif j == "tokoh": D["tokoh"][id_] = json.loads(" ".join(t for _, t in B))
    elif j == "barang": n, h = B[0][1].split("|"); D["barang"][id_] = [n.strip(), int(h)]
    elif j == "jadwal":
        for _, t in B:
            p = [x.strip() for x in t.split("|")] if "[" in t or "|" in t else [t]; e = {"di": tempat(p[0])}
            if len(p) > 1 and p[1]: e["jam"] = jam(p[1])
            if len(p) > 2 and p[2]: e["hari"] = hari(p[2].replace("+", "|"))
            if len(p) > 3 and p[3]: e["if"] = syarat("|".join(p[3:]))
            D["jadwal"].setdefault(id_, []).append(e)
    elif j == "dialog": D["dialog"][id_] = percakapan(id_, B)
    elif j == "obrol":
        L = D["obrol"].setdefault(id_, []); kini = []
        def tutup():
            nonlocal kini
            if not kini: return
            e = {}; 
            if kini[0][1].startswith("?") and (len(kini) < 2 or kini[1][0] <= kini[0][0]): e["if"] = syarat(kini.pop(0)[1][1:])
            e["id"] = "obrol_%s_%s_%d" % (D["_asal"], id_, len(L)); D["dialog"][e["id"]] = percakapan(e["id"], kini); L.append(e); kini = []
        for b in B:
            if b[1] == "--": tutup()
            else: kini.append(b)
        tutup()
    elif j == "adegan":
        H = bagian(B); a = {"id": id_, "cara": H.pop("cara")[0]}; p = {}
        for k, (v, A) in H.items():
            if k == "if": a["if"] = syarat(v)
            elif k == "jam": a["jam"] = jam(v)
            elif k == "hari": a["hari"] = hari(v)
            elif k == "di": a["di"] = tempat(v)
            elif k in ("urut", "ulang", "waktu", "bayar", "peluang", "habis"): a[k] = nilai(v)
            elif k == "minta": p = {x.split("=")[0]: int(x.split("=")[1]) for x in v.split()}
            elif k == "order": a["order"] = json.loads(v)
            elif k == "telat": a["telat"] = ubahan(v)
            elif k == "langkah": a["langkah"] = [json.loads(t) for _, t in A]
            elif k == "dialog": D["dialog"][id_] = percakapan(id_, A)
            elif k == "akhir": D["dialog"][id_ + "_akhir"] = percakapan(id_ + "_akhir", A)
            elif k in ("siapa", "teman", "label", "diam"): a[k] = v
            else: raise ValueError("kunci adegan tak dikenal " + k)
        s = {k: a[k] for k in ("siapa", "teman") if k in a}
        if "langkah" not in a:
            if a["cara"] == "toko" and p: l = {"j": "layani", "minta": p, "bayar": a.pop("bayar"), "id": id_, "akhir": id_ + "_akhir", **s}
            elif a["cara"] == "toko" and "teman" in a: l = {"j": "datang", "id": id_, **s}
            elif a["cara"] == "toko": l = {"j": "layani", "minta": {}, "bayar": 0, "id": id_, **s}
            else: l = {"j": "dialog", "id": id_, **s}
            if a.pop("diam", ""): l["diam"] = True
            a["langkah"] = [l]
        D["adegan"].append(a)
    elif j == "pesan":
        H = bagian(B); m = {"id": id_, "dari": H.pop("dari")[0], "isi": [t for _, t in H.pop("isi")[1]]}
        for k, (v, A) in H.items():
            if k == "if": m["if"] = syarat(v)
            elif k == "jam": m["jam"] = jam(v)
            elif k == "hari": m["hari"] = hari(v)
            elif k in ("habis", "urut", "ulang"): m[k] = nilai(v)
            elif k == "set": m["set"] = ubahan(v)
            elif k == "telat": m["telat"] = {"set": ubahan(v), "isi": [t for _, t in A]}
            elif k == "balas":
                m["balas"] = []
                for t, anak in pohon(list(A)):
                    t = t[1:].strip(); c = None; q = re.match(r"\[(.*?)\]\s*", t)
                    if q: c = syarat(q[1]); t = t[q.end():]
                    t, st = petik(t); b = {"t": t, "jawab": [x for x, _ in anak]}
                    if c: b["if"] = c
                    if st: b["set"] = st
                    m["balas"].append(b)
            else: raise ValueError("kunci pesan tak dikenal " + k)
        D["pesan"].append(m)
    elif j == "agenda":
        H = bagian(B); D["agenda"].append({"id": id_, "judul": H["judul"][0], "kapan": H["kapan"][0], "if": syarat(H["if"][0]), **({"di": tempat(H["di"][0])} if "di" in H else {})})
    elif j == "ending":
        H = bagian(B); e = {"id": id_, "judul": H["judul"][0], "syarat": syarat(H["if"][0]), "tempat": H["di"][0], "jam": float(H["jam"][0]), "naskah": [t for _, t in H["isi"][1]]}
        if "peran" in H: e["peran"] = H["peran"][0]
        if "harian" in H: e["harian"] = int(H["harian"][0])
        D["takdir"].append(e)
    else: raise ValueError("bagian tak dikenal")

def kosong(): return {"var": {}, "tokoh": {}, "barang": {}, "jadwal": {}, "adegan": [], "dialog": {}, "pesan": [], "agenda": [], "obrol": {}, "takdir": []}
if __name__ == "__main__":
    N = AKAR / "naskah"; R = AKAR / "aset/cerita"
    d = kosong(); baca(N / "dasar.txt", d); d.pop("_asal"); (R / "dasar.json").write_text(json.dumps(d, ensure_ascii=False, indent=1) + "\n")
    k = kosong(); L = sorted(p for p in N.glob("*.txt") if p.name != "dasar.txt")
    for p in L: baca(p, k)
    k.pop("_asal", 0)
    if L: (R / "kisah.json").write_text(json.dumps(k, ensure_ascii=False, separators=(",", ":")) + "\n")
    for n, x in (("dasar", d), ("kisah", k)): print(n, {a: len(b) for a, b in x.items()}, "baris bicara", sum(len(g) for g in x["dialog"].values()))
