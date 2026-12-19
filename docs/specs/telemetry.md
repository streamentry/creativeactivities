<!-- cspell:ignore runlumi xcprivacy pbxproj plist pointycastle xcconfig ePrivacy creativeactivities -->
# Anonymous usage statistics (on by default, with an off switch)

Status: built and wired in, on by default in a build that is given an endpoint
and key. No build in this repository is configured with them: the values come
from the release build (below). Without them the app sends nothing, stores
nothing and shows no switch.

## Decision (owner, 2026-12-19)

On 2026-12-19 the owner asked to set up first-party telemetry across their app
repos with analytics as the goal. They chose **telemetry on by default with an
opt-out switch**, and chose that the changes land as pull requests that are
merged when checks are green and the CI secrets are set. They then said to add
this app (creativeactivities).

This is the documented privacy and product decision that `AGENTS.md` (the
telemetry rule under "Non-negotiable boundaries") and
`docs/legal/dpia-template.md` (the analytics trigger) require before new
telemetry, new permissions or a new collection label. It also covers the two
things that follow from it: the Android `INTERNET` permission and the iOS and
store privacy labels.

What it changes: it narrows the 2026-11-07 decision ("the app stays free of
analytics SDKs", `WORKBOARD.md`). Third-party analytics, advertising and crash
SDKs, Firebase included, are still not allowed. First-party anonymous usage
statistics, within the limits below, are.

What it does not change: no account, no ads, nothing uploaded, no cloud sync;
photos, notes, names, activities and choices stay on the phone and are never
part of any event.

Why on by default: the owner wants to count real use (installs that come back,
visits, version and language mix). A switch that starts off would count almost
nothing. The cost is that the person must be told plainly and can turn it off
in one tap, so the wording, the switch and every label were written for that
(below). The app is for people living with dementia and their carers, so the
words are short and calm and the switch is a large, labelled, bordered row.

This is not legal advice. Counsel has not reviewed it. Some regions require
opt-in consent for analytics; the owner chose default-on knowing this and
should have counsel confirm it for each region the app ships in (open item
below).

## What it does

Code: `lib/features/telemetry/`. The client is the vendored package
`packages/runlumi_telemetry` (source: RunLumi/telemetry `sdk/dart`, merged to
its main branch; `lib/` is byte for byte the source). It posts AES-256-GCM
encrypted batches to `POST /v1/ingest` on the factory telemetry service. There
is no account and no per-user token.

Unless the person has turned it off, it sends these events and nothing else:

| Event | When | Properties |
| --- | --- | --- |
| `first_open` | First launch with it on (new random install id) | none |
| `session_start` | App comes to the front | none |
| `session_end` | App goes behind | `duration_seconds` |
| `active_day` | A visit crosses UTC midnight (checked once a minute) | none |
| `telemetry_queue_loss` | Unsent events were dropped (age, size or server refusal) | `dropped_count` |

Each event carries a random event id, a random install id, a random session id,
the time, the app id, `production`, `staging` or `development`, the platform
(`android` or `ios`), the app version and build, the language code, and the SDK
version. The service adds a country from the request location and stores no IP
address or user agent.

It never sends anything about activities, pictures, photos, notes, names,
scores, reminders, settings or anything typed or chosen. `AppTelemetry` has no
event method, so no screen can add one, and the SDK drops any property that is
not on its own allowlist. `test/features/telemetry/telemetry_privacy_guard_test.dart`
fails if other code calls `.track(` or if telemetry code imports a feature.
`tests/test_network_boundary.py` fails if any other file in `lib/` or
`packages/` talks to the network, if the client is imported outside
`lib/features/telemetry/`, or if a key or endpoint is written into source.

It never waits on the network and never blocks the first frame. iOS and
Android only: the browser and desktop catalog never start it and show no
switch.

## Consent and the switch

- Policy: **default on**. In a configured build the first launch starts it with
  no prompt. The SDK documents this policy in `sdk/NATIVE.md`.
- The switch is "Share anonymous usage statistics", on by default, under a
  heading "Usage statistics" with a plain paragraph above it. It is on two
  screens so it is easy to find: **Privacy and information** (reached from the
  guide, "Privacy, terms and support") and **Help and privacy** (reached from
  the guide, "More help and privacy"). Both show the same state.
  `lib/shared/widgets/telemetry_settings_section.dart` draws it; it draws
  nothing in a build without telemetry.
- The answer is stored on the phone as `gm.telemetry.consent.v1`. Missing means
  on (the default). Only a stored `false` means off. Anything unreadable, or any
  value that is not a plain bool, counts as off, so damage never turns it back
  on. A failed read at startup also leaves it off.
- Turning it off takes effect at once: unsent events are dropped, the install
  id is forgotten, requests in flight are cancelled and everything stops. It
  stays off after a restart. The answer is saved (one retry), and the client
  also keeps its own off marker, so a failed save of the app's answer still
  leaves it off on the next launch. Turning it on again starts a new install id
  that cannot be linked to the old one.
- Data already sent stays on the service until the operator deletes it. The
  operator can delete one install with `POST /v1/delete-install`, which needs
  the install id. The app does not show the install id (the SDK offers
  `installationIdForPrivacy()` for an explicit privacy action; none is built),
  so a person's request cannot yet be matched to their install. Open item.

Strings (switch title, line under it, heading, paragraph) are in `app_en.arb`
(`telemetryHeading`, `telemetryTitle`, `telemetryHint`, `telemetryExplain`) and
the 64 other app languages as machine drafts, still unreviewed
(`docs/engineering/localization.md`).

## How it is switched on (build)

Three `--dart-define` values at build time. Missing or malformed means no
client, no stored data, no network and no switch, silently.

| Name | Format |
| --- | --- |
| `TELEMETRY_ENDPOINT` | Base URL, https only, no path: `https://telemetry.runlumi.app` |
| `TELEMETRY_KEY` | Ingestion key, base64url, 43 characters (32 bytes), no padding |
| `TELEMETRY_KID` | Key id, 1 to 32 of `A-Z a-z 0-9 _ -`. Optional, default `v1` |

They are GitHub Actions secrets of the same names (set by the owner on the
repository). Release builds happen on a maintainer's Mac, not in GitHub
Actions (`.github/workflows/main.yaml` builds only the web app, which never has
telemetry). Use `scripts/build_release.sh`, which reads the three values from
the environment (export them from the secrets, or from a file outside the
repository such as `~/.config/telemetry/`), checks their shape, hands them to
Flutter through a private temporary file and deletes it. It never prints a
value and never puts one on a command line.

```sh
sh scripts/build_release.sh appbundle --flavor production
sh scripts/build_release.sh ios --no-codesign --config-only   # then xcodebuild archive
```

For iOS the values are baked into `ios/Flutter/Generated.xcconfig` by the
`--config-only` step, so run that step through the script before `xcodebuild
archive`. The Android upload build (`backups/golden-moments-android-20261018/build-android.sh`,
outside this repository) must pass the same define file to its `flutter build
appbundle`; it was not changed here. A build with no values needs
`ALLOW_NO_TELEMETRY=1` and ships without the feature. Never commit a key.
Never use the operator (admin) token here.

- The key is the shared ingestion key. It can be extracted from the app, so it
  does not prove who sent an event.
- Environments: debug builds and the `development` flavor report as
  `development`, the `staging` flavor as `staging`, and release builds as
  `production`.

### App id and service limits

One app id for both stores: **`com.mindfulness.creative_activities`** (the
Android `applicationId`; the iOS bundle id is `com.mindfulness.creativeactivities`,
one underscore different). A single id lets the service show one app whose
platform dimension splits `android` and `ios`, instead of two apps that cannot
be added together, and it uses one slot of the service's limit instead of two.
`test/features/telemetry/telemetry_identity_test.dart` keeps it equal to the
Android id and to the iOS bundle id without its underscore.

The service creates at most 100 new app and environment pairs a day and 1000
in all. This app uses **one pair** (`com.mindfulness.creative_activities` and
`production`) in release builds, and one more for each of `staging` and
`development` if a build with the key is ever run in that environment (at most
three in total).

## Native and store disclosures

- Android: `android/app/src/main/AndroidManifest.xml` now requests
  `android.permission.INTERNET` and nothing else (the debug and profile
  manifests already had it). This is the permission change `AGENTS.md` asks a
  decision for; this document is that decision. No `ACCESS_NETWORK_STATE`.
- iOS: no App Transport Security change (HTTPS). `ios/Runner/PrivacyInfo.xcprivacy`
  declares Product Interaction and Device ID, each not linked to the person,
  not used for tracking, purpose analytics. `tests/test_privacy_manifest.py`
  pins exactly those two.
- Apple App Privacy label: **Data Not Linked to You: Usage Data (Product
  Interaction), Identifiers (Device ID)**. Not used to track you.
- Google Play Data safety: **App activity: App interactions** and **Device or
  other IDs**; collected, not shared, encrypted in transit; purpose analytics;
  users can choose (the switch) although it is on by default.
- These labels are entered by hand in App Store Connect and Play Console
  before the release that carries this change. Nothing in the repository
  changes them. `docs/legal/app-review-gates.md` records them.

## What was rewritten, and what stays true

Rewritten because the claim was no longer true (English; the translations were
regenerated):

- `helpReachEmail`: "Nothing is sent automatically" became "nothing is sent
  unless you choose to send it" (about notes and problem reports).
- `todayNotesPrivacy` and `planPrivacy`: "Nothing is sent to us" and "Nothing
  is sent anywhere" now say the notes and the plan are never sent.
- `legalPrivacyPolicyDescription`: now lists usage statistics.
- New: the four `telemetry*` strings above, on Privacy and information and on
  Help and privacy.
- `site/src/pages/app-privacy.astro` (short version, new section on usage
  statistics, network paragraph, retention, rights), `your-data.astro` (about
  the website), `privacy-choices.astro`, `llms.txt.ts`.
- Store listings: the "no account or photo-sync server" section of the App
  Store and Google Play descriptions gained a sentence about the statistics, in
  every locale in `metadata/i18n/`.
- Docs: `AGENTS.md`, `README.md`, `DESIGN.md`, `WORKBOARD.md`,
  `docs/specs/wellbeing.md`, `docs/specs/senior-first/reliability-privacy.md`,
  `docs/specs/offline-photos.md`, `docs/specs/global/data-inventory.md`,
  `docs/specs/global/14-trust-safety-accessibility-privacy.md`,
  `docs/legal/*`, `docs/release/network-privacy-audit.md`,
  `docs/specs/release-status.json` (GM-028).

Still true and left alone: no account, no ads, no family-photo server or sync,
only chosen photos are copied and stay on the device, the picture library works
offline, starter play needs no network, "your notes stay on this device" and
the other photo and offline statements (`photosPrivacyNote`,
`photosOptionsIntro`, `homeGuidePhotoCopies`, `helpWorksOffline`,
`helpPhotosChoose`, `helpPhotosLibrary`, `legalNoAccount`, `finderEmptyBody`).
The website policy `site/src/pages/privacy.astro` is about the website (Google
Analytics behind a consent bar) and did not change.

## Not done and not verified

- A real device run of the pilot checks in RunLumi/telemetry `sdk/NATIVE.md`
  (discovery of the app on the service, dedupe, offline recovery, background,
  opt-out) on iOS and Android.
- A signed archive and the merged Android manifest were not inspected, and no
  traffic was captured on a clean install.
- A live request to `https://telemetry.runlumi.app` from a build of this app
  was not made here.
- Counsel's view on default-on analytics for each region (GDPR and UK ePrivacy
  generally ask for opt-in consent before non-essential identifiers are
  stored or read; the owner chose default-on).
- The 64 translations are machine drafts.
- A way for a person to read their install id for a deletion request.
- The public retention period (`docs/legal/retention-and-data-requests.md`).
