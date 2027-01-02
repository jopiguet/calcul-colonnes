# Changelog

## 10.1.3

Personal data: the privacy page, retention and the sign-up declaration brought in line with the GDPR. See [docs/privacy.md](docs/privacy.md).

- **Privacy page** (French, Spanish, English) rewritten as a GDPR Article 13 notice: who is responsible (`PRIVACY_CONTROLLER`, new), what is stored (now also the account type, the sessions' browser names, the hosting provider's request log and the sign-in attempts' addresses), why and on what legal basis, who processes it and how transfers are covered, retention per kind of data, children, every right, and the supervisory authority (AEPD in Spain). The session cookie is stated as strictly necessary.
- **Sign-up declaration:** the sign-up form, and the sign-in screen when a provider's first sign-in can create an account, state that whoever creates an account is an adult, has read the privacy page, and adds as players only themselves or children under their parental responsibility. Migration `045_gdpr` records the version accepted and when (`accounts.declaration`, `declared_at`).
- **Retention:** feedback is deleted after 24 months and with the account that sent it (it was kept without its author); a used or expired invitation, with its note, after 90 days. Both run with the hourly clean-up of expired sessions.
- **Export** (*Télécharger mes données*) adds the account type, the declaration, and the sessions (dates and browser name, never the token).
- `.env.example`, `deploy/setup-gcp.sh` and `docs/deployment.md`: `PRIVACY_CONTROLLER`.
- `npm run check:family`: 97 checks (the export's new fields, feedback deleted with its account, the two retention periods). `family.spec.ts`: the privacy page's sections and the declaration.
- Docs: `docs/privacy.md` (new), authentication, database (045), deployment, README.

## 10.1.2

CodeQL's first findings (GitHub code scanning on 10.1.1), all fixed. Nothing changes for users: 24,040 generated tests, every level and topic, are identical before and after.

- **TeX text escaping:** the SQL tables (`shared/quiz/sql-output.ts`, names and column headers) and the cron schedules (`shared/quiz/linux.ts`) escaped only `_` or `*`. They now go through `texText` (`shared/quiz/tex-text.ts`, new), which escapes every TeX special, the backslash first (`\textbackslash{}`, `\{`, `\}`, `\$`, `\&`, `\#`, `\^`, `\_`, `\%`, `\~`). The SQL shown also doubles a quote inside a string.
- **Markdown report cells** (`shared/metrics-report.ts`) escape the backslash before the pipe.
- **A percent sign** in the Cloud availability options (`shared/quiz/gcp-output.ts`) is replaced everywhere, not only the first.
- **Lettered answers** (`shared/exercises/grade.ts`): the regular expression that recognises "a and c are true" had overlapping `\s+` and `\s*`, which backtracks in quadratic time on long runs of spaces (134 ms on 20,000). It now has one way to match: linear time, and the same answers accepted (300,000 random answers compared).
- `docs/security.md`: CodeQL in the routine, `texText`, and regular expressions on typed text.

## 10.1.1

Security release, from the review of 10.1.0 (see [docs/security.md](docs/security.md)). Nothing changes for users.

- **Dependencies:** hono 4.13.28 (wildcard middleware could be skipped by RegExpRouter, and five other advisories), @hono/node-server 2.2.0, vite 8.4.6 (dev server remote code execution), parse5 8.1.1 through jsdom 31.3.0; katex 0.19.8, Playwright 1.66.1, TypeScript 7.1.2 and the other minor and patch updates of Dependabot's npm group. `npm audit`: 0 vulnerabilities.
- **Client address behind a proxy:** `TRUST_PROXY=true` read `CF-Connecting-IP` first, a header nothing sets on Cloud Run: a client could send its own and escape the per-address sign-in limit. `true` now reads only the `X-Forwarded-For` entry `PROXY_HOPS` from the end (default 1); `TRUST_PROXY=cloudflare` reads `CF-Connecting-IP`. **Behind a Cloudflare tunnel, change `TRUST_PROXY=true` to `cloudflare`.**
- **Security headers** on every response: a Content Security Policy (scripts from the build only, no framing, no plugins), HSTS over HTTPS, `nosniff`, `X-Frame-Options`, `Referrer-Policy`, `Cross-Origin-Opener-Policy`, `Permissions-Policy`. Violations are reported to `POST /api/csp-report` and logged.
- **Request bodies over 1 MiB** are refused (`413 too_large`) before they are read.
- **At most four password hashes at once** (about 32 MiB each); the others wait, so sign-ins spread over many addresses cannot fill the instance.
- **CI:** `npm audit --omit=dev --audit-level=moderate` before the build; GitHub Actions pinned by commit SHA.
- `npm run check:security` (36 checks), in CI; `tests/e2e/security.spec.ts` (the headers, an inline script blocked and reported, a large body refused); the test server collects CSP reports in `/tmp/luma-e2e-csp.log`.
- Docs: `docs/security.md` (new), deployment, authentication, API, development, README, `.env.example`.

## 10.1.0

Account types and a management page of its own for the owner. See [docs/access.md](docs/access.md).

- **Account types:** every account is *Famille*, *Amis* or *Investisseurs* (`accounts.account_type`). An invitation names the type of the account it creates; without one, an account is a friend; the owner's is family. The owner changes an account's type on the management page.
- **The access grid** replaces *Moi seulement / Tous les comptes*: a line per area (maths, sciences, languages, computing, economics, discover, sounds), per vocabulary book imported, per workbook and for the written questions; a column per type (`content_access`).
  - An item needs its area and its own line. Luma's own books (courses, notes, formulas) and the characters follow their area.
  - **Protected content** (from a book, or under a licence that forbids commercial use) never opens to investors: its cell is greyed out, the server answers `409 protected_content`. A book is protected when imported (`vocab_books.from_book`); the owner can mark one it wrote, or one under an open licence, as not protected. Workbooks and the written questions are always protected.
  - A closed area leaves the home page and the welcome page of that type's accounts (`account.areas` in the session); its routes answer `403 not_allowed` (`POST /api/attempts`, `POST /api/quizzes` of its subjects, `/api/courses/*`, `/api/exercises/*`), its books are not listed.
  - One set of rules for the server and the browser: `shared/access.ts`; `server/access.ts` reads the grid, with a ten-second cache cleared on each change.
- **🛠 Gestion**, the owner's management page (`#manage/<section>`, the 🛠 button of the top bar): *📊 Tableau de bord*, *👪 Comptes* (accounts and types, invitations, feedback), *🔐 Accès* (the grid), *📤 Exports*. The settings page keeps *Joueurs*, *Compte*, *Données*.
- **Migration `044_account_types`** keeps what each account saw: every area open to every type; what was shared opened to family and friends. Every existing account but the owner's becomes a friend.
- Routes: `PUT /api/admin/access`, `PUT /api/admin/books/:id/protected`, `PUT /api/admin/accounts/:id/type`; `POST /api/admin/invites` takes `type`; `GET /api/admin` returns the accounts, the grid and its rows. `PUT /api/admin/books/:id`, `/api/admin/exercise-books/:id` and `/api/admin/bank` are gone. `VocabBookInfo.visibility` becomes `protected`.
- `npm run check:family`: 93 checks (the rules alone; investors, protected content, closed areas, type changes through the routes). `tests/e2e/family.spec.ts` covers the management page and the grid.
- Docs: `docs/access.md` (new), API, authentication, database, user guide, metrics, vocabulary, exercises, question bank, development, README.

## 10.0.0

The first release of the business plan's 10.x series: the measures that tell whether
Luma works, before payments (10.2). See [docs/metrics.md](docs/metrics.md).

- **The owner's dashboard**, a section of the settings page (`#settings/dashboard`, owner only), week by week in the owner's time zone:
  - **Gate 1:** families active in their 8th week (the bar marks 60%), learners whose first-try accuracy rises.
  - **Tiles:** active learners (10 answers or more in the week), active days per learner, week-8 retention, progress pages opened by a parent.
  - **Learning:** accuracy gain (last 4 weeks with answers against the first 4, median), delayed recall (cards answered 7 days or more after the last time), words newly known, levels passed.
  - **Use:** active families, first session within 24 hours, flags and feedback per 1,000 answers, accounts by invitation.
  - **Families by week of arrival**, the last 12 cohorts, share active in weeks 1, 2, 4 and 8.
  - **Column arithmetic** over 28 days against the 28 before, with the mistakes recognised from the answer: the carry left out, the borrow left out, the wrong remainder (`classifyAttempt`).
  - Totals only; in French, Spanish and English; tables on a phone keep their figures.
- **The weekly report:** *Rapport de la semaine* downloads the week as Markdown (`GET /api/admin/metrics/report`); `npm run metrics:report` prints it from the database of `.env`.
- **Events** (`events`): sign-ins (`session_start`), progress pages and book statistics opened (`progress_view`, through `POST /api/events`, once per half hour and player), the welcome page answered (`welcome_choice`).
- **Vocabulary snapshots** (`vocab_snapshots`): each player's words known and mastered once a UTC day, after the first request of the day and at maintenance.
- **Kept 13 months**, then purged by the maintenance run; both are in the account's data download. The privacy page says what is counted and for how long, in the three languages.
- Migration `043_metrics`. Routes `GET /api/admin/metrics`, `GET /api/admin/metrics/report`, `POST /api/events`.
- `npm run check:metrics` (66 checks: invented families, mistakes recognised, the routes on a fresh SQLite file, or on PostgreSQL with `CHECK_METRICS_POSTGRES`), added to CI; `tests/e2e/dashboard.spec.ts`.
- Docs: `docs/metrics.md` (new), API, database, development, architecture, authentication, user guide, README.

## 9.8.3

- **Documentation brought up to date with the code** (no change to the app):
  - `docs/api.md`: `GET /api/users/:id/quiz-stats` described, with its query and response; the index lists the sound, statistics, workbook and course routes; the subjects of `/api/users/:id/tests` include GitHub, deployment, Node.js and LinkML; `PUT /api/admin/exercise-books/:id`; `welcomed` in the layout.
  - `docs/development.md`: the source files added since 9.0 (welcome page, test statistics, home layout, sounds, KaTeX loader, question texts, formulas, notes, birds, sound building, vocabulary export); the checks `check:formulas`, `check:notes`, `check:birds`, `check:sounds` in the table and before a release; 229 browser tests in 48 files, and the spec files missing from the table; `check:quiz` takes about ten minutes; `CHECK_SHOW`; 17 in-app courses.
  - `docs/architecture.md`: what the maintenance imports at start (bank, workbooks, the courses', note and formula books) and the mistakes backfill; the test chunk at ~990 KB; `better-sqlite3` optional; `esbuild` and `espeak-ng`.
  - `docs/database.md`: migrations 041 and 042, the book kinds `sounds` and `formulas`, the LinkML levels, `welcomed`, the next migration number.
  - `docs/user-guide.md`: the welcome page; the other-side warning on a written card; English headings for Deployment and Node.js.
  - `README.md`: the LinkML test; the GitHub course's ten parts; statistics per test, the welcome page and the other-side warning; `check:birds`, `check:notes`.
  - Broken anchors fixed in `docs/birds.md` and in four code comments (`docs/progress.md`, which does not exist, now points to the user guide).
- **Removed `tests/e2e/zz-shot.spec.ts`**, a screenshot script left from making the presentation deck: it tested nothing.

## 9.8.2

- **e2e `other-side.spec.ts` was flaky** (failed in CI, then 2 times in 3 locally): its card part took the session's first card, which the scheduler may draw in another order, may be a choice card, or may be ᐃᓄᐃᑦ, whose sound *inuit* is also a right answer for its meaning *les Inuit* (so no warning, rightly). The test now finds, through the API, the words whose sound draws the warning, and answers past other cards until one of them comes. No change to the app.

## 9.8.1

- **CI: no step over 30 minutes.** `checks.yml` ran everything in one job (the generator checks, then the e2e suite twice), close to its 30-minute limit. It is now parallel jobs: *checks* (build, the content checks, now with `check:formulas`, the workbook check, the image), *questions* (`check:quiz` alone) and *e2e* on SQLite and PostgreSQL, two shards each. Every job and step has a timeout of 30 minutes or less. In `release.yml`, the wait for a Checks run on the tagged commit is cut from 44 to 27 minutes, and its steps have timeouts too. No change to the app.

## 9.8.0

- **Statistics for each test subject**, like a book's: at the top of the subject's progress page, tiles (tests, questions and share right, the last 30 days, days in a row), right and wrong answers over the last 30 days, the last 20 tests' scores, each topic (weakest first, all time and the last 30 days) and each level (tests, share right, best score). `GET /api/users/:id/quiz-stats` over every test of the subject, counted in `shared/quiz/stats.ts`; `src/quiz-stats.ts` reuses the book statistics' panels. docs/user-guide.md.
- **A welcome page for new players** (`src/welcome.ts`, docs/home.md#welcome): seven areas to choose from; the home page then shows only those (the rest hidden as *⋯ → Masquer* does, the chosen groups first), or *Tout montrer*. Shown once (`welcomed` in the home layout), and only to a player who has done nothing yet, has arranged nothing and hides nothing.
- e2e: `welcome.spec.ts`; the statistics in `overview.spec.ts`; `goHome()` answers the welcome page with *Tout montrer*.

## 9.7.0

- **The word's other side is a warning, not a mistake.** In a written card, typing the word's sound where its meaning is asked (*qamutik* for ᖃᒧᑎᒃ, rōmaji for a kanji), its meaning in another language (*sledge* for a French question), or its meaning where a kanji's readings are asked, now shows *⚠ C'est sa prononciation. On demande son sens, en français.* (or the like): nothing is graded or recorded, the box does not move, what was typed stays selected in the field, and the same card is answered again. The server says so with the verdict `other` (`otherSide()` in `server/vocab.ts`); a letter of a script, whose meaning is its sound, is not concerned. docs/vocabulary.md; e2e `other-side.spec.ts`.

## 9.6.2

- **iPhone: no keyboard on a written card** (seen on the Inuktitut syllabics, answered in Latin letters). The card gave its field the focus on the next frame; iOS opens no keyboard for a focus given outside a tap, and a field that already has the focus then opens none when tapped. On a touch screen the field now waits for the tap; on a computer it still takes the focus at once. A tap on a field that has the focus anyway blurs and focuses it, which opens the keyboard. e2e: `phone-keyboard.spec.ts`.

## 9.6.1

- **CI failed on a job that is not Luma's:** a third workflow (pytest, `actions/checkout@v4`, `actions/setup-python@v5`) and Python tests of another project (`tests/test_h001*.py`, `tests/test_policy_register.py`, their AHV data) had been pushed into the repository; their CSVs and Git LFS captures are not here, so collection stopped at import. They are removed. Luma's own workflows, `checks.yml` and `release.yml`, are unchanged and already on Node 24 actions (`checkout@v7`, `setup-node@v7`, `upload-artifact@v7`, `google-github-actions/*@v3`). No change to the app.

## 9.6.0

- **Physics: constants and equations** (`content/formulas/physics.json`, docs/formulas.md), a book in *Sciences* for every account: 50 constants (CODATA 2022, IAU nominal values) and 149 equations (mechanics, fluids, thermodynamics, waves, optics, electricity, magnetism, Maxwell's equations, relativity, quanta, nuclei, geometry), named in French, Spanish and English. It runs on the vocabulary engine, both ways: the constant or equation drawn by KaTeX, its name asked; then the name, the value or the equation asked.
- **A constant's value** is right at three significant digits or more, written as `6.67e-11`, `6,67·10⁻¹¹`, `6.67*10^(-11)` or `6.67\times10^{-11}`, with or without its symbol and unit; two digits are not enough. In multiple choice, its wrong options are the same constant with a digit or its power of ten changed.
- **An equation** is typed in LaTeX or on a plain keyboard (`F=ma`, `v0`, `lambda`, `dQ/dt`, `∂Q/∂t`, `\frac{\partial Q}{\partial t}`, `div E`), drawn as it is typed, and right in any equivalent form: `shared/vocab/formula.ts` parses both equations and checks the answer at random values of the symbols, where the book's equation holds, and that it stops holding when one moves (`F = F` is wrong). A product without a sign is read both ways (`1/2mv^2`).
- A fifth book kind, `formulas` (term language `zxx`), and migration 042; the book imported at start when it changes (`server/formulas.ts`); `npm run formulas:build`, `npm run check:formulas`; e2e `formulas.spec.ts`.

## 9.5.0

- **A LinkML course** (`src/courses/linkml/`, French, Spanish, English), *LinkML — a complete course*, in eight parts: the schema and its first commands; classes, slots, inheritance and `slot_usage`; types and enums, static and dynamic; constraints, keys, `any_of` and rules; data, inlining, validation and its plugins, conversion; the generators (JSON Schema, Pydantic, SQL, documentation, diagrams); URIs, mappings and RDF, OWL and SHACL; the project template, the linter, schemasheets, schema-automator, `SchemaView`, versions and linkml-map. Exercises with answers and sources for each part. As of the `linkml` package 1.12.
- **The 🔗 LinkML test** in *Informatique*: four levels, eight topics in two groups (*Écrire un schéma*, *S'en servir*), 128 written questions (`shared/quiz/linkml/`, ids `lm-…`). A new subject: `QUIZ_VERSION` stays 6. Migration 041 adds the four level ids to the `quiz_results` check (SQLite rebuilds the table, keeping its rows).
- `check:quiz` checks the LinkML questions; e2e: the course has 11 sections; the test's card, levels and groups; a test on generators and semantics, graded on the server; *Informatique* counts 11 cards.

## 9.4.0

- **The GitHub course, much expanded** (`src/courses/github/`, French, Spanish, English): ten parts instead of eight, 45 KB instead of 28 KB in English.
  - **Part 9 — Apps you can install:** GitHub Desktop, the CLI (`gh`), GitHub Mobile, editor extensions and github.dev; GitHub Apps compared with OAuth apps (permissions, repositories, tokens, webhooks, rate limits); installing, reviewing and suspending apps; authenticating as an app (JWT, one-hour installation tokens, eight-hour user tokens, the October 2026 stateless tokens of about 520 characters); an app token in a workflow (`actions/create-github-app-token`); building your own (manifest, keys, webhook signatures, rate limits).
  - **Part 10 — Around the code:** GitHub Pages (from a branch or a workflow, limits, domain verification), Packages and `ghcr.io`, Codespaces (dev containers, included core hours), Copilot (plans and AI credits since June 2026, the cloud agent and its review rules, code review, custom instructions).
  - **New sections:** tags, releases and immutable releases; notifications and Markdown; reviewing well; account security (2FA, passkeys, fine-grained tokens, deploy keys); Actions policies; runners, minutes and debugging; newer supply-chain helpers (reachability analysis, Copilot Autofix, security campaigns).
  - **Updated:** `pull_request_target` (refused fork checkouts in `actions/checkout`, blocked by default in public repositories from 2 December 2026), read-only caches for low-trust triggers and `cache-mode`, the example workflow on Node 22 and 24 with `actions/checkout@v7` and `actions/setup-node@v7`; two new exercises and their answers; sources for each new part.
- **The 🐙 GitHub test:** a third group, *Outils et plateforme*, with two topics, `ghApps` and `ghPlatform`, and 32 new questions over the four levels (160 in all). `QUIZ_VERSION` 6; the new kinds are in `AVAILABILITY` from version 6, so saved tests are rebuilt unchanged. A wrong answer points to Part 9 or 10.
- e2e: the course has 13 sections; the GitHub test's three groups; a test on the two new topics, graded on the server.

## 9.3.1

- **The cuneiform test failed in CI** (`document.fonts.check` false for 20 s). The three-glyph icon cuts shared the names of the whole fonts (*Noto Sans Cuneiform*, *Noto Sans Egyptian Hieroglyphs*), with a narrower range: a family split that way left Chromium, at times, reporting the whole font as not loaded. They are now a family of their own, *Luma Icons*, placed before those two in `--font`; the home page still fetches only the cuts (6 KB). The test loads the font as the page would (`document.fonts.load`), then checks it, as the lesson tests do.

## 9.3.0

- **Letters to type, for every language:** a written card shows, under the field, the Latin letters its book's answers use that a French, Swiss, Spanish or German keyboard lacks (ł in Inuktitut, š ž č in Bulgarian and Georgian, ā ḥ ṣ ʿ in Arabic and Aramaic, ṁ ṟ in Malayalam, þ in the runes…), after the language's own row. Taken from the whole book and direction, never from the word asked; at most 24 (`shared/vocab/letters.ts`, `letters` on the session's cards, cached ten minutes per book, emptied by an import).
- `check:vocab`: which letters are offered; e2e: an invented book with ł and ŋ (`tests/e2e/fixtures/vocab-letters.json`).

## 9.2.0

- **The home page loads about ten times less.** The code it fetches drops from 4.7 MB (1.6 MB gzip) to 560 KB, sent as 146 KB:
  - The tests (every generator and written question, 3.5 MB), the experiments and KaTeX come only when first opened (`import()`); the home page, the progress page and the settings import the light parts of `shared/quiz` only; the prompts and explanations of the generated questions moved to `src/quiz-i18n-questions.ts`, the experiments' names to `src/discover/names.ts`, the question bank's loading to `src/bank-load.ts`.
  - **Compressed once, at build:** every text file of `dist/` is also written as `.br` and `.gz`, and the server sends the one the browser accepts. Before, nothing was compressed unless a proxy did it.
  - **Fonts:** Fontsource's CSS for twelve script fonts (Tibetan, Malayalam, Inuktitut, Hebrew, Arabic, Georgian, Cyrillic, Greek, Runic, Imperial Aramaic…) has no unicode range, so any emoji or "＋" made the browser fetch them all. They are now declared with their scripts' ranges (`src/fonts-scripts.css`), and the course icons 𒀭 𒀝 𓋹 come from three-glyph cuts (3 KB each) instead of the whole cuneiform and hieroglyph fonts (870 KB). Fonts on the home page: 2.1 MB → 80 KB.
- **🎯 Difficult words:** on a book's page and a shelf, once a word has been missed, a session of the cards answered wrong most often, as many as the cards per session, the most missed first (`purpose=hard`).
- **Which words are where:** on a book's statistics, *acquis*, *connus*, *en cours* and each column of *Cartes par boîte* list their words, the most missed first (`GET /api/vocab/books/:id/words`).
- **Layout:** a group on one line no longer clips its cards' borders and focus ring at the strip's edges; in *Paramètres*, the player's parts lose one frame, and the reading choice per course goes under the course's name on a phone instead of being cut short (*With the ques…*).
- `check:vocab`: the difficult-words session; e2e: its button and session, the level and box lists.

## 9.1.1

- **The release image failed at start** (`EACCES: mkdir '/app/content/notes/sounds'`): bundled into `dist-server/index.js`, `notes-build.ts` took itself for the program and built the note books inside the server. Its command check now goes by name too, as the other scripts' (and `birds-fetch.ts`'s), and the server no longer imports the build at all: `server/notes.ts` finds the books itself.
- **The note books were missing from the image:** `build:server` now copies `content/notes` beside the bundle, as `content/courses`; the server reads them from the sources or from `dist-server/content/notes`.
- `check:notes`: the server reads the books where the build writes them, does not import the build, and `build:server` copies them. Rehearsed as the release does it: maintenance then the server, on PostgreSQL, from the image's files only, read-only, as an unprivileged user.

## 9.1.0

- **Musical notes in 🎧 Sons** ([Notes](docs/notes.md)), two books built into the app and shared with every account:
  - **Notes à l'oreille** (20 cards): a note heard after middle C (C4 to C5), then the five black keys, then the note alone.
  - **Notes sur la portée** (26 cards): a whole note on the treble staff (C4 to A5) or the bass staff (E2 to C4), with its ledger lines; heard once answered.
- **Names in three languages:** choices in the interface's language (*do ré mi*, *do re mi*, *C D E*); typed, any of the three, and a black key by either name or with a sign (*C#*, *Db*, *do#*, *ré♭*). After the answer, the pitch (*B4*) and *clé de sol*, *clé de fa*, *après do* or *sans repère* in the interface's language.
- **Nothing recorded:** `npm run notes:build` synthesizes every sound (eight decaying partials, equal temperament, A4 = 440 Hz) and draws every staff (SVG to PNG; the clefs' outlines from Noto Music, SIL OFL, with its licence in `content/notes/`). The books (1.5 MB) are committed and imported at start whenever they change (`server/notes.ts`).
- **Sound books:** an entry may have a picture too; then the picture is the question and the recording plays with the answer. A sound book's groups are said in the interface's language.
- `check:notes` (in CI) and `notes.spec.ts`.

## 9.0.2

- **`npm run birds:fetch` no longer stops at a busy xeno-canto:** a 502, 503, 429 or dropped connection is tried again after 2, 5, 15 and 30 s (or the server's *Retry-After*); a bird or recording still unreachable is left out, named at the end of the run, and fetched by the next run (what is downloaded is kept). A download refused (404, 403) is left out too. One second between birds.
- `check:birds`: a fake xeno-canto answering 502 then 200, and 503 for good.

## 9.0.1

- **`npm run birds:fetch` seemed to do nothing:** its hidden key prompt was wiped by readline as it started waiting, leaving a blank line. The key is now read from raw keyboard input: the prompt stays, a * shows for each character (pasting works), Backspace and Ctrl+C work.
- **Progress and errors:** a line per bird (`[12/42] Sylvia atricapilla`) and "Searching xeno-canto…" after the key; a network failure names the host and its cause (`ENOTFOUND`, a refused connection) instead of "fetch failed".

## 9.0.0

- **A new section, 🎧 Sons: recognising sounds, starting with birds** ([Birds](docs/birds.md)). Three bird books: *Oiseaux d'Europe* (42), *Oiseaux de Méditerranée et des Baléares* (42, the Balearic warbler and shearwater, Eleonora's falcon…), *Oiseaux de Suisse et des Alpes* (41, the wallcreeper, the capercaillie…). A card plays a recording; the answer is the bird's name, chosen among four at first, typed from box 3 (in French, Spanish or English, an optional part left out, or the scientific name). After the answer: the scientific name, song or call, and the recording's credit.
- **Songs first, calls later:** a bird's call joins the new cards once its song has reached box 3; a bird with no usable song starts with its call.
- **`npm run birds:fetch -- europe | mediterranean | alps | all`:** fetches from xeno-canto's API (version 3; the free key typed in at a hidden prompt, never stored or printed) a song and a call per bird: quality A or B, no other species in the background if possible, a licence that allows trimming (no ND), the book's countries first; trims each to 20 s of mono MP3 with ffmpeg; writes `data/birds/<book>/birds.json`, the recordings and `CREDITS.md`. Recordings stay in `data/`, never in the project. `--dry` shows the choice without downloading; a stopped run resumes.
- **Sound books in the vocabulary engine:** a fourth kind of book, `sounds`; an entry's `audio` file, read by `vocab:import` (MP3, Ogg, Opus, M4A, WAV, at most 4 MB) and stored once by its SHA-256 (migration `040_vocab_sounds`: the kind allowed, `vocab_sounds`, `audio` on `vocab_entries`); `GET /api/vocab/sounds/:hash`; `vocab:export` writes the recordings back; only the "recognise" direction; kept off the language shelves. The species lists (names only, IOC/CINFO/SEO) are in `content/birds/`.
- **Home page:** the *Sons* group, after *Caractères*; it can be hidden or moved like the others.
- `check:birds` (in CI): the lists, the choice of a recording, the whole fetch against a fake xeno-canto, the format, a call waiting for its song; `birds.spec.ts` on an invented sound book (tones, invented birds).

## 8.11.0

- **Two new courses, two living alphabets** ([Language courses](docs/language-courses.md)):
  - **🌹 Bulgarian** (`bulgarian`, `bg`): Cyrillic and where it was born (Preslav, after Cyril and Methodius's Glagolitic); the 30 letters in three steps (as in English and false friends, the letters from Greek, the Slavic letters with ъ and щ); the article at the end of the word (градът, жената, селото), "to be" and questions with ли; numbers to a hundred. 40 words, 30 letter cards.
  - **🍇 Georgian** (`georgian`, `ka`): the three scripts (asomtavruli, nuskhuri, mkhedruli) and the mtavruli capitals; vowels and first consonants; aspirates and ejectives (ქარი wind, კარი door); the last ten letters and the consonant clusters; greetings ("victory"), no gender; counting by twenties. 39 words, 33 letter cards.
- **Answers** in the script or in Latin letters: the `bulgarian` fold and `bg` rules (the official transliteration, *ž č š ă c x* also accepted); the `georgian` fold and `ka` rules (the national transliteration, the ejective's apostrophe counted, the scholarly dots and the Mtavruli capitals accepted).
- **Sounds:** both courses can be listened to, from the script, in eSpeak NG's Bulgarian and Georgian voices ([Sounds](docs/sounds.md)): 175 and 101 sounds, words of the lessons and letter cards.
- **Fonts:** Noto Sans's Cyrillic subsets and Noto Sans Georgian (`@fontsource/noto-sans-georgian`, SIL OFL), for Mkhedruli, Mtavruli, Asomtavruli and Nuskhuri; Cyrillic and Georgian runs in a lesson are marked `lang="bg"` and `lang="ka"`.
- `check-lessons` and `check-vocab` cases for both keys; an e2e test of both courses (fonts, language, answers in both alphabets, the apostrophe, a ▶). The app now has 1,000 lesson exercises.

## 8.10.0

- **A new course, 𐡀 Imperial Aramaic** (`aramaic`, language `arc`; [Language courses](docs/language-courses.md)): the written Aramaic of the Assyrian and Persian empires, about 600–330 BCE, in five lessons: the script and its first eleven letters, the second half of the alphabet, the states of the noun (*mlk*, *mlkʾ*, *mlkyn*, *mlkyʾ*; *zy*), the Persian kings' names and the Elephantine papyri with the greeting of a letter, then the number signs and the dating of a contract. 34 words; 28 cards for the letters (sound or name) and six number signs, in the *Caractères* group.
- **The script:** right to left in Noto Sans Imperial Aramaic (`@fontsource/noto-sans-imperial-aramaic`, SIL OFL), loaded for U+10840–1085F only; each run is set apart (`<bdi dir="rtl" lang="arc">`).
- **Answers** in letters or consonant transliteration, the `aramaic` fold and the vocabulary's `arc` rules: ʾ may be typed ', ʿ `, *š* *sh*; ḥ ṭ ṣ without their dot; added vowels ignored; *mlk* stays apart from *mlkʾ*, *ʿbd* from *ʾbd*.
- **An English meaning's short side after " / ":** a word of its own is accepted alone (*recklessness* for "lack of scruple / recklessness"), besides the end it may replace (*to go down* for "to go up / down"). A short function word alone (*down*) still is not.
- `check-lessons` and `check-vocab` cases for Aramaic and the slash rule; an e2e test of the course (font, direction, transliteration, the letters among the characters).

## 8.9.1

- **The reading in Latin letters, chosen per course** ([Vocabulary › The reading in Latin letters](docs/vocabulary.md#the-reading-in-latin-letters)): a language course's words and letters share one choice, set on either book's page or in *⚙️ Paramètres › 👁️ Affichage*, which now lists every course and book with readings, one line and one list each. The common choice for every book and the *same choice in every book* box are gone; a shelf session follows each word's own course (`sourceBook` on the card). Stored as `users.prefs.readings` by course key; 8.9.0's per-book choices fold into their course, its common choice stays the default of a course without one.
- **The home page's groups keep their order** ([Home page](docs/home.md#arranging)): what waits no longer moves a group to the top; it still comes first inside its group, and *N en attente* beside the group's title says what waits in it.

## 8.9.0

- **⚙️ Settings, reorganised** ([User guide › Settings](docs/user-guide.md#settings)): the account page becomes *⚙️ Paramètres*, in sections: *👤 Joueurs*, *🔑 Compte*, *📦 Données*, and for the owner *📚 Contenus* and *👪 Famille*. Tabs on a wide screen, a drop-down list on a phone. *Joueurs* shows one player at a time, chosen in a list (the player in play first), in parts that open and close: display, activities, sharing, own sign-in; adding a shared player sits under it. Activities come in one group per subject, closed until opened, with their count (*3 sur 3*) and *Tout* / *Rien*. *Contenus* lists the books by language, then workbooks and questions, with a search box.
- **The browser's Back button leaves the settings:** the page has its own history entry, `#settings/<section>`; Back (the browser's or the page's) returns to the screen it was opened from, changing section does not add entries, and a reload stays on the section.
- **The reading in Latin letters is each player's own, on every device** ([Vocabulary › The reading in Latin letters](docs/vocabulary.md#the-reading-in-latin-letters)): *Toujours* / *Après la réponse* / *Jamais*, for every book and per book, is kept with the player on the server rather than in the browser, and set from the book's page or from *👁️ Affichage* in the settings. A choice a device held before moves to the player the first time the book opens there.
- **Migration `039_user_prefs`:** `prefs` on `users`; `PUT /api/users/:id/prefs` ([API](docs/api.md#put-apiusersidprefs)), for the player's account or the player's own session; `prefs` returned with the player and in the data export.
- **A *Caractères* group on the home page:** the books of characters (kana and kanji, each script course's letters or signs) leave *Langues* for a group of their own, after it.
- `settings.spec.ts`: sections and the address, Back and Forward, a reload, the phone's list, one player at a time and *Tout* / *Rien*, the reading synced between two devices and its validation, the new home group. `auth`, `family`, `sharing` and `workbook` specs follow the new page.

## 8.8.0

- **🦁 Linear Elamite, a script course** ([Language courses](docs/language-courses.md)): 5 lessons, 20 exercises, 36 words, in French, Spanish and English, with 144 sign cards. The script of Elam, southern Iran, about 2300–1880 BCE, deciphered in 2022: its story and the debate around it, how its vowel, syllable and consonant signs work, the five vowels, the a, e and i, o, u and ů series, the consonant signs, then names: Hatamti, *zemt* "king", Eparti, Puzur-Sušinak, Sušinak, Napireša. Values follow Desset's latest table; the numbered readings of the 2025 plate (*hi* for *he*, *ku₂* for *ko*) are given and accepted. Each card shows the sign's number and its region (general, south-west, south-east).
- **Luma Linear Elamite, a font of the 348 signs** (`fonts/linear-elamite`, SIL Open Font License): drawn by Joachim Piguet after the sign list of Desset et al. 2022, numbered LE001–LE348 and encoded at U+E001–U+E15C in the Private Use Area until Unicode encodes the script. Sources, readings table and build scripts are in the folder; `src/fonts/LumaLinearElamite.woff2` (80 KB) is fetched only when a page shows a sign.
- **The `elamite` fold:** strict answers count in signs or in transliteration, with *ů* typed *u* and *š* typed *sh*; the vocabulary books accept the same (`elx`). The key row writes *š* and *ů*.
- `lessons.spec.ts`: the course, its font and its answers; `check:lessons` and `check:vocab` cover the new key.

## 8.7.0

- **📦 Node.js et npm, a test and a course** ([Question generators › Node.js and npm](docs/question-generators.md#nodejs-and-npm)): four levels, *Débutant* to *Expert*, eight topics in two groups, *La plateforme Node.js* (the runtime and its versions, ESM and CommonJS, the event loop, promises and streams, the built-in APIs) and *npm et l'écosystème* (`package.json` and semver, installing, lockfiles and workspaces, publishing, security and the supply chain). 128 written questions in French, Spanish and English, current as of November 2026: the yearly release model from Node 27, `require(esm)`, type stripping, Corepack leaving Node 25, npm's token changes after the 2025 worms, trusted publishing, `min-release-age` and pnpm's script approval. The course *Node.js et npm — un cours complet* has a part per topic, exercises with answers and sources; a wrong answer links to its part.
- **Migration `038_node_levels`:** the four new level ids allowed in `quiz_results.level`.
- The *Informatique* group now has ten cards.
- `github-deploy.spec.ts`: the Node.js card, levels and groups, and a supply-chain test in English graded on the server; `courses.spec.ts` covers the course.

## 8.6.0

- **ᚱ Runes, a script course** ([Language courses](docs/language-courses.md)): 5 lessons, 20 exercises, 38 words, in French, Spanish and English, with 69 rune cards (Elder Futhark, Younger Futhark, Anglo-Saxon futhorc). The Elder Futhark and its three *ættir*, with the rune names and how they are reconstructed; reading Proto-Norse, the golden horn of Gallehus (*ek hlewagastiz holtijaz horna tawido*), *alu*, *erilaz*; the sixteen runes of the Younger Futhark, one rune for several sounds, and a runestone written for the course on the Swedish model; the Anglo-Saxon futhorc, its new vowels, the Rune Poem, and Old English in runes.
- **The `runes` fold:** strict answers count in runes or in transliteration, and *þ*, *ŋ*, *æ* typed *th*, *ng*, *ae*. The vocabulary books accept the same (`gem`). The key row writes *þ*, *æ*, *ŋ*, *ï*.
- **Font:** Noto Sans Runic, bundled; lesson text sets each run of runes in it, a little larger.
- **Linear Elamite** is not added: it is not yet in Unicode, and no font for it is released under a licence the app can ship.
- `lessons.spec.ts`: the course, its font and both ways of answering; `check:lessons` and `check:vocab` cover the new key.

## 8.5.1

- **Updates and redraws no longer stall:** a vocabulary session, test or experiment left open by going back to the home page, rather than stopped, kept the app from ever reloading for a new version or redrawing the home page, so it took a tap on *Mettre à jour*. Such an activity now holds the update only ten minutes after the last tap or key. Vocabulary answers are saved one by one, so nothing is lost but the place in the session.
- **Lists of meanings separated by commas:** *son, boy* accepts *son*, *boy*, or both in any order, as a semicolon already did. Not for a sentence (*Yes, I am fine.*), a phrase opened by *yes*, *no*, *well* and the like (*yes, of course*), a side of more than four words, or German answers, where a comma joins a word's forms or the objects of one verb ([Vocabulary › What the books' notation accepts](docs/vocabulary.md)). No book needs changing.
- `update.spec.ts`: a session left open behind the home page lets the update through after ten minutes; `check:vocab`: 18 cases for lists.

## 8.5.0

- **🛷 Inuktitut, a language course** ([Language courses](docs/language-courses.md)): the Inuktitut of Nunavut, 14 lessons, 56 exercises, 100 words, in French, Spanish and English, with 81 syllabics cards. Syllabics and their chart, long and double sounds, greetings, pronouns that count one, two and many, words built from a base, postbases and an ending, the present and its dual, *-nngit-* and questions, number and possession, five cases and the sound changes at their joins (*Iqaluit*, *Iqalunni*), time postbases, *-juma-*, *-gunnaq-*, *-lu*, "a dog" and "the dog" with the ergative *-up*, numbers, family and seasons, then a reading, the inuksuk and Inuit Qaujimajatuqangit.
- **🏔️ Tibetan, a language course**: the Tibetan of Lhasa, 14 lessons, 56 exercises, 126 words, with 62 letter and stack cards. The script, the thirty letters and their tones, vowel signs, how a syllable is built, from spelling to Lhasa speech, greetings, *yin*, *red*, *yod*, *'dug*, *yod red*, negation and questions, the genitive and particles, present and future, past stems and the ergative, respectful words, numbers, Tibetan digits and the days, then a reading and *oṃ maṇi padme hūṃ*. Each word in script, Wylie and pronunciation.
- **Answers in either writing:** the `inuktitut` fold reads syllabics into Roman spelling, the `tibetan` fold reads the script into Wylie letters; lessons and the vocabulary books (`iu`, `bo`) accept either.
- **Fonts:** Noto Sans Canadian Aboriginal and Noto Serif Tibetan, bundled; lesson text sets each run of syllabics or Tibetan in its font, Tibetan larger and with room for its stacks.
- `lessons.spec.ts`: both courses, their fonts and both ways of answering; `check:lessons` and `check:vocab` cover the new keys.

## 8.4.1

- **Transliteration letters on every device:** the Egyptological ꜣ and ꜥ (*wḏꜣt*, *ꜥnḫ*) showed as empty boxes, and ḥ ḫ ṯ ḏ came from whatever font the device had, because the app's font, Atkinson Hyperlegible Next, does not have them. They now come from Noto Sans's Latin Extended faces, bundled and declared by unicode range (`src/fonts-translit.css`), so nothing is fetched until a page shows one; upright, italic and bold.
- `lessons.spec.ts`: the Egyptian lesson checks that this face is loaded.

## 8.4.0

- **🦙 Quechua, a language course** ([Language courses](docs/language-courses.md)): Southern Quechua of Cusco in Peru's official alphabet, 16 lessons, 64 exercises, 146 words, in French, Spanish and English. The alphabet and stress; plain, aspirated and ejective stops and the uvular *q*; greetings and the inclusive and exclusive "we"; *kay* and *-mi* / *-chu*; plural and possession; ten case suffixes; the present and *-chka-*; the evidentials *-mi*, *-si*, *-chá* and the other enclitics; the two pasts *-rqa-* and *-sqa-*; future, commands and conditional; derivational suffixes (*-chi-*, *-ku-*, *-naku-*, *-pu-*, *-mu-*); object suffixes (*-wa-*, *-yki*, *-sunki*); nominalizers and *-spa* / *-qti-*; numbers and kinship by the speaker's sex; a tale of the fox and the condor written for the course, and *ama suwa, ama llulla, ama qilla*.
- **The `quechua` fold:** strict answers typed with five vowels (*Qosqo*), in Spanish spelling (*huasi*, *jatun*) or with *-nchis* count; aspirates, ejectives and *k* / *q* stay apart. The key row writes *ñ* and the ejectives.
- No sounds for Quechua: eSpeak NG has no Quechua voice.
- The course's words are a vocabulary book with its card under *Langues*, like the other courses.
- `lessons.spec.ts`: the Quechua course, its spellings and its key row.

## 8.3.0

- **🐙 GitHub, a test and a course** ([Question generators › GitHub](docs/question-generators.md#github)): four levels, *Débutant* to *Expert*, eight topics in two groups, *Travailler ensemble* (repositories, issues and Projects, pull requests, organisations and process) and *Automatisation et sécurité* (branch protection and rulesets, Actions, secrets and OIDC, Dependabot, CodeQL and secret scanning). 128 written questions in French, Spanish and English. The course *GitHub — un cours complet* has a part per topic, exercises with answers and sources; a wrong answer links to its part.
- **🚀 Déploiement, a test and a course** ([Question generators › Deployment](docs/question-generators.md#deployment)): the same shape for deployment systems in general, *Les fondements* (pipelines and artifacts, containers, release strategies, operations: SLOs, incidents, DORA) and *Les outils* (infrastructure as code, Terraform and OpenTofu, Kubernetes, GitOps and managed platforms, Cloud Run in depth). 128 written questions; the course *Systèmes de déploiement — un cours complet* uses Luma's own release as its worked example.
- **Migration `037_github_deploy_levels`:** the eight new level ids allowed in `quiz_results.level`.
- The *Informatique* group now has nine cards.
- `tests/e2e/github-deploy.spec.ts`: both cards, levels and groups; a GitHub Actions test on a phone and a Terraform test in Spanish, graded on the server. `courses.spec.ts` covers both courses.

## 8.2.1

- **Books of characters** (kana and kanji, a course's letters) get the rōmaji setting too: *Jamais* takes the reading off the player's words shown under a character once answered. A kana's or a letter's sound is the answer and stays. The setting follows the common choice like the other books, or the book's own.
- `characters.spec.ts`: the setting offered on the Characters book; with *Jamais*, 学校 under 校 without *gakkō*.

## 8.2.0

- **The reading in Latin letters can be switched off** ([Vocabulary › The reading in Latin letters](docs/vocabulary.md#the-reading-in-latin-letters)): rōmaji and transliterations get a third choice, *Jamais*, beside *Toujours* and *Après la réponse*: nothing under the word, under the options, in the verdict or in the book's word list.
- **For every book at once, or one book:** the setting is common to every book of every language (*Le même choix dans tous les livres*, ticked by default); unticked, a book keeps its own. A language's shelf page shows and sets the common choice, which its mixed sessions follow (before, they always showed the reading).
- **Offered wherever there is a reading:** every book with entries that have one (the words of the Arabic, Hebrew, Persian, Greek, Malayalam, Egyptian and Sumerian courses among them), not only the script languages listed before. The book listing gives `readings`, the number of such entries.
- Letter and kanji cards are unchanged: their sound is what is asked.
- `vocab.spec.ts`: never shown on a Japanese card, the common choice followed by another book, a book's own choice kept, the shelf setting it.

## 8.1.1

- **A test's settings on a computer** fit the screen's height again with room to spare: the topics a little tighter in the two-column layout (row gaps and padding), the 1.5rem side padding of 8.1.0 dropped. `quiz.spec.ts` "on a large screen" failed in CI, where the fonts render a few pixels taller: the page now ends about 50 px above 900 instead of 6.

## 8.1.0

- **Tablet and computer** (docs/development.md#screen-sizes): the screens that were a phone's column everywhere — a question, the columns, a vocabulary card, the labs, settings — are 40rem wide on an upright tablet and 44rem on a tablet on its side or a computer; the labs' pictures (Mandelbrot, orbits, curves) grow with them. Phones are unchanged.
- **A book's page on a large screen:** the reviews and the session settings in a sticky column on the left, the lessons beside them, as a test's settings already were. On a phone, the same order as before.
- **Signs in the lessons' tables** (hieroglyphs, cuneiform) larger: the sign is what the row is about.
- `tests/e2e/screens.spec.ts`: the layout on a computer, an upright tablet and a phone.

## 8.0.1

- **iPhone, a test's levels:** Safari does not lay out a `fieldset` as a grid, so the four level buttons grew several times their height and covered the topics. The buttons now sit in their own grid (`.levels-grid`) inside the fieldset.
- **iPhone, the home page:** a group on one line (a sideways scroll container) was shrunk by Safari below its cards, cutting their bottom (the status, "N to review"). The groups are laid out as grids instead of nested column flexboxes, so each line is as tall as its tallest card.

## 8.0.0

- **Sounds of the courses** ([Sounds](docs/sounds.md)): 🌴 Malayalam, 𓋹 Egyptian, Sumerian and Akkadian can be listened to. A ▶ follows each word of the lesson text that has a sound: the italics (the transliterations), the letters in the tables of signs, the Malayalam runs and proverbs; its tooltip gives the reading (*Écouter « nefer »*). The Malayalam letter cards show a ▶ once answered. Exercises have none, so nothing gives an answer away. One sound plays at a time.
- **How they are made:** `npm run sounds:build` renders the lessons as the browser does (`soundTargets`, `src/sound-targets.ts`, shared by both), turns each word into speech (`server/pronounce.ts`: Malayalam from its script with eSpeak's Malayalam voice; Egyptian in the Egyptological school reading, Akkadian in the usual reconstruction with its stress rule, Sumerian with the conventional sign values, as eSpeak phonemes), synthesises it with eSpeak NG (WebAssembly, a dev dependency, GPL, not shipped) and encodes a mono MP3 with ffmpeg. 1,700-odd sounds, named by a hash of what they say: a word met twice is one file, a build makes only what changed. For the ancient languages only words written the same in the French, Spanish and English lessons are spoken.
- **Served:** `GET /api/courses/:id/sounds` (the list) and `GET /api/courses/:id/sounds/:file` (the MP3, cached for good); the lesson view says whether its course has sounds.
- **Checks:** `npm run check:sounds` fails on a missing sound or a stale `sounds.json`; `check:lessons` checks the readings (*nfr* "nefer", *šarrum* stressed on its first syllable, *e₂-gal* "egal", a chillu alone said after a); `tests/e2e/sounds.spec.ts` (three tests) plays a word of an Egyptian lesson and a Malayalam letter, and checks that exercises have no ▶.
- KaTeX's stylesheet is imported by `src/main.ts` instead of `src/markdown.ts`, so the lesson renderer also runs under Node for the build.

## 7.10.1

- **Home page:** a card with something waiting showed blue triangles at its rounded corners in every browser. Its cell was marked `is-due`, a class the vocabulary statistics already paint blue; it is now `activity-waiting`, and only the card's border turns red. `tests/e2e/home-arrange.spec.ts` checks that nothing is painted behind a waiting card.

## 7.10.0

- **Home page, one line per group** (`src/home-layout.ts`, [Home page](docs/home.md)): each group shows its cards on one line, scrolled sideways, with its number of cards; its title (▸) opens it whole and closes it again. The groups now stand one under the other at every width. What is opened is kept per player.
- **What waits first:** a card with words to review or notions to revise comes first in its group, the largest number first, and its group first on the page, with *N en attente* beside the title; once done, both go back to the set order.
- **Arranging, as on a phone:** every card has a ⋯ with *✥ Réorganiser l'accueil*, *＋ Ajouter une activité* and *✕ Retirer de l'accueil*. In arranging mode the cards tremble and show − and ◀ ▶ (or are dragged), groups show ▲ ▼ and *＋ Ajouter* with the group's removed activities; *✓ Terminé* ends it. Removing and adding use the account's hidden list (*Activités affichées*), so only the player's account may; the order may also be set by the player in its own session.
- **Stored:** `users.layout` (migration 036), `PUT /api/users/:id/layout`, cleaned by the server (`layoutOf`).
- **Tests:** `tests/e2e/home-arrange.spec.ts` (three tests); `check:family` checks the layout route; the wide-screen test follows the new layout.

## 7.9.1

- **Vocabulary export on the owner's page only.** The links on the book pages are gone, and so are `GET /api/vocab/books/<id>/export` and `GET /api/vocab/export`. The owner's Account page (*👪 Famille et amis*) has *Exporter le vocabulaire*: every book with its word count and a *⬇️ JSON* link, and every book in one file, served by `GET /api/admin/books/<id>/export` and `GET /api/admin/vocab-export` (owner only, 403 for other accounts). `npm run vocab:export` is unchanged.
- **Checks:** `check:family` checks that other accounts get 403 and that the old routes are gone; the export's browser test moved to `tests/e2e/family.spec.ts`.

## 7.9.0

- **Vocabulary export.** `npm run vocab:export -- --list` lists every book (id, kind, languages, words, visibility, title); `npm run vocab:export -- <id>… | --all [--out data/export] [--images]` writes each as `<id>.json` in format 3, the format `vocab:import` reads: an export imported again gives the same book (checked by a round trip on the course books and the test books, pictures included). See [Vocabulary](docs/vocabulary.md#listing-and-exporting).
- **In the app:** a book's page has *⬇️ Export this book (JSON)* and *⬇️ All vocabulary (JSON)* (moved to the owner's page in 7.9.1).
- **Checks:** `check:family` checks that a member cannot export the owner's private book and that the owner can; `tests/e2e/vocab.spec.ts` downloads a book from its page and reads it back.

## 7.8.0

- **Course words on the home page:** every language course's vocabulary book, and the Malayalam letters, now has its card under *Languages*, with its words or cards due, beside the player's own books (`src/home.ts`). A language studied only through its course appears there too. A course book joins the shelf of its language when there is another book in it (the Latin course and a Latin book share *📚 Vocabulaire latin*), and is labelled with the course's icon and title. Course books can be hidden in the settings like any book.
- **🌴 Malayalam: a compendium of proverbs**, lesson 19: thirty-three proverbs in four themes (appearances, foresight, family and habit, folly and need), each with its reading, a word-for-word rendering and its sense, four exercises, and all of them in the course vocabulary as phrases, with five key words: 19 lessons, 76 exercises, 188 words. Lesson 18 points to it.
- **Tests:** the Malayalam test checks the course cards on the home page and the 19 lessons.

## 7.7.0

- **🌴 Malayalam**, the ninth language course: 18 lessons, 72 exercises, 150 words, in French, Spanish and English. See [Language courses](docs/language-courses.md).
  - **Script:** the vowels, the five rows of consonants and ള ഴ റ, vowel signs, the virama and the half-u, the chillus, conjuncts and their special readings, reformed and traditional print.
  - **Grammar:** greetings and the two "we", ആണ് and ഉണ്ട്, "to have" with the dative, plurals, adjectives and demonstratives, the seven cases and postpositions, present, past and future, imperatives and prohibitions, the infinitive and dative constructions (വേണം, -അണം, കഴിയും, അറിയാം, ഇഷ്ടം), participles, "if" and "when", questions and -ഉം.
  - **Malayalam today:** numbers, the clock, the Kollam era (1202 since August 2026), the spoken language, kinship terms of address, districts and Manglish.
  - **Readings:** five proverbs, the opening of Ezhuthachan's Ramayana, the first stanza of Kumaran Asan's *Veena Poovu*.
- **Letter cards:** a course may ship `letters.json`, a book of kind `characters` imported and shared with it; Malayalam has 96 cards (vowels, consonants, vowel signs, chillus, conjuncts), asked as the kana are. *🔤 Letter cards* on the course page. Characters books other than Japanese say "Which letter?" and "The sound, in Latin letters"; characters are met in the words of any book of their language.
- **Malayalam typed on any keyboard:** a course fold, `malayalam`, compares strict answers in a Latin key: കേരളം, *kēraḷaṁ* and *keralam* are one answer, *veedu* is വീട്, *njan* is ഞാൻ. The vocabulary book grades Malayalam the same way (exact: right; by the fold: accent).
- **Malayalam in lessons** is set in Noto Sans Malayalam (Malayalam subset), slightly larger than the text.
- **Word lists:** form labels *past*, *future*, *negative*, *vocative* are translated; the language names Persian, Hebrew and Malayalam too.
- **Landing page:** nine courses.
- **Checks:** `check:lessons` tests the new fold (script, ISO, Manglish, chillus, conjuncts, half-u; different words stay different): 179 lessons, 718 exercises, 1585 words in all.
- **Tests:** `tests/e2e/lessons.spec.ts` checks the Malayalam font, answers in Manglish, ISO and the script, a wrong word, and a letter card.

## 7.6.1

- **Landing page:** the lead mentions the eight language courses, and a new section presents them, with one word in Greek, Hebrew, Arabic and hieroglyphs and its reading.

## 7.6.0

- **📜 Hebrew**, the eighth language course: 19 lessons, 76 exercises, 165 words, in French, Spanish and English. Modern Hebrew first, then Biblical Hebrew. See [Language courses](docs/language-courses.md).
  - **Script:** the alef-bet, final forms, dagesh, the niqqud and reading without it.
  - **Grammar:** greetings and pronouns, nouns, plurals and the article, adjectives and demonstratives, prepositions with suffixes and possession (יש לי), the present, roots and the seven binyanim, past, future and imperative, infinitive, modals and negation, smikhut, numbers and their gender polarity, the clock, the week and the Hebrew calendar (5787, תשפ״ז), questions, ־ש and conjunctions.
  - **Hebrew today:** the revival, words from old roots, loanwords and slang, speech and register.
  - **Biblical Hebrew:** the vav-consecutive, word order and את; Genesis 1:1–5; the Shema and the Priestly Blessing; Psalm 23:1–4 and Ecclesiastes 1:2 and 3:1. The vocalised Masoretic text, without cantillation marks; the divine name is read *Adonai*.
- **Hebrew typed on any keyboard:** a course fold, `hebrew`, compares strict answers by their consonants, in the script with or without niqqud or in transliteration: שלום, שָׁלוֹם and *shalom* are one answer, *melech* and *melekh* are מלך, *eretz* and *erets* are ארץ. A row of buttons writes the 22 letters and the final forms.
- **Right to left:** Hebrew runs are set in Noto Sans Hebrew (Hebrew subset). A colon or semicolon now ends a right-to-left run, so that a Hebrew, Persian or Arabic word before "word: example" no longer swaps places with the example.
- **Word lists:** form labels *construct* and *with m. noun* are translated.
- **Checks:** `check:lessons` tests the new fold (script, niqqud, transliteration, *ch*/*kh*, *tz*/*ts*, the consonant ו; different words stay different); its wrong answers are now further from the right ones: 161 lessons, 646 exercises, 1435 words in all.
- **Tests:** `tests/e2e/lessons.spec.ts` checks the Hebrew font, the right-to-left runs, answers in transliteration, in the script and from the key row, and a wrong word marked wrong.

## 7.5.0

- **🌙 Arabic**, the seventh language course: 22 lessons, 88 exercises, 182 words, in French, Spanish and English. Modern Standard Arabic, with Quranic examples throughout. See [Language courses](docs/language-courses.md).
  - **Script:** the letters and their joining, vowel marks, shadda, tanwīn, hamza, tāʾ marbūṭa; the article and the sun letters.
  - **Grammar:** the nominal sentence, gender and agreement, demonstratives, iḍāfa and possessive suffixes, the three cases, prepositions, sound and broken plurals and the dual; roots and patterns, perfect and imperfect, negation, the ten verb forms, weak verbs, subjunctive, jussive and imperative, كان and إنّ and their sisters, relative clauses and questions, numbers and the Hijri calendar, participles, verbal nouns and the passive, conditions and time clauses.
  - **The Quran:** its structure and the script of the muṣḥaf (alif waṣla, dagger alif, verse and pause signs, tajwīd); al-Fatiha word by word; suras 112, 103 and 114; al-ʿAlaq 96:1–5 and the beginning of the Throne Verse. The Arabic text is quoted in the Ḥafṣ reading, with translations of the meaning.
  - **Arabic today:** the standard and the dialects (Egypt, the Levant, the Gulf, Morocco).
- **Arabic typed on any keyboard:** a course fold, `arabic`, compares strict answers by their consonants, in the script with or without vowels or in transliteration with or without dots: كتاب, *kitāb* and *kitab* are one answer, *ash-shams* is الشمس, *bismillah* is بسم الله. A row of buttons writes the letters.
- **Naskh:** Arabic in the Arabic course is set in Amiri (Arabic subset), with full vowel marks and verse signs; the lesson page carries the language taught (`data-script`). Gaps "…" stay at the end of a right-to-left run.
- **Word lists:** form labels *imperfect*, *accusative*, *article* are translated.
- **Checks:** `check:lessons` tests the new fold (script, vowelled script, transliteration, sun letters, digraphs, emphatics; different words stay different): 142 lessons, 570 exercises, 1270 words in all.
- **Tests:** `tests/e2e/lessons.spec.ts` checks the Naskh font, the right-to-left runs, answers in transliteration, in the script and from the key row, and a wrong word marked wrong.

## 7.4.0

- **🌹 Persian**, the sixth language course: 18 lessons, 72 exercises, 150 words, in French, Spanish and English, on the same template. See [Language courses](docs/language-courses.md).
  - **The script:** the 32 letters and how they join, the six vowels and why three are not written, the half-space, tashdid and the silent و.
  - **Grammar:** pronouns and "to be", nouns, the plural and the ezafe, possessive suffixes and comparison, داشتن and the prepositions, the two verb stems, present and را, simple past, compound verbs, continuous and perfect tenses, subjunctive and imperative, future and conditions, numbers, time and the Solar Hijri calendar, questions and relative clauses, the passive and polite speech (تعارف).
  - **Spoken Persian:** the colloquial language of Tehran, rule by rule (نون، خونه، میرم، میخوام، رو).
  - **Readings:** Ferdowsi and Saadi; Rumi, Hafez and a quatrain attributed to Khayyam.
- **Persian typed on any keyboard:** a course fold, `persian`, compares strict answers by their consonants, in the script or in transliteration: کتاب, *ketâb* and *ketab* are one answer, *mikhâham* and *mixaham* are می‌خواهم. A row of buttons writes the 32 letters and آ.
- **Right to left:** Persian (and Arabic) words in lessons are isolated right-to-left runs in Vazirmatn (Arabic subset), in text, tables and options; answer fields and word lists follow the direction of the script.
- **Checks:** `check:lessons` tests the new fold (script and transliteration, digraphs, half-space and ezafe, letters of one sound, Arabic letter forms; free answers unchanged): 120 lessons, 482 exercises, 1088 words in all.
- **Tests:** `tests/e2e/lessons.spec.ts` checks the right-to-left runs and their font, answers in transliteration, in the script and from the key row, and a wrong verb still marked wrong.

## 7.3.0

- **🏺 Ancient Greek**, the fifth language course: 24 lessons, 96 exercises, 173 words, in French, Spanish and English, on the same template. See [Language courses](docs/language-courses.md).
  - **Script and sounds:** the alphabet and the pronunciation of classical Athens, the standard transliteration, breathings, accents, iota subscript and punctuation.
  - **Nouns:** the cases, the three declensions with the article, adjectives and their positions, prepositions, pronouns (αὐτός and its three meanings, demonstratives, relative, τίς / τις), comparison and numbers.
  - **The verb:** present, imperfect and augment, εἰμί, future, first and second aorist and aspect, middle and passive, contract verbs, participles and the genitive absolute, perfect and pluperfect, aorist and future passive, subjunctive, optative, the -μι verbs, conditions and indirect speech.
  - **Readings:** Homer (the openings of the *Iliad* and the *Odyssey*, the dialect, the hexameter), Sophocles, Heraclitus, Plato's *Apology*, the Gospel of John.
- **Greek typed on any keyboard:** a course fold, `greek`, compares strict answers in Greek letters without accents or breathings and reads transliteration as Greek: *logos*, λογος and λόγος are one answer, as are *psychē*, *psuche* and ψυχή. A row of buttons writes the Greek letters. Answer fields follow the direction of the script typed.
- **Words with their reading:** every Greek word in the lessons' lists shows its transliteration under it, accepted as an answer in the vocabulary book.
- **Font:** Greek, polytonic included, is drawn in Noto Sans (Greek subsets only).
- **Checks:** `check:lessons` tests the new fold (accents, breathings, digraphs, nasal γ, iota subscript; free answers unchanged) and reads the course: 102 lessons, 410 exercises, 938 words in all.
- **Tests:** `tests/e2e/lessons.spec.ts` checks answers in transliteration and in Greek letters, the key row, and the readings.

## 7.2.0

- **𒀭 Sumerian and 𒀝 Akkadian**, the third and fourth language courses, in French, Spanish and English, on the same template. See [Language courses](docs/language-courses.md).
  - **Sumerian**, 12 lessons, 48 exercises, 86 words: cuneiform and its history, logograms, syllables and determinatives, the conventions of transliteration (indices, *ĝ*, sign names in capitals); nouns and the human and non-human classes, the plural, possessive suffixes, the cases (ergative, absolutive, genitive, dative, locative, terminative, comitative, equative), the copula and pronouns, the verbal chain from the intransitive to the transitive, the dimensional and modal prefixes, numbers and dates; reading royal inscriptions.
  - **Akkadian**, 14 lessons, 56 exercises, 101 words: the language and its syllabic writing, sounds and spelling, case and number, the construct state and adjectives, pronouns and suffixes, the root and the preterite, the durative and the perfect, imperative, precative and negation, the stative, the derived stems D, Š and N, the weak verbs, subordinate clauses and the subjunctive, numbers and the letter formula; reading the Laws of Hammurabi (§§ 196, 197, 200, the prologue) and the first line of Gilgamesh.
  - **Cuneiform as Unicode signs**, drawn in Noto Sans Cuneiform, larger than the text, in tables, exercises and the word lists, with the reading under each sign.
- **Answers typed on any keyboard:** Sumerian *digir*, *e2*, *du3* are *diĝir*, *e₂*, *du₃*; Akkadian *sharraku*, *shalmata* are *šarrāku*, *šalmāta*. Each course has its row of special letters.
- **Checks:** `check:lessons` reads the two new courses: 78 lessons, 314 exercises, 765 words in all.
- **Tests:** `tests/e2e/lessons.spec.ts` checks the cuneiform font, sign indices typed as digits, the Akkadian key row and *š* typed as *sh*.

## 7.1.0

- **𓋹 Hieroglyphic Egyptian**, the second language course: 21 lessons, 84 exercises, 168 words, in French, Spanish and English, on the template of the Latin course. See [Language courses](docs/language-courses.md).
  - **The script:** how hieroglyphs work and which way to read them, the transliteration alphabet and the Egyptological pronunciation, the 25 uniliteral signs, the common biliterals and triliterals with their phonetic complements, logograms and some thirty determinatives.
  - **The grammar of Middle Egyptian:** gender, number and the dual, the genitives and the nisbe, suffix, dependent and independent pronouns, prepositions, the adverbial, nominal and adjectival sentences, numbers and dates, verb classes and the infinitive, the *sḏm.f*, the *sḏm.n.f* and the stative, negation (*n sḏm.f* against *n sḏm.n.f*), participles, relative forms and *ntj*, the imperative and the future.
  - **Reading and symbols:** the offering formula part by part, the five royal names and the cartouche, the great symbols (ankh, djed, was, the eye of Horus), the crowns, the gods, ka, ba and akh and the judgement of the dead; the opening lines of Sinuhe and of the Shipwrecked Sailor.
  - **Every sign is a Unicode hieroglyph** (Gardiner numbers in the tables), drawn in Noto Sans Egyptian Hieroglyphs, larger than the text.
- **Answers typed as they are read:** a course fold, `egyptian`, compares a strict answer by its consonants, so *ꜥnḫ*, *ankh*, *anx* and *'nḫ* are one answer, and *nefer* is *nfr*. Free answers keep their vowels. Exercises on the difference between *h* and *ḥ* are choices.
- **Special letters:** a course lists the letters a keyboard lacks (`keys` in `course.json`); they appear as buttons under each exercise and write at the cursor.
- **Course Markdown:** hieroglyphs and cuneiform in a lesson are set apart in their font, in text, tables and options. The lesson's words show the reading under the signs.
- **Checks:** `check:lessons` reads the Egyptian course and tests the new fold (*ankh*, *nefer*, *sḏm.n.f*, *j/i/y*, free answers unchanged).
- **Tests:** `tests/e2e/lessons.spec.ts` checks the hieroglyph font, the key row writing *ꜥ* at the cursor, answers typed as read (*nefer*, *netjer*, *hotep*), and the readings in the word list.

## 7.0.0

- **Language courses.** A new group on the home page, *Cours de langues*, with complete courses written for the app, in French, Spanish and English. See [Language courses](docs/language-courses.md).
  - **🏛️ Latin**, the first: 31 lessons, 126 exercises, 410 words. From the alphabet and pronunciation through the five declensions, the four conjugations, pronouns, participles and the ablative absolute, indirect statement, comparison, the four tenses of the subjunctive and their clauses (purpose, result, *cum*, indirect questions, fear, characteristic), deponents, irregular verbs, the gerund and gerundive, conditionals, the uses of the cases, numbers and the calendar, indirect speech, to prosody and the hexameter; readings from Caesar (*BG* 1.1), Catullus 5 and the *Aeneid* 1.1–4.
  - **One template for every lesson:** what it is for, explanations with paradigm tables, examples, at least four exercises, a summary, the lesson's words. `check:lessons` enforces it.
  - **Exercises marked by the server,** filled in on the page: forms to type (macrons, *j* and *v* optional), choices, free translations matched against model answers and, when they differ, shown with the model for the player to mark right. Answers never reach the browser before a check; answers and scores are kept per player.
  - **The words of each lesson** form a shared vocabulary book, *Latin*, imported at start when it changed, for spaced repetition, with gender, genitive and principal parts (format 3). It opens from the course and stays off the *Langues* shelf, apart from your own Latin books.
- **Course Markdown:** italics may hold bold (*rosa **puellae***), and a line ending in `\` breaks the line, for verse.
- **Database:** migration `035_lesson_answers`.
- **API:** `/api/courses` (courses, a course, a lesson, check, override, reset). See [Language courses › Routes](docs/language-courses.md#routes).
- **Checks:** `npm run check:lessons`, in CI too: marking cases; the three languages agree on exercises, answers, choices and structure; the template; every answer typed back is right and a wrong one is not; at least five words a lesson, none taught twice.
- **Tests:** `tests/e2e/lessons.spec.ts`: strict, free and choice answers, a free answer marked right, everything kept after a reload; the shared vocabulary book; a lesson on a phone, without sideways scrolling.

## 6.37.0

- **Vocabulary file format 3**, for languages where an entry is more than a word and its meaning: on an entry, `type` (`sign`, `noun`, `verb`…), `readings` as a list (`{"value": "diĝir", "language": "sux", "note": "…"}`), `functions` (`logogram`, `determinative`…), and for Latin and its like `gender`, `genitive`, `principal_parts` and `forms` (`[{"label": "plural", "value": "homines"}]`). Only known fields: a misspelt one is refused, named, rather than dropped. See [Vocabulary › Format 3](docs/vocabulary.md#format-3).
  - **Every reading is an answer:** the list's readings are added to `reading`, so *an*, *diĝir* and *ilum* are each right for 𒀭.
  - **After the answer:** the type, gender and functions as tags, the forms (*Génitif hominis*, *Temps primitifs habeo · habere · habui · habitum*), the readings by language (*Sumérien an · diĝir*, *Akkadien ilum*); the usual labels and languages translated (Latin, Akkadian and Ancient Greek added).
  - **Formats 1 and 2 are read as before;** a format-2 file using the new fields is refused with a pointer to format 3, and a server before 6.37 refuses a format-3 file rather than dropping them. A `readings` text stays a kanji's readings.
- **Database:** migration `034_vocab_info`.
- **Checks:** `check:vocab` reads format 3 (readings completing `reading`, refused fields, formats 1 and 2), imports it, grades every reading and corrects the info in place.
- **Tests:** the invented cuneiform book is now in format 3, and an invented Latin book is added; `tests/e2e/vocab.spec.ts` checks the tags, readings and forms after the answer, and that an Akkadian reading is right.

## 6.36.2

Chores: nothing changes in the app.

- **Tools named like the others:** `tools/extract_dictionary.py` is now `tools/vocab-extract-visual.py` and writes to `data/dictionary_export/` by default (it wrote beside the project); `tools/lemmatize_nietzsche.py` is now `tools/vocab-lemmatize-nietzsche.py`, without its two unused imports. Both are documented: [Vocabulary › Pictures](docs/vocabulary.md#pictures) and [› Nietzsche](docs/vocabulary.md#nietzsche-the-vocabulary-of-six-works-germanenglish).
- **Python environment:** `tools/requirements.txt` lists every tool's packages, by tool; `.envrc` activates `.venv/` (direnv); [Development › Setup](docs/development.md#setup) says how to make it.
- **`.gitignore`** grouped and commented, with `.venv/`, `__pycache__/`, `*.tmp.*` (it was only in `.dockerignore`), `.DS_Store`, the Neon CLI's files, and the folders tools used to write outside `data/`. **`.dockerignore`** the same, and `tools/`: the image needs no Python.
- **CI** runs `check:exercises` too, after Chromium is installed, so the EPUB workbook is drawn.
- **Docs:** `docs/development.md` lists every source, server, tool and test file (12 sources, 4 server files, 3 tools and 26 test files were missing), puts `check:exercises` in the checks (it sat in the server table), and the release list runs every check and both e2e suites; the README lists the workbook scripts, `VOCAB_FILE` and `EXERCISE_BOOKS`, the EPUB workbooks, picture dictionaries and new languages; `.env.example` gets `EXERCISE_BOOKS`.

## 6.36.1

- **EPUB workbooks without Playwright's Chromium:** `npm run exercises:epub` failed on macOS 13, for which Playwright has no Chromium (*does not support chromium on mac13*). It now draws in Google Chrome, Chromium, Microsoft Edge or Brave when one is installed, after `PLAYWRIGHT_CHROMIUM` and Playwright's own; it says which, and lists what it tried when none starts.

## 6.36.0

- **Workbooks from an EPUB.** `npm run exercises:epub -- book.epub` turns a workbook sold as an EPUB into an exercise book, for the *✏️ Exercices des livres*: written first for *Practice Makes Perfect: Complete Spanish Grammar* (424 exercises in 26 chapters). See [Exercises › EPUB workbooks](docs/exercises.md#epub-workbooks).
  - **Drawn as printed:** each exercise is laid out with the book's style sheet in Chromium (Playwright's) and its picture taken; every blank of the book (underscores, answer lines, lines drawn inside a picture) becomes a field at its place, given to its item by the number that starts its line or comes just before it.
  - **The key:** each numbered line an item's answer; exercises without a key, or whose key is a translated text, are answered freely and marked by the player.
  - **The book's slips:** an exercise anchored in the wrong chapter is renumbered, without a wrong key; items the key has and the page does not are reported.
  - The EPUB reader is in the project (no new dependency); the book's content stays in `data/`.
- **Checks:** `check:exercises` reads an invented EPUB (zip, key, fragments, columns) and, where Chromium is installed, draws it and checks each gap.

## 6.35.1

- **Fix — a full answer marked wrong ("el jugador de baloncesto"):** with `el jugador / la jugadora de baloncesto`, only *el jugador* was accepted. A shorter side of two or more words now replaces the start of the longer one when its words are forms of the other's, word by word (same word, another article, another form of the word): *el jugador de baloncesto* and *la jugadora de baloncesto*. The same with the longer side first, and with an article alone (`der / die Büroangestellte`). In the books on this machine, 6 entries accept more, none less.
- **English contractions:** *I'm* and *I am*, *don't* and *do not*, *won't* and *will not*, *can't* and *cannot*, *it's* and *it is* are one answer, either way round. *'s* is read as *is* only after a pronoun: *John's* stays a possessive. See [Vocabulary › How answers are graded](docs/vocabulary.md#how-answers-are-graded).
- **Checks:** 154 grading cases in `check:vocab`.

## 6.35.0

- **Picture dictionaries.** A vocabulary entry can carry a picture (`"image"`, a path beside the file) and its number on a labelled diagram (`"part"`). See [Vocabulary › Pictures](docs/vocabulary.md#pictures).
  - **Converter:** `tools/vocab-visual.py` turns a picture-dictionary extraction (`vocabulary.json` with `english`, `german`, `image`, `page`, and its `images/`) into a vocabulary file: German term, English meaning; `1. rotor` becomes part 1; plural marks and ® taken off; the culture notes caught as pairs left out; lessons by chapter (`--chapters`) or by 25 pages, sections of about 12 words; pictures shrunk to WebP when Pillow is installed.
  - **Import:** each picture read beside the file, its type checked by its bytes, at most 2 MB, stored once by its SHA-256; a re-import sends only new pictures, and pictures no entry shows are removed. A missing or foreign picture stops the import, naming it.
  - **Cards:** the picture above the meaning, with the part's number; with the word shown, the picture only after the answer. **Images › L'image seule** on the book's page hides the meaning when the picture says which word (its own picture, or a numbered part).
  - **API:** `GET /api/vocab/images/:hash`, for an account that may see a book showing the picture, cached for good. `/api/vocab/books` counts each book's `pictures`.
- **Database:** migration `033_vocab_images`.
- **Checks:** `check:vocab` imports invented pictures: stored once, re-import, refused files and paths, who sees them, which recall cards may show the picture alone, removal.
- **Tests:** 171 browser tests; `tests/e2e/vocab.spec.ts`: a Portuguese book with two drawn pictures.

## 6.34.0

- **Fix — a short answer marked wrong ("das Werden"):** with `becoming / process of coming-to-be`, *becoming* was refused. A short first side was always merged into the start of the longer one (meant for `Este / Esta es mi`), giving *becoming of coming-to-be*. It now merges only when it is a form of the next word (*este*/*esta*); otherwise each side is an answer of its own. Over 400 entries of the imported books were affected, in every language, which is why it happened "sometimes".
- **A semicolon separates meanings:** `lord; ruler` accepts *lord* or *ruler*; such entries are offered for writing when each meaning is short.
- **New languages:** Portuguese (`pt`, articles graded as in Spanish, its accents on the letter keys), Swahili (`sw`), Chinese (`zh`, characters or pinyin), Sumerian in cuneiform (`sux`) and Ancient Egyptian in hieroglyphs (`egy`), answered in their script or by the entry's reading. Cuneiform signs and hieroglyphs are shown large, with their reading under them, in the Noto Sans Cuneiform and Noto Sans Egyptian Hieroglyphs fonts (fetched only when a sign is shown); letter keys for ĝ š ḫ and ꜣ ꜥ ḥ ḫ ẖ š ḳ ṯ ḏ. See [Vocabulary › How answers are graded](docs/vocabulary.md#how-answers-are-graded).
- **Checks:** 128 grading cases in `check:vocab`.
- **Tests:** 170 browser tests; `tests/e2e/vocab.spec.ts`: a cuneiform book, the sign large in its font, answered by its reading, either meaning of a pair.

## 6.33.0

- **Four levels in every test.** Every test now has *Débutant*, *Intermédiaire*, *Avancé* and *Expert*, with the same names and the same hint under them (*Les notions de base, un pas à la fois.* … *Les points fins, les pièges et les débats.*). See [User guide › The four levels](docs/user-guide.md#the-four-levels) and [Question generators › Levels](docs/question-generators.md#levels).
  - **Two levels become four:** the maths QCM (*Lycée*, *Université*), physical chemistry (*Fondamental*, *Avancé*), public economics and calculus (*Fondamentaux*, *Avancé*) keep their levels as *Intermédiaire* and *Avancé*, with *Débutant* and *Expert* added. Maths and chemistry re-sort their generated kinds by difficulty; economics and calculus get three written questions per topic at each new level (*«topic» · Débutant*, *«topic» · Expert*).
  - **One level becomes four:** Linux, SQL and chemical equations show the level picker. Every Linux and SQL written question has a level; octal modes start at *Débutant*, `umask`, `cron`, `${f%.*}` and the generated joins and counts at *Avancé*; 24 Linux and 22 SQL *Expert* questions where a topic was thin. Chemical equations: what a coefficient means at *Débutant*, the typed coefficient from *Avancé*, oxidation numbers, half-equations and limiting reactants at *Expert*.
  - **Capital gets *Expert*:** three questions per topic on the fine points of Marx's reasoning.
  - **Old tests unchanged:** `QUIZ_VERSION` 5; each level's contents are gated by version, so every test saved at versions 1 to 4 rebuilds with the same questions and marks (3,600 rebuilds compared against 6.32). Results and progress keep their level: the old ids stand for *Intermédiaire* and *Avancé*.
- **A course for every test.** Short courses, in French, Spanish and English, for the eleven tests that had none: mathematics, physical chemistry, Linux, chemical equations, SQL, Rust, TypeScript, React, Google Cloud, public economics and calculus. Each gives the four levels, a part per group of topics with the rules, formulas or commands the test uses and a worked example, and free sources. **📖 Lire le cours** in every test's settings; a wrong answer links to its part. A Claude doc of each course, in three tabs, is kept outside the project.
- **The level hint** spans the whole picker instead of one column.
- **Checks:** `check:quiz` checks the 221 new written questions; `check:courses` checks thirteen courses and that every topic of every level points to a part.
- **Database:** migration `032_four_levels`.
- **Tests:** 169 browser tests; `tests/e2e/courses.spec.ts`: the four levels and the course of every test, and a wrong SQL answer at *Débutant* linked to its part; the chemistry, Linux, SQL and chemical-equation tests follow their kinds to their new levels.

## 6.32.1

- **Test settings on a large screen:** *📖 Lire le cours* sits under the title, across both columns. It took the first column, which pushed the levels and topics into the narrow right one, left a hole under the button and cut the four level names (*Débutant*… *Expert*).
- **Four levels between 52 and 64 rem wide:** on two rows, so that *Intermédiaire* stays whole.
- **Tests:** the Cloudflare course test checks the settings' columns and that no level name is cut.

## 6.32.0

- **Courses in the app.** Tests with a course get **📖 Lire le cours** in their settings: the course in the player's language, with a contents list, tables, code, formulas (KaTeX), exercises and sources, loaded only when opened. After a test, a wrong answer links to the part that explains it (*📖 Dans le cours : Partie 4 — Cache et performance*). The Cloudflare course is the first, in French, Spanish and English. See [User guide › Courses](docs/user-guide.md#courses).
- **A new test, ⚒️ Le Capital**, in the *Économie* group after *Économie publique*, on the three volumes of Marx's *Capital*, at three levels, *Débutant*, *Intermédiaire* and *Avancé*, with twelve topics in three groups (*Livre I : valeur et plus-value*, *Livre I : production et accumulation*, *Livres II et III*). See [Question generators › Capital](docs/question-generators.md#capital) and [User guide › Capital](docs/user-guide.md#capital).
  - **A twelve-part course** in three languages: the commodity, money, surplus value, the working day, relative surplus value, wages, accumulation, primitive accumulation, the circuits and turnover, the reproduction schemes, profit and prices of production, merchants, interest and rent; worked examples, Marx's own tables, the debates (transformation problem, Okishio, Luxemburg), twelve problems and twelve self-check questions with answers. Short quotations from the public-domain translations only; the reference works stay in `data/marx/`, never shipped.
  - **108 written questions** in French, Spanish and English, from what the concepts are to where readers disagree.
  - **Sixteen generated kinds**: a commodity's social value, the money in circulation, a day's product, rates of surplus value, the working day, cheaper wage goods, the hourly wage, accumulation, turnover, simple and expanded reproduction, the rate of profit, prices of production, the falling rate, differential rent and capitalised income. 52 mistake types.
- **Checks:** `check:quiz` computes every generated Capital answer again with its own evaluator (`server/check-marx.ts`). `npm run check:courses` keeps the courses' languages in step (headings, tables, code, links, inline code, number of formulas) and checks that every topic points to a part; in the CI checks too.
- **Database:** migration `031_marx_levels`.
- **Tests:** 167 browser tests; `tests/e2e/courses.spec.ts`: the Cloudflare course from the settings, in two languages, and the link from a wrong answer on a phone; `tests/e2e/marx.spec.ts`: the card, levels, groups and course, a rate of profit on a phone graded on the server with its slip named and the course part linked.

## 6.31.0

- **A new test, 🔶 Cloudflare**, in the *Informatique* group after Google Cloud, at four levels, *Débutant* to *Expert*, with eight topics in three groups: *Réseau et sécurité* (DNS and the proxy, SSL/TLS, the cache, WAF and bots), *Plateforme développeur* (Workers; KV, R2, D1, Durable Objects, Queues, Workflows, Hyperdrive) and *Zero Trust et IA* (Access, Tunnel, Gateway; Workers AI, AI Gateway, Vectorize, AI Search, agents). See [Question generators › Cloudflare](docs/question-generators.md#cloudflare) and [User guide › Cloudflare](docs/user-guide.md#cloudflare).
  - **124 written questions** in French, Spanish and English, checked against Cloudflare's documentation in October 2026 (the Ruleset Engine's phases, proxy and TTL rules, the encryption modes, cache defaults, plan limits, Workers and Workers AI prices and limits, Access and Gateway evaluation, the Cloudflare One Client, formerly WARP, the `cf` CLI in beta).
  - **Eight generated kinds**: which requests a rules-language expression matches, which product decides a request's fate, what an SSL/TLS mode gives against an origin, how long a response is cached and what the browser is told, which ingress rule of a tunnel serves a request, which Access policy decides, and the Workers and Workers AI bills. 39 mistake types.
  - **A written course to go with it**, *Cloudflare — a complete course*: eleven parts in the same order, worked examples, diagrams, ten labs and a self-check, every changing figure linked to its documentation page.
- **Checks:** `check:quiz` computes every generated Cloudflare answer again with its own evaluator (`server/check-cf.ts`), which parses each expression from its text with the documented precedence; rule and policy lines at most 36 characters.
- **Database:** migration `030_cf_levels`.
- **Tests:** 163 browser tests; `tests/e2e/cloudflare.spec.ts`: the card, levels and groups, a rules-language question on a phone with its slip named, an Access policy at Expert, a beginner test in English.

## 6.30.0

- **A new group, *Curiosités mathématiques*** (*Curiosidades matemáticas*, *Mathematical curiosities*), just before *Chimie et biologie*, which stays last: five labs on fractals and chaos, each in the five Discover steps (see [Discover › Mathematical curiosities](docs/discover.md#mathematical-curiosities) and [User guide › Mathematical curiosities](docs/user-guide.md#mathematical-curiosities)).
  - **❄️ Le flocon de Koch:** the steps 0 to 6 with their sides, perimeter and area; the edge measured with rulers from 1 to 1/243. The perimeter times 4/3, the area to 8/5, the dimension log 4 / log 3; Richardson's coastlines.
  - **🌀 L'ensemble de Mandelbrot:** the set on a canvas, coloured by escape time; tap to zoom ×4 or to follow a point, buttons to zoom, pan and reach the seahorse valley; six points with their first values of z, their orbit drawn and their fate. The escape at 2, the endless edge.
  - **🎲 Le jeu du chaos:** random jumps towards the corners, with an experiment number: the triangle (Sierpinski, its middle hole never hit), the square (filled), the square never repeating a corner and the pentagon (patterns), 1 to 10,000 jumps at a time. Three half-size copies, dimension 1.58.
  - **🦋 L'attracteur de Lorenz:** two runs started 10⁻¹ to 10⁻¹² apart, drawn as the butterfly; their gap on a log scale against \(e^{\lambda t}\), λ ≈ 0.91: each factor 10 of precision buys about 2.5 time units.
  - **🐇 De l'ordre au chaos:** the logistic map from r = 1 to 4: sixty years, the long run (extinct, settled, a cycle, chaos), the bifurcation diagram; the doublings, Feigenbaum's 4.669, the period-3 window at 3.83.
- **Checks:** `npm run check:math`, 71 checks: the snowflake's polygon summed, the Mandelbrot points, area and symmetry, the chaos game's hole and dimensions, Lorenz's convergence and Lyapunov exponent, the logistic map's regimes, doublings and Feigenbaum ratio. In the CI checks too.
- **Tests:** 159 browser tests; `tests/e2e/curiosities.spec.ts`: the group and its place, each lab through its five steps at 360 px with the models' figures, Spanish and English. The home-page tests match group titles exactly (*Mathématiques* is also in *Curiosités mathématiques*).

## 6.29.1

- **Home page:** the workbooks have a group of their own, *✏️ Exercices des livres*, after *Langues*, which keeps the vocabulary books; *Chimie et biologie* moves to the end. The account page lists the activities in the same order.
- **Tests:** the workbook test checks the groups' order.

## 6.29.0

- **A new activity, ✏️ workbook exercises** (see [Workbook exercises](docs/exercises.md) and [User guide › Workbook exercises](docs/user-guide.md#workbook-exercises)): the exercises of the English workbooks you own, filled in on the book's own pages, one card per book in the *Langues* group.
  - **The page as printed:** each exercise is its part of the page, with a field on every dotted line (and in the boxes of matching exercises); items without a line get a field under the page. A book's page lists its units with their scores; *Continuer* opens the first unit not finished.
  - **Corrected at the end:** answers are kept as they are typed; *Corriger l'unité* corrects the whole unit on the server against the book's key, which is read as the books print it (alternatives, word choices, optional words, comments in brackets, several gaps, any order, letters, a dash for nothing). Fields turn green or red, the key is shown item by item with the score. *J'avais juste* marks an answer the key did not foresee as right; free exercises show the key's example and are marked by the player.
  - **The books stay yours:** `tools/exercises-extract.py` makes an exercise book from your PDF into `data/exercises/` (never committed or shipped): exercises found by their numbers, gaps from the dashed lines (vector PDFs), from the page images (books printed over images) or from the scan (Tesseract), the key read column by column. Profiles for eight books: *Grammar in Use* (5th edition, 566 exercises), *Vocabulary in Use* Elementary, Pre-intermediate, Upper-intermediate and Advanced, *Academic Vocabulary in Use*, *Idioms in Use* Intermediate and Advanced: 2,839 exercises, 16,159 items, 9,534 of them on the page. `npm run exercises:import -- data/exercises/<book>`. A book is the owner's until shared from the account page.
- **Checks:** `npm run check:exercises`: every rule of the keys on invented cases; with a book's folder, each item's own key typed back.
- **Database:** migration `029_exercises`. `EXERCISE_BOOKS` imports books at startup, like `VOCAB_FILE`.
- **Tests:** 152 browser tests; `tests/e2e/workbook.spec.ts` on an invented workbook drawn by `tests/e2e/fixtures/make-exercise-book.py`: the card and units, the fields on the dotted lines, the correction (several gaps, letters, a rewrite, free answers, *J'avais juste*), drafts kept across a reload, starting again, a phone, and the routes' limits.

## 6.28.0

- **A new test, ∫ Analyse**, in the *Mathématiques* group next to the QCM, which stays as it is, at two levels, *Fondamentaux* and *Avancé* (see [Question generators › Calculus](docs/question-generators.md#calculus) and [User guide › Calculus](docs/user-guide.md#calculus)). Thirteen topics in three groups, following the chapters of Stewart's *Calculus*: *Une variable* (functions and limits; derivatives; applications of the derivative; integrals and their applications; exponential, logarithmic and inverse functions; techniques of integration), *Équations différentielles, courbes, séries* (differential equations, first and second order; parametric curves and polar coordinates; sequences and series) and *Plusieurs variables et calcul stochastique* (vectors and space; partial derivatives and multiple integrals; vector calculus; stochastic calculus).
  - **Concept questions** from six books, through the question bank (never shipped): Stewart as the spine, with Foerster, Brokate–Manchanda–Siddiqi, Stewart & Day's *Biocalculus*, Gründers' *Math Made Clear* and Baldi's *Stochastic Calculus* for Brownian motion, martingales, the Itô integral, SDEs and Black–Scholes. The bank file, `data/calc-concepts.json`, holds 228 questions (180 core, 48 advanced) in 45 units, in French, Spanish and English; wrong answers were lengthened until the right one is no longer the longest by habit.
  - **28 generated kinds, most read on a graph:** a limit at a jump or a hole, the largest δ for an ε, a secant's slope, a tangent line, extrema from the graph of f′, a Newton step, Riemann sums with their rectangles, signed and total areas, an area function and its derivative, a half-life, l'Hospital, trapezoid and Simpson, improper integrals, Euler's method on its slope field, which equation has this slope field, logistic growth with harvesting, polar roses, a parametric slope, a geometric series and its partial sums, **which graph is the Taylor polynomial (the options are graphs)**, the angle of two vectors, a triangle's area by the cross product, a directional derivative on level curves, classifying a critical point, Green's circulation on a vector field, Brownian moments, Itô's formula and a geometric Brownian motion. 83 new mistake types.
- **Charts:** axes through the origin, a square frame, a unit grid, arrows, hollow points, slope and vector fields. Tick labels take a decimal comma in French and Spanish.
- **Checks:** `check:quiz` computes every calculus answer again with its own evaluator (`server/check-calc.ts`) and refuses two option charts drawn alike.
- **Database:** migration `028_calc_levels`.
- **Tests:** 147 browser tests; `tests/e2e/calc.spec.ts` checks the card, levels and groups, a Riemann sum on a 360 px screen with a slip named, the four Taylor graphs as options, a slope field, and a concept question with its source. The chemistry test reads the bank revision from the fixtures instead of a fixed number. An invented calculus bank, `tests/e2e/fixtures/calc-bank.json`.

## 6.27.0

- **Shelves: the books of one language together** (see [Vocabulary › Shelves](docs/vocabulary.md#shelves)). A language with two books or more has one card on the home page, *📚 Vocabulaire allemand*, and a page of its own: sessions across the books ticked (review now, learn, review everything), each card naming its book and drawing its wrong options from it; each book with its progress, a box to leave it out, and *Ouvrir* for its own page; new words at random across the books or book after book; *Sur l'accueil › Séparés* gives each book its card again. Each book of a shelf links to it. The books are grouped by the language studied: nothing to set up, Collins included. `GET /api/vocab/session?kind=books&books=…`.
- **Two German books, from your own lists:**
  - **Lernwortschatz** (German–French), from its word lists, one Markdown table per section in a folder or a zip: `tools/vocab-extract-lernwortschatz.py`. Lessons by chapter, sections by file (`…-01-3.txt` is 1.3, `…-16-1--16-6.txt` covers 16.1–16.6), the header telling which column is the German, `## headings` as groups, example sentences as cards of their own in *Beispiele*, separable verbs written `an|sehen`, French synonyms as alternatives. The first 26 lists: 2,086 entries.
  - **Nietzsche** (German–English), from the cumulative CSV: `tools/vocab-extract-nietzsche.py`. Lessons by topic, sections by word type with nouns by gender, a note with the study note, the number of occurrences and a fragment from the works. 687 entries.
- **Homework:** in a lesson's word list, *Passer toute la section* and *Tout remettre*; on a card, once answered, *Passer ce mot* (out of the session too). `PUT /api/vocab/skips` takes `entryIds`.
- **Lists that evolve:** importing a book again now matches entries across the whole book: the same term and meaning anywhere, then the same term (meaning corrected), then the same meaning in the same section (term corrected). A file added, a section inserted or a line corrected keeps every player's progress and skips. The import reports corrected entries.
- **Grading:**
  - German printed with what a school book adds: the word alone is right for its plural (*die Ehre* for `die Ehre, -n`), its verb forms (*finden* for `finden, findet, fand, hat gefunden`), the case it governs (`+ D`), and a separable verb typed without its bar. Such a word is asked in writing when the word alone is short.
  - French answers: the article is optional, elided or not (*patience*, *honneur*); buttons for *é è ê à â ç ô î û ù œ*.
- **Checks:** 113 grading cases (24 German, 8 French); imports of a list that evolves.
- **Tests:** 142 browser tests; a second invented German book (German–French, with plurals and verb forms) and `tests/e2e/shelves.spec.ts`: the shelf card and page, a session across both books, one book left out, a book opened and back, the books apart on the home page, a section skipped and put back, a word skipped from its card, the forms and the French articles.

## 6.26.0

- **A new test, 🏛️ Économie publique**, in a new *Économie* group, at two levels, *Fondamentaux* and *Avancé* (see [Question generators › Economics](docs/question-generators.md#economics) and [User guide › Public economics](docs/user-guide.md#public-economics)). Nine topics in three groups: *Théorie du bien-être et choix publics* (social welfare and justice; externalities and public goods; voting, rents and federalism), *Fiscalité* (incidence and deadweight loss; optimal taxation; tax design) and *État-providence et travail* (social insurance and pensions; inequality, poverty, benefits; labour economics).
  - **Concept questions** from eight textbooks, through the question bank (never shipped): Gruber, Stiglitz–Rosengard, Barr, *Tax by Design*, Hindriks–Myles, Kaplow, Ehrenberg–Smith and Tresch. The bank file, `data/econ-concepts.json`, holds 227 questions (165 core, 62 advanced) in 58 units, one per chapter, in French, Spanish and English; wrong answers were lengthened until the right one is the longest about as often as chance would make it.
  - **Thirteen generated kinds, drawn as charts:** a tax's incidence and deadweight loss (D, S, S + t), the lettered areas A–F of a tax diagram, the Pigouvian tax with a rising external cost, the Samuelson rule, the median voter among single-peaked utilities, the choice of a utilitarian, Rawlsian or Nash welfare function, the Gini coefficient of a Lorenz curve, **which of four Lorenz curves is the most equal (the options are charts)**, a benefit's withdrawal and the poverty trap, a bracket schedule, a monopsonist's wage and a minimum wage, what full insurance is worth under log utility, the Ramsey rule and Saez's top rate. Forty-two new mistake types.
- **Charts:** a new kind of graph, `chart` (`src/graph.ts`): labelled axes, named curves, lettered and shaded areas, points and dashed drops, at the size of a phone. Options may be charts, with a text under them in the corrections.
- **Question bank with several books:** file format 2 (`books`, `units[].book`); an import touches only its file's books, so Atkins and the economics books are imported separately; `QUIZ_BANK_FILE` takes several files, comma-separated. A test draws only units of its own subject. Economics tests record the bank revision they drew from, as chemistry tests do.
- **Checks:** `check:quiz` computes every economics answer again with its own evaluator (`server/check-econ.ts`): equilibria by bisection, the lettered areas by the shoelace formula and checked to tile the surpluses, the Gini by the mean absolute difference, a monopsonist's choice by searching its profit, the median voter as the Condorcet winner. Charts are checked to stay in their window. `--bank` may be given several times.
- **Database:** migrations `026_bank_books` (`quiz_bank_books`, `quiz_bank_units.book`) and `027_econ_levels`.
- **Tests:** 139 browser tests; the economics test checks its card, levels and groups, a tax incidence chart on a 360 px screen with a slip named, the four Lorenz curves as options, and a concept question with its source. An invented economics bank, `tests/e2e/fixtures/econ-bank.json`.

## 6.25.0

- **A new test, ☁️ Google Cloud**, in the *Informatique* group, at four levels, *Débutant* to *Expert*, with a special focus on infrastructure and IAM (see [Question generators › Google Cloud](docs/question-generators.md#google-cloud)). Eight topics in two groups: *Identité et accès* (hierarchy and organisation policies; IAM; service accounts and federation; security, keys and audit) and *Infrastructure* (VPC networking and firewalls; compute; storage and databases; tools, Terraform, reliability).
  - **Débutant:** organisation, folders, projects, regions and zones, billing, labels and tags; principals, roles and bindings, basic roles, groups, `add-iam-policy-binding` against `set-iam-policy`, least privilege; service accounts, the metadata server, keys and the default service account; Secret Manager, encryption at rest, Admin Activity logs; global VPCs and regional subnets, implied rules, Cloud NAT, network tags; Cloud Run, Spot VMs, Artifact Registry; storage classes, Cloud SQL; gcloud configurations, ADC, budgets, `gcloud storage`.
  - **Intermédiaire:** organisation policies and their inheritance, domain-restricted sharing, secure-by-default constraints; custom roles, IAM Conditions, etags, Policy Troubleshooter, propagation; actAs and Service Account User, Token Creator and impersonation, delegation in audit logs; audit log types and retention, sinks; Shared VPC, peering, IAP TCP forwarding, Private Google Access, `compute.vmExternalIpAccess`; MIGs, Cloud Run revisions and invoker auth, Autopilot; uniform bucket-level access, signed URLs, Cloud SQL connectors, public access prevention; Terraform's IAM resources, state, Deployment Manager's end, CI identities.
  - **Avancé:** landing zones, tags in conditions, dry-run, resource locations; deny policies, principal access boundaries, Privileged Access Manager, workforce identity federation, conditions on resource names; Workload Identity Federation (GitHub, attribute conditions), GKE workload identity, cross-project service accounts, key expiry; VPC Service Controls, KMS rotation, IAP, Cloud Armor; health check ranges, the global Application Load Balancer, HA VPN, Private Service Connect, Cloud DNS forwarding; GKE node accounts, control plane access, IAM and RBAC; Bucket Lock, Cloud SQL HA, backup vaults; SLOs, burn-rate alerts, log-based alerts, cost visibility.
  - **Expert:** custom and managed constraints, merging list policies; the new Admin, Writer and Reader basic roles, Owner's rules, `signBlob`, service agents; delegation chains, actAs escalation, undeleting service accounts; Access Transparency, Confidential VMs, perimeter ingress rules; secure tags, `goto_next`, enforcement order, expanding subnets; background work on Cloud Run, GKE upgrades, autohealing loops; Spanner's TrueTime, Bigtable hotspots, Cloud Storage consistency; Terraform imports, leaked keys, policy as code.
  - 130 written questions, and eight generated kinds: Alice's permissions on a bucket through allow policies at every level (and deny policies with exceptions), a packet against VPC firewall rules or against hierarchical policies, VPC rules and a network policy with `goto_next`, a subnet's usable addresses, a new subnet's range, Cloud Run's instances and capacity, availability in series and across zones. Twenty new mistake types.
- **Checks:** `check:quiz` computes every generated Google Cloud answer again with its own evaluator (`server/check-gcp.ts`): subnets with BigInt and `net.BlockList`, firewalls by sorting every rule, IAM from the principal's set of permissions.
- **Database:** migration `025_gcp_levels`.
- **Tests:** 135 browser tests; the Google Cloud test checks the levels and groups, an IAM question's policies fitting a 360 px screen with a slip named, and firewall policies at Expert.

## 6.24.0

- **A new test, ⚛️ React**, in the *Informatique* group next to Linux, SQL, Rust and TypeScript, at four levels, *Débutant* to *Expert* (see [Question generators › React](docs/question-generators.md#react)). Eight topics in two groups: *Composants, état et rendu* (components and JSX, state and events, effects and refs, rendering and performance) and *La pile : données, types, outils, tests* (data and forms, React with TypeScript, Vite and deployment, tests), the stack Luma is built with.
  - **Débutant:** components, JSX, props and `children`, `useState` and immutability, lifting state, a first effect and its cleanup, lists and keys, where to load data, the Vite proxy, typing props and state, a Vite project (`createRoot`, `VITE_` variables, `public/`), Testing Library, jsdom, Playwright.
  - **Intermédiaire:** context, custom hooks, portals, derived and controlled state, reducers, races and `AbortController`, resetting with a key, purity, components defined inside components, `<form action>`, `useActionState`, `useFormStatus`, `useOptimistic`, TanStack Query, event and ref types, `ComponentProps`, Fast Refresh, `tsc` in the build, `eslint-plugin-react-hooks`, caching hashed assets, queries, user-event, MSW, `renderHook`.
  - **Avancé:** `ref` as a prop, error boundaries, `lazy` and Suspense, compound components, `useSyncExternalStore`, the URL as state, server state, context costs, `useEffectEvent`, `useLayoutEffect`, `<Activity>`, the React Compiler, `useDeferredValue`, transitions, `use`, server components and functions, hydration mismatches, generic components, exclusive props, typed context, Hono's typed client, SPA fallbacks, Vite 8 and Rolldown, a multi-stage Dockerfile, session cookies, Playwright practice, SQLite against PostgreSQL.
  - **Expert:** portals and event bubbling, render and commit, reconciliation, tearing, Actions after `await`, Suspense in transitions, `useInsertionEffect`, ref cleanups, stale closures, compiler bail-outs, same-value bail-outs, `useId`, streaming SSR, partial pre-rendering, `cacheSignal`, metadata hoisting, `React.JSX`, polymorphic components, `useRef`'s types, CSP, chunks missing after a deployment, SSR or SPA, fake timers, `act` warnings, test strategy.
  - 127 written questions, and twelve generated kinds: a short component, *Qu'affiche la page ?* or *Qu'affiche la console ?*, sometimes after clicks, with the slips a misconception predicts: `setN(n + 1)` twice adding 2, `{0 && …}` rendering nothing, a default replacing `null`, a handler seeing the new state, a parent's effect running first, one render per setter, a new key keeping state, a ref re-rendering, a cleanup after the next effect, `memo` skipping a new object, StrictMode running once, layout effects after effects. Eighteen new mistake types.
- **Checks:** `check:quiz` type-checks every component shown with `tsc` (strict, JSX for React 19), then renders it with React DOM in jsdom, in development, clicks its button as the question says, and compares the page's text or the console with the options; any React warning fails. React, React DOM and jsdom are development dependencies for this check only.
- **Database:** migration `024_react_levels`.
- **Tests:** 132 browser tests; the React test checks the levels and topics, that a component fits a 360 px screen with a slip named, and StrictMode at Expert.

## 6.23.0

- **A guided tour for new users** (see [User guide › Guided tour](docs/user-guide.md#guided-tour)): nine short pages, opened after an account's first sign-in, on players and sharing, the home page, tests and their keys, review and progress, languages, the labs, and the account and its data. Each page shows the labels of the buttons it names, as chips.
  - *Suivant* / *Précédent* or the ← → keys; *Passer la visite* at any time. Finished, skipped or left by the top bar or the back button, it no longer opens by itself, on any device.
  - Opened again from *🧭 Visite guidée* at the bottom of the home page.
  - A player's own login gets its own version once, without the account's pages.
  - Accounts and players from before this release are not interrupted.
- **API:** `GET /api/auth/session` returns `onboarded`; `POST /api/auth/onboarded` marks the tour as seen.
- **Database:** migration `023_onboarding` (`accounts.onboarded_at`, `users.onboarded_at`). The data export includes both.
- **Fix:** `db:copy-to-postgres` now copies `accounts.role`, which it left at its default.
- **Checks:** `check:tour` (in CI) checks the session flag, the player's own flag, the migration of existing accounts, that every language has the same pages, and that every chip is a label the app really shows.
- **Tests:** 129 browser tests; the tour is followed page by page, skipped, reopened from the footer, left by the back button and the top bar, on a phone, and on a player's own login.

## 6.22.0

- **A new test, 🔷 TypeScript**, in the *Informatique* group next to Linux, SQL and Rust, at four levels, *Débutant* to *Expert*, like Rust (see [Question generators › TypeScript](docs/question-generators.md#typescript)). Eight topics in two groups, *Le langage et ses types* and *Exécution et outillage*; each level offers those it has.
  - **Débutant:** inference, `any` and `unknown`, `null` and `undefined`, arrays, tuples and records, typed functions, interfaces, unions and assertions, `===`, `let`/`const`, falsy values, destructuring, `tsc`, `strict`, `.d.ts` and `@types`.
  - **Intermédiaire:** `as const`, enums, `never`, `satisfies`, overloads, `this`, rest parameters, assertion functions, classes (`private` and `#`, parameter properties, `abstract`), discriminated unions and exhaustiveness, type predicates, `catch` as `unknown`, generics and `keyof`, promises, `Promise.all`, floating promises, ESM and CommonJS, `import type`, `nodenext` paths.
  - **Avancé:** closures, structural typing, `{}`, `Object.keys`, brands, control-flow analysis, `!`, utility types, mapped types and key remapping, conditional types, distribution, `infer`, JavaScript pitfalls (`map(parseInt)`, `for…in`, `JSON.parse`, dates, NaN), strict options (`noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `verbatimModuleSyntax`, `strictFunctionTypes`).
  - **Expert:** class fields and `useDefineForClassFields`, standard decorators, `using`, `accessor`, `override`, `const` type parameters, `NoInfer`, variance annotations, recursion limits, the unsound corners (array covariance, method bivariance, `any`), microtask starvation, `WeakMap`, `structuredClone`, generators, symbols, TypeScript 7 (the Go port), Node's type stripping and `erasableSyntaxOnly`, `isolatedDeclarations`, project references, typescript-eslint.
  - 135 written questions, and nine generated kinds: a short program, *Qu'affiche ce programme ?*, with the slips a misconception predicts: `sort()` sorting numbers as text, `push`'s return value, `slice` and `splice`, `??` and `||`, `typeof null`, timers before promises, `var` in closures, floating point, `Number` and `parseInt`, rounding negatives, shallow copies, `await` blocking the caller, class fields set before the base constructor. Sixteen new mistake types.
- **Checks:** `check:quiz` type-checks every program shown with `tsc` in strict mode (none may fail), then runs it and compares what it logs with the options.
- **Database:** migration `022_typescript_levels`.
- **Tests:** 125 browser tests; the TypeScript test checks the levels and their topics, that a program fits a 360 px screen, and the event loop.

## 6.21.0

- **A new test, 🦀 Rust**, in the *Informatique* group next to Linux and SQL, at four levels, *Débutant*, *Intermédiaire*, *Avancé* and *Expert*, chosen like the maths levels (see [Question generators › Rust](docs/question-generators.md#rust)). Eight topics in two groups; each level offers those it has.
  - **Débutant:** variables, `mut` and shadowing, simple types, `if`/`loop`/`for`, moves and copies, structs, enums and `match`, `Option`, panics and `Result`, `Vec`, Cargo and rustup.
  - **Intermédiaire:** `String` and `&str`, conversions and overflow, borrowing, traits and generics, `?`, iterators, `HashMap` and `HashSet`, threads and channels, modules and visibility, tests and doctests.
  - **Avancé:** lifetimes, `Box`/`Rc`/`RefCell`/`Weak`, `dyn Trait` and associated types, designing errors (`thiserror`, `anyhow`), closures and `Fn`/`FnMut`/`FnOnce`, `Send`/`Sync`/`Mutex`/atomics, features, workspaces, editions and profiles, macros.
  - **Expert:** `Cell`/`UnsafeCell`, `PhantomData` and variance, coherence, GATs, higher-ranked bounds, `?Sized`, `async fn` in traits, futures, tokio, blocking and `Send` across `.await`, `Pin`, `build.rs`, MSRV, cross-compiling, CI, `cargo yank`, `unsafe` and undefined behaviour, Miri, `static mut` in 2024, FFI (`unsafe extern`, `repr(C)`, `CString`, `#[unsafe(no_mangle)]`, panics across `extern "C"`).
  - 161 written questions, and eight generated kinds: a short program, *Qu'affiche ce programme ?*, with the slips a misconception predicts: integer division rounded down, `%` Euclidean, `as` clamping, a shadow leaking out of its block, bytes for characters, `a..b` including `b`, adapters reordered, the most specific `match` arm, `dedup` removing every duplicate, ties reordered, values dropped in declaration order, `let _` keeping its value. Eighteen new mistake types.
- **Programs in questions:** shown as a block of code under the sentence and in the corrections, with lines short enough for a phone.
- **Checks:** `check:quiz` compiles every program shown with `rustc` (one crate, one run) and compares what it prints with the options; it also checks the line length.
- **Database:** migration `021_rust_levels`.
- **Tests:** 122 browser tests; the Rust test checks the four levels and their topics, that a program fits a 360 px screen, and a typed answer.

## 6.20.0

- **A new test, 🗄️ SQL**, in the *Informatique* group next to Linux, with its own level, `sql`, and eight topics in two groups (see [Question generators › SQL](docs/question-generators.md#sql)).
  - **Le langage SQL:** reading (filters, NULL and three-valued logic, sorting and paging, expressions), aggregating (aggregates, `GROUP BY` and `HAVING`, window functions), joining (joins, subqueries, `EXISTS` and CTEs, `UNION` and `EXCEPT`), changing (`INSERT`, `UPDATE`, `DELETE`, schemas and constraints, transactions and isolation, indexes).
  - **PostgreSQL, SQLite, MySQL:** each engine with its client: psql's meta-commands, `\copy`, `pg_dump`, roles, `RETURNING`, `ON CONFLICT`, JSONB, `EXPLAIN ANALYZE`, `VACUUM`; the sqlite3 shell, type affinity and `STRICT`, rowid, `PRAGMA foreign_keys`, WAL and locks; the mysql client, `\G`, `mysqldump`, accounts `'user'@'host'`, `utf8mb4`, InnoDB, `ON DUPLICATE KEY UPDATE`, MariaDB. Where the engines differ, the question says how. Each question names the client to install.
  - **Bonnes pratiques:** table design, SQL injection and parameters (`$1`, `?`, `%s`), passwords and secrets, N+1 queries, sargable conditions, connection pools, backups, migrations, a fix by hand in production.
  - 131 written questions, and seven generated kinds: two small tables with a few NULLs and a query, *Que renvoie cette requête ?* The wrong results are the usual slips: `>` read as `>=`, NULL compared with `=` or `NOT IN`, OR before AND, LIMIT and OFFSET, `COUNT(*)` for `COUNT(kind)`, AVG and NULL, HAVING forgotten, the NULL group, a LEFT JOIN read as an inner one, the Cartesian product. Thirteen new mistake types.
- **Checks:** `check:quiz` runs every generated query on a real SQLite database and compares the result with the options; with `CHECK_SQL_POSTGRES` set, on PostgreSQL too (every query returns the same). It now also renders the formula of a question that has a written sentence: a table header in bold typewriter, which KaTeX cannot draw, was caught that way.
- **Database:** migration `020_sql_level` (`quiz_results.level` accepts `sql`).
- **Tests:** 119 browser tests; the SQL test checks that the tables of a join fit a 360 px screen. The home-page layout test now expects Sciences beside Mathématiques (Informatique has two cards). *A test survives a change of language* failed when its second question was drawn as a graph alone, with no formula to compare: it now runs on derivatives.

## 6.19.0

Opening Luma to friends and family (see [Authentication › Family release](docs/authentication.md#family-release)).

- **Sign-up by invitation:** `REGISTRATION=invite`. The owner (the first account) creates single-use links on its Account page, with a note for whom; a link opens the sign-up form (password or provider). The list shows which were used and by whom. Without an invitation, the sign-up form says how accounts are created.
- **Your books stay yours:** every vocabulary book is *private* (the owner's account only) or *shared*, and so are the written physical chemistry questions. Books are imported private, except the kanji and kana (open licences). Other accounts do not see a private book, and the server refuses its sessions, lessons, statistics and answers; their chemistry tests are calculations only. The owner chooses on its Account page.
- **Your data:** *Télécharger mes données* (everything about the account and its players, as JSON) and *Supprimer mon compte* (the account, its players and all their results, at once). A privacy page, *🔒 Confidentialité*, linked from the sign-in screen, the landing page, the account page and the home page; `PRIVACY_HOSTING` and `PRIVACY_CONTACT` complete it.
- **Feedback:** *💬 Envoyer un avis* at the bottom of the home page; the owner reads it on its Account page, with who, where and which version.
- **Version and news:** the version and *Nouveautés* at the bottom of the home page, and once after an update, what is new.
- **Never indexed:** `robots.txt`, `X-Robots-Tag` and a meta tag.
- **One warm instance:** `gcloud run services update luma --min 1`, or `MIN_INSTANCES=1` with `deploy/setup-gcp.sh` (service-level, so a release's candidate revision gets none). Budget, error and uptime alerts, and a Neon staging branch, in [Deployment](docs/deployment.md#one-warm-instance).
- **Checks:** `npm run check:family` (invitations, roles, private content, export, deletion), in CI. The test server creates an owner account and shares the invented books, so every test's own account is a member.
- **Tests:** 116 browser tests. The alphabetical-book test failed about 1 time in 20: when the random session drew 8 of the 15 words of the first two lessons, the next new word in the book's order is the third lesson's first, which the test did not expect. It now checks the whole session against the book's first 8 unseen words.

## 6.18.0

- **Past tests, with their corrections.** Each subject's progress page (*📈 Mes progrès* in the QCM, Chimie physique, Linux, Chimie de base) starts with *🗂️ Mes tests*: the last tests, newest first, with date, level, topics and score. One opens its corrections as at the end of the test: the answers given (typed ones as typed), the right ones, the mistakes and the explanations. Nothing new is stored: a test is rebuilt exactly from its seed, its version and, in physical chemistry, the bank revision it was taken with. *Refaire ce test* takes the same questions again. A parent's account the player is shared with sees them too.
- **API:** `GET /api/users/:id/tests?subject=…`.
- **Tests:** 112 browser tests.

## 6.17.2

- **Learning from the whole book always brings new words.** A learning session first kept every review due and every recall card ready, and only then took new words: with many reviews due, or in *Kanji et kana*, where each kanji learnt adds a reading card and a writing card, *Apprendre dans tout le livre* could bring no new character at all. The room for the new words (up to 8) is now kept first; reviews fill the rest.
- **The book's order is the book's.** *Dans l'ordre du livre* sorted the new words by the database's section numbers, which follow the imports: after a book was updated with new sections (the kanji, grade by grade), those came out of place. The order is now lesson, section and place, as in the book.
- **Kanji met in your words** make up to half the new characters of a session; the rest follow the book, so the book's order goes on instead of being pushed back by them.

## 6.17.1

- **No more jumps:** ticking a topic, changing the level or the number of questions keeps the page where it is and the focus on what was just used; the setup no longer opens scrolled down to *Commencer le test*. In the Discover labs and the logic grids, a key of the pad, *Notes* or a level leaves the page where it is too. Every new screen opens at its top.
- **Logic grids:** the four levels in one row, aligned, also on a phone; the number pad in one row as wide as the grid, with ⌫ to erase; the rules folded under *Règles* on a phone (open on a large screen); the keyboard line only where there is a keyboard. The grid shrinks with the height of the screen, so that the grid, the pad and the tools fit on a phone; on a large screen the grid sits beside the levels, rules and next grid.
- **Test setup on a large screen:** the topics in two columns, the number of questions, answers and *Commencer le test* beside them: the page fits the screen. On a phone, *Commencer le test* stays at the bottom of the screen while the topics scroll.
- **Tests:** 110 browser tests.

## 6.17.0

- **Physical chemistry, Focus 13:** a new topic in its own group, *Thermodynamique statistique*.
  - **13 · Thermodynamique statistique:** thirteen kinds of calculation: a Boltzmann population ratio with degeneracies, the temperature that gives a population ratio, the thermal wavelength, the translational partition function in a vessel, the rotational partition function with its symmetry number, the symmetry number of twelve molecules, the vibrational and electronic partition functions, the mean vibrational energy and that of a two-level system, the vibrational heat capacity (Einstein function), the Sackur–Tetrode entropy, residual entropies from CO to ice.
  - Five new mistake types: degeneracy left out; the symmetry number left out; rotations miscounted; the zero-point energy counted where it is the zero; the classical limit used for quantized levels.
  - **Question bank:** Topics 13A–13F, core and advanced, in French, Spanish and English: 647 core and 257 advanced questions over 63 units. Re-import it with `npm run quiz:import -- data/atkins-12-concepts.json`.
  - Every calculation and its correction fit a 360-pixel phone.
- **Tests:** 106 browser tests.

## 6.16.0

- **Physical chemistry, Focuses 11–12:** two new topics in a new group, *Spectroscopie*.
  - **11 · Spectroscopie moléculaire:** ten kinds of calculation: the Beer–Lambert law, a pure rotational line in GHz, a bond length from B̃, a rotational Raman shift, the most populated rotational level, the fundamental and first overtone of a Morse oscillator, its dissociation energy D̃₀, the number of normal modes, the Doppler and lifetime widths of a line.
  - **12 · Résonance magnétique:** nine: a Larmor frequency, a shift difference in hertz, the lines of an NMR or EPR multiplet, the population excess of a nucleus, a g-value, a spin density from the McConnell equation, a lifetime from coalescence, a linewidth from T₂, T₁ from the null of an inversion recovery.
  - Six new mistake types: ΔJ = ±1 and ±2 confused; 3N − 5 and 3N − 6 confused; ppm taken as per cent or applied twice; equivalent nuclei split one by one; a spin-1 nucleus taken as spin ½; millitesla used as tesla.
  - **Question bank:** Topics 11A–12D, core and advanced, in French, Spanish and English: 594 core and 236 advanced questions over 57 units. Re-import it with `npm run quiz:import -- data/atkins-12-concepts.json`.
  - Every calculation and its correction fit a 360-pixel phone: one given per row, one equality per row.
- **Tests:** 105 browser tests.

## 6.15.0

- **Physical chemistry, Focuses 17–18:** two new topics in a new group, *Cinétique*.
  - **17 · Cinétique chimique:** twelve kinds of calculation: first- and second-order integrated laws and half-lives, the Arrhenius equation both ways, relaxation after a temperature jump, Michaelis–Menten rates, the degree of polymerization, a quantum yield, FRET efficiency, a Stern–Volmer quenching constant.
  - **18 · Dynamique réactionnelle:** seven: the collision-theory frequency factor, the diffusion-controlled limit 8RT/3η, Δ‡H = Eₐ − RT, the Eyring equation, the kinetic salt effect, the primary kinetic isotope effect, the Marcus barrier.
  - Four new mistake types: the law of another order; half-life and time constant confused; times left unconverted; the wrong power of a distance.
  - **Question bank:** Topics 17A–18E, core and advanced, in French, Spanish and English: 501 core and 199 advanced questions over 46 units. Re-import it with `npm run quiz:import -- data/atkins-12-concepts.json`.
  - Every kinetics calculation and its correction fit a 360-pixel phone: one given per row, one equality per row.
- **Tests:** 104 browser tests.
- **Releases don't repeat the checks:** a tag on a commit that already passed *Checks* on `main` skips straight to building the image. The release waits for that run when it is still going, and runs the checks itself when it failed or there is none.

## 6.14.0

- **Linux: scripts, git and vim.** A new group of topics, *Scripts, git et vim*, in French, Spanish and English. The home-page tests match group titles exactly (*Mathématiques* is also in *Curiosités mathématiques*).
  - **Scripts bash:** tests (`[` against `[[`, `-eq` against `=`, patterns and `=~`), loops (`for` over a glob, `while IFS= read -r`, the pipe's subshell, `-print0`), functions (`local`, printing a result, `source`), arguments (`$0`, `${1:-…}`, `shift`, `getopts`, `${VAR:?}`) and arrays (`"${a[@]}"`, `+=`, `declare -A`). 27 questions.
  - **Git:** staging and commits, branches, fast-forward, rebase and conflicts, undoing (`restore`, `revert`, `reset --soft`/`--hard`, `reflog`, `stash`), remotes (`fetch` against `pull`, rejected pushes, `--force-with-lease`, `origin/main`). 23 questions, each with the *📦 git* badge.
  - **Vim:** modes and quitting, moving (`^`, `%`, `f`, `*`), editing with operators and text objects (`ci"`, `ddp`, `.`), search and replace (`:%s`, `gc`, `:g`, `\<…\>`). 24 questions.
- **More sed and awk:** six sed questions (ranges, `$d`, several `-e`, basic against extended syntax, `p` without `-n`, `y`) and seven awk ones (`$1 = $1` and `OFS`, counting with arrays, `NR > 1`, `-v`, `printf`, `END {print NR}`, `gsub`).
- **"What does this command print?"**, generated: a `sed` substitution (no flag, `g`, a number, `&`, a greedy `.*`, groups with `-E`), an `awk` program (fields, `-F:` on a passwd line, `NF` and `$NF`, `$1 $3` against `$1, $3`) and bash's `${f%.*}`, `${f%%.*}`, `${f#*.}`, `${f##*.}`. The outputs are shown as code; each wrong one is a real slip, with ten new mistake types. `check:quiz` runs every command shown with the real bash, sed and awk, and checks all 254 written Linux questions directly.
- **Tests are now at version 4**, which adds the new sed and awk questions to *Traitement de texte*. Older tests are rebuilt exactly as they were (checked by hashing every level's tests at versions 1 to 3 before and after).
- **Tests:** 103 browser tests.

## 6.13.0

- **Physical chemistry, Focuses 7–8:** two new topics in a new group, *Quantique et structure*.
  - **7 · Théorie quantique:** nine kinds of calculation: photons emitted by a lamp, Wien's peak, the speed of a photoelectron from six metals, the de Broglie wavelength of an accelerated electron, the uncertainty in a speed, a transition of a particle in a box, the vibration wavenumber and zero-point energy of six diatomics, a rotational line.
  - **8 · Structure atomique et spectres:** five: a line of H, He⁺ or Li²⁺, an ionization energy, the radial nodes of an orbital, the most probable or mean radius of a 1s electron, a spin–orbit splitting.
  - Five new mistake types: nm, pm or cm taken for m; h for ħ; the total mass for the reduced mass; radial, angular and total nodes confused; mean and most probable values confused.
  - **Question bank:** Topics 7A–8C, core and advanced, in French, Spanish and English: 383 core and 151 advanced questions over 34 units. Re-import it with `npm run quiz:import -- data/atkins-12-concepts.json`.
- **Fix:** below 0 °C, the °C-for-K option of a root-mean-square speed had no square root and showed as −∞. Tests are now at version 3, which leaves that option out; older tests are rebuilt exactly as they were. `check:quiz` fails on any option that is not a number.
- **Tests:** 102 browser tests.

## 6.12.1

- **Updates never interrupt an activity:** a new version reloads the app by itself only on the home page, the list of players or the sign-in screens. Inside any activity, even one with nothing under way yet (a lab at its prediction, a test's results, a progress page), it only shows the *Mettre à jour* bar, and is applied on the way back to the home page. The redraw with fresh data after a while away is limited to the home page too.
- **No stretched screen on the way home:** the wider layout of the home page and the progress overview now comes with their content. The screen being left keeps its own width while the next one loads.
- **Tests:** 101 browser tests.

## 6.12.0

- **Astronomy** (Phase 3): a new *Astronomie* group, four labs in the Discover pattern, in French, Spanish and English, on geometric models (no physics engine), each aimed at one misconception.
  - **🌓 Les phases de la Lune**, the anchor: the Moon moved through the month, seen from above the North Pole with the Earth's shadow, and seen from the Earth. The phase, the lit share, the rising time. The shadow reaches the Moon only at full moon: an eclipse, not a phase. The check: when a lunar eclipse can happen.
  - **🌍 Les saisons:** date, latitude and the axis's tilt; the orbit, the noon Sun spreading its light, the day's length and the day's sunlight, a year of sunlight. The Earth is closest in January; with an upright axis the seasons go. The check: summer in Spain, winter in Argentina.
  - **🌑 Les éclipses:** the Moon's height above the Earth's orbit at each new and full moon, a year at a time over 18 years, the eclipses circled and listed; without the tilt, one every new moon. The Moon's distance: total or annular, and the width of the strip.
  - **🪐 Les orbites des planètes:** an orbit in twelve slices of equal time, Kepler's three laws, the planets; Mars seen from the Earth going backwards as the Earth overtakes it.
  - `npm run check:astronomy` checks the models against independent computations: the lit fraction by integration over the Moon's surface, the daily sunlight minute by minute, 2,880 simulated years of eclipses (2 to 5 solar a year), Kepler's ellipse against Newton's gravity, Mars' retrograde spells. CI runs it.
- **Chemistry and biology** (Phase 4): a new *Chimie et biologie* group.
  - **⚗️ Équations chimiques**, the anchor, a test of its own (level `chembio`, topic *Équilibrer une équation*): reactions generated from five families (combustion, synthesis, neutralization, displacement, decomposition) and balanced exactly; choose the balanced equation, or type one coefficient. Four new mistake types: a subscript changed instead of a coefficient, coefficients not the smallest, an element left unbalanced, O₂ written O. Graded on the server like every test; `check:quiz` reads each option back from its TeX and counts the atoms with its own parser.
  - **🧬 Construire des molécules:** ten molecules; set each bond single, double or triple until every valence holds, then the shape and angle from the lone pairs (water bent at 104.5°, CO₂ straight).
  - **🫛 Les pois de Mendel:** Punnett squares for one and two genes, seeded offspring bred 1 to 1,000 at a time, chi-square and p-value; the streak question linked to the coins lab.
  - **🦠 Pourquoi les cellules sont petites:** surface over volume (6/s) and oxygen's diffusion time (x²/2D), from 1 µm to 1 mm, cutting a cube.
  - **🐇 Lièvres et lynx:** Lotka–Volterra cycles over time and as a loop, the prey first, the averages at the equilibrium whatever the start; Euler's spiral as a naive simulation.
  - `npm run check:biology`: one valid set of bonds per molecule, squares against direct enumeration, the chi-square p-value against the tables and rejecting chance about 5 % of the time, random walks spreading as 2Dt, the Lotka–Volterra invariant kept by Runge–Kutta and lost by Euler. CI runs it.
- **Account page:** the nine new activities can be shown or hidden per player.
- **Database:** migration `018_chembio_level`.
- **Tests:** 99 browser tests.

## 6.11.0

- **Home page on a large screen:** it now uses the width (up to 72rem). Subjects with one or two activities sit side by side, each group as wide as its cards; on a phone the groups still follow one another.
- **Progress, inside each activity:** *📈 Mes progrès* in the QCM, Chimie physique and Linux now shows that subject only, its kinds of question and its frequent mistakes. Calcul en colonnes has its own *📈 Mes progrès*, per operation.
- **Progress overview:** *📈 Mes progrès* on the home page (and a name on the Scores screen) shows every activity at a glance. *Aujourd'hui* gives today's sums, test answers and vocabulary answers. Each activity gets a card with a bar and its counts, and *Détails* opens the activity's own page, or a book's statistics.
- **A lesson's words:** *📖 Voir les mots* in each lesson lists its words section by section, with the reading, the meaning in the app's language and how far each is learnt.
- **Skipping a word:** *Passer* takes a word out of lessons and reviews; it is crossed out and counted apart (*2 passés*), and *Remettre* brings it back with its boxes.
- **Database:** migration `017_vocab_skips`. `db:copy-to-postgres` copies it.
- **API:** `GET /api/vocab/lessons/:id/words`, `PUT /api/vocab/skips`; `skipped` in a section's progress; `quizToday` in a player's profile.
- **Tests:** 87 browser tests.

## 6.10.0

- **Physics playground** (Phase 2): a new *Physique* group on the home page, four labs in the Discover pattern (predict, try, compare, understand, check), in French, Spanish and English. The home-page tests match group titles exactly (*Mathématiques* is also in *Curiosités mathématiques*).
  - **🏀 Lancer une balle**, the anchor: pick the angle that goes farthest and plant a flag where a throw at 30° lands, then throw at any angle, speed and height. The ball flies in real time on a field drawn to scale; the comparison shows distance against angle and each throw against \(v^2\sin 2\theta/g\). The check: a dropped marble and a pushed one, with a multi-flash picture.
  - **⏱️ Le pendule:** length, mass and release angle; time 10 swings; time against length, \(2\pi\sqrt{L/g}\) and the exact period at large angles. The check: a child and an adult on the same swing.
  - **🔍 Les lentilles:** move the arrow and the screen until the image is sharp, cover half the lens with a card, then the lens equation and a three-ray diagram. The check: a magnifying glass's virtual image.
  - **💡 Les circuits:** six circuits of identical bulbs, glowing by their power, with ammeters; unscrew any bulb, by mouse or keyboard. The check: current is not used up.
- **Simulations, checked:** the flight (velocity Verlet), the pendulum (Runge–Kutta with the full sin θ), traced rays and nodal analysis. `npm run check:physics` compares them with the exact solutions and the conservation laws: periods to 10⁻⁷ up to 170°, no energy drift over 100 swings (and a drifting integrator caught), Kirchhoff's laws in every circuit. CI runs it.
- **Account page:** the four labs can be shown or hidden per player, like the other activities.
- **Tests:** 84 browser tests.

## 6.9.0

- **Physical chemistry, Focuses 4 to 6:** three new topics, *4 · Transformations physiques*, *5 · Les mélanges* and *6 · L'équilibre chimique*, in the *Thermodynamique* group.
  - 29 new kinds of calculation, 57 in all:
    - Phase rule, Clapeyron slope, Clausius–Clapeyron (vapour pressure, ΔvapH, boiling point under another pressure), the chemical potential of a condensed phase.
    - Gibbs energy and entropy of mixing, Raoult and Henry, the composition of the vapour, freezing and boiling points, molar mass by osmometry, the lever rule, activity coefficients, ionic strength, Debye–Hückel.
    - K from ΔrG° and back, ΔrG from the reaction quotient, van 't Hoff both ways, degree of dissociation under pressure, ΔrG° and K of a cell, the Nernst equation, cell potentials from electrode potentials, combining standard potentials.
  - 8 new mistake types: ions of a salt forgotten, components swapped, one phase's composition for the other's, total pressure for partial, charge not squared, ln for log₁₀, potentials multiplied by electrons, potentials combined without weighting.
  - The bank file now covers Topics 1A–6D: 291 core and 112 advanced concept questions in French, Spanish and English (136 and 51 new). It stays out of the project; import it with `npm run quiz:import -- data/atkins-12-concepts.json`.
- **Typed answers:** equilibrium constants, spread over powers of ten, are offered as choices only (`choiceOnly` on their options). A rounding typed to its last digit is no longer refused by floating-point error on large values.
- **Givens on separate lines,** so the new calculations fit a phone screen.
- **Tests:** the invented bank has a unit for the new topics; 78 browser tests.

## 6.8.0

- **Linux quiz:** activity 🐧 Linux, in a new *Informatique* group on the home page.
  - Seven topics: files and permissions, text processing, the shell, processes and services, the system, the network, and *Outils à installer*.
  - 167 written questions in French, Spanish and English, each with an explanation. They are the app's own content and ship with it.
  - 32 questions are about commands missing from a default install. They show a 📦 badge with the package, and the correction gives the install command for Debian and Ubuntu, Fedora and macOS.
  - Four generated kinds: `chmod` octal to symbolic and back (the octal form can be typed), the modes left by a `umask`, and when a crontab line runs. 7 new mistake types: classes swapped, bit weights, mask added, execute kept on files, cron fields swapped, a step read as a value, day of month for day of week.
- **Code in questions:** text in backticks is shown as code, in every quiz. `check:quiz` checks that each language of a question has the same code runs, and reads `chmod` and `umask` modes on its own.
- **Database:** migration `016_linux_level`: `quiz_results.level` accepts `linux`.
- **Tests:** 77 browser tests.

## 6.7.0

- **Activities per player:** on the Account page, each player has the list of activities shown on their home page: column arithmetic, QCM, physical chemistry, each vocabulary book, each Discover activity. Untick one and it disappears from that player's home page, on every device; an open activity that gets hidden goes back home. New books show until unticked.
- **Players shared between accounts:**
  - The owner creates a share code on the Account page. It is single use and valid 7 days, and only its SHA-256 is stored. The other account types it on its own Account page.
  - The other account then sees the player, marked *partagé*, with the same results, and can do exercises and tests and follow progress.
  - It cannot delete the player, change their activities, sharing or own sign-in. Deleting a shared player only removes it from that account's list.
  - The owner sees who has access and can end any share at once.
  - Wrong codes are limited to 20 per account in 15 minutes.
- **Database:** migration `015_sharing`: `hidden` on `users`; `player_shares`, `player_invites`. `db:copy-to-postgres` also copies `quiz_results.bank`, which it had missed since 6.5.0.
- **API:** `PUT /api/users/:id/hidden`, `POST /api/users/:id/invites`, `GET /api/users/:id/shares`, `DELETE /api/users/:id/shares/:account`, `POST /api/shares`; `hidden` and `sharedBy` on players.
- **Dependencies:**
  - Build and test tools: TypeScript 7 (the native compiler), Vite 8, esbuild 0.28, Playwright 1.64, @types/node 26.
  - Server: @hono/node-server 2.1.5.
  - CI: `actions/checkout`, `setup-node` and `upload-artifact` v7; `google-github-actions/auth` and `setup-gcloud` v3, all running on Node 24.
  - Vite 8 needs esbuild 0.27 or later, so the two are updated together.
- **Tests:** `PLAYWRIGHT_CHROMIUM` runs the browser tests with a Chromium already installed. 75 browser tests.

## 6.6.0

- **Physical chemistry in French and Spanish:** the 155 concept questions and the Topic titles of the Atkins file are translated. The app shows them in its language.
- **Advanced level** (*Avancé*), next to *Fondamental*: 61 reasoning and derivation questions on Topics 1A–3E, in the three languages. No calculations at this level.
  - **Bank questions get a level,** `core` or `advanced`; each Topic has one kind of question per level (`gases.concepts1A`, `gases.advanced1A`), with its own progress and review.
  - **The level is remembered** with the other test settings. Without advanced questions on the server, the page says so and offers no test.
  - **An import refuses a question that changes level,** like one that changes unit: its old tests would change.
- **Database:** migration `014_advanced_level`: `level` on `quiz_bank`; `quiz_results.level` accepts `chemistryAdvanced`.
- **Checks:**
  - `check:quiz` renders written questions in all three languages, and takes `--bank FILE` to check a real bank.
  - An invented advanced fixture; a browser test of the advanced level in French. 73 browser tests.
- **The Atkins file** (not in the project) is now assembled by a script that refuses missing translations and formulas that differ between languages.

## 6.5.0

- **Physical chemistry,** a new activity in a new *Sciences* group: multiple-choice tests on *Atkins' Physical Chemistry*, 12th edition. This release covers Focuses 1–3: gases, the First Law, the Second and Third Laws.
  - **28 kinds of calculation,** generated and graded like the maths: perfect gas, partial pressures, molecular speeds, mean free path, compression factor, van der Waals, critical constants; expansion work, ΔU and ΔH, Hess's and Kirchhoff's laws, adiabatic changes; entropy of expansion, heating and transitions, Trouton, Carnot, reaction entropy, ΔG, the crossover temperature, G and pressure, Debye.
  - **Units and significant figures:** data to three figures, options with their unit. `shared/quiz/units.ts`.
  - **20 new mistake types,** among them °C used for K, dm³ taken as m³, kJ mixed with J, R in the wrong units, C_p for C_V, products and reactants swapped, elements given a zero entropy, isothermal for adiabatic, log₁₀ for ln.
  - **Typed answers** for the calculations, in the unit shown; a question whose options are too close to tell apart, or a value of a million or more, keeps its four options.
- **Question bank:** concept questions written from a book, kept out of the project and imported with `npm run quiz:import`. See [Question bank](docs/question-bank.md).
  - **Texts by language,** English required, French and Spanish optional: no question text in the code.
  - **Revisions:** a test stores the bank revision it drew from, so corrected, added or removed questions never change an old test. An import that would mix books, move a unit or reuse a removed id is refused.
  - **Each Atkins Topic is one kind of question,** with its own progress and review.
  - **The Atkins file** (not in the project): 155 questions for Topics 1A–3E.
- **⚑ Report this question,** in the corrections of every test, with an optional note; `npm run quiz:flags` lists the reports and resolves them.
- **Database:** migration `013_question_bank`. Tables `quiz_bank_meta`, `quiz_bank_units`, `quiz_bank`, `quiz_flags`; `bank` on `quiz_results`, whose `level` accepts `chemistry`.
- **API:** `GET /api/quiz/bank`, `POST /api/quiz/flags`; `bank` on `POST /api/quizzes`.
- **Configuration:** `QUIZ_BANK_FILE`, imported by the maintenance when the database has no bank.
- **Checks:** `check:quiz` covers the chemistry level with an invented bank: right answers recomputed, typed values, KaTeX rendering of the written texts. 72 browser tests.

## 6.4.1

- **Fix: a German book could replace the Spanish one.**
  - **Cause:** `tools/vocab-extract.py` took Spanish as the default language. Run without `de` on the German book, it wrote the German words as the book `collins-spanish`. Importing that file then replaced the Spanish book's words, and the progress on them was deleted with them.
  - **The extractor now reads the language from the cover** ("german | 3000 words and phrases"). The argument is optional and must match the cover; when neither says, nothing is written.
  - **The import refuses to overwrite another book,** and changes nothing, when:
    - the file's book id is on the server in another language;
    - or more than a fifth of the book's entries would disappear while players have progress on them.

    `--replace` imports it anyway.
  - **Checks:** `check:vocab` tests the guard on a temporary SQLite database.
- **Recovering a replaced book:** see [Deployment › Undoing a bad import](docs/deployment.md#undoing-a-bad-import).

## 6.4.0

- **Arabic vocabulary:** *Arabic 3000 words and phrases* (Collins): `python3 tools/vocab-extract.py book.pdf ar`. It gives 10 lessons, 109 sections and 3,014 entries, each with the book's transliteration.
  - **Arabic rebuilt from the PDF's glyphs:** the PDF stores it in visual order.
    - Lines are read right to left.
    - Each vowel mark goes with its letter.
    - Numbers and Latin stay left to right.
    - Brackets are balanced.
  - **Headings:** the Arabic half of a heading is found on its line or, after a long English title, on the next.
- **Arabic grading:**
  - **Script:** vowel marks optional; another alef, alif maqsura or ta marbuta is an accent slip; a missing or extra article ال is a near miss.
  - **Transliteration:** compared by its letters, long-vowel spellings and hyphens ignored.
- **Right to left:** Arabic prompts, options, answers, titles and the summary are laid out right to left, in the system's Arabic font, larger, with room for the vowel marks.
- **Transliteration setting:** the *Rōmaji* choice (with the question, or after the answer) also applies to Arabic, as *Transcription*.
- **Fix:** the reading shown after a recall answer was always marked as Japanese; it now takes the book's language.
- **Checks:** 16 Arabic grading cases; every entry of the extracted book accepts its own text and transliteration; an e2e test with an invented five-word Arabic book.

## 6.3.0

- **German vocabulary:** *German 3000 words and phrases* (Collins), read by the Spanish book's extractor with the language as argument: `python3 tools/vocab-extract.py book.pdf de`. 10 lessons, 112 sections, 3,206 entries.
  - **Titles** get their German capitals back: the headings' small capitals lose them ("Probleme mit dem Auto").
  - **ß in headings,** which the book sets in a smaller size, is no longer dropped ("Fußball").
- **German grading:**
  - the article is part of the answer, as in Spanish: *Straße* or *der Straße* for *die Straße* is wrong;
  - *ss* for *ß* (the Swiss spelling) and *ae*, *oe*, *ue* for umlauts are right;
  - a plain vowel for an umlaut is an accent slip, right with the spelling shown;
  - capitals are not checked.
- **Letter buttons** for German answers: *ä ö ü ß Ä Ö Ü*.
- **Checks:** 12 German grading cases in `check:vocab`; an e2e test with an invented five-word German book.

## 6.2.0

- **Kanji and kana,** a new book in the Japanese school's order. See [Kanji and kana](docs/characters.md).
  - **Order:** hiragana and katakana row by row (with the voiced rows, the contracted sounds and the borrowed sounds), then the 1,026 kanji of grades 1 to 6 and the 1,110 other jōyō kanji. Within a grade, the most frequent kanji come first.
  - **Kana** are asked by their sound and found from it.
  - **Kanji** are learnt three ways, each with its own Leitner box: the meaning, the reading (a new direction), and the kanji from its meaning.
    - Any one reading is right, typed in katakana, hiragana or rōmaji, okurigana optional.
    - A character to produce is always chosen, among four of the same kind.
  - **Meanings in French or Spanish** when the interface is, from KANJIDIC2; English otherwise. Entries of any book may now carry `translations`.
  - **After each kanji:** its readings, on and kun apart, and up to three common words whose kanji are all learnt by then.
- **One learning with the Japanese word books:**
  - characters met in the words a player has started come first among the new ones; the home screen counts them, and their cards say *seen in your words*;
  - a character's card shows the player's words that use it;
  - a word's card shows its kanji, those not yet started highlighted.
- **`npm run characters:build`** writes `data/characters.json` from KANJIDIC2 and JMdict, downloaded into `data/`. Without them it builds the kana only. Nothing from the dictionaries is in the project; the book shows the EDRDG's CC BY-SA attribution (`book.credit`, a new field).
- **Migration 012:** book kind `characters`, direction `read`, columns `credit`, `readings` and `translations`. SQLite rebuilds two tables, keeping their rows.
- **Import:** new entries are inserted at most 100 per statement, so any section size stays within the engines' parameter limits.
- **`npm run db:copy-to-postgres`** now also copies the columns added since 5.x: `ordering`, `credit`, `readings`, `translations`, the test answer `mode` and `typed`.
- **Checks:** `check:vocab` covers kana sounds, readings, example words, the third direction, localised meanings and met characters, and with a Characters file checks that every reading and translation is accepted. Two new e2e tests use an invented 17-character book.

## 6.1.1

- **Vocabulary, keyboard:** a key pressed just as a multiple-choice card appeared could be lost. The card takes the focus on the next frame, and a key pressed before that went to the page, not to the card. The card's keys (1–4, A–D, Enter) are now read at document level while a card is on screen, wherever the focus is. Seen on GitHub's runners, where two vocabulary tests failed this way; reproduced locally under CPU load, then 30 runs out of 30 passed under the same load.

## 6.1.0

- **Runs on Google Cloud Run,** with releases from GitHub Actions. See [Deployment › Cloud Run](docs/deployment.md#cloud-run) and [Releases](docs/deployment.md#releases).
  - **`Dockerfile`:** the built app and a bundled server (`npm run build:server` → `dist-server/`, faster to start than `tsx`), on Node 22, run as an unprivileged user. The image has no native module.
  - **`deploy/setup-gcp.sh`:** the one-time Google Cloud setup, safe to run again.
    - Image repository with a cleanup policy.
    - Two service accounts with only what each needs.
    - Secrets in Secret Manager, typed rather than passed as arguments.
    - GitHub Actions access without any key (Workload Identity Federation, limited to the repository).
    - The service (one instance at most, startup CPU boost) and the maintenance job.
  - **`checks.yml`,** on every push to main: type checks, the three check scripts, the e2e suite on SQLite and on PostgreSQL, and the image build.
  - **`release.yml`,** on a version tag:
    - builds the image once and checks it;
    - rehearses the migrations on a Neon branch of production that expires after two hours;
    - migrates production;
    - deploys a candidate revision without traffic and smoke-tests its own address;
    - only then moves all traffic to it.

    *Hold* and *promote* let a release be tried on a phone first. Any failure leaves the current revision serving.
  - **Dependabot** keeps the pinned actions and npm packages current.
- **Maintenance as a command:** `npm run maintenance` (or `node dist-server/index.js maintenance`) runs the migrations, backfills, vocabulary import and session purge, then exits.
  - **Locally and on a home server:** it still runs at every start, as before.
  - **On Cloud Run:** the release runs it once, and instances start without it.
- **Cloud Run is recognised automatically** (`K_SERVICE`, `CLOUD_RUN_JOB`). There:
  - logs are JSON lines with a severity, for Cloud Logging;
  - the server refuses to start without `DATABASE_URL`;
  - the hourly purge timer is off.

  `STARTUP_MAINTENANCE` and `LOG_FORMAT` override these defaults. API errors are logged with Cloud Run's trace id.
- **Sign-in behind a proxy that ends HTTPS** (Cloud Run, nginx): with `TRUST_PROXY=true`, the origin check also accepts the address from `X-Forwarded-Proto` and `Host`. Without it, a request arriving as `http://` while the page is `https://` was refused as cross-site at any address other than `PUBLIC_URL`, such as a Cloud Run candidate's.
- **`better-sqlite3` is now an optional dependency** and is loaded only when SQLite is used: a platform without a prebuilt binary can still run on PostgreSQL. A missing module gives a clear message.
- **The e2e suite runs on PostgreSQL too:** `npm run test:e2e:postgres` with `E2E_DATABASE_URL`. All 65 tests pass on both engines.
- **Build id from the release:** `BUILD_ID` (the tag) names the build in `/version.json`, so a release can check that the deployed revision is the one it built.
- **Docs:** deployment (Cloud Run, custom domain, releases, rollback, checks after the first release), architecture, database (migrations that work with the previous release), development, README, `.env.example`.

## 6.0.0

- **QCM: graph questions,** a new topic *Lecture graphique* (Analyse), 10 kinds of question at both levels:
  - the graph of f′ from the graph of f, and at university the graph of f from f′ and f(0);
  - which curve has this formula (a parabola; at university an exponential or a hyperbola), and which equation has this drawn line;
  - translations and reflections of a curve, and at university f(2x), 2f(x), |f(x)|;
  - f′(a) read on a drawn tangent; the number of solutions of f(x) = k read on a curve;
  - which plane, drawn through its intercepts, has this equation.

  The app draws the curves as SVG, in light and dark themes. The options are named by their letter only, and their formulas appear in the corrections. Wrong options are still named mistakes, among them f taken for f′, a shift in the wrong direction, a transformation along the other axis, the intercept read as the slope, and the coefficients taken for the intercepts. There are 6 new mistake types.
- **QCM: typed answers.** A new setting, *Réponses: 4 choix / Au clavier*.
  - **Which questions:** those whose answer is a number are answered by typing it (55 kinds can be); the others keep their options.
  - **What is accepted:** exact values (7/45, 2π/3, √2, e^2 − 1, ln 3) or a rounding right to its last digit, never looser than 0.6 % of the answer.
  - **While typing:** the app shows what it reads, and a row of keys adds π, √, /, ^, −, e and brackets.
  - **Grading:** a typed value matching a wrong option records that option's mistake. The server reads the text itself; the browser's reading is only for the screen.
  - **Safeguard:** a question is never offered typed when a wrong option is near enough to the answer to be confused with it.
- **Database:** migration 011 adds `quiz_results.mode` and `quiz_answers.typed`. Earlier tests read as `choices`, unchanged.
- **API:** `POST /api/quizzes` takes `mode` and, in a typed test, text answers of at most 40 characters. A string is refused in a `choices` test.
- `check:quiz`: 16,000 questions, 102 mistake types, 0 failures.
  - **Graphs:** each curve shows enough of itself in its window, option curves differ by half a grid square, and all options share their window.
  - **Typed:** every option's value typed with 4 or 10 decimals, with a point or a comma, is read as that option.
- **Tests:**
  - graph questions drawn;
  - a typed test answered twice on the same seed: wrong option values come back as their mistakes, right values give full marks;
  - the API refuses text outside a typed test.

## 5.9.1

- **Logic grids, level buttons:** "6 × 6 + − × ÷" no longer spills out of its button on a phone. The size and the operations are on two lines, the four buttons stay the same width, and they sit in two columns below 600 px instead of 520 px. A test checks this at 360 and 600 px, with text at 100 % and 130 %.
- **Tests:** the probability test accepts the "🔁 À revoir" badge before the topic's name. This was already fixed in 5.9.0.

## 5.9.0

- **QCM: five new topics,** 100 kinds of question in all, 23 new mistake types.
  - **Matrices and systems (Algèbre):**
    - 2×2 and 3×3 determinants, det(kA), products, 2×2 inverses, 2×2 systems;
    - at university, eigenvalues and rank.

    The classic mistakes: BA for AB, rows times rows, det(kA) = k·det A, the diagonal taken for the eigenvalues.
  - **Function study (Analyse):** tangent lines, extrema, roots of a trinomial, inflection points, local maxima; at university, oblique asymptotes. The classic mistakes: y = f′(a)x + f(a), the abscissa given for the value, f′ used where f″ is needed.
  - **Vectors and geometry in space (new group Géométrie):**
    - dot product, length, angle between two vectors;
    - the plane through a point with a given normal;
    - the distance from a point to a plane;
    - at university, the cross product and where a line meets a plane.

    The classic mistakes: the distance not divided by ‖n‖, π − θ for θ, point and normal swapped, v × u.
  - **Series (university):** geometric series from n = 0 or 1, telescoping sums, the exponential series, radii of convergence.
  - **Functions of several variables (university):** partial derivatives, gradients, critical points, double integrals.
- **University-only topics** are not offered at lycée.
- **Phone layout:** long givens are stacked on several rows, so a 380-pixel screen shows them whole.
- **New kinds of answer, each checked without the generators' formulas:**
  - matrices and vectors, by Gaussian elimination and direct products;
  - planes: the normal must be parallel and the point on the plane;
  - series: partial sums extrapolated, 2·S(2N) − S(N);
  - radii: |aₙ|^(1/n) at n = 10⁷;
  - two variables: central differences and nested Simpson's rule.
- `check:quiz`: 16,000 questions, 96 mistake types, 0 failures.
- Docs: the question-generator page covers every topic, all `verify` kinds, and the topics column of the mistakes table is generated from real output.

## 5.8.0

- **QCM: three new topics,** 19 kinds of question (69 in all), 18 new mistake types.
  - **Sequences:**
    - arithmetic and geometric terms and sums, starting at u₀ or u₁ so that the off-by-one mistake is always possible;
    - the limit of u·qⁿ;
    - the limit of uₙ₊₁ = auₙ + b, and at university its explicit term.
  - **Complex numbers (Algèbre):**
    - product, quotient, modulus, argument, exponential form;
    - second-degree equations with Δ < 0;
    - at university, De Moivre and n-th roots.

    The classic mistakes: i² = +1, a quotient divided part by part, the argument in the wrong quadrant.
  - **Differential equations:**
    - y′ = ay and y′ = ay + b;
    - at university, y′ = axy and y″ + py′ + qy = 0 with distinct, double or complex roots.

    Always with initial conditions, so the answer is one function. Wrong options include the x of the double root forgotten, and the constant set to y(0) without the particular solution.
- **New kinds of answer:**
  - complex numbers and sets of them, compared as complex numbers;
  - the check: each listed number is a root of the polynomial and all roots are listed, or zⁿ by repeated multiplication;
  - differential equations, checked by substituting the option into the equation (numerical derivatives) and checking the initial values.

  Not one of these uses the generators' formulas.
- `check:quiz`: 16,000 questions, 73 mistake types, 0 failures.

## 5.7.0

- **QCM: probability**, at both levels (11 kinds of question, 50 in all).
  - **Lycée:** the binomial law P(X = k) and its mean; total probability and Bayes' formula from a tree; combinations; the expectation of a table; the union of independent events.
  - **University:** the binomial variance, Bayes, the Poisson law, the exponential law P(X > t), standardising a normal value, combinations.
  - **Exact answers:** fractions where they can be.
  - **19 new mistake types,** among them P(A | B) taken for P(B | A), the base rate ignored, the binomial coefficient forgotten, and σ confused with σ².
- **The topics of a test by group** (Analyse, Probabilités, and more to come). Only the topics of the chosen level are shown, and a choice with none at that level falls back on all of them.
- **No version bump:** `generateQuiz` leaves out a topic without questions at the level, which no saved test has. The server refuses a test whose topics have none.
- **Prompts:** givens one per line (`lines()`), so a phone does not cut them off.
- **Docs:** `docs/question-generators.md` explains how to add a topic.
- **Tests:**
  - `chooseTopics()` in the test helpers sets the exact topics;
  - a new test takes a probability test at both levels, graded the same by the browser, the server and an independent rebuild;
  - `check:quiz`: 16,000 questions, 55 mistake types, 0 failures.

## 5.6.0

- **Logic grids** (🧩 *Grilles logiques*), Discover's first puzzles: n × n grids where every row and column holds 1 to n once. Four levels:
  - 1: a 4 × 4 grid with 7 numbers given;
  - 2: 4 × 4 with + cages;
  - 3: 5 × 5 with + and −;
  - 4: 6 × 6 with + − × ÷.
- **One solution, no guessing:**
  - the generator keeps a grid only if a logical solver, using the moves a person uses, finishes it;
  - a separate brute-force count confirms one solution;
  - steps that need several clues combined are capped per level (none on levels 1–2), so nearly every hint has a concrete reason.
- **Hints in two stages,** from the grid as filled: first the square to look at and what to look for, then the reasoning with the number. A wrong number is pointed out first.
- **Play:**
  - a number twice in a row or column, or a wrong full cage, shows at once;
  - *Vérifier* (check) shows numbers that are not the solution's;
  - notes;
  - keyboard: arrows, digits, Backspace, N;
  - one tab stop, labelled squares;
  - the time and hints shown at the end, with no timer while solving.
- **Grid numbers:** the same number and level give the same grid. Each level keeps its grid.
- `npm run check:discover`:
  - cage arithmetic by hand;
  - 300 grids per level for structure, reasoning alone, one solution and determinism;
  - 800 hints from random partial grids.
- Shared lab pieces take their own labels (*Grille n°*, *Grille suivante*). The update watcher waits during a started grid.
- Browser tests: 60, including a 6 × 6 grid solved with hints alone through the interface.

## 5.5.0

- **Heads or tails** (🪙 *Pile ou face*), the second Discover lab, on streaks:
  - **Predict:** the longest streak in 100 flips, and which of two sequences of 6 is likelier.
  - **Flip:** the last 100 flips with long streaks circled, what follows a streak of 3, streaks by length, the share of heads.
  - **Compare:** the longest streak against its exact distribution, the 64 sequences of 6 (1 in 64 each), what followed the streaks against one in two.
  - **Check:** a made-up list against a real one.
- **Exact streak theory** (`shared/discover/coins.ts`): the distribution of the longest run in n flips by a recurrence, and the expected number of runs of each length. `npm run check:discover` compares both with a brute-force count of every sequence (up to 20 flips: 1,048,576 sequences). It also tests the coin generator: a million flips per seed, what follows a streak, and the longest run of 20,000 series of 100 against its exact distribution.
- **The shared shape of a lab**, extracted now that there are two (`src/discover/lab.ts`): redrawing with the keyboard focus kept, prediction choices, batch buttons, the interruptible animation, the counts chart with theory marks, the running-share chart, reveal, explanation, check question and replay. The dice lab is rewritten on it, with the same markup, and its tests pass unchanged.
- `shared/discover/experiment.ts`: experiment numbers, chart points and the chi-square statistic, shared by both engines.
- Each lab keeps its own experiment; the update watcher waits for either.
- Browser tests: 55. The language test goes through both labs in the three languages.

## 5.4.0

- **Discover**, a third group on the home page: experiments rather than exercises. Docs: `docs/discover.md`.
- **The probability lab** (🎲 *Le labo des probabilités*), two dice, in five steps:
  - **Predict:** the most frequent sum, and the number of 7s in 100 rolls.
  - **Roll:** 1 to 1,000 times, with the counts per sum, series of 10, and the share of 7s on a logarithmic axis.
  - **Compare:** from 100 rolls, the 36 ways to land with the six 7s highlighted, \(P(7) = 6/36 = 1/6\), a table of every sum, and the predictions against the results.
  - **Understand:** chance, large numbers, dice without memory.
  - **Check:** one question on the gambler's fallacy.
- **Experiment numbers:** an experiment is its seed (the tests' mulberry32 generator). The same number replays the same rolls, in any batches.
- **The dice are checked:** `npm run check:discover` verifies the exact distribution and reproducibility, and runs chi-square tests on a million rolls for each of five seeds.
- **Motion:** one roll tumbles, ten are shown one by one, more are counted at once; everything at once with reduced motion. A click during an animation rolls at once, so no roll is lost.
- The update watcher does not reload during an experiment.
- Browser tests: 52 (`tests/e2e/discover.spec.ts`; the language test now goes through the lab in three languages). `openActivity()` in the test helpers knows Discover activities.

## 5.3.1

- Browser tests: `goHome()` in `tests/e2e/helpers.ts`. The home page is drawn once its data arrives; a click on the previous screen's *← Accueil* link could land just as that screen was replaced, and wait for a link that no longer existed (timeout on a fast or slow machine). The helper now clicks if the link is there and retries until the home page shows. No change to the app.

## 5.3.0

- **Vocabulary statistics:** *📊 Statistiques* on every book's page. Words seen, mastered and known; right answers over 30 days; days in a row and the record; right and wrong answers per day over 30 days, with the new words; reviews due over the next 14 days; cards per Leitner box in each direction; the share right by kind of question and direction; written answers by verdict; words seen per lesson; the 12 hardest words. Days end at the browser's midnight. `GET /api/vocab/stats`, computed in `shared/vocab/stats.ts`.
- **Automatic updates:** each build publishes `/version.json`. A window left open (the installed desktop or phone app, a tab) checks it when it comes to the front and every 15 minutes: it reloads by itself when nothing is under way, and otherwise offers *Mettre à jour*, applied at the next return to the home page. Back after a few minutes, a quiet screen is redrawn from the server; the list of books is asked again every 5 minutes, so a new import appears.
- **Cache headers:** `no-cache` on the page, `version.json` and the manifest; a year, immutable, on the hashed `assets/`; a day on icons; `no-store` on the API. Before, the page had none, and a browser could keep an old build for hours.
- **Rōmaji setting** for Japanese books: *Toujours*, or *Après la réponse* (the Japanese alone during the question). Remembered per book.
- Vocabulary checks: statistics (local days, streaks, forecast, hardest words). Browser tests: 46.

## 5.2.0

- **Japanese vocabulary** from *Japanese vocabulary for English speakers — 5000 words*: `tools/vocab-extract-japanese.py` reads the EPUB (standard library only) into 22 lessons, 155 sections and 5,087 entries. Comma synonyms become alternatives (*digit / figure*).
- **Rōmaji:** shown in italics under a Japanese word, under each Japanese option, and after the answer.
- **Japanese answers** in kanji, kana or rōmaji: 学校, がっこう, ガッコウ, *gakkō*, *gakko*, *gakkou*. Kana is compared by its sound (`shared/vocab/kana.ts`), so a kanji word can be answered without its kanji. Full-width letters and Japanese punctuation are folded.
- Japanese text is marked `lang="ja"` and uses the system's Japanese fonts, so kanji take their Japanese forms.
- **Spanish book:** shown as *3000 words and phrases*, without the publisher's name. Its id stays `collins-spanish`, so progress is kept; migration `010` renames a book already imported.
- File format 2: optional `reading` on an entry. API: `promptReading` and `optionReadings` on cards, `reading` on answers.
- Database migration `010`: `reading` on `vocab_entries`.
- Removed a debug line left in the origin check, which logged every POST request (`ORIGIN-DEBUG`).
- Vocabulary checks: 65 grading cases. Browser tests: 41.

## 5.1.0

- **New words at random:** a *Nouveaux mots* setting per book, *Au hasard* or *Dans l'ordre du livre*. Random is the default for an alphabetical word list (*Vocabulary 4000*), the book's order for a themed book (Collins).
- **Learn across the whole book:** *Apprendre au hasard dans tout le livre* draws a session's new words from all 4,000 words.
- **Wrong options from the whole book** in an alphabetical list, instead of look-alike neighbours (*abase*, *abash*, *abate*); prefixes, roots and suffixes stay compared with their own kind.
- Books have an order: `"order": "alphabetical"` in the file. Migration `009` marks the English book already imported, so no new import is needed; importing again adds the groups of the word parts.
- API: `order=book|random` on `GET /api/vocab/session`; `order` on books.
- Browser tests: 40.

## 5.0.0

- **Home page:** after choosing a player, the activities grouped by subject, *Mathématiques* (column arithmetic, QCM) and *Langues* (one per vocabulary book), each with what is waiting: kinds of question to review, words due. Every activity has *← Accueil*; the row of tabs is gone. Each visit starts on the home page.
- **Several vocabulary books.** A book is a *translation* (Spanish → English) or a *definition* book (an English word and its English definition).
- **English vocabulary** from *Vocabulary 4000*: `tools/vocab-extract-4000.py` reads the 3,929 words (26 letters, sections of about 25 words) and the 221 prefixes, roots and suffixes with their examples. The quizzes and the *Idiom & Usage* part are not read.
- **Definition books:** a definition is always chosen from four, the word can be written. An example is shown after the answer when the book gives one.
- **Same meaning, same answer:** a written answer right for another entry with the same prompt counts as right (*macro* or *magn* for "large"), and such entries are never each other's wrong option.
- **File format 2:** one book per file, `term` and `meaning`, optional `subtitle` and `note`. Format 1 files (4.2) are still read. `VOCAB_FILE` takes several files.
- Database migration `008`: `vocab_books`; lessons belong to a book; `term`, `meaning`, `title`, `subtitle`, `note`. The Spanish book already imported becomes `collins-spanish`, with its progress. The migration runner can now rebuild a referenced SQLite table safely.
- **API (breaking):** `GET /api/vocab/books` replaces `/api/vocab/lessons`; sessions on a whole book are `kind=all&id=<book>`; `kind=due` is gone. Progress has per-book totals; cards carry their languages; answers carry the note.
- Browser tests: 39, with an invented English book.

## 4.3.0

- **Review at every level:** *Réviser* on a section, *Réviser la leçon* on a chapter, *Réviser tout le vocabulaire* on everything. A review takes only the words already started, due or not: those due first, then the weakest, then those unseen for the longest time.
- **Answering ahead of time does not move a word up:** right before its review date, it keeps its box and date; wrong, it goes back to box 1. This also applies to the repeat of a mistake at the end of a session.
- **Cards per session:** 15, 30 or 50.
- *Toute la leçon* is now *Apprendre la leçon*.
- API: `purpose` (`learn`, `review`, `due`) and `kind=all` on `GET /api/vocab/session`; up to 60 cards. `kind=due` still works.
- `npm run check:vocab` checks the three kinds of session and the rule for early answers.
- Browser tests: 38.

## 4.2.1

- **Named Luma:** the browser tab reads *Luma – Mon cahier*, *Luma – Mi cuaderno* or *Luma – My exercise book*, and the landing and sign-in pages show *Luma*. The PDF worksheet keeps its title *Calcul en colonnes*.
- **Installable on a phone:** web app manifest, icons (squared paper, red margin, pen-blue L; standard, maskable and Apple sizes), theme colour for light and dark, full screen without the browser's bar. Chromium reports no installability errors.
- Secondary buttons (player, scores, account) were transparent over the squared paper; they now have a paper background.
- The vocabulary tab's icon is 💬, readable on the selected blue tab.
- The landing page presents the Spanish vocabulary too.
- Content keeps clear of the notch and the home bar when installed.

## 4.2.0

- **Spanish vocabulary tab** (*💬 Vocabulaire*), from a phrase book you own: its chapters are the lessons, its sections the sections.
- **Spaced repetition** with Leitner boxes, per word and per direction (Spanish → meaning, meaning → Spanish): 10 minutes, then 1, 3, 7, 16 and 35 days; back to the start after a mistake, which is also asked again at the end of the session.
- **Multiple choice and written answers:** multiple choice while a word is new, written once it is known, or either one always. Wrong options come from the same section. Phrases of more than four words stay multiple choice.
- **Grading of written answers** (shared by browser and server): accents and one-letter slips forgiven with the spelling shown; a missing or wrong article counted wrong; the book's alternatives (`/`), optional brackets and `...` understood. Buttons for *á é í ó ú ü ñ ¿ ¡*.
- **`tools/vocab-extract.py`** reads a Collins *3000 words and phrases* PDF into a JSON file; **`npm run vocab:import`** imports it, keeping progress on entries that did not change; or `VOCAB_FILE` imports it once at startup. No book content is part of the project.
- `npm run check:vocab`: 44 grading cases and the scheduling rules; with a file, every entry.
- Database migration `007`: `vocab_lessons`, `vocab_sections`, `vocab_entries`, `vocab_progress`, `vocab_answers`. `db:copy-to-postgres` copies them.
- API: `/api/vocab/lessons`, `/progress`, `/session`, `/answers`.
- The database layer gains transactions on one connection.
- Browser tests: 37, with an invented vocabulary.

## 4.1.0

- **Landing page** for first visits: what the app does, with a column addition written as the app teaches it (units first, then the carry), and real samples of a division, a quiz formula and a kind of question to review. French, Spanish and English. A browser that has been signed in before opens directly on the sign-in form.
- **New look:** squared exercise-book paper in the light theme, a blackboard in the dark theme; pen blue for actions and what the child writes, red for mistakes.
- **Atkinson Hyperlegible** fonts, bundled: unambiguous digits and letters for text, boards and quizzes.
- Sign-in and sign-up have their own addresses (`#sign-in`, `#sign-up`), and a link back to the presentation.
- Browser tests: 33.

## 4.0.2

- **`HOST`** setting: listen on `127.0.0.1` only, behind a tunnel or a local reverse proxy.
- **Client address behind a proxy:** `CF-Connecting-IP` when present, otherwise the **last** `X-Forwarded-For` entry. The first entry, used before, could be set by the client to get around the sign-in rate limit.
- Documentation: [Cloudflare Tunnel](docs/deployment.md#cloudflare-tunnel).

## 4.0.1

- **Fixed:** sign-in and sign-up were refused (`403 cross_site`) through the development server on port 5173. The Vite proxy rewrote the `Host` header; it now keeps it.
- A sign-in refused for coming from another address now says so, with the expected address, instead of a generic error.
- When the browser drops the session cookie after a successful sign-in (an `https` `PUBLIC_URL` opened over `http`), the app says so instead of showing the sign-in screen again.
- `GET /api/auth/options` includes `publicUrl`.

## 4.0.0

**Sign-in is now required.** After upgrading, create your account first: the
first account receives every existing player and their results.

- **Accounts and players:** an account (parent, teacher) owns players and sees all their results. A player can also get a sign-in of their own, by username and password or by a provider, and then sees only their own work.
- **Email and password**, hashed with scrypt.
- **Google, Microsoft, GitHub and any OpenID Connect provider**, each on when configured. Authorization code with PKCE and `state`. A provider is never linked to an existing account just because the email matches.
- **Account page:** ways to sign in with link and remove, password change, players' own sign-in, sign out other devices.
- **Cookie sessions:** random tokens stored as SHA-256, `HttpOnly`, `SameSite=Lax`, `Secure` and `__Host-` with HTTPS, 30 days after last use.
- **Protection:** cross-site requests that change data are refused; sign-in attempts are rate limited per address and per identifier.
- **Prepared:** passkeys and email links fit the new `credentials` table without a migration; see [Authentication](docs/authentication.md#adding-passkeys-and-email-links).
- Player names are unique per account.
- Database migration `006`: `accounts`, `credentials`, `sessions`, `auth_flows`; `account_id` on `users`.
- API: `/api/auth/*`; every data route needs a session (`401`) and is limited to the session's players.
- `npm run db:copy-to-postgres` also copies accounts and sign-in methods.
- New settings: `PUBLIC_URL`, `COOKIE_SECURE`, `SESSION_DAYS`, `REGISTRATION`, `TRUST_PROXY`, `AUTH_ATTEMPTS_PER_ADDRESS`, and the provider settings.
- Browser tests: 30, with a mock OpenID provider.
- Fixed a test that failed when a quiz drew a sine, which Spanish renders as *sen*.

## 3.2.0

- **Mistakes tracked:** every wrong option is labelled with the typical mistake it stands for (36 types). The mistake is named in the corrections, recorded with the answer, and the progress page lists each player's most frequent mistakes.
- **Mistakes for earlier tests** are filled in at startup by regenerating them from their seed.
- **English interface,** alongside French and Spanish; a first visit uses the browser's language when the app has it.
- **Browser test suite** in the project: `npm run test:e2e` (Playwright, 21 tests, isolated server and database).
- `npm run check:quiz` also checks that every wrong option carries a mistake label.
- Database migration `005`: `mistake` on `quiz_answers`.
- API: `mistakes` in `GET /api/users/:id/profile`.

## 3.1.0

- **Mistakes tracked per player.** Every test answer is filed under its kind of question (39 kinds); each kind is *to review*, *in progress* or *mastered*.
- **Review in tests.** *🔁 Revoir mes erreurs*, on by default, brings the kinds to review back into new tests until they are answered right twice in a row.
- **Progress page per player:** kinds of question with their latest answers, and column arithmetic per operation. Opened from the tests or by clicking a name on the Scores screen.
- **Existing tests imported:** tests saved before this version are regenerated from their seed at startup to fill the history.
- **Generator version 2:** fixes duplicate-option removal treating ±∞ as equal to every number, which had silently excluded every question with an infinite answer. Each test now stores its generator version; version 1 tests are rebuilt as they were.
- **Kind availability by version:** new kinds of question can be added without changing older tests.
- Database migration `004`: `quiz_answers` table, `focus` and `version` columns.
- API: `GET /api/users/:id/profile`; `focus` and `version` in `POST /api/quizzes`.

## 3.0.0

- **Multiple-choice tests:** derivatives, integrals, trigonometry, limits, exponentials and logarithms, at *lycée* or university level.
  - Generated questions, with wrong options built from typical mistakes.
  - Corrections and explanations at the end of each test.
  - Formulas rendered with KaTeX.
- Tests are defined by a seed and graded by the server.
- `npm run check:quiz` verifies the generated questions numerically.
- Database migration `003`: `quiz_results`.

## 2.1.0

- **Spanish interface,** with a language dropdown.
- **Multiplication** and **Euclidean division** (quotient and remainder).
- Operations chosen with checkboxes; separate limit for multipliers and divisors.
- Multiplication by a two-digit number: one line per partial product, then the total.
- Division in the paper layout: working lines under the dividend, quotient under the divisor, remainder at the bottom.
- Database migration `002`.

## 2.0.0

- **Server and database:** players and scores stored in SQLite, or in PostgreSQL (Neon) via `DATABASE_URL`.
- `npm run db:copy-to-postgres`.

## 1.x

- Addition and subtraction in columns, written from the units leftwards, with a carry row.
- Ranges by 10 up to 100, then by 100 up to 1000.
- A4 PDF worksheet of 20 operations.
- Players and scores kept in the browser.
