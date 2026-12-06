#!/bin/bash
# Build and sign Forma.apk from ~/apk (assets/index.html must be the current web build). usage: build_apk.sh
set -e
# APK_VERSION in MainActivity must equal versionCode, or the app keeps asking to download itself
vc=$(grep -o 'versionCode="[0-9]*"' ~/apk/AndroidManifest.xml | grep -o "[0-9]*"); grep -q "APK_VERSION = $vc;" ~/apk/src/com/forma/app/MainActivity.java || { echo "APK_VERSION != versionCode $vc"; exit 1; }
cd ~/apk
BT=~/sdk/build-tools/35.0.0; PLAT=~/sdk/platforms/android-35/android.jar
rm -rf out/gen out/classes out/res.zip out/base.apk out/aligned.apk out/classes.dex; mkdir -p out/gen out/classes
$BT/aapt2 compile --dir res -o out/res.zip
$BT/aapt2 link -I $PLAT --manifest AndroidManifest.xml -A assets -o out/base.apk --java out/gen out/res.zip
javac -source 8 -target 8 -nowarn -classpath $PLAT -d out/classes $(find src out/gen -name '*.java') 2>&1 | grep -v "warning" || true
$BT/d8 --lib $PLAT --min-api 26 --output out $(find out/classes -name '*.class')
(cd out && zip -q -j base.apk classes.dex)
$BT/zipalign -f -p 4 out/base.apk out/aligned.apk
$BT/apksigner sign --ks out/key.jks --ks-pass pass:forma123 --ks-key-alias forma --out ~/Forma.apk out/aligned.apk
$BT/apksigner verify ~/Forma.apk && echo built
