"use client";

import { useState } from "react";
import { fmt } from "@/lib/tools/expr";
import { MathText } from "../MathText";
import { Plot, Slider } from "./Plot";

/**
 * Linear IS-LM: IS: Y = α(A − b·r) with α = 1/(1 − c(1 − t)), A = C₀ + I₀ + G − cT₀
 *               LM: M/P = kY − h·r  →  r = (kY − M/P)/h   (r in percent; baseline Y = 2000, r = 5%)
 */
export function IsLm() {
  const [G, setG] = useState(200), [T0, setT0] = useState(100), [M, setM] = useState(800), [P, setP] = useState(1);
  const base = { G: 200, T0: 100, M: 800, P: 1 };
  const c = 0.75, t = 0.2, C0 = 300, I0 = 575, b = 40, k = 0.5, h = 40;
  const solve = (g: number, tax: number, m: number, p: number) => {
    const alpha = 1 / (1 - c * (1 - t));
    const A = C0 + I0 + g - c * tax;
    // IS: r = (A − Y/α)/b ; LM: r = (kY − M/P)/h → equate
    const Y = (A / b + m / p / h) / (1 / (alpha * b) + k / h);
    const r = (k * Y - m / p) / h;
    return { alpha, A, Y, r, is: (y: number) => (A - y / alpha) / b, lm: (y: number) => (k * y - m / p) / h };
  };
  const now = solve(G, T0, M, P), old = solve(base.G, base.T0, base.M, base.P);
  const ys: number[] = Array.from({ length: 61 }, (_, i) => 1400 + i * 20);
  const line = (fn: (y: number) => number) => ys.map((y) => [y, fn(y)] as [number, number]);
  const changed = G !== base.G || T0 !== base.T0 || M !== base.M || P !== base.P;
  return (
    <div className="space-y-4">
      <Plot x={[1400, 2600]} y={[0, 12]} xLabel="Output Y" yLabel="r (%)" ariaLabel="IS-LM diagram"
        lines={[
          ...(changed ? [{ points: line(old.is), colour: "#a5b4fc", dashed: true }, { points: line(old.lm), colour: "#fdba74", dashed: true }] : []),
          { points: line(now.is), colour: "#4f46e5", label: "IS" },
          { points: line(now.lm), colour: "#f97316", label: "LM" },
        ]}
        points={[{ x: now.Y, y: now.r, colour: "#dc2626", label: `Y=${fmt(now.Y, 0)}, r=${fmt(now.r, 2)}%` }]} />
      <div className="card grid gap-3">
        <Slider label="Government spending G" value={G} min={0} max={500} step={10} onChange={setG} />
        <Slider label="Lump-sum taxes T₀" value={T0} min={0} max={400} step={10} onChange={setT0} />
        <Slider label="Money supply M" value={M} min={300} max={1500} step={20} onChange={setM} />
        <Slider label="Price level P" value={P} min={0.5} max={2} step={0.05} onChange={setP} />
        <button className="btn-ghost text-sm" onClick={() => { setG(base.G); setT0(base.T0); setM(base.M); setP(base.P); }}>Reset</button>
      </div>
      <div className="card text-sm">
        <p>Equilibrium: <b>Y = {fmt(now.Y, 1)}</b>, <b>r = {fmt(now.r, 2)}%</b>{changed && <> (was Y = {fmt(old.Y, 1)}, r = {fmt(old.r, 2)}%)</>}</p>
        <p className="mt-1 text-zinc-500">
          {G > base.G && "Fiscal expansion shifts IS right: Y and r rise; the higher r crowds out some investment. "}
          {M > base.M && "Monetary expansion shifts LM down/right: r falls, Y rises. "}
          {P > base.P && "A higher price level cuts real money M/P, shifting LM left. "}
          {T0 > base.T0 && "Higher taxes cut consumption, shifting IS left. "}
        </p>
        <MathText className="mt-2" text={`$$IS: Y = \\alpha(A - br),\\ \\alpha = \\frac{1}{1-c(1-t)} = ${fmt(now.alpha, 3)}\\qquad LM: \\frac{M}{P} = kY - hr$$`} />
        <p className="text-xs text-zinc-500">Parameters: c = {c}, t = {t}, C₀ = {C0}, I₀ = {I0}, b = {b}, k = {k}, h = {h}.</p>
      </div>
    </div>
  );
}

/** AD: Y = a − d·P + shift; SRAS: P = Pe + (Y − Yn)/s; LRAS: Y = Yn. */
export function AdAs() {
  const [adShift, setAd] = useState(0), [asShift, setAs] = useState(0), [Yn, setYn] = useState(1000);
  const a = 1500, d = 500, s = 400, Pe = 1;
  const solve = (ad: number, as: number, yn: number) => {
    // a + ad − dP = Y ; P = Pe + as + (Y − yn)/s
    const Y = (a + ad - d * (Pe + as) + (d * yn) / s) / (1 + d / s);
    return { Y, P: Pe + as + (Y - yn) / s };
  };
  const eq = solve(adShift, asShift, Yn), base = solve(0, 0, 1000);
  const Ps = Array.from({ length: 41 }, (_, i) => 0.2 + i * 0.05);
  const adLine = (shift: number) => Ps.map((P) => [a + shift - d * P, P] as [number, number]);
  const asLine = (shift: number, yn: number) => Ps.map((P) => [yn + s * (P - Pe - shift), P] as [number, number]);
  const changed = adShift !== 0 || asShift !== 0 || Yn !== 1000;
  const gap = eq.Y - Yn;
  return (
    <div className="space-y-4">
      <Plot x={[400, 1600]} y={[0.2, 2.2]} xLabel="Real output Y" yLabel="Price level P" ariaLabel="AD-AS diagram"
        lines={[
          ...(changed ? [{ points: adLine(0), colour: "#a5b4fc", dashed: true }, { points: asLine(0, 1000), colour: "#fdba74", dashed: true }] : []),
          { points: adLine(adShift), colour: "#4f46e5", label: "AD" },
          { points: asLine(asShift, Yn), colour: "#f97316", label: "SRAS" },
          { points: [[Yn, 0.2], [Yn, 2.2]], colour: "#16a34a", label: "LRAS" },
        ]}
        points={[{ x: eq.Y, y: eq.P, colour: "#dc2626", label: `Y=${fmt(eq.Y, 0)}, P=${fmt(eq.P, 2)}` }]} />
      <div className="card grid gap-3">
        <Slider label="AD shift (G, M, confidence, exports)" value={adShift} min={-300} max={300} step={10} onChange={setAd} />
        <Slider label="SRAS shift (input costs, oil price; + = cost rise)" value={asShift} min={-0.5} max={0.5} step={0.05} onChange={setAs} />
        <Slider label="Potential output Yn (LRAS)" value={Yn} min={800} max={1200} step={10} onChange={setYn} />
        <button className="btn-ghost text-sm" onClick={() => { setAd(0); setAs(0); setYn(1000); }}>Reset</button>
      </div>
      <div className="card text-sm">
        <p>Short run: <b>Y = {fmt(eq.Y, 1)}</b>, <b>P = {fmt(eq.P, 3)}</b>{changed && <> (was Y = {fmt(base.Y, 1)}, P = {fmt(base.P, 3)})</>}</p>
        <p className="mt-1">{Math.abs(gap) < 1 ? "At potential output: no output gap." : gap > 0 ? `Inflationary gap of ${fmt(gap, 0)}: wages and expectations rise, SRAS shifts left back to Yn.` : `Recessionary gap of ${fmt(-gap, 0)}: unemployment above natural rate; SRAS drifts right (or policy shifts AD).`}</p>
        {asShift > 0 && adShift <= 0 && <p className="mt-1 text-zinc-500">Adverse supply shock: stagflation (P up, Y down).</p>}
      </div>
    </div>
  );
}
