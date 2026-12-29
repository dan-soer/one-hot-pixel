# Taking part

Thank you! Bugs, ideas and devices are as welcome as code. Please keep to the [code of conduct](CODE_OF_CONDUCT.md).

## Without code

Use the [issue forms](https://github.com/dan-soer/one-hot-pixel/issues/new/choose): share a device, report a bug, suggest something. For security problems see [SECURITY.md](SECURITY.md).

## With code

1. For anything larger than a small fix, open an issue first, so we can agree on it.
2. Read [how it works](docs/how-it-works.md).
3. Branch off `main`, then run `./tests/run.sh`. It drives the real window in the background, and every group has to end with `ALL PASSED`.
4. Open a pull request with a picture if anything looks different.

## What matters here

- **Every fault changes real bytes.** Nothing is painted onto the picture.
- **Old cameras keep giving the same picture.** `tests/engine.js` holds a checksum for every part. Change one only on purpose, and say so.
- **It has to feel quick.** A click shows within 25 ms (`./tests/run.sh speed`).
- **Less is more** in the window. No new libraries without a good reason.
- **Files from strangers are not trusted.** Whatever a device or project can hold goes through `ui/check.js`.

Your contribution comes under the licence of the project, the GNU GPL, version 3.
