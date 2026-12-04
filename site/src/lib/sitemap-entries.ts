import { getCollection } from 'astro:content';
import { SECTIONS } from '../content.config';
import { isRetiredSection } from './retired-guides';
import { GAMES } from '../data/games';
import { PACKS } from '../data/packs';
import { listedActivities } from './activities';
import { gameLanguages } from '../i18n/games';
import { allGuides } from '../i18n/guides';
import { translatedCards, translatedHubs } from '../i18n/activity-translations';
import { PUBLISHED } from '../i18n/ui';
import type { SitemapEntry } from './sitemap';
import { SITE } from './site';
import { NOINDEX_PAGES } from './noindex-pages';

const EVERY = PUBLISHED.map((l) => l.code);

// Every non-dynamic page in src/pages, so new pages are listed automatically.
const STATIC_PAGES = Object.keys(import.meta.glob('../pages/**/*.astro'))
  .map((file) => file.replace(/^\.\.\/pages/, ''))
  .filter((file) => !file.includes('[') && file !== '/404.astro')
  .map((file) => file.replace(/index\.astro$/, '').replace(/\.astro$/, '/'))
  // An index page is its folder's address ("/paths/"), so compare the address, not the file name.
  .filter((path) => !NOINDEX_PAGES.has(path));

// Pages that also exist under /<language>/ (src/pages/[lang]/*.astro).
const LOCALIZED = new Set(
  Object.keys(import.meta.glob('../pages/\\[lang\\]/**/*.astro'))
    .map((file) => file.replace(/^\.\.\/pages\/\[lang\]/, ''))
    .filter((file) => !file.includes('['))
    .map((file) => file.replace(/index\.astro$/, '').replace(/\.astro$/, '/')),
);
const GAMES_LOCALIZED = Object.keys(import.meta.glob('../pages/\\[lang\\]/games/\\[slug\\].astro')).length > 0;

/** Every page on the site with the languages it exists in, sorted by path. */
export async function sitemapEntries(): Promise<SitemapEntry[]> {
  const guides = await allGuides();
  // Activity cards and hubs exist in English and in the languages that have a translation file for them.
  // Withdrawn cards are not listed (TSA-045); their pages are noindex.
  const activities = listedActivities(await getCollection('activityCards'));
  const hubs = await getCollection('hubs');
  const cardLangs = (await translatedCards()).reduce((map, c) => map.set(c.id, [...(map.get(c.id) ?? ['en']), c.lang]), new Map<string, string[]>());
  const hubLangs = (await translatedHubs()).reduce((map, h) => map.set(h.id, [...(map.get(h.id) ?? ['en']), h.lang]), new Map<string, string[]>());
  const entries: SitemapEntry[] = [
    ...STATIC_PAGES.map((path) => ({ path, lastmod: SITE.updated, langs: LOCALIZED.has(path) ? EVERY : ['en'] })),
    // Hubs are static pages too, but they carry their own edit date; later entries win below.
    ...hubs.map((h) => ({ path: `/${h.id}/`, lastmod: h.data.updated.toISOString().slice(0, 10), langs: hubLangs.get(h.id) ?? ['en'] })),
    ...GAMES.map((g) => ({ path: `/games/${g.slug}/`, lastmod: SITE.updated, langs: GAMES_LOCALIZED ? gameLanguages(g.slug) : ['en'] })),
    ...activities.map((a) => ({
      path: `/activity/${a.id}/`,
      lastmod: a.data.updated.toISOString().slice(0, 10),
      langs: cardLangs.get(a.id) ?? ['en'],
    })),
    ...PACKS.map((p) => ({ path: `/activity/packs/${p.id}/`, lastmod: SITE.updated, langs: ['en'] })),
    // A retired section has no page in any language (its addresses redirect).
    ...SECTIONS.filter((s) => !isRetiredSection(s)).map((s) => ({
      path: `/${s}/`,
      lastmod: SITE.updated,
      langs: EVERY,
    })),
    // Every live English guide (retired guides' files are removed; their addresses redirect).
    ...(await getCollection('guides')).map((entry) => ({
      path: `/${entry.id}/`,
      lastmod: entry.data.updated.toISOString().slice(0, 10),
      langs: guides.filter((x) => x.id === entry.id).map((x) => x.lang),
    })),
  ];
  // A held hub is noindex, so it must not be listed even though its page file is auto-listed above.
  const held = new Set(hubs.filter((h) => !h.data.indexable).map((h) => `/${h.id}/`));
  return [...new Map(entries.map((e) => [e.path, e])).values()]
    .filter((e) => !held.has(e.path))
    .sort((a, b) => a.path.localeCompare(b.path));
}
