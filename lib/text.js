// Small text helpers shared by the filters and collections.

/** "Café & Crème!" → "cafe-creme". Falls back to a URL-encoded name for non-Latin text. */
export function slugify(text) {
  const slug = String(text)
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug || encodeURIComponent(String(text).trim().toLowerCase());
}

/** The tags of a post as a clean list. Accepts [a, b] and "a, b" in front matter. */
export function tagNames(tags) {
  const list = Array.isArray(tags) ? tags : typeof tags === 'string' ? [tags] : [];
  return [...new Set(list.flatMap((t) => String(t).split(',')).map((t) => t.trim()).filter(Boolean))];
}

/** Footnote markers and the notes at the end don't belong in previews or search. */
function withoutFootnotes(html) {
  return String(html ?? '')
    .replace(/<sup class="footnote-ref">[\s\S]*?<\/sup>/g, '')
    .replace(/<hr class="footnotes-sep">[\s\S]*?<\/section>/g, '');
}

/** Removes tags and decodes the few entities Markdown output contains. */
export function htmlToText(html) {
  return withoutFootnotes(html)
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Shortens text to about `max` characters at a word boundary. */
export function truncate(text, max) {
  if (text.length <= max) return text;
  const cut = text.slice(0, max + 1);
  const lastSpace = cut.lastIndexOf(' ');
  return cut.slice(0, lastSpace > max * 0.6 ? lastSpace : max).replace(/[\s,.;:!?–—-]+$/, '') + '…';
}

/** The text of the paragraphs only (no headings, lists or code), with inline tags removed cleanly. */
export function paragraphText(html, limit = 6) {
  return [...withoutFootnotes(html).matchAll(/<p>([\s\S]*?)<\/p>/g)]
    .slice(0, limit)
    .map((m) => htmlToText(m[1].replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, '')))
    .filter(Boolean)
    .join(' ');
}
