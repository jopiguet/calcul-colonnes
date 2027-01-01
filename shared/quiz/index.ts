/**
 * Multiple-choice tests in mathematics, generated from a seed.
 *
 * The same code runs in the browser (to show the test) and on the server (to
 * grade it): given the seed, level, topics and number of questions, both get
 * exactly the same questions and options in the same order.
 */
import { derivatives } from "./derivatives";
import { explog } from "./explog";
import { integrals } from "./integrals";
import { limits } from "./limits";
import { createRng, type Rng } from "./rng";
import { trigonometry } from "./trigonometry";
import { probability } from "./probability";
import { sequences } from "./sequences";
import { complex } from "./complex";
import { odes } from "./odes";
import { linear } from "./linear";
import { functions } from "./functions";
import { geometry } from "./geometry";
import { graphs } from "./graphs";
import { multivariable } from "./multivariable";
import { series } from "./series";
import { gases } from "./gases";
import { tsBasics, tsFunctions, tsObjects, tsNarrowing, tsGenerics, tsTypeLevel, tsRuntime, tsTooling } from "./typescript";
import { reactComponents, reactState, reactEffects, reactRendering, reactData, reactTyping, reactTooling, reactTesting } from "./react";
import { calcLimits, calcDerivatives, calcApplications, calcIntegrals, calcTranscendental, calcTechniques, calcOde, calcParametric, calcSeries, calcVectors, calcMultivariable, calcVectorCalculus, calcStochastic } from "./calc";
import { econWelfare, econMarketFailure, econPublicChoice, econIncidence, econOptimalTax, econTaxDesign, econSocialInsurance, econRedistribution, econLabour } from "./econ";
import { gcpHierarchy, gcpIam, gcpServiceAccounts, gcpSecurity, gcpNetworking, gcpCompute, gcpStorage, gcpOperations } from "./gcp";
import { cfDns, cfTls, cfCache, cfSecurity, cfWorkers, cfStorage, cfZeroTrust, cfAi } from "./cf";
import { ghRepos, ghIssues, ghPulls, ghTeams, ghProtection, ghActions, ghSecurity, ghSupply, ghApps, ghPlatform } from "./github";
import { depBasics, depContainers, depStrategies, depOperations, depIac, depTerraform, depKubernetes, depGitops } from "./deploy";
import { ndRuntime, ndModules, ndAsync, ndApis, ndPackages, ndDeps, ndPublish, ndSecurity } from "./node";
import { lmSchema, lmClasses, lmTypes, lmConstraints, lmData, lmGenerators, lmSemantics, lmPractice } from "./linkml";
import { marxCommodity, marxMoney, marxSurplus, marxWorkingDay, marxRelative, marxWages, marxAccumulation, marxPrimitive, marxCirculation, marxReproduction, marxProfit, marxCredit } from "./marx";
import { rustBasics, rustOwnership, rustTypes, rustErrors, rustCollections, rustConcurrency, rustCargo, rustUnsafe } from "./rust";
import { sqlSelect, sqlAggregate, sqlJoins, sqlModify, sqlPostgres, sqlSqlite, sqlMysql, sqlPractice } from "./sql";
import { linuxFiles, linuxText, linuxShell, linuxProcesses, linuxSystem, linuxNetwork, linuxTools, linuxScripting, linuxGit, linuxVim } from "./linux";
import { firstLaw } from "./firstlaw";
import { secondLaw } from "./secondlaw";
import { phases } from "./phases";
import { mixtures } from "./mixtures";
import { equilibrium } from "./equilibrium";
import { balancing } from "./balancing";
import { quantum } from "./quantum";
import { atoms } from "./atoms";
import { kinetics, dynamics } from "./kinetics";
import { spectroscopy, resonance } from "./spectroscopy";
import { statistical } from "./statistical";
import { bankLevelOf, bankSkills, bankTopicsOf, currentBank, type BankLevel } from "./bank";
import { LEVELS_VERSION, TOPICS, type Draft, type Generator, type Level, type Option, type Question, type Topic, type Verify } from "./types";
import { STANDARD } from "./standard";

export * from "./types";
export * from "./progress";
export * from "./typed";
export * from "./bank";
export * from "./rich";

const GENERATORS: Record<Topic, Partial<Record<Level, Record<string, Generator>>>> = {
  derivatives,
  integrals,
  trigonometry,
  limits,
  explog,
  probability,
  sequences,
  complex,
  odes,
  linear,
  functions,
  geometry,
  series,
  multivariable,
  graphs,
  gases,
  firstLaw,
  secondLaw,
  phases,
  mixtures,
  equilibrium,
  linuxFiles,
  linuxText,
  linuxShell,
  linuxProcesses,
  linuxSystem,
  linuxNetwork,
  linuxTools,
  balancing,
  quantum,
  atoms,
  linuxScripting,
  linuxGit,
  linuxVim,
  kinetics,
  dynamics,
  spectroscopy,
  resonance,
  statistical,
  sqlSelect,
  sqlAggregate,
  sqlJoins,
  sqlModify,
  sqlPostgres,
  sqlSqlite,
  sqlMysql,
  sqlPractice,
  rustBasics,
  rustOwnership,
  rustTypes,
  rustErrors,
  rustCollections,
  rustConcurrency,
  rustCargo,
  rustUnsafe,
  tsBasics,
  tsFunctions,
  tsObjects,
  tsNarrowing,
  tsGenerics,
  tsTypeLevel,
  tsRuntime,
  tsTooling,
  reactComponents,
  reactState,
  reactEffects,
  reactRendering,
  reactData,
  reactTyping,
  reactTooling,
  reactTesting,
  gcpHierarchy,
  gcpIam,
  gcpServiceAccounts,
  gcpSecurity,
  gcpNetworking,
  gcpCompute,
  gcpStorage,
  gcpOperations,
  cfDns,
  cfTls,
  cfCache,
  cfSecurity,
  cfWorkers,
  cfStorage,
  cfZeroTrust,
  cfAi,
  ghRepos,
  ghIssues,
  ghPulls,
  ghTeams,
  ghProtection,
  ghActions,
  ghSecurity,
  ghSupply,
  depBasics,
  depContainers,
  depStrategies,
  depOperations,
  depIac,
  depTerraform,
  depKubernetes,
  depGitops,
  ndRuntime,
  ndModules,
  ndAsync,
  ndApis,
  ndPackages,
  ndDeps,
  ndPublish,
  ndSecurity,
  marxCommodity,
  marxMoney,
  marxSurplus,
  marxWorkingDay,
  marxRelative,
  marxWages,
  marxAccumulation,
  marxPrimitive,
  marxCirculation,
  marxReproduction,
  marxProfit,
  marxCredit,
  econWelfare,
  econMarketFailure,
  econPublicChoice,
  econIncidence,
  econOptimalTax,
  econTaxDesign,
  econSocialInsurance,
  econRedistribution,
  econLabour,
  calcLimits,
  calcDerivatives,
  calcApplications,
  calcIntegrals,
  calcTranscendental,
  calcTechniques,
  calcOde,
  calcParametric,
  calcSeries,
  calcVectors,
  calcMultivariable,
  calcVectorCalculus,
  calcStochastic,
  // Version 6: last, so the kinds above keep their order.
  ghApps,
  ghPlatform,
  // LinkML (9.5.0): a new subject, last like the others.
  lmSchema,
  lmClasses,
  lmTypes,
  lmConstraints,
  lmData,
  lmGenerators,
  lmSemantics,
  lmPractice,
};

/**
 * The four levels (standard.ts): each changed level's table becomes the union
 * of what it had and what it holds from LEVELS_VERSION; LEVEL_GATE says which
 * kinds a level gains (from) or loses (until) at that version.
 */
const LEVEL_GATE = new Map<string, { from?: number; until?: number }>();
for (const [topic, byLevel] of Object.entries(STANDARD) as [Topic, Partial<Record<Level, Record<string, Generator>>>][]) {
  const table = { ...GENERATORS[topic] };
  for (const [level, kinds] of Object.entries(byLevel) as [Level, Record<string, Generator>][]) {
    const before = table[level] ?? {};
    for (const name of Object.keys(before)) if (!(name in kinds)) LEVEL_GATE.set(`${level}|${topic}.${name}`, { until: LEVELS_VERSION });
    for (const name of Object.keys(kinds)) if (!(name in before)) LEVEL_GATE.set(`${level}|${topic}.${name}`, { from: LEVELS_VERSION });
    table[level] = { ...before, ...kinds };
  }
  GENERATORS[topic] = table;
}

/** Whether a kind is at this level in a test of this version. */
function atLevel(level: Level, id: string, version: number): boolean {
  const gate = LEVEL_GATE.get(`${level}|${id}`);
  return !gate || ((gate.from ?? 1) <= version && (gate.until === undefined || version < gate.until));
}

/** Every kind of question, by id ("topic.name"). */
const SKILLS = new Map<string, { topic: Topic; generator: Generator; levels: Level[] }>();
for (const [topic, byLevel] of Object.entries(GENERATORS) as [Topic, Partial<Record<Level, Record<string, Generator>>>][]) {
  for (const [level, generators] of Object.entries(byLevel) as [Level, Record<string, Generator>][]) {
    for (const [name, generator] of Object.entries(generators)) {
      const id = `${topic}.${name}`;
      const known = SKILLS.get(id);
      if (known) known.levels.push(level);
      else SKILLS.set(id, { topic, generator, levels: [level] });
    }
  }
}

/**
 * Kinds of question added or retired after version 1. Old versions must keep
 * drawing from exactly the list they had, so a new kind gets `from: <new version>`
 * and a kind whose behaviour changes is retired (`until`) and replaced by a new id.
 * See docs/question-generators.md#versioning.
 */
const AVAILABILITY: Record<string, { from?: number; until?: number }> = {
  "linuxText.sedSubstitute": { from: 4 },
  "linuxText.awkFields": { from: 4 },
  "ghApps.appsBasics": { from: 6 },
  "ghApps.appsWork": { from: 6 },
  "ghApps.appsAdvanced": { from: 6 },
  "ghApps.appsExpert": { from: 6 },
  "ghPlatform.platformBasics": { from: 6 },
  "ghPlatform.platformWork": { from: 6 },
  "ghPlatform.platformAdvanced": { from: 6 },
  "ghPlatform.platformExpert": { from: 6 },
};

function available(id: string, version: number): boolean {
  const a = AVAILABILITY[id];
  return (a?.from ?? 1) <= version && (a?.until === undefined || version < a.until);
}

export const SKILL_IDS: string[] = [...SKILLS.keys()];

/** The bank's kinds of question at a revision (and level), by id. */
function bankKinds(revision: number, level?: BankLevel): Map<string, { topic: Topic; generator: Generator }> {
  return new Map(bankSkills(currentBank(), revision, level).map((k) => [k.id, { topic: k.topic, generator: k.draw }]));
}

export const isSkill = (id: string): boolean => SKILLS.has(id) || bankKinds(currentBank().revision).has(id);
export const skillTopic = (id: string): Topic | undefined => SKILLS.get(id)?.topic ?? bankKinds(currentBank().revision).get(id)?.topic;

/** Topics with at least one kind of question at this level (some exist at one level only). */
export function topicsFor(level: Level, version = QUIZ_VERSION): Topic[] {
  return TOPICS.filter((topic) => skillsFor(level, [topic], version).length > 0);
}

/** Kinds of question a test with this level and these topics can contain (the bank's at its current revision). */
export function skillsFor(level: Level, topics: Topic[], version = QUIZ_VERSION, revision = currentBank().revision): string[] {
  const generated = SKILL_IDS.filter((id) => {
    const skill = SKILLS.get(id)!;
    return topics.includes(skill.topic) && skill.levels.includes(level) && available(id, version) && atLevel(level, id, version);
  });
  const tier = bankLevelOf(level);
  if (tier === null) return generated;
  const own = bankTopicsOf(level) as readonly Topic[];
  return [...generated, ...[...bankKinds(revision, tier)].filter(([, k]) => topics.includes(k.topic) && own.includes(k.topic)).map(([id]) => id)];
}

/** Share of a test given to review questions, and how often one kind may come back in a test. */
export const REVIEW_SHARE = 0.4;
const REVIEW_PER_SKILL = 2;

export const OPTION_COUNT = 4;
export const MAX_QUESTIONS = 30;

const SAMPLES = [0.37, 0.81, 1.3, 1.9, 2.6];

/**
 * Version of the generator. A test is stored as a seed, so anything that changes
 * the questions a seed gives must bump the version, and older versions must
 * keep producing what they produced: saved tests are rebuilt from their seed.
 *   1 — first release (its option comparison took ±∞ as equal to every number,
 *       so questions whose answer is infinite were never kept);
 *   2 — ±∞ compared correctly;
 *   3 — no option that is not a number (a v_rms slip below 0 °C gave one);
 *   4 — Linux: more sed and awk questions, and what sed and awk print (linuxText);
 *   5 — four levels in every test (standard.ts): kinds and written questions
 *       shared out by difficulty, new Débutant and Expert questions;
 *   6 — GitHub: two new topics, apps you can install (ghApps) and the platform
 *       around the code (ghPlatform), 32 questions.
 *   (A new subject, such as LinkML in 9.5.0, needs no new version: no saved
 *   test has its levels.)
 */
export const QUIZ_VERSION = 6;

const close = (a: number, b: number, version: number): boolean => {
  if (version >= 2 && (!Number.isFinite(a) || !Number.isFinite(b))) return a === b;
  return a === b || Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));
};

/** Whether two options say the same thing, so that only one of them may be shown. */
function same(verify: Verify, a: Option, b: Option, version: number): boolean {
  if (a.tex === b.tex) return true;
  switch (verify.kind) {
    case "derivative":
    case "identity":
    case "ode":
    case "tangent":
    case "asymptote":
      return SAMPLES.every((x) => close(a.fn!(x), b.fn!(x), version));
    case "primitive": {
      // Primitives are equal up to a constant.
      const offset = a.fn!(SAMPLES[0]!) - b.fn!(SAMPLES[0]!);
      return SAMPLES.every((x) => close(a.fn!(x) - b.fn!(x), offset, version));
    }
    case "solutions":
      return a.set!.length === b.set!.length && a.set!.every((v, i) => close(v, b.set![i]!, version));
    case "complex":
    case "complexRoot":
      return close(a.z![0], b.z![0], version) && close(a.z![1], b.z![1], version);
    case "crossProduct":
    case "plane":
    case "gradient":
    case "critical":
    case "matrixProduct":
    case "matrixInverse":
    case "linearSolution":
    case "eigenvalues":
      return a.set!.length === b.set!.length && a.set!.every((v, i) => close(v, b.set![i]!, version));
    case "complexRoots":
      return (
        a.zs!.length === b.zs!.length &&
        a.zs!.every((z) => b.zs!.some((w) => close(z[0], w[0], version) && close(z[1], w[1], version)))
      );
    case "choice":
    case "mode":
    case "umask":
    case "equation":
    case "shell":
    case "sql":
    case "rust":
    case "ts":
    case "react":
    case "gcp":
    case "cf":
    case "marx":
    case "econ":
    case "calc":
      return false; // written answers and permission modes: told apart by their identity (tex), checked above
    default:
      return close(a.num!, b.num!, version);
  }
}

function finalize(
  rng: Rng,
  version: number,
  topic: Topic,
  skill: string,
  review: boolean,
  draft: Draft,
): Question | null {
  const chosen: Option[] = [];
  for (const candidate of rng.shuffle(draft.wrong)) {
    if (chosen.length === OPTION_COUNT - 1) break;
    if (same(draft.verify, candidate, draft.correct, version)) continue;
    if (chosen.some((other) => same(draft.verify, candidate, other, version))) continue;
    chosen.push(candidate);
  }
  if (chosen.length < OPTION_COUNT - 1) return null;
  const options = rng.shuffle([draft.correct, ...chosen]);
  return {
    topic,
    skill,
    review,
    prompt: draft.prompt,
    options,
    correct: options.indexOf(draft.correct),
    explanation: draft.explanation,
    verify: draft.verify,
  };
}

export interface QuizSpec {
  seed: number;
  level: Level;
  topics: Topic[];
  count: number;
  /** Kinds of question to bring back (the player's recent mistakes); part of what defines the test. */
  focus?: string[];
  /** Generator version (QUIZ_VERSION when omitted). */
  version?: number;
  /** Revision of the question bank the test draws from (the registered bank's when omitted). */
  bank?: number;
}

/** How many review questions a test of `count` questions gets for these kinds. */
export function reviewCount(count: number, focus: string[]): number {
  if (focus.length === 0) return 0;
  return Math.min(Math.max(1, Math.round(count * REVIEW_SHARE)), focus.length * REVIEW_PER_SKILL, count);
}

/** What makes two questions the same: the formula, and for a graph its id (a formula alone is unchanged). */
const promptKey = (prompt: Draft["prompt"]): string => (prompt.id === undefined ? prompt.tex : `${prompt.tex}#${prompt.id}`);

export function generateQuiz({ seed, level, topics: asked, count, focus = [], version = QUIZ_VERSION, bank: revision = currentBank().revision }: QuizSpec): Question[] {
  const rng = createRng(seed);
  if (revision > currentBank().revision) throw new Error(`question bank revision ${revision} is not loaded (${currentBank().revision} is)`);
  const tier = bankLevelOf(level);
  const own = bankTopicsOf(level) as readonly Topic[];
  const fromBank = tier !== null ? new Map([...bankKinds(revision, tier)].filter(([, k]) => own.includes(k.topic))) : new Map<string, { topic: Topic; generator: Generator }>();
  // Topics without a kind of question at this level are left out (every topic
  // of version 2 and before has both levels, so no saved test changes).
  const topics = asked.filter((topic) => skillsFor(level, [topic], version, revision).length > 0);
  if (topics.length === 0) throw new Error(`no topic with questions at level ${level}`);
  // Topics in turn, so that a test covers all the chosen ones evenly.
  const order = rng.shuffle(topics);
  const seen = new Set<string>();
  const questions: Question[] = [];

  const make = (topic: Topic, review: boolean, pick: () => [string, Generator]): Question => {
    let question: Question | null = null;
    for (let attempt = 0; attempt < 50 && !question; attempt++) {
      const [skill, generator] = pick();
      const draft = generator(rng, version);
      if (seen.has(promptKey(draft.prompt)) && attempt < 49) continue; // no repeated question
      question = finalize(rng, version, topic, skill, review, draft);
    }
    if (!question) throw new Error(`could not generate a ${topic} question`);
    seen.add(promptKey(question.prompt));
    return question;
  };

  // Review questions first (only when there is something to review: without focus,
  // the random draws are exactly those of a plain test).
  const kinds = focus.filter((id) => (SKILLS.has(id) && available(id, version)) || fromBank.has(id));
  const reviews = reviewCount(count, kinds);
  const reviewOrder = reviews > 0 ? rng.shuffle(kinds) : [];
  for (let i = 0; i < reviews; i++) {
    const id = reviewOrder[i % reviewOrder.length]!;
    const skill = SKILLS.get(id) ?? fromBank.get(id)!;
    questions.push(make(skill.topic, true, () => [id, skill.generator]));
  }

  for (let i = 0; i < count - reviews; i++) {
    const topic = order[i % order.length]!;
    const entries: [string, Generator][] = [
      ...Object.entries(GENERATORS[topic][level] ?? {})
        .filter(([name]) => available(`${topic}.${name}`, version) && atLevel(level, `${topic}.${name}`, version))
        .map(([name, generator]): [string, Generator] => [`${topic}.${name}`, generator]),
      ...[...fromBank].filter(([, k]) => k.topic === topic).map(([id, k]): [string, Generator] => [id, k.generator]),
    ];
    questions.push(make(topic, false, () => rng.pick(entries)));
  }
  return rng.shuffle(questions);
}

/** Number of right answers; an answer is an option index, or -1 when left blank. */
export function gradeQuiz(questions: Question[], answers: number[]): number {
  return questions.reduce((n, q, i) => n + (answers[i] === q.correct ? 1 : 0), 0);
}
export { LINUX_QUESTIONS, symbolic, triplet } from "./linux";
export { SQL_QUESTIONS } from "./sql";
export { RUST_QUESTIONS } from "./rust";
export { RUST_LINE_MAX } from "./rust-output";
export { TS_QUESTIONS } from "./typescript";
export { TS_LINE_MAX } from "./ts-output";
export { REACT_QUESTIONS } from "./react";
export { REACT_IMPORTS, REACT_LINE_MAX } from "./react-output";
export { GCP_QUESTIONS } from "./gcp";
export { GCP_LINE_MAX } from "./gcp-output";
export type { GcpModel } from "./gcp-model";
export { CF_QUESTIONS } from "./cf";
export { MARX_QUESTIONS } from "./marx";
export { GITHUB_QUESTIONS } from "./github";
export { DEPLOY_QUESTIONS } from "./deploy";
export { NODE_QUESTIONS } from "./node";
export { LINKML_QUESTIONS } from "./linkml";
export { CF_LINE_MAX } from "./cf-output";
export type { CfModel } from "./cf-model";
export type { MarxModel } from "./marx-model";
export type { EconModel } from "./econ-model";
export type { CalcModel } from "./calc-model";
export { formatRows } from "./sql-output";
export type { LinuxQuestion } from "./linux/types";
