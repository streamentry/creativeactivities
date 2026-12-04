/** Replaces `{name}` placeholders. Kept apart from ui.ts so plain libraries can use it without loading every dictionary. */
export function fill(text: string, values: Record<string, string | number>): string {
  return text.replace(/\{(\w+)\}/g, (match, key: string) => (key in values ? String(values[key]) : match));
}

/**
 * Splits a template on its `{name}` placeholders into literal text and named slots, in order, so a page can put
 * markup (a `<time>` element, a link) in a slot while the sentence stays one translatable string.
 */
export function templateParts(text: string): ({ text: string } | { slot: string })[] {
  const parts: ({ text: string } | { slot: string })[] = [];
  let last = 0;
  for (const match of text.matchAll(/\{(\w+)\}/g)) {
    if (match.index > last) parts.push({ text: text.slice(last, match.index) });
    parts.push({ slot: match[1] as string });
    last = match.index + match[0].length;
  }
  if (last < text.length) parts.push({ text: text.slice(last) });
  return parts;
}
