import 'package:creative_activities/design_system.dart';
import 'package:creative_activities/features/telemetry/presentation/telemetry_consent_tile.dart';
import 'package:creative_activities/l10n/l10n.dart';
import 'package:material_ui/material_ui.dart';

/// The anonymous usage statistics heading, a plain explanation and the switch,
/// for the privacy pages. Draws nothing in builds without telemetry (no
/// endpoint and key, the browser and desktop), so those builds show no
/// control for something they do not do.
class TelemetrySettingsSection extends StatelessWidget {
  const new({
    this.padding = const EdgeInsets.only(bottom: gmSpaceXl),
    super.key,
  });

  /// Space around the section. It applies only where the section is drawn.
  final EdgeInsetsGeometry padding;

  @override
  Widget build(BuildContext context) {
    final telemetry = appTelemetryOrNull(context);
    if (telemetry == null || !telemetry.isAvailable) {
      return const SizedBox.shrink();
    }
    final theme = Theme.of(context);
    final l10n = context.l10n;
    return Padding(
      padding: padding,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Semantics(
            header: true,
            child: Text(
              l10n.telemetryHeading,
              style: theme.textTheme.titleLarge,
            ),
          ),
          const SizedBox(height: gmSpaceSm),
          Text(l10n.telemetryExplain, style: theme.textTheme.bodyLarge),
          const SizedBox(height: gmSpaceMd),
          // A bordered row, like the other choices, so the switch is easy to
          // see and the whole row is the target.
          Material(
            color: theme.colorScheme.surface,
            shape: gmTileShape(theme.colorScheme),
            clipBehavior: Clip.antiAlias,
            child: Padding(
              padding: const EdgeInsets.symmetric(
                horizontal: gmSpaceMd,
                vertical: gmSpaceXs,
              ),
              child: TelemetryConsentTile(
                title: l10n.telemetryTitle,
                subtitle: l10n.telemetryHint,
              ),
            ),
          ),
        ],
      ),
    );
  }
}
