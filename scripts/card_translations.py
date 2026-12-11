#!/usr/bin/env python3
"""Checks the translated activity guides in `assets/cards/i18n/<locale>.json`.

    python3 scripts/card_translations.py --check     # validate every file
    python3 scripts/card_translations.py --source    # print the English text to translate

Each file overlays the English text of `assets/cards/cards.v1.json` for one app
locale (the ARB code, for example `de`, `pt_BR`, `zh_Hans`). Only words change:
every card keeps its id, and its materials, steps and safety lists keep the same
number of entries in the same order, so a translated step never moves or drops
a safety note. The app falls back to English for any card that fails these
rules (lib/features/activity_cards/data/card_translations.dart). Machine
translations stay `"review": "unreviewed"` until a native speaker checks them.
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ENGLISH = ROOT / 'assets/cards/cards.v1.json'
FOLDER = ROOT / 'assets/cards/i18n'
ARB = ROOT / 'lib/l10n/arb'

LISTS = ('materials', 'steps', 'safety')
TEXTS = ('name', 'summary', 'stopNote')
LIMITS = {'name': 60, 'summary': 200}
FORBIDDEN_MARKS = ('!', '！', '¡')

# The 34 locales the guides are translated into (2026-12-11): the largest app
# markets plus every App Store language the app already offers.
LOCALES = (
    'ar', 'bn', 'cs', 'da', 'de', 'el', 'es', 'fa', 'fi', 'fil', 'fr', 'he',
    'hi', 'hu', 'id', 'it', 'ja', 'ko', 'ms', 'nb', 'nl', 'pl', 'pt_BR',
    'pt_PT', 'ro', 'ru', 'sv', 'th', 'tr', 'uk', 'ur', 'vi', 'zh_Hans',
    'zh_Hant',
)


DART = ROOT / 'lib/features/activity_cards/data/card_translations.dart'


def dart_locales() -> set[str]:
    """The locales the app looks for, read from `cardTranslationLocales`."""
    import re
    text = DART.read_text(encoding='utf-8')
    block = text.split('const cardTranslationLocales = {', 1)[1].split('};', 1)[0]
    return set(re.findall(r"'([A-Za-z_]+)'", block))


def english_cards() -> dict[str, dict]:
    data = json.loads(ENGLISH.read_text(encoding='utf-8'))
    return {card['id']: card for card in data['cards']}


def source() -> dict[str, dict]:
    """The English text a translator needs, keyed by card id."""
    return {cid: {key: card[key] for key in TEXTS[:2] + LISTS + TEXTS[2:]}
            for cid, card in english_cards().items()}


def _text_problem(value) -> str | None:
    if not isinstance(value, str) or not value.strip():
        return 'empty text'
    if any(mark in value for mark in FORBIDDEN_MARKS):
        return 'exclamation mark'
    return None


def validate(locale: str, data: dict, english: dict[str, dict]) -> list[str]:
    errors = []
    if data.get('language') != locale:
        errors.append(f'language: must be "{locale}"')
    if data.get('review') not in ('unreviewed', 'reviewed'):
        errors.append('review: "unreviewed" or "reviewed"')
    cards = data.get('cards')
    if not isinstance(cards, dict):
        return errors + ['cards: must be an object keyed by card id']
    missing = sorted(set(english) - set(cards))
    extra = sorted(set(cards) - set(english))
    if missing:
        errors.append(f'missing cards: {", ".join(missing)}')
    if extra:
        errors.append(f'unknown cards: {", ".join(extra)}')
    for cid, card in cards.items():
        if cid not in english or not isinstance(card, dict):
            continue
        for key in TEXTS:
            problem = _text_problem(card.get(key))
            if problem:
                errors.append(f'{cid}.{key}: {problem}')
            elif key in LIMITS and len(card[key]) > LIMITS[key]:
                errors.append(f'{cid}.{key}: {len(card[key])} characters, maximum {LIMITS[key]}')
        for key in LISTS:
            value = card.get(key)
            want = len(english[cid][key])
            if not isinstance(value, list) or len(value) != want:
                errors.append(f'{cid}.{key}: must have {want} entries')
                continue
            for index, item in enumerate(value):
                problem = _text_problem(item)
                if problem:
                    errors.append(f'{cid}.{key}[{index}]: {problem}')
    return errors


def check(folder: Path = FOLDER) -> list[str]:
    english = english_cards()
    problems = []
    for locale in LOCALES:
        if not (ARB / f'app_{locale}.arb').exists():
            problems.append(f'{locale}: no app_{locale}.arb, so the app cannot show it')
    if dart_locales() != set(LOCALES):
        problems.append('cardTranslationLocales in card_translations.dart differs from LOCALES')
    for locale in LOCALES:
        if not (folder / f'{locale}.json').exists():
            problems.append(f'{locale}: no assets/cards/i18n/{locale}.json')
    for file in sorted(folder.glob('*.json')):
        locale = file.stem
        if locale not in LOCALES:
            problems.append(f'{file.name}: not in LOCALES')
            continue
        try:
            data = json.loads(file.read_text(encoding='utf-8'))
        except ValueError as error:
            problems.append(f'{file.name}: not valid JSON ({error})')
            continue
        problems += [f'{file.name}: {e}' for e in validate(locale, data, english)]
    return problems


def main(argv: list[str]) -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument('--check', action='store_true')
    parser.add_argument('--source', action='store_true')
    args = parser.parse_args(argv)
    if args.source:
        print(json.dumps(source(), ensure_ascii=False, indent=1))
        return 0
    problems = check()
    for problem in problems:
        print(problem)
    done = len(list(FOLDER.glob('*.json')))
    print(f'{done} of {len(LOCALES)} guide translations, {len(problems)} problems')
    return 1 if problems else 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
