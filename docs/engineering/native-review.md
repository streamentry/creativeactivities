# Native review of translations

All 19 translations (app, store listings, website, games, guides) are machine
made and unreviewed by maintainer decision (2026-10-31, GM-036). This guide
says what a native reader checks, in what order, and how a language is marked
reviewed. Nobody has signed off any language yet; the record is
`localization.languages` in `docs/specs/release-status.json`.

## Why review matters here

- The audience is families of people living with dementia. A wrong tone,
  a medical promise, or a wrong emergency number does more harm than an
  awkward sentence.
- The website records each reviewed language in `REVIEWED_LANGUAGES` in
  `site/src/i18n/locales.ts`. That record does not decide indexing: today every
  language is indexed (maintainer decision, 2026-11-01), and whether unreviewed
  languages are held is still open (COMPLETION.md, "Decisions only the
  maintainer can make").
- Store listings are drafts. They should be reviewed before anyone pastes them
  into App Store Connect or Play Console.

## Review order

The order is the order of the list in `release-status.json`. It follows the
market research in `docs/plan/language-markets.md`: first the languages that
are searchable in the US store as well as at home (Spanish, Vietnamese, then
Traditional and Simplified Chinese, French, Korean, Portuguese, Arabic,
Russian), then the largest home markets (Japanese, German, Italian), then the
rest.

| Order | Language | Why this position |
| --- | --- | --- |
| 1 | Spanish | US bilingual families; Mexican Spanish is searchable in the US store |
| 2 | Vietnamese | Searchable in the US store; review cost is low |
| 3 | Japanese | Highest iOS share of any large market |
| 4 | Traditional Chinese | Taiwan and Hong Kong; also searchable in the US store |
| 5 | German | Large Western European market |
| 6 | French | France and Canada; searchable in many stores |
| 7 | Korean | Searchable in the US store |
| 8 | Simplified Chinese | US diaspora; the mainland store cannot be reached by Google Play |
| 9 | Portuguese (Brazil) | Searchable in the US store |
| 10 | Italian | Large home market |
| 11 | Arabic | Needs the right-to-left layout check as well |
| 12 | Russian | Searchable in the US store; payments are restricted |
| 13 to 19 | Polish, Dutch, Turkish, Indonesian, Thai, Ukrainian, Hindi | Smaller or later markets |
| 20 to 50 | Bengali, Persian, Hausa, Urdu, Marathi, Telugu, Tamil, Gujarati, Punjabi, Filipino, Romanian, Malay, Swahili, Kannada, Malayalam, Nepali, Azerbaijani, Amharic, Burmese, Uzbek, Odia, Assamese, Pashto, Yoruba, Igbo, Zulu, Somali, Oromo, Javanese, Sundanese, Sindhi | Top-50 expansion (2026-11-01), in the order of `release-status.json`, which is the single review order (maintainer decision 2026-11-21). Review the weakest seven first: Hausa, Amharic, Burmese, Pashto, Sindhi, Somali and Oromo are held from the search index until a native reviewer has checked each (decision 2026-11-21); several have no settled everyday word for dementia. Finish the saying is left out for every language that could not supply 30 genuine sayings (all of these except Bengali, Urdu, Marathi, Telugu, Swahili, Tamil, Persian, Malay, Malayalam, Javanese, Romanian), and Burmese and Yoruba have no word search grid |

## What to review, per language

A reviewer needs about one working day for the short surfaces and a few more
days for the 40 guides (roughly 75,000 words). Tier 1 is the short list that
matters most; do it first.

**Tier 1: app and store**
- App text: `lib/l10n/arb/app_<locale>.arb` (320 messages). Run the app in
  that language at 200% text and check nothing is cut off.
- Picture-pack text: `assets/data/i18n/packs_<locale>.json` (names, themes and
  the captions that are read aloud).
- Photo permission text: `ios/Runner/<lang>.lproj/InfoPlist.strings`. It must
  say that only chosen photos are copied, on this device, and that the library
  is not scanned.
- Store listing: `metadata/i18n/<language>.json` (name, subtitle, keywords,
  descriptions). The name translates the US store name recorded in `name_from`
  (`Art Projects & Activities` from 2026-12-04). Check that the name and
  subtitle use the phrase a family would type into a store search.

**Tier 2: website**
- Interface text, games and game instructions: `site/src/i18n/ui/<code>.json`,
  `games/<code>.json`, `play/<code>.json` on the website branch.
- The 40 guides: `site/src/content/guides-i18n/<code>/`. Start with the eight
  most visited: ideas, Alzheimer's, memory games, printable activities, music,
  reminiscence, late stage, how to play together.

## Checklist for every surface

1. **Dignity and tone.** Warm, plain, adult language. No word that labels the
   person as a patient, no baby talk, no exclamation praise.
2. **No claims.** Nothing says or implies that an activity treats, slows,
   prevents or improves dementia beyond what the English page says. Every hedge
   in the English ("may", "linked with", "evidence is mixed") is still a hedge.
3. **Numbers and sources.** Study figures, percentages and dates match the
   English. Source titles and links are unchanged.
4. **Emergency numbers and local services.** Where the English says 911, the
   translation names the right local number or says "your local emergency
   number". Check every local helpline or agency the translator added; they are
   marked in the guides as local pointers.
5. **Quiz answers.** Translators replaced US-only quiz questions with local
   ones. Check each answer is correct, the wrong options are clearly wrong, and
   the conversation prompt still fits the question.
6. **Phone menus.** The tablets and screens guide names iOS and Android
   settings. Check each name on a phone set to that language; many are from
   memory or left in English.
7. **Local swaps.** Examples, foods, holidays and sayings that replaced US ones
   still feel natural and are not religious or political.

## Known points for reviewers

These were noticed while translating; none is decided.

- Spanish: examples lean Mexican and Latin American; check they suit US Spanish
  speakers too.
- Vietnamese: the music list includes a revolution-era genre next to others;
  decide whether to keep it for readers abroad. The word for dementia in titles
  was chosen from the site's own search wording.
- Japanese: the activity guide for men has a row about military service and
  uniformed work, which is a sensitive area. The poison information wording
  in the outdoor guide needs a native check.
- Traditional Chinese: Taiwan wording is used, so the Hong Kong listing is not
  separate. The music guide lists Buddhist chants among religious music.
- Simplified Chinese: the listing uses the formal term for dementia rather than
  the older, more stigmatizing everyday one, which may cost some search
  traffic. Android menu names vary a lot by phone maker.
- German: lines said by a family member to a parent use the informal form while
  the guides use the formal form; decide which the reader expects.
- French: two evidence hedges in the brain health guides (about what has not
  been shown) should be read for strength. One quilting word leans Canadian.
- Italian: a flower in the picture-pack captions is associated with funerals in
  Italy; consider a different caption or picture.
- Arabic: check right-to-left layout in the app, arrow direction in link
  labels, and the address form (masculine singular is used throughout).
- Thai: the app rating label uses a word that also means "score"; consider a
  wording that means stars. There is no Thai word search, so guides say so.
- Russian and Ukrainian: avoid war and political examples; the Ukrainian text
  was written from English, not from Russian.

## How a language becomes reviewed

1. The reviewer sends corrections as a pull request, or as a marked-up copy
   that someone applies.
2. In `docs/specs/release-status.json`, set that language's `status` to
   `reviewed` and fill `reviewer`, `evidence` (a link to the sign-off) and
   `date`. In `metadata/i18n/<language>.json`, set `review` to `reviewed`. The
   test `tests/test_localization_status.py` fails if the two disagree or if a
   reviewed language lacks a reviewer or evidence.
3. On the website branch, add the language to `REVIEWED_LANGUAGES` in
   `site/src/i18n/locales.ts`. That records the website review; a test fails
   if the list and step 2 disagree. It does not change indexing, sitemaps or
   language alternates: those follow `HELD_FROM_INDEX` and the maintainer's
   decision on indexing unreviewed languages. The record covers a whole
   language, so a partly reviewed language cannot be recorded page by page.
4. Release notes and the store listing may then say the language is available
   without the unreviewed caveat.

A reviewer sign-off does not authorize a release, an upload or a deploy; those
stay separate approvals.

## Logging a defect

A reviewer records each finding as one row in `docs/l10n/defects.csv`. The log
is data that scripts read, so it is a CSV file, not a page in this guide.

1. Add a row with a new `id` (no spaces, unique across the file).
2. `language` is a code from `localization.languages` in
   `docs/specs/release-status.json` (app languages), or a website language
   (a file in `site/src/i18n/ui/`).
3. `severity` is one of `safety` (could cause harm if followed), `claim` (a
   medical, cognitive or other promise the product cannot support), `factual`
   (a wrong fact), `meaning` (the sentence says something other than the
   source) or `style` (wording, tone, grammar).
4. `location` is a repository path, optionally with `:line`, for example
   `metadata/i18n/es.json:12`. The path must exist.
5. `found_on` and `closed_on` are dates as `YYYY-MM-DD`. `found_by` is the
   reviewer's name or initials, as agreed with the maintainer.
6. An open row leaves `fixed_in` and `closed_on` empty. When the fix lands,
   set `status` to `closed`, `fixed_in` to the commit, PR or file, and
   `closed_on` to the date.

Check the log with `python3 scripts/l10n_defects.py`. It prints a summary per
language and exits non-zero on any invalid row.

What blocks a release:

- An open `safety` or `claim` defect blocks the next release of that language.
  `python3 scripts/l10n_defects.py --release es` names the blockers.
- `scripts/release_metadata.py --release` also fails when any language marked
  `reviewed` has an open `safety` or `claim` defect.
- For a website language, an open `safety` or `claim` defect means the
  language is not added to `REVIEWED_LANGUAGES` until it is closed. This is a
  rule for the person unlocking the language; no script enforces it yet.
- `factual`, `meaning` and `style` rows never block a release by themselves.
  Fix them in the next batch of changes.

Counts from the log are internal release gates. Do not publish them as a
quality badge, a score or a claim that a language is "fully reviewed".
