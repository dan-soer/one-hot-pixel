# databand2001.00

Build a small digital camera on a workbench, damage it, and send pictures through.

- `./build.sh` makes `build/databand2001.00.app` (Apple and Intel Macs, macOS 14 or later). Needs Xcode.
- `./tests/run.sh` drives the real window, in the background, and saves screenshots to `build/test-out/`.
- `./tests/run.sh speed` measures how fast the window reacts. A click should show within 25 ms.

| Folder | Contents |
|---|---|
| `shell/` | the Mac side: window, menus, dialogs, files. `Store.swift` keeps unsaved work and the shelf of devices |
| `ui/` | the window. `app.js` holds the bench, the picture side, variants, menus and keys. `native.js` talks to the shell, `worker.js` runs the picture engine on its own threads and `render.js` hands it work and keeps the opened folder. `scene.js` opens pictures and draws the test pictures |
| | `project.js` saves and opens projects and brings back unsaved work, `check.js` reads files from strangers: only what a camera can have gets through |
| `ui/engine/` | the picture engine. It knows nothing about the window. `engine.js` follows the cables and remembers results, `faults.js` has one function per part, `cuts.js` the scratches and burns on the sensor, `signals.js` the oscillators and their cables, `jpeg.js` our own JPEG writer and reader, `bytes.js` the basics and how a large picture is read in passes |
| | `parts.js` knows every part: its small drawing, its dials and its sockets. `open.js` draws the part close up, `damage.js` the cracks. `glue.js` connects them |
| | `devices.js` draws the devices from a short code (a seed and one letter for every click), `bar.js` the drawers and keys at the bottom, `symbols.js` their symbols, `scopes.js` histogram, vectorscope and audio wave. `words.js` and `text.js` hold all texts |
| `tools/` | `icon.swift` draws the app icon from the logo: `swift tools/icon.swift ui/assets/logo-dark.png shell/AppIcon.icns` |
| `tests/` | the test run and its test-only additions |

## Fonts

The four fonts lie in `ui/fonts/` and are not part of the repository, because their licences do not allow handing them on. Without them the app uses the fonts of the Mac. The app must not be shared before there is an app licence for Diatype Mono, and the ones for Golf and KMR Melange are cleared.

## Projects and devices

A project (`.databand`) is one file: the pictures as they were opened, then all variants and the bench as JSON, then 16 bytes with the version. It holds the whole folder up to 300 MB, above that only the pictures some variant uses. A device (`.dbdevice`) is JSON: parts, damage, creator, note and what it is based on, never a picture. Both carry a version number.

Unsaved work is written every 1.5 seconds to `~/Library/Application Support/databand2001.00/Recovery` and comes back by itself after a crash. If bringing it back crashes the app as well, it asks the next time. The devices of the shelf lie in `Devices` beside it.

## Exporting

`Export Picture` writes what you see as PNG. `Export Raw File` writes the bytes as they leave the camera: a damaged JPEG if the last part is a memory part, otherwise plain RGB pixels with the measures in the name. `Export Folder` sends every picture of the folder through the camera into a new folder. If a result can no longer be read, its name ends in `_unreadable` and it shows its last readable state.

Inside the app the file of a large picture is stored in tiles, so damage looks the same at every size. The exported raw file is written in one piece so other programs can open it, and its stripes land in other places. Other programs also give up on damage earlier than our own reader.

## Large pictures

The input has a sensor size (menu Device > Sensor Size, 3 megapixels unless changed, 24 at most). Every part was tuned on a picture of about 900 x 600. A larger one is read in several passes, each of that size, so a fault looks the same at every size and a preview shows what the export will show. While something moves, one thread makes previews; when it rests, another computes the exact picture. That one is shown and exported.

`tests/engine.js` holds a checksum for every part. If one changes, cameras that people saved give another picture: change it only on purpose.

The plan is in `../BUILD-PLAN.md`. Steps 1 (app frame), 2 (engine), 3 (projects) and 4 (folders and raw files) are done.

`ui/engine/jpeg.js` replaced jpeg-js, whose rounding tables and settings it keeps. Its licence is in `ui/JPEG-LICENSE.txt`.
