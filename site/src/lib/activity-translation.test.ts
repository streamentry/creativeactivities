import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  cardTranslationProblems,
  cardTranslationSchema,
  hubTranslationSchema,
  mergeCard,
  mergeHub,
  type CardText,
  type HubText,
} from './activity-translation';
import { fill, templateParts } from '../i18n/fill';
import { splitFrontmatter } from './yaml-subset';

const HERE = dirname(fileURLToPath(import.meta.url));
const CONTENT = resolve(HERE, '..', 'content');
const UI = resolve(HERE, '..', 'i18n', 'ui');

const ENGLISH_CARD = {
  id: 'ca-0001',
  type: 'nature',
  prepMinutes: 5,
  supervision: 'nearby',
  safetyFlags: ['sharp-tool', 'water'],
  name: 'Arrange flowers together',
  seoTitle: 'Arrange flowers',
  description: 'Arrange a jar of flowers together.',
  summary: 'Choose, trim and place flowers in a jar together.',
  enjoy: 'Anyone who likes flowers.',
  materials: ['Flowers', 'A jar'],
  substitutions: ['No jar? Use a mug.'],
  steps: ['Lay out the stems.', 'Fill the jar.', 'Place the stems.'],
  plainSteps: ['Lay out.', 'Fill.', 'Place.'],
  variations: [
    { kind: 'easier', text: 'Trim first.' },
    { kind: 'bedside', text: 'Use a mug.' },
  ],
  safety: ['Check every plant.'],
  stopNote: 'It is fine to stop.',
  images: [{ src: '/pictures/a.svg', alt: 'A jar of flowers', caption: 'The finished jar' }],
  changes: [{ date: '2026-11-15', safety: true, note: 'Added flags.' }],
};

const TRANSLATION = {
  name: 'Arreglar flores juntos',
  description: 'Arreglen juntos un frasco con flores del jardín o de la tienda, sentados a una mesa.',
  summary: 'Elijan, recorten y coloquen flores en un frasco.',
  enjoy: 'Quien disfruta de las flores.',
  materials: ['Flores', 'Un frasco'],
  substitutions: ['¿Sin frasco? Use una taza.'],
  steps: ['Extiendan los tallos.', 'Llenen el frasco.', 'Coloquen los tallos.'],
  plainSteps: ['Extienda.', 'Llene.', 'Coloque.'],
  variations: [
    { kind: 'easier', text: 'Recorte antes.' },
    { kind: 'bedside', text: 'Use una taza.' },
  ],
  safety: ['Compruebe cada planta.'],
  stopNote: 'Está bien parar.',
  images: [{ alt: 'Un frasco de flores', caption: 'El frasco terminado' }],
  changeNotes: ['Se añadieron indicaciones.'],
  translatedFrom: '2026-11-15',
};

const parse = (t: unknown = TRANSLATION) => cardTranslationSchema.parse(t);

describe('card translation schema', () => {
  it('accepts a translation made of words and translatedFrom', () => {
    expect(parse().translatedFrom).toBeInstanceOf(Date);
  });

  it.each(['safetyFlags', 'supervision', 'prepMinutes', 'type', 'cost', 'settings', 'review', 'withdrawn', 'guides', 'related'])(
    'refuses a translated `%s`, because that is a fact from the English card',
    (key) => {
      expect(cardTranslationSchema.safeParse({ ...TRANSLATION, [key]: key === 'safetyFlags' ? ['none'] : 'x' }).success).toBe(false);
    },
  );

  it('refuses a variation that tries to change anything but its kind and text', () => {
    const bad = { ...TRANSLATION, variations: [{ kind: 'easier', text: 'x', extra: 1 }, TRANSLATION.variations[1]] };
    expect(cardTranslationSchema.safeParse(bad).success).toBe(false);
  });

  it('needs translatedFrom', () => {
    const { translatedFrom: _drop, ...rest } = TRANSLATION;
    expect(cardTranslationSchema.safeParse(rest).success).toBe(false);
  });
});

describe('mergeCard', () => {
  it('takes the words from the translation and every fact from English', () => {
    const merged = mergeCard(ENGLISH_CARD as unknown as CardText & typeof ENGLISH_CARD, parse());
    expect(merged.name).toBe('Arreglar flores juntos');
    expect(merged.steps).toEqual(TRANSLATION.steps);
    expect(merged.variations).toEqual([
      { kind: 'easier', text: 'Recorte antes.' },
      { kind: 'bedside', text: 'Use una taza.' },
    ]);
    expect(merged.safetyFlags).toEqual(['sharp-tool', 'water']);
    expect(merged.supervision).toBe('nearby');
    expect(merged.type).toBe('nature');
    expect(merged.id).toBe('ca-0001');
    expect(merged.images[0]).toEqual({ src: '/pictures/a.svg', alt: 'Un frasco de flores', caption: 'El frasco terminado' });
    expect(merged.changes[0]).toEqual({ date: '2026-11-15', safety: true, note: 'Se añadieron indicaciones.' });
  });

  it('does not change the English card', () => {
    const before = JSON.stringify(ENGLISH_CARD);
    mergeCard(ENGLISH_CARD as unknown as CardText, parse());
    expect(JSON.stringify(ENGLISH_CARD)).toBe(before);
  });

  it('keeps the English picture and change text when the translation gives none', () => {
    const { images: _i, changeNotes: _c, ...words } = TRANSLATION;
    const merged = mergeCard(ENGLISH_CARD as unknown as CardText & typeof ENGLISH_CARD, parse(words));
    expect(merged.images[0]?.alt).toBe('A jar of flowers');
    expect(merged.changes[0]?.note).toBe('Added flags.');
  });

  it('takes the seoTitle only from the translation, never from English', () => {
    expect(mergeCard(ENGLISH_CARD as unknown as CardText, parse()).seoTitle).toBeUndefined();
    expect(mergeCard(ENGLISH_CARD as unknown as CardText, parse({ ...TRANSLATION, seoTitle: 'Arreglar flores' })).seoTitle).toBe('Arreglar flores');
  });

  const problems = (patch: Record<string, unknown>) => cardTranslationProblems(ENGLISH_CARD as unknown as CardText, parse({ ...TRANSLATION, ...patch }));

  it('refuses a lost step, safety line, material or substitution', () => {
    expect(problems({ steps: ['a', 'b', 'c', 'd'] })).toEqual(['steps: English has 3, the translation has 4']);
    expect(problems({ safety: ['a', 'b'] })[0]).toContain('safety lines');
    expect(problems({ materials: ['a'] })[0]).toContain('materials');
    expect(problems({ substitutions: [] })[0]).toContain('substitutions');
  });

  it('refuses variations that drop, add or reorder a kind', () => {
    expect(problems({ variations: [TRANSLATION.variations[1], TRANSLATION.variations[0]] })[0]).toContain('variation kinds');
    expect(problems({ variations: [{ kind: 'easier', text: 'x' }, { kind: 'seated', text: 'y' }] })[0]).toContain('variation kinds');
    expect(cardTranslationSchema.safeParse({ ...TRANSLATION, variations: [TRANSLATION.variations[0]] }).success).toBe(false);
  });

  it('needs short steps exactly when English has them, in the same number', () => {
    const { plainSteps: _p, ...without } = TRANSLATION;
    expect(cardTranslationProblems(ENGLISH_CARD as unknown as CardText, parse(without))[0]).toContain('plainSteps');
    expect(problems({ plainSteps: ['a', 'b', 'c', 'd'] })[0]).toContain('short steps');
    expect(cardTranslationProblems({ ...(ENGLISH_CARD as unknown as CardText), plainSteps: undefined }, parse())[0]).toContain('must not add');
  });

  it('refuses picture and change-note lists that do not line up', () => {
    expect(problems({ images: [] })[0]).toContain('images');
    expect(problems({ changeNotes: ['a', 'b'] })[0]).toContain('changeNotes');
  });

  it('throws from mergeCard with the card named, so a bad file fails the build', () => {
    expect(() => mergeCard(ENGLISH_CARD as unknown as CardText, parse({ ...TRANSLATION, steps: ['a', 'b', 'c', 'd'] }), 'es/arrange')).toThrow(/es\/arrange.*steps/);
  });
});

const ENGLISH_HUB: HubText & { activities: string[]; indexable: boolean } = {
  title: 'Music activities',
  description: 'Music that goes beyond listening.',
  eyebrow: 'Music',
  lede: 'Music is easy to start.',
  choosing: ['a', 'b', 'c'],
  faq: [
    { q: 'q1', a: 'a1' },
    { q: 'q2', a: 'a2' },
  ],
  activities: ['x', 'y'],
  indexable: false,
};
const HUB_TRANSLATION = {
  title: 'Actividades musicales',
  description: 'Música que va más allá de escuchar, para compartir en casa.',
  eyebrow: 'Música',
  lede: 'La música es fácil de empezar y de parar.',
  choosing: ['a', 'b', 'c'],
  faq: [
    { q: 'p1', a: 'r1' },
    { q: 'p2', a: 'r2' },
  ],
  translatedFrom: '2026-11-15',
};

describe('hub translation', () => {
  it('merges words over the English hub and keeps its activities and index flag', () => {
    const merged = mergeHub(ENGLISH_HUB, hubTranslationSchema.parse(HUB_TRANSLATION));
    expect(merged.title).toBe('Actividades musicales');
    expect(merged.faq[0]).toEqual({ q: 'p1', a: 'r1' });
    expect(merged.activities).toEqual(['x', 'y']);
    expect(merged.indexable).toBe(false);
  });

  it('refuses lists of a different length and any fact key', () => {
    expect(() => mergeHub(ENGLISH_HUB, hubTranslationSchema.parse({ ...HUB_TRANSLATION, choosing: ['a', 'b', 'c', 'd'] }))).toThrow(/choosing/);
    expect(() => mergeHub(ENGLISH_HUB, hubTranslationSchema.parse({ ...HUB_TRANSLATION, faq: HUB_TRANSLATION.faq.slice(0, 2).concat(HUB_TRANSLATION.faq) }))).toThrow(/faq/);
    expect(hubTranslationSchema.safeParse({ ...HUB_TRANSLATION, activities: ['z'] }).success).toBe(false);
    expect(hubTranslationSchema.safeParse({ ...HUB_TRANSLATION, indexable: true }).success).toBe(false);
  });
});

describe('fill and templateParts', () => {
  it('fill replaces known placeholders only', () => {
    expect(fill('{n} min {x}', { n: 5 })).toBe('5 min {x}');
  });
  it('templateParts splits a sentence around its slots', () => {
    expect(templateParts('Published {published}, updated {updated}.')).toEqual([
      { text: 'Published ' },
      { slot: 'published' },
      { text: ', updated ' },
      { slot: 'updated' },
      { text: '.' },
    ]);
    expect(templateParts('{a}')).toEqual([{ slot: 'a' }]);
    expect(templateParts('plain')).toEqual([{ text: 'plain' }]);
  });
});

function markdownFiles(dir: string, out: string[] = []): string[] {
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) markdownFiles(path, out);
    else if (name.endsWith('.md')) out.push(path);
  }
  return out;
}

describe('the translations in src/content', () => {
  const cardFiles = markdownFiles(join(CONTENT, 'activity-cards-i18n'));
  const hubFiles = markdownFiles(join(CONTENT, 'hubs-i18n'));

  it.each(cardFiles.map((f) => [relative(CONTENT, f), f]))('%s fits its English card', (_name, file) => {
    const slug = relative(join(CONTENT, 'activity-cards-i18n'), file as string).split('/').slice(1).join('/');
    const english = join(CONTENT, 'activity-cards', slug);
    expect(existsSync(english), `no English card ${slug}`).toBe(true);
    const en = splitFrontmatter(readFileSync(english, 'utf8')).frontmatter;
    const tr = cardTranslationSchema.parse(splitFrontmatter(readFileSync(file as string, 'utf8')).frontmatter);
    expect(cardTranslationProblems(en as unknown as CardText, tr)).toEqual([]);
    expect(String(en.updated).slice(0, 10), 'translatedFrom must equal the English updated date').toBe(tr.translatedFrom.toISOString().slice(0, 10));
  });

  it.each(hubFiles.map((f) => [relative(CONTENT, f), f]))('%s fits its English hub', (_name, file) => {
    const id = relative(join(CONTENT, 'hubs-i18n'), file as string).split('/').slice(1).join('/');
    const english = join(CONTENT, 'hubs', id);
    expect(existsSync(english), `no English hub ${id}`).toBe(true);
    const en = splitFrontmatter(readFileSync(english, 'utf8')).frontmatter as unknown as HubText & { updated: Date };
    const tr = hubTranslationSchema.parse(splitFrontmatter(readFileSync(file as string, 'utf8')).frontmatter);
    expect(() => mergeHub(en, tr)).not.toThrow();
    expect(String(en.updated).slice(0, 10)).toBe(tr.translatedFrom.toISOString().slice(0, 10));
  });
});

describe('the activity section of the UI dictionaries', () => {
  const read = (code: string) => JSON.parse(readFileSync(join(UI, `${code}.json`), 'utf8')) as { activity?: Record<string, unknown> };
  const en = read('en').activity as Record<string, unknown>;
  const placeholders = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort().join(' ');
  const flat = (value: unknown, path = ''): [string, string][] =>
    typeof value === 'string'
      ? [[path, value]]
      : Object.entries(value as Record<string, unknown>).flatMap(([k, v]) => flat(v, path ? `${path}.${k}` : k));

  it('has one entry for every card type, setting, group, variation kind and safety flag in English', () => {
    expect(Object.keys((en.types as object))).toHaveLength(6);
    expect(Object.keys((en.variations as object))).toHaveLength(10);
    expect(Object.keys((en.safetyFlags as object))).toHaveLength(10);
  });

  it.each(readdirSync(UI).filter((f) => f.endsWith('.json') && f !== 'en.json').map((f) => f.replace('.json', '')))(
    '%s, when it has an activity section, has the English keys and placeholders (otherwise English fills in)',
    (code) => {
      const section = read(code).activity;
      if (!section) return;
      const english = new Map(flat(en));
      const translated = new Map(flat(section));
      expect([...translated.keys()].sort()).toEqual([...english.keys()].sort());
      for (const [key, text] of translated) expect(placeholders(text), `${code} ${key}`).toBe(placeholders(english.get(key) as string));
    },
  );
});
