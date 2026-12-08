"use client";

import { useActionState, useState } from "react";
import { addDays, buildSchedule, formatDay, isDay, MAX_DAYS_AHEAD, MAX_PER_DAY, summarize, WEEKDAYS } from "@/lib/plan-schedule";
import { plural } from "@/lib/titles";
import { keepValuesOnSubmit } from "@/components/use-form-action";
import { createPlan } from "../actions";

type Discipline = { id: string; name: string; total: number; pending: number; checked: boolean };

const legend = "font-titulo font-semibold text-2xl leading-[30px] pb-4";
const row = "flex items-center gap-4 min-h-16 px-3 md:px-5 py-3 border-b border-cinza-200 cursor-pointer hover:bg-papel has-[:checked]:bg-roxo-50 has-[:checked]:font-bold";

export function NewPlanForm({
  today,
  disciplines,
  initial,
}: {
  today: string;
  disciplines: Discipline[];
  initial: { weekdays: number[]; perDay: number; until: string };
}) {
  const [state, action, pending] = useActionState(createPlan, undefined);
  const [chosen, setChosen] = useState(() => new Set(disciplines.filter((d) => d.checked).map((d) => d.id)));
  const [weekdays, setWeekdays] = useState(() => new Set(initial.weekdays));
  const [mode, setMode] = useState<"perDay" | "until">(initial.until ? "until" : "perDay");
  const [perDay, setPerDay] = useState(String(initial.perDay));
  const [until, setUntil] = useState(initial.until >= today ? initial.until : "");
  const [includeRead, setIncludeRead] = useState(false);

  const toggle = <T,>(set: Set<T>, value: T) => {
    const next = new Set(set);
    if (!next.delete(value)) next.add(value);
    return next;
  };

  const maxDate = addDays(today, MAX_DAYS_AHEAD);
  const total = disciplines.filter((d) => chosen.has(d.id)).reduce((n, d) => n + (includeRead ? d.total : d.pending), 0);
  const n = Number(perDay);
  const validPace = mode === "perDay" ? Number.isInteger(n) && n >= 1 && n <= MAX_PER_DAY : isDay(until) && until >= today && until <= maxDate;

  let preview = "Escolha as disciplinas, os dias e o ritmo para ver a previsão.";
  if (chosen.size > 0 && total === 0) {
    preview = "Você já leu tudo nessas disciplinas. Inclua os materiais já lidos ou escolha outra.";
  } else if (total > 0 && weekdays.size > 0 && validPace) {
    const s = summarize(buildSchedule({ total, weekdays: [...weekdays], start: today, pace: mode === "perDay" ? { perDay: n } : { until } }));
    preview = s.end
      ? `${plural(total, "estudo", "estudos")} em ${plural(s.days, "dia", "dias")}, até ${s.maxPerDay} por dia. Você termina em ${formatDay(s.end, { dateStyle: "long" })}.`
      : "Nenhum dos dias escolhidos cai antes da data final.";
  }

  return (
    <form action={action} onSubmit={keepValuesOnSubmit(action)} className="flex flex-col gap-12">
      <fieldset>
        <legend className={legend}>O que estudar</legend>
        <div className="border-t border-cinza-300">
          {disciplines.map((d) => (
            <label key={d.id} className={row}>
              <input type="checkbox" name="disciplines" value={d.id} checked={chosen.has(d.id)} onChange={() => setChosen(toggle(chosen, d.id))} className="marcador" />
              <span className="text-base leading-6 flex-1">{d.name}</span>
              <span className="text-[15px] font-normal text-cinza-800 text-right">
                {d.pending === d.total ? plural(d.total, "material", "materiais") : d.pending === 0 ? "Tudo lido" : `Faltam ${d.pending} de ${d.total}`}
              </span>
            </label>
          ))}
        </div>
        {disciplines.some((d) => d.pending < d.total) && (
          <label className="flex items-center gap-4 min-h-14 px-3 md:px-5 mt-2 cursor-pointer">
            <input type="checkbox" name="includeRead" checked={includeRead} onChange={(e) => setIncludeRead(e.target.checked)} className="marcador" />
            <span className="text-base leading-6">Incluir os materiais já lidos, para responder às questões deles</span>
          </label>
        )}
      </fieldset>

      <fieldset>
        <legend className={legend}>Dias da semana</legend>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-7">
          {WEEKDAYS.map((name, d) => (
            <label key={d} className="flex items-center gap-3 min-h-13 px-4 rounded-controle border border-cinza-300 cursor-pointer hover:border-roxo-700 has-[:checked]:border-roxo-700 has-[:checked]:bg-roxo-50 has-[:checked]:font-bold">
              <input type="checkbox" name="weekdays" value={d} checked={weekdays.has(d)} onChange={() => setWeekdays(toggle(weekdays, d))} className="marcador" />
              <span className="text-base">{name}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className={legend}>Ritmo</legend>
        <div className="border-t border-cinza-300">
          <label className={row}>
            <input type="radio" name="pace" value="perDay" checked={mode === "perDay"} onChange={() => setMode("perDay")} className="marcador" />
            <span className="text-base leading-6">Definir quantos estudos por dia</span>
          </label>
          <label className={row}>
            <input type="radio" name="pace" value="until" checked={mode === "until"} onChange={() => setMode("until")} className="marcador" />
            <span className="text-base leading-6">Definir a data em que quero terminar</span>
          </label>
        </div>
        <div className="pt-6 w-full sm:w-60">
          {mode === "perDay" ? (
            <>
              <label htmlFor="perDay" className="label">Estudos por dia</label>
              <input id="perDay" name="perDay" type="number" min={1} max={MAX_PER_DAY} required value={perDay} onChange={(e) => setPerDay(e.target.value)} className="field" />
            </>
          ) : (
            <>
              <label htmlFor="until" className="label">Terminar até</label>
              <input id="until" name="until" type="date" min={today} max={maxDate} required value={until} onChange={(e) => setUntil(e.target.value)} className="field" />
            </>
          )}
        </div>
      </fieldset>

      <div className="flex flex-col items-start gap-6 border-t-3 border-cinza-800 pt-6">
        <p aria-live="polite" className="text-[17px] leading-[26px]">{preview}</p>
        <button type="submit" disabled={pending} className="btn btn-primary max-sm:w-full">{pending ? "Montando…" : "Criar plano"}</button>
        {state?.error && <p role="alert" className="text-vermelho-700 font-bold text-[15px]">{state.error}</p>}
      </div>
    </form>
  );
}
