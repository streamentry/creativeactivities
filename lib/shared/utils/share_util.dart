import 'package:creative_activities/l10n/l10n.dart';
import 'package:flutter/foundation.dart';

/// Google Play listing for the Android package.
const playStoreUrl =
    'https://play.google.com/store/apps/details'
    '?id=com.mindfulness.creative_activities';

/// App Store id of this app (bundle com.mindfulness.creativeactivities),
/// checked on apps.apple.com on 2026-12-04. The listing name is set in
/// metadata/app-store.en-US.json; the link uses only the id, so a rename
/// does not break it.
const appStoreId = '6834212782';

/// App Store listing, without tracking parameters.
const appStoreUrl = 'https://apps.apple.com/app/id$appStoreId';

/// The share message for the device the app is running on, so nobody on an
/// iPhone or Mac is sent to Google Play. The sentence is in the app's
/// language; the link is the same everywhere.
String appShareText(AppLocalizations l10n, {TargetPlatform? platform}) {
  final target = platform ?? defaultTargetPlatform;
  final intro = l10n.shareMessage;
  switch (target) {
    case TargetPlatform.iOS:
    case TargetPlatform.macOS:
      return '$intro\n$appStoreUrl';
    case TargetPlatform.android:
    case TargetPlatform.fuchsia:
    case TargetPlatform.linux:
    case TargetPlatform.windows:
      return '$intro\n$playStoreUrl';
  }
}
