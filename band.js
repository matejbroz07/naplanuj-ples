/* ============================================
   NAPLANUJ PLES — přehled dodavatele (z databáze)
   ============================================ */
(async () => {
  await requireLogin('supplier');
  const $ = id => document.getElementById(id);
  let d;
  try { d = await api('dashboard.php'); } catch (e) { toast(e.message); return; }
  const s = d.supplier;
  const profile = 'dodavatel.html?id=' + encodeURIComponent(s.slug);

  $('db-greeting').textContent = s.name;
  $('db-photo').src = `images/opt/${s.photo}-1024.webp`;
  $('db-photo').removeAttribute('srcset');
  $('db-view').href = profile;
  $('db-edit').href = $('db-edit-cta').href = profile + '#upravit';

  $('st-inquiries').textContent = d.stats.inquiries;
  $('st-week').textContent = d.stats.week ? `+${d.stats.week} za 7 dní` : '';
  $('st-unread').textContent = d.stats.unread;
  $('st-saved').textContent = d.stats.saved;
  $('st-rating').textContent = s.rating || '–';

  if (d.missing.length) {
    $('db-missing-card').hidden = false;
    $('db-missing').textContent = `Třídy uvidí víc, když doplníte: ${d.missing.join(', ')}.`;
  }

  const list = $('db-inquiries');
  list.innerHTML = '';
  if (!d.inquiries.length) {
    list.innerHTML = '<li class="db-empty">Zatím žádné poptávky. Jakmile vám třída napíše, objeví se tady.</li>';
    return;
  }
  d.inquiries.forEach(q => {
    const li = document.createElement('li');
    li.className = 'db-inquiry' + (q.unread ? ' is-unread' : '');
    li.innerHTML = `
      <div>
        <h3 class="db-inq-name"><a></a></h3>
        <p class="db-inq-facts"></p>
        <p class="db-inq-last"></p>
      </div>
      <a class="btn btn-primary btn-sm">Odpovědět</a>`;
    const link = 'zpravy.html?c=' + q.id;
    const name = li.querySelector('.db-inq-name a');
    name.href = link; name.textContent = q.name;
    const facts = [
      q.ball_date && new Date(q.ball_date + 'T12:00').toLocaleDateString('cs-CZ'),
      q.venue, q.guests && `${q.guests} hostů`, q.contact
    ].filter(Boolean);
    li.querySelector('.db-inq-facts').textContent = facts.join(' · ');
    li.querySelector('.db-inq-last').textContent = q.last ? `„${q.last.length > 140 ? q.last.slice(0, 140) + '…' : q.last}“` : '';
    li.querySelector('.btn').href = link;
    if (q.unread) li.querySelector('.btn').textContent = `Odpovědět (${q.unread})`;
    list.appendChild(li);
  });
})();
