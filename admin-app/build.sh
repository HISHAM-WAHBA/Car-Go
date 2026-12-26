#!/bin/sh
set -e
J=/usr/lib/android-sdk/platforms/android-23/android.jar
rm -rf out; mkdir -p out/c
[ -f "${KS:=release.keystore}" ] || keytool -genkeypair -keystore $KS -storepass "${KSPASS:=$(openssl rand -hex 8)}" -keypass "$KSPASS" -alias cargo -keyalg RSA -validity 10000 -dname CN=CARGO
javac -encoding utf-8 --release 8 -cp $J -d out/c src/eg/cargo/*.java
dalvik-exchange --dex --output=out/classes.dex out/c
aapt package -f -M AndroidManifest.xml -S res -A assets -I $J --min-sdk-version 23 --target-sdk-version 34 -F out/u.apk
(cd out && aapt add u.apk classes.dex >/dev/null)
zipalign -f 4 out/u.apk out/a.apk
apksigner sign --ks $KS --ks-pass pass:"$KSPASS" --out out/CarGoAdmin.apk out/a.apk
apksigner verify out/CarGoAdmin.apk
