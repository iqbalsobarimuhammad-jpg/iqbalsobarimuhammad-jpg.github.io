#!/bin/sh
# Tes jalur WiFi di komputer: bash android/uji/jalan.sh
cd "$(dirname "$0")/.." || exit 1
d=$(mktemp -d) && javac -encoding UTF-8 -d "$d" app/src/main/java/id/warungcilik/game/Jala.java app/src/main/java/id/warungcilik/game/JalaWifi.java uji/UjiWifi.java && timeout 60 java -Dfile.encoding=UTF-8 -cp "$d" id.warungcilik.game.UjiWifi; k=$?; rm -r "$d"; exit $k
