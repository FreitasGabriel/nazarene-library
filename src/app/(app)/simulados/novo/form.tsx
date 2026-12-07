"use client";

import { useActionState } from "react";
import { plural } from "@/lib/titles";
import { EmptyState } from "@/components/ui";
import { keepValuesOnSubmit } from "@/components/use-form-action";
import { startExam } from "../actions";

type Group = { id: string; name: string; topics: { id: string; name: string; count: number }[] };

export function NewExamForm({ groups, preselected }: { groups: Group[]; preselected?: string }) {
  const [state, action, pending] = useActionState(startExam, undefined);

  if (groups.length === 0) {
    return <EmptyState text="Ainda não há questões publicadas. Publique questões no banco de questões para montar simulados." />;
  }

  return (
    <form action={action} onSubmit={keepValuesOnSubmit(action)} className="flex flex-col gap-10">
      {groups.map((g) => (
        <fieldset key={g.id}>
          <legend className="font-titulo font-semibold text-2xl leading-[30px] pb-4">{g.name}</legend>
          <div className="border-t border-cinza-300">
            {g.topics.map((t) => (
              <label key={t.id} className="flex items-center gap-4 min-h-16 px-3 md:px-5 py-3 border-b border-cinza-200 cursor-pointer hover:bg-papel has-[:checked]:bg-roxo-50 has-[:checked]:font-bold">
                <input type="checkbox" name="topics" value={t.id} defaultChecked={t.id === preselected} className="marcador" />
                <span className="text-base leading-6 flex-1">{t.name}</span>
                <span className="text-[15px] font-normal text-cinza-800 whitespace-nowrap">{plural(t.count, "questão", "questões")}</span>
              </label>
            ))}
          </div>
        </fieldset>
      ))}
      <div className="flex flex-col gap-5 sm:flex-row sm:flex-wrap sm:items-end sm:gap-6">
        <div className="sm:w-45">
          <label htmlFor="count" className="label">Quantidade de questões</label>
          <input id="count" name="count" type="number" min={1} max={50} defaultValue={10} className="field" />
        </div>
        <button type="submit" disabled={pending} className="btn btn-primary">{pending ? "Montando…" : "Começar simulado"}</button>
        {state?.error && <p role="alert" className="text-vermelho-700 font-bold text-[15px] w-full">{state.error}</p>}
      </div>
    </form>
  );
}
