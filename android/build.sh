#!/bin/bash
# Ubuntu: apt install aapt apksigner zipalign dalvik-exchange android-sdk-platform-23
# KEYSTORE=/path/luxurytouch.keystore KEYPASS=/path/password.txt ./build.sh
set -e
cd "$(dirname "$0")"; : "${KEYSTORE:?}" "${KEYPASS:?}"; rm -rf out gen; mkdir -p out/cls gen
J=${ANDROID_JAR:-/usr/lib/android-sdk/platforms/android-23/android.jar}
aapt package -f -m -J gen -M AndroidManifest.xml -S res -A assets -I "$J" -F out/a.apk -0 jpg -0 ttf -0 arsc
javac -nowarn -source 8 -target 8 -encoding UTF-8 -bootclasspath "$J" -d out/cls $(find src gen -name '*.java')
dalvik-exchange --dex --min-sdk-version=21 --output=out/classes.dex out/cls
(cd out && aapt add a.apk classes.dex)
zipalign -f 4 out/a.apk out/b.apk
apksigner sign --ks "$KEYSTORE" --ks-pass "file:$KEYPASS" --out LuxuryTouch.apk out/b.apk
