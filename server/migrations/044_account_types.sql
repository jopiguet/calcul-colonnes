-- Account types and the owner's access grid (docs/access.md). Replaces each book's
-- "only me / every account" with: an account's type (family, friends, investors), and
-- for each type the areas and the items it may open. Today's access is kept.

ALTER TABLE accounts ADD COLUMN account_type TEXT NOT NULL DEFAULT 'friends';
UPDATE accounts SET account_type = 'family' WHERE role = 'owner';

-- The type an invitation gives the account it creates.
ALTER TABLE account_invites ADD COLUMN account_type TEXT NOT NULL DEFAULT 'friends';

-- A book imported by the owner is protected (from a book, or under a licence that forbids commercial use) until
-- the owner says otherwise; the kanji and kana book is built from dictionaries under CC BY-SA.
ALTER TABLE vocab_books ADD COLUMN from_book SMALLINT NOT NULL DEFAULT 1;
UPDATE vocab_books SET from_book = 0
 WHERE slug LIKE 'course-%' OR slug LIKE 'notes-%' OR slug = 'physics-formulas' OR kind = 'characters';

-- The grid: a row lets the type open the content ('area:maths', 'book:<slug>', 'workbook:<id>', 'bank').
CREATE TABLE content_access (
  content      TEXT NOT NULL,
  account_type TEXT NOT NULL,
  PRIMARY KEY (content, account_type)
);

-- Every area open to every type, as before.
INSERT INTO content_access (content, account_type) VALUES
  ('area:maths', 'family'), ('area:sciences', 'family'), ('area:languages', 'family'), ('area:computing', 'family'),
  ('area:economics', 'family'), ('area:discover', 'family'), ('area:sounds', 'family'),
  ('area:maths', 'friends'), ('area:sciences', 'friends'), ('area:languages', 'friends'), ('area:computing', 'friends'),
  ('area:economics', 'friends'), ('area:discover', 'friends'), ('area:sounds', 'friends'),
  ('area:maths', 'investors'), ('area:sciences', 'investors'), ('area:languages', 'investors'), ('area:computing', 'investors'),
  ('area:economics', 'investors'), ('area:discover', 'investors'), ('area:sounds', 'investors');

-- What was shared with every account stays open to family and friends; to investors only when not protected.
-- Luma's own books and the characters follow their area: no line of their own.
INSERT INTO content_access (content, account_type)
  SELECT 'book:' || slug, 'family' FROM vocab_books
   WHERE visibility = 'shared' AND slug NOT LIKE 'course-%' AND slug NOT LIKE 'notes-%' AND slug <> 'physics-formulas' AND kind <> 'characters';
INSERT INTO content_access (content, account_type)
  SELECT 'book:' || slug, 'friends' FROM vocab_books
   WHERE visibility = 'shared' AND slug NOT LIKE 'course-%' AND slug NOT LIKE 'notes-%' AND slug <> 'physics-formulas' AND kind <> 'characters';
INSERT INTO content_access (content, account_type)
  SELECT 'book:' || slug, 'investors' FROM vocab_books
   WHERE visibility = 'shared' AND from_book = 0 AND slug NOT LIKE 'course-%' AND slug NOT LIKE 'notes-%' AND slug <> 'physics-formulas' AND kind <> 'characters';
INSERT INTO content_access (content, account_type) SELECT 'workbook:' || id, 'family' FROM exercise_books WHERE visibility = 'shared';
INSERT INTO content_access (content, account_type) SELECT 'workbook:' || id, 'friends' FROM exercise_books WHERE visibility = 'shared';
INSERT INTO content_access (content, account_type) SELECT 'bank', 'family' FROM app_settings WHERE key = 'bank_visibility' AND value = 'shared';
INSERT INTO content_access (content, account_type) SELECT 'bank', 'friends' FROM app_settings WHERE key = 'bank_visibility' AND value = 'shared';
