#!/bin/zsh
# Packs the app for download: "build/One Hot Pixel.dmg".
#   ./release.sh   not signed, macOS warns whoever downloads it
#   SIGN="Developer ID Application: …" NOTARY=profile ./release.sh   signed and checked by Apple, for everybody
# NOTARY is a profile made once with: xcrun notarytool store-credentials
set -eu
cd "${0:A:h}"; name="One Hot Pixel"; app="build/$name.app"
./build.sh; tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT; ditto "$app" "$tmp/d/$name.app"; a="$tmp/d/$name.app"
open=()
if [[ -n "${SIGN:-}" ]]; then codesign --force --options runtime --timestamp --sign "$SIGN" "$a"
else codesign --force --options runtime --sign - "$a"; open+=("Not signed by a developer account, macOS will warn whoever downloads it. Read Me First.txt explains what to do."); fi
codesign --verify --strict "$a"
ln -s /Applications "$tmp/d/Applications"; cp LICENSE "$tmp/d/Licence.txt"
[[ -n "${SIGN:-}" ]] || cp tools/read-me-first.txt "$tmp/d/Read Me First.txt"   # how to open an app macOS does not know
dmg="$tmp/$name.dmg"; hdiutil create -quiet -volname "$name" -srcfolder "$tmp/d" -format UDZO -fs HFS+ "$dmg"
if [[ -n "${SIGN:-}" ]]; then codesign --timestamp --sign "$SIGN" "$dmg"
  if [[ -n "${NOTARY:-}" ]]; then xcrun notarytool submit "$dmg" --keychain-profile "$NOTARY" --wait; xcrun stapler staple "$dmg"; else open+=("Not yet checked by Apple (NOTARY is missing)."); fi; fi
mv -f "$dmg" "build/$name.dmg"; hdiutil verify -quiet "build/$name.dmg"
echo "Packed build/$name.dmg"
if (( $#open )); then echo "Still open:"; printf '  - %s\n' $open; fi
