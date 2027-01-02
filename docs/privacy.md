# Privacy and GDPR

What Luma stores about people, why, for how long, and where the code
enforces it. The operator's own records (processing record, processors,
breach procedure) live outside the repository; this page is what the code
guarantees.

## The privacy page

`#privacy` (`src/privacy.ts`, French, Spanish, English) is the notice of
GDPR Article 13: what is stored, the purposes and legal bases, who sees and
processes it, transfers, retention, children, rights and the supervisory
authority. The operator adds three lines from the environment:

| Variable | Line |
|---|---|
| `PRIVACY_CONTROLLER` | Who is responsible: name and postal address |
| `PRIVACY_HOSTING` | Where the app and its data run, with which providers |
| `PRIVACY_CONTACT` | The address for data requests |

Keep the page true: a new kind of data, a new provider or a new retention
period changes it in the same release, in the three languages.

## Legal bases

| Purpose | Data | Basis (GDPR Art. 6) |
|---|---|---|
| Providing the service | Account, players, results, sharing, feedback, sessions | Contract, 6(1)(b) |
| Protecting accounts | Sign-in attempts per address (15 minutes, memory), the hosting provider's request log, sessions | Legitimate interest, 6(1)(f) |
| Knowing whether Luma helps | The dashboard's events and daily word counts, shown as totals only | Legitimate interest, 6(1)(f) |

The session cookie is strictly necessary: no consent banner.

## Retention

| Data | Kept | Where enforced |
|---|---|---|
| Account, players, results | Until the account or the player is deleted | `AuthStore.deleteAccount`, `Repository.deleteUser` (cascades) |
| Feedback | 24 months, or until the account is deleted | `AuthStore.deleteExpired` (`FEEDBACK_KEPT`), `deleteAccount` |
| Invitations, with their note | 90 days after use or expiry | `AuthStore.deleteExpired` (`INVITE_KEPT`) |
| Sessions | 30 days after the last visit (`SESSION_DAYS`) | `AuthStore.deleteExpired` |
| Dashboard events and snapshots | 13 months | `MetricsStore.purge` ([metrics](metrics.md)) |
| Sign-in attempts per address | 15 minutes, in memory | `server/auth/rate-limit.ts` |
| Request log (Cloud Logging) | 30 days | The hosting provider |

`deleteExpired` runs every hour and at each `npm run maintenance`.

## Children

A child has no account and no email address: a player belongs to a parent's
account. Whoever creates an account accepts a declaration on the sign-up
form: an adult, the privacy page read, players only for themselves or for
children under their parental responsibility (or adults who agreed). The
account records its version and time (`accounts.declaration`,
`accounts.declared_at`, migration 045); `DECLARATION_VERSION` in
`server/auth/store.ts` is raised when the text (`signUpDeclaration`,
`src/auth-i18n.ts`) changes. Accounts created before 10.1.3 have none.

## Rights

| Right | How |
|---|---|
| Access, portability | *Télécharger mes données*: `GET /api/export`, a JSON file with the account, the declaration, sign-in methods (no secrets), players and every result, sharing, feedback, dashboard events, sessions (no token) |
| Rectification | Account and player names on the settings page |
| Erasure | *Supprimer mon compte* (`DELETE /api/auth/account`): the account, its players and results, its feedback, its sessions; a player alone from the settings page |
| Restriction, objection | A request to `PRIVACY_CONTACT`, answered within a month |

## Checked by

`npm run check:family`: the export's contents, feedback deleted with its
account, the retention of feedback and invitations. `tests/e2e/family.spec.ts`:
the privacy page's sections and the sign-up declaration.
