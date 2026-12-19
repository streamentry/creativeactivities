import 'package:creative_activities/design_system.dart';
import 'package:creative_activities/features/gentle_activities/presentation/help_privacy_page.dart';
import 'package:creative_activities/features/legal/presentation/legal_info_page.dart';
import 'package:creative_activities/features/telemetry/app_telemetry.dart';
import 'package:creative_activities/features/telemetry/data/telemetry_consent_store.dart';
import 'package:creative_activities/l10n/l10n.dart';
import 'package:creative_activities/shared/widgets/telemetry_settings_section.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'telemetry_test_support.dart';

const _title = 'Share anonymous usage statistics';
const _hint =
    'It counts when the app is opened and for how long. '
    'It never includes your photos, notes or choices.';

Widget _app(
  Widget home, {
  AppTelemetry? telemetry,
  double textScale = 1,
  Locale? locale,
}) {
  final app = MaterialApp(
    locale: locale,
    localizationsDelegates: AppLocalizations.localizationsDelegates,
    supportedLocales: AppLocalizations.supportedLocales,
    theme: gmBuildTheme(),
    builder: (context, child) => MediaQuery(
      data: MediaQuery.of(context)
          .copyWith(textScaler: TextScaler.linear(textScale)),
      child: child!,
    ),
    home: home,
  );
  if (telemetry == null) return app;
  return ChangeNotifierProvider.value(value: telemetry, child: app);
}

Finder get _switch => find.byType(SwitchListTile);

void main() {
  setUp(() => SharedPreferences.setMockInitialValues({}));

  for (final (name, page) in <(String, Widget Function())>[
    ('Privacy and information', LegalInfoPage.new),
    ('Help and privacy', HelpPrivacyPage.new),
  ]) {
    group('$name page', () {
      testWidgets('shows the switch, on by default, with plain words', (
        tester,
      ) async {
        await tester.binding.setSurfaceSize(const Size(480, 4000));
        addTearDown(() => tester.binding.setSurfaceSize(null));
        final built = (await tester.runAsync(buildTelemetry))!;
        await tester.pumpWidget(_app(page(), telemetry: built.telemetry));

        expect(find.text('Usage statistics'), findsOneWidget);
        expect(find.text(_title), findsOneWidget);
        expect(find.textContaining('our own server'), findsOneWidget);
        expect(
          find.textContaining('never includes your photos'),
          findsOneWidget,
        );
        expect(tester.widget<SwitchListTile>(_switch).value, isTrue);
      });

      testWidgets('turns off, stays off, and turns on again', (tester) async {
        await tester.binding.setSurfaceSize(const Size(480, 4000));
        addTearDown(() => tester.binding.setSurfaceSize(null));
        final built = (await tester.runAsync(buildTelemetry))!;
        await tester.pumpWidget(_app(page(), telemetry: built.telemetry));

        await tester.tap(_switch);
        await tester.runAsync(settle);
        await tester.pump();
        expect(built.telemetry.isEnabled, isFalse);
        expect(tester.widget<SwitchListTile>(_switch).value, isFalse);
        final prefs = (await tester.runAsync(SharedPreferences.getInstance))!;
        expect(prefs.getBool(TelemetryConsentStore.key), isFalse);

        await tester.tap(_switch);
        await tester.runAsync(settle);
        await tester.pump();
        expect(built.telemetry.isEnabled, isTrue);
      });

      testWidgets('is hidden in a build without telemetry', (tester) async {
        await tester.binding.setSurfaceSize(const Size(480, 4000));
        addTearDown(() => tester.binding.setSurfaceSize(null));
        await tester.pumpWidget(
          _app(page(), telemetry: AppTelemetry.unavailable()),
        );
        expect(_switch, findsNothing);
        expect(find.text(_title), findsNothing);
        expect(find.text('Usage statistics'), findsNothing);
        expect(find.textContaining('our own server'), findsNothing);
      });

      testWidgets('builds without any telemetry provided', (tester) async {
        await tester.binding.setSurfaceSize(const Size(480, 4000));
        addTearDown(() => tester.binding.setSurfaceSize(null));
        await tester.pumpWidget(_app(page()));
        expect(tester.takeException(), isNull);
        expect(_switch, findsNothing);
      });

      testWidgets('is large, labelled and readable at 200% text', (
        tester,
      ) async {
        await tester.binding.setSurfaceSize(const Size(480, 4000));
        addTearDown(() => tester.binding.setSurfaceSize(null));
        final handle = tester.ensureSemantics();
        final built = (await tester.runAsync(buildTelemetry))!;
        await tester.pumpWidget(
          _app(page(), telemetry: built.telemetry, textScale: 2),
        );
        await tester.scrollUntilVisible(_switch, 400);
        expect(tester.takeException(), isNull);
        expect(
          tester.getSize(_switch).height,
          greaterThanOrEqualTo(gmTargetMin),
        );
        expect(
          tester.getSemantics(_switch).label,
          contains(_title),
          reason: 'the whole row is labelled',
        );
        final toggle = tester.getSemantics(find.byType(Switch));
        expect(
          toggle,
          matchesSemantics(
            isToggled: true,
            hasToggledState: true,
            isEnabled: true,
            hasEnabledState: true,
            isFocusable: true,
            hasSelectedState: true,
            hasTapAction: true,
            hasFocusAction: true,
            label: '$_title\n$_hint',
          ),
        );
        handle.dispose();
      });
    });
  }

  testWidgets('the words come from the language the app is set to', (
    tester,
  ) async {
    await tester.binding.setSurfaceSize(const Size(480, 4000));
    addTearDown(() => tester.binding.setSurfaceSize(null));
    final built = (await tester.runAsync(buildTelemetry))!;
    await tester.pumpWidget(
      _app(
        const Scaffold(
          body: SingleChildScrollView(child: TelemetrySettingsSection()),
        ),
        telemetry: built.telemetry,
        locale: const Locale('fr'),
      ),
    );
    expect(find.text(_title), findsNothing);
    expect(find.textContaining("statistiques d'utilisation"), findsWidgets);
  });
}
