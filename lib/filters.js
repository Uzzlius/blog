// Filters the templates use, e.g. {{ post.content | teaser }}.

import { describeLink } from './icons.js';
import { siteAddress } from './settings.js';
import { htmlToText, paragraphText, tagNames, slugify, truncate } from './text.js';

const WORDS_PER_MINUTE = 220;
const EXCERPT_LENGTH = 160; // about one sentence: link previews, the feed, search results
const TEASER_LENGTH = 320; // about three sentences: the post list on the home page

/** [{ name, url }] for a list of tag names; the url opens the home page filtered by that tag */
const tagLinks = (tags) => tagNames(tags).map((name) => ({ name, url: `/?tag=${encodeURIComponent(name)}` }));

export function addFilters(eleventyConfig, markdown) {
  const { url: siteUrl } = siteAddress();
  const filters = {
    /** "December 13, 2026" */
    longDate: (date) => new Intl.DateTimeFormat('en', { dateStyle: 'long', timeZone: 'UTC' }).format(date),
    /** "2026-12-13" */
    isoDate: (date) => date.toISOString().slice(0, 10),
    year: (date) => String(date.getUTCFullYear()),
    /** "Dec 13", or "Dec 13, 2026" with withYear */
    shortDate: (date, withYear) => new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', year: withYear ? 'numeric' : undefined, timeZone: 'UTC' }).format(date),

    /** The post's "description", or else its first sentences. */
    excerpt: (html, description) => (description ? String(description) : truncate(paragraphText(html, 1) || htmlToText(html), EXCERPT_LENGTH)),
    /** The start of the post's text, for the home page. */
    teaser: (html) => truncate(paragraphText(html) || htmlToText(html), TEASER_LENGTH),
    readingTime: (html) => Math.max(1, Math.round(htmlToText(html).split(/\s+/).filter(Boolean).length / WORDS_PER_MINUTE)),
    plainText: (html, max) => (max ? truncate(htmlToText(html), max) : htmlToText(html)),

    /** A post's tags as clean names, and as [{ name, url }] links to the filtered home page */
    tagNames,
    tagLinks,
    /** The ## headings, for Contents: [{ id, text }] */
    headings: (html) => [...String(html).matchAll(/<h2 id="([^"]+)">([\s\S]*?)<\/h2>/g)].map(([, id, inner]) => ({ id, text: htmlToText(inner) })),
    pinned: (posts) => posts.filter((p) => p.data.pinned === true),
    unpinned: (posts) => posts.filter((p) => p.data.pinned !== true),
    /** [{ year, posts }], newest year first */
    byYear: (posts) => {
      const groups = [];
      for (const post of posts) {
        const year = String(post.date.getUTCFullYear());
        if (groups.at(-1)?.year !== year) groups.push({ year, posts: [] });
        groups.at(-1).posts.push(post);
      }
      return groups;
    },

    /** Menu entries: "nav" from blog.json, or else all pages. */
    navItems: (pages, nav) => {
      const pageItem = (p) => ({ label: p.data.title, url: p.url });
      if (!nav) return pages.map(pageItem);
      return nav.map((item) => {
        if (typeof item !== 'string') return { label: String(item.label || item.title || item.url), url: String(item.url || '') };
        const page = pages.find((p) => p.fileSlug === slugify(item));
        return page ? pageItem(page) : { label: item, url: item };
      });
    },
    socialLinks: (links) => links.map(describeLink).filter((link) => link.url),

    /** "images/x.jpg" → "/images/x.jpg" (the base plugin then adds the blog's folder, if any) */
    assetPath: (path) => (!path || /^([a-z]+:|\/)/i.test(path) ? path : `/${path.replace(/^\.?\//, '')}`),
    /** "/posts/x/" → "https://example.com/posts/x/" */
    fullUrl: (path) => (path ? new URL(String(path).replace(/^\//, ''), siteUrl).href : ''),
    /** Root-relative links and pictures made absolute, for the feed (read outside the site). */
    absoluteLinks: (html) => String(html).replace(/(\s(?:src|href)=")\/([^"]*)"/g, (m, attr, path) => `${attr}${new URL(path, siteUrl).href}"`),
    head: (list, n) => list.slice(0, n),
    markdown: (text) => (text ? markdown.render(String(text)) : ''),
    /** The tab icon: an image path, or an emoji/letter drawn as SVG. */
    faviconHref: (icon) => {
      if (/\.(png|svg|ico|jpe?g|gif|webp)$/i.test(icon)) return filters.assetPath(icon);
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text y=".9em" font-size="90">${icon}</text></svg>`;
      return `data:image/svg+xml,${encodeURIComponent(svg)}`;
    },
  };
  for (const [name, fn] of Object.entries(filters)) eleventyConfig.addFilter(name, fn);
}
