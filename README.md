# databand2001.00

Build a small digital camera on a workbench, damage it, and send pictures through.

- `./build.sh` makes `build/databand2001.00.app` (Apple and Intel Macs, macOS 14 or later). Needs Xcode.
- `./tests/run.sh` drives the real window, in the background, and saves screenshots to `build/test-out/`.
- `./tests/run.sh speed` measures how fast the window reacts. A click should show within 25 ms.

| Folder | Contents |
|---|---|
| `shell/` | the Mac side: window, menus, dialogs, files |
| `ui/` | bench, monitor, camera parts. `native.js` talks to the shell, `variants.js` holds undo and variants, `worker.js` runs the picture engine on its own threads and `render.js` hands it work. `menus.js` holds the right-button menus, the ⌘K finder, settings, names for variants and the keyboard's way through the window |
| | `parts.js` knows every part: its far drawing, its dials and where its sockets sit. `open.js` is the part close up and the hands on it. `damage.js` and `damage.css` draw the damage marks and the two damage views |
| | `view.js` zooms the picture and moves the line between bench and monitor. `info.js` is the label you get with Option |
| `tests/` | the test run and its test-only additions |

The plan is in `../BUILD-PLAN.md`. Step 1 (app frame) is done. `ui/engine.js` and `ui/pipeline.js` come from the design prototype and are replaced in step 2.

`ui/jpeg-encoder.js` is jpeg-js, BSD licence, see `ui/JPEG-LICENSE.txt`.
