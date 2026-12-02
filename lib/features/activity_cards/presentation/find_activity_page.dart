import 'package:creative_activities/design_system.dart';
import 'package:creative_activities/features/activity_cards/data/activity_catalog.dart';
import 'package:creative_activities/features/activity_cards/presentation/activity_card_page.dart';
import 'package:creative_activities/features/finder/presentation/finder_page.dart';
import 'package:creative_activities/l10n/l10n.dart';
import 'package:flutter/material.dart';

/// Find an activity (APP-005) over the cards bundled in the app (APP-001).
/// Reads the bundled file once. If the file is unreadable, it says so calmly
/// and the rest of the app keeps working.
class FindActivityPage extends StatefulWidget {
  const new({
    this.store = const ActivityCatalogStore(),
    this.quickStart = false,
    super.key,
  });

  final ActivityCatalogStore store;

  /// Home offers a few concrete starters before the full situational finder.
  final bool quickStart;

  @override
  State<FindActivityPage> createState() => _FindActivityPageState();
}

class _FindActivityPageState extends State<FindActivityPage> {
  late final Future<ActivityCatalogResult> _loaded = widget.store.load();

  @override
  Widget build(BuildContext context) {
    final l10n = context.l10n;
    return FutureBuilder<ActivityCatalogResult>(
      future: _loaded,
      builder: (context, snapshot) {
        final result = snapshot.data;
        if (result case CatalogLoaded(:final catalog)) {
          void openCard(String id) {
            final card = catalog.byId(id);
            if (card == null) return;
            Navigator.of(context).push(
              MaterialPageRoute<void>(
                builder: (_) => ActivityCardPage(card: card),
              ),
            );
          }

          final finder = FinderPage(
            cards: catalog.finderCards,
            onOpen: openCard,
          );
          if (!widget.quickStart || catalog.quickStarts.isEmpty) {
            return finder;
          }
          return Scaffold(
            appBar: AppBar(
              toolbarHeight: gmToolbarHeight(context),
              title: GmTitle(l10n.menuFindActivity),
            ),
            body: SafeArea(
              child: ListView(
                padding: const EdgeInsets.all(gmSpaceLg),
                children: [
                  Text(
                    l10n.homeHeading,
                    style: Theme.of(context).textTheme.headlineSmall,
                  ),
                  const SizedBox(height: gmSpaceMd),
                  for (final card in catalog.quickStarts) ...[
                    OutlinedButton(
                      style: OutlinedButton.styleFrom(
                        minimumSize: const Size.fromHeight(gmTargetPrimary),
                        padding: const EdgeInsets.all(gmSpaceMd),
                        alignment: AlignmentDirectional.centerStart,
                      ),
                      onPressed: () => openCard(card.id),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            card.name,
                            style: Theme.of(context).textTheme.titleMedium,
                          ),
                          const SizedBox(height: gmSpaceXs),
                          Text(
                            card.summary,
                            style: Theme.of(context).textTheme.bodyLarge,
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: gmSpaceMd),
                  ],
                  GmOutlineButton(
                    label: l10n.menuSectionActivities,
                    onTap: () => Navigator.of(context).push(
                      MaterialPageRoute<void>(builder: (_) => finder),
                    ),
                  ),
                  const SizedBox(height: gmSpaceMd),
                  GmOutlineButton(
                    label: l10n.commonDoneForNow,
                    onTap: () => Navigator.of(context).maybePop(),
                  ),
                ],
              ),
            ),
          );
        }
        return Scaffold(
          appBar: AppBar(
            toolbarHeight: gmToolbarHeight(context),
            title: GmTitle(l10n.menuFindActivity),
          ),
          body: result is CatalogUnavailable
              ? SafeArea(
                  child: ListView(
                    padding: const EdgeInsets.all(gmSpaceLg),
                    children: [
                      Text(
                        l10n.activityCardsUnavailable,
                        style: Theme.of(context).textTheme.bodyLarge,
                      ),
                      const SizedBox(height: gmSpaceLg),
                      GmOutlineButton(
                        label: l10n.commonDoneForNow,
                        onTap: () => Navigator.of(context).maybePop(),
                      ),
                    ],
                  ),
                )
              : const SizedBox.shrink(),
        );
      },
    );
  }
}
