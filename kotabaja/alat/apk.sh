#!/bin/bash
# alat/apk.sh <kunci.properties> <keluaran.apk>   (kunci tetap di luar repo; sandi hanya lewat variabel lingkungan)
set -e; cd "$(dirname "$0")/.."; ambil() { grep "^$1=" "$K" | cut -d= -f2-; }; K="$1"; b=$(ambil berkas); case "$b" in /*) ;; *) b="$(dirname "$K")/$b";; esac
export GODOT_ANDROID_KEYSTORE_RELEASE_PATH="$b" GODOT_ANDROID_KEYSTORE_RELEASE_USER="$(ambil alias)" GODOT_ANDROID_KEYSTORE_RELEASE_PASSWORD="$(ambil sandi)"
godot --headless --path . --export-release Android "$2" 2>&1 | grep -E "ERROR|error|WARNING|not|tidak" | grep -v "$GODOT_ANDROID_KEYSTORE_RELEASE_PASSWORD" || true
# isi APK dimampatkan ulang, lalu disejajarkan dan ditandatangani lagi
BT="$(ls -d "${ANDROID_HOME:-/opt/android-sdk}"/build-tools/* | sort -V | tail -1)"; T="$(mktemp -d)"
python3 alat/rampingkan.py "$2" "$T/a.apk"; "$BT/zipalign" -f -P 16 4 "$T/a.apk" "$T/b.apk"
"$BT/apksigner" sign --ks "$GODOT_ANDROID_KEYSTORE_RELEASE_PATH" --ks-key-alias "$GODOT_ANDROID_KEYSTORE_RELEASE_USER" --ks-pass env:GODOT_ANDROID_KEYSTORE_RELEASE_PASSWORD --out "$2" "$T/b.apk" 2>&1 | grep -v "^Picked up" || true
rm -r "$T"; rm -f "$2.idsig"
