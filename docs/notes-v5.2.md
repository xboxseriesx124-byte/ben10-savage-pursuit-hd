# Savage Pursuit HD 5.2 for Windows and Android

**Experimental pre-release for testing.** This unofficial fan build includes the six-stage campaign, six Operation Mutant missions and 12 aliens. Both versions run offline.

**[Windows EXE](https://github.com/xboxseriesx124-byte/ben10-savage-pursuit-hd/releases/download/v5.2.0-experimental.1/Ben10-HD-v5.2-Experimental.exe)** · **[Android APK](https://github.com/xboxseriesx124-byte/ben10-savage-pursuit-hd/releases/download/v5.2.0-experimental.1/Ben10-HD-v5.2-Experimental.apk)** · [SHA-256 checksums](https://github.com/xboxseriesx124-byte/ben10-savage-pursuit-hd/releases/download/v5.2.0-experimental.1/SHA256SUMS.txt) · [Full controls](https://github.com/xboxseriesx124-byte/ben10-savage-pursuit-hd/blob/v5.2.0-experimental.1/README.md#move-and-fight)

## What’s new

- **English menus and instructions.** The game and project documentation now use English.
- **Live Omnitrix dial.** Tap the watch or press **Z**. Cycle through silhouettes with the on-screen arrows or **Q/E**, then tap the center or press **Z** or **Enter** to transform. The selector replaces the score at the top of the screen. Hold a direction with one finger and use the other to choose. Ben turns the dial on his left wrist and presses it with his right palm, even in midair. Tap **LIST** or press **Tab** to pause and see all 12 aliens and Ben.
- **Watch feedback.** The dial turns red while it recharges. Four distinct sounds signal a turn, a press, cooldown and readiness.
- **New missions and rewards.** The Rupture sector adds Crimson Caldera, Glass Fjord and Electric City, each with a new boss. Pick one of six outfits for Ben. Master Control unlocks a second jump, quick swaps and faster dodge recovery.
- **Ben’s roll.** Tap **Roll** or press **L** on the ground to roll through danger. The same control performs a dodge in the air. Land before using another air dodge.
- **Movement during attacks.** Ben and the aliens keep moving their legs as they attack, including when backing away. Their poses change through takeoff, the top of a jump, the fall and landing.
- **Rebalanced audio.** Repeated shots and impacts overlap less, enemy attacks stand out more clearly and the music and effects have separate volume controls.

## Windows 10 and 11, 64-bit

Download and run `Ben10-HD-v5.2-Experimental.exe`. The game is portable and unsigned, so Windows may warn you about an unknown publisher. If you played an earlier Windows build, close the game and back up `%APPDATA%\Ben10-SavagePursuit-Remaster` before testing V5.2.

Use **A/D** to move, **W** to jump, **J** to attack and **L** to roll or dodge. Press **F11** to toggle full screen.

## Android 8.0 or later

Update Android System WebView and open `Ben10-HD-v5.2-Experimental.apk` on your Android device. The build uses a test certificate. Android may ask for permission to install from your file manager. If you grant it, turn it off again after installation.

For a previous build signed with the same key, install V5.2 over it to keep your progress. Uninstalling the app or clearing its storage deletes your save. Hold the device in landscape to play.

## Getting started

Windows and Android saves are separate. Choose **Play** for the campaign or **Operation Mutant** for the mission map. To unlock **Master Control**, finish the campaign or collect nine DNA samples across completed missions.

## Test results and limitations

- **Android.** The signed APK installed on an Android 14 x86-64 emulator. Android reported the expected version and SHA-256. Its WebView 113 renderer crashed at startup. A separate test app showing a single static HTML heading also crashed at the same point in WebView. Gameplay on a physical Android device remains unverified. Please include your device model and Android System WebView version in any report.
- **Windows.** Wine 12 launched the portable EXE. The campaign, jumps, live dial, alien list, transformations and full screen worked in that test. Native Windows and audio playback in Wine remain unverified.
- **Gameplay.** All 17 movement and combat tests passed. Chromium tests exercised touch input using the APK assets, including selecting an alien while moving. The campaign test advanced through all six stages using scripted transitions and simulated boss damage. Simulated controls completed all six Operation Mutant missions and collected 18 DNA samples.

## Help test this build

Please try firing while moving backward, changing forms mid-jump and dodging a boss attack. Check that the watch’s sounds follow the effects volume and mute setting.

[Report a bug](https://github.com/xboxseriesx124-byte/ben10-savage-pursuit-hd/issues/new?template=bug-report.md) with your Windows or Android version, stage, character, controls and steps to reproduce the issue. On Android, include the device model and WebView version if you know it.

[Previous Windows release (V4)](https://github.com/xboxseriesx124-byte/ben10-savage-pursuit-hd/releases/tag/v4.0.0-experimental.1)
