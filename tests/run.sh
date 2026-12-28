#!/bin/zsh
# Builds the test version and drives it. Screenshots and exports land in build/test-out.
set -eu
cd "${0:A:h}/.."; ./build.sh test 2>&1 | grep -v replacing
out=$PWD/build/test-out; rm -rf "$out"; mkdir -p "$out/in/folder"
i=0; for f in 'b 10.png' 'b 2.jpg' 'ü.heic'; do i=$((i+1)); sips -s format ${${${f:e}/jpg/jpeg}} -z $((300*i)) $((500*i)) ui/assets/logo-light.png --out "$out/in/folder/$f" >/dev/null; done
echo no > "$out/in/folder/notes.txt"; sips -z 900 1600 ui/assets/logo-dark.png --out "$out/in/single.png" >/dev/null
DB_TEST=$PWD/tests/ui.js DB_OUT=$out DB_FILES="$out/in/folder:$out/in/single.png" build/databand-test.app/Contents/MacOS/databand2001 | tee "$out/log.txt"
ls "$out"; grep -q 'ALL PASSED' "$out/log.txt"
