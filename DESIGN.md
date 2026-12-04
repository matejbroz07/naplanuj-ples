# Naplanuj ples — design pravidla

Koncept: **plesový program**. Úvodní stránka je průběh večera
(19:00 sál → 20:00 polonéza → 21:30 stužkování → 22:30 raut → 00:00 půlnoční překvapení → 03:00 konec).

## Jediný motiv: šerpa
- Červená stuha s prošitím (`.serpa`). Na indexu diagonálně přes plakát, na podstránkách jako pruh pod navigací, v checklistu jako razítko „Připraveno na ples“.
- Všechny šerpy mají `view-transition-name: serpa` → při přechodu mezi stránkami se stuha přetaví (Chrome/Edge 126+, Safari 18.2+; jinde normální načtení).
- Text na šerpě nese skutečnou informaci (sezóna, kontext stránky), ne slogany.

## Barvy
- Papír `--paper`, inkoust `--ink`, linky `--rule`.
- **Červená `--serpa` = šerpa nebo akce (hover tlačítka, aktivní odkaz, zaškrtnutí). Nic jiného.**
- Žádné gradienty, záře, glassmorphism, fialová.

## Typografie
- Jedna rodina: Archivo (proměnná šířka 62–125 %).
- Nadpisy: `font-stretch: 62%`, 800–900, VERZÁLKY, řádkování 0.82–0.9.
- Text: normální šířka, 17 px, kontrast ≥ 4.5:1.
- Zakázáno: kurzíva/serif na jednom slově v nadpisu, eyebrow štítky nad nadpisy, monospace na štítky.

## Layout
- Jeden opakovaný prvek: **bod programu** — čas vlevo, nadpis + text vpravo.
- Linky místo krabic.

## Úvodní stránka = jedna souvislá scéna, ne sekce
- **Žádné předěly:** žádné linky mezi sekcemi, žádné střídání pozadí, žádné fotky v rámečku.
- **Jedna fotka vzadu** (`.backdrop`, sticky přes celou stránku). Prolíná se podle toho, který prvek s `data-bg="klíč"` je uprostřed obrazovky (`index.js → initBackdrop`). Fotky se načítají až těsně před potřebou (`data-src`).
- **Závoj** přes fotku (`--backdrop-veil`) má v každém režimu vlastní kompozici:
  - **světlý:** pod textem čistý neprůhledný papír (žádné „duchy“ fotky za textem), měkký přechod a vpravo fotka v plné barvě (lehce prosvětlená, `--backdrop-filter`). Na mobilu je fotka za textem skoro schovaná (95 % papír).
  - **tmavý:** noční šero, fotka prosvítá i pod textem.
  - Textový sloupec je max. 560 px, aby ve světlém režimu zůstal na papíře.
- **Přepnutí motivu** je měkké prolnutí (~650 ms, View Transitions). Bez podpory (Firefox) se barvy přelijí CSS transitionem. Žádné kruhové odhalení ani ostré hrany.
- **Jedna linka programu** (`.flow::before`) vede přes celou stránku, časy jsou na ní jako zastávky (`.stop-time` s červeným kosočtvercem). Červená nit (`.flow::after`) se plní se scrollem.
- Kategorie jsou velké typografické odkazy (`.big-link`), fotka k nim je ta vzadu.
- Pořadí fotek vypráví večer: plný sál → sál → kapela → DJ → fotograf → výzdoba → raut → parket o půlnoci → prázdný sál ve 3:00.

## Navigace
- Průhledná, součást scény: žádná lišta, pozadí ani linka. Hlavní akce je textový odkaz s červeným podtržením (`.navbar-cta`), ne tlačítko.
- Při scrollu dolů se schová, při scrollu nahoru se vrátí s měkkým závojem (`.is-scrolled`, `.is-hidden`; `app.js → initNav`).
- Nad tmavou fotkou podstránky má světlý text a invertované logo (`.navbar.on-photo`). Pruh šerpy je pod fotkou, ne pod navigací.

## Vnitřní stránky — stejná kompozice jako úvodní stránka
- **Hlavička** (`.page-hero`): papír (nebo noc) pod textem, fotka vpravo se stejným závojem `--backdrop-veil`. Dole se rozplyne do papíru, diagonální šerpa (`.serpa--hero.serpa--page`). Žádný tmavý blok.
- **Dodavatelé** (`student.html`): typografický seznam (`.supplier`) vlevo, vpravo jedna souvislá fotka od hlavičky až dolů (`.scene` + `.scene-photo`, sticky). Fotka se mění podle řádku pod myší nebo uprostřed obrazovky (`app.js → initRoster`). Na mobilu má každý řádek vlastní fotku přes celou šířku.
- **Sály** (`saly.html`): města jsou zastávky na lince programu (`.venue-flow`, `.city-stop`), sály jsou řádky (`.venue`) s tabulkou údajů (`dl.venue-facts`).
- **Dashboard** (`band.html`): `.card` není krabice, ale sekce oddělená linkou. Rychlé akce jsou řádky s ikonou, ne tlačítka v boxu.
- **Přihlášení:** fotka vlevo se měkce rozplyne do papíru.
- Zdrojové fotky mají jen 1024 px; pro ostřejší celoplošné fotky dodat originály ≥ 2000 px a převést do `images/opt/` (WebP).
- Nepoužívat: bento mřížku, řádky se statistikami, sekci „1-2-3 kroky“, plovoucí čipy, odznaky bez informace, emoji jako ikony.

## Pohyb
- Jen při změně stavu: přepnutí motivu, zaškrtnutí, přechod stránek, hover.
- Text šerpy se posouvá se scrollem (`animation-timeline: scroll()`), nikdy sám.
- Žádné fade-in při scrollu, žádné samovolné animace (marquee, pulzování, třpytky).
- `prefers-reduced-motion` vypíná vše včetně přechodů stránek.

## Data
- Čísla na webu musí mít zdroj (počty sálů = `saly.js`). Při změně dat v `saly.js` aktualizovat rejstřík měst v `index.html`.
