#!/usr/bin/env bash
set -euo pipefail
: "${ORIGINAL_APK:?Set ORIGINAL_APK to the unmodified upstream TV APK}"
: "${APKTOOL_JAR:?Set APKTOOL_JAR to apktool 3.0.3}"
: "${ANDROID_SDK_ROOT:?Set ANDROID_SDK_ROOT}"
: "${KEYSTORE:?Set KEYSTORE to the private release keystore}"
: "${KEYSTORE_PASS_FILE:?Set KEYSTORE_PASS_FILE to a private password file}"
: "${OUT_APK:?Set OUT_APK to the desired signed APK path}"
expected=8e07152163d058f06c4b0dd1b8cea18365945509e674cfe449be40304673e6b5
test "$(sha256sum "$ORIGINAL_APK" | cut -d' ' -f1)" = "$expected"
here="$(cd "$(dirname "$0")" && pwd)"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
tools="$ANDROID_SDK_ROOT/build-tools/36.0.0"
android="$ANDROID_SDK_ROOT/platforms/android-36/android.jar"
java -Xmx512m -XX:ActiveProcessorCount=2 -jar "$APKTOOL_JAR" d -f "$ORIGINAL_APK" -o "$work/decoded"
cp -a "$here/assets/." "$work/decoded/assets/"
cp "$here/native/MainActivity.smali" "$work/decoded/smali/com/naif/homescreen/"
cp "$here/native/MainActivity\$1.smali" "$work/decoded/smali/com/naif/homescreen/"
python3 - "$work/decoded/apktool.yml" <<'PY'
import pathlib,sys
p=pathlib.Path(sys.argv[1])
s=p.read_text().replace('versionCode: 6','versionCode: 10').replace('versionName: 1.2.2','versionName: 1.2.6')
if '\n- mp3\n' not in s:s+='\n- mp3\n'
p.write_text(s)
PY
mkdir "$work/classes" "$work/dex"
javac -J-Xmx256m -source 8 -target 8 -cp "$android" -d "$work/classes" "$here"/native/com/naif/homescreen/*.java
"$tools/d8" -JXmx256m --min-api 24 --lib "$android" --output "$work/dex" "$work"/classes/com/naif/homescreen/*.class
java -Xmx512m -XX:ActiveProcessorCount=2 -jar "$APKTOOL_JAR" b "$work/decoded" -o "$work/unsigned.apk"
(cd "$work/dex" && cp classes.dex classes2.dex && zip -q "$work/unsigned.apk" classes2.dex)
"$tools/zipalign" -f -p 4 "$work/unsigned.apk" "$work/aligned.apk"
mkdir -p "$(dirname "$OUT_APK")"
"$tools/apksigner" sign --ks "$KEYSTORE" --ks-key-alias gz-tv --ks-pass "file:$KEYSTORE_PASS_FILE" --out "$OUT_APK" "$work/aligned.apk"
"$tools/apksigner" verify --verbose --print-certs "$OUT_APK"
"$tools/zipalign" -c -p 4 "$OUT_APK"
sha256sum "$OUT_APK"
