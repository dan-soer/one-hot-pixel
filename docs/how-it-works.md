# How it works

For everybody who wants to change One Hot Pixel. The [README](../README.md) says what it is, `Help > Manual` in the app how to use it.

## Commands

- `./build.sh` makes `build/One Hot Pixel.app` (Apple and Intel Macs, macOS 14 or later). Needs Xcode.
- `./tests/run.sh` drives the real window, in the background, and saves screenshots to `build/test-out/`.
- `./tests/run.sh speed` measures how fast the window reacts. A click should show within 25 ms.
- `./release.sh` packs `build/One Hot Pixel.dmg` and says what still stands in the way of publishing it. `SIGN` and `NOTARY` (explained in the file) sign it with a developer account and have Apple check it.

## Folders

| Folder | Contents |
|---|---|
| `shell/` | the Mac side: window, menus, dialogs, files. `Store.swift` keeps unsaved work and the shelf of devices, `Film.swift` reads and writes clips |
| `ui/` | the window. `app.js` holds the bench, the picture side, variants, menus and keys. `native.js` talks to the shell, `worker.js` runs the picture engine on its own threads and `render.js` hands it work and keeps the opened folder. `scene.js` opens pictures and draws the test pictures |
| | `project.js` saves and opens projects and brings back unsaved work, `check.js` reads files from strangers: only what a camera can have gets through |
| `ui/engine/` | the picture engine. It knows nothing about the window. `engine.js` follows the cables and remembers results, `faults.js` has one function per part, `cuts.js` the scratches and the heat on the sensor (they only move or take away what the picture has, nothing is painted on), `signals.js` the oscillators and their cables, `jpeg.js` our own JPEG writer and reader, `bytes.js` the basics and how a large picture is read in passes |
| | `parts.js` knows every part: its small drawing, its dials and its sockets. `open.js` draws the part close up, `damage.js` the cracks, `rewire.js` lets you plug wires inside a part in elsewhere. `glue.js` connects them |
| | `devices.js` draws the devices from a short code (a seed and one letter for every click), `bar.js` the drawers and keys at the bottom, `symbols.js` their symbols, `scopes.js` histogram, vectorscope and audio wave of what is in the frame at the moment. `words.js`, `text.js` and `more.js` hold all texts, `manual.js` the manual, `flame.js` the logo that flickers |
| `tools/` | `logo/` holds the drawings of the logo and the app icon (one each for large, small and 16 px), `read-me-first.txt` goes into the package |
| `tests/` | the test run and its test-only additions |

## Fonts

Kode Mono for labels, Schibsted Grotesk for text, JetBrains Mono for numbers. All three are under the SIL Open Font License, their licences lie beside them in `ui/fonts/` and go into the app.

## The first name

The app was called databand2001.00. Projects ending in `.databand` still open and are saved in their place. The bundle identifier and the inner `databand://` address keep the old name so that settings survive, and so does the first word of every project file. Whoever has an Application Support folder `databand2001.00` keeps using it, because unsaved work names its files by their full path.

## Glass

`View > Glass Workbench` and `Glass Digital Side` let the blurred desktop show through the empty background. The page only leaves that background out (`data-glass` in `style.css`), the blur is a view of the Mac behind it (`pane` in `main.swift`). Parts, drawers, bar and picture stay solid. With Reduce transparency in System Settings nothing shows through.

## Projects and devices

A project (`.ohp`) is one file: the pictures as they were opened, then all variants and the bench as JSON, then 16 bytes with the version. It holds the whole folder up to 300 MB, above that only the pictures some variant uses. A device (`.dbdevice`) is JSON: parts, damage, creator, note and what it is based on, never a picture. Both carry a version number.

Unsaved work is written every 1.5 seconds to `~/Library/Application Support/One Hot Pixel/Recovery` and comes back by itself after a crash. If bringing it back crashes the app as well, it asks the next time. The devices of the shelf lie in `Devices` beside it.

## Keyboard

Tab goes over the parts, the open drawer, the buttons of the bar and, inside a part, its controls. Enter does what a click does, the arrow keys turn (with Shift ten times as fast), Delete repairs. Scratching, heating and plugging wires in elsewhere need the pointer.

## Exporting

`Export Picture` writes what you see as PNG. `Export Damage` writes only what the Damage view shows at its threshold, everything else transparent; for a clip as ProRes 4444, and for a whole folder too. The threshold counts per cell of a large picture, as in the view, so the file has the same shapes. `Export Raw File` writes the bytes as they leave the camera: a damaged JPEG if the last part is a memory part, otherwise plain RGB pixels with the measures in the name. `Export Folder` sends every picture of the folder through the camera into a new folder. If a result can no longer be read, its name ends in `_unreadable` and it shows its last readable state.

Inside the app the file of a large picture is stored in tiles, so damage looks the same at every size. The exported raw file is written in one piece so other programs can open it, and its stripes land in other places. Other programs also give up on damage earlier than our own reader.

## Clips

MP4, MOV and whatever else macOS can play. Sound is dropped, and clips above 60 frames a second are thinned to 60. Playing shows every frame, so a heavy camera runs slower the first time round. `Export Clip` writes H.264 (MP4), `Export Clip as ProRes` a MOV, both at sensor size. A frame that can no longer be read repeats the one before.

The video chip keeps full pictures at every change of scene and at regular distances, and only movement and corrections in between. It builds on what it plays back itself, so its rounding does not add up. The sensor has two readouts to scroll: how many pixels it has and how many pictures a second it takes. Fingers up is more, whichever way the Mac scrolls. All damage on it happens at that resolution; the finished picture keeps its size. Clips inside a project are unpacked to `Clips` in the Application Support folder and cleaned up at the next start.

## Large pictures

The input has a sensor size (menu Device > Sensor Size, 3 megapixels unless changed, 24 at most). Every part was tuned on a picture of about 900 x 600. A larger one is read in several passes, each of that size, so a fault looks the same at every size and a preview shows what the export will show. While something moves, one thread makes previews; when it rests, another computes the exact picture. That one is shown and exported.

`tests/engine.js` holds a checksum for every part. If one changes, cameras that people saved give another picture: change it only on purpose.

`ui/engine/jpeg.js` replaced jpeg-js, whose rounding tables and settings it keeps. The licences of jpeg-js and of the encoder it builds on are in `ui/JPEG-LICENSE.txt`.

The app itself never goes online. The coffee link in the window for saving a device opens in your browser, and only when you click it; its address is fixed in `shell/main.swift`.
