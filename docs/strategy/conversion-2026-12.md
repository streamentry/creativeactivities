# Store conversion work (1.12.0, 2026-12-11)

**Problem (maintainer, 2026-12-11):** the App Store listing gets many views but few
installs. This file records what 1.12.0 changes, why, and what is still unverified.
Nothing here is a measured result yet.

## Diagnosis

Impressions come from search, so ranking is not the main problem. In a search
result a person sees the icon, the name, the subtitle and the first three
screenshots. In 1.11.0:

- **Icon:** an abstract paper shape. It does not say crafts, older people or
  doing something together.
- **Name:** "Art Projects & Activities" draws broad "art" searches (prints,
  paint by numbers, AI art) from people who are not looking for an activity
  with an older relative.
- **First screenshot:** a matching game with a tree and a helicopter under
  "Simple Dementia Activities", while the name and subtitle promise crafts.
  The first three frames also spent room on a small brand pill.

## What changes

| Element | 1.11.0 | 1.12.0 |
| --- | --- | --- |
| Icon | Overlapping paper shapes | An older and a younger hand holding one paper flower (Codex image generation; [LOGO.md](../../LOGO.md)) |
| Name | Art Projects & Activities | Art & Crafts for Seniors (24 characters, shown in full in search) |
| Subtitle | Easy Crafts for Seniors | Dementia Activities Together |
| Keywords | dementia, alzheimer, elderly, … | alzheimer, elderly, caregiver, reminiscence, family, grandparents, painting, drawing, projects, games (no word repeated from the name or subtitle) |
| Screenshots 1–3 | Matching game, craft finder, craft card | Craft finder, craft card, gentle matching; larger headlines, no brand pill; frame 1 on a generated craft-table scene with two hands |
| Description | Opens with matching | Opens with who it is for and what you do; the 56 guides come first |
| Activity guides | English only | 35 languages (English and 34 machine translations, marked unreviewed) |
| Store listings | 64 language files; 46 App Store and 42 Google Play locales | 83 language files; 47 App Store and 76 Google Play locales, 73 languages with English |
| App preview | none | 1.12.0 preview from a real simulator recording of the capture flow (see the screenshot README) |

The copy stays recreational: no therapy, memory-training or treatment claims,
and the disclaimer still says translations are machine-made.

## Availability (read back 2026-12-11)

- **App Store:** `appAvailabilityV2` lists 175 territories, all `AVAILABLE`,
  with `availableInNewTerritories: true`. Nothing to change.
- **Google Play:** production country availability has 177 countries and
  `restOfWorld: true`. Nothing to change.

## How to judge it

Compare first-time downloads ÷ product page views and impressions in App Store
Connect for four full weeks before and after 1.12.0 goes live, per storefront.
The name and subtitle cannot be tested with Product Page Optimization; the icon
(concept D) and the first screenshot can, once 1.12.0 is live. Small samples may
stay inconclusive; record them as such.

## Not verified

- Translation quality: every non-English listing and guide is machine-made and
  unreviewed. Safety notes in the guides most need a native reviewer.
- Whether "Dementia Activities Together" in the subtitle helps or hurts in each
  storefront.
- Store-only languages (19 Google Play listings) describe an app whose screens
  are not in that language; each listing says so.
