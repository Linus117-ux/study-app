"use client";

import { useState } from "react";
import { binomPmf, normalCdf, normalPdf, poissonPmf } from "@/lib/tools/stats";
import { fmt } from "@/lib/tools/expr";
import { MathText } from "../MathText";
import { Plot, Slider } from "./Plot";

type Dist = "binomial" | "poisson" | "normal";

export function DistributionVisualiser() {
  const [dist, setDist] = useState<Dist>("binomial");
  const [n, setN] = useState(10);
  const [p, setP] = useState(0.5);
  const [lambda, setLambda] = useState(3);
  const [mu, setMu] = useState(0);
  const [sigma, setSigma] = useState(1);
  const [mode, setMode] = useState<"le" | "eq" | "ge">("le");
  const [k, setK] = useState(4);
  const [a, setA] = useState(-1);
  const [b, setB] = useState(1);

  let plot: React.ReactNode, prob = 0, mean = 0, variance = 0, formula = "";
  if (dist !== "normal") {
    const max = dist === "binomial" ? n : Math.max(10, Math.ceil(lambda + 4 * Math.sqrt(lambda)));
    const pmf = (x: number) => (dist === "binomial" ? binomPmf(x, n, p) : poissonPmf(x, lambda));
    const hit = (x: number) => (mode === "le" ? x <= k : mode === "eq" ? x === k : x >= k);
    const data = Array.from({ length: max + 1 }, (_, x) => ({ x, y: pmf(x), highlight: hit(x) }));
    prob = data.filter((d) => d.highlight).reduce((s, d) => s + d.y, 0);
    mean = dist === "binomial" ? n * p : lambda;
    variance = dist === "binomial" ? n * p * (1 - p) : lambda;
    formula = dist === "binomial" ? `P(X=x)=\\binom{${n}}{x}${p}^x(1-${p})^{${n}-x}` : `P(X=x)=\\frac{e^{-${lambda}}${lambda}^x}{x!}`;
    plot = <Plot x={[-0.7, max + 0.7]} y={[0, Math.max(...data.map((d) => d.y)) * 1.15]} bars={{ data, colour: "#94a3b8", highlightColour: "#4f46e5" }} xLabel="x" yLabel="P(X=x)" ariaLabel={`${dist} distribution`} />;
  } else {
    const lo = mu - 4 * sigma, hi = mu + 4 * sigma;
    const pts: [number, number][] = Array.from({ length: 201 }, (_, i) => { const x = lo + ((hi - lo) * i) / 200; return [x, normalPdf(x, mu, sigma)]; });
    const area = pts.filter(([x]) => x >= Math.min(a, b) && x <= Math.max(a, b));
    prob = normalCdf(Math.max(a, b), mu, sigma) - normalCdf(Math.min(a, b), mu, sigma);
    mean = mu;
    variance = sigma * sigma;
    formula = `P(${fmt(Math.min(a, b), 2)} \\le X \\le ${fmt(Math.max(a, b), 2)}) = \\Phi\\!\\left(\\tfrac{${fmt(Math.max(a, b), 2)}-${mu}}{${sigma}}\\right)-\\Phi\\!\\left(\\tfrac{${fmt(Math.min(a, b), 2)}-${mu}}{${sigma}}\\right)`;
    plot = <Plot x={[lo, hi]} y={[0, normalPdf(mu, mu, sigma) * 1.15]} lines={[{ points: pts, colour: "#4f46e5" }]} areas={area.length > 1 ? [{ points: area, colour: "#4f46e5" }] : []} xLabel="x" yLabel="f(x)" ariaLabel="normal distribution" />;
  }

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        {(["binomial", "poisson", "normal"] as Dist[]).map((d) => (
          <button key={d} onClick={() => setDist(d)} className={`chip px-3 py-1.5 text-sm capitalize ${dist === d ? "bg-indigo-600 text-white" : "bg-zinc-100 dark:bg-zinc-800"}`}>{d}</button>
        ))}
      </div>
      {plot}
      <div className="card grid gap-3">
        {dist === "binomial" && (<><Slider label="n (trials)" value={n} min={1} max={60} step={1} onChange={(v) => { setN(v); setK(Math.min(k, v)); }} /><Slider label="p (success)" value={p} min={0} max={1} step={0.01} onChange={setP} /></>)}
        {dist === "poisson" && <Slider label="λ (rate)" value={lambda} min={0.1} max={20} step={0.1} onChange={setLambda} />}
        {dist === "normal" && (<><Slider label="μ" value={mu} min={-10} max={10} step={0.5} onChange={setMu} /><Slider label="σ" value={sigma} min={0.2} max={5} step={0.1} onChange={setSigma} /><Slider label="a" value={a} min={mu - 4 * sigma} max={mu + 4 * sigma} step={sigma / 20} onChange={setA} format={(v) => fmt(v, 2)} /><Slider label="b" value={b} min={mu - 4 * sigma} max={mu + 4 * sigma} step={sigma / 20} onChange={setB} format={(v) => fmt(v, 2)} /></>)}
        {dist !== "normal" && (
          <div className="flex items-center gap-2 text-sm">
            <span>P(X</span>
            <select className="input w-20" value={mode} onChange={(e) => setMode(e.target.value as typeof mode)} aria-label="Comparison"><option value="le">≤</option><option value="eq">=</option><option value="ge">≥</option></select>
            <input className="input w-20" type="number" min={0} value={k} onChange={(e) => setK(Number(e.target.value))} aria-label="k" />
            <span>)</span>
          </div>
        )}
      </div>
      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="card p-2"><p className="text-xs text-zinc-500">Probability</p><p className="text-lg font-bold tabular-nums">{prob.toFixed(4)}</p></div>
        <div className="card p-2"><p className="text-xs text-zinc-500">Mean</p><p className="text-lg font-bold tabular-nums">{fmt(mean, 3)}</p></div>
        <div className="card p-2"><p className="text-xs text-zinc-500">Variance</p><p className="text-lg font-bold tabular-nums">{fmt(variance, 3)}</p></div>
      </div>
      <MathText className="card text-sm" text={`$$${formula}$$`} />
    </div>
  );
}
