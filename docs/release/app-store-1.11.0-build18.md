# Release 1.11.0 (18): corrected store links and redesigned screenshots

**State (2026-12-04, read back through both APIs):** App Store version 1.11.0
`WAITING_FOR_REVIEW` with build 18, release type `AFTER_APPROVAL`. Google Play
production release 1.11.0 (18) `completed`. Each store releases it
automatically on approval.

## Why build 18

Build 17 (see [the build 17 record](app-store-1.11.0-build17.md)) and the
website still linked to the old Golden Moments listings (App Store id
6749312459, Play package `com.mindfulness.golden_moments`). Build 18 points the
app's share and rating links at App Store id 6834212782. Maintainer decision
2026-12-04: withdraw build 17 from App Store review and resubmit with build 18
and the new screenshots.

## Source

Built from `f70cc6ad` on `fix/store-links` (PR #146) in a detached worktree
with the same build-only manual-signing edit as build 17. Screenshots from
`1502eaee`.

## iOS

- IPA: 1.11.0 / 18 / `com.mindfulness.creativeactivities`, `codesign --verify
  --deep --strict` OK, SHA-256
  `78314b1d3774e8367d7eb6679ef73c731650e272f139343333416c05ed57cc78`.
- `altool` validate and upload OK; build `c72f6d20-4131-4b9e-9895-a8804af6d60a` `VALID`.
- Review submission `9799e18c-2401-4b5e-bc56-709eed479c8d` canceled (version
  went to `DEVELOPER_REJECTED`), build 18 attached, en-US iPhone 6.9" and iPad
  13" sets replaced with the eight new frames each (16 `COMPLETE`), new
  submission `ecdab975-ca87-4ab4-a3b5-b3f0b31c8676` `WAITING_FOR_REVIEW`.
  Other locales have no screenshot sets of their own and use en-US.

## Android

- AAB 93.7 MB, version code 18, SHA-256
  `58685e12c0443447cad24124fe3776915b747a61968f0536b2ca3544c42d360c`.
- Play edit `08381196623707253507` committed: bundle 18, all 43 listings from
  metadata, en-US phone screenshots replaced with the eight new frames,
  production release "1.11.0 (18)". Read back: production 1.11.0 (18)
  `completed`, en-US 8 phone screenshots.

## Open

- Review results in both stores; read both back after approval.
- The website links change only after the next site deploy.
