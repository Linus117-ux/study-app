"use client";

import { useState } from "react";
import { annuityFactor, bondDuration, bondPrice, bondYtm, capm, discountedPayback, fvAnnuity, irr, money, npv, pctStr, pmtFromPv, pvAnnuity, wacc } from "@/lib/tools/finance";
import { MathText } from "../MathText";
import { NumField } from "./Plot";

const TABS = ["NPV & IRR", "Annuity", "Bond", "WACC"] as const;
const num = (s: string) => (s.trim() === "" ? NaN : Number(s));

export function TvmCalculator() {
  const [tab, setTab] = useState<(typeof TABS)[number]>("NPV & IRR");
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button key={t} onClick={() => setTab(t)} className={`chip px-3 py-1.5 text-sm ${tab === t ? "bg-indigo-600 text-white" : "bg-zinc-100 dark:bg-zinc-800"}`}>{t}</button>
        ))}
      </div>
      {tab === "NPV & IRR" && <NpvIrr />}
      {tab === "Annuity" && <Annuity />}
      {tab === "Bond" && <Bond />}
      {tab === "WACC" && <Wacc />}
    </div>
  );
}

function Result({ rows }: { rows: [string, string][] }) {
  return (
    <dl className="grid grid-cols-2 gap-2">
      {rows.map(([k, v]) => (
        <div key={k} className="rounded-xl bg-indigo-50 p-3 dark:bg-indigo-500/10">
          <dt className="text-xs text-zinc-500">{k}</dt>
          <dd className="text-lg font-bold tabular-nums">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

function NpvIrr() {
  const [rate, setRate] = useState("10");
  const [flows, setFlows] = useState("-1000, 300, 400, 500");
  const cfs = flows.split(/[,\s]+/).filter(Boolean).map(Number);
  const r = num(rate) / 100;
  const valid = cfs.length >= 2 && cfs.every(Number.isFinite) && Number.isFinite(r);
  const v = valid ? npv(r, cfs) : NaN;
  const i = valid ? irr(cfs) : null;
  const pb = valid ? discountedPayback(r, cfs) : null;
  return (
    <div className="space-y-3">
      <NumField id="npv-rate" label="Discount rate (%)" value={rate} onChange={setRate} />
      <div>
        <label className="label" htmlFor="npv-flows">Cash flows CF₀, CF₁, … (comma separated)</label>
        <input id="npv-flows" className="input font-mono" value={flows} onChange={(e) => setFlows(e.target.value)} />
      </div>
      {valid && (
        <>
          <Result rows={[["NPV", money(v)], ["IRR", pctStr(i)], ["Decision", v >= 0 ? "Accept (NPV ≥ 0)" : "Reject (NPV < 0)"], ["Discounted payback", pb === null ? "Never" : `${pb.toFixed(2)} yrs`]]} />
          <div className="card text-sm">
            <p className="label">Workings</p>
            <MathText text={`$$NPV = \\sum_{t=0}^{${cfs.length - 1}} \\frac{CF_t}{(1+r)^t}$$`} />
            <table className="mt-2 w-full text-right tabular-nums">
              <thead className="text-xs text-zinc-500"><tr><th className="text-left">t</th><th>CF</th><th>DF</th><th>PV</th></tr></thead>
              <tbody>
                {cfs.map((cf, t) => (
                  <tr key={t}><td className="text-left">{t}</td><td>{money(cf)}</td><td>{(1 / (1 + r) ** t).toFixed(4)}</td><td>{money(cf / (1 + r) ** t)}</td></tr>
                ))}
                <tr className="font-bold"><td className="text-left" colSpan={3}>NPV</td><td>{money(v)}</td></tr>
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

function Annuity() {
  const [mode, setMode] = useState<"pv" | "fv" | "pmt">("pv");
  const [pmt, setPmt] = useState("1000");
  const [pv, setPv] = useState("100000");
  const [rate, setRate] = useState("8");
  const [n, setN] = useState("10");
  const [due, setDue] = useState(false);
  const r = num(rate) / 100, N = num(n);
  const af = annuityFactor(r, N);
  const rows: [string, string][] =
    mode === "pv" ? [["PV of annuity", money(pvAnnuity(num(pmt), r, N, due))], ["Annuity factor", af.toFixed(4)]]
    : mode === "fv" ? [["FV of annuity", money(fvAnnuity(num(pmt), r, N, due))], ["FV factor", (((1 + r) ** N - 1) / r).toFixed(4)]]
    : [["Payment (PMT)", money(pmtFromPv(num(pv), r, N, due))], ["Annuity factor", af.toFixed(4)]];
  const formula = mode === "pv" ? "PV = PMT\\times\\frac{1-(1+r)^{-n}}{r}" : mode === "fv" ? "FV = PMT\\times\\frac{(1+r)^{n}-1}{r}" : "PMT = \\frac{PV\\, r}{1-(1+r)^{-n}}";
  return (
    <div className="space-y-3">
      <select className="input" value={mode} onChange={(e) => setMode(e.target.value as typeof mode)} aria-label="Solve for">
        <option value="pv">Present value of payments</option>
        <option value="fv">Future value of payments</option>
        <option value="pmt">Loan / payment from PV</option>
      </select>
      <div className="grid grid-cols-3 gap-2">
        {mode === "pmt" ? <NumField id="an-pv" label="PV" value={pv} onChange={setPv} /> : <NumField id="an-pmt" label="Payment" value={pmt} onChange={setPmt} />}
        <NumField id="an-r" label="Rate/period %" value={rate} onChange={setRate} />
        <NumField id="an-n" label="Periods n" value={n} onChange={setN} />
      </div>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-5 w-5 accent-indigo-600" checked={due} onChange={(e) => setDue(e.target.checked)} /> Annuity due (payments at start of period, × (1+r))</label>
      <Result rows={rows} />
      <MathText text={`$$${formula}$$`} className="card text-sm" />
    </div>
  );
}

function Bond() {
  const [face, setFace] = useState("1000");
  const [coupon, setCoupon] = useState("8");
  const [ytm, setYtm] = useState("10");
  const [years, setYears] = useState("10");
  const [m, setM] = useState("2");
  const [price, setPrice] = useState("");
  const F = num(face), c = num(coupon) / 100, y = num(ytm) / 100, T = num(years), M = num(m) || 1;
  const p = bondPrice(F, c, y, T, M);
  const d = bondDuration(F, c, y, T, M);
  const solvedYtm = price ? bondYtm(num(price), F, c, T, M) : null;
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-3 gap-2">
        <NumField id="b-face" label="Face value" value={face} onChange={setFace} />
        <NumField id="b-coupon" label="Coupon % p.a." value={coupon} onChange={setCoupon} />
        <NumField id="b-ytm" label="Yield % p.a." value={ytm} onChange={setYtm} />
        <NumField id="b-years" label="Years" value={years} onChange={setYears} />
        <NumField id="b-m" label="Coupons/year" value={m} onChange={setM} step="1" />
        <NumField id="b-price" label="Price → YTM" value={price} onChange={setPrice} />
      </div>
      <Result rows={[["Price", money(p)], [p > F ? "Premium" : p < F ? "Discount" : "Par", `${money(p - F)}`], ["Macaulay duration", `${d.macaulay.toFixed(3)} yrs`], ["Modified duration", d.modified.toFixed(3)], ...(price ? [["YTM from price", pctStr(solvedYtm)] as [string, string]] : [])]} />
      <MathText className="card text-sm" text={`$$P = C\\,\\frac{1-(1+y)^{-n}}{y} + \\frac{F}{(1+y)^n},\\quad C = ${money((F * c) / M)},\\ y = ${(y / M * 100).toFixed(3)}\\%,\\ n = ${Math.round(T * M)}$$`} />
    </div>
  );
}

function Wacc() {
  const [E, setE] = useState("600");
  const [D, setD] = useState("400");
  const [rf, setRf] = useState("5");
  const [beta, setBeta] = useState("1.2");
  const [rm, setRm] = useState("11");
  const [rd, setRd] = useState("8");
  const [tax, setTax] = useState("30");
  const re = capm(num(rf) / 100, num(beta), num(rm) / 100);
  const w = wacc(num(E), num(D), re, num(rd) / 100, num(tax) / 100);
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-3 gap-2">
        <NumField id="w-e" label="Equity (E)" value={E} onChange={setE} />
        <NumField id="w-d" label="Debt (D)" value={D} onChange={setD} />
        <NumField id="w-tax" label="Tax %" value={tax} onChange={setTax} />
        <NumField id="w-rf" label="Risk-free %" value={rf} onChange={setRf} />
        <NumField id="w-beta" label="Beta" value={beta} onChange={setBeta} />
        <NumField id="w-rm" label="Market return %" value={rm} onChange={setRm} />
        <NumField id="w-rd" label="Cost of debt %" value={rd} onChange={setRd} />
      </div>
      <Result rows={[["Cost of equity (CAPM)", pctStr(re)], ["WACC", pctStr(w.value)], ["E/V", pctStr(w.we)], ["D/V", pctStr(w.wd)]]} />
      <MathText className="card text-sm" text={`$$r_E = r_f + \\beta(r_m - r_f) = ${(re * 100).toFixed(2)}\\%$$\n$$WACC = \\tfrac{E}{V}r_E + \\tfrac{D}{V}r_D(1-T) = ${(w.value * 100).toFixed(2)}\\%$$`} />
    </div>
  );
}
