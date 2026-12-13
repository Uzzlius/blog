// Markdown → HTML. Posts can write paths the way they look in the repository:
//   ![A photo](images/photo.jpg)      → /images/photo.jpg
//   [another post](2026-12-13-hello-world.md) or (posts/…md) → /posts/hello-world/
// Footnotes work too: "A claim.[^1]" and, anywhere below, "[^1]: The source."
// Headings get an id from their text ("## A small project" → id="a-small-project"), so they can
// be linked to and listed under Contents.

import { readdirSync, existsSync } from 'node:fs';
import markdownIt from 'markdown-it';
import footnotes from 'markdown-it-footnote';

export function createMarkdown() {
  const md = markdownIt({ html: true, linkify: true }).use(footnotes);
  const fileUrls = markdownFileUrls();

  const rewrite = (href) => {
    if (!href || /^([a-z][a-z0-9+.-]*:|\/|#|\?)/i.test(href)) return href;
    const [path, hash] = href.split('#');
    const clean = path.replace(/^(\.\.\/)+/, '').replace(/^\.\//, '');
    const mapped = fileUrls[clean] || fileUrls[`posts/${clean}`] || fileUrls[`drafts/${clean}`] || fileUrls[`pages/${clean}`];
    return (mapped || `/${clean}`) + (hash !== undefined ? `#${hash}` : '');
  };

  md.core.ruler.push('heading_ids', (state) => {
    const used = new Set();
    state.tokens.forEach((token, i) => {
      if (token.type !== 'heading_open' || token.attrGet('id')) return;
      const text = state.tokens[i + 1].children.filter((t) => t.type === 'text' || t.type === 'code_inline').map((t) => t.content).join('');
      const base = text.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
        .replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'section';
      let id = base;
      for (let n = 2; used.has(id); n++) id = `${base}-${n}`;
      used.add(id);
      token.attrSet('id', id);
    });
  });

  // A picture on its own line with a title becomes a numbered figure, the title its caption:
  //   ![A loaf](images/loaf.jpg "After a longer rest.")  →  Figure 1: After a longer rest.
  md.core.ruler.push('figures', (state) => {
    let number = 0;
    state.tokens.forEach((token, i) => {
      const [open, inline, close] = state.tokens.slice(i, i + 3);
      if (token.type !== 'paragraph_open' || open.hidden || close?.type !== 'paragraph_close') return;
      const image = inline.children.length === 1 && inline.children[0];
      const caption = image?.type === 'image' && image.attrGet('title')?.trim();
      if (!caption) return;
      number++;
      image.attrs = image.attrs.filter(([name]) => name !== 'title'); // shown below, no tooltip as well
      const html = new state.Token('html_inline', '', 0);
      html.content = `<figcaption><span class="figure-label">Figure ${number}:</span> ${md.utils.escapeHtml(caption)}</figcaption>`;
      inline.children.push(html);
      open.tag = close.tag = 'figure';
    });
  });

  md.core.ruler.push('rewrite_paths', (state) => {
    for (const block of state.tokens) {
      for (const token of block.children || []) {
        if (token.type === 'image') token.attrSet('src', rewrite(token.attrGet('src')));
        if (token.type === 'link_open') token.attrSet('href', rewrite(token.attrGet('href')));
      }
    }
  });
  return md;
}

/** "posts/2026-12-13-hello-world.md" → "/posts/hello-world/", "pages/about.md" → "/about/" */
function markdownFileUrls() {
  const urls = {};
  const postUrl = (slug) => `/posts/${slug}/`;
  for (const [folder, toUrl] of [['posts', postUrl], ['drafts', postUrl], ['pages', (slug) => `/${slug}/`]]) {
    if (!existsSync(folder)) continue;
    for (const file of readdirSync(folder)) {
      if (!file.endsWith('.md')) continue;
      urls[`${folder}/${file}`] = toUrl(file.replace(/\.md$/, '').replace(/^\d{4}-\d{2}-\d{2}-/, ''));
    }
  }
  return urls;
}
