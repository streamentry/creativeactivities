# Release 1.12.0 (19): store conversion

**State (2026-12-11, read back through both APIs):** App Store version 1.12.0
`WAITING_FOR_REVIEW`, release type `AFTER_APPROVAL`. Google Play production
1.12.0 (19) `completed` and sent to Google's review. Each store releases it
automatically on approval.

## Decision (maintainer, 2026-12-11)

"Merge and submit both" for PR #153 (new icon, name **Art & Crafts for Seniors**,
subtitle **Dementia Activities Together**, screenshots, App Preview, store copy in
83 languages, activity guides in 34 languages).

## Source

- PR #153 squash-merged as `72b2885`; CI 7 of 7 passed.
- Built from a detached worktree of `72b2885` with build-only edits: the manual
  signing settings in the Runner Release configuration (not committed), and the
  Android toolchain change committed afterwards in `fix/android-agp9-and-sl-locale`
  (Flutter 3.50.2 refuses Gradle 8.14.3 / AGP 8.11.1: Gradle 9.5.0, AGP 9.3.1,
  Kotlin 2.4.20; `proguard-android-optimize.txt` with `-dontoptimize`, so R8
  behaves as before).

## iOS

- IPA 1.12.0 / 19 / `com.mindfulness.creativeactivities`, `codesign --verify
  --deep --strict` OK, `ITSAppUsesNonExemptEncryption` false. SHA-256
  `7fce7138a5830b7f22eb4cc0a901daf6544851a2febe88e760992b4ced077025`.
- `altool` upload OK (delivery `b5178f0b-e1e7-4909-9729-15dd5907897e`), build `VALID`.
- Version 1.12.0 created and build 19 attached. 47 locales: name and subtitle
  (app info) plus description, keywords, promotional text and What's New. Slovenian
  added as `sl-SI` (Apple rejects `sl`), with support, marketing and privacy URLs.
- en-US media replaced: 8 iPhone 6.9" and 8 iPad 13" screenshots, one iPhone App
  Preview (poster frame at 5 s); all `COMPLETE`. Other locales use en-US media.
- Review submission `d48fe45d-5f2f-43e0-ac05-c958d0f377d4`: `WAITING_FOR_REVIEW`.

## Android

- AAB 91.5 MB, signer SHA-256 `B5:3D:…:F7:2F` (registered upload certificate),
  package `com.mindfulness.creative_activities`, version 1.12.0. SHA-256
  `f7337553ee14769b538ed2f8b0e86f0c76cf406320de6512f310e8136df4b064`.
- The same configuration built as a signed release APK started on the
  `ca_store_pixel7` emulator and showed the home screen; no crash in logcat.
- Play edit `12075802770256993273` committed: 76 listings (title, short and full
  description; 33 new), en-US phone screenshots, feature graphic and icon
  replaced, production release "1.12.0 (19)" with notes for every listing locale.
  Read back: production 1.12.0 (19) `completed`, 76 listings.

## Open

- Apple and Google review results; read both back after approval.
- All translations are machine-made and unreviewed.
- iPad and Android screenshots are captures from 2026-12-04.
- Measure conversion: App Store product page conversion for 4 weeks before and
  after release (App Analytics); Play store listing conversion.
- The website still shows the old mark.
