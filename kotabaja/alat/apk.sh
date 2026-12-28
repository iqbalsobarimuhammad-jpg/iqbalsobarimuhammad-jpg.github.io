#!/bin/bash
# alat/apk.sh <kunci.properties> <keluaran.apk>   (kunci tetap di luar repo; sandi hanya lewat variabel lingkungan)
set -e; cd "$(dirname "$0")/.."; ambil() { grep "^$1=" "$K" | cut -d= -f2-; }; K="$1"; b=$(ambil berkas); case "$b" in /*) ;; *) b="$(dirname "$K")/$b";; esac
export GODOT_ANDROID_KEYSTORE_RELEASE_PATH="$b" GODOT_ANDROID_KEYSTORE_RELEASE_USER="$(ambil alias)" GODOT_ANDROID_KEYSTORE_RELEASE_PASSWORD="$(ambil sandi)"
godot --headless --path . --export-release Android "$2" 2>&1 | grep -E "ERROR|error|WARNING|not|tidak" | grep -v "$GODOT_ANDROID_KEYSTORE_RELEASE_PASSWORD" || true
