/** Random-number practice questions with worked solutions, by unit. */
export type Generated = { question: string; solution: string; answer: number; tolerance: number; unitKey: string; topic: string };

const ri = (a: number, b: number) => Math.floor(Math.random() * (b - a + 1)) + a;
const pick = <T,>(xs: T[]) => xs[Math.floor(Math.random() * xs.length)];
const r4 = (x: number) => Number(x.toFixed(4));
const choose = (n: number, k: number) => { let c = 1; for (let i = 1; i <= k; i++) c = (c * (n - k + i)) / i; return c; };
const fact = (n: number): number => (n <= 1 ? 1 : n * fact(n - 1));

export const GENERATORS: { key: string; unitKey: string; label: string; make: () => Generated }[] = [
  {
    key: "binomial", unitKey: "probability", label: "Binomial probability",
    make: () => {
      const n = ri(5, 12), k = ri(1, n - 1), p = pick([0.1, 0.2, 0.25, 0.3, 0.4, 0.5, 0.6]);
      const ans = choose(n, k) * p ** k * (1 - p) ** (n - k);
      return { unitKey: "probability", topic: "Binomial", question: `$X \\sim \\text{Bin}(${n}, ${p})$. Find $P(X = ${k})$ to 4 d.p.`, solution: `$$P(X=${k}) = \\binom{${n}}{${k}}(${p})^{${k}}(${r4(1 - p)})^{${n - k}} = ${choose(n, k)} \\times ${r4(p ** k)} \\times ${r4((1 - p) ** (n - k))} = ${r4(ans)}$$`, answer: ans, tolerance: 0.0005 };
    },
  },
  {
    key: "poisson", unitKey: "probability", label: "Poisson probability",
    make: () => {
      const lambda = pick([1.5, 2, 2.5, 3, 4, 5]), k = ri(0, 6);
      const ans = (Math.exp(-lambda) * lambda ** k) / fact(k);
      return { unitKey: "probability", topic: "Poisson", question: `Calls arrive at an average rate of ${lambda} per hour (Poisson). Find the probability of exactly ${k} calls in an hour.`, solution: `$$P(X=${k}) = \\frac{e^{-${lambda}}\\,${lambda}^{${k}}}{${k}!} = ${r4(ans)}$$`, answer: ans, tolerance: 0.0005 };
    },
  },
  {
    key: "expectation", unitKey: "probability", label: "Expectation of a discrete variable",
    make: () => {
      const xs = [ri(0, 2), ri(3, 5), ri(6, 9)];
      const a = ri(1, 5), b = ri(1, 5), c = 10 - a - b > 0 ? 10 - a - b : 1;
      const ps = [a, b, c].map((v) => v / (a + b + c));
      const ans = xs.reduce((s, x, i) => s + x * ps[i], 0);
      return { unitKey: "probability", topic: "Expectation", question: `$X$ takes values ${xs.join(", ")} with probabilities ${ps.map((p) => r4(p)).join(", ")}. Find $E[X]$.`, solution: `$$E[X] = \\sum x\\,p(x) = ${xs.map((x, i) => `${x}(${r4(ps[i])})`).join(" + ")} = ${r4(ans)}$$`, answer: ans, tolerance: 0.001 };
    },
  },
  {
    key: "derivative", unitKey: "calculus", label: "Derivative at a point",
    make: () => {
      const a = ri(1, 5), b = ri(-6, 6), c = ri(-9, 9), x0 = ri(-3, 3);
      const ans = 3 * a * x0 ** 2 + 2 * b * x0 + c;
      return { unitKey: "calculus", topic: "Differentiation", question: `$f(x) = ${a}x^3 ${b < 0 ? "-" : "+"} ${Math.abs(b)}x^2 ${c < 0 ? "-" : "+"} ${Math.abs(c)}x$. Find $f'(${x0})$.`, solution: `$$f'(x) = ${3 * a}x^2 ${2 * b < 0 ? "-" : "+"} ${Math.abs(2 * b)}x ${c < 0 ? "-" : "+"} ${Math.abs(c)}$$\n$$f'(${x0}) = ${3 * a}(${x0})^2 + ${2 * b}(${x0}) + ${c} = ${ans}$$`, answer: ans, tolerance: 1e-6 };
    },
  },
  {
    key: "integral", unitKey: "calculus", label: "Definite integral",
    make: () => {
      const a = ri(1, 6), b = ri(0, 5), lo = ri(0, 2), hi = lo + ri(1, 3);
      const F = (x: number) => (a * x ** 3) / 3 + (b * x ** 2) / 2;
      const ans = F(hi) - F(lo);
      return { unitKey: "calculus", topic: "Integration", question: `Evaluate $\\displaystyle\\int_{${lo}}^{${hi}} (${a}x^2 + ${b}x)\\,dx$.`, solution: `$$\\int (${a}x^2 + ${b}x)\\,dx = \\frac{${a}x^3}{3} + \\frac{${b}x^2}{2}$$\n$$\\left[\\cdot\\right]_{${lo}}^{${hi}} = ${r4(F(hi))} - ${r4(F(lo))} = ${r4(ans)}$$`, answer: ans, tolerance: 0.001 };
    },
  },
  {
    key: "growth", unitKey: "de", label: "Exponential growth/decay ODE",
    make: () => {
      const k = pick([-0.3, -0.2, -0.1, 0.05, 0.1, 0.2]), y0 = ri(10, 200), t = ri(2, 10);
      const ans = y0 * Math.exp(k * t);
      return { unitKey: "de", topic: "Separable ODE", question: `Solve $\\frac{dy}{dt} = ${k}y$, $y(0) = ${y0}$, and find $y(${t})$.`, solution: `Separate: $\\int \\frac{dy}{y} = \\int ${k}\\,dt \\Rightarrow \\ln y = ${k}t + C$.\n$$y = ${y0}e^{${k}t},\\quad y(${t}) = ${y0}e^{${r4(k * t)}} = ${r4(ans)}$$`, answer: ans, tolerance: 0.01 };
    },
  },
  {
    key: "npv", unitKey: "finance", label: "NPV",
    make: () => {
      const r = pick([0.08, 0.1, 0.12, 0.15]), c0 = ri(5, 20) * 1000, flows = [ri(2, 8) * 1000, ri(2, 8) * 1000, ri(2, 9) * 1000];
      const ans = -c0 + flows.reduce((s, f, i) => s + f / (1 + r) ** (i + 1), 0);
      return { unitKey: "finance", topic: "NPV", question: `A project costs ${c0.toLocaleString()} now and returns ${flows.map((f) => f.toLocaleString()).join(", ")} over the next three years. At ${r * 100}%, find the NPV (to the nearest unit).`, solution: `$$NPV = -${c0} + ${flows.map((f, i) => `\\frac{${f}}{${r4(1 + r)}^{${i + 1}}}`).join(" + ")} = ${ans.toFixed(2)}$$\n${ans >= 0 ? "Positive: accept." : "Negative: reject."}`, answer: ans, tolerance: 1 };
    },
  },
  {
    key: "annuity", unitKey: "finance", label: "Loan repayment",
    make: () => {
      const pv = ri(5, 50) * 10000, r = pick([0.06, 0.08, 0.1, 0.12]), n = ri(3, 10);
      const ans = (pv * r) / (1 - (1 + r) ** -n);
      return { unitKey: "finance", topic: "Annuities", question: `A loan of ${pv.toLocaleString()} is repaid in ${n} equal annual instalments at ${r * 100}%. Find the instalment.`, solution: `$$PMT = \\frac{PV\\,r}{1-(1+r)^{-n}} = \\frac{${pv}\\times${r}}{1-${r4(1 + r)}^{-${n}}} = ${ans.toFixed(2)}$$`, answer: ans, tolerance: 1 };
    },
  },
];
