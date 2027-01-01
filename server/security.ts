/**
 * The browser's defences, set on every response (docs/security.md): a
 * Content Security Policy, HSTS over HTTPS, no sniffing, no framing; a cap on
 * request bodies; and the endpoint that receives the CSP's violation reports.
 */
import { appendFileSync } from "node:fs";
import type { Hono, MiddlewareHandler } from "hono";
import { bodyLimit } from "hono/body-limit";
import type { AppEnv } from "./auth/middleware.ts";
import { RateLimit } from "./auth/rate-limit.ts";
import { log } from "./runtime.ts";

/** Where the browser reports what the policy blocked. */
export const CSP_REPORT_PATH = "/api/csp-report";

/**
 * Everything comes from Luma's own origin. KaTeX writes style attributes, hence 'unsafe-inline' for styles only;
 * pictures and sounds can be data: or blob: URLs (the worksheet PDF, an exported file). No script but the
 * build's files; no plugin; no framing by another site; forms post to Luma only.
 */
export const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "media-src 'self' data: blob:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "worker-src 'self' blob:",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  `report-uri ${CSP_REPORT_PATH}`,
].join("; ");

/** Request bodies above this size are refused (413) before they are read: every body Luma takes is small JSON. */
export const BODY_LIMIT = 1024 * 1024;

/** The headers of every response; HSTS only when the app is served over HTTPS. */
export function securityHeaders(https: boolean): MiddlewareHandler<AppEnv> {
  return async (c, next) => {
    await next();
    const h = c.res.headers;
    h.set("Content-Security-Policy", CONTENT_SECURITY_POLICY);
    h.set("X-Content-Type-Options", "nosniff");
    h.set("X-Frame-Options", "DENY");
    h.set("Referrer-Policy", "strict-origin-when-cross-origin");
    h.set("Cross-Origin-Opener-Policy", "same-origin");
    h.set("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=()");
    if (https) h.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  };
}

/** The cap on request bodies, for the API. */
export const apiBodyLimit = (): MiddlewareHandler<AppEnv> =>
  bodyLimit({ maxSize: BODY_LIMIT, onError: (c) => c.json({ error: "too_large" }, 413) });

/**
 * The browser's reports of what the policy blocked: logged as warnings (at most 60 in 10 minutes), or appended to
 * the file CSP_REPORT_LOG names (the browser tests read it).
 */
export function cspReportRoute(api: Hono<AppEnv>): void {
  const limit = new RateLimit(60, 10 * 60_000);
  api.post(CSP_REPORT_PATH.slice("/api".length), async (c) => {
    const body = (await c.req.json().catch(() => null)) as { "csp-report"?: Record<string, unknown> } | null;
    const report = body?.["csp-report"];
    if (report && limit.allowed("csp")) {
      limit.hit("csp");
      const fields = {
        page: String(report["document-uri"] ?? "").slice(0, 200),
        directive: String(report["violated-directive"] ?? report["effective-directive"] ?? "").slice(0, 100),
        blocked: String(report["blocked-uri"] ?? "").slice(0, 200),
        source: String(report["source-file"] ?? "").slice(0, 200),
      };
      const file = process.env.CSP_REPORT_LOG?.trim();
      if (file) appendFileSync(file, JSON.stringify(fields) + "\n");
      else log.warn("content security policy violation", fields);
    }
    return c.body(null, 204);
  });
}
