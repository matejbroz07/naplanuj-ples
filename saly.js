/* ============================================
   NAPLANUJ PLES — Sály (Ústecký kraj)
   ============================================ */

// ---------- Data ----------
// Zdroj: podklady ve složce saly/ (údaje orientační, ověřit u provozovatele)
const VENUES = [
  // Ústí nad Labem
  {
    city: 'Ústí nad Labem', name: 'Dům kultury Ústí nad Labem – Velký sál', maturity: true,
    address: 'Velká Hradební 1025/19, Ústí nad Labem-centrum',
    capacity: '500 míst na ples (u stolů), max. 1 200 osob',
    web: 'ksul.cz',
    note: 'Hlavní maturitní sál města – v sezóně 2026 zde proběhlo 10 maturáků. Divadelní uspořádání 800, na stání 1 200. Provozuje Kulturní středisko města Ústí nad Labem.'
  },
  {
    city: 'Ústí nad Labem', name: 'Dům kultury Ústí nad Labem – Velké přísálí',
    address: 'Velká Hradební 1025/19, Ústí nad Labem-centrum',
    capacity: '178 míst na ples (u stolů), max. 200 osob',
    web: 'ksul.cz',
    note: 'Vhodné pro menší ročník nebo jako druhý sál k velkému.'
  },
  {
    city: 'Ústí nad Labem', name: 'Národní dům',
    address: 'Velká Hradební 619/33, Ústí nad Labem-centrum',
    capacity: '158 míst na ples (u stolů), max. 350 osob',
    phone: '723 384 422', web: 'ksul.cz',
    note: 'Plesy výslovně v nabídce; 200 míst na židlích, 350 na stání.'
  },
  {
    city: 'Ústí nad Labem', name: 'Kulturní sál Horizont', maturity: true,
    address: 'Mírová 3465/6a, Ústí nad Labem-Severní Terasa',
    capacity: '292 míst na ples (u stolů)',
    phone: '739 462 668', email: 'brooklyn.usti@seznam.cz', web: 'horikusti.cz',
    note: 'Maturitní plesy s programem; parket 85 m², bar 12 m, pódium, projekce. Firmy.cz uvádí 270 míst. V únoru 2026 zde měla ples SPŠ Ústí nad Labem (4ME).'
  },
  {
    city: 'Ústí nad Labem', name: 'Clarion Congress Hotel – kongresové sály',
    address: 'Špitálské náměstí 3517, Ústí nad Labem-centrum',
    capacity: 'max. 370 osob (propojené sály Aurum, Borum, Cesium)',
    phone: '777 482 502', web: 'clarioncongresshotelustinadlabem.com',
    note: 'Celkem 480 hostů; hotel uvádí, že tradičně pořádá plesy. Kapacitu u stolů nutno zjistit.'
  },
  {
    city: 'Ústí nad Labem', name: 'Interhotel Bohemia – konferenční sál a salonek s barem',
    address: 'Mírové náměstí 2442/6, Ústí nad Labem-centrum',
    capacity: 'max. 140 osob',
    web: 'ihbohemia.com',
    price: 'sál 1 200 Kč/h, salonek 700 Kč/h (starší údaj)',
    note: 'Sál do 100 osob, lze spojit se salonkem s barem (40).'
  },
  {
    city: 'Ústí nad Labem', name: 'Kulturní dům Dolní Zálezly',
    address: 'Rudé armády 26, Dolní Zálezly',
    capacity: 'max. 150 osob (velký sál)',
    note: 'Velký sál 150 osob a malý sál 15.'
  },

  // Teplice
  {
    city: 'Teplice', name: 'Krušnohorské divadlo – Velký sál', maturity: true,
    address: 'U Císařských lázní 761/4, Teplice',
    capacity: '760 míst na ples (u stolů), max. 840 osob',
    phone: '417 515 942', web: 'dkteplice.cz',
    note: 'Největší teplický plesový prostor. Konají se zde maturitní plesy Gymnázia Teplice a GJAK Dubí. Provozuje Dům kultury Teplice.'
  },
  {
    city: 'Teplice', name: 'Krušnohorské divadlo – Malý sál',
    address: 'U Císařských lázní 761/4, Teplice',
    capacity: 'max. 260 osob',
    phone: '417 515 942', web: 'dkteplice.cz',
    note: 'Při plesech se využívá spolu s Grand restaurantem (72 míst), kavárnou (165) a barem (104).'
  },
  {
    city: 'Teplice', name: 'Dům kultury Teplice – Estrádní sál',
    address: 'Mírové náměstí 2950, Teplice',
    capacity: '300 míst na ples (u stolů), max. 643 osob',
    phone: '417 515 942', web: 'dkteplice.cz',
    note: 'Provozovatel nabízí mimo jiné plesy a galavečery.'
  },
  {
    city: 'Teplice', name: 'Hotel Prince de Ligne – banketní sál',
    address: 'Zámecké náměstí 136/8, Teplice',
    capacity: '100 míst na ples (u stolů), max. 150 osob',
    phone: '417 514 111', web: 'princedeligne.cz',
    note: 'Banketní sál I+II pro 100 osob, k tomu salonky Finlandia a Modrý.'
  },
  {
    city: 'Teplice', name: 'MC Koloseum',
    address: 'Bohosudovská 210, Krupka',
    capacity: '542 míst k sezení, max. 592 osob',
    note: 'Sál pro plesy a večírky, umí zajistit DJ i kapelu.'
  },

  // Litoměřice
  {
    city: 'Litoměřice', name: 'Dům kultury Litoměřice – Velký sál', maturity: true,
    address: 'Na Valech 2028, Litoměřice',
    capacity: '633 míst na ples (vč. foyer a balkonu), max. 732 osob',
    phone: '776 338 515', email: 'recepce@mkz-ltm.cz', web: 'mkz-ltm.cz',
    price: '7 500 Kč/h (komerční cena), foyer 5 000 Kč/h, galerie 2 500 Kč/h',
    note: 'Stolové uspořádání 565 míst. Na 12. 3. 2027 je zde plánován maturitní ples ISŠT (4.EP). Město v minulosti pro maturitní plesy snížilo cenu na provozní náklady – aktuální výši ověřit.'
  },
  {
    city: 'Litoměřice', name: 'Hrad Litoměřice – Hradní sál',
    address: 'Tyršovo náměstí, Litoměřice',
    phone: '776 338 515', email: 'recepce@mkz-ltm.cz',
    note: 'Provozovatel sál nabízí na plesy. Při Plese jara 2026 byl využit spolu s velkým sálem Domu kultury. Navíc degustační místnost (30 míst) a VIP salonek (15).'
  },
  {
    city: 'Litoměřice', name: 'Hotel Koliba – kongresové sály',
    address: 'Českolipská 2100, Litoměřice',
    capacity: 'max. 600 osob (velký sál 450 v divadelním uspořádání)',
    phone: '416 732 861', email: 'koliba@post.cz', web: 'kolibahotel.cz',
    note: 'Plesy a bankety, v lednu 2026 zde byl Myslivecký ples. Vlastní minipivovar.'
  },

  // Roudnice nad Labem
  {
    city: 'Roudnice nad Labem', name: 'Kulturní dům Říp – sál',
    address: 'Husovo náměstí 58, Roudnice nad Labem',
    capacity: '188 míst, se stoly a kapelou 108; balkony 18 a 35 míst',
    phone: '412 871 149', email: 'kdrip@ripops.cz', web: 'kulturaroudnice.cz',
    price: 'sál od 15 000 Kč/den, sál s Caffé Říp od 35 000 Kč/den; školy z ORP Roudnice sál 3 000 Kč/den',
    note: 'Koná se zde ples města i florbalový ples. Pro větší ročník lze přidat Caffé Říp a salonky s přenosem ze sálu.'
  },
  {
    city: 'Roudnice nad Labem', name: 'Kulturní dům Říp – Caffé Říp',
    address: 'Husovo náměstí 58, Roudnice nad Labem',
    capacity: '70 míst, k tomu terasa',
    phone: '412 871 076', web: 'cafferip.cz',
    price: 'v kombinaci se sálem (viz Kulturní dům Říp – sál)',
    note: 'Restaurace přímo v kulturním domě, při plesech slouží jako druhý prostor.'
  },
  {
    city: 'Roudnice nad Labem', name: 'Hotel Magnolia (také Hotel Vavřinec)',
    address: 'Karlovo náměstí 20, Roudnice nad Labem',
    capacity: '160 míst v sále, se sálem, barem a balkonem 200 osob',
    phone: '770 631 077', email: 'recepce@hotelmagnolia.cz',
    note: 'Největší alternativa ke kulturnímu domu v Roudnici.'
  },
  {
    city: 'Roudnice nad Labem', name: 'Zámecká restaurace',
    address: 'Karlovo náměstí 8, Roudnice nad Labem',
    capacity: '100 míst, salonek 25',
    note: 'Vhodné jen pro malý ročník.'
  },

  // Most
  {
    city: 'Most', name: 'Hipodrom Most',
    address: 'K Hipodromu 213, Most',
    phone: '+420 602 817 128', email: 'as@hipodrom.cz',
    note: 'Tři odlišné prostory (firemní akce, oslavy, svatby).'
  },
  {
    city: 'Most', name: 'Hotel Cascade – Společenský sál',
    address: 'Radniční 3, Most',
    capacity: 'až 130 osob',
    phone: '+420 773 689 056',
    equipment: 'pódium a taneční parket'
  },

  // Litvínov
  {
    city: 'Litvínov', name: 'Společenský sál Citadela', maturity: true,
    address: 'Podkrušnohorská 1720, 436 01 Litvínov',
    capacity: 'až 413 k sezení (393 plesová stolová úprava + 200 na stání; koncerty až 800 na stání)',
    use: 'Maturitní a společenské plesy, koncerty, firemní akce.'
  },
  {
    city: 'Litvínov', name: 'Docela velké divadlo (Aula / Sál)',
    address: 'Rooseveltova 279/2, 436 01 Litvínov',
    use: 'Divadelní představení, komorní koncerty, přednášky, kulturní a společenské akce.'
  },
  {
    city: 'Litvínov', name: 'Sály v hotelu Loučky (Penzion Loučky)',
    address: 'Loučky 23, 436 01 Litvínov',
    use: 'Svatby, rodinné oslavy, firemní večírky, školení a menší společenské akce.'
  },
  {
    city: 'Litvínov', name: 'Sál WACL Litvínov',
    address: 'Horská 296, Litvínov',
    use: 'Sportovní akce, taneční tréninky, cvičební semináře (cca 100 m²).'
  },

  // Chomutov
  {
    city: 'Chomutov', name: 'Chomutovská knihovna – Velký sál',
    capacity: '120 míst (rozloha 170 m²)',
    email: 'dzambasova@chomutovskaknihovna.cz',
    note: 'Knihovna nabízí k pronájmu i další prostory jako Atrium, Kostel sv. Ignáce nebo Galerii Špejchar.'
  },

  // Jirkov
  {
    city: 'Jirkov', name: 'Jirkovské divadlo',
    address: 'Kostelní / Zaječická 1736, Jirkov',
    capacity: 'cca 274 míst v plesové stolové úpravě (228–242 při koncertním aranžmá)',
    use: 'Menší a střední plesy, koncerty, divadelní představení.'
  },
  {
    city: 'Jirkov', name: 'Zámek Červený Hrádek (Rytířský a Zrcadlový sál)',
    address: 'Červený Hrádek 1, 431 11 Jirkov',
    use: 'Zámecké a reprezentativní plesy, komorní koncerty, svatby, konference.'
  },
  {
    city: 'Jirkov', name: 'Kulturní domy a přísálí (správa KVIZ Jirkov)',
    use: 'Salónky a menší prostory pro spolkové akce a rodinné oslavy.'
  },

  // Kadaň
  {
    city: 'Kadaň', name: 'Kulturní dům Střelnice', maturity: true,
    address: 'Čechova 147, 432 01 Kadaň',
    use: 'Maturitní plesy, městské a reprezentační plesy, tancovačky, velké firemní i soukromé akce.',
    equipment: 'hlavní sál, přísálí, pódium, bar, velký i malý salónek'
  },
  {
    city: 'Kadaň', name: 'KZ Orfeum',
    address: 'J. Švermy 824, 432 01 Kadaň',
    use: 'Koncerty, divadelní představení, přednášky, festivaly a společenské večery.'
  },
  {
    city: 'Kadaň', name: 'Františkánský klášter v Kadani (Refektář / Kapitulní síň)',
    address: 'Šermířská 474, 432 01 Kadaň',
    use: 'Komorní koncerty, přednášky, kulturní a reprezentační události v historickém prostředí.'
  },
  {
    city: 'Kadaň', name: 'Císařský hrad Kadaň (Rytířský sál)',
    address: 'Tyršova 1, 432 01 Kadaň',
    use: 'Svatby, komorní koncerty, výstavy a historické či reprezentativní akce.'
  },

  // Žatec
  {
    city: 'Žatec', name: 'Kulturní dům Moskva', maturity: true,
    address: 'Podměstí 2126, 438 01 Žatec',
    use: 'Maturitní plesy, spolkové večery, koncerty, firemní večírky.',
    equipment: 'velký společenský sál, párty salónek, restaurace, klub DownTown'
  },
  {
    city: 'Žatec', name: 'Lidový dům Žatec (Společenský sál)', maturity: true,
    address: 'třída Rooseveltova 625, 438 01 Žatec',
    capacity: 'cca 250 míst k sezení / 265 ke stání',
    use: 'Společenské a maturitní plesy, koncerty, svatby, oslavy.',
    equipment: '3 bary a pódium'
  },
  {
    city: 'Žatec', name: 'Městské divadlo Žatec',
    address: 'Dvořákova 27, 438 01 Žatec',
    use: 'Divadla, slavnostní předávání diplomů/ocenění, koncertní a kulturní večery.'
  },
  {
    city: 'Žatec', name: 'Chrám Chmele a Piva (Restaurace a prostory U Orloje)',
    address: 'Náměstí Prokopa Velkého 1951, 438 01 Žatec',
    use: 'Firemní akce, rauty, degustace, menší společenská setkání.'
  },

  // Louny
  {
    city: 'Louny', name: 'Hotel Union',
    address: 'Beneše z Loun 139, Louny',
    use: 'Akce, recepce, bankety, firemní party včetně cateringu.'
  },
  {
    city: 'Louny', name: 'Pivovarská restaurace Na Letňáku',
    address: 'Rybalkova 1267, Louny',
    use: 'Společenské akce a oslavy s venkovní terasou.'
  },

  // Děčín
  {
    city: 'Děčín', name: 'Městské divadlo Děčín',
    capacity: 'Velký sál 408 míst, k tomu Komorní sál',
    phone: '775 855 282', email: 'trnka@divadlodecin.cz',
    use: 'Konference, plesy, soukromé akce.'
  },
  {
    city: 'Děčín', name: 'Obchodní centrum Pivovar Děčín – Společenské sály',
    address: 'Sofijská 2/3, Děčín VI-Letná',
    capacity: 'až 300 osob',
    phone: '+420 777 623 031', email: 'info@centrumpivovar.cz',
    note: 'Zrekonstruovaná pivovarská sladovna.'
  },
  {
    city: 'Děčín', name: 'Městská knihovna Děčín',
    capacity: 'sál 100 míst, k tomu menší učebny',
    phone: '+420 604 972 004', email: 'ekonom@dcknihovna.cz',
    equipment: 'wifi, projektor, ozvučení'
  }
];

const CITIES = [...new Set(VENUES.map(v => v.city))];

// ---------- Icons ----------
const VENUE_ICONS = {
  hall: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 22v-8"/><path d="M7 22v-8"/><path d="M11 22v-8"/><path d="M15 22v-8"/><path d="M19 22v-8"/><path d="M2 14h20"/><path d="M2 10h20"/><path d="M12 2l10 8H2z"/></svg>',
  pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>',
  users: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
  price: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/></svg>',
  calendar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>',
  tool: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>',
  info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>',
  phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/></svg>',
  mail: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>',
  web: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>'
};

// ---------- Helpers ----------
function pluralSaly(n) {
  if (n === 1) return '1 sál';
  if (n >= 2 && n <= 4) return `${n} sály`;
  return `${n} sálů`;
}

function phoneHref(phone) {
  const digits = phone.replace(/\s+/g, '');
  return 'tel:' + (digits.startsWith('+') ? digits : '+420' + digits);
}

function venueRow(icon, label, value) {
  if (!value) return '';
  // nezlomitelná mezera v tisících a před jednotkami (1 200 Kč/h)
  const text = value.replace(/(\d) (?=\d{3}\b)/g, '$1&nbsp;').replace(/(\d) (?=(Kč|osob|míst|m²))/g, '$1&nbsp;');
  return `<div class="venue-row"><span class="icon icon-sm">${VENUE_ICONS[icon]}</span><span><strong>${label}:</strong> ${text}</span></div>`;
}

function venueCard(v) {
  const contacts = [
    v.phone && `<a href="${phoneHref(v.phone)}" class="venue-contact">${VENUE_ICONS.phone}${v.phone}</a>`,
    v.email && `<a href="mailto:${v.email}" class="venue-contact">${VENUE_ICONS.mail}${v.email}</a>`,
    v.web && `<a href="https://${v.web}" target="_blank" rel="noopener" class="venue-contact">${VENUE_ICONS.web}${v.web}</a>`
  ].filter(Boolean).join('');

  return `
    <div class="card card-hover venue-card">
      <div class="company-card-header">
        <div class="company-avatar">${VENUE_ICONS.hall}</div>
        <div class="company-info">
          <div class="company-name">${v.name}</div>
          <div class="company-type">${v.city}</div>
        </div>
        ${v.maturity ? '<span class="badge badge-success">Maturitní plesy</span>' : ''}
      </div>
      <div class="venue-details">
        ${venueRow('pin', 'Adresa', v.address)}
        ${venueRow('users', 'Kapacita', v.capacity)}
        ${venueRow('price', 'Ceník', v.price)}
        ${venueRow('calendar', 'Využití', v.use)}
        ${venueRow('tool', 'Vybavení', v.equipment)}
        ${venueRow('info', 'Poznámka', v.note)}
      </div>
      <div class="venue-contacts">
        ${contacts || '<span class="venue-no-contact">Kontakt neuveden</span>'}
      </div>
    </div>`;
}

// ---------- Render ----------
function renderCityFilters() {
  const wrap = document.getElementById('city-filters');
  wrap.innerHTML = CITIES.map(city =>
    `<button class="filter-tag" data-city="${city}" onclick="toggleCityFilter(this)">${city}</button>`
  ).join('');
}

function toggleCityFilter(el) {
  el.classList.toggle('active');
  renderVenues();
}

function renderVenues() {
  const activeCities = Array.from(document.querySelectorAll('#city-filters .filter-tag.active'))
    .map(t => t.dataset.city);
  const query = (document.getElementById('venue-search')?.value || '').trim().toLowerCase();

  const visible = VENUES.filter(v => {
    const matchesCity = activeCities.length === 0 || activeCities.includes(v.city);
    const haystack = [v.name, v.city, v.address, v.use, v.note].filter(Boolean).join(' ').toLowerCase();
    return matchesCity && (!query || haystack.includes(query));
  });

  const list = document.getElementById('venue-list');
  document.getElementById('venue-count').textContent = pluralSaly(visible.length);

  if (visible.length === 0) {
    list.innerHTML = `
      <div class="empty-state">
        <div class="empty-title">Nic jsme nenašli</div>
        <p class="empty-text">Zkuste upravit hledaný výraz nebo zrušit filtr měst.</p>
      </div>`;
    return;
  }

  list.innerHTML = CITIES.map(city => {
    const venues = visible.filter(v => v.city === city);
    if (venues.length === 0) return '';
    return `
      <div class="section">
        <div class="section-header">
          <h2 class="section-title">${city}</h2>
          <span class="section-action">${pluralSaly(venues.length)}</span>
        </div>
        <div class="company-grid">${venues.map(venueCard).join('')}</div>
      </div>`;
  }).join('');

  list.querySelectorAll('.venue-card').forEach((card, i) => {
    card.style.animation = `slideIn 0.3s ease-out ${Math.min(i, 12) * 0.04}s both`;
  });
}

document.addEventListener('DOMContentLoaded', () => {
  renderCityFilters();
  renderVenues();
});
