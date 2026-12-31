import { metricsView, type MetricsTable } from "../shared/metrics-report";
import { METRICS_TEXTS } from "../shared/metrics-i18n";
import type { Metrics } from "../shared/types";
import { el } from "./dom";
import { currentLang } from "./i18n";
import { admin } from "./store";
import { dateLabel, tile } from "./vocab-stats";

/**
 * The owner's dashboard, a section of the settings page (#settings/dashboard,
 * docs/metrics.md): gate 1, the week's headline figures, then learning, use,
 * the families by week of arrival and column arithmetic. Totals only.
 */

/** The week shown, kept while the settings page is redrawn. */
let chosenWeek: string | null = null;

/** `definition`: the title of the column that explains each row, drawn quieter. */
function table(x: MetricsTable, definition: string): HTMLElement {
  const box = el("div", "dashboard-table-box");
  const t = el("table", "dashboard-table");
  const caption = el("caption", "stats-title", x.title);
  const head = el("thead");
  const hr = el("tr");
  x.head.forEach((h, i) => {
    const th = el("th", x.numeric.includes(i) ? "num" : h === definition ? "def" : undefined, h);
    th.scope = "col";
    hr.append(th);
  });
  head.append(hr);
  const body = el("tbody");
  for (const r of x.rows) {
    const tr = el("tr");
    r.forEach((cell, i) => {
      if (i === 0) {
        const th = el("th", undefined, cell);
        th.scope = "row";
        tr.append(th);
      } else tr.append(el("td", x.numeric.includes(i) ? "num" : x.head[i] === definition ? "def" : undefined, cell));
    });
    body.append(tr);
  }
  t.append(caption, head, body);
  box.append(t);
  return box;
}

/** 28 December 2026, in the page's language. */
function longDate(day: string, lang: string): string {
  const locale = { fr: "fr-CH", es: "es-ES", en: "en-GB" }[lang] ?? "en-GB";
  return new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${day}T12:00:00Z`));
}

function draw(box: HTMLElement, m: Metrics, reload: (week: string) => void): void {
  const lang = currentLang();
  const v = metricsView(m, lang);
  const t = v.t;

  // The week: a list of the weeks with data, and the week's report to download.
  const bar = el("div", "dashboard-bar");
  const label = el("label", "field");
  const pick = el("select", "dashboard-week");
  for (const w of m.weeks) {
    const option = el("option", undefined, dateLabel(w, "long"));
    option.value = w;
    option.selected = w === m.week.start;
    pick.append(option);
  }
  pick.addEventListener("change", () => reload(pick.value));
  label.append(el("span", "field-label", t.week), pick);
  const report = el("a", "button quiet dashboard-report", `⬇ ${t.report}`);
  report.href = admin.reportUrl(m.week.start);
  report.download = `luma-week-${m.week.start}.md`;
  bar.append(label, report);

  // Gate 1: families back in their 8th week, learners whose accuracy rises.
  const gate = el("section", "dashboard-gate");
  gate.setAttribute("aria-label", t.gateTitle);
  const meter = el("div", "dashboard-meter");
  meter.setAttribute("aria-hidden", "true");
  const fill = el("span", "dashboard-meter-fill");
  fill.style.width = `${Math.round((v.gate.share ?? 0) * 100)}%`;
  meter.append(fill, el("span", "dashboard-meter-mark"));
  const line = (name: string, value: string): HTMLElement => {
    const p = el("p", "dashboard-gate-line");
    p.append(el("span", undefined, name), el("strong", undefined, value));
    return p;
  };
  const words = el("div", "dashboard-gate-words");
  words.append(el("p", "dashboard-gate-title", t.gateTitle), el("p", "dashboard-gate-goal", t.gateGoal));
  const figures = el("div", "dashboard-gate-figures");
  figures.append(line(t.gateFamilies, v.gate.families), meter, line(t.gateRising, v.gate.rising));
  gate.append(words, figures);

  const tiles = el("div", "stats-tiles dashboard-tiles");
  tiles.append(...v.tiles.map((x) => tile(x.label, x.value, x.note)));

  box.replaceChildren(
    el("p", "hint left", t.hint),
    bar,
    el("h2", "subtitle dashboard-week-title", t.weekOf(longDate(m.week.start, lang), longDate(m.week.end, lang))),
    ...(v.empty ? [el("p", "empty", t.noData)] : []),
    gate,
    tiles,
    ...v.tables.map((x) => table(x, t.definition)),
    el("p", "hint left dashboard-note", `${t.business} · ${t.businessNote}`),
    el("p", "hint left dashboard-note", t.aggregates),
  );
}

export async function dashboardSection(_rerender: () => void): Promise<HTMLElement> {
  const box = el("section", "dashboard");
  box.setAttribute("aria-live", "polite");
  const load = async (week: string | null): Promise<void> => {
    box.setAttribute("aria-busy", "true");
    try {
      const m = await admin.metrics(week);
      chosenWeek = week;
      draw(box, m, (w) => void load(w));
    } catch {
      box.replaceChildren(el("p", "auth-message error", METRICS_TEXTS[currentLang()].noData));
    } finally {
      box.removeAttribute("aria-busy");
    }
  };
  await load(chosenWeek);
  return box;
}
