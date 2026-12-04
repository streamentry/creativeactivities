#!/usr/bin/env node
// Post-build checks for dist/: SEO metadata, structured data, internal links,
// image alt text and claims wording. Exits 1 on any error.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { postingForm, captchaLoaded } from './post-rules.mjs';
import { purchasePrompts, commerceLinks } from './child-purchase-rules.mjs';
import { isStale, readFreshnessFields } from './translation-freshness-lib.mjs';
import { canonicalError } from './canonical-lib.mjs';

const DIST = new URL('../dist/', import.meta.url).pathname;
const SITE = 'https://creativeactivities.org';
/** Display width: Chinese, Japanese and Korean characters count double and combining marks
    (Devanagari and Thai vowel signs, accents) count nothing, as in search results. */
const width = (s) => [...s].reduce((n, ch) => n + (/\p{M}/u.test(ch) ? 0 : /[\u1100-\u115f\u2e80-\ua4cf\uac00-\ud7a3\uf900-\ufaff\ufe30-\ufe4f\uff00-\uff60\uffe0-\uffe6]/.test(ch) ? 2 : 1), 0);
/** URL prefixes of translated languages; keep in step with src/i18n/locales.ts. */
// Languages written right to left; the checker expects dir="rtl" on exactly these.
const RTL_PREFIXES = new Set(['ar', 'fa', 'ur', 'ps', 'sd', 'he', 'azb', 'dv', 'ks', 'ug', 'yi']);
// The language prefix at the start of a path (`vi`, `fil`, `zh-hans`), or undefined. Only registered
// prefixes count, so /app/ and /faq/ are never mistaken for languages.
const prefixIn = (path) => {
  const found = path.match(/^\/?([a-z]{2,3}(?:-[a-z]{2,4})?)\//)?.[1];
  return found && LOCALE_PREFIXES.has(found) ? found : undefined;
};
const LOCALE_PREFIXES = new Set(['es', 'pt-br', 'fr', 'de', 'it', 'nl', 'pl', 'ru', 'uk', 'tr', 'ar', 'hi', 'ja', 'ko', 'zh-hans', 'zh-hant', 'vi', 'id', 'th', 'bn', 'fa', 'ha', 'ur', 'mr', 'te', 'ta', 'gu', 'pa', 'fil', 'ro', 'ms', 'sw', 'kn', 'ml', 'ne', 'az', 'am', 'my', 'uz', 'or', 'as', 'ps', 'yo', 'ig', 'zu', 'so', 'om', 'jv', 'su', 'sd', 'ca', 'cs', 'da', 'el', 'fi', 'he', 'hr', 'hu', 'nb', 'pt-pt', 'sk', 'sl', 'sv', 'mn', 'aa', 'ab', 'ae', 'af', 'ak', 'an', 'av', 'ay', 'azb', 'ba', 'be', 'bg', 'bh', 'bi', 'bm', 'bo', 'br', 'bs', 'ce', 'ch', 'co', 'cr', 'cu', 'cv', 'cy', 'dv', 'dz', 'ee', 'eo', 'et', 'eu', 'ff', 'fj', 'fo', 'fy', 'ga', 'gd', 'gl', 'gn', 'gv', 'ho', 'ht', 'hy', 'hz', 'ia', 'ie', 'ii', 'ik', 'io', 'is', 'iu', 'ka', 'kg', 'ki', 'kj', 'kk', 'kl', 'km', 'kr', 'ks', 'ku', 'kv', 'kw', 'ky', 'la', 'lb', 'lg', 'li', 'ln', 'lo', 'lt', 'lu', 'lv', 'mg', 'mh', 'mi', 'mk', 'mt', 'na', 'nd', 'ng', 'nn', 'no', 'nr', 'nv', 'ny', 'oc', 'oj', 'os', 'pi', 'pt', 'qu', 'rm', 'rn', 'rw', 'sa', 'sc', 'se', 'sg', 'si', 'sm', 'sn', 'sq', 'sr', 'ss', 'st', 'tg', 'ti', 'tk', 'tl', 'tn', 'to', 'ts', 'tt', 'tw', 'ty', 'ug', 've', 'vo', 'wa', 'wo', 'xh', 'yi', 'za', 'zh']);

/** Phrases that would make a medical or performance claim. Matched case-insensitively. */
const BANNED = [
  /\b(?:prevents?|cures?|reverses?|treats?) (?:dementia|alzheimer)/i,
  /\bbrain age\b/i,
  /\btrain your brain\b/i,
  /\bclinically proven\b/i,
  /\bboost(?:s)? (?:your )?(?:memory|brain)/i,
  /\bsharpen(?:s)? (?:your )?(?:memory|mind|brain)/i,
  /\bimproves? (?:your )?memory\b/i,
  /\bdementia sufferers?\b/i,
];
/** Context that makes a banned phrase acceptable (it is being denied or quoted as a question). */
// Exact translated pages that still need a native reader. Their possible claims are warnings,
// never skipped; remove a path after a native reader confirms the wording.
const CLAIMS_REVIEW_PENDING = new Set([
  'ay/caregiving/choosing-apps-and-games/index.html',
  'bm/caregiving/choosing-apps-and-games/index.html',
  'na/editorial-policy/index.html',
]);
// "aita" and "eab" are Nauru negations (src/i18n/ui/na.json); the list is otherwise English-only.
const ALLOWED_CONTEXT = /\b(aita|eab|no|none|nothing|unproven|not|never|nor|don[’']t|doesn[’']t|does not|cannot|can[’']t|without|claim|claims|claimed|claiming|unsupported|deceptive|whether|if|ftc|lumosity|marketing|be wary|be cautious|beware|watch out|promise|promises|promising)\b|\?/i;

/** Hosts a page may load a resource from: this site, and Google Tag Manager for measurement (TSA-019). */
const THIRD_PARTY_OK = /^https:\/\/(creativeactivities\.org|www\.googletagmanager\.com)(\/|$)/;
const errors = [];
const warnings = [];
const err = (file, msg) => errors.push(`${file}: ${msg}`);
const warn = (file, msg) => warnings.push(`${file}: ${msg}`);

// Photo pairs handles family photos, so every language copy must load no
// analytics and carry the strict second Content-Security-Policy from _headers.
// _headers rules use :placeholders (one path segment) and * (anything).
const headerRules = existsSync(join(DIST, '_headers'))
  ? readFileSync(join(DIST, '_headers'), 'utf8')
      .split(/\n\s*\n/)
      .map((block) => block.split('\n').filter((l) => l.trim() && !l.trim().startsWith('#')))
      .filter((lines) => lines.length && lines[0].startsWith('/'))
      .map(([route, ...rest]) => ({
        pattern: new RegExp(`^${route.trim().replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/:\w+/g, '[^/]+').replace(/\*/g, '.*')}$`),
        headers: rest.join('\n'),
      }))
  : [];
const strictPolicy = (urlPath) =>
  headerRules.some((r) => r.pattern.test(urlPath) && /connect-src 'self';/.test(r.headers) && !/google/.test(r.headers));

// Pages that load no analytics and show no consent bar, matched by path in every language. Photo pairs and
// Picture puzzle open a family's own photo; the kids guides and their section are written for children (CNT-880).
// Keep this list in step with `analytics={false}` in views/GameView.astro, GuideView.astro and SectionView.astro.
// Each rule must match at least one built page, so the check cannot pass by matching nothing.
const NO_ANALYTICS_PAGES = [
  { name: 'Photo pairs', re: /(^|\/)games\/photo-pairs\/$/ },
  { name: 'Picture puzzle', re: /(^|\/)games\/picture-puzzle\/$/ },
  { name: 'the kids guides', re: /(^|\/)kids\/([^/]+\/)?$/ },
];
const noAnalyticsMatches = new Map(NO_ANALYTICS_PAGES.map((p) => [p.name, 0]));

// TSA-041: the header policy must not allow scripts with 'unsafe-inline', and every
// inline script hash that Astro writes into a page's meta CSP must also be listed in
// the header, because browsers apply both policies and the header would block it.
const sitePolicy = headerRules.find((r) => r.pattern.test('/'))?.headers.match(/Content-Security-Policy: ([^\n]*)/)?.[1] ?? '';
const siteScripts = sitePolicy.match(/script-src [^;]*/)?.[0] ?? '';
if (!sitePolicy) err('_headers', 'no Content-Security-Policy on the site-wide rule');
if (/'unsafe-inline'/.test(siteScripts)) err('_headers', "script-src allows 'unsafe-inline'");
const headerScriptHashes = new Set(siteScripts.match(/'sha256-[^']+'/g) ?? []);

// Words a translation must not use for people living with dementia ("patients"):
// errors where a language has been cleaned, warnings where it has not.
const PATIENT_WORDS = {
  ar: { re: /مرضى/, fail: true },
  vi: { re: /người bệnh|bệnh nhân/, fail: true },
  th: { re: /ผู้ป่วย/, fail: true },
  'zh-hans': { re: /患者|病人/, fail: true },
  'zh-hant': { re: /患者|病人/, fail: true },
  zh: { re: /患者|病人/, fail: true },
  ja: { re: /患者/, fail: false },
  ko: { re: /환자/, fail: false },
  hi: { re: /मरीज/, fail: false },
  ru: { re: /пациент/i, fail: false },
  uk: { re: /пацієнт/i, fail: false },
};

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

const files = walk(DIST);
const htmlFiles = files.filter((f) => f.endsWith('.html'));

function pathFor(file) {
  const rel = '/' + relative(DIST, file).replace(/index\.html$/, '');
  return rel;
}

function resolves(href) {
  const clean = decodeURI(href.split('#')[0].split('?')[0]);
  if (clean === '' || clean === '/') return existsSync(join(DIST, 'index.html'));
  const target = join(DIST, clean);
  if (clean.endsWith('/')) return existsSync(join(target, 'index.html'));
  return existsSync(target);
}

function attr(tag, name) {
  const m = tag.match(new RegExp(`\\s${name}="([^"]*)"`, 'i'));
  return m ? m[1] : null;
}

function text(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&[a-z#0-9]+;/gi, ' ')
    .replace(/\s+/g, ' ');
}

// WEB-023 and TSA-026: the approved scope note is in the footer of every English page, and each
// card (and its printable) repeats the card scope line and the stop-and-switch note (TSA-025).
const SCOPE_NOTE = JSON.parse(readFileSync(new URL('../src/i18n/ui/en.json', import.meta.url), 'utf8')).footer.note;
// The English wording lives in the `activity` section of the UI dictionary; src/lib/scope.ts reads it from there.
const EN_ACTIVITY = JSON.parse(readFileSync(new URL('../src/i18n/ui/en.json', import.meta.url), 'utf8')).activity;
const CARD_SCOPE_LINE = EN_ACTIVITY?.scopeLine ?? '';
const PAUSE_LINE = EN_ACTIVITY?.pauseLine ?? '';
if (!CARD_SCOPE_LINE || !PAUSE_LINE) err('src/i18n/ui/en.json', 'activity.scopeLine or activity.pauseLine not found');

const titles = new Map();
const descriptions = new Map();
const indexable = [];
const noindexed = [];
// SEO-031: the hreflang set of every page that lists alternates, checked for reciprocity after the loop.
const alternatesByPage = new Map();

for (const file of htmlFiles) {
  const rel = relative(DIST, file);
  const html = readFileSync(file, 'utf8');
  const path = pathFor(file);
  const is404 = rel === '404.html';
  // A retired page's address (components/RetiredRedirect.astro): it only sends the reader on, so it is
  // checked as a redirect, not as a page: noindex, a canonical, and a target that exists in the build.
  const refresh = html.match(/<meta http-equiv="refresh" content="0; url=([^"]+)"/);
  if (refresh) {
    const target = refresh[1];
    if (!/<meta name="robots" content="[^"]*noindex/.test(html)) err(rel, 'redirect page is not noindex');
    if (!/<link rel="canonical" href="https:\/\//.test(html)) err(rel, 'redirect page has no absolute canonical');
    if (!target.startsWith('/') || !existsSync(join(DIST, target, 'index.html'))) err(rel, `redirects to a page that does not exist: ${target}`);
    noindexed.push(`${SITE}${path}`);
    continue;
  }
  if (!is404 && !prefixIn(rel) && !html.includes(SCOPE_NOTE)) err(rel, 'missing the approved scope note in the footer (WEB-023)');
  const cardPage = /^activity\/[^/]+\/index\.html$/.test(rel) && !html.includes('This activity has been withdrawn');
  if (cardPage && !html.includes(CARD_SCOPE_LINE)) err(rel, 'card is missing its scope line (TSA-026)');
  if (cardPage && !html.includes(PAUSE_LINE)) err(rel, 'card is missing the stop-and-switch note (TSA-025)');

  const title = html.match(/<title>([^<]*)<\/title>/)?.[1] ?? '';
  if (!title) err(rel, 'missing <title>');
  if (width(title) > 70) warn(rel, `title is ${width(title)} chars wide: "${title}"`);
  // Duplicates matter within one language; the same words in two languages are fine.
  const langKey = (prefixIn(rel) ?? '') + '|';
  if (!is404) titles.set(langKey + title, [...(titles.get(langKey + title) ?? []), rel]);

  const desc = html.match(/<meta name="description" content="([^"]*)"/)?.[1] ?? '';
  const descriptionWidth = width(desc);
  const language = prefixIn(rel);
  if (!desc.trim()) err(rel, 'missing meta description');
  else if (!language && (descriptionWidth < 70 || descriptionWidth > 170)) {
    err(rel, `meta description is ${descriptionWidth} chars wide`);
  } else if (language && (descriptionWidth < 50 || descriptionWidth > 360)) {
    err(rel, `translated meta description is ${descriptionWidth} chars wide (expected 50-360)`);
  } else if (language && (descriptionWidth < 70 || descriptionWidth > 170)) {
    // Translated descriptions are warned about outside the preferred window (maintainer decision).
    warn(rel, `translated meta description is ${descriptionWidth} chars wide`);
  }
  if (!is404) descriptions.set(langKey + desc, [...(descriptions.get(langKey + desc) ?? []), rel]);

  const pageCsp = html.match(/<meta http-equiv="content-security-policy" content="([^"]*)"/i)?.[1] ?? '';
  // Only the page's script-src hashes matter here; style-src hashes are a separate directive.
  const pageScripts = pageCsp.match(/script-src [^;]*/)?.[0] ?? '';
  const missingHash = (pageScripts.match(/'sha256-[^']+'/g) ?? []).find((h) => !headerScriptHashes.has(h));
  if (missingHash) err(rel, `inline script hash ${missingHash} is not in the script-src of _headers (update it, or the header will block the script)`);
  // TSA-022, WEB-035: nothing plays by itself. Words about autoplay in advice are fine; media elements and frames are not.
  if (/<(?:video|audio)\b[^>]*\sautoplay\b/i.test(html) || /\sallow="[^"]*\bautoplay\b/i.test(html)) err(rel, 'media is set to autoplay (TSA-022)');
  // TSA-044: no form posts anywhere (none sets an action or method) and no captcha service is loaded. A form that posts
  // data would need the controls in that item first: server checks, a rate limit, a honeypot and a test with a screen reader.
  if (postingForm(html)) err(rel, 'a form sets an action or method, but the site posts no form to a server (TSA-044)');
  if (captchaLoaded(html)) err(rel, 'loads a captcha service (TSA-044)');
  const h1s = html.match(/<h1[\s>]/g) ?? [];
  if (h1s.length !== 1) err(rel, `has ${h1s.length} <h1> elements`);

  const canonical = html.match(/<link rel="canonical" href="([^"]*)"/)?.[1];
  // Only the robots meta counts: page scripts may mention "noindex" (the finder sets it for filter combinations).
  const noindexMeta = /<meta name="robots" content="[^"]*noindex/.test(html);
  if (!is404) {
    // SEO-029: only the print and alternate templates in canonical-lib.mjs may point elsewhere, and only at a built, indexable page.
    const canonicalProblem = canonicalError(path, canonical, {
      site: SITE,
      targetIndexable: (target) => {
        const file = join(DIST, target, 'index.html');
        return existsSync(file) && !/<meta name="robots" content="[^"]*noindex/.test(readFileSync(file, 'utf8'));
      },
    });
    if (canonicalProblem) err(rel, canonicalProblem);
    if (!noindexMeta) indexable.push(`${SITE}${path}`);
    else noindexed.push(`${SITE}${path}`);
    // A page that asks not to be indexed must not advertise language alternates.
    if (noindexMeta && /rel="alternate" hreflang=/.test(html)) err(rel, 'noindex page lists hreflang alternates');
    const alternates = [...html.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g)].map((m) => [m[1], m[2]]);
    if (alternates.length > 0) alternatesByPage.set(`${SITE}${path}`, { rel, alternates });
    // WEB-005: the finder's address with filters stays canonical to /activity/, and the finder is indexable.
    if (path === '/activity/') {
      if (noindexMeta) err(rel, 'the finder must be indexable; filter combinations are noindexed by script');
      // The rule ships in the finder's bundled script, so read the files the page loads.
      const bundles = [...html.matchAll(/<script[^>]+src="(\/[^"]+\.js)"/g)].map((m) => join(DIST, m[1].split('?')[0]));
      const hasRule = bundles.some((file) => existsSync(file) && readFileSync(file, 'utf8').includes('noindex, follow'));
      if (!hasRule) err(rel, 'the finder has no rule to noindex combinations of three or more fit filters');
    }

    const noAnalytics = NO_ANALYTICS_PAGES.find((p) => p.re.test(path));
    if (noAnalytics) {
      noAnalyticsMatches.set(noAnalytics.name, noAnalyticsMatches.get(noAnalytics.name) + 1);
      if (/googletagmanager\.com\/(gtag\/js|gtm\.js)/.test(html)) err(rel, `${noAnalytics.name} loads Google Analytics`);
      if (/<meta name="ca-gtm"/.test(html)) err(rel, `${noAnalytics.name} has the analytics meta tag (ca-gtm)`);
      if (/data-consent-bar|class="consent-bar"/.test(html)) err(rel, `${noAnalytics.name} shows the analytics consent bar`);
    }
    if (/(^|\/)games\/photo-pairs\/$/.test(path) && !strictPolicy(path)) err(rel, 'Photo pairs has no strict Content-Security-Policy rule in _headers');

    const prefix = prefixIn(path);
    const patient = prefix && PATIENT_WORDS[prefix];
    if (patient && patient.re.test(text(html))) (patient.fail ? err : warn)(rel, 'uses "patients" wording for people living with dementia');
  }

  // TSA-019: no ad technology and no unexpected third-party load on any page. Measurement is limited to
  // Google Tag Manager; anything else that is fetched from another host, or any ad network, fails the build.
  const AD_TECH = /doubleclick\.net|googlesyndication\.com|adsbygoogle|googleadservices\.com|connect\.facebook\.net|fbevents\.js|criteo\.|taboola\.|outbrain\.|adservice\.|amazon-adsystem\.com|ads-twitter\.com|snap\.licdn\.com|hotjar\.com/i;
  const adHit = html.match(AD_TECH);
  if (adHit) err(rel, `references ad technology (${adHit[0]})`);
  for (const m of html.matchAll(/<(script|iframe|embed|object|img|source|video|audio)\b[^>]*?\s(?:src|data)="(https?:\/\/[^"]+)"/gi)) {
    if (!THIRD_PARTY_OK.test(m[2])) err(rel, `<${m[1].toLowerCase()}> loads from a host that is not allowed: ${m[2]}`);
  }
  for (const m of html.matchAll(/<link\b[^>]*\brel="(?:stylesheet|preload|modulepreload|prefetch)"[^>]*\shref="(https?:\/\/[^"]+)"/gi)) {
    if (!THIRD_PARTY_OK.test(m[1])) err(rel, `<link> loads from a host that is not allowed: ${m[1]}`);
  }

  const og = html.match(/<meta property="og:image" content="([^"]*)"/)?.[1];
  if (!og) err(rel, 'missing og:image');
  else if (!resolves(og.replace(SITE, ''))) err(rel, `og:image not found: ${og}`);

  for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    try {
      const data = JSON.parse(m[1]);
      if (!data['@context'] || !data['@graph']) err(rel, 'JSON-LD missing @context or @graph');
    } catch (e) {
      err(rel, `JSON-LD does not parse: ${e.message}`);
    }
  }

  const htmlTag = html.match(/<html lang="([^"]+)" dir="(ltr|rtl)">/);
  const prefix = prefixIn(rel);
  const translated = prefix && prefix.length >= 2 && LOCALE_PREFIXES.has(prefix);
  if (!htmlTag) err(rel, 'missing lang or dir attribute');
  else if (!translated && htmlTag[1] !== 'en-US') err(rel, `English page has lang="${htmlTag[1]}"`);
  else if (translated && htmlTag[1].toLowerCase() !== prefix) err(rel, `lang="${htmlTag[1]}" does not match /${prefix}/`);
  else if ((htmlTag[2] === 'rtl') !== RTL_PREFIXES.has(prefix)) err(rel, `dir="${htmlTag[2]}" is wrong for this language`);
  // The CSP only allows hashed <style> blocks, so a style attribute would be blocked.
  if (/\sstyle="/.test(html)) err(rel, 'inline style attribute (blocked by the CSP); use a class');

  for (const m of html.matchAll(/<a\s[^>]*>/g)) {
    const href = attr(m[0], 'href');
    if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:')) continue;
    if (/^https?:\/\//.test(href)) {
      if (href.startsWith(SITE)) err(rel, `absolute internal link ${href}; use a relative path`);
      continue;
    }
    if (!href.startsWith('/')) {
      err(rel, `relative link without leading slash: ${href}`);
      continue;
    }
    const bare = href.split('#')[0];
    if (!bare.endsWith('/') && !/\.[a-z0-9]+$/i.test(bare)) err(rel, `internal link without trailing slash: ${href}`);
    if (!resolves(href)) err(rel, `broken internal link: ${href}`);
  }

  for (const m of html.matchAll(/<img\s[^>]*>/g)) {
    if (attr(m[0], 'alt') === null) err(rel, `image without alt: ${m[0].slice(0, 80)}`);
    const src = attr(m[0], 'src');
    if (src?.startsWith('/') && !resolves(src)) err(rel, `missing image ${src}`);
  }

  const body = text(html);
  for (const re of BANNED) {
    for (const m of body.matchAll(new RegExp(re.source, 'gi'))) {
      const start = Math.max(0, m.index - 90);
      const context = body.slice(start, m.index + m[0].length + 40);
      if (!ALLOWED_CONTEXT.test(context)) {
        const report = CLAIMS_REVIEW_PENDING.has(rel) ? warn : err;
        const reviewNote = CLAIMS_REVIEW_PENDING.has(rel) ? ' (native review pending)' : '';
        report(rel, `claims wording "${m[0]}"${reviewNote} in: …${context.trim()}…`);
      }
    }
  }
}

for (const [name, count] of noAnalyticsMatches) if (count === 0) err('build', `no built page matched "${name}", so its no-analytics rule checked nothing`);
for (const [key, pages] of titles) if (pages.length > 1) err(pages.join(', '), `duplicate title "${key.split('|').slice(1).join('|')}"`);
for (const [desc, pages] of descriptions) if (pages.length > 1) err(pages.join(', '), `duplicate description`);

// WEB-003: every page the search index lists is a built page, and nothing is listed twice.
{
  const indexPath = join(DIST, 'search-index.json');
  if (!existsSync(indexPath)) err('search-index.json', 'is missing: site search has nothing to look through');
  else {
    const file = JSON.parse(readFileSync(indexPath, 'utf8'));
    const entries = Array.isArray(file.entries) ? file.entries : [];
    if (entries.length < 100) err('search-index.json', `lists only ${entries.length} pages`);
    const seenUrls = new Set();
    for (const e of entries) {
      if (typeof e.url !== 'string' || typeof e.title !== 'string' || !e.title.trim()) err('search-index.json', `has an entry with no address or title: ${JSON.stringify(e).slice(0, 80)}`);
      else if (!existsSync(join(DIST, e.url, 'index.html'))) err('search-index.json', `lists ${e.url}, which is not a built page`);
      if (seenUrls.has(e.url)) err('search-index.json', `lists ${e.url} twice`);
      seenUrls.add(e.url);
    }
  }
}

// SEO-031: hreflang alternates are exact and reciprocal. Each page lists itself, every alternate is a page
// that lists alternates and links back, no language code repeats, and x-default is one of the pages listed.
for (const [url, { rel, alternates }] of alternatesByPage) {
  const codes = alternates.map(([code]) => code);
  if (new Set(codes).size !== codes.length) err(rel, 'a hreflang code is listed more than once');
  const hrefs = alternates.filter(([code]) => code !== 'x-default').map(([, href]) => href);
  if (!hrefs.includes(url)) err(rel, 'the hreflang set does not include this page itself');
  const xDefault = alternates.find(([code]) => code === 'x-default');
  if (xDefault && !hrefs.includes(xDefault[1])) err(rel, `x-default ${xDefault[1]} is not one of the pages in the hreflang set`);
  for (const href of hrefs) {
    if (href === url) continue;
    const other = alternatesByPage.get(href);
    if (!other) err(rel, `hreflang alternate ${href} is not a built page that lists alternates`);
    else if (!other.alternates.some(([, back]) => back === url)) err(rel, `hreflang alternate ${href} does not link back to this page`);
  }
}

// Every translated guide written for a published language must be built. Folder names keep their
// case (pt-BR, zh-Hant) while the URL prefix is lowercase; a case mismatch once dropped all 40
// guides in four languages without any other check noticing.
const SRC = new URL('../src/', import.meta.url).pathname;
const GUIDES_I18N = join(SRC, 'content/guides-i18n');
const englishGuides = new Set(
  walk(join(SRC, 'content/guides')).filter((f) => f.endsWith('.md')).map((f) => relative(join(SRC, 'content/guides'), f).replace(/\.md$/, '')),
);
// L10N-021: a translation made from an older English page must say so, and a current one must not.
const frontmatterOf = (path) => readFileSync(path, 'utf8').match(/^---\n([\s\S]*?)\n---/)?.[1] ?? '';
const englishUpdated = new Map(
  [...englishGuides].map((id) => [id, readFreshnessFields(frontmatterOf(join(SRC, 'content/guides', `${id}.md`))).updated ?? '']),
);
for (const lang of existsSync(GUIDES_I18N) ? readdirSync(GUIDES_I18N) : []) {
  const prefix = lang.toLowerCase();
  if (!LOCALE_PREFIXES.has(prefix) || !existsSync(join(SRC, 'i18n/ui', `${lang}.json`))) continue;
  for (const file of walk(join(GUIDES_I18N, lang)).filter((f) => f.endsWith('.md'))) {
    const id = relative(join(GUIDES_I18N, lang), file).replace(/\.md$/, '');
    if (!englishGuides.has(id)) continue;
    const built = join(DIST, prefix, id, 'index.html');
    if (!existsSync(built)) {
      err(`${prefix}/${id}/`, `translated guide ${lang}/${id}.md was not built`);
      continue;
    }
    // A retired English guide has no English page (it redirects), so there is nothing for the notice to point to.
    const live = existsSync(join(DIST, id, 'index.html'));
    const stale = live && isStale(readFreshnessFields(frontmatterOf(file)).translatedFrom ?? '', englishUpdated.get(id) ?? '');
    const shows = readFileSync(built, 'utf8').includes('data-stale-translation');
    if (stale && !shows) err(`${prefix}/${id}/`, 'translation is older than the English page but shows no out-of-date notice (L10N-021)');
    if (!stale && shows) err(`${prefix}/${id}/`, 'translation is current, or its English guide is retired, but it shows the out-of-date notice (L10N-021)');
  }
}

// One sitemap per language, all listed by the index at /sitemap.xml:
// /sitemap-en.xml for English, /<prefix>/sitemap.xml for the rest.
const sitemapName = (prefix) => (prefix ? `${prefix}/sitemap.xml` : 'sitemap-en.xml');
const readDist = (name) => (existsSync(join(DIST, name)) ? readFileSync(join(DIST, name), 'utf8') : '');
const prefixOf = (url) => prefixIn(url.replace(SITE, ''));
const owner = (url) => {
  const prefix = prefixOf(url);
  return LOCALE_PREFIXES.has(prefix) ? prefix : '';
};
const langSitemaps = new Map(['', ...LOCALE_PREFIXES].map((prefix) => [prefix, readDist(sitemapName(prefix))]));
for (const [prefix, xml] of langSitemaps) {
  const name = sitemapName(prefix);
  if (!xml) err(name, 'missing');
  for (const m of xml.matchAll(/<loc>([^<]+)<\/loc>/g)) {
    if (owner(m[1]) !== prefix) err(name, `lists a page from another language: ${m[1]}`);
    if (!resolves(m[1].replace(SITE, ''))) err(name, `lists a page that does not exist: ${m[1]}`);
  }
}
for (const url of indexable) {
  const prefix = owner(url);
  if (!langSitemaps.get(prefix)?.includes(`<loc>${url}</loc>`)) err(sitemapName(prefix), `missing ${url}`);
}
for (const url of noindexed) {
  if ([...langSitemaps.values()].some((xml) => xml.includes(`<loc>${url}</loc>`))) err('sitemap', `lists a noindex page: ${url}`);
}
const sitemapIndex = readDist('sitemap.xml');
for (const [prefix, xml] of langSitemaps) {
  if (!xml.includes('<loc>')) continue; // a language held from the index has an empty sitemap, not listed
  if (!sitemapIndex.includes(`<loc>${SITE}/${sitemapName(prefix)}</loc>`)) err('sitemap.xml', `index does not list ${sitemapName(prefix)}`);
}
if (!readDist('robots.txt').includes(`Sitemap: ${SITE}/sitemap.xml`)) err('robots.txt', 'does not list /sitemap.xml');

for (const required of ['sitemap.xml', 'sitemap-en.xml', 'vi/sitemap.xml', 'robots.txt', 'llms.txt', 'llms-full.txt', 'llms-languages.txt', 'manifest.webmanifest', '_headers', 'favicon.svg', 'favicon.ico']) {
  if (!existsSync(join(DIST, required))) err('dist', `missing ${required}`);
}

// Legal pages linked from the app and both store listings (moved here from
// streamentry/golden-moments-web). Their paths are public contracts; the
// phrases keep the app license, consumer rights and deletion facts in place.
const LEGAL_PAGES = {
  'app-privacy/': ['Cloudjet Solutions Pte. Ltd.', 'Remove all photo copies', 'device backup', 'Firebase', '/privacy-choices/', '/privacy/'],
  'privacy-choices/': ['Remove this copy', 'Remove all photo copies', 'Offload App', 'Delete App', 'does not automatically delete'],
  'privacy/': ['Cloudflare', 'IP address', 'email address', '/app-privacy/'],
  'terms/': [
    'https://www.apple.com/legal/internet-services/itunes/dev/stdeula/',
    'does not replace or amend Apple',
    'Nothing on this page excludes a consumer right',
  ],
  'safety/': ['not intended for medical diagnosis', 'Stop, take a break, or change activities', 'local emergency number', 'not a measure of their intelligence'],
  'support/': ['/privacy-choices/', 'Avoid deleting or reinstalling'],
  'help/': ['Start a gentle game', 'Your family photos', 'Remove this copy'],
  'legal/': ['/app-privacy/', '/privacy-choices/', '/terms/', '/safety/', '/support/'],
};
const LEGAL_BANNED = /We collect no data|No data is ever shared|HIPAA|100% secure|guaranteed deletion|binding arbitration|waive your rights|FDA[ -](?:approved|cleared)|\[COMPANY\]|\[DATE\]|TODO:/i;
for (const [page, phrases] of Object.entries(LEGAL_PAGES)) {
  const file = join(DIST, page, 'index.html');
  if (!existsSync(file)) {
    err(page, 'legal page is missing');
    continue;
  }
  const html = readFileSync(file, 'utf8').replace(/&#39;|&rsquo;|’/g, "'");
  for (const phrase of phrases) if (!html.includes(phrase.replace(/’/g, "'"))) err(page, `legal page lost "${phrase}"`);
  const banned = text(html).match(LEGAL_BANNED);
  if (banned) err(page, `legal page says "${banned[0]}"`);
}

// Trust routes on every template (WEB-058, TSA-047, TSA-027, TSA-031). The footer carries the
// problem report on every page; each activity and printed card carries the safety route; a card that
// opts in to the crisis route shows it on its page and on its print pages.
// The footer line under a printed card (ActivityPrintCard.astro) and the version date it must begin with.
const PRINTED_CARD_SOURCE = /<p class="pack-card__source"[^>]*>[^<]*<\/p>/g;
const PRINTED_VERSION = /Version \d{4}-\d{2}-\d{2}\./;
const crisisCards = new Set(
  readdirSync(join(SRC, 'content/activity-cards'))
    .filter((f) => f.endsWith('.md'))
    .filter((f) => /^crisisRoute: true$/m.test(readFileSync(join(SRC, 'content/activity-cards', f), 'utf8')))
    .map((f) => f.replace(/\.md$/, '')),
);
for (const file of htmlFiles) {
  const rel = relative(DIST, file);
  const html = readFileSync(file, 'utf8');
  if (/<footer class="site-footer"/.test(html) && !html.includes('Report a problem')) err(rel, 'footer has no "Report a problem" link (WEB-058)');
}
const activityDir = join(DIST, 'activity');
if (existsSync(activityDir)) {
  for (const id of readdirSync(activityDir).filter((n) => statSync(join(activityDir, n)).isDirectory() && n !== 'packs')) {
    const file = join(activityDir, id, 'index.html');
    if (!existsSync(file)) continue;
    const html = readFileSync(file, 'utf8');
    if (!html.includes('Report a safety problem')) err(`activity/${id}/`, 'no "Report a safety problem" link (TSA-047)');
    if (crisisCards.has(id) && !html.includes('class="notice crisis-route"')) err(`activity/${id}/`, 'opts in to the crisis route but shows none (TSA-027)');
  }
  const packDir = join(activityDir, 'packs');
  if (existsSync(packDir)) {
    for (const pack of readdirSync(packDir)) {
      const file = join(packDir, pack, 'index.html');
      if (!existsSync(file)) continue;
      const html = readFileSync(file, 'utf8');
      if (!html.includes('Report a safety problem')) err(`activity/packs/${pack}/`, 'printed cards have no safety report link (TSA-047)');
      for (const id of crisisCards) {
        if (html.includes(`/activity/${id}/`) && !html.includes('data-crisis-route')) err(`activity/packs/${pack}/`, `prints ${id} without the crisis route (TSA-027)`);
      }
      for (const source of html.match(PRINTED_CARD_SOURCE) ?? []) {
        if (!PRINTED_VERSION.test(source)) err(`activity/packs/${pack}/`, 'a printed card shows no version date (WEB-016)');
      }
    }
  }
  // The pack builder (WEB-017) prints any cards the visitor picks, so every card on its page must be complete: its
  // version date, and the crisis route when the card opts in to it.
  const builderFile = join(activityDir, 'pack', 'index.html');
  if (existsSync(builderFile)) {
    const html = readFileSync(builderFile, 'utf8');
    const sources = html.match(PRINTED_CARD_SOURCE) ?? [];
    if (sources.length === 0) err('activity/pack/', 'the pack builder has no cards on the page (WEB-017)');
    for (const source of sources) {
      if (!PRINTED_VERSION.test(source)) err('activity/pack/', 'a printed card shows no version date (WEB-016)');
    }
    for (const block of html.split('data-pack-card="').slice(1)) {
      const id = block.slice(0, block.indexOf('"'));
      const card = block.slice(0, block.indexOf('</section>'));
      if (crisisCards.has(id) && !card.includes('data-crisis-route')) err('activity/pack/', `prints ${id} without the crisis route (TSA-027)`);
    }
  }
}
// A path is printed like a card, so it carries the scope line and the stop-and-switch note (WEB-032, TSA-025, TSA-026).
const pathsDir = join(DIST, 'paths');
if (existsSync(pathsDir)) {
  for (const id of readdirSync(pathsDir).filter((name) => existsSync(join(pathsDir, name, 'index.html')))) {
    const html = readFileSync(join(pathsDir, id, 'index.html'), 'utf8');
    if (!html.includes(CARD_SCOPE_LINE)) err(`paths/${id}/`, 'path is missing its scope line (TSA-026)');
    if (!html.includes(PAUSE_LINE)) err(`paths/${id}/`, 'path is missing the stop-and-switch note (TSA-025)');
  }
}
if (existsSync(join(DIST, 'editorial-policy/index.html')) && !readDist('editorial-policy/index.html').includes('id="evidence"')) {
  err('editorial-policy/', 'evidence table is missing (TSA-031)');
}
if (existsSync(join(DIST, 'faq/index.html')) && !readDist('faq/index.html').includes('class="evidence-label"')) {
  err('faq/', 'benefit answers have no evidence label (TSA-031)');
}

// BIZ-018: child-directed pages (the /kids/ section and its guides, in every language) carry no purchase,
// donation, subscription or price prompt, and link to no checkout, cart or donation page. The patterns are in
// child-purchase-rules.mjs, shared with a source test. Nothing is exempted here; a real hit is fixed in the content.
const CHILD_PAGE = /^(?:[a-z]{2,3}(?:-[a-z]{2,4})?\/)?kids\/(?:[^/]+\/)?index\.html$/;
let childPages = 0;
for (const file of htmlFiles) {
  const rel = relative(DIST, file);
  if (!CHILD_PAGE.test(rel)) continue;
  childPages++;
  const html = readFileSync(file, 'utf8');
  const shown = [text(html), ...[...html.matchAll(/\s(?:aria-label|title|alt)="([^"]*)"/g)].map((m) => m[1])].join(' ');
  for (const { label, match } of purchasePrompts(shown)) err(rel, `child-directed page has a ${label} prompt: "${match}" (BIZ-018)`);
  const hrefs = [...html.matchAll(/<a\s[^>]*href="([^"]+)"/g)].map((m) => m[1].replace(/&amp;/g, '&'));
  for (const href of commerceLinks(hrefs)) err(rel, `child-directed page links to checkout, cart or donation: ${href} (BIZ-018)`);
  if (/"priceCurrency"|"@type":\s*"Offer"|"offers":/.test(html)) err(rel, 'child-directed page has price data in its structured data (BIZ-018)');
}
if (childPages < 8) err('kids/', `found ${childPages} child-directed pages, expected at least 8 (the section and its 7 English guides) (BIZ-018)`);

for (const w of warnings) console.warn(`warn  ${w}`);
for (const e of errors) console.error(`error ${e}`);
console.log(`Checked ${htmlFiles.length} pages: ${errors.length} errors, ${warnings.length} warnings.`);
process.exit(errors.length ? 1 : 0);
