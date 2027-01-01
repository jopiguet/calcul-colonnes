/**
 * The first page of a new player (docs/home.md#welcome): what they would like to learn, in a few
 * choices. What is not chosen is hidden from the home page, as "⋯ → Hide" would do, and can be put
 * back the same way. Shown once: the choice, or "Show everything", is kept in the home layout
 * (`welcomed`), and a player who has already worked never sees it.
 */
import type { HomeLayout } from "../shared/types";
import { button, el } from "./dom";
import { currentLang, type Lang } from "./i18n";
import type { User } from "./store";

/** One choice: the home groups it keeps. */
export const INTERESTS: { id: string; icon: string; groups: string[] }[] = [
  { id: "maths", icon: "🔢", groups: ["maths", "curiosities"] },
  { id: "sciences", icon: "🔬", groups: ["sciences", "physics", "astronomy", "chembio"] },
  { id: "languages", icon: "🌍", groups: ["languages", "characters", "courses"] },
  { id: "computing", icon: "💻", groups: ["computing"] },
  { id: "economics", icon: "📊", groups: ["economics"] },
  { id: "discover", icon: "🎲", groups: ["discover"] },
  { id: "sounds", icon: "🎧", groups: ["sounds"] },
];

const TEXTS = {
  fr: {
    title: "Bienvenue, {name} !",
    lead: "Qu'est-ce qui t'intéresse ? Choisis un ou plusieurs domaines : la page d'accueil ne montrera qu'eux.",
    maths: "Mathématiques", mathsLine: "Calcul en colonnes, QCM, analyse, curiosités",
    sciences: "Sciences", sciencesLine: "Chimie physique, physique, astronomie, biologie",
    languages: "Langues", languagesLine: "Vocabulaire, cours, écritures",
    computing: "Informatique", computingLine: "Linux, SQL, Rust, TypeScript, le cloud…",
    economics: "Économie", economicsLine: "Économie publique, Le Capital",
    discover: "Découvrir", discoverLine: "Dés, pièces et énigmes",
    sounds: "Sons", soundsLine: "Chants d'oiseaux, notes",
    start: "Commencer",
    all: "Tout montrer",
    later: "Tu pourras tout changer plus tard : « ⋯ » sur une carte.",
  },
  es: {
    title: "¡Bienvenido/a, {name}!",
    lead: "¿Qué te interesa? Elige uno o varios campos: la página de inicio solo mostrará esos.",
    maths: "Matemáticas", mathsLine: "Cálculo en columnas, tests, análisis, curiosidades",
    sciences: "Ciencias", sciencesLine: "Química física, física, astronomía, biología",
    languages: "Idiomas", languagesLine: "Vocabulario, cursos, escrituras",
    computing: "Informática", computingLine: "Linux, SQL, Rust, TypeScript, la nube…",
    economics: "Economía", economicsLine: "Economía pública, El Capital",
    discover: "Descubrir", discoverLine: "Dados, monedas y enigmas",
    sounds: "Sonidos", soundsLine: "Cantos de aves, notas",
    start: "Empezar",
    all: "Mostrar todo",
    later: "Podrás cambiarlo todo más tarde: «⋯» en una tarjeta.",
  },
  en: {
    title: "Welcome, {name}!",
    lead: "What are you interested in? Pick one or more areas: the home page will show only those.",
    maths: "Mathematics", mathsLine: "Column arithmetic, tests, calculus, curiosities",
    sciences: "Sciences", sciencesLine: "Physical chemistry, physics, astronomy, biology",
    languages: "Languages", languagesLine: "Vocabulary, courses, scripts",
    computing: "Computing", computingLine: "Linux, SQL, Rust, TypeScript, the cloud…",
    economics: "Economics", economicsLine: "Public economics, Capital",
    discover: "Discover", discoverLine: "Dice, coins and puzzles",
    sounds: "Sounds", soundsLine: "Birdsong, notes",
    start: "Start",
    all: "Show everything",
    later: "You can change it all later: “⋯” on a card.",
  },
} satisfies Record<Lang, Record<string, string>>;

type Key = keyof (typeof TEXTS)["fr"];
const wt = (key: Key, values: Record<string, string> = {}): string =>
  (TEXTS[currentLang()] as Record<Key, string>)[key].replace(/\{(\w+)\}/g, (_, k: string) => values[k] ?? "");

/** An area of the app with its icon, as the welcome page names it (the owner's access grid uses it too). */
export const areaLabel = (id: string): string => {
  const interest = INTERESTS.find((i) => i.id === id);
  return interest ? `${interest.icon} ${wt(interest.id as Key)}` : id;
};

export interface WelcomeContext {
  user: User;
  /** The home groups that have activities, with them. */
  groups: { id: string; activities: string[] }[];
  saveHidden(hidden: string[]): Promise<void>;
  saveLayout(layout: HomeLayout): Promise<void>;
  /** The home page, drawn again once the choice is saved. */
  done(): void;
}

export function welcomeView(ctx: WelcomeContext): HTMLElement {
  const wrap = el("section", "sheet welcome");
  wrap.append(el("h1", "title", wt("title", { name: ctx.user.name })), el("p", "welcome-lead", wt("lead")));
  const present = new Set(ctx.groups.map((g) => g.id));
  const picked = new Set<string>();
  const list = el("div", "welcome-choices");
  list.setAttribute("role", "group");
  list.setAttribute("aria-label", wt("lead"));
  const start = button("primary welcome-start", wt("start"), () => void finish(true));
  start.disabled = true;
  for (const interest of INTERESTS) {
    if (!interest.groups.some((g) => present.has(g))) continue;
    const choice = button("welcome-choice", "", () => {
      if (picked.has(interest.id)) picked.delete(interest.id);
      else picked.add(interest.id);
      choice.setAttribute("aria-pressed", String(picked.has(interest.id)));
      start.disabled = picked.size === 0;
    });
    choice.dataset.interest = interest.id;
    choice.setAttribute("aria-pressed", "false");
    const words = el("span", "welcome-words");
    words.append(el("span", "welcome-name", wt(interest.id as Key)), el("span", "welcome-line", wt(`${interest.id}Line` as Key)));
    choice.append(el("span", "welcome-icon", interest.icon), words);
    list.append(choice);
  }
  const actions = el("div", "actions wrap");
  const all = button("ghost welcome-all", wt("all"), () => void finish(false));
  actions.append(start, all);
  wrap.append(list, actions, el("p", "hint", wt("later")));

  async function finish(choose: boolean): Promise<void> {
    start.disabled = true;
    all.disabled = true;
    const layout: HomeLayout = { ...(ctx.user.layout ?? {}), welcomed: true };
    if (choose) {
      const kept = new Set(INTERESTS.filter((i) => picked.has(i.id)).flatMap((i) => i.groups));
      const hidden = ctx.groups.filter((g) => !kept.has(g.id)).flatMap((g) => g.activities);
      // The chosen groups first, opened.
      layout.groups = [...ctx.groups.map((g) => g.id).filter((g) => kept.has(g)), ...ctx.groups.map((g) => g.id).filter((g) => !kept.has(g))];
      await ctx.saveHidden(hidden).catch(() => undefined);
      ctx.user.hidden = hidden;
    }
    await ctx.saveLayout(layout).catch(() => undefined);
    ctx.user.layout = layout;
    ctx.done();
  }
  return wrap;
}
