#!/bin/zsh
# Builds the test version and drives it. Screenshots and exports land in build/test-out.
# "./tests/run.sh speed" measures how fast it reacts instead; close other heavy programs first.
set -eu
cd "${0:A:h}/.."; log=$(./build.sh test 2>&1) || { echo "$log"; exit 1; }
out=$PWD/build/test-out; rm -rf "$out"; mkdir -p "$out/in/folder"
if [[ "${1:-}" == speed ]]; then sips -s format jpeg -z 3000 4000 ui/assets/logo-light.png --out "$out/in/photo.jpg" >/dev/null
  DB_TEST=$PWD/tests/perf.js DB_OUT=$out DB_FILES="$out/in/photo.jpg" build/databand-test.app/Contents/MacOS/databand2001; exit; fi
i=0; for f in 'b 10.png' 'b 2.jpg' 'ü.heic'; do i=$((i+1)); sips -s format ${${${f:e}/jpg/jpeg}} -z $((300*i)) $((500*i)) ui/assets/logo-light.png --out "$out/in/folder/$f" >/dev/null; done
echo no > "$out/in/folder/notes.txt"; sips -z 900 1600 ui/assets/logo-dark.png --out "$out/in/single.png" >/dev/null; sips -s format jpeg -z 4000 3000 ui/assets/logo-dark.png --out "$out/in/photo.jpg" >/dev/null
one() { mkdir -p "$out/$1"; cat tests/lib.js tests/$1.js > "$out/$1/test.js"
  DB_TEST=$out/$1/test.js DB_OUT=$out/$1 DB_FILES="${2:-$out/in/folder:$out/in/single.png}" build/databand-test.app/Contents/MacOS/databand2001 > "$out/$1/log.txt" 2>&1 || true; }
one ui & one controls & one look & one dials & one mac & one devices & one engine "$out/in/photo.jpg" & wait
cat "$out"/{ui,controls,look,dials,mac,devices,engine}/log.txt; [[ $(cat "$out"/{ui,controls,look,dials,mac,devices,engine}/log.txt | grep -c 'ALL PASSED') == 7 ]]
