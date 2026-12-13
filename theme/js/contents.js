// Contents (theme/layouts/post.njk): shows the list and marks the section you're reading. Wide
// screens show it as a sidebar; smaller screens as a bar at the top that names the current
// section and opens the list when tapped (theme/css/contents.css).

(() => {
  const toc = document.querySelector('.toc');
  if (!toc) return;
  const links = [...toc.querySelectorAll('ol a')];
  const headings = links.map((link) => document.getElementById(link.hash.slice(1)));
  const toggle = toc.querySelector('.toc-toggle');
  const current = toc.querySelector('.toc-toggle-current');
  toc.hidden = false;

  const setOpen = (open) => toggle.setAttribute('aria-expanded', String(open));
  toggle.addEventListener('click', () => setOpen(toggle.getAttribute('aria-expanded') !== 'true'));
  // After picking a section, the list closes again so the text is visible.
  toc.querySelector('ol').addEventListener('click', (event) => {
    if (event.target.closest('a')) setOpen(false);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') setOpen(false);
  });

  // The current section is the last heading that has passed the line where a heading lands when
  // you pick it in the list (its scroll-margin-top: 30% down the window on wide screens, just
  // below the bar on smaller ones), plus a little leeway. Picking a heading and scrolling
  // yourself follow the same rule, so they always agree.
  const leeway = 48;
  function markCurrent() {
    const line = parseFloat(getComputedStyle(headings[0]).scrollMarginTop) + leeway;
    let index = headings.findLastIndex((heading) => heading.getBoundingClientRect().top < line);
    // The last section is often too short to scroll its heading up to the line. Once you're at
    // the very end of the page and its heading is on screen, it counts as current.
    const last = headings.length - 1;
    const atEnd = innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
    if (atEnd && headings[last].getBoundingClientRect().top < innerHeight) index = last;
    links.forEach((link, i) => {
      if (i === index) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
    current.textContent = headings[index]?.textContent ?? '';
  }
  addEventListener('scroll', markCurrent, { passive: true });
  addEventListener('resize', markCurrent);
  markCurrent();
})();
