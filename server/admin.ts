import { type Context, Hono, type MiddlewareHandler } from "hono";
import type { AppEnv } from "./auth/middleware.ts";
import type { AuthStore } from "./auth/store.ts";
import type { Repository } from "./repository.ts";
import type { VocabStore } from "./vocab.ts";
import type { ExerciseStore } from "./exercises.ts";
import type { MetricsStore } from "./metrics.ts";
import { metricsReport } from "../shared/metrics-report.ts";
import { isMetricsLang } from "../shared/metrics-i18n.ts";

/**
 * The owner's page (docs/authentication.md#family-release): invitations to
 * create an account, which content other accounts see, and the feedback sent.
 * The owner is the first account; a player's own login is not the owner.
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

  admin.get("/", async (c) => {
    const books = await vocab.books(true);
    return c.json({
      registration: deps.registration,
      invites: await store.invites(),
      books: books.map((b) => ({ id: b.id, slug: b.slug, title: b.title, kind: b.kind, term: b.term, entries: b.entries, visibility: b.visibility })),
      bank: (await repository.setting("bank_visibility")) === "shared" ? "shared" : "private",
      exerciseBooks: (await exercises.books(true, 0)).map((b) => ({ id: b.id, title: b.title, visibility: b.visibility })),
      feedback: await repository.feedback(FEEDBACK_SHOWN),
    });
  });

  /**
   * A vocabulary book as a format-3 file, the format vocab:import reads
   * (docs/vocabulary.md#listing-and-exporting): the owner's only, pictures left out.
   */
  admin.get("/books/:id/export", async (c) => {
    const id = Number(c.req.param("id"));
    if (!Number.isSafeInteger(id) || id <= 0) return c.json({ error: "invalid book" }, 400);
    const out = await vocab.exportBook(id, true);
    if (!out) return c.json({ error: "unknown book" }, 404);
    return download(c, `${String(out.file.book.id)}.json`, out.file);
  });

  /** Every vocabulary book, each a format-3 file, in one download. */
  admin.get("/vocab-export", async (c) => {
    const files = [];
    for (const book of await vocab.books(true)) {
      const out = await vocab.exportBook(book.id, true);
      if (out) files.push(out.file);
    }
    return download(c, `vocabulary-${new Date().toISOString().slice(0, 10)}.json`, { exported: new Date().toISOString(), books: files });
  });

  /** A new invitation: the link is shown once (only the code's hash is kept). */
  admin.post("/invites", async (c) => {
    const body = ((await c.req.json().catch(() => null)) ?? {}) as Record<string, unknown>;
    const note = typeof body.note === "string" ? body.note.trim().replace(/\s+/g, " ").slice(0, NOTE_MAX) : "";
    const { code, invite } = await store.createInvite(c.get("session")!.accountId, note, INVITE_LIFETIME);
    const link = new URL(`/#join=${code}`, deps.publicUrl).toString();
    return c.json({ code, link, invite }, 201);
  });

  admin.delete("/invites/:id", async (c) => {
    const id = c.req.param("id");
    if (!/^[0-9a-f]{64}$/.test(id)) return c.json({ error: "unknown_invite" }, 404);
    return (await store.deleteInvite(id)) ? c.body(null, 204) : c.json({ error: "unknown_invite" }, 404);
  });

  /** A book for the owner only, or for every account. */
  admin.put("/books/:id", async (c) => {
    const id = Number(c.req.param("id"));
    const body = ((await c.req.json().catch(() => null)) ?? {}) as Record<string, unknown>;
    const visibility = body.visibility;
    if (!Number.isInteger(id) || id < 1 || (visibility !== "private" && visibility !== "shared")) return c.json({ error: "invalid" }, 400);
    return (await vocab.setVisibility(id, visibility)) ? c.body(null, 204) : c.json({ error: "unknown_book" }, 404);
  });

  /** A workbook's exercises: the owner only, or every account. */
  admin.put("/exercise-books/:id", async (c) => {
    const id = c.req.param("id");
    const body = ((await c.req.json().catch(() => null)) ?? {}) as Record<string, unknown>;
    const visibility = body.visibility;
    if (!/^[a-z0-9][a-z0-9-]{1,60}$/.test(id) || (visibility !== "private" && visibility !== "shared")) return c.json({ error: "invalid" }, 400);
    return (await exercises.setVisibility(id, visibility)) ? c.body(null, 204) : c.json({ error: "unknown_book" }, 404);
  });

  /** The written questions of the bank: the owner only, or every account. */
  admin.put("/bank", async (c) => {
    const body = ((await c.req.json().catch(() => null)) ?? {}) as Record<string, unknown>;
    if (body.visibility !== "private" && body.visibility !== "shared") return c.json({ error: "invalid" }, 400);
    await repository.setSetting("bank_visibility", body.visibility);
    return c.body(null, 204);
  });

  return admin;
}
