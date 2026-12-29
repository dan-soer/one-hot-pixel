# databand2001.00

Build a small digital camera on a workbench, damage it, and send pictures through.

- `./build.sh` makes `build/databand2001.00.app` (Apple and Intel Macs, macOS 14 or later). Needs Xcode.
- `./tests/run.sh` drives the real window, in the background, and saves screenshots to `build/test-out/`.
- `./tests/run.sh speed` measures how fast the window reacts. A click should show within 25 ms.

| Folder | Contents |
|---|---|
| `shell/` | the Mac side: window, menus, dialogs, files |
| `ui/` | the window. `app.js` holds the bench, the picture side, variants, menus and keys. `native.js` talks to the shell, `worker.js` runs the picture engine on its own threads and `render.js` hands it work and keeps the opened folder |
| | `parts.js` knows every part: its small drawing, its dials and its sockets. `open.js` draws the part close up, `cuts.js` the scratches and burns on the sensor, `damage.js` the cracks. `glue.js` connects them |
| | `devices.js` draws the devices from a short code (a seed and one letter for every click), `bar.js` the drawers and keys at the bottom, `symbols.js` their symbols, `scopes.js` histogram, vectorscope and audio wave. `words.js` and `text.js` hold all texts |
| `tools/` | `icon.swift` draws the app icon from the logo: `swift tools/icon.swift ui/assets/logo-dark.png shell/AppIcon.icns` |
| `tests/` | the test run and its test-only additions |

## Fonts

The four fonts lie in `ui/fonts/` and are not part of the repository, because their licences do not allow handing them on. Without them the app uses the fonts of the Mac. The app must not be shared before there is an app licence for Diatype Mono, and the ones for Golf and KMR Melange are cleared.

The plan is in `../BUILD-PLAN.md`. Step 1 (app frame) is done. `ui/engine.js` and `ui/pipeline.js` come from the design prototype and are replaced in step 2.

`ui/jpeg-encoder.js` is jpeg-js, BSD licence, see `ui/JPEG-LICENSE.txt`.
