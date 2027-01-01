# The owner's dashboard

The owner of the server (the first account) has a **📊 Tableau de bord** section on its
management page, *🛠 Gestion* (`#manage/dashboard`; [Account types and access](access.md)). It answers two questions for one week at a time:
do the families come back, and do the learners learn. It shows totals only: no name, no
player, no account leaves the database.

The figures are counted by `shared/metrics.ts` from rows that `server/metrics.ts` loads;
the page (`src/dashboard.ts`) and the weekly report draw the same tables
(`shared/metrics-report.ts`), in French, Spanish or English (`shared/metrics-i18n.ts`).

## Weeks

A week runs from Monday to Sunday in the owner's time zone (the browser's, sent as `tz`).
The page opens on the present week; the list offers every week since the first answer,
the last 26 at most. A past week is counted as it stood then: nothing after its Sunday is
taken into account.

## What counts as an answer

A player's answers in a week are added from five tables:

| Source | Counted |
|---|---|
| `attempts` | each operation |
| `quiz_answers` | each test question |
| `vocab_answers` | each card |
| `lesson_answers` | the blanks of an exercise, on the day it was last marked |
| `exercise_answers` | the items of a workbook exercise, on the day it was last corrected |

A learner is **active** in a week with **10 answers or more**. A **family** is an account
with its own players and the players shared with it; a family is active when one of its
learners is. A family **starts** in the week of the first answer by any of its learners.

## Gate 1

The plan's first gate: 6 of 10 families active in their 8th week, and accuracy rising for
most learners. The card shows:

- **Families active in their 8th week**: of the families whose 8th week (start + 7 weeks)
  is not after the week shown, those active in it. The bar marks 60%.
- **Learners with accuracy rising**: of the learners measured for accuracy (below), those
  whose gain is above zero.

## Headline figures

| Tile | Definition | Target |
|---|---|---|
| Active learners | learners with 10 answers or more in the week | 10 at stage 1 |
| Active days per learner | days with at least one answer, averaged over the active learners | 3 or more |
| Week-8 retention | the gate's share of families active in their 8th week | 60% at gate 1, 40% at gate 2 |
| Progress seen by a parent | active families whose account (not a player's own login) opened a progress page in the week | 50% of families |

## Learning

| Metric | Definition | Target |
|---|---|---|
| Accuracy gain | First-try answers: operations, and test questions that were not brought back for review. For each learner with answers in at least 8 weeks, the share right in their last 4 such weeks minus their first 4, in points. The median is shown, with the number of learners measured. | +10 points in 8 weeks |
| Delayed recall | Vocabulary answers in the week to a card (one word, one direction) last answered 7 days or more before: the share right. | 80% or more |
| Words mastered | Per active learner, the words newly known in the week: the last snapshot of the week minus the last one before it. A learner without a snapshot on both sides is left out. | 15 or more |
| Levels passed | A learner's first test at 80% or more in a level, in the 28 days to the week's end, per learner active in those 4 weeks. | 2 or more |

## Use

| Metric | Definition | Target |
|---|---|---|
| Active families | of the families that have started | 10 at stage 1 |
| First session | learners created in the week who answered within 24 hours | 80% or more |
| Flags and feedback | questions flagged and feedback sent in the week, per 1,000 answers | under 2 |
| Invitations | accounts other than the owner's that joined with an invitation, all time | 30% or more |

## Families by week of arrival

The last 12 cohorts, newest first: the families that started in a week, and the share
active in their weeks 1, 2, 4 and 8. A `·` is a week not reached yet.

## Column arithmetic

For each operation, the answers and mistakes of the 28 days to the week's end, the
mistakes of the 28 days before, and the mistakes recognised from the answer itself
(`classifyAttempt`):

- **carry left out** (addition): the answer is the sum without carries (27 + 15 = 32), or
  each wrong digit is one short in a column that received a carry;
- **borrow left out** (subtraction): the smaller digit taken from the larger in each
  column (42 − 15 = 33), or each wrong digit is one too many in a column that should have
  given one;
- **wrong remainder** (division): the right quotient with a wrong remainder.

Other mistakes are counted, not named: a multiplication's partial products are not
stored, only its result.

## Subscriptions

Paying households, conversion, churn and net revenue come with payments, in release 10.2.

## Events

`events` holds the three things the answer tables cannot tell, written by the server:

| Kind | Written when | `detail` |
|---|---|---|
| `session_start` | a sign-in opens a session | `account`, or `player` for a child's own login |
| `progress_view` | a progress page or a book's statistics open (`POST /api/events`); the same player's page again within 30 minutes is not counted twice | `account` or `player` |
| `welcome_choice` | a new player answers the welcome page | `some` (areas chosen), `all` (everything shown) |

## Snapshots

`vocab_progress` keeps only each card's present box. Once a UTC day, after the first
request of the day (and at each maintenance run), `vocab_snapshots` keeps each player's
words **known** (every direction at box 4 or more) and **mastered** (at the top box), so
the dashboard can tell what was gained in a week.

## What is kept

Events and snapshots are deleted after 13 months by the maintenance run. Both are in an
account's data download, and go with the account. The privacy page says so.

## The weekly report

The page's **Rapport de la semaine** downloads the week as a Markdown file
(`GET /api/admin/metrics/report`). The same report on a terminal, from the database of
`.env`:

```sh
npm run metrics:report
npm run metrics:report -- --week 2027-01-04 --tz 60 --lang en
```

`--week` is any day of the week (the present week by default), `--tz` the offset from UTC
in minutes (this computer's by default), `--lang` `fr`, `es` or `en`.

## Checks

`npm run check:metrics`: the mistakes recognised in operations, the figures of a week of
three invented families, an earlier week, an empty database, the tables in three
languages; then, on a fresh SQLite file, the events written by the routes, the owner's
access only, the report, the data download, the snapshot and the purge.
`CHECK_METRICS_POSTGRES=postgresql://…` runs that second part on PostgreSQL instead;
its `public` schema is emptied first, so never point it at a database that matters.
