/**
 * Account types and the owner's access grid (docs/access.md): the rules of one
 * request, the grid for the owner's page, and its changes.
 */
import type { Context } from "hono";
import {
  ACCOUNT_TYPES,
  AREAS,
  LOCKED_TYPES,
  OWNER_RULES,
  areaKey,
  isArea,
  type AccessRules,
  type AccountType,
  type Area,
} from "../shared/access.ts";
import type { AppEnv } from "./auth/middleware.ts";
import type { Database } from "./db/index.ts";

/** A type's line of the grid is read again after this long, or at once after the owner changes it here. */
const CACHE_MS = 10_000;

export class AccessStore {
  private cache = new Map<AccountType, { at: number; rules: AccessRules }>();

  constructor(private readonly db: Pick<Database, "query">) {}

  /** The rules of a session: the owner's, or its account type's line of the grid. */
  async rules(session: { owner: boolean; accountType: AccountType } | null): Promise<AccessRules> {
    if (!session) return { owner: false, type: "friends", areas: [], items: [] };
    if (session.owner) return OWNER_RULES;
    const type = session.accountType;
    const hit = this.cache.get(type);
    if (hit && Date.now() - hit.at < CACHE_MS) return hit.rules;
    const rows = (await this.db.query("SELECT content FROM content_access WHERE account_type = $1", [type])).map((r) => String(r.content));
    const rules: AccessRules = {
      owner: false,
      type,
      areas: rows.filter((k) => k.startsWith("area:")).map((k) => k.slice(5)).filter(isArea),
      items: rows.filter((k) => !k.startsWith("area:")),
    };
    this.cache.set(type, { at: Date.now(), rules });
    return rules;
  }

  /** Every row of the grid, by content. */
  async grid(): Promise<Record<string, AccountType[]>> {
    const out: Record<string, AccountType[]> = {};
    for (const r of await this.db.query("SELECT content, account_type FROM content_access ORDER BY content, account_type")) {
      const type = String(r.account_type) as AccountType;
      if (!ACCOUNT_TYPES.includes(type)) continue;
      (out[String(r.content)] ??= []).push(type);
    }
    return out;
  }

  /**
   * Opens or closes content for a type. Protected content for a locked type is refused: "locked".
   */
  async set(content: string, type: AccountType, allowed: boolean, isProtected: boolean): Promise<"ok" | "locked"> {
    if (allowed && isProtected && LOCKED_TYPES.includes(type)) return "locked";
    await this.db.query("DELETE FROM content_access WHERE content = $1 AND account_type = $2", [content, type]);
    if (allowed) await this.db.query("INSERT INTO content_access (content, account_type) VALUES ($1, $2)", [content, type]);
    this.cache.clear();
    return "ok";
  }

  /** A book marked protected: locked types lose it at once. */
  async protect(slug: string): Promise<void> {
    for (const type of LOCKED_TYPES) await this.db.query("DELETE FROM content_access WHERE content = $1 AND account_type = $2", [`book:${slug}`, type]);
    this.cache.clear();
  }

  /** The areas open to a type (for the owner's page). */
  async areas(type: AccountType): Promise<Area[]> {
    const open = new Set((await this.db.query("SELECT content FROM content_access WHERE account_type = $1", [type])).map((r) => String(r.content)));
    return AREAS.filter((a) => open.has(areaKey(a)));
  }
}

/** The rules of this request, read once. */
export async function rulesOf(c: Context<AppEnv>, access: AccessStore): Promise<AccessRules> {
  const known = c.get("access");
  if (known) return known;
  const rules = await access.rules(c.get("session"));
  c.set("access", rules);
  return rules;
}
