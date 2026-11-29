/**
 * Small, safe maths expression compiler (no eval). Supports
 * + - * / ^, unary minus, implicit multiplication (2x, 3(x+1), x y),
 * functions sin cos tan asin acos atan sinh cosh tanh exp ln log sqrt abs floor ceil,
 * constants pi and e, and any variables you allow (e.g. x, y, t).
 */
type Node =
  | { t: "num"; v: number }
  | { t: "var"; name: string }
  | { t: "neg"; a: Node }
  | { t: "bin"; op: string; a: Node; b: Node }
  | { t: "fn"; name: string; a: Node };

const FUNCS: Record<string, (x: number) => number> = {
  sin: Math.sin, cos: Math.cos, tan: Math.tan, asin: Math.asin, acos: Math.acos, atan: Math.atan,
  sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh, exp: Math.exp, ln: Math.log, log: Math.log10,
  sqrt: Math.sqrt, abs: Math.abs, floor: Math.floor, ceil: Math.ceil,
};
const CONSTS: Record<string, number> = { pi: Math.PI, e: Math.E };

function tokenize(src: string): string[] {
  const out: string[] = [];
  const re = /\s*(\d+\.?\d*(?:e[+-]?\d+)?|\.\d+|[a-zA-Z_]\w*|\*\*|[-+*/^(),])/y;
  let i = 0;
  while (i < src.length) {
    if (/\s/.test(src[i])) { i++; continue; }
    re.lastIndex = i;
    const m = re.exec(src);
    if (!m) throw new Error(`Unexpected "${src[i]}"`);
    out.push(m[1] === "**" ? "^" : m[1]);
    i = re.lastIndex;
  }
  return out;
}

export function parse(src: string, vars: string[]): Node {
  const toks = tokenize(src.replace(/·|×/g, "*").replace(/−/g, "-"));
  let p = 0;
  const peek = () => toks[p];
  const next = () => toks[p++];
  const startsPrimary = (t?: string) => t !== undefined && (t === "(" || /^[\d.]/.test(t) || /^[a-zA-Z_]/.test(t));

  function expr(): Node {
    let a = term();
    while (peek() === "+" || peek() === "-") { const op = next(); a = { t: "bin", op, a, b: term() }; }
    return a;
  }
  function term(): Node {
    let a = unary();
    for (;;) {
      if (peek() === "*" || peek() === "/") { const op = next(); a = { t: "bin", op, a, b: unary() }; }
      else if (startsPrimary(peek())) a = { t: "bin", op: "*", a, b: power() }; // implicit multiplication
      else return a;
    }
  }
  function unary(): Node {
    if (peek() === "-") { next(); return { t: "neg", a: unary() }; }
    if (peek() === "+") { next(); return unary(); }
    return power();
  }
  function power(): Node {
    const base = primary();
    if (peek() === "^") { next(); return { t: "bin", op: "^", a: base, b: unary() }; } // right-assoc
    return base;
  }
  function primary(): Node {
    const tk = next();
    if (tk === undefined) throw new Error("Expression ends too early");
    if (tk === "(") { const a = expr(); if (next() !== ")") throw new Error("Missing )"); return a; }
    if (/^[\d.]/.test(tk)) return { t: "num", v: Number(tk) };
    if (/^[a-zA-Z_]/.test(tk)) {
      if (FUNCS[tk]) {
        if (peek() === "(") { next(); const a = expr(); if (next() !== ")") throw new Error("Missing )"); return { t: "fn", name: tk, a }; }
        return { t: "fn", name: tk, a: power() }; // sin x
      }
      if (tk in CONSTS) return { t: "num", v: CONSTS[tk] };
      if (vars.includes(tk)) return { t: "var", name: tk };
      // allow "xy" style products of single-letter variables
      if ([...tk].every((ch) => vars.includes(ch))) {
        return [...tk].slice(1).reduce<Node>((acc, ch) => ({ t: "bin", op: "*", a: acc, b: { t: "var", name: ch } }), { t: "var", name: tk[0] });
      }
      throw new Error(`Unknown name "${tk}"`);
    }
    throw new Error(`Unexpected "${tk}"`);
  }
  const tree = expr();
  if (p < toks.length) throw new Error(`Unexpected "${toks[p]}"`);
  return tree;
}

function evaluate(n: Node, env: Record<string, number>): number {
  switch (n.t) {
    case "num": return n.v;
    case "var": return env[n.name];
    case "neg": return -evaluate(n.a, env);
    case "fn": return FUNCS[n.name](evaluate(n.a, env));
    case "bin": {
      const a = evaluate(n.a, env), b = evaluate(n.b, env);
      switch (n.op) { case "+": return a + b; case "-": return a - b; case "*": return a * b; case "/": return a / b; default: return Math.pow(a, b); }
    }
  }
}

/** Compile to a fast function; throws with a readable message on bad input. */
export function compile(src: string, vars: string[] = ["x"]): (env: Record<string, number>) => number {
  const tree = parse(src, vars);
  return (env) => evaluate(tree, env);
}

export function tryCompile(src: string, vars: string[] = ["x"]) {
  try { return { fn: compile(src, vars), error: null as string | null }; }
  catch (e) { return { fn: null, error: (e as Error).message }; }
}

/** Simpson's rule integral of f on [a, b]. */
export function integrate(f: (x: number) => number, a: number, b: number, n = 1000): number {
  if (n % 2) n++;
  const h = (b - a) / n;
  let s = f(a) + f(b);
  for (let i = 1; i < n; i++) s += f(a + i * h) * (i % 2 ? 4 : 2);
  return (s * h) / 3;
}

export const derivative = (f: (x: number) => number, x: number, h = 1e-5) => (f(x + h) - f(x - h)) / (2 * h);

export const fmt = (v: number, d = 4) =>
  !Number.isFinite(v) ? "undefined" : Math.abs(v) >= 1e6 || (Math.abs(v) < 1e-4 && v !== 0) ? v.toExponential(3) : String(Number(v.toFixed(d)));
