import Link from "next/link";
import type { Plan, PlanItem } from "@/lib/plan";
import { addDays, formatDay, toDate, toDay, weekdayOf, WEEKDAYS } from "@/lib/plan-schedule";
import { plural } from "@/lib/titles";
import { PlanAction, planItemDetail } from "./plan-item";
import { TONES, pct } from "./ui";

/* Painel do plano de estudos: boas-vindas, disciplinas, atividades e, ao lado, perfil, calendário e lembretes. */

/** Título de seção menor, com a régua da marca, para os cartões do painel. */
function PanelTitle({ id, light, bold, action }: { id: string; light?: string; bold: string; action?: React.ReactNode }) {
  return (
    <div className="flex items-end justify-between gap-4 border-b border-cinza-300 mb-5">
      <h2 id={id} className="-mb-px pb-2.5 border-b-3 border-cinza-800 font-titulo uppercase tracking-[0.05em] text-lg leading-6">
        {light && <span className="font-light">{light} </span>}
        <span className="font-semibold">{bold}</span>
      </h2>
      {action && <div className="pb-2.5 text-[15px]">{action}</div>}
    </div>
  );
}

/** Anel de progresso sobre o degradê. Decorativo: o número vem no texto. */
function ProgressRing({ value }: { value: number }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative grid place-items-center size-32 md:size-40 shrink-0" aria-hidden="true">
      <svg viewBox="0 0 120 120" className="absolute inset-0 -rotate-90">
        <circle cx="60" cy="60" r={r} fill="none" stroke="rgb(255 255 255 / 0.25)" strokeWidth="6" />
        <circle cx="60" cy="60" r={r} fill="none" stroke="white" strokeWidth="6" strokeDasharray={`${(value / 100) * c} ${c}`} />
      </svg>
      <div className="flex flex-col items-center">
        <span className="font-titulo font-light text-[40px] md:text-[48px] leading-none">{value}%</span>
        <span className="font-titulo uppercase tracking-[0.14em] text-[11px] md:text-xs pt-1">do plano</span>
      </div>
    </div>
  );
}

/** Primeiro item a fazer: o de hoje, senão o atrasado mais antigo, senão o próximo. */
export function nextItem(plan: Plan) {
  return plan.dueToday.find((i) => i.step !== "concluido") ?? plan.late[0] ?? plan.upcoming[0];
}

export function WelcomeCard({ plan, firstName }: { plan: Plan; firstName: string }) {
  const progress = pct(plan.done.length, plan.items.length);
  const item = nextItem(plan);
  const todayPending = plan.dueToday.filter((i) => i.step !== "concluido").length;
  const finished = !item;

  const status = finished
    ? "Você concluiu todo o plano. Monte um novo para continuar estudando."
    : [
        todayPending > 0 ? `Hoje você tem ${plural(todayPending, "atividade", "atividades")}.` : "Nenhuma atividade pendente para hoje.",
        plan.late.length > 0 && `${plural(plan.late.length, "atividade está atrasada", "atividades estão atrasadas")}.`,
        `${plan.done.length} de ${plan.items.length} concluídas até agora.`,
      ]
        .filter(Boolean)
        .join(" ");

  return (
    <section aria-labelledby="boas-vindas" className="brand-gradient rounded-caixa text-white p-[9px]">
      <div className="rounded-caixa-interna border border-white/60 px-6 py-7 md:px-9 md:py-9 flex flex-col-reverse gap-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col items-start gap-4 min-w-0">
          <h2 id="boas-vindas" className="font-titulo text-[28px] leading-9 md:text-[34px] md:leading-[42px]">
            <span className="font-light">Bom estudo, </span>
            <span className="font-semibold">{firstName}!</span>
          </h2>
          <p className="text-base leading-6 max-w-[440px]">{status}</p>
          {item && (
            <div className="flex flex-col items-start gap-1.5 w-full sm:w-auto">
              <p className="text-[15px] leading-[22px]">
                <span className="font-titulo uppercase tracking-[0.12em] text-xs font-semibold">
                  {item.date === plan.today ? "Agora" : item.date < plan.today ? "Atrasado" : `Próximo, ${formatDay(item.date)}`}:
                </span>{" "}
                <strong>{item.title}</strong>
              </p>
              {(item.material || item.date <= plan.today) && (
                <div className="pt-2 w-full sm:w-auto"><PlanAction item={item} className="btn btn-claro" /></div>
              )}
            </div>
          )}
        </div>
        <ProgressRing value={progress} />
      </div>
    </section>
  );
}

type DisciplineSummary = { id: string; name: string; total: number; done: number; next?: PlanItem };

function summarizeDisciplines(plan: Plan): DisciplineSummary[] {
  const map = new Map<string, DisciplineSummary>();
  for (const i of plan.items) {
    if (!i.material) continue;
    const id = i.material.topic.disciplineId;
    const d = map.get(id) ?? { id, name: i.discipline!, total: 0, done: 0 };
    d.total++;
    if (i.step === "concluido") d.done++;
    else d.next ??= i;
    map.set(id, d);
  }
  return [...map.values()];
}

export function DisciplineCards({ plan, tones }: { plan: Plan; tones: Map<string, number> }) {
  const disciplines = summarizeDisciplines(plan);
  if (disciplines.length === 0) return null;
  return (
    <section aria-labelledby="disciplinas-plano">
      <PanelTitle id="disciplinas-plano" light="Disciplinas" bold="do plano" action={<Link href="/disciplinas" className="link">Ver todas</Link>} />
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {disciplines.map((d) => {
          const p = pct(d.done, d.total);
          return (
            <li key={d.id}>
              <Link href={`/disciplinas/${d.id}`} className={`group flex h-full rounded-caixa p-[7px] no-underline ${TONES[(tones.get(d.id) ?? 0) % TONES.length]}`}>
                <div className="flex flex-1 flex-col gap-3 rounded-caixa-interna border border-(--contorno) px-4 py-4">
                  <span className="font-titulo uppercase tracking-[0.14em] text-[11px] font-semibold opacity-90">Disciplina</span>
                  <span className="font-titulo font-semibold text-xl leading-6 group-hover:underline">{d.name}</span>
                  <div className="mt-auto flex flex-col gap-2 pt-2">
                    <span className="text-sm leading-5">
                      <strong>{d.done} de {d.total}</strong> estudos
                    </span>
                    <div aria-hidden="true" className="h-1 w-full bg-current/25">
                      <div className="h-full bg-current" style={{ width: `${p}%` }} />
                    </div>
                    <span className="text-[13px] leading-[18px] opacity-90 line-clamp-1">
                      {d.next ? `Próximo: ${d.next.title}` : "Disciplina concluída no plano"}
                    </span>
                  </div>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

type Status = "concluido" | "atrasado" | "hoje" | "pendente";

function statusOf(item: PlanItem, today: string): Status {
  if (item.step === "concluido") return "concluido";
  if (item.date < today) return "atrasado";
  return item.date === today ? "hoje" : "pendente";
}

const STATUS: Record<Status, { label: string; dot: string }> = {
  concluido: { label: "Concluído", dot: "bg-verde-500" },
  atrasado: { label: "Atrasado", dot: "bg-vermelho-700" },
  hoje: { label: "Hoje", dot: "bg-roxo-700" },
  pendente: { label: "Pendente", dot: "bg-cinza-300" },
};

function StatusLabel({ status }: { status: Status }) {
  return (
    <span className="inline-flex items-center gap-2 text-[15px] whitespace-nowrap">
      <span aria-hidden="true" className={`size-2.5 shrink-0 ${STATUS[status].dot}`} />
      {STATUS[status].label}
    </span>
  );
}

function kindLabel(item: PlanItem) {
  if (item.kind === "REVISAO") return "Revisão de erros";
  return item.questions > 0 || item.step === "concluido" ? "Leitura e questões" : "Leitura";
}

function ItemTitle({ item }: { item: PlanItem }) {
  return item.material ? (
    <Link href={`/materiais/${item.material.id}`} className="font-bold text-cinza-900 no-underline hover:underline">{item.title}</Link>
  ) : (
    <span className="font-bold">{item.title}</span>
  );
}

function shortDay(day: string) {
  return `${WEEKDAYS[weekdayOf(day)].slice(0, 3)}, ${formatDay(day, { day: "numeric", month: "short" }).replace(".", "")}`;
}

/** Tabela das atividades no celular vira uma lista de cartões. */
export function ActivityTable({ items, today, title, id }: { items: PlanItem[]; today: string; title: [string, string]; id: string }) {
  return (
    <section aria-labelledby={id}>
      <PanelTitle id={id} light={title[0]} bold={title[1]} />
      {items.length === 0 ? (
        <p className="text-base leading-6 text-cinza-800">Nenhuma atividade neste período.</p>
      ) : (
        <>
          <div className="hidden md:block overflow-hidden rounded-caixa border border-cinza-200">
            <table className="w-full text-left text-[15px] leading-[22px]">
              <thead className="bg-papel">
                <tr className="font-titulo uppercase tracking-[0.1em] text-xs text-cinza-900">
                  <th scope="col" className="font-semibold px-4 py-3 w-[110px]">Data</th>
                  <th scope="col" className="font-semibold px-4 py-3">Atividade</th>
                  <th scope="col" className="font-semibold px-4 py-3 w-[120px]">Situação</th>
                  <th scope="col" className="px-4 py-3 w-[1%]"><span className="sr-only">Ação</span></th>
                </tr>
              </thead>
              <tbody>
                {items.map((i) => {
                  const status = statusOf(i, today);
                  return (
                    <tr key={i.id} className={`border-t border-cinza-200 align-middle ${status === "hoje" ? "bg-roxo-50/60" : ""}`}>
                      <td className="px-4 py-3.5 whitespace-nowrap text-cinza-800">{shortDay(i.date)}</td>
                      <td className="px-4 py-3.5">
                        <div className="flex flex-col">
                          <ItemTitle item={i} />
                          <span className="text-sm text-cinza-800">{i.discipline ? `${i.discipline} · ${kindLabel(i)}` : "Questões que você errou na semana"}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3.5"><StatusLabel status={status} /></td>
                      <td className="px-4 py-2 text-right whitespace-nowrap">
                        {status !== "concluido" && status !== "pendente" && <PlanAction item={i} className="btn btn-outline min-h-10! px-4! text-sm!" />}
                        {status === "pendente" && i.material && <Link href={`/materiais/${i.material.id}`} className="link text-sm">Adiantar</Link>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <ul className="md:hidden flex flex-col gap-3">
            {items.map((i) => {
              const status = statusOf(i, today);
              return (
                <li key={i.id} className={`rounded-caixa border border-cinza-200 p-4 flex flex-col gap-3 ${status === "hoje" ? "bg-roxo-50/60" : ""}`}>
                  <div className="flex items-center justify-between gap-3 text-sm text-cinza-800">
                    <span>{shortDay(i.date)}</span>
                    <StatusLabel status={status} />
                  </div>
                  <div className="flex flex-col gap-0.5">
                    <ItemTitle item={i} />
                    <span className="text-sm text-cinza-800">{planItemDetail(i)}</span>
                  </div>
                  {(status === "hoje" || status === "atrasado") && <PlanAction item={i} className="btn btn-outline" />}
                </li>
              );
            })}
          </ul>
        </>
      )}
    </section>
  );
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts.at(-1)![0] : "")).toUpperCase();
}

export function ProfileCard({ plan, name, isAdmin }: { plan: Plan; name: string; isAdmin: boolean }) {
  const remainingDays = new Set(plan.items.filter((i) => i.step !== "concluido" && i.date >= plan.today).map((i) => i.date)).size;
  const stats = [
    { value: plan.done.length, label: "Concluídas" },
    { value: plan.late.length, label: "Atrasadas", alert: plan.late.length > 0 },
    { value: remainingDays, label: remainingDays === 1 ? "Dia restante" : "Dias restantes" },
  ];
  return (
    <section aria-label="Seu perfil" className="flex flex-col items-center text-center gap-3">
      <div className="brand-gradient rounded-full p-1">
        <div className="grid place-items-center size-24 rounded-full border-2 border-white text-white font-titulo font-light text-[36px] tracking-[0.04em]">
          {initials(name)}
        </div>
      </div>
      <div>
        <p className="font-titulo font-semibold text-xl leading-7">{name}</p>
        <p className="text-[15px] text-cinza-800">{isAdmin ? "Aluno e administrador" : "Aluno"}</p>
      </div>
      <dl className="grid grid-cols-3 w-full border-y border-cinza-200 divide-x divide-cinza-200 my-1">
        {stats.map((s) => (
          <div key={s.label} className="flex flex-col-reverse gap-0.5 py-3">
            <dt className="text-xs leading-4 text-cinza-800">{s.label}</dt>
            <dd className={`font-titulo font-semibold text-2xl leading-7 ${s.alert ? "text-vermelho-700" : ""}`}>{s.value}</dd>
          </div>
        ))}
      </dl>
      <Link href="/estatisticas" className="btn btn-outline w-full min-h-11!">Ver estatísticas</Link>
    </section>
  );
}

type DayMark = "concluido" | "atrasado" | "planejado";

const DAY_MARK: Record<DayMark, { cell: string; label: string }> = {
  concluido: { cell: "bg-verde-50 text-verde-900 font-bold", label: "estudos concluídos" },
  atrasado: { cell: "bg-vermelho-50 text-vermelho-700 font-bold", label: "estudos atrasados" },
  planejado: { cell: "bg-roxo-50 text-roxo-700 font-bold", label: "estudos marcados" },
};

/** Mês do calendário a partir de ?mes=AAAA-MM; sem ele, o mês de hoje. */
export function calendarMonth(param: string | undefined, today: string) {
  return param && /^\d{4}-(0[1-9]|1[0-2])$/.test(param) ? param : today.slice(0, 7);
}

function shiftMonth(month: string, n: number) {
  const d = toDate(`${month}-01`);
  d.setUTCMonth(d.getUTCMonth() + n);
  return toDay(d).slice(0, 7);
}

export function PlanCalendar({ plan, month }: { plan: Plan; month: string }) {
  const marks = new Map<string, DayMark>();
  for (const i of plan.items) {
    const current = marks.get(i.date);
    const mark: DayMark = i.step === "concluido" ? "concluido" : i.date < plan.today ? "atrasado" : "planejado";
    // Um dia com qualquer pendência deixa de aparecer como concluído.
    if (!current || current === "concluido") marks.set(i.date, mark);
  }

  const first = `${month}-01`;
  const start = addDays(first, -weekdayOf(first));
  const next = shiftMonth(month, 1);
  const weeks: string[][] = [];
  for (let d = start; d < `${next}-01` || weeks.at(-1)!.length < 7; d = addDays(d, 1)) {
    if (!weeks.length || weeks.at(-1)!.length === 7) weeks.push([]);
    weeks.at(-1)!.push(d);
  }
  const monthName = formatDay(first, { month: "long", year: "numeric" });
  const title = monthName.charAt(0).toUpperCase() + monthName.slice(1);
  const navClass = "grid place-items-center size-9 border border-cinza-300 text-cinza-800 no-underline hover:border-roxo-700 hover:text-roxo-700";

  return (
    <section aria-labelledby="calendario">
      <div className="flex items-center justify-between gap-2 mb-4">
        <Link href={`/plano?mes=${shiftMonth(month, -1)}`} scroll={false} className={navClass} aria-label="Mês anterior">
          <svg width="8" height="12" viewBox="0 0 8 12" fill="none" aria-hidden="true"><path d="M6.5 1 1.5 6l5 5" stroke="currentColor" strokeWidth="1.5" /></svg>
        </Link>
        <h2 id="calendario" className="font-titulo font-semibold text-[17px]">{title}</h2>
        <Link href={`/plano?mes=${next}`} scroll={false} className={navClass} aria-label="Próximo mês">
          <svg width="8" height="12" viewBox="0 0 8 12" fill="none" aria-hidden="true"><path d="m1.5 1 5 5-5 5" stroke="currentColor" strokeWidth="1.5" /></svg>
        </Link>
      </div>
      <table className="w-full table-fixed text-center text-sm">
        <thead>
          <tr>
            {WEEKDAYS.map((w) => (
              <th key={w} scope="col" className="pb-2 text-xs font-bold text-cinza-800">
                <abbr title={w} className="no-underline">{w.slice(0, 3)}</abbr>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {weeks.map((week) => (
            <tr key={week[0]}>
              {week.map((d) => {
                const inMonth = d.startsWith(month);
                const mark = marks.get(d);
                const isToday = d === plan.today;
                const label = `${formatDay(d, { day: "numeric", month: "long" })}${mark ? `: ${DAY_MARK[mark].label}` : ""}${isToday ? " (hoje)" : ""}`;
                return (
                  <td key={d} className="p-0.5">
                    <span
                      aria-label={label}
                      className={`mx-auto grid place-items-center size-9 rounded-full text-[14px] ${!inMonth ? "text-cinza-300" : mark ? DAY_MARK[mark].cell : "text-cinza-900"} ${isToday ? "bg-roxo-700! text-white! font-bold" : ""}`}
                    >
                      {Number(d.slice(8))}
                    </span>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <ul className="mt-3 flex flex-wrap gap-x-3.5 gap-y-1.5 text-xs text-cinza-800">
        <li className="flex items-center gap-1.5"><span aria-hidden="true" className="size-2.5 shrink-0 rounded-full bg-roxo-700" />Hoje</li>
        <li className="flex items-center gap-1.5"><span aria-hidden="true" className="size-2.5 shrink-0 rounded-full bg-roxo-50 border border-roxo-300" />Marcado</li>
        <li className="flex items-center gap-1.5"><span aria-hidden="true" className="size-2.5 shrink-0 rounded-full bg-verde-50 border border-verde-500" />Concluído</li>
        <li className="flex items-center gap-1.5"><span aria-hidden="true" className="size-2.5 shrink-0 rounded-full bg-vermelho-50 border border-vermelho-700" />Atrasado</li>
      </ul>
    </section>
  );
}

function BellIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15L6 16Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M10 20.5a2 2 0 0 0 4 0" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

export function Reminders({ plan, limit = 5 }: { plan: Plan; limit?: number }) {
  const todayPending = plan.dueToday.filter((i) => i.step !== "concluido");
  const items = [...plan.late, ...todayPending, ...plan.upcoming].slice(0, limit);
  return (
    <section aria-labelledby="lembretes">
      <PanelTitle id="lembretes" bold="Lembretes" />
      {items.length === 0 ? (
        <p className="text-[15px] text-cinza-800">Nada pendente. Bom trabalho!</p>
      ) : (
        <ul className="flex flex-col gap-4">
          {items.map((i) => {
            const late = i.date < plan.today;
            const when = late
              ? `Atrasado desde ${formatDay(i.date)}`
              : i.date === plan.today
                ? "Hoje"
                : i.date === addDays(plan.today, 1)
                  ? "Amanhã"
                  : `${WEEKDAYS[weekdayOf(i.date)]}, ${formatDay(i.date)}`;
            return (
              <li key={i.id} className="flex items-start gap-3">
                <span className={`grid place-items-center size-10 shrink-0 rounded-controle ${late ? "bg-vermelho-50 text-vermelho-700" : "bg-roxo-50 text-roxo-700"}`}>
                  <BellIcon />
                </span>
                <div className="flex flex-col min-w-0">
                  <span className="text-[15px] leading-5 font-bold line-clamp-2">
                    {i.material ? <Link href={`/materiais/${i.material.id}`} className="text-cinza-900 no-underline hover:underline">{i.title}</Link> : i.title}
                  </span>
                  <span className={`text-[13px] leading-5 ${late ? "text-vermelho-700 font-bold" : "text-cinza-800"}`}>{when}</span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
