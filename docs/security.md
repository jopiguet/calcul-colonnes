# Security

What protects Luma, where it is in the code, and the routine that keeps it
current. The review behind 10.1.1 found four dependency advisories, no
request-size limit, no browser security headers, and a client address the
sign-in limiter took from a header a client could forge; 10.1.1 closes them.

## The server

| Defence | Where | Checked by |
|---|---|---|
| Passwords: scrypt (N = 2^15, r = 8, p = 1), random salt, 10 to 200 characters; at most 4 derivations at once (about 32 MiB each), the others queued | `server/auth/passwords.ts` | `check:security` |
| Sessions: random token, stored hashed; `__Host-` cookie, `HttpOnly`, `Secure` over HTTPS, `SameSite=Lax` | `server/auth/sessions.ts` | `auth.spec.ts` |
| Cross-site changes refused (`Sec-Fetch-Site`, `Origin`) | `server/auth/middleware.ts` | `auth.spec.ts` |
| Sign-in with a provider: `state` bound to a cookie, PKCE (S256), email trusted only when verified | `server/auth/routes.ts`, `providers.ts` | `auth.spec.ts` |
| Sign-in and sign-up attempts per client address, failures per identifier | `server/auth/routes.ts` | `check:security`, `auth.spec.ts` |
| Request bodies over 1 MiB refused (`413 too_large`) before they are read | `server/security.ts` | `check:security`, `security.spec.ts` |
| Players, accounts and the owner's grid checked on every route | `server/app.ts`, `server/access.ts` ([Account types and access](access.md)) | `check:family`, the browser tests |
| SQL values always passed as parameters | every store | review |

### The client address

The sign-in limits count attempts per client address. Behind a proxy, the
address comes from a header, and only a header our own proxy sets can be
trusted: anything else the client can write itself, and pick a new address
for each attempt.

| Setting | Address used | For |
|---|---|---|
| `TRUST_PROXY=false` (default) | The connection's | A server reached directly |
| `TRUST_PROXY=true` | The `X-Forwarded-For` entry `PROXY_HOPS` from the end (default 1) | Cloud Run (it appends the address it sees), nginx; `PROXY_HOPS=2` behind a Google load balancer in front of Cloud Run |
| `TRUST_PROXY=cloudflare` | `CF-Connecting-IP` | A Cloudflare tunnel or proxy |

Before 10.1.1, `TRUST_PROXY=true` also read `CF-Connecting-IP`: on Cloud Run,
where nothing sets that header, a client could send its own and escape the
per-address limit. The per-identifier limit (10 failures in 15 minutes) still
held.

## The browser

Every response, the built app's files included, carries:

| Header | Value |
|---|---|
| `Content-Security-Policy` | `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; worker-src 'self' blob:; manifest-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; report-uri /api/csp-report` |
| `Strict-Transport-Security` | `max-age=31536000; includeSubDomains` (over HTTPS only) |
| `X-Content-Type-Options` | `nosniff` |
| `X-Frame-Options` | `DENY` |
| `Referrer-Policy` | `strict-origin-when-cross-origin` |
| `Cross-Origin-Opener-Policy` | `same-origin` |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=(), payment=()` |

- **Scripts** come only from the build's files: no inline script, no `eval`.
  Text from users reaches the page through `textContent`; the one `innerHTML`
  is KaTeX's output (with `trust` off), and its style attributes are why
  `style-src` allows inline styles.
- **Reports:** the browser posts what the policy blocked to
  `POST /api/csp-report`. The server logs each one as a warning
  (`content security policy violation`, with the page, the directive and what
  was blocked; at most 60 in 10 minutes), or appends it to the file
  `CSP_REPORT_LOG` names. The browser tests set that file
  (`/tmp/luma-e2e-csp.log`): after a full run it holds only the probe of
  `security.spec.ts`.
- **A new resource** (a font from a CDN, Stripe's checkout in 10.2): add its
  origin to the one directive that needs it in `CONTENT_SECURITY_POLICY`
  (`server/security.ts`), and run the browser tests.
- **Payments (10.2):** Stripe's pages load from `js.stripe.com` and frame
  `*.stripe.com`; `Permissions-Policy` then needs `payment=(self "https://js.stripe.com")`.

## Dependencies and CI

- **Dependabot** opens one grouped npm pull request and one for the GitHub
  Actions each week (`.github/dependabot.yml`). Merge them once CI passes:
  working on `main`, they are easy to leave open.
- **`npm audit --omit=dev --audit-level=moderate`** runs in CI before the build:
  an advisory in a package the server ships fails the run, and so the
  release. Development tools (Vite, jsdom) are left to Dependabot: they never
  reach the production image.
- **GitHub Actions** are pinned by commit SHA, the version in a comment;
  Dependabot updates both.
- **CodeQL** (GitHub's code scanning) reads the code on every push to `main`.
  Its first run on 10.1.1 found six places where text went into TeX or a
  Markdown table with only some special characters escaped, and one regular
  expression that could backtrack; 10.1.2 fixes them. Text inside a KaTeX text
  command goes through `texText` (`shared/quiz/tex-text.ts`), which escapes
  every TeX special, the backslash first.
- **The image** is rebuilt from `node:22-slim` at each release. Without a
  release for a month, run one anyway for the base image's patches.

## Routine

**Each week:** merge Dependabot's pull requests; read the repository's
security alerts, code scanning (CodeQL) included.

**Each release:**

1. `npm audit --omit=dev` shows no moderate or higher advisory (CI enforces it).
2. A new route checks the session, the player scope and, for content, the
   access rules; a check or a browser test proves the refusal, not only the
   success.
3. Text from users goes through `textContent`; no new `innerHTML`. Text put
   into TeX goes through `texText`, into a Markdown table through its cell
   escape. A regular expression run on typed text has one way to match each
   character (no `\s+\s*`, no nested repetition).
4. Values go to SQL as parameters.
5. New secrets go to Secret Manager and `.env.example` (`CHANGE_ME`), never
   into the code, a test or a command line.
6. Migrations are rehearsed on a Neon branch first.
7. `npm run check:security`, and the full browser suite with the policy
   enforced: `/tmp/luma-e2e-csp.log` holds only the probe.

**Each month:** a release even without changes; the Cloud Run logs filtered
on `content security policy violation`, and on bursts of 403, 413 and 429.

**Before scaling out or taking payments:** move the rate limits from memory
to the database (they hold per instance and reset at each start, hence
`--max-instances=1`); have the payment and account flows reviewed by someone
else.
