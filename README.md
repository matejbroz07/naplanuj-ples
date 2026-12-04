# Naplanuj ples

Web pro plánování maturitního plesu. Maturanti na něm najdou a porovnají dodavatele: kapely, DJ, fotografy, catering, výzdobu a sály. Dodavatelé si naopak vytvoří profil a dostávají poptávky.

> **Stav:** funkční aplikace pro lokální provoz v XAMPP (PHP 8.2 + MariaDB). Registrace, přihlášení, profily, uložení dodavatelé, checklist a zprávy se ukládají do databáze. Šest dodavatelů v katalogu jsou ukázková data.

## Pro koho to je

| Kdo | Co na webu dělá |
|---|---|
| **Maturanti** | Hledají a porovnávají dodavatele, procházejí sály a odškrtávají si, co mají zařízené. |
| **Dodavatelé** | Mají přehled poptávek, nadcházejících akcí a statistik profilu. |

## Stránky

| Soubor | Co obsahuje |
|---|---|
| [index.html](index.html) | Úvodní stránka postavená jako **program plesového večera**: 19:00 sál → 20:00 polonéza (hudba) → 21:30 stužkování (foto, výzdoba) → 22:30 raut (catering) → 00:00 checklist → 03:00 výzva k registraci. |
| [student.html](student.html) | Katalog dodavatelů s vyhledáváním a filtrem kategorií. Kategorie se dá předvybrat odkazem, např. `student.html?kat=dj`. |
| [saly.html](saly.html) | Přehled **42 sálů ve 12 městech Ústeckého kraje** s adresou, kapacitou, poznámkou a kontakty. Filtr měst a hledání, předvýběr města přes `saly.html?mesto=Teplice`. |
| [dodavatel.html](dodavatel.html) | Veřejný profil dodavatele: popis, nabídka, hodnocení, tlačítka **Poptat termín** a **Uložit**. Vybírá se přes `dodavatel.html?id=the-graduates`. |
| [zpravy.html](zpravy.html) | Zprávy ve stylu Messengeru (bubliny, avatary, „Zobrazeno“, Enter odešle). Funguje pro třídu i dodavatele, nové zprávy se načítají samy. `zpravy.html?to=dj-marek` založí konverzaci s předvyplněnou poptávkou. |
| [profil.html](profil.html) | Profil třídy: údaje o plese (škola, třída, datum, sál, hosté, rozpočet), uložení dodavatelé, stav checklistu, účet. Šerpa ukazuje, kolik dní zbývá do plesu. |
| [band.html](band.html) | Přehled dodavatele: poptávky, nepřečtené zprávy, kolik tříd si ho uložilo, co doplnit v profilu. Profil se upravuje přímo na `dodavatel.html` (tlačítko Upravit profil). |
| [login.html](login.html) | Registrace (třída / dodavatel) a přihlášení. Po přihlášení se vrací na stránku, odkud uživatel přišel. |

## Co na webu jde dělat

- **Světlý a tmavý režim.** Řídí se systémem nebo přepínačem v navigaci a volba se pamatuje.
- **Plesový checklist** na úvodní stránce. Má 8 úkolů; přihlášené třídě se ukládá do účtu, nepřihlášenému v prohlížeči. Po dokončení se objeví šerpa „Připraveno na ples“.
- **Odpočet sezóny** na šerpě v hero, např. „Sezóna 2027 začíná za 42 dní“. Počítá se k 1. lednu.
- **Plynulé přechody mezi stránkami** (View Transitions) v Chrome/Edge 126+ a Safari 18.2+. V ostatních prohlížečích se stránka načte normálně.
- **Účty a data na serveru:** profil třídy, uložení dodavatelé, checklist a zprávy. Nepřihlášenému se checklist ukládá v prohlížeči a po přihlášení se převezme do účtu.
- **Role:** třída (student) a dodavatel. Stránky pro přihlášené (`profil`, `zpravy`, `band`) přesměrují na přihlášení.

## Data

- **Sály** jsou v [saly.js](saly.js) a pochází z podkladů ve složce [saly/](saly/) (.docx). Kapacity, ceny a kontakty jsou **orientační**, před rezervací je potřeba je ověřit u provozovatele.
- **Ukázkoví dodavatelé** (6) jsou v [api/seed-suppliers.json](api/seed-suppliers.json) a do databáze se nahrají při instalaci. Recenze a ceny jsou smyšlené; nelze se za ně přihlásit. Noví dodavatelé vznikají registrací.
- Rejstřík měst na úvodní stránce je opsaný ze `saly.js`. Když se změní sály, musí se upravit ručně.

## Spuštění lokálně (XAMPP)

1. V XAMPP zapněte **Apache** a **MySQL**.
2. Jednou nainstalujte databázi:
   ```bash
   /Applications/XAMPP/xamppfiles/bin/php api/install.php
   ```
   Vytvoří databázi `naplanuj_ples`, vlastního DB uživatele s náhodným heslem, tabulky a ukázkové dodavatele. Přístup k DB uloží do `api/config.local.php` (je v `.gitignore`). Instalaci lze spustit opakovaně, data nemaže. Pokud má MySQL `root` heslo: `php api/install.php --root-pass=…`
3. Otevřete `http://localhost/Klimax/maturaky-cz/`

> Bez běžícího Apache + MySQL fungují jen statické části (úvodní stránka, sály). Otevření ze souboru (`file://`) nefunguje.

## Demo na GitHub Pages

GitHub Pages neumí PHP ani databázi, proto tam web běží v **demo režimu**: [demo-api.js](demo-api.js) napodobuje všechna `api/*.php` přímo v prohlížeči a data (účty, profil, checklist, uložení dodavatelé, zprávy) drží v `localStorage`. Vidí je jen ten jeden prohlížeč. Ukázkoví dodavatelé na zprávy odpoví automaticky.

- Zapíná se sám na `*.github.io`. Jinde ho zapne `?demo` v adrese, vypne `?demo=0` (platí do zavření karty).
- Nasazuje [.github/workflows/pages.yml](.github/workflows/pages.yml) při každém pushi do `main`. Na web jdou jen HTML/CSS/JS, `images/`, `fonts/` a `api/seed-suppliers.json`; PHP a podklady `.docx` ne.
- Adresa: https://matejbroz07.github.io/naplanuj-ples/

## Bezpečnost

- Hesla jen jako hash (`password_hash`), přihlášení přes session cookie (HttpOnly, SameSite=Lax), po přihlášení nové ID session.
- Všechny SQL dotazy přes prepared statements, aplikace používá DB uživatele jen s právy SELECT/INSERT/UPDATE/DELETE na vlastní databázi.
- Ochrana proti CSRF: zápisové požadavky musí nést hlavičku `X-Requested-With: naplanujples` (z cizí stránky ji poslat nelze).
- Texty od uživatelů se na stránku vkládají jen jako text (žádné HTML), přesměrování po přihlášení jen na vlastní stránky.
- `api/config.local.php`, `install.php`, `bootstrap.php` a seed nejsou z webu dostupné (`api/.htaccess`).
- Pro provoz na internetu by bylo potřeba ještě HTTPS, omezení počtu pokusů o přihlášení a obnova hesla e-mailem.

## Struktura

```
maturaky-cz/
├── index.html, student.html, saly.html, band.html, login.html
├── dodavatel.html, zpravy.html, profil.html
├── styles.css      design systém (tokeny, komponenty, layout všech stránek)
├── app.js          sdílená logika: API klient, stav přihlášení, motiv, navigace, filtry
├── demo-api.js     demo backend v prohlížeči pro GitHub Pages (localStorage)
├── index.js        úvodní stránka: odpočet sezóny, checklist
├── saly.js         data sálů + vykreslení saly.html
├── student.js      katalog dodavatelů (z API)
├── dodavatel.js    profil dodavatele + úprava vlastního profilu
├── zpravy.js       zprávy (Messenger styl, průběžné načítání)
├── profil.js       profil třídy (údaje o plese, uložení, checklist, účet)
├── band.js         přehled dodavatele
├── login.js        registrace a přihlášení
├── api/            PHP backend (JSON)
│   ├── install.php     instalace databáze (jen z příkazové řádky)
│   ├── bootstrap.php   připojení k DB, session, ochrana CSRF
│   ├── auth.php        registrace, přihlášení, odhlášení, změna jména a hesla
│   ├── suppliers.php   katalog, detail, úprava profilu dodavatele
│   ├── me.php          profil třídy, uložení dodavatelé, checklist
│   ├── messages.php    konverzace a zprávy
│   ├── dashboard.php   přehled dodavatele
│   └── seed-suppliers.json  ukázkoví dodavatelé
├── fonts/          Archivo (variabilní, lokálně, latin + latin-ext)
├── images/         původní PNG (zdroj) + logo
│   └── opt/        optimalizované WebP (640 a 1024 px), používají je stránky
├── saly/           podklady k sálům (.docx)
└── DESIGN.md       pravidla vizuálního stylu
```

## Design

Styl **„Plesový program“**: papír a inkoust, jedna červená barva (šerpa), plakátová typografie a fotky přes celou šíři s textem přímo na nich. Pravidla včetně toho, čemu se vyhýbat, jsou v [DESIGN.md](DESIGN.md).

## Co chybí do ostrého provozu

- Obnova zapomenutého hesla a ověření e-mailu (vyžaduje odesílání e-mailů).
- Omezení počtu pokusů o přihlášení, HTTPS.
- Skuteční dodavatelé a recenze místo ukázkových dat, nahrávání vlastních fotek dodavatelů.
- Upozornění na nové zprávy (e-mail / push); teď se zprávy načítají jen na otevřené stránce.
- Fotky ve vyšším rozlišení (současné mají 1024 px).
- Generování rejstříku měst na úvodní stránce přímo ze `saly.js`.
