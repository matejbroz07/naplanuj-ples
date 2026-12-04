/* ============================================
   NAPLANUJ PLES — demo backend v prohlížeči
   Napodobuje api/*.php (stejné odpovědi), data drží v localStorage.
   Zapíná se v app.js na GitHub Pages (*.github.io) nebo s ?demo v adrese.
   Data vidí jen tento prohlížeč — slouží jen k ukázce.
   ============================================ */
(function () {
  const DB_KEY = 'naplanujples-demo-db';
  const SESSION_KEY = 'naplanujples-demo-uid';

  const CATEGORIES = {
    kapela:   ['Kapela', 'band'],
    dj:       ['DJ', 'dj'],
    fotograf: ['Fotograf & kameraman', 'photographer'],
    catering: ['Catering', 'catering'],
    dekorace: ['Dekorace & výzdoba', 'decoration'],
    prostor:  ['Pronájem prostor', 'venue'],
    jine:     ['Jiné služby', 'hero'],
  };
  const CHECKLIST_ITEMS = ['sal', 'hudba', 'foto', 'vyzdoba', 'catering', 'vstupenky', 'serpy', 'pulnocni'];

  // ---------- Úložiště ----------
  let memory = null;   // záloha, když localStorage nejde (anonymní okno)

  function load() {
    try { const raw = localStorage.getItem(DB_KEY); if (raw) return JSON.parse(raw); } catch (e) { /* nic */ }
    return memory;
  }
  function save(db) {
    memory = db;
    try { localStorage.setItem(DB_KEY, JSON.stringify(db)); } catch (e) { /* jen v paměti */ }
  }
  let memUid = null;
  function getUid() {
    try { const v = localStorage.getItem(SESSION_KEY); return v ? Number(v) : null; } catch (e) { return memUid; }
  }
  function setUid(id) {
    memUid = id;
    try { id ? localStorage.setItem(SESSION_KEY, String(id)) : localStorage.removeItem(SESSION_KEY); } catch (e) { /* nic */ }
  }

  let ready = null;
  function db() {
    if (!ready) {
      ready = (async () => {
        let d = load();
        if (d) return d;
        let seed = [];
        try { seed = await (await fetch('api/seed-suppliers.json')).json(); } catch (e) { /* bez ukázkových dodavatelů */ }
        d = {
          seq: 0, users: [], classes: {}, favorites: [], checklist: {}, conversations: [], messages: [],
          suppliers: seed.map((s, i) => ({ ...s, id: i + 1, user_id: null, rating: s.rating ?? null, reviews: s.reviews || 0 })),
        };
        d.seq = d.suppliers.length;
        save(d);
        return d;
      })();
    }
    return ready.then(() => load() || memory);
  }
  const nextId = d => ++d.seq;
  const now = () => new Date().toISOString();

  // ---------- Pomocné ----------
  function fail(message, status = 400) {
    const e = new Error(message);
    e.status = status;
    throw e;
  }
  const str = (o, k, max = 255) => String(o[k] ?? '').trim().slice(0, max);

  async function hash(pw) {
    try {
      const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('naplanujples:' + pw));
      return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
    } catch (e) { return 'plain:' + pw; }   // http bez crypto.subtle
  }

  function slugify(text) {
    const map = { á:'a',č:'c',ď:'d',é:'e',ě:'e',í:'i',ň:'n',ó:'o',ř:'r',š:'s',ť:'t',ú:'u',ů:'u',ý:'y',ž:'z',ä:'a',ö:'o',ü:'u',ľ:'l',ĺ:'l',ŕ:'r',ô:'o' };
    const t = text.toLowerCase().replace(/./g, c => map[c] || c).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    return t || 'dodavatel';
  }

  const currentUser = d => d.users.find(u => u.id === getUid()) || null;
  function requireUser(d, role) {
    const u = currentUser(d);
    if (!u) fail('Pro tuto akci se přihlaste.', 401);
    if (role && u.role !== role) fail('Tato akce není pro váš typ účtu.', 403);
    return u;
  }
  const supplierOf = (d, uid) => d.suppliers.find(s => s.user_id === uid) || null;

  function supplierPublic(s) {
    return {
      slug: s.slug, name: s.name, type: s.type, category: s.category, city: s.city || '', photo: s.photo,
      verified: !!s.verified, price: s.price || '', unit: s.unit || '',
      rating: s.rating != null ? String(s.rating) : null, reviews: s.reviews || 0, about: s.about || null,
      packages: s.packages || [], testimonials: s.testimonials || [],
    };
  }

  function mePayload(d) {
    const u = currentUser(d);
    if (!u) return { user: null };
    const out = { id: u.id, role: u.role, name: u.name, email: u.email };
    if (u.role === 'supplier') {
      const s = supplierOf(d, u.id);
      out.supplier = s ? { slug: s.slug, name: s.name } : null;
    }
    return { user: out };
  }

  // ---------- auth.php ----------
  async function auth(d, action, body) {
    switch (action || 'me') {
      case 'me': return mePayload(d);

      case 'register': {
        const role = body.role || '';
        const name = str(body, 'name', 120);
        const email = str(body, 'email', 190).toLowerCase();
        const password = String(body.password ?? '');
        if (!['student', 'supplier'].includes(role)) fail('Vyberte, jestli jste student, nebo dodavatel.');
        if (!name) fail('Vyplňte celé jméno.');
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail('Zadejte platný e-mail.');
        if (password.length < 8) fail('Heslo musí mít alespoň 8 znaků.');
        if (password.length > 200) fail('Heslo je příliš dlouhé.');
        let school, className, company, category;
        if (role === 'student') {
          school = str(body, 'school', 160); className = str(body, 'class_name', 40);
          if (!school || !className) fail('Vyplňte název školy a třídu.');
        } else {
          company = str(body, 'company', 120); category = body.category || '';
          if (!company) fail('Vyplňte název firmy nebo kapely.');
          if (!CATEGORIES[category]) fail('Vyberte kategorii.');
        }
        if (d.users.some(u => u.email === email)) fail('Tento e-mail už je registrovaný. Zkuste se přihlásit.', 409);

        const uid = nextId(d);
        d.users.push({ id: uid, role, name, email, pw: await hash(password), created_at: now() });
        if (role === 'student') {
          d.classes[uid] = { school, class_name: className, ball_date: null, venue: '', guests: null, budget: null };
        } else {
          const [typeLabel, photo] = CATEGORIES[category];
          const base = slugify(company);
          let slug = base;
          for (let i = 2; d.suppliers.some(s => s.slug === slug); i++) slug = `${base}-${i}`;
          d.suppliers.push({ id: nextId(d), user_id: uid, slug, name: company, type: typeLabel, category, photo,
            city: '', verified: false, price: '', unit: '', rating: null, reviews: 0, about: null, packages: [], testimonials: [] });
        }
        setUid(uid);
        return mePayload(d);
      }

      case 'login': {
        const email = str(body, 'email', 190).toLowerCase();
        const u = d.users.find(x => x.email === email);
        if (!u || u.pw !== await hash(String(body.password ?? ''))) fail('Nesprávný e-mail nebo heslo.', 401);
        setUid(u.id);
        return mePayload(d);
      }

      case 'logout': setUid(null); return { user: null };

      case 'update': {
        const u = requireUser(d);
        const name = str(body, 'name', 120);
        if (!name) fail('Jméno nesmí být prázdné.');
        u.name = name;
        return { ok: true };
      }

      case 'password': {
        const u = requireUser(d);
        if (u.pw !== await hash(String(body.current ?? ''))) fail('Současné heslo nesouhlasí.');
        const nw = String(body.new ?? '');
        if (nw.length < 8) fail('Nové heslo musí mít alespoň 8 znaků.');
        u.pw = await hash(nw);
        return { ok: true };
      }
    }
    fail('Neznámá akce.', 404);
  }

  // ---------- suppliers.php ----------
  function suppliers(d, q, body) {
    if (q.get('action') === 'update') {
      const u = requireUser(d, 'supplier');
      const s = supplierOf(d, u.id);
      if (!s) fail('Profil dodavatele nebyl nalezen.', 404);
      const name = str(body, 'name', 120);
      if (!name) fail('Název nesmí být prázdný.');
      const packages = [];
      (Array.isArray(body.packages) ? body.packages : []).slice(0, 8).forEach(p => {
        const pn = String(p.name ?? '').trim().slice(0, 80);
        if (!pn) return;
        packages.push({ name: pn, detail: String(p.detail ?? '').trim().slice(0, 240), price: String(p.price ?? '').trim().slice(0, 60) || 'na dotaz' });
      });
      Object.assign(s, { name, city: str(body, 'city', 80), price: str(body, 'price', 60), unit: str(body, 'unit', 40), about: str(body, 'about', 2000), packages });
      return { ok: true };
    }
    if (q.has('slug')) {
      const s = d.suppliers.find(x => x.slug === q.get('slug'));
      if (!s) fail('Dodavatel nebyl nalezen.', 404);
      const u = currentUser(d);
      const out = supplierPublic(s);
      out.is_owner = !!u && s.user_id === u.id;
      out.is_favorite = !!u && u.role === 'student' && d.favorites.some(f => f.user_id === u.id && f.supplier_id === s.id);
      return { supplier: out };
    }
    const list = [...d.suppliers].sort((a, b) => (b.verified - a.verified) || (b.reviews - a.reviews) || a.name.localeCompare(b.name, 'cs'));
    return { suppliers: list.map(supplierPublic) };
  }

  // ---------- me.php ----------
  function me(d, q, body, isPost) {
    const action = q.get('action') || '';
    if (action === 'checklist' && !isPost) {
      const u = currentUser(d);
      if (!u || u.role !== 'student') return { items: null };
      return { items: d.checklist[u.id] || [] };
    }
    const u = requireUser(d, 'student');
    switch (action) {
      case '':
        return {
          class: d.classes[u.id] || { school: '', class_name: '', ball_date: null, venue: '', guests: null, budget: null },
          favorites: d.favorites.filter(f => f.user_id === u.id)
            .map(f => d.suppliers.find(s => s.id === f.supplier_id)).filter(Boolean).map(supplierPublic),
          checklist: d.checklist[u.id] || [],
        };
      case 'profile': {
        const date = str(body, 'ball_date', 10);
        if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) fail('Neplatné datum.');
        const num = k => (body[k] ?? '') === '' ? null : Math.max(0, Math.min(100000000, parseInt(body[k], 10) || 0));
        d.classes[u.id] = { school: str(body, 'school', 160), class_name: str(body, 'class_name', 40), ball_date: date || null,
          venue: str(body, 'venue', 160), guests: num('guests'), budget: num('budget') };
        return { ok: true };
      }
      case 'favorite': {
        const s = d.suppliers.find(x => x.slug === str(body, 'slug', 80));
        if (!s) fail('Dodavatel nebyl nalezen.', 404);
        d.favorites = d.favorites.filter(f => !(f.user_id === u.id && f.supplier_id === s.id));
        if (body.on) d.favorites.push({ user_id: u.id, supplier_id: s.id, created_at: now() });
        return { ok: true, on: !!body.on };
      }
      case 'checklist': {
        const items = CHECKLIST_ITEMS.filter(i => (body.items || []).includes(i));
        d.checklist[u.id] = items;
        return { items };
      }
    }
    fail('Neznámá akce.', 404);
  }

  // ---------- messages.php ----------
  function convFor(d, id, u, mySupplier) {
    const c = d.conversations.find(x => x.id === id);
    const ok = c && (u.role === 'student' ? c.student_id === u.id : mySupplier && c.supplier_id === mySupplier.id);
    if (!ok) fail('Konverzace nebyla nalezena.', 404);
    return c;
  }
  const msgOut = (m, uid) => ({ id: m.id, me: m.sender_id === uid, body: m.body, at: m.created_at, read: m.read_at !== null });
  const lastMsg = (d, cid) => d.messages.filter(m => m.conversation_id === cid).pop() || null;
  const unreadIn = (d, cid, uid) => d.messages.filter(m => m.conversation_id === cid && m.sender_id !== uid && !m.read_at).length;

  // Ukázkoví dodavatelé nemají účet — v demu odpoví automaticky, aby šly zprávy vyzkoušet.
  const pendingReplies = new Set();
  function scheduleAutoReply(c, s) {
    if (!s || s.user_id || pendingReplies.has(c.id)) return;
    const already = (load() || memory).messages.some(m => m.conversation_id === c.id && m.sender_id === -s.id);
    if (already) return;
    pendingReplies.add(c.id);
    setTimeout(async () => {
      const d = await db();
      d.messages.push({ id: nextId(d), conversation_id: c.id, sender_id: -s.id,
        body: `Dobrý den, děkujeme za poptávku! Ozveme se s nabídkou co nejdříve. — ${s.name}\n\n(Automatická odpověď: toto je demo, ukázkový dodavatel je smyšlený.)`,
        created_at: now(), read_at: null });
      d.messages.filter(m => m.conversation_id === c.id && m.sender_id === c.student_id).forEach(m => { m.read_at = m.read_at || now(); });
      save(d);
    }, 2500);
  }

  function messages(d, q, body) {
    const u = requireUser(d);
    const isStudent = u.role === 'student';
    const mySupplier = isStudent ? null : supplierOf(d, u.id);
    const action = q.get('action') || '';

    if (action === 'start') {
      if (!isStudent) fail('Konverzaci zakládá třída.', 403);
      const s = d.suppliers.find(x => x.slug === str(body, 'slug', 80));
      if (!s) fail('Dodavatel nebyl nalezen.', 404);
      let c = d.conversations.find(x => x.student_id === u.id && x.supplier_id === s.id);
      if (!c) { c = { id: nextId(d), student_id: u.id, supplier_id: s.id, created_at: now() }; d.conversations.push(c); }
      return { id: c.id };
    }

    if (action === 'send') {
      const c = convFor(d, Number(body.conversation_id) || 0, u, mySupplier);
      const text = String(body.body ?? '').trim();
      if (!text) fail('Zpráva je prázdná.');
      if (text.length > 4000) fail('Zpráva je příliš dlouhá (max. 4000 znaků).');
      const m = { id: nextId(d), conversation_id: c.id, sender_id: u.id, body: text, created_at: now(), read_at: null };
      d.messages.push(m);
      if (isStudent) scheduleAutoReply(c, d.suppliers.find(s => s.id === c.supplier_id));
      return { message: msgOut(m, u.id) };
    }

    if (q.has('id')) {
      const c = convFor(d, Number(q.get('id')), u, mySupplier);
      d.messages.forEach(m => { if (m.conversation_id === c.id && m.sender_id !== u.id && !m.read_at) m.read_at = now(); });
      const after = Number(q.get('after')) || 0;
      const list = d.messages.filter(m => m.conversation_id === c.id && m.id > after).map(m => msgOut(m, u.id));
      const seen = d.messages.filter(m => m.conversation_id === c.id && m.sender_id === u.id && m.read_at).map(m => m.id);
      return { messages: list, seen_up_to: seen.length ? Math.max(...seen) : 0 };
    }

    let rows;
    if (isStudent) {
      rows = d.conversations.filter(c => c.student_id === u.id).map(c => {
        const s = d.suppliers.find(x => x.id === c.supplier_id) || {};
        return { c, slug: s.slug, name: s.name, type: s.type, city: s.city, photo: s.photo };
      });
    } else {
      if (!mySupplier) return { conversations: [] };
      rows = d.conversations.filter(c => c.supplier_id === mySupplier.id).map(c => {
        const cl = d.classes[c.student_id] || {};
        const st = d.users.find(x => x.id === c.student_id) || {};
        return { c, slug: null, name: [cl.class_name, cl.school].filter(Boolean).join(' · '), type: 'Maturitní třída', city: st.name, photo: 'hero' };
      });
    }
    const conversations = rows.map(r => {
      const lm = lastMsg(d, r.c.id);
      return {
        id: r.c.id, slug: r.slug, name: r.name || 'Maturitní třída',
        meta: (r.type || '') + (r.city ? ' · ' + r.city : ''), photo: r.photo,
        last: lm ? lm.body : null, last_me: !!lm && lm.sender_id === u.id, last_at: lm ? lm.created_at : null,
        unread: unreadIn(d, r.c.id, u.id), _sort: lm ? lm.created_at : r.c.created_at,
      };
    }).sort((a, b) => b._sort.localeCompare(a._sort));
    conversations.forEach(c => delete c._sort);
    return { role: u.role, conversations };
  }

  // ---------- dashboard.php ----------
  function dashboard(d) {
    const u = requireUser(d, 'supplier');
    const s = supplierOf(d, u.id);
    if (!s) fail('Profil dodavatele nebyl nalezen.', 404);
    const convs = d.conversations.filter(c => c.supplier_id === s.id);
    const weekAgo = new Date(Date.now() - 7 * 864e5).toISOString();
    const missing = [];
    if (!s.city) missing.push('město');
    if (!s.price) missing.push('cenu');
    if (!s.about) missing.push('popis');
    if (!(s.packages || []).length) missing.push('nabídku');
    const latest = convs.map(c => ({ c, lm: lastMsg(d, c.id) }))
      .sort((a, b) => (b.lm ? b.lm.created_at : b.c.created_at).localeCompare(a.lm ? a.lm.created_at : a.c.created_at))
      .slice(0, 6);
    return {
      supplier: supplierPublic(s),
      stats: {
        inquiries: convs.length,
        unread: convs.reduce((n, c) => n + unreadIn(d, c.id, u.id), 0),
        saved: d.favorites.filter(f => f.supplier_id === s.id).length,
        week: convs.filter(c => c.created_at >= weekAgo).length,
      },
      missing,
      inquiries: latest.map(({ c, lm }) => {
        const cl = d.classes[c.student_id] || {};
        const st = d.users.find(x => x.id === c.student_id) || {};
        return {
          id: c.id,
          name: ((cl.class_name ? cl.class_name + ', ' : '') + (cl.school || '')).trim() || 'Maturitní třída',
          contact: st.name, ball_date: cl.ball_date || null, venue: cl.venue || '', guests: cl.guests ?? null,
          last: lm ? lm.body : null, last_at: lm ? lm.created_at : null, unread: unreadIn(d, c.id, u.id),
        };
      }),
    };
  }

  // ---------- Vstup ----------
  window.demoApi = async function (path, body) {
    const d = await db();
    const [file, qs] = path.split('?');
    const q = new URLSearchParams(qs || '');
    const isPost = body !== undefined;
    const b = body || {};
    let out;
    switch (file) {
      case 'auth.php': out = await auth(d, q.get('action'), b); break;
      case 'suppliers.php': out = suppliers(d, q, b); break;
      case 'me.php': out = me(d, q, b, isPost); break;
      case 'messages.php': out = messages(d, q, b); break;
      case 'dashboard.php': out = dashboard(d); break;
      default: fail('Neznámá adresa.', 404);
    }
    if (isPost || file === 'messages.php') save(d);   // čtení zpráv mění stav „přečteno“
    return JSON.parse(JSON.stringify(out));
  };
})();
