/** Time value of money. Rates are decimals per period (0.1 = 10%). */
export const npv = (rate: number, cashflows: number[]) => cashflows.reduce((s, cf, t) => s + cf / (1 + rate) ** t, 0);

/** IRR by bisection on [-99%, 1000%]; null if NPV doesn't change sign. */
export function irr(cashflows: number[]): number | null {
  let lo = -0.99, hi = 10;
  let flo = npv(lo, cashflows), fhi = npv(hi, cashflows);
  if (flo * fhi > 0) return null;
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2;
    const f = npv(mid, cashflows);
    if (Math.abs(f) < 1e-10) return mid;
    if (f * flo < 0) { hi = mid; fhi = f; } else { lo = mid; flo = f; }
  }
  return (lo + hi) / 2;
}

/** Discounted payback period (years), or null if never paid back. */
export function discountedPayback(rate: number, cashflows: number[]): number | null {
  let cum = cashflows[0];
  for (let t = 1; t < cashflows.length; t++) {
    const d = cashflows[t] / (1 + rate) ** t;
    if (cum + d >= 0) return t - 1 + -cum / d;
    cum += d;
  }
  return null;
}

export const annuityFactor = (r: number, n: number) => (r === 0 ? n : (1 - (1 + r) ** -n) / r);
export const pvAnnuity = (pmt: number, r: number, n: number, due = false) => pmt * annuityFactor(r, n) * (due ? 1 + r : 1);
export const fvAnnuity = (pmt: number, r: number, n: number, due = false) => pmt * (r === 0 ? n : ((1 + r) ** n - 1) / r) * (due ? 1 + r : 1);
export const pmtFromPv = (pv: number, r: number, n: number, due = false) => pv / (annuityFactor(r, n) * (due ? 1 + r : 1));
export const pvPerpetuity = (pmt: number, r: number, g = 0) => pmt / (r - g);

/** Bond price with `m` coupons a year. couponRate and ytm are annual decimals. */
export function bondPrice(face: number, couponRate: number, ytm: number, years: number, m = 1) {
  const c = (face * couponRate) / m, y = ytm / m, n = Math.round(years * m);
  return c * annuityFactor(y, n) + face / (1 + y) ** n;
}

export function bondYtm(price: number, face: number, couponRate: number, years: number, m = 1): number | null {
  let lo = -0.5, hi = 2;
  const f = (y: number) => bondPrice(face, couponRate, y, years, m) - price;
  if (f(lo) * f(hi) > 0) return null;
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2;
    if (f(mid) > 0) lo = mid; else hi = mid;
  }
  return (lo + hi) / 2;
}

/** Macaulay and modified duration (years). */
export function bondDuration(face: number, couponRate: number, ytm: number, years: number, m = 1) {
  const c = (face * couponRate) / m, y = ytm / m, n = Math.round(years * m);
  const price = bondPrice(face, couponRate, ytm, years, m);
  let w = 0;
  for (let t = 1; t <= n; t++) w += (t / m) * ((t === n ? c + face : c) / (1 + y) ** t);
  const macaulay = w / price;
  return { macaulay, modified: macaulay / (1 + y) };
}

export const capm = (rf: number, beta: number, rm: number) => rf + beta * (rm - rf);
export function wacc(E: number, D: number, re: number, rd: number, tax: number) {
  const V = E + D;
  return { V, we: E / V, wd: D / V, value: (E / V) * re + (D / V) * rd * (1 - tax) };
}

export const money = (v: number) => (Number.isFinite(v) ? v.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "—");
export const pctStr = (v: number | null, d = 2) => (v === null || !Number.isFinite(v) ? "—" : `${(v * 100).toFixed(d)}%`);
