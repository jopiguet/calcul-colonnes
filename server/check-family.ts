/**
 * Checks of the family release (npm run check:family), on a fresh SQLite file
 * through the real routes: sign-up by invitation (REGISTRATION=invite), the
 * owner's role, account types and the access grid (docs/access.md), content
 * an account may not see, and deleting an account.
 * The browser tests run with open registration; this covers invite mode.
 */
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createApp } from "./app.ts";
import type { AuthConfig } from "./auth/config.ts";
import { AuthStore, DECLARATION_VERSION, FEEDBACK_KEPT, INVITE_KEPT } from "./auth/store.ts";
import { AREAS, OWNER_RULES, canBank, canBook, canItem, canWorkbook, isContentKey, type AccessRules } from "../shared/access.ts";

let failures = 0;
let checks = 0;
function expect(label: string, actual: unknown, wanted: unknown): void {
  checks++;
  if (JSON.stringify(actual) !== JSON.stringify(wanted)) {
    failures++;
    console.error(`✘ ${label}: got ${JSON.stringify(actual)}, wanted ${JSON.stringify(wanted)}`);
  }
}

// The rules alone (shared/access.ts).
{
  const friend: AccessRules = { owner: false, type: "friends", areas: ["languages"], items: ["book:mine", "workbook:w", "bank"] };
  const investor: AccessRules = { ...friend, type: "investors" };
  expect("rules: the owner opens everything", [canBook(OWNER_RULES, { slug: "x", kind: "translation", fromBook: true }), canBank(OWNER_RULES), OWNER_RULES.areas.length], [true, true, AREAS.length]);
  expect("rules: a ticked book in an open area", canBook(friend, { slug: "mine", kind: "translation", fromBook: true }), true);
  expect("rules: a ticked book in a closed area", canBook(friend, { slug: "mine", kind: "formulas", fromBook: false }), false);
  expect("rules: a book not ticked", canBook(friend, { slug: "other", kind: "translation", fromBook: false }), false);
  expect("rules: Luma's books and the characters follow their area", [canBook(friend, { slug: "course-swedish", kind: "translation", fromBook: true }), canBook(friend, { slug: "kana", kind: "characters", fromBook: true }), canBook(friend, { slug: "notes-ear", kind: "sounds", fromBook: false })], [true, true, false]);
  expect("rules: investors never protected content, even ticked", [canBook(investor, { slug: "mine", kind: "translation", fromBook: true }), canWorkbook(investor, "w"), canBank(investor)], [false, false, false]);
  expect("rules: investors, content not protected", canBook(investor, { slug: "mine", kind: "translation", fromBook: false }), true);
  expect("rules: an item of a closed area", canItem({ ...friend, areas: [] }, "workbook:w", "languages", true), false);
  expect("rules: the grid's keys", ["area:maths", "area:cooking", "book:a-b", "workbook:w1", "bank", "book:", "x"].map(isContentKey), [true, false, true, true, true, false, false]);
}

const dir = mkdtempSync(join(tmpdir(), "luma-family-"));
const { openDatabase } = await import("./db/index.ts");
const db = await openDatabase({ databaseUrl: "", sqlitePath: join(dir, "family.sqlite") }).catch(() => null);
if (!db) {
  console.log("family checks: skipped (SQLite not installed)");
  process.exit(0);
}

try {
  const { migrate } = await import("./db/migrate.ts");
  const { VocabStore } = await import("./vocab.ts");
  const { ExerciseStore } = await import("./exercises.ts");
  await migrate(db);
  const config: AuthConfig = {
    publicUrl: new URL("http://localhost:8787"),
    secureCookies: false,
    sessionDays: 30,
    registration: "invite",
    trustProxy: true, // the client address from a header: app.request has no socket
    attemptsPerAddress: 1000,
    privacyHosting: "EU",
    privacyContact: "owner@example.test",
  };
  const app = createApp(db, config, new Map());

  /** A browser: its cookie, and JSON requests. */
  const browser = () => {
    let cookie = "";
    return async (method: string, path: string, body?: unknown): Promise<{ status: number; json: Record<string, unknown> | unknown[] | null }> => {
      const response = await app.request(path, {
        method,
        headers: { "x-forwarded-for": "127.0.0.1", ...(body ? { "Content-Type": "application/json" } : {}), ...(cookie ? { Cookie: cookie } : {}) },
        ...(body ? { body: JSON.stringify(body) } : {}),
      });
      const set = response.headers.get("set-cookie");
      if (set) cookie = set.split(";")[0]!;
      // An image is not JSON: its status is enough.
      if (!(response.headers.get("content-type") ?? "").includes("json")) return { status: response.status, json: null };
      const text = await response.text();
      return { status: response.status, json: text ? (JSON.parse(text) as Record<string, unknown>) : null };
    };
  };
  const account = (name: string, email: string, invite?: string) => ({ name, email, password: "correct horse battery", ...(invite ? { invite } : {}) });

  // Content: a book of the owner's, and the characters (open licence).
  const vocab = new VocabStore(db);
  await vocab.import({
    book: { id: "owned", title: "Owned", kind: "translation", term: "es", meaning: "en" },
    lessons: [{ title: "L", subtitle: "", sections: [{ title: "S", subtitle: "", entries: [{ term: "uno", meaning: "one" }, { term: "dos", meaning: "two" }] }] }],
  });
  await vocab.import({
    book: { id: "kana", title: "Kana", kind: "characters", term: "ja", meaning: "en" },
    lessons: [{ title: "L", subtitle: "", sections: [{ title: "S", subtitle: "", entries: [{ term: "あ", meaning: "a" }, { term: "い", meaning: "i" }] }] }],
  });

  // A workbook of the owner's: the invented one of the browser tests.
  await new ExerciseStore(db).importFolder("tests/e2e/fixtures/exercise-book");

  // The first account: no invitation needed, and it is the owner.
  const owner = browser();
  expect("first account without invitation", (await owner("POST", "/api/auth/register", account("Owner", "owner@example.test"))).status, 201);
  const session = (await owner("GET", "/api/auth/session")).json as { account: { owner: boolean } };
  expect("first account is the owner", session.account.owner, true);
  const options = (await owner("GET", "/api/auth/options")).json as { invite: boolean; registration: boolean; hosting: string };
  expect("options: by invitation", [options.invite, options.registration, options.hosting], [true, true, "EU"]);

  // Anyone else needs an invitation.
  const stranger = browser();
  expect("no invitation: refused", (await stranger("POST", "/api/auth/register", account("Stranger", "s@example.test"))).json, { error: "invite_invalid" });
  expect("a made-up code: refused", (await stranger("POST", "/api/auth/register", account("Stranger", "s@example.test", "made-up-code-123"))).status, 403);
  expect("a member cannot invite", (await stranger("POST", "/api/admin/invites", { note: "x" })).status, 401);

  const made = (await owner("POST", "/api/admin/invites", { note: "Rosa" })).json as { code: string; link: string };
  expect("the link carries the code", made.link, `http://localhost:8787/#join=${made.code}`);
  expect("usable before", (await stranger("GET", `/api/auth/invites/${made.code}`)).json, { usable: true });
  const rosa = browser();
  expect("with the invitation: created", (await rosa("POST", "/api/auth/register", account("Rosa", "rosa@example.test", made.code))).status, 201);
  expect("used once only", (await stranger("POST", "/api/auth/register", account("Other", "o@example.test", made.code))).json, { error: "invite_invalid" });
  expect("not usable after", (await stranger("GET", `/api/auth/invites/${made.code}`)).json, { usable: false });
  const invites = ((await owner("GET", "/api/admin")).json as { invites: { note: string; usedBy: string | null }[] }).invites;
  expect("the owner sees who used it", invites.map((i) => [i.note, i.usedBy]), [["Rosa", "Rosa"]]);

  // An expired invitation is refused.
  const old = (await owner("POST", "/api/admin/invites", { note: "late" })).json as { code: string };
  await db.query("UPDATE account_invites SET expires_at = 1 WHERE note = 'late'");
  expect("expired: refused", (await stranger("POST", "/api/auth/register", account("Late", "late@example.test", old.code))).json, { error: "invite_invalid" });

  // Rosa is a member: no owner's page; the owner's book is not hers, the characters are.
  const rosaSession = ((await rosa("GET", "/api/auth/session")).json as { account: { owner: boolean; type: string; areas: string[] } }).account;
  expect("member: not the owner", rosaSession.owner, false);
  expect("member: a friend by default, every area", [rosaSession.type, rosaSession.areas.length], ["friends", 7]);
  expect("member: owner's page refused", (await rosa("GET", "/api/admin")).status, 403);
  const seen = ((await rosa("GET", "/api/vocab/books")).json as { slug: string }[]).map((b) => b.slug);
  expect("member: shared books only", seen, ["kana"]);
  expect("owner: every book", ((await owner("GET", "/api/vocab/books")).json as { slug: string }[]).map((b) => b.slug), ["owned", "kana"]);
  expect("member: an empty bank", ((await rosa("GET", "/api/quiz/bank")).json as { revision: number }).revision, 0);
  const player = (await rosa("POST", "/api/users", { name: "Léo" })).json as { id: number };
  // The home layout: the player's own account sets it, kept to what it may hold; another account cannot.
  expect("layout: set by its account", (await rosa("PUT", `/api/users/${player.id}/layout`, { layout: { groups: ["languages", "maths", "Bad Id"], cards: { maths: ["quiz", "columns"] }, open: ["languages"], extra: 1 } })).status, 204);
  expect("layout: read back, cleaned", ((await rosa("GET", "/api/users")).json as { id: number; layout?: unknown }[]).find((u) => u.id === player.id)?.layout, { groups: ["languages", "maths"], open: ["languages"], cards: { maths: ["quiz", "columns"] } });
  expect("layout: not an object refused", (await rosa("PUT", `/api/users/${player.id}/layout`, { layout: ["maths"] })).status, 400);
  expect("layout: another account's player refused", (await owner("PUT", `/api/users/${player.id}/layout`, { layout: {} })).status, 404);
  const ownedId = Number((await db.query("SELECT id FROM vocab_books WHERE slug = 'owned'"))[0]!.id);
  const ownedEntry = Number((await db.query("SELECT e.id FROM vocab_entries e WHERE e.term = 'uno'"))[0]!.id);
  expect("member: a session of the owner's book refused", (await rosa("GET", `/api/vocab/session?userId=${player.id}&kind=all&id=${ownedId}&purpose=learn&size=15&mode=choice`)).status, 404);
  expect("member: an answer in it refused", (await rosa("POST", "/api/vocab/answers", { userId: player.id, entryId: ownedEntry, direction: "recognise", mode: "choice", given: "one" })).status, 404);
  // The vocabulary export is the owner's, on the owner's page only.
  expect("member: no export of a book", (await rosa("GET", `/api/admin/books/${ownedId}/export`)).status, 403);
  expect("member: no export of all", (await rosa("GET", "/api/admin/vocab-export")).status, 403);
  expect("no export outside the owner's page", [(await owner("GET", `/api/vocab/books/${ownedId}/export`)).status, (await owner("GET", "/api/vocab/export")).status], [404, 404]);
  const ownedFile = (await owner("GET", `/api/admin/books/${ownedId}/export`)).json as { format: number; book: { id: string }; lessons: unknown[] };
  expect("owner: the book exported in format 3", [ownedFile.format, ownedFile.book.id, ownedFile.lessons.length > 0], [3, "owned", true]);
  expect("owner: every book in one file", ((await owner("GET", "/api/admin/vocab-export")).json as { books: { book: { id: string } }[] }).books.map((b) => b.book.id), ["owned", "kana"]);

  // The owner's workbook: not hers either, nor its images, until shared.
  expect("member: no workbook", (await rosa("GET", `/api/exercises/books?userId=${player.id}`)).json, []);
  expect("member: a unit refused", (await rosa("GET", `/api/exercises/books/test-workbook/units/1?userId=${player.id}`)).status, 404);
  expect("member: an image refused", (await rosa("GET", "/api/exercises/image/test-workbook/1.1")).status, 404);
  expect("member: a correction refused", (await rosa("POST", "/api/exercises/check", { userId: player.id, book: "test-workbook", unit: 1, answers: {} })).status, 404);
  expect("owner opens the workbook to friends", (await owner("PUT", "/api/admin/access", { content: "workbook:test-workbook", type: "friends", allowed: true })).status, 204);
  expect("member: the workbook seen", ((await rosa("GET", `/api/exercises/books?userId=${player.id}`)).json as { id: string }[]).map((b) => b.id), ["test-workbook"]);
  expect("member: an image now", (await rosa("GET", "/api/exercises/image/test-workbook/1.1")).status, 200);

  // Shared by the owner: seen.
  expect("owner opens the book to friends", (await owner("PUT", "/api/admin/access", { content: "book:owned", type: "friends", allowed: true })).status, 204);
  expect("member: now seen", ((await rosa("GET", "/api/vocab/books")).json as { slug: string }[]).map((b) => b.slug), ["owned", "kana"]);
  expect("member: written questions refused in a test", (await rosa("POST", "/api/quizzes", { userId: player.id, seed: 1, level: "chemistry", topics: ["gases"], count: 5, answers: [-1, -1, -1, -1, -1], bank: 1 })).status, 400);

  // Account types (docs/access.md): an investor sees what is not protected, and the areas ticked for investors.
  const forIvo = (await owner("POST", "/api/admin/invites", { note: "Ivo", type: "investors" })).json as { code: string; invite: { accountType: string } };
  expect("an invitation carries its type", forIvo.invite.accountType, "investors");
  expect("an unknown type refused", (await owner("POST", "/api/admin/invites", { note: "x", type: "paying" })).status, 400);
  const ivo = browser();
  expect("investor: created", (await ivo("POST", "/api/auth/register", account("Ivo", "ivo@example.test", forIvo.code))).status, 201);
  expect("investor: the invitation's type", ((await ivo("GET", "/api/auth/session")).json as { account: { type: string } }).account.type, "investors");
  const ivoPlayer = (await ivo("POST", "/api/users", { name: "Ivo" })).json as { id: number };
  expect("investor: the characters, not the owner's book", ((await ivo("GET", "/api/vocab/books")).json as { slug: string }[]).map((b) => b.slug), ["kana"]);
  expect("protected content never opens to investors", (await owner("PUT", "/api/admin/access", { content: "book:owned", type: "investors", allowed: true })).json, { error: "protected_content" });
  expect("nor a workbook", (await owner("PUT", "/api/admin/access", { content: "workbook:test-workbook", type: "investors", allowed: true })).status, 409);
  expect("nor the written questions", (await owner("PUT", "/api/admin/access", { content: "bank", type: "investors", allowed: true })).status, 409);
  expect("investor: no workbook", (await ivo("GET", `/api/exercises/books?userId=${ivoPlayer.id}`)).json, []);
  expect("an unknown line refused", (await owner("PUT", "/api/admin/access", { content: "book:nothing", type: "friends", allowed: true })).status, 404);
  expect("a bad line refused", (await owner("PUT", "/api/admin/access", { content: "area:cooking", type: "friends", allowed: true })).status, 400);
  // The owner says the book is not protected (a licence that allows it): it can open to investors.
  expect("owner: the book not protected", (await owner("PUT", `/api/admin/books/${ownedId}/protected`, { protected: false })).status, 204);
  expect("then it opens to investors", (await owner("PUT", "/api/admin/access", { content: "book:owned", type: "investors", allowed: true })).status, 204);
  expect("investor: the book seen", ((await ivo("GET", "/api/vocab/books")).json as { slug: string }[]).map((b) => b.slug), ["owned", "kana"]);
  expect("protected again: investors lose it at once", (await owner("PUT", `/api/admin/books/${ownedId}/protected`, { protected: true })).status, 204);
  await new Promise((r) => setTimeout(r, 0));
  expect("investor: the book gone", ((await ivo("GET", "/api/vocab/books")).json as { slug: string }[]).map((b) => b.slug), ["kana"]);
  expect("the grid no longer has it", ((await owner("GET", "/api/admin")).json as { access: { grid: Record<string, string[]> } }).access.grid["book:owned"], ["friends"]);
  // An area closed: its tests and its books refused, and the browser told.
  expect("owner closes maths to investors", (await owner("PUT", "/api/admin/access", { content: "area:maths", type: "investors", allowed: false })).status, 204);
  expect("investor: no maths in the session", ((await ivo("GET", "/api/auth/session")).json as { account: { areas: string[] } }).account.areas.includes("maths"), false);
  expect("investor: an arithmetic attempt refused", (await ivo("POST", "/api/attempts", { userId: ivoPlayer.id, maximum: 10, operator: "+", top: 1, bottom: 2, given: 3 })).status, 403);
  expect("investor: a maths test refused", (await ivo("POST", "/api/quizzes", { userId: ivoPlayer.id, seed: 1, level: "school", topics: ["derivatives"], count: 1, answers: [0] })).status, 403);
  expect("friend: arithmetic still open", (await rosa("POST", "/api/attempts", { userId: player.id, maximum: 10, operator: "+", top: 1, bottom: 2, given: 3 })).status, 201);
  expect("owner closes languages to investors", (await owner("PUT", "/api/admin/access", { content: "area:languages", type: "investors", allowed: false })).status, 204);
  expect("investor: no characters then", (await ivo("GET", "/api/vocab/books")).json, []);
  expect("investor: no courses", (await ivo("GET", `/api/courses?userId=${ivoPlayer.id}`)).status, 403);
  // The owner moves an account to another type; the owner's own account is not among them.
  const accounts = ((await owner("GET", "/api/admin")).json as { accounts: { id: number; name: string; accountType: string }[] }).accounts;
  expect("the accounts and their types", accounts.map((a) => [a.name, a.accountType]), [["Rosa", "friends"], ["Ivo", "investors"]]);
  const ivoId = accounts.find((a) => a.name === "Ivo")!.id;
  expect("owner makes Ivo family", (await owner("PUT", `/api/admin/accounts/${ivoId}/type`, { type: "family" })).status, 204);
  expect("family: every area again", ((await ivo("GET", "/api/auth/session")).json as { account: { areas: string[] } }).account.areas.length, 7);
  expect("an account of a member cannot change types", (await rosa("PUT", `/api/admin/accounts/${ivoId}/type`, { type: "friends" })).status, 403);
  const ownerId = ((await owner("GET", "/api/auth/session")).json as { account: { id: number } }).account.id;
  expect("the owner's own type is not changed", (await owner("PUT", `/api/admin/accounts/${ownerId}/type`, { type: "investors" })).status, 404);
  expect("Ivo leaves", (await ivo("DELETE", "/api/auth/account", { confirm: "delete-account" })).status, 204);

  // Feedback and export.
  expect("feedback sent", (await rosa("POST", "/api/feedback", { text: "Super", page: "home" })).status, 204);
  expect("the owner reads it", ((await owner("GET", "/api/admin")).json as { feedback: { text: string; account: string }[] }).feedback.map((f) => [f.text, f.account]), [["Super", "Rosa"]]);
  const exported = (await rosa("GET", "/api/export")).json as {
    account: { email: string; declaration: string | null; account_type: string };
    players: { name: string }[];
    feedback: unknown[];
    sessions: { user_agent: string | null; created_at: number }[];
  };
  expect("export: the account and its players", [exported.account.email, exported.players.map((p) => p.name), exported.feedback.length], ["rosa@example.test", ["Léo"], 1]);
  // GDPR (docs/privacy.md): the declaration accepted at sign-up, the type, and the devices signed in are exported.
  expect("export: the sign-up declaration and the type", [exported.account.declaration, exported.account.account_type], [DECLARATION_VERSION, "friends"]);
  expect("export: the sessions, without their token", [exported.sessions.length > 0, Object.keys(exported.sessions[0] ?? {}).includes("id")], [true, false]);
  expect("export: no secret", JSON.stringify(exported).includes("scrypt") || JSON.stringify(exported).includes("secret"), false);

  // Deletion: the owner waits for the others; a member goes with everything.
  expect("owner cannot leave others behind", (await owner("DELETE", "/api/auth/account", { confirm: "delete-account" })).json, { error: "owner_with_members" });
  expect("unconfirmed: refused", (await rosa("DELETE", "/api/auth/account", {})).status, 400);
  expect("member deleted", (await rosa("DELETE", "/api/auth/account", { confirm: "delete-account" })).status, 204);
  expect("signed out", (await rosa("GET", "/api/auth/session")).json, { authenticated: false });
  expect("her player and results gone", (await db.query("SELECT COUNT(*) AS n FROM users WHERE id = $1", [player.id]))[0]!.n, 0);
  expect("her feedback deleted with her", ((await owner("GET", "/api/admin")).json as { feedback: unknown[] }).feedback.length, 0);

  // Retention (docs/privacy.md): feedback after 24 months, a used or expired invitation after 90 days.
  const now = Date.now();
  const day = 24 * 60 * 60 * 1000;
  await db.query("INSERT INTO feedback (account_id, at, text) VALUES (NULL, $1, 'old'), (NULL, $2, 'recent')", [now - FEEDBACK_KEPT - day, now - FEEDBACK_KEPT + day]);
  const ownerAccount = Number((await db.query("SELECT id FROM accounts WHERE role = 'owner'"))[0]!.id);
  await db.query(
    "INSERT INTO account_invites (id, created_by, note, created_at, expires_at, used_at) VALUES ('old-used', $1, 'x', 0, $2, $3), ('old-expired', $1, 'x', 0, $3, NULL), ('recent', $1, 'x', 0, $4, $5)",
    [ownerAccount, now + day, now - INVITE_KEPT - day, now - INVITE_KEPT + day, now - day],
  );
  await new AuthStore(db).deleteExpired(now);
  expect("retention: old feedback deleted", (await db.query("SELECT text FROM feedback ORDER BY at")).map((r) => r.text), ["recent"]);
  expect("retention: old invitations deleted", (await db.query("SELECT id FROM account_invites WHERE id IN ('old-used', 'old-expired', 'recent') ORDER BY id")).map((r) => r.id), ["recent"]);
  expect("the owner alone may leave", (await owner("DELETE", "/api/auth/account", { confirm: "delete-account" })).status, 204);
  expect("no account left", (await db.query("SELECT COUNT(*) AS n FROM accounts"))[0]!.n, 0);

  // Never indexed.
  const robots = await app.request("/robots.txt");
  expect("robots.txt", [await robots.text(), robots.headers.get("x-robots-tag")], ["User-agent: *\nDisallow: /\n", "noindex, nofollow"]);
} finally {
  await db.close();
  rmSync(dir, { recursive: true, force: true });
}

if (failures > 0) {
  console.error(`${failures} of ${checks} family checks failed`);
  process.exit(1);
}
console.log(`family checks passed (${checks})`);
