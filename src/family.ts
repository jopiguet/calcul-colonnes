import { ACCOUNT_TYPES, LOCKED_TYPES, type AccountType } from "../shared/access";
import type { AuthState } from "../shared/types";
import { at, errorText, type AuthKey } from "./auth-i18n";
import { button, el } from "./dom";
import { currentLang } from "./i18n";
import { admin, ApiError, auth, exportData, type AccessRow, type AdminState } from "./store";

/**
 * The settings page's data section (the account's download, privacy,
 * deletion), and the owner's management page (docs/access.md): the accounts
 * and their types, invitations, feedback; the access grid; the exports.
 */

const errorOf = (e: unknown): string => (e instanceof ApiError ? e.code : "unknown");
const day = (at: number): string => new Date(at).toLocaleDateString(currentLang());

function status(): HTMLParagraphElement {
  const node = el("p", "auth-message");
  node.setAttribute("role", "status");
  return node;
}

function say(node: HTMLElement, ok: boolean, text: string): void {
  node.className = `auth-message ${ok ? "ok" : "error"}`;
  node.textContent = text;
}

/** Download, privacy, deletion of the account. */
export function dataSection(opts: { state: AuthState; onDeleted(): void }): HTMLElement[] {
  const note = status();
  const download = button("ghost", at("exportData"), async () => {
    download.disabled = true;
    try {
      const blob = await exportData();
      const link = el("a");
      link.href = URL.createObjectURL(blob);
      link.download = `luma-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
    } catch (e) {
      say(note, false, errorText(errorOf(e)));
    } finally {
      download.disabled = false;
    }
  });
  const privacy = el("a", "privacy-link", at("privacyLink"));
  privacy.href = "#privacy";
  const name = opts.state.account?.name ?? "";
  const remove = button("ghost danger", at("deleteAccount"), async () => {
    // The account's name typed again: a deletion cannot be undone.
    const typed = prompt(at("confirmDeleteAccount", { name }));
    if (typed === null) return;
    if (typed.trim() !== name) {
      say(note, false, at("error.not_confirmed"));
      return;
    }
    try {
      await auth.deleteAccount();
      opts.onDeleted();
    } catch (e) {
      say(note, false, errorText(errorOf(e)));
    }
  });
  const actions = el("div", "account-data");
  actions.append(download, remove);
  return [el("h2", "subtitle", at("yourData")), el("p", "hint left", at("yourDataHint")), actions, el("p", "hint left", at("deleteAccountHint")), privacy, note];
}

/** The management page's sections besides the dashboard. */
export type ManageSection = "accounts" | "access" | "exports";

const TYPE_NAME: Record<AccountType, AuthKey> = { family: "typeFamily", friends: "typeFriends", investors: "typeInvestors" };
export const typeName = (type: AccountType): string => at(TYPE_NAME[type]);

/** A select of the account types. */
function typeSelect(value: AccountType, label: string, onChange: (type: AccountType) => void): HTMLSelectElement {
  const select = el("select", "family-type");
  select.setAttribute("aria-label", label);
  for (const type of ACCOUNT_TYPES) {
    const option = el("option", undefined, typeName(type));
    option.value = type;
    option.selected = type === value;
    select.append(option);
  }
  select.addEventListener("change", () => onChange(select.value as AccountType));
  return select;
}

/** One section of the owner's management page; empty for any other account. */
export async function manageSection(state: AuthState, section: ManageSection): Promise<HTMLElement[]> {
  if (!state.account?.owner) return [];
  let data: AdminState;
  try {
    data = await admin.state();
  } catch {
    return [];
  }
  // The areas' names, as the welcome page gives them (its chunk, loaded here).
  const { areaLabel } = await import("./welcome");
  const box = el("section", `family-admin manage-${section}`);
  const note = status();
  let filter = "";
  let inviteType: AccountType = "friends";
  const fail = (e: unknown): void => say(note, false, errorText(errorOf(e)));

  const draw = (): void => {
    if (section === "accounts") {
      box.replaceChildren(
        el("p", "family-mode", at("registrationMode", { mode: at(data.registration === "invite" ? "modeInvite" : data.registration === "closed" ? "modeClosed" : "modeOpen") })),
        ...(data.registration === "invite" ? [] : [el("p", "hint left", at("inviteModeWarning"))]),
        note,
        accounts(),
        invitations(),
        feedback(),
      );
    } else if (section === "access") box.replaceChildren(note, grid());
    else box.replaceChildren(note, vocabExport());
  };

  /** The other accounts, each with its type. */
  const accounts = (): HTMLElement => {
    const part = el("div", "family-part");
    part.append(el("h2", "subtitle", at("accountsTitle")), el("p", "hint left", at("accountsHint")));
    if (data.accounts.length === 0) part.append(el("p", "empty small", at("accountsNone")));
    else {
      const list = el("ul", "methods family-accounts");
      for (const account of data.accounts) {
        const item = el("li", "method");
        item.dataset.account = account.name;
        const text = el("div", "method-text");
        text.append(
          el("span", "method-name", account.name),
          el("span", "method-label", [account.email, day(account.createdAt), at("accountPlayers", { n: account.players })].filter(Boolean).join(" · ")),
        );
        item.append(
          text,
          typeSelect(account.accountType, at("accountTypeOf", { name: account.name }), async (type) => {
            try {
              await admin.setAccountType(account.id, type);
              account.accountType = type;
              say(note, true, `✓ ${account.name} · ${typeName(type)}`);
            } catch (e) {
              fail(e);
              draw();
            }
          }),
        );
        list.append(item);
      }
      part.append(list);
    }
    return part;
  };

  const invitations = (): HTMLElement => {
    const part = el("div", "family-part");
    part.append(el("h3", "field-label", at("invitations")));
    const form = el("form", "auth-form inline family-invite");
    const label = el("label", "field");
    const input = el("input");
    input.name = "note";
    input.maxLength = 60;
    input.autocomplete = "off";
    label.append(el("span", "field-label", at("inviteNote")), input);
    const typeLabel = el("label", "field");
    typeLabel.append(el("span", "field-label", at("inviteType")), typeSelect(inviteType, at("inviteType"), (type) => (inviteType = type)));
    const create = el("button", "primary", at("createInvite"));
    create.type = "submit";
    form.append(label, typeLabel, create);
    const shown = el("div", "family-link");
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      create.disabled = true;
      try {
        const made = await admin.invite(input.value, inviteType);
        data.invites.unshift(made.invite);
        draw();
        // The link is shown once: only its hash is kept on the server.
        const box2 = box.querySelector(".family-link");
        if (box2) {
          const link = el("input", "family-link-input");
          link.readOnly = true;
          link.value = made.link;
          const copy = button("ghost small", at("copy"), () => {
            void navigator.clipboard?.writeText(made.link).then(() => (copy.textContent = at("copied")));
            link.select();
          });
          box2.replaceChildren(el("p", "hint left", at("inviteLink", { date: day(made.invite.expiresAt) })), link, copy);
        }
      } catch (e) {
        fail(e);
        create.disabled = false;
      }
    });
    part.append(form, shown);
    if (data.invites.length === 0) part.append(el("p", "empty small", at("invitesNone")));
    else {
      const list = el("ul", "methods family-invites");
      for (const invite of data.invites) {
        const item = el("li", "method");
        const text = el("div", "method-text");
        const state = invite.usedAt ? at("inviteUsed", { name: invite.usedBy ?? "—" }) : invite.expiresAt < Date.now() ? at("inviteExpired") : at("inviteValid", { date: day(invite.expiresAt) });
        text.append(el("span", "method-name", invite.note || at("inviteNoNote")), el("span", "method-label", `${typeName(invite.accountType)} · ${day(invite.createdAt)} · ${state}`));
        item.append(
          text,
          button("ghost small", at("remove"), async () => {
            try {
              await admin.removeInvite(invite.id);
              data.invites = data.invites.filter((i) => i.id !== invite.id);
              draw();
            } catch (e) {
              fail(e);
            }
          }),
        );
        list.append(item);
      }
      part.append(list);
    }
    return part;
  };

  /**
   * The grid: a line per area, book, workbook and the written questions; a column per account type. A protected
   * line cannot be ticked for investors; a book's 🔒 says whether it is protected.
   */
  const grid = (): HTMLElement => {
    const part = el("div", "family-part");
    part.append(el("h2", "subtitle", at("sectionAccess")), el("p", "hint left", at("accessHint")), el("p", "hint left", at("accessLockedHint")));
    const rowTitle = (row: AccessRow): string =>
      row.kind === "area" ? areaLabel(row.area) : row.kind === "bank" ? at("bankLabel") : row.kind === "workbook" ? `✏️ ${row.title}` : `${row.title} · ${(row.term ?? "").toUpperCase()}`;
    const table = el("table", "access-grid");
    const head = el("tr");
    head.append(el("th", "access-name"), ...data.types.map((type) => el("th", "access-type", typeName(type))), el("th", "access-protected", at("accessProtected")));
    const thead = el("thead");
    thead.append(head);
    table.append(thead);
    const lines: HTMLTableRowElement[] = [];
    const section = (title: string, rows: AccessRow[]): void => {
      if (rows.length === 0) return;
      const caption = el("tr", "access-section");
      const cell = el("th", undefined, title);
      cell.colSpan = data.types.length + 2;
      caption.append(cell);
      const body = el("tbody");
      body.append(caption);
      for (const row of rows) {
        const title = rowTitle(row);
        const line = el("tr", "access-row");
        line.dataset.content = row.key;
        line.dataset.search = title.toLowerCase();
        line.append(el("td", "access-name", title));
        for (const type of data.types) {
          const td = el("td", "access-cell");
          const box2 = el("input");
          box2.type = "checkbox";
          box2.dataset.type = type;
          box2.checked = (data.access.grid[row.key] ?? []).includes(type);
          const locked = row.protected && LOCKED_TYPES.includes(type);
          box2.disabled = locked;
          box2.setAttribute("aria-label", at("accessCell", { title, type: typeName(type) }));
          if (locked) {
            td.classList.add("locked");
            td.title = at("accessLocked");
          }
          box2.addEventListener("change", async () => {
            const allowed = box2.checked;
            try {
              await admin.setAccess(row.key, type, allowed);
              const now = new Set(data.access.grid[row.key] ?? []);
              if (allowed) now.add(type);
              else now.delete(type);
              data.access.grid[row.key] = [...now];
            } catch (e) {
              box2.checked = !allowed;
              fail(e);
            }
          });
          td.append(box2);
          line.append(td);
        }
        // A book says whether it is protected; a workbook and the written questions always are.
        const mark = el("td", "access-protected");
        if (row.kind === "book" && row.id !== undefined) {
          const guard = el("input");
          guard.type = "checkbox";
          guard.checked = row.protected;
          guard.setAttribute("aria-label", at("accessProtectedOf", { title }));
          guard.addEventListener("change", async () => {
            try {
              await admin.setProtected(row.id!, guard.checked);
              row.protected = guard.checked;
              // Protected again: investors lose it on the server too.
              if (row.protected) data.access.grid[row.key] = (data.access.grid[row.key] ?? []).filter((t) => !LOCKED_TYPES.includes(t));
              draw();
            } catch (e) {
              guard.checked = !guard.checked;
              fail(e);
            }
          });
          mark.append(guard);
        } else if (row.protected) mark.append(el("span", "access-lock", "🔒"));
        line.append(mark);
        lines.push(line);
        body.append(line);
      }
      table.append(body);
    };
    const rows = data.access.rows;
    const books = rows.filter((r) => r.kind === "book").sort((a, b) => (a.term ?? "").localeCompare(b.term ?? "") || a.title.localeCompare(b.title));
    section(at("accessAreas"), rows.filter((r) => r.kind === "area"));
    section(at("contentBooks"), books);
    section(at("contentWorkbooks"), rows.filter((r) => r.kind === "workbook"));
    section(at("contentOther"), rows.filter((r) => r.kind === "bank"));

    const search = el("input", "family-content-filter");
    search.type = "search";
    search.placeholder = at("contentFilter");
    search.setAttribute("aria-label", at("contentFilter"));
    search.value = filter;
    const apply = (): void => {
      filter = search.value;
      const q = filter.trim().toLowerCase();
      for (const line of lines) line.hidden = q !== "" && !(line.dataset.search ?? "").includes(q);
    };
    search.addEventListener("input", apply);
    if (rows.length - 8 > 6) part.append(search);
    const scroll = el("div", "access-scroll");
    scroll.append(table);
    part.append(scroll);
    apply();
    return part;
  };

  /** Each vocabulary book as a JSON file for vocab:import, and all of them in one (docs/vocabulary.md#listing-and-exporting). */
  const vocabExport = (): HTMLElement => {
    const part = el("div", "family-part");
    part.append(el("h2", "subtitle", at("exportTitle")), el("p", "hint left", at("exportHint")));
    const link = (href: string, label: string): HTMLAnchorElement => {
      const a = el("a", "button ghost small family-export-link", label);
      a.href = href;
      a.download = "";
      return a;
    };
    const all = el("div", "family-export");
    all.append(el("span", "family-content-name", at("exportAll")), link("/api/admin/vocab-export", "⬇️ JSON"));
    part.append(all);
    for (const book of data.books) {
      const line = el("div", "family-export");
      line.dataset.book = book.slug;
      line.append(el("span", "family-content-name", `${book.title} · ${book.term.toUpperCase()} · ${at("exportWords", { n: book.entries })}`), link(`/api/admin/books/${book.id}/export`, "⬇️ JSON"));
      part.append(line);
    }
    return part;
  };

  const feedback = (): HTMLElement => {
    const part = el("div", "family-part");
    part.append(el("h3", "field-label", at("feedbackReceived")));
    if (data.feedback.length === 0) part.append(el("p", "empty small", at("feedbackNone")));
    else {
      const list = el("ul", "family-feedback");
      for (const f of data.feedback) {
        const item = el("li");
        const who = [f.account, f.player].filter(Boolean).join(" · ");
        item.append(el("span", "method-label", `${new Date(f.at).toLocaleString(currentLang())} · ${who}${f.page ? ` · ${f.page}` : ""} · ${f.version}`), el("p", "family-feedback-text", f.text));
        list.append(item);
      }
      part.append(list);
    }
    return part;
  };

  draw();
  return [box];
}
