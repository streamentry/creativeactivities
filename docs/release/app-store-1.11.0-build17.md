# Release 1.11.0 (17): craft subtitle and offline activity guides

**State (2026-12-04, read back through both APIs):** App Store version 1.11.0
`WAITING_FOR_REVIEW`, release type `AFTER_APPROVAL` (created MANUAL as 1.10.0, switched
the same day on the maintainer's instruction). Google Play production
release 1.11.0 (17) `completed`; committing the edit sends it to Google's
review. Neither store shows 1.11.0 to the public until review passes; both then
release it automatically.

## Decisions (maintainer, 2026-12-04)

- The 56 activity cards bundled since APP-001 count as the offline craft
  guides, so the subtitle becomes **Easy Crafts for Seniors**.
- Ship main as is; merge PR #144 and submit to both stores.

## Source

- PR #144 squash-merged as `fa4ee61`. Built from `8a7dda6` (the PR head); its
  tree is identical to `fa4ee61`. Detached worktree with two uncommitted,
  build-only edits: the manual-signing settings in the Runner Release
  configuration, and `pubspec.lock` as `flutter pub get` resolves it with the
  pinned Flutter 3.47.7 (test-only packages `test`, `test_api`, `test_core`
  one patch lower, transitive `listen` dropped; none is compiled into the app).
- Checks on the release branch: `dart format` no changes, `flutter analyze
  --fatal-infos --fatal-warnings` no issues, `flutter test --coverage` 920
  passed (line coverage 86.0%), Python 198 OK, `release_metadata.py --check`
  valid, `store_locales.py --check` 64 of 64; PR CI 7 of 7 passed.

## iOS

- `flutter build ios --release --no-codesign --config-only`, `xcodebuild
  archive` and `-exportArchive` with team `7MBXZKYSY4` and profile "Creative
  Activities Together App Store" (expires 2027-09-08). CocoaPods needs
  `LANG=en_US.UTF-8`.
- `codesign --verify --deep --strict` OK. Info.plist 1.11.0 / 17 /
  `com.mindfulness.creativeactivities` / "Creative Activities",
  `ITSAppUsesNonExemptEncryption` false. IPA SHA-256
  `493ee8b50cb9aa9a2681a50f30308e16ebac02366a890ee097e3a5967ebc0483`.
- `altool` validate and upload OK (delivery `b1cdb1f4-e484-4e36-92ef-38588d8c7ca1`);
  build `VALID`.
- Version 1.11.0 created and build 17 attached. All 46 version localizations
  updated from `metadata/app-store.en-US.json` and `metadata/i18n/*.json`
  (description, keywords, promotional text, What's New). All 46 app-info
  localizations: name and subtitle (for example en-US "Art Projects &
  Activities" / "Easy Crafts for Seniors"; de-DE read back with its translated
  name and subtitle). No locale skipped or refused.
- Review submission `9799e18c-2401-4b5e-bc56-709eed479c8d`: `WAITING_FOR_REVIEW`.

## Android

- `build-android.sh` (upload key `golden-moments-upload`), AAB 93.7 MB,
  signer SHA-256 `B5:3D:…:F7:2F` (the registered upload certificate), version
  name 1.11.0, package `com.mindfulness.creative_activities`. AAB SHA-256
  `7eb5999a6ba0ae39938bbe8141ebeea78756d0480d2e540b88a797c924461b43`.
- Play edit `10156810158088781803` committed: bundle version code 17, all 43
  listings updated (title, short and full description) from the same files,
  production release "1.11.0 (17)" with notes for every listing locale.
  Read back: production 1.11.0 (17) `completed`; en-US title "Art Projects &
  Activities"; de-DE title matches `metadata/i18n/de.json`.

## Open

- Apple and Google review results; each store releases 1.11.0 automatically on
  approval. Read both back afterwards.
- The translated store names and subtitles, and the translated descriptions
  that do not mention the activity guides, are unreviewed machine translations.
- Activity card text is English only in every app language.
- `release_metadata.py --release` device, accessibility and asset-rights gates
  stay open, as in earlier releases; `activity_cards` is implemented and not
  device-verified.
- Deploy the website (FAQ: "listed as Art Projects & Activities") once the
  stores show the new name.
