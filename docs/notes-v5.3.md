# Savage Pursuit HD 5.3 for Windows and Android

**Experimental fan build.** Back up your saves before testing. This unofficial project runs offline. All menus, radio messages and mission reports are in English.

**[Windows x64 EXE](https://github.com/xboxseriesx124-byte/ben10-savage-pursuit-hd/releases/download/v5.3.0-experimental.1/Ben10-HD-v5.3-Experimental.exe)** · **[Android APK](https://github.com/xboxseriesx124-byte/ben10-savage-pursuit-hd/releases/download/v5.3.0-experimental.1/Ben10-HD-v5.3-Experimental.apk)** · [SHA-256 checksums](https://github.com/xboxseriesx124-byte/ben10-savage-pursuit-hd/releases/download/v5.3.0-experimental.1/SHA256SUMS.txt)

## Meet the team

Look for Gwen and Grandpa Max near the Rust Bucket. Both are support characters. Ben and the 12 aliens remain playable. You can keep moving while a radio call comes in.

- Gwen follows the signal from Dr. Animo’s missing parts. At 60 HP or less, she blocks the next regular hit and shields Ben for 2.8 seconds.
- Grandpa Max gives directions near dead ends. At 30 HP or less, he sends a first aid kit that restores 30 HP. His throwing arm now bends at the elbow, and his fingers hold the kit until release.
- Each assist is available once per stage attempt. Neither rescues Ben from a fatal fall.
- In Operation Mutant, track a signal across six missions. Gwen analyzes samples, Max isolates the relays and the team reports back after each victory.

![Gwen, Grandpa Max and XLR8 in the Android layout](https://raw.githubusercontent.com/xboxseriesx124-byte/ben10-savage-pursuit-hd/v5.3.0-experimental.1/docs/field-v5.3.jpg)

## Movement, combat and expressions

- Solid walls, ceilings and terrain stop fast dashes, rolls and knockback. Each form has its own physical size. Move away from a low ceiling if a larger form needs more room.
- Moving decks carry the player. Thin platforms allow jumps from below. A new perch on the upper route through the ruins helps Ben cross the gap on the return trip.
- Patrols, flying enemies and shots respect solid terrain. Auto-aim checks the line of sight. Enemy windups and recovery windows remain visible.
- Ben, aliens, enemies and bosses show new reactions to movement or combat. The Omnitrix stays open if you tap it during a roll. The wrist gesture waits until the roll finishes.

## Installation and testing

The portable EXE targets 64-bit Windows 10 and 11. It is unsigned, so Windows may show an unknown publisher warning. The APK requires Android 8.0 or later and an up-to-date Android System WebView. Install over the previous build signed with the same test certificate to keep your progress. Uninstalling deletes the local save.

We tested with Chromium and Wine on Linux. Native Windows and physical Android devices remain unverified. A previous build encountered a renderer crash on an Android 14 emulator running WebView 113. See the [test notes](https://github.com/xboxseriesx124-byte/ben10-savage-pursuit-hd/blob/v5.3.0-experimental.1/README.md#test-results-and-limitations).

[Report an issue](https://github.com/xboxseriesx124-byte/ben10-savage-pursuit-hd/issues/new?template=bug-report.md) with your version, device, stage, character and steps to reproduce it.
