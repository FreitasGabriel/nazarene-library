"use client";

import { useActionState } from "react";
import { keepValuesOnSubmit } from "@/components/use-form-action";
import { startExam } from "../actions";

type Group = { id: string; name: string; topics: { id: string; name: string; count: number }[] };

export function NewExamForm({ groups, preselected }: { groups: Group[]; preselected?: string }) {
  const [state, action, pending] = useActionState(startExam, undefined);

  if (groups.length === 0) {
    return <p className="card p-6 text-[15px] text-cinza-800">Ainda não há questões publicadas. Publique questões no banco de questões para montar simulados.</p>;
  }

  return (
    <form action={action} onSubmit={keepValuesOnSubmit(action)} className="flex flex-col gap-6">
      {groups.map((g) => (
        <fieldset key={g.id} className="card p-6">
          <legend className="sr-only">{g.name}</legend>
          <p className="font-bold text-lg mb-3" aria-hidden="true">{g.name}</p>
          <div className="grid gap-2 md:grid-cols-2">
            {g.topics.map((t) => (
              <label key={t.id} className="flex items-center gap-3 rounded-lg border border-cinza-200 px-4 py-3 cursor-pointer has-[:checked]:border-roxo-700 has-[:checked]:bg-roxo-50">
                <input type="checkbox" name="topics" value={t.id} defaultChecked={t.id === preselected} className="size-5 accent-roxo-700" />
                <span className="text-[15px] flex-1">{t.name}</span>
                <span className="text-sm text-cinza-800">{t.count}</span>
              </label>
            ))}
          </div>
        </fieldset>
      ))}
      <div className="card p-6 flex flex-wrap items-end gap-4">
        <div>
          <label htmlFor="count" className="label">Quantidade de questões</label>
          <input id="count" name="count" type="number" min={1} max={50} defaultValue={10} className="field w-32" />
        </div>
        <button type="submit" disabled={pending} className="btn btn-primary">{pending ? "Montando…" : "Começar simulado"}</button>
        {state?.error && <p role="alert" className="text-vermelho-700 font-bold text-sm w-full">{state.error}</p>}
      </div>
    </form>
  );
}
