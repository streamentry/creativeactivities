import 'dart:convert';

import 'package:creative_activities/features/activity_cards/data/activity_card.dart';
import 'package:creative_activities/features/activity_cards/data/activity_catalog.dart';

/// The folder of translated card text, one file per app locale
/// (`assets/cards/i18n/<locale>.json`, checked by
/// scripts/card_translations.py).
const cardTranslationsFolder = 'assets/cards/i18n';

/// The locales with a bundled translation file. Kept equal to `LOCALES` in
/// scripts/card_translations.py, which checks it.
const cardTranslationLocales = {
  'ar', 'bn', 'cs', 'da', 'de', 'el', 'es', 'fa', 'fi', 'fil', 'fr', 'he', //
  'hi', 'hu', 'id', 'it', 'ja', 'ko', 'ms', 'nb', 'nl', 'pl', 'pt_BR', //
  'pt_PT', 'ro', 'ru', 'sv', 'th', 'tr', 'uk', 'ur', 'vi', 'zh_Hans', //
  'zh_Hant',
};

/// The file name stem for [languageCode] with its optional script or region,
/// matching the ARB names: `de`, `pt_BR`, `pt_PT`, `zh_Hans`, `zh_Hant`.
/// Null when no translation is bundled for it, English included.
String? cardTranslationStem({
  required String languageCode,
  String? scriptCode,
  String? countryCode,
}) {
  final stem = switch (languageCode) {
    'zh' => scriptCode == 'Hant' ? 'zh_Hant' : 'zh_Hans',
    'pt' => countryCode == 'PT' ? 'pt_PT' : 'pt_BR',
    _ => languageCode,
  };
  return cardTranslationLocales.contains(stem) ? stem : null;
}

/// Returns [catalog] with each card's words replaced from [source], a
/// translation file. A card keeps its English text when its entry is missing
/// or breaks a rule: lists must keep the English number of entries, so a
/// translated step never drops or moves a safety note. A file that cannot
/// be read at all leaves the whole catalog in English.
ActivityCatalog applyCardTranslation(ActivityCatalog catalog, String source) {
  final Map<String, Object?> cards;
  try {
    final root = jsonDecode(source);
    if (root is! Map) return catalog;
    final raw = root['cards'];
    if (raw is! Map) return catalog;
    cards = raw.cast<String, Object?>();
  } on FormatException {
    return catalog;
  }
  return ActivityCatalog(
    generatedFrom: catalog.generatedFrom,
    cards: [
      for (final card in catalog.cards) _translated(card, cards[card.id]),
    ],
  );
}

ActivityCard _translated(ActivityCard card, Object? entry) {
  if (entry is! Map) return card;
  final json = entry.cast<String, Object?>();
  final name = _text(json['name'], max: 60);
  final summary = _text(json['summary'], max: 200);
  final stopNote = _text(json['stopNote']);
  final materials = _texts(json['materials'], card.materials.length);
  final steps = _texts(json['steps'], card.steps.length);
  final safety = _texts(json['safety'], card.safety.length);
  if (name == null ||
      summary == null ||
      stopNote == null ||
      materials == null ||
      steps == null ||
      safety == null) {
    return card;
  }
  return ActivityCard(
    id: card.id,
    slug: card.slug,
    name: name,
    summary: summary,
    facts: card.facts,
    materials: materials,
    steps: steps,
    safety: safety,
    stopNote: stopNote,
    crisisRoute: card.crisisRoute,
    version: card.version,
    reviewed: card.reviewed,
  );
}

String? _text(Object? value, {int? max}) {
  if (value is! String || value.trim().isEmpty) return null;
  if (max != null && value.length > max) return null;
  return value;
}

List<String>? _texts(Object? value, int length) {
  if (value is! List || value.length != length) return null;
  final out = <String>[];
  for (final item in value) {
    final text = _text(item);
    if (text == null) return null;
    out.add(text);
  }
  return List.unmodifiable(out);
}
