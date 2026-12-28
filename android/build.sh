#!/bin/sh
# Builds the Android app with Ubuntu's packaged tools:
#   apt install aapt apksigner zipalign dalvik-exchange android-sdk-platform-23
# Needs KEYSTORE and KEYPASS set to your signing key, and VENDOR set to a folder holding
# three.min.js (r128), peerjs.min.js (1.5.5) and the four font files named below. Run it from this folder.
set -e
JAR=${ANDROID_JAR:-/usr/lib/android-sdk/platforms/android-23/android.jar}
OUT=${OUT:-build}; rm -rf "$OUT"; mkdir -p "$OUT/classes" "$OUT/assets/www/vendor" "$OUT/gen"
W="$OUT/assets/www"
cp ../*.js ../index.html "$W/"; cp licenses/* "$W/vendor/"
cp "$VENDOR"/three.min.js "$VENDOR"/peerjs.min.js "$VENDOR"/dela-400.woff2 "$VENDOR"/zen-500.woff2 "$VENDOR"/zen-700.woff2 "$VENDOR"/zen-900.woff2 "$W/vendor/"
cat > "$W/vendor/fonts.css" <<'CSS'
@font-face{font-family:"Dela Gothic One";src:url(dela-400.woff2)}
@font-face{font-family:"Zen Kaku Gothic New";font-weight:500;src:url(zen-500.woff2)}
@font-face{font-family:"Zen Kaku Gothic New";font-weight:700;src:url(zen-700.woff2)}
@font-face{font-family:"Zen Kaku Gothic New";font-weight:900;src:url(zen-900.woff2)}
CSS
sed -i -E 's#https://cdnjs[^"]*three.min.js#vendor/three.min.js#; s#https://fonts.googleapis.com[^"]*#vendor/fonts.css#' "$W/index.html"
! grep -nE 'src="https?:|href="https?:' "$W/index.html"
aapt package -f -m -J "$OUT/gen" -M AndroidManifest.xml -S res -A "$OUT/assets" -I "$JAR" -F "$OUT/raw.apk" -0 arsc -0 woff2
javac -nowarn --release 8 -cp "$JAR" -d "$OUT/classes" $(find src "$OUT/gen" -name '*.java') 2>&1 | grep -v -E 'warning|Picked up' || true
dalvik-exchange --dex --min-sdk-version=26 --output="$OUT/classes.dex" "$OUT/classes"
(cd "$OUT" && aapt add raw.apk classes.dex >/dev/null)
zipalign -f -p 4 "$OUT/raw.apk" "$OUT/aligned.apk"
apksigner sign --ks "$KEYSTORE" --ks-pass env:KEYPASS --out "$OUT/Blunderbuss.apk" "$OUT/aligned.apk"
apksigner verify --verbose "$OUT/Blunderbuss.apk" | head -5
