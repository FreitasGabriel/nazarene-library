import Link from "next/link";
import type { Plan } from "@/lib/plan";
import { formatDay } from "@/lib/plan-schedule";
import { parseMaterial, plural, splitTitle } from "@/lib/titles";
import { PlanAction, planItemDetail } from "./plan-item";
import { Cover, ProgressBar, pct } from "./ui";

/** Destaque da tela inicial: o próximo passo do plano, o que está atrasado e o andamento da semana. */
export function PlanToday({ plan, tones }: { plan: Plan; tones: Map<string, number> }) {
  const todayPending = plan.dueToday.filter((i) => i.step !== "concluido");
  const item = todayPending[0] ?? plan.late[0] ?? plan.upcoming[0];
  if (!item) return null;

  const isToday = item.date === plan.today;
  const isLate = item.date < plan.today;
  const tag = isToday ? "Estudo de hoje" : isLate ? "Estudo atrasado" : "Próximo estudo";
  const info = item.material
    ? parseMaterial(item.material.title, item.material.topic)
    : { label: "Revisão", number: String(item.questions), title: item.title };
  const [light, bold] = splitTitle(info.title);
  const tone = item.material ? tones.get(item.material.topic.disciplineId) : 0;
  const weekDone = plan.week.filter((i) => i.step === "concluido").length;

  const status = [
    todayPending.length > 1 && `Hoje faltam ${todayPending.length} atividades.`,
    !isToday && plan.dueToday.length > 0 && "Você concluiu tudo o que estava marcado para hoje.",
    !isToday && plan.dueToday.length === 0 && "Hoje não há atividades marcadas.",
    !isToday && !isLate && `A próxima é em ${formatDay(item.date)}.`,
  ].filter(Boolean);

  return (
    <div className="relative flex flex-col gap-5 md:flex-row md:items-center md:gap-14">
      <div className="hidden md:block"><Cover label={info.label} number={info.number} tone={tone} size="lg" /></div>
      <div className="flex flex-col items-start gap-5 min-w-0 xl:max-w-[430px]">
        <h2 id="continuar" className={`etiqueta ${isLate ? "bg-vermelho-700" : ""}`}>{tag}</h2>
        <div className="flex items-center gap-5">
          <div className="md:hidden"><Cover label={info.label} number={info.number} tone={tone} size="sm" /></div>
          <div className="flex flex-col gap-2 md:gap-4">
            <p className="font-titulo text-[26px] leading-8 md:text-[38px] md:leading-[48px]">
              {light && <span className="font-light">{light} </span>}
              <span className="inline-block font-semibold">{bold}</span>
            </p>
            <p className="text-[15px] md:text-base text-cinza-800">{planItemDetail(item)}</p>
          </div>
        </div>
        {status.length > 0 && <p className="text-base leading-6 text-cinza-800">{status.join(" ")}</p>}
        <div className="w-full flex flex-col gap-5 md:flex-row md:items-center md:gap-7">
          {(item.material || isToday || isLate) && <PlanAction item={item} className="btn btn-primary" />}
          {plan.week.length > 0 && (
            <div className="flex flex-col gap-2 w-full md:w-55">
              <p className="text-[15px] text-cinza-800"><strong>{weekDone} de {plan.week.length}</strong> atividades da semana</p>
              <ProgressBar value={pct(weekDone, plan.week.length)} label="Atividades concluídas nesta semana" />
            </div>
          )}
        </div>
        <p className="flex flex-wrap gap-x-6 gap-y-2 text-[15px]">
          <Link href="/plano" className="link">Ver o plano</Link>
          {plan.late.length > 0 && (
            <Link href="/plano" className="link-perigo font-bold">{plural(plan.late.length, "atividade atrasada", "atividades atrasadas")}</Link>
          )}
        </p>
      </div>
    </div>
  );
}
