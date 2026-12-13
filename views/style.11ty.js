// /assets/style.css: the files in theme/css, joined into one file in this order.

import { readFileSync } from 'node:fs';

const FILES = ['settings', 'base', 'layout', 'search', 'home', 'post', 'contents', 'content'];

export const data = { permalink: '/assets/style.css', eleventyExcludeFromCollections: true };

export function render() {
  return FILES.map((name) => `/* ---- theme/css/${name}.css ---- */\n${readFileSync(`theme/css/${name}.css`, 'utf8')}`).join('\n');
}
