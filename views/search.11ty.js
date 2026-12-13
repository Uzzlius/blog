// search.json: one short record per post, loaded by theme/js/search.js the first time
// someone uses the search field. Keys are short to keep the file small.

export const data = { permalink: '/search.json', eleventyExcludeFromCollections: true };

export function render({ collections }) {
  return JSON.stringify(collections.posts.map((post) => ({
    t: post.data.title,
    u: this.url(post.url),
    d: this.longDate(post.date),
    y: this.year(post.date),
    g: this.tagNames(post.data.tags),
    e: this.excerpt(post.content, post.data.description),
    x: this.plainText(post.content),
  })));
}
