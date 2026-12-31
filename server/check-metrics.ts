/**
 * Checks of the owner's dashboard (npm run check:metrics, docs/metrics.md):
 * the mistakes recognised in an operation, the week's figures on invented
 * families, then the routes on a fresh SQLite file: events written, the
 * snapshot, the owner's page only, the report.
 */
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { classifyAttempt, computeMetrics, type MetricsInput } from "../shared/metrics.ts";
import { metricsReport, metricsView } from "../shared/metrics-report.ts";
import type { Metrics, Operator } from "../shared/types.ts";

let failures = 0;
let checks = 0;
function expect(label: string, actual: unknown, wanted: unknown): void {
  checks++;
  if (JSON.stringify(actual) !== JSON.stringify(wanted)) {
    failures++;
    console.error(`✘ ${label}: got ${JSON.stringify(actual)}, wanted ${JSON.stringify(wanted)}`);
  }
}

// ---- what went wrong in an operation
const op = (operator: Operator, top: number, bottom: number, given: number, givenRemainder: number | null = null) =>
  classifyAttempt({ operator, top, bottom, given, givenRemainder });
expect("27 + 15 = 42: right", op("+", 27, 15, 42), "right");
expect("27 + 15 = 32: the carry left out", op("+", 27, 15, 32), "carry");
expect("99 + 1 = 90: the carries left out", op("+", 99, 1, 90), "carry");
expect("199 + 1 = 190: one carry left out", op("+", 199, 1, 190), "carry");
expect("27 + 15 = 41: another mistake", op("+", 27, 15, 41), "other");
expect("45 + 12 = 58: no carry to forget", op("+", 45, 12, 58), "other");
expect("42 − 15 = 33: smaller from larger", op("−", 42, 15, 33), "borrow");
expect("42 − 15 = 37: the borrow not paid back", op("−", 42, 15, 37), "borrow");
expect("42 − 15 = 27: right", op("−", 42, 15, 27), "right");
expect("48 − 15 = 32: no borrow to forget", op("−", 48, 15, 32), "other");
expect("17 ÷ 5 = 3 r 2: right", op("÷", 17, 5, 3, 2), "right");
expect("17 ÷ 5 = 3 r 1: the remainder", op("÷", 17, 5, 3, 1), "remainder");
expect("17 ÷ 5 = 4: another mistake", op("÷", 17, 5, 4, 0), "other");
expect("12 × 3 = 36: right", op("×", 12, 3, 36), "right");
expect("12 × 3 = 35: another mistake", op("×", 12, 3, 35), "other");

// ---- a week of three invented families, one hour east of UTC
const DAY = 86_400_000;
const TZ = 60;
const dayOf = (iso: string): number => Math.floor((Date.parse(`${iso}T12:00:00Z`) + TZ * 60_000) / DAY);
const atOf = (iso: string, hour = 12): number => Date.parse(`${iso}T${String(hour).padStart(2, "0")}:00:00Z`);
const mondays = ["2027-01-04", "2027-01-11", "2027-01-18", "2027-01-25", "2027-02-01", "2027-02-08", "2027-02-15", "2027-02-22", "2027-03-01", "2027-03-08"];
const plus = (iso: string, days: number): string => new Date(Date.parse(`${iso}T12:00:00Z`) + days * DAY).toISOString().slice(0, 10);

const input: MetricsInput = {
  now: atOf("2027-03-10"),
  offsetMinutes: TZ,
  week: null,
  users: [
    { id: 1, accountId: 1, createdAt: atOf("2027-01-04", 8) },
    { id: 2, accountId: 2, createdAt: atOf("2027-01-11", 8) },
    { id: 3, accountId: 3, createdAt: atOf("2027-03-08", 8) },
  ],
  accounts: [
    { id: 1, owner: true, invited: false },
    { id: 2, owner: false, invited: true },
    { id: 3, owner: false, invited: false },
  ],
  shares: [],
  activity: [
    // Family 1: ten answers each week, on Monday and Wednesday, ten weeks.
    ...mondays.flatMap((m) => [
      { userId: 1, day: dayOf(m), answers: 6 },
      { userId: 1, day: dayOf(plus(m, 2)), answers: 4 },
    ]),
    // Family 2: its first three weeks, then nothing.
    ...mondays.slice(1, 4).map((m) => ({ userId: 2, day: dayOf(m), answers: 12 })),
    // Family 3: arrived this week.
    { userId: 3, day: dayOf("2027-03-08"), answers: 12 },
  ],
  firstAnswers: [
    { userId: 1, at: atOf("2027-01-04", 9) },
    { userId: 2, at: atOf("2027-01-11", 9) },
    { userId: 3, at: atOf("2027-03-08", 10) },
  ],
  // Player 1: 50% right the first four weeks, 80% the last four.
  accuracy: mondays.map((m, i) => ({ userId: 1, day: dayOf(m), answers: 10, right: i < 4 ? 5 : i >= 6 ? 8 : 6 })),
  recall: [
    { at: atOf("2027-03-09"), correct: true, previous: atOf("2027-03-01") },
    { at: atOf("2027-03-09"), correct: false, previous: atOf("2027-03-01") },
    { at: atOf("2027-03-09"), correct: true, previous: atOf("2027-03-07") },
    { at: atOf("2027-03-09"), correct: true, previous: null },
    { at: atOf("2027-03-02"), correct: true, previous: atOf("2027-02-20") },
  ],
  snapshots: [
    { day: Math.floor(atOf("2027-03-07") / DAY), userId: 1, known: 10 },
    { day: Math.floor(atOf("2027-03-09") / DAY), userId: 1, known: 25 },
    { day: Math.floor(atOf("2027-03-09") / DAY), userId: 3, known: 4 },
  ],
  attempts: [
    { at: atOf("2027-03-08"), operator: "+", top: 27, bottom: 15, given: 32, givenRemainder: null, correct: false },
    { at: atOf("2027-03-08"), operator: "+", top: 27, bottom: 15, given: 42, givenRemainder: null, correct: true },
    { at: atOf("2027-03-08"), operator: "−", top: 42, bottom: 15, given: 33, givenRemainder: null, correct: false },
    { at: atOf("2027-03-08"), operator: "÷", top: 17, bottom: 5, given: 3, givenRemainder: 1, correct: false },
    { at: atOf("2027-02-01"), operator: "+", top: 45, bottom: 12, given: 58, givenRemainder: null, correct: false },
    { at: atOf("2027-02-01"), operator: "+", top: 45, bottom: 12, given: 57, givenRemainder: null, correct: true },
  ],
  tests: [
    { userId: 1, at: atOf("2027-01-20"), level: "school", count: 10, correct: 9 },
    { userId: 1, at: atOf("2027-03-08"), level: "school", count: 10, correct: 10 },
    { userId: 1, at: atOf("2027-03-08"), level: "university", count: 10, correct: 8 },
    { userId: 3, at: atOf("2027-03-08"), level: "school", count: 10, correct: 5 },
  ],
  parentViews: [{ accountId: 1, at: atOf("2027-03-09") }],
  flags: [atOf("2027-03-09"), atOf("2027-02-01")],
  feedback: [atOf("2027-03-09")],
};
const m = computeMetrics(input);
expect("the present week", m.week, { start: "2027-03-08", end: "2027-03-14" });
expect("weeks listed, newest first", [m.weeks[0], m.weeks.at(-1), m.weeks.length], ["2027-03-08", "2027-01-04", 10]);
expect("gate: two families past week 8, one active", [m.gate.reached, m.gate.active], [2, 1]);
expect("gate: one learner measured, rising", [m.gate.measured, m.gate.rising], [1, 1]);
expect("learners and families", [m.use.learners, m.use.activeLearners, m.use.families, m.use.activeFamilies], [3, 2, 3, 2]);
expect("active days per learner", m.use.activeDays, 1.5);
expect("a parent opened the progress page", m.use.parentViews, 1);
expect("first session within 24 hours", [m.use.newLearners, m.use.firstSession], [1, 1]);
expect("flags and feedback per 1,000 answers", [m.use.flags, m.use.feedback, m.use.answers, m.use.flagsPer1000], [1, 1, 22, 90.9]);
expect("accounts by invitation", [m.use.accounts, m.use.invited], [2, 1]);
expect(
  "cohorts, newest first",
  m.cohorts,
  [
    { start: "2027-03-08", families: 1, shares: [1, null, null, null] },
    { start: "2027-01-11", families: 1, shares: [1, 1, 0, 0] },
    { start: "2027-01-04", families: 1, shares: [1, 1, 1, 1] },
  ],
);
expect("accuracy: +30 points", m.learning.accuracy, { measured: 1, rising: 1, median: 30 });
expect("delayed recall: two cards after a week, one right", m.learning.recall, { answers: 2, right: 1 });
expect("words: 15 newly known by the one learner with snapshots", m.learning.words, { learners: 1, gained: 15 });
expect(
  "arithmetic by operator",
  m.learning.arithmetic.map((a) => [a.operator, a.answers, a.wrong, a.carry, a.borrow, a.remainder, a.previousAnswers, a.previousWrong]),
  [
    ["+", 2, 1, 1, 0, 0, 2, 1],
    ["−", 1, 1, 0, 1, 0, 0, 0],
    ["÷", 1, 1, 0, 0, 1, 0, 0],
  ],
);
expect("levels passed in 28 days, learners then", m.learning.levels, { passed: 1, learners: 2 });

// An earlier week: what was known then.
const past = computeMetrics({ ...input, week: atOf("2027-02-24") });
expect("an earlier week", [past.week.start, past.use.activeLearners, past.gate.reached, past.gate.active], ["2027-02-22", 1, 1, 1]);
expect("its cohorts stop there", past.cohorts.find((c) => c.start === "2027-01-11")?.shares, [1, 1, 0, null]);
expect("a week ahead is the present week", computeMetrics({ ...input, week: atOf("2027-05-01") }).week.start, "2027-03-08");

// No data at all.
const none = computeMetrics({ ...input, users: [], accounts: [], activity: [], firstAnswers: [], accuracy: [], recall: [], snapshots: [], attempts: [], tests: [], parentViews: [], flags: [], feedback: [] });
expect("empty: no weeks but this one", none.weeks, ["2027-03-08"]);
expect("empty: nothing measured", [none.use.activeDays, none.use.flagsPer1000, none.learning.accuracy.median, none.cohorts.length], [null, null, null, 0]);
expect("empty: the view says so", metricsView(none, "en").empty, true);

// The view and the report, in three languages.
const view = metricsView(m, "fr");
expect("view: the gate", [view.gate.families, view.gate.rising], ["1 sur 2", "1 sur 1"]);
expect("view: tiles", view.tiles.map((t) => t.value.replace(/[\u00a0\u202f]/g, " ")), ["2", "1,5", "50 %", "50 %"]);
expect("view: tables", view.tables.map((t) => t.title), ["Ce qui est appris", "Utilisation", "Familles par semaine d'arrivée", "Calcul en colonnes, 28 derniers jours"]);
expect("view: accuracy cell", view.tables[0]!.rows[0]!.at(-1), "+30 (1 mesuré)");
const report = metricsReport(m, "en");
expect("report: title", report.split("\n")[0], "# Luma · Week of 2027-03-08 to 2027-03-14");
expect("report: a table row", report.includes("| + | 2 | 50% | 50% | carry left out 1 |"), true);
expect("report in Spanish", metricsReport(m, "es").includes("## Lo que se aprende"), true);

// ---- the routes, on a fresh SQLite file; or on PostgreSQL with CHECK_METRICS_POSTGRES=postgresql://… (its public
// schema is emptied first: never point it at a database that matters)
const dir = mkdtempSync(join(tmpdir(), "luma-metrics-"));
const { openDatabase } = await import("./db/index.ts");
const postgres = process.env.CHECK_METRICS_POSTGRES?.trim() ?? "";
const db = await openDatabase({ databaseUrl: postgres, sqlitePath: join(dir, "metrics.sqlite") }).catch(() => null);
if (!db) {
  console.log("metrics checks: routes skipped (SQLite not installed)");
} else {
  try {
    if (db.dialect === "postgres") await db.exec("DROP SCHEMA public CASCADE; CREATE SCHEMA public;");
    const { migrate } = await import("./db/migrate.ts");
    const { createApp } = await import("./app.ts");
    const { MetricsStore } = await import("./metrics.ts");
    const { VocabStore } = await import("./vocab.ts");
    await migrate(db);
    const app = createApp(
      db,
      {
        publicUrl: new URL("http://localhost:8787"),
        secureCookies: false,
        sessionDays: 30,
        registration: "open",
        trustProxy: true,
        attemptsPerAddress: 1000,
        privacyHosting: "EU",
        privacyContact: "owner@example.test",
      },
      new Map(),
    );
    const browser = () => {
      let cookie = "";
      return async (method: string, path: string, body?: unknown): Promise<{ status: number; type: string; json: unknown; text: string }> => {
        const response = await app.request(path, {
          method,
          headers: { "cf-connecting-ip": "127.0.0.1", ...(body ? { "Content-Type": "application/json" } : {}), ...(cookie ? { Cookie: cookie } : {}) },
          ...(body ? { body: JSON.stringify(body) } : {}),
        });
        const set = response.headers.get("set-cookie");
        if (set) cookie = set.split(";")[0]!;
        const type = response.headers.get("content-type") ?? "";
        const text = await response.text();
        return { status: response.status, type, text, json: type.includes("json") && text ? (JSON.parse(text) as unknown) : null };
      };
    };
    const account = (name: string, email: string) => ({ name, email, password: "correct horse battery" });
    const count = async (sql: string): Promise<number> => Number((await db.query(sql))[0]!.n);

    const owner = browser();
    expect("owner signs up", (await owner("POST", "/api/auth/register", account("Owner", "owner@example.test"))).status, 201);
    expect("a sign-in is an event", await count("SELECT COUNT(*) AS n FROM events WHERE kind = 'session_start' AND detail = 'account'"), 1);
    const member = browser();
    expect("member signs up", (await member("POST", "/api/auth/register", account("Rosa", "rosa@example.test"))).status, 201);
    const player = (await owner("POST", "/api/users", { name: "Léa" })).json as { id: number };
    for (let i = 0; i < 12; i++) {
      await owner("POST", "/api/attempts", { userId: player.id, maximum: 100, operator: "+", top: 27, bottom: 15, given: i < 9 ? 42 : 32 });
    }

    // A progress page opened: once per half hour; another account's player, or another kind, refused.
    expect("progress view recorded", (await owner("POST", "/api/events", { kind: "progress_view", userId: player.id })).status, 204);
    await owner("POST", "/api/events", { kind: "progress_view", userId: player.id });
    expect("opened again soon: one view", await count("SELECT COUNT(*) AS n FROM events WHERE kind = 'progress_view'"), 1);
    expect("another account's player: refused", (await member("POST", "/api/events", { kind: "progress_view", userId: player.id })).status, 404);
    expect("an unknown kind: refused", (await owner("POST", "/api/events", { kind: "session_start", userId: player.id })).status, 400);

    // The welcome page answered: one event, the first time only.
    await owner("PUT", `/api/users/${player.id}/layout`, { layout: { welcomed: true } });
    await owner("PUT", `/api/users/${player.id}/layout`, { layout: { welcomed: true, groups: ["maths"] } });
    expect("welcome choice: once, everything shown", (await db.query("SELECT detail FROM events WHERE kind = 'welcome_choice'")).map((r) => r.detail), ["all"]);

    // The owner's figures; nobody else's.
    const tz = 60;
    const got = await owner("GET", `/api/admin/metrics?tz=${tz}`);
    const metrics = got.json as Metrics;
    expect("owner: the dashboard", got.status, 200);
    expect("owner: this week's answers", [metrics.use.answers, metrics.use.activeLearners, metrics.use.families, metrics.use.parentViews], [12, 1, 1, 1]);
    expect("owner: the carries left out", metrics.learning.arithmetic.map((a) => [a.operator, a.answers, a.wrong, a.carry]), [["+", 12, 3, 3]]);
    expect("owner: a named week", ((await owner("GET", `/api/admin/metrics?tz=${tz}&week=2026-01-07`)).json as Metrics).week.start, "2026-01-05");
    expect("a bad week: refused", (await owner("GET", "/api/admin/metrics?week=next")).status, 400);
    expect("a bad zone: refused", (await owner("GET", "/api/admin/metrics?tz=5000")).status, 400);
    expect("member: refused", (await member("GET", "/api/admin/metrics")).status, 403);
    expect("member: no report", (await member("GET", "/api/admin/metrics/report")).status, 403);
    const report = await owner("GET", `/api/admin/metrics/report?tz=${tz}&lang=en`);
    expect("report: Markdown", [report.status, report.type.startsWith("text/markdown"), report.text.startsWith("# Luma · Week of")], [200, true, true]);
    expect("report: an unknown language refused", (await owner("GET", "/api/admin/metrics/report?lang=de")).status, 400);
    expect("the data export holds the events", ((await owner("GET", "/api/export")).json as { events: { kind: string }[] }).events.map((e) => e.kind), ["session_start", "progress_view", "welcome_choice"]);

    // The vocabulary snapshot: once a day; known when every direction reaches box 4.
    const vocab = new VocabStore(db);
    await vocab.import({
      book: { id: "words", title: "Words", kind: "translation", term: "es", meaning: "en" },
      lessons: [{ title: "L", subtitle: "", sections: [{ title: "S", subtitle: "", entries: [{ term: "uno", meaning: "one" }, { term: "dos", meaning: "two" }, { term: "tres", meaning: "three" }] }] }],
    });
    const entries = (await db.query("SELECT id FROM vocab_entries ORDER BY id")).map((r) => Number(r.id));
    const progress = async (entry: number, direction: string, box: number) =>
      db.query("INSERT INTO vocab_progress (user_id, entry_id, direction, box, due_at, last_at) VALUES ($1, $2, $3, $4, 0, 0)", [player.id, entry, direction, box]);
    await progress(entries[0]!, "recognise", 6);
    await progress(entries[0]!, "recall", 6);
    await progress(entries[1]!, "recognise", 5);
    await progress(entries[1]!, "recall", 4);
    await progress(entries[2]!, "recognise", 6);
    const store = new MetricsStore(db);
    const day = 20_000;
    await store.takeSnapshot(day);
    await progress(entries[2]!, "recall", 6);
    await store.takeSnapshot(day);
    expect("snapshot: known and mastered, once a day", (await db.query("SELECT day, known, mastered FROM vocab_snapshots")).map((r) => [Number(r.day), Number(r.known), Number(r.mastered)]), [[day, 2, 1]]);
    await store.takeSnapshot(day + 1);
    expect("snapshot: the next day", (await db.query("SELECT known FROM vocab_snapshots WHERE day = $1", [day + 1])).map((r) => Number(r.known)), [3]);

    // Thirteen months later, old events and snapshots go.
    await store.purge(Date.now() + 500 * DAY);
    expect("purge: events and snapshots", [await count("SELECT COUNT(*) AS n FROM events"), await count("SELECT COUNT(*) AS n FROM vocab_snapshots")], [0, 0]);
  } finally {
    await db.close();
    rmSync(dir, { recursive: true, force: true });
  }
}

if (failures > 0) {
  console.error(`✘ metrics: ${failures} of ${checks} checks failed`);
  process.exit(1);
}
console.log(`✓ metrics: ${checks} checks`);
