#!/bin/zsh
# Builds the test version and drives it. Screenshots and exports land in build/test-out.
# "./tests/run.sh speed" measures how fast it reacts instead; close other heavy programs first.
set -eu
cd "${0:A:h}/.."; log=$(./build.sh test 2>&1) || { echo "$log"; exit 1; }
out=$PWD/build/test-out; rm -rf "$out"; mkdir -p "$out/in/folder"
if [[ "${1:-}" == speed ]]; then sips -s format jpeg -z 3000 4000 tests/sample.png --out "$out/in/photo.jpg" >/dev/null
  DB_TEST=$PWD/tests/perf.js DB_OUT=$out DB_FILES="$out/in/photo.jpg" build/onehotpixel-test.app/Contents/MacOS/OneHotPixel; exit; fi
i=0; for f in 'b 10.png' 'b 2.jpg' 'ü.heic'; do i=$((i+1)); sips -s format ${${${f:e}/jpg/jpeg}} -z $((300*i)) $((500*i)) tests/sample.png --out "$out/in/folder/$f" >/dev/null; done
echo no > "$out/in/folder/notes.txt"; mkdir "$out/in/Mixed"; cp "$out/in/folder/"* "$out/in/Mixed/"; echo "this is no picture" > "$out/in/Mixed/broken.jpg"; sips -s format png -z 90 140 tests/sample.png --out "$out/in/Mixed/b 2.png" >/dev/null; sips -z 900 1600 tests/sample.png --out "$out/in/single.png" >/dev/null; sips -s format jpeg -z 4000 3000 tests/sample.png --out "$out/in/photo.jpg" >/dev/null
one() { mkdir -p "$out/$1"; if [[ -n "${3:-}" ]]; then cp "$3" "$out/$1/test.js"; else cat tests/lib.js tests/$1.js > "$out/$1/test.js"; fi
  DB_TEST=$out/$1/test.js DB_OUT=$out/$1 DB_FILES="${2:-$out/in/folder:$out/in/single.png}" build/onehotpixel-test.app/Contents/MacOS/OneHotPixel > "$out/$1/log.txt" 2>&1 & local app=$!
  # a page that breaks while it loads never ends by itself
  { sleep ${LIMIT:-100} & local s=$!; trap 'kill $s 2>/dev/null; exit' TERM; wait $s; kill $app 2>/dev/null; } & local dog=$!; wait $app 2>/dev/null || true; kill $dog 2>/dev/null || true; }
# four starts, one after the other: the first ends in a crash, the next ones find what it left
files() { export DB_SUPPORT=$out/files1/support; one files1; b=$(grep '^CRASH' "$out/files1/log.txt" | cut -c7-)
  # Night keeps the ending projects had under the first name: such a file has to open and be saved in its place
  { cat tests/lib.js; echo "const BEFORE=\`$b\`;"; cat tests/files2.js; } > "$out/files2.js"; one files2 "$out/files1/Night.databand" "$out/files2.js"; one files3
  # the window closed by itself: the project has to be there, and nothing may be left to bring back
  [[ -s $out/files3/001_wave.ohp && ! -e $DB_SUPPORT/Recovery/work.json ]] && ! grep -q FAIL "$out/files3/log.txt" || echo "FAIL  Save while closing" > "$out/files3/log.txt"; }
clips() { export DB_SUPPORT=$out/clips1/support; one clips1; one clips2; }
again() { export DB_SUPPORT=$out/files4/support DB_ANSWER=drop; one files4; touch "$DB_SUPPORT/tried"; one files5; }
# JOBS says how many windows may run at the same time; a small Mac, such as the ones at GitHub, needs fewer
zmodload zsh/parameter; go() { while (( ${#jobstates} >= ${JOBS:-20} )); do sleep .2; done; "$@" & }
first() { export DB_INTRO=1; one intro; }
go files; go again; go first; go clips; go one safe; go one ui; go one controls; go one look; go one dials; go one mac; go one devices; go one engine "$out/in/photo.jpg"; go one series "$out/in/Mixed"; go one film; go one film2; go one rewire; go one keys; go one points; go one right; go one hand; go one cut "$out/in/photo.jpg"; go one drawn; go one screens; go one samples; go one size "$out/in/photo.jpg"; wait
cat "$out"/{ui,controls,look,dials,mac,devices,engine,series,film,film2,rewire,keys,points,right,hand,cut,drawn,screens,samples,files1,files2,files3,files4,files5,safe,clips1,clips2,intro}/log.txt; [[ $(cat "$out"/{ui,controls,look,dials,mac,devices,engine,series,film,film2,rewire,keys,points,right,hand,cut,drawn,screens,samples,files1,files2,files3,files4,files5,safe,clips1,clips2,intro}/log.txt | grep -c 'ALL PASSED') == 28 ]]
