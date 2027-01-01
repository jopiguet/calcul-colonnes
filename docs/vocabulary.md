# Vocabulary

The *Langues* part of the home page holds one activity per vocabulary book
imported on the server. Each book's chapters are its lessons, its sections the
sections. Words are asked as multiple choice and as written answers, and come
back on a spaced repetition schedule (Leitner boxes).

Two kinds of book are supported:

| Kind | Example | A card shows | and asks |
|---|---|---|---|
| translation | *Spanish 3000 words and phrases* | *la llave* | its meaning: *key* |
| | | *key* | the Spanish: *la llave* |
| translation | *German 3000 words and phrases* | *die Straße* | its meaning: *street* |
| | | *street* | the German: *die Straße* or *die Strasse* |
| translation | *Lernwortschatz* (German–French) | *die Ehre, -n* | its meaning: *l'honneur* or *honneur* |
| | | *l'honneur* | the German: *die Ehre* |
| translation | *Nietzsche: the vocabulary of six works* | *der Abgrund* | its meaning: *abyss* or *gulf* |
| translation | *Arabic 3000 words and phrases* | الأُسبوع *al usbou’* | its meaning: *week* |
| | | *week* | the Arabic: الأُسبوع, الأسبوع or *al usbou’* |
| translation | *Japanese vocabulary for English speakers* | 猫 *neko* | its meaning: *cat* |
| | | *cat* | the Japanese: 猫, ねこ or *neko* |
| definition | *Vocabulary 4000* (English) | *abase* | its definition: *degrade* |
| | | *degrade* | the word: *abase* |
| characters | *Kana and jōyō kanji* | 日 | its meaning, and its reading: *nichi*, ひ |
| | | *day / sun* | the kanji: 日 |

The Characters book is built from the EDRDG dictionaries rather than
extracted from a book, and works with the Japanese word books: see
[Kanji and kana](characters.md).

- [Content and copyright](#content-and-copyright)
- [Importing a book](#importing-a-book)
- [Shelves: several books of one language](#shelves)
- [The file format](#the-file-format)
- [The learning method](#the-learning-method)
- [How answers are graded](#how-answers-are-graded)
- [Code](#code)

## Content and copyright

The app contains **no vocabulary of its own**. The words come from books you
own, and stay in your database:

- **Extraction:** the scripts in `tools/` read your copy of a PDF or EPUB and write a JSON file to `data/`, which is ignored by version control.
- **Storage:** the import puts the entries in your database (SQLite or Neon). They are never part of the project, a build or a release.
- **Access:** keep the app behind its sign-in, with `REGISTRATION=invite` (or `closed`) if the server is reachable from the internet. A book is imported *protected* and in no account type's line: only the owner's account (the first one) sees it, whoever else has an account. The owner opens it to family or friends on the management page (*🛠 Gestion › 🔐 Accès*); a book you wrote or one under an open licence can be marked not protected, and then opened to investors too (see [Account types and access](access.md)).

The tests use nine invented books (`tests/e2e/fixtures/`): 27 Spanish
entries, two German books (5 German–English entries, 10 German–French ones), 5 Arabic ones, 5 cuneiform signs (format 3), 4 Latin words (format 3), 5 Portuguese ones with two drawn pictures (`vocab-pictures/`), 20 English ones, 13 Japanese ones and 17 characters.

## Importing a book

```sh
python3 -m pip install -r tools/requirements.txt   # in .venv: see docs/development.md#setup

# Collins Spanish 3000 words and phrases
python3 tools/vocab-extract.py "Collins Spanish 3000.pdf" > data/vocab-spanish.json

# Collins German 3000 words and phrases: same script, language read from the cover
python3 tools/vocab-extract.py "Collins German 3000.pdf" > data/vocab-german.json

# Collins Arabic 3000 words and phrases: same layout, Arabic rebuilt from its glyphs
python3 tools/vocab-extract.py "Collins Arabic 3000.pdf" > data/vocab-arabic.json

# Vocabulary 4000 (Jeff Kolby)
python3 tools/vocab-extract-4000.py "Vocabulary 4000.pdf" > data/vocab-english.json

# Japanese vocabulary for English speakers, 5000 words (EPUB; no pip install needed)
python3 tools/vocab-extract-japanese.py "Japanese vocabulary.epub" > data/vocab-japanese.json

# Lernwortschatz: a folder (or a zip) of word lists, one Markdown table per section
python3 tools/vocab-extract-lernwortschatz.py Lernwortschatz/ > data/vocab-lernwortschatz.json

# Nietzsche: the cumulative CSV kept by hand
python3 tools/vocab-extract-nietzsche.py nietzsche_vocabulary_cumulative.csv > data/vocab-nietzsche.json

# A picture dictionary: its pairs and pictures, then a vocabulary file with them (see Pictures)
python3 tools/vocab-extract-visual.py "Collins German Visual Dictionary.pdf"
python3 tools/vocab-visual.py data/dictionary_export data/german-visual

npm run check:vocab -- data/vocab-english.json   # optional: every entry can be asked and graded
npm run vocab:import -- data/vocab-spanish.json  # into the database of .env
npm run vocab:import -- data/vocab-german.json
npm run vocab:import -- data/vocab-arabic.json
npm run vocab:import -- data/vocab-english.json
npm run vocab:import -- data/vocab-japanese.json
npm run vocab:import -- data/vocab-lernwortschatz.json
npm run vocab:import -- data/vocab-nietzsche.json
npm run vocab:import -- data/german-visual/vocab.json
```

Each file holds one book, identified by its id (`collins-spanish`,
`collins-german`, `collins-arabic`, `english-4000`, `japanese-5000`,
`lernwortschatz`, `nietzsche`, `german-visual`). Importing a file updates that book only. The
Spanish book keeps the id of its first version, so progress carries over; it
is shown by its title, *3000 words and phrases*.

**Instead of the command,** list the files in `.env`:
`VOCAB_FILE=data/vocab-spanish.json,data/vocab-english.json,data/vocab-japanese.json`. At startup the
server imports each book that is not on it yet, so once.

**The Collins extractor reads the language from the cover** ("german | 3000
words and phrases") and gives the book its id from it: `collins-spanish`,
`collins-german`, `collins-arabic`. A language given as second argument (`es`,
`de`, `ar`) must match the cover.

**An import never overwrites another book by mistake.** It is refused, with
nothing changed, when the file's book id is already on the server:

- **in another language:** for example, a German file labelled `collins-spanish`;
- **or with most of its entries missing:** more than a fifth of the book's entries would disappear while players have progress on some of them.

`npm run vocab:import -- file.json --replace` imports it anyway.

**Importing again** (after a new extraction, or a corrected file) keeps every
player's progress, and the words they skipped, on the entries still there,
wherever they moved. A book that grows (a file added, a section inserted, a
line corrected) loses nothing. An entry of the file is matched to one already
imported, in this order (`matchEntries` in `server/vocab.ts`):

1. the same term and meaning, anywhere in the book;
2. the same term: its meaning was corrected;
3. the same meaning in the same section: its term was corrected.

Entries no longer in the file are removed, with their progress. The report
counts them: `(12 new, 3 corrected, 1 removed)`. The import runs in one
transaction, and takes a second or two for a whole book, on Neon too.

### *Spanish 3000 words and phrases* (Collins)

`tools/vocab-extract.py` reads the layout of the Collins series:

| In the book | In the app |
|---|---|
| Chapter (picture page, "TRANSPORT \| LOS MEDIOS DE TRANSPORTE") | Lesson; the picture's labels become its first section |
| Banner ("CAR \| EL COCHE") | Section, titled in Spanish with the English below |
| Small heading ("VOCABULARY", "INTERIOR") | Group, shown as a hint and used to choose similar wrong options |
| English in the regular font, Spanish in bold below | Entry |

10 lessons, 111 sections, 3,214 entries. It uses fonts and positions only, so
other languages of the same series work too.

### *German 3000 words and phrases* (Collins)

The same script, with the language as second argument (`de`): 10 lessons, 112
sections, 3,206 entries. Two things differ from the Spanish book:

- **Capitals.** Headings are set in small capitals, which lose German's capitalised nouns. A title word takes a capital unless it is a small word of grammar (*und*, *mit*, *dem*, *im*, *für*…): "Probleme mit dem Auto", "Tage, Monate und Jahreszeiten".
- **ß in headings.** The small capitals have no ß, so the book sets it in a smaller size, which the font filter would skip ("fu ball"). A heading line holding such a letter is read again character by character: "Fußball", "Gliederfüßer".

### *Arabic 3000 words and phrases* (Collins)

The same script with `ar`: 10 lessons, 109 sections, 3,014 entries, each with
its transliteration as the reading. The page layout is the series', but the
Arabic needs rebuilding:

- **Order.** The PDF stores Arabic in visual order, left to right on the page, as single glyphs. Each line of a column is read again from its characters, right to left. Numbers and Latin inside it stay left to right.
- **Vowel marks** are separate glyphs placed by position. A mark goes with the letter starting at or just before it on the page, where the glyph ends when read right to left. Two entries out of 3,014 still show a doubled mark.
- **Brackets** come out in either glyph. In reading order they are made to open, then close.
- **Headings:** the Arabic half sits on the heading's line, or on the next one when a long English title ends with "|".
- **Transliteration:** the small Latin lines under each entry. A line ending in "-" goes on without a space.

### *Lernwortschatz* (German–French)

A school book whose word lists are kept as one file per section: a
two-column Markdown table, often with a `.txt` name, as exported for the
quiz apps. The lists grow: add a file or correct a line, and run the two
commands again. `tools/vocab-extract-lernwortschatz.py` reads a folder or a
zip, with the standard library only:

| In the files | In the app |
|---|---|
| A file's name: `…-01-3.txt`; `…-16-1--16-6.txt` | Section 1.3 of lesson 1 (*Kapitel 1*); one section 16.1–16.6. Sorted by number, whatever the prefix. A `titles.txt` beside the lists can name them: `1 = Der Mensch`, `1.3 = Charakter`. |
| The header (`Deutsch`, `German`, `Allemand` / `Français`) | Which column is the German: some lists put the French first |
| A row | An entry, German studied, French meanings |
| `## Prépositions` inside a file | The group of the words under it (wrong options come from the group) |
| A sentence (ending in . ! ?, or a lower-case phrase of four words or more) | An entry of its own, in the group *Beispiele* |
| `(1)`, `(2)` after a word (paired synonyms) | Dropped. Two words with the same meaning are both right when it is asked. |
| `an/sehen` (separable verb) | `an\|sehen`: the app reads `/` as a choice. The bar is not typed. |
| `patient, patiente`; `1. cher ; 2. gentil` | `patient / patiente`, `cher / gentil`: either is right |
| A legend line ("Abréviations : A = accusatif…") | Skipped |

The plural (`die Ehre, -n`, `der Plan, ¨e`, `der Charakter, die Charaktere`)
and the forms of a verb (`finden, findet, fand, hat gefunden`) stay on the
card, as in the book. In a written answer the word alone is right: see
[German answers](#how-answers-are-graded).

The first lists given (26 files) make 10 lessons, 26 sections, 2,086 entries,
431 of them example sentences.

### *Nietzsche: the vocabulary of six works* (German–English)

A list kept by hand, as a CSV (the spreadsheet beside it has the same rows;
the CSV is read, by its column names). `tools/vocab-extract-nietzsche.py`:

| Column | In the app |
|---|---|
| *Topic* ("4. Psychology, drives and character") | Lesson, in the topics' order, without the number |
| *Grammatical / lexical type* | Section: nouns by gender (*Maskulina (der)*, *Feminina (die)*, *Neutra (das)*), *Verben*, *Adjektive und Adverbien*, *Wendungen*. Nouns of one gender together make the article what is learnt; sections do not move as rows are added. |
| *German*, *English equivalent(s)* | The entry; English synonyms separated by ";" written with "/" |
| *Study note*, *Exact-form occurrences*, *Corpus example / fragment* | The note shown after the answer: the study note when it is not the list's standard caution, how often the word occurs, then the fragment, cut at whole words |

687 rows: 12 lessons, 42 sections. The book carries a credit line saying what
the list is.

**Lemmas and frequencies.** `tools/vocab-lemmatize-nietzsche.py` (spaCy's
`de_core_news_sm`, pandas) adds columns to the list: each headword's lemmas
and parts of speech, and how often they occur in the six works, read from
their Project Gutenberg EPUBs (`pg7202` to `pg7207`) in a corpus folder. Single
words are counted by lemma and part of speech, phrases as runs of lemmas. Its
caveat stands in the output: a model's lemmas, to be checked by hand for
ambiguous, historical and poetic forms. It also writes the whole corpus's
lemma table.

```sh
python3 -m spacy download de_core_news_sm
python3 tools/vocab-lemmatize-nietzsche.py --vocab data/nietzsche_vocabulary.csv \
  --corpus-dir data/nietzsche-corpus --output-dir data/nietzsche-lemmas
```

### *Vocabulary 4000*

`tools/vocab-extract-4000.py`:

| In the book | In the app |
|---|---|
| *The Words*: a letter (A, B…) | Lesson, cut into sections of about 25 words named after their first and last word ("abase – abode") |
| A word in bold and its definition | Entry; a definition that wraps is joined |
| The quizzes between the words | Skipped |
| *Word Analysis*: prefixes, roots, suffixes | One lesson, three sections, each its own group (prefixes are compared with prefixes). The example ("corporeal" for *corp*) is shown after each answer. "ad—also ac, af" accepts any of them. |
| *Idiom & Usage* (grammar, sentence-correction drills) | Not read: explanations and drills, not words to learn |

27 lessons, 174 sections, 4,150 entries (3,929 words, 221 word parts). The
book is marked `alphabetical`: the letters are only a way to find a word, not
an order to learn in.

### *Japanese vocabulary for English speakers — 5000 words*

`tools/vocab-extract-japanese.py` reads the EPUB (T&P Books), with the
standard library only:

| In the book | In the app |
|---|---|
| Chapter ("FOOD. NUTRICION") | Lesson ("Food. Nutricion") |
| Numbered heading ("35. Food") | Section ("Food") |
| English, Japanese, rōmaji | Entry: the Japanese is the term, the English its meaning, the rōmaji its reading |
| "digit, figure", "to reserve, to book" | "digit / figure": either is accepted. Commas in brackets ("to order (meal, etc.)") stay. |
| "(vt)", "(adj)", "(fam.)" | Kept: they tell apart *Hello! (fam.)* and *Hello! (form.)*, and are optional in an answer |
| Blank lines between small groups of words | Not kept: sections (3 to 80 words) are enough for the wrong options |

22 lessons, 155 sections, 5,087 entries. Some English words appear in several
themes (*to pay* in shopping and in banking); each is its own entry.

**The rōmaji** is shown in italics under the Japanese, on the card and under
each option of a multiple-choice answer: the book is for learners who do not
read kana yet. The *Rōmaji* setting of the book's page can hold it back until
the answer (*Après la réponse*), to practise reading kana, or never show it
(*Jamais*). See [The reading in Latin letters](#the-reading-in-latin-letters). When the Japanese is to be written, any of these is right:

| Typed | For 学校 (*gakkō*) |
|---|---|
| Kanji or kana, as printed | 学校 |
| Kana for its sound | がっこう, ガッコウ |
| Rōmaji, long vowels marked or not | *gakkō*, *gakko*, *gakkou* |

The app has no Japanese font of its own: Japanese text is marked `lang="ja"`
and uses the system's Japanese fonts (Hiragino on Apple devices, Yu Gothic on
Windows, Noto Sans CJK on Android and Linux), so kanji take their Japanese
forms.

## Sound books

A book of kind `sounds` asks for a recording instead of a word: the bird
books (`npm run birds:fetch`), or any recordings with their names. Each entry
has an `"audio"` file beside the vocabulary file; the recording is the
question, the name the answer, and a call (`"group": "call"`) waits for the
song of the same bird. Everything about them is in [Birds](birds.md).

## Pictures

A picture dictionary gives each word a picture: a scene with its words under
it, or a diagram whose parts are numbered (*1. rotor*, *2. blade*). An entry
names its picture with `image`, a path relative to the vocabulary file, and
its number on a diagram with `part`.

**From the book's PDF, in two steps.** `tools/vocab-extract-visual.py`
(PyMuPDF) reads the PDF: each picture as it is placed on the page, and the
English line followed by its German line under it; a numbered label above a
page's first picture (*7. tail*) continues the previous page's diagram. It
writes `vocabulary.json` (`[{"english", "german", "image", "page"}]`) and
`images/`. `tools/vocab-visual.py` turns that into a vocabulary file with its
pictures:

```sh
python3 tools/vocab-extract-visual.py "Collins German Visual Dictionary.pdf"    # → data/dictionary_export/
python3 tools/vocab-visual.py data/dictionary_export data/german-visual
python3 tools/vocab-visual.py data/dictionary_export data/german-visual --chapters data/visual-chapters.json
npm run vocab:import -- data/german-visual/vocab.json
```

`--scale` (default 2) sets the size the pictures are rendered at.

- **Words:** the German is the term, the English the meaning (`--term`, `--meaning` for another pair). `1. rotor` becomes `rotor`, part 1. The plural marks (`mpl`, `fpl`, `ntpl`) and ® are taken off. Running text caught as pairs (the book's culture notes: long lines, or English on the German side) is left out, and counted.
- **Lessons:** one per chapter with `--chapters` (`{"13": "Colours", "40": "Transport"}`, by first page), otherwise one per 25 pages (`--pages`). **Sections:** pages put together, about 12 words each (`--words`), titled by their pages (*p. 47–49*).
- **Pictures:** copied once each into `data/german-visual/images/`. With Pillow installed (`python3 -m pip install pillow`), shrunk to 640 pixels wide (`--max-width`) and saved as WebP: a few dozen kilobytes each, instead of a few hundred.
- **Book:** `german-visual`, *German visual dictionary*; `--id`, `--title`, `--credit` to change them.

Both the extraction and the converted folder are the book's content: keep
them in `data/`, never in the project.

**At the import,** `vocab:import` (and `VOCAB_FILE`) reads each picture beside
the file, checks its type by its first bytes, whatever its name, and stores it
once in the database, by its SHA-256: a scene shown by twelve words, or the
same picture under two names, is stored once. A missing picture, one outside
the file's folder, over 2 MB or not a picture stops the import, naming it.
Importing again stores only the pictures not yet there, and pictures that no
entry shows any more are removed. The report ends with the count of the new
ones: `…, 640 pictures stored`.

**On the cards:**

- **The meaning shown** (*rotor*, the word asked): the picture above it, with the part's number in its corner (*n° 1*).
- **The word shown** (*der Rotor*, the meaning asked): no picture before the answer, which it would give away; the picture with the answer.
- **Images › L'image seule**, on the book's page: when the picture says which word (it is the entry's own, or a numbered part), the meaning is hidden until the answer: *Qu'est-ce que c'est, en allemand ?* A scene shared by several words is always shown with its meaning.

The pictures are served by `GET /api/vocab/images/:sha256`, to an account that
may see a book showing them (the owner, or an account whose type the book is open to),
with a year's cache: a picture's address changes with its bytes.

## Shelves

A language with two books or more (German: Collins, Lernwortschatz and
Nietzsche) has one **shelf**: one card on the home page (*📚 Vocabulaire
allemand*), and a page of its own. Nothing to set up: the books are grouped by
the language studied (`book.term`). The Characters book stays apart.

| On the shelf's page | |
|---|---|
| *Réviser maintenant*, *Apprendre dans les livres cochés*, *Réviser tout le vocabulaire* | Sessions across the books ticked (`GET /api/vocab/session?kind=books&books=3,7,9`). Each card says which book its word comes from, and its wrong options come from that book. |
| *Livres des séances* | Each book with its progress: a box to take it in or out of the sessions, *Ouvrir* to open it on its own page (lessons, word lists, statistics) |
| *Nouveaux mots* | *Au hasard* across the books, or *Livre après livre* |
| *Sur l'accueil* | *Regroupés* (default): one card for the shelf. *Séparés*: each book its own card, as before. |

A book of a shelf links to its shelf's page (*📚 Vocabulaire allemand : les 3
livres*), so the shelf is one tap away when the books are apart too. The
choices are remembered in the browser (`localStorage`), per shelf.

A book the player's account hides is not on the shelf; a shelf left with one
book is shown as that book.

## Listing and exporting

Every book the database holds can be listed and written back out as a
[format-3](#format-3) file, the format `vocab:import` reads: importing an
export gives the same book, lessons, sections, entries, translations and
format-3 fields (type, gender, genitive, principal parts, forms, readings,
functions) included. A player's progress is not exported.

```bash
npm run vocab:export -- --list                          # id, kind, languages, words, protected or open, title
npm run vocab:export -- course-malayalam test-german    # data/export/<id>.json
npm run vocab:export -- --all --out data/export         # every book
npm run vocab:export -- course-malayalam --images       # with its pictures, data/export/images/<hash>.<ext>
```

Without `--images`, an entry with a picture keeps its words and loses the
picture, so the file imports on its own; with it, the pictures are written
beside the files and named in the entries (`"image":
"images/<sha-256>.png"`, with `"part"`).

In the app, only the owner can export, on its management page (*🛠 Gestion ›
📤 Exports*): every book with its word count and a
*⬇️ JSON* link (`GET /api/admin/books/<id>/export`, a file named
`<book id>.json`), and every book in one file (`GET /api/admin/vocab-export`,
`{ "exported", "books": [file, …] }`, `vocabulary-<date>.json`). Both leave
pictures out; other accounts get 403, and book pages have no export. The
language courses' books (`course-<id>`, `course-<id>-letters`) are exported
like any other.

## The file format

Format 2, one book per file:

```json
{
  "format": 2,
  "book": {
    "id": "english-4000",
    "title": "Vocabulary 4000",
    "kind": "definition",
    "term": "en",
    "meaning": "en"
  },
  "lessons": [
    {
      "title": "A",
      "sections": [
        {
          "title": "abase – abode",
          "entries": [
            { "term": "abase", "meaning": "degrade" },
            { "term": "ab", "meaning": "from", "note": "aberration" }
          ]
        }
      ]
    }
  ]
}
```

| Field | |
|---|---|
| `book.id` | Lower-case letters, digits and `-`. Importing a file with the same id updates that book. |
| `book.title` | Shown under the book's name ("Vocabulary 4000") |
| `book.kind` | `translation` (meaning in another language), `definition` (meaning explained in the same language), `characters` (kana and kanji, see [Kanji and kana](characters.md)), `sounds` (recordings, see [Birds](birds.md)) or `formulas` (constants and equations, term language `zxx`, see [Formulas](formulas.md)) |
| `book.term`, `book.meaning` | Language codes: the language studied, and the language of the meanings |
| `book.credit` | Optional: where the content comes from, shown under the book's title (a licence's attribution) |
| `book.order` | Optional. `book` (default): the order means something (Collins: by theme). `alphabetical`: a word list; new words then come at random by default, and wrong options are not taken from the alphabetical neighbours. |
| `title`, `subtitle` | Of a lesson or a section. The subtitle is optional: the title in the other language, for example. |
| `term`, `meaning` | As printed: alternatives with `/`, optional parts in brackets, `...` for an open end |
| `group` | Optional heading inside the section |
| `note` | Optional example or remark, shown after the answer |
| `feminine` | Optional: a feminine noun taking *el* (`el agua`), shown as *f* |
| `reading` | Optional: how the term reads when its script does not say it, in Latin letters (Japanese rōmaji: `"gachō"` for ガチョウ). Shown with the term, and accepted as an answer. |
| `readings` | Optional, Characters book: a kanji's readings, on'yomi in katakana then kun'yomi in hiragana, okurigana in brackets: `"ニチ / ジツ / ひ / か"`. Asked as a third direction; any one is a right answer. |
| `translations` | Optional: the meaning in other interface languages, `{"fr": "jour / soleil", "es": "día / sol"}`. Used when the interface is in that language. |
| `type`, `readings` (a list), `functions` | Format 3 only: see [Format 3](#format-3). |
| `image` | Optional: a picture, as a path relative to the file (`"images/page_0047_image_01.png"`): PNG, JPEG, WebP or GIF, at most 2 MB. See [Pictures](#pictures). |
| `part` | Optional, with `image`: the word's number on the picture, a labelled diagram (`1` for *1. rotor*). |

### Format 3

For languages where an entry is more than a word and its meaning: a
cuneiform sign that reads *an* or *diĝir*, *ilum* in Akkadian, and also
stands silent before a god's name; a Latin noun learnt with its gender and
genitive, a verb with its principal parts. Format 3 is format 2 with more
fields on an entry, and **only known fields**: a misspelt one (`"genders"`)
is refused, naming it, instead of being dropped. An older server refuses a
format-3 file (*"format" must be 1 or 2*) instead of losing them, and a
format-2 file that uses them is refused too, saying so.

```json
{
  "format": 3,
  "book": { "id": "cuneiform-signs", "title": "Cuneiform: Essential Signs",
            "kind": "translation", "term": "sux", "meaning": "en" },
  "lessons": [{ "title": "The world around us", "sections": [{ "title": "Sky, earth and nature", "entries": [
    { "term": "𒀭", "meaning": "heaven; sky; god", "reading": "an",
      "type": "sign",
      "readings": [
        { "value": "an", "language": "sux" },
        { "value": "diĝir", "language": "sux" },
        { "value": "ilum", "language": "akk", "note": "the word for god" }
      ],
      "functions": ["logogram", "determinative"],
      "note": "Also a silent divine determinative." }
  ] }] }]
}
```

| Field | |
|---|---|
| `type` | Optional: what the entry is, a short label (`sign`, `word`, `phrase`, `compound`). Shown after the answer. |
| `readings` | Optional: a list of readings, each `{"value", "language", "note"}` or just `"an"`. One reading per value (`"an; diĝir"` is refused: two values). `language` is a code (`sux`, `akk`, `egy`) or an English name (`sumerian`); the app names the ones it knows in the interface's language and shows the others as written. At most 20. |
| `functions` | Optional: what it does in writing, short labels (`logogram`, `syllabogram`, `determinative`, `phonetic complement`), at most 8. |
| `gender` | Optional: a noun's gender, a short label (`masculine`, `feminine`, `neuter`, `common`). |
| `genitive` | Optional: a noun's genitive singular (`hominis`). |
| `principal_parts` | Optional: a verb's principal parts, 1 to 6, in the dictionary's order (`["habeo", "habere", "habui", "habitum"]`). |
| `forms` | Optional: any other form to show, at most 12: `[{"label": "plural", "value": "homines"}]`. |

A Latin entry:

```json
{ "term": "homo", "meaning": "human being; person; man",
  "type": "noun", "gender": "masculine", "genitive": "hominis",
  "note": "Third declension; plural homines." }
```

The term is still the one answer for the word: *habere* for *to have*, not
*habeo*. The other forms are shown, not asked.

**Every reading is an answer.** `reading` is what is shown under the sign;
the readings of the list it lacks are added to it, so *an*, *diĝir* and
*ilum* are each right when the sign is asked, typed as for any reading:
case ignored, *digir* right for *diĝir* (see [How answers are
graded](#how-answers-are-graded)). Without `reading`, the list's values make
it (`an; diĝir; ilum`).

**After the answer** the card shows the type, gender and functions as tags
(*nom*, *masculin*; *signe*, *logogramme*, *déterminatif*: the usual labels
are translated, others shown as written), then the forms (*Génitif hominis*,
*Temps primitifs habeo · habere · habui · habitum*), then the readings by language (*Sumérien an · diĝir*, *Akkadien ilum
(the word for god)*), then the note.

A string `readings` is still a kanji's readings (`"ニチ / ジツ"`), in format 3
as in format 2.

Files in format 1, written by version 4.2 for the Collins book (titles and
entries as `{ "en", "es" }`), are still read, as the book `collins-spanish`.

A file you write by hand works the same way: a class list of words, a list of
German verbs. `shared/vocab/format.ts` validates it and reports the place of
the first problem.

## The learning method

**Two directions per entry.** Each one has its own box:

| Card | Shown | Asked |
|---|---|---|
| Recognise | the term: *la llave*, *abase* | its meaning: *key*, *degrade* |
| Recall | the meaning | the term |

Recall starts once recognition has reached box 2: producing a word comes
after recognising it.

**Leitner boxes.** A right answer moves the card up one box, and the wait
before its next review grows:

| Box | 1 | 2 | 3 | 4 | 5 | 6 |
|---|---|---|---|---|---|---|
| Next review | 10 min | 1 day | 3 days | 7 days | 16 days | 35 days |

A wrong answer sends the card back to box 1. It is also asked again at the end
of the same session, once. A word is *known* when both its cards are in box 4
or above, and *mastered* when both are in box 6.

**Answering ahead of time.** A card answered right before its review is due
stays in its box, with its date unchanged. This covers reviewing early and the
repeat of a mistake in the same session: being right a few minutes after
seeing the answer says little about memory, and practising a lot on one
evening must not push words to 35 days. A wrong answer ahead of time still
sends the card back to box 1, since that is real information.

**Sessions.** 15, 30 or 50 cards (*Cartes par séance*). Three kinds, each on a
section, a whole lesson or the whole book:

| Session | Button | Cards |
|---|---|---|
| Learn | *Apprendre*, *Continuer* (section); *Apprendre la leçon*; *Apprendre dans tout le livre* (*… au hasard …* in random order) | New entries, at most 8, at random or in the book's order (*Nouveaux mots*): their room is kept first. The rest: 1. cards due, oldest first; 2. recall cards that just became available. However many reviews are due, a learning session brings new entries while there are any. |
| Review | *Réviser* (section); *Réviser la leçon*; *Réviser tout le vocabulaire* | Only cards already started, due or not: those due first, then the weakest (lowest box), then those unseen for the longest time. No new entries. |
| Difficult words | *🎯 Mots difficiles (n)* on a book's page or a shelf, once a word has been missed | The cards answered wrong most often, as many as *Cartes par séance*: the most missed first, then the lowest box; due or not, never a new word. A card's wrong answers are counted since its first answer (`wrong_count`), so a word once hard stays in the list until others pass it. Answers move the boxes as in any session. |
| Due | *Réviser maintenant* | Only the cards due, across the whole book |

**New words at random or in order.** The *Nouveaux mots* setting, per book:
*Au hasard* draws the new words at random among those not started; *Dans
l'ordre du livre* takes them in order: lesson, section and place in the section,
as the book has them (also after a book has been updated with new sections). The default is random for an
alphabetical book (*Vocabulary 4000*: learning all the *a* words first makes
no sense) and the book's order otherwise (Collins: by theme). With *Apprendre
au hasard dans tout le livre*, a session draws its new words from the whole
4,000-word list.

The cards chosen are then shuffled together. *Due* is the daily routine, and
the home page shows how many words are due in each book; *Review* is for going
over a chapter before a test, or over everything learnt so far.

**Statistics.** *📊 Statistiques* on a book's page: words by status and per
lesson, answers over the last 30 days, the reviews coming in the next 14 days,
cards per box, the share right by kind of question, written answers by
verdict, and the hardest words. Computed by `shared/vocab/stats.ts` from the
player's boxes and answers; days end at the browser's midnight (`tz` in the
request). See the [user guide](user-guide.md#vocabulary).

**Which words are where.** Under *Où en sont les mots*, *acquis*, *connus* and *en cours* are
buttons: one lists the words at that level, the most missed first (*2 × manqué*). Each column of
*Cartes par boîte* does the same for the cards in that box and direction. Touching it again hides
the list. The words come once per page from `GET /api/vocab/books/:id/words` ([API](api.md)).

**Multiple choice or written.** The *Questions* setting:

| Setting | Asks |
|---|---|
| *Mélangé* (default) | Multiple choice in boxes 1–2, written from box 3: recognition first, then production |
| *Choix multiples* | Always multiple choice |
| *Écrit* | Written whenever possible |

Some answers are always multiple choice, whatever the setting:

- **A definition** (the recognise card of a definition book): it cannot be typed exactly. The word itself is written.
- **An answer of more than four words** (a whole phrase): typing it exactly would test typing more than vocabulary. That is 112 of the 3,214 Spanish entries.

**Wrong options** come from the same group, then the same section, then the
same lesson, preferring answers of similar length. In an alphabetical book,
neighbouring words look alike (*abase*, *abash*, *abate*) without being related,
so the wrong options come from the whole book instead, except within a group
(prefixes with prefixes). They never read like the
right answer or like each other. An entry with the same prompt is never
offered as a wrong option: *large* is the meaning of both *macro* and *magn*,
so neither is a wrong option for the other.

## Skipping words

A player can skip a word from a lesson's word list (*📖 Voir les mots*,
`GET /api/vocab/lessons/:id/words`), a whole section there (*Passer toute la
section*, *Tout remettre*: `PUT /api/vocab/skips` with `entryIds`), or a word
from its card once answered (*Passer ce mot*: it leaves the session too). This
is how homework is followed: the sections not asked for are skipped, and put
back the week they are. A skipped word:

- **never comes up in a session:** learning, reviewing or due, whatever its boxes say (`VocabStore.session` leaves it out; it can still be a wrong option for another word);
- **is counted apart:** `skipped` in each section's progress, not `new`, and its cards are never due;
- **keeps its boxes:** *Remettre* (`PUT /api/vocab/skips` with `skipped: false`) brings it back where it was.

Skips are stored per player in `vocab_skips` and deleted with the player, or
with the entry when an import removes it.

## Letters to type

Under a written answer's field, buttons type the letters a keyboard lacks where the cursor is:

- **The language's own:** *á ñ ¿* in Spanish, *ä ß* in German, *é œ* in French, the Arabic,
  Hebrew, Persian or Greek alphabet, *ꜣ ꜥ ḥ* in Egyptian, *ĝ ₂* in Sumerian (`LETTERS` in
  `src/vocab.ts`).
- **Those of the book's answers** (since 9.3.0): every Latin or modifier letter the book's
  answers in that direction use that a French, Swiss, Spanish or German keyboard does not type,
  directly or with a dead key: *ł* in Inuktitut, *š ž č* in Bulgarian or Georgian, *ā ṣ ʿ* in
  Arabic or Aramaic, *ṁ ṟ* in Malayalam, *þ* in the runes. Taken from the whole book, never from
  the word asked, so they give nothing away; at most 24, the most used. The server sends them
  with each written card (`letters`, `shared/vocab/letters.ts`), kept ten minutes per book and
  direction, and emptied by an import.

A letter typed plainly is still accepted in most of these languages (*l* for *ł*: "accent",
counted right, with the spelling shown); the buttons are for typing it exactly.

## How answers are graded

The grading is in `shared/vocab/grade.ts`. The server's verdict is what is
recorded. Case, punctuation (`¿ ? ¡ ! . ,`, and `。 、 ！ ？` in Japanese) and
spacing are ignored.

| Verdict | When | Counts as |
|---|---|---|
| right | Exact | right |
| accent | Right letters, missing or wrong accent or tilde (*el lapiz*, *el nino*, *eclat*) | right, with the spelling shown |
| typo | One letter off, in a word of at least 5 letters | right, with the spelling shown |
| article | Spanish, Portuguese or German: right word, missing or wrong article (*lápiz*, *la lápiz*; *Straße*, *der Straße*) | **wrong**: the gender is part of the word |
| other | The word's other side: its sound (its reading in Latin letters, a kanji's readings) where its meaning is asked; its meaning in another of the book's languages (*sledge* for a French question); its meaning where a kanji's readings are asked | **not graded, not recorded**: a warning (*⚠ C'est sa prononciation…*), what was typed stays in the field, and the same card is answered again |
| wrong | Anything else | wrong |

In English and French answers (the language of the meanings) the article is
optional: *key*, *the key*; *patience*, *la patience*; *honneur*, *l'honneur*.

**Another entry with the same prompt is right too.** If the answer is wrong
for this entry but right for another entry of the book with exactly the same
prompt, it counts as right: *macro* for "large" when the card is *magn*, or one
of two Spanish words with the same English meaning.

**What the books' notation accepts:**

| Printed | Accepted |
|---|---|
| `el amigo / la amiga` | either, or both as printed |
| `Buenas tardes / noches.` | *buenas tardes*, *buenas noches* |
| `Este / Esta es mi...` | *este es mi*, *esta es mi* (a short first side that is a form of the next word) |
| `el jugador / la jugadora de baloncesto` | *el jugador de baloncesto*, *la jugadora de baloncesto* (a short side whose words are forms of the other's first words, word by word: the same word, another article, another form) |
| `der / die Büroangestellte` | *der Büroangestellte*, *die Büroangestellte* |
| `becoming / process of coming-to-be` | *becoming*, *process of coming-to-be* (a short first side that is another word: an answer of its own) |
| `lord; ruler` | *lord*, *ruler*, or both |
| `son, boy` | *son*, *boy*, or both in any order (a list: each side of four words at most; not a sentence with a stop or a question mark, not a phrase opened by *yes*, *no*, *well* and the like, *yes, of course*; not in German answers, where a comma joins a word's forms or the objects of one verb) |
| `to take his/her pulse` | *to take his pulse*, *to take her pulse* |
| `step-/half-brother` | *step-brother*, *half-brother* |
| `ad / ac / af` | any of them |
| `¿Cómo está (él / ella)?` | with or without the bracketed part |
| `embarcar(se)` | *embarcar*, *embarcarse* |

In English answers, *the*, *a*, *an* and *to* are optional: *key*, *the key*;
*walk*, *to walk*.

**English contractions count as written out,** either way round: *I'm* and
*I am*, *don't* and *do not*, *won't* and *will not*, *can't*, *cannot* and
*can not*, *they're*, *we've*, *she'll*, *let's*. *'d* reads *would*, and *'s*
reads *is* after a pronoun (*it's*, *that's*, *there's*); *John's* stays a
possessive.

**Arabic answers** are written in Arabic script or in the book's
transliteration, which is the entry's reading.

| Typed | Verdict |
|---|---|
| The word as printed, or without any vowel marks (الأُسبوع, الأسبوع) | right |
| The transliteration; case, spaces, hyphens, apostrophes and long-vowel spellings ignored (*al usbou’*, *al-usbu*, *daqiqa* for *daqeeqa*) | right |
| Another alef, alif maqsura for ya, ta marbuta for ha (الاسبوع, دقيقه) | accent: right, spelling shown |
| The article ال (*al*) left out or added (أسبوع, *usbou*) | typo: right, spelling shown |
| One letter off, in a word of at least 5 letters | typo |
| Anything else | wrong |

Arabic is shown right to left, in the system's Arabic font and a larger size,
with the transliteration under the word. As in Japanese, the transliteration
can wait until the answer (*Transcription › Après la réponse*).

**Chinese, Sumerian and Egyptian answers** are written in their script or by
the entry's `reading`: pinyin (*rén*, *ren*, *ren2*), a cuneiform sign's
reading (*sag*), an Egyptological transliteration (*ꜥnḫ*, *'nh*, *anh*).
Tones and diacritics do not count; in Egyptian, ꜣ may be typed *3* or *a* and
ꜥ *'*, *a* or left out. A cuneiform or hieroglyph entry without a reading is
asked as a choice only, since few keyboards type the signs. The signs are
shown large, under them their reading (which, as in Arabic, can wait until the
answer), in the Noto Sans Cuneiform and Noto Sans Egyptian Hieroglyphs fonts,
which the browser fetches only for a page that shows a sign.

**Any other language** imports (a two- or three-letter code) and is graded as
plain text, with the English rules. Grading a new language properly means
`AnswerLang`, `answerLangOf` and `ARTICLES` in `shared/vocab/grade.ts`, its
name in `LANGUAGE_NAMES` (`src/vocab-i18n.ts`), and, for a script language,
`SCRIPT_LANGS`. Known codes: `en`, `fr`, `es`, `de`, `pt` (articles), `sw`,
`ja`, `ar`, `zh`, `sux` (Sumerian, cuneiform), `egy` (Egyptian, hieroglyphs).

**German answers.** Capitals are not checked: nouns take one, but a phone
keyboard may not. *ß* may be written *ss*, as in Switzerland, and *ä*, *ö*, *ü*
as *ae*, *oe*, *ue*: both are right. A plain vowel for an umlaut (*die Kuche*)
counts as an accent slip: right, with the spelling shown. The articles are
*der*, *die*, *das* and their cases, and *ein*, *eine* and theirs. Buttons
under the field add *ä ö ü ß Ä Ö Ü* (and *é è ê à â ç ô î û ù œ* for French
answers).

A word printed with what a school book adds to it is right on its own
(`germanHeads` in `shared/vocab/grade.ts`):

| Printed | Right |
|---|---|
| `die Ehre, -n`, `der Plan, ¨e`, `der Gedanke, -ns, -n`, `der Charakter, die Charaktere` | *die Ehre*, *der Plan*, *der Gedanke*, *der Charakter* (*Ehre*: article) |
| `finden, findet, fand, hat gefunden`; `will, wollte, hat gewollt` | *finden*; *will* |
| `der Täter, - / die Täterin` | *der Täter*, *die Täterin* |
| `gelingen, gelingt, gelang, ist gelungen + D`; `diskutieren über + A` | *gelingen*; *diskutieren über* (the case is not typed) |
| `(sich) an\|sehen (sieht … an, sah … an, hat angesehen)` | *ansehen*, *sich ansehen* |

Typed out in full, as printed, is right too. Such a word is asked in writing
when the word alone has four words or fewer, whatever the length of its forms.

**Japanese answers** (`shared/vocab/grade.ts`, `shared/vocab/kana.ts`):

| Typed | Verdict |
|---|---|
| The term as printed, full-width or half-width (`ＣＤ`, `CD`) | right |
| Without a bracketed reading: *CD* for `CD（シーディー）` | right |
| Kana, read as rōmaji: ねこ for 猫 (*neko*) | right |
| Rōmaji: case, spaces, hyphens, long-vowel marks and spellings ignored (*tōkyō*, *tokyo*, *toukyou*; *shimbun*, *shinbun*) | right |
| Rōmaji one letter off, in a word of at least 5 letters (*konichiwa*) | typo |
| Anything else | wrong |

Kana is compared by its sound, so は is *ha*: こんにちは typed in kana is right
as printed, while *konnichiha* is a typo for *konnichiwa*.

A multiple-choice answer is compared with the option as printed.

`npm run check:vocab` runs 128 grading cases (21 of them Japanese, 16 Arabic, 17 Chinese, Sumerian and Egyptian, 24 German, 8 French, 4 Portuguese), the
scheduling rules, the three kinds of session, the rules of definition books,
the rōmaji on Japanese cards, and imports of a list that evolves (a section
inserted, a meaning and a term corrected, a section dropped: progress and
skips stay with the words). With a file, it also
checks that every entry is accepted when typed as printed, in both
directions.

## Code

| File | Role |
|---|---|
| `tools/vocab-extract.py` | Collins PDF → JSON |
| `tools/vocab-extract-4000.py` | *Vocabulary 4000* PDF → JSON |
| `tools/vocab-extract-japanese.py` | Japanese EPUB → JSON |
| `tools/vocab-extract-lernwortschatz.py` | *Lernwortschatz* word lists (Markdown tables) → JSON |
| `tools/vocab-extract-nietzsche.py` | Nietzsche CSV → JSON |
| `tools/vocab-lemmatize-nietzsche.py` | The Nietzsche list's lemmas and corpus frequencies, as new columns |
| `tools/vocab-extract-visual.py` | A picture dictionary's PDF → its pairs and pictures |
| `tools/vocab-visual.py` | A picture dictionary's extraction → JSON and its pictures |
| `shared/vocab/format.ts` | File formats 1 and 2, and their validation |
| `shared/vocab/grade.ts` | Grading of written answers |
| `shared/vocab/kana.ts` | Kana → rōmaji, for Japanese answers typed in kana |
| `shared/vocab/stats.ts` | A player's statistics on a book, from their boxes and answers |
| `shared/vocab/schedule.ts` | Boxes, intervals, how a card is asked |
| `shared/vocab/session.ts` | Choice of cards and wrong options; sides of a card by book kind |
| `server/vocab.ts` | Storage, import, sessions, answers; the `/api/vocab` routes |
| `server/vocab-import.ts` | `npm run vocab:import`; reads the pictures beside the file |
| `server/vocab-export.ts` | `npm run vocab:export`: lists the books, writes them as format-3 files (`VocabStore.exportBook`) |
| `server/check-vocab.ts` | `npm run check:vocab` |
| `src/vocab.ts`, `src/vocab-i18n.ts` | A book's page and a shelf's: lessons, cards, summary; texts in three languages |
| `src/vocab-stats.ts` | A book's statistics page |
| `src/home.ts` | The home page, with the books and what is due in each |
| `tests/e2e/vocab.spec.ts`, `tests/e2e/shelves.spec.ts` | Browser tests, on the invented books |

To change the intervals, the number of new words per session or when written
answers start, edit the constants in `shared/vocab/schedule.ts`. They apply
from the next answer, and existing boxes stay as they are.

## The reading in Latin letters

Every book whose entries have a `reading`, and every book of characters, (Japanese rōmaji, the transliteration of Arabic, Hebrew, Persian, Greek, Malayalam, Egyptian, Sumerian) offers the same setting on its page, *Rōmaji* for Japanese, *Transcription* for the others:

| Choice | On the card | In the book's word list |
|---|---|---|
| *Toujours* (default) | under the word shown, under each option | shown |
| *Après la réponse* | once answered | shown |
| *Jamais* | not at all, the verdict included | hidden |

**One choice per course.** A language course's vocabulary book (`course-<id>`) and its book of letters or signs (`course-<id>-letters`) share one choice: setting it on either page sets it for the whole course. Any other book (the Japanese books, the kanji and kana, an imported book) is a course of its own. A language's shelf has no choice of its own: in a shelf session each card follows its own book's course (the server names it, `sourceBook`), and the shelf's page says where to set it.

The choice is the player's own and is kept on the server with the player (`users.prefs.readings`, by course key: [`PUT /api/users/:id/prefs`](api.md#put-apiusersidprefs)), so it follows the player on every device. The settings page lists every course and book with readings, one line and one list each (*👁️ Affichage*, [user guide](user-guide.md#settings)). 8.9.0 had a choice for every book (`reading`), still the default of a course with none of its own, and per-book choices (`readingBooks`), folded into their course by the server. Before 8.9 the browser kept it (`localStorage`, `calcul-colonnes.vocab`: `romajiAll`, and `romaji` per book id); what a device still holds moves to the player's course the first time the book or shelf opens there, unless the course already has a choice. A reading typed as an answer stays right whatever the choice. In a book of kind *characters* (kana, kanji, a course's letters) the setting concerns the player's words shown under a character once answered (*in your words*: the word, its reading, its meaning); a kana's or a letter's sound stays, since it is the answer. *Toujours* and *Après la réponse* are the same there: those words only come with the answer. A book's API listing gives `readings`, the number of its entries with a reading; the setting is offered when it is above 0.
