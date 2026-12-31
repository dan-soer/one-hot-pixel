<p align="center"><img src="docs/images/icon.png" width="128" alt="Icon of One Hot Pixel: a flame with one missing pixel"></p>
<h1 align="center">One Hot Pixel</h1>
<p align="center"><b>Not image editing but data editing.</b><br>
Enjoy databending without having to destroy your parents' old cameras.<br>
Experiment and share your Frankenstein devices.</p>
<p align="center">
<a href="https://github.com/dan-soer/one-hot-pixel/actions/workflows/tests.yml"><img src="https://github.com/dan-soer/one-hot-pixel/actions/workflows/tests.yml/badge.svg" alt="Tests"></a>
<a href="LICENSE"><img src="https://img.shields.io/badge/licence-GPL--3.0-ffbc00" alt="Licence: GPL 3.0"></a>
<img src="https://img.shields.io/badge/macOS-14%2B-555" alt="macOS 14 or later">
</p>

![A home-made device on the workbench, and the picture it bends](docs/images/device.png)

One Hot Pixel is a Mac app. You build a small digital camera on a workbench, damage its parts, and send pictures and clips through. Every fault changes the real bytes of your picture, nothing is painted on. Your original files are never changed.

## What you can do

| | |
|---|---|
| ![The CCD sensor, opened up](docs/images/sensor.png) | **Open a part and break it.** Scratch or heat the sensor, turn its dials, plug its wires in somewhere else. Right-click repairs. |
| ![The video chip with one full picture taken out](docs/images/datamosh.png) | **Datamosh clips.** Take a full picture out of the video chip, and the old one is pushed around by the new movement. |
| ![The Damage view with its slider and the histogram](docs/images/damage.png) | **See only the damage.** Everything else becomes transparent, and that is how you can export it too. |

- **Devices:** save a few parts, or the whole camera, as a device and hand it on as a file. It never contains your pictures.
- **Variants:** every visit to a part that changes something is kept. Go back to any of them and branch off.
- **Signals:** plug an oscillator into a dial, a wire or a clock, or two into each other.
- **Export:** PNG, MP4, ProRes, or a whole folder.
- **Offline:** the app itself never goes online.

## Get it

Download the DMG from the [latest release](https://github.com/dan-soer/one-hot-pixel/releases/latest). It needs a Mac with macOS 14 or later, Apple or Intel. The app is not signed with an Apple developer account yet, so macOS warns the first time. `Read Me First.txt` in the DMG says how to open it.

## Build it

You need a Mac with macOS 14 or later and Xcode.

```bash
git clone https://github.com/dan-soer/one-hot-pixel.git
cd one-hot-pixel
./build.sh
open "build/One Hot Pixel.app"
```

Then drop a picture, a folder or a clip on the window. Hold ⌥ over a part to read what it does. A short introduction opens the first time you start the app; the ? on the workbench opens it again, and the whole manual is under `One Hot Pixel > About`.

## Take part

Share a device, report a bug or suggest a part: [open an issue](https://github.com/dan-soer/one-hot-pixel/issues/new/choose). If you want to change the code, start with [CONTRIBUTING.md](CONTRIBUTING.md) and [how it works](docs/how-it-works.md).

If One Hot Pixel saved an old camera, you can [buy me a coffee ☕](https://buymeacoffee.com/dan.soer).

## Who made it

Created by [faroschaefer](https://github.com/faroschaefer) and [dan-soer](https://github.com/dan-soer), with the help of Claude.

## Licence

The code is free software under the [GNU General Public License, version 3](LICENSE). You may use, change and pass it on, also for money, as long as whoever gets it from you also gets the source under the same licence. It comes without any warranty.

**The name "One Hot Pixel" and the logo are not part of that.** They stay with the authors: `tools/logo/`, `shell/AppIcon.icns`, `docs/images/icon.png` and the flame drawn in `ui/flame.js`. If you publish a changed version, give it another name and another logo.

Pictures you make with the app are yours. Fonts and some JPEG parts come from others, see [THIRD-PARTY.md](THIRD-PARTY.md).
