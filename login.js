/* ============================================
   NAPLANUJ PLES — přihlášení a registrace
   ============================================ */
(() => {
  const $ = id => document.getElementById(id);
  const params = new URLSearchParams(location.search);

  // Návrat po přihlášení — jen na vlastní stránky (ochrana proti open redirect)
  const nextRaw = params.get('next') || '';
  const next = /^[a-z]+\.html(\?[\w=&%.-]*)?(#[\w-]*)?$/.test(nextRaw) ? nextRaw : '';
  const homeFor = u => (u.role === 'supplier' ? 'band.html' : 'profil.html');
  const go = u => { location.href = next || homeFor(u); };

  // Výchozí záložka podle odkazu
  if (params.get('role') === 'band') { switchTab('auth', 'register'); switchTab('role', 'band'); }
  else if (params.get('role') === 'student' || location.hash === '#register') switchTab('auth', 'register');

  function showError(el, msg) { el.textContent = msg; el.hidden = !msg; }
  function busy(btn, on, label) {
    btn.disabled = on;
    if (on) { btn.dataset.label = btn.textContent; btn.textContent = label; }
    else if (btn.dataset.label) btn.textContent = btn.dataset.label;
  }

  // Už přihlášený → rovnou dál (pokud nepřišel kvůli špatné roli)
  ME.then(u => {
    if (!u) return;
    if (params.get('wrong')) {
      showError($('login-error'), 'Tato stránka je pro jiný typ účtu. Přihlaste se jiným účtem.');
      return;
    }
    go(u);
  });

  // ---------- Přihlášení ----------
  $('login-form').addEventListener('submit', async e => {
    e.preventDefault();
    const err = $('login-error'), btn = $('login-submit');
    const email = $('login-email').value.trim(), password = $('login-password').value;
    if (!email || !password) return showError(err, 'Vyplňte e-mail a heslo.');
    showError(err, '');
    busy(btn, true, 'Přihlašuji…');
    try {
      const { user } = await api('auth.php?action=login', { email, password, remember: $('login-remember').checked });
      go(user);
    } catch (ex) {
      showError(err, ex.message);
      busy(btn, false);
      $('login-password').select();
    }
  });

  // ---------- Registrace ----------
  $('register-form').addEventListener('submit', async e => {
    e.preventDefault();
    const err = $('register-error'), btn = $('register-submit');
    const isStudent = $('role-tab-student').classList.contains('active');
    const body = {
      role: isStudent ? 'student' : 'supplier',
      name: $('reg-name').value.trim(),
      email: $('reg-email').value.trim(),
      password: $('reg-password').value
    };
    if (isStudent) Object.assign(body, { school: $('reg-school').value.trim(), class_name: $('reg-class').value.trim() });
    else Object.assign(body, { company: $('reg-company-name').value.trim(), category: $('reg-category').value });

    // rychlá kontrola v prohlížeči (server kontroluje znovu)
    let msg = '';
    if (isStudent && (!body.school || !body.class_name)) msg = 'Vyplňte název školy a třídu.';
    else if (!isStudent && !body.company) msg = 'Vyplňte název firmy nebo kapely.';
    else if (!isStudent && !body.category) msg = 'Vyberte kategorii.';
    else if (!body.name) msg = 'Vyplňte celé jméno.';
    else if (!/^\S+@\S+\.\S+$/.test(body.email)) msg = 'Zadejte platný e-mail.';
    else if (body.password.length < 8) msg = 'Heslo musí mít alespoň 8 znaků.';
    if (msg) return showError(err, msg);

    showError(err, '');
    busy(btn, true, 'Vytvářím účet…');
    try {
      const { user } = await api('auth.php?action=register', body);
      go(user);
    } catch (ex) {
      showError(err, ex.message);
      busy(btn, false);
    }
  });
})();
