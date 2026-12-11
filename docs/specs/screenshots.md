# US screenshot specification

Canonical text and feature requirements: `metadata/app-store.en-US.json`. The 1.11.0 (build 18) iPhone, iPad and Google Play frames, originals and hashes are in `assets/screenshots/en-US/`; canonical metadata records the iPhone and iPad paths and, in `raw`, the capture each frame uses. Six to ten frames per device.

| Order | Headline | Supporting text | Proof |
| --- | --- | --- | --- |
| 1 | Easy Crafts for Seniors | 56 simple projects to make together. | Real Find an activity page, narrowed to Making and crafts, scrolled to the activities that fit. |
| 2 | Clear Steps, Simple Supplies | Everything you need on one card. | Real activity card (Make a greeting card) with its materials list. |
| 3 | Gentle Dementia Activities | Large pictures. No timer, no score. | Real four-tile gentle activity. No mock UI or clinical framing. |
| 4 | Use Your Own Family Photos | Choose photos already on your device. | Real imported-photo game with licensed or consented demonstration photos. |
| 5 | Look at Photos Together | One large picture at a time. | Real large-picture viewer with synthetic demonstration content, not invented UI. |
| 6 | No Timers. No Rush. | Enjoy each activity at your own pace. | Gentle mode without clock or score, not legacy gameplay. |
| 7 | Choose 4 to 12 Tiles | Make it as easy as feels right. | Actual supported 4/6/8/12 tile choices. |
| 8 | Eight Picture Packs Included | Ready to use, with no downloads. | Actual included picture-pack library; no remote download or airplane-mode simulation. |

From 1.12.0 (2026-12-11) the craft frames lead, matching the name and subtitle, headlines are larger and the brand pill is gone; frame 1 uses a generated craft-table scene with two hands (`art/hero-hands.png`). See [the conversion plan](../strategy/conversion-2026-12.md).

## Rules

UI dominates; one message per frame. Do not use invented interfaces, medical badges, review quotes, unimplemented sync, or identifiable private images without consent. Keep original captures for evidence. Capture iPhone and iPad separately using Apple's current required sizes. Check readability at search-result scale.

## Workflow

1. Build the exact candidate and record its commit.
2. Use a clean test installation and appropriate demo content.
3. Capture with `sh scripts/capture_store_screens.sh <iphone|ipad> <simulator-id>`. It runs `integration_test/store_screens_test.dart`, which drives the real app to each frame and pauses while the script saves the simulator screen. Alternatively, use `sh scripts/capture_ios_screenshot.sh <01-06> <iphone|ipad> <simulator-id>` on a screen you reached by hand, which is needed to show the real photo picker. Neither tool renders mock UI.
4. Compose the frames with `python3 scripts/compose_store_frames.py iphone ipad android`; it scales and clips each capture into a drawn bezel and changes nothing inside it. Copy the captures to `originals/` and keep them.
5. Set final file paths in metadata and device/build evidence in release status; run `--release`.

Source implementation alone does not prove native import works. Do not submit frame 2 until native picker verification passes. The build 6 native picker and actual imported-photo activity passed on both iOS 18.5 simulator sizes; physical-device and failure-path QA remain pending. See [capture evidence](../../assets/screenshots/en-US/README.md).

## Test

Hold other assets, metadata and price fixed. Compare first frame Easy Crafts for Seniors against Gentle Dementia Activities, and the hands icon against the palette icon (concept D). Apple PPO supports eligible creative assets, not title/subtitle testing. Use full weekly cycles and confidence reports; low samples may remain inconclusive.

References: [product page](https://developer.apple.com/app-store/product-page/), [screenshot specifications](https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications), [PPO](https://developer.apple.com/help/app-store-connect/create-product-page-optimization-tests/overview-of-product-page-optimization).
