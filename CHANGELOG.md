# Changes

The form follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), the numbers follow [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added

- Five photos and a clip of 13 seconds come with the app, in place of the drawn test pictures. Projects made with those still open
- A short introduction of five pages, the last one with all shortcuts. It opens the first time the app starts, later with the ? button
- `Delete` for a variant, with a right click. Undo brings it back
- `Save Changes` for a device you opened up and changed. The old one goes to the Trash
- The original stands beside the variants, so Compare can always go back to it
- Names on the keys below the picture
- The version number in `One Hot Pixel > About`
- The Filter has nine sliders, one for each range. Low and High set all nine at once
- A second oscillator can be plugged into an oscillator, with five ways to combine the two
- Eight pads on the Sampler, each marks an eighth of the picture
- Every control inside a part has a short tip
- The screens of Sampler, Filter, Delay, Distortion and Bitcrusher show the picture that comes in, in red, green and blue
- Heat on the sensor leaves burnt wells, on the sensor and in the picture. Heat in older projects stays as it was
- A new app icon: a white flame on black
- A part from a drawer shows which cable it goes into: that one lights up

### Changed

- The finished picture and every exported file have the resolution of the sensor. Before, a lower resolution only made the picture coarser. This also goes for older projects
- The app itself is a third smaller, and large pictures and clip exports take less memory
- New drawings for the devices. In the save window one click brings a new one, a right click or Delete goes back. Devices you already have get a new look, always the same one, and work as before
- Parts that work with a second picture take the next one of the folder
- 16 parts instead of 24, all newly drawn. The Data bus also does the work of the Mainboard: pull the middle of a line, and its bit arrives later. The Delay has a Wobble dial that does what the Flanger did, and the Flash memory has the address pins of the Controller
- Every part shows only what changes the picture clearly. The Image processor has 16 larger numbers instead of 128 small ones
- The drawers are Camera, Memory, Synth and Devices
- The Waveform editor is called Sampler
- Sliders and handles follow the pointer. The Mixer has a crossfader, the end of a file is pulled where it should stop
- The tools of the Flash memory lie on the card itself
- The screens of the Clock generator, the A/D converter and the Bitcrusher follow their dials
- A loose wire hangs, so it no longer looks repaired
- Dials that do nothing right now are grey and stay put
- The numbers in Scopes can be scrolled, from the first to the last
- The logo stands between Scopes and Variants, below the picture. In a small window its plate is narrower
- Thinner lines on the devices, and no patches behind the names on the bench
- While a part is open, signal cables that run across it are faint and take no clicks
- Names on the bench stand above the cables
- What you damage breaks apart: into two pieces, then three, then one goes missing
- A part that is plugged in can be dropped onto another cable
- Opening one picture adds it to the folder
- Four keys below the picture instead of seven. Each switches something on, pressing it again switches it off
- Compare waits at the left edge of the picture: pull the yellow dot in and the original appears
- A slider below the picture for the threshold in Damage, also while you are zoomed in. With a part open its name stands beside it
- The upper edge of the picture stays in one place, everything opens below it
- One click makes the picture large. F still shows it on the whole screen, always as it is at the moment
- Export… opens a short menu and saves what you see, in Damage only the damage
- The numbers are the third screen of Scopes, and show the middle of what is in the frame
- Only two menus, One Hot Pixel and File. Appearance is in the first one, Repair All with a right click on the bare bench, the manual in the About window
- Fewer keys: no single letters and numbers but F, no arrow keys on dials, no ⌘N and ⌥⌘S
- The About window has the logo and the coffee link
- No title bar: the three buttons stand on the workbench
- One line below a clip: play, time line, time and Export…
- The test clip stands behind the five test pictures, and your own pictures replace them all. A folder that can't be read changes nothing
- No numbers in the names of variants
- `Open…` also opens folders, `Save as Device…` takes the selection or the whole camera
- A click only ever damages, in three steps. Right click repairs that spot; beside everything it opens the menu of the part instead of wiping it
- Right click on the bare bench offers what you need most and leads to the introduction
- What is loose is plain yellow and no longer trembles
- Saving and importing devices are two clear buttons in the Devices drawer
- Light mode has blue ink, dark mode white ink. Glass is only for the workbench
- One key for the scopes. A click goes on to the next one
- Pictures keep their own size, up to 24 megapixels
- Repair and Repair All put everything back: damage, dials and choices, on every part
- `Save as Device…` only saves, the bench stays as it is. Every signal that is plugged in comes along
- A click on a whole camera in the Devices drawer puts it in the place of yours, in one step. Dragged onto a cable it still goes in between
- Leaving a part leads back to the view you had
- Parts you put down go to the nearest place with room, several of them together
- Mainboard, Controller, Flanger, Modulator, Feedback, Format and Hex editor are gone from the drawers. Projects that use them still open
- An opened device closes only with a click on the dotted line or the name
- With Option, a card stands beside what it explains and never over the picture. It is shorter, and explains the sensor surface, In, Out and the waves too
- The phase of a wave is given in degrees
- Clean Up tidies up once, a double click does nothing more
- Views are on the plain keys 1 to 4, Variants 5, Folder 6, Scopes G
- Shorter menus, cards and manual

### Removed

- The keys for Picture, Compare and Bytes, the vectorscope, the raw file, the export window, `Export Damage…` and the right click on the picture
- The Relief view, the choice of ink, the menu for the sensor size, Reset Dials and Shutter for a single part
- Reverb and Compressor from the drawers, Discharge from the Flash memory (Wear Down twice does the same), Clock line and Readout register on the sensor, a few sockets, dials and choices that did little. Projects that use any of these still open and look the same
- `Help > How It Works` has made way for the introduction. Who made the app is under `One Hot Pixel > About`

### Fixed

- Going from Compare to Damage quickly no longer shows the wrong picture
- The print on the sensor is no longer cut off after a picture of another shape
- ⌘Z right after turning a dial takes back only that turn
- A double click on a part no longer damages what is inside it
- The click that closes a menu does nothing else
- Fast strokes on the flash memory hit every cell on the way
- A part dropped beside the bench goes back to where it came from, and Esc puts back what you are dragging
- What changes nothing is no longer a step to undo
- Large photos show a finer first picture after a click
- A click beside the window for devices no longer throws away the name and the look
- Keys go to the open menu or window, not to what lies behind it, and a menu closes when the bench moves. The menu bar greys out what does nothing while a window is open
- With a cable pulled out, Damage and the numbers no longer show the old picture
- Holding S down takes one picture, not many
- Drawers always leave room for the picture
- The delete key inside a part no longer takes the part away
- Undo also moves the mark in Variants. Visits that change nothing no longer leave a variant
- Opening a drawer leaves the bench where it is, and the ? button stays in sight
- Zoomed in, two fingers move the picture in Damage too
- Dials turn the same way whichever way the Mac scrolls
- Saving a device says which parts it leaves out
- On a screen that is not Retina, two fingers now move the bench over its empty parts too

## [1.0.0] - 2026-12-29

The first version.

- A workbench for building a digital camera out of parts, each of which can be opened, damaged and rewired
- Devices to save, open up and hand on
- Variants that keep every change
- Clips and datamoshing in the video chip
- Views for damage, relief and bytes, and scopes for what is in the frame
- Export as PNG, MP4, ProRes, whole folders or the raw damaged file
