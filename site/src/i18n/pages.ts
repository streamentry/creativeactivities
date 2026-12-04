import { SECTIONS } from '../content.config';
import { isRetiredSection } from '../lib/retired-guides';
import { GAMES } from '../data/games';
import { DEFAULT_LOCALE } from './locales';
import { allGuides } from './guides';
import { translatedCards, translatedHubs } from './activity-translations';
import { gameAvailable } from './games';
import { PUBLISHED } from './ui';

/** Slugs of the intent hubs. Their pages under src/pages/[lang]/ are built only in translated languages, so they are not "static" here. */
const HUB_SLUGS = new Set(Object.keys(import.meta.glob('../content/hubs/*.md')).map((file) => file.replace(/^.*\/(.+)\.md$/, '$1')));

/** Pages under src/pages/[lang]/ that are not dynamic (home, games index, app…) and exist in every language. */
export const LOCALIZED_STATIC = new Set(
  Object.keys(import.meta.glob('../pages/\\[lang\\]/**/*.astro'))
    .map((file) => file.replace(/^\.\.\/pages\/\[lang\]/, ''))
    .filter((file) => !file.includes('['))
    .map((file) => file.replace(/index\.astro$/, '').replace(/\.astro$/, '/'))
    .filter((path) => !HUB_SLUGS.has(path.replace(/^\/|\/$/g, ''))),
);

const cache = new Map<string, Set<string>>();

/** Every path (without prefix) that exists in `code`. */
export async function pathsIn(code: string): Promise<Set<string>> {
  const hit = cache.get(code);
  if (hit) return hit;
  const guides = await allGuides();
  const cards = await translatedCards();
  const hubs = await translatedHubs();
  const english = code === DEFAULT_LOCALE;
  const published = PUBLISHED.some((l) => l.code === code);
  const paths = new Set<string>(
    english || published
      ? [
          ...LOCALIZED_STATIC,
          ...GAMES.filter((g) => gameAvailable(g.slug, code)).map((g) => `/games/${g.slug}/`),
          ...SECTIONS.filter((s) => !isRetiredSection(s)).map((s) => `/${s}/`),
          ...guides.filter((g) => g.lang === code).map((g) => `/${g.id}/`),
          // Activity cards and hubs exist only in the languages that have a translation file for them.
          ...cards.filter((c) => c.lang === code).map((c) => `/activity/${c.id}/`),
          ...hubs.filter((h) => h.lang === code).map((h) => `/${h.id}/`),
        ]
      : [],
  );
  cache.set(code, paths);
  return paths;
}
