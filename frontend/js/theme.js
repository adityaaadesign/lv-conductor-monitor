// Light / dark theme. Loaded in <head> (not a module) so the right colours are set before
// the first paint. Follows the system setting until the user presses the theme button;
// after that the choice is remembered in this browser.
(function () {
  const KEY = 'lv-theme';
  const system = window.matchMedia('(prefers-color-scheme: dark)');

  function saved() {
    try {
      const v = localStorage.getItem(KEY);
      return v === 'light' || v === 'dark' ? v : null;
    } catch { return null; }   // storage blocked
  }

  let current = saved() ?? (system.matches ? 'dark' : 'light');

  function apply() {
    document.documentElement.setAttribute('data-theme', current);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', current === 'dark' ? '#0c0c0e' : '#f7f7f8');
    const button = document.getElementById('theme-toggle');
    if (button) {
      const label = current === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';
      button.setAttribute('aria-label', label);
      button.title = label;
    }
  }

  apply();

  system.addEventListener('change', (e) => {
    if (!saved()) { current = e.matches ? 'dark' : 'light'; apply(); }
  });

  document.addEventListener('DOMContentLoaded', () => {
    apply();
    document.getElementById('theme-toggle').addEventListener('click', () => {
      current = current === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem(KEY, current); } catch { /* storage blocked */ }
      apply();
    });
  });
})();
