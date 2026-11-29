import { fmt } from "./expr";

/** One RK4 path for y' = f(x, y) from (x0, y0) to x1 in `steps` steps (x1 may be < x0). */
export function rk4(f: (x: number, y: number) => number, x0: number, y0: number, x1: number, steps = 200): [number, number][] {
  const h = (x1 - x0) / steps;
  const pts: [number, number][] = [[x0, y0]];
  let x = x0, y = y0;
  for (let i = 0; i < steps; i++) {
    const k1 = f(x, y), k2 = f(x + h / 2, y + (h / 2) * k1), k3 = f(x + h / 2, y + (h / 2) * k2), k4 = f(x + h, y + h * k3);
    y += (h / 6) * (k1 + 2 * k2 + 2 * k3 + k4);
    x += h;
    if (!Number.isFinite(y)) break;
    pts.push([x, y]);
  }
  return pts;
}

export function euler(f: (x: number, y: number) => number, x0: number, y0: number, h: number, n: number) {
  const rows: { n: number; x: number; y: number; slope: number }[] = [];
  let x = x0, y = y0;
  for (let i = 0; i <= n; i++) {
    const s = f(x, y);
    rows.push({ n: i, x, y, slope: s });
    y += h * s;
    x += h;
  }
  return rows;
}

const n = (v: number) => fmt(v, 4);
const signed = (v: number) => (v < 0 ? `- ${n(-v)}` : `+ ${n(v)}`);

/**
 * a y'' + b y' + c y = 0 with optional y(0), y'(0): characteristic equation method, step by step (LaTeX lines).
 * Returns the steps and a numeric solution function when initial conditions are given.
 */
export function secondOrder(a: number, b: number, c: number, ic?: { y0: number; v0: number }) {
  const steps: string[] = [];
  steps.push(`Try $y = e^{rx}$: the characteristic equation is $${n(a)}r^2 ${signed(b)}r ${signed(c)} = 0$.`);
  const disc = b * b - 4 * a * c;
  steps.push(`Discriminant $\\Delta = b^2 - 4ac = ${n(b)}^2 - 4(${n(a)})(${n(c)}) = ${n(disc)}$.`);
  let general = "";
  let sol: ((x: number) => number) | null = null;
  if (disc > 1e-12) {
    const r1 = (-b + Math.sqrt(disc)) / (2 * a), r2 = (-b - Math.sqrt(disc)) / (2 * a);
    steps.push(`$\\Delta > 0$: two real roots $r_1 = ${n(r1)}$, $r_2 = ${n(r2)}$.`);
    general = `y = C_1 e^{${n(r1)}x} + C_2 e^{${n(r2)}x}`;
    if (ic) {
      // C1 + C2 = y0 ; r1 C1 + r2 C2 = v0
      const C2 = (ic.v0 - r1 * ic.y0) / (r2 - r1), C1 = ic.y0 - C2;
      steps.push(`Initial conditions: $C_1 + C_2 = ${n(ic.y0)}$ and $${n(r1)}C_1 + ${n(r2)}C_2 = ${n(ic.v0)}$, so $C_1 = ${n(C1)}$, $C_2 = ${n(C2)}$.`);
      sol = (x) => C1 * Math.exp(r1 * x) + C2 * Math.exp(r2 * x);
      general += `\\quad\\Rightarrow\\quad y = ${n(C1)}e^{${n(r1)}x} ${signed(C2)}e^{${n(r2)}x}`;
    }
  } else if (Math.abs(disc) <= 1e-12) {
    const r = -b / (2 * a);
    steps.push(`$\\Delta = 0$: repeated root $r = ${n(r)}$.`);
    general = `y = (C_1 + C_2 x)e^{${n(r)}x}`;
    if (ic) {
      const C1 = ic.y0, C2 = ic.v0 - r * ic.y0;
      steps.push(`Initial conditions: $C_1 = ${n(C1)}$, and $y'(0) = rC_1 + C_2$ gives $C_2 = ${n(C2)}$.`);
      sol = (x) => (C1 + C2 * x) * Math.exp(r * x);
      general += `\\quad\\Rightarrow\\quad y = (${n(C1)} ${signed(C2)}x)e^{${n(r)}x}`;
    }
  } else {
    const al = -b / (2 * a), be = Math.sqrt(-disc) / (2 * a);
    steps.push(`$\\Delta < 0$: complex roots $r = \\alpha \\pm \\beta i$ with $\\alpha = ${n(al)}$, $\\beta = ${n(be)}$.`);
    general = `y = e^{${n(al)}x}\\left(C_1\\cos ${n(be)}x + C_2\\sin ${n(be)}x\\right)`;
    if (ic) {
      const C1 = ic.y0, C2 = (ic.v0 - al * C1) / be;
      steps.push(`Initial conditions: $C_1 = ${n(C1)}$, and $y'(0) = \\alpha C_1 + \\beta C_2$ gives $C_2 = ${n(C2)}$.`);
      sol = (x) => Math.exp(al * x) * (C1 * Math.cos(be * x) + C2 * Math.sin(be * x));
    }
  }
  steps.push(`General solution: $$${general}$$`);
  return { steps, sol };
}

/** y' + p y = q (constants) by integrating factor, with optional y(x0) = y0. */
export function firstOrderLinear(p: number, q: number, ic?: { x0: number; y0: number }) {
  const steps: string[] = [];
  steps.push(`Standard form $y' ${signed(p)}y = ${n(q)}$. Integrating factor $\\mu(x) = e^{\\int ${n(p)}\\,dx} = e^{${n(p)}x}$.`);
  steps.push(`Multiply through: $\\frac{d}{dx}\\left(e^{${n(p)}x}y\\right) = ${n(q)}e^{${n(p)}x}$.`);
  let sol: ((x: number) => number) | null = null;
  if (Math.abs(p) < 1e-12) {
    steps.push(`With $p = 0$: $y = ${n(q)}x + C$.`);
    if (ic) { const C = ic.y0 - q * ic.x0; sol = (x) => q * x + C; steps.push(`$y(${n(ic.x0)}) = ${n(ic.y0)}$ gives $C = ${n(C)}$.`); }
  } else {
    steps.push(`Integrate: $e^{${n(p)}x}y = \\frac{${n(q)}}{${n(p)}}e^{${n(p)}x} + C$, so $$y = ${n(q / p)} + Ce^{${n(-p)}x}$$`);
    if (ic) {
      const C = (ic.y0 - q / p) * Math.exp(p * ic.x0);
      sol = (x) => q / p + C * Math.exp(-p * x);
      steps.push(`$y(${n(ic.x0)}) = ${n(ic.y0)}$ gives $C = ${n(C)}$: $$y = ${n(q / p)} ${signed(C)}e^{${n(-p)}x}$$`);
    }
    steps.push(`As $x \\to \\infty$, $y \\to ${p > 0 ? n(q / p) : "\\pm\\infty"}$ (${p > 0 ? "stable equilibrium" : "unstable"}).`);
  }
  return { steps, sol };
}
