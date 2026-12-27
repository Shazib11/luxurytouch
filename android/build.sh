#!/bin/bash
# Builds LuxuryTouch.apk (to install) and LuxuryTouch.aab (for Play Store).
# Ubuntu: apt install aapt apksigner zipalign dalvik-exchange android-sdk-platform-23 zip; pip install aapt2
# KEYSTORE=/path/luxurytouch.keystore KEYPASS=/path/password.txt ALIAS=luxurytouch ./build.sh
set -e
cd "$(dirname "$0")"; : "${KEYSTORE:?}" "${KEYPASS:?}"; ALIAS=${ALIAS:-luxurytouch}; rm -rf out gen; mkdir -p out/cls gen
J=${ANDROID_JAR:-/usr/lib/android-sdk/platforms/android-23/android.jar}
aapt package -f -m -J gen -M AndroidManifest.xml -S res -A assets -I "$J" -F out/a.apk -0 jpg -0 webp -0 ttf -0 arsc
javac -nowarn -source 8 -target 8 -encoding UTF-8 -bootclasspath "$J" -d out/cls $(find src gen -name '*.java')
dalvik-exchange --dex --min-sdk-version=21 --output=out/classes.dex out/cls
(cd out && aapt add a.apk classes.dex)
zipalign -f 4 out/a.apk out/b.apk
apksigner sign --ks "$KEYSTORE" --ks-pass "file:$KEYPASS" --out LuxuryTouch.apk out/b.apk
# bundle
A2=$(python3 -c "import aapt2,os;print(os.path.dirname(aapt2.__file__)+'/bin/Linux/aapt2')"); chmod +x "$A2" 2>/dev/null || true
B=out/aab; mkdir -p $B/x $B/base/manifest $B/base/dex
"$A2" compile --dir res -o out/res.zip
"$A2" link --proto-format -o out/proto.apk -I "$J" --manifest AndroidManifest.xml -A assets out/res.zip
unzip -q out/proto.apk -d $B/x; mv $B/x/AndroidManifest.xml $B/base/manifest/; mv $B/x/resources.pb $B/x/res $B/x/assets $B/base/; rm -r $B/x; cp out/classes.dex $B/base/dex/
python3 - "$B/BundleConfig.pb" <<'P'
import sys
def f(n,b): return bytes([n<<3|2,len(b)])+b
open(sys.argv[1],'wb').write(f(1,f(2,b'1.17.2'))+f(3,b''.join(f(1,x) for x in(b'assets/**.jpg',b'assets/**.webp',b'assets/**.ttf'))))
P
rm -f LuxuryTouch.aab; (cd $B && zip -qrD -X ../../LuxuryTouch.aab BundleConfig.pb base)
jarsigner -keystore "$KEYSTORE" -storepass:file "$KEYPASS" -sigalg SHA256withRSA -digestalg SHA-256 LuxuryTouch.aab "$ALIAS" >/dev/null
