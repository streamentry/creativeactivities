import 'package:shared_preferences/shared_preferences.dart';

/// The person's own yes or no to anonymous usage statistics, kept on this
/// phone.
///
/// Usage statistics are on by default (owner decision, 2026-12-19, see
/// docs/specs/telemetry.md). So a missing answer means yes: the person has not
/// turned it off. Only a stored `false` means no. Anything unreadable or not a
/// plain bool also counts as no, so a damaged setting never turns it back on.
class TelemetryConsentStore {
  const new();

  static const String key = 'gm.telemetry.consent.v1';

  /// Whether usage statistics may run: true until the person turns them off.
  Future<bool> load() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final stored = prefs.get(key);
      if (stored == null) return true;
      return stored == true;
    } on Object {
      return false;
    }
  }

  /// Returns false when the answer could not be saved.
  Future<bool> save({required bool consent}) async {
    try {
      final prefs = await SharedPreferences.getInstance();
      return await prefs.setBool(key, consent);
    } on Object {
      return false;
    }
  }
}
