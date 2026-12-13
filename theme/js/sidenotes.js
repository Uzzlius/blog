// Sidenotes: on wide screens each footnote is shown in the right margin, level with the line
// it belongs to, and the list at the end of the post is hidden. Notes that would overlap are
// moved down below the one before. If the notes reach further down than the text, the rest of
// the post (tags, Newer/Older) moves down to start below the last note. Long notes show their
// first six lines, fading out, with "More" to open them in place. On smaller screens (and
// without this script) the notes stay at the end of the post. Styles in theme/css/content.css.

(() => {
  const post = document.querySelector('.post');
  const list = post?.querySelector('.footnotes');
  if (!list) return;

  const wide = matchMedia('(width >= 78rem)'); // the same width as the Contents sidebar (contents.css)
  const gap = 24; // px between two notes
  const lines = 6; // long notes are cut after this many lines until opened

  // One sidenote per footnote, at its first reference in the text.
  const column = document.createElement('div');
  column.className = 'sidenotes';
  const pairs = [];
  function baselineMark() {
    const mark = document.createElement('span');
    mark.className = 'baseline-mark';
    mark.setAttribute('aria-hidden', 'true');
    return mark;
  }
  for (const ref of post.querySelectorAll('.footnote-ref a')) {
    const id = decodeURIComponent(ref.hash.slice(1));
    const item = document.getElementById(id);
    if (!item || pairs.some((pair) => pair.id === id)) continue;

    const note = document.createElement('aside');
    note.className = 'sidenote';
    const body = document.createElement('div');
    body.className = 'sidenote-body';
    const copy = item.cloneNode(true);
    copy.querySelectorAll('.footnote-backref').forEach((link) => link.remove());
    copy.querySelectorAll('[id]').forEach((element) => element.removeAttribute('id'));
    body.append(...copy.childNodes);
    const more = document.createElement('button');
    more.className = 'sidenote-more';
    more.type = 'button';
    more.hidden = true;
    more.textContent = 'More';
    more.setAttribute('aria-expanded', 'false');
    more.addEventListener('click', () => {
      const open = !note.classList.contains('is-open');
      note.classList.toggle('is-open', open);
      more.textContent = open ? 'Less' : 'More';
      more.setAttribute('aria-expanded', String(open));
      place();
    });
    note.append(body, more);
    const number = document.createElement('span');
    number.className = 'sidenote-number';
    number.textContent = ref.textContent.replace(/[[\]]/g, '');
    // An empty marker that sits exactly on the baseline of the note's first line.
    const noteMark = baselineMark();
    (body.querySelector('p') || body).prepend(noteMark, number, ' ');
    column.append(note);
    pairs.push({ id, ref, note, body, more, noteMark });
  }
  if (!pairs.length) return;
  post.append(column);
  const content = post.querySelector('.content');

  // The baseline of the line a footnote number is on, worked out from the letter just before
  // it (the text itself is left untouched): the bottom of a letter's box lies below the baseline
  // by the font's descent, which is measured once per font on a hidden sample.
  const sample = document.createElement('span');
  sample.setAttribute('aria-hidden', 'true');
  sample.style.cssText = 'position: absolute; top: 0; left: -999px; visibility: hidden; white-space: nowrap;';
  sample.append(baselineMark(), 'x');
  document.body.append(sample);
  const descents = new Map();
  function descent(element) {
    const style = getComputedStyle(element);
    const key = [style.fontStyle, style.fontWeight, style.fontSize, style.fontFamily].join('|');
    if (!descents.has(key)) {
      Object.assign(sample.style, { fontStyle: style.fontStyle, fontWeight: style.fontWeight, fontSize: style.fontSize, fontFamily: style.fontFamily });
      const letter = document.createRange();
      letter.selectNodeContents(sample.lastChild);
      descents.set(key, letter.getBoundingClientRect().bottom - sample.firstChild.getBoundingClientRect().bottom);
    }
    return descents.get(key);
  }
  function textBaseline(ref) {
    const sup = ref.closest('sup') || ref;
    const block = sup.closest('p, li, blockquote, td') || sup.parentElement;
    const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
    let before = null;
    for (let node = walker.nextNode(); node && !(sup.compareDocumentPosition(node) & Node.DOCUMENT_POSITION_FOLLOWING); node = walker.nextNode()) {
      if (!sup.contains(node) && node.textContent.trim()) before = node;
    }
    if (!before) return sup.getBoundingClientRect().bottom; // a note at the very start of a line
    const end = before.textContent.trimEnd().length;
    const letter = document.createRange();
    letter.setStart(before, end - 1);
    letter.setEnd(before, end);
    return letter.getBoundingClientRect().bottom - descent(before.parentElement);
  }

  function place() {
    post.classList.toggle('has-sidenotes', wide.matches);
    if (!wide.matches) {
      content.style.minHeight = '';
      return;
    }
    const origin = column.getBoundingClientRect().top;
    let bottom = -Infinity;
    // Which notes are long enough to be cut (fonts and widths can change, so checked each time).
    for (const { note, body, more } of pairs) {
      const limit = parseFloat(getComputedStyle(body).lineHeight) * lines;
      const long = body.scrollHeight > limit + 4;
      note.classList.toggle('is-long', long);
      note.style.setProperty('--sidenote-limit', `${limit}px`);
      more.hidden = !long;
    }
    for (const { ref, note, noteMark } of pairs) {
      // The note's first line sits on the same baseline as the line with the number.
      const markInNote = noteMark.getBoundingClientRect().bottom - note.getBoundingClientRect().top;
      const baseline = textBaseline(ref) - origin;
      const top = Math.max(Math.round(baseline - markInNote), bottom + gap);
      note.style.top = `${top}px`;
      bottom = top + note.offsetHeight;
    }
    // The text area reaches at least as far down as the last note. A minimum height doesn't
    // depend on the text's own height, so it settles at once and never makes the page jump.
    const minHeight = `${Math.ceil(bottom - (content.getBoundingClientRect().top - origin))}px`;
    if (content.style.minHeight !== minHeight) content.style.minHeight = minHeight;
  }

  // Hovering a number or its note highlights both. Clicking a number briefly highlights the
  // note instead of jumping to the (hidden) list.
  for (const { ref, note, more } of pairs) {
    const mark = (on) => {
      ref.classList.toggle('is-active', on);
      note.classList.toggle('is-active', on);
    };
    for (const element of [ref, note]) {
      element.addEventListener('mouseenter', () => mark(true));
      element.addEventListener('mouseleave', () => mark(false));
    }
    ref.addEventListener('click', (event) => {
      if (!wide.matches) return;
      event.preventDefault();
      note.classList.remove('is-flashing');
      void note.offsetWidth; // restart the highlight
      note.classList.add('is-flashing');
      if (note.classList.contains('is-long') && !note.classList.contains('is-open')) more.click();
    });
  }

  // Place again whenever the text moves: window size, fonts, pictures loading.
  wide.addEventListener('change', place);
  new ResizeObserver(place).observe(post);
  document.fonts?.ready.then(place);
  place();
})();
