# Creative Activities

*Make something together.* Free, practical creative activities for people caring for someone else, starting with simple picture and photo activities for older adults and their families. Flutter, local-first on iOS/Android, no account or custom photo backend, and anonymous usage statistics (app opens and visit length only) that are on by default and can be turned off in the app ([telemetry](docs/specs/telemetry.md)). Mission and strategy: [MISSION](MISSION.md), [VISION](VISION.md); look and voice: [DESIGN](DESIGN.md).

Renamed from **Golden Moments** (2026-11-13). The app now ships as new store records, iOS `com.mindfulness.creativeactivities` and Android `com.mindfulness.creative_activities` ([1.10.0 record](docs/release/new-apps-1.10.0-build14.md)); the former Golden Moments listings stay unchanged. The Dart package name `golden_moments`, the signing keys and the stored-data formats are unchanged on purpose.

**US App Store name:** `Art Projects & Activities` (chosen 2026-12-04; was `Creative Activities Together`)  
**Subtitle:** `Easy Crafts for Seniors` (from 1.11.0; was `Simple Crafts & Photo Games`)  
**On-device name:** `Creative Activities`  
**Candidate version:** `1.11.0+17` (1.10.0 is live on the App Store and Google Play, read back 2026-12-04; submission needs maintainer approval).

**Craft release:** 1.11.0 ships the 56 bundled activity cards as the offline craft guides, so the subtitle is now **Easy Crafts for Seniors**. See the [naming decision](docs/strategy/us-aso.md#approved-name-and-product-direction-2026-12-04).

## Start here

| Question | Source of truth |
| --- | --- |
| Why does this exist and where is it going? | [Mission](MISSION.md), [Vision](VISION.md) |
| What are we building and for whom? | [Product specification](docs/specs/product.md) |
| What is implemented versus verified? | [Feature and release status](docs/specs/README.md) |
| How do photos work without a server? | [Architecture and privacy](docs/specs/offline-photos.md) |
| What are the name, subtitle and keywords? | [Canonical metadata](metadata/app-store.en-US.json) |
| How will ASO be validated? | [US strategy](docs/strategy/us-aso.md) |
| What screenshots should be captured? | [Screenshot specification](docs/specs/screenshots.md) |
| What blocks publication? | [Release checklist](docs/release/1.3.0.md) |
| How should every screen look, sound and read? | [Design system](DESIGN.md) |
| What should happen next? | [Workboard](WORKBOARD.md) |
| How could it become the first choice in ten languages? | [Plan](docs/plan/README.md) (proposal, not approved) |
| How is the website (creativeactivities.org) built and deployed? | [Website README](site/README.md), [content guide](site/CONTENT_GUIDE.md) |

## This upgrade

On iOS/Android, the new home opens local activities without any backend or pack download. Gentle matching starts with four tiles, keeps pictures visible by default, and has no clock, score, penalty or automatic mismatch timer. Select up to 24 photos, store normalized local copies, match them, or view them with optional conversation prompts.

All eight picture packs are now included with the app: 121 bundled images cover game pictures, category icons, thumbnails, and previews. The explicit mobile library action opens immediately. Browser and desktop use the same included catalog with no download tab, startup downloads, or image CDN. Family-photo storage is not a new browser capability.

Firebase (analytics, crash reporting and core) was removed at the maintainer's instruction: no analytics or crash SDK is linked, and no Firebase configuration file ships. The only network code is the first-party usage statistics client in `packages/runlumi_telemetry` (on by default in builds that are given an endpoint and key, with a switch in the app to turn it off; see [telemetry](docs/specs/telemetry.md)). It sends app opens and visit length, never photos, notes or choices. A native iOS/Android build is still needed to confirm the regenerated projects link no other collection SDK (see `docs/release/network-privacy-audit.md`).

Code completion is not verification. See [release-status.json](docs/specs/release-status.json). Sync, photo-deck exchange, recordings, payments and medical functionality are excluded from this upgrade.

## Development

Use the current `.fvmrc` baseline: Flutter `3.50.2`, Dart `3.14.2`. Dependencies, browser fixes and full/visual workflows from PR #43 are preserved, not downgraded. The new photo picker is initially pinned at `1.1.2`; resolve and review the changed lockfile and platform requirements before merging.

```sh
flutter pub get
flutter run --target lib/main.dart
flutter analyze
flutter test --coverage
python -m unittest discover -s tests -v
python scripts/release_metadata.py --check
```

See [build and visual testing](docs/visual-testing.md), [iOS device setup](docs/run-ios-device.md), and [simulator setup](docs/run-ios-simulator.md). Existing signing and flavor configuration remain unchanged.

Edit `metadata/app-store.en-US.json`, run `python scripts/release_metadata.py --write`, and commit the generated text exports. `--check` detects drift and copy errors. `--release` requires recorded QA and real screenshot files; it intentionally fails while gates are pending. Scripts never publish to App Store Connect.

[Pack management](docs/packs.md), [sample packs](docs/example-pack.json), and [pack validation](scripts/validate_packs.py) remain relevant. `TEST_SUMMARY.md` and the older visual validation describe historical commits, not a passed test run for this upgrade.

## Localization and intended use

The new mobile flow and copy are English-first. Existing translated legacy screens do not make new screens translated. Other store descriptions remain historical and require localization/claims review before reuse.

Creative Activities offers recreation and shared conversation. It does not diagnose, measure, treat, prevent or claim to slow dementia or Alzheimer's disease. Do not imply suitability for every person or stage.
