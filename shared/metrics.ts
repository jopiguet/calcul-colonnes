/**
 * The owner's dashboard (docs/metrics.md): learning, use and families for one
 * week, from rows the server loads. Pure, like shared/quiz/stats.ts: the
 * server queries, this file counts. Weeks run Monday to Sunday in the owner's
 * time zone; a day is a number of days since 1970-01-01 in that zone.
 */
import type { Metrics, Operator } from "./types";

const DAY = 86_400_000;
/** A learner is active in a week with this many answers. */
export const ACTIVE_ANSWERS = 10;
/** The week that decides retention, counted from the family's first week (1). */
export const RETENTION_WEEK = 8;
/** Cohort shares are given for these weeks. */
export const COHORT_WEEKS = [1, 2, 4, 8] as const;
export const COHORTS_SHOWN = 12;
export const WEEKS_LISTED = 26;
/** A card answered again after this long tests delayed recall. */
export const RECALL_DELAY = 7 * DAY;
/** Accuracy is measured over a learner's first and last weeks with answers. */
export const ACCURACY_WEEKS = 4;
/** A level is passed by a first test at this score or more. */
export const PASS_SCORE = 0.8;
/** Arithmetic and levels look back this many days, and compare with as many before. */
export const MONTH_DAYS = 28;

export interface MetricsInput {
  now: number;
  /** The owner's offset from UTC, in minutes. */
  offsetMinutes: number;
  /** Any moment of the week to show; null: the present week. */
  week: number | null;
  users: { id: number; accountId: number | null; createdAt: number }[];
  /** Accounts; `owner` is left out of the invitation count. */
  accounts: { id: number; owner: boolean; invited: boolean }[];
  /** Players shared with another account: they count in that family too. */
  shares: { userId: number; accountId: number }[];
  /** Answers per player and local day: operations, test answers, cards, course and workbook blanks. */
  activity: { userId: number; day: number; answers: number }[];
  /** Each player's first answer. */
  firstAnswers: { userId: number; at: number }[];
  /** First-try answers (operations, tests without the reviewed questions) per player and local day. */
  accuracy: { userId: number; day: number; answers: number; right: number }[];
  /** Vocabulary answers of the week, with the previous answer to the same card and direction. */
  recall: { at: number; correct: boolean; previous: number | null }[];
  /** Vocabulary snapshots: UTC day number, words known. */
  snapshots: { day: number; userId: number; known: number }[];
  /** Operations of the last two months. */
  attempts: { at: number; operator: Operator; top: number; bottom: number; given: number; givenRemainder: number | null; correct: boolean }[];
  /** Every test up to the week's end. */
  tests: { userId: number; at: number; level: string; count: number; correct: number }[];
  /** Progress pages opened by an account (not a player's own login) in the week. */
  parentViews: { accountId: number; at: number }[];
  flags: number[];
  feedback: number[];
}

export type Mistake = "right" | "carry" | "borrow" | "remainder" | "other";

const digits = (n: number): number[] => String(Math.abs(Math.trunc(n))).split("").reverse().map(Number);
const fromDigits = (ds: number[]): number => Number([...ds].reverse().join("") || "0");

/**
 * What went wrong in an operation, where the answer shows it: a carry left out
 * of an addition, a borrow left out of a subtraction (or the smaller digit taken
 * from the larger), a right quotient with a wrong remainder. Anything else is "other".
 */
export function classifyAttempt(a: { operator: Operator; top: number; bottom: number; given: number; givenRemainder: number | null }): Mistake {
  const { operator, top, bottom, given } = a;
  if (operator === "+") {
    const expected = top + bottom;
    if (given === expected) return "right";
    const x = digits(top);
    const y = digits(bottom);
    const width = Math.max(x.length, y.length);
    const noCarry: number[] = [];
    const carryIn: number[] = [];
    let carry = 0;
    for (let i = 0; i < width; i++) {
      const s = (x[i] ?? 0) + (y[i] ?? 0);
      noCarry.push(s % 10);
      carryIn.push(carry);
      carry = s + carry >= 10 ? 1 : 0;
    }
    if (carryIn.every((c) => c === 0) && carry === 0) return "other";
    if (given === fromDigits(noCarry)) return "carry";
    // Each wrong digit is one short, in a column that received a carry.
    const e = digits(expected);
    const g = digits(given);
    let wrong = 0;
    for (let i = 0; i < Math.max(e.length, g.length); i++) {
      const ei = e[i] ?? 0;
      const gi = g[i] ?? 0;
      if (ei === gi) continue;
      wrong++;
      if (!(carryIn[i] === 1 && gi === (ei + 9) % 10) && !(i === width && gi === 0 && ei === 1)) return "other";
    }
    return wrong > 0 ? "carry" : "other";
  }
  if (operator === "−") {
    const expected = top - bottom;
    if (given === expected) return "right";
    const x = digits(top);
    const y = digits(bottom);
    const borrowIn: number[] = [];
    const larger: number[] = [];
    let borrow = 0;
    for (let i = 0; i < x.length; i++) {
      const xi = x[i] ?? 0;
      const yi = y[i] ?? 0;
      larger.push(Math.abs(xi - yi));
      borrowIn.push(borrow);
      borrow = xi - borrow < yi ? 1 : 0;
    }
    if (borrowIn.every((b) => b === 0) && borrow === 0) return "other";
    if (given === fromDigits(larger)) return "borrow";
    // Each wrong digit is one too many, in a column that should have given one.
    const e = digits(expected);
    const g = digits(given);
    let wrong = 0;
    for (let i = 0; i < Math.max(e.length, g.length); i++) {
      const ei = e[i] ?? 0;
      const gi = g[i] ?? 0;
      if (ei === gi) continue;
      wrong++;
      if (!(borrowIn[i] === 1 && gi === (ei + 1) % 10)) return "other";
    }
    return wrong > 0 ? "borrow" : "other";
  }
  if (operator === "÷") {
    if (bottom === 0) return "other";
    const q = Math.floor(top / bottom);
    const r = top % bottom;
    if (given === q && a.givenRemainder === r) return "right";
    return given === q ? "remainder" : "other";
  }
  return given === top * bottom ? "right" : "other";
}

const median = (xs: number[]): number | null => {
  if (xs.length === 0) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s.at(m)! : (s.at(m - 1)! + s.at(m)!) / 2;
};

export function computeMetrics(input: MetricsInput): Metrics {
  const offset = input.offsetMinutes * 60_000;
  const dayOf = (at: number): number => Math.floor((at + offset) / DAY);
  // Day 0 was a Thursday: Mondays are days 4, 11, 18…
  const weekOf = (day: number): number => Math.floor((day + 3) / 7);
  const mondayOf = (week: number): number => week * 7 - 3;
  const label = (day: number): string => new Date(day * DAY).toISOString().slice(0, 10);
  /** A local day's start, as a moment. */
  const startOf = (day: number): number => day * DAY - offset;

  const thisWeek = weekOf(dayOf(input.now));
  const week = Math.min(input.week === null ? thisWeek : weekOf(dayOf(input.week)), thisWeek);
  const weekStart = startOf(mondayOf(week));
  const weekEnd = startOf(mondayOf(week + 1));

  // ---- families: each account with its own and shared players
  const userAccount = new Map<number, number>();
  const familyOf = new Map<number, Set<number>>();
  const addTo = (account: number, user: number): void => {
    const set = familyOf.get(account) ?? new Set<number>();
    set.add(user);
    familyOf.set(account, set);
  };
  for (const u of input.users) {
    if (u.accountId === null) continue;
    userAccount.set(u.id, u.accountId);
    addTo(u.accountId, u.id);
  }
  for (const s of input.shares) if (userAccount.has(s.userId)) addTo(s.accountId, s.userId);

  // ---- answers per player and week; active days per player in the week
  const perWeek = new Map<number, Map<number, number>>(); // user → week → answers
  const daysInWeek = new Map<number, Set<number>>();
  let answers = 0;
  for (const a of input.activity) {
    if (a.answers <= 0) continue;
    const w = weekOf(a.day);
    if (w > week) continue;
    const m = perWeek.get(a.userId) ?? new Map<number, number>();
    m.set(w, (m.get(w) ?? 0) + a.answers);
    perWeek.set(a.userId, m);
    if (w === week) {
      answers += a.answers;
      const d = daysInWeek.get(a.userId) ?? new Set<number>();
      d.add(a.day);
      daysInWeek.set(a.userId, d);
    }
  }
  const activeIn = (user: number, w: number): boolean => (perWeek.get(user)?.get(w) ?? 0) >= ACTIVE_ANSWERS;
  const learners = [...userAccount.keys()];
  const activeLearners = learners.filter((u) => activeIn(u, week));
  const familyActive = (account: number, w: number): boolean => [...(familyOf.get(account) ?? [])].some((u) => activeIn(u, w));

  // A family starts in the week of its first answer, by any of its players.
  const familyStart = new Map<number, number>();
  for (const [account, members] of familyOf) {
    let first = Infinity;
    for (const u of members) for (const w of perWeek.get(u)?.keys() ?? []) first = Math.min(first, w);
    if (first !== Infinity) familyStart.set(account, first);
  }
  const families = [...familyStart.keys()];
  const activeFamilies = families.filter((f) => familyActive(f, week));

  // ---- gate 1 and the cohorts
  let reached = 0;
  let activeAt8 = 0;
  for (const [f, start] of familyStart) {
    const w8 = start + RETENTION_WEEK - 1;
    if (w8 > week) continue;
    reached++;
    if (familyActive(f, w8)) activeAt8++;
  }
  const byCohort = new Map<number, number[]>();
  for (const [f, start] of familyStart) byCohort.set(start, [...(byCohort.get(start) ?? []), f]);
  const cohorts = [...byCohort.keys()]
    .sort((a, b) => b - a)
    .slice(0, COHORTS_SHOWN)
    .map((start) => {
      const members = byCohort.get(start)!;
      return {
        start: label(mondayOf(start)),
        families: members.length,
        shares: COHORT_WEEKS.map((k) => {
          const w = start + k - 1;
          return w > week ? null : members.filter((f) => familyActive(f, w)).length / members.length;
        }),
      };
    });

  // ---- accuracy: first 4 weeks with answers against the last 4, up to the week shown
  const accWeeks = new Map<number, Map<number, { answers: number; right: number }>>();
  for (const a of input.accuracy) {
    const w = weekOf(a.day);
    if (w > week || a.answers <= 0) continue;
    const m = accWeeks.get(a.userId) ?? new Map<number, { answers: number; right: number }>();
    const cell = m.get(w) ?? { answers: 0, right: 0 };
    cell.answers += a.answers;
    cell.right += a.right;
    m.set(w, cell);
    accWeeks.set(a.userId, m);
  }
  const gains: number[] = [];
  for (const m of accWeeks.values()) {
    const ws = [...m.keys()].sort((a, b) => a - b);
    if (ws.length < 2 * ACCURACY_WEEKS) continue;
    const rate = (list: number[]): number => {
      const sum = list.reduce((s, w) => ({ answers: s.answers + m.get(w)!.answers, right: s.right + m.get(w)!.right }), { answers: 0, right: 0 });
      return sum.right / sum.answers;
    };
    gains.push(Math.round((rate(ws.slice(-ACCURACY_WEEKS)) - rate(ws.slice(0, ACCURACY_WEEKS))) * 1000) / 10);
  }

  // ---- delayed recall
  const recall = { answers: 0, right: 0 };
  for (const r of input.recall) {
    if (r.at < weekStart || r.at >= weekEnd || r.previous === null || r.at - r.previous < RECALL_DELAY) continue;
    recall.answers++;
    if (r.correct) recall.right++;
  }

  // ---- words newly known: the last snapshot before the week against the last one in it (UTC days)
  const firstUtc = Math.floor(weekStart / DAY);
  const lastUtc = Math.floor((weekEnd - 1) / DAY);
  const before = new Map<number, { day: number; known: number }>();
  const during = new Map<number, { day: number; known: number }>();
  for (const s of input.snapshots) {
    const into = s.day <= firstUtc ? before : s.day <= lastUtc ? during : null;
    if (!into) continue;
    const seen = into.get(s.userId);
    if (!seen || seen.day < s.day) into.set(s.userId, { day: s.day, known: s.known });
  }
  const words = { learners: 0, gained: 0 };
  for (const u of activeLearners) {
    const a = before.get(u);
    const b = during.get(u);
    if (!a || !b) continue;
    words.learners++;
    words.gained += Math.max(0, b.known - a.known);
  }

  // ---- column arithmetic, by operator: the last 28 days and the 28 before
  const month = MONTH_DAYS * DAY;
  const ops: Operator[] = ["+", "−", "×", "÷"];
  const arithmetic = ops
    .map((operator) => {
      const row = { operator, answers: 0, wrong: 0, carry: 0, borrow: 0, remainder: 0, previousAnswers: 0, previousWrong: 0 };
      for (const a of input.attempts) {
        if (a.operator !== operator || a.at >= weekEnd || a.at < weekEnd - 2 * month) continue;
        if (a.at < weekEnd - month) {
          row.previousAnswers++;
          if (!a.correct) row.previousWrong++;
          continue;
        }
        row.answers++;
        if (a.correct) continue;
        row.wrong++;
        const kind = classifyAttempt(a);
        if (kind === "carry") row.carry++;
        else if (kind === "borrow") row.borrow++;
        else if (kind === "remainder") row.remainder++;
      }
      return row;
    })
    .filter((r) => r.answers > 0 || r.previousAnswers > 0);

  // ---- levels passed: a player's first test at 80% or more in a level
  const passedAt = new Map<string, number>();
  for (const t of [...input.tests].sort((a, b) => a.at - b.at)) {
    if (t.at >= weekEnd || t.count <= 0 || t.correct / t.count < PASS_SCORE) continue;
    const key = `${t.userId}|${t.level}`;
    if (!passedAt.has(key)) passedAt.set(key, t.at);
  }
  const passed = [...passedAt.values()].filter((at) => at >= weekEnd - month).length;
  const monthWeeks = [week, week - 1, week - 2, week - 3];
  const monthLearners = learners.filter((u) => monthWeeks.some((w) => activeIn(u, w))).length;

  // ---- use
  const first = new Map<number, number>();
  for (const f of input.firstAnswers) first.set(f.userId, Math.min(first.get(f.userId) ?? Infinity, f.at));
  const newUsers = input.users.filter((u) => u.createdAt >= weekStart && u.createdAt < weekEnd);
  const viewers = new Set(input.parentViews.filter((v) => v.at >= weekStart && v.at < weekEnd).map((v) => v.accountId));
  const inWeek = (at: number): boolean => at >= weekStart && at < weekEnd;
  const flags = input.flags.filter(inWeek).length;
  const feedback = input.feedback.filter(inWeek).length;
  const others = input.accounts.filter((a) => !a.owner);
  const dayCounts = activeLearners.map((u) => daysInWeek.get(u)?.size ?? 0);

  const known = [...perWeek.values()].flatMap((m) => [...m.keys()]);
  const firstWeek = known.length ? Math.min(...known) : week;
  const weeks: string[] = [];
  for (let w = thisWeek; w >= Math.max(firstWeek, thisWeek - WEEKS_LISTED + 1); w--) weeks.push(label(mondayOf(w)));

  return {
    week: { start: label(mondayOf(week)), end: label(mondayOf(week) + 6) },
    weeks,
    gate: { reached, active: activeAt8, measured: gains.length, rising: gains.filter((g) => g > 0).length },
    use: {
      learners: learners.length,
      activeLearners: activeLearners.length,
      families: families.length,
      activeFamilies: activeFamilies.length,
      activeDays: dayCounts.length ? Math.round((dayCounts.reduce((s, n) => s + n, 0) / dayCounts.length) * 10) / 10 : null,
      parentViews: activeFamilies.filter((f) => viewers.has(f)).length,
      newLearners: newUsers.length,
      firstSession: newUsers.filter((u) => (first.get(u.id) ?? Infinity) < u.createdAt + DAY).length,
      flagsPer1000: answers > 0 ? Math.round(((flags + feedback) * 1000 * 10) / answers) / 10 : null,
      flags,
      feedback,
      answers,
      accounts: others.length,
      invited: others.filter((a) => a.invited).length,
    },
    cohorts,
    learning: {
      accuracy: { measured: gains.length, rising: gains.filter((g) => g > 0).length, median: median(gains) },
      recall,
      words,
      arithmetic,
      levels: { passed, learners: monthLearners },
    },
  };
}

/** The Monday of the week holding `at`, in the zone given (YYYY-MM-DD). */
export function mondayLabel(at: number, offsetMinutes: number): string {
  const day = Math.floor((at + offsetMinutes * 60_000) / DAY);
  return new Date((Math.floor((day + 3) / 7) * 7 - 3) * DAY).toISOString().slice(0, 10);
}
