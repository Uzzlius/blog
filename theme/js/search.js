// Search and filter: the magnifier in the header opens a panel from the top with a search
// field, topics and years. They combine: posts must match the search words, have any of the
// picked topics and be from any of the picked years. On the home page the list filters as you
// go; elsewhere "Show posts" opens the filtered home page. The choice is kept in the address
// (/?q=bread&tag=cooking&year=2026), so a filtered list can be shared or bookmarked.
// "/" anywhere on the page opens the panel.

(() => {
  const dialog = document.getElementById('search');
  if (!dialog) return;

  const input = dialog.querySelector('.search-input');
  const chips = [...dialog.querySelectorAll('.filter-chip')];
  const apply = dialog.querySelector('.search-apply');
  const badge = document.querySelector('.search-badge');
  const status = document.querySelector('.filter-status');
  const items = [...document.querySelectorAll('.post-item')];
  const onHome = document.body.classList.contains('is-home');

  // ---- The posts: search.json, loaded the first time it's needed ----
  const fold = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  let index = null;
  let loading = null;
  const load = () => (loading ??= fetch(dialog.dataset.index)
    .then((response) => response.json())
    .then((posts) => {
      index = posts.map((p) => ({ ...p, all: fold([p.t, p.g.join(' '), p.e, p.x].join(' ')) }));
    }));

  // ---- What is picked ----
  const ofKind = (kind) => chips.filter((chip) => chip.dataset.kind === kind);
  const known = (kind) => new Set(ofKind(kind).map((chip) => chip.dataset.value));
  const params = new URLSearchParams(onHome ? location.search : '');
  const state = {
    q: params.get('q') || '',
    tag: new Set(params.getAll('tag').filter((t) => known('tag').has(t))),
    year: new Set(params.getAll('year').filter((y) => known('year').has(y))),
  };
  input.value = state.q;

  const words = () => fold(state.q).split(/\s+/).filter(Boolean);
  const isFiltered = () => words().length > 0 || state.tag.size > 0 || state.year.size > 0;
  const matches = (post) =>
    (!state.tag.size || post.g.some((tag) => state.tag.has(tag)))
    && (!state.year.size || state.year.has(post.y))
    && words().every((word) => post.all.includes(word));
  const postCount = (n) => `${n} post${n === 1 ? '' : 's'}`;
  // The picks as an address: /?q=bread&tag=cooking&year=2026
  function addressFor(base) {
    const url = new URL(base, location.href);
    url.search = '';
    if (state.q.trim()) url.searchParams.set('q', state.q.trim());
    for (const tag of state.tag) url.searchParams.append('tag', tag);
    for (const year of state.year) url.searchParams.append('year', year);
    return url;
  }
  // Changing the page only where something really changed keeps typing smooth.
  const show = (element, visible) => {
    if (element.hidden === visible) element.hidden = !visible;
  };
  const setText = (element, text) => {
    if (element.textContent !== text) element.textContent = text;
  };

  function describe(n) {
    const parts = [postCount(n)];
    if (state.tag.size) parts.push(`about ${[...state.tag].map((tag) => `#${tag}`).join(' or ')}`);
    if (state.year.size) parts.push(`from ${[...state.year].sort().join(' or ')}`);
    if (words().length) parts.push(`matching “${state.q.trim()}”`);
    return parts.join(' ');
  }

  // Topics show two rows; the rest are tucked away behind "+ n more", which sits at the end of
  // the second row. Picked topics always show. Worked out from the real layout, so it fits any
  // screen width, and again whenever the panel opens, the window resizes or a pick changes.
  const more = dialog.querySelector('.filter-more');
  const topicList = more?.parentElement;
  const topics = ofKind('tag');
  function fitTopics() {
    if (!more || !dialog.open) return;
    const expanded = topicList.classList.contains('is-expanded');
    for (const chip of topics) chip.classList.remove('is-tucked');
    more.hidden = true;
    const rows = [...new Set(topics.map((chip) => chip.offsetTop))];
    more.setAttribute('aria-expanded', String(expanded));
    if (rows.length <= 2) return; // everything fits in two rows: no button needed
    more.hidden = false;
    if (expanded) {
      more.textContent = 'Show fewer';
      return;
    }
    // Tuck away topics from the end until the button fits on the second row.
    const unpicked = topics.filter((chip) => chip.getAttribute('aria-pressed') === 'false');
    for (let i = unpicked.length - 1; i >= 0; i--) {
      unpicked[i].classList.add('is-tucked');
      more.textContent = `+ ${unpicked.length - i} more`;
      if (more.offsetTop <= rows[1]) break;
    }
  }
  more?.addEventListener('click', () => {
    topicList.classList.toggle('is-expanded');
    fitTopics();
  });
  addEventListener('resize', fitTopics);

  function update() {
    for (const chip of chips) chip.setAttribute('aria-pressed', String(state[chip.dataset.kind].has(chip.dataset.value)));
    fitTopics();
    const found = isFiltered() && index ? index.filter(matches) : null;
    setText(apply, !isFiltered() ? 'Show all posts' : found ? `Show ${postCount(found.length)}` : 'Show posts');
    if (!onHome) return;

    const picks = state.tag.size + state.year.size + (words().length ? 1 : 0);
    setText(badge, String(picks));
    show(badge, picks > 0);
    if (isFiltered() && !found) return; // filtered again once search.json has loaded

    const urls = found && new Set(found.map((post) => post.u));
    let shown = 0;
    for (const item of items) {
      const match = !urls || urls.has(item.querySelector('.post-item-title').getAttribute('href'));
      show(item, match);
      if (match) shown++;
    }
    // Hide a year (and the pinned list) when none of its posts are left.
    for (const list of document.querySelectorAll('.post-list')) {
      const left = Boolean(list.querySelector('.post-item:not([hidden])'));
      show(list, left);
      const heading = list.previousElementSibling;
      if (heading?.classList.contains('year')) show(heading, left);
    }
    show(status, isFiltered());
    setText(status.querySelector('.filter-text'), describe(shown));

    const url = addressFor(location.href);
    if (url.href !== location.href) history.replaceState(null, '', url);
  }

  // Updates right away, and again once search.json is there (needed for any filter).
  const refresh = () => {
    update();
    return isFiltered() ? load().then(update) : Promise.resolve();
  };

  function clearPicks() {
    state.q = '';
    state.tag.clear();
    state.year.clear();
    input.value = '';
  }

  // ---- Opening and closing the panel ----
  // The panel fades in and out (search.css). Closing waits for the fade before the panel
  // really closes, so it looks the same in every browser.
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let closing = null;
  const open = () => {
    if (closing) {
      clearTimeout(closing);
      closing = null;
      dialog.classList.remove('is-closing');
    }
    if (!dialog.open) dialog.showModal();
    fitTopics();
    load().then(update);
  };
  const close = () => {
    if (!dialog.open || closing) return;
    if (calm.matches) return dialog.close();
    dialog.classList.add('is-closing');
    closing = setTimeout(() => {
      closing = null;
      dialog.classList.remove('is-closing');
      dialog.close();
    }, 250);
  };
  // Esc fades out too.
  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    close();
  });
  for (const opener of document.querySelectorAll('[data-open-search]')) opener.addEventListener('click', open);
  dialog.querySelector('.search-close').addEventListener('click', close);
  // A click on the dimmed page below the panel closes it.
  dialog.addEventListener('click', (event) => {
    const box = dialog.getBoundingClientRect();
    const outside = event.clientY < box.top || event.clientY > box.bottom || event.clientX < box.left || event.clientX > box.right;
    if (event.target === dialog && outside) close();
  });
  document.addEventListener('keydown', (event) => {
    const target = event.target;
    const typing = target.isContentEditable || /^(input|textarea|select)$/i.test(target.tagName);
    if (event.key === '/' && !typing && !event.metaKey && !event.ctrlKey && !event.altKey) {
      event.preventDefault();
      open();
    }
  });

  // ---- Picking ----
  input.addEventListener('input', () => {
    state.q = input.value;
    refresh();
  });
  for (const chip of chips) {
    chip.addEventListener('click', () => {
      const picked = state[chip.dataset.kind];
      if (picked.has(chip.dataset.value)) picked.delete(chip.dataset.value);
      else picked.add(chip.dataset.value);
      refresh();
    });
  }
  dialog.querySelector('.search-clear').addEventListener('click', () => {
    clearPicks();
    refresh();
    input.focus();
  });

  // "Show posts" (or Enter in the search field): on the home page the list is already
  // filtered, so the panel just closes; elsewhere the filtered home page opens.
  const showPosts = () => {
    if (!onHome) {
      location.href = addressFor(dialog.dataset.home);
      return;
    }
    close();
    scrollTo({ top: 0 });
  };
  apply.addEventListener('click', showPosts);
  dialog.querySelector('.search-form').addEventListener('submit', (event) => {
    event.preventDefault();
    showPosts();
  });

  // ---- On the home page ----
  if (onHome) {
    status.querySelector('.filter-clear').addEventListener('click', () => {
      clearPicks();
      refresh();
    });
    // A tag under a post filters the list right here.
    for (const link of document.querySelectorAll('.post-item-tags a[data-tag]')) {
      link.addEventListener('click', (event) => {
        event.preventDefault();
        clearPicks();
        state.tag.add(link.dataset.tag);
        refresh();
        scrollTo({ top: 0, behavior: 'smooth' });
      });
    }
  }

  // A filter from the address is applied before the list is shown (head.njk hides it until then).
  refresh().finally(() => document.documentElement.classList.remove('is-filtering'));
})();
