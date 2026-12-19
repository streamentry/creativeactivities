import 'package:creative_activities/features/telemetry/data/telemetry_consent_store.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';

void main() {
  group('TelemetryConsentStore', () {
    setUp(() => SharedPreferences.setMockInitialValues({}));

    test('with no answer saved, usage statistics are on by default', () async {
      expect(await const TelemetryConsentStore().load(), isTrue);
    });

    test('loading never writes an answer of its own', () async {
      await const TelemetryConsentStore().load();
      final prefs = await SharedPreferences.getInstance();
      expect(prefs.containsKey(TelemetryConsentStore.key), isFalse);
    });

    test('a no is saved and read back, and a yes replaces it', () async {
      const store = TelemetryConsentStore();
      expect(await store.save(consent: false), isTrue);
      expect(await store.load(), isFalse);
      expect(await store.save(consent: true), isTrue);
      expect(await store.load(), isTrue);
    });

    test('a value that is not a plain true counts as no', () async {
      for (final junk in <Object>['true', 1, 'yes', 'false', 0]) {
        SharedPreferences.setMockInitialValues({
          TelemetryConsentStore.key: junk,
        });
        expect(
          await const TelemetryConsentStore().load(),
          isFalse,
          reason: 'stored $junk',
        );
      }
    });
  });
}
