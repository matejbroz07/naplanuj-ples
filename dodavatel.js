/* ============================================
   NAPLANUJ PLES — profil dodavatele (z databáze)
   dodavatel.html?id=slug
   ============================================ */
(async () => {
  const $ = id => document.getElementById(id);
  const slug = new URLSearchParams(location.search).get('id') || '';
  const here = 'dodavatel.html?id=' + encodeURIComponent(slug);
  const toLogin = () => { location.href = 'login.html?next=' + encodeURIComponent(here); };

  let s;
  try {
    ({ supplier: s } = await api('suppliers.php?slug=' + encodeURIComponent(slug)));
  } catch (e) {
    $('sp-name').textContent = 'Dodavatel nenalezen';
    $('sp-meta').textContent = e.message;
    document.querySelectorAll('.page-hero .poster-actions, .sp-price, main .roster-list').forEach(el => { el.hidden = true; });
    return;
  }
  const me = await ME;

  function render() {
    document.title = `${s.name} — Naplanuj ples`;
    $('sp-name').textContent = s.name;
    const meta = $('sp-meta');
    meta.textContent = [s.type, s.city].filter(Boolean).join(' · ');
    if (s.verified) {
      const ok = document.createElement('span');
      ok.className = 'supplier-ok';
      ok.textContent = 'Ověřeno';
      meta.appendChild(ok);
    }
    $('sp-price').textContent = s.price || 'Cena na dotaz';
    $('sp-unit').textContent = s.price ? s.unit : '';
    $('sp-rating').textContent = s.rating ? `★ ${s.rating} (${s.reviews} hodnocení)` : 'Zatím bez hodnocení';
    $('sp-photo').src = `images/opt/${s.photo}-1024.webp`;
    $('sp-sash').innerHTML = '';
    for (let i = 0; i < 4; i++) {
      [s.type, s.city, 'Maturitní ples 2027'].filter(Boolean).forEach(t => {
        const span = document.createElement('span'); span.textContent = t; $('sp-sash').appendChild(span);
      });
    }
    $('sp-about').textContent = s.about || 'Dodavatel zatím nedoplnil popis.';

    const offers = $('sp-offers');
    offers.innerHTML = '';
    if (!s.packages.length) offers.innerHTML = '<li class="offer offer-empty">Nabídka zatím není doplněná. Cenu zjistíte v poptávce.</li>';
    s.packages.forEach(p => {
      const li = document.createElement('li');
      li.className = 'offer';
      li.innerHTML = '<div><h3 class="offer-name"></h3><p class="offer-detail"></p></div><p class="offer-price"></p>';
      li.querySelector('.offer-name').textContent = p.name;
      li.querySelector('.offer-detail').textContent = p.detail;
      li.querySelector('.offer-price').textContent = p.price;
      offers.appendChild(li);
    });

    $('sp-reviews-count').textContent = s.rating ? `★ ${s.rating} · ${s.reviews} hodnocení` : '';
    const quotes = $('sp-quotes');
    quotes.innerHTML = '';
    if (!s.testimonials.length) quotes.innerHTML = '<li class="quote"><p>Zatím žádná hodnocení.</p></li>';
    s.testimonials.forEach(t => {
      const li = document.createElement('li');
      li.className = 'quote';
      li.innerHTML = '<blockquote></blockquote><p></p>';
      li.querySelector('blockquote').textContent = `„${t.text}“`;
      li.querySelector('p').textContent = t.who;
      quotes.appendChild(li);
    });
  }
  render();

  // ---------- Poptat / Uložit (třída) ----------
  const ask = e => {
    e.preventDefault();
    if (!me) return toLogin();
    location.href = 'zpravy.html?to=' + encodeURIComponent(s.slug);
  };
  ['sp-ask', 'sp-ask2'].forEach(id => $(id).addEventListener('click', ask));

  const fav = $('sp-fav');
  let isFav = s.is_favorite;
  const syncFav = () => { fav.setAttribute('aria-pressed', isFav); fav.textContent = isFav ? 'Uloženo ✓' : 'Uložit'; };
  syncFav();
  fav.addEventListener('click', async () => {
    if (!me) return toLogin();
    try {
      await api('me.php?action=favorite', { slug: s.slug, on: !isFav });
      isFav = !isFav;
      syncFav();
      toast(isFav ? 'Uloženo do profilu třídy' : 'Odebráno z uložených');
    } catch (e) { toast(e.message); }
  });

  // Dodavatel si nepoptává sám sebe ani cizí dodavatele
  if (me && me.role === 'supplier') {
    fav.hidden = true;
    ['sp-ask', 'sp-ask2'].forEach(id => { $(id).hidden = true; });
    document.querySelector('.sp-cta').hidden = true;
  }

  // ---------- Úprava vlastního profilu ----------
  if (!s.is_owner) return;
  const editor = $('upravit'), edit = $('sp-edit'), list = $('ed-packages');
  edit.hidden = false;

  function pkgRow(p = { name: '', detail: '', price: '' }) {
    const li = document.createElement('li');
    li.className = 'ed-pkg';
    li.innerHTML = `
      <input class="form-input" data-k="name" maxlength="80" placeholder="Název, např. Celý ples" aria-label="Název položky">
      <input class="form-input" data-k="detail" maxlength="240" placeholder="Co obsahuje" aria-label="Popis položky">
      <input class="form-input" data-k="price" maxlength="60" placeholder="Cena / na dotaz" aria-label="Cena položky">
      <button type="button" class="link-underline" aria-label="Odebrat položku">Odebrat</button>`;
    li.querySelectorAll('input').forEach(i => { i.value = p[i.dataset.k] || ''; });
    li.querySelector('button').addEventListener('click', () => li.remove());
    list.appendChild(li);
  }

  function openEditor() {
    $('ed-name').value = s.name;
    $('ed-city').value = s.city;
    $('ed-price').value = s.price;
    $('ed-unit').value = s.unit;
    $('ed-about').value = s.about || '';
    list.innerHTML = '';
    (s.packages.length ? s.packages : [undefined]).forEach(p => pkgRow(p));
    editor.hidden = false;
    editor.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    $('ed-name').focus({ preventScroll: true });
  }
  edit.addEventListener('click', e => { e.preventDefault(); openEditor(); });
  $('ed-add').addEventListener('click', () => pkgRow());
  $('ed-cancel').addEventListener('click', e => { e.preventDefault(); editor.hidden = true; });
  if (location.hash === '#upravit' || new URLSearchParams(location.search).get('upravit')) openEditor();

  $('sp-form').addEventListener('submit', async e => {
    e.preventDefault();
    const err = $('sp-error'), btn = $('ed-save');
    const body = {
      name: $('ed-name').value.trim(),
      city: $('ed-city').value.trim(),
      price: $('ed-price').value.trim(),
      unit: $('ed-unit').value.trim(),
      about: $('ed-about').value.trim(),
      packages: Array.from(list.children).map(li => {
        const o = {};
        li.querySelectorAll('input').forEach(i => { o[i.dataset.k] = i.value.trim(); });
        return o;
      }).filter(p => p.name)
    };
    if (!body.name) { err.textContent = 'Název nesmí být prázdný.'; err.hidden = false; return; }
    btn.disabled = true;
    try {
      await api('suppliers.php?action=update', body);
      ({ supplier: s } = await api('suppliers.php?slug=' + encodeURIComponent(slug)));
      render();
      editor.hidden = true;
      err.hidden = true;
      toast('Profil uložen');
      scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    } catch (ex) {
      err.textContent = ex.message; err.hidden = false;
    } finally { btn.disabled = false; }
  });
})();
