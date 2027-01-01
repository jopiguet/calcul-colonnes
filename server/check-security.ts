/**
 * `npm run check:security`: the server's defences through the real app on a
 * fresh SQLite file (docs/security.md) — the headers of every response, the
 * cap on request bodies, the CSP's report endpoint, the client address behind
 * a proxy (a forged header does not escape the sign-in limit), and the cap on
 * password hashes running at once.
 */
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createApp } from "./app.ts";
import type { AuthConfig } from "./auth/config.ts";
import { authConfigFromEnv } from "./auth/config.ts";
import { hashLoad, hashPassword, MAX_CONCURRENT_HASHES, verifyPassword } from "./auth/passwords.ts";
import { BODY_LIMIT, CONTENT_SECURITY_POLICY } from "./security.ts";

let checks = 0;
let failures = 0;
function expect(label: string, actual: unknown, wanted: unknown): void {
  checks++;
  if (JSON.stringify(actual) !== JSON.stringify(wanted)) {
    failures++;
    console.error(`✘ ${label}: got ${JSON.stringify(actual)}, wanted ${JSON.stringify(wanted)}`);
  }
}

// TRUST_PROXY: X-Forwarded-For by default, CF-Connecting-IP only when asked for, PROXY_HOPS bounded.
{
  const env = (vars: Record<string, string>) => authConfigFromEnv({ ...vars } as NodeJS.ProcessEnv, 8787);
  expect("proxy: off by default", env({}).trustProxy, false);
  expect("proxy: true reads X-Forwarded-For", [env({ TRUST_PROXY: "true" }).trustProxy, env({ TRUST_PROXY: "true" }).addressHeader], [true, "x-forwarded-for"]);
  expect("proxy: cloudflare reads CF-Connecting-IP", [env({ TRUST_PROXY: "cloudflare" }).trustProxy, env({ TRUST_PROXY: "cloudflare" }).addressHeader], [true, "cf-connecting-ip"]);
  expect("proxy: hops 1 by default, 1 to 5", [env({}).proxyHops, env({ PROXY_HOPS: "2" }).proxyHops, env({ PROXY_HOPS: "0" }).proxyHops, env({ PROXY_HOPS: "99" }).proxyHops], [1, 2, 1, 5]);
}

// At most MAX_CONCURRENT_HASHES derivations at once; every one still answers, right or wrong.
{
  const stored = await hashPassword("correct horse battery");
  hashLoad.peak = 0;
  const results = await Promise.all(Array.from({ length: 12 }, (_, i) => verifyPassword(i % 2 ? "correct horse battery" : "wrong password!", stored)));
  expect("hashes: at most four at once", hashLoad.peak <= MAX_CONCURRENT_HASHES && hashLoad.peak >= 2, true);
  expect("hashes: every check answered", results.filter(Boolean).length, 6);
  expect("hashes: none left running", hashLoad.running(), 0);
}

const dir = mkdtempSync(join(tmpdir(), "luma-security-"));
const { openDatabase } = await import("./db/index.ts");
const db = await openDatabase({ databaseUrl: "", sqlitePath: join(dir, "security.sqlite") }).catch(() => null);
if (!db) {
  console.log("security checks: skipped (SQLite not installed)");
  process.exit(0);
}

try {
  const { migrate } = await import("./db/migrate.ts");
  await migrate(db);
  const config = (over: Partial<AuthConfig> = {}): AuthConfig => ({
    publicUrl: new URL("http://localhost:8787"),
    secureCookies: false,
    sessionDays: 30,
    registration: "open",
    trustProxy: true,
    addressHeader: "x-forwarded-for",
    proxyHops: 1,
    attemptsPerAddress: 3,
    privacyHosting: "EU",
    privacyContact: "owner@example.test",
    ...over,
  });
  const app = createApp(db, config(), new Map());
  const https = createApp(db, config({ publicUrl: new URL("https://luma.example.test"), secureCookies: true }), new Map());

  // The headers, on the API and on any other path (the built app's files go through the same app).
  for (const path of ["/api/health", "/robots.txt", "/api/nothing"]) {
    const r = await app.request(path);
    expect(`headers ${path}: CSP`, r.headers.get("content-security-policy"), CONTENT_SECURITY_POLICY);
    expect(`headers ${path}: nosniff, no framing, referrer`, [r.headers.get("x-content-type-options"), r.headers.get("x-frame-options"), r.headers.get("referrer-policy")], [
      "nosniff",
      "DENY",
      "strict-origin-when-cross-origin",
    ]);
    expect(`headers ${path}: no HSTS over HTTP`, r.headers.get("strict-transport-security"), null);
  }
  expect("headers: HSTS over HTTPS", (await https.request("/api/health")).headers.get("strict-transport-security"), "max-age=31536000; includeSubDomains");
  for (const directive of ["default-src 'self'", "script-src 'self'", "object-src 'none'", "frame-ancestors 'none'", "report-uri /api/csp-report"]) {
    expect(`csp: ${directive}`, CONTENT_SECURITY_POLICY.split("; ").includes(directive), true);
  }
  expect("csp: no inline script, no eval", /script-src[^;]*(unsafe-inline|unsafe-eval)/.test(CONTENT_SECURITY_POLICY), false);

  // Bodies over 1 MiB are refused before they are read, on any route, signed in or not.
  const big = JSON.stringify({ name: "x".repeat(BODY_LIMIT) });
  const post = (path: string, body: string, headers: Record<string, string> = {}) =>
    app.request(path, { method: "POST", body, headers: { "Content-Type": "application/json", "x-forwarded-for": "10.0.0.9", ...headers } });
  const tooBig = await post("/api/auth/login", big);
  expect("body: 1 MiB and more refused", [tooBig.status, await tooBig.json()], [413, { error: "too_large" }]);
  expect("body: on a route behind the session too", (await post("/api/feedback", big)).status, 413);
  expect("body: a normal one still read", (await post("/api/auth/login", JSON.stringify({ email: "a@b.test", password: "x" }))).status !== 413, true);

  // The CSP's reports: accepted and kept in the file CSP_REPORT_LOG names.
  const reports = join(dir, "csp.log");
  process.env.CSP_REPORT_LOG = reports;
  const report = { "csp-report": { "document-uri": "https://luma.example.test/", "violated-directive": "script-src", "blocked-uri": "inline" } };
  expect("csp report: accepted", (await post("/api/csp-report", JSON.stringify(report), { "Content-Type": "application/csp-report" })).status, 204);
  expect("csp report: kept", JSON.parse(readFileSync(reports, "utf8").trim()) as unknown, { page: "https://luma.example.test/", directive: "script-src", blocked: "inline", source: "" });
  expect("csp report: nonsense ignored", (await post("/api/csp-report", "not json")).status, 204);
  delete process.env.CSP_REPORT_LOG;

  // The sign-in limit per address: three attempts, then 429. A forged CF-Connecting-IP or extra X-Forwarded-For
  // entries in front do not make a new address; the last entry (our proxy's) does.
  const login = (headers: Record<string, string>) => post("/api/auth/login", JSON.stringify({ email: "nobody@example.test", password: "wrong password!" }), headers);
  const statuses: number[] = [];
  for (let i = 0; i < 3; i++) statuses.push((await login({ "x-forwarded-for": "203.0.113.7" })).status);
  expect("limit: three attempts allowed", statuses.every((s) => s !== 429), true);
  expect("limit: the fourth refused", (await login({ "x-forwarded-for": "203.0.113.7" })).status, 429);
  expect("limit: a forged CF-Connecting-IP changes nothing", (await login({ "x-forwarded-for": "203.0.113.7", "cf-connecting-ip": "198.51.100.1" })).status, 429);
  expect("limit: forged entries in front change nothing", (await login({ "x-forwarded-for": "198.51.100.2, 203.0.113.7" })).status, 429);
  expect("limit: another address is free", (await login({ "x-forwarded-for": "203.0.113.8" })).status !== 429, true);
  // Behind Cloudflare, its header is the address; behind a load balancer (PROXY_HOPS=2), the entry before the last.
  const cf = createApp(db, config({ addressHeader: "cf-connecting-ip" }), new Map());
  const cfLogin = (ip: string) =>
    cf.request("/api/auth/login", { method: "POST", body: JSON.stringify({ email: "x@example.test", password: "wrong password!" }), headers: { "Content-Type": "application/json", "cf-connecting-ip": ip } });
  for (let i = 0; i < 3; i++) await cfLogin("198.51.100.5");
  expect("cloudflare: its header is the address", [(await cfLogin("198.51.100.5")).status, (await cfLogin("198.51.100.6")).status !== 429], [429, true]);
  const lb = createApp(db, config({ proxyHops: 2 }), new Map());
  const lbLogin = (xff: string) =>
    lb.request("/api/auth/login", { method: "POST", body: JSON.stringify({ email: "y@example.test", password: "wrong password!" }), headers: { "Content-Type": "application/json", "x-forwarded-for": xff } });
  for (let i = 0; i < 3; i++) await lbLogin(`forged-${i}, 192.0.2.10, 35.191.0.1`);
  expect("two hops: the client's entry, not the balancer's", [(await lbLogin("192.0.2.10, 35.191.0.1")).status, (await lbLogin("192.0.2.11, 35.191.0.1")).status !== 429], [429, true]);
} finally {
  await db.close();
  rmSync(dir, { recursive: true, force: true });
}

if (failures > 0) {
  console.error(`security: ${failures} of ${checks} checks failed`);
  process.exit(1);
}
console.log(`✓ security: ${checks} checks`);
