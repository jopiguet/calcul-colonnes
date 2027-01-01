/**
 * The owner's dashboard (docs/metrics.md): the rows shared/metrics.ts counts,
 * the events of use, and the daily vocabulary snapshots.
 */
import { KNOWN_BOX, TOP_BOX } from "../shared/vocab/schedule.ts";
import { computeMetrics, type MetricsInput } from "../shared/metrics.ts";
import type { Metrics, Operator } from "../shared/types.ts";
import type { Database, Param } from "./db/index.ts";
import { log } from "./runtime.ts";

const DAY = 86_400_000;
/** Events and snapshots are kept 13 months, then deleted (docs/metrics.md#what-is-kept). */
export const KEPT = 400 * DAY;
/** The same page opened again within this time is one view. */
const VIEW_GAP = 30 * 60_000;

export type EventKind = "session_start" | "progress_view" | "welcome_choice";

const FROM_STORED: Record<string, Operator> = { "+": "+", "-": "−", "*": "×", "/": "÷" };
const n = (v: unknown): number => Number(v ?? 0);

export class MetricsStore {
  /** The UTC day whose snapshot is known to be taken, in this process. */
  private snapshotDay = -1;

  constructor(private readonly db: Pick<Database, "query" | "dialect">) {}

  async record(kind: EventKind, e: { accountId: number | null; userId?: number | null; detail?: string; at?: number }): Promise<void> {
    const at = e.at ?? Date.now();
    if (kind === "progress_view") {
      const recent = await this.db.query(
        "SELECT 1 FROM events WHERE kind = 'progress_view' AND account_id = $1 AND user_id = $2 AND at > $3 LIMIT 1",
        [e.accountId, e.userId ?? null, at - VIEW_GAP],
      );
      if (recent.length > 0) return;
    }
    await this.db.query("INSERT INTO events (at, kind, account_id, user_id, detail) VALUES ($1, $2, $3, $4, $5)", [
      at,
      kind,
      e.accountId,
      e.userId ?? null,
      e.detail ?? "",
    ]);
  }

  /** Once a UTC day: each player's words known and mastered. Errors are logged, never thrown. */
  async snapshotIfDue(now = Date.now()): Promise<void> {
    const day = Math.floor(now / DAY);
    if (day === this.snapshotDay) return;
    this.snapshotDay = day;
    try {
      await this.takeSnapshot(day);
    } catch (error) {
      this.snapshotDay = -1;
      log.error("vocabulary snapshot", error);
    }
  }

  async takeSnapshot(day: number): Promise<void> {
    await this.db.query(
      `INSERT INTO vocab_snapshots (day, user_id, known, mastered)
       SELECT CAST($1 AS INTEGER), user_id,
              SUM(CASE WHEN rr = 2 AND m >= $2 THEN 1 ELSE 0 END),
              SUM(CASE WHEN rr = 2 AND m >= $3 THEN 1 ELSE 0 END)
       FROM (SELECT user_id, entry_id, MIN(box) AS m,
                    SUM(CASE WHEN direction IN ('recognise', 'recall') THEN 1 ELSE 0 END) AS rr
             FROM vocab_progress GROUP BY user_id, entry_id) cards
       WHERE user_id IS NOT NULL
       GROUP BY user_id
       ON CONFLICT (day, user_id) DO NOTHING`,
      [day, KNOWN_BOX, TOP_BOX],
    );
  }

  /** Events and snapshots older than 13 months. */
  async purge(now = Date.now()): Promise<void> {
    await this.db.query("DELETE FROM events WHERE at < $1", [now - KEPT]);
    await this.db.query("DELETE FROM vocab_snapshots WHERE day < $1", [Math.floor((now - KEPT) / DAY)]);
  }

  async metrics(opts: { now?: number; offsetMinutes: number; week: number | null }): Promise<Metrics> {
    return computeMetrics(await this.rows(opts));
  }

  /** Everything computeMetrics needs, up to the end of the week asked for (or now). */
  async rows(opts: { now?: number; offsetMinutes: number; week: number | null }): Promise<MetricsInput> {
    const now = opts.now ?? Date.now();
    const offset = opts.offsetMinutes * 60_000;
    const q = (sql: string, params: Param[] = []) => this.db.query(sql, params);
    // The end of the week asked for: Monday after it, local time. Rows past it are not needed.
    const at = Math.min(opts.week ?? now, now);
    const day = Math.floor((at + offset) / DAY);
    const until = (Math.floor((day + 3) / 7) * 7 - 3 + 7) * DAY - offset;
    const local = (column: string) => `CAST((${column} + $1) / ${DAY} AS INTEGER)`;

    const perDay = async (table: string, column: string, count: string, where = "") =>
      (await q(
        `SELECT user_id, ${local(column)} AS day, ${count} AS answers FROM ${table}
         WHERE ${column} IS NOT NULL AND ${column} < $2 ${where} GROUP BY 1, 2`,
        [offset, until],
      )).map((r) => ({ userId: n(r.user_id), day: n(r.day), answers: n(r.answers) }));
    const activity = [
      ...(await perDay("attempts", "at", "COUNT(*)")),
      ...(await perDay("quiz_answers", "at", "COUNT(*)")),
      ...(await perDay("vocab_answers", "at", "COUNT(*)")),
      ...(await perDay("lesson_answers", "checked_at", "SUM(total)")),
      ...(await perDay("exercise_answers", "checked_at", "SUM(total)")),
    ];

    const firstAnswers = [];
    for (const [table, column] of [["attempts", "at"], ["quiz_answers", "at"], ["vocab_answers", "at"], ["lesson_answers", "checked_at"], ["exercise_answers", "checked_at"]] as const) {
      for (const r of await q(`SELECT user_id, MIN(${column}) AS first FROM ${table} WHERE ${column} IS NOT NULL GROUP BY user_id`)) {
        firstAnswers.push({ userId: n(r.user_id), at: n(r.first) });
      }
    }

    const accuracyOf = async (table: string, where: string) =>
      (await q(
        `SELECT user_id, ${local("at")} AS day, COUNT(*) AS answers, SUM(correct) AS right_answers FROM ${table}
         WHERE at < $2 ${where} GROUP BY 1, 2`,
        [offset, until],
      )).map((r) => ({ userId: n(r.user_id), day: n(r.day), answers: n(r.answers), right: n(r.right_answers) }));
    const accuracy = [...(await accuracyOf("attempts", "")), ...(await accuracyOf("quiz_answers", "AND review = 0"))];

    const weekStart = until - 7 * DAY;
    const recall = (
      await q(
        `SELECT at, correct, previous FROM (
           SELECT at, correct, LAG(at) OVER (PARTITION BY user_id, entry_id, direction ORDER BY at) AS previous
           FROM vocab_answers WHERE at < $2) answers
         WHERE at >= $1`,
        [weekStart, until],
      )
    ).map((r) => ({ at: n(r.at), correct: n(r.correct) === 1, previous: r.previous === null || r.previous === undefined ? null : n(r.previous) }));

    const snapshots = (await q("SELECT day, user_id, known FROM vocab_snapshots WHERE day >= $1 AND day <= $2", [Math.floor(weekStart / DAY) - 60, Math.floor(until / DAY)])).map(
      (r) => ({ day: n(r.day), userId: n(r.user_id), known: n(r.known) }),
    );

    const attempts = (
      await q("SELECT at, operator, top, bottom, given, given_remainder, correct FROM attempts WHERE at >= $1 AND at < $2", [until - 56 * DAY, until])
    ).map((r) => ({
      at: n(r.at),
      operator: FROM_STORED[String(r.operator)] ?? "+",
      top: n(r.top),
      bottom: n(r.bottom),
      given: n(r.given),
      givenRemainder: r.given_remainder === null || r.given_remainder === undefined ? null : n(r.given_remainder),
      correct: n(r.correct) === 1,
    }));

    const tests = (await q("SELECT user_id, at, level, question_count, correct FROM quiz_results WHERE at < $1", [until])).map((r) => ({
      userId: n(r.user_id),
      at: n(r.at),
      level: String(r.level),
      count: n(r.question_count),
      correct: n(r.correct),
    }));

    return {
      now,
      offsetMinutes: opts.offsetMinutes,
      week: opts.week,
      users: (await q("SELECT id, account_id, created_at FROM users")).map((r) => ({
        id: n(r.id),
        accountId: r.account_id === null || r.account_id === undefined ? null : n(r.account_id),
        createdAt: n(r.created_at),
      })),
      accounts: (
        await q("SELECT a.id, a.role, (SELECT COUNT(*) FROM account_invites i WHERE i.used_by = a.id) AS invites FROM accounts a")
      ).map((r) => ({ id: n(r.id), owner: r.role === "owner", invited: n(r.invites) > 0 })),
      shares: (await q("SELECT user_id, account_id FROM player_shares")).map((r) => ({ userId: n(r.user_id), accountId: n(r.account_id) })),
      activity,
      firstAnswers,
      accuracy,
      recall,
      snapshots,
      attempts,
      tests,
      parentViews: (
        await q("SELECT account_id, at FROM events WHERE kind = 'progress_view' AND detail = 'account' AND at >= $1 AND at < $2", [weekStart, until])
      ).map((r) => ({ accountId: n(r.account_id), at: n(r.at) })),
      flags: (await q("SELECT at FROM quiz_flags WHERE at >= $1 AND at < $2", [weekStart, until])).map((r) => n(r.at)),
      feedback: (await q("SELECT at FROM feedback WHERE at >= $1 AND at < $2", [weekStart, until])).map((r) => n(r.at)),
    };
  }
}
