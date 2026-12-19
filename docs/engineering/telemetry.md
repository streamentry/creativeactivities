<!-- cspell:ignore xcprivacy -->
# Telemetry: how to set it up the right way

Read before you add, change or remove anything that sends data, counts use or changes a privacy claim. Decision, limits and what is unverified: [telemetry spec](../specs/telemetry.md). Canonical guide for every RunLumi product: <https://github.com/RunLumi/telemetry/blob/main/docs/ADOPTING.md>. This page is the short copy for this repo. If the two differ, follow the canonical guide and report the difference.

## Policy

- On by default in an iOS or Android build that has a configuration, with no prompt, and a "Share anonymous usage statistics" switch (owner decision 2026-12-19). Off wipes the queue and the install id and stays off; on again makes a new install id.
- No configuration means no client, no storage, no network and no switch. The browser and desktop never start it. Never send content, text a person typed, names, file names, hardware or advertising identifiers, or anything linked to an account.

## Client and wiring

- The client is `runlumi_telemetry`, vendored at `packages/runlumi_telemetry` (a copy of `sdk/dart` from the telemetry repository, a path dependency in `pubspec.yaml`, source commit in its README). Do not edit it. To update, copy its `lib/` again and change the commit in the README.
- `lib/bootstrap.dart` calls `AppTelemetry.create()` once, provides it and wraps the app in `TelemetryLifecycle` (foreground, background, one-minute heartbeat). The events are the SDK's five: `first_open`, `session_start`, `session_end`, `active_day`, `telemetry_queue_loss`.
- `AppTelemetry` has no event method, so app code cannot add an event or a property. `test/features/telemetry/telemetry_privacy_guard_test.dart` fails on `.track(` or on a feature import, and `tests/test_network_boundary.py` allows network code only in the package.
- The switch is `TelemetrySettingsSection` (`lib/shared/widgets/`), mounted on "Privacy and information" (`legal_info_page.dart`) and "Help and privacy" (`help_privacy_page.dart`). It draws nothing in a build without configuration. Consent is stored as `gm.telemetry.consent.v1`: missing means on, anything unreadable means off.
- Strings `telemetryHeading`, `telemetryTitle`, `telemetryHint`, `telemetryExplain` are in `lib/l10n/arb/app_en.arb` and in the 64 translations (`app_pt.arb` and `app_zh.arb` are stubs; their regional files carry the text). A new language needs all four.

## Configuration in a release build

- Three variables: `TELEMETRY_ENDPOINT` (https base URL, no path), `TELEMETRY_KEY` (base64url, 43 characters), `TELEMETRY_KID` (1 to 32 of `A-Za-z0-9_-`, default `v1`). They come from the owner's machine or from repository secrets of the same names.
- Build with `sh scripts/build_release.sh <appbundle|apk|ios> [flutter args]`, for example `appbundle --flavor production`, or `ios --no-codesign --config-only` and then `xcodebuild archive`. The script checks the shape, hands the values to Flutter through a private temporary file with `--dart-define-from-file`, deletes it and prints nothing. A bad value exits 2. No values exits 2 unless `ALLOW_NO_TELEMETRY=1`, which builds without statistics on purpose.
- CI builds only the web app (`.github/workflows/main.yaml`) and the web never starts telemetry, so CI needs no key.
- The Android upload script `backups/golden-moments-android-20261018/build-android.sh` is outside this repository. It must pass the same `--dart-define` values to `flutter build appbundle`; it was not changed here.
- Debug and `development` builds report `development`, `staging` reports `staging`, release reports `production`. Emulators, tests and smoke runs never get the real key.

## Identity, permission and store labels

- App id `com.mindfulness.creative_activities` for both stores. The iOS bundle id is the same without the underscore; `test/features/telemetry/telemetry_identity_test.dart` keeps them tied. One id uses one slot of the service's new-app limit.
- Android: `INTERNET` in the main manifest is the only permission added. iOS: `ios/Runner/PrivacyInfo.xcprivacy` declares Product Interaction and Device ID, not linked, not tracking; `tests/test_privacy_manifest.py` pins exactly those two.
- Store labels (Apple "Data Not Linked to You", Play Data safety) are entered by the owner by hand. The exact answers are in `docs/legal/app-review-gates.md` and the spec. Keep them in step with any change.

## Checks

```sh
flutter analyze --fatal-infos --fatal-warnings
flutter test test/features/telemetry
python3 -m unittest discover -s tests -p 'test_*.py' -v
python3 scripts/store_locales.py --check
python3 scripts/release_metadata.py --check
```

CI also runs a spell check on every `*.md` file. Add a new acronym or unusual word to `words` in `.github/cspell.json`, as was done for DPIA.

## Open items for the owner

- Native review of the 64 machine-drafted translations.
- Legal review of default-on consent for each region the app ships in.
- Not yet done: a device run, a signed build check, a live send, and entering the store labels.

## Do not

- Add an event, a property, an SDK, a permission or a "track anything" method without approval and a written decision. No Firebase, ad or crash SDK.
- Commit, print, log or paste a key or the operator token. Do not read the owner's key backups. If a value is missing, stop and ask.
- Wait on the network at startup, block the first frame or show a prompt.
- Edit the vendored package, or add a second place that talks to the network.
- Write "no data collected" or "no analytics" in copy, or change store text without changing the labels.
