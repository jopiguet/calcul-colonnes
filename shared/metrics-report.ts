/**
 * The owner's dashboard as figures and tables (docs/metrics.md): the app's page
 * draws them, the weekly report writes them as Markdown. One source, so the
 * page and the report never disagree.
 */
import type { Metrics } from "./types";
import { COHORT_WEEKS } from "./metrics";
import { METRICS_TEXTS, type MetricsLang, type MetricsTexts } from "./metrics-i18n";

export interface MetricsTable {
  title: string;
  head: string[];
  rows: string[][];
  /** Right-aligned columns (figures). */
  numeric: number[];
}

export interface MetricsView {
  t: MetricsTexts;
  title: string;
  gate: { families: string; rising: string; share: number | null };
  tiles: { label: string; value: string; note: string }[];
  tables: MetricsTable[];
  empty: boolean;
}

const DASH = "—";

export function metricsView(m: Metrics, lang: MetricsLang): MetricsView {
  const t = METRICS_TEXTS[lang];
  const locale = lang === "en" ? "en-GB" : lang;
  const pct = (part: number, whole: number): string =>
    whole > 0 ? new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 0 }).format(part / whole) : DASH;
  const num = (x: number | null, digits = 1): string => (x === null ? DASH : new Intl.NumberFormat(locale, { maximumFractionDigits: digits }).format(x));
  const signed = (x: number | null): string => (x === null ? DASH : `${x > 0 ? "+" : ""}${num(x)}`);
  const per = (a: number, b: number): string => (b > 0 ? num(a / b) : DASH);
  const u = m.use;
  const l = m.learning;

  const row = (r: [string, string, string], value: string): string[] => [r[0], r[1], r[2], value];
  const learning: MetricsTable = {
    title: t.learning,
    head: [t.metric, t.definition, t.target, t.thisWeek],
    numeric: [3],
    rows: [
      row(t.rows.accuracy, `${signed(l.accuracy.median)} (${t.measured(l.accuracy.measured)})`),
      row(t.rows.recall, l.recall.answers > 0 ? `${pct(l.recall.right, l.recall.answers)} (${l.recall.answers})` : DASH),
      row(t.rows.words, per(l.words.gained, l.words.learners)),
      row(t.rows.levels, per(l.levels.passed, l.levels.learners)),
    ],
  };
  const use: MetricsTable = {
    title: t.use,
    head: [t.metric, t.definition, t.target, t.thisWeek],
    numeric: [3],
    rows: [
      row(t.rows.families, t.of(u.activeFamilies, u.families)),
      row(t.rows.firstSession, u.newLearners > 0 ? `${pct(u.firstSession, u.newLearners)} (${t.of(u.firstSession, u.newLearners)})` : DASH),
      row(t.rows.flags, num(u.flagsPer1000)),
      row(t.rows.invited, u.accounts > 0 ? `${pct(u.invited, u.accounts)} (${t.of(u.invited, u.accounts)})` : DASH),
    ],
  };
  const cohorts: MetricsTable = {
    title: t.cohorts,
    head: [t.cohort, t.familiesCol, ...COHORT_WEEKS.map((k) => t.weekN(k))],
    numeric: [1, 2, 3, 4, 5],
    rows: m.cohorts.map((c) => [c.start, String(c.families), ...c.shares.map((s) => (s === null ? "·" : pct(s, 1)))]),
  };
  const arithmetic: MetricsTable = {
    title: t.arithmetic,
    head: [t.operator, t.answers28, t.wrong28, t.wrongBefore, t.recognised],
    numeric: [1, 2, 3],
    rows: l.arithmetic.map((a) => [
      a.operator,
      String(a.answers),
      pct(a.wrong, a.answers),
      pct(a.previousWrong, a.previousAnswers),
      [a.carry ? `${t.carry} ${a.carry}` : "", a.borrow ? `${t.borrow} ${a.borrow}` : "", a.remainder ? `${t.remainder} ${a.remainder}` : ""].filter(Boolean).join(" · ") || DASH,
    ]),
  };

  return {
    t,
    title: t.weekOf(m.week.start, m.week.end),
    gate: {
      families: t.of(m.gate.active, m.gate.reached),
      rising: t.of(m.gate.rising, m.gate.measured),
      share: m.gate.reached > 0 ? m.gate.active / m.gate.reached : null,
    },
    tiles: [
      { label: t.tiles.learners, value: String(u.activeLearners), note: t.tiles.learnersTarget },
      { label: t.tiles.days, value: num(u.activeDays), note: t.tiles.daysTarget },
      { label: t.tiles.retention, value: pct(m.gate.active, m.gate.reached), note: t.tiles.retentionTarget },
      { label: t.tiles.parents, value: pct(u.parentViews, u.activeFamilies), note: t.tiles.parentsTarget },
    ],
    tables: [learning, use, ...(cohorts.rows.length ? [cohorts] : []), ...(arithmetic.rows.length ? [arithmetic] : [])],
    empty: u.answers === 0 && m.cohorts.length === 0,
  };
}

/** The week as a Markdown file: the same figures and tables as the page. */
export function metricsReport(m: Metrics, lang: MetricsLang): string {
  const v = metricsView(m, lang);
  // A Markdown table cell: backslashes first, then the pipes that would end the cell.
  const cell = (s: string): string => s.replace(/\\/g, "\\\\").replace(/\|/g, "\\|");
  const table = (x: MetricsTable): string[] => [
    `## ${x.title}`,
    "",
    `| ${x.head.map(cell).join(" | ")} |`,
    `| ${x.head.map((_, i) => (x.numeric.includes(i) ? "---:" : "---")).join(" | ")} |`,
    ...x.rows.map((r) => `| ${r.map(cell).join(" | ")} |`),
    "",
  ];
  const sep = lang === "fr" ? " : " : ": ";
  return [
    `# Luma · ${v.title}`,
    "",
    `**${v.t.gateTitle}.** ${v.t.gateGoal}`,
    "",
    `- ${v.t.gateFamilies}${sep}${v.gate.families}`,
    `- ${v.t.gateRising}${sep}${v.gate.rising}`,
    ...v.tiles.map((tile) => `- ${tile.label}${sep}${tile.value} (${tile.note})`),
    "",
    ...v.tables.flatMap(table),
    `_${v.t.businessNote}_`,
    "",
    `_${v.t.aggregates}_`,
    "",
  ].join("\n");
}
