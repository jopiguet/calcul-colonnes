/**
 * Text put inside a KaTeX text command (`\texttt{…}`, `\textsf{…}`): every
 * character TeX treats as markup is escaped, the backslash included, so a
 * value shows as written and can never end the command or start another.
 */
const ESCAPES: Record<string, string> = {
  "\\": "\\textbackslash{}",
  "{": "\\{",
  "}": "\\}",
  $: "\\$",
  "&": "\\&",
  "#": "\\#",
  "^": "\\textasciicircum{}",
  _: "\\_",
  "%": "\\%",
  "~": "\\textasciitilde{}",
};

export const texText = (s: string): string => s.replace(/[\\{}$&#^_%~]/g, (c) => ESCAPES[c]!);
