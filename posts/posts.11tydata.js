// Settings for every post in this folder. A post can still override them in its front matter.
// The file name sets the address: 2026-12-13-my-post.md → /posts/my-post/ (or "slug: …").

import { slugify } from '../lib/text.js';

export default {
  layout: 'post.njk',
  kind: 'post',
  eleventyComputed: {
    permalink: (data) => `/posts/${data.slug ? slugify(data.slug) : data.page.fileSlug}/`,
  },
};
