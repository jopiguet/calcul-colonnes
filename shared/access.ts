/**
 * Who sees what (docs/access.md). Each account has a type, set by the owner:
 * family, friends or investors. The owner's grid says, for each type, which
 * areas of the app are open (maths, sciences…) and which items that come from
 * the owner's files (a vocabulary book, a workbook, the written questions).
 * Protected items (from a book, or under a licence that forbids commercial
 * use) can never be opened to investors. The owner sees everything.
 */
import type { Subject } from "./quiz/types";

export const ACCOUNT_TYPES = ["family", "friends", "investors"] as const;
export type AccountType = (typeof ACCOUNT_TYPES)[number];
export const isAccountType = (v: unknown): v is AccountType => typeof v === "string" && (ACCOUNT_TYPES as readonly string[]).includes(v);
/** An account created without an invitation that names a type. */
export const DEFAULT_TYPE: AccountType = "friends";
/** Types that never see protected content, whatever the grid says. */
export const LOCKED_TYPES: readonly AccountType[] = ["investors"];

/** The areas of the app, as the welcome page offers them. */
export const AREAS = ["maths", "sciences", "languages", "computing", "economics", "discover", "sounds"] as const;
export type Area = (typeof AREAS)[number];
export const isArea = (v: unknown): v is Area => typeof v === "string" && (AREAS as readonly string[]).includes(v);

/** The home page's groups, by area. */
export const AREA_GROUPS: Record<Area, readonly string[]> = {
  maths: ["maths", "curiosities"],
  sciences: ["sciences", "physics", "astronomy", "chembio"],
  languages: ["languages", "characters", "courses", "workbooks"],
  computing: ["computing"],
  economics: ["economics"],
  discover: ["discover"],
  sounds: ["sounds"],
};
export const areaOfGroup = (group: string): Area | null => AREAS.find((a) => AREA_GROUPS[a].includes(group)) ?? null;

const SUBJECT_AREA: Record<Subject, Area> = {
  maths: "maths",
  calc: "maths",
  chemistry: "sciences",
  chembio: "sciences",
  linux: "computing",
  sql: "computing",
  rust: "computing",
  ts: "computing",
  react: "computing",
  gcp: "computing",
  cf: "computing",
  github: "computing",
  deploy: "computing",
  node: "computing",
  linkml: "computing",
  econ: "economics",
  marx: "economics",
};
export const areaOfSubject = (subject: Subject): Area => SUBJECT_AREA[subject];

/** A vocabulary book's area, by its kind. */
export const areaOfBook = (kind: string): Area => (kind === "formulas" ? "sciences" : kind === "sounds" ? "sounds" : "languages");

/**
 * Books that ship with Luma (the courses' vocabulary, the note books, the formula book): they follow their area
 * only. Every other book was imported by the owner and has its own line in the grid.
 */
export const builtInBook = (slug: string): boolean => slug.startsWith("course-") || slug.startsWith("notes-") || slug === "physics-formulas";

/** The keys of the grid: an area, or an item. */
export const areaKey = (area: Area): string => `area:${area}`;
export const bookKey = (slug: string): string => `book:${slug}`;
export const workbookKey = (id: string): string => `workbook:${id}`;
export const BANK_KEY = "bank";
export const isContentKey = (v: unknown): v is string =>
  typeof v === "string" && ((v.startsWith("area:") && isArea(v.slice(5))) || /^book:[a-z0-9][a-z0-9-]{0,80}$/.test(v) || /^workbook:[a-z0-9][a-z0-9-]{1,60}$/.test(v) || v === BANK_KEY);

/** What one account may open: everything for the owner; for the others, its type's line of the grid. */
export interface AccessRules {
  owner: boolean;
  type: AccountType;
  areas: Area[];
  /** The items of the grid open to this type. */
  items: string[];
}

export const OWNER_RULES: AccessRules = { owner: true, type: "family", areas: [...AREAS], items: [] };

export const canArea = (r: AccessRules, area: Area): boolean => r.owner || r.areas.includes(area);

/** An item of the grid: its area open, the item ticked, and never protected content for a locked type. */
export function canItem(r: AccessRules, key: string, area: Area, isProtected: boolean): boolean {
  if (r.owner) return true;
  if (isProtected && LOCKED_TYPES.includes(r.type)) return false;
  return canArea(r, area) && r.items.includes(key);
}

/**
 * Books that follow their area alone, with no line of their own in the grid: Luma's own, and the characters
 * (dictionaries under open licences).
 */
export const followsArea = (b: { slug: string; kind: string }): boolean => builtInBook(b.slug) || b.kind === "characters";

/** A vocabulary book: one that follows its area by the area, another by its line of the grid. */
export const canBook = (r: AccessRules, b: { slug: string; kind: string; fromBook: boolean }): boolean =>
  followsArea(b) ? canArea(r, areaOfBook(b.kind)) : canItem(r, bookKey(b.slug), areaOfBook(b.kind), b.fromBook);

/** A workbook's pages come from a book: always protected. */
export const canWorkbook = (r: AccessRules, id: string): boolean => canItem(r, workbookKey(id), "languages", true);

/** The written questions were written from textbooks: always protected. They serve maths, sciences and economics. */
export const canBank = (r: AccessRules): boolean => r.owner || (!LOCKED_TYPES.includes(r.type) && r.items.includes(BANK_KEY));
