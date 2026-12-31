/**
 * The week's figures of the owner's dashboard, as Markdown on the terminal
 * (docs/metrics.md#the-weekly-report):
 *
 *   npm run metrics:report
 *   npm run metrics:report -- --week 2027-01-04 --tz 60 --lang en
 *
 * From the database of .env (SQLite or Neon). `--week`: any day of the week
 * (the present week by default); `--tz`: the offset from UTC in minutes (this
 * computer's by default); `--lang`: fr, es or en (fr by default).
 */
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { isMetricsLang } from "../shared/metrics-i18n.ts";
import { metricsReport } from "../shared/metrics-report.ts";
import { openDatabase } from "./db/index.ts";
import { migrate } from "./db/migrate.ts";
import { MetricsStore } from "./metrics.ts";

const main = process.argv[1] ?? "";
if (/metrics-print\.[jt]s$/.test(main) && main === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const value = (name: string): string | undefined => {
    const at = args.indexOf(name);
    return at >= 0 ? args[at + 1] : undefined;
  };
  const week = value("--week");
  const tz = Number(value("--tz") ?? -new Date().getTimezoneOffset());
  const lang = value("--lang") ?? "fr";
  const known = new Set(["--week", "--tz", "--lang"]);
  const valid =
    args.every((a, i) => (a.startsWith("--") ? known.has(a) : i > 0 && known.has(args[i - 1] ?? ""))) &&
    (week === undefined || /^\d{4}-\d{2}-\d{2}$/.test(week)) &&
    Number.isInteger(tz) &&
    Math.abs(tz) <= 14 * 60 &&
    isMetricsLang(lang);
  if (!valid || !isMetricsLang(lang)) {
    console.error("usage: npm run metrics:report -- [--week YYYY-MM-DD] [--tz minutes] [--lang fr|es|en]");
    process.exit(2);
  }
  if (existsSync(".env")) process.loadEnvFile(".env");
  const db = await openDatabase();
  try {
    await migrate(db);
    const at = week === undefined ? null : Date.parse(`${week}T12:00:00Z`) - tz * 60_000;
    const m = await new MetricsStore(db).metrics({ offsetMinutes: tz, week: at });
    process.stdout.write(metricsReport(m, lang));
  } finally {
    await db.close();
  }
}
