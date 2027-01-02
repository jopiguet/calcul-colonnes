import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { newPlayer, signIn, signUp, PASSWORD } from "./helpers";
import { OWNER_EMAIL, OWNER_PASSWORD } from "./owner";

/** The owner's account (created by the test server) on a section of its settings page. */
async function ownerAccountPage(page: Page, section: "players" | "account" | "data" = "data"): Promise<void> {
  await signIn(page, OWNER_EMAIL, OWNER_PASSWORD);
  await page.locator(".icon-chip").first().click();
  await page.locator(".settings-select").selectOption(section);
  await page.locator(`.settings[data-section=${section}]`).waitFor();
}

/** The owner's management page (docs/access.md), on one of its sections. */
async function ownerManagePage(page: Page, section: "dashboard" | "accounts" | "access" | "exports", signedIn = false): Promise<void> {
  if (!signedIn) await signIn(page, OWNER_EMAIL, OWNER_PASSWORD);
  await page.locator(".manage-open").click();
  await page.locator(".settings-select").selectOption(section);
  await page.locator(`.settings.manage[data-section=${section}]`).waitFor();
}

/** Ticks or unticks one cell of the access grid, and waits for the server. */
async function setCell(page: Page, content: string, type: string, allowed: boolean): Promise<void> {
  const cell = page.locator(`.access-grid tr[data-content='${content}'] input[data-type=${type}]`);
  const saved = page.waitForResponse((r) => r.url().endsWith("/api/admin/access") && r.request().method() === "PUT");
  if (allowed) await cell.check();
  else await cell.uncheck();
  expect((await saved).status()).toBe(204);
}

test("the owner's page apart from the settings: accounts with a type, invitations, the access grid", async ({ page, browser }) => {
  await ownerManagePage(page, "accounts");
  await expect(page.locator(".settings.manage h1")).toHaveText("🛠 Gestion");
  await expect(page).toHaveURL(/#manage\/accounts$/);
  await expect(page.locator(".settings-select option")).toHaveText(["📊 Tableau de bord", "👪 Comptes", "🔐 Accès", "📤 Exports"]);
  await expect(page.locator(".family-mode")).toHaveText("Création de comptes : ouverte à tous.");

  // An invitation for an investor: the link shown once, then listed with its note and its type.
  await page.fill(".family-invite input[name=note]", "Tante Rosa");
  await page.locator(".family-invite .family-type").selectOption("investors");
  await page.click(".family-invite button[type=submit]");
  await expect(page.locator(".family-link-input")).toHaveValue(/\/#join=[A-Za-z0-9_-]{20,}$/);
  await expect(page.locator(".family-invites .method").first()).toContainText("Tante Rosa");
  await expect(page.locator(".family-invites .method").first()).toContainText("Investisseurs · ");

  // A new account is a friend: it sees the Spanish book, the written questions and economics.
  const other = await browser.newContext();
  const member = await other.newPage();
  await newPlayer(member, "Member");
  await member.locator(".home-link").click();
  await expect(member.locator("[data-activity='vocab-collins-spanish']")).toBeVisible();
  await expect(member.locator(".activity-group[data-group='economics']")).toBeVisible();
  expect(((await (await member.request.get("/api/quiz/bank")).json()) as { revision: number }).revision).toBeGreaterThan(0);
  const memberAccount = ((await (await member.request.get("/api/auth/session")).json()) as { account: { email: string; type: string } }).account;
  expect(memberAccount.type).toBe("friends");

  // The grid: a book from a book is never for investors; the owner closes things to friends.
  await page.locator(".settings-select").selectOption("access");
  await page.locator(".access-grid").waitFor();
  await expect(page.locator(".access-grid tr[data-content='book:collins-spanish'] input[data-type=investors]")).toBeDisabled();
  await expect(page.locator(".access-grid tr[data-content='bank'] input[data-type=investors]")).toBeDisabled();
  await expect(page.locator(".access-grid tr[data-content='area:maths'] input[data-type=investors]")).toBeEnabled();
  await expect(page.locator(".access-grid tr[data-content='book:test-characters']")).toHaveCount(0); // follows its area
  try {
    await setCell(page, "book:collins-spanish", "friends", false);
    await setCell(page, "bank", "friends", false);
    await setCell(page, "area:economics", "friends", false);

    expect(((await (await member.request.get("/api/quiz/bank")).json()) as { revision: number }).revision).toBe(0);
    const books = (await (await member.request.get("/api/vocab/books")).json()) as { slug: string; id: number }[];
    expect(books.map((b) => b.slug)).not.toContain("collins-spanish");
    expect(books.map((b) => b.slug)).toContain("test-characters");
    const all = (await (await page.request.get("/api/vocab/books")).json()) as { slug: string; id: number }[];
    const id = all.find((b) => b.slug === "collins-spanish")!.id;
    const users = (await (await member.request.get("/api/users")).json()) as { id: number }[];
    expect((await member.request.get(`/api/vocab/session?userId=${users[0]!.id}&kind=all&id=${id}&purpose=learn&size=15&mode=choice`)).status()).toBe(404);
    await member.reload();
    await member.locator(".home").waitFor();
    await expect(member.locator("[data-activity='vocab-collins-spanish']")).toHaveCount(0);
    await expect(member.locator(".activity-group[data-group='economics']")).toHaveCount(0);

    // The owner makes the member family: the book is back.
    await page.locator(".settings-select").selectOption("accounts");
    const line = page.locator(".family-accounts .method", { hasText: memberAccount.email });
    await expect(line.locator(".family-type")).toHaveValue("friends");
    const saved = page.waitForResponse((r) => /\/api\/admin\/accounts\/\d+\/type$/.test(r.url()));
    await line.locator(".family-type").selectOption("family");
    expect((await saved).status()).toBe(204);
    expect(((await (await member.request.get("/api/auth/session")).json()) as { account: { type: string } }).account.type).toBe("family");
    expect(((await (await member.request.get("/api/vocab/books")).json()) as { slug: string }[]).map((b) => b.slug)).toContain("collins-spanish");
    await page.locator(".settings-select").selectOption("access");
    await page.locator(".access-grid").waitFor();
  } finally {
    // The other tests' accounts see everything again.
    await setCell(page, "book:collins-spanish", "friends", true);
    await setCell(page, "bank", "friends", true);
    await setCell(page, "area:economics", "friends", true);
  }
  await other.close();
});

test("a member: no owner's section; feedback reaches the owner; the data downloads; the account is deleted with everything", async ({ page, browser }) => {
  const name = await newPlayer(page, "Leaving");
  const email = await (async () => {
    await page.locator(".icon-chip").first().click();
    await page.locator(".account").waitFor();
    return (await page.locator(".account-who").innerText()).split(" · ")[1]!;
  })();
  await expect(page.locator(".family-admin")).toHaveCount(0);
  await expect(page.locator(".manage-open")).toHaveCount(0);
  expect((await page.request.get("/api/admin")).status()).toBe(403);

  // The data, as a file.
  await page.locator(".settings-select").selectOption("data");
  const download = page.waitForEvent("download");
  await page.click("text=Télécharger mes données");
  const file = await download;
  const data = JSON.parse(await (await file.createReadStream()).toArray().then((c) => Buffer.concat(c).toString("utf8"))) as {
    account: { email: string };
    players: { name: string }[];
  };
  expect(data.account.email).toBe(email);
  expect(data.players.map((p) => p.name)).toEqual([name]);
  expect(JSON.stringify(data)).not.toMatch(/scrypt|\$argon|secret/i);

  // Feedback from the home page, read on the owner's page.
  await page.click("text=Retour");
  await page.locator(".home-link").click().catch(() => undefined);
  await page.locator(".home").waitFor();
  const words = `Les grilles sont super ${Date.now()}`;
  await page.click("text=💬 Envoyer un avis");
  await page.fill(".feedback-text", words);
  await page.click(".feedback-form button[type=submit]");
  await expect(page.locator(".feedback-status")).toHaveText("✓ Merci, c'est transmis.");
  await expect(page.locator(".app-version")).toHaveText(/^Luma \d+\.\d+\.\d+$/);

  const ownerContext = await browser.newContext();
  const owner = await ownerContext.newPage();
  await ownerManagePage(owner, "accounts");
  await expect(owner.locator(".family-feedback")).toContainText(words);
  await expect(owner.locator(".family-feedback li", { hasText: words })).toContainText("Parent · home");
  await ownerContext.close();

  // Deleted: signed out, and the account no longer signs in.
  await page.locator(".icon-chip").first().click();
  await expect(page.locator(".settings-select option")).toHaveCount(3); // no owner's sections
  await page.locator(".settings-select").selectOption("data");
  page.once("dialog", (dialog) => void dialog.accept("Parent"));
  await page.click("text=Supprimer mon compte");
  await page.locator(".auth, .landing").first().waitFor();
  await page.goto("/#sign-in");
  await page.fill("input[name=identifier]", email);
  await page.fill("input[name=password]", PASSWORD);
  await page.click(".auth-form button[type=submit]");
  await expect(page.locator(".auth-message.error")).toBeVisible();
});

test("the owner's account cannot be deleted while others exist; the privacy page; never indexed", async ({ page }) => {
  await ownerAccountPage(page, "data");
  page.once("dialog", (dialog) => void dialog.accept("Owner"));
  await page.click("text=Supprimer mon compte");
  await expect(page.locator(".account-data ~ .auth-message.error, .account .auth-message.error").last()).toContainText("propriétaire");

  await page.click(".account .privacy-link");
  await expect(page.locator(".privacy h1")).toHaveText("🔒 Confidentialité");
  await expect(page.locator(".privacy")).toContainText("Supprimer mon compte");
  // GDPR (docs/privacy.md): the legal bases, the children, the rights and where to complain; who is responsible.
  for (const words of ["article 6.1.b", "autorité parentale", "www.aepd.es", "Responsable du traitement", "24 mois"]) {
    await expect(page.locator(".privacy")).toContainText(words);
  }
  await page.click("text=← Retour");
  await page.locator(".settings[data-section=data]").waitFor();

  const robots = await page.request.get("/robots.txt");
  expect(await robots.text()).toContain("Disallow: /");
  expect((await page.request.get("/")).headers()["x-robots-tag"]).toBe("noindex, nofollow");
  await expect(page.locator("meta[name=robots]")).toHaveAttribute("content", "noindex, nofollow");
});

test("an invitation link opens the sign-up form; the sign-in screen links the privacy page", async ({ page }) => {
  await page.goto("/#join=abcdefghijklmnopqrstuvwx");
  await expect(page).toHaveURL(/#sign-up$/);
  await expect(page.locator(".auth input[name=email]")).toBeVisible();
  // The declaration an account accepts when it is created.
  await expect(page.locator(".auth .signup-declaration")).toContainText("autorité parentale");
  await page.goto("/#sign-in");
  await page.click(".auth .privacy-link");
  await expect(page.locator(".privacy")).toBeVisible();
  // Signing up still works (open registration in the tests; invitations are checked by check:family).
  await signUp(page);
});

test("the vocabulary export is on the owner's page only, as format-3 files", async ({ page, browser }) => {
  await ownerManagePage(page, "exports");
  const part = page.locator(".family-part", { hasText: "Exporter le vocabulaire" });
  await expect(part.locator(".family-export").first()).toContainText("Tous les livres, en un fichier");
  const line = part.locator(".family-export[data-book='test-latin']");
  await expect(line).toContainText("· LA · 4 mots");
  const [download] = await Promise.all([page.waitForEvent("download"), line.locator("a").click()]);
  expect(download.suggestedFilename()).toBe("test-latin.json");
  const file = JSON.parse(await readFile((await download.path())!, "utf8")) as {
    format: number;
    book: { id: string; term: string };
    lessons: { sections: { entries: { genitive?: string; principal_parts?: string[] }[] }[] }[];
  };
  expect(file.format).toBe(3);
  expect(file.book).toMatchObject({ id: "test-latin", term: "la" });
  const entries = file.lessons.flatMap((l) => l.sections.flatMap((s) => s.entries));
  expect(entries.length).toBe(4);
  expect(entries.some((e) => e.genitive || e.principal_parts)).toBe(true);

  // All at once, the course books included.
  const [bundle] = await Promise.all([page.waitForEvent("download"), part.locator(".family-export").first().locator("a").click()]);
  expect(bundle.suggestedFilename()).toMatch(/^vocabulary-\d{4}-\d{2}-\d{2}\.json$/);
  const ids = (JSON.parse(await readFile((await bundle.path())!, "utf8")) as { books: { book: { id: string } }[] }).books.map((b) => b.book.id);
  expect(ids).toEqual(expect.arrayContaining(["test-latin", "course-malayalam", "course-malayalam-letters"]));

  // Another account: no owner's page, and the export refused.
  const other = await browser.newPage();
  await signUp(other);
  expect((await other.request.get("/api/admin/vocab-export")).status()).toBe(403);
  await other.close();
});
