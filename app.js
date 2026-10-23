/* ============================================
   NAPLANUJ PLES — Shared Application Logic
   ============================================ */

// ---------- Theme Management ----------
(function initTheme() {
  const saved = localStorage.getItem('naplanujples-theme');
  if (saved) {
    document.documentElement.setAttribute('data-theme', saved);
  }
})();

function toggleTheme() {
  const html = document.documentElement;
  const current = html.getAttribute('data-theme');
  const isDark = current === 'dark' ||
    (!current && window.matchMedia('(prefers-color-scheme: dark)').matches);

  const newTheme = isDark ? 'light' : 'dark';
  html.setAttribute('data-theme', newTheme);
  localStorage.setItem('naplanujples-theme', newTheme);
  updateThemeIcon();
}

function updateThemeIcon() {
  const html = document.documentElement;
  const theme = html.getAttribute('data-theme');
  const isDark = theme === 'dark' ||
    (!theme && window.matchMedia('(prefers-color-scheme: dark)').matches);

  const btn = document.getElementById('theme-toggle');
  if (!btn) return;

  btn.innerHTML = isDark
    ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/>
        <line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/>
        <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/>
        <line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/>
        <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
       </svg>`
    : `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
       </svg>`;
}

document.addEventListener('DOMContentLoaded', updateThemeIcon);

// ---------- Tab Switching ----------
function switchTab(tabGroup, tabName) {
  const tabs = document.querySelectorAll(`[data-tab-group="${tabGroup}"]`);
  const panels = document.querySelectorAll(`[data-panel-group="${tabGroup}"]`);

  tabs.forEach(t => t.classList.toggle('active', t.dataset.tab === tabName));
  panels.forEach(p => {
    p.style.display = p.dataset.panel === tabName ? '' : 'none';
  });
}

// ---------- Auth Form Switching ----------
function switchAuthMode(mode) {
  switchTab('auth', mode);
}

// ---------- Filter Tags ----------
function toggleFilter(el) {
  el.classList.toggle('active');
  filterCompanies();
}

function filterCompanies() {
  const activeFilters = Array.from(document.querySelectorAll('.filter-tag.active'))
    .map(t => t.dataset.category);
  const searchQuery = (document.getElementById('company-search')?.value || '').toLowerCase();
  const cards = document.querySelectorAll('[data-company]');

  cards.forEach((card, i) => {
    const category = card.dataset.category;
    const name = card.dataset.company.toLowerCase();
    const matchesFilter = activeFilters.length === 0 || activeFilters.includes(category);
    const matchesSearch = !searchQuery || name.includes(searchQuery);

    if (matchesFilter && matchesSearch) {
      card.style.display = '';
      card.style.animation = `slideIn 0.3s ease-out ${i * 0.05}s both`;
    } else {
      card.style.display = 'none';
    }
  });
}

// ---------- Staggered Load Animation ----------
document.addEventListener('DOMContentLoaded', () => {
  const animateItems = document.querySelectorAll('.animate-stagger');
  animateItems.forEach((item, i) => {
    item.style.animation = `slideIn 0.4s ease-out ${i * 0.08}s both`;
  });
});
