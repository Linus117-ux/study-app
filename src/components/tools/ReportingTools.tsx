"use client";

import { useState } from "react";
import { money } from "@/lib/tools/finance";
import { ACCOUNTS, SCENARIOS, type Line } from "@/lib/tools/journals";
import { NumField } from "./Plot";

const key = (l: Line) => `${l.account}|${l.side}|${Math.round(l.amount)}`;

/** Read a scenario, write the journal entry, check it. */
export function JournalDrill() {
  const [order, setOrder] = useState(SCENARIOS);
  const [i, setI] = useState(0);
  const [lines, setLines] = useState<Line[]>([{ account: "", side: "Dr", amount: 0 }, { account: "", side: "Cr", amount: 0 }]);
  const [checked, setChecked] = useState<boolean | null>(null);
  const [score, setScore] = useState({ right: 0, done: 0 });
  const sc = order[i % order.length];
  const dr = lines.filter((l) => l.side === "Dr").reduce((s, l) => s + (l.amount || 0), 0);
  const cr = lines.filter((l) => l.side === "Cr").reduce((s, l) => s + (l.amount || 0), 0);

  function check() {
    const mine = lines.filter((l) => l.account && l.amount).map(key).sort();
    const want = sc.lines.map(key).sort();
    const ok = mine.length === want.length && mine.every((k, j) => k === want[j]);
    setChecked(ok);
    setScore((s) => ({ right: s.right + (ok ? 1 : 0), done: s.done + 1 }));
  }
  function next() {
    setI(i + 1);
    setLines([{ account: "", side: "Dr", amount: 0 }, { account: "", side: "Cr", amount: 0 }]);
    setChecked(null);
  }
  const set = (j: number, patch: Partial<Line>) => setLines(lines.map((l, k) => (k === j ? { ...l, ...patch } : l)));

  return (
    <div className="space-y-3">
      <p className="flex justify-between text-xs text-zinc-500">
        <span>Score {score.right}/{score.done} · scenario {(i % order.length) + 1} of {order.length}</span>
        <button className="underline" onClick={() => { setOrder([...SCENARIOS].sort(() => Math.random() - 0.5)); next(); }}>Shuffle</button>
      </p>
      <div className="card">
        <p className="font-medium">{sc.text}</p>
        {sc.ifrs && <p className="mt-1 text-xs text-zinc-500">{sc.ifrs}</p>}
      </div>
      <datalist id="accounts">{ACCOUNTS.map((a) => <option key={a} value={a} />)}</datalist>
      <ul className="space-y-2">
        {lines.map((l, j) => (
          <li key={j} className="flex gap-2">
            <select className="input w-20 shrink-0" value={l.side} onChange={(e) => set(j, { side: e.target.value as Line["side"] })} aria-label={`Line ${j + 1} side`}>
              <option>Dr</option><option>Cr</option>
            </select>
            <input className="input min-w-0" list="accounts" value={l.account} onChange={(e) => set(j, { account: e.target.value })} placeholder="Account" aria-label={`Line ${j + 1} account`} />
            <input className="input w-28 shrink-0" type="number" inputMode="decimal" value={l.amount || ""} onChange={(e) => set(j, { amount: Number(e.target.value) })} placeholder="Amount" aria-label={`Line ${j + 1} amount`} />
          </li>
        ))}
      </ul>
      <div className="flex items-center justify-between text-sm">
        <button className="btn-ghost text-sm" onClick={() => setLines([...lines, { account: "", side: "Dr", amount: 0 }])}>+ Line</button>
        <span className={dr === cr ? "text-emerald-600" : "text-red-600"}>Dr {money(dr)} · Cr {money(cr)}</span>
      </div>
      {checked === null ? (
        <button className="btn-primary w-full" onClick={check} disabled={dr !== cr || dr === 0}>Check entry</button>
      ) : (
        <div className="space-y-2">
          <div className={`card ${checked ? "border-emerald-400" : "border-red-400"}`}>
            <p className="font-semibold">{checked ? "Correct ✓" : "Not quite. The entry is:"}</p>
            <table className="mt-2 w-full text-sm tabular-nums">
              <tbody>
                {sc.lines.map((l, k) => (
                  <tr key={k}><td className={l.side === "Cr" ? "pl-6" : ""}>{l.side} {l.account}</td><td className="text-right">{money(l.amount)}</td></tr>
                ))}
              </tbody>
            </table>
            <p className="mt-2 text-sm text-zinc-500">{sc.why}</p>
          </div>
          <button className="btn-primary w-full" onClick={next}>Next scenario</button>
        </div>
      )}
    </div>
  );
}

function Row({ k, val, bold }: { k: string; val: number; bold?: boolean }) {
  return <tr className={bold ? "font-bold" : ""}><td>{k}</td><td className="text-right">{money(val)}</td></tr>;
}

/** Goodwill and NCI workings for a simple parent–subsidiary acquisition (IFRS 3 / IFRS 10). */
export function Consolidation() {
  const [v, setV] = useState({ consideration: "800000", pct: "80", sc: "300000", reAcq: "400000", fvAdj: "50000", reNow: "550000", nciFv: "190000", impairment: "20000", parentRe: "900000" });
  const [method, setMethod] = useState<"fv" | "share">("fv");
  const n = Object.fromEntries(Object.entries(v).map(([k, x]) => [k, Number(x) || 0])) as Record<keyof typeof v, number>;
  const p = n.pct / 100;
  const naAcq = n.sc + n.reAcq + n.fvAdj;
  const naNow = n.sc + n.reNow + n.fvAdj;
  const nciAcq = method === "fv" ? n.nciFv : (1 - p) * naAcq;
  const goodwill = n.consideration + nciAcq - naAcq;
  const post = n.reNow - n.reAcq;
  const impNci = method === "fv" ? n.impairment * (1 - p) : 0;
  const nciNow = nciAcq + (1 - p) * post - impNci;
  const groupRe = n.parentRe + p * post - (method === "fv" ? n.impairment * p : n.impairment);
  const set = (k: keyof typeof v) => (x: string) => setV({ ...v, [k]: x });
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        <NumField id="c-cons" label="Consideration paid" value={v.consideration} onChange={set("consideration")} />
        <NumField id="c-pct" label="% acquired" value={v.pct} onChange={set("pct")} />
        <NumField id="c-sc" label="Sub share capital" value={v.sc} onChange={set("sc")} />
        <NumField id="c-reacq" label="Sub RE at acquisition" value={v.reAcq} onChange={set("reAcq")} />
        <NumField id="c-fv" label="FV adjustments" value={v.fvAdj} onChange={set("fvAdj")} />
        <NumField id="c-renow" label="Sub RE at reporting date" value={v.reNow} onChange={set("reNow")} />
        <NumField id="c-imp" label="Goodwill impairment to date" value={v.impairment} onChange={set("impairment")} />
        <NumField id="c-pre" label="Parent RE at reporting date" value={v.parentRe} onChange={set("parentRe")} />
      </div>
      <select className="input" value={method} onChange={(e) => setMethod(e.target.value as typeof method)} aria-label="NCI measurement">
        <option value="fv">NCI at fair value (full goodwill)</option>
        <option value="share">NCI at share of net assets (partial goodwill)</option>
      </select>
      {method === "fv" && <NumField id="c-ncifv" label="Fair value of NCI at acquisition" value={v.nciFv} onChange={set("nciFv")} />}
      <div className="card text-sm tabular-nums">
        <p className="label">W2 Net assets of subsidiary</p>
        <table className="w-full"><tbody><Row k="Share capital" val={n.sc} /><Row k="Retained earnings" val={n.reAcq} /><Row k="FV adjustments" val={n.fvAdj} /><Row k="At acquisition" val={naAcq} bold /><Row k="At reporting date" val={naNow} bold /></tbody></table>
        <p className="label mt-3">W3 Goodwill</p>
        <table className="w-full"><tbody><Row k="Consideration" val={n.consideration} /><Row k="NCI at acquisition" val={nciAcq} /><Row k="Less net assets at acquisition" val={-naAcq} /><Row k="Goodwill at acquisition" val={goodwill} bold /><Row k="Less impairment" val={-n.impairment} /><Row k="Goodwill at reporting date" val={goodwill - n.impairment} bold /></tbody></table>
        <p className="label mt-3">W4 Non-controlling interest</p>
        <table className="w-full"><tbody><Row k="NCI at acquisition" val={nciAcq} /><Row k={`NCI share of post-acq RE (${100 - n.pct}%)`} val={(1 - p) * post} />{method === "fv" && <Row k="NCI share of impairment" val={-impNci} />}<Row k="NCI at reporting date" val={nciNow} bold /></tbody></table>
        <p className="label mt-3">W5 Group retained earnings</p>
        <table className="w-full"><tbody><Row k="Parent" val={n.parentRe} /><Row k={`Share of sub post-acq RE (${n.pct}%)`} val={p * post} /><Row k="Less group share of impairment" val={-(method === "fv" ? n.impairment * p : n.impairment)} /><Row k="Group RE" val={groupRe} bold /></tbody></table>
        {goodwill < 0 && <p className="mt-2 text-amber-600">Negative goodwill: reassess, then recognise a bargain purchase gain in profit or loss (IFRS 3).</p>}
      </div>
    </div>
  );
}

const IFRS = [
  ["IAS 1", "Presentation of Financial Statements", "Complete set: SFP, P&L and OCI, changes in equity, cash flows, notes. Going concern, accruals, current/non-current split, no offsetting."],
  ["IAS 2", "Inventories", "Lower of cost and net realisable value. Cost: FIFO or weighted average (LIFO banned). Include purchase, conversion and other costs to bring to location."],
  ["IAS 7", "Statement of Cash Flows", "Operating, investing, financing. Direct or indirect method; interest/dividends classified consistently."],
  ["IAS 8", "Accounting Policies, Estimates and Errors", "Policy changes and prior-period errors: retrospective. Estimate changes: prospective."],
  ["IAS 10", "Events after the Reporting Period", "Adjusting events (evidence of conditions at year end) are adjusted; non-adjusting are disclosed. Dividends declared after year end are not liabilities."],
  ["IAS 12", "Income Taxes", "Current tax plus deferred tax on temporary differences (carrying amount vs tax base), using enacted/substantively enacted rates."],
  ["IAS 16", "Property, Plant and Equipment", "Initial cost; then cost or revaluation model. Depreciate over useful life; component accounting; revaluation gains to OCI."],
  ["IAS 19", "Employee Benefits", "Defined benefit: net liability = PV of obligation − plan assets; remeasurements to OCI."],
  ["IAS 23", "Borrowing Costs", "Capitalise borrowing costs directly attributable to qualifying assets."],
  ["IAS 32 / IFRS 9", "Financial Instruments", "Classify by business model and cash-flow test: amortised cost, FVOCI, FVTPL. Expected credit loss impairment model."],
  ["IAS 36", "Impairment of Assets", "Impair when carrying amount > recoverable amount (higher of fair value less costs of disposal and value in use). Goodwill tested annually."],
  ["IAS 37", "Provisions, Contingent Liabilities and Assets", "Provision if present obligation, probable outflow, reliable estimate. Contingent liabilities disclosed; contingent assets only if virtually certain."],
  ["IAS 38", "Intangible Assets", "Research expensed; development capitalised if PIRATE criteria met. Internally generated brands/goodwill not recognised."],
  ["IAS 40", "Investment Property", "Cost or fair value model; fair value changes go to profit or loss."],
  ["IFRS 3", "Business Combinations", "Acquisition method: identifiable assets and liabilities at fair value; goodwill = consideration + NCI − net assets."],
  ["IFRS 10", "Consolidated Financial Statements", "Control = power + exposure to variable returns + ability to use power. Eliminate intra-group balances and unrealised profit."],
  ["IAS 28", "Associates and Joint Ventures", "Significant influence (usually 20–50%): equity method."],
  ["IFRS 15", "Revenue from Contracts with Customers", "5 steps: contract, performance obligations, price, allocate, recognise when (or as) satisfied."],
  ["IFRS 16", "Leases", "Lessee: right-of-use asset and lease liability (PV of payments); exemptions for short-term and low-value leases."],
  ["IAS 33", "Earnings per Share", "Basic EPS = profit to ordinary shareholders ÷ weighted average shares; diluted adjusts for potential shares."],
];

export function IfrsReference() {
  const [q, setQ] = useState("");
  const rows = IFRS.filter((r) => r.join(" ").toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="space-y-3">
      <input className="input" placeholder="Search standards (e.g. lease, impairment)…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search standards" />
      <ul className="space-y-2">
        {rows.map(([code, name, rule]) => (
          <li key={code} className="card p-3 text-sm">
            <p className="font-semibold">{code} · {name}</p>
            <p className="mt-1 text-zinc-600 dark:text-zinc-300">{rule}</p>
          </li>
        ))}
      </ul>
      <p className="text-xs text-zinc-500">Summaries for revision only — check the standard and your lecturer&apos;s notes for exam detail.</p>
    </div>
  );
}
