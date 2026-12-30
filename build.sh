#!/bin/zsh
# Builds "build/One Hot Pixel.app" for Apple and Intel Macs. "./build.sh test" builds the version the tests drive.
set -eu
cd "${0:A:h}"
name="One Hot Pixel"; src=(shell/main.swift shell/Store.swift shell/Film.swift); flags=(-Osize -wmo)
if [[ "${1:-}" == test ]]; then name=onehotpixel-test; src+=(tests/Test.swift); flags=(-Onone -D TESTING); fi
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
app="$tmp/$name.app"; mkdir -p "$app/Contents/MacOS" "$app/Contents/Resources"
archs=(arm64 x86_64); [[ "${1:-}" == test ]] && archs=($(uname -m))
for a in $archs; do xcrun swiftc -swift-version 5 $flags -target $a-apple-macos14.0 $src -o "$tmp/$a" & done; wait
[[ "${1:-}" == test ]] || for a in $archs; do strip -Tx "$tmp/$a"; done   # without the names of functions it is a third smaller
lipo -create $tmp/${^archs} -output "$app/Contents/MacOS/OneHotPixel"
cp shell/Info.plist "$app/Contents/"; cp shell/AppIcon.icns "$app/Contents/Resources/"
cp LICENSE "$app/Contents/Resources/"; cp -R ui "$app/Contents/Resources/ui"; rm -f "$app"/Contents/Resources/ui/fonts/*.otf(N)   # the first fonts may not be handed on
[[ "${1:-}" == test ]] && plutil -replace CFBundleIdentifier -string local.databand2001.test "$app/Contents/Info.plist"
xattr -cr "$app"; codesign --force --sign - "$app"
mkdir -p build; rm -rf "build/$name.app"; ditto "$app" "build/$name.app"
echo "Built build/$name.app"
