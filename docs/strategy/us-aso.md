# US ASO strategy

Decision: 2026-10-18. This is a testable launch strategy, not a proven ranking or 10,000-install forecast.

## Objective and audience

The goal is 10,000 cumulative first-time installs worldwide over 12 months (widened from US only on 2026-11-08), not 10,000 MAU or payers; this document covers the US storefront, still the largest single market. Distinguish paid acquisition, organic search, browse and referrals in reporting. The buyer/searcher is a caregiver or family member seeking something manageable to do together; the participant is an adult with individual interests and capabilities.

Positioning: **a simple shared activity, not a memory test**. Product constraints: no new backend, no account, bounded local photos, English-first, no clinical promises.

## Current metadata draft

- Name: `Art Projects & Activities` (25 characters; chosen 2026-12-04, was `Creative Activities Together`).
- Subtitle: `Easy Crafts for Seniors` (23 characters, from 1.11.0; was `Simple Crafts & Photo Games`).
- Device label: `Creative Activities`.
- Former listing (as Golden Moments, before the 2026-11-13 rename): `Dementia Games: Golden Moments` / `Alzheimer's Photo Activities`.
- First screenshot: `Simple Dementia Activities` / `Gentle photo games to enjoy together.`
- Canonical source and all copy: `metadata/app-store.en-US.json`.

The name says what the product is (creative activities done together), and the subtitle adds what you actually do rather than repeating the name. Neither guarantees extra ranking weight.

**Resolved (2026-12-04):** 1.11.0 bundles 56 activity cards (crafts, drawing and painting, music, nature) under Find an activity, so the craft subtitle and the `drawing` keyword describe the app. The note below is kept as the record.

**Open decision (2026-11-14, superseded):** the 1.10.0 app has picture matching, shared photo viewing and on-screen daily moments, but no craft, drawing or collage feature; the craft activity cards are on the website. App Store guideline 2.3.7 asks that metadata describe the app. The keywords therefore drop `art,drawing,collage` for `matching,pictures`. The subtitle still says "Simple Crafts": before submission, either change it (for example `Photo Games & Activity Ideas`, 28 characters) or ship activity cards in the app. The home-screen label is Creative Activities; changing store copy does not justify changing bundle identifiers.

## Keyword priorities

| Priority | Queries | Intent / caution |
| --- | --- | --- |
| P0 | dementia activities; dementia games; activities for dementia | Caregiver activity discovery; demand unmeasured |
| P0 | alzheimers activities; alzheimers games | Relevant alternative audience wording; spelling/token handling needs testing |
| P1 | reminiscence activities; photo memory game; family photo games | Closely related workflows; demand unmeasured |
| P2 | memory games for seniors; senior matching games | Broader and potentially more competitive |
| Exclude | dementia diagnosis; treatment; prevention; cognitive test; disease subtypes | Product does not answer these needs |

Do not invent search volume, difficulty or installs. Use `keyword-research.csv` to record US storefront, language, date, source, popularity metric, relevant top results and evidence. A popularity index is not absolute searches. Record missing values as missing, not zero.

The user supplied Google Keyword Planner figures including dementia 246,000/month, reminiscence therapy 2,400 and dementia caregiver 1,300, with US/English/Google settings and BDT bid currency. These are user-supplied web-search estimates, not audited App Store data. Google advertising competition is neither SEO nor ASO difficulty. Do not sum close-variant rows or convert web searches into app installs.

### Art-therapy keyword export (2026-12-04)

[`art-therapy-keywords.csv`](art-therapy-keywords.csv) is a Google Keyword Planner export for November 2025–October 2026. It reports VND currency but contains no storefront, language, or target-location fields, so its geography cannot be established from the file. Its search counts and competition values describe Google Ads planning, not App Store demand or Apple Ads popularity.

| Query | Avg. monthly searches | Google Ads competition | 3-month change | Year-over-year change |
| --- | ---: | --- | ---: | ---: |
| art therapy | 40,500 | Low | +22% | -18% |
| art therapy activities | 1,000 | Low | 0% | -38% |
| art therapy near me | 4,400 | Medium | 0% | -45% |
| art therapy for dementia | 210 | Low | -56% | -46% |
| therapist near me | 368,000 | High | 0% | -18% |

The large head term does not establish that people want a recreational app: the file also contains substantial therapist-seeking and treatment queries. The app provides picture matching, shared photo viewing, and recreational activity ideas; it is not a therapy service. Do not use “art therapy” as the app name, subtitle, or an app keyword on volume alone. Use these figures to plan accurate educational pages that distinguish professional art therapy from ordinary creative activities. Do not add close variants together or treat a Google search estimate as Apple search popularity.

This file does not decide the app name. Any app-name change must describe the shipped mobile experience and preserve the no-therapy-claims boundary. Validate Apple-specific demand separately in Apple Ads or App Store Connect before treating a search-led title as a ranking opportunity.

### Approved name and product direction (2026-12-04)

The maintainer chose **Art Projects & Activities** (25 characters) as the App
Store name, effective in the canonical metadata from 2026-12-04, and
**Easy Crafts for Seniors** (23 characters) as the subtitle once the app ships
offline craft guides. The maintainer decided on 2026-12-04 that the 56 activity
cards bundled since APP-001 are those guides, so 1.11.0 carries the subtitle. Keep **Make something together**
as the website tagline. Current metadata draft above is the canonical copy.

What applies where (2026-12-04):

- **US listing, both stores:** name `Art Projects & Activities` in
  `metadata/app-store.en-US.json` and `metadata/google-play.en-US.json`; the
  live listings keep the older name until an approved submission.
- **Website:** the app is named `Art Projects & Activities` in app facts, FAQ,
  structured data and `llms.txt` (`site/src/lib/app.ts`, checked against the
  canonical metadata by `site/src/lib/app-store-name.test.ts`). The site brand
  stays **Creative Activities** with the tagline **Make something together**.
- **Device label:** `Creative Activities`; identifiers unchanged.
- **Localized listings** (`metadata/i18n/*.json`, 64 languages): each name is
  a machine translation of `Art Projects & Activities`, marked unreviewed,
  with the source name in `name_from`. `scripts/store_locales.py` rejects a file whose `name_from` is
  not the current US name, so a future rename cannot leave listings behind.
  The earlier `Creative Activities` and `Dementia: Creative Activities` names
  are gone. Where the dementia word was only in the old name, it returned to
  the keywords; where the new name already says “art”, that keyword was
  dropped. US search evidence does not establish demand in other languages:
  a native reviewer confirms each name per
  [the language plan](../plan/detail.md#a5-distribution-per-language).
- **Craft subtitle (1.11.0):** `Easy Crafts for Seniors`, with `seniors`
  dropped from the keywords (`scripts/release_metadata.py` rejects a keyword
  that repeats a name or subtitle word) and `drawing` added back now that the
  app has drawing and painting guides. The 64 listings carry a machine
  translation of the subtitle; keywords their subtitle now repeats were
  dropped. The description gained an "Easy crafts and activities" section in
  English; the translated descriptions still describe only matching and photos.

The title leads with the intact phrase “art projects.” The word “activities”
also describes the photo and other shared activities the app offers. Compared
with “Art Projects Together,” the chosen title gives more space to describing
the content, at the cost of sounding more generic. Search volume for the full
title is unknown, as is any ranking effect of adding “activities.” The subtitle
identifies the first audience because general art project searches may come
from teachers or solo hobbyists. Confirm store name availability before release.

The primary naming input is [the v2 keyword export](art-therapy-keywords-v2.csv). It shows Google Keyword Planner estimates for November 2025–October 2026. The file lists VND bid currency. Target geography and Apple Ads popularity are unverified.

| Query | Average monthly Google searches | Year over year |
| --- | ---: | ---: |
| art projects | 8,100 | +22% |
| art activities | 2,400 | +53% |
| art projects for seniors | 1,900 | 0% |
| art activities for seniors | 1,900 | 0% |
| crafts for seniors | 1,000 | +14% |
| easy crafts for seniors | 720 | +22% |

The broader “art projects” estimate is about 3.4 times “art activities.” Both senior variants share identical monthly series, so use 1,900 as evidence for one possible cluster. Likewise, “art projects for adults,” “craft projects for adults,” and “crafts for adults” share the same 9,900 average and monthly series. The full proposed name, “dementia activities,” and “dementia games” do not appear in v2. Google Ads competition measures advertiser competition. Organic ranking difficulty and App Store demand require separate evidence.

Start with six existing website activity cards adapted for offline use. Give each card a short materials list, three to five steps and one easier option. Keep family photo matching and viewing available when making something is a poor fit for the moment. For web search, build on the existing arts and crafts for seniors and dementia activities hubs. For the App Store, compare US Apple Ads popularity and inspect the first ten organic results for “art projects,” “art activities,” “art projects for seniors,” “crafts for seniors,” and “dementia activities.” Use that evidence to refine the subtitle, keywords and screenshots.

Within seven days, show a title, subtitle and first screenshot mockup to five family caregivers, then give them one real activity card to try. Proceed if at least four understand the promise unaided, at least three start an activity within 48 hours, and nobody expects therapy. These are pilot thresholds for deciding whether to invest in the app flow. If the pilot misses them, revise the title, first activity or setup before changing store metadata.

## Reach model

10,000/12 is roughly 833 first-time installs per month, or 27.4/day averaged across a year. A launch ramp means later months need more than the average. Model search impressions x observed install rate; do not require a product-page visit because installs may happen directly from search results. Do not treat Apple's opt-in analytics coverage as a complete census. Record denominators and source definitions before comparing weeks.

Apple search reporting may include Apple Ads traffic; do not label every search-source install organic. Separate paid reporting where possible and document attribution uncertainty. Rank estimates and review counts are not download evidence.

## Competition and strongest objection

Existing examples to inspect: Memory Lane Games (familiar quizzes/activities) and Memory Bond (family-photo and voice personalization). Their live listings must be rechecked before making comparisons. Personal photos, offline access and caregiver positioning are not unique by themselves. Maintain a review-based gap log instead of asserting a blue ocean.

Our hypothesis is lower setup effort: open, choose a manageable activity, enjoy together. The app must demonstrate this in real usability tests. If users merely want printable activities or already use a preferred photo viewer, metadata optimization will not create product demand.

## Launch and experiments

1. Verify product/privacy/safety gates and resolve all claims before acquisition.
2. Collect Apple Ads search popularity or permitted ASO-tool observations for 10-15 related queries. Do not start a paid campaign without a separately approved budget.
3. Show the first three screenshots to five caregivers for five seconds. Proposed comprehension gate: four identify shared photo activities, none infer treatment. This is usability feedback, not statistical proof.
4. Capture the actual passing iPhone/iPad build. Publish metadata manually after review; do not advertise unshipped functions.
5. Keep metadata, price and remaining screenshots stable while testing first headline: Simple Dementia Activities versus Enjoy Time Together. Apple Product Page Optimization tests eligible creative, not app-name/subtitle variants. Run across complete weekly cycles and use reported uncertainty.
6. Review first-time US installs, exposure, conversion and complaints. Assess reuse through consented pilot diaries/interviews while there is no custom telemetry.

A 20-family pilot can test repeated use; an optional decision threshold is at least eight families independently returning within seven days. This is an explicitly chosen product threshold, not an industry benchmark or clinical assessment. If reuse fails, investigate setup and activity fit before adding sync.

## Stop, continue and monetization

Stop release for medical misunderstanding, destructive imports, unexpected data transmission or misleading screenshots. If discoverability is weak but observed reuse is good, reconsider distribution. If both are weak, do not add backend complexity to rescue the idea.

Start without implementing a paywall in this change. A later one-time unlock can be tested for additional collections/features; the previously discussed $6.99 is only a hypothesis. Do not charge a subscription without recurring value or place restore/purchase burdens in the activity flow.

References: [Apple search](https://developer.apple.com/app-store/search/), [product pages](https://developer.apple.com/app-store/product-page/), [PPO](https://developer.apple.com/help/app-store-connect/create-product-page-optimization-tests/overview-of-product-page-optimization), [Apple review](https://developer.apple.com/app-store/review/guidelines/). These support platform practices, not demand forecasts or legal immunity.

## October 18 release handoff

Retain the chosen 30-character name and caregiver positioning. Correct the offline description to match all eight bundled packs. Use `metadata/google-play.en-US.json` for the Play draft (30-character name, 80-character short description, 4,000-character description). US-English drafts do not replace translations that have not been reviewed. Both stores link to the same GitHub Pages marketing, help, privacy and terms pages.

Rechecked official platform sources on October 18, 2026: [Apple product page](https://developer.apple.com/app-store/product-page/), [Apple metadata](https://developer.apple.com/help/app-store-connect/reference/app-information/app-information/), [Google listing limits](https://support.google.com/googleplay/android-developer/answer/9859152), [Google metadata policy](https://support.google.com/googleplay/android-developer/answer/9898842). Keep descriptive audience context and no ranking, pricing, clinical or cognitive-benefit promises.

The Android upload-key reset was submitted and remains pending at the latest store verification. The previous signed iOS IPA was built from 2aecea2 and is superseded as a release candidate by latest main; build and verify the new head before uploading. Public website copy continues to label 1.3.0 personal-photo functionality as upcoming until store release readback confirms availability.

## October 30 growth pass (1.5.0 candidate)

Live listing read on apps.apple.com on 2026-10-30: version 1.4.1, **no ratings shown**, **age rating 16+**, Puzzle category, no Accessibility Nutrition Labels declared. The owner reports about 10 installs a day and set 100 a day as the goal; nothing here forecasts that.

Changed in the repository (ships only with a new build and a manual metadata save):

- Keywords (99/100 bytes): `memory,seniors,elderly,matching,caregiver,reminiscence,family,picture,puzzle,grandparents,nostalgia`. Dropped `offline,relaxing,large,tiles`, which caregivers are unlikely to search. Kept clinical words (patients, therapy, brain) out, as DESIGN.md requires.
- Promotional text mentions the optional reminder (Apple only; the reminder is iOS only). Description stays shared with Play and platform-neutral; Apple does not index it for search.
- Play short description now leads with "Simple dementia activities", which the old one lacked.
- In-app: Apple's rating prompt at a voluntary pause, a Rate link on Help, the App Store link in iPhone shares, and opt-in reminders (DESIGN.md › Ratings, Reminders).

Console actions only the maintainer can take (none were done by the assistant):

1. **Age rating:** re-answer the App Store Connect age questionnaire. 16+ is unusual for a gentle picture game and may put families off. Check the answers on medical or treatment information and on web access (the app only opens Safari after a tap; it has no in-app browser). Answer truthfully; do not change answers just to lower the rating.
2. **Promotional text:** save the new text when 1.5.0 is live (it can change without review).
3. **Keywords and release notes:** save with the 1.5.0 version from `metadata/en-US/`.
4. **Accessibility Nutrition Labels:** declare Larger Text, Sufficient Contrast, Reduced Motion and Differentiate Without Color only after the device checks DESIGN.md › Accessibility requires.
5. **Apple Search Ads** on `dementia games`, `dementia activities` and `memory games for seniors` needs a separately approved budget; record popularity figures in `keyword-research.csv`.

### Measuring the goal

App Store Connect analytics reports were turned on for the app on 2026-10-30 (ongoing request `67d14118-8b5d-4c8f-bc02-a420cea37dad`, at the maintainer's request). Apple produces daily data a day or two later. `scripts/store_downloads.py` prints first-time downloads per day from the "App Downloads Standard" report; set `ASC_KEY_ID` and `ASC_ISSUER` (see the team key notes the maintainer keeps outside the repository). The same request also produces "App Store Installation and Deletion" and "App Sessions" reports, the basis for judging retention without adding any analytics to the app. Google Play installs are in Play Console › Statistics.
