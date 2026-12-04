# Translating the website

English (`en.json`, `src/content/guides/`) is the source. Every other language
is a machine translation published as **unreviewed**: each translated page says
so and links to the English original. A native speaker can review a language
later. Every published language is indexed except those in `HELD_FROM_INDEX` in
`src/i18n/locales.ts`: it has its own sitemap (`/<prefix>/sitemap.xml`, English at
`/sitemap-en.xml`) with hreflang alternates, listed by the index at `/sitemap.xml`,
and appears in `llms.txt`. On 2026-11-21 the maintainer held Hausa, Amharic, Burmese,
Pashto, Sindhi, Somali and Oromo (L10N-033) until a native reviewer checks each. A held
language's pages stay published but become `noindex`, carry no hreflang, and its sitemap
empties. To release one, a reviewer records the check and its code is removed from the set.

`python3 scripts/register_language.py <code>` registers a new language in every
place that lists one (site and app). Where a translator cannot supply 30 genuine
sayings, the language goes in `NO_SAYINGS_GAME` in `src/i18n/play.ts` and
Finish the saying is left out instead of padded with invented proverbs.

The improvement goal uses the 185 unique codes in docs/languages.csv, including English at the root and 184 non-English translations. A numbered site-guide improvement is complete only when its changed guide has a translated file for each non-English code, passes the guide checker, and remains marked unreviewed until native review. If the English source uses generic local urgent services and names no number, translations must not add an emergency number; the checker rejects numerals absent from the source.

**Translator (2026-11-15):** `scripts/agy_translate.py` uses Claude Haiku by default (`claude -p` with no tools and no saved session). `--backends agy,opencode` brings back the earlier Gemini/OpenCode pool. To refresh only what changed in English since a commit, and resume after a stop: `python3 scripts/agy_translate.py run --changed-since <ref> --progress <file> [--langs es,fr]`.

For one improvement at a time, limit the translation queue to its guide: python3 scripts/agy_translate.py status --kinds guides --guides caregiving/<slug>; add run, --free-only, and --langs es,fr to use free backends for a chosen set. This avoids queueing unrelated guides.

## Files per language (`<code>` as in `locales.ts`)

| File | Source | Check |
| --- | --- | --- |
| `src/i18n/ui/<code>.json` | `src/i18n/ui/en.json` | `node scripts/check-translation.mjs src/i18n/ui/en.json src/i18n/ui/<code>.json` |
| `src/i18n/games/<code>.json` | `src/i18n/games/en.json` | same script with the games files |
| `src/i18n/play/<code>.json` | `src/i18n/play/en.json` (see `play/README.md`) | same script |
| `src/content/guides-i18n/<code>/<section>/<slug>.md` | `src/content/guides/<section>/<slug>.md` | `python3 scripts/check-guide-translation.py <code>`, then `pnpm exec astro build` |
| `src/content/activity-cards-i18n/<code>/<slug>.md` | `src/content/activity-cards/<slug>.md` | `python3 scripts/check-card-translation.py <code>`, then `pnpm exec astro build` |
| `src/content/hubs-i18n/<code>/<hub id>.md` (an occasion hub is `occasions/<slug>.md`) | `src/content/hubs/<hub id>.md` | same script (it checks cards and hubs together) |

A language goes live when `ui/<code>.json` exists, so add the games file in the
same change. A translated guide keeps the English frontmatter for `section`,
`order`, dates, `sources`, `relatedGames`, `related` and `health`, adds
`translatedFrom` (the English `updated` it was made from), and keeps every
link target in the same order; links stay English paths and the site points
them at the reader's language when that page exists.

## Activity cards and hubs

Cards and hubs are published in a language one at a time. A card or hub with
no translation file is simply not built in that language: there is no empty or
English copy under the prefix, the English page lists only the languages that
exist (page menu, `hreflang`, sitemaps), and a translated hub or related list
links an untranslated card to its English page (marked `lang="en"`). Cards and
hubs of a language appear in that language's `/<prefix>/sitemap.xml` and in the
per-language counts of `llms-languages.txt`. The site search stays English.

A translation file holds **only the words** and `translatedFrom` (the English
`updated` date it was made from). Every fact comes from the English entry when
the page is built, so a translator cannot change a safety flag, time, cost,
setting, link, review record or date: the schema is strict, and a file with any
other key fails the build. Pictures keep the English files.

Card, `src/content/activity-cards-i18n/<code>/<slug>.md` (keys may be left out
only where marked optional):

```yaml
---
name: ...                # up to about 60 characters
seoTitle: "..."          # optional; only if English has one
description: "..."       # about 160 characters, the search snippet
summary: ...             # one plain sentence
enjoy: "..."             # only if English has it
materials: [one line each, same number as English]
substitutions: [same number as English; [] if English has none]
steps: [same number as English, one action each]
plainSteps: [same number as English; only if English has it]
variations:              # same kinds in the same order; translate only text
  - kind: easier
    text: "..."
safety: [same number as English]
stopNote: "..."
images:                  # optional: alt and caption of each picture, English order
  - alt: "..."
    caption: "..."
changeNotes: ["..."]     # optional: one per English `changes` entry, same order
translatedFrom: 2026-11-15
---

The Markdown body: same paragraphs, headings and links as English.
```

Hub, `src/content/hubs-i18n/<code>/<hub id>.md`: `title`, `seoTitle` (optional),
`description`, `eyebrow`, `lede`, `choosing` (same number as English), `faq`
(same number of `q`/`a` pairs), `translatedFrom`, then the Markdown body with
the same headings, lists and link targets. The hub's activity list, related
hubs, guides, sources and `indexable`/`indexHold` come from English: a hub held
from search in English is `noindex` in every language.

`python3 scripts/check-card-translation.py <code> [<slug> | <hub id> ...]`
reports errors for a changed structure (different number of steps, short steps,
materials, substitutions, safety lines, variations, pictures, change notes,
choosing points or FAQ entries; variation kinds out of order; a key the file
may not have; body headings or link targets that differ), for a wrong
`translatedFrom`, for a number the English text does not have, and for
"patients" wording. It warns about lost numbers, exclamation marks and long
titles or descriptions. It does not fail for cards or hubs that are not
translated yet; it prints how many are missing. A translation made from an
older English card or hub shows the out-of-date notice on its page, like a
guide. A withdrawn or declined English card gets no translated page.

The page labels (type names, "What you need", "Safety", the facts list, buttons,
the scope and pause lines) live in the `activity` section of `ui/<code>.json`
and are read through `ui(lang)`. A language without that section shows them in
English until `scripts/translate_all_languages.py` or a translator fills it in;
`check-translation.mjs` reports the missing section as one problem. The group
view, the feedback form, the large-print card and the finder stay English on
translated pages for now, and are marked as English where they appear.

## Rules

- **Who reads it:** family caregivers, often anxious and on a phone, and
  activity staff. Warm, plain, adult language at about a grade 6–8 level. Write
  what a native speaker would naturally say; never translate word for word.
- **Respect:** say the local equivalent of "people living with dementia" or
  "the person you care for". Never "patients", "sufferers", "victims", "the
  demented" or baby talk. Use the polite but warm form of address that the
  language uses for adults (for example `Sie` in German, `vous` in French,
  `Bạn` in Vietnamese, です/ます in Japanese).
- **No claims:** never say or imply that a game or activity treats, slows,
  prevents, cures or "trains" anything, gives "results" or measures anyone. Keep
  every hedge ("may", "linked with", "the evidence is mixed").
- **Keep exactly:** JSON keys, `{placeholders}`, HTML tags and every `href`
  value, `href`/`icon`/`id` fields, the brand name `Creative Activities` and the
  store name `Dementia Games: Creative Activities`.
- **Localize, don't transplant:** replace US-only details with local ones where
  the text gives advice (for example "call 911" becomes "call your local
  emergency number"). Keep source titles, publishers and URLs of cited studies
  as they are.
- **Search wording:** titles (`title`, `seoTitle`) and `description` fields are
  what search engines and AI assistants show. Use the words people in that
  language actually search for (for example dementia *games*, *activities*,
  *Alzheimer's*), keep `seoTitle`/`title` under about 60 characters and
  descriptions under about 160 where the language allows.
- **Typography:** use the language's own quotation marks and punctuation, and
  no exclamation-mark praise or emoji. In Arabic, write the arrow in "… →"
  labels as "←", since the text reads right to left.
