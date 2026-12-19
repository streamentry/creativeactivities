import 'dart:async';

import 'package:creative_activities/features/telemetry/app_telemetry.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

/// The one switch for anonymous usage statistics. On by default; the person
/// can turn it off at any time and it then stays off.
///
/// Shown on the privacy pages through `TelemetrySettingsSection`. The caller
/// supplies [title] and [subtitle] so no untranslated text lives here. Shows
/// nothing in builds where telemetry is unavailable (no endpoint and key, the
/// browser, desktop) and nothing where no [AppTelemetry] is provided. Built as
/// a [SwitchListTile] like the comfort switches, with a tall row so the whole
/// line is the target.
class TelemetryConsentTile extends StatelessWidget {
  const new({required this.title, required this.subtitle, super.key});

  final String title;
  final String subtitle;

  @override
  Widget build(BuildContext context) {
    final telemetry = appTelemetryOrNull(context);
    if (telemetry == null || !telemetry.isAvailable) {
      return const SizedBox.shrink();
    }
    return SwitchListTile(
      contentPadding: EdgeInsets.zero,
      title: Text(title),
      subtitle: Text(subtitle),
      value: telemetry.isEnabled,
      onChanged: (value) => unawaited(telemetry.setConsent(consent: value)),
    );
  }
}

/// The app's [AppTelemetry] if one is provided above [context], else null.
/// Listens for changes. Pages that show the switch use this so they still
/// build, and show nothing, where no telemetry is provided.
AppTelemetry? appTelemetryOrNull(BuildContext context) {
  try {
    return Provider.of<AppTelemetry>(context);
  } on ProviderNotFoundException {
    return null;
  }
}
