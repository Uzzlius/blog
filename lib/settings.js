// Reads blog.json and works out where the blog lives on the web.

import { existsSync, readFileSync } from 'node:fs';

/**
 * The blog's address, ending with "/". Order: SITE_URL env → blog.json "url" → CNAME file →
 * GitHub repository (set in GitHub Actions) → localhost.
 */
export function siteAddress() {
  const config = readConfig();
  const cname = existsSync('CNAME') ? readFileSync('CNAME', 'utf8').trim().split(/\s/)[0] : '';
  let url = process.env.SITE_URL || config.url || (cname && `https://${cname}/`) || fromRepository(process.env.GITHUB_REPOSITORY) || 'http://localhost:4000/';
  if (!/^[a-z]+:\/\//i.test(url)) url = `https://${url}`;
  if (!url.endsWith('/')) url += '/';
  return { url, pathPrefix: new URL(url).pathname };
}

/** blog.json with defaults filled in. Read again on every build, so edits show up in the preview. */
export function readConfig() {
  let raw = {};
  if (existsSync('blog.json')) raw = JSON.parse(readFileSync('blog.json', 'utf8'));
  return {
    title: String(raw.title || 'My blog'),
    description: String(raw.description || ''),
    intro: String(raw.intro || ''),
    author: String(raw.author || ''),
    avatar: String(raw.avatar || ''),
    icon: String(raw.icon || ''),
    language: String(raw.language || 'en'),
    search: raw.search !== false,
    nav: Array.isArray(raw.nav) ? raw.nav : null,
    links: Array.isArray(raw.links) ? raw.links : [],
    url: raw.url ? String(raw.url) : '',
  };
}

/** "mara/notes" → https://mara.github.io/notes/, "mara/mara.github.io" → https://mara.github.io/ */
function fromRepository(repository) {
  if (!repository || !repository.includes('/')) return '';
  const [owner, repo] = repository.split('/');
  const user = owner.toLowerCase();
  return repo.toLowerCase() === `${user}.github.io` ? `https://${user}.github.io/` : `https://${user}.github.io/${repo}/`;
}
