/**
 * Formula books (docs/formulas.md): physical constants and equations, typed in LaTeX
 * (\frac{\partial Q}{\partial t}) or from a plain keyboard (F=ma, dQ/dt, v0, lambda, 6.67e-11).
 *
 * A constant is right when its value has at least three significant digits and agrees with the
 * book's to three: 6.67e-11, 6,67·10⁻¹¹ and 6.674\times10^{-11} for G; not 6.7e-11, not 6.68e-11.
 *
 * An equation is right when it is the same relation as the book's, whatever its form: both are
 * parsed, numbers are put in for every symbol but one, the book's equation gives that one, and the
 * answer must hold there (and stop holding when that value moves). So F=ma, m a = F and a=F/m are
 * right; F=m/a and F=F are not. Derivatives (dQ/dt, ∂Q/∂t, \dot{Q}), Δx, ∇·E and the like are
 * symbols of their own. A product written without a sign is read both ways (1/2mv^2 as ½·m·v² and
 * as 1/(2mv²)): either reading may be the right one.
 */

/** A formula book's term language: ISO 639 "zxx", no linguistic content. */
export const FORMULA_LANG = "zxx";

export type Formula = { k: "num"; v: number } | { k: "var"; name: string } | { k: "op"; op: "+" | "-" | "*" | "/" | "^"; a: Formula; b: Formula } | { k: "neg"; a: Formula } | { k: "fn"; name: string; a: Formula };

export interface Equation {
  lhs: Formula;
  rhs: Formula;
}

const GREEK: Record<string, string> = {
  alpha: "α", beta: "β", gamma: "γ", delta: "δ", epsilon: "ε", varepsilon: "ε", zeta: "ζ", eta: "η", theta: "θ", vartheta: "θ",
  iota: "ι", kappa: "κ", lambda: "λ", mu: "μ", nu: "ν", xi: "ξ", rho: "ρ", sigma: "σ", tau: "τ", upsilon: "υ", phi: "φ",
  varphi: "φ", chi: "χ", psi: "ψ", omega: "ω", Gamma: "Γ", Theta: "Θ", Lambda: "Λ", Xi: "Ξ", Pi: "Π", Sigma: "Σ", Phi: "Φ",
  Psi: "Ψ", Omega: "Ω", hbar: "ħ", ell: "ℓ",
};
const UNICODE: Record<string, string> = { ϵ: "ε", ϑ: "θ", ϕ: "φ", µ: "μ", "ℏ": "ħ", π: "\\pi " };
const FUNCTIONS = ["arcsin", "arccos", "arctan", "sinh", "cosh", "tanh", "sin", "cos", "tan", "cot", "sec", "csc", "exp", "ln", "log"];
const VECTOR_OPS = ["div", "curl", "grad", "lap"];
const SUPER: Record<string, string> = { "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4", "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9", "⁻": "-", "⁺": "+" };
const SUB: Record<string, string> = { "₀": "0", "₁": "1", "₂": "2", "₃": "3", "₄": "4", "₅": "5", "₆": "6", "₇": "7", "₈": "8", "₉": "9" };

/** Superscript and subscript digits as ^{…} and _{…}. */
function scripts(text: string): string {
  return text
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺]+/g, (run) => `^{${[...run].map((c) => SUPER[c]).join("")}}`)
    .replace(/[₀₁₂₃₄₅₆₇₈₉]+/g, (run) => `_{${[...run].map((c) => SUB[c]).join("")}}`);
}

/** One spelling for everything: LaTeX commands kept, Unicode symbols turned into them, decoration dropped. */
function clean(input: string): string {
  let s = scripts(input.normalize("NFC"));
  for (const [from, to] of Object.entries(UNICODE)) s = s.split(from).join(to);
  s = s
    .replace(/∇\s*[·⋅∙]|\\nabla\s*\\cdot/g, " \\div ")
    .replace(/∇\s*×|\\nabla\s*\\times/g, " \\curl ")
    .replace(/∇\s*\^\s*\{?\s*2\s*\}?|\\nabla\s*\^\s*\{?\s*2\s*\}?/g, " \\lap ")
    .replace(/∇|\\nabla/g, " \\grad ")
    .replace(/[×·⋅∙]|\\cdot|\\times/g, "*")
    .replace(/[−–]/g, "-")
    .replace(/÷/g, "/")
    .replace(/±/g, "+")
    .replace(/√/g, "\\sqrt ")
    .replace(/∂/g, "\\partial ")
    .replace(/Δ/g, "\\Delta ")
    .replace(/\\(?:left|right|big|Big|bigg|Bigg)(?![a-zA-Z])/g, "")
    .replace(/\\[,;:!> ]|\\q?quad(?![a-zA-Z])|~/g, " ")
    // Words and decoration around a symbol: its content stays, as a group.
    .replace(/\\(?:mathrm|mathit|mathbf|mathsf|mathcal|boldsymbol|text|textrm|textit|operatorname|vec|hat|bar|overline|overrightarrow)(?![a-zA-Z])/g, "")
    .replace(/\\(?:displaystyle|limits)(?![a-zA-Z])/g, "")
    .replace(/\\varepsilon/g, "\\epsilon")
    .replace(/\\varphi/g, "\\phi")
    .replace(/\\vartheta/g, "\\theta")
    .replace(/\\dfrac|\\tfrac/g, "\\frac");
  return s;
}

type Token =
  | { t: "num"; v: number }
  | { t: "id"; s: string }
  | { t: "fn"; s: string }
  | { t: "op"; s: string }
  | { t: "cmd"; s: string };

const WORDS = [...FUNCTIONS, ...VECTOR_OPS, "sqrt", "partial", "nabla", "Delta", "pi", "frac", ...Object.keys(GREEK)].sort((a, b) => b.length - a.length);

function tokenize(input: string): Token[] {
  const plain = !/[\\{}]/.test(input);
  const s = clean(input);
  const out: Token[] = [];
  let i = 0;
  const word = (w: string): void => {
    if (FUNCTIONS.includes(w)) out.push({ t: "fn", s: w });
    else if (w === "pi") out.push({ t: "num", v: Math.PI });
    else if (GREEK[w]) out.push({ t: "id", s: GREEK[w]! });
    else out.push({ t: "cmd", s: w });
  };
  while (i < s.length) {
    const c = s[i]!;
    if (/\s/.test(c)) {
      i++;
      continue;
    }
    if (c === "\\") {
      const m = /^\\([a-zA-Z]+)/.exec(s.slice(i));
      if (!m) throw new Error("stray backslash");
      i += m[0].length;
      const w = m[1]!;
      if (w === "infty") out.push({ t: "id", s: "∞" });
      else if (w === "pm") out.push({ t: "op", s: "+" });
      else if (w === "dot" || w === "ddot") out.push({ t: "cmd", s: w });
      else if (FUNCTIONS.includes(w) || GREEK[w] || ["frac", "sqrt", "partial", "Delta", "pi", ...VECTOR_OPS].includes(w)) word(w);
      else out.push({ t: "id", s: w });
      continue;
    }
    if (/[0-9.]/.test(c)) {
      const m = /^(?:\d+(?:\.\d*)?|\.\d+)/.exec(s.slice(i));
      if (!m) throw new Error("bad number");
      out.push({ t: "num", v: Number(m[0]) });
      i += m[0].length;
      continue;
    }
    if (/\p{L}/u.test(c)) {
      // A run of letters: functions, Greek names and the like, else one symbol per letter.
      const m = /^\p{L}+/u.exec(s.slice(i))!;
      const run = m[0];
      // Typed without LaTeX, a subscript is the whole run: v_rms, R_inf, E_kin.
      const before = out[out.length - 1];
      if (plain && before?.t === "op" && before.s === "_") {
        out.push({ t: "id", s: run });
        i += run.length;
        continue;
      }
      let j = 0;
      while (j < run.length) {
        const w = WORDS.find((x) => run.startsWith(x, j));
        if (w) {
          word(w);
          j += w.length;
        } else {
          out.push({ t: "id", s: run[j]! });
          j++;
        }
      }
      i += run.length;
      // A symbol followed by digits: their subscript (v0, q1, epsilon0).
      const last = out[out.length - 1];
      const digits = /^\d+(?!\.)/.exec(s.slice(i));
      if (digits && last?.t === "id") {
        last.s = `${last.s}_${digits[0]}`;
        i += digits[0].length;
      }
      continue;
    }
    if ("+-*/^=_(){}[],".includes(c)) {
      out.push({ t: "op", s: c });
      i++;
      continue;
    }
    if (c === "'") throw new Error("prime");
    throw new Error(`unexpected ${c}`);
  }
  return combine(out);
}

/** The tokens of a { … } group starting at i (at the "{"), and the index after it. */
function groupAt(tokens: Token[], i: number): { inner: Token[]; end: number } | null {
  const open = tokens[i];
  if (!open || open.t !== "op" || open.s !== "{") return null;
  let depth = 0;
  for (let j = i; j < tokens.length; j++) {
    const t = tokens[j]!;
    if (t.t === "op" && t.s === "{") depth++;
    if (t.t === "op" && t.s === "}") depth--;
    if (depth === 0) return { inner: tokens.slice(i + 1, j), end: j + 1 };
  }
  throw new Error("unclosed brace");
}

const text = (tokens: Token[]): string =>
  tokens.map((t) => (t.t === "num" ? String(t.v) : t.t === "op" ? (t.s === "{" || t.s === "}" ? "" : t.s) : t.s)).join("");

/** A symbol's name in a derivative, a Δ, a ∇: one token, or one group holding a symbol. */
function symbolAt(tokens: Token[], i: number): { name: string; end: number } | null {
  const t = tokens[i];
  if (t?.t === "id") return { name: t.s, end: i + 1 };
  const g = groupAt(tokens, i);
  if (g && g.inner.length === 1 && g.inner[0]!.t === "id") return { name: g.inner[0]!.s, end: g.end };
  return null;
}

/** R_inf and R_\\infty are one symbol. */
const subscript = (s: string): string => (s === "inf" || s === "infty" ? "∞" : s);

const deriv = (name: string, by: string, order: number): Token => ({ t: "id", s: `${order === 2 ? "D2" : "D"}(${name},${by})` });

/** Subscripts, dots, Δ, ∇ and inline derivatives (dQ/dt, ∂^2u/∂x^2) made into single symbols. */
function combine(input: Token[]): Token[] {
  // Subscripts: v_0, k_B, E_{kin}, \epsilon_0.
  let tokens: Token[] = [];
  for (let i = 0; i < input.length; i++) {
    const t = input[i]!;
    const next = input[i + 1];
    if (t.t === "id" && next?.t === "op" && next.s === "_") {
      const g = groupAt(input, i + 2);
      if (g) {
        tokens.push({ t: "id", s: `${t.s}_${subscript(text(g.inner))}` });
        i = g.end - 1;
      } else if (input[i + 2]?.t === "num" && input[i + 3]?.t === "op" && (input[i + 3] as { s: string }).s === "/" && input[i + 4]?.t === "num" && text([input[i + 2]!, input[i + 3]!, input[i + 4]!]) === "1/2") {
        // t_1/2, the half-life.
        tokens.push({ t: "id", s: `${t.s}_1/2` });
        i += 4;
      } else if (input[i + 2]) {
        tokens.push({ t: "id", s: `${t.s}_${subscript(text([input[i + 2]!]))}` });
        i += 2;
      } else throw new Error("empty subscript");
      continue;
    }
    tokens.push(t);
  }
  // \dot{x}, \ddot{x}; ΔU; ∇·E and the others.
  let out: Token[] = [];
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i]!;
    if (t.t === "cmd" && (t.s === "dot" || t.s === "ddot" || t.s === "Delta" || VECTOR_OPS.includes(t.s))) {
      let sym = symbolAt(tokens, i + 1);
      // ∇·(E): a symbol in brackets.
      if (!sym && tokens[i + 1]?.t === "op" && (tokens[i + 1] as { s: string }).s === "(" && tokens[i + 2]?.t === "id" && tokens[i + 3]?.t === "op" && (tokens[i + 3] as { s: string }).s === ")") {
        sym = { name: (tokens[i + 2] as { s: string }).s, end: i + 4 };
      }
      if (!sym) throw new Error(`${t.s} needs a symbol`);
      out.push(t.s === "dot" ? deriv(sym.name, "t", 1) : t.s === "ddot" ? deriv(sym.name, "t", 2) : { t: "id", s: t.s === "Delta" ? `Δ${sym.name}` : `${t.s}(${sym.name})` });
      i = sym.end - 1;
      continue;
    }
    out.push(t);
  }
  // Inline derivatives: d Q / d t, ∂^2 u / ∂ x^2.
  tokens = out;
  out = [];
  const mark = (t: Token | undefined): boolean => (t?.t === "id" && t.s === "d") || (t?.t === "cmd" && t.s === "partial");
  for (let i = 0; i < tokens.length; i++) {
    const d = derivativeAt(tokens, i, mark);
    if (d) {
      out.push(d.token);
      i = d.end - 1;
      continue;
    }
    out.push(tokens[i]!);
  }
  return out;
}

function derivativeAt(tokens: Token[], i: number, mark: (t: Token | undefined) => boolean): { token: Token; end: number } | null {
  if (!mark(tokens[i])) return null;
  let j = i + 1;
  let order = 1;
  const power = (k: number): number => {
    const caret = tokens[k];
    if (caret?.t !== "op" || caret.s !== "^") return 0;
    const g = groupAt(tokens, k + 1);
    const n = g ? g.inner[0] : tokens[k + 1];
    if (n?.t !== "num" || (g && g.inner.length !== 1)) return 0;
    return g ? g.end - k : 2;
  };
  const p = power(j);
  if (p) {
    order = 2;
    j += p;
  }
  const num = symbolAt(tokens, j);
  if (!num) return null;
  j = num.end;
  const slash = tokens[j];
  if (slash?.t !== "op" || slash.s !== "/" || !mark(tokens[j + 1])) return null;
  const by = symbolAt(tokens, j + 2);
  if (!by) return null;
  j = by.end;
  const q = power(j);
  if (q) j += q;
  return { token: deriv(num.name, by.name, order), end: j };
}

/** \frac's two groups, read as a derivative when they are one (\frac{\partial Q}{\partial t}). */
function fracDerivative(top: Token[], bottom: Token[]): Token | null {
  const all = [...top, { t: "op", s: "/" } as Token, ...bottom];
  const mark = (t: Token | undefined): boolean => (t?.t === "id" && t.s === "d") || (t?.t === "cmd" && t.s === "partial");
  const d = derivativeAt(all, 0, mark);
  return d && d.end === all.length ? d.token : null;
}

type Mode = "flat" | "tight";

class Parser {
  private i = 0;
  constructor(private readonly tokens: Token[], private readonly mode: Mode) {}

  private peek(): Token | undefined {
    return this.tokens[this.i];
  }
  private isOp(s: string): boolean {
    const t = this.peek();
    return t?.t === "op" && t.s === s;
  }
  private expect(s: string): void {
    if (!this.isOp(s)) throw new Error(`expected ${s}`);
    this.i++;
  }
  done(): boolean {
    return this.i >= this.tokens.length;
  }

  equation(): { lhs: Formula; rhs: Formula | null } {
    const lhs = this.expr();
    if (this.done()) return { lhs, rhs: null };
    this.expect("=");
    const rhs = this.expr();
    if (!this.done()) throw new Error("trailing input");
    return { lhs, rhs };
  }

  expr(): Formula {
    let left = this.term();
    while (this.isOp("+") || this.isOp("-")) {
      const op = (this.tokens[this.i++] as { s: "+" | "-" }).s;
      left = { k: "op", op, a: left, b: this.term() };
    }
    return left;
  }

  /** Starts a factor: a product without a sign continues. */
  private startsFactor(): boolean {
    const t = this.peek();
    if (!t) return false;
    if (t.t === "num" || t.t === "id" || t.t === "fn") return true;
    if (t.t === "cmd") return t.s === "frac" || t.s === "sqrt";
    return t.s === "(" || t.s === "{" || t.s === "[";
  }

  private term(): Formula {
    if (this.mode === "tight") {
      let left = this.implicit();
      while (this.isOp("*") || this.isOp("/")) {
        const op = (this.tokens[this.i++] as { s: "*" | "/" }).s;
        left = { k: "op", op, a: left, b: this.implicit() };
      }
      return left;
    }
    let left = this.unary();
    for (;;) {
      if (this.isOp("*") || this.isOp("/")) {
        const op = (this.tokens[this.i++] as { s: "*" | "/" }).s;
        left = { k: "op", op, a: left, b: this.unary() };
      } else if (this.startsFactor()) left = { k: "op", op: "*", a: left, b: this.power() };
      else return left;
    }
  }

  private implicit(): Formula {
    let left = this.unary();
    while (this.startsFactor()) left = { k: "op", op: "*", a: left, b: this.power() };
    return left;
  }

  private unary(): Formula {
    if (this.isOp("-")) {
      this.i++;
      return { k: "neg", a: this.unary() };
    }
    if (this.isOp("+")) {
      this.i++;
      return this.unary();
    }
    return this.power();
  }

  private power(): Formula {
    const base = this.primary();
    if (!this.isOp("^")) return base;
    this.i++;
    return { k: "op", op: "^", a: base, b: this.exponent() };
  }

  private exponent(): Formula {
    if (this.isOp("-")) {
      this.i++;
      return { k: "neg", a: this.exponent() };
    }
    if (this.isOp("+")) {
      this.i++;
      return this.exponent();
    }
    return this.primary();
  }

  private group(open: string, close: string): Formula {
    this.expect(open);
    const inner = this.expr();
    this.expect(close);
    return inner;
  }

  /** A { … } group's tokens, unparsed (for \frac). */
  private rawGroup(): Token[] {
    const g = groupAt(this.tokens, this.i);
    if (!g) {
      // \frac12: single tokens.
      const t = this.tokens[this.i++];
      if (!t) throw new Error("missing argument");
      return [t];
    }
    this.i = g.end;
    return g.inner;
  }

  private primary(): Formula {
    const t = this.peek();
    if (!t) throw new Error("unexpected end");
    if (t.t === "num") {
      this.i++;
      return { k: "num", v: t.v };
    }
    if (t.t === "id") {
      this.i++;
      return { k: "var", name: t.s };
    }
    if (t.t === "op") {
      if (t.s === "(") return this.group("(", ")");
      if (t.s === "{") return this.group("{", "}");
      if (t.s === "[") return this.group("[", "]");
      throw new Error(`unexpected ${t.s}`);
    }
    if (t.t === "fn") {
      this.i++;
      // \sin^2\theta: the power applies to the function's value.
      let power: Formula | null = null;
      if (this.isOp("^")) {
        this.i++;
        power = this.exponent();
      }
      let arg: Formula;
      if (this.isOp("(") || this.isOp("{")) arg = this.power();
      else {
        // \sin\theta_1, \sin 2x: the factors that follow, up to an operator or another function.
        arg = this.power();
        while (this.startsFactor() && this.peek()?.t !== "fn") arg = { k: "op", op: "*", a: arg, b: this.power() };
      }
      const value: Formula = { k: "fn", name: t.s, a: arg };
      return power ? { k: "op", op: "^", a: value, b: power } : value;
    }
    // Commands.
    if (t.s === "frac") {
      this.i++;
      const top = this.rawGroup();
      const bottom = this.rawGroup();
      const d = fracDerivative(top, bottom);
      if (d && d.t === "id") return { k: "var", name: d.s };
      return { k: "op", op: "/", a: sub(top, this.mode), b: sub(bottom, this.mode) };
    }
    if (t.s === "sqrt") {
      this.i++;
      let index: Formula | null = null;
      if (this.isOp("[")) index = this.group("[", "]");
      const arg = this.isOp("(") || this.isOp("{") ? this.power() : this.power();
      return { k: "op", op: "^", a: arg, b: index ? { k: "op", op: "/", a: { k: "num", v: 1 }, b: index } : { k: "num", v: 0.5 } };
    }
    throw new Error(`unexpected \\${t.s}`);
  }
}

function sub(tokens: Token[], mode: Mode): Formula {
  const p = new Parser(tokens, mode);
  const f = p.expr();
  if (!p.done()) throw new Error("trailing input in group");
  return f;
}

/** The readings of a typed equation (or expression, rhs null): one or two, as the products without a sign allow. */
export function parseFormula(input: string): { lhs: Formula; rhs: Formula | null }[] {
  const tokens = tokenize(input);
  const out: { lhs: Formula; rhs: Formula | null }[] = [];
  const seen = new Set<string>();
  for (const mode of ["flat", "tight"] as const) {
    try {
      const eq = new Parser(tokens, mode).equation();
      const key = JSON.stringify(eq);
      if (!seen.has(key)) {
        seen.add(key);
        out.push(eq);
      }
    } catch (error) {
      if (mode === "flat") throw error;
    }
  }
  return out;
}

export function symbolsOf(f: Formula, into = new Set<string>()): Set<string> {
  if (f.k === "var") into.add(f.name);
  else if (f.k === "op") {
    symbolsOf(f.a, into);
    symbolsOf(f.b, into);
  } else if (f.k === "neg" || f.k === "fn") symbolsOf(f.a, into);
  return into;
}

export function evaluate(f: Formula, env: ReadonlyMap<string, number>): number {
  switch (f.k) {
    case "num":
      return f.v;
    case "var": {
      const v = env.get(f.name);
      if (v !== undefined) return v;
      if (f.name === "e") return Math.E;
      throw new Error(`unknown ${f.name}`);
    }
    case "neg":
      return -evaluate(f.a, env);
    case "fn": {
      const a = evaluate(f.a, env);
      const fns: Record<string, (x: number) => number> = {
        sin: Math.sin, cos: Math.cos, tan: Math.tan, cot: (x) => 1 / Math.tan(x), sec: (x) => 1 / Math.cos(x), csc: (x) => 1 / Math.sin(x),
        arcsin: Math.asin, arccos: Math.acos, arctan: Math.atan, sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh,
        exp: Math.exp, ln: Math.log, log: Math.log10,
      };
      return fns[f.name]!(a);
    }
    case "op": {
      const a = evaluate(f.a, env);
      const b = evaluate(f.b, env);
      return f.op === "+" ? a + b : f.op === "-" ? a - b : f.op === "*" ? a * b : f.op === "/" ? a / b : a ** b;
    }
  }
}

/** A small reproducible random generator: the same check every time. */
function seeded(seed: number): () => number {
  let x = seed >>> 0;
  return () => {
    x = (Math.imul(x, 1664525) + 1013904223) >>> 0;
    return x / 2 ** 32;
  };
}

/**
 * The value of `target` that makes the equation hold, the others fixed: the right side when the
 * equation is solved for it, else a change of sign found on a wide grid, then halved down.
 */
function solve(eq: Equation, target: string, env: Map<string, number>): number {
  if (eq.lhs.k === "var" && eq.lhs.name === target && !symbolsOf(eq.rhs).has(target)) return evaluate(eq.rhs, env);
  const f = (x: number): number => {
    env.set(target, x);
    try {
      return evaluate(eq.lhs, env) - evaluate(eq.rhs, env);
    } catch {
      return NaN;
    }
  };
  const grid: number[] = [];
  for (let k = -16; k <= 16; k++) grid.push(10 ** (k / 4));
  for (const side of [1, -1]) {
    const xs = side === 1 ? grid : grid.map((x) => -x);
    let prev = xs[0]!;
    let fPrev = f(prev);
    for (const x of xs.slice(1)) {
      const fx = f(x);
      if (Number.isFinite(fPrev) && Number.isFinite(fx) && fPrev * fx <= 0) {
        let lo = prev;
        let hi = x;
        let fLo = fPrev;
        for (let i = 0; i < 100; i++) {
          const mid = (lo + hi) / 2;
          const fm = f(mid);
          if (!Number.isFinite(fm)) break;
          if (fLo * fm <= 0) hi = mid;
          else {
            lo = mid;
            fLo = fm;
          }
        }
        const root = (lo + hi) / 2;
        // A pole (1/x changes sign at 0) is not a root.
        if (Math.abs(f(root)) < 1e-9 * (1 + Math.abs(evaluate(eq.rhs, env)))) return root;
      }
      prev = x;
      fPrev = fx;
    }
  }
  return NaN;
}

/** The book's equation, read once (its LaTeX is unambiguous). */
export function bookEquation(expected: string): Equation {
  const [eq] = parseFormula(expected);
  if (!eq || !eq.rhs) throw new Error(`not an equation: ${expected}`);
  return { lhs: eq.lhs, rhs: eq.rhs };
}

/** Is `candidate` the same relation as `book`? */
export function sameRelation(book: Equation, candidate: Equation): boolean {
  const symbols = new Set([...symbolsOf(book.lhs), ...symbolsOf(book.rhs)]);
  const used = new Set([...symbolsOf(candidate.lhs), ...symbolsOf(candidate.rhs)]);
  // "e" is Euler's number unless the book uses it as a symbol (the elementary charge).
  for (const s of used) if (!symbols.has(s) && s !== "e") return false;
  const order = [...symbols];
  const targets = book.lhs.k === "var" ? [book.lhs.name, ...order.filter((s) => s !== (book.lhs as { name: string }).name)] : order;
  for (const target of targets) {
    const random = seeded(7919 + target.length);
    let valid = 0;
    let failed = false;
    for (let trial = 0; trial < 24 && !failed; trial++) {
      const env = new Map<string, number>();
      for (const s of order) if (s !== target) env.set(s, 0.5 + 1.5 * random());
      const value = solve(book, target, env);
      if (!Number.isFinite(value)) continue;
      env.set(target, value);
      let l: number;
      let r: number;
      try {
        l = evaluate(candidate.lhs, env);
        r = evaluate(candidate.rhs, env);
      } catch {
        return false;
      }
      if (!Number.isFinite(l) || !Number.isFinite(r)) continue;
      const scale = Math.max(1e-9, Math.abs(l) + Math.abs(r));
      if (Math.abs(l - r) > 1e-7 * scale) failed = true;
      // It must stop holding when the value moves: F=F holds everywhere.
      env.set(target, value * 1.17 + (value === 0 ? 0.3 : 0));
      const l2 = evaluate(candidate.lhs, env);
      const r2 = evaluate(candidate.rhs, env);
      const scale2 = Math.max(1e-9, Math.abs(l2) + Math.abs(r2));
      if (Number.isFinite(l2) && Number.isFinite(r2) && Math.abs(l2 - r2) <= 1e-6 * scale2) failed = true;
      if (!failed) valid++;
    }
    if (failed) return false;
    if (valid >= 4) return true;
  }
  return false;
}

/** A typed equation against the book's: right when one of its readings is the same relation. */
export function gradeEquation(given: string, expected: string): boolean {
  const book = bookEquation(expected);
  let readings: { lhs: Formula; rhs: Formula | null }[];
  try {
    readings = parseFormula(given);
  } catch {
    return false;
  }
  return readings.some((r) => sameRelation(book, r.rhs ? { lhs: r.lhs, rhs: r.rhs } : { lhs: book.lhs, rhs: r.lhs }));
}

// --------------------------------------------------------------------------------------- constants

/** A constant as the book writes it: "G = 6.67430\times10^{-11}\ \mathrm{m^3\,kg^{-1}\,s^{-2}}". */
const CONSTANT = /^\s*(.+?)\s*=\s*(-?\d+(?:\.\d+)?)(?:\s*\\times\s*10\^\{?(-?\d+)\}?)?\s*(.*)$/;

export interface ConstantTerm {
  symbol: string;
  mantissa: string;
  exponent: number;
  unit: string;
  value: number;
}

export function constantTerm(term: string): ConstantTerm | null {
  const m = CONSTANT.exec(term);
  if (!m) return null;
  const unit = m[4]!.trim();
  if (unit && !/^(\\ )?\\mathrm\{.*\}$|^\\%$/.test(unit)) return null;
  // A constant is known to three significant digits: "∇·B = 0" is an equation.
  if (m[2]!.replace(/[-.]/g, "").replace(/^0+/, "").length < 3) return null;
  const exponent = m[3] ? Number(m[3]) : 0;
  return { symbol: m[1]!, mantissa: m[2]!, exponent, unit, value: Number(m[2]) * 10 ** exponent };
}

/** The constant asked: its symbol and unit, a box for the value. */
export function maskConstant(term: string): string {
  const c = constantTerm(term);
  return c ? `${c.symbol} = \\boxed{\\;?\\;}${c.unit ? `\\ ${c.unit.replace(/^\\ /, "")}` : ""}` : term;
}

/** The number typed: 6.67e-11, 6,67·10⁻¹¹, 6.67\times10^{-11}, "G = 6.67 × 10^-11 m^3…"; its significant digits. */
export function typedNumber(given: string): { value: number; digits: number } | null {
  let s = scripts(given.normalize("NFC")).replace(/[−–]/g, "-");
  if (s.includes("=")) s = s.slice(s.lastIndexOf("=") + 1);
  s = s.replace(/\\[,;: !]/g, " ").replace(/(\d)[\s'’ ](?=\d)/g, "$1").trim();
  const m = /^([+-]?)(\d+(?:[.,]\d*)?|[.,]\d+)\s*(?:[eE]\s*([+-]?\d+)|(?:\*|x|X|×|·|⋅|\\times|\\cdot)?\s*10\s*\^\s*[({]?\s*([+-]?\d+)\s*[)}]?)?/.exec(s);
  if (!m) return null;
  const mantissa = m[2]!.replace(",", ".");
  const exponent = Number(m[3] ?? m[4] ?? 0);
  const digits = mantissa.replace(".", "").replace(/^0+/, "").length;
  const value = Number(`${m[1]}${mantissa}`) * 10 ** exponent;
  return Number.isFinite(value) ? { value, digits } : null;
}

const three = (x: number): string => x.toPrecision(3);

export function gradeConstant(given: string, expected: string): boolean {
  const c = constantTerm(expected);
  const n = typedNumber(given);
  if (!c || !n || n.digits < 3) return false;
  return three(n.value) === three(c.value);
}

/** A formula book's written answer: a constant's value, or an equation. */
export function gradeFormula(given: string, expected: string): boolean {
  return constantTerm(expected) ? gradeConstant(given, expected) : gradeEquation(given, expected);
}

/**
 * Three wrong values for a constant, written like it: one of its first three digits changed, or
 * its power of ten moved by one; the symbol and the unit kept.
 */
export function constantVariants(term: string, random: () => number): string[] {
  const c = constantTerm(term);
  if (!c) return [];
  const digitsAt = [...c.mantissa].map((ch, i) => (/\d/.test(ch) ? i : -1)).filter((i) => i >= 0);
  const firstSignificant = digitsAt.filter((i) => c.mantissa[i] !== "0" || digitsAt.indexOf(i) > digitsAt.findIndex((j) => c.mantissa[j] !== "0"));
  const places = firstSignificant.slice(0, 3);
  const unit = c.unit.replace(/^\\ /, "");
  const write = (mantissa: string, exponent: number): string =>
    `${c.symbol} = ${mantissa}${exponent ? `\\times10^{${exponent}}` : ""}${unit ? `\\ ${unit}` : ""}`;
  const out = new Set<string>();
  for (let attempt = 0; attempt < 40 && out.size < 3; attempt++) {
    if (random() < 0.3 && c.exponent !== 0) {
      out.add(write(c.mantissa, c.exponent + (random() < 0.5 ? 1 : -1)));
      continue;
    }
    const at = places[Math.floor(random() * places.length)]!;
    const old = Number(c.mantissa[at]);
    let digit = (old + 1 + Math.floor(random() * 8)) % 10;
    // No leading zero.
    if (digit === 0 && at === places[0]) digit = old === 1 ? 2 : 1;
    const mantissa = c.mantissa.slice(0, at) + String(digit) + c.mantissa.slice(at + 1);
    out.add(write(mantissa, c.exponent));
  }
  out.delete(write(c.mantissa, c.exponent));
  return [...out].slice(0, 3);
}
