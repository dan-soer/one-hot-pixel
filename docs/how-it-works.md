# How it works

For everybody who wants to change One Hot Pixel. The [README](../README.md) says what it is, the manual in the app (`One Hot Pixel > About`) how to use it.

## Commands

- `./build.sh` makes `build/One Hot Pixel.app` (Apple and Intel Macs, macOS 14 or later). Needs Xcode.
- `./tests/run.sh` drives the real window, in the background, and saves screenshots to `build/test-out/`.
- `./tests/run.sh speed` measures how fast the window reacts. A click should show within 25 ms.
- `./release.sh` packs `build/One Hot Pixel.dmg` and says what still stands in the way of publishing it. `SIGN` and `NOTARY` (explained in the file) sign it with a developer account and have Apple check it.

## Folders

| Folder | Contents |
|---|---|
| `shell/` | the Mac side: window, menus, dialogs, files. `Store.swift` keeps unsaved work and the drawer of devices, `Film.swift` reads and writes clips |
| `ui/` | the window. `app.js` holds the bench, the picture side, variants, menus and keys. `native.js` talks to the shell, `worker.js` runs the picture engine on its own threads and `render.js` hands it work and keeps the opened folder. `scene.js` opens pictures. The samples lie in `ui/samples/`; the test pictures of the first versions are still drawn by `scene.js`, for projects made with them |
| | `project.js` saves and opens projects and brings back unsaved work, `check.js` reads files from strangers: only what a camera can have gets through |
| `ui/engine/` | the picture engine. It knows nothing about the window. `engine.js` follows the cables and remembers results, `faults.js` has one function per part, `cuts.js` the scratches and the heat on the sensor (they only move or take away what the picture has, nothing is painted on), `signals.js` the oscillators and their cables, `jpeg.js` our own JPEG writer and reader, `bytes.js` the basics and how a large picture is read in passes |
| | `parts.js` knows every part: its dials, its sockets, its drawer. `drawings.js` holds the drawings of the 16 parts, `drawn.js` brings them to life, `cracks.js` breaks them into pieces, `drawn.css` colours them. `open.js` and `damage.js` draw everything older projects still need, `rewire.js` lets you plug wires inside a part in elsewhere. `glue.js` connects them |
| | `devices.js` draws the devices from a short code (housing, front, what breaks out of it and how it was mended; or one of twelve wild cards), `bar.js` the drawers and keys at the bottom, `symbols.js` their symbols, `scopes.js` histogram, audio wave and numbers of what is in the frame at the moment. `tips.js` holds the short texts for everything inside a part, `words.js`, `text.js` and `more.js` all others, `manual.js` the manual, `flame.js` the logo that flickers |
| `tools/` | `logo/` holds the drawings of the logo and the app icon (one each for large, small and 16 px), `read-me-first.txt` goes into the package |
| `tests/` | the test run and its test-only additions |

## Fonts

Kode Mono for labels, Schibsted Grotesk for text, JetBrains Mono for numbers. All three are under the SIL Open Font License, their licences lie beside them in `ui/fonts/` and go into the app. The files are packed as woff2. In Kode Mono the axes for width and roundness were taken out, because the app only uses the weight; no letter looks different.

## The first name

The app was called databand2001.00. Projects ending in `.databand` still open and are saved in their place. The bundle identifier and the inner `databand://` address keep the old name so that settings survive, and so does the first word of every project file. Whoever has an Application Support folder `databand2001.00` keeps using it, because unsaved work names its files by their full path.

## Glass

`One Hot Pixel > Appearance > Glass Workbench` lets the blurred desktop show through the empty background. The page only leaves that background out (`data-glass` in `style.css`), the blur is a view of the Mac behind it (`pane` in `main.swift`). Parts, drawers, bar and picture stay solid. With Reduce transparency in System Settings nothing shows through.

## Projects and devices

A project (`.ohp`) is one file: the pictures as they were opened, then all variants and the bench as JSON, then 16 bytes with the version. It holds the whole folder up to 300 MB, above that only the pictures some variant uses. A device (`.dbdevice`) is JSON: parts, damage, creator, note and what it is based on, never a picture. Both carry a version number.

Unsaved work is written every 1.5 seconds to `~/Library/Application Support/One Hot Pixel/Recovery` and comes back by itself after a crash. If bringing it back crashes the app as well, it asks the next time. The devices of the shelf lie in `Devices` beside it.

## Keyboard

Tab goes over the parts, the open drawer, the buttons of the bar and, inside a part, its controls. Enter does what a click does, Delete repairs. Turning dials, scratching, heating and plugging wires in elsewhere need the pointer.

## Exporting

The Export… button opens a short menu, and what it saves is what you see. The picture is written as PNG. In Damage the file holds only what the view shows at its threshold, everything else transparent; for a clip as ProRes 4444, and for a whole folder too. The threshold counts per cell of a large picture, as in the view, so the file has the same shapes. Whole Folder sends every picture of the folder through the camera into a new folder. If a result can no longer be read, its name ends in `_unreadable` and it shows its last readable state.

Inside the app the file of a large picture is stored in tiles, so damage looks the same at every size.

## The second picture

Mixer, Image buffer, Video chip and File table can work with a second picture. Such a part stores `b: 'next'`, and `render.js` puts in the next picture of the folder just before the work begins; after the last comes the first, and pictures that can't be read are passed over. Projects from before keep the picture that was chosen by hand, or none.

## Clips

MP4, MOV and whatever else macOS can play. Sound is dropped, and clips above 60 frames a second are thinned to 60. Playing shows every frame, so a heavy camera runs slower the first time round. Export writes a clip as H.264 (MP4) or ProRes (MOV), both at sensor size. A frame that can no longer be read repeats the one before.

The video chip keeps full pictures at every change of scene and at regular distances, and only movement and corrections in between. It builds on what it plays back itself, so its rounding does not add up. The sensor has two readouts to scroll: how many pixels it has and how many pictures a second it takes. Fingers up is more, whichever way the Mac scrolls. All damage on it happens at that resolution. Behind it the camera goes on with a large picture, and the finished one is taken down to the size of the sensor, in the window and in every file. Where cables from two sensors meet, the finer one counts. Clips inside a project are unpacked to `Clips` in the Application Support folder and cleaned up at the next start.

## Large pictures

The sensor is as large as the picture, up to 24 megapixels, for a clip up to 3 (`Bytes.mega`). Projects from version 1.0 keep the size they were saved with. Every part was tuned on a picture of about 900 x 600. A larger one is read in several passes, each of that size, so a fault looks the same at every size and a preview shows what the export will show. While something moves, one thread makes previews; when it rests, another computes the exact picture. That one is shown and exported.

`tests/engine.js` holds a checksum for every part. If one changes, cameras that people saved give another picture: change it only on purpose.

`ui/engine/jpeg.js` replaced jpeg-js, whose rounding tables and settings it keeps. The licences of jpeg-js and of the encoder it builds on are in `ui/JPEG-LICENSE.txt`.

The app itself never goes online. The coffee link in the window for saving a device opens in your browser, and only when you click it; its address is fixed in `shell/main.swift`.

## What was taken out

Older projects must open and look the same. So nothing that was removed from the app is removed from the engine: in `parts.js`, `old` sockets and `rare` dials only show while something uses them, `gone` choices only while they are chosen, `was` fields only while they are damaged (the part then shows its whole old face, see `oldFace`), and parts that left their drawer still work.
