# Luma

A web app for practising arithmetic the way it is written on paper, for
multiple-choice tests in secondary-school and first-year university
mathematics, for vocabulary (Spanish, English, Japanese) with spaced repetition, for complete language courses (Latin, Egyptian, Sumerian, Akkadian, Ancient Greek, Persian, Arabic, Hebrew, Malayalam, Quechua, Inuktitut, Tibetan, Bulgarian, Georgian, Runes, Linear Elamite, Imperial Aramaic), for recognising birds by their songs and calls and musical notes by ear and on the staff, and
for experiments to discover probability. French, Spanish
and English interface; one server, one small database; sign-in by password or
Google, Microsoft, GitHub and other OpenID providers; installable on a phone's
home screen.

The project and its folder keep their first name, `calcul-colonnes`.

<p>
  <img src="docs/images/landing.png" width="820" alt="Landing page: an addition being written in columns on squared paper">
</p>

<p>
  <img src="docs/images/columns-addition.png" width="200" alt="Addition in columns with a carry">
  <img src="docs/images/columns-division.png" width="200" alt="Euclidean division in the paper layout">
  <img src="docs/images/quiz-question.png" width="200" alt="A multiple-choice question">
  <img src="docs/images/progress.png" width="200" alt="Progress page of a player">
</p>

## What it does

**Column arithmetic** — for children learning the written methods.

- Addition, subtraction, multiplication and Euclidean division, laid out as on paper.
- Answers are typed from the units leftwards; an optional carry row sits above the columns.
- Multiplication by a two-digit number gets one line per partial product, then the total.
- Division uses the bracket layout, with working lines under the dividend, the quotient under the divisor, and the remainder.
- Adjustable ranges: largest number 20 to 1000; multiplier and divisor 2 to 12.
- A one-click A4 PDF worksheet of 20 operations, ready to print.

**Multiple-choice tests (QCM)** — sequences, derivatives, integrals, trigonometry, limits,
exponentials and logarithms, differential equations, complex numbers and probability,
at four levels, *Débutant* to *Expert*, like every test of the app, each with a short course to read in the app.

- Questions are generated, not drawn from a fixed bank: 110 kinds of question in 15 topics, with graph questions and typed numeric answers, each with its own parameters.
- The wrong options are typical mistakes, such as an exponent not lowered, the inner derivative forgotten, a sign error, or in probability P(A | B) taken for P(B | A) and the base rate ignored.
- Every test ends with a corrected review and a short explanation per question.
- Each test is defined by a seed; the server regenerates it to grade it, so the browser is never trusted with the result.
- An automated check verifies tens of thousands of generated questions numerically, independently of the generators.

**Chemistry and biology** — a test on balancing chemical equations, and four labs.

- Equations generated from five families (combustion, synthesis, neutralization, displacement, decomposition), balanced exactly; the wrong options are the classic slips: a subscript changed instead of a coefficient, coefficients not the smallest, an element left unbalanced, O₂ written O.
- Labs: building molecules (bonds from valences, shapes from lone pairs), Mendel's peas (Punnett squares, seeded offspring, chi-square), why cells are small (surface, volume, diffusion), hares and lynxes (Lotka–Volterra cycles).

**Mathematical curiosities** — five labs: the Koch snowflake (an infinite perimeter around a finite area), the Mandelbrot set (zoom into the edge, follow a point's orbit), the chaos game (random jumps that draw a Sierpinski triangle), the Lorenz attractor (the butterfly effect, measured) and the logistic map (period doubling, chaos, Feigenbaum's constant).

**Astronomy** — four labs on geometric models: the Moon's phases (not the Earth's shadow), the seasons (the tilt, not the distance), eclipses (the tilted orbit), and the planets' orbits (Kepler's laws, Mars going backwards).

**Linux** — multiple-choice tests on the command line: files and permissions, text processing, the shell, processes and services, the system, the network, bash scripting, git, vim, and tools worth installing.

**SQL** — multiple-choice tests on SQL and databases: reading, aggregating and joining, changing data and schemas, transactions and indexes; PostgreSQL with psql, SQLite with sqlite3, MySQL and MariaDB with mysql; and good practice (design, injection, performance, backups and migrations). Questions on what a query returns are generated on random tables and checked on a real SQLite database, and on PostgreSQL.

**Rust** — multiple-choice tests at four levels, from a first program to async and unsafe: variables and types, ownership, borrowing and lifetimes, structs, enums and traits, errors, collections, iterators and closures, threads and async, Cargo, modules and tests, macros, unsafe and FFI. Questions on what a short program prints are generated and checked by compiling and running them with rustc.

**TypeScript** — multiple-choice tests at four levels: types and inference, functions and closures, interfaces and classes, unions and narrowing, generics, mapped and conditional types, where the type system is unsound, the JavaScript that runs underneath (equality, the event loop, async, numbers, copies), and the tooling (tsconfig, modules, strict options, TypeScript 7, Node's type stripping). Questions on what a short program logs are generated, type-checked with tsc and run.

**React** — multiple-choice tests at four levels, on React 19 and the stack around it: components and JSX, state and events, effects and refs, rendering and performance (the React Compiler, transitions, `<Activity>`), data (Actions, `use`, server components, streaming), React with TypeScript, Vite and deployment, and tests with Vitest, Testing Library and Playwright. Questions on what a short component shows on the page or in the console are generated, type-checked with tsc and rendered with React DOM.

**Google Cloud** — multiple-choice tests at four levels, focused on identity and access and on infrastructure: the resource hierarchy and organisation policies, IAM (roles, conditions, deny policies, principal access boundaries, Privileged Access Manager), service accounts, impersonation and federation, audit logs, VPC Service Controls and KMS, VPC networks, firewalls and load balancing, Cloud Run and GKE, storage, Terraform and reliability. Questions on IAM through the hierarchy, firewall rules and policies, subnets, Cloud Run's scaling and availability are generated, each answer computed again by an independent evaluator.

**Marx's Capital** — multiple-choice tests at four levels on the three volumes, with a twelve-part course to read in the app: the commodity, money, surplus value, the working day, machinery, wages, accumulation, primitive accumulation, the circuits and turnover of capital, the reproduction schemes, profit and prices of production, interest, credit and rent. Values, rates of surplus value and profit, reproduction schemes, prices of production and rents are generated, each answer computed again by an independent evaluator.

**Cloudflare** — multiple-choice tests at four levels, with a written course to go with them: DNS and the proxy, SSL/TLS, the cache, the WAF, the rules language, rate limiting and bots, Workers and their storage (KV, R2, D1, Durable Objects, Queues, Workflows), Zero Trust (Access, Tunnel, Gateway) and AI (Workers AI, AI Gateway, Vectorize, AI Search, agents). Questions on rules-language expressions, the order of the request phases, SSL/TLS modes, cache lifetimes, tunnel ingress, Access policies and the Workers and Workers AI bills are generated, each answer computed again by an independent evaluator.

**GitHub** — multiple-choice tests at four levels, with a ten-part course: repositories and forks, issues and Projects, pull requests and review, organisations and process, branch protection and rulesets, Actions, secrets and OIDC, Dependabot, CodeQL and secret scanning, the apps you can install (Desktop, the CLI, GitHub Apps), and Pages, Packages, Codespaces and Copilot.

**Deployment systems** — multiple-choice tests at four levels, with an eight-part course: pipelines and artifacts, containers, release strategies, infrastructure as code, Terraform and OpenTofu, Kubernetes, GitOps and managed platforms (Cloud Run), and operations: SLOs, incidents, DORA.

**Node.js and npm** — multiple-choice tests at four levels, with an eight-part course: the runtime and its versions, ESM and CommonJS, the event loop and streams, the built-in APIs (tests, `fetch`, `.env`, TypeScript stripping), `package.json` and semver, installing and lockfiles (npm, pnpm, Yarn), publishing with trusted publishing and provenance, and the security of the supply chain after the 2025 npm worms.

**LinkML** — multiple-choice tests at four levels, with an eight-part course: the schema and its first commands, classes, slots and inheritance, types and enums, constraints and rules, data, inlining and validation, the generators, URIs, mappings and RDF, projects and tooling. 128 written questions.

- 254 questions written for the app, in French, Spanish and English, from `find` and `sed` to `systemctl`, `ssh`, `rsync` and `dig`, `git rebase` and vim's text objects.
- Tools missing from a default install (`ripgrep`, `fzf`, `jq`, `tmux`, `hyperfine`, `shellcheck`, `nmap`…) are marked with their package and the install command for Debian, Fedora and macOS.
- `chmod`, `umask` and crontab questions are generated, with the usual slips as wrong options; an octal mode can be typed.
- "What does this print?": `sed` substitutions, `awk` fields and bash's `${f%.*}` on generated input. The wrong outputs are real slips (the `g` flag, fields counted from 0, `#` for `%`), and the check runs every command with the real bash, sed and awk.

**Public economics** — multiple-choice tests at four levels on public and labour economics: welfare economics and social choice, externalities and public goods, public choice, tax incidence, optimal taxation, tax design, social insurance and pensions, inequality and benefits, the labour market. Concept questions are written from eight textbooks you own (kept out of the project, like the Atkins bank); thirteen kinds of question are generated on economic charts (incidence, lettered surplus areas, Pigou, Samuelson, Lorenz curves as answers, monopsony…), each answer computed again by an independent evaluator.

**Calculus** — multiple-choice tests at four levels following the chapters of Stewart's *Calculus*, from limits to vector calculus, with differential equations, series and stochastic calculus (Brownian motion, Itô). Concept questions are written from six books you own (kept out of the project); 28 kinds of question are generated on graphs (a limit at a jump, tangents, Riemann sums, slope fields and Euler, polar roses, Taylor polynomials as answers, level curves, Green's theorem, Brownian paths…), each answer computed again by an independent evaluator.

**Language courses** — complete courses written for the app, in French, Spanish and English. **Latin**: 31 lessons from the alphabet to Virgil's hexameter, every declension and conjugation, the subjunctive and its clauses, indirect speech, the calendar, readings from Caesar, Catullus and the *Aeneid*. Each lesson has its explanations and paradigm tables, examples, at least four exercises marked by the server (forms to type, choices, free translations the player can mark right), a summary, and its words in a shared vocabulary book for spaced repetition. Answers are kept. **Hieroglyphic Egyptian**: 21 lessons from the signs and their transliteration to Middle Egyptian grammar, the offering formula, the royal names, the symbols and gods, and the first lines of Sinuhe; hieroglyphs drawn in their font, special letters on buttons, answers accepted as they are read (*ankh* for *ꜥnḫ*). **Sumerian** (12 lessons) and **Akkadian** (14): cuneiform drawn in its font, the noun classes, cases and verbal chain of Sumerian; the Semitic verb of Akkadian with its stems, weak verbs and subordinate clauses; royal inscriptions, letters, the Laws of Hammurabi and the first line of Gilgamesh. **Ancient Greek** (24 lessons): Attic grammar from the alphabet and accents to the optative and the -μι verbs, then Homer, Plato and John; answers in Greek letters or in transliteration (*logos* for λόγος). **Persian** (18 lessons): the script, the grammar and the verb, spoken Tehran Persian, then Ferdowsi, Saadi, Rumi, Hafez and Khayyam; right-to-left text, answers in the script or in transliteration (*ketab* for کتاب). **Arabic** (22 lessons): Modern Standard Arabic with Quranic examples throughout, the script of the Quran, al-Fatiha and the short suras, and the dialects; Naskh type with full vowel marks, answers in the script or in transliteration (*kitab* for كتاب). **Hebrew** (19 lessons): Modern Hebrew from the alef-bet and niqqud to the binyanim, the tenses, smikhut and the calendar, the language spoken today, then Biblical Hebrew: the vav-consecutive, Genesis 1, the Shema and the Priestly Blessing, Psalm 23 and Ecclesiastes; answers in the script or in transliteration (*shalom* for שלום). **Malayalam** (19 lessons): the script and its conjuncts, the cases, tenses, participles and dative constructions, spoken Malayalam and the Kollam calendar, then proverbs, Ezhuthachan and Kumaran Asan, and a compendium of thirty-three proverbs; answers in the script, in ISO 15919 or in Manglish (*keralam*, *veedu*), and 96 letter cards with spaced repetition, as the kana. **Quechua** (16 lessons): Southern Quechua of Cusco in the official alphabet, its aspirated and ejective stops, the suffix chains of nouns and verbs, the cases, the evidentials *-mi*, *-si*, *-chá*, the two pasts, object and derivational suffixes, numbers and kinship by the speaker's sex, then a tale of the fox and the condor; answers typed with five vowels or Spanish spellings count (*qosqo*, *huasi*). **Inuktitut** (14 lessons): the language of Nunavut in syllabics and Roman spelling, with 81 syllabics cards; words built from a base, postbases and an ending, the dual, cases and their sound changes, time postbases, "a dog" and "the dog" (the ergative), then a short text and the inuksuk; answers in syllabics or Roman spelling count. **Tibetan** (14 lessons): the Tibetan of Lhasa in its script, with Wylie and a guide to pronunciation, and 62 letter cards; the thirty letters, vowel signs, stacks, from spelling to speech, the five forms of "to be" (*yin*, *red*, *yod*, *'dug*, *yod red*), particles, present, future, past and the ergative, respectful words, numbers and days, then a short text and *oṃ maṇi padme hūṃ*; answers in script or Wylie count. **Runes** (5 lessons): the three rune rows, with 69 rune cards; the Elder Futhark and its three *ættir*, the golden horn of Gallehus, the Younger Futhark of the Viking runestones, the Anglo-Saxon futhorc and its rune poem; answers in runes or in transliteration count (*þur* typed *thur* too). **Linear Elamite** (5 lessons): the script of Elam (southern Iran, about 2300–1880 BCE), deciphered in 2022, in Luma's own font of its 348 signs (`fonts/linear-elamite`, SIL OFL); the vowels, the syllabic series, the consonant signs, then names of kings and gods; 144 sign cards with their values and regions; answers by value, with the 2025 numbered readings also accepted. **Imperial Aramaic** (5 lessons): the written Aramaic of the Assyrian and Persian empires (about 600–330 BCE), right to left in Noto Sans Imperial Aramaic (SIL OFL); the 22 letters, the emphatic state, the Persian kings' names and the Elephantine papyri, the number signs and the dating of a contract; 28 letter and number cards; answers in letters or consonant transliteration (*mlkʾ*, *mlk'*). **Bulgarian** (5 lessons): the 30 Cyrillic letters, from the false friends to the Slavic letters, the article at the end of the word, "to be" and questions with ли, numbers; 30 letter cards; answers in Cyrillic or the official transliteration (*dobar den*, *dobăr den*). **Georgian** (5 lessons): the 33 letters of mkhedruli and its older scripts, aspirates and ejectives (*k* and *k'*), consonant clusters, greetings, counting by twenties; 33 letter cards; answers in Georgian or the national transliteration, the apostrophe of the ejectives counted. **Sounds:** Malayalam, Bulgarian, Georgian, Egyptian, Sumerian and Akkadian can be listened to, a ▶ after the words, letters and proverbs of the lessons and on the letter cards, in a synthetic voice made at build time (the Egyptological reading for Egyptian, the usual reconstructions for the cuneiform languages).

**Workbook exercises** — the exercises of the workbooks you own (*Grammar in Use*, *Vocabulary in Use*, *Academic Vocabulary in Use*, *Idioms in Use* from their PDFs; *Practice Makes Perfect: Complete Spanish Grammar* from its EPUB), filled in on the book's own pages: each dotted line is a field, the other items get one under the page. A unit is corrected at the end against the book's key, which is read the way the books print it (alternatives, optional words, several gaps, letters); the player can mark an answer the key did not foresee as right. The pages and keys are extracted from your PDFs and EPUBs by a script and never leave `data/`.

**Physical chemistry** — multiple-choice tests from *Atkins' Physical Chemistry* (12th edition), a book you own: Focuses 1 to 8, 11 to 13, 17 and 18, from gases and the laws of thermodynamics to quantum theory, atomic and molecular spectra, NMR and EPR, statistical thermodynamics, kinetics and reaction dynamics.

- Calculations are generated like the maths questions: 122 kinds, from the perfect gas law to the Nernst equation, hydrogenic spectra, rotational lines, Larmor frequencies, partition functions, half-lives, the Arrhenius and Eyring equations and Marcus theory, with data to three significant figures and units in the options. The wrong options are unit slips and real mistakes: °C for K, kJ mixed with J, C_p for C_V, a log₁₀ for a ln, the ions of a salt counted as one particle, electrode potentials weighted by electrons.
- Concept questions are written from the book, Topic by Topic, and imported from a file kept out of the project: 647 for Topics 1A–8C, 11A–13F and 17A–18E. Each shows its section of the book ("Atkins 2B.1") and explains the answer.
- An advanced level of 257 reasoning and derivation questions: free expansion of a van der Waals gas, the Gibbs paradox, entropy of water compressed below 4 °C, a concentration cell, the Harned cell.
- In French, Spanish and English: texts are stored per language, never in the code.
- Any question can be flagged from the corrections, with a note, for the author to check.

**Vocabulary** — from books you own, imported once: Spanish, German, Arabic and Japanese with translations, English with definitions; Portuguese, Swahili, Chinese, Sumerian cuneiform and Egyptian hieroglyphs from lists you write; picture dictionaries with their pictures. Plus kanji and kana in the Japanese school's order.

- Their chapters are the lessons and their sections the sections. *Spanish*, *German* and *Arabic 3000 words and phrases* and *Vocabulary 4000* are read automatically from their PDF, *Japanese vocabulary for English speakers* from its EPUB; any other list can be written as a simple JSON file.
- A translation is chosen or written; a definition is chosen and the word written.
- Spaced repetition with Leitner boxes: each word, in each direction, comes back after 10 minutes, then 1, 3, 7, 16 and 35 days, and starts again after a mistake.
- Learn a section or a chapter; review a section, a chapter or the whole vocabulary, weakest words first.
- Multiple choice while a word is new, written answers once it is known. Accents and one-letter slips are forgiven with the spelling shown; a wrong article is not. In German, *ss* for *ß* and *ae*, *oe*, *ue* for umlauts are right.
- The book's own notation is understood: `el amigo / la amiga`, `Buenas tardes / noches`, `embarcar(se)`.
- Japanese comes with its rōmaji, and is answered in kanji, kana or rōmaji: 学校, がっこう, *gakkō* and *gakko* are all right.
- A picture dictionary shows each word's picture, with its number on a labelled diagram; the picture alone can ask for the word.
- Arabic reads right to left with its transliteration, and is answered in Arabic script, vowel marks optional, or in transliteration: الأُسبوع, الأسبوع and *al usbou’* are all right.
- Statistics per book: progress by lesson, the last 30 days, the reviews coming, the hardest words.
- **Kanji and kana:** hiragana, katakana and the 2,136 jōyō kanji, grade by grade as in Japanese schools. A kanji is learnt three ways: its meaning (in French, Spanish or English), its readings (in kana or rōmaji) and the kanji from its meaning. Example words use only kanji already learnt. Characters met in your Japanese words come first, and each card shows the other side: a character's words, a word's kanji. Built from KANJIDIC2 and JMdict (EDRDG, CC BY-SA), downloaded by you.

**Discover** — experiments rather than exercises: predict, observe, explain.

- The probability lab: predict which sum of two dice comes up most often, roll 1 to 1,000 times, watch the counts and the share of 7s settle, then compare with the 36 ways the dice can land.
- Heads or tails: predict the longest streak in 100 flips, watch what follows a streak (one in two, still), and see why six heads in a row is exactly as likely as any mixed sequence of six.
- Logic grids, four levels from 4 × 4 to 6 × 6 with cages (+ − × ÷): every grid has one solution and can be solved without guessing, and the hints explain the next deduction instead of giving the number.
- Each experiment and each grid has a number: the same number replays the same rolls, flips or grid, to compare with someone.
- Checked, not assumed: millions of rolls and flips per seed against the theory by chi-square tests, the exact streak formulas against a brute-force count of every sequence, and 1,200 grids for one solution and a solution by reasoning.

**Physics** — the same pattern, with simulations: predict, try, compare with the theory.

- Throw a ball (the anchor): pick the angle that throws farthest, plant a flag where a throw at 30° will land, then throw at any angle, speed and height. The flight is integrated force by force and shown as it happens; the formula then gives the same distance, to the millimetre.
- The pendulum: does a heavier ball swing faster? Time 10 swings at any length, mass and angle; the motion is computed with the full sin θ, so large angles really do swing slower.
- Lenses: move the arrow and the screen until the image is sharp, then cover half the lens with a card. The rays are traced one by one; the thin lens equation and a three-ray diagram come after.
- Circuits: six circuits of identical bulbs, solved by Kirchhoff's laws; bulbs glow by their power, ammeters show that current is not used up, and any bulb can be unscrewed.
- Each simulation is checked against the exact solution: the flight against the parabola, the pendulum's period against the elliptic integral up to 170° with no energy drift over 100 swings, traced rays against the lens equation, circuits against the series and parallel formulas.

**Players and progress**

- Scores are kept per player in SQLite, or in PostgreSQL (Neon) with one setting.
- A parent's account chooses which activities each child sees, and can share a child with another account (the other parent, a teacher) with a single-use code.
- Every test answer is filed under its kind of question. A kind answered wrong comes back in later tests until it has been answered right twice in a row.
- Every wrong option stands for a typical mistake (137 types, such as *inner derivative forgotten*, *solution missed* or *°C used for K*). The mistake is shown in the corrections and counted per player.
- Each activity shows its own progress: status per kind of question and frequent mistakes for each test subject, results per operation for column arithmetic, statistics for each vocabulary book and each test subject (tiles, the last 30 days, the last 20 scores, topics weakest first). An overview gathers them all, with today's work.
- A new player first sees a welcome page: a few areas to choose from, and the home page shows only those (the rest can be put back), or everything.
- In a written vocabulary card, the word's sound or its meaning in another language is a warning, not a mistake: the card stays open for the answer asked.
- Each vocabulary lesson lists its words; a word the child already knows can be skipped, and put back later.
- Each account has a type (family, friends, investors). The owner decides, in one grid, which areas, books, workbooks and written questions each type may open; content from a book the owner owns never opens to investors. Dashboard, accounts, access and exports have a page of their own, apart from the settings.
- The owner of the server has a dashboard, week by week: whether families come back in their 8th week, whether accuracy rises, words newly known, delayed recall, column arithmetic's carries and borrows left out, cohorts by week of arrival. Totals only; the week downloads as a Markdown report.

## Quick start

Requirements: Node.js 20.12 or later (developed on Node 22).

```sh
npm install
cp .env.example .env
npm run dev
```

Open <http://localhost:5173> and create your account. The API runs on port
8787. The SQLite database is created in `./data/` on first start. To try a
sign-in provider in development, set `PUBLIC_URL=http://localhost:5173` so the
provider returns through Vite.

For production, one process serves both the built app and the API:

```sh
npm run build
npm start          # http://localhost:8787
```

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | API (with reload) and Vite dev server together |
| `npm run build` | Type-checks the browser and server code, then builds the app into `dist/` |
| `npm start` | Runs the server: API, plus the built app if `dist/` exists |
| `npm run check:quiz` | Generates thousands of tests and verifies every question (see [question generators](docs/question-generators.md#verification)) |
| `npm run test:e2e` | Browser tests of the whole app, on a separate server and database (see [Development › Tests](docs/development.md#tests)) |
| `npm run vocab:import -- data/vocab-english.json` | Imports a vocabulary book, keeping progress on unchanged entries (see [Vocabulary](docs/vocabulary.md)) |
| `npm run vocab:export -- --list` / `--all` / `<book id>…` | Lists the vocabulary books, or writes them to `data/export/` as format-3 files that `vocab:import` reads back (`--images` for the pictures) |
| `npm run metrics:report -- [--week YYYY-MM-DD] [--tz 60] [--lang en]` | The owner's dashboard for a week, as Markdown on the terminal (see [The owner's dashboard](docs/metrics.md#the-weekly-report)) |
| `npm run quiz:import -- data/atkins-12-concepts.json` | Imports the question bank written from a textbook, keeping old tests exact (see [Question bank](docs/question-bank.md)) |
| `npm run quiz:flags` | Lists the questions players flagged; `-- --resolve N` closes one |
| `npm run check:vocab` | Checks the vocabulary grading, scheduling and statistics; with a file, every entry |
| `npm run check:family` | Checks sign-up by invitation, the owner's page, account types and the access grid, export and account deletion (see [Account types and access](docs/access.md)) |
| `npm run check:security` | Checks the security headers, the body limit, the client address behind a proxy and the cap on password hashes (see [Security](docs/security.md)) |
| `npm run check:metrics` | Checks the owner's dashboard: mistakes recognised, a week of invented families, the report, events and snapshots through the routes |
| `npm run characters:build` | Builds the kanji and kana book from the EDRDG dictionaries in `data/` (see [Kanji and kana](docs/characters.md)) |
| `npm run check:discover` | Checks the Discover engines: exact probabilities and streak formulas, the generator on millions of trials, 1,200 logic grids (see [Discover](docs/discover.md#checks-and-tests)) |
| `npm run check:physics` | Checks the physics playground: every simulation against its exact solution, energy that does not drift, Kirchhoff's laws (see [Discover](docs/discover.md#physics-checks)) |
| `npm run check:astronomy` | Checks the astronomy models: the Moon's lit fraction and shadow, the seasons' sunlight, centuries of eclipses, Kepler against Newton (see [Discover](docs/discover.md#astronomy-checks)) |
| `npm run check:biology` | Checks the chemistry and biology labs: unique bonds, Punnett squares and chi-square, diffusion, Lotka–Volterra (see [Discover](docs/discover.md#biology-checks)) |
| `npm run check:math` | Checks the mathematical curiosities: the snowflake's polygon, the Mandelbrot points and area, the chaos game's hole, Lorenz's Lyapunov exponent, the logistic map's doublings (see [Discover](docs/discover.md#math-checks)) |
| `npm run check:courses` | Checks that the in-app courses say the same in French, Spanish and English: headings, tables, code, links and formulas, and that every topic points to a part |
| `npm run check:lessons` | Checks the language courses: the same exercises and answers in the three languages, the lesson template, every answer marked right when typed back (see [Language courses › Checks](docs/language-courses.md#checks)) |
| `npm run birds:fetch -- all` | Fetches the bird books' recordings from xeno-canto (API key typed in), trims them and writes the sound books to import (see [Birds](docs/birds.md)) |
| `npm run notes:build` | Synthesizes the note sounds and draws the staves of the two note books in `content/notes` (see [Notes](docs/notes.md)) |
| `npm run formulas:build` | Writes the physics book of constants and equations, `content/formulas/physics.json` (see [Formulas](docs/formulas.md)) |
| `npm run check:formulas` | Checks the formula grading against every constant and equation of the book, and 31 typed spellings |
| `npm run sounds:build` | Makes the sounds of the Malayalam, Egyptian, Sumerian and Akkadian courses with eSpeak NG and ffmpeg (see [Sounds](docs/sounds.md)) |
| `npm run check:sounds` | Checks that every word that can be listened to has its sound and that `sounds.json` is up to date |
| `npm run check:birds` | Checks the bird books: species lists, the choice of recordings, the fetch against a fake xeno-canto |
| `npm run check:notes` | Checks the note books: imported as committed, names, pitches, staves, sharps and flats |
| `npm run check:tour` | Checks the guided tour: the session flag, migration 023, the pages in every language, the chips against the app's labels (see [User guide › Guided tour](docs/user-guide.md#guided-tour)) |
| `npm run test:e2e:postgres` | The same browser tests on PostgreSQL, with `E2E_DATABASE_URL` naming a database that may be emptied |
| `npm run maintenance` | Migrations, backfills, new vocabulary books and session purge, then exit: what a Cloud Run release runs as a job |
| `npm run build:server` | Bundles the server into `dist-server/` for the container image |
| `npm run db:copy-to-postgres` | One-off copy of the SQLite data into the PostgreSQL database named by `DATABASE_URL` |
| `npm run exercises:import -- data/exercises/<book>` | Imports a workbook's exercises, keeping the players' answers (see [Workbook exercises](docs/exercises.md)) |
| `npm run exercises:epub -- book.epub` | Turns an EPUB workbook into an exercise book, drawn in Chromium (see [Workbook exercises › EPUB workbooks](docs/exercises.md#epub-workbooks)) |
| `npm run check:exercises` | Checks the marking of workbook answers and the EPUB reader; with a book's folder, every item's key typed back |

## Configuration

Settings are read from `.env` (see `.env.example`):

| Variable | Default | Meaning |
|---|---|---|
| `DATABASE_URL` | *(empty)* | PostgreSQL connection string. When set, the server uses PostgreSQL instead of SQLite. |
| `SQLITE_PATH` | `./data/calcul-colonnes.sqlite` | SQLite file, used when `DATABASE_URL` is empty |
| `PORT` | `8787` | Port of the server |
| `PUBLIC_URL` | `http://localhost:$PORT` | Address of the app as typed in the browser; `https://` makes cookies `Secure` |
| `REGISTRATION` | `open` | `closed` allows only the first account |
| `SESSION_DAYS`, `COOKIE_SECURE`, `TRUST_PROXY` | | See [Deployment › HTTPS and sign-in](docs/deployment.md#https-and-sign-in) |
| `STARTUP_MAINTENANCE`, `LOG_FORMAT` | from the platform | Maintenance at startup and JSON logs: on locally, off and JSON on Cloud Run. See [Deployment › Cloud Run](docs/deployment.md#cloud-run) |
| `VOCAB_FILE` | *(empty)* | Vocabulary files, comma-separated: each book not yet on the server is imported at startup (see [Vocabulary](docs/vocabulary.md#importing-a-book)) |
| `QUIZ_BANK_FILE` | *(empty)* | A question bank file imported by the maintenance when the database has none |
| `EXERCISE_BOOKS` | *(empty)* | Workbook folders, comma-separated: each book not yet on the server is imported at startup (see [Workbook exercises](docs/exercises.md)) |
| `GOOGLE_*`, `MICROSOFT_*`, `GITHUB_*`, `OIDC_*` | *(empty)* | Sign-in providers, see [Authentication](docs/authentication.md#providers-1) |

## Documentation

| Document | For |
|---|---|
| [User guide](docs/user-guide.md) | Parents and teachers: every screen, setting and keyboard shortcut |
| [Home page](docs/home.md) | Groups on one line, what waits first, arranging, moving, removing and adding cards; what is stored |
| [Architecture](docs/architecture.md) | How the browser, server and shared code fit together; design decisions |
| [Question generators](docs/question-generators.md) | The 110 maths, 122 chemistry, 53 Linux, 33 SQL, 40 Rust, 36 TypeScript, 44 React, 40 Google Cloud, 13 economics, 28 calculus and 6 balancing kinds of question, the written Capital, Cloudflare, GitHub, deployment, Node.js and LinkML tests, how a generator works, adding one, verification, versioning |
| [Question bank](docs/question-bank.md) | The physical chemistry concept questions: file format, import, revisions, flags, writing questions |
| [Vocabulary](docs/vocabulary.md) | Importing a book, the file format, the learning method, how answers are graded |
| [Language courses](docs/language-courses.md) | The Latin, Egyptian, Sumerian, Akkadian, Greek, Persian, Arabic, Hebrew, Malayalam, Quechua, Inuktitut, Tibetan, Bulgarian, Georgian, Runes, Linear Elamite and Imperial Aramaic courses: lesson format, blanks and marking, checks, adding a lesson or a course |
| [Birds](docs/birds.md) | Recognising birds by ear: the three books, a card, fetching the recordings, licences, the sound book format |
| [Notes](docs/notes.md) | Naming notes heard and read in three languages: the two books, the synthesized sounds, the staves |
| [Formulas](docs/formulas.md) | Physical constants to three digits and equations in LaTeX or plain text: the book, what is understood, how an equation is graded |
| [Sounds](docs/sounds.md) | Listening to the courses: what is said and how, which words, making the sounds, licences |
| [Workbook exercises](docs/exercises.md) | Extracting a workbook's exercises from its PDF or EPUB, importing it, how answers are marked against the key |
| [Kanji and kana](docs/characters.md) | The Characters book: school order, readings, how it works with the word books, building it |
| [Authentication](docs/authentication.md) | Accounts and players, cookies, providers setup, passkeys and email links to come |
| [Account types and access](docs/access.md) | Family, friends and investors; the owner's management page and its access grid; protected content |
| [The owner's dashboard](docs/metrics.md) | Every figure of the dashboard and how it is counted, the events and snapshots, the weekly report |
| [Database](docs/database.md) | Schema, migrations, SQLite and PostgreSQL |
| [API](docs/api.md) | Every endpoint with request and response examples |
| [Deployment](docs/deployment.md) | Home server or Cloud Run, releases from GitHub Actions, Neon, security |
| [Privacy and GDPR](docs/privacy.md) | The privacy page, legal bases, retention periods and where the code enforces them, children, users' rights |
| [Security](docs/security.md) | The server's and the browser's defences, the client address behind a proxy, dependencies and CI, the routine for each week, release and month |
| [Development](docs/development.md) | Code layout, conventions, adding a language, checks before a release |
| [Changelog](CHANGELOG.md) | What changed, version by version |

## Project layout

```
src/            browser app (TypeScript, no framework)
shared/         code used by both browser and server
  quiz/         question generators, test assembly, progress rules
server/         API (Hono), database access, migrations, scripts
tests/e2e/      browser tests (Playwright)
tools/          book extractors (Python; tools/requirements.txt, in .venv)
docs/           documentation
deploy/         Cloud Run setup
data/           your database and your books' extractions: never committed
```

A file-by-file description is in [Development](docs/development.md#code-layout).

## Sign-in

Accounts belong to adults and own the players; a child can also get a sign-in
of their own and then sees only their own work. Sign-in by email and
password, and by Google, Microsoft, GitHub or any OpenID Connect provider once
configured. Sessions are server-side, in an `HttpOnly` cookie. Serve it over
HTTPS when it leaves `localhost`. See [Authentication](docs/authentication.md).
