/* ============================================
   NAPLANUJ PLES — úvodní stránka
   Jen dvě věci: text na šerpě (sezóna) a checklist.
   ============================================ */
(() => {
  // ---------- Šerpa: kolik zbývá do sezóny (hlavní sezóna leden–březen) ----------
  function seasonText() {
    const now = new Date();
    if (now.getMonth() <= 2) return `Plesová sezóna ${now.getFullYear()} právě běží`;
    const year = now.getFullYear() + 1;
    const days = Math.ceil((new Date(year, 0, 1) - now) / 86400000);
    const word = days === 1 ? 'den' : (days >= 2 && days <= 4 ? 'dny' : 'dní');
    return `Sezóna ${year} začíná za ${days} ${word}`;
  }

  // ---------- Checklist ----------
  const KEY = 'naplanujples-checklist';
  const MESSAGES = [
    'Začněte sálem, ten určuje termín.',
    'Dobrý začátek.',
    'Dobrý začátek.',
    'Rozjeté.',
    'Polovina je hotová.',
    'Víc než polovina.',
    'Už jen pár drobností.',
    'Poslední bod.',
    'Hotovo. Teď už jen tančit.'
  ];

  function initChecklist() {
    const list = document.getElementById('checklist-items');
    if (!list) return;
    const boxes = Array.from(list.querySelectorAll('input[type="checkbox"]'));
    const doneEl = document.getElementById('tally-done');
    const bars = Array.from(document.querySelectorAll('#tally-bar i'));
    const msg = document.getElementById('tally-msg');
    const reset = document.getElementById('checklist-reset');
    const stamp = document.getElementById('checklist-stamp');

    let local = [];
    try { local = JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { local = []; }
    let server = false;          // true = přihlášená třída, ukládá se do databáze
    let saveTimer;
    const checked = () => boxes.filter(b => b.checked).map(b => b.value);
    const apply = items => boxes.forEach(b => { b.checked = items.includes(b.value); });
    apply(local);

    function persist() {
      if (server) {
        clearTimeout(saveTimer);
        saveTimer = setTimeout(() => api('me.php?action=checklist', { items: checked() }).catch(e => toast(e.message)), 400);
      } else {
        try { localStorage.setItem(KEY, JSON.stringify(checked())); } catch (e) { /* private mode */ }
      }
    }

    function update(save = true) {
      const done = checked().length;
      doneEl.textContent = done;
      bars.forEach((bar, i) => bar.classList.toggle('on', i < done));
      msg.textContent = MESSAGES[done];
      reset.hidden = done === 0;
      stamp.hidden = done !== boxes.length;
      if (save) persist();
    }

    boxes.forEach(b => b.addEventListener('change', () => update()));
    reset.addEventListener('click', () => {
      boxes.forEach(b => { b.checked = false; });
      update();
      toast('Checklist je prázdný');
    });
    update(false);

    // Přihlášená třída: načíst z databáze (a jednou převzít, co si odškrtla nepřihlášená)
    api('me.php?action=checklist').then(({ items }) => {
      if (!Array.isArray(items)) return;
      server = true;
      if (!items.length && local.length) {
        api('me.php?action=checklist', { items: local }).catch(() => {});
        items = local;
      }
      try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ }
      apply(items);
      update(false);
      document.querySelector('#checklist .act-lead').textContent = 'Odškrtejte, co už je zařízené. Ukládá se do profilu vaší třídy.';
    }).catch(() => {});
  }

  // ---------- Fotka vzadu: prolíná se podle zastávky programu ----------
  // Prvky s data-bg="klíč" určují, která fotka má být vidět, když jsou uprostřed obrazovky.
  // Fotky se načítají až těsně předtím, než budou potřeba.
  function initBackdrop() {
    const imgs = new Map(Array.from(document.querySelectorAll('.backdrop img')).map(i => [i.dataset.key, i]));
    const markers = document.querySelectorAll('[data-bg]');
    if (!imgs.size || !markers.length || !('IntersectionObserver' in window)) return;

    const load = img => {
      if (img && img.dataset.src) {
        img.srcset = img.dataset.srcset || '';
        img.src = img.dataset.src;
        delete img.dataset.src;
      }
    };
    let current = 'hero';
    const show = key => {
      if (key === current || !imgs.has(key)) return;
      load(imgs.get(key));
      imgs.get(current)?.classList.remove('on');
      imgs.get(key).classList.add('on');
      current = key;
    };

    const preload = new IntersectionObserver(entries => entries.forEach(e => {
      if (e.isIntersecting) { load(imgs.get(e.target.dataset.bg)); preload.unobserve(e.target); }
    }), { rootMargin: '120% 0px' });

    // tenký pás uprostřed obrazovky = „teď“
    const active = new IntersectionObserver(entries => entries.forEach(e => {
      if (e.isIntersecting) show(e.target.dataset.bg);
    }), { rootMargin: '-48% 0px -48% 0px' });

    markers.forEach(m => { preload.observe(m); active.observe(m); });
  }

  document.addEventListener('DOMContentLoaded', () => {
    initBackdrop();
    const txt = seasonText();
    document.querySelectorAll('[data-season]').forEach(el => { el.textContent = txt; });
    initChecklist();
  });
})();
