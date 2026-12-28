#!/bin/zsh
# Builds build/databand2001.00.app for Apple and Intel Macs. "./build.sh test" builds the version the tests drive.
set -eu
cd "${0:A:h}"
name=databand2001.00; src=(shell/main.swift); flags=(-O)
if [[ "${1:-}" == test ]]; then name=databand-test; src+=(tests/Test.swift); flags=(-Onone -D TESTING); fi
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
app="$tmp/$name.app"; mkdir -p "$app/Contents/MacOS" "$app/Contents/Resources"
archs=(arm64 x86_64); [[ "${1:-}" == test ]] && archs=($(uname -m))
for a in $archs; do xcrun swiftc -swift-version 5 $flags -target $a-apple-macos14.0 $src -o "$tmp/$a" & done; wait
lipo -create $tmp/${^archs} -output "$app/Contents/MacOS/databand2001"
cp shell/Info.plist "$app/Contents/"
cp -R ui "$app/Contents/Resources/ui"
[[ "${1:-}" == test ]] && plutil -replace CFBundleIdentifier -string local.databand2001.test "$app/Contents/Info.plist"
xattr -cr "$app"; codesign --force --sign - "$app"
mkdir -p build; rm -rf "build/$name.app"; ditto "$app" "build/$name.app"
echo "Built build/$name.app"
