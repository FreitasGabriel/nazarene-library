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
    <form action={action} onSubmit={keepValuesOnSubmit(action)} className="card p-6 flex flex-col gap-5">
      {question && <input type="hidden" name="id" value={question.id} />}
      <div className="grid gap-4 md:grid-cols-2">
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
        <textarea id="statement" name="statement" required rows={3} defaultValue={question?.statement} className="field text-base leading-normal" />
      </div>

      <fieldset className="flex flex-col gap-3">
        <legend className="label">Alternativas · marque a correta (a quinta é opcional)</legend>
        {alts.map((a, i) => (
          <div key={i} className="flex gap-3 items-start">
            <input
              type="radio"
              name="correct"
              value={i}
              defaultChecked={i === correctIndex}
              aria-label={`${LETTERS[i]} é a correta`}
              className="mt-3 size-5 accent-roxo-700"
            />
            <div className="flex-1 flex flex-col gap-1.5">
              <input name={`alt${i}`} defaultValue={a.text} aria-label={`Alternativa ${LETTERS[i]}`} placeholder={`Alternativa ${LETTERS[i]}`} className="field" />
              <input name={`altExp${i}`} defaultValue={a.explanation ?? ""} aria-label={`Por que a alternativa ${LETTERS[i]} está certa ou errada`} placeholder="Por que está certa ou errada (opcional)" className="field text-sm" />
            </div>
          </div>
        ))}
      </fieldset>

      <div>
        <label className="label" htmlFor="explanation">Comentário da correção</label>
        <textarea id="explanation" name="explanation" rows={4} defaultValue={question?.explanation} className="field leading-normal" />
      </div>

      {excerpt && (
        <div className="rounded-lg border border-azul-500/40 bg-azul-50 p-4 flex flex-col gap-1.5">
          <span className="text-sm font-bold text-azul-900">Trecho usado pela IA · {excerpt.reference}</span>
          <p className="text-[15px] leading-relaxed whitespace-pre-line">{excerpt.text}</p>
        </div>
      )}

      {state?.error && <p role="alert" className="text-vermelho-700 font-bold text-sm">{state.error}</p>}

      <div className="flex flex-wrap gap-3 items-center justify-between pt-2">
        {question ? (
          <button type="submit" name="intent" value="discard" disabled={pending} className="btn text-vermelho-700 px-2">Descartar</button>
        ) : <span />}
        <div className="flex flex-wrap gap-3">
          <button type="submit" name="intent" value="draft" disabled={pending} className="btn btn-outline">Salvar rascunho</button>
          <button type="submit" name="intent" value="publish" disabled={pending} className="btn btn-primary">
            {question?.status === "PUBLICADA" ? "Salvar e manter publicada" : "Publicar questão"}
          </button>
        </div>
      </div>
    </form>
  );
}
