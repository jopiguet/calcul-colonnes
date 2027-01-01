import { type Context, Hono, type MiddlewareHandler } from "hono";
import type { AppEnv } from "./auth/middleware.ts";
import type { AuthStore } from "./auth/store.ts";
import type { Repository } from "./repository.ts";
import type { VocabStore } from "./vocab.ts";
import type { ExerciseStore } from "./exercises.ts";
import type { MetricsStore } from "./metrics.ts";
import type { AccessStore } from "./access.ts";
import {
  ACCOUNT_TYPES,
  AREAS,
  BANK_KEY,
  DEFAULT_TYPE,
  areaKey,
  areaOfBook,
  bookKey,
  followsArea,
  isAccountType,
  isContentKey,
  workbookKey,
  OWNER_RULES,
} from "../shared/access.ts";
import { metricsReport } from "../shared/metrics-report.ts";
import { isMetricsLang } from "../shared/metrics-i18n.ts";

/**
 * The owner's management page (docs/access.md): the dashboard, the accounts
 * and their types, invitations, the access grid, and the feedback sent. The
 * owner is the first account; a player's own login is not the owner.
 */

/** Invitations last two weeks. */
export const INVITE_LIFETIME = 14 * 24 * 60 * 60 * 1000;
const NOTE_MAX = 60;
const FEEDBACK_SHOWN = 100;

const ownerOnly: MiddlewareHandler<AppEnv> = async (c, next) => {
  const session = c.get("session");
  if (!session || session.playerId !== null || !session.owner) return c.json({ error: "owner_only" }, 403);
  return next();
};

/** JSON sent as a file to save, never cached. */
function download(c: Context<AppEnv>, name: string, body: unknown): Response {
  return c.body(`${JSON.stringify(body, null, 1)}\n`, 200, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Disposition": `attachment; filename="${name}"`,
    "Cache-Control": "no-store",
  });
}

export function adminRoutes(deps: {
  store: AuthStore;
  repository: Repository;
  metrics: MetricsStore;
  access: AccessStore;
  vocab: VocabStore;
  exercises: ExerciseStore;
  publicUrl: URL;
  registration: "open" | "invite" | "closed";
}): Hono<AppEnv> {
  const { store, repository, vocab, exercises } = deps;
  const admin = new Hono<AppEnv>();
  admin.use("*", ownerOnly);

  /**
   * The dashboard (docs/metrics.md): `week`, any day of the week (YYYY-MM-DD, the present week when absent), and
   * `tz`, the owner's offset from UTC in minutes.
   */
  const weekQuery = (c: Context<AppEnv>): { week: number | null; offsetMinutes: number } | null => {
    const tz = Number(c.req.query("tz") ?? 0);
    const raw = c.req.query("week");
    if (!Number.isInteger(tz) || Math.abs(tz) > 14 * 60) return null;
    if (raw === undefined || raw === "") return { week: null, offsetMinutes: tz };
    if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) return null;
    // Noon of that day, in the owner's zone.
    const at = Date.parse(`${raw}T12:00:00Z`) - tz * 60_000;
    return Number.isFinite(at) ? { week: at, offsetMinutes: tz } : null;
  };

  admin.get("/metrics", async (c) => {
    const q = weekQuery(c);
    if (!q) return c.json({ error: "invalid week" }, 400);
    return c.json(await deps.metrics.metrics(q));
  });

  /** The same week as a Markdown file, in the owner's language (fr, es or en). */
  admin.get("/metrics/report", async (c) => {
    const q = weekQuery(c);
    const lang = c.req.query("lang") ?? "fr";
    if (!q || !isMetricsLang(lang)) return c.json({ error: "invalid week" }, 400);
    const m = await deps.metrics.metrics(q);
    return c.body(metricsReport(m, lang), 200, {
      "Content-Type": "text/markdown; charset=utf-8",
      "Content-Disposition": `attachment; filename="luma-week-${m.week.start}.md"`,
      "Cache-Control": "no-store",
    });
  });

  /** The grid's lines: the areas, then what came from the owner's files (Luma's own books follow their area). */
  const contentRows = async () => {
    const books = (await vocab.books()).filter((b) => !followsArea(b));
    return [
      ...AREAS.map((a) => ({ key: areaKey(a), kind: "area" as const, area: a, title: a, protected: false })),
      ...books.map((b) => ({ key: bookKey(b.slug), kind: "book" as const, area: areaOfBook(b.kind), title: b.title, protected: b.protected, id: b.id, term: b.term, entries: b.entries })),
      ...(await exercises.books(OWNER_RULES, 0)).map((b) => ({ key: workbookKey(b.id), kind: "workbook" as const, area: "languages" as const, title: b.title, protected: true })),
      { key: BANK_KEY, kind: "bank" as const, area: "sciences" as const, title: "bank", protected: true },
    ];
  };

  admin.get("/", async (c) => {
    return c.json({
      registration: deps.registration,
      types: ACCOUNT_TYPES,
      accounts: await store.accounts(),
      invites: await store.invites(),
      access: { rows: await contentRows(), grid: await deps.access.grid() },
      // Every vocabulary book, for the exports.
      books: (await vocab.books()).map((b) => ({ id: b.id, slug: b.slug, title: b.title, term: b.term, entries: b.entries })),
      feedback: await repository.feedback(FEEDBACK_SHOWN),
    });
  });

  /** Opens or closes one line of the grid for one type; protected content never opens to investors. */
  admin.put("/access", async (c) => {
    const body = ((await c.req.json().catch(() => null)) ?? {}) as Record<string, unknown>;
    const { content, type, allowed } = body;
    if (!isContentKey(content) || !isAccountType(type) || typeof allowed !== "boolean") return c.json({ error: "invalid" }, 400);
    const row = (await contentRows()).find((r) => r.key === content);
    if (!row) return c.json({ error: "unknown_content" }, 404);
    const result = await deps.access.set(content, type, allowed, row.protected);
    return result === "locked" ? c.json({ error: "protected_content" }, 409) : c.body(null, 204);
  });

  /** A book from a book, or under a licence that forbids commercial use: investors lose it at once. */
  admin.put("/books/:id/protected", async (c) => {
    const id = Number(c.req.param("id"));
    const body = ((await c.req.json().catch(() => null)) ?? {}) as Record<string, unknown>;
    if (!Number.isInteger(id) || id < 1 || typeof body.protected !== "boolean") return c.json({ error: "invalid" }, 400);
    const ref = await vocab.bookRef(id);
    if (!ref || followsArea(ref)) return c.json({ error: "unknown_book" }, 404);
    await vocab.setProtected(id, body.protected);
    if (body.protected) await deps.access.protect(ref.slug);
    return c.body(null, 204);
  });

  /** An account's type; the owner's own account is not among them. */
  admin.put("/accounts/:id/type", async (c) => {
    const id = Number(c.req.param("id"));
    const body = ((await c.req.json().catch(() => null)) ?? {}) as Record<string, unknown>;
    if (!Number.isInteger(id) || id < 1 || !isAccountType(body.type)) return c.json({ error: "invalid" }, 400);
    return (await store.setAccountType(id, body.type)) ? c.body(null, 204) : c.json({ error: "unknown_account" }, 404);
  });

  /**
   * A vocabulary book as a format-3 file, the format vocab:import reads
   * (docs/vocabulary.md#listing-and-exporting): the owner's only, pictures left out.
   */
  admin.get("/books/:id/export", async (c) => {
    const id = Number(c.req.param("id"));
    if (!Number.isSafeInteger(id) || id <= 0) return c.json({ error: "invalid book" }, 400);
    const out = await vocab.exportBook(id);
    if (!out) return c.json({ error: "unknown book" }, 404);
    return download(c, `${String(out.file.book.id)}.json`, out.file);
  });

  /** Every vocabulary book, each a format-3 file, in one download. */
  admin.get("/vocab-export", async (c) => {
    const files = [];
    for (const book of await vocab.books()) {
      const out = await vocab.exportBook(book.id);
      if (out) files.push(out.file);
    }
    return download(c, `vocabulary-${new Date().toISOString().slice(0, 10)}.json`, { exported: new Date().toISOString(), books: files });
  });

  /** A new invitation, for an account of one type: the link is shown once (only the code's hash is kept). */
  admin.post("/invites", async (c) => {
    const body = ((await c.req.json().catch(() => null)) ?? {}) as Record<string, unknown>;
    const note = typeof body.note === "string" ? body.note.trim().replace(/\s+/g, " ").slice(0, NOTE_MAX) : "";
    if (body.type !== undefined && !isAccountType(body.type)) return c.json({ error: "invalid" }, 400);
    const type = isAccountType(body.type) ? body.type : DEFAULT_TYPE;
    const { code, invite } = await store.createInvite(c.get("session")!.accountId, note, INVITE_LIFETIME, type);
    const link = new URL(`/#join=${code}`, deps.publicUrl).toString();
    return c.json({ code, link, invite }, 201);
  });

  admin.delete("/invites/:id", async (c) => {
    const id = c.req.param("id");
    if (!/^[0-9a-f]{64}$/.test(id)) return c.json({ error: "unknown_invite" }, 404);
    return (await store.deleteInvite(id)) ? c.body(null, 204) : c.json({ error: "unknown_invite" }, 404);
  });

  return admin;
}
