import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getPlan, type PlanItem } from "@/lib/plan";
import { addDays, formatDay, weekdayOf, weekStart, WEEKDAYS } from "@/lib/plan-schedule";
import { plural } from "@/lib/titles";
import { planItemDetail } from "@/components/plan-item";
import { ActivityTable, calendarMonth, DisciplineCards, PlanCalendar, ProfileCard, Reminders, WelcomeCard } from "@/components/plan-dashboard";
import { EmptyState, PageHeader } from "@/components/ui";
import { disciplineTones } from "@/lib/tones";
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

export default async function PlanoPage({ searchParams }: { searchParams: Promise<{ mes?: string }> }) {
  const [user, { mes }] = await Promise.all([requireUser(), searchParams]);
  const [plan, tones] = await Promise.all([getPlan(user.id), disciplineTones()]);
  const todayLabel = new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "numeric", month: "long", timeZone: "America/Sao_Paulo" }).format(new Date());
  const kicker = todayLabel.charAt(0).toUpperCase() + todayLabel.slice(1);

  if (!plan || plan.items.length === 0) {
    return (
      <>
        <PageHeader kicker={kicker} light="Plano de" bold="estudos" />
        <EmptyState
          text="Escolha as disciplinas, os dias da semana e o ritmo. O plano divide as leituras e as questões pelos dias e termina cada semana com uma revisão dos seus erros."
          href="/plano/novo"
          cta="Montar plano"
        />
      </>
    );
  }

  const finished = plan.done.length === plan.items.length;
  // A tabela mostra o que está atrasado e esta semana; o resto fica recolhido.
  const week = weekStart(plan.today);
  const limit = addDays(week, 7);
  const current = plan.items.filter((i) => i.date < limit && (i.date >= week || i.step !== "concluido"));
  const later = plan.upcoming.filter((i) => i.date >= limit);
  const days = plan.weekdays.length === 7 ? "todos os dias" : plan.weekdays.map((d) => WEEKDAYS[d].toLowerCase()).join(", ");
  const summaryClass = "link cursor-pointer w-fit text-[15px] font-bold min-h-11 flex items-center";
  const firstName = user.name.split(" ")[0];

  return (
    <>
      <PageHeader
        kicker={kicker}
        light="Plano de"
        bold="estudos"
        action={<Link href="/plano/novo" className="btn btn-outline">{finished ? "Montar novo plano" : "Refazer plano"}</Link>}
      />

      <div className="grid gap-12 xl:grid-cols-[minmax(0,1fr)_300px] xl:gap-10">
        <div className="flex flex-col gap-12 min-w-0">
          <WelcomeCard plan={plan} firstName={firstName} />
          <DisciplineCards plan={plan} tones={tones} />
          <ActivityTable id="atividades" title={["Atividades", "da semana"]} items={current} today={plan.today} />

          <div className="flex flex-col gap-2 -mt-6">
            <p className="text-[15px] leading-[22px] text-cinza-800 pb-2">
              {plan.perDay ? `${plural(plan.perDay, "estudo", "estudos")} por dia` : `Meta: terminar até ${formatDay(plan.until!, { dateStyle: "long" })}`}
              {`. Dias de estudo: ${days}. Última atividade em ${formatDay(plan.end!, { dateStyle: "long" })}.`}
            </p>
            {later.length > 0 && (
              <details>
                <summary className={summaryClass}>Ver o restante do plano ({plural(later.length, "atividade", "atividades")})</summary>
                <DayList items={later} />
              </details>
            )}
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

        <aside aria-label="Resumo do plano" className="flex flex-col gap-10 md:grid md:grid-cols-2 md:gap-x-10 xl:flex xl:border-l xl:border-cinza-200 xl:pl-10">
          <div className="md:col-span-2 xl:col-span-1"><ProfileCard plan={plan} name={user.name} isAdmin={user.role === "ADMIN"} /></div>
          <PlanCalendar plan={plan} month={calendarMonth(mes, plan.today)} />
          <Reminders plan={plan} />
        </aside>
      </div>
    </>
  );
}
