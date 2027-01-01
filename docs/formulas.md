# Formulas: physical constants and equations

Since 9.6.0 the **Sciences** group has a book of physics, built into the app and open to every account type whose sciences area is open ([Account types and access](access.md)):
*Physique : constantes et équations*. It runs on the vocabulary engine ([Vocabulary](vocabulary.md)): Leitner
boxes, sessions, statistics, *Passer ce mot*. What is new is the grading: a constant's value to three
significant digits, an equation in any equivalent form, typed in LaTeX or on a plain keyboard.

- [The book](#the-book)
- [The cards](#the-cards)
- [Typing a value](#typing-a-value)
- [Typing an equation](#typing-an-equation)
- [How an equation is graded](#how-an-equation-is-graded)
- [Building it: npm run formulas:build](#building-it-npm-run-formulasbuild)
- [Checks](#checks)

## The book

`physics-formulas`, 199 entries, kind `formulas`, term language `zxx` (ISO 639: no linguistic content).

| Lesson | Sections | Entries |
|---|---|---|
| Constantes | Universal; atoms and particles; heat, chemistry, quanta; Earth and sky | 50 constants: CODATA 2022 (NIST), IAU nominal values for the Sun and the Earth |
| Mécanique | Motion, forces, work and energy, rotation, gravitation, oscillations, fluids | 49 equations |
| Chaleur et ondes | Thermodynamics, waves and sound, optics | 32 |
| Électricité et magnétisme | Electrostatics, circuits, magnetism, Maxwell's equations | 35 |
| Physique moderne | Relativity, quanta, nuclei | 19 |
| Géométrie | Shapes; triangles, lines, sums | 14 |

Each entry is named in French, Spanish and English; lesson and section titles follow the interface's language.

## The cards

Two directions, as for a word:

- **Recognise:** the constant with its value (`G = 6.67430×10⁻¹¹ m³ kg⁻¹ s⁻²`) or the equation, drawn by KaTeX;
  *Qu'est-ce que c'est ?* Four names to choose from, or the name typed when it is short (four words at most).
- **Recall** (once recognised twice): the name; *Sa valeur, à trois chiffres significatifs* with the constant's
  symbol and unit around a box, or *Écris l'équation* with its symbols (*Avec : F, m, a*). In multiple choice
  a constant's three wrong options are the same constant with one of its first three digits changed, or its
  power of ten moved by one: another constant's symbol would give the answer away. An equation's are other
  equations of the same section.

A typed answer is drawn under the field as it is typed, so a missing brace shows before **Vérifier**. Buttons
add what a keyboard lacks: λ μ ε ω θ ρ σ τ φ π Δ ∂ ∇ √ ħ · × ² ³ ⁻¹ ₀. After the answer, the book's form is
drawn, whatever form was typed.

## Typing a value

Right when the number has at least three significant digits and agrees with the book's value rounded to three.

| Typed | For *G = 6.67430×10⁻¹¹* |
|---|---|
| `6.67e-11`, `6.67E-11`, `6,67·10⁻¹¹`, `6.67*10^(-11)`, `6.67 x 10^-11`, `6.674\times10^{-11}`, `G = 6.67e-11 m^3 kg^-1 s^-2` | right |
| `6.7e-11` (two digits), `6.68e-11`, `6.675e-11` (rounds to 6.68) | wrong |

A symbol and an equals sign before the number, and a unit after it, are allowed and ignored. Spaces between
digits are too: `299 792 458`. A value shown in full (*c*, *atm*) is right in full, or rounded: `3.00e8`, not `3e8`.

## Typing an equation

LaTeX or plain text, mixed if need be:

| Written | Read as |
|---|---|
| `F=ma`, `F = m*a`, `F = m\cdot a` | the same |
| `v0`, `v_0`, `v_{0}`, `v₀`; `v_rms`, `v_{rms}`; `R_inf`, `R_\infty` | one symbol with its subscript |
| `lambda`, `\lambda`, `λ`; `hbar`, `\hbar`, `ħ`; `epsilon_0`, `\varepsilon_0` | Greek letters |
| `pi`, `\pi`, `π` | the number π |
| `dQ/dt`, `∂Q/∂t`, `\frac{dQ}{dt}`, `\frac{\partial Q}{\partial t}`, `\dot{Q}`; `d^2x/dt^2`, `\ddot{x}` | a derivative, one symbol; ∂ and d are read alike |
| `Delta x`, `\Delta x`, `Δx` | a change, one symbol |
| `div E`, `\nabla\cdot E`, `∇·E`; `curl B`, `\nabla\times B`; `grad`, `lap` | ∇ applied to a symbol, one symbol |
| `sqrt(x)`, `√x`, `\sqrt{x}`, `\sqrt[3]{x}`; `x^2`, `x²`; `sin`, `cos`, `tan`, `exp`, `ln`, `log` (base 10) | as written; `\sin\theta_1` applies to θ₁ |
| `e^(-x)` | Euler's number, unless the book's equation uses *e* as a symbol (the elementary charge) |
| `\vec{F}`, `\mathbf{F}`, `\left(`, `\,` | decoration: dropped |

An expression alone is the right side: `ma` answers *F = ma*. A product without a sign is read both ways:
`1/2mv^2` as ½·m·v² and as 1/(2mv²), `h/mv` as (h/m)·v and as h/(mv); either reading may be the right one.
Symbols are case-sensitive and must be the book's (*p V = n R T*, listed with the question): an unknown symbol
makes the answer wrong.

## How an equation is graded

`shared/vocab/formula.ts`. Both equations are parsed into trees. Then, 24 times, every symbol but one gets a
random value between 0.5 and 2, the book's equation gives the last one (directly when it is solved for it,
otherwise by a change of sign found on a wide grid and halved down), and the answer must hold there to within
10⁻⁷. Each time, that last value is then moved by 17 %, and the answer must stop holding: `F = F` holds
everywhere and is wrong. Points where a side cannot be computed (a square root of a negative number) are
skipped; four good points are needed.

So *F = ma*, *m a = F* and *a = F/m* are right; *F = m/a* is not. *v² = 2gh* is right for *v = √(2gh)*, as the
same relation for positive speeds. A cross product is read as a product: the book has none that this would
make ambiguous.

## Building it: npm run formulas:build

`server/formulas-build.ts` holds the data: each constant as symbol, value as CODATA writes it, unit and three
names; each equation as its LaTeX and three names. The build writes `content/formulas/physics.json`, a
vocabulary file of format 2: a constant's term is `symbol = value\ \mathrm{unit}`, an equation's its LaTeX, and
an equation's note its symbols in order, as LaTeX. The file is read back through the importer's own parser
before it is written. The server imports it at start whenever it changes (its hash in `app_settings`) and
shares it with every account (`server/formulas.ts`). Migration 042 adds the kind `formulas` to `vocab_books`.

## Checks

`npm run check:formulas`:

- the written file is what the build makes now;
- each constant read back, right at three digits (`6.67e-11` and its LaTeX), in full, wrong at two and with a
  digit changed; its box and its three wrong options;
- each equation read, with its symbols; right as its own LaTeX, typed on a plain keyboard with every bracket,
  and with its sides swapped; wrong times 2, squared, plus 1, and as *x = x*;
- 31 spellings people type, right and wrong;
- a session after two right recognitions: every entry asked back, a constant boxed with four options of its own
  symbol, an equation with its symbols.

`tests/e2e/formulas.spec.ts`: the card in *Sciences*, a first card drawn and named in French, and values and
equations answered through the API.
