/**
 * Datas do plano de estudos. Sem acesso a banco: o formulário usa as mesmas contas para mostrar a previsão.
 * As datas são textos "AAAA-MM-DD", para o dia não mudar com o fuso.
 */

const TIME_ZONE = "America/Sao_Paulo";
const DAY = 24 * 60 * 60 * 1000;

export const WEEKDAYS = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
export const MAX_PER_DAY = 10;
export const MAX_DAYS_AHEAD = 730;

export function today(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

export const toDate = (day: string) => new Date(`${day}T00:00:00Z`);
export const toDay = (date: Date) => date.toISOString().slice(0, 10);
export const addDays = (day: string, n: number) => toDay(new Date(toDate(day).getTime() + n * DAY));
export const weekdayOf = (day: string) => toDate(day).getUTCDay();

/** Domingo da semana do dia. */
export const weekStart = (day: string) => addDays(day, -weekdayOf(day));

export function isDay(value: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(toDate(value).getTime()) && toDay(toDate(value)) === value;
}

export function formatDay(day: string, options: Intl.DateTimeFormatOptions = { day: "numeric", month: "long" }) {
  return new Intl.DateTimeFormat("pt-BR", { ...options, timeZone: "UTC" }).format(toDate(day));
}

export type Pace = { perDay: number } | { until: string };
export type ScheduledItem = { kind: "ESTUDO"; date: string; index: number } | { kind: "REVISAO"; date: string };

/**
 * Distribui os estudos pelos dias escolhidos, a partir de start (inclusive).
 * Com meta diária, enche um dia de cada vez; com data final, espalha por igual até ela.
 * Cada semana com estudos termina com uma revisão de erros, no último dia de estudo.
 * Devolve uma lista vazia quando não há nenhum dia de estudo disponível.
 */
export function buildSchedule(opts: { total: number; weekdays: number[]; start: string; pace: Pace }): ScheduledItem[] {
  const { total, start, pace } = opts;
  const weekdays = new Set(opts.weekdays.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6));
  if (total <= 0 || weekdays.size === 0) return [];

  const days: string[] = [];
  if ("perDay" in pace) {
    const needed = Math.ceil(total / Math.max(1, pace.perDay));
    for (let d = start; days.length < needed; d = addDays(d, 1)) if (weekdays.has(weekdayOf(d))) days.push(d);
  } else {
    for (let d = start; d <= pace.until; d = addDays(d, 1)) if (weekdays.has(weekdayOf(d))) days.push(d);
    if (days.length === 0) return [];
  }

  const dayOf = (i: number) =>
    "perDay" in pace ? days[Math.floor(i / Math.max(1, pace.perDay))] : days[Math.floor((i * days.length) / total)];

  const items: ScheduledItem[] = [];
  for (let i = 0; i < total; i++) {
    const date = dayOf(i);
    items.push({ kind: "ESTUDO", date, index: i });
    if (i + 1 === total || weekStart(dayOf(i + 1)) !== weekStart(date)) items.push({ kind: "REVISAO", date });
  }
  return items;
}

/** Resumo do cronograma para a previsão do formulário. */
export function summarize(items: ScheduledItem[]) {
  const perDay = new Map<string, number>();
  for (const i of items) if (i.kind === "ESTUDO") perDay.set(i.date, (perDay.get(i.date) ?? 0) + 1);
  return { days: perDay.size, maxPerDay: Math.max(0, ...perDay.values()), end: items.at(-1)?.date };
}
