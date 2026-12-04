/**
 * LinkML, at four levels: Débutant, Intermédiaire, Avancé, Expert, in two
 * groups: writing a schema (the schema and its header, classes and slots,
 * types and enums, constraints) and using it (data and validation,
 * generators, semantics and RDF, project practice).
 *
 * Written kinds only: lists in `linkml/<level>.ts`, in the Linux format, one
 * list per topic and level. A written list only grows: a new question gets
 * `since: <new QUIZ_VERSION>`.
 */
import type { Generator } from "./types";
import type { LinuxQuestion as LinkmlQuestion } from "./linux/types";
import { written } from "./linux";
import * as beginner from "./linkml/beginner";
import * as intermediate from "./linkml/intermediate";
import * as advanced from "./linkml/advanced";
import * as expert from "./linkml/expert";

export type { LinkmlQuestion };

const kinds = (lists: Record<string, readonly LinkmlQuestion[]>): Record<string, Generator> =>
  Object.fromEntries(Object.entries(lists).map(([name, list]) => [name, written(list)]));

const all = (level: Record<string, Record<string, readonly LinkmlQuestion[]>>): Record<string, readonly LinkmlQuestion[]> => Object.assign({}, ...Object.values(level));

/** Every written LinkML question, by level, for the checks. */
export const LINKML_QUESTIONS: Record<string, Record<string, readonly LinkmlQuestion[]>> = {
  beginner: all(beginner),
  intermediate: all(intermediate),
  advanced: all(advanced),
  expert: all(expert),
};

type Topic = "schema" | "classes" | "types" | "constraints" | "data" | "generators" | "semantics" | "practice";

const byLevel = (topic: Topic) => ({
  linkmlBeginner: kinds(beginner[topic]),
  linkmlIntermediate: kinds(intermediate[topic]),
  linkmlAdvanced: kinds(advanced[topic]),
  linkmlExpert: kinds(expert[topic]),
});

export const lmSchema = byLevel("schema");
export const lmClasses = byLevel("classes");
export const lmTypes = byLevel("types");
export const lmConstraints = byLevel("constraints");
export const lmData = byLevel("data");
export const lmGenerators = byLevel("generators");
export const lmSemantics = byLevel("semantics");
export const lmPractice = byLevel("practice");
