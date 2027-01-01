#!/bin/bash
# Uji izin Main Story dari ujung ke ujung: server tiruan + salinan proyek tanpa cerita.  WRANGLER=... alat/uji_izin.sh [awalan foto]
# EKSPOR=1: yang dijalankan hasil ekspor Android (isi yang sama dengan APK), bukan folder proyek
cd "$(dirname "$0")/.." || exit 1; A="$PWD"; T="$(mktemp -d)"; [ -d "$T" ] || exit 1; P="$T/p"; cp -rs "$A" "$P"; find "$P" -name "*tkk_*" -delete; rm -f "$P/aset/cerita/kisah.json"; python3 alat/paket.py 7 "$T/berkas" --uji
trap 'kill $S $(jobs -p) 2>/dev/null; rm -rf "${T:?}"' EXIT TERM INT
godot --headless --path . --check-only -s res://uji/uji_izin.gd 2>&1 | grep -A1 "Parse Error" && { rm -rf "$T"; exit 1; }
if [ -n "$EKSPOR" ]; then rm "$P/export_presets.cfg"; sed 's|uji/\*, ||' export_presets.cfg > "$P/export_presets.cfg"; godot --headless --path "$P" --export-pack Android "$T/isi.zip" > "$T/ekspor.txt" 2>&1; ls -l "$T/isi.zip" | cut -c20-60; unzip -l "$T/isi.zip" | grep -cE "tkk_|kisah.json"; mkdir "$T/kosong"; fi
export XDG_DATA_HOME="$T/data" TKP_SERVER=http://127.0.0.1:8795; main() { timeout 45 godot ${1:+--audio-driver Dummy} $([ -n "$F" ] || echo --headless) --resolution 1280x576 $([ -n "$EKSPOR" ] && echo --path "$T/kosong" --main-pack "$T/isi.zip" || echo --path "$P") res://utama.tscn -- ujiizin $2 $F 2>&1 | grep -E "^OK|GAGAL|SELESAI|SCRIPT ERROR|ERROR|at: |unduh \+"; }; F="$1"
server() { (cd server && exec node uji.mjs jaga "$T/berkas" ${1:-50}) > "$T/server.txt" 2>&1 & S=$!; for i in $(seq 80); do grep -q siap "$T/server.txt" && break; sleep .25; done; }
server 55; echo "== pasang"; main x pasang; curl -s "http://127.0.0.1:8796/putus?siapa=andi&status=tolak"; echo " == cabut (salinan)"; cp -r "$T/data" "$T/data2"; TKP_SERVER=http://127.0.0.1:1 main x lagi
echo "== cabut"; main x cabut; echo "== lepas"; main x lepas; kill $S 2>/dev/null; wait $S 2>/dev/null; rm -rf "$T"
