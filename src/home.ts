/**
 * Home page of a player: every activity, grouped by subject, each with what is
 * waiting (concepts to review, words due). Opened after choosing a player and
 * from the ← link of every activity.
 */
import { areaOfGroup, type Area } from "../shared/access";
import { button, el } from "./dom";
import { arrangeHome, dueCount } from "./home-layout";
import { appFooter, newsBanner } from "./news";
import { currentLang, type Lang } from "./i18n";
import { qt } from "./quiz-i18n";
import { lessons, store, vocab, workbook, type User, type VocabBookInfo, type VocabProgress } from "./store";
import { workbookStatus } from "./workbook";
import { courseStatus } from "./lessons";
import { lt } from "./lessons-i18n";
import type { CourseInfo } from "../shared/lessons/api";
import { wt } from "./workbook-i18n";
import type { ExerciseBookInfo } from "../shared/exercises/api";
import { bookTitle, shelfApart, shelvesOf, soundsCredit } from "./vocab";
import { langName, vt } from "./vocab-i18n";
import { prt } from "./progress-i18n";
import type { DiscoverActivity } from "./discover/activities";
import { labName } from "./discover/names";
import { CALC_TOPICS, CF_TOPICS, GITHUB_TOPICS, DEPLOY_TOPICS, NODE_TOPICS, LINKML_TOPICS, MARX_TOPICS, CHEMBIO_TOPICS, CHEMISTRY_TOPICS, ECON_TOPICS, LINUX_TOPICS, GCP_TOPICS, REACT_TOPICS, RUST_TOPICS, SQL_TOPICS, TS_TOPICS, type Subject } from "../shared/quiz/types";

const texts = {
  fr: {
    greeting: "Que fait-on, {name} ?",
    maths: "Mathématiques",
    languages: "Langues",
    characters: "Caractères",
    sounds: "Sons",
    soundsNotStarted: "{count} enregistrements à découvrir",
    formulasNotStarted: "{count} formules à découvrir",
    oneSoundDue: "1 son à revoir",
    soundsDue: "{count} sons à revoir",
    columnsText: "Les quatre opérations posées, des unités vers la gauche.",
    quizText: "Dérivées, intégrales, trigonométrie, limites, exponentielles.",
    toReview: "{count} notions à revoir",
    oneToReview: "1 notion à revoir",
    wordsDue: "{count} mots à réviser",
    oneWordDue: "1 mot à réviser",
    upToDate: "À jour",
    notStarted: "{count} mots",
    cardsDue: "{count} cartes à réviser",
    oneCardDue: "1 carte à réviser",
    charsNotStarted: "{count} caractères",
    noBooks: "Aucun livre de vocabulaire importé : voir docs/vocabulary.md.",
    sciences: "Sciences",
    chembio: "Chimie et biologie",
    chembioText: "Équilibrer les équations : combustions, sels, déplacements",
    computing: "Informatique",
    linuxText: "La ligne de commande, des bases aux outils à installer",
    sqlText: "Requêtes, jointures, transactions ; psql, sqlite3 et mysql",
    rustText: "Du premier programme à l'async et l'unsafe, en quatre niveaux",
    tsText: "Les types, et le JavaScript qui tourne dessous, en quatre niveaux",
    reactText: "Composants, état, effets, et la pile autour : Vite, tests, déploiement",
    gcpText: "IAM, comptes de service, réseau et pare-feu, en quatre niveaux",
    cfText: "DNS, cache, WAF, Workers, Zero Trust et IA, en quatre niveaux",
    githubText: "Issues, pull requests, Actions, Dependabot et travail d'équipe, en quatre niveaux",
    deployText: "Pipelines, conteneurs, Terraform, Kubernetes et GitOps, en quatre niveaux",
    nodeText: "Le runtime, les modules, la boucle d'événements, npm et la chaîne d'approvisionnement, en quatre niveaux",
    linkmlText: "Modéliser des données en YAML, les valider, générer code, SQL et RDF, en quatre niveaux",
    economics: "Économie",
    econText: "Fiscalité, bien-être, assurance sociale, travail : notions et graphiques",
    marxText: "Les trois livres du Capital : valeur, plus-value, accumulation, profit, rente, avec un cours",
    calcText: "Limites, dérivées, intégrales, séries, plusieurs variables, Itô : notions et graphiques",
    nothingShown: "Aucune activité n'est ouverte pour ce joueur. Elles se choisissent sur la page Compte.",
    chemistryText: "Chimie physique : calculs et notions, Focus par Focus",
    home: "Accueil",
  },
  es: {
    greeting: "¿Qué hacemos, {name}?",
    maths: "Matemáticas",
    languages: "Idiomas",
    characters: "Caracteres",
    sounds: "Sonidos",
    soundsNotStarted: "{count} grabaciones por descubrir",
    formulasNotStarted: "{count} fórmulas por descubrir",
    oneSoundDue: "1 sonido por repasar",
    soundsDue: "{count} sonidos por repasar",
    columnsText: "Las cuatro operaciones en columnas, de las unidades hacia la izquierda.",
    quizText: "Derivadas, integrales, trigonometría, límites, exponenciales.",
    toReview: "{count} nociones por repasar",
    oneToReview: "1 noción por repasar",
    wordsDue: "{count} palabras por repasar",
    oneWordDue: "1 palabra por repasar",
    upToDate: "Al día",
    notStarted: "{count} palabras",
    cardsDue: "{count} tarjetas por repasar",
    oneCardDue: "1 tarjeta por repasar",
    charsNotStarted: "{count} caracteres",
    noBooks: "No hay libros de vocabulario importados: ver docs/vocabulary.md.",
    sciences: "Ciencias",
    chembio: "Química y biología",
    chembioText: "Ajustar ecuaciones: combustiones, sales, desplazamientos",
    computing: "Informática",
    linuxText: "La línea de órdenes, de lo básico a las herramientas que instalar",
    sqlText: "Consultas, uniones, transacciones; psql, sqlite3 y mysql",
    rustText: "Del primer programa al async y el unsafe, en cuatro niveles",
    tsText: "Los tipos, y el JavaScript que se ejecuta debajo, en cuatro niveles",
    reactText: "Componentes, estado, efectos, y la pila alrededor: Vite, tests, despliegue",
    gcpText: "IAM, cuentas de servicio, red y firewall, en cuatro niveles",
    cfText: "DNS, caché, WAF, Workers, Zero Trust e IA, en cuatro niveles",
    githubText: "Issues, pull requests, Actions, Dependabot y trabajo en equipo, en cuatro niveles",
    deployText: "Pipelines, contenedores, Terraform, Kubernetes y GitOps, en cuatro niveles",
    nodeText: "El runtime, los módulos, el bucle de eventos, npm y la cadena de suministro, en cuatro niveles",
    linkmlText: "Modelar datos en YAML, validarlos, generar código, SQL y RDF, en cuatro niveles",
    economics: "Economía",
    econText: "Impuestos, bienestar, seguro social, trabajo: conceptos y gráficos",
    marxText: "Los tres libros de El capital: valor, plusvalor, acumulación, ganancia, renta, con un curso",
    calcText: "Límites, derivadas, integrales, series, varias variables, Itô: conceptos y gráficas",
    nothingShown: "No hay ninguna actividad abierta para este jugador. Se eligen en la página Cuenta.",
    chemistryText: "Química física: cálculos y conceptos, Focus por Focus",
    home: "Inicio",
  },
  en: {
    greeting: "What shall we do, {name}?",
    maths: "Mathematics",
    languages: "Languages",
    characters: "Characters",
    sounds: "Sounds",
    soundsNotStarted: "{count} recordings to discover",
    formulasNotStarted: "{count} formulas to discover",
    oneSoundDue: "1 sound to review",
    soundsDue: "{count} sounds to review",
    columnsText: "The four operations in columns, from the units leftwards.",
    quizText: "Derivatives, integrals, trigonometry, limits, exponentials.",
    toReview: "{count} concepts to review",
    oneToReview: "1 concept to review",
    wordsDue: "{count} words to review",
    oneWordDue: "1 word to review",
    upToDate: "Up to date",
    notStarted: "{count} words",
    cardsDue: "{count} cards to review",
    oneCardDue: "1 card to review",
    charsNotStarted: "{count} characters",
    noBooks: "No vocabulary book imported: see docs/vocabulary.md.",
    sciences: "Sciences",
    chembio: "Chemistry and biology",
    chembioText: "Balancing equations: combustions, salts, displacements",
    computing: "Computing",
    linuxText: "The command line, from the basics to tools worth installing",
    sqlText: "Queries, joins, transactions; psql, sqlite3 and mysql",
    rustText: "From a first program to async and unsafe, in four levels",
    tsText: "The types, and the JavaScript running underneath, in four levels",
    reactText: "Components, state, effects, and the stack around them: Vite, tests, deployment",
    gcpText: "IAM, service accounts, networking and firewalls, in four levels",
    cfText: "DNS, cache, WAF, Workers, Zero Trust and AI, in four levels",
    githubText: "Issues, pull requests, Actions, Dependabot and teamwork, in four levels",
    deployText: "Pipelines, containers, Terraform, Kubernetes and GitOps, in four levels",
    nodeText: "The runtime, modules, the event loop, npm and the supply chain, in four levels",
    linkmlText: "Model data in YAML, validate it, generate code, SQL and RDF, in four levels",
    economics: "Economics",
    econText: "Taxation, welfare, social insurance, labour: concepts and charts",
    marxText: "The three volumes of Capital: value, surplus value, accumulation, profit, rent, with a course",
    calcText: "Limits, derivatives, integrals, series, several variables, Itô: concepts and graphs",
    nothingShown: "No activity is open for this player. They are chosen on the Account page.",
    chemistryText: "Physical chemistry: calculations and concepts, Focus by Focus",
    home: "Home",
  },
} satisfies Record<Lang, Record<string, string>>;

type HomeKey = keyof (typeof texts)["fr"];
export const ht = (key: HomeKey, values: Record<string, string | number> = {}): string =>
  texts[currentLang()][key].replace(/\{(\w+)\}/g, (_, name: string) => String(values[name] ?? ""));

export type Activity =
  | { mode: "columns" }
  | { mode: "quiz"; subject?: Subject }
  | { mode: "vocab"; book: number }
  /** The books of one language studied, together (src/vocab.ts, shelvesOf). */
  | { mode: "shelf"; lang: string }
  | { mode: "discover"; activity: DiscoverActivity }
  /** A workbook's exercises (src/workbook.ts). */
  | { mode: "workbook"; book: string }
  /** A language course (src/lessons.ts). */
  | { mode: "lessons"; course: string };

export interface HomeContext {
  user: User;
  open(activity: Activity): void;
  /** The overview of the player's progress in every activity. */
  showProgress(): void;
  /** The player's account may hide and show activities: not a player's own login, not a shared player. */
  canHide?: boolean;
  /** Draws the home page again. */
  rerender?: () => void;
  /** The areas the account's type may open (docs/access.md); every area when absent. */
  areas?: readonly Area[];
}

let booksCache: { books: VocabBookInfo[]; at: number } | null = null;
/** The books change only on an import: kept a few minutes, then asked again. */
const BOOKS_FOR = 5 * 60_000;

/** Books on the server; looked up again when none yet, after a while, or on request. */
export async function vocabBooks(): Promise<VocabBookInfo[]> {
  if (!booksCache || booksCache.books.length === 0 || Date.now() - booksCache.at > BOOKS_FOR) {
    booksCache = { books: await vocab.books(), at: Date.now() };
  }
  return booksCache.books;
}

/** The next vocabBooks() asks the server (a book may have been imported). */
export function forgetBooks(): void {
  booksCache = null;
}

/** An activity's id, as stored in a player's hidden list ("columns", "vocab-collins-spanish"…). */
export function activityId(activity: Activity, books: VocabBookInfo[]): string | null {
  switch (activity.mode) {
    case "columns":
      return "columns";
    case "quiz":
      return activity.subject === "chemistry" ? "chemistry" : activity.subject === "linux" ? "linux" : activity.subject === "chembio" ? "chembio" : activity.subject === "sql" ? "sql" : activity.subject === "rust" ? "rust" : activity.subject === "ts" ? "ts" : activity.subject === "react" ? "react" : activity.subject === "gcp" ? "gcp" : activity.subject === "cf" ? "cf" : activity.subject === "github" ? "github" : activity.subject === "deploy" ? "deploy" : activity.subject === "node" ? "node" : activity.subject === "linkml" ? "linkml" : activity.subject === "marx" ? "marx" : activity.subject === "econ" ? "econ" : activity.subject === "calc" ? "calc" : "quiz";
    case "discover":
      return `discover-${activity.activity}`;
    case "vocab": {
      const book = books.find((b) => b.id === activity.book);
      return book ? `vocab-${book.slug}` : null;
    }
    case "shelf":
      // Not hidden on its own: it holds the player's books that are not.
      return null;
    case "workbook":
      return `workbook-${activity.book}`;
    case "lessons":
      return `lessons-${activity.course}`;
  }
}

/** Every activity of the home page, by group: what an account can show or hide for a player. */
/** A language course's books (course-<id>, course-<id>-letters): the course's icon and title, after a separator. */
function courseLabel(book: VocabBookInfo, courses: CourseInfo[], before = ""): string {
  if (!book.slug.startsWith("course-")) return "";
  const c = courses.find((x) => book.slug === `course-${x.id}` || book.slug === `course-${x.id}-letters`);
  return c ? `${before}${c.icon} ${c.title}` : "";
}

export function activityCatalog(books: VocabBookInfo[], exerciseBooks: ExerciseBookInfo[] = [], courses: CourseInfo[] = []): { group: string; activities: { id: string; title: string }[] }[] {
  return [
    { group: ht("maths"), activities: [{ id: "columns", title: qt("modeColumns") }, { id: "quiz", title: qt("modeQuiz") }, { id: "calc", title: qt("modeCalc") }] },
    { group: ht("sciences"), activities: [{ id: "chemistry", title: qt("modeChemistry") }, ...books.filter((b) => b.kind === "formulas").map((b) => ({ id: `vocab-${b.slug}`, title: `📐 ${bookTitle(b)}` }))] },
    { group: ht("computing"), activities: [{ id: "linux", title: qt("modeLinux") }, { id: "sql", title: qt("modeSql") }, { id: "rust", title: qt("modeRust") }, { id: "ts", title: qt("modeTs") }, { id: "react", title: qt("modeReact") }, { id: "gcp", title: qt("modeGcp") }, { id: "cf", title: qt("modeCf") }, { id: "github", title: qt("modeGithub") }, { id: "deploy", title: qt("modeDeploy") }, { id: "node", title: qt("modeNode") }, { id: "linkml", title: qt("modeLinkml") }] },
    { group: ht("economics"), activities: [{ id: "econ", title: qt("modeEcon") }, { id: "marx", title: qt("modeMarx") }] },
    {
      group: ht("languages"),
      activities: books.filter((b) => b.kind !== "characters" && b.kind !== "sounds" && b.kind !== "formulas").map((b) => ({ id: `vocab-${b.slug}`, title: `💬 ${bookTitle(b)}${courseLabel(b, courses, " · ")}` })),
    },
    {
      group: ht("characters"),
      activities: books.filter((b) => b.kind === "characters").map((b) => ({ id: `vocab-${b.slug}`, title: `✍️ ${bookTitle(b)}${courseLabel(b, courses, " · ")}` })),
    },
    {
      group: ht("sounds"),
      activities: books.filter((b) => b.kind === "sounds").map((b) => ({ id: `vocab-${b.slug}`, title: `🎧 ${bookTitle(b)}` })),
    },
    { group: lt("group"), activities: courses.map((c) => ({ id: `lessons-${c.id}`, title: `${c.icon} ${c.title}` })) },
    { group: wt("home"), activities: exerciseBooks.map((b) => ({ id: `workbook-${b.id}`, title: `✏️ ${b.source}` })) },
    {
      group: labName("discover", "group"),
      activities: [
        { id: "discover-dice", title: labName("discover", "diceTitle") },
        { id: "discover-coins", title: labName("discover", "coinsTitle") },
        { id: "discover-puzzles", title: labName("discover", "puzzlesTitle") },
      ],
    },
    {
      group: labName("physics", "group"),
      activities: [
        { id: "discover-throw", title: labName("physics", "throwTitle") },
        { id: "discover-pendulum", title: labName("physics", "pendulumTitle") },
        { id: "discover-lenses", title: labName("physics", "lensesTitle") },
        { id: "discover-circuits", title: labName("physics", "circuitsTitle") },
      ],
    },
    {
      group: labName("astro", "group"),
      activities: [
        { id: "discover-moon", title: labName("astro", "moonTitle") },
        { id: "discover-seasons", title: labName("astro", "seasonsTitle") },
        { id: "discover-eclipses", title: labName("astro", "eclipsesTitle") },
        { id: "discover-planets", title: labName("astro", "planetsTitle") },
      ],
    },
    {
      group: labName("math", "group"),
      activities: [
        { id: "discover-koch", title: labName("math", "kochTitle") },
        { id: "discover-mandelbrot", title: labName("math", "mandelbrotTitle") },
        { id: "discover-chaosgame", title: labName("math", "chaosTitle") },
        { id: "discover-lorenz", title: labName("math", "lorenzTitle") },
        { id: "discover-logistic", title: labName("math", "logisticTitle") },
      ],
    },
    {
      group: ht("chembio"),
      activities: [
        { id: "chembio", title: qt("modeChemBio") },
        { id: "discover-molecules", title: labName("bio", "moleculesTitle") },
        { id: "discover-genetics", title: labName("bio", "geneticsTitle") },
        { id: "discover-cells", title: labName("bio", "cellsTitle") },
        { id: "discover-ecology", title: labName("bio", "ecologyTitle") },
      ],
    },
  ];
}

/** One activity: what it is, and what is waiting there. */
function card(
  activity: string,
  title: string,
  text: string,
  status: { text: string; waiting: boolean } | null,
  onOpen: () => void,
): HTMLElement {
  const b = button("activity", "", onOpen);
  b.dataset.activity = activity;
  b.append(el("span", "activity-title", title), el("span", "activity-text", text));
  if (status) b.append(el("span", `activity-status${status.waiting ? " waiting" : ""}`, status.text));
  // What waits there: such a card comes first in its group, and its group first (docs/home.md#arranging).
  const due = dueCount(status);
  if (due > 0) b.dataset.due = String(due);
  return b;
}

export async function homeView(ctx: HomeContext): Promise<HTMLElement> {
  const wrap = el("section", "home");
  const head = el("div", "home-head");
  const progressLink = button("ghost small home-progress", qt("progress"), ctx.showProgress);
  progressLink.title = prt("chipLabel");
  head.append(el("h1", "title home-title", ht("greeting", { name: ctx.user.name })), progressLink);
  wrap.append(head);

  // What is waiting, fetched together; a failure leaves the cards without status.
  const [profile, books, progress, exerciseBooks, courses] = await Promise.all([
    store.profile(ctx.user.id).catch(() => null),
    vocabBooks().catch(() => [] as VocabBookInfo[]),
    vocab.progress(ctx.user.id).catch(() => null as VocabProgress | null),
    workbook.books(ctx.user.id).catch(() => [] as ExerciseBookInfo[]),
    lessons.courses(ctx.user.id).catch(() => [] as CourseInfo[]),
  ]);

  const maths = el("div", "activity-group");
  maths.append(el("h2", "activity-group-title", ht("maths")));
  // Kinds of question to review, by subject.
  const subjectOfTopic = (topic: string): Subject =>
    (CHEMISTRY_TOPICS as string[]).includes(topic)
      ? "chemistry"
      : (LINUX_TOPICS as string[]).includes(topic)
        ? "linux"
        : (CHEMBIO_TOPICS as string[]).includes(topic)
          ? "chembio"
          : (SQL_TOPICS as string[]).includes(topic)
            ? "sql"
            : (RUST_TOPICS as string[]).includes(topic)
              ? "rust"
              : (TS_TOPICS as string[]).includes(topic)
                ? "ts"
                : (REACT_TOPICS as string[]).includes(topic)
                  ? "react"
                  : (GCP_TOPICS as string[]).includes(topic)
                    ? "gcp"
                    : (CF_TOPICS as string[]).includes(topic)
                      ? "cf"
                    : (GITHUB_TOPICS as string[]).includes(topic)
                      ? "github"
                    : (DEPLOY_TOPICS as string[]).includes(topic)
                      ? "deploy"
                    : (NODE_TOPICS as string[]).includes(topic)
                      ? "node"
                    : (LINKML_TOPICS as string[]).includes(topic)
                      ? "linkml"
                    : (MARX_TOPICS as string[]).includes(topic)
                      ? "marx"
                    : (ECON_TOPICS as string[]).includes(topic)
                      ? "econ"
                      : (CALC_TOPICS as string[]).includes(topic)
                        ? "calc"
                        : "maths";
  const toReview = (subject: Subject): number =>
    profile ? profile.skills.filter((s) => s.status === "review" && subjectOfTopic(s.topic) === subject).length : 0;
  const reviewStatus = (n: number): { text: string; waiting: boolean } | null =>
    n > 0 ? { text: n === 1 ? ht("oneToReview") : ht("toReview", { count: n }), waiting: true } : null;
  const review = toReview("maths");
  const grid = el("div", "activity-grid");
  grid.append(
    card("columns", qt("modeColumns"), ht("columnsText"), null, () => ctx.open({ mode: "columns" })),
    card(
      "quiz",
      qt("modeQuiz"),
      ht("quizText"),
      review > 0 ? { text: review === 1 ? ht("oneToReview") : ht("toReview", { count: review }), waiting: true } : null,
      () => ctx.open({ mode: "quiz", subject: "maths" }),
    ),
    // Calculus: concept questions from the books, and questions read on graphs (docs/question-generators.md#calculus).
    card("calc", qt("modeCalc"), ht("calcText"), reviewStatus(toReview("calc")), () => ctx.open({ mode: "quiz", subject: "calc" })),
  );
  maths.append(grid);

  const sciences = el("div", "activity-group");
  sciences.append(el("h2", "activity-group-title", ht("sciences")));
  const chemReview = toReview("chemistry");
  const labs = el("div", "activity-grid");
  labs.append(
    card(
      "chemistry",
      qt("modeChemistry"),
      ht("chemistryText"),
      chemReview > 0 ? { text: chemReview === 1 ? ht("oneToReview") : ht("toReview", { count: chemReview }), waiting: true } : null,
      () => ctx.open({ mode: "quiz", subject: "chemistry" }),
    ),
  );
  sciences.append(labs);

  // Chemistry and biology: the balancing test (docs/question-generators.md#balancing-equations), then the labs (docs/discover.md).
  const chembio = el("div", "activity-group");
  chembio.append(el("h2", "activity-group-title", ht("chembio")));
  const bench = el("div", "activity-grid");
  bench.append(
    card("chembio", qt("modeChemBio"), ht("chembioText"), reviewStatus(toReview("chembio")), () => ctx.open({ mode: "quiz", subject: "chembio" })),
    card("discover-molecules", labName("bio", "moleculesTitle"), labName("bio", "moleculesText"), null, () => ctx.open({ mode: "discover", activity: "molecules" })),
    card("discover-genetics", labName("bio", "geneticsTitle"), labName("bio", "geneticsText"), null, () => ctx.open({ mode: "discover", activity: "genetics" })),
    card("discover-cells", labName("bio", "cellsTitle"), labName("bio", "cellsText"), null, () => ctx.open({ mode: "discover", activity: "cells" })),
    card("discover-ecology", labName("bio", "ecologyTitle"), labName("bio", "ecologyText"), null, () => ctx.open({ mode: "discover", activity: "ecology" })),
  );
  chembio.append(bench);

  // Mathematical curiosities: fractals and chaos (docs/discover.md#mathematical-curiosities).
  const curiosities = el("div", "activity-group");
  curiosities.append(el("h2", "activity-group-title", labName("math", "group")));
  const oddities = el("div", "activity-grid");
  oddities.append(
    card("discover-koch", labName("math", "kochTitle"), labName("math", "kochText"), null, () => ctx.open({ mode: "discover", activity: "koch" })),
    card("discover-mandelbrot", labName("math", "mandelbrotTitle"), labName("math", "mandelbrotText"), null, () => ctx.open({ mode: "discover", activity: "mandelbrot" })),
    card("discover-chaosgame", labName("math", "chaosTitle"), labName("math", "chaosText"), null, () => ctx.open({ mode: "discover", activity: "chaosgame" })),
    card("discover-lorenz", labName("math", "lorenzTitle"), labName("math", "lorenzText"), null, () => ctx.open({ mode: "discover", activity: "lorenz" })),
    card("discover-logistic", labName("math", "logisticTitle"), labName("math", "logisticText"), null, () => ctx.open({ mode: "discover", activity: "logistic" })),
  );
  curiosities.append(oddities);

  const computing = el("div", "activity-group");
  computing.append(el("h2", "activity-group-title", ht("computing")));
  const shell = el("div", "activity-grid");
  shell.append(card("linux", qt("modeLinux"), ht("linuxText"), reviewStatus(toReview("linux")), () => ctx.open({ mode: "quiz", subject: "linux" })),
    card("sql", qt("modeSql"), ht("sqlText"), reviewStatus(toReview("sql")), () => ctx.open({ mode: "quiz", subject: "sql" })),
    card("rust", qt("modeRust"), ht("rustText"), reviewStatus(toReview("rust")), () => ctx.open({ mode: "quiz", subject: "rust" })),
    card("ts", qt("modeTs"), ht("tsText"), reviewStatus(toReview("ts")), () => ctx.open({ mode: "quiz", subject: "ts" })),
    card("react", qt("modeReact"), ht("reactText"), reviewStatus(toReview("react")), () => ctx.open({ mode: "quiz", subject: "react" })),
    card("gcp", qt("modeGcp"), ht("gcpText"), reviewStatus(toReview("gcp")), () => ctx.open({ mode: "quiz", subject: "gcp" })),
    card("cf", qt("modeCf"), ht("cfText"), reviewStatus(toReview("cf")), () => ctx.open({ mode: "quiz", subject: "cf" })),
    card("github", qt("modeGithub"), ht("githubText"), reviewStatus(toReview("github")), () => ctx.open({ mode: "quiz", subject: "github" })),
    card("deploy", qt("modeDeploy"), ht("deployText"), reviewStatus(toReview("deploy")), () => ctx.open({ mode: "quiz", subject: "deploy" })),
    card("node", qt("modeNode"), ht("nodeText"), reviewStatus(toReview("node")), () => ctx.open({ mode: "quiz", subject: "node" })),
    card("linkml", qt("modeLinkml"), ht("linkmlText"), reviewStatus(toReview("linkml")), () => ctx.open({ mode: "quiz", subject: "linkml" })),
  );
  computing.append(shell);

  // Public economics: concept questions from the books, and calculations on the classic diagrams. Marx's Capital: a course and its test.
  const economics = el("div", "activity-group");
  economics.append(el("h2", "activity-group-title", ht("economics")));
  const desk = el("div", "activity-grid");
  desk.append(
    card("econ", qt("modeEcon"), ht("econText"), reviewStatus(toReview("econ")), () => ctx.open({ mode: "quiz", subject: "econ" })),
    card("marx", qt("modeMarx"), ht("marxText"), reviewStatus(toReview("marx")), () => ctx.open({ mode: "quiz", subject: "marx" })),
  );
  economics.append(desk);

  const languages = el("div", "activity-group");
  languages.append(el("h2", "activity-group-title", ht("languages")));
  const shelf = el("div", "activity-grid");
  // Alphabets, kana, kanji, ancient scripts: the characters books, a group of their own (docs/home.md).
  const characters = el("div", "activity-group");
  characters.append(el("h2", "activity-group-title", ht("characters")));
  const signGrid = el("div", "activity-grid");
  // Sounds to recognise (birds first, docs/birds.md): a group of their own.
  const soundGroup = el("div", "activity-group");
  soundGroup.append(el("h2", "activity-group-title", ht("sounds")));
  const soundGrid = el("div", "activity-grid");
  // A language with several books: one card for them all (its page opens each), unless the player keeps them apart.
  const hiddenBooks = new Set(ctx.user.hidden ?? []);
  // Every book, the language courses' words and letters included (course-<id>, course-<id>-letters): a language
  // studied only through its course still has its card, and its words due are counted with the others of the language.
  const ownBooks = [...books].sort((a, b) => Number(a.slug.startsWith("course-")) - Number(b.slug.startsWith("course-")));
  const labelOf = (b: VocabBookInfo): string => courseLabel(b, courses) || b.title;
  const shown = ownBooks.filter((b) => !hiddenBooks.has(`vocab-${b.slug}`));
  const grouped = new Map(shelvesOf(shown).filter((s) => !shelfApart(s.lang)).map((s) => [s.lang, s]));
  const placed = new Set<string>();
  for (const book of ownBooks) {
    const together = book.kind !== "characters" && book.kind !== "sounds" && book.kind !== "formulas" && !hiddenBooks.has(`vocab-${book.slug}`) ? grouped.get(book.term) : undefined;
    if (together) {
      if (placed.has(together.lang)) continue;
      placed.add(together.lang);
      const due = together.books.reduce((sum, b) => sum + (progress?.books[b.id]?.due ?? 0), 0);
      const started = together.books.some((b) => (progress?.books[b.id]?.started ?? 0) > 0);
      const words = together.books.reduce((sum, b) => sum + b.entries, 0);
      const status = due > 0
        ? { text: due === 1 ? ht("oneWordDue") : ht("wordsDue", { count: due }), waiting: true }
        : started ? { text: ht("upToDate"), waiting: false } : { text: ht("notStarted", { count: words }), waiting: false };
      const shelfCard = card(`vocab-shelf-${together.lang}`, `📚 ${vt("title", { lang: langName(together.lang) })}`, together.books.map(labelOf).join(" · "), status, () =>
        ctx.open({ mode: "shelf", lang: together.lang }),
      );
      // Removing the shelf from the home page hides its books.
      shelfCard.dataset.hides = together.books.map((b) => `vocab-${b.slug}`).join(" ");
      shelf.append(shelfCard);
      continue;
    }
    const mine = progress?.books[book.id];
    const signs = book.kind === "characters";
    // The formula book: with the sciences (docs/formulas.md).
    if (book.kind === "formulas") {
      const status =
        mine && mine.due > 0
          ? { text: mine.due === 1 ? ht("oneCardDue") : ht("cardsDue", { count: mine.due }), waiting: true }
          : mine && mine.started > 0
            ? { text: ht("upToDate"), waiting: false }
            : { text: ht("formulasNotStarted", { count: book.entries }), waiting: false };
      labs.append(card(`vocab-${book.slug}`, `📐 ${bookTitle(book)}`, vt("formulasLine"), status, () => ctx.open({ mode: "vocab", book: book.id })));
      continue;
    }
    if (book.kind === "sounds") {
      const heard =
        mine && mine.due > 0
          ? { text: mine.due === 1 ? ht("oneSoundDue") : ht("soundsDue", { count: mine.due }), waiting: true }
          : mine && mine.started > 0
            ? { text: ht("upToDate"), waiting: false }
            : { text: ht("soundsNotStarted", { count: book.entries }), waiting: false };
      soundGrid.append(card(`vocab-${book.slug}`, `🎧 ${bookTitle(book)}`, book.credit ? soundsCredit(book) : "", heard, () => ctx.open({ mode: "vocab", book: book.id })));
      continue;
    }
    const status =
      mine && mine.due > 0
        ? signs
          ? { text: mine.due === 1 ? ht("oneCardDue") : ht("cardsDue", { count: mine.due }), waiting: true }
          : { text: mine.due === 1 ? ht("oneWordDue") : ht("wordsDue", { count: mine.due }), waiting: true }
        : mine && mine.started > 0
          ? { text: ht("upToDate"), waiting: false }
          : { text: ht(signs ? "charsNotStarted" : "notStarted", { count: book.entries }), waiting: false };
    (signs ? signGrid : shelf).append(
      card(`vocab-${book.slug}`, `${signs ? "✍️" : "💬"} ${bookTitle(book)}`, labelOf(book), status, () =>
        ctx.open({ mode: "vocab", book: book.id }),
      ),
    );
  }
  if (!ownBooks.some((b) => b.kind !== "characters" && b.kind !== "sounds" && b.kind !== "formulas")) shelf.append(el("p", "empty small", ht("noBooks")));
  languages.append(shelf);
  characters.append(signGrid);
  soundGroup.append(soundGrid);

  // Language courses: lessons with their exercises and words (docs/language-courses.md); a group of their own, before the vocabulary.
  const courseGroup = el("div", "activity-group");
  courseGroup.append(el("h2", "activity-group-title", lt("group")));
  const desksOfCourses = el("div", "activity-grid");
  for (const c of courses) {
    desksOfCourses.append(card(`lessons-${c.id}`, `${c.icon} ${c.title}`, c.description, courseStatus(c), () => ctx.open({ mode: "lessons", course: c.id })));
  }
  courseGroup.append(desksOfCourses);

  // Workbooks: the exercises of a book, filled in on its pages (docs/exercises.md); a group of their own.
  const workbooks = el("div", "activity-group");
  workbooks.append(el("h2", "activity-group-title", wt("home")));
  const desks = el("div", "activity-grid");
  for (const b of exerciseBooks) {
    desks.append(card(`workbook-${b.id}`, `✏️ ${b.source}`, `${b.title} · ${wt("homeText")}`, workbookStatus(b), () => ctx.open({ mode: "workbook", book: b.id })));
  }
  workbooks.append(desks);

  // Discover: experiments rather than exercises (docs/discover.md).
  const discover = el("div", "activity-group");
  discover.append(el("h2", "activity-group-title", labName("discover", "group")));
  const lab = el("div", "activity-grid");
  lab.append(
    card("discover-dice", labName("discover", "diceTitle"), labName("discover", "diceText"), null, () => ctx.open({ mode: "discover", activity: "dice" })),
    card("discover-coins", labName("discover", "coinsTitle"), labName("discover", "coinsText"), null, () => ctx.open({ mode: "discover", activity: "coins" })),
    card("discover-puzzles", labName("discover", "puzzlesTitle"), labName("discover", "puzzlesText"), null, () => ctx.open({ mode: "discover", activity: "puzzles" })),
  );
  discover.append(lab);

  // The physics playground: the same pattern, with simulations (docs/discover.md).
  const physics = el("div", "activity-group");
  physics.append(el("h2", "activity-group-title", labName("physics", "group")));
  const playground = el("div", "activity-grid");
  playground.append(
    card("discover-throw", labName("physics", "throwTitle"), labName("physics", "throwText"), null, () => ctx.open({ mode: "discover", activity: "throw" })),
    card("discover-pendulum", labName("physics", "pendulumTitle"), labName("physics", "pendulumText"), null, () => ctx.open({ mode: "discover", activity: "pendulum" })),
    card("discover-lenses", labName("physics", "lensesTitle"), labName("physics", "lensesText"), null, () => ctx.open({ mode: "discover", activity: "lenses" })),
    card("discover-circuits", labName("physics", "circuitsTitle"), labName("physics", "circuitsText"), null, () => ctx.open({ mode: "discover", activity: "circuits" })),
  );
  physics.append(playground);

  // Astronomy: geometric models of the sky, the same pattern again.
  const astronomy = el("div", "activity-group");
  astronomy.append(el("h2", "activity-group-title", labName("astro", "group")));
  const sky = el("div", "activity-grid");
  sky.append(
    card("discover-moon", labName("astro", "moonTitle"), labName("astro", "moonText"), null, () => ctx.open({ mode: "discover", activity: "moon" })),
    card("discover-seasons", labName("astro", "seasonsTitle"), labName("astro", "seasonsText"), null, () => ctx.open({ mode: "discover", activity: "seasons" })),
    card("discover-eclipses", labName("astro", "eclipsesTitle"), labName("astro", "eclipsesText"), null, () => ctx.open({ mode: "discover", activity: "eclipses" })),
    card("discover-planets", labName("astro", "planetsTitle"), labName("astro", "planetsText"), null, () => ctx.open({ mode: "discover", activity: "planets" })),
  );
  astronomy.append(sky);

  // Each group on one line, opened by its title; in the player's order, what waits first; arranged from a card's "⋯"
  // (docs/home.md#arranging). Activities the player's account hides are not shown; a group left empty goes too.
  const catalog = activityCatalog(books, exerciseBooks, courses);
  const titled = (group: HTMLElement): string => group.querySelector(".activity-group-title")?.textContent ?? "";
  // The groups of the areas the account's type may open (docs/access.md).
  const areaOpen = (group: string): boolean => {
    const area = areaOfGroup(group);
    return !ctx.areas || area === null || ctx.areas.includes(area);
  };
  const named: [string, HTMLElement][] = ([
    ["maths", maths], ["sciences", sciences], ["computing", computing], ["economics", economics], ["courses", courseGroup],
    ["languages", languages], ["characters", characters], ["sounds", soundGroup], ["workbooks", workbooks], ["discover", discover], ["physics", physics], ["astronomy", astronomy],
    ["curiosities", curiosities], ["chembio", chembio],
  ] as [string, HTMLElement][]).filter(([id]) => areaOpen(id));

  // A new player, on its own account: what it would like to learn, once (docs/home.md#welcome).
  const untouched =
    profile !== null &&
    profile.skills.length === 0 &&
    profile.operators.every((o) => o.total === 0) &&
    Object.values(progress?.books ?? {}).every((b) => b.started === 0) &&
    courses.every((c) => c.done === 0);
  if (ctx.canHide && untouched && !ctx.user.layout?.welcomed && !ctx.user.layout?.groups && (ctx.user.hidden ?? []).length === 0) {
    const { welcomeView } = await import("./welcome");
    return welcomeView({
      user: ctx.user,
      groups: named
        .map(([id, group]) => ({ id, activities: catalog.find((g) => g.group === titled(group))?.activities.map((a) => a.id) ?? [] }))
        .filter((g) => g.activities.length > 0),
      saveHidden: (hidden) => store.setHidden(ctx.user.id, hidden),
      saveLayout: (layout) => store.setLayout(ctx.user.id, layout),
      done: () => ctx.rerender?.(),
    });
  }
  const arranged = arrangeHome(
    named.map(([id, group]) => ({ id, el: group })),
    {
      user: ctx.user,
      canHide: ctx.canHide ?? false,
      addable: (groupId, hidden) => {
        const group = named.find(([id]) => id === groupId)?.[1];
        const name = group ? titled(group) : "";
        return (catalog.find((g) => g.group === name)?.activities ?? []).filter((a) => hidden.has(a.id));
      },
      saveLayout: (layout) => store.setLayout(ctx.user.id, layout),
      saveHidden: (hidden) => store.setHidden(ctx.user.id, hidden),
      rerender: () => ctx.rerender?.(),
    },
  );
  if (arranged.querySelector(".activity-group") === null) wrap.append(el("p", "empty", ht("nothingShown")));
  else wrap.append(arranged);
  // The release news once, then the foot: version, news, feedback, privacy.
  const news = newsBanner();
  if (news) head.after(news);
  wrap.append(appFooter("home"));
  return wrap;
}

/** The link back to the home page, with the activity's name. */
export function activityBar(title: string, onHome: () => void): HTMLElement {
  const bar = el("nav", "activity-bar");
  const back = button("ghost small home-link", `← ${ht("home")}`, onHome);
  bar.append(back);
  if (title) bar.append(el("span", "activity-bar-title", title));
  return bar;
}
