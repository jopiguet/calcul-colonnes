-- Formula books (docs/formulas.md): a fifth kind of book, physical constants and equations.
ALTER TABLE vocab_books DROP CONSTRAINT IF EXISTS vocab_books_kind_check;
ALTER TABLE vocab_books ADD CONSTRAINT vocab_books_kind_check CHECK (kind IN ('translation', 'definition', 'characters', 'sounds', 'formulas'));
