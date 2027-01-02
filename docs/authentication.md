# Authentication

Since version 4.0, the app needs a sign-in. This document covers the model,
how sessions and cookies work, how to set up Google, Microsoft, GitHub or any
OpenID Connect provider, and how passkeys and email links will fit in.

- [Model](#model)
- [Sharing a player](#sharing-a-player)
- [Activities a player sees](#activities-a-player-sees)
- [Ways to sign in](#ways-to-sign-in)
- [Sessions and cookies](#sessions-and-cookies)
- [Protection against abuse](#protection-against-abuse)
- [Providers](#providers)
- [Upgrading from 3.x](#upgrading-from-3x)
- [Adding passkeys and email links](#adding-passkeys-and-email-links)
- [Code](#code)

## Model

```mermaid
flowchart LR
  A["account<br/>(parent, teacher)"] -->|owns| P1["player Léa"]
  A -->|owns| P2["player Tom"]
  C1["password<br/>email"] --> A
  C2["Google"] --> A
  C3["password<br/>username lea.m"] --> P1
  C4["GitHub"] --> P2
```

- **Account:** an adult (parent, teacher). It owns players, sees all their results, creates and deletes players, and manages every way to sign in.
- **Player:** as before, a child with their results. A player belongs to one account. Two accounts can each have a player called *Léa*. A player can also be [shared](#sharing-a-player) with other accounts.
- **Sign-in method** (table `credentials`): a password, or an identity at a provider. It is attached either to the account, or to one player.
  - **Account method:** signs in as the account.
  - **Player method:** signs in as that player only. That session sees one player, cannot switch, create or delete players, and has no settings page.

An account may have several methods: for example a password plus Google. The
last method of an account cannot be removed. Player methods can always be
removed, since the account keeps control.

## Family release

The app opened to friends and family, by invitation, without giving away
content that comes from books you own.

- **The owner** is the first account (the one that set up the server, `accounts.role = 'owner'`). It has a management page of its own, *🛠 Gestion* (`#manage/…`): the dashboard ([The owner's dashboard](metrics.md)), the accounts and their types, the access grid and the exports ([Account types and access](access.md)). To make another account the owner: `UPDATE accounts SET role = 'owner' WHERE email = '…'` (and `'member'` for the old one).
- **Invitations** (`REGISTRATION=invite`): the owner creates a link (`…/#join=<code>`, single use, two weeks, an optional note saying for whom, and the account type it gives) and sends it. The link opens the sign-up form; the account is created with email and password or with a provider, and the invitation is used then. The list shows which invitations were used, and by whom. Only the code's SHA-256 is stored. Without an invitation, the sign-up form says that accounts are created by invitation.
- **What other accounts see** depends on their type (family, friends, investors) and the owner's grid: the areas of the app, each book imported, each workbook and the written questions ([Account types and access](access.md)). A new book is in no type's line, except the characters (JMdict and KANJIDIC are under open licences), which follow their area. A book not open to an account is not listed, and its sessions, lessons, statistics and answers are refused (404); without the written questions, the bank is empty, so physical chemistry tests are calculations only and the advanced level has no test. Content from a book you own never opens to investors. A player's own login counts as its account (the owner's children see everything).
- **Their data:** the settings page's *📦 Données* section has *Télécharger mes données* (everything stored about the account and its players, as JSON, no password hash) and *Supprimer mon compte* (the account's name typed again; the account, its players and all their results, its sign-in methods, sessions, shares and invitations are deleted at once). The owner cannot delete its account while other accounts exist.
- **The privacy page** (`#privacy`, linked from the sign-in screen, the landing page, the settings page and the home page): what is stored, why and on what legal basis, who sees and processes it, for how long, children, the user's rights. `PRIVACY_CONTROLLER`, `PRIVACY_HOSTING` and `PRIVACY_CONTACT` add who is responsible, where it runs and whom to ask. See [Privacy and GDPR](privacy.md).
- **The sign-up declaration:** the sign-up form (and the sign-in screen, when a provider's first sign-in can create an account) says that whoever creates an account is an adult, has read the privacy page, and adds as players only themselves or children they have parental responsibility for. The account records the declaration's version and time (`accounts.declaration`, `declared_at`).
- **Vocabulary export:** the management page's *📤 Exports* section lists every vocabulary book with a *⬇️ JSON* link (`GET /api/admin/books/<id>/export`) and one for all (`GET /api/admin/vocab-export`), as format-3 files ([Vocabulary](vocabulary.md#listing-and-exporting)). Owner only: other accounts get 403; the app has no export anywhere else.
- **Feedback:** *💬 Envoyer un avis* at the bottom of the home page; the owner reads it on the management page (*👪 Comptes*), with the account, the player, the page and the version.
- **Never indexed:** `robots.txt` disallows everything, every response has `X-Robots-Tag: noindex, nofollow`, and the page has the same meta tag.

## Sharing a player

A player belongs to the account that created it, and that account can share
it with others: the other parent, a teacher.

1. On its settings page (*👤 Joueurs › 🤝 Partage*), the owner creates a **share code** for the player: 10 characters (about 50 bits), single use, valid 7 days. Only its SHA-256 is stored.
2. The other account types it on its own settings page (*➕ Ajouter un joueur partagé*). The player appears in its list, marked *partagé*.

| | Owner | Account it is shared with | Player's own sign-in |
|---|:-:|:-:|:-:|
| Do exercises and tests, see progress and scores | ✓ | ✓ | ✓ (only themselves) |
| Activities shown on the home page | ✓ | | |
| Share codes, list and end shares | ✓ | | |
| The player's own sign-in | ✓ | | |
| Delete the player and their results | ✓ | | |
| Remove the player from its own list | | ✓ | |

There is one set of results: what the player does under any account is the
same player's. Ending a share, from either side, takes effect on the next
request. Wrong codes are limited to 20 per account in 15 minutes.

## Activities a player sees

The owner chooses, per player, which activities show on the home page:
column arithmetic, the QCM, physical chemistry, each vocabulary book, each
Discover activity. The list of hidden ones is stored with the player
(`users.hidden`), so it follows the player to every device, every account it
is shared with, and the player's own sign-in. A new activity or book shows
until it is hidden.

It shapes the app, not the API: a hidden activity is not offered, and the app
leaves it if it was open, but the data routes do not refuse it.

## Ways to sign in

| Method | Status | Identifier |
|---|---|---|
| Email and password | **available** | Email of the account, or username of a player |
| Google, Microsoft, GitHub | **available** when configured | Provider's user id |
| Any OpenID Connect provider | **available** when configured | Provider's user id |
| Passkeys (WebAuthn) | prepared | See [below](#adding-passkeys-and-email-links) |
| Email link (magic link) | prepared | See [below](#adding-passkeys-and-email-links) |

### Passwords

- **Rules:** 10 to 200 characters, no other composition rule (current NIST guidance). Unicode is normalised (NFKC) so the same phrase typed on another keyboard matches.
- **Storage:** scrypt with N = 2¹⁵, r = 8, p = 1, a 16-byte random salt and a 32-byte key, stored as `scrypt$N$r$p$salt$hash`. The parameters are in the string, so they can be raised later without invalidating existing passwords.
- **Unknown accounts:** a sign-in with an unknown identifier still computes a hash, so the response time does not reveal which emails have an account.
- **Changing a password** signs out the account's other devices.
- **Players' usernames:** 3 to 30 characters among `a–z 0–9 . _ -`. They share one namespace with emails, which always contain `@`, so the sign-in field takes either.

### Providers

The flow is OAuth 2.0 authorization code with PKCE (S256) and a `state`:

1. `GET /api/auth/oauth/<id>/start` stores `state`, the PKCE verifier and the intent in `auth_flows`, sets a short `cc_oauth` cookie with the same `state`, and redirects to the provider.
2. The provider sends the browser back to `/api/auth/oauth/<id>/callback?code=…&state=…`.
3. The server checks that `state` matches the cookie and an unused, unexpired flow (10 minutes, single use), exchanges the code with the verifier, and reads the user from the provider's userinfo endpoint.
4. Depending on the intent:
   - **`login`:** signs in the account or player linked to that identity. An unknown identity creates an account, if registration is open.
   - **`link`:** adds the identity to the signed-in account.
   - **`link-player`:** adds it to one of the account's players.
5. The browser is sent to `/?auth=signed_in|signed_up|linked`, or `/?auth_error=<code>`, and the app shows the message.

**No takeover by email.** If a provider identity is unknown but its email
already belongs to an account, the app does **not** link them: it answers
*email_in_use*. Linking needs the owner to be signed in to the account and use
*Link* on the settings page. Otherwise anyone controlling an email at some
provider could enter an existing account.

**Emails** from a provider are recorded only when the provider says they are
verified. Microsoft does not say so, so its emails are never trusted.

## Sessions and cookies

A session is a random 256-bit token, sent to the browser in a cookie. The
database stores only its SHA-256, so a copy of the database does not contain
usable sessions.

| Cookie | Content | Attributes |
|---|---|---|
| `cc_session`, or `__Host-cc_session` with HTTPS | session token | `HttpOnly`, `SameSite=Lax`, `Path=/`, `Secure` with HTTPS, expires with the session |
| `cc_oauth` | `state` of a provider sign-in in progress | `HttpOnly`, `SameSite=Lax`, 10 minutes |

- **Lifetime:** `SESSION_DAYS` (30 by default) after the last use. The expiry is extended at most once an hour, to avoid a database write on every request.
- **Signing in** replaces any session the browser had (no session fixation).
- **Signing out** deletes the session on the server, not only the cookie. *Sign out other devices* deletes all the account's sessions except the current one, including those of its players.
- **Expired sessions** are purged at startup and every hour.
- **`__Host-` prefix:** with HTTPS, the browser accepts the cookie only if it is `Secure`, has `Path=/` and no `Domain`. This prevents a sub-domain from setting or overwriting it.
- **The page's JavaScript cannot read the session** (`HttpOnly`). The app asks `GET /api/auth/session` who is signed in.
- **The guided tour:** the session state carries `onboarded`, kept per account and, on a player's own login, per player (`accounts.onboarded_at`, `users.onboarded_at`). It is server-side, so a tour finished on one device does not open on another. See [User guide › Guided tour](user-guide.md#guided-tour).

## Protection against abuse

- **Cross-site requests:** every request that changes something (anything but `GET`, `HEAD`, `OPTIONS`) is refused with `403 cross_site` when either holds:
  - The browser marks it `Sec-Fetch-Site: cross-site`.
  - Its `Origin` is neither `PUBLIC_URL` nor the server's own address.

  Together with `SameSite=Lax`, this blocks CSRF without tokens in forms. `GET` routes never change data, apart from the provider start and callback, which are protected by `state`.
- **Rate limiting** (in memory, per server process):
  - 100 sign-in and sign-up attempts per client address in 15 minutes (`AUTH_ATTEMPTS_PER_ADDRESS`).
  - 10 failures per identifier in 15 minutes, which stops guessing one account's password from many addresses.

  The response is `429 too_many_attempts`. Behind a reverse proxy, set `TRUST_PROXY=true` (the `X-Forwarded-For` entry our proxy added; Cloud Run) or `TRUST_PROXY=cloudflare` (`CF-Connecting-IP`), otherwise every visitor shares the proxy's address ([Security](security.md#the-client-address)). Then also set `HOST=127.0.0.1`, so nobody can reach the server without going through the proxy.
- **Data scope:** every data route reads from the session which players it may touch: the account's own and those shared with it. Another account's player answers `404`, the same as a player that does not exist.

## Providers

Each provider is switched on by setting its client id and secret in `.env`.
The sign-in screen then shows *Continue with …*. Register this redirect URI
with the provider, with the exact `PUBLIC_URL`:

```
<PUBLIC_URL>/api/auth/oauth/<id>/callback
```

The `<id>` is `google`, `microsoft`, `github`, or `OIDC_ID` for the generic
provider. For example: `https://calcul.example.ch/api/auth/oauth/google/callback`.

### Google

1. [Google Cloud console](https://console.cloud.google.com/) › *APIs & Services* › *OAuth consent screen*: configure it (external, app name, support email). The scopes `openid`, `email` and `profile` need no review.
2. *Credentials* › *Create credentials* › *OAuth client ID* › *Web application*. Add the redirect URI.
3. Set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`.

### Microsoft

1. [Microsoft Entra admin center](https://entra.microsoft.com/) › *App registrations* › *New registration*.
2. Supported account types: personal and work accounts for the widest use. Redirect URI: platform *Web*, the URI above.
3. *Certificates & secrets* › *New client secret*. Copy the **value**, not the id.
4. Set `MICROSOFT_CLIENT_ID` (the *Application (client) ID*) and `MICROSOFT_CLIENT_SECRET`. `MICROSOFT_TENANT` selects who may sign in:
   - `common`: everyone (default).
   - `consumers`: personal accounts only.
   - `organizations`: work and school accounts only.
   - A tenant id: one organisation.

### GitHub

1. GitHub › *Settings* › *Developer settings* › *OAuth Apps* › *New OAuth App*.
2. *Authorization callback URL*: the URI above.
3. *Generate a new client secret*.
4. Set `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET`.

GitHub is plain OAuth 2.0, not OpenID Connect. The app reads `/user` for the
id and name, and `/user/emails` for the primary verified email.

### Any OpenID Connect provider

Keycloak, Authentik, Zitadel, Auth0, GitLab, Infomaniak and most identity
services publish `/.well-known/openid-configuration`. The app reads the
endpoints from it.

| Variable | |
|---|---|
| `OIDC_ISSUER` | Issuer URL, without `/.well-known/…` |
| `OIDC_CLIENT_ID`, `OIDC_CLIENT_SECRET` | Confidential client, authorization code flow, PKCE allowed |
| `OIDC_ID` | Id in URLs and the database (default `oidc`). **Do not change it later:** linked identities are stored under it. |
| `OIDC_NAME` | Name on the button |
| `OIDC_SCOPES` | Default `openid email profile` |
| `OIDC_TRUST_EMAIL` | `false` to ignore the provider's `email_verified` |

A second generic provider, or another named one, is a few lines in
`server/auth/providers.ts`: copy `google()` with the provider's endpoints, and
add it to `providersFromEnv`.

### Local testing

`tests/e2e/mock-oidc.ts` is a strict OpenID provider for tests: it checks the
client secret, the redirect URI, single-use codes and PKCE. To try provider
sign-in without a real account:

```sh
npx tsx tests/e2e/mock-oidc.ts      # http://localhost:8798, client test-client / test-secret
```

```ini
OIDC_ISSUER=http://localhost:8798
OIDC_CLIENT_ID=test-client
OIDC_CLIENT_SECRET=test-secret
OIDC_NAME=Mock ID
OIDC_ID=mock
```

Its consent page lets you choose the user id, email and name.

## Upgrading from 3.x

Migration `006_accounts` adds the tables. Existing players have no owner
until the **first account is created**: that account receives all of them,
with their results. So after upgrading:

1. Open the app and create the account that should own the existing players.
2. If others should not create accounts, set `REGISTRATION=closed` and restart. They sign in with methods you add for them, or as players.

Player names stay unique per account, ignoring case.

## Adding passkeys and email links

The schema is ready for both: `credentials.type` already accepts `passkey`
and `email_link`. No migration is needed.

### Passkeys (WebAuthn)

| Column | Use |
|---|---|
| `type` | `passkey` |
| `provider` | `''` |
| `subject` | Credential id, base64url |
| `secret` | Public key (COSE, base64url) and the signature counter, as JSON |
| `label` | Name given by the user (*MacBook*, *Phone*) |
| `player_id` | Set for a player's own passkey |

Plan:

1. Add [`@simplewebauthn/server`](https://simplewebauthn.dev/) (server) and `@simplewebauthn/browser`.
2. **Registration**, signed in, from the settings page:
   - `POST /api/auth/passkeys/options` stores the challenge in `auth_flows` (`state` = challenge id) and returns the creation options.
   - `POST /api/auth/passkeys` verifies the response and inserts the credential.
3. **Sign-in:**
   - `POST /api/auth/passkeys/login/options` returns a challenge.
   - `POST /api/auth/passkeys/login` verifies the assertion, updates the counter, then calls `startSession` as the password route does.
4. The relying party id is the host of `PUBLIC_URL`. Passkeys need HTTPS, except on `localhost`.

### Email links

| Column | Use |
|---|---|
| `type` | `email_link` |
| `subject` | The email address |
| `secret` | Unused |

Plan:

1. Add an SMTP setting (`SMTP_URL`, `MAIL_FROM`) and a mail sender, for example `nodemailer`.
2. `POST /api/auth/email-link {email}`:
   - Store a random token's SHA-256 in `auth_flows` (intent `login`, 15 minutes).
   - Mail `<PUBLIC_URL>/api/auth/email-link/<token>`.
   - Always answer `204`, whether or not the account exists.
3. `GET /api/auth/email-link/<token>` takes the flow (single use), finds or creates the account, starts the session and redirects to `/?auth=signed_in`.
4. Apply the per-address limit and a per-email limit to sending.

`auth_flows.intent` would need `email_link` added to its `CHECK`, which is a
migration on PostgreSQL. On SQLite it means rebuilding that table, which has
no dependants.

## Code

| File | Role |
|---|---|
| `server/auth/config.ts` | Settings from the environment |
| `server/auth/passwords.ts` | scrypt hashing, password rules |
| `server/auth/sessions.ts` | Tokens, cookies, starting, reading and ending sessions |
| `server/auth/providers.ts` | Google, Microsoft, GitHub, generic OpenID; code exchange |
| `server/auth/store.ts` | SQL for accounts, methods, sessions, flows |
| `server/auth/rate-limit.ts` | Sliding-window counter |
| `server/auth/middleware.ts` | Origin check, session loading, `requireSession`, `requireAccount` |
| `server/auth/routes.ts` | `/api/auth/*` |
| `src/auth.ts` | Sign-in screen and settings page (`#settings/<section>`) |
| `src/auth-i18n.ts` | Their texts, and error messages |
| `tests/e2e/auth.spec.ts` | 9 browser tests, with `tests/e2e/mock-oidc.ts` |

The endpoints are listed in [API › Authentication](api.md#authentication).
