#!/usr/bin/env python3
"""Compares translated activity cards and hubs with their English source.

    python3 scripts/check-card-translation.py <code> [<card-slug> | <hub-id> ...]
    python3 scripts/check-card-translation.py <code> <card-slug | hub-id> --file <candidate.md>

Checks every `src/content/activity-cards-i18n/<code>/<slug>.md` and every
`src/content/hubs-i18n/<code>/<id>.md` (or only the named ones; an occasion
hub is `occasions/<slug>`) against `src/content/activity-cards/<slug>.md` and
`src/content/hubs/<id>.md`.

A translation file holds only words plus `translatedFrom`; every fact (type,
times, cost, settings, safety flags, supervision, links, review record) comes
from the English entry at build time. So the checker looks for the ways the
words can still change a safety fact. Errors: a key a translation may not have
(for example `safetyFlags` or `supervision`), a missing or wrong
`translatedFrom` (it must equal the English `updated`), a different number of
steps, short steps, materials, substitutions, safety lines, variations, images,
change notes, choosing points or FAQ entries, variation kinds that differ from
English in order, different heading levels or link targets in the body, a
number that is not in the English text, "patients" wording, and a card whose
English original is withdrawn or declined. Warnings: numbers that went missing,
exclamation marks, and long titles or descriptions.

A card or hub with no translation is not an error: it is simply not built in
that language (the English page is used and the language is not listed in its
hreflang). The script prints how many are untranslated. It runs without a site
build; `pnpm exec astro build` still validates the schema and the merge.
"""

from __future__ import annotations

import importlib.util
import re
import sys
from pathlib import Path

import yaml

SITE = Path(__file__).resolve().parent.parent
CONTENT = SITE / 'src/content'
CARDS_EN = CONTENT / 'activity-cards'
CARDS_TR = CONTENT / 'activity-cards-i18n'
HUBS_EN = CONTENT / 'hubs'
HUBS_TR = CONTENT / 'hubs-i18n'

# Shared helpers (frontmatter split with duplicate-key detection, digit-aware number comparison, display width).
_spec = importlib.util.spec_from_file_location('check_guide_translation', Path(__file__).with_name('check-guide-translation.py'))
guide = importlib.util.module_from_spec(_spec)
sys.modules['check_guide_translation'] = guide
_spec.loader.exec_module(guide)  # type: ignore[union-attr]

# Words that must not label people living with dementia ("patients"). Wider than the guide list because cards
# and hubs never speak about patients at all.
PATIENT_WORDS = {
    **guide.PATIENT_WORDS,
    'es': r'pacientes?\b',
    'pt': r'pacientes?\b',
    'pt-BR': r'pacientes?\b',
    'pt-PT': r'pacientes?\b',
    'fr': r'\bpatient(?:e|s|es)?\b',
    'de': r'Patient(?:en|in|innen)?\b',
    'it': r'\bpazient[ei]\b',
    'nl': r'pati[eë]nt(?:en)?\b',
    'pl': r'pacjent',
    'ru': r'пациент',
    'uk': r'пацієнт',
    'zh-Hant': r'患者|病人',
    'ja': r'患者',
    'ko': r'환자',
    'hi': r'मरीज',
    'id': r'\bpasien\b',
    'fil': r'\bpasyente\b',
    'en': r'\bpatients?\b',
}

CARD_KEYS = {
    'name', 'seoTitle', 'description', 'summary', 'enjoy', 'materials', 'substitutions', 'steps', 'plainSteps',
    'variations', 'safety', 'stopNote', 'images', 'changeNotes', 'translatedFrom',
}
HUB_KEYS = {'title', 'seoTitle', 'description', 'eyebrow', 'lede', 'choosing', 'faq', 'translatedFrom'}
CARD_REQUIRED = {'name', 'description', 'summary', 'materials', 'steps', 'variations', 'safety', 'stopNote', 'translatedFrom'}
HUB_REQUIRED = {'title', 'description', 'eyebrow', 'lede', 'choosing', 'faq', 'translatedFrom'}

HEADING = guide.HEADING
LINK = guide.LINK


def locale_codes() -> set[str]:
    return set(re.findall(r"code: '([^']+)'", (SITE / 'src/i18n/locales.ts').read_text(encoding='utf-8')))


def strings(value: object) -> list[str]:
    """Every string inside a frontmatter value, in order."""
    if isinstance(value, str):
        return [value]
    if isinstance(value, list):
        return [s for item in value for s in strings(item)]
    if isinstance(value, dict):
        return [s for item in value.values() for s in strings(item)]
    return []


def words(front: dict, keys: set[str]) -> str:
    return '\n'.join(s for key in sorted(keys) if key != 'translatedFrom' for s in strings(front.get(key)))


def english_words(front: dict, keys: set[str]) -> str:
    """The English text the translation answers: every translatable key, plus the image and change texts."""
    parts = [words(front, keys)]
    parts += [str(i.get(k, '')) for i in front.get('images', []) for k in ('alt', 'caption')]
    parts += [str(c.get('note', '')) for c in front.get('changes', [])]
    return '\n'.join(parts)


def count(errors: list[str], label: str, en: object, tr: object) -> None:
    a, b = len(en or []), len(tr or [])  # type: ignore[arg-type]
    if a != b:
        errors.append(f'`{label}`: English has {a}, the translation has {b}')


def common(code: str, rel: str, src_front: dict, src_body: str, front: dict, body: str, keys: set[str], required: set[str]) -> tuple[list[str], list[str]]:
    errors: list[str] = []
    warnings: list[str] = []
    for key in sorted(set(front) - keys):
        errors.append(f'`{key}` is not allowed in a translation (it comes from the English entry)')
    for key in sorted(required - set(front)):
        errors.append(f'`{key}` is missing')
    if str(front.get('translatedFrom')) != str(src_front.get('updated')):
        errors.append(f'`translatedFrom` ({front.get("translatedFrom")}) must equal the English `updated` ({src_front.get("updated")})')
    if HEADING.findall(src_body) != HEADING.findall(body):
        errors.append('heading levels in the body differ from English')
    if guide.links(src_body) != guide.links(body):
        errors.append('link targets in the body differ from English (same links, same order)')
    source_text = english_words(src_front, keys) + '\n' + src_body
    shown = words(front, keys) + '\n' + body
    if guide.numbers(source_text) != guide.numbers(shown):
        # A number the English text does not have is a changed fact (a time, a quantity, an age); a lost one is a warning.
        remaining = guide.numbers(source_text)
        added = []
        for number in guide.numbers(shown):
            if number in remaining:
                remaining.remove(number)
            else:
                added.append(number)
        if added:
            errors.append(f'numbers not in the English text: {" ".join(added)}')
        else:
            warnings.append(f'numbers missing from the translation: {" ".join(remaining)}')
    if '!' in shown or '！' in shown:
        warnings.append('exclamation mark')
    banned = PATIENT_WORDS.get(code)
    if banned and re.search(banned, shown, re.I):
        errors.append('uses "patients" wording for people living with dementia')
    title_key = 'name' if 'name' in keys else 'title'
    title = front.get('seoTitle') or front.get(title_key, '')
    if guide.width(str(title)) > 64:
        warnings.append(f'search title is long ({guide.width(str(title))})')
    width = guide.width(str(front.get('description', '')))
    if width < 50 or width > 360:
        errors.append(f'description is outside the site check limits ({width}, expected 50–360)')
    elif width < 70 or width > 170:
        warnings.append(f'description is outside the preferred range ({width}, preferred 70–170)')
    return errors, warnings


# Limits of cardTranslationSchema / hubTranslationSchema (src/lib/activity-translation.ts), in UTF-16 units.
CARD_LIMITS = {'name': (1, 120), 'seoTitle': (0, 100), 'description': (30, 360), 'summary': (10, 400), 'enjoy': (10, 500),
               'steps': (1, 500), 'plainSteps': (1, 260), 'safety': (1, 500), 'stopNote': (1, 600), 'variations': (1, 600)}
HUB_LIMITS = {'title': (1, 160), 'seoTitle': (0, 100), 'description': (30, 360), 'eyebrow': (1, 80), 'lede': (30, 900)}


def shape(front: dict, limits: dict[str, tuple[int, int]], hub: bool) -> list[str]:
    """The types, nested keys and lengths the strict schema accepts, so a file that would break the build fails here."""
    errors: list[str] = []
    u16 = lambda t: len(str(t).encode('utf-16-le')) // 2  # noqa: E731
    lists = ('choosing', 'faq') if hub else ('materials', 'substitutions', 'steps', 'plainSteps', 'variations', 'safety', 'images', 'changeNotes')
    for key, value in front.items():
        if key == 'translatedFrom':
            continue
        if key in lists:
            if not isinstance(value, list):
                errors.append(f'`{key}` must be a list')
                continue
            for item in value:
                if key == 'faq':
                    ok = isinstance(item, dict) and set(item) == {'q', 'a'} and all(isinstance(v, str) and v.strip() for v in item.values())
                elif key == 'variations':
                    ok = isinstance(item, dict) and set(item) == {'kind', 'text'} and isinstance(item['text'], str) and item['text'].strip()
                elif key == 'images':
                    ok = isinstance(item, dict) and set(item) == {'alt', 'caption'} and all(isinstance(v, str) and v.strip() for v in item.values())
                else:
                    ok = isinstance(item, str) and item.strip()
                if not ok:
                    errors.append(f'`{key}` has an item of the wrong shape (expected {"{q, a}" if key == "faq" else "{kind, text}" if key == "variations" else "{alt, caption}" if key == "images" else "a non-empty string"})')
                    break
                if key in limits:
                    text = item['text'] if key == 'variations' else item
                    if u16(text) > limits[key][1]:
                        errors.append(f'an item of `{key}` is {u16(text)} characters; the site allows at most {limits[key][1]}')
                if key == 'images' and (u16(item['alt']) > 500 or u16(item['caption']) > 400):
                    errors.append('an image alt (max 500) or caption (max 400) is too long')
                if key == 'changeNotes' and u16(item) > 400:
                    errors.append('a change note is longer than 400 characters')
        elif key in limits:
            if not isinstance(value, str):
                errors.append(f'`{key}` must be a string')
            elif not limits[key][0] <= u16(value) <= limits[key][1]:
                errors.append(f'`{key}` is {u16(value)} characters; the site allows {limits[key][0]}-{limits[key][1]}')
    return errors


def check_card(code: str, slug: str, path: Path | None = None) -> tuple[list[str], list[str]]:
    path = path or CARDS_TR / code / f'{slug}.md'
    english = CARDS_EN / f'{slug}.md'
    if not english.exists():
        return [f'no English card activity-cards/{slug}.md'], []
    try:
        front, body = guide.split(path)
        src_front, src_body = guide.split(english)
    except (ValueError, yaml.YAMLError) as error:
        return [f'unreadable frontmatter: {error}'], []
    errors, warnings = common(code, slug, src_front, src_body, front, body, CARD_KEYS, CARD_REQUIRED)
    errors += shape(front, CARD_LIMITS, False)
    if src_front.get('withdrawn') or src_front.get('reviewDeclined'):
        errors.append('the English card is withdrawn or declined; no translated page is built for it')
    for key in ('steps', 'plainSteps', 'materials', 'substitutions', 'safety', 'variations'):
        if key in ('plainSteps',) and not src_front.get(key) and not front.get(key):
            continue
        count(errors, key, src_front.get(key), front.get(key))
    kinds = lambda f: [v.get('kind') for v in f.get('variations') or []]  # noqa: E731
    if kinds(src_front) != kinds(front):
        errors.append(f'variation kinds must match English in order: {kinds(src_front)} vs {kinds(front)}')
    if bool(src_front.get('plainSteps')) != bool(front.get('plainSteps')):
        errors.append('`plainSteps` must be present exactly when English has it')
    if bool(src_front.get('enjoy')) != bool(front.get('enjoy')):
        errors.append('`enjoy` must be present exactly when English has it')
    if 'images' in front:
        count(errors, 'images', src_front.get('images'), front.get('images'))
    if 'changeNotes' in front:
        count(errors, 'changeNotes', src_front.get('changes'), front.get('changeNotes'))
    return errors, warnings


def check_hub(code: str, hub_id: str, path: Path | None = None) -> tuple[list[str], list[str]]:
    path = path or HUBS_TR / code / f'{hub_id}.md'
    english = HUBS_EN / f'{hub_id}.md'
    if not english.exists():
        return [f'no English hub hubs/{hub_id}.md'], []
    try:
        front, body = guide.split(path)
        src_front, src_body = guide.split(english)
    except (ValueError, yaml.YAMLError) as error:
        return [f'unreadable frontmatter: {error}'], []
    errors, warnings = common(code, hub_id, src_front, src_body, front, body, HUB_KEYS, HUB_REQUIRED)
    errors += shape(front, HUB_LIMITS, True)
    count(errors, 'choosing', src_front.get('choosing'), front.get('choosing'))
    count(errors, 'faq', src_front.get('faq'), front.get('faq'))
    return errors, warnings


def ids(base: Path) -> list[str]:
    return sorted(str(p.relative_to(base).with_suffix('')) for p in base.rglob('*.md')) if base.is_dir() else []


def main(argv: list[str]) -> int:
    if not argv:
        print(__doc__)
        return 2
    code, wanted = argv[0], argv[1:]
    if code not in locale_codes():
        print(f'unknown language code `{code}` (see src/i18n/locales.ts)')
        return 2
    if '--file' in wanted:  # check one candidate file before it is put in place: <code> <card-slug | hub/<id>> --file <path>
        i = wanted.index('--file')
        if len(wanted) != i + 2 or i != 1:
            print('usage: check-card-translation.py <code> <card-slug|hub-id> --file <path>')
            return 2
        name, tmp = wanted[0], Path(wanted[i + 1])
        is_card = (CARDS_EN / f'{name}.md').exists()
        errors, warnings = (check_card if is_card else check_hub)(code, name, tmp)
        for message in errors:
            print(f'ERROR {code}/{name}: {message}')
        for message in warnings:
            print(f'warn  {code}/{name}: {message}')
        return 1 if errors else 0
    cards = [w for w in wanted if (CARDS_TR / code / f'{w}.md').exists() or (CARDS_EN / f'{w}.md').exists()] if wanted else ids(CARDS_TR / code)
    hubs = [w for w in wanted if w not in cards] if wanted else ids(HUBS_TR / code)
    failed = 0
    jobs = [(f'card {c}', check_card(code, c) if (CARDS_TR / code / f'{c}.md').exists() else ([f'missing {CARDS_TR / code / (c + ".md")}'], [])) for c in cards]
    jobs += [(f'hub {h}', check_hub(code, h) if (HUBS_TR / code / f'{h}.md').exists() else ([f'missing {HUBS_TR / code / (h + ".md")}'], [])) for h in hubs]
    for label, (errors, warnings) in jobs:
        for message in errors:
            print(f'ERROR {code}/{label}: {message}')
        for message in warnings:
            print(f'warn  {code}/{label}: {message}')
        failed += bool(errors)
    untranslated_cards = len(ids(CARDS_EN)) - len(ids(CARDS_TR / code))
    untranslated_hubs = len(ids(HUBS_EN)) - len(ids(HUBS_TR / code))
    print(f'{code}: {len(cards)} cards, {len(hubs)} hubs checked, {failed} with errors; '
          f'not translated (English page used, not built in {code}): {untranslated_cards} cards, {untranslated_hubs} hubs')
    return 1 if failed else 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
