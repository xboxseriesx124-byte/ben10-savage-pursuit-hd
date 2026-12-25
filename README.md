# Ben 10 · Savage Pursuit HD 5.5

**[Windows EXE](https://github.com/xboxseriesx124-byte/ben10-savage-pursuit-hd/releases/download/v5.5.0-experimental.1/Ben10-HD-v5.5-Experimental.exe)** · **[Android APK](https://github.com/xboxseriesx124-byte/ben10-savage-pursuit-hd/releases/download/v5.5.0-experimental.1/Ben10-HD-v5.5-Experimental.apk)** · [Release notes](docs/notes-v5.5.md) · [Report a bug](https://github.com/xboxseriesx124-byte/ben10-savage-pursuit-hd/issues/new?template=bug-report.md)

Play a six-stage campaign and six **Operation Mutant** missions as Ben and 12 aliens. This unofficial fan project runs offline. **V5.5 is an experimental release for Windows and Android** with English menus and instructions. You may encounter animation, collision, performance or save issues.

## Alien combos and specials

Hold **J**, **Space**, **Attack** on touch or **X** on a gamepad to chain three attacks. Tap **U**, **Special** or **D-pad Down** for the current alien’s signature move. If a combo hit is still playing, the special waits for the next opening. The small meter beneath your health shows the current move and recharge. The three marks show which combo hit you are on.

A special spends its charge when it fires. Switching forms keeps the remaining recharge time. Auto-fire can chain ranged attacks. Only you can trigger a special.

**Watch all 48 moves** in the paused Omnitrix. Press **Tab** and then **I** or open **List** on the live dial and tap **Move List**. Choose an alien with the left and right arrows. Pick a move to replay it. The preview uses its own practice character and leaves the level, your health and timers unchanged.

![Wildmutt demonstrating Predator Blitz in the Omnitrix move list](docs/moves-v5.5.jpg)

| Alien | Attack sequence | Special | Effect |
| --- | --- | --- | --- |
| Heatblast | Fireball → Twin Flame → Flare | Solar Nova | Ignite nearby targets on both sides. |
| Wildmutt | Claw → Lunge → Maul | Predator Blitz | Pounce and rake enemies along your path. |
| Diamondhead | Fan → Cross → Spear | Crystal Fault | Raise crystal spires in front of you. |
| XLR8 | Dash → Low Cut → Ram | Sonic Break | Blitz through enemies in a straight line. |
| Grey Matter | Pulse → Fork → Surge | EMP Grid | Discharge an electric field around you. |
| Four Arms | Twin Jab → Hooks → Hammer | Seismic Crush | Slam the ground and launch two shockwaves. |
| Stinkfly | Goo → Split → Venom | Acid Rain | Fire four volleys of spreading acid. |
| Ripjaws | Bite → Rake → Chomp | Tidal Frenzy | Bite three times to recover health. |
| Upgrade | Optic Ray → Cannon → Lance | Overclock | Track targets with five alternating beams. |
| Ghostfreak | Swipe → Spiral → Phase | Spectral Rift | Strike in every direction under a phase shield. |
| Cannonbolt | Roll → Ricochet → Ram | Meteor Drive | Roll through a crowd and detonate on contact. |
| Wildvine | Lash → Vine Lift → Twin Thorns | Thorn Bloom | Erupt in a thicket of roots on both sides. |

![Team finishers against eight bosses in Campaign and Operation Mutant](docs/finishers-v5.4.jpg)

## Ben and team finishers

- **Chain a jab, cross and uppercut.** Hold Attack or time three presses. Jump and attack to throw a diving punch. Ben can hit a target as his fist extends. Each punch hits each target once.
- **Dodge just before impact.** A hit avoided in the opening 115 milliseconds of a roll or dodge earns a counter. Connect within 1.35 seconds for three extra points of base damage. Campaign enemies and bosses apply their usual damage scaling.
- **Watch the reticle.** The aim assist favors visible threats in front of you and gives priority to enemies winding up an attack. Amber means danger. Hold Attack to keep tracking while retreating. Release it to switch targets. The hit counter appears after three hits.
- **Land a finishing blow.** The first eligible manual kill triggers a short team attack. Later finishes require a chain of hits, a heavy punch, a counter or a rush, with eight seconds between regular finishers. A boss defeat bypasses that cooldown. Auto-fire skips routine cut-ins. The world holds its position during the move. Turn **Team finishers** off in Options to keep playing without the pause. Turning off **Visual effects** also disables the cut-ins.

## Family support

Gwen and Grandpa Max join Ben at the Rust Bucket. They follow the two Transmodulator signals and send route hints over the radio. In Operation Mutant, the team tracks a new signal from Amber Coast to Electric City. Each victory unlocks a short mission report on the results screen.

Both follow you through the stages. They run, jump across gaps and ride moving platforms. Gwen prioritizes flying enemies and can slow regular Operation Mutant enemies. Max uses his blaster to cover nearby ground threats. Their shots respect walls. If you fly ahead or leave them behind, they regroup at a safe landing spot.

You control Ben and his 12 alien forms. Gwen and Max are autonomous, invulnerable allies. Together they can deal up to a quarter of a boss’s starting health. You land the final blow. They can attack throughout a stage, with one emergency assist each per attempt.

| Ally | Trigger | Effect |
| --- | --- | --- |
| Gwen | The next regular hit at 60 HP or less | Blocks the hit and shields you for 2.8 seconds. |
| Grandpa Max | 30 HP or less | Sends a kit that restores 30 HP after a one-second throw. |

A fall into a pit is still fatal. The action continues during radio calls. Open the Omnitrix to hide the radio panel while choosing a form.

![Gwen and Max running, jumping and fighting](docs/team-v5.4.jpg)

## Play on Windows

Run `Ben10-HD-v5.5-Experimental.exe` on **64-bit Windows 10 or 11**. The game is portable. Windows may display an unknown publisher warning because the EXE is unsigned.

If you played an earlier Windows build, close the game and back up `%APPDATA%\Ben10-SavagePursuit-Remaster` before updating. These builds share a save folder.

Choose **Play** for the campaign or **Operation Mutant** for the mission map. Press **F11** to toggle full screen or **M** to mute the game.

## Install on Android

Read the [WebView test results](#test-results-and-limitations) before installing this experimental APK.

1. Use **Android 8.0 or later** with an up-to-date Android System WebView. On some devices, Chrome provides WebView.
2. Open `Ben10-HD-v5.5-Experimental.apk` on your device. Android may warn you about installing an app from outside the store. If needed, allow your file manager to install this APK and revoke that permission afterward.
3. Hold the device in landscape. Choose **Play** for the campaign or **Operation Mutant** for the extra missions.

**Keep your save.** If you have a previous Android build signed with the same test key, install the update over it. Uninstalling the game or clearing app data deletes local progress. Windows and Android have separate saves.

## Verify your download

Compare the SHA-256 value for your file with its entry in [SHA256SUMS.txt](https://github.com/xboxseriesx124-byte/ben10-savage-pursuit-hd/releases/download/v5.5.0-experimental.1/SHA256SUMS.txt). Run the matching command from the download folder.

**Windows EXE in PowerShell**

```powershell
Get-FileHash .\Ben10-HD-v5.5-Experimental.exe -Algorithm SHA256
```

**Android APK on Linux**

```sh
sha256sum Ben10-HD-v5.5-Experimental.apk
```

## Use the Omnitrix

Tap the watch or press **Z** to open the dial. **The action keeps going.** The dial temporarily replaces the score in the top row. Keep holding a direction and use a second finger to turn or activate it. Swipe across the dial, use its arrows or press **Q/E** to cycle through the silhouettes. To transform, tap the center or press **Z** or **Enter**. Press **Esc** to cancel.

![Ben turns the Omnitrix and presses the dial while standing, running and jumping](docs/omnitrix.jpg)

The watch turns red while it recharges. Confirm a new form during this time to queue the transformation. A sound tells you when the watch is ready again.

Need time to choose? Tap **LIST** or press **Tab** to pause the action and see Ben and all 12 aliens at once. Some story sequences temporarily lock transformations.

With the dial closed, you can switch directly using the number row or numeric keypad and the letter shortcuts below. Press **0** to return to Ben.

| Key | Alien | Key | Alien | Key | Alien |
| --- | --- | --- | --- | --- | --- |
| 1 | Heatblast | 5 | Diamondhead | 9 | Stinkfly |
| 2 | Cannonbolt | 6 | XLR8 | Q | Ripjaws |
| 3 | Wildmutt | 7 | Four Arms | E | Upgrade |
| 4 | Wildvine | 8 | Grey Matter | R | Ghostfreak |

## Move and fight

| Action | Touch | Keyboard |
| --- | --- | --- |
| Move | Hold a direction. Slide between the arrows to reverse. | A/D or ←/→ |
| Attack | Hold Attack to repeat. Slide up while holding to jump and keep firing. | J or Space |
| Alien special | Tap Special above Jump. | U |
| Jump | Tap Jump. Hold to fly as Stinkfly or glide as Ghostfreak. | W, K or ↑ |
| Roll or dodge | Tap Roll as Ben on the ground. In the air or as an alien, tap Dodge. | L or Shift |
| Pause | Tap the top-right pause button or use Android Back. | Esc |
| Quick swap | Tap the swap button with Master Control enabled. | C |

On a compatible Xbox-style controller, use the D-pad or left stick to move, **A** to jump, **X** to attack, **RB** to dodge, **Y** to open or confirm the Omnitrix, **LT/RT** to cycle forms, **LB** to open the list and **Start** to pause.

- **Walls and ceilings** stop fast movement. Thin platforms let you jump through from below. Stay on the upper route through the ruins to use the new crossing. Step away from an obstacle before transforming if a larger form cannot fit.
- **Stomp** a regular enemy by landing on its head. Hold Jump to bounce higher. Avoid landing on bosses and mines.
- **Dodge** in the direction you want to move. The orange ring shows the cooldown. After an air dodge, land before trying another.
- **Aim** with the green target marker. Ranged attacks lead moving enemies and keep tracking while you back away. In close combat, Ben and the aliens can turn to strike a nearby enemy behind them.
- **Counterattack** when a boss pauses. Wait for the attack line to lock, move out of its path and look for **ATTACK!** during recovery.

In **Options**, adjust music and sound effects separately. Touch devices also offer three button sizes. Enable **Auto-fire** to let Heatblast, Diamondhead, Grey Matter, Stinkfly and Upgrade shoot when they have a target in range. This setting starts off. If the game slows down, try disabling visual effects or using classic campaign graphics.

## Ben’s Outfits and Master Control

Open **Ben’s Outfits** from the main menu or the campaign pause screen. Choose Classic, Pilot, Polar, Shadow, Patrol or Solar. The game remembers your choice in both modes. Outfits change Ben’s appearance during play and leave his abilities and the title artwork unchanged.

**Unlock Master Control** by finishing the campaign or banking **9 DNA samples** in Operation Mutant. A mission saves your best result after a win, up to three samples. Improving a score from one to three adds two samples to your total. All 12 aliens are available from the start.

Enable Master Control in the full Omnitrix list or on the outfits screen. You can then swap between your last two forms, jump again in midair and dodge every 0.39 seconds instead of 0.78. Use the same switch to disable it.

## Operation Mutant

Choose **Origin** or **Rupture** on the mission map. Each sector has three missions, with 18 DNA samples across both sectors.

| Sector | Mission | Boss | What to watch for |
| --- | --- | --- | --- |
| Origin | Amber Coast | Carapace | Jump over shockwaves when the boss closes in. |
| Origin | Spore Woods | Mist Queen | Move out of the dive path, then slip between shots. |
| Origin | Lab Core | Steel Titan | Keep room to jump when the boss lands. |
| Rupture | Crimson Caldera | Basalt | Watch for scorpion darts and jump over the boss’s shockwaves. |
| Rupture | Glass Fjord | Frostwing | Dodge the marked dive and look for gaps in the barrage. |
| Rupture | Electric City | Dynamo | Change direction after the aim locks and jump over the waves that follow a charge. |

## Releases

| Platform | Download | Notes |
| --- | --- | --- |
| Windows 10/11, 64-bit | [V5.5 portable EXE](https://github.com/xboxseriesx124-byte/ben10-savage-pursuit-hd/releases/download/v5.5.0-experimental.1/Ben10-HD-v5.5-Experimental.exe) | [V5.5](docs/notes-v5.5.md) |
| Android 8.0+ | [V5.5 APK](https://github.com/xboxseriesx124-byte/ben10-savage-pursuit-hd/releases/download/v5.5.0-experimental.1/Ben10-HD-v5.5-Experimental.apk) | [V5.5](docs/notes-v5.5.md) |
| Windows 10/11, 64-bit | [V5.4 portable EXE](https://github.com/xboxseriesx124-byte/ben10-savage-pursuit-hd/releases/download/v5.4.0-experimental.1/Ben10-HD-v5.4-Experimental.exe) | [V5.4](docs/notes-v5.4.md) |
| Android 8.0+ | [V5.4 APK](https://github.com/xboxseriesx124-byte/ben10-savage-pursuit-hd/releases/download/v5.4.0-experimental.1/Ben10-HD-v5.4-Experimental.apk) | [V5.4](docs/notes-v5.4.md) |
| Windows 10/11, 64-bit | [V5.3 portable EXE](https://github.com/xboxseriesx124-byte/ben10-savage-pursuit-hd/releases/download/v5.3.0-experimental.1/Ben10-HD-v5.3-Experimental.exe) | [V5.3](docs/notes-v5.3.md) |
| Android 8.0+ | [V5.3 APK](https://github.com/xboxseriesx124-byte/ben10-savage-pursuit-hd/releases/download/v5.3.0-experimental.1/Ben10-HD-v5.3-Experimental.apk) | [V5.3](docs/notes-v5.3.md) |
| Windows 10/11, 64-bit | [V4 portable EXE](https://github.com/xboxseriesx124-byte/ben10-savage-pursuit-hd/releases/download/v4.0.0-experimental.1/Ben10-HD-v4-Experimental.exe) | [V4](docs/notes-v4.md) |
| Windows 10/11, 64-bit | [V3 portable EXE](https://github.com/xboxseriesx124-byte/ben10-savage-pursuit-hd/releases/download/v3.0.0-experimental.1/Ben10-HD-v3-Experimental.exe) | [V3](docs/notes-v3.md) |

[V5.5 release and checksums](https://github.com/xboxseriesx124-byte/ben10-savage-pursuit-hd/releases/tag/v5.5.0-experimental.1) · [Browse all releases](https://github.com/xboxseriesx124-byte/ben10-savage-pursuit-hd/releases)

The V3 and V4 Windows builds have Portuguese menus.

## Run from source

From the repository root, start a local web server and open [the game](http://127.0.0.1:8765/).

```sh
python3 -m http.server 8765 --bind 127.0.0.1 --directory game
```

## Build the Windows EXE

On x86-64 Linux, install Bash, Node.js 22.12 or later, npm, curl, unzip, dpkg-deb, binutils, diffutils and coreutils. Run the build from the repository root.

```sh
bash pack/build.sh
```

The first build downloads Electron and the packaging tools. The script checks the packaged files against the source and writes the portable EXE to the project root.

## Build the Android APK

The Android app in `android/` serves the files in `game/` to WebView locally. The manifest requests no internet permission. The package name is `br.com.savagepursuit.hd`, with minimum API level 26 and target API level 35.

On x86-64 Linux, install Bash, JDK 17 or 21 with keytool, Python 3, curl, unzip and coreutils. The first build downloads Android SDK Platform 35 and Build Tools 35.0.1 under the [Android SDK terms](https://developer.android.com/studio/terms) and verifies their SHA-256 checksums.

```sh
bash android/build.sh
```

The script verifies alignment, the signature and every packaged game file. It stores your test key and password in `.ben10-android-signing` next to the project directory. Set `BEN10_SIGNING_DIR` to choose another private location. Keep those files out of version control. Android requires the same signing key for updates, so a build signed with your own key cannot update the published APK in place.

## Run the tests

Use Node.js 22 or later and Python 3.9 or later. Build the APK first. To use a specific Chromium executable, set `CHROMIUM` to its path.

```sh
node --test tests/*.test.cjs
python3 -m pip install playwright
python3 -m playwright install chromium
python3 tests/mobile.py
python3 tests/special-touch.py
python3 tests/alien-combat.py
python3 tests/live.py
python3 tests/profile.py
python3 tests/layout.py
python3 tests/walls.py
python3 tests/enemy-walls.py
python3 tests/traversal.py
python3 tests/companions.py
python3 tests/squad-combat.py
python3 tests/combat.py
python3 tests/tactics.py
python3 tests/campaign.py
python3 tests/mutantes.py
```

## Test results and limitations

- **Android.** The 5.5 package passed signature, alignment and file checks. We tested touch input in Chromium with the packaged assets. The previous 5.2 APK installed on an Android 14 x86-64 emulator. Android reported the expected version and SHA-256. Its WebView 113 renderer crashed at startup. A separate test app showing a single static HTML heading also crashed at the same point in WebView. Gameplay on a physical Android device remains unverified. Please include your device model and Android System WebView version in any report.
- **Windows.** Wine 12 launched the portable EXE. The campaign, jumps, live dial, alien list, transformations and full screen worked in that test. Native Windows and audio playback in Wine remain unverified.
- **Gameplay.** All 58 combat, movement, physics and support tests passed. An offline keyboard test checks all three combo steps, special timing, recharge and distinct poses for all 12 aliens in both modes. It re-centers the player between ticks to isolate the attacks. The touch test opens the move list and uses Heatblast in both modes. Companion tests covered the four campaign routes with combat isolated and six Operation Mutant missions with combat enabled. A separate test checked aiming, wall obstruction, support cooldowns, pausing and the boss damage limit. We tested every playable form at the jungle gate and exercised 44 campaign enemy spawns. A separate replay used movement and jump inputs to cross the four platform stages as Ben with damage and stomp bounces disabled. The campaign test advanced through all six stages using scripted transitions and simulated boss damage. Simulated controls completed all six Operation Mutant missions and collected 18 DNA samples.

## Design references

The campaign follows the original in-game comic. The new dialogue and support events are original to this build. Character research included the TVmaze episode guides for [Truth](https://www.tvmaze.com/episodes/92257/ben-10-2x01-truth), [Dr. Animo and the Mutant Ray](https://www.tvmaze.com/episodes/92268/ben-10-2x12-dr-animo-and-the-mutant-ray) and [The Return](https://www.tvmaze.com/episodes/92280/ben-10-3x11-the-return-1). Technical references included the [Box2D collision documentation](https://box2d.org/documentation/md_collision.html) and Glenn Fiedler’s [Fix Your Timestep!](https://gafferongames.com/post/fix_your_timestep/). The game uses its own collision solver.

## Credits

This unofficial fan project is unaffiliated with Cartoon Network or its partners. Ben 10, Savage Pursuit, the characters, trademarks and original materials belong to their respective owners. The game uses Phaser, PIXI and DragonBones. See the [font licenses](game/assets/fonts).
