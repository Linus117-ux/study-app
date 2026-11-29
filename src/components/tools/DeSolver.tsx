"use client";

import { useMemo, useState } from "react";
import { euler, firstOrderLinear, rk4, secondOrder } from "@/lib/tools/de";
import { fmt, tryCompile } from "@/lib/tools/expr";
import { MathText } from "../MathText";
import { NumField, Plot } from "./Plot";

type Method = "second" | "linear" | "numeric";

export function DeSolver() {
  const [method, setMethod] = useState<Method>("second");
  return (
    <div className="space-y-4">
      <select className="input" value={method} onChange={(e) => setMethod(e.target.value as Method)} aria-label="Method">
        <option value="second">2nd order, constant coefficients: ay″ + by′ + cy = 0</option>
        <option value="linear">1st order linear: y′ + py = q (integrating factor)</option>
        <option value="numeric">Any y′ = f(x, y): slope field + Euler / RK4</option>
      </select>
      {method === "second" && <SecondOrder />}
      {method === "linear" && <Linear />}
      {method === "numeric" && <Numeric />}
    </div>
  );
}

function curve(sol: ((x: number) => number) | null, lo: number, hi: number) {
  if (!sol) return null;
  const pts: [number, number][] = Array.from({ length: 301 }, (_, i) => { const x = lo + ((hi - lo) * i) / 300; return [x, sol(x)]; });
  const ys = pts.map((p) => p[1]).filter(Number.isFinite).sort((a, b) => a - b);
  const yl = ys[Math.floor(ys.length * 0.02)], yh = ys[Math.ceil(ys.length * 0.98) - 1];
  const pad = (yh - yl) * 0.1 || 1;
  return { pts, y: [yl - pad, yh + pad] as [number, number] };
}

function Steps({ steps }: { steps: string[] }) {
  return (
    <ol className="card list-decimal space-y-2 pl-8 text-sm">
      {steps.map((s, i) => <li key={i}><MathText text={s} /></li>)}
    </ol>
  );
}

function SecondOrder() {
  const [a, setA] = useState("1"), [b, setB] = useState("2"), [c, setC] = useState("5"), [y0, setY0] = useState("1"), [v0, setV0] = useState("0");
  const ic = y0 !== "" && v0 !== "" ? { y0: Number(y0), v0: Number(v0) } : undefined;
  const { steps, sol } = secondOrder(Number(a), Number(b), Number(c), ic);
  const plot = curve(sol, 0, 6);
  return (
    <>
      <div className="grid grid-cols-3 gap-2">
        <NumField id="so-a" label="a" value={a} onChange={setA} /><NumField id="so-b" label="b" value={b} onChange={setB} /><NumField id="so-c" label="c" value={c} onChange={setC} />
        <NumField id="so-y0" label="y(0)" value={y0} onChange={setY0} /><NumField id="so-v0" label="y′(0)" value={v0} onChange={setV0} />
      </div>
      {Number(a) === 0 ? <p className="text-sm text-red-600">a must not be 0.</p> : <Steps steps={steps} />}
      {plot && <Plot x={[0, 6]} y={plot.y} lines={[{ points: plot.pts, colour: "#4f46e5", label: "y(x)" }]} xLabel="x" ariaLabel="solution curve" />}
    </>
  );
}

function Linear() {
  const [p, setP] = useState("0.5"), [q, setQ] = useState("2"), [x0, setX0] = useState("0"), [y0, setY0] = useState("0");
  const { steps, sol } = firstOrderLinear(Number(p), Number(q), { x0: Number(x0), y0: Number(y0) });
  const plot = curve(sol, Number(x0), Number(x0) + 10);
  return (
    <>
      <div className="grid grid-cols-4 gap-2">
        <NumField id="lin-p" label="p" value={p} onChange={setP} /><NumField id="lin-q" label="q" value={q} onChange={setQ} />
        <NumField id="lin-x0" label="x₀" value={x0} onChange={setX0} /><NumField id="lin-y0" label="y(x₀)" value={y0} onChange={setY0} />
      </div>
      <Steps steps={steps} />
      {plot && <Plot x={[Number(x0), Number(x0) + 10]} y={plot.y} lines={[{ points: plot.pts, colour: "#4f46e5", label: "y(x)" }]} xLabel="x" ariaLabel="solution curve" />}
    </>
  );
}

function Numeric() {
  const [src, setSrc] = useState("x - y");
  const [x0, setX0] = useState("0"), [y0, setY0] = useState("1"), [h, setH] = useState("0.1"), [n, setN] = useState("10");
  const [range, setRange] = useState("4");
  const f = useMemo(() => tryCompile(src, ["x", "y"]), [src]);
  const R = Math.max(1, Number(range) || 4);
  const view = useMemo(() => {
    if (!f.fn) return null;
    const fn = (x: number, y: number) => f.fn!({ x, y });
    const segs = [];
    const step = (2 * R) / 16;
    for (let i = 0; i <= 16; i++) for (let j = 0; j <= 16; j++) {
      const x = -R + i * step, y = -R + j * step, s = fn(x, y);
      if (!Number.isFinite(s)) continue;
      const len = step * 0.38 / Math.sqrt(1 + s * s);
      segs.push({ x1: x - len, y1: y - s * len, x2: x + len, y2: y + s * len, colour: "#94a3b8" });
    }
    const X0 = Number(x0), Y0 = Number(y0);
    const path = [...rk4(fn, X0, Y0, -R, 200).reverse(), ...rk4(fn, X0, Y0, R, 200)];
    const table = euler(fn, X0, Y0, Number(h), Math.min(50, Math.max(1, Number(n))));
    const exact = rk4(fn, X0, Y0, X0 + Number(h) * Number(n), 400).at(-1)?.[1];
    return { segs, path, table, exact, X0, Y0 };
  }, [f, x0, y0, h, n, R]);
  return (
    <>
      <div>
        <label className="label" htmlFor="num-f">y′ = f(x, y) =</label>
        <input id="num-f" className="input font-mono" value={src} onChange={(e) => setSrc(e.target.value)} />
        {f.error && <p className="mt-1 text-xs text-red-600">{f.error}</p>}
      </div>
      <div className="grid grid-cols-5 gap-2">
        <NumField id="num-x0" label="x₀" value={x0} onChange={setX0} /><NumField id="num-y0" label="y₀" value={y0} onChange={setY0} />
        <NumField id="num-h" label="Step h" value={h} onChange={setH} /><NumField id="num-n" label="Steps" value={n} onChange={setN} />
        <NumField id="num-r" label="View ±" value={range} onChange={setRange} />
      </div>
      {view && (
        <>
          <Plot x={[-R, R]} y={[-R, R]} segments={view.segs} lines={[{ points: view.path, colour: "#4f46e5", label: "solution through (x₀, y₀)" }, { points: view.table.map((r) => [r.x, r.y] as [number, number]), colour: "#f97316", dashed: true, label: "Euler" }]} points={[{ x: view.X0, y: view.Y0, colour: "#dc2626" }]} xLabel="x" yLabel="y" ariaLabel="slope field" />
          <div className="card overflow-x-auto text-sm">
            <p className="label">Euler&apos;s method: y<sub>n+1</sub> = y<sub>n</sub> + h·f(x<sub>n</sub>, y<sub>n</sub>)</p>
            <table className="w-full text-right tabular-nums">
              <thead className="text-xs text-zinc-500"><tr><th className="text-left">n</th><th>xₙ</th><th>yₙ</th><th>f(xₙ, yₙ)</th></tr></thead>
              <tbody>{view.table.map((r) => <tr key={r.n}><td className="text-left">{r.n}</td><td>{fmt(r.x)}</td><td>{fmt(r.y)}</td><td>{fmt(r.slope)}</td></tr>)}</tbody>
            </table>
            <p className="mt-2">RK4 (accurate) value at x = {fmt(view.X0 + Number(h) * Number(n))}: <b>{fmt(view.exact ?? NaN)}</b> · Euler error: {fmt(Math.abs((view.exact ?? NaN) - view.table.at(-1)!.y))}</p>
          </div>
        </>
      )}
    </>
  );
}
