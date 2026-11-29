"use client";

import { useMemo, useState } from "react";
import { derivative, fmt, integrate, tryCompile } from "@/lib/tools/expr";
import { NumField, Plot } from "./Plot";

/** Plot f(x), its derivative, and the definite integral over [a, b]. */
export function Grapher() {
  const [src, setSrc] = useState("x^3 - 3x");
  const [g, setG] = useState("");
  const [xmin, setXmin] = useState("-3");
  const [xmax, setXmax] = useState("3");
  const [showD, setShowD] = useState(true);
  const [a, setA] = useState("0");
  const [b, setB] = useState("1");
  const [at, setAt] = useState("1");

  const f = useMemo(() => tryCompile(src), [src]);
  const gC = useMemo(() => (g.trim() ? tryCompile(g) : null), [g]);
  const lo = Number(xmin), hi = Number(xmax);
  const data = useMemo(() => {
    if (!f.fn || !(hi > lo)) return null;
    const fx = (x: number) => f.fn!({ x });
    const N = 400;
    const pts: [number, number][] = Array.from({ length: N + 1 }, (_, i) => { const x = lo + ((hi - lo) * i) / N; return [x, fx(x)]; });
    const dpts: [number, number][] = pts.map(([x]) => [x, derivative(fx, x)]);
    const gpts: [number, number][] | null = gC?.fn ? pts.map(([x]) => [x, gC.fn!({ x })]) : null;
    const ys = [...pts, ...(showD ? dpts : []), ...(gpts ?? [])].map((p) => p[1]).filter(Number.isFinite).sort((p, q) => p - q);
    // robust y range (ignore extreme 2% at each end, e.g. asymptotes)
    const yl = ys[Math.floor(ys.length * 0.02)] ?? -1, yh = ys[Math.ceil(ys.length * 0.98) - 1] ?? 1;
    const padY = (yh - yl) * 0.1 || 1;
    const A = Number(a), B = Number(b);
    const area = pts.filter(([x]) => x >= Math.min(A, B) && x <= Math.max(A, B));
    return { fx, pts, dpts, gpts, y: [yl - padY, yh + padY] as [number, number], area, integral: integrate(fx, A, B) };
  }, [f, gC, lo, hi, showD, a, b]);

  const X = Number(at);
  return (
    <div className="space-y-4">
      <div>
        <label className="label" htmlFor="g-f">f(x) =</label>
        <input id="g-f" className="input font-mono" value={src} onChange={(e) => setSrc(e.target.value)} placeholder="e.g. x^2 sin(x), e^(-x^2), ln(x)" />
        {f.error && <p className="mt-1 text-xs text-red-600">{f.error}</p>}
      </div>
      <div>
        <label className="label" htmlFor="g-g">g(x) = (optional, to compare)</label>
        <input id="g-g" className="input font-mono" value={g} onChange={(e) => setG(e.target.value)} />
        {gC?.error && <p className="mt-1 text-xs text-red-600">{gC.error}</p>}
      </div>
      {data && (
        <Plot
          x={[lo, hi]}
          y={data.y}
          lines={[
            { points: data.pts, colour: "#4f46e5", label: "f(x)" },
            ...(showD ? [{ points: data.dpts, colour: "#f97316", dashed: true, label: "f′(x)" }] : []),
            ...(data.gpts ? [{ points: data.gpts, colour: "#16a34a", label: "g(x)" }] : []),
          ]}
          areas={data.area.length > 1 ? [{ points: data.area, colour: "#4f46e5" }] : []}
          points={Number.isFinite(X) && X >= lo && X <= hi ? [{ x: X, y: data.fx(X), colour: "#dc2626" }] : []}
          xLabel="x"
          ariaLabel={`graph of ${src}`}
        />
      )}
      <div className="grid grid-cols-2 gap-2">
        <NumField id="g-xmin" label="x min" value={xmin} onChange={setXmin} />
        <NumField id="g-xmax" label="x max" value={xmax} onChange={setXmax} />
      </div>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-5 w-5 accent-indigo-600" checked={showD} onChange={(e) => setShowD(e.target.checked)} /> Show derivative f′(x)</label>
      {data && (
        <div className="card grid grid-cols-2 gap-3 text-sm">
          <NumField id="g-at" label="Evaluate at x =" value={at} onChange={setAt} />
          <div className="self-end text-sm">
            <p>f({fmt(X, 3)}) = <b>{fmt(data.fx(X))}</b></p>
            <p>f′({fmt(X, 3)}) ≈ <b>{fmt(derivative(data.fx, X))}</b></p>
          </div>
          <NumField id="g-a" label="Integral from a =" value={a} onChange={setA} />
          <NumField id="g-b" label="to b =" value={b} onChange={setB} />
          <p className="col-span-2">∫ f(x) dx from {a} to {b} ≈ <b>{fmt(data.integral, 6)}</b> <span className="text-xs text-zinc-500">(Simpson&apos;s rule)</span></p>
        </div>
      )}
      <p className="text-xs text-zinc-500">Use ^ for powers, and sin cos tan exp ln log sqrt abs, pi, e. Implicit multiplication works: 2x, 3(x+1).</p>
    </div>
  );
}
