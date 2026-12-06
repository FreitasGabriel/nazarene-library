"use client";

import { useActionState } from "react";
import { keepValuesOnSubmit } from "@/components/use-form-action";
import { generate } from "../actions";

type Group = { id: string; name: string; topics: { id: string; name: string }[] };
type Source = { id: string; title: string; excerpts: { id: string; reference: string }[] };

export function GenerateForm({ groups, sources }: { groups: Group[]; sources: Source[] }) {
  const [state, action, pending] = useActionState(generate, undefined);
  return (
    <form action={action} onSubmit={keepValuesOnSubmit(action)} className="flex flex-col gap-6">
      <div className="card p-6 grid gap-4 md:grid-cols-[2fr_1fr]">
        <div>
          <label className="label" htmlFor="topicId">Tema das questões</label>
          <select id="topicId" name="topicId" required className="field">
            {groups.map((g) => (
              <optgroup key={g.id} label={g.name}>
                {g.topics.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </optgroup>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="count">Quantas questões</label>
          <input id="count" name="count" type="number" min={1} max={15} defaultValue={5} className="field" />
        </div>
        <div className="md:col-span-2">
          <label className="label" htmlFor="instructions">Orientações extras (opcional)</label>
          <input id="instructions" name="instructions" className="field" placeholder="Ex.: foque na diferença entre santificação inicial e inteira" />
        </div>
      </div>

      <fieldset className="card p-6 flex flex-col gap-4">
        <legend className="sr-only">Trechos das fontes</legend>
        <p className="font-bold" aria-hidden="true">Trechos que a IA deve usar</p>
        {sources.length === 0 && <p className="text-cinza-800">Cadastre fontes e trechos primeiro, em Fontes.</p>}
        {sources.map((s) => (
          <details key={s.id} open={sources.length <= 2}>
            <summary className="cursor-pointer font-bold">{s.title} <span className="font-normal text-sm text-cinza-800">· {s.excerpts.length} trechos</span></summary>
            <div className="grid gap-2 md:grid-cols-2 mt-3">
              {s.excerpts.map((e) => (
                <label key={e.id} className="flex items-center gap-3 rounded-lg border border-cinza-200 px-4 py-2.5 cursor-pointer has-[:checked]:border-roxo-700 has-[:checked]:bg-roxo-50">
                  <input type="checkbox" name="excerpts" value={e.id} className="size-5 accent-roxo-700" />
                  <span className="text-[15px]">{e.reference}</span>
                </label>
              ))}
            </div>
          </details>
        ))}
      </fieldset>

      {state?.error && <p role="alert" className="text-vermelho-700 font-bold">{state.error}</p>}
      <button type="submit" disabled={pending} className="btn btn-primary self-start">
        {pending ? "Gerando… pode levar um minuto" : "Gerar questões"}
      </button>
    </form>
  );
}
