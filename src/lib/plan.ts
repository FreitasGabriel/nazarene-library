import "server-only";
import { cache } from "react";
import { db } from "./db";
import { addDays, today, toDay, weekStart } from "./plan-schedule";
import { wrongQuestionIds } from "./stats";
import { parseMaterial, readingMinutes } from "./titles";

/** Máximo de questões em uma revisão semanal. */
export const REVIEW_LIMIT = 20;

export type PlanItem = {
  id: string;
  kind: "ESTUDO" | "REVISAO";
  date: string;
  /** Próximo passo do aluno neste item. */
  step: "ler" | "questoes" | "revisao" | "concluido";
  /** Simulado já começado e ainda aberto. */
  openExamId: string | null;
  /** Questões a responder: as do material ou, na revisão, os erros pendentes. */
  questions: number;
  title: string;
  discipline: string | null;
  material: { id: string; title: string; minutes: number; topic: { name: string; order: number; disciplineId: string } } | null;
};

/**
 * Plano do aluno com a situação de cada item. Um estudo fica concluído quando o material está lido
 * e as questões dele foram respondidas; materiais sem questões publicadas só pedem a leitura.
 */
export const getPlan = cache(async (userId: string) => {
  const [plan, reads, wrong] = await Promise.all([
    db.studyPlan.findUnique({
      where: { userId },
      include: {
        items: {
          orderBy: { order: "asc" },
          include: {
            exam: { select: { id: true, finishedAt: true } },
            material: {
              include: {
                topic: { include: { discipline: true } },
                _count: { select: { questions: { where: { status: "PUBLICADA" } } } },
              },
            },
          },
        },
      },
    }),
    db.readingProgress.findMany({ where: { userId }, select: { materialId: true } }),
    wrongQuestionIds(userId),
  ]);
  if (!plan) return null;

  const read = new Set(reads.map((r) => r.materialId));
  const pendingErrors = wrong.length ? await db.question.count({ where: { id: { in: wrong }, status: "PUBLICADA" } }) : 0;

  const items = plan.items.map((i): PlanItem => {
    const base = { id: i.id, kind: i.kind, date: toDay(i.date), openExamId: i.exam && !i.exam.finishedAt ? i.exam.id : null };
    const answered = Boolean(i.exam?.finishedAt);
    if (!i.material) {
      return {
        ...base,
        step: answered || i.clearedAt ? "concluido" : "revisao",
        questions: Math.min(REVIEW_LIMIT, pendingErrors),
        title: "Revisão dos erros",
        discipline: null,
        material: null,
      };
    }
    const m = i.material;
    const questions = m._count.questions;
    return {
      ...base,
      step: !read.has(m.id) ? "ler" : questions > 0 && !answered ? "questoes" : "concluido",
      questions: answered ? 0 : questions,
      title: parseMaterial(m.title, m.topic).short,
      discipline: m.topic.discipline.name,
      material: { id: m.id, title: m.title, minutes: readingMinutes(m.content), topic: m.topic },
    };
  });

  const now = today();
  const week = weekStart(now);
  const pending = items.filter((i) => i.step !== "concluido");
  return {
    id: plan.id,
    weekdays: plan.weekdays,
    perDay: plan.perDay,
    until: plan.until ? toDay(plan.until) : null,
    today: now,
    end: items.at(-1)?.date ?? null,
    items,
    done: items.filter((i) => i.step === "concluido"),
    late: pending.filter((i) => i.date < now),
    /** Tudo o que foi marcado para hoje, inclusive o que já foi concluído. */
    dueToday: items.filter((i) => i.date === now),
    upcoming: pending.filter((i) => i.date > now),
    week: items.filter((i) => i.date >= week && i.date < addDays(week, 7)),
  };
});

export type Plan = NonNullable<Awaited<ReturnType<typeof getPlan>>>;

/**
 * Materiais que podem entrar em um plano novo, na ordem do catálogo. Um material já lido só volta
 * se o aluno pedir ou se ainda faltava concluí-lo no plano atual.
 */
export async function planCandidates(userId: string) {
  const [disciplines, reads, plan] = await Promise.all([
    db.discipline.findMany({
      orderBy: { order: "asc" },
      include: {
        topics: { orderBy: { order: "asc" }, include: { materials: { orderBy: { order: "asc" }, select: { id: true } } } },
      },
    }),
    db.readingProgress.findMany({ where: { userId }, select: { materialId: true } }),
    getPlan(userId),
  ]);
  const read = new Set(reads.map((r) => r.materialId));
  const unfinished = new Set(plan?.items.filter((i) => i.step !== "concluido").map((i) => i.material?.id));
  return disciplines
    .map((d) => {
      const all = d.topics.flatMap((t) => t.materials.map((m) => m.id));
      return { id: d.id, name: d.name, all, pending: all.filter((id) => !read.has(id) || unfinished.has(id)) };
    })
    .filter((d) => d.all.length > 0);
}
