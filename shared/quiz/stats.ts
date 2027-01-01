/**
 * A player's statistics on one test subject (docs/progress.md): tests and
 * questions over the last 30 days, the scores of the last tests, how each topic
 * and each level goes. Pure: the server loads the rows, this file counts them,
 * as shared/vocab/stats.ts does for a book.
 */
import type { QuizStats } from "../types";

const DAY = 86_400_000;
export const QUIZ_HISTORY_DAYS = 30;
export const QUIZ_SCORES = 20;

export interface QuizStatsInput {
  /** The subject's tests, any order. */
  tests: { at: number; level: string; count: number; correct: number }[];
  /** Their answers, one per question. */
  answers: { at: number; topic: string; correct: boolean }[];
  now: number;
  /** The player's offset from UTC, in minutes. */
  offsetMinutes: number;
}

export function computeQuizStats(input: QuizStatsInput): QuizStats {
  const offset = input.offsetMinutes * 60_000;
  const dayOf = (at: number): number => Math.floor((at + offset) / DAY);
  const today = dayOf(input.now);
  const label = (day: number): string => new Date(day * DAY).toISOString().slice(0, 10);
  const tests = [...input.tests].sort((a, b) => a.at - b.at);

  const days = Array.from({ length: QUIZ_HISTORY_DAYS }, (_, i) => ({ day: label(today - QUIZ_HISTORY_DAYS + 1 + i), tests: 0, answers: 0, right: 0 }));
  const at = (t: number): (typeof days)[number] | undefined => days[dayOf(t) - (today - QUIZ_HISTORY_DAYS + 1)];
  for (const t of tests) {
    const d = at(t.at);
    if (d) d.tests++;
  }
  const topics = new Map<string, { topic: string; answers: number; right: number; recentAnswers: number; recentRight: number; last: number }>();
  for (const a of input.answers) {
    const d = at(a.at);
    if (d) {
      d.answers++;
      if (a.correct) d.right++;
    }
    const t = topics.get(a.topic) ?? { topic: a.topic, answers: 0, right: 0, recentAnswers: 0, recentRight: 0, last: 0 };
    t.answers++;
    if (a.correct) t.right++;
    if (dayOf(a.at) > today - QUIZ_HISTORY_DAYS) {
      t.recentAnswers++;
      if (a.correct) t.recentRight++;
    }
    t.last = Math.max(t.last, a.at);
    topics.set(a.topic, t);
  }

  const levels = new Map<string, { level: string; tests: number; questions: number; right: number; best: number }>();
  for (const t of tests) {
    const l = levels.get(t.level) ?? { level: t.level, tests: 0, questions: 0, right: 0, best: 0 };
    l.tests++;
    l.questions += t.count;
    l.right += t.correct;
    if (t.count > 0) l.best = Math.max(l.best, Math.round((100 * t.correct) / t.count));
    levels.set(t.level, l);
  }

  // Days in a row with a test, ending today or yesterday.
  const testDays = new Set(tests.map((t) => dayOf(t.at)));
  let streak = 0;
  for (let d = testDays.has(today) ? today : today - 1; testDays.has(d); d--) streak++;

  const questions = tests.reduce((n, t) => n + t.count, 0);
  const right = tests.reduce((n, t) => n + t.correct, 0);
  return {
    totals: { tests: tests.length, questions, right, activeDays: days.filter((d) => d.tests > 0).length, streak, first: tests[0]?.at ?? null },
    days,
    scores: tests.slice(-QUIZ_SCORES).map((t) => ({ at: t.at, level: t.level, count: t.count, correct: t.correct })),
    topics: [...topics.values()],
    levels: [...levels.values()],
  };
}
