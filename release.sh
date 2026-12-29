#!/bin/zsh
# Packs the app for download: build/databand2001.00.dmg.
#   ./release.sh                a package to try on your own Macs
#   ./release.sh --mac-fonts    leaves the four fonts out and uses those of the Mac: build/databand2001.00-mac-fonts.dmg
#   SIGN="Developer ID Application: …" NOTARY=profile ./release.sh   signed and checked by Apple, for everybody
# NOTARY is a profile made once with: xcrun notarytool store-credentials
set -eu
cd "${0:A:h}"; name=databand2001.00; app=build/$name.app; file=$name
./build.sh; tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT; ditto "$app" "$tmp/d/$name.app"; a="$tmp/d/$name.app"
open=()
if [[ "${1:-}" == --mac-fonts ]]; then file=$name-mac-fonts; rm -rf "$a/Contents/Resources/ui/fonts"; cat tools/mac-fonts.css >> "$a/Contents/Resources/ui/style.css"
elif ls ui/fonts/*Trial* >/dev/null 2>&1; then open+=("Diatype is still the trial version. It must not be handed on."); fi
if [[ -n "${SIGN:-}" ]]; then codesign --force --options runtime --timestamp --sign "$SIGN" "$a"
else codesign --force --options runtime --sign - "$a"; open+=("Not signed by a developer account, macOS will warn whoever downloads it. Read Me First.txt explains what to do."); fi
codesign --verify --strict "$a"
ln -s /Applications "$tmp/d/Applications"
[[ -n "${SIGN:-}" ]] || cp tools/read-me-first.txt "$tmp/d/Read Me First.txt"   # how to open an app macOS does not know
dmg="$tmp/$name.dmg"; hdiutil create -quiet -volname $name -srcfolder "$tmp/d" -format UDZO -fs HFS+ "$dmg"
if [[ -n "${SIGN:-}" ]]; then codesign --timestamp --sign "$SIGN" "$dmg"
  if [[ -n "${NOTARY:-}" ]]; then xcrun notarytool submit "$dmg" --keychain-profile "$NOTARY" --wait; xcrun stapler staple "$dmg"; else open+=("Not yet checked by Apple (NOTARY is missing)."); fi; fi
mv -f "$dmg" build/$file.dmg; hdiutil verify -quiet build/$file.dmg
echo "Packed build/$file.dmg"
if (( $#open )); then echo "Still open:"; printf '  - %s\n' $open; fi
