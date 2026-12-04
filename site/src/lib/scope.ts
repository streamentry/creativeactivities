import en from '../i18n/ui/en.json' with { type: 'json' };

/**
 * The scope line on every page (WEB-023) and on each card and printable (TSA-026). It
 * reuses wording the site already uses: "for enjoyment and time together" (hubs, games),
 * "suggestions, not medical advice" (the card's safety note) and "a doctor or care team"
 * (the hub FAQ). Do not change it without the reviewer's sign-off (TSA-026: reviewed per locale). The English text lives in the `activity` section of ui/en.json, so each language's wording sits beside its other labels.
 */
export const SCOPE_LINE: string = en.activity.scopeLine;

/**
 * The stop-and-switch note (TSA-025): the signs that suggest pausing, in plain words. It is
 * not a medical instruction, and it does not frame stopping as failure. Native review is open.
 */
export const PAUSE_LINE: string = en.activity.pauseLine;
