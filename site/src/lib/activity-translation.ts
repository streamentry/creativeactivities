import { z } from 'astro/zod';
import { VARIATION_KINDS } from './activity-schema';

/**
 * Translated activity cards and hubs (L10N). A translation file holds ONLY the words a reader sees plus
 * `translatedFrom`; everything else (ids, type, times, cost, settings, safety flags, supervision, links,
 * dates, review and withdrawal records, reviewer text) is read from the English entry when the page is built.
 * Both schemas are strict, so a translator who adds `safetyFlags`, `supervision` or any other fact gets a
 * build error instead of a quietly different card. `mergeCard` and `mergeHub` also refuse a translation whose
 * lists do not line up with English, because a card with a lost step or safety line is not the same card.
 *
 * File format: src/content/activity-cards-i18n/<code>/<slug>.md and src/content/hubs-i18n/<code>/<id>.md
 * (a hub id is `<slug>` or `occasions/<slug>`). The Markdown body is the translated body; its links stay
 * English paths, and the middleware (src/middleware.ts) points them at the reader's language when that page exists.
 */

/** Limits are looser than English: many languages run longer, and some (Chinese, Japanese) far shorter. */
export const cardTranslationSchema = z
  .object({
    name: z.string().min(1).max(120),
    seoTitle: z.string().max(100).optional(),
    description: z.string().min(30).max(360),
    summary: z.string().min(10).max(400),
    enjoy: z.string().min(10).max(500).optional(),
    materials: z.array(z.string().min(1)).min(1).max(10),
    substitutions: z.array(z.string().min(1)).default([]),
    steps: z.array(z.string().min(1).max(500)).min(3).max(9),
    plainSteps: z.array(z.string().min(1).max(260)).min(3).max(16).optional(),
    /** `kind` stays as in English and in the same order; only `text` is translated. */
    variations: z.array(z.object({ kind: z.enum(VARIATION_KINDS), text: z.string().min(1).max(600) }).strict()).min(2).max(6),
    safety: z.array(z.string().min(1).max(500)).min(1).max(6),
    stopNote: z.string().min(1).max(600),
    /** Alt text and caption of each picture, in the English order. Omit to keep the English words. */
    images: z.array(z.object({ alt: z.string().min(1).max(500), caption: z.string().min(1).max(400) }).strict()).optional(),
    /** The note of each "What changed" entry, in the English order. Omit to keep the English words. */
    changeNotes: z.array(z.string().min(1).max(400)).optional(),
    /** The `updated` date of the English card this was translated from. */
    translatedFrom: z.coerce.date(),
  })
  .strict();

export const hubTranslationSchema = z
  .object({
    title: z.string().min(1).max(160),
    seoTitle: z.string().max(100).optional(),
    description: z.string().min(30).max(360),
    eyebrow: z.string().min(1).max(80),
    lede: z.string().min(30).max(900),
    choosing: z.array(z.string().min(1)).min(3).max(6),
    faq: z.array(z.object({ q: z.string().min(1), a: z.string().min(1) }).strict()).min(2).max(6),
    translatedFrom: z.coerce.date(),
  })
  .strict();

export type CardTranslation = z.infer<typeof cardTranslationSchema>;
export type HubTranslation = z.infer<typeof hubTranslationSchema>;

/** The English fields a card translation replaces, and the ones it must line up with. */
export interface CardText {
  name: string;
  seoTitle?: string | undefined;
  description: string;
  summary: string;
  enjoy?: string | undefined;
  materials: string[];
  substitutions: string[];
  steps: string[];
  plainSteps?: string[] | undefined;
  variations: { kind: string; text: string }[];
  safety: string[];
  stopNote: string;
  images: { alt: string; caption: string }[];
  changes: { note: string }[];
}

export interface HubText {
  title: string;
  seoTitle?: string | undefined;
  description: string;
  eyebrow: string;
  lede: string;
  choosing: string[];
  faq: { q: string; a: string }[];
}

const count = (label: string, en: number, tr: number): string[] =>
  en === tr ? [] : [`${label}: English has ${en}, the translation has ${tr}`];

/** Everything wrong with how a card translation lines up with its English card. Empty means it fits. */
export function cardTranslationProblems(english: CardText, tr: CardTranslation): string[] {
  const problems = [
    ...count('steps', english.steps.length, tr.steps.length),
    ...count('materials', english.materials.length, tr.materials.length),
    ...count('substitutions', english.substitutions.length, tr.substitutions.length),
    ...count('safety lines', english.safety.length, tr.safety.length),
    ...count('variations', english.variations.length, tr.variations.length),
  ];
  const kinds = (list: { kind: string }[]) => list.map((v) => v.kind).join(', ');
  if (kinds(english.variations) !== kinds(tr.variations)) {
    problems.push(`variation kinds must match English in order (${kinds(english.variations)}), not ${kinds(tr.variations)}`);
  }
  if (english.plainSteps && !tr.plainSteps) problems.push('English has short steps (plainSteps); the translation must have them too');
  if (english.plainSteps && tr.plainSteps) problems.push(...count('short steps (plainSteps)', english.plainSteps.length, tr.plainSteps.length));
  if (!english.plainSteps && tr.plainSteps) problems.push('English has no short steps (plainSteps); the translation must not add them');
  if (tr.images) problems.push(...count('images', english.images.length, tr.images.length));
  if (tr.changeNotes) problems.push(...count('changeNotes', english.changes.length, tr.changeNotes.length));
  if (!english.enjoy && tr.enjoy) problems.push('English has no `enjoy` line; the translation must not add one');
  if (english.enjoy && !tr.enjoy) problems.push('English has an `enjoy` line; the translation must have one');
  return problems;
}

export function hubTranslationProblems(english: HubText, tr: HubTranslation): string[] {
  return [...count('choosing', english.choosing.length, tr.choosing.length), ...count('faq', english.faq.length, tr.faq.length)];
}

/**
 * The card as shown in the translation's language: the English card with its words replaced. Returns a new
 * object. Throws when the translation does not line up (see `cardTranslationProblems`).
 */
export function mergeCard<T extends CardText>(english: T, tr: CardTranslation, label = english.name): T {
  const problems = cardTranslationProblems(english, tr);
  if (problems.length) throw new Error(`Translation of ${label} does not match the English card: ${problems.join('; ')}`);
  return {
    ...english,
    name: tr.name,
    seoTitle: tr.seoTitle,
    description: tr.description,
    summary: tr.summary,
    enjoy: tr.enjoy,
    materials: [...tr.materials],
    substitutions: [...tr.substitutions],
    steps: [...tr.steps],
    plainSteps: tr.plainSteps ? [...tr.plainSteps] : undefined,
    variations: english.variations.map((v, i) => ({ ...v, text: (tr.variations[i] as { text: string }).text })),
    safety: [...tr.safety],
    stopNote: tr.stopNote,
    images: english.images.map((image, i) => ({ ...image, ...(tr.images ? tr.images[i] : {}) })),
    changes: english.changes.map((change, i) => ({ ...change, ...(tr.changeNotes ? { note: tr.changeNotes[i] as string } : {}) })),
  } as T;
}

/** The hub as shown in the translation's language. Throws when the lists do not line up. */
export function mergeHub<T extends HubText>(english: T, tr: HubTranslation, label = english.title): T {
  const problems = hubTranslationProblems(english, tr);
  if (problems.length) throw new Error(`Translation of hub ${label} does not match the English hub: ${problems.join('; ')}`);
  return {
    ...english,
    title: tr.title,
    seoTitle: tr.seoTitle,
    description: tr.description,
    eyebrow: tr.eyebrow,
    lede: tr.lede,
    choosing: [...tr.choosing],
    faq: tr.faq.map((item) => ({ ...item })),
  } as T;
}
