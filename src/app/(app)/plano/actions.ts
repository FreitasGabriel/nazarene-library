"use server";

import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { createExam } from "@/lib/exams";
import { planCandidates, REVIEW_LIMIT } from "@/lib/plan";
import { addDays, buildSchedule, isDay, MAX_DAYS_AHEAD, MAX_PER_DAY, today, toDate, type Pace } from "@/lib/plan-schedule";
import { wrongQuestionIds } from "@/lib/stats";

export type NewPlanState = { error?: string } | undefined;

export async function createPlan(_prev: NewPlanState, formData: FormData): Promise<NewPlanState> {
  const user = await requireUser();
  const start = today();
  const chosen = new Set(formData.getAll("disciplines").map(String));
  const weekdays = [...new Set(formData.getAll("weekdays").map(Number))].filter((d) => Number.isInteger(d) && d >= 0 && d <= 6).sort();
  const includeRead = formData.get("includeRead") === "on";

  if (chosen.size === 0) return { error: "Escolha pelo menos uma disciplina." };
  if (weekdays.length === 0) return { error: "Escolha pelo menos um dia da semana." };

  let pace: Pace;
  if (formData.get("pace") === "until") {
    const until = String(formData.get("until") ?? "");
    if (!isDay(until) || until < start) return { error: "Escolha uma data final a partir de hoje." };
    if (until > addDays(start, MAX_DAYS_AHEAD)) return { error: "Escolha uma data final em até dois anos." };
    pace = { until };
  } else {
    const perDay = Number(formData.get("perDay"));
    if (!Number.isInteger(perDay) || perDay < 1 || perDay > MAX_PER_DAY) return { error: `Escolha de 1 a ${MAX_PER_DAY} estudos por dia.` };
    pace = { perDay };
  }

  const materialIds = (await planCandidates(user.id)).filter((d) => chosen.has(d.id)).flatMap((d) => (includeRead ? d.all : d.pending));
  if (materialIds.length === 0) return { error: "Você já leu tudo nessas disciplinas. Inclua os materiais já lidos ou escolha outra." };
  const schedule = buildSchedule({ total: materialIds.length, weekdays, start, pace });
  if (schedule.length === 0) return { error: "Nenhum dos dias escolhidos cai antes da data final." };

  await db.$transaction(async (tx) => {
    // Questões já começadas no plano atual continuam valendo quando o estudo ainda não foi concluído.
    const previous = await tx.studyPlanItem.findMany({
      where: {
        plan: { userId: user.id },
        materialId: { in: materialIds },
        examId: { not: null },
        OR: [{ exam: { finishedAt: null } }, { material: { progress: { none: { userId: user.id } } } }],
      },
      select: { materialId: true, examId: true },
    });
    const examOf = new Map(previous.map((p) => [p.materialId, p.examId]));
    await tx.studyPlan.deleteMany({ where: { userId: user.id } });
    await tx.studyPlan.create({
      data: {
        userId: user.id,
        weekdays,
        perDay: "perDay" in pace ? pace.perDay : null,
        until: "until" in pace ? toDate(pace.until) : null,
        items: {
          create: schedule.map((s, order) => {
            const materialId = s.kind === "ESTUDO" ? materialIds[s.index] : null;
            return { kind: s.kind, date: toDate(s.date), order, materialId, examId: materialId && examOf.get(materialId) };
          }),
        },
      },
    });
  });
  redirect("/plano");
}

export async function deletePlan() {
  const user = await requireUser();
  await db.studyPlan.deleteMany({ where: { userId: user.id } });
  redirect("/plano");
}

/** Abre as questões de um estudo ou a revisão da semana. Se já foram começadas, continua de onde parou. */
export async function startPlanItem(itemId: string) {
  const user = await requireUser();
  const item = await db.studyPlanItem.findFirst({
    where: { id: itemId, plan: { userId: user.id } },
    include: { material: { include: { questions: { where: { status: "PUBLICADA" }, select: { id: true } } } } },
  });
  if (!item) redirect("/plano");
  if (item.examId) redirect(`/simulados/${item.examId}`);

  const exam = item.material
    ? await createExam({
        userId: user.id,
        title: item.material.title,
        questionIds: item.material.questions.map((q) => q.id),
        count: item.material.questions.length,
      })
    : await createExam({ userId: user.id, title: "Revisão da semana", questionIds: await wrongQuestionIds(user.id), count: REVIEW_LIMIT });

  if (!exam) {
    if (item.kind === "REVISAO") await db.studyPlanItem.update({ where: { id: item.id }, data: { clearedAt: new Date() } });
    redirect("/plano");
  }

  // Dois cliques seguidos não podem deixar um simulado solto: só o primeiro fica ligado ao item.
  const { count } = await db.studyPlanItem.updateMany({ where: { id: item.id, examId: null }, data: { examId: exam.id } });
  if (count === 0) {
    await db.exam.delete({ where: { id: exam.id } });
    const current = await db.studyPlanItem.findUnique({ where: { id: item.id }, select: { examId: true } });
    redirect(current?.examId ? `/simulados/${current.examId}` : "/plano");
  }
  redirect(`/simulados/${exam.id}`);
}
