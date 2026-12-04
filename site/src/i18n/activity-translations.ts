import { getCollection, type CollectionEntry } from 'astro:content';
import { DEFAULT_LOCALE, LOCALES, localeInfo, localeOfContentDir } from './locales';
import { PUBLISHED } from './ui';
import { listedActivities } from '../lib/activities';
import { mergeCard, mergeHub } from '../lib/activity-translation';

export type CardEntry = CollectionEntry<'activityCards'>;
export type HubEntry = CollectionEntry<'hubs'>;

/** An activity card in one language: the English data with a translation's words laid over it. */
export interface LocalCard {
  id: string;
  lang: string;
  /** The English entry: the source of every fact, and the page it translates. */
  english: CardEntry;
  /** The translation file (words and body); absent for English. */
  translation?: CollectionEntry<'activityCardsI18n'>;
  /** The card data to show: for a translation, the English facts with translated words. */
  data: CardEntry['data'];
}

export interface LocalHub {
  id: string;
  lang: string;
  english: HubEntry;
  translation?: CollectionEntry<'hubsI18n'>;
  data: HubEntry['data'];
}

const CODES = new Set(LOCALES.map((l) => l.code));
const PUBLISHED_CODES = new Set(PUBLISHED.map((l) => l.code));

/** `es/occasions/rainy-day` becomes the language of the folder and the id inside it. */
function splitId(entryId: string): { lang: string; id: string } {
  const [dir, ...rest] = entryId.split('/');
  return { lang: localeOfContentDir(dir as string) ?? '', id: rest.join('/') };
}

let cardCache: LocalCard[] | undefined;
let hubCache: LocalHub[] | undefined;

/**
 * Every translated card for a published language. A card with no translation is not here, so no page is
 * built for it in that language. A withdrawn or declined English card has no translated page either (TSA-045,
 * CNT-1004): the withdrawal notice exists only on the English page.
 */
export async function translatedCards(): Promise<LocalCard[]> {
  if (cardCache) return cardCache;
  const english = new Map(listedActivities(await getCollection('activityCards')).map((c) => [c.id, c]));
  cardCache = (await getCollection('activityCardsI18n'))
    .map((translation) => ({ ...splitId(translation.id), translation }))
    .filter((t) => CODES.has(t.lang) && PUBLISHED_CODES.has(t.lang) && english.has(t.id))
    .map((t) => {
      const source = english.get(t.id) as CardEntry;
      return { id: t.id, lang: t.lang, english: source, translation: t.translation, data: mergeCard(source.data, t.translation.data, `${t.lang}/${t.id}`) };
    });
  return cardCache;
}

export async function translatedHubs(): Promise<LocalHub[]> {
  if (hubCache) return hubCache;
  const english = new Map((await getCollection('hubs')).map((h) => [h.id, h]));
  hubCache = (await getCollection('hubsI18n'))
    .map((translation) => ({ ...splitId(translation.id), translation }))
    .filter((t) => CODES.has(t.lang) && PUBLISHED_CODES.has(t.lang) && english.has(t.id))
    .map((t) => {
      const source = english.get(t.id) as HubEntry;
      return { id: t.id, lang: t.lang, english: source, translation: t.translation, data: mergeHub(source.data, t.translation.data, `${t.lang}/${t.id}`) };
    });
  return hubCache;
}

export async function findTranslatedCard(lang: string, id: string): Promise<LocalCard | undefined> {
  return (await translatedCards()).find((c) => c.lang === lang && c.id === id);
}

export async function findTranslatedHub(lang: string, id: string): Promise<LocalHub | undefined> {
  return (await translatedHubs()).find((h) => h.lang === lang && h.id === id);
}

/** Languages a card page exists in, English first: what the page lists as `available` for hreflang and the menu. */
export async function cardLanguages(id: string): Promise<string[]> {
  return [DEFAULT_LOCALE, ...(await translatedCards()).filter((c) => c.id === id).map((c) => c.lang)];
}

export async function hubLanguages(id: string): Promise<string[]> {
  return [DEFAULT_LOCALE, ...(await translatedHubs()).filter((h) => h.id === id).map((h) => h.lang)];
}

/** getStaticPaths entries for one hub in every language it is translated into. */
export async function hubStaticPaths(id: string): Promise<{ params: { lang: string }; props: { lang: string } }[]> {
  return (await translatedHubs())
    .filter((h) => h.id === id)
    .map((h) => ({ params: { lang: localeInfo(h.lang).prefix }, props: { lang: h.lang } }));
}
