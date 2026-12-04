/* ============================================
   NAPLANUJ PLES — Zprávy (Messenger styl, z databáze)
   zpravy.html?to=slug  → otevře/založí konverzaci s dodavatelem (třída)
   zpravy.html?c=ID     → otevře konkrétní konverzaci
   ============================================ */
(async () => {
  const me = await requireLogin();
  const $ = id => document.getElementById(id);
  const app = $('inbox'), list = $('conv-list'), msgsEl = $('thread-msgs'), scroller = $('chat-scroll');
  const form = $('composer'), input = $('composer-text'), send = $('composer-send');
  const params = new URLSearchParams(location.search);

  let convs = [];
  let current = null;        // objekt konverzace
  let messages = [];         // zprávy otevřené konverzace
  let seenUpTo = 0;
  let pollTimer = null;

  // ---------- Pomocné ----------
  const pad = n => String(n).padStart(2, '0');
  const sameDay = (a, b) => a.toDateString() === b.toDateString();
  function dayLabel(d) {
    const now = new Date(), y = new Date(now); y.setDate(now.getDate() - 1);
    const t = `${d.getHours()}:${pad(d.getMinutes())}`;
    if (sameDay(d, now)) return `Dnes ${t}`;
    if (sameDay(d, y)) return `Včera ${t}`;
    return `${d.getDate()}. ${d.getMonth() + 1}. ${t}`;
  }
  function shortTime(iso) {
    if (!iso) return '';
    const d = new Date(iso), now = new Date();
    const mins = Math.round((now - d) / 60000);
    if (mins < 1) return 'teď';
    if (mins < 60) return `${mins} min`;
    if (sameDay(d, now)) return `${d.getHours()}:${pad(d.getMinutes())}`;
    const days = Math.round((now - d) / 86400000);
    return days < 7 ? `${Math.max(days, 1)} d` : `${d.getDate()}. ${d.getMonth() + 1}.`;
  }

  /** Avatar: fotka dodavatele, nebo označení třídy (např. 4.A). */
  function avatar(el, c) {
    el.innerHTML = '';
    if (c.slug) {
      const img = document.createElement('img');
      img.src = `images/opt/${c.photo}-640.webp`;
      img.alt = '';
      img.loading = 'lazy';
      el.appendChild(img);
    } else {
      const m = (c.name || '').match(/^\S{1,4}/);
      el.textContent = m ? m[0] : 'T';
    }
  }

  // ---------- Seznam konverzací ----------
  function renderList() {
    const q = $('conv-search').value.trim().toLowerCase();
    list.innerHTML = '';
    const shown = convs.filter(c => !q || c.name.toLowerCase().includes(q));
    if (!convs.length) {
      list.innerHTML = `<li class="conv-none">Zatím žádné konverzace.${me.role === 'student' ? ' Pošlete poptávku z profilu dodavatele.' : ' Poptávky od tříd se objeví tady.'}</li>`;
      return;
    }
    shown.forEach(c => {
      const li = document.createElement('li');
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'conv' + (current && c.id === current.id ? ' is-active' : '') + (c.unread ? ' is-unread' : '');
      b.innerHTML = '<span class="avatar avatar--lg"></span><span class="conv-text"><span class="conv-name"></span><span class="conv-last"><span class="conv-snippet"></span><span class="conv-time"></span></span></span>';
      avatar(b.querySelector('.avatar'), c);
      b.querySelector('.conv-name').textContent = c.name;
      b.querySelector('.conv-snippet').textContent = c.last ? (c.last_me ? 'Vy: ' : '') + c.last : 'Nová konverzace';
      b.querySelector('.conv-time').textContent = c.last_at ? ' · ' + shortTime(c.last_at) : '';
      if (c.unread) b.setAttribute('aria-label', `${c.name}, nepřečtené zprávy: ${c.unread}`);
      b.addEventListener('click', () => open(c.id));
      li.appendChild(b);
      list.appendChild(li);
    });
  }
  $('conv-search').addEventListener('input', renderList);

  async function loadList() {
    const data = await api('messages.php');
    convs = data.conversations;
    renderList();
  }

  // ---------- Vlákno ----------
  function renderThread() {
    msgsEl.innerHTML = '';
    $('chat-empty').hidden = !!current;
    if (!current) return;

    if (!messages.length) {
      const li = document.createElement('li');
      li.className = 'msg-hint';
      li.textContent = me.role === 'student'
        ? 'Začněte konverzaci. Poptávku jsme předvyplnili podle profilu třídy.'
        : 'Zatím žádné zprávy.';
      msgsEl.appendChild(li);
    }

    let lastMine = 0;
    messages.forEach(m => { if (m.me) lastMine = m.id; });

    messages.forEach((m, i) => {
      const d = new Date(m.at);
      const prev = messages[i - 1], next = messages[i + 1];
      const gapBefore = !prev || (d - new Date(prev.at)) > 30 * 60000;
      if (gapBefore) {
        const sep = document.createElement('li');
        sep.className = 'msg-sep';
        sep.textContent = dayLabel(d);
        msgsEl.appendChild(sep);
      }
      // skupiny: stejný odesílatel do 5 minut
      const joinPrev = prev && prev.me === m.me && !gapBefore && (d - new Date(prev.at)) < 5 * 60000;
      const joinNext = next && next.me === m.me && (new Date(next.at) - d) < 5 * 60000 && (new Date(next.at) - d) <= 30 * 60000;

      const li = document.createElement('li');
      li.className = `msg ${m.me ? 'me' : 'them'}${joinPrev ? ' join-prev' : ''}${joinNext ? ' join-next' : ''}`;
      if (!m.me) {
        const av = document.createElement('span');
        av.className = 'avatar avatar--sm';
        if (!joinNext) avatar(av, current); else av.classList.add('is-empty');
        li.appendChild(av);
      }
      const bubble = document.createElement('p');
      bubble.className = 'bubble';
      bubble.textContent = m.body;
      bubble.title = dayLabel(d);
      li.appendChild(bubble);
      msgsEl.appendChild(li);

      if (m.me && m.id === lastMine && i === messages.length - 1) {
        const st = document.createElement('li');
        st.className = 'msg-status';
        st.textContent = seenUpTo >= m.id ? 'Zobrazeno' : 'Odesláno';
        msgsEl.appendChild(st);
      }
    });
    scroller.scrollTop = scroller.scrollHeight;
  }

  async function loadThread(initial) {
    if (!current) return;
    const after = initial ? 0 : (messages.length ? messages[messages.length - 1].id : 0);
    const data = await api(`messages.php?id=${current.id}&after=${after}`);
    const changed = data.messages.length || data.seen_up_to !== seenUpTo;
    messages = initial ? data.messages : messages.concat(data.messages);
    seenUpTo = data.seen_up_to;
    if (initial || changed) renderThread();
  }

  async function open(id, draft) {
    current = convs.find(c => c.id === id) || current;
    if (!current) return;
    current.unread = 0;
    app.classList.add('show-thread');
    $('chat-head').hidden = false;
    form.hidden = false;
    avatar($('thread-avatar'), current);
    $('thread-name').textContent = current.name;
    $('thread-meta').textContent = current.meta;
    const prof = $('thread-profile');
    prof.hidden = !current.slug;
    if (current.slug) prof.href = 'dodavatel.html?id=' + encodeURIComponent(current.slug);
    history.replaceState(null, '', 'zpravy.html?c=' + id);
    renderList();
    messages = []; seenUpTo = 0;
    await loadThread(true);
    if (draft && !messages.length) { input.value = draft; autosize(); }
    input.focus({ preventScroll: true });
  }

  $('thread-back').addEventListener('click', () => {
    app.classList.remove('show-thread');
    current = null;
    history.replaceState(null, '', 'zpravy.html');
    renderList();
  });

  // ---------- Psaní ----------
  function autosize() {
    input.style.height = 'auto';
    input.style.height = Math.min(input.scrollHeight, 160) + 'px';
    send.disabled = !input.value.trim();
  }
  input.addEventListener('input', autosize);
  input.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); form.requestSubmit(); }
  });

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const body = input.value.trim();
    if (!body || !current) return;
    send.disabled = true;
    try {
      const { message } = await api('messages.php?action=send', { conversation_id: current.id, body });
      messages.push(message);
      input.value = ''; autosize();
      renderThread();
      const c = convs.find(x => x.id === current.id);
      Object.assign(c, { last: body, last_me: true, last_at: message.at });
      convs.sort((a, b) => (b.last_at || '').localeCompare(a.last_at || ''));
      renderList();
    } catch (ex) {
      toast(ex.message);
      send.disabled = false;
    }
  });

  // ---------- Poptávka z profilu dodavatele ----------
  async function draftFor(slug) {
    const [{ supplier }, mine] = await Promise.all([api('suppliers.php?slug=' + encodeURIComponent(slug)), api('me.php')]);
    const c = mine.class;
    const datum = c.ball_date ? new Date(c.ball_date + 'T12:00').toLocaleDateString('cs-CZ') : '…';
    return `Dobrý den,\nplánujeme maturitní ples a máme zájem o vaše služby (${supplier.type.toLowerCase()}).\n` +
           `Termín: ${datum}\nSál: ${c.venue || '…'}\nPočet hostů: ${c.guests || '…'}\n\n` +
           `Děkujeme, ${[c.class_name, c.school].filter(Boolean).join(', ') || me.name}`;
  }

  // ---------- Start ----------
  try {
    const to = params.get('to');
    if (to && me.role === 'student') {
      const { id } = await api('messages.php?action=start', { slug: to });
      await loadList();
      await open(id, await draftFor(to));
    } else {
      await loadList();
      const cid = Number(params.get('c'));
      if (cid && convs.some(c => c.id === cid)) await open(cid);
      else if (convs.length && matchMedia('(min-width: 901px)').matches) await open(convs[0].id);
      else renderThread();
    }
  } catch (e) {
    toast(e.message);
  }

  // ---------- Průběžné načítání nových zpráv ----------
  async function poll() {
    if (document.hidden) return;
    try {
      await loadThread(false);
      const prev = JSON.stringify(convs.map(c => [c.id, c.last_at, c.unread]));
      const data = await api('messages.php');
      if (current) data.conversations.forEach(c => { if (c.id === current.id) c.unread = 0; });
      if (JSON.stringify(data.conversations.map(c => [c.id, c.last_at, c.unread])) !== prev) {
        convs = data.conversations;
        renderList();
      }
    } catch (e) { /* zkusí znovu */ }
  }
  pollTimer = setInterval(poll, 4000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) poll(); });
})();
