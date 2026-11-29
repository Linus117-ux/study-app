"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { createClient } from "@/lib/supabase/client";
import { countdownLabel, daysUntil, formatDate } from "@/lib/dates";
import type { Unit, UnitCat } from "@/lib/types";
import { TrashIcon } from "./icons";

export function UnitDetails({ unit, cats, today }: { unit: Unit; cats: UnitCat[]; today: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: unit.name,
    code: unit.code ?? "",
    lecturer: unit.lecturer ?? "",
    colour: unit.colour,
    credit_weight: String(unit.credit_weight),
    exam_date: unit.exam_date ?? "",
    semester: unit.semester ?? "",
  });
  const [cat, setCat] = useState({ title: `CAT ${cats.length + 1}`, date: "" });
  const supabase = createClient();

  const run = (fn: () => PromiseLike<{ error: { message: string } | null }>, after?: () => void) =>
    start(async () => {
      setError(null);
      const { error } = await fn();
      if (error) return setError(error.message);
      after?.();
      router.refresh();
    });

  function save(e: React.FormEvent) {
    e.preventDefault();
    run(
      () =>
        supabase
          .from("units")
          .update({
            name: form.name.trim() || unit.name,
            code: form.code.trim() || null,
            lecturer: form.lecturer.trim() || null,
            colour: form.colour,
            credit_weight: Number(form.credit_weight) || 0,
            exam_date: form.exam_date || null,
            semester: form.semester.trim() || null,
          })
          .eq("id", unit.id),
      () => setOpen(false),
    );
  }

  const field = (key: keyof typeof form, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div>
      <label className="label" htmlFor={`unit-${key}`}>{label}</label>
      <input id={`unit-${key}`} className="input" value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} {...props} />
    </div>
  );

  const examDays = unit.exam_date ? daysUntil(unit.exam_date, today) : null;

  return (
    <section className="card space-y-4">
      <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
        <Info label="Exam" value={unit.exam_date ? `${formatDate(unit.exam_date)}${examDays! >= 0 ? ` · ${countdownLabel(examDays!)}` : ""}` : "Not set"} />
        <Info label="Code" value={unit.code ?? "—"} />
        <Info label="Lecturer" value={unit.lecturer ?? "—"} />
        <Info label="Credits" value={String(unit.credit_weight)} />
        {unit.semester && <Info label="Semester" value={unit.semester} />}
      </div>

      <div>
        <p className="label">CATs</p>
        {cats.length === 0 && <p className="text-sm text-zinc-500">No CAT dates yet.</p>}
        <ul className="space-y-1">
          {cats.map((c) => {
            const d = daysUntil(c.date, today);
            return (
              <li key={c.id} className="flex items-center justify-between text-sm">
                <span>
                  <span className="font-medium">{c.title}</span> · {formatDate(c.date)}
                  <span className="text-zinc-500"> · {countdownLabel(d)}</span>
                </span>
                <button className="btn-icon" aria-label={`Delete ${c.title}`} disabled={pending}
                  onClick={() => run(() => supabase.from("unit_cats").delete().eq("id", c.id))}>
                  <TrashIcon />
                </button>
              </li>
            );
          })}
        </ul>
        <form
          className="mt-2 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!cat.date) return;
            run(() => supabase.from("unit_cats").insert({ unit_id: unit.id, title: cat.title.trim() || "CAT", date: cat.date }),
              () => setCat({ title: `CAT ${cats.length + 2}`, date: "" }));
          }}
        >
          <input className="input w-24 min-w-0 shrink-0" value={cat.title} onChange={(e) => setCat({ ...cat, title: e.target.value })} aria-label="CAT name" />
          <input className="input min-w-0 flex-1" type="date" value={cat.date} onChange={(e) => setCat({ ...cat, date: e.target.value })} aria-label="CAT date" />
          <button className="btn-secondary shrink-0" disabled={pending || !cat.date}>Add</button>
        </form>
      </div>

      {!open ? (
        <button className="btn-secondary w-full" onClick={() => setOpen(true)}>Edit unit details</button>
      ) : (
        <form onSubmit={save} className="space-y-3 border-t border-zinc-100 pt-4 dark:border-zinc-800">
          {field("name", "Name", { required: true })}
          <div className="grid grid-cols-2 gap-3">
            {field("code", "Code", { placeholder: "e.g. BFE 2101" })}
            {field("credit_weight", "Credit weight", { type: "number", min: 0, step: 0.5, inputMode: "decimal" })}
          </div>
          {field("lecturer", "Lecturer")}
          <div className="grid grid-cols-2 gap-3">
            {field("exam_date", "Exam date", { type: "date" })}
            {field("semester", "Semester", { placeholder: "e.g. Y2S1" })}
          </div>
          <div>
            <label className="label" htmlFor="unit-colour">Colour</label>
            <input id="unit-colour" type="color" className="h-11 w-20 cursor-pointer rounded-xl border border-zinc-300 bg-transparent p-1 dark:border-zinc-700"
              value={form.colour} onChange={(e) => setForm({ ...form, colour: e.target.value })} />
          </div>
          <div className="flex gap-2">
            <button className="btn-primary flex-1" disabled={pending}>Save</button>
            <button type="button" className="btn-secondary" onClick={() => setOpen(false)}>Cancel</button>
          </div>
        </form>
      )}
      {error && <p className="text-sm text-red-600">{error}</p>}
    </section>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-zinc-500">{label}</p>
      <p className="font-medium">{value}</p>
    </div>
  );
}
