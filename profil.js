/* ============================================
   NAPLANUJ PLES — profil třídy (z databáze)
   ============================================ */
(async () => {
  const me = await requireLogin('student');
  const $ = id => document.getElementById(id);

  let data;
  try { data = await api('me.php'); } catch (e) { toast(e.message); return; }
  const c = data.class;

  // ---------- Ples ----------
  const F = { school: 'pf-skola', class_name: 'pf-trida', ball_date: 'pf-datum', venue: 'pf-sal', guests: 'pf-hoste', budget: 'pf-rozpocet' };
  Object.entries(F).forEach(([k, id]) => { $(id).value = c[k] ?? ''; });

  function header() {
    $('pf-title').textContent = [c.class_name, c.school].filter(Boolean).join(' · ') || 'Vaše třída';
    let txt = 'Doplňte datum plesu';
    if (c.ball_date) {
      const days = Math.ceil((new Date(c.ball_date + 'T18:00') - new Date()) / 86400000);
      if (days > 0) txt = `Do plesu zbývá ${days} ${days === 1 ? 'den' : (days <= 4 ? 'dny' : 'dní')}`;
      else txt = days === 0 ? 'Ples je dnes' : 'Ples už proběhl';
    }
    document.querySelectorAll('[data-countdown]').forEach(el => { el.textContent = txt; });
  }
  header();

  let timer;
  $('pf-form').addEventListener('input', () => {
    Object.entries(F).forEach(([k, id]) => { c[k] = $(id).value.trim(); });
    header();
    clearTimeout(timer);
    timer = setTimeout(async () => {
      try { await api('me.php?action=profile', c); toast('Uloženo'); }
      catch (e) { toast(e.message); }
    }, 700);
  });

  // ---------- Uložení dodavatelé ----------
  function renderFavs() {
    const favs = data.favorites, list = $('fav-list'), n = favs.length;
    $('fav-count').textContent = n === 1 ? '1 dodavatel' : (n >= 2 && n <= 4 ? `${n} dodavatelé` : `${n} dodavatelů`);
    list.innerHTML = '';
    if (!n) {
      list.innerHTML = '<li class="fav-empty">Zatím nic. Uložte si dodavatele tlačítkem „Uložit“ na jeho profilu.</li>';
      return;
    }
    favs.forEach(s => {
      const li = document.createElement('li');
      li.className = 'fav';
      li.innerHTML = `
        <div><a class="fav-name"></a><p class="fav-meta"></p></div>
        <div class="fav-actions"><a class="link-underline">Napsat</a><button type="button" class="link-underline">Odebrat</button></div>`;
      const name = li.querySelector('.fav-name');
      name.href = 'dodavatel.html?id=' + encodeURIComponent(s.slug);
      name.textContent = s.name;
      li.querySelector('.fav-meta').textContent = [s.type, s.city, s.price && `${s.price} ${s.unit}`].filter(Boolean).join(' · ');
      li.querySelector('.fav-actions a').href = 'zpravy.html?to=' + encodeURIComponent(s.slug);
      li.querySelector('button').addEventListener('click', async () => {
        try {
          await api('me.php?action=favorite', { slug: s.slug, on: false });
          data.favorites = data.favorites.filter(x => x.slug !== s.slug);
          renderFavs();
          toast(`${s.name} odebráno z uložených`);
        } catch (e) { toast(e.message); }
      });
      list.appendChild(li);
    });
  }
  renderFavs();

  // ---------- Checklist ----------
  const ITEMS = { sal: 'Sál a termín', hudba: 'Kapela nebo DJ', foto: 'Fotograf a video', vyzdoba: 'Výzdoba sálu',
                  catering: 'Catering a bar', vstupenky: 'Vstupenky a pozvánky', serpy: 'Šerpy a tombola', pulnocni: 'Půlnoční překvapení' };
  const done = data.checklist;
  $('pf-done').textContent = done.length;
  document.querySelectorAll('#pf-bar i').forEach((b, i) => b.classList.toggle('on', i < done.length));
  const todo = Object.keys(ITEMS).filter(k => !done.includes(k));
  $('pf-todo').innerHTML = '';
  (todo.length ? todo.map(k => ITEMS[k]) : ['Všechno hotovo. Teď už jen tančit.']).forEach(t => {
    const li = document.createElement('li'); li.textContent = t; $('pf-todo').appendChild(li);
  });

  // ---------- Účet ----------
  $('pf-jmeno').value = me.name;
  $('pf-email').value = me.email;
  $('pf-email').readOnly = true;
  let nameTimer;
  $('pf-jmeno').addEventListener('input', () => {
    clearTimeout(nameTimer);
    nameTimer = setTimeout(async () => {
      const name = $('pf-jmeno').value.trim();
      if (!name) return;
      try { await api('auth.php?action=update', { name }); toast('Jméno uloženo'); } catch (e) { toast(e.message); }
    }, 700);
  });

  const pw = $('pf-pw-form');
  $('pf-heslo').addEventListener('click', () => { pw.hidden = !pw.hidden; if (!pw.hidden) $('pf-pw-current').focus(); });
  pw.addEventListener('submit', async e => {
    e.preventDefault();
    const err = $('pf-pw-error');
    try {
      await api('auth.php?action=password', { current: $('pf-pw-current').value, new: $('pf-pw-new').value });
      pw.reset(); pw.hidden = true; err.hidden = true;
      toast('Heslo změněno');
    } catch (ex) { err.textContent = ex.message; err.hidden = false; }
  });
})();
