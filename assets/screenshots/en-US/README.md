# Store screenshots: 1.12.0 (build 19)

**1.12.0 (2026-12-11):** craft frames first, larger headlines and no brand pill; frame 1 puts a Codex-generated scene of an older and a younger hand making a card (`art/hero-scene.png`, from `art/feature-scene.png`; `art/hero-hands.png` behind the text) under the headline, with a smaller device on the left. New iPhone captures in `raw/iphone/` (same app UI as 1.11.0, simulator `CA Preview iPhone 17 Pro Max`, iOS 26.5); iPad and Android frames reuse the 2026-12-04 captures in `originals/`. The feature graphic uses `art/feature-scene.png` and the app's own type. `preview/iphone-6.9.mp4` is a 26-second App Preview (886 by 1920, 30 fps, silent stereo track) cut from a `simctl io recordVideo` recording of the same capture run: the splash with the new icon, Find an activity, the greeting card, matching, family-photo matching and looking together. Nothing in it is drawn or edited. Prompts are in `PROMPTS.md`.

## 1.11.0 (build 18)

Eight frames per device: iPhone JPEGs at 1320 by 2868 pixels, iPad JPEGs at 2064 by 2752 pixels, and Google Play phone JPEGs at 1440 by 2560 pixels (9:16). The native PNG captures are kept in `originals/`. `manifest.json` records SHA-256 hashes, the source commit and the capture environment. These marketing files are not declared in the app bundle.

## Captures

Taken on 2026-12-04 from `f70cc6ad` (1.11.0+18) on the iPhone 17 Pro Max and iPad Pro 13-inch (M5) simulators (iOS 26.5, device language en-US) and a Pixel 7 emulator (Android 16), with `scripts/capture_store_screens.sh` and `scripts/capture_play_screens.sh`. Both run `integration_test/store_screens_test.dart`, which drives the real app to each screen and pauses while the host saves it. Captures 07 and 08 are new: Find an activity narrowed to Making and crafts, and the Make a greeting card activity card.

- **Status bar:** set to 9:41 (`xcrun simctl status_bar` on iOS, System UI demo mode on Android).
- **Debug banner:** hidden for capture only; a release build never shows it.
- **Device language:** the simulator must be in US English. A Vietnamese simulator made the app start in Vietnamese and the test could not find its English labels.
- **Demo photos:** the two photos went through the app's own normalize-and-store import steps. `originals/iphone/native-picker.png` and `originals/ipad/native-picker.png` show the same photos chosen in the real system picker.

## Composition

`scripts/compose_store_frames.py <iphone|ipad|android>` builds every frame: a generated craft-table backdrop (`art/backdrop-sage.png`, `backdrop-sun.png`, `backdrop-clay.png`, rotating frame by frame), the "Creative Activities" label in a sun-pale pill, the headline and supporting text from `metadata/app-store.en-US.json` in Atkinson Hyperlegible Next (the app's type), and a drawn ink bezel with a soft shadow. The capture is only scaled and clipped to the rounded screen; nothing in it is drawn or edited. The device sits at the same height in every frame and runs off the bottom edge. The metadata `raw` field says which capture each frame uses.

Codex's built-in image generation made only the backdrops (prompts in `PROMPTS.md`) and, earlier, the two demo photos. No private photos or identifiable people are used. `art/parchment-backdrop.png` stays for `scripts/compose_feature_graphic.py`.

## What each frame shows

1. The four-tile starter (Simple Dementia Activities).
2. Find an activity, narrowed to Making and crafts.
3. The Make a greeting card activity card: materials and steps.
4. Matching with the two imported demo photos.
5. A found pair, with no timer or score.
6. Looking at a demo photo together.
7. The comfort sheet with its 4/6/8/12 choices.
8. The included picture library.

All 24 frames were inspected after composition.

## Limits

Native capture is simulator evidence. It does not establish physical-device accessibility, previous-release data migration, airplane-mode behavior, caregiver comprehension or redistribution rights for inherited app artwork.
