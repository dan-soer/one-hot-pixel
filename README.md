# databand2001.00

Build a small digital camera on a workbench, damage it, and send pictures through.

- `./build.sh` makes `build/databand2001.00.app` (Apple and Intel Macs, macOS 14 or later). Needs Xcode.
- `./tests/run.sh` drives the real window, in the background, and saves screenshots to `build/test-out/`.

| Folder | Contents |
|---|---|
| `shell/` | the Mac side: window, menus, dialogs, files |
| `ui/` | bench, monitor, camera parts. `native.js` talks to the shell, `variants.js` holds undo and variants |
| `tests/` | the test run and its test-only additions |

The plan is in `../BUILD-PLAN.md`. Step 1 (app frame) is done. `ui/engine.js` and `ui/pipeline.js` come from the design prototype and are replaced in step 2.

`ui/jpeg-encoder.js` is jpeg-js, BSD licence, see `ui/JPEG-LICENSE.txt`.
