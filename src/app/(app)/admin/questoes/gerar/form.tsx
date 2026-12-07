"use client";

import { useActionState } from "react";
import Link from "next/link";
import { plural } from "@/lib/titles";
import { TaggedBox } from "@/components/ui";
import { keepValuesOnSubmit } from "@/components/use-form-action";
import { generate } from "../actions";

type Group = { id: string; name: string; topics: { id: string; name: string }[] };
type Source = { id: string; title: string; excerpts: { id: string; reference: string }[] };

export function GenerateForm({ groups, sources }: { groups: Group[]; sources: Source[] }) {
  const [state, action, pending] = useActionState(generate, undefined);
  const withExcerpts = sources.filter((s) => s.excerpts.length > 0);
  return (
    <form action={action} onSubmit={keepValuesOnSubmit(action)} className="flex flex-col gap-8">
      <div className="grid gap-6 md:grid-cols-[1fr_180px]">
        <div className="min-w-0">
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

      <TaggedBox as="div" tag="Trechos que a IA deve usar" className="mt-4">
        <fieldset>
          <legend className="sr-only">Trechos que a IA deve usar</legend>
          {withExcerpts.length === 0 && (
            <p className="text-base text-cinza-800">Nenhuma fonte tem trechos ainda. <Link href="/admin/fontes" className="link">Cadastre trechos em Fontes</Link> primeiro.</p>
          )}
          {withExcerpts.map((s) => (
            <details key={s.id} open={withExcerpts.length <= 2} className="[&+details]:mt-5">
              <summary className="cursor-pointer pb-3 font-titulo font-semibold text-[22px] leading-7">
                {s.title} <span className="font-sans font-normal text-[15px] text-cinza-800 pl-2">{plural(s.excerpts.length, "trecho", "trechos")}</span>
              </summary>
              {s.excerpts.map((e) => (
                <label key={e.id} className="flex items-center gap-4 min-h-14 py-3 border-t border-cinza-200 cursor-pointer has-[:checked]:font-bold">
                  <input type="checkbox" name="excerpts" value={e.id} className="marcador" />
                  <span className="text-base leading-6">{e.reference}</span>
                </label>
              ))}
            </details>
          ))}
        </fieldset>
      </TaggedBox>

      {state?.error && <p role="alert" className="text-vermelho-700 font-bold">{state.error}</p>}
      <button type="submit" disabled={pending} className="btn btn-primary sm:self-start">
        {pending ? "Gerando… pode levar um minuto" : "Gerar questões"}
      </button>
    </form>
  );
}
