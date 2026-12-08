"use client";

import { useActionState } from "react";
import { keepValuesOnSubmit } from "@/components/use-form-action";
import { saveQuestion } from "../actions";

type Topic = { id: string; name: string };
type Group = { id: string; name: string; topics: Topic[] };
type Alt = { text: string; explanation: string | null; isCorrect: boolean };

const LETTERS = "ABCDE";

export function QuestionForm({
  groups,
  question,
  excerpt,
}: {
  groups: Group[];
  question?: { id: string; statement: string; explanation: string; topicId: string; sourceRef: string | null; status: string; alternatives: Alt[] };
  excerpt?: { reference: string; text: string };
}) {
  const [state, action, pending] = useActionState(saveQuestion, undefined);
  const alts: Alt[] = [...(question?.alternatives ?? [])];
  while (alts.length < 5) alts.push({ text: "", explanation: "", isCorrect: false });
  const correctIndex = alts.findIndex((a) => a.isCorrect);

  return (
    <form action={action} onSubmit={keepValuesOnSubmit(action)} className="flex flex-col gap-8">
      {question && <input type="hidden" name="id" value={question.id} />}
      {excerpt && (
        <div className="rounded-r-controle border-l-4 border-azul-500 bg-azul-50 px-6 py-5 flex flex-col gap-1.5">
          <span className="font-bold text-azul-900">Trecho usado pela IA: {excerpt.reference}</span>
          <p className="text-base leading-[26px] whitespace-pre-line">{excerpt.text}</p>
        </div>
      )}
      <div className="grid gap-6 md:grid-cols-2">
        <div>
          <label className="label" htmlFor="topicId">Tema</label>
          <select id="topicId" name="topicId" required defaultValue={question?.topicId} className="field">
            {groups.map((g) => (
              <optgroup key={g.id} label={g.name}>
                {g.topics.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </optgroup>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="sourceRef">Fonte mostrada na correção</label>
          <input id="sourceRef" name="sourceRef" defaultValue={question?.sourceRef ?? ""} className="field" placeholder="Artigos de Fé, X" />
        </div>
      </div>

      <div>
        <label className="label" htmlFor="statement">Enunciado</label>
        <textarea id="statement" name="statement" required rows={3} defaultValue={question?.statement} className="field text-[17px]" />
      </div>

      <fieldset>
        <legend className="label">Alternativas (marque a correta)</legend>
        <div className="flex flex-col gap-5 lg:gap-3">
          {alts.map((a, i) => (
            <div key={i} className="group flex gap-3 md:gap-4">
              <input type="radio" name="correct" value={i} defaultChecked={i === correctIndex} aria-label={`${LETTERS[i]} é a correta`} className="marcador mt-3.5" />
              <span aria-hidden="true" className="w-5 shrink-0 font-titulo font-semibold text-xl leading-[50px] group-has-[:checked]:text-roxo-700">{LETTERS[i]}</span>
              <div className="flex-1 min-w-0 grid gap-2 lg:grid-cols-2 lg:gap-4">
                <input name={`alt${i}`} defaultValue={a.text} aria-label={`Alternativa ${LETTERS[i]}`} placeholder={i === 4 ? "Quinta alternativa (opcional)" : `Alternativa ${LETTERS[i]}`} className="field group-has-[:checked]:border-roxo-700 group-has-[:checked]:shadow-[inset_0_0_0_1px_var(--color-roxo-700)] group-has-[:checked]:font-bold" />
                <input name={`altExp${i}`} defaultValue={a.explanation ?? ""} aria-label={`Por que a alternativa ${LETTERS[i]} está certa ou errada`} placeholder="Por que está certa ou errada (opcional)" className="field border-cinza-300" />
              </div>
            </div>
          ))}
        </div>
      </fieldset>

      <div>
        <label className="label" htmlFor="explanation">Comentário da correção</label>
        <textarea id="explanation" name="explanation" rows={4} defaultValue={question?.explanation} className="field" />
      </div>

      {state?.error && <p role="alert" className="text-vermelho-700 font-bold text-[15px]">{state.error}</p>}

      <div className="flex flex-col-reverse gap-5 border-t border-cinza-300 pt-7 sm:flex-row sm:items-center sm:justify-between">
        {question ? (
          <button type="submit" name="intent" value="discard" disabled={pending} className="link-perigo font-bold text-[15px] min-h-11">Descartar</button>
        ) : <span />}
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:gap-4">
          <button type="submit" name="intent" value="draft" disabled={pending} className="btn btn-outline">Salvar rascunho</button>
          <button type="submit" name="intent" value="publish" disabled={pending} className="btn btn-primary">
            {question?.status === "PUBLICADA" ? "Salvar e manter publicada" : "Publicar questão"}
          </button>
        </div>
      </div>
    </form>
  );
}
