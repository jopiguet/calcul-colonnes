# Account types and access

Every account has a **type**: *Famille* (`family`), *Amis* (`friends`) or *Investisseurs*
(`investors`). The owner of the server (the first account) decides, in one grid, what each
type may open. The owner's own account sees everything, whatever its type.

The rules are in `shared/access.ts` (the same code on the server and in the browser); the
grid is stored in `content_access` (migration 044) and read by `server/access.ts`.

## The management page

The owner's work has a page of its own, apart from the settings: **🛠 Gestion**, opened
from the 🛠 button of the top bar (`#manage/<section>`). The settings page
(`#settings/<section>`) keeps what every account has: *👤 Joueurs*, *🔑 Compte*,
*📦 Données*.

| Section | What it holds |
|---|---|
| *📊 Tableau de bord* (`#manage/dashboard`) | [The owner's dashboard](metrics.md) |
| *👪 Comptes* (`#manage/accounts`) | The registration mode; every other account with its type, to change; invitations, each for a type; the feedback received |
| *🔐 Accès* (`#manage/access`) | The grid |
| *📤 Exports* (`#manage/exports`) | Each vocabulary book as a format-3 file, and all of them in one ([Vocabulary](vocabulary.md#listing-and-exporting)) |

Any other account has no 🛠 button, and every `/api/admin` route answers `403 owner_only`.

## The grid

A line per item, a column per type. A ticked cell opens the item to that type.

| Line | Key | What it opens |
|---|---|---|
| An area | `area:maths`, `area:sciences`, `area:languages`, `area:computing`, `area:economics`, `area:discover`, `area:sounds` | Its groups on the home page, and the server's routes for it (below) |
| A vocabulary book you imported | `book:<slug>` | The book, within its area (`formulas` → sciences, `sounds` → sounds, any other → languages) |
| A workbook | `workbook:<id>` | Its units, images and corrections (languages) |
| The written questions | `bank` | The question bank's questions in the tests |

An item needs both its area and its own line. Books that come with Luma (`course-*`,
`notes-*`, `physics-formulas`) and the characters (JMdict and KANJIDIC, open licences)
have no line: they follow their area.

### Protected content

Content taken from a book you own, or under a licence that forbids commercial use, is
**protected**: it can never be opened to investors. Its cell is greyed out, and the server
refuses it (`409 protected_content`) whatever the request says.

- A vocabulary book is protected when imported (`vocab_books.from_book = 1`). The 🔒
  column says so; untick it for a book you wrote or one under an open licence. Ticking it
  again takes the book away from investors at once.
- A workbook and the written questions are always protected (their pages and questions
  come from textbooks).

A future paying type (10.2) will be locked the same way (`LOCKED_TYPES`).

### The areas

| Area | Home groups | Server routes |
|---|---|---|
| maths | maths, curiosities | `POST /api/attempts`; `POST /api/quizzes` of a maths or calculus level |
| sciences | sciences, physics, astronomy, chembio | tests of chemistry and chemistry-and-biology; the formula book |
| languages | languages, characters, courses, workbooks | `/api/courses/*`, `/api/exercises/*`; the language books |
| computing | computing | tests of Linux, SQL, Rust, TypeScript, React, GCP, Cloudflare, GitHub, deployment, Node.js, LinkML |
| economics | economics | tests of economics and Marx |
| discover | discover | none (the labs run in the browser) |
| sounds | sounds | the sound books and their recordings |

A closed area's groups leave the home page and the welcome page (the session's
`account.areas`); its routes answer `403 not_allowed`, and its books are not listed (their
sessions, words, pictures and recordings answer `404`). The labs of *discover* and of the
sciences run in the browser, so closing their area hides them without a server check.

## Types and accounts

- **A new account** takes the type of the invitation it used; without one (open
  registration), it is a friend. The owner's account is `family`.
- **An invitation** names its type (`POST /api/admin/invites` `{ note, type }`); the
  list shows it.
- **Changing a type** (`PUT /api/admin/accounts/:id/type`) applies at the next request: a
  type's line of the grid is read again after ten seconds at most, at once after the owner
  changes the grid.
- **A player's own login** counts as its account; a shared player is seen with the rules of
  the account looking at it.

## From 10.0

Migration 044 keeps what each account saw: every area open to every type; each book,
workbook and the written questions that were *Tous les comptes* opened to family and
friends (and a book marked not protected to investors too; at migration time, only
Luma's own books and the characters are, and they follow their area). Every
existing account but the owner's becomes a friend. The old `visibility` columns and the
`bank_visibility` setting stay in the database, unused.

## Code

| File | Role |
|---|---|
| `shared/access.ts` | Types, areas, keys of the grid, `canArea`, `canBook`, `canWorkbook`, `canBank` |
| `server/access.ts` | `AccessStore` (the grid, its cache, changes) and `rulesOf(c)`, the rules of a request |
| `server/admin.ts` | `GET /api/admin` (accounts, invitations, grid), `PUT /api/admin/access`, `PUT /api/admin/books/:id/protected`, `PUT /api/admin/accounts/:id/type` |
| `src/family.ts` | The management page's sections besides the dashboard |
| `src/auth.ts` | The two pages' sections (`SETTINGS_SECTIONS`, `pageOf`) |
| `server/check-family.ts` | `npm run check:family`: the rules, the grid and the types through the real routes |
