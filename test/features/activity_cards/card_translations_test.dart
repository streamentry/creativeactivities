import 'dart:convert';
import 'dart:io';
import 'dart:ui' show Locale;

import 'package:creative_activities/features/activity_cards/data/activity_catalog.dart';
import 'package:creative_activities/features/activity_cards/data/card_translations.dart';
import 'package:flutter_test/flutter_test.dart';

Map<String, Object?> _card(String id) => {
  'id': id,
  'slug': 'card-$id',
  'name': 'Make a test card',
  'summary': 'Fold one sheet of paper together with a helper.',
  'type': 'craft',
  'prepMinutes': 0,
  'activityMinutes': [10, 20],
  'cost': 'free',
  'mess': 'none',
  'energy': 'low',
  'supervision': 'nearby',
  'settings': ['seated', 'tabletop'],
  'groups': ['one-to-one'],
  'senses': ['touch'],
  'variationKinds': ['less-sensory'],
  'safetyFlags': ['none'],
  'materials': ['One sheet of paper'],
  'steps': ['Fold the sheet in half.', 'Crease the fold.', 'Open it up.'],
  'safety': ['Use paper only; no tools are needed.'],
  'stopNote': 'Stop at any point and put the paper down.',
  'crisisRoute': false,
  'version': 1,
  'reviewStatus': 'not-reviewed',
};

final String _english = jsonEncode({
  'version': 1,
  'generatedFrom': '0123456789ab',
  'cards': [_card('ca-0001'), _card('ca-0002')],
});

Map<String, Object?> _german({int steps = 3}) => {
  'name': 'Eine Testkarte basteln',
  'summary': 'Ein Blatt Papier gemeinsam falten.',
  'materials': ['Ein Blatt Papier'],
  'steps': [
    'Falten Sie das Blatt in der Mitte.',
    'Streichen Sie die Falte glatt.',
    'Öffnen Sie es wieder.',
  ].take(steps).toList(),
  'safety': ['Nur Papier, kein Werkzeug nötig.'],
  'stopNote': 'Sie können jederzeit aufhören.',
};

String _translation(Map<String, Object?> cards) =>
    jsonEncode({'language': 'de', 'review': 'unreviewed', 'cards': cards});

ActivityCatalog _catalog() =>
    (parseActivityCatalog(_english) as CatalogLoaded).catalog;

void main() {
  group('cardTranslationStem', () {
    test('maps app locales to the bundled file names', () {
      expect(cardTranslationStem(languageCode: 'de'), 'de');
      expect(
        cardTranslationStem(languageCode: 'zh', scriptCode: 'Hant'),
        'zh_Hant',
      );
      expect(cardTranslationStem(languageCode: 'zh'), 'zh_Hans');
      expect(
        cardTranslationStem(languageCode: 'pt', countryCode: 'PT'),
        'pt_PT',
      );
      expect(
        cardTranslationStem(languageCode: 'pt', countryCode: 'BR'),
        'pt_BR',
      );
    });

    test('is null for English and for languages without a file', () {
      expect(cardTranslationStem(languageCode: 'en'), isNull);
      expect(cardTranslationStem(languageCode: 'yo'), isNull);
    });
  });

  group('applyCardTranslation', () {
    test('replaces the words and keeps the facts', () {
      final out = applyCardTranslation(
        _catalog(),
        _translation({'ca-0001': _german()}),
      );
      final card = out.byId('ca-0001')!;
      expect(card.name, 'Eine Testkarte basteln');
      expect(card.steps, hasLength(3));
      expect(card.safety.single, 'Nur Papier, kein Werkzeug nötig.');
      expect(card.facts.type, _catalog().byId('ca-0001')!.facts.type);
      expect(card.facts.maxMinutes, 20);
      expect(card.slug, 'card-ca-0001');
    });

    test('a card missing from the file stays in English', () {
      final out = applyCardTranslation(
        _catalog(),
        _translation({'ca-0001': _german()}),
      );
      expect(out.byId('ca-0002')!.name, 'Make a test card');
    });

    test('a list with a different number of entries keeps English', () {
      final out = applyCardTranslation(
        _catalog(),
        _translation({'ca-0001': _german(steps: 2)}),
      );
      expect(out.byId('ca-0001')!.name, 'Make a test card');
      expect(out.byId('ca-0001')!.steps.first, 'Fold the sheet in half.');
    });

    test('an empty text keeps English for that card', () {
      final out = applyCardTranslation(
        _catalog(),
        _translation({'ca-0001': _german()..['stopNote'] = ' '}),
      );
      expect(out.byId('ca-0001')!.name, 'Make a test card');
    });

    test('a file that is not JSON leaves everything in English', () {
      final out = applyCardTranslation(_catalog(), 'not json');
      expect(out.cards.map((c) => c.name), everyElement('Make a test card'));
    });
  });

  group('ActivityCatalogStore with a locale', () {
    test('loads the translation for the app language', () async {
      String? asked;
      final store = ActivityCatalogStore(
        read: () async => _english,
        readTranslation: (stem) async {
          asked = stem;
          return _translation({'ca-0001': _german()});
        },
      );
      final result = await store.load(locale: const Locale('de'));
      expect(asked, 'de');
      final card = (result as CatalogLoaded).catalog.byId('ca-0001')!;
      expect(card.name, 'Eine Testkarte basteln');
    });

    test('an unreadable translation keeps the English cards', () async {
      final store = ActivityCatalogStore(
        read: () async => _english,
        readTranslation: (_) =>
            Future<String>.error(const FileSystemException('missing')),
      );
      final result = await store.load(locale: const Locale('de'));
      expect(
        (result as CatalogLoaded).catalog.byId('ca-0001')!.name,
        'Make a test card',
      );
    });

    test('English never asks for a translation', () async {
      var asked = false;
      final store = ActivityCatalogStore(
        read: () async => _english,
        readTranslation: (_) async {
          asked = true;
          return '';
        },
      );
      await store.load(locale: const Locale('en'));
      expect(asked, isFalse);
    });
  });

  test('every bundled translation covers every bundled card', () {
    final english = (parseActivityCatalog(
      File('assets/cards/cards.v1.json').readAsStringSync(),
    ) as CatalogLoaded).catalog;
    for (final stem in cardTranslationLocales) {
      final file = File('assets/cards/i18n/$stem.json');
      expect(file.existsSync(), isTrue, reason: '$stem file');
      final out = applyCardTranslation(english, file.readAsStringSync());
      for (final card in out.cards) {
        final original = english.byId(card.id)!;
        expect(
          card.steps,
          isNot(equals(original.steps)),
          reason: '$stem ${card.id} fell back to English',
        );
      }
    }
  });
}
