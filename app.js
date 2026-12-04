/* ============================================
   NAPLANUJ PLES — sdílená logika
   Pohyb jen při změně stavu. Žádné knihovny.
   ============================================ */

const THEME_KEY = 'naplanujples-theme';
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- API ----------
// Demo režim (GitHub Pages nemá PHP): API se napodobí v prohlížeči přes demo-api.js.
// Zapne se na *.github.io nebo s ?demo v adrese (vypne ?demo=0).
const DEMO = (() => {
  const p = new URLSearchParams(location.search).get('demo');
  if (p !== null) { try { sessionStorage.setItem('naplanujples-demo', p === '0' ? '0' : '1'); } catch (e) { /* nic */ } }
  let v = null;
  try { v = sessionStorage.getItem('naplanujples-demo'); } catch (e) { /* nic */ }
  return v ? v === '1' : location.hostname.endsWith('github.io');
})();
let demoLoader = null;
function loadDemoApi() {
  if (!demoLoader) demoLoader = new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'demo-api.js';
    s.onload = resolve;
    s.onerror = () => reject(new Error('Demo se nepodařilo načíst.'));
    document.head.appendChild(s);
  });
  return demoLoader;
}

// Všechny požadavky jdou na api/*.php. Vlastní hlavička slouží jako ochrana proti CSRF.
async function api(path, body) {
  if (DEMO) { await loadDemoApi(); return window.demoApi(path, body); }
  const res = await fetch('api/' + path, {
    method: body === undefined ? 'GET' : 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'naplanujples' },
    body: body === undefined ? undefined : JSON.stringify(body),
    credentials: 'same-origin'
  });
  let data = {};
  try { data = await res.json(); } catch (e) { /* prázdná odpověď */ }
  if (!res.ok) {
    const err = new Error(data.error || 'Spojení se serverem se nepovedlo. Běží XAMPP?');
    err.status = res.status;
    throw err;
  }
  return data;
}

// Přihlášený uživatel (null = nepřihlášen). Načte se jednou pro stránku.
const ME = api('auth.php?action=me').then(d => d.user).catch(() => null);

/** Vyžaduje přihlášení (případně roli). Jinak přesměruje na přihlášení a vrátí se zpět. */
async function requireLogin(role) {
  const u = await ME;
  if (u && (!role || u.role === role)) return u;
  const here = location.pathname.split('/').pop() + location.search + location.hash;
  const roleParam = role === 'supplier' ? '&role=band' : '';
  location.replace(`login.html?next=${encodeURIComponent(here)}${roleParam}${u ? '&wrong=1' : ''}`);
  return new Promise(() => {});   // stránka se už nevykreslí
}

async function logout() {
  try { await api('auth.php?action=logout', {}); } catch (e) { /* i tak odhlásit */ }
  location.href = 'index.html';
}

/* Navigace podle přihlášení:
   data-auth="in" / "out"  — jen pro přihlášené / nepřihlášené
   data-role="student" / "supplier" — jen pro danou roli
   data-home — odkaz na „domov“ účtu (profil třídy / přehled dodavatele)
   data-user-name — vyplní jméno */
async function initAuthUI() {
  const u = await ME;
  const root = document.documentElement;
  root.classList.add(u ? 'auth-in' : 'auth-out');
  if (u) root.classList.add('role-' + u.role);
  document.querySelectorAll('[data-home]').forEach(a => { a.href = u && u.role === 'supplier' ? 'band.html' : 'profil.html'; });
  document.querySelectorAll('[data-my-profile]').forEach(a => { if (u && u.supplier) a.href = 'dodavatel.html?id=' + encodeURIComponent(u.supplier.slug); });
  document.querySelectorAll('[data-user-name]').forEach(el => { if (u) el.textContent = u.name; });
  document.querySelectorAll('[data-logout]').forEach(el => el.addEventListener('click', e => { e.preventDefault(); logout(); }));
}

// ---------- Motiv ----------
function isDark() {
  const t = document.documentElement.getAttribute('data-theme');
  return t === 'dark' || (!t && window.matchMedia('(prefers-color-scheme: dark)').matches);
}

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  try { localStorage.setItem(THEME_KEY, theme); } catch (e) { /* private mode */ }
  const btn = document.getElementById('theme-toggle');
  if (btn) btn.setAttribute('aria-label', theme === 'dark' ? 'Přepnout na světlý režim' : 'Přepnout na tmavý režim');
}

// Měkké prolnutí: nový režim se plynule vynoří přes starý (bez ostrých hran)
function toggleTheme() {
  const next = isDark() ? 'light' : 'dark';
  const root = document.documentElement;
  if (reduceMotion) { applyTheme(next); return; }

  if (document.startViewTransition) {
    root.classList.add('theme-switching');
    const vt = document.startViewTransition(() => applyTheme(next));
    vt.finished.finally(() => root.classList.remove('theme-switching'));
    return;
  }

  // Záloha (Firefox): barvy se přelijí přes CSS transition
  root.classList.add('theme-fade');
  applyTheme(next);
  setTimeout(() => root.classList.remove('theme-fade'), 650);
}

function initThemeToggle() {
  const btn = document.getElementById('theme-toggle');
  if (!btn) return;
  btn.addEventListener('click', toggleTheme);
  btn.setAttribute('aria-label', isDark() ? 'Přepnout na světlý režim' : 'Přepnout na tmavý režim');
}

// ---------- Navigace: průhledná, schová se při scrollu dolů ----------
function initNav() {
  const nav = document.querySelector('.navbar');
  if (!nav) return;
  let lastY = scrollY;
  let ticking = false;

  function update() {
    const y = Math.max(0, scrollY);
    const navH = nav.offsetHeight;
    // závoj, jakmile obsah začne jet pod navigací
    nav.classList.toggle('is-scrolled', y > 24);
    // schovat při scrollu dolů, ukázat při scrollu nahoru
    if (y > lastY + 4 && y > navH * 3) nav.classList.add('is-hidden');
    else if (y < lastY - 4 || y <= navH) nav.classList.remove('is-hidden');
    lastY = y;
    ticking = false;
  }

  addEventListener('scroll', () => {
    if (!ticking) { ticking = true; requestAnimationFrame(update); }
  }, { passive: true });
  update();
}

// ---------- Seznam dodavatelů: fotka vpravo podle aktivního řádku ----------
let rosterShow = () => {};
function initRoster() {
  if (initRoster.done) return;
  const panel = document.querySelector('.scene-photo');
  const rows = Array.from(document.querySelectorAll('.supplier'));
  if (!panel || !rows.length) return;
  initRoster.done = true;
  const imgs = new Map(Array.from(panel.querySelectorAll('img')).map(i => [i.dataset.key, i]));
  let current = null;

  const load = img => { if (img && img.dataset.src) { img.src = img.dataset.src; delete img.dataset.src; } };
  rosterShow = row => {
    if (!row) return;
    rows.forEach(r => r.classList.toggle('is-active', r === row));
    const key = row.dataset.photo;
    if (key === current) return;
    load(imgs.get(key));
    imgs.get(current)?.classList.remove('on');
    imgs.get(key)?.classList.add('on');
    current = key;
  };

  rows.forEach(r => r.addEventListener('pointerenter', () => rosterShow(r)));
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) rosterShow(e.target); }),
      { rootMargin: '-45% 0px -45% 0px' });
    rows.forEach(r => io.observe(r));
    // ostatní fotky dočíst, až je prohlížeč volný
    setTimeout(() => imgs.forEach(load), 1500);
  }
  rosterShow(rows[0]);
}

// ---------- Toast ----------
let toastTimer;
function toast(msg) {
  let el = document.querySelector('.toast');
  if (!el) {
    el = document.createElement('div');
    el.className = 'toast';
    el.setAttribute('role', 'status');
    el.setAttribute('aria-live', 'polite');
    document.body.appendChild(el);
  }
  el.textContent = msg;
  requestAnimationFrame(() => el.classList.add('show'));
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2400);
}

// ---------- Taby ----------
function switchTab(tabGroup, tabName) {
  document.querySelectorAll(`[data-tab-group="${tabGroup}"]`).forEach(t => {
    const on = t.dataset.tab === tabName;
    t.classList.toggle('active', on);
    t.setAttribute('aria-selected', on);
  });
  document.querySelectorAll(`[data-panel-group="${tabGroup}"]`).forEach(p => {
    p.style.display = p.dataset.panel === tabName ? '' : 'none';
  });
}
function switchAuthMode(mode) { switchTab('auth', mode); }

// ---------- Filtry dodavatelů (student.html) ----------
function toggleFilter(el) {
  el.classList.toggle('active');
  el.setAttribute('aria-pressed', el.classList.contains('active'));
  filterCompanies();
}

function filterCompanies() {
  const active = Array.from(document.querySelectorAll('.filter-tag.active')).map(t => t.dataset.category);
  const q = (document.getElementById('company-search')?.value || '').toLowerCase().trim();
  let shown = 0;

  document.querySelectorAll('[data-company]').forEach(card => {
    const text = (card.dataset.company + ' ' + card.textContent).toLowerCase();
    const ok = (active.length === 0 || active.includes(card.dataset.category)) && (!q || text.includes(q));
    card.style.display = ok ? '' : 'none';
    if (ok) shown++;
  });

  const count = document.getElementById('results-count');
  if (count) count.textContent = shown === 1 ? '1 výsledek' : (shown >= 2 && shown <= 4 ? `${shown} výsledky` : `${shown} výsledků`);
  const empty = document.getElementById('company-empty');
  if (empty) empty.hidden = shown !== 0;
  rosterShow(Array.from(document.querySelectorAll('.supplier')).find(r => r.style.display !== 'none'));
}

// Předvýběr kategorie z URL: student.html?kat=dj
function initFilterFromUrl() {
  const kat = new URLSearchParams(location.search).get('kat');
  if (!kat) return;
  const tag = document.querySelector(`.filter-tag[data-category="${CSS.escape(kat)}"]`);
  if (tag) { tag.classList.add('active'); tag.setAttribute('aria-pressed', 'true'); filterCompanies(); }
}

document.addEventListener('DOMContentLoaded', () => {
  initThemeToggle();
  initAuthUI();
  initNav();
  initRoster();
  initFilterFromUrl();
  initDemoBadge();
});

// Upozornění, že běží demo bez serveru (GitHub Pages)
function initDemoBadge() {
  if (!DEMO) return;
  const el = document.createElement('p');
  el.className = 'demo-badge';
  el.textContent = 'Demo: účty a zprávy se ukládají jen v tomto prohlížeči.';
  document.body.appendChild(el);
}
