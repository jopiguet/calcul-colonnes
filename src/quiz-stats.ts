/**
 * A test subject's statistics (docs/user-guide.md#progress-and-review-of-mistakes), at the top of its progress page: the same panels
 * as a book's (src/vocab-stats.ts): headline figures, the last 30 days, the last tests' scores,
 * each topic and each level. The numbers come from GET /api/users/:id/quiz-stats.
 */
import type { Level, Subject, Topic } from "../shared/quiz/types";
import type { QuizStats } from "../shared/types";
import { el } from "./dom";
import { currentLang, type Lang } from "./i18n";
import { levelName, testDate, topicName } from "./quiz-i18n";
import { store, type User } from "./store";
import { columns, dateLabel, legend, panel, pct, tile } from "./vocab-stats";

const TEXTS = {
  fr: {
    title: "Statistiques",
    tests: "Tests",
    since: "depuis le {date}",
    questions: "Questions",
    right: "{pct} % justes",
    month: "30 derniers jours",
    monthSub: "{answers} réponses",
    streak: "Jours de suite",
    active: "{days} jours actifs sur 30",
    active1: "1 jour actif sur 30",
    history: "Les 30 derniers jours",
    dayTip: "{day} : {right} justes sur {answers}, {tests} test(s)",
    legendRight: "Justes",
    legendWrong: "Fausses",
    scores: "Les derniers tests",
    scoreTip: "{date} · {level} · {correct}/{count}",
    topics: "Par thème",
    topicsHint: "Du plus faible au plus sûr. Entre parenthèses : les 30 derniers jours.",
    topicLine: "{right}/{answers} · {pct} %",
    recent: "({pct} %)",
    levels: "Par niveau",
    level: "Niveau",
    levelTests: "Tests",
    levelRate: "Justes",
    levelBest: "Meilleur",
    none: "Pas encore de test dans cette matière.",
  },
  es: {
    title: "Estadísticas",
    tests: "Tests",
    since: "desde el {date}",
    questions: "Preguntas",
    right: "{pct} % correctas",
    month: "Últimos 30 días",
    monthSub: "{answers} respuestas",
    streak: "Días seguidos",
    active: "{days} días activos de 30",
    active1: "1 día activo de 30",
    history: "Los últimos 30 días",
    dayTip: "{day}: {right} correctas de {answers}, {tests} test(s)",
    legendRight: "Correctas",
    legendWrong: "Incorrectas",
    scores: "Los últimos tests",
    scoreTip: "{date} · {level} · {correct}/{count}",
    topics: "Por tema",
    topicsHint: "Del más débil al más seguro. Entre paréntesis: los últimos 30 días.",
    topicLine: "{right}/{answers} · {pct} %",
    recent: "({pct} %)",
    levels: "Por nivel",
    level: "Nivel",
    levelTests: "Tests",
    levelRate: "Correctas",
    levelBest: "Mejor",
    none: "Todavía ningún test en esta materia.",
  },
  en: {
    title: "Statistics",
    tests: "Tests",
    since: "since {date}",
    questions: "Questions",
    right: "{pct}% right",
    month: "Last 30 days",
    monthSub: "{answers} answers",
    streak: "Days in a row",
    active: "{days} active days out of 30",
    active1: "1 active day out of 30",
    history: "The last 30 days",
    dayTip: "{day}: {right} right out of {answers}, {tests} test(s)",
    legendRight: "Right",
    legendWrong: "Wrong",
    scores: "The last tests",
    scoreTip: "{date} · {level} · {correct}/{count}",
    topics: "By topic",
    topicsHint: "Weakest first. In brackets: the last 30 days.",
    topicLine: "{right}/{answers} · {pct}%",
    recent: "({pct}%)",
    levels: "By level",
    level: "Level",
    levelTests: "Tests",
    levelRate: "Right",
    levelBest: "Best",
    none: "No test in this subject yet.",
  },
} satisfies Record<Lang, Record<string, string>>;

type Key = keyof (typeof TEXTS)["fr"];
const st = (key: Key, values: Record<string, string | number> = {}): string =>
  (TEXTS[currentLang()] as Record<Key, string>)[key].replace(/\{(\w+)\}/g, (_, k: string) => String(values[k] ?? ""));

/** A rate as a bar: the share right, coloured. */
function rateBar(right: number, answers: number): HTMLElement {
  const bar = el("span", "quiz-stats-bar");
  const fill = el("span", `quiz-stats-fill ${pct(right, answers) >= 70 ? "is-good" : pct(right, answers) >= 50 ? "is-mid" : "is-low"}`);
  fill.style.width = `${pct(right, answers)}%`;
  bar.append(fill);
  return bar;
}

export async function quizStatsSection(user: User, subject: Subject): Promise<HTMLElement> {
  const box = el("section", "quiz-stats");
  box.append(el("h2", "subtitle", st("title")));
  const s: QuizStats | null = await store.quizStats(user.id, subject).catch(() => null);
  if (!s || s.totals.tests === 0) {
    box.append(el("p", "empty", st("none")));
    return box;
  }
  const month = s.days.reduce((t, d) => ({ answers: t.answers + d.answers, right: t.right + d.right }), { answers: 0, right: 0 });
  const tiles = el("div", "stats-tiles");
  tiles.append(
    tile(st("tests"), String(s.totals.tests), s.totals.first ? st("since", { date: testDate(s.totals.first) }) : ""),
    tile(st("questions"), String(s.totals.questions), st("right", { pct: pct(s.totals.right, s.totals.questions) })),
    tile(st("month"), month.answers ? `${pct(month.right, month.answers)} %` : "–", st("monthSub", { answers: month.answers })),
    tile(st("streak"), String(s.totals.streak), s.totals.activeDays === 1 ? st("active1") : st("active", { days: s.totals.activeDays })),
  );
  box.append(tiles);

  const history = panel(st("history"));
  history.append(
    legend([["is-right", st("legendRight")], ["is-wrong", st("legendWrong")]]),
    columns(
      s.days.map((d, i) => ({
        parts: [
          { cls: "is-right", value: d.right },
          { cls: "is-wrong", value: d.answers - d.right },
        ],
        tip: st("dayTip", { day: dateLabel(d.day, "long"), right: d.right, answers: d.answers, tests: d.tests }),
        label: i === 0 || i === 14 || i === s.days.length - 1 ? dateLabel(d.day, "short") : "",
      })),
      s.days.filter((d) => d.answers).map((d) => st("dayTip", { day: dateLabel(d.day, "long"), right: d.right, answers: d.answers, tests: d.tests })).join(" ; "),
      "is-history",
    ),
  );
  box.append(history);

  // Each test's score in %, oldest first.
  const scores = panel(st("scores"));
  scores.append(
    columns(
      s.scores.map((t) => ({
        parts: [
          { cls: "is-right", value: pct(t.correct, t.count) },
          { cls: "is-wrong", value: 100 - pct(t.correct, t.count) },
        ],
        tip: st("scoreTip", { date: testDate(t.at), level: levelName(t.level as Level), correct: t.correct, count: t.count }),
        top: `${pct(t.correct, t.count)}`,
      })),
      s.scores.map((t) => st("scoreTip", { date: testDate(t.at), level: levelName(t.level as Level), correct: t.correct, count: t.count })).join(" ; "),
      "is-scores",
    ),
  );
  box.append(scores);

  if (s.topics.length > 0) {
    const topics = panel(st("topics"), st("topicsHint"));
    const list = el("ul", "quiz-stats-topics");
    for (const t of [...s.topics].sort((a, b) => a.right / a.answers - b.right / b.answers || b.answers - a.answers)) {
      const item = el("li", "quiz-stats-topic");
      item.dataset.topic = t.topic;
      const figures = el("span", "quiz-stats-figures", st("topicLine", { right: t.right, answers: t.answers, pct: pct(t.right, t.answers) }));
      if (t.recentAnswers > 0) figures.append(" ", el("span", "quiz-stats-recent", st("recent", { pct: pct(t.recentRight, t.recentAnswers) })));
      item.append(el("span", "quiz-stats-name", topicName(t.topic as Topic)), rateBar(t.right, t.answers), figures);
      list.append(item);
    }
    topics.append(list);
    box.append(topics);
  }

  const levels = panel(st("levels"));
  const table = el("table", "scores quiz-stats-levels");
  const head = el("tr");
  for (const label of [st("level"), st("levelTests"), st("levelRate"), st("levelBest")]) head.append(el("th", undefined, label));
  table.append(head);
  for (const l of s.levels) {
    const row = el("tr");
    row.append(
      el("td", "name", levelName(l.level as Level)),
      el("td", undefined, String(l.tests)),
      el("td", undefined, `${l.right}/${l.questions} · ${pct(l.right, l.questions)} %`),
      el("td", undefined, `${l.best} %`),
    );
    table.append(row);
  }
  levels.append(table);
  box.append(levels);
  return box;
}
