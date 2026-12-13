// The back button in the header of posts and pages. It only shows when you came here from
// another page of this blog (head.njk adds .has-back), and then works like the browser's back
// button: the home page comes back as you left it, same place, same filters.
//
// Jumps inside the page (Contents, footnotes and ↩) don't add steps to the browser's history,
// so going back (with this button or the browser's) leaves the page instead of retracing them.

(() => {
  const button = document.querySelector('.back-button');
  button?.addEventListener('click', (event) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (!document.documentElement.classList.contains('has-back')) return;
    event.preventDefault();
    history.back();
  });

  document.addEventListener('click', (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest('a[href^="#"]');
    const target = link && document.getElementById(decodeURIComponent(link.hash.slice(1)));
    if (!target) return;
    event.preventDefault();
    history.replaceState(history.state, '', link.hash);
    target.scrollIntoView(); // smooth, and to the spot set by scroll-margin-top in the CSS
    // Keyboard users (a click with no mouse behind it) carry on reading from there.
    if (event.detail === 0) {
      if (!target.matches('a[href], button, [tabindex]')) target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
    }
  });
})();
