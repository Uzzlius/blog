// The lists the templates work with: posts, pages and tags.

import { slugify, tagNames } from './text.js';

/** All posts, newest first (drafts only in the preview; see eleventy.config.js). */
export function posts(collectionApi) {
  return collectionApi
    .getFilteredByGlob(['posts/*.md', 'drafts/*.md'])
    .sort((a, b) => b.date - a.date || b.inputPath.localeCompare(a.inputPath));
}

/** Pages like About, ordered by "order" in their front matter, then by title. */
export function pages(collectionApi) {
  return collectionApi
    .getFilteredByGlob('pages/*.md')
    .sort((a, b) => (a.data.order ?? 100) - (b.data.order ?? 100) || a.data.title.localeCompare(b.data.title));
}

/** Every tag once: { name, slug, count }, most used first. */
export function tagList(collectionApi) {
  const bySlug = new Map();
  for (const post of posts(collectionApi)) {
    for (const name of tagNames(post.data.tags)) {
      const slug = slugify(name);
      if (!bySlug.has(slug)) bySlug.set(slug, { name, slug, count: 0 });
      bySlug.get(slug).count++;
    }
  }
  return [...bySlug.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}
