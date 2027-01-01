import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { newPlayer } from "./helpers";

/** The browser's defences (docs/security.md): the headers on the page, and a policy the browser enforces. */
test("the page's security headers, and an inline script blocked and reported", async ({ page }) => {
  const response = await page.goto("/?csp-probe");
  const headers = response!.headers();
  expect(headers["content-security-policy"]).toContain("script-src 'self'");
  expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["x-frame-options"]).toBe("DENY");
  await page.locator("#app").waitFor();

  // A script written into the page (what an injected string would try): the browser refuses and reports it.
  const blocked = await page.evaluate(
    () =>
      new Promise<{ directive: string; ran: boolean }>((resolve) => {
        document.addEventListener("securitypolicyviolation", (e) => resolve({ directive: e.effectiveDirective, ran: "cspProbe" in window }), { once: true });
        const script = document.createElement("script");
        script.textContent = "window.cspProbe = true";
        document.body.append(script);
      }),
  );
  expect(blocked).toEqual({ directive: "script-src-elem", ran: false });
  // The report reaches the server (CSP_REPORT_LOG, set by the test server).
  await expect
    .poll(() => readFileSync(process.env.CSP_REPORT_LOG ?? "/tmp/luma-e2e-csp.log", "utf8").split("\n").some((l) => l.includes("csp-probe")))
    .toBe(true);
});

test("a body over 1 MiB is refused", async ({ page }) => {
  await newPlayer(page, "Big");
  const response = await page.request.post("/api/feedback", { data: { text: "x".repeat(1024 * 1024), page: "", version: "" } });
  expect(response.status()).toBe(413);
  expect(await response.json()).toEqual({ error: "too_large" });
});
