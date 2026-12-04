/* ============================================
   NAPLANUJ PLES — katalog dodavatelů (z databáze)
   ============================================ */
(async () => {
  const grid = document.getElementById('company-grid');
  let suppliers;
  try {
    ({ suppliers } = await api('suppliers.php'));
  } catch (e) {
    grid.innerHTML = '';
    const p = document.createElement('p');
    p.className = 'suppliers-loading';
    p.textContent = e.message;
    grid.appendChild(p);
    return;
  }

  grid.innerHTML = '';
  suppliers.forEach(s => {
    const row = document.createElement('article');
    row.className = 'supplier';
    row.dataset.company = s.name;
    row.dataset.category = s.category;
    row.dataset.photo = s.photo;
    row.innerHTML = `
      <div class="supplier-thumb"><img width="640" height="640" alt="" loading="lazy" decoding="async"></div>
      <div>
        <h3 class="supplier-name"><a></a></h3>
        <p class="supplier-meta"></p>
        <p class="supplier-desc"></p>
      </div>
      <div class="supplier-side">
        <p class="supplier-price"></p>
        <p class="supplier-rating"></p>
      </div>`;
    row.querySelector('img').src = `images/opt/${s.photo}-640.webp`;
    const a = row.querySelector('a');
    a.href = `dodavatel.html?id=${encodeURIComponent(s.slug)}`;
    a.textContent = s.name;
    const meta = row.querySelector('.supplier-meta');
    meta.textContent = [s.type, s.city].filter(Boolean).join(' · ');
    if (s.verified) {
      const ok = document.createElement('span');
      ok.className = 'supplier-ok';
      ok.textContent = 'Ověřeno';
      meta.appendChild(ok);
    }
    row.querySelector('.supplier-desc').textContent = s.about || 'Profil se teprve doplňuje.';
    const price = row.querySelector('.supplier-price');
    if (s.price) {
      price.textContent = s.price + ' ';
      const unit = document.createElement('span'); unit.textContent = s.unit; price.appendChild(unit);
    } else price.textContent = 'Cena na dotaz';
    row.querySelector('.supplier-rating').textContent = s.rating ? `★ ${s.rating} (${s.reviews} hodnocení)` : 'Zatím bez hodnocení';
    grid.appendChild(row);
  });

  initRoster();
  initFilterFromUrl();
  filterCompanies();
})();
