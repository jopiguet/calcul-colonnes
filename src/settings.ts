import { CHEMBIO_LEVELS, LINUX_LEVELS, SQL_LEVELS, CALC_LEVELS, CALC_TOPICS, CF_LEVELS, CF_TOPICS, GITHUB_LEVELS, GITHUB_TOPICS, DEPLOY_LEVELS, DEPLOY_TOPICS, NODE_LEVELS, NODE_TOPICS, LINKML_LEVELS, LINKML_TOPICS, MARX_LEVELS, MARX_TOPICS, ECON_LEVELS, ECON_TOPICS, GCP_LEVELS, GCP_TOPICS, REACT_LEVELS, REACT_TOPICS, TS_LEVELS, TS_TOPICS, RUST_LEVELS, RUST_TOPICS, SQL_TOPICS, CHEMBIO_TOPICS, CHEMISTRY_LEVELS, CHEMISTRY_TOPICS, LINUX_TOPICS, MATH_LEVELS, type Subject, QUIZ_COUNTS, TOPICS, type Level, type Topic } from "../shared/quiz/types";
import type { AnswerMode } from "../shared/quiz/typed";
import type { Operator } from "../shared/types";
import { isLang, type Lang } from "./i18n";
import { isDiscoverActivity, type DiscoverActivity } from "./discover/activities";

/**
 * Settings of this browser, kept in localStorage. Players and scores are not
 * here: they are in the server's database.
 */
export interface Settings {
  lang: Lang;
  /** Maximum of the big number: top number, or dividend. */
  maximum: number;
  /** Maximum of the multiplier and of the divisor. */
  smallLimit: number;
  operators: Operator[];
  /** Which part of the app is shown: the home page or an activity. */
  mode: Mode;
  /** Vocabulary book open in the "vocab" activity (its id on the server). */
  vocabBook: number | null;
  /** The shelf open in the "vocab" activity (language studied, "de"): its page when no book is open, the way back from a book. */
  vocabShelf: string | null;
  /** Workbook open in the "workbook" activity (its id), and its unit (null: the book's page). */
  workbookBook: string | null;
  workbookUnit: number | null;
  /** Language course open in the "lessons" activity (its id), and its lesson (null: the course's page). */
  lessonsCourse: string | null;
  lessonsLesson: string | null;
  /** Lab open in the "discover" activity. */
  discoverActivity: DiscoverActivity;
  /** The mathematics test's level (Intermédiaire is "school", Avancé "university"). */
  quizLevel: Level;
  quizTopics: Topic[];
  /** Which test the "quiz" activity shows: mathematics, or physical chemistry. */
  quizSubject: Subject;
  /** Topics chosen for the physical chemistry test. */
  chemTopics: Topic[];
  /** Level of the physical chemistry test. */
  chemLevel: Level;
  /** Topics chosen for the Linux test. */
  linuxTopics: Topic[];
  /** Topics chosen for the chemistry-and-biology test. */
  chembioTopics: Topic[];
  sqlTopics: Topic[];
  /** Levels of the Linux, chemistry-and-biology and SQL tests. */
  linuxLevel: Level;
  chembioLevel: Level;
  sqlLevel: Level;
  rustTopics: Topic[];
  rustLevel: Level;
  tsTopics: Topic[];
  tsLevel: Level;
  reactTopics: Topic[];
  reactLevel: Level;
  gcpTopics: Topic[];
  gcpLevel: Level;
  cfTopics: Topic[];
  cfLevel: Level;
  githubTopics: Topic[];
  githubLevel: Level;
  deployTopics: Topic[];
  deployLevel: Level;
  nodeTopics: Topic[];
  nodeLevel: Level;
  linkmlTopics: Topic[];
  linkmlLevel: Level;
  marxTopics: Topic[];
  marxLevel: Level;
  econTopics: Topic[];
  econLevel: Level;
  /** Calculus: topics chosen, and level (core or advanced). */
  calcTopics: Topic[];
  calcLevel: Level;
  quizCount: number;
  /** Mix the player's recent mistakes into new tests. */
  quizReview: boolean;
  /** Pick from four options, or type the number where the answer is one. */
  quizMode: AnswerMode;
}

export type Mode = "home" | "columns" | "quiz" | "vocab" | "discover" | "workbook" | "lessons";

export const OPERATORS: Operator[] = ["+", "−", "×", "÷"];

// By 10 up to 100, then by 100 up to 1000. It starts at 20 because the top number is at least 10.
export const LEVELS: number[] = [
  ...Array.from({ length: 9 }, (_, i) => 20 + i * 10),
  ...Array.from({ length: 9 }, (_, i) => 200 + i * 100),
];
export const SMALL_LEVELS: number[] = Array.from({ length: 11 }, (_, i) => 2 + i); // 2…12

const SETTINGS_KEY = "calcul-colonnes.settings";
const LEGACY_MAXIMUM_KEY = "calcul-colonnes.maximum";
const USER_KEY = "calcul-colonnes.user";

function nearest(levels: number[], value: unknown, fallback: number): number {
  const wanted = typeof value === "number" && Number.isFinite(value) ? value : fallback;
  return levels.reduce((best, level) =>
    Math.abs(level - wanted) < Math.abs(best - wanted) ? level : best,
  );
}

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null; // storage unavailable (private mode…): defaults are used
  }
}

function write(key: string, value: string | null): void {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    // the setting just won't be remembered
  }
}

/** First visit: the browser's language if the app has it, French otherwise. */
function browserLanguage(): Lang {
  const code = navigator.language.slice(0, 2);
  return isLang(code) ? code : "fr";
}

export function loadSettings(): Settings {
  let saved: Partial<Record<keyof Settings, unknown>> = {};
  try {
    const parsed: unknown = JSON.parse(read(SETTINGS_KEY) ?? "{}");
    if (typeof parsed === "object" && parsed !== null) saved = parsed;
  } catch {
    // unreadable value: defaults are used
  }
  const legacyMaximum = Number(read(LEGACY_MAXIMUM_KEY) ?? NaN);
  const operators = Array.isArray(saved.operators)
    ? OPERATORS.filter((operator) => (saved.operators as unknown[]).includes(operator))
    : [];
  const quizTopics = Array.isArray(saved.quizTopics)
    ? TOPICS.filter((topic) => (saved.quizTopics as unknown[]).includes(topic))
    : [];
  const chemTopics = Array.isArray(saved.chemTopics)
    ? CHEMISTRY_TOPICS.filter((topic) => (saved.chemTopics as unknown[]).includes(topic))
    : [];
  return {
    mode: saved.mode === "columns" || saved.mode === "quiz" || saved.mode === "vocab" || saved.mode === "discover" || saved.mode === "workbook" || saved.mode === "lessons" ? saved.mode : "home",
    lessonsCourse: typeof saved.lessonsCourse === "string" && /^[a-z][a-z0-9-]{1,30}$/.test(saved.lessonsCourse) ? saved.lessonsCourse : null,
    lessonsLesson: typeof saved.lessonsLesson === "string" && /^[a-z0-9][a-z0-9-]{1,60}$/.test(saved.lessonsLesson) ? saved.lessonsLesson : null,
    workbookBook: typeof saved.workbookBook === "string" && /^[a-z0-9][a-z0-9-]{1,60}$/.test(saved.workbookBook) ? saved.workbookBook : null,
    workbookUnit: typeof saved.workbookUnit === "number" && Number.isInteger(saved.workbookUnit) && saved.workbookUnit >= 0 ? saved.workbookUnit : null,
    vocabBook: typeof saved.vocabBook === "number" && saved.vocabBook > 0 ? saved.vocabBook : null,
    vocabShelf: typeof saved.vocabShelf === "string" && /^[a-z]{2,3}$/.test(saved.vocabShelf) ? saved.vocabShelf : null,
    discoverActivity: isDiscoverActivity(saved.discoverActivity) ? saved.discoverActivity : "dice",
    quizLevel: MATH_LEVELS.includes(saved.quizLevel as Level) ? (saved.quizLevel as Level) : "school",
    quizTopics: quizTopics.length > 0 ? quizTopics : [...TOPICS],
    quizSubject: saved.quizSubject === "chemistry" || saved.quizSubject === "linux" || saved.quizSubject === "chembio" || saved.quizSubject === "sql" || saved.quizSubject === "rust" || saved.quizSubject === "ts" || saved.quizSubject === "react" || saved.quizSubject === "gcp" || saved.quizSubject === "cf" || saved.quizSubject === "github" || saved.quizSubject === "deploy" || saved.quizSubject === "node" || saved.quizSubject === "linkml" || saved.quizSubject === "marx" || saved.quizSubject === "econ" || saved.quizSubject === "calc" ? saved.quizSubject : "maths",
    chemTopics: chemTopics.length > 0 ? chemTopics : [...CHEMISTRY_TOPICS],
    linuxTopics: Array.isArray(saved.linuxTopics) && LINUX_TOPICS.some((t) => (saved.linuxTopics as unknown[]).includes(t))
      ? LINUX_TOPICS.filter((t) => (saved.linuxTopics as unknown[]).includes(t))
      : [...LINUX_TOPICS],
    chembioTopics: Array.isArray(saved.chembioTopics) && CHEMBIO_TOPICS.some((t) => (saved.chembioTopics as unknown[]).includes(t))
      ? CHEMBIO_TOPICS.filter((t) => (saved.chembioTopics as unknown[]).includes(t))
      : [...CHEMBIO_TOPICS],
    sqlTopics: Array.isArray(saved.sqlTopics) && SQL_TOPICS.some((t) => (saved.sqlTopics as unknown[]).includes(t))
      ? SQL_TOPICS.filter((t) => (saved.sqlTopics as unknown[]).includes(t))
      : [...SQL_TOPICS],
    rustTopics: Array.isArray(saved.rustTopics) && RUST_TOPICS.some((t) => (saved.rustTopics as unknown[]).includes(t))
      ? RUST_TOPICS.filter((t) => (saved.rustTopics as unknown[]).includes(t))
      : [...RUST_TOPICS],
    rustLevel: RUST_LEVELS.includes(saved.rustLevel as Level) ? (saved.rustLevel as Level) : "rustBeginner",
    tsTopics: Array.isArray(saved.tsTopics) && TS_TOPICS.some((t) => (saved.tsTopics as unknown[]).includes(t))
      ? TS_TOPICS.filter((t) => (saved.tsTopics as unknown[]).includes(t))
      : [...TS_TOPICS],
    tsLevel: TS_LEVELS.includes(saved.tsLevel as Level) ? (saved.tsLevel as Level) : "tsBeginner",
    reactTopics: Array.isArray(saved.reactTopics) && REACT_TOPICS.some((t) => (saved.reactTopics as unknown[]).includes(t))
      ? REACT_TOPICS.filter((t) => (saved.reactTopics as unknown[]).includes(t))
      : [...REACT_TOPICS],
    reactLevel: REACT_LEVELS.includes(saved.reactLevel as Level) ? (saved.reactLevel as Level) : "reactBeginner",
    gcpTopics: Array.isArray(saved.gcpTopics) && GCP_TOPICS.some((t) => (saved.gcpTopics as unknown[]).includes(t))
      ? GCP_TOPICS.filter((t) => (saved.gcpTopics as unknown[]).includes(t))
      : [...GCP_TOPICS],
    gcpLevel: GCP_LEVELS.includes(saved.gcpLevel as Level) ? (saved.gcpLevel as Level) : "gcpBeginner",
    cfTopics: Array.isArray(saved.cfTopics) && CF_TOPICS.some((t) => (saved.cfTopics as unknown[]).includes(t))
      ? CF_TOPICS.filter((t) => (saved.cfTopics as unknown[]).includes(t))
      : [...CF_TOPICS],
    cfLevel: CF_LEVELS.includes(saved.cfLevel as Level) ? (saved.cfLevel as Level) : "cfBeginner",
    githubTopics: Array.isArray(saved.githubTopics) && GITHUB_TOPICS.some((t) => (saved.githubTopics as unknown[]).includes(t))
      ? GITHUB_TOPICS.filter((t) => (saved.githubTopics as unknown[]).includes(t))
      : [...GITHUB_TOPICS],
    githubLevel: GITHUB_LEVELS.includes(saved.githubLevel as Level) ? (saved.githubLevel as Level) : "githubBeginner",
    deployTopics: Array.isArray(saved.deployTopics) && DEPLOY_TOPICS.some((t) => (saved.deployTopics as unknown[]).includes(t))
      ? DEPLOY_TOPICS.filter((t) => (saved.deployTopics as unknown[]).includes(t))
      : [...DEPLOY_TOPICS],
    deployLevel: DEPLOY_LEVELS.includes(saved.deployLevel as Level) ? (saved.deployLevel as Level) : "deployBeginner",
    nodeTopics: Array.isArray(saved.nodeTopics) && NODE_TOPICS.some((t) => (saved.nodeTopics as unknown[]).includes(t))
      ? NODE_TOPICS.filter((t) => (saved.nodeTopics as unknown[]).includes(t))
      : [...NODE_TOPICS],
    nodeLevel: NODE_LEVELS.includes(saved.nodeLevel as Level) ? (saved.nodeLevel as Level) : "nodeBeginner",
    linkmlTopics: Array.isArray(saved.linkmlTopics) && LINKML_TOPICS.some((t) => (saved.linkmlTopics as unknown[]).includes(t))
      ? LINKML_TOPICS.filter((t) => (saved.linkmlTopics as unknown[]).includes(t))
      : [...LINKML_TOPICS],
    linkmlLevel: LINKML_LEVELS.includes(saved.linkmlLevel as Level) ? (saved.linkmlLevel as Level) : "linkmlBeginner",
    marxTopics: Array.isArray(saved.marxTopics) && MARX_TOPICS.some((t) => (saved.marxTopics as unknown[]).includes(t))
      ? MARX_TOPICS.filter((t) => (saved.marxTopics as unknown[]).includes(t))
      : [...MARX_TOPICS],
    marxLevel: MARX_LEVELS.includes(saved.marxLevel as Level) ? (saved.marxLevel as Level) : "marxBeginner",
    econTopics: Array.isArray(saved.econTopics) && ECON_TOPICS.some((t) => (saved.econTopics as unknown[]).includes(t))
      ? ECON_TOPICS.filter((t) => (saved.econTopics as unknown[]).includes(t))
      : [...ECON_TOPICS],
    econLevel: ECON_LEVELS.includes(saved.econLevel as Level) ? (saved.econLevel as Level) : "econ",
    calcTopics: Array.isArray(saved.calcTopics) && CALC_TOPICS.some((t) => (saved.calcTopics as unknown[]).includes(t))
      ? CALC_TOPICS.filter((t) => (saved.calcTopics as unknown[]).includes(t))
      : [...CALC_TOPICS],
    calcLevel: CALC_LEVELS.includes(saved.calcLevel as Level) ? (saved.calcLevel as Level) : "calc",
    chemLevel: CHEMISTRY_LEVELS.includes(saved.chemLevel as Level) ? (saved.chemLevel as Level) : "chemistry",
    linuxLevel: LINUX_LEVELS.includes(saved.linuxLevel as Level) ? (saved.linuxLevel as Level) : "linux",
    chembioLevel: CHEMBIO_LEVELS.includes(saved.chembioLevel as Level) ? (saved.chembioLevel as Level) : "chembio",
    sqlLevel: SQL_LEVELS.includes(saved.sqlLevel as Level) ? (saved.sqlLevel as Level) : "sql",
    quizCount: nearest(QUIZ_COUNTS, saved.quizCount, 10),
    quizReview: saved.quizReview !== false,
    quizMode: saved.quizMode === "typed" ? "typed" : "choices",
    lang: isLang(saved.lang) ? saved.lang : browserLanguage(),
    maximum: nearest(LEVELS, saved.maximum ?? legacyMaximum, 100),
    smallLimit: nearest(SMALL_LEVELS, saved.smallLimit, 9),
    operators: operators.length > 0 ? operators : ["+", "−"],
  };
}

export function saveSettings(settings: Settings): void {
  write(SETTINGS_KEY, JSON.stringify(settings));
}

export function loadUserId(): number | null {
  const saved = read(USER_KEY);
  return saved === null ? null : Number(saved);
}

export function saveUserId(id: number | null): void {
  write(USER_KEY, id === null ? null : String(id));
}
