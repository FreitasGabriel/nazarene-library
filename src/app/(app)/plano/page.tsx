import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getPlan, type PlanItem } from "@/lib/plan";
import { addDays, formatDay, weekdayOf, weekStart, WEEKDAYS } from "@/lib/plan-schedule";
import { plural } from "@/lib/titles";
import { PlanAction, planItemDetail } from "@/components/plan-item";
import { EmptyState, PageHeader, ProgressBar, SectionTitle, TaggedBox, pct } from "@/components/ui";
import { deletePlan } from "./actions";

function ItemRow({ item, showDate = false, action }: { item: PlanItem; showDate?: boolean; action?: React.ReactNode }) {
  return (
    <li className="flex flex-col gap-3 py-4 border-b border-cinza-200 last:border-0 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
      <div className="flex flex-col gap-0.5 min-w-0">
        {item.material ? (
          <Link href={`/materiais/${item.material.id}`} className="text-[17px] leading-6 font-bold text-cinza-900 no-underline hover:underline">{item.title}</Link>
        ) : (
          <span className="text-[17px] leading-6 font-bold">{item.title}</span>
        )}
        <span className="text-[15px] leading-[22px] text-cinza-800">
          {showDate && `Era para ${formatDay(item.date)}. `}
          {planItemDetail(item)}
        </span>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </li>
  );
}

const doneLabel = <span className="text-[15px] font-bold text-verde-900">Concluído</span>;

function DayList({ items }: { items: PlanItem[] }) {
  const days = [...new Set(items.map((i) => i.date))];
  return days.map((day) => (
    <section key={day} className="grid md:grid-cols-[180px_1fr] border-b border-cinza-300">
      <h3 className="pt-4 md:pb-4 font-titulo text-lg leading-6">
        <span className="font-semibold">{WEEKDAYS[weekdayOf(day)]}</span>
        <span className="md:block font-light"> {formatDay(day)}</span>
      </h3>
      <ul>{items.filter((i) => i.date === day).map((i) => <ItemRow key={i.id} item={i} />)}</ul>
    </section>
  ));
}

export default async function PlanoPage() {
  const user = await requireUser();
  const plan = await getPlan(user.id);

  if (!plan || plan.items.length === 0) {
    return (
      <>
        <PageHeader light="Plano de" bold="estudos" />
        <EmptyState
          text="Escolha as disciplinas, os dias da semana e o ritmo. O plano divide as leituras e as questões pelos dias e termina cada semana com uma revisão dos seus erros."
          href="/plano/novo"
          cta="Montar plano"
        />
      </>
    );
  }

  const finished = plan.done.length === plan.items.length;
  const todayDone = plan.dueToday.every((i) => i.step === "concluido");
  // Mostra esta semana e a próxima; o resto fica recolhido.
  const limit = addDays(weekStart(plan.today), 14);
  const soon = plan.upcoming.filter((i) => i.date < limit);
  const later = plan.upcoming.filter((i) => i.date >= limit);
  const days = plan.weekdays.length === 7 ? "todos os dias" : plan.weekdays.map((d) => WEEKDAYS[d].toLowerCase()).join(", ");
  const summaryClass = "link cursor-pointer w-fit text-[15px] font-bold min-h-11 flex items-center";

  return (
    <>
      <PageHeader light="Plano de" bold="estudos" action={<Link href="/plano/novo" className="btn btn-outline">{finished ? "Montar novo plano" : "Refazer plano"}</Link>} />

      <div className="flex flex-col gap-3 mb-14">
        <p className="text-[17px] leading-[26px]">
          <strong>{plan.done.length} de {plan.items.length}</strong> atividades concluídas
        </p>
        <ProgressBar value={pct(plan.done.length, plan.items.length)} label="Atividades concluídas no plano" className="max-w-120" />
        <p className="text-[15px] leading-[22px] text-cinza-800">
          {plan.perDay ? `${plural(plan.perDay, "estudo", "estudos")} por dia` : `Meta: terminar até ${formatDay(plan.until!, { dateStyle: "long" })}`}
          {`. Dias de estudo: ${days}. Última atividade em ${formatDay(plan.end!, { dateStyle: "long" })}.`}
        </p>
      </div>

      <div className="flex flex-col gap-14">
        {finished ? (
          <p className="text-lg text-cinza-800">Você concluiu todo o plano.</p>
        ) : (
          <TaggedBox tag="Hoje" tone="bg-roxo-700">
            {plan.dueToday.length === 0 ? (
              <p className="text-base leading-6 text-cinza-800">Nenhuma atividade marcada para hoje.</p>
            ) : (
              <>
                {todayDone && <p className="text-base leading-6 text-cinza-800 pb-2">Você concluiu tudo o que estava marcado para hoje.</p>}
                <ul>
                  {plan.dueToday.map((i) => (
                    <ItemRow key={i.id} item={i} action={i.step === "concluido" ? doneLabel : <PlanAction item={i} className="btn btn-primary" />} />
                  ))}
                </ul>
              </>
            )}
          </TaggedBox>
        )}

        {plan.late.length > 0 && (
          <TaggedBox tag={plural(plan.late.length, "atrasado", "atrasados")} tone="bg-vermelho-700">
            <ul>
              {plan.late.map((i) => <ItemRow key={i.id} item={i} showDate action={<PlanAction item={i} className="btn btn-outline" />} />)}
            </ul>
          </TaggedBox>
        )}

        {plan.upcoming.length > 0 && (
          <section aria-labelledby="proximos">
            <SectionTitle id="proximos" light="Próximos" bold="dias" />
            <DayList items={soon} />
            {later.length > 0 && (
              <details className="pt-4" open={soon.length === 0}>
                <summary className={summaryClass}>Ver o restante do plano ({plural(later.length, "atividade", "atividades")})</summary>
                <DayList items={later} />
              </details>
            )}
          </section>
        )}

        <div className="flex flex-col gap-2">
          {plan.done.length > 0 && (
            <details>
              <summary className={summaryClass}>Ver o que já foi concluído ({plan.done.length})</summary>
              <ul className="border-t border-cinza-300">{plan.done.map((i) => <ItemRow key={i.id} item={i} action={doneLabel} />)}</ul>
            </details>
          )}
          <details>
            <summary className={summaryClass}>Excluir plano</summary>
            <form action={deletePlan} className="flex flex-col items-start gap-3 pt-2">
              <p className="text-base leading-6 text-cinza-800">O cronograma é apagado. Suas leituras, simulados e estatísticas continuam guardados.</p>
              <button type="submit" className="link-perigo font-bold text-[15px] min-h-11">Excluir o cronograma</button>
            </form>
          </details>
        </div>
      </div>
    </>
  );
}
