// Eleventy setup for this blog. https://www.11ty.dev/docs/config/
//
//   npm run preview   live preview with drafts at http://localhost:4000
//   npm run build     the published site, written to _site/

import { HtmlBasePlugin } from '@11ty/eleventy';
import pluginRss from '@11ty/eleventy-plugin-rss';
import { eleventyImageTransformPlugin } from '@11ty/eleventy-img';
import { posts, pages, tagList } from './lib/collections.js';
import { addFilters } from './lib/filters.js';
import { createMarkdown } from './lib/markdown.js';
import { readConfig, siteAddress } from './lib/settings.js';

const { url: siteUrl, pathPrefix } = siteAddress();

export default function (eleventyConfig) {
  // Settings from blog.json, plus the blog's full address. Re-read on every build.
  // "built" marks each build, so browsers fetch a fresh search.json after every publish.
  eleventyConfig.addGlobalData('blog', () => ({ ...readConfig(), url: siteUrl, year: String(new Date().getFullYear()), built: String(Date.now()) }));

  // Drafts show up in the preview, but are never published: posts in the drafts/ folder (kept out
  // of git, see .gitignore) and posts with "draft: true". Eleventy reads .eleventyignore only, so
  // the drafts folder isn't skipped like the other files in .gitignore.
  eleventyConfig.setUseGitIgnore(false);
  if (process.env.ELEVENTY_RUN_MODE === 'build') eleventyConfig.ignores.add('drafts/**');
  eleventyConfig.addPreprocessor('drafts', 'md', (data) => {
    if (data.draft === true && process.env.ELEVENTY_RUN_MODE === 'build') return false;
  });

  const markdown = createMarkdown();
  eleventyConfig.setLibrary('md', markdown);
  addFilters(eleventyConfig, markdown);

  eleventyConfig.addCollection('posts', posts);
  eleventyConfig.addCollection('pages', pages);
  eleventyConfig.addCollection('tagList', tagList);

  // Pictures get their size written into the page (no jumping text) and smaller, modern
  // versions (AVIF, WebP) for faster loading. SVGs are used as they are.
  eleventyConfig.addPlugin(eleventyImageTransformPlugin, {
    formats: ['avif', 'webp', 'auto'],
    widths: [800, 1600, 'auto'],
    svgShortCircuit: true,
    htmlOptions: { imgAttributes: { loading: 'lazy', decoding: 'async', sizes: '(min-width: 40rem) 38rem, 100vw' } },
  });
  eleventyConfig.addPlugin(pluginRss);
  // Adds the blog's folder (e.g. /my-blog/) to every link when it isn't hosted at the root.
  eleventyConfig.addPlugin(HtmlBasePlugin);

  eleventyConfig.addPassthroughCopy('images');
  eleventyConfig.addPassthroughCopy('files');
  eleventyConfig.addPassthroughCopy('CNAME');
  eleventyConfig.addPassthroughCopy({ 'theme/js': 'assets/js' });
  eleventyConfig.addWatchTarget('theme/css/');
  eleventyConfig.addWatchTarget('blog.json');
}

export const config = {
  dir: {
    input: '.',
    includes: 'theme',
    layouts: 'theme/layouts',
    output: '_site',
  },
  // Posts are plain Markdown: {{ }} in a post is shown as written, not run as a template.
  markdownTemplateEngine: false,
  htmlTemplateEngine: 'njk',
  pathPrefix,
};
