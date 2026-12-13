// Settings for every page in this folder (About etc.). about.md → /about/

import { slugify } from '../lib/text.js';

export default {
  layout: 'page.njk',
  kind: 'page',
  eleventyComputed: {
    permalink: (data) => `/${data.slug ? slugify(data.slug) : data.page.fileSlug}/`,
    title: (data) => data.title || data.page.fileSlug.charAt(0).toUpperCase() + data.page.fileSlug.slice(1).replace(/-/g, ' '),
  },
};
