# User guide

This guide is for the adults setting the app up for children or students. It
describes every screen, every setting and the keyboard shortcuts.

- [Signing in](#signing-in)
- [Settings](#settings)
- [Players](#players)
- [Home page](#home-page)
- [Column arithmetic](#column-arithmetic)
- [Printable worksheet](#printable-worksheet)
- [Multiple-choice tests](#multiple-choice-tests)
- [Physical chemistry](#physical-chemistry)
- [Linux](#linux)
- [Chemical equations](#chemical-equations)
- [Progress and review of mistakes](#progress-and-review-of-mistakes)
- [Vocabulary](#vocabulary)
- [Sounds: birds](#sounds-birds)
- [Discover](#discover)
- [Physics](#physics)
- [Astronomy](#astronomy)
- [Mathematical curiosities](#mathematical-curiosities)
- [Chemistry and biology labs](#chemistry-and-biology-labs)
- [Scores](#scores)
- [Language](#language)
- [On a phone or tablet](#on-a-phone-or-tablet)
- [What is stored where](#what-is-stored-where)

## Signing in

A first visit opens on a short presentation of the app, with *Créer un compte*
and *J'ai déjà un compte*. A browser that has been signed in before opens
directly on **Connexion / Iniciar sesión / Sign in**. Both forms have their own
address, to bookmark or send: `/#sign-in` and `/#sign-up`; the presentation
is at `/#about`.

- **Create an account:** *Pas encore de compte ? Créer un compte*. Name, email and a password of at least 10 characters. A short sentence is easier to remember than a complicated word.
- **Sign in:** with the account's email, or with a player's username, and the password.
- **With a provider:** *Continuer avec Google* (or Microsoft, GitHub…) when the server offers it. The first time, it creates an account.
- **Stay signed in:** a browser stays signed in for 30 days after its last use.

**An account and its players.** The account belongs to an adult. It holds the
players: the account sees all of them and their results, and manages them.
A child can also get a sign-in of their own (see below): they then see only
their own exercises and results, and cannot switch to another player.

If the app was used before sign-in existed, the **first account created**
receives all existing players and their results.

**An email already used.** Signing in with a provider whose email already has
an account here is refused. Sign in to that account first, then link the
provider from the settings page. This prevents someone from entering an account
just by using the same email elsewhere.

## Settings

The ⚙️ button at the top opens *⚙️ Paramètres* (not shown in a player's own
session). The page has an address of its own, `#settings/<section>`: the
browser's Back button leaves it for the screen it was opened from, as does
*Retour* at the bottom; a reload stays on the same section. Its sections are
tabs on a wide screen, a drop-down list on a phone: *Joueurs*, *Compte*,
*Données*. The owner's account also has a 🛠 button, for its
[management page](#management-page).

**👤 Joueurs.** One player at a time, chosen in the *Joueur* list (the player
in play first). Each part opens and closes from its title:

- **👁️ Affichage:** the reading in Latin letters (rōmaji, transliteration), one line per course with a list: *Avec la question*, *Après la réponse* or *Jamais*. A language course's words and letters share one line; any other book with readings (Japanese, kanji and kana) has its own. Each player has their own choices, kept on the server: they follow them on every device. The book's page changes the same choice ([Vocabulary › The reading in Latin letters](vocabulary.md#the-reading-in-latin-letters)).
- **🧩 Activités affichées:** one group per subject, closed until opened, with how many of its activities show (*3 sur 3*). Untick what the player should not see on their home page, or use *Tout* / *Rien* for the whole group. It is saved at once, for every device. New books show until unticked.
- **🤝 Partage:** *Créer un code de partage* gives a code such as `K7QF2-9XMRA`, valid a week and once, for another account (the other parent, a teacher). The accounts that see the player are listed, each with *Retirer*.
- **🔑 Connexion propre:**
  - **Username and password:** the child signs in with the username, for example `lea.m`. Saving again replaces them and signs the child out.
  - **Link a provider:** for an older child with their own Google or Microsoft account.
  - **Remove:** their sign-in stops working at once.
- A player another account shares with this one shows only *Partagé par …* and **Ne plus voir …**: its activities, sharing and sign-in are its owner's.
- **➕ Ajouter un joueur partagé**, under the player: type the code received from the player's account.

**🔑 Compte.**

- **Ways to sign in:** the password and linked providers, with the date of last use.
  - **Link Google / GitHub…** adds a provider: then either the password or the provider signs in.
  - **Remove** takes one away. The last one cannot be removed.
- **Change password** (or **Add a password** for an account created through a provider). Changing it signs out every other device.
- **Devices:**
  - **Sign out other devices:** for a lost phone or a shared computer.
  - **Sign out:** this device only.

**📦 Données:**

- **Télécharger mes données:** everything stored about the account and its players, as a JSON file, with the sign-ins and progress pages opened that the owner's dashboard counts.
- **Supprimer mon compte:** after typing the account's name, deletes the account, its players with all their results, its sign-ins and shares, at once and for good.
- **🔒 Confidentialité:** what is stored, who sees it, for how long.

In a player's own session, the 🚪 button at the top signs out.

**At the bottom of the home page:** *💬 Envoyer un avis* (a few lines to the
owner of the server), the version with *Nouveautés* (what each release brought,
in a few lines), *🔒 Confidentialité*, and *🧭 Visite guidée* (the
[guided tour](#guided-tour)). After an update, the home page shows
once what is new.

## Management page

The 🛠 button at the top (the owner's account only, the first one on the
server) opens *🛠 Gestion*, apart from the settings: `#manage/<section>`,
with the same Back, *Retour* and reload behaviour. See
[Account types and access](access.md).

**📊 Tableau de bord:** how Luma is used and whether people learn with it,
one week at a time, in totals only. See [The owner's dashboard](metrics.md).

- **Semaine:** the weeks since the first answer, the present one first; *⬇ Rapport de la semaine* downloads the week as a Markdown file.
- **Porte 1 · ils reviennent:** the families active in their 8th week (the bar marks 60%), and the learners whose first-try answers are rising.
- **The four tiles:** active learners (10 answers or more in the week), active days per learner, week-8 retention, progress pages opened by a parent.
- **Ce qui est appris:** accuracy gain, delayed recall of the vocabulary, words newly known, levels passed. **Utilisation:** active families, first session, flags and feedback, invitations. Then the families by week of arrival, and column arithmetic with the carries and borrows left out. On a phone the tables keep their figures and leave the definitions out.

**👪 Comptes:**

- **Comptes et types:** every other account, with its email, when it was created and its players, and its type: *Famille*, *Amis* or *Investisseurs*. Changing the type applies at once.
- **Invitations:** *Créer une invitation*, with a note saying for whom and the type of the account it creates, gives a link valid once for two weeks; send it, and it opens the sign-up form. The list says each one's type, which were used, and by whom.
- **Avis reçus:** what the others sent with *💬 Envoyer un avis*.

**🔐 Accès:** the grid, a line per area of the app (maths, sciences,
languages, computing, economics, discover, sounds), then per vocabulary book
you imported, per workbook, and the written questions; a column per type. A
ticked cell opens the line to that type. A closed area leaves the home page of
that type's accounts. 🔒 marks what comes from a book you own: its
*Investisseurs* cell is greyed out and never opens. Untick a book's 🔒 if you
wrote it or it is under an open licence. The language courses' books, the note
books, the formulas and the kanji follow their area. *Chercher un livre*
narrows a long list.

**📤 Exports:** each vocabulary book (the language courses' included) as a
JSON file, *⬇️ JSON* on its line, or every book in one file. The files are in
the format the import reads back, without pictures or progress.

## Guided tour

The first time an account signs in, the app opens the **guided tour**
(`#tour`) before anything else: a few pages on how Luma is laid out, each with
the labels of the buttons it talks about.

| Page | What it shows |
|---|---|
| 👋 Bienvenue | What Luma trains; the tour can be found again |
| 👥 Un compte, plusieurs joueurs | *Qui joue ?*, the 👤 chip, *Scores*, a player's own login and sharing in ⚙️ |
| 🏠 La page d'accueil | The groups of activities, the badges of what is due |
| 📝 Les tests | Level, topics, number of questions, *4 choix* or *Au clavier*, keys 1 to 4 and ← →, the corrections |
| 📈 Révisions et progrès | Missed kinds come back; *📈 Mes progrès*, *🗂️ Mes tests*, *Refaire ce test* |
| 🗣️ Les langues | *Apprendre* and *Réviser*, spaced review, the scripts |
| 🔭 Découvrir | The interactive labs |
| ⚙️ Le compte et les données | *Activités affichées*, export and deletion, *🔒 Confidentialité*, *💬 Envoyer un avis*, the language |
| 🚀 C'est parti | Where to start |

- **Moving:** *Suivant →* and *← Précédent*, or the ← → keys; the dots show where you are. *Commencer* on the last page closes it.
- **Skipping:** *Passer la visite*, a button of the top bar, or the browser's back button. The tour counts as seen and does not open by itself again, on any device.
- **Again, later:** *🧭 Visite guidée* at the bottom of the home page opens it on its first page, at any time.
- **A player's own login:** the player gets the tour once on their own, without the pages on players and the account, and with a page on their own login and 🚪.
- **Accounts from before 6.23:** not shown the tour; the link is there for them too.

The tour follows the language chosen at the top right, and stays on its page
when the language changes.

## Players

After signing in, the app shows **Qui joue ? / ¿Quién juega? / Who's playing?**.

- **Choose a player:** click their name.
- **Add a player:** type a first name (20 characters at most) and press *Ajouter*. Names must be unique within the account, ignoring case.
- **Remembered:** the browser remembers the last player, so the app reopens on their work.
- **Switch player:** click the 👤 name chip at the top left.

A player can be deleted from the [Scores](#scores) screen, which also deletes
all their results. A shared player, marked *partagé*, is only removed from
this account's list: the player and their results stay with their own
account.

## Home page

After choosing a player, and at each visit, the app opens on the player's
home page: **Que fait-on, Léa ?**

**A new player first sees *Bienvenue !*:** seven areas to tick (Mathématiques,
Sciences, Langues, Informatique, Économie, Découvrir, Sons). *Commencer* hides
the activities of the areas not ticked and puts the chosen ones first; *Tout
montrer* keeps everything. The page comes once, and only to a player with no
work and no arrangement yet; anything hidden comes back from *⋯* on a card.
See [Home page › Welcome](home.md#welcome).

| Group | Activities | Shows |
|---|---|---|
| Mathématiques | 🧮 Calcul en colonnes, 📐 QCM, ∫ Analyse | For the QCM and calculus, how many kinds of question are to review |
| Langues | 💬 one per vocabulary book: *Vocabulaire espagnol*, *Vocabulaire anglais*…; 📚 one per language with several books (*Vocabulaire allemand*: Collins, Lernwortschatz, Nietzsche) | Words due today, *À jour*, or the book's number of words if not started |
| Caractères | ✍️ one per book of characters: *Kanji et kana*, and each script course's letters or signs (Grec, Runes, Élamite linéaire…) | Cards due today, *À jour*, or the book's number of characters if not started |
| Exercices des livres | ✏️ one per workbook (*Grammar in Use*, *Vocabulary Advanced*…) | Exercises corrected and score, or the book's number of exercises |
| Sciences | ⚗️ Chimie physique, 📐 Physique : constantes et équations | Kinds of question to review, counted apart from the QCM; for the formulas, cards due or *199 formules à découvrir* |
| Informatique | 🐧 Linux, 🗄️ SQL, 🦀 Rust, 🔷 TypeScript, ⚛️ React, ☁️ Google Cloud, 🔶 Cloudflare, 🐙 GitHub, 🚀 Déploiement, 📦 Node.js et npm, 🔗 LinkML | Kinds of question to review, for each |
| Économie | 🏛️ Économie publique, ⚒️ Le Capital | Kinds of question to review, for each |
| Découvrir | 🎲 Le labo des probabilités, 🪙 Pile ou face, 🧩 Grilles logiques | |
| Physique | 🏀 Lancer une balle, ⏱️ Le pendule, 🔍 Les lentilles, 💡 Les circuits | |
| Astronomie | 🌓 Les phases de la Lune, 🌍 Les saisons, 🌑 Les éclipses, 🪐 Les orbites des planètes | |
| Curiosités mathématiques | ❄️ Le flocon de Koch, 🌀 L'ensemble de Mandelbrot, 🎲 Le jeu du chaos, 🦋 L'attracteur de Lorenz, 🐇 De l'ordre au chaos | |
| Chimie et biologie | ⚗️ Équations chimiques, 🧬 Construire des molécules, 🫛 Les pois de Mendel, 🦠 Pourquoi les cellules sont petites, 🐇 Lièvres et lynx | For the test, kinds of question to review |

Click an activity to open it. Every activity has *← Accueil* at the top to
come back.

**One line per group.** Each group shows its cards on one line, with the
number of cards beside its title; swipe (or scroll sideways) to see the
others. Click the title (▸) to show the whole group, and again to put it back
on one line. Each player's choice is kept, on every device.

**What waits comes first.** A card with something to do (words to review,
notions to revise) moves to the front of its group, the largest number first,
and its group to the top of the page, with *N en attente* beside its title.
Once it is done, it goes back to its place.

**Arranging the page.** Each card has a **⋯** in its corner:

- **✥ Réorganiser l'accueil:** the cards tremble, as on a phone, and the page
  is in arranging mode: **◀ ▶** move a card within its group (or drag it with
  the mouse), **▲ ▼** move a group, **−** removes a card, **＋ Ajouter** beside
  a group lists its removed activities to put back. *✓ Terminé* ends it.
  Arranging shows the set order, without what waits first.
- **＋ Ajouter une activité:** the same mode, with the group's list open.
- **✕ Retirer de l'accueil:** the card goes at once. Removing a shelf
  (*📚 Vocabulaire allemand*) removes its books.

Removing and adding are the account's choices, the same as *Activités
affichées* on the settings page: a player signed in on their own, or a player
shared by another account, can arrange the order but not remove or add.

**📈 Mes progrès**, next to the greeting, opens the overview of the player's
progress (see [Progress](#progress-and-review-of-mistakes)).

## Column arithmetic

Tab **🧮 Calcul en colonnes**.

### Settings

| Setting | Values | Effect |
|---|---|---|
| Operations `+ − × ÷` | at least one ticked | Each exercise is drawn among the ticked operations. |
| *Jusqu'à* (up to) | 20 to 100 by 10, then 200 to 1000 by 100 | Largest value of the top number, or of the dividend. |
| *× ÷ par un nombre jusqu'à* | 2 to 12 | Largest multiplier and divisor. Shown when `×` or `÷` is ticked. |

Settings are remembered by the browser. The score shown at the top right
counts the current sitting; the saved totals are on the [Scores](#scores)
screen.

### How exercises are built

- **Addition and subtraction:** the top number is between 10 and the maximum, the bottom number between 1 and the top number. Subtractions never go negative.
- **Multiplication:** the multiplier is drawn first, between 2 and its limit, then the top number between 10 and the maximum.
- **Division:** built from its solution. A divisor between 2 and its limit, a whole quotient and a remainder smaller than the divisor are drawn first; the dividend is then divisor × quotient + remainder, never above the maximum.

### Writing the answer

<img src="images/columns-addition.png" width="260" alt="Addition with a carry written above the tens">

The cursor starts on the **units**. Each digit typed moves the cursor one
column left, to the tens, then the hundreds, as on paper.

| Key | Effect |
|---|---|
| digit | Writes the digit and moves to the next column |
| `Backspace` | On an empty box, goes back one column and erases it |
| `←` `→` | Moves between columns |
| `↑` | Opens the **carry** box above the current column; writing the carry returns the cursor to the answer |
| `↓` | From a carry box, back to the answer |
| `Enter` | Checks the answer; pressed again, goes to the next exercise |

Anything other than a digit is ignored. **Carries are scratch work and are
never marked.** An empty answer, or a gap between two digits, gets a message
and does not count as an attempt.

### Multiplication by a two-digit number

<img src="images/columns-multiplication.png" width="260" alt="Multiplication by 12 with two partial-product lines">

With a multiplier of 10 or more, three result lines appear:

1. The first partial product (top number × units digit).
2. The second partial product (top number × tens digit), shifted one column left.
3. The total, under a thin rule.

The cursor starts on the units of the first line. `Enter` on a partial line
moves to the next line, and from the second line to the total; `↑` and `↓`
move between lines in the same column. **Only the total is marked**: the
partial lines are the child's working.

### Euclidean division

<img src="images/columns-division.png" width="260" alt="Division of 66 by 4 with quotient 16 and remainder 2">

The layout is the French and Spanish one: the dividend on the left, the
divisor on the right above a horizontal line, and the quotient below that
line. A vertical bar separates the two sides.

- **Quotient:** written left to right. The cursor starts there.
- **Working lines:** dashed boxes under the dividend, one line per step of the division (one per digit of the quotient), for partial dividends and remainders. They are not marked.
- **Remainder:** on the last line, marked *Reste / Resto*. It must be written even when it is 0. `Enter` with the remainder still empty asks for it and moves the cursor there.

The answer is right only if both quotient and remainder are right.

## Printable worksheet

<img src="images/worksheet.png" width="300" alt="A4 worksheet of 20 operations">

**🖨️ Fiche PDF de 20 calculs** opens a one-page A4 PDF in a new tab:

- 20 new operations, drawn among the ticked operations within the current ranges.
- A first-name and date line at the top.
- Room above each operation for carries.

The sheet is in the chosen language. If the browser blocks the new tab, the
PDF downloads instead. Worksheets are not recorded and there is no answer key.

## Multiple-choice tests

Tab **📐 QCM** (**Test** in Spanish).

### Settings

<img src="images/quiz-setup.png" width="260" alt="Test settings">

| Setting | Values |
|---|---|
| Level | *Débutant*, *Intermédiaire*, *Avancé* or *Expert* (see [the four levels](#the-four-levels)) |
| Topics | By group. **Analyse:** reading graphs, function study, sequences, derivatives, integrals, limits, exponentials and logarithms, trigonometry, differential equations, and from *Avancé* series and functions of two variables. **Algèbre:** complex numbers, matrices and systems. **Géométrie:** vectors, planes and distances in space. **Probabilités:** the binomial law, trees and Bayes' formula, counting, expectation, and from *Avancé* the Poisson, exponential and normal laws. Only the topics of the chosen level are shown; at least one |
| Number of questions | 5, 10, 15 or 20 |
| Réponses | *4 choix*, or *Au clavier*: questions whose answer is a number are answered by typing it (see [typed answers](#typed-answers)) |
| 🔁 Revoir mes erreurs | On by default; see [review of mistakes](#progress-and-review-of-mistakes) |

The topics in a test are taken in turn, so a test covers all the chosen ones
evenly. **📖 Lire le cours** opens the test's [course](#courses).

### The four levels

Every test has the same four levels, with the same names and the same hint
under them:

| Level | Hint |
|---|---|
| *Débutant* (*Principiante*, *Beginner*) | The basics, one step at a time. |
| *Intermédiaire* (*Intermedio*, *Intermediate*) | The core of the subject, as taught. |
| *Avancé* (*Avanzado*, *Advanced*) | Less direct cases and longer reasoning. |
| *Expert* (*Experto*, *Expert*) | The fine points, the traps and the debates. |

The tests that had two levels kept them as *Intermédiaire* and *Avancé*
(the maths *Lycée* and *Université*, chemistry and economics *Fondamental* or
*Fondamentaux* and *Avancé*); Linux, SQL and chemical equations, which had
one, had it split in four by difficulty. Tests taken before 6.33.0 keep their
questions and their marks, under the level that took the old one's place. The [question generators](question-generators.md#the-110-kinds-of-question)
page lists what each topic and level contains.

### Taking a test

<img src="images/quiz-question.png" width="260" alt="A limit question with four options">

One question at a time with four options. A progress bar fills as questions
are answered.

| Key | Effect |
|---|---|
| `1`–`4` or `A`–`D` | Chooses an option |
| `→` / `←` | Next / previous question |
| `Enter` | Next question; on the last one, finishes the test |

Answers can be changed until the test is finished. Finishing with blank
answers asks for confirmation; a blank counts as wrong. *Abandonner* drops the
test without saving it. Changing the language during a test keeps the test.

**Graph questions** (*Lecture graphique*) show a curve and ask for another:
which curve is f′, which is g(x) = f(x − 2), which plane has this equation.
The four options are drawn two by two and named by their letter only; their
formulas appear in the corrections.

#### Typed answers

With *Réponses: Au clavier*, a question whose answer is a number shows a field
instead of four options; the others keep their options. Under the field, the
app shows what it reads (≈ 2,0944) as you type, and a row of keys adds the
symbols phones hide: π, √, /, ^, −, e and brackets. `Enter` goes on.

| Typed | Read as |
|---|---|
| `7/45`, `2π/3`, `2pi/3`, `√2`, `sqrt(2)/2`, `e^2 − 1`, `ln 3`, `3√2` | an exact value |
| `1,05` or `1.05` | a rounding, right to its last digit: π/3 = 1.0472 is accepted, `1` or `1,0` is not |

A rounding is never allowed more than 0.6 % of the answer. A value typed
that matches a wrong option counts as that option, and its mistake is named
in the corrections, as when it is picked. The server reads the text again
and decides.

### Results

The mark comes first, then each question with the answer chosen, the right
answer and a short explanation with its formula. For a wrong answer, the
**mistake** it stands for is named, for example *Dérivée de l'intérieur
oubliée* (inner derivative forgotten) or *Solution oubliée* (solution missed).
The buttons:

- **Nouveau test:** a new test with the same settings.
- **Refaire le même test:** exactly the same questions again.
- **Changer les réglages:** back to the settings.
- **📈 Mes progrès:** the [progress page](#progress-and-review-of-mistakes).

The result is saved by the server, which recomputes the mark itself. If the
server cannot be reached, the page says *Résultat non enregistré*.

## Physics formulas

Book **📐 Physique : constantes et équations** (*Física: constantes y ecuaciones*, *Physics: constants and
equations*), in the *Sciences* group, for every account: 50 physical constants (CODATA 2022) and 149 equations
of mechanics, heat and waves, electricity and magnetism, modern physics and geometry, named in your language.
It works as a vocabulary book (sessions, boxes, statistics, *Passer ce mot*):

- First the constant or the equation is shown; *Qu'est-ce que c'est ?*: its name.
- Then the name is shown. A constant: *Sa valeur, à trois chiffres significatifs*, with its symbol and unit;
  `6.67e-11`, `6,67·10⁻¹¹` and `6.67\times10^{-11}` are all right for *G*, `6.7e-11` is not. An equation:
  *Écris l'équation*, with its symbols; in LaTeX (`E_k = \frac{1}{2}mv^2`) or on a plain keyboard
  (`E_k = 1/2 m v^2`), in any equivalent form (`a = F/m` for *F = ma*). What is typed is drawn under the field.
- Buttons add the symbols a keyboard lacks (λ, μ, Δ, ∂, ∇, √, ħ, ², ₀…).

See [Formulas](formulas.md) for every way of writing that is understood and how an equation is graded.

## Physical chemistry

Activity **⚗️ Chimie physique** (*Química física*, *Physical chemistry*), in
the *Sciences* group: multiple-choice tests on *Atkins' Physical Chemistry*,
12th edition. Settings, keys, typed answers and results work as for the
[QCM](#multiple-choice-tests), with [the four levels](#the-four-levels):

| Niveau | Questions |
|---|---|
| *Débutant* | One formula with given values, and the course's concept questions |
| *Intermédiaire* | Calculations and concept questions of the course |
| *Avancé* | The calculations of the later Focuses, and reasoning a step beyond the course: a free expansion of a van der Waals gas, why $pV^{\gamma}$ needs a reversible change, what a negative expansion coefficient does to entropy |
| *Expert* | Calculations in two steps or more (Debye–Hückel, Marcus, partition functions, relaxation), and the same reasoning questions |

| Topic | Atkins | Content |
|---|---|---|
| 1 · Les gaz | Focus 1 | Perfect gas, kinetic model, real gases |
| 2 · Premier principe | Focus 2 | Work, heat, internal energy, enthalpy, thermochemistry, adiabatic changes |
| 3 · Deuxième et troisième principes | Focus 3 | Entropy, its measurement, Helmholtz and Gibbs energies, the fundamental equations |
| 4 · Transformations physiques | Focus 4 | Phase diagrams, the phase rule, the Clapeyron and Clausius–Clapeyron equations |
| 5 · Les mélanges | Focus 5 | Partial molar quantities, ideal and dilute solutions, colligative properties, binary and ternary phase diagrams, activities, ionic strength |
| 6 · L'équilibre chimique | Focus 6 | K and ΔrG°, Le Chatelier and van 't Hoff, cells, the Nernst equation, electrode potentials |
| 7 · Théorie quantique | Focus 7 | Photons and black bodies, the photoelectric effect, de Broglie, uncertainty, the particle in a box, vibration and rotation, tunnelling |
| 8 · Structure atomique et spectres | Focus 8 | Hydrogenic atoms and their spectra, orbitals and nodes, many-electron atoms, term symbols and spin–orbit coupling |
| 11 · Spectroscopie moléculaire | Focus 11 | The Beer–Lambert law and linewidths, rotational and Raman spectra, vibrations and anharmonicity, normal modes, electronic spectra, lasers |
| 12 · Résonance magnétique | Focus 12 | Nuclear and electron spins in a field, chemical shifts and couplings, multiplets, relaxation and exchange, pulse techniques, EPR g-values and hyperfine structure |
| 13 · Thermodynamique statistique | Focus 13 | The Boltzmann distribution, partition functions and symmetry numbers, mean energies and equipartition, the canonical ensemble, heat capacities, the Sackur–Tetrode and residual entropies, equilibrium constants from partition functions |
| 17 · Cinétique chimique | Focus 17 | Rate laws and orders, integrated laws and half-lives, relaxation, the Arrhenius equation, mechanisms and the steady state, enzymes, polymers, photochemistry |
| 18 · Dynamique réactionnelle | Focus 18 | Collision theory, diffusion control, transition-state theory and activation parameters, the kinetic salt and isotope effects, potential energy surfaces, electron transfer |

A test mixes two kinds of question:

- **Calculations,** generated with new data each time: the pressure of a gas, the work of an expansion, an entropy of heating, ΔG at a temperature, a vapour pressure, a freezing-point depression, an equilibrium constant, a cell potential. Data are given to three significant figures and the options carry their unit; the wrong options are the usual slips, such as °C used for K, kJ mixed with J, or C_p taken for C_V. With *Au clavier*, the number is typed in the unit shown, unless the options are too close to tell apart by typing. Equilibrium constants, which span powers of ten, are always chosen from the four options.
- **Concept questions,** written from the book. Each shows its section (*Atkins 2B.1*) and, in the corrections, why the answer is right. They are in the app's language: French, Spanish or English.

In the progress page, each Topic of the book is one kind of question per
level (*Notions 2B – L'enthalpie*, *Avancé 2B – L'enthalpie*), next to the
calculations.

**⚑ Signaler cette question.** Under each question of the corrections: a
question that looks wrong or unclear can be reported, with a note. Reports
are read with `npm run quiz:flags` (see [Question bank](question-bank.md#flags)).

The concept questions are imported on the server from a file kept by its
administrator. Without it, the page says so and tests hold calculations
only.

## Linux

Activity **🐧 Linux**, in the *Informatique* group (*Informática*,
*Computing*): multiple-choice tests on the command line. Settings, keys,
typed answers and results work as for the [QCM](#multiple-choice-tests),
with [the four levels](#the-four-levels): each written question has its
level, and the generated ones start where they fit (octal modes at
*Débutant*, `umask`, `cron` and `${f%.*}` at *Avancé*).

| Topic | Content |
|---|---|
| Fichiers et permissions | `cd`, `ls`, links, `find`, `chmod` and `umask`, `tar` and `zip` |
| Traitement de texte | `grep`, `sed`, `awk`, `cut`, `sort`, `uniq`, pipelines |
| Le shell | Redirections, expansions, conditions and loops, variables |
| Processus et services | `ps`, signals, jobs, `systemctl`, `cron` and `at` |
| Système, disques, paquets | `df`, `du`, `mount`, users and groups, `apt` and `dnf` |
| Réseau et SSH | `ip`, `ss`, `curl`, `rsync`, `ssh`, `dig` |
| Scripts bash | Tests, loops and `read`, functions, arguments and `getopts`, arrays, `${f%.*}` and its kin |
| Git | Staging and commits, branches, merge and rebase, undoing (`restore`, `revert`, `reset`, `reflog`, `stash`), remotes |
| Vim | Modes, saving and quitting, moving, operators and text objects, search and `:s`, `:g` |
| Outils à installer | `rg`, `fd`, `fzf`, `bat`, `jq`, `htop`, `tmux`, `hyperfine`, `shellcheck`, `mtr`, `nmap`… |

Commands are shown as code. A question about a command that a default
install does not have shows a *📦* badge with the package name, and its
correction says how to install it on Debian and Ubuntu, Fedora and macOS.

The topics come in three groups: *La ligne de commande*, *Scripts, git et
vim*, and *Outils à installer*.

Some questions are generated each time: `chmod` modes in both directions,
the modes left by a `umask`, when a crontab line runs, and what a command
prints: a `sed` substitution or an `awk` program on a line of text, or
bash's `${f%.*}` on a file name. An octal mode can be typed with
*Au clavier*.

## SQL

Activity **🗄️ SQL**, in the *Informatique* group, next to Linux:
multiple-choice tests on SQL and databases. Settings, keys, typed answers
and results work as for the [QCM](#multiple-choice-tests), with
[the four levels](#the-four-levels): *Débutant* reads and filters rows,
*Expert* asks where the engines differ and what isolation allows.

| Group | Topic | Content |
|---|---|---|
| Le langage SQL | Lire : filtres, NULL, tri | `WHERE`, `BETWEEN`, `LIKE`, `DISTINCT`; NULL and three-valued logic; `ORDER BY`, `LIMIT`, paging; `CASE`, `CAST`, division |
| | Agréger et regrouper | `COUNT`, `SUM`, `AVG`, `string_agg`; `GROUP BY`, `HAVING`; window functions |
| | Jointures et sous-requêtes | inner, outer and self joins; subqueries, `EXISTS`, `WITH`; `UNION`, `EXCEPT` |
| | Modifier : données, schéma, transactions | `INSERT`, `UPDATE`, `DELETE`; types, keys and constraints; transactions and isolation; indexes |
| PostgreSQL, SQLite, MySQL | PostgreSQL et psql | `\d`, `\c`, `\x`, `\copy`; `RETURNING`, `ON CONFLICT`, identity columns, JSONB; `pg_dump`, roles, `EXPLAIN ANALYZE`, `VACUUM` |
| | SQLite et sqlite3 | `.tables`, `.schema`, `.import`, `.backup`; type affinity, `STRICT`, rowid; `PRAGMA foreign_keys`, WAL, locks |
| | MySQL et MariaDB | `SHOW`, `USE`, `DESCRIBE`, `\G`; `mysqldump`, accounts `'user'@'host'`; `utf8mb4`, backticks, InnoDB, `ON DUPLICATE KEY UPDATE` |
| | Bonnes pratiques | table design; SQL injection and parameters; N+1 queries, `EXPLAIN`, connection pools; backups, migrations |

Where the three engines differ, the question says so. A question on an
engine shows its client as *📦 postgresql-client*, *📦 sqlite3* or
*📦 default-mysql-client*, and its explanation ends with the install
commands.

Some questions are generated each time: two small tables, *owners* and
*pets*, with a few NULLs, and a query: *Que renvoie cette requête ?* The
wrong results are the usual slips: `>` read as `>=`, NULL compared with `=`,
OR before AND, `COUNT(*)` for `COUNT(kind)`, HAVING forgotten, a LEFT JOIN
read as an inner one. A count or an average can be typed with *Au clavier*.

## Rust

Activity **🦀 Rust**, in the *Informatique* group: multiple-choice tests on
Rust at four levels, *Débutant*, *Intermédiaire*, *Avancé* and *Expert*
(*Principiante* to *Experto*, *Beginner* to *Expert*). Settings, keys,
typed answers and results work as for the [QCM](#multiple-choice-tests).
Each level offers the topics it has:

| Level | Topics |
|---|---|
| Débutant | Bases (variables, types, `if`, `loop`, `for`), Possession (moves and copies), Structs et enums, Erreurs (panics, `Result`), Collections (`Vec`), Cargo et rustup |
| Intermédiaire | Bases (`String` and `&str`, conversions), Emprunts, Traits et génériques, L'opérateur `?`, Itérateurs et `HashMap`, Threads et canaux, Modules et tests |
| Avancé | Durées de vie, `Box`/`Rc`/`RefCell`, `dyn Trait`, Concevoir ses erreurs, Closures, `Send`/`Sync`/`Mutex`/atomiques, Features et espaces de travail, Macros |
| Expert | Mutabilité intérieure et variance, Cohérence/GAT/`?Sized`, async et tokio, `build.rs`/MSRV/CI/publication, `unsafe`, FFI |

Some questions show a short program and ask what it prints: `/` and `%` on
a negative number, `as` casts, a shadow in a block, bytes and characters,
an iterator chain, a `match`, `Option` methods, `dedup` and `sort`, the
order in which values are dropped. The wrong answers are the usual slips.
A sum printed by an iterator chain can be typed with *Au clavier*. Every
program has been compiled and run to check its answer.

## TypeScript

Activity **🔷 TypeScript**, in the *Informatique* group: multiple-choice
tests on TypeScript at four levels, *Débutant* to *Expert*, chosen as in
the Rust test. Each level offers the topics it has:

| Level | Topics |
|---|---|
| Débutant | types and inference, arrays and objects, functions, interfaces, unions, the JavaScript basics (`===`, `let`/`const`, falsy values), setting up a project |
| Intermédiaire | literal types and `as const`, overloads and `this`, classes, type guards and discriminated unions, generics, promises and async, modules |
| Avancé | closures, structural typing, control-flow analysis, utility types, mapped and conditional types, JavaScript pitfalls, strict options |
| Expert | class fields and decorators, `const` type parameters, `NoInfer`, variance and brands, where the type system is unsound, the engine (microtasks, `WeakMap`, generators), TypeScript 7 and Node's type stripping |

Some questions show a short program and ask what it logs: `sort` without a
comparator, `??` and `||`, `typeof`, the order of the event loop, closures
over `var`, floating point and rounding, shallow copies, `async` and
`await`, a class's initialization order. Every program has been
type-checked in strict mode and run to check its answer.

## React

Activity **⚛️ React**, in the *Informatique* group: multiple-choice tests on
React and the stack around it, at four levels, *Débutant* to *Expert*,
chosen as in the Rust test. The topics come in two groups, *Composants, état
et rendu* and *La pile : données, types, outils, tests*; each level offers
those it has:

| Level | Topics |
|---|---|
| Débutant | components, JSX and props, `useState`, a first effect, lists and keys, loading data and the Vite proxy, typing props, a Vite project, a first test |
| Intermédiaire | context, custom hooks and portals, designing state, effects in practice (races, keys), the rules of rendering, forms and Actions, TanStack Query, typing events and refs, Fast Refresh and the build, component tests |
| Avancé | `ref` as a prop, error boundaries, `lazy`, external stores and the URL, `useEffectEvent`, `useLayoutEffect`, `<Activity>`, the React Compiler, transitions, `use`, server components and functions, hydration, generic components, Hono's typed client, deploying, end-to-end tests |
| Expert | portals and events, the render and commit phases, tearing, Actions after `await`, `useInsertionEffect`, bailouts and `useId`, streaming and pre-rendering, React 19's types, CSP and deployments, fake timers and `act` |

Some questions show a short component and ask what the page or the console
shows once it is rendered, sometimes after clicks on its button: several
`setN` in one click, `0 &&`, default props, what a handler sees, the order of
renders and effects, batching, keys, refs, cleanups, `memo`, StrictMode,
layout effects. Every program has been type-checked and rendered with React
to check its answer.

## Google Cloud

Activity **☁️ Google Cloud**, in the *Informatique* group: multiple-choice
tests on Google Cloud at four levels, *Débutant* to *Expert*, with a focus on
identity and access and on the infrastructure. The topics come in two
groups, *Identité et accès* and *Infrastructure*:

| Level | Topics |
|---|---|
| Débutant | the resource hierarchy, IAM's vocabulary, service accounts and their keys, Secret Manager, VPC networks and implied rules, Cloud NAT, Cloud Run, Cloud Storage, gcloud and credentials, budgets |
| Intermédiaire | organisation policies, custom roles and conditions, safe policy changes, actAs and impersonation, audit logs, Shared VPC, peering, IAP, Private Google Access, MIGs, Cloud Run revisions, uniform bucket access, Terraform and IAM |
| Avancé | landing zones and tags, deny policies, principal access boundaries, Privileged Access Manager, workforce and workload identity federation, VPC Service Controls, KMS, load balancing, HA VPN, Private Service Connect, GKE security, retention, SLOs |
| Expert | custom and managed constraints, the new basic roles, service agents, signing and delegation, Access Transparency, secure tags and firewall policies, background work on Cloud Run, Spanner and Bigtable, imports and incidents |

Some questions are computed: which permissions Alice ends up with on a
bucket given policies at every level of the hierarchy, deny policies
included; what firewall rules or policies do to a packet; a subnet's
addresses; how many Cloud Run instances a load needs; the availability of
components in series or in two zones. Each answer has been computed twice,
by two independent programs.

## Cloudflare

Activity **🔶 Cloudflare**, in the *Informatique* group: multiple-choice
tests on Cloudflare at four levels, *Débutant* to *Expert*, in three groups,
*Réseau et sécurité*, *Plateforme développeur* and *Zero Trust et IA*. They
follow the written course *Cloudflare — a complete course*, part by part.

| Level | Topics |
|---|---|
| Débutant | the proxy and anycast, setting a zone up, the encryption modes, Universal SSL, what is cached, DDoS, challenges, Turnstile, what a Worker is, bindings and secrets, R2, KV, D1, Durable Objects, Access, Tunnel, Workers AI, AI Gateway, Vectorize |
| Intermédiaire | CNAME flattening, TTLs, mail and DNSSEC, Origin CA and HSTS, cache keys and TTLs, purges, the WAF's order, Skip, rate limiting, Wrangler's configuration, choosing a store, Queues, Access policies and service tokens, AI Gateway's cache and fallbacks |
| Avancé | origin leaks, mTLS and Tunnel, error 526, Tiered Cache and Cache Reserve, bots and OWASP scoring, API Shield, the Workers runtime, Smart Placement, Durable Objects' design, Gateway and HTTPS inspection, Vectorize and AI Search |
| Expert | partial and secondary setups, Origin CA limits, SSL-only origin pull, purge limits, custom cache keys, WAF exceptions, Advanced Rate Limiting, gradual deployments, Tail Workers, the `cf` CLI, D1 throughput, Workflows, Hyperdrive, Access JWTs, the client's modes, agents |

Some questions are computed: which requests a rules-language expression
matches, which product decides a request's fate, what an encryption mode
gives against an origin, how long a response is cached, which ingress rule
of a tunnel serves a request, which Access policy decides, and the Workers
and Workers AI bills. Each answer has been computed twice, by two
independent programs.

## GitHub

Activity **🐙 GitHub**, in the *Informatique* group: multiple-choice tests
on GitHub at four levels, *Débutant* to *Expert*, in three groups, *Travailler
ensemble* (repositories, issues and Projects, pull requests, organisations
and process), *Automatisation et sécurité* (branch protection and
rulesets, Actions, secrets and OIDC, Dependabot and code scanning) and,
since 9.4.0, *Outils et plateforme* (the apps to install: GitHub Desktop,
github.dev, the CLI, GitHub Apps; and Pages, Packages, Codespaces, Copilot).
They follow the written course *GitHub — a complete course*, part by part
(ten parts).

| Level | Topics |
|---|---|
| Débutant | commits, branches, clones and forks, issues and labels, opening and reviewing a pull request, organisations and roles, protecting `main`, workflows and triggers, secrets and `GITHUB_TOKEN`, Dependabot alerts and updates, GitHub Desktop, github.dev, `gh`, installing an app, Pages, codespaces, Copilot's pull requests |
| Intermédiaire | remotes, syncing a fork, releases, issue forms, Projects, Discussions, merge methods, suggestions, CODEOWNERS, GitHub flow, SemVer, required checks, matrices, artifacts and cache, `permissions`, environments, `dependabot.yml`, GitHub Apps and OAuth apps, who installs an app, deploying Pages, `ghcr.io`, core hours, AI credits |
| Avancé | rebase and force-push, LFS, signed commits, sub-issues, the merge queue, stacked pull requests, nested teams, rulesets and bypass lists, reusable workflows, concurrency, runners, OIDC, pinning by SHA, script injection, CodeQL, secret scanning, dependency review, app and user tokens, webhook signatures, custom domains, the cloud agent's workflows, dev containers |
| Expert | Git objects, rewriting history, search and GraphQL, CODEOWNERS precedence, bisect, Enterprise, SSO and SCIM, the audit log, layered rulesets, status functions, dynamic matrices, OIDC conditions, `pull_request_target`, SBOMs, attestations, advisories, the app JWT, stateless tokens, rate limits, narrowed tokens, Pages limits, Copilot billing and code review |

## Deployment

Activity **🚀 Déploiement**, in the *Informatique* group: multiple-choice
tests on deployment systems at four levels, *Débutant* to *Expert*, in two
groups, *Les fondements* (pipelines and artifacts, containers, release
strategies, operations) and *Les outils* (infrastructure as code, Terraform
and OpenTofu, Kubernetes, GitOps and managed platforms such as Cloud Run).
They follow the written course *Deployment systems — a complete course*.

| Level | Topics |
|---|---|
| Débutant | CI and continuous delivery, environments, images and registries, recreate, rolling, blue-green and canary, logs, metrics and traces, declarative IaC, providers, plan, apply and state, Pods, Deployments and Services, Git as the source of truth |
| Intermédiaire | build once and promote, layers, multi-stage builds, tags and digests, feature flags and probes, SLOs and error budgets, drift, remote state and locking, `count` and `for_each`, modules, resources and rolling updates, pull or push, revisions |
| Avancé | trunk-based development, preview environments, reproducible builds, minimal and multi-architecture images, expand/contract migrations, DORA, postmortems, Pulumi, CDK and Crossplane, policy as code, `lifecycle`, `import`, `moved`, HPA, Helm, Kustomize, RBAC, Argo CD, Flux, secrets in GitOps |
| Expert | SLSA and hermetic builds, OCI, build secrets and signatures, shadow traffic, cells and bake time, burn-rate alerts, toil and chaos, OpenTofu and licences, blast radius, replacements, `removed`, tests and ephemeral values, scheduling, operators, graceful shutdown, Cloud Run in depth, disaster recovery |

## Node.js and npm

Activity **📦 Node.js et npm**, in the *Informatique* group: multiple-choice
tests on Node.js and the npm ecosystem at four levels, *Débutant* to
*Expert*, in two groups, *La plateforme Node.js* (the runtime and its
versions, modules, the event loop, built-in APIs) and *npm et l'écosystème*
(`package.json` and semver, installing and lockfiles, publishing, security
and the supply chain). They follow the written course *Node.js and npm — a
complete course*.

| Level | Topics |
|---|---|
| Débutant | what Node is, LTS lines, the REPL and version managers, `import` and `require`, `"type"`, `node:`, the event loop in one picture, `fs/promises`, `process.env`, `http`, `--watch`, `package.json`, `devDependencies`, carets, scripts, the lockfile, `npx`, the registry, scopes, `npm audit`, install scripts, typosquatting, secrets |
| Intermédiaire | the release schedule, `engines`, `node --run`, exit codes, `import.meta.dirname`, `require(esm)`, JSON imports, microtasks, `Promise.all`, unhandled rejections, `pipeline`, `--env-file`, `node --test`, `fetch`, tildes and 0.x, hooks, peers, `npm ci`, overrides, workspaces, `npm version`, `exports`, types, dist-tags, npm tokens after 2025, `audit fix --force`, integrity |
| Avancé | worker threads, graceful shutdown, the inspector, event-loop delay, the dual package hazard, conditions, resolution, `#imports`, `AbortSignal`, the loop's phases, backpressure, `AsyncLocalStorage`, type stripping, `parseArgs`, `execFile`, `timingSafeEqual`, `bin`, platform packages, `npm explain`, prereleases, phantom dependencies, pnpm, Corepack, trusted publishing, provenance, deprecation, Shai-Hulud, `min-release-age`, the permission model |
| Expert | the libuv pool, heap snapshots, PID 1, Node-API, top-level `await` and `require`, the ESM cache, live bindings, customization hooks, `error` events, starvation, transfers, late handlers, keep-alive behind balancers, unread bodies, `vm`, preloading, `types` first, `sideEffects`, `ERESOLVE`, type changes, dedupe, reproducibility, registry proxies, Plug'n'Play, ESM-only packages, `prepare`, bundling, publint, dependency confusion, lockfile injection, `.npmrc` tokens, `pull_request_target` |

## LinkML

Activity **🔗 LinkML**, in the *Informatique* group: multiple-choice tests on
LinkML, the Linked Data Modeling Language, at four levels, *Débutant* to
*Expert*, in two groups, *Écrire un schéma* (the schema and its header,
classes and slots, types and enums, constraints) and *S'en servir* (data and
validation, generators, URIs and RDF, the project and its tools). They
follow the written course *LinkML — a complete course*.

| Level | Topics |
|---|---|
| Débutant | what LinkML is, `id` and `name`, `linkml:types`, `linkml-validate`, slots and attributes, `is_a`, `multivalued`, descriptions, built-in types, enums, `required`, `pattern`, bounds, `identifier`, data formats, references, `linkml-convert`, `gen-json-schema`, `gen-pydantic`, `gen-doc`, CURIEs, `class_uri`, `exact_mappings`, the Copier template, `linkml-lint`, schemasheets, `deprecated` |
| Intermédiaire | `default_range`, `tree_root`, `default_prefix`, mixins, `abstract`, `slot_usage`, `meaning`, `typeof`, `uriorcurie`, `identifier` and `key`, `unique_keys`, `ifabsent`, cardinality, inlining, `inlined_as_list`, `closed`, `--target-class`, `gen-sqltables`, `gen-erdiagram`, `gen-python`, close mappings, `slot_uri`, `id_prefixes`, prefix registries, `extends: recommended`, `generalize-tsv`, `SchemaView`, `uv` and `just` |
| Avancé | modules and imports, explicit prefixes, `version`, induced slots, `--materialize-attributes`, dynamic enums, `include_self`, `vskit expand`, `structured_pattern`, `Any` with `any_of`, rules, dictionaries, data as RDF, `RecommendedSlotsPlugin`, `validate()`, link tables, CI, `gen-jsonld-context`, broad mappings, `gen-owl`, `gen-shacl`, exit codes, `copier update`, major versions, linkml-map |
| Expert | shared core schemas, w3id, mixins against `is_a`, invalid `slot_usage`, combined refinements, `class_ancestors`, shared meanings, `include` and `minus`, `xsd:dateTime`, `nodeidentifier`, experimental rules, `equals_expression`, `exactly_one_of`, keys, compact dictionaries, when to inline, blank nodes, drift, SHACL against OWL, generator coverage, `gen-typescript`, ORCID URIs, mapping direction, `canonical_prefixes`, `standard_naming`, DataHarmonizer, minor versions, reviewing drafts |

## Calculus

Activity **∫ Analyse** (*∫ Cálculo*, *∫ Calculus*), in the *Mathématiques*
group next to the QCM, which it does not replace: multiple-choice tests on
calculus at [the four levels](#the-four-levels). Thirteen topics in
three groups, following the chapters of Stewart's *Calculus*:

| Group | Topics |
|---|---|
| Une variable | functions, limits and continuity; derivatives; applications of the derivative (extrema, optimisation, Newton's method); integrals and their applications (areas, volumes, average value, work); exponential, logarithmic and inverse functions (growth and decay, l'Hospital); techniques of integration (parts, substitution, partial fractions, numerical and improper integrals) |
| Équations différentielles, courbes, séries | differential equations (slope fields, Euler, separable and linear equations, logistic growth, predators and prey, second order); parametric curves and polar coordinates; sequences and series (convergence tests, power series, Taylor) |
| Plusieurs variables et calcul stochastique | vectors and the geometry of space; partial derivatives and multiple integrals (gradient, Lagrange, polar and spherical coordinates); vector calculus (line integrals, Green, Stokes, divergence); stochastic calculus (Brownian motion, martingales, the Itô integral and formula, stochastic differential equations, Black–Scholes) |

Two kinds of question:

- **Concept questions** from six books: Stewart as the spine, with Foerster, Brokate–Manchanda–Siddiqi, *Biocalculus* (applications to biology and medicine), *Math Made Clear* and Baldi's *Stochastic Calculus*, each with its source as a badge ("Stewart 14.6"). They come from the [question bank](question-bank.md), visible to the owner's account and to those it is shared with.
- **Questions on a graph:** a limit read where the graph jumps, the slope of a secant or a tangent, where f has a maximum from the graph of f′, a Newton step, a Riemann sum with its rectangles, signed areas, a half-life, a slope field to match with its equation, Euler's method on the field, a polar rose, partial sums of a series, level curves and a gradient, Green's circulation on a vector field, a Brownian path. One asks which graph is a Taylor polynomial: the answers are the graphs themselves. Every answer has been computed twice, by two independent programs.

Without the bank, the tests hold the graph questions only, and the settings
say so.

## Public economics

Activity **🏛️ Économie publique**, in the *Économie* group (*Economía*,
*Economics*): multiple-choice tests on public and labour economics at
[the four levels](#the-four-levels). Nine topics in three groups:

| Group | Topics |
|---|---|
| Théorie du bien-être et choix publics | social welfare and justice (Pareto, welfare theorems, Arrow, Rawls); externalities and public goods (Pigou, Coase, Samuelson, clubs, Tiebout); voting, rent-seeking and federalism |
| Fiscalité | incidence and deadweight loss; optimal taxation (Ramsey, Mirrlees, Atkinson–Stiglitz, top rates); tax design (VAT, carbon, savings, land, corporate tax, evasion) |
| État-providence et travail | social insurance and pensions; inequality, poverty and benefits; labour economics (demand, supply, monopsony, human capital, discrimination, unions, unemployment) |

Two kinds of question:

- **Concept questions** from eight textbooks (Gruber, Stiglitz, Barr, *Tax by Design*, Hindriks–Myles, Kaplow, Ehrenberg–Smith, Tresch), each with its source as a badge ("Gruber 19.1"). They come from the [question bank](question-bank.md), visible to the owner's account and to those it is shared with.
- **Questions on a chart:** who bears a tax, which lettered areas are the deadweight loss, the Pigouvian tax, a public good's efficient level, the median voter, which allocation a welfare function picks, a benefit's withdrawal, a tax schedule, a monopsonist's wage, what insurance is worth, the Ramsey and Saez rules. One asks which of four Lorenz curves is the most equal: the answers are the curves themselves. Every answer has been computed twice, by two independent programs.

Without the bank, the tests hold the chart questions only, and the settings
say so.

## Capital

Activity **⚒️ Le Capital** (*⚒️ El capital*, *⚒️ Capital*), in the
*Économie* group after *Économie publique*: multiple-choice tests on the
three volumes of Marx's *Capital* at [the four levels](#the-four-levels),
with a course to read in the app. Twelve
topics in three groups, one per part of the course:

| Group | Topics |
|---|---|
| Livre I : valeur et plus-value | the commodity; exchange and money; capital and surplus value; the working day |
| Livre I : production et accumulation | relative surplus value; wages; accumulation; primitive accumulation |
| Livres II et III | circuits and turnover; reproduction schemes; profit and prices of production; merchants, interest and rent |

*Débutant* asks what the concepts are, *Intermédiaire* how the arguments
run, *Avancé* where readers disagree, *Expert* the fine points of Marx's
own reasoning. Some questions are computed: values,
rates of surplus value and profit, the working day, cheaper wage goods,
hourly wages, accumulation, turnover, the reproduction schemes, prices of
production, the falling rate, differential rent and capitalised income.
Every answer has been computed twice, by two independent programs.

## Courses

Every test comes with a course to read in the app, short for most
(*Mathématiques — l'essentiel du test*, a part per group of topics) and
long for *🔶 Cloudflare*, *🐙 GitHub*, *🚀 Déploiement*, *📦 Node.js et npm*, *🔗 LinkML* and *⚒️ Le Capital*. **📖 Lire le cours** in the
test's settings opens it in the player's language: a contents list, the parts with their tables, code and
formulas, exercises with answers, and the sources. **← Retour au test**
goes back to the settings.

After a test, a wrong answer has a link to the part of the course that
explains it (*📖 Dans le cours : Partie 4 — Cache et performance*).

## Chemical equations

Activity **⚗️ Équations chimiques**, in the *Chimie et biologie* group
(*Química y biología*, *Chemistry and biology*): tests on balancing
equations. Settings, keys, typed answers and results work as for the
[QCM](#multiple-choice-tests), with [the four levels](#the-four-levels)
and one topic: *Débutant* asks what a coefficient and a subscript mean,
*Intermédiaire* and *Avancé* balance longer equations, *Expert* asks for
oxidation numbers, half-equations and the limiting reactant.

Each question shows an unbalanced equation, such as
C₃H₈ + O₂ → CO₂ + H₂O, and four equations to choose from: the one
balanced with the smallest whole numbers, and the usual slips:

- a subscript changed instead of a coefficient (H₄O₂ for 2 H₂O): the atoms balance, but it is another substance;
- coefficients that balance but are not the smallest (all doubled);
- one coefficient off, so an element is not balanced;
- O₂ written O.

Some questions ask for a single coefficient, shown as “?”; it can be typed
with *Au clavier*. The correction counts the atoms of each element on each
side.

## Progress and review of mistakes

<img src="images/progress.png" width="260" alt="Progress page">

**Statistics of a test subject.** Each subject's progress page (*📈 Mes progrès* after a
test, or *Détails* on its card in the overview) opens with the same panels as a vocabulary
book's statistics, over every test of the subject:

- **Tiles:** tests taken (since the first), questions and the share right, the last 30
  days' share right, days in a row with a test and active days out of 30.
- **The last 30 days:** right and wrong answers per day.
- **The last tests:** each of the last 20 tests' score, in %.
- **By topic:** weakest first, all time and, in brackets, the last 30 days.
- **By level:** tests, share right and the best score of one test.

The figures come from `GET /api/users/:id/quiz-stats?subject=…` (`shared/quiz/stats.ts`),
days ending at the player's midnight.

Every test answer is filed under its **kind of question**, for example
*Dérivée d'un produit* or *Équations cos x = a*. For each kind, the player's
latest answers give a status:

| Status | Rule |
|---|---|
| **À revoir / Por repasar** (to review) | One of the last two answers is wrong |
| **Acquis / Dominado** (mastered) | The last three answers are right |
| **En cours / En curso** (in progress) | Otherwise |

**Review of mistakes.** With *🔁 Revoir mes erreurs* ticked, a new test
brings back the kinds to review:

- **Which kinds:** those that fit the chosen level and topics, most recent mistakes first.
- **How many:** about 40% of the test, at most two questions of each kind.
- **How they look:** these questions carry a **🔁 À revoir** badge.
- **For how long:** a kind keeps coming back until it is answered right twice in a row.

The settings screen says how many kinds will be reviewed before the test starts.

**Each activity's progress, inside it.** *📈 Mes progrès* in the QCM, in
Chimie physique and in Linux (on the settings screen and with a test's
results) opens that subject's page:

- **🗂️ Mes tests:** the last tests, newest first: date, level, topics and score (five shown, *Voir les autres* for up to 50). One opens its corrections as at the end of the test: each question, the answer given (typed ones as typed), the right one, the mistake behind a wrong one and the explanation. The test is rebuilt exactly, from the same seed and, in Chimie physique, the bank as it was then. *Refaire ce test* takes the same questions again. An account the player is shared with sees the list and the corrections too (*Tests de Léa*), without *Refaire ce test*.
- **Each kind met in tests:** its status, its last five answers (oldest on the left) and its total.
- **Frequent mistakes:** the six mistakes the player makes most often in that subject's tests, with how many times and in which kinds of question. A mistake keeps its count after the kind is mastered: it shows the habits to watch, not what is still to review.

In Calcul en colonnes, *📈 Mes progrès* under the exercise shows today's and
all-time results per operation. A vocabulary book has its own
*📊 Statistiques* (see [Vocabulary](#vocabulary)).

**The overview.** *📈 Mes progrès* on the home page, or a player's name on
the Scores screen, opens every activity at a glance:

- **Aujourd'hui:** today's sums, test answers and vocabulary answers, right out of how many.
- **Par activité:** one card per activity the player sees. Column arithmetic: right out of total. Each test subject: a bar of its kinds of question (mastered, in progress, to review) and their counts. Each vocabulary book: words started, the bar of mastered, known and learning words, the words due today and those skipped.
- **Détails** on a card opens that activity's page, whose button goes back to the overview; for a book, *Statistiques du livre* opens its statistics.

## Vocabulary

One activity per book imported on the server (see
[Vocabulary › Importing a book](vocabulary.md#importing-a-book)), for example:

- **Vocabulaire espagnol** (*3000 words and phrases*): Spanish words and phrases with their English meaning.
- **Vocabulaire japonais** (*Themed vocabulary*): Japanese words by theme with their English meaning. The rōmaji is shown under the Japanese, and under each Japanese option. To write a Japanese word, type it in kanji or kana with a Japanese keyboard, or in rōmaji with a normal one: *gakkō*, *gakko* and *gakkou* are all right for 学校.
- **Vocabulaire allemand** (*3000 words and phrases*): German words and phrases with their English meaning, in the same chapters as the Spanish book. Nouns come with their article, which is part of the answer. *Strasse* is as right as *Straße*, *Kueche* as *Küche*; buttons under the field add *ä ö ü ß*.
- **Vocabulaire arabe** (*3000 words and phrases*): Arabic words and phrases with their English meaning, right to left, the transliteration under each word. To write an Arabic word, type it with an Arabic keyboard, vowel marks optional, or in transliteration with a normal one: الأسبوع and *al usbou’* are both right for الأُسبوع. *Transcription › Après la réponse* hides the transliteration until the answer.
- **Lernwortschatz** (German–French): the school book's word lists, chapter by chapter, with the example sentences. Plurals and verb forms are printed as in the book (*die Ehre, -n*; *finden, findet, fand, hat gefunden*); in a written answer the word alone is enough (*die Ehre*, *finden*). The French meaning can be typed with or without its article (*patience*, *la patience*).
- **Nietzsche** (German–English): the vocabulary of six works, by topic, nouns grouped by gender. After each answer, a line from the works where the word appears.
- **Vocabulaire anglais** (*Vocabulary 4000*): demanding English words with a short English definition, plus prefixes, roots and suffixes. Here the definition is always chosen from four; the word itself can be written. After each answer about a word part, an example is shown (*corp* → *corporeal*).

- **Kanji et kana** (*Kana and jōyō kanji*): hiragana, katakana, then the kanji grade by grade as in Japanese schools. A kana is asked by its sound; a kanji by its meaning, by its reading (one is enough, in kana or rōmaji) and from its meaning. The character is shown large; when it must be found, four characters are offered. After a kanji: its readings (on and kun), example words made only of kanji already learnt, and the player's own words that use it. Characters met in the Japanese words make up to half the new ones; the rest follow the book. See [Kanji and kana](characters.md).

Each book's page works the same way.

**Several books of one language: the shelf.** When a language has two books
or more (German: Collins, Lernwortschatz, Nietzsche), the home page shows one
card for them, *📚 Vocabulaire allemand*. Its page has:

- **Réviser maintenant, Apprendre dans les livres cochés, Réviser tout le vocabulaire:** the same sessions as in a book, with the words of the books ticked below. Each card says which book its word is from.
- **Livres des séances:** each book with its progress. Untick one to leave it out of these sessions (Nietzsche on school days, say). *Ouvrir* opens the book on its own page, with its lessons, word lists and statistics.
- **Nouveaux mots:** *Au hasard* across the books, or *Livre après livre*.
- **Sur l'accueil:** *Regroupés* (one card) or *Séparés* (one card per book, as before). Either way, each book's page has a link to the shelf, *📚 Vocabulaire allemand : les 3 livres*.

**The screen**

- **Mots à réviser:** the words of this book whose review is due, across every lesson. *Réviser maintenant* starts a session with them. This is the first thing to do each day.
- **Réviser tout le vocabulaire:** every word already learnt, due or not, the weakest first. Useful before a test.
- **Cartes par séance:** 15, 30 or 50.
- **Nouveaux mots:** *Au hasard* or *Dans l'ordre du livre*. For the English word list, random is the default, so a child doesn't learn every word in *a* first.
- **Apprendre au hasard dans tout le livre:** a learning session whose new words come from anywhere in the book.
- **Questions:** *Mélangé* (multiple choice for new words, written answers once they are known), *Choix multiples* or *Écrit*. Mixed suits most children.
- **Letters to type:** under a written answer, buttons for the letters a keyboard lacks: the language's accents, and the letters its answers use (*ł* in Inuktitut, *š* in Bulgarian, *ḥ* in Egyptian…). A tap types the letter where the cursor is.
- **Rōmaji / Transcription** (every book whose words have a reading in Latin letters: Japanese, Arabic, Hebrew, Persian, Greek, Malayalam, Egyptian, Sumerian): *Toujours* shows it under the word during the question; *Après la réponse* shows the script alone, and the reading once answered, the step towards reading the script; *Jamais* never shows it, on the cards or in the word list. The choice is per course: a language course's words and letters share it, any other book has its own; it is also set in *⚙️ Paramètres › 👁️ Affichage*. In a shelf session each word follows its own course. See [Vocabulary › The reading in Latin letters](vocabulary.md#the-reading-in-latin-letters).
- **Lessons:** click one to see its sections. Each section shows its number of words, how many are due, and a bar that fills as its words are learnt, then known, then mastered. 
  - *Apprendre* starts a section, *Continuer* goes on with it: words due, then up to 8 new ones.
  - *Réviser* goes back over the section's words already learnt, without new ones.
  - *Apprendre la leçon* and *Réviser la leçon* do the same for every section of the chapter.
  - *📖 Voir les mots* lists the lesson's words, section by section: the word, its reading, its meaning in the app's language, and how far it is learnt.

**🎯 Mots difficiles (n)**, beside the review buttons once a word has been missed: a session of
the words answered wrong most often, as many as *Cartes par séance* (15, 30 or 50), the most
missed first, due or not. On a shelf, across the books ticked.

**Skipping a word.** In a lesson's word list, *Passer* skips a word the
player already knows, or does not want: it no longer comes up in lessons or
reviews, from any of the book's buttons. It is crossed out in the list and
counted apart under its section (*2 passés*); *Remettre* puts it back, with
the progress it had.

**Following the homework.** In the word list, *Passer toute la section*
takes a whole section out at once, and *Tout remettre* brings it back when it
is set as homework. During a session, once a card is answered, *Passer ce
mot* takes that word out (it leaves the session too), for the words the
teacher left out.

**📊 Statistiques**, under the book's title, opens the player's statistics
for this book:

- **Four figures:** words seen (out of the book's), words mastered (and known), the share of right answers over 30 days, and the days in a row with at least one answer (with the record).
- **The last 30 days:** right and wrong answers per day. Hover a bar (or tap it) for the day's figures and the number of new words.
- **Where the words stand:** mastered, known, learning, new. Tap *acquis*, *connus* or *en cours* to list the words at that level, the most missed first; tap it again to hide them.
- **To review, next 14 days:** how many cards come due each day; today includes the overdue ones. A tall first bar means reviews are piling up.
- **Cards per box:** for each direction, how many cards are in boxes 1 to 6. Tap a column to list its words.
- **By kind of question:** the share right in multiple choice and in writing, recognising a word and recalling it; written answers by verdict (exact, accents, nearly, article, wrong).
- **By lesson:** words seen out of the lesson's, with the progress bar.
- **The hardest words:** the 12 words with the most mistakes, with their rōmaji in Japanese.

Days end at midnight where the browser is.

**Reviewing ahead of time** is practice: a word answered right before its date
stays in its box, so an evening of revision does not push words weeks away. A
word answered wrong goes back to the start.

**A session:**

- **Two kinds of card:**
  - The word shown (*la llave*, *abase*): find its meaning (*key*, *degrade*).
  - The meaning shown: give the word. This comes once the word is recognised.
- **Multiple choice:** click an option, or press 1–4 or A–D.
- **Written:** type the answer and press Enter. For Spanish answers, buttons under the field add *á é í ó ú ü ñ ¿ ¡*; for French ones, *é è ê à â ç ô î û ù œ*.
  - A missing accent or a single slip in a long word is counted right, and the correct spelling is shown.
  - A missing or wrong article (*lápiz* for *el lápiz*) is counted wrong: the gender belongs to the word.
  - **The word's other side** is a warning, not a mistake: its sound where its meaning is asked (*qamutik* for ᖃᒧᑎᒃ, the rōmaji of a kanji), its meaning in another of the app's languages (*sledge* for a French question), or its meaning where its reading is asked. *⚠ C'est sa prononciation. On demande son sens, en français.* The answer is not recorded, the text typed stays selected, and the card waits for the answer asked.
- **After each answer:** Enter goes on. The six dots show the word's box. A wrong answer comes back at the end of the session.
- **The summary** lists the words to review, with their answers.

**How words come back.** Each right answer puts a word in the next box and
spaces its next review: 10 minutes, then 1, 3, 7, 16 and 35 days. A wrong
answer sends it back to the first box. A few minutes a day is enough; a long
session once a week is less effective. The method is described in
[Vocabulary › The learning method](vocabulary.md#the-learning-method).

## Sounds: birds

The **🎧 Sons** group holds books of recordings to recognise: *Oiseaux d'Europe*,
*Oiseaux de Méditerranée et des Baléares*, *Oiseaux de Suisse et des Alpes*,
once the server has them ([Birds](birds.md): the recordings are fetched from
xeno-canto and imported by the owner).

- A card plays a bird's song; **▶ Écouter** (or **R**) plays it again. *Quel oiseau ?*: four names to choose from at first, then, once the bird is better known, its name typed: in French, Spanish or English, with or without its optional part (*rougegorge* for *Rougegorge (familier)*), or its scientific name.
- After the answer: the scientific name, *chant* or *cri*, and who made the recording, under which licence.
- Each bird starts with its song; its call comes once the song has been named right in writing.
- Sessions, boxes, statistics and *Passer ce mot* work as in the vocabulary.

## Sounds: notes

Two books in **🎧 Sons**, there for every account:

- **Notes à l'oreille:** a note is heard; *Quelle note ?* First after middle C, to find it by its distance, then the black keys, then the note alone.
- **Notes sur la portée:** a note on the treble staff, then the bass staff; once answered, it is heard.
- The choices are in your language; typed, the name may be in French, Spanish or English (*ré*, *re*, *D*), and a black key as *do dièse*, *ré bémol*, *C#* or *Db*. See [Notes](notes.md).

## Language courses

Group *Cours de langues*, before *Langues*: one card per course, **🏛️ Latin**
**𓋹 Égyptien hiéroglyphique**, **𒀭 Sumérien**, **𒀝 Akkadien**, **🏺 Grec ancien**, **🌹 Persan**, **🌙 Arabe**, **📜 Hébreu**, **🌴 Malayalam**, **🦙 Quechua**, **🛷 Inuktitut**, **🏔️ Tibétain**, **ᚱ Runes** and **🦁 Élamite linéaire**, with the exercises done (*12 exercices sur 126 réussis*). See
[Language courses](language-courses.md) for how they are written.

**The course page** lists the lessons (31 in Latin), each with its exercises done
(*3/4 exercices réussis*). *Continuer : leçon 5* opens the first lesson not finished;
*📚 Réviser le vocabulaire du cours* opens the course's words as a vocabulary
book, with the usual spaced repetition.

**A lesson** reads from top to bottom: what it is for, the explanations and
their tables, the examples, the exercises between them, a summary box
(*En bref*), then the lesson's words with their gender, genitive or principal
parts. *← Leçon 4* and *Leçon 6 →* sit at the top, with the way back to the course.

**An exercise** is checked on its own, with *Vérifier*:

- a form to type (*rērum*): right or wrong; macrons are not needed (*rerum*
  is right), nor *j* for *i* or *u* for *v*;
- a choice: one option;
- a translation: right when it matches one of the model answers closely
  enough; otherwise the model answer is shown (*Proposition : …*) to compare
  with yours, and *J'avais juste* marks it right, *Annuler* takes that back.

In the Egyptian course, a row of buttons under each exercise writes the
letters a keyboard lacks (ꜣ ꜥ ḥ ḫ ẖ š ḳ ṯ ḏ) where the cursor is, and a
transliteration can be typed as it is read: *ankh*, *nefer*, *netjer* are
right for *ꜥnḫ*, *nfr*, *nṯr*. The hieroglyphs are drawn large, and each word
of the lesson shows its reading under its signs.

Sumerian and Akkadian work the same way, with cuneiform signs. In Sumerian,
sign indices can be typed as digits and *ĝ* as *g* (*e2*, *du3*, *digir*); in
Akkadian, *š* can be typed *sh* and long vowels without their marks
(*sharraku* for *šarrāku*). Akkadian words are in transliteration, with the
Sumerian sign that writes them, when there is one, in the word list.

In Ancient Greek, answers can be typed in Greek letters, with or without
accents and breathings, or in Latin letters: *logos*, λογος and λόγος are the
same answer, and so are *psychē* and *psuche*. The buttons write the Greek
letters. Since ε and η, ο and ω are not told apart when typed, the long and
short vowels are tested by choices. Each word in the lists shows its
transliteration under it.

In Persian, the Persian words read right to left inside the text, and answer
fields turn right to left as soon as you type Persian. Answers can be typed in
the script or in Latin letters, with or without â: *ketab*, *ketâb* and کتاب
are the same answer; *kh*, *sh*, *ch*, *zh*, *gh* stand for خ ش چ ژ غ. Since
the short vowels are not written in Persian, answers are compared by their
consonants, and letters that sound alike (س ص ث) are tested by choices. The
buttons write the 32 letters.

Arabic works the same way: answers in the script, with or without vowel marks,
or in Latin letters, with or without dots and lines (*kitab*, *kitāb*, كتاب);
*th*, *dh*, *kh*, *sh*, *gh* stand for ث ذ خ ش غ, and *ash-shams* is read as
الشمس. The emphatic letters (ص ض ط ظ) and ح are compared with their plain
neighbours, so they are tested by choices. Arabic is shown in a Naskh type
with full vowel marks; the Quranic lessons give the Arabic text with
translations of the meaning.

Hebrew too: answers in the script, with or without niqqud, or in Latin letters
(*shalom*, *melech* or *melekh*, *eretz* or *erets*, שלום); vowels and the
letters א ה ע י are not compared, so the masculine and feminine numbers and
the future prefixes are tested by choices, as are כ and ח. The buttons write
the 22 letters and the final forms. The biblical lessons give the vocalised
text with translations; the divine name is read *Adonai*.

Malayalam answers can be typed in the script, in ISO 15919 (*kēraḷaṁ*) or
in Manglish (*keralam*, *veedu*, *njan*): long and short vowels and the
retroflex consonants are not told apart when typed, so they are tested by
choices. The buttons write the ISO letters. *🔤 Cartes des lettres* on the
course page opens the Malayalam letters as cards, like the kana: the letter
shown and its sound chosen or typed, then the sound shown and the letter
chosen. The last lesson is a compendium of proverbs, all of them in the
course vocabulary.

The Quechua course teaches Southern Quechua of Cusco in Peru's official
alphabet, three vowels. Answers typed with five vowels (*Qosqo*), Spanish
spellings (*huasi*, *jatun*) or *-nchis* for *-nchik* count; an aspirate or
an ejective does not stand for a plain stop (*p'acha* is not *pacha*), and
the buttons under the fields write *ñ* and the ejectives. The course has no
sounds.

The Inuktitut course teaches the language of Nunavut in syllabics and in its
Roman spelling; answers count in either (ᖃᒧᑎᒃ or *qamutik*), and *y* for *j*
too, but *k* does not stand for *q*. The Tibetan course teaches the Tibetan of
Lhasa in its script, with Wylie transliteration and a guide to pronunciation;
answers count in script or in Wylie (བོད or *bod*), not as pronounced (*pö*).
Both have letter cards (syllabics, Tibetan letters and stacks) and no sounds.

The Runes course teaches the three rune rows: the Elder Futhark, the Younger
Futhark of the Viking runestones and the Anglo-Saxon futhorc. Answers count in
runes or in transliteration (ᚦᚢᚱ, *þur* or *thur*); the buttons under the
fields write *þ*, *æ*, *ŋ* and *ï*. It has 69 rune cards and no sounds.

The Linear Elamite course teaches the script of Elam, deciphered in 2022, in
Luma's own font of its 348 signs. Answers are typed by value (*ka*, *ze-m-t*);
*ů* may be typed *u* and *š* *sh*, and the numbered readings of the 2025 plate
(*hi* for *he*) count where an exercise gives them. Its 144 sign cards show each
sign's number (LE001–LE348) and region. No sounds.

The Imperial Aramaic course teaches the Aramaic the Persian kings governed in,
right to left in its own script. Answers are typed in consonant transliteration
(*mlkʾ*, *šlm*): ʾ may be typed ' and ʿ `, *š* *sh*, ḥ ṭ ṣ without their dot,
and vowels you add are ignored; the buttons under the fields write ʾ ʿ ḥ ṭ ṣ š.
Its 28 cards are the 22 letters (sound or name) and six number signs. No sounds.

The Bulgarian and Georgian courses teach two living alphabets and the first
steps of each language. Answers count in the script or in Latin letters:
Bulgarian in the official transliteration (*dobar den*; *ž*, *č*, *š*, *ă*
also work), Georgian in the national one, where the apostrophe marks an
ejective and counts (*k'ari* "door", *kari* "wind"). Both can be listened to:
a ▶ after the Cyrillic and Georgian words of the lessons and on the 30 and 33
letter cards.

Every course's words (and the Malayalam letters) also have their card under
*Langues* on the home page, with the words to review, beside your own books
of the same language.

**Listening.** In the Malayalam, Egyptian, Sumerian and Akkadian courses a
small ▶ follows the words of the lesson text, the letters of the tables of
signs and the proverbs; a click says the word. Its tooltip gives the reading
when it differs from the transliteration (*Écouter « nefer »*). On the
Malayalam letter cards the ▶ comes with the answer. The voice is synthetic;
for the ancient languages it says the readings teachers use, not the lost
sound of the language. Exercises have no ▶. See [Sounds](sounds.md).

A wrong answer shows the expected one (*Réponse : …*). The answers stay: a lesson reopened
shows them checked, and *Recommencer la leçon* empties it.

## Workbook exercises

Activity **✏️** and the book's name (*Grammar in Use*, *Vocabulary Advanced*…),
in its own group, *Exercices des livres*, after *Langues*, one card per workbook: the exercises of an English
workbook you own, filled in on its own pages (see [Workbook exercises](exercises.md)
to add a book).

**The book's page** lists its units, each with its exercises corrected and
the score (*3/4 · 85 %*). *Continuer : unité 12* opens the first unit not
finished.

**A unit's page** shows its exercises as the book prints them:

- On every dotted line of the page, a field: write in it as in the book. A
  line already filled in is the book's worked example.
- Items without a line (circle the right word, match, rewrite a sentence)
  have their fields under the page, numbered like the items.
- What you type is kept as you go (*Enregistré*): leave and come back later.
- *Corriger l'unité*, at the bottom, corrects every exercise of the unit:
  fields turn green or red; under each exercise, the key, item by item, with
  your answer next to a wrong one, and the exercise's score; the unit's score
  above the buttons.
- *J'avais juste*: the key gives one or two answers, and yours may be good
  too; this marks it right (*noté par toi*). *Annuler* gives the item back to
  the key. Changing the answer and correcting again drops your mark.
- Free exercises (*Over to you*, *Example answers*): the key's example is
  shown; mark yourself *Juste* or *Faux*.
- *Corriger à nouveau* after changes; *Recommencer l'unité* erases the
  unit's answers; *Unité 13 →* goes on.

On a phone the page keeps the size of the book's print and scrolls sideways
inside its frame; a tablet or a computer shows it whole.

## Discover

**🎲 Le labo des probabilités.** Two dice; what is the sum?

1. **Prévoir:** choose the sum you think will come up most often (or *Toutes autant*), and set how many 7s you expect in 100 rolls. Then *Lancer les dés*.
2. **Lancer:** roll once, 10, 100 or 1,000 times, as often as you like. Under the dice:
   - how many times each sum came up;
   - the series of 10 (each *× 10* adds one): how many 7s in each, and how much they differ;
   - the share of 7s after each roll.
3. **Comparer**, from 100 rolls: the 36 ways two dice can land, the six that make 7, the theory (1 in 6, about 16.7 %), the table of every sum, and what you predicted next to what happened. You can keep rolling: the curve gets closer to the 1-in-6 line.
4. **Comprendre:** three sentences on chance, large numbers and dice without memory.
5. **Vérifier:** one question. After three 7s in a row, is a 7 less likely?

**Experiment numbers.** The number at the top (*Expérience n° 4821*) is the
experiment: *Refaire l'expérience n°* with the same number gives exactly the
same rolls. Two children can each predict, roll the same dice, and compare.

**🪙 Pile ou face.** A coin, and its streaks.

1. **Prévoir:** in 100 flips, how many times in a row the same side, at most? And which of two sequences of 6 flips is likelier: six times *face*, a mixed one, or both the same?
2. **Lancer:** flip once, 10, 100 or 1,000 times. Under the coin:
   - the last 100 flips, with streaks of 5 or more circled;
   - after a streak of 3 or more, whether the next flip continued it or broke it;
   - how many streaks of each length;
   - the share of *face*.
3. **Comparer**, from 100 flips:
   - your longest streak against the exact chances (in 100 flips, most often 6);
   - the 64 sequences of 6 flips, each 1 in 64;
   - what followed your streaks, against one in two.
4. **Comprendre**, then **Vérifier:** a made-up list of flips, or a real one: which has a streak of 4?

**🧩 Grilles logiques.** Place the numbers 1 to 4 (5, 6) so that each row and
each column has each one once.

- **Niveau:**
  - 1 is a 4 × 4 grid with some numbers given;
  - 2 to 4 have cages: the numbers in a cage, with its operation, make the number in its corner (*7+*, *2÷*).
- **Writing:** tap a square, then a number of the pad under the grid (⌫ erases). On a computer: arrows, digits, Backspace, and N for **Notes** (small numbers, what the square could be).
- **Règles:** folded on a phone, so that the grid, the pad and the tools fit the screen; tap to read them.
- **Red at once:** a number twice in a row or column, or a full cage that is wrong.
- **Vérifier:** shows which numbers are not the solution's.
- **Indice:** circles a square and says what to look at. Press again (*Explique*) for the reasoning and the number. If a number written is wrong, the hint says so first.
- **Every grid can be solved without guessing.** At the end: the time and the hints used.
- **Grille n°:** the same number at the same level gives the same grid.

Each lab keeps its experiment, and each level its grid, while you go elsewhere and back. Nothing is
saved yet: a new visit starts a new experiment. Details in
[Discover](discover.md).

## Physics

Four labs in the *Physique* group (*Física*, *Physics*), in the same five
steps as Discover: predict, try, compare, understand, check. There are no
experiment numbers: the same settings always give the same result.

**🏀 Lancer une balle.** A ball thrown at 15 m/s.

1. **Prévoir:** the angle that throws farthest (15° to 75°), and a flag where a throw at 30° will land.
2. **Lancer:** set the angle, the speed and the launch height, then *Lancer*. The ball flies on the field, its path stays, and the distance is written where it lands, next to your flag for the predicted throw. Every throw goes in a table: distance, time in the air, highest point.
3. **Comparer**, from 3 throws: the distance for every angle at that speed and height, the formulas, each throw's distance against the formula's, and your predictions.
4. **Comprendre**, then **Vérifier:** one marble dropped from a table, one pushed off at the same moment: which lands first? A multi-flash picture shows both, always at the same height.

**⏱️ Le pendule.** A ball on a string.

1. **Prévoir:** does a heavy ball swing faster than a light one? How much longer is a swing on a string 4 times longer?
2. **Essayer:** set the length, the mass and the release angle; the pendulum swings. *Chronométrer 10 oscillations* adds a line to the table and a point to the chart of time against length.
3. **Comparer**, from 3 measurements: \(T = 2\pi\sqrt{L/g}\), each measurement against it and against the exact period (a little longer at large angles), and your predictions, with your own measurements that differ by the mass alone.
4. **Comprendre**, then **Vérifier:** a child and an adult on the same swing.

**🔍 Les lentilles.** A lit arrow, a lens and a screen.

1. **Prévoir:** a card over the top half of the lens, what does the image lose? The arrow comes closer: where must the screen go?
2. **Essayer:** move the arrow and the screen; the light from the arrow's tip is drawn through the lens, and *Sur l'écran* shows the image, sharp or blurred, with how much light gets through. Choose the focal length (10, 15 or 20 cm), and put the card on. *Noter cette position* once the image is sharp.
3. **Comparer**, from 3 sharp positions with the arrow at different distances: the thin lens equation against your positions, the three rays that find an image, and your predictions.
4. **Comprendre**, then **Vérifier:** can the image in a magnifying glass be caught on a screen?

**💡 Les circuits.** A 6 V battery and identical bulbs.

1. **Prévoir:** two bulbs in series, two in parallel: does each shine more, the same or less than a bulb alone?
2. **Brancher:** six circuits, from one bulb to one plus two in parallel. Bulbs glow by their power; ammeters show the current at several points. Touch a bulb (or press Enter on it) to unscrew it.
3. **Comparer**, once a series and a parallel circuit have been tried: every circuit's bulbs and battery current, the formulas, and your predictions.
4. **Comprendre**, then **Vérifier:** 0.25 A goes into the first bulb in series; how much comes out of the second?

Each lab keeps what you did while you go elsewhere and back; nothing is
saved. Details in [Discover › The physics playground](discover.md#the-physics-playground).

## Astronomy

Four labs in the *Astronomie* group (*Astronomía*, *Astronomy*), in the same
five steps. The drawings are not to scale, and say so.

- **🌓 Les phases de la Lune.** Predict why we see a crescent, and where the full moon is. A slider moves the Moon through the month: seen from above the North Pole, with the Earth's shadow, and seen from the Earth. The shadow only reaches the Moon at full moon: that is an eclipse, not a phase. The check: when a lunar eclipse can happen.
- **🌍 Les saisons.** Predict why summer is warm and when the Earth is closest to the Sun. Choose a date, a latitude and the tilt of the axis: the orbit, the Sun at noon, the day's length, the sunlight of the day, and a year of sunlight. With the axis upright, the seasons go. The check: summer in Spain, winter in Argentina.
- **🌑 Les éclipses.** Predict why there is not an eclipse every month. Follow the Moon a year at a time: its height above the Earth's orbit at each new and full moon, and the eclipses of the year. Without the tilt, one every month. The Moon's distance decides total or annular. The check: why a total eclipse is seen only from a narrow strip.
- **🪐 Les orbites des planètes.** Predict where a planet is fastest and how long a Mars year is. Draw an orbit in twelve slices of equal time; watch Mars seen from the Earth go backwards for a while. The check: why Mars goes backwards.

Details in [Discover › Astronomy](discover.md#astronomy).

## Mathematical curiosities

Five labs in *Curiosités mathématiques* (*Curiosidades matemáticas*,
*Mathematical curiosities*), on fractals and chaos.

- **❄️ Le flocon de Koch.** Predict what happens to the perimeter and the area as the steps go on. Move through the steps and measure the edge with shorter and shorter rulers. The check: a coastline measured with a shorter ruler.
- **🌀 L'ensemble de Mandelbrot.** Predict where z goes for c = −1 and what the edge looks like close up. Tap to zoom (or use the buttons), switch to *suivre* to follow a point and read its values of z. The check: is c = 1 in the set?
- **🎲 Le jeu du chaos.** Predict what random jumps halfway to the corners draw, with a triangle and a square. Play 1 to 10,000 jumps at a time on four shapes. Like the probability labs it has an experiment number. The check: a start far outside.
- **🦋 L'attracteur de Lorenz.** Predict what two runs started a hair apart do, and what ten times more precision buys. Choose the gap and the time; watch the butterfly and the gap growing. The check: forecasting twice as far.
- **🐇 De l'ordre au chaos.** Predict a population's long run at r = 3.2 and 3.9. Move r, read the years, the long run and the bifurcation diagram. The check: r = 3.83.

Details in [Discover › Mathematical curiosities](discover.md#mathematical-curiosities).

## Chemistry and biology labs

Four labs next to the test in *Chimie et biologie*.

- **🧬 Construire des molécules.** Predict the shapes of water and CO₂. Pick a molecule and set each bond single, double or triple until every atom has its number of bonds; then its shape and angle are shown. The check: why water is bent and CO₂ straight.
- **🫛 Les pois de Mendel.** Predict the share of green peas from two Aa parents, and whether three yellow ones make green more likely next. Pick a cross, read its square, breed peas 1 to 1,000 at a time. Like the probability labs it has an experiment number. The comparison gives each cross's chi-square. The check: Aa × aa.
- **🦠 Pourquoi les cellules sont petites.** Predict what happens to surface per volume, and to diffusion time, when a cell grows. Change the size from 1 µm to 1 mm and cut it into smaller cubes. The check: an elephant's cells and a mouse's.
- **🐇 Lièvres et lynx.** Predict which peaks first and what happens in the long run. Choose the starting numbers and run 40 years: the populations over time and as a loop. The check: what hunting lynxes does to the averages.

Details in [Discover › Chemistry and biology](discover.md#chemistry-and-biology).

## Scores

**🏆 Scores** lists every player of the account (in a player's own session,
only that player):

- **Column arithmetic:** results today, in total, and the success rate.
- **QCM:** a second table for players who took tests, with the number of tests, right answers and success rate.

Clicking a name opens that player's progress page. The 🗑️ button deletes a
player and **all** their results, after confirmation; this cannot be undone.
It is not available in a player's own session.

## Language

The dropdown at the top right switches between **Français**, **Español** and
**English** on every screen, including the PDF worksheet and the test
questions. On a first visit the app uses the browser's language if it is one
of these three, French otherwise; the choice is then remembered.

- **Spanish:** formulas use the Spanish notation `sen` and `arcsen`.
- **English:** the column layouts stay the French and Spanish ones taught in Europe. In particular, the division is the bracket layout, not the English long-division layout.

## On a phone or tablet

Luma can be put on the home screen and then opens like an app, full screen,
without the browser's address bar.

- **Android (Chrome):** menu ⋮ › *Install app* (or *Add to Home screen*).
- **iPhone and iPad (Safari):** share button › *Add to Home Screen*.

The icon is named *Luma*. Sign in once in the installed app: on iPhone it
keeps its own sign-in, separate from Safari's. The app still needs the
connection to the server; it does not work offline.

**Updates come by themselves**, in an installed app (phone, or Chrome's
*Install Luma* on a computer) as in a tab left open:

- When the window comes back to the front, and every 15 minutes while it is in front, the app asks the server whether a new version is out.
- If so, on the home page or the list of players, it reloads at once.
- Inside an activity it never interrupts: a bar at the bottom offers *Mettre à jour*, and otherwise the update happens on the next return to the home page.
- A session, test or experiment left open rather than stopped (by going back to the home page) holds the update only for ten minutes after the last tap or key; after that the update and the redraw go through. Vocabulary answers are saved one by one, so only the place in the session is lost.
- Coming back to the home page after a few minutes, it is redrawn from the server: the words due are current, and a newly imported book appears.

## What is stored where

| Where | What |
|---|---|
| The server's database | Accounts and their ways to sign in (passwords only as hashes), sessions, players, every checked arithmetic answer, every finished test and each of its answers, the imported vocabulary, each player's box for every word, every vocabulary answer |
| The browser (cookie) | The session, unreadable by the page's scripts |
| The browser (`localStorage`) | Language, operation and test settings, last player |

Clearing the browser's site data signs out and resets the settings, not the
results. An account's results are the same in every browser where it signs in.
