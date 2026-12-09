/**
 * npm run check:formulas — the formula book (docs/formulas.md) against its grader.
 *
 *   built      content/formulas/physics.json is what formulas:build writes now
 *   constants  each value read back; three significant digits right, two refused, a changed
 *              digit refused; the masked question keeps symbol and unit; three wrong options
 *   equations  each read, its symbols listed; the book's LaTeX, the same equation typed on a
 *              plain keyboard and turned around are right; changed ones (a factor of 2, a
 *              square, sides swapped in a quotient) are wrong
 *   typing     a list of spellings people type, right and wrong
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { CONSTANTS, EQUATIONS, FORMULAS_DIR, buildBook, constantTex, equationNote } from "./formulas-build.ts";
import { buildSession, type SessionEntry } from "../shared/vocab/session.ts";
import { FORMULA_LANG, bookEquation, constantTerm, constantVariants, gradeFormula, maskConstant, type Formula } from "../shared/vocab/formula.ts";

let failures = 0;
const fail = (message: string): void => {
  failures++;
  console.log(`✗ ${message}`);
};

// ---------------------------------------------------------------------------------------- built
const written = JSON.parse(readFileSync(join(FORMULAS_DIR, "physics.json"), "utf8"));
if (JSON.stringify({ format: 2, ...buildBook() }) !== JSON.stringify(written)) fail("content/formulas/physics.json is out of date: npm run formulas:build");

// ------------------------------------------------------------------------------------ constants
let random = 1;
const next = (): number => ((random = (random * 9301 + 49297) % 233280) / 233280);
const constants = CONSTANTS.flatMap((s) => s.items);
for (const c of constants) {
  const tex = constantTex(c);
  const term = constantTerm(tex);
  if (!term) {
    fail(`${c[3]}: not read as a constant: ${tex}`);
    continue;
  }
  if (Math.abs(term.value - Number(c[1])) > 1e-12 * Math.abs(Number(c[1]))) fail(`${c[3]}: read ${term.value}, not ${c[1]}`);
  const [mantissa, exponent] = Number(c[1]).toExponential(2).split("e") as [string, string];
  const three = `${mantissa}e${exponent}`;
  const latex = `${mantissa}\\times10^{${Number(exponent)}}`;
  const two = `${Number(c[1]).toExponential(1)}`;
  if (!gradeFormula(three, tex)) fail(`${c[3]}: ${three} refused`);
  if (!gradeFormula(latex, tex)) fail(`${c[3]}: ${latex} refused`);
  if (!gradeFormula(c[1], tex)) fail(`${c[3]}: the full value ${c[1]} refused`);
  if (gradeFormula(two, tex)) fail(`${c[3]}: two digits, ${two}, accepted`);
  const off = `${(Number(mantissa) + (Number(mantissa) >= 9.98 ? -0.02 : 0.02)).toFixed(2)}e${exponent}`;
  if (gradeFormula(off, tex)) fail(`${c[3]}: ${off} accepted`);
  const mask = maskConstant(tex);
  if (!mask.includes("\\boxed") || mask.includes(term.mantissa) || !mask.startsWith(c[0])) fail(`${c[3]}: mask ${mask}`);
  const variants = constantVariants(tex, next);
  if (variants.length !== 3 || variants.some((v) => gradeFormula(v.split("=").slice(1).join("=").trim().split("\\ ")[0]!, tex) || !constantTerm(v))) {
    fail(`${c[3]}: wrong options ${JSON.stringify(variants)}`);
  }
}
const names = new Set<string>();
for (const c of constants) {
  if (names.has(c[3])) fail(`two constants named ${c[3]}`);
  names.add(c[3]);
}

// ------------------------------------------------------------------------------------ equations
const GREEK_WORD: Record<string, string> = {
  α: "alpha", β: "beta", γ: "gamma", δ: "delta", ε: "epsilon", η: "eta", θ: "theta", κ: "kappa", λ: "lambda", μ: "mu", ν: "nu",
  ρ: "rho", σ: "sigma", τ: "tau", φ: "phi", ψ: "psi", ω: "omega", Φ: "Phi", Ω: "Omega", ħ: "hbar", "∞": "inf",
};
/** A symbol as typed on a plain keyboard: v_0, lambda, theta_c, dQ/dt, Delta x, div E. */
function typed(name: string): string {
  const d = /^(D2?)\((.+),(.+)\)$/.exec(name);
  if (d) return d[1] === "D2" ? `(d^2 ${typed(d[2]!)}/d ${typed(d[3]!)}^2)` : `(d${typed(d[2]!)}/d${typed(d[3]!)})`;
  const v = /^(div|curl|grad|lap)\((.+)\)$/.exec(name);
  if (v) return `${v[1]}(${typed(v[2]!)})`;
  if (name.startsWith("Δ")) return `Delta ${typed(name.slice(1))}`;
  const [base, sub] = name.split(/_(.*)/s) as [string, string | undefined];
  const word = (s: string): string => [...s].map((ch) => GREEK_WORD[ch] ?? ch).join("");
  return sub ? `${word(base)}_${word(sub)}` : word(base);
}
/** An equation written out with * / ^ and brackets everywhere: what a careful plain-keyboard answer looks like. */
function plain(f: Formula): string {
  switch (f.k) {
    case "num":
      return Math.abs(f.v - Math.PI) < 1e-12 ? "pi" : String(f.v);
    case "var":
      return typed(f.name);
    case "neg":
      return `(-${plain(f.a)})`;
    case "fn":
      return `${f.name}(${plain(f.a)})`;
    case "op":
      return `(${plain(f.a)})${f.op}(${plain(f.b)})`;
  }
}
const mutations = (f: Formula): Formula[] => [
  { k: "op", op: "*", a: { k: "num", v: 2 }, b: f },
  { k: "op", op: "^", a: f, b: { k: "num", v: 2 } },
  { k: "op", op: "+", a: f, b: { k: "num", v: 1 } },
];
let equations = 0;
const seen = new Set<string>();
for (const lesson of EQUATIONS) {
  for (const section of lesson.sections) {
    for (const [tex, en] of section.items) {
      equations++;
      if (seen.has(en)) fail(`two equations named ${en}`);
      seen.add(en);
      let eq;
      try {
        eq = bookEquation(tex);
      } catch (error) {
        fail(`${en}: not read (${String(error)})`);
        continue;
      }
      if (constantTerm(tex)) fail(`${en}: read as a constant`);
      if (!equationNote(tex)) fail(`${en}: no symbols`);
      if (!gradeFormula(tex, tex)) fail(`${en}: its own LaTeX refused`);
      const keyboard = `${plain(eq.lhs)} = ${plain(eq.rhs)}`;
      if (!gradeFormula(keyboard, tex)) fail(`${en}: typed ${keyboard} refused`);
      if (!gradeFormula(`${plain(eq.rhs)} = ${plain(eq.lhs)}`, tex)) fail(`${en}: sides swapped refused`);
      // 2·0 and 0² are still 0: only adding 1 changes a zero right side.
      for (const m of mutations(eq.rhs).slice(eq.rhs.k === "num" && eq.rhs.v === 0 ? 2 : 0)) {
        const wrong = `${plain(eq.lhs)} = ${plain(m)}`;
        if (gradeFormula(wrong, tex)) fail(`${en}: ${wrong} accepted`);
      }
      if (gradeFormula(`${plain(eq.lhs)} = ${plain(eq.lhs)}`, tex)) fail(`${en}: x = x accepted`);
    }
  }
}

// --------------------------------------------------------------------------------------- typing
const CASES: [string, string, boolean][] = [
  ["F=ma", String.raw`F = m a`, true],
  ["a = F/m", String.raw`F = m a`, true],
  ["ma", String.raw`F = m a`, true],
  ["F = m/a", String.raw`F = m a`, false],
  ["E_k=1/2mv^2", String.raw`E_k = \frac{1}{2} m v^2`, true],
  ["E_k = mv²/2", String.raw`E_k = \frac{1}{2} m v^2`, true],
  ["E = 1/2 m v^2", String.raw`E_k = \frac{1}{2} m v^2`, false],
  ["dQ/dt = ds/dt", String.raw`\frac{\partial Q}{\partial t} = \frac{\partial s}{\partial t}`, true],
  ["∂Q/∂t = ∂s/∂t", String.raw`\frac{\partial Q}{\partial t} = \frac{\partial s}{\partial t}`, true],
  ["curl E = -dB/dt", String.raw`\nabla \times E = -\frac{\partial B}{\partial t}`, true],
  ["∇×E = ∂B/∂t", String.raw`\nabla \times E = -\frac{\partial B}{\partial t}`, false],
  ["div B = 0", String.raw`\nabla \cdot B = 0`, true],
  ["n1 sin(theta1) = n2 sin(theta2)", String.raw`n_1 \sin\theta_1 = n_2 \sin\theta_2`, true],
  ["n1 cos θ1 = n2 cos θ2", String.raw`n_1 \sin\theta_1 = n_2 \sin\theta_2`, false],
  ["T = 2π√(L/g)", String.raw`T = 2\pi\sqrt{\frac{L}{g}}`, true],
  ["T = 2pi sqrt(g/L)", String.raw`T = 2\pi\sqrt{\frac{L}{g}}`, false],
  ["N = N0 e^(-lambda t)", String.raw`N = N_0 \exp(-\lambda t)`, true],
  ["1/lambda = R_inf (1/n1^2 - 1/n2^2)", String.raw`\frac{1}{\lambda} = R_\infty \left(\frac{1}{n_1^2} - \frac{1}{n_2^2}\right)`, true],
  ["v_rms = sqrt(3 k_B T/m)", String.raw`v_{rms} = \sqrt{\frac{3 k_B T}{m}}`, true],
  ["\\ddot{x} = -\\omega^2 x", String.raw`\frac{d^2 x}{d t^2} = -\omega^2 x`, true],
  ["ΔU = Q - W", String.raw`\Delta U = Q - W`, true],
  ["ΔU = Q + W", String.raw`\Delta U = Q - W`, false],
  ["pV = nRT", String.raw`p V = n R T`, true],
  ["PV = nRT", String.raw`p V = n R T`, false],
  ["G = 6.67e-11", String.raw`G = 6.67430\times10^{-11}\ \mathrm{m^3\,kg^{-1}\,s^{-2}}`, true],
  ["6,67·10⁻¹¹", String.raw`G = 6.67430\times10^{-11}\ \mathrm{m^3\,kg^{-1}\,s^{-2}}`, true],
  ["6.67*10^(-11) m^3 kg^-1 s^-2", String.raw`G = 6.67430\times10^{-11}\ \mathrm{m^3\,kg^{-1}\,s^{-2}}`, true],
  ["6.7e-11", String.raw`G = 6.67430\times10^{-11}\ \mathrm{m^3\,kg^{-1}\,s^{-2}}`, false],
  ["3e8", String.raw`c = 299792458\ \mathrm{m\,s^{-1}}`, false],
  ["3.00e8", String.raw`c = 299792458\ \mathrm{m\,s^{-1}}`, true],
  ["299 792 458", String.raw`c = 299792458\ \mathrm{m\,s^{-1}}`, true],
];
for (const [given, expected, right] of CASES) if (gradeFormula(given, expected) !== right) fail(`typing: ${given} against ${expected} should be ${right ? "right" : "wrong"}`);

// -------------------------------------------------------------------------------------- session
// Recognised up to the recall box: the value or the equation is asked, with its hint; a constant's options are itself, changed.
{
  const book = buildBook();
  const entries: SessionEntry[] = [];
  let id = 0;
  book.lessons.forEach((lesson, l) =>
    lesson.sections.forEach((section, s) =>
      section.entries.forEach((e, position) =>
        entries.push({
          id: ++id, sectionId: l * 100 + s, position, term: e.term, meaning: e.meaning, group: "", feminine: false, note: e.note ?? "",
          reading: "", readings: "", translations: e.translations ?? {}, book: { id: 1, kind: "formulas", termLang: FORMULA_LANG, meaningLang: "en", alphabetical: false },
        }),
      ),
    ),
  );
  const progress = new Map(entries.map((e) => [`${e.id}:recognise`, { box: 2, dueAt: Date.now() + 1e9 }]));
  for (const preference of ["choice", "written"] as const) {
    const cards = buildSession({ entries, pool: entries, progress, now: Date.now(), size: 400, preference, purpose: "learn", newOrder: "book", random: next });
    const recall = cards.filter((c) => c.direction === "recall");
    if (recall.length !== entries.length) fail(`session: ${recall.length} recall cards for ${entries.length} entries`);
    for (const card of recall) {
      const entry = entries.find((e) => e.id === card.entryId)!;
      if (card.answerLang !== FORMULA_LANG || card.promptLang !== "en") fail(`session: ${entry.meaning} asked in ${card.promptLang} → ${card.answerLang}`);
      if (card.formula === "constant") {
        if (!card.hint?.includes("\\boxed")) fail(`session: ${entry.meaning} without its box`);
        if (preference === "choice") {
          const symbol = entry.term.split(" = ")[0]!;
          if (card.options?.length !== 4 || !card.options.every((o) => o.startsWith(`${symbol} = `)) || !card.options.includes(entry.term)) fail(`session: ${entry.meaning} options ${JSON.stringify(card.options)}`);
        }
      } else if (card.formula !== "equation" || card.hint !== entry.note) fail(`session: ${entry.meaning} hint ${card.hint}`);
      if (preference === "written" && card.mode !== "written") fail(`session: ${entry.meaning} not written`);
    }
  }
}

console.log(`${constants.length} constants, ${equations} equations, ${CASES.length} typings checked`);
if (failures) {
  console.log(`${failures} failure(s)`);
  process.exit(1);
}
