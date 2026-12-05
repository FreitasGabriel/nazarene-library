"use server";

import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { createExam, finishExam } from "@/lib/exams";
import { wrongQuestionIds } from "@/lib/stats";

export type NewExamState = { error?: string } | undefined;

export async function startExam(_prev: NewExamState, formData: FormData): Promise<NewExamState> {
  const user = await requireUser();
  const topicIds = formData.getAll("topics").map(String);
  const count = Math.min(50, Math.max(1, Number(formData.get("count")) || 10));
  if (topicIds.length === 0) return { error: "Escolha pelo menos um tema." };

  const topics = await db.topic.findMany({ where: { id: { in: topicIds } }, select: { name: true } });
  const names = topics.map((t) => t.name.replace(/^[IVXL]+\.\s*/, ""));
  const title = names.length <= 2 ? names.join(" e ") : `${names.slice(0, 2).join(", ")} e mais ${names.length - 2}`;
  const exam = await createExam({ userId: user.id, title, topicIds, count });
  if (!exam) return { error: "Ainda não há questões publicadas nesses temas." };
  redirect(`/simulados/${exam.id}`);
}

export async function startReviewExam(examId?: string) {
  const user = await requireUser();
  let questionIds: string[];
  if (examId) {
    const answers = await db.examAnswer.findMany({
      where: { examId, exam: { userId: user.id }, isCorrect: false },
      select: { questionId: true },
    });
    questionIds = answers.map((a) => a.questionId);
  } else {
    questionIds = await wrongQuestionIds(user.id);
  }
  const exam = await createExam({ userId: user.id, title: "Revisão de erros", questionIds, count: questionIds.length });
  if (!exam) redirect("/erros");
  redirect(`/simulados/${exam.id}`);
}

async function ownedAnswer(examId: string, userId: string) {
  const exam = await db.exam.findFirst({ where: { id: examId, userId } });
  if (!exam || exam.finishedAt) redirect(`/simulados/${examId}/resultado`);
  return exam;
}

export async function answerQuestion(examId: string, position: number, formData: FormData) {
  const user = await requireUser();
  const exam = await ownedAnswer(examId, user.id);
  const alternativeId = formData.get("alternative") ? String(formData.get("alternative")) : null;
  const intent = String(formData.get("intent") ?? "next");

  const answer = await db.examAnswer.findFirst({ where: { examId, order: position } });
  if (answer && alternativeId) {
    const alt = await db.alternative.findFirst({ where: { id: alternativeId, questionId: answer.questionId } });
    if (alt) await db.examAnswer.update({ where: { id: answer.id }, data: { alternativeId: alt.id } });
  }

  if (intent === "prev") redirect(`/simulados/${examId}?q=${Math.max(0, position - 1)}`);
  if (intent === "pause") redirect("/");
  if (intent === "finish" || position + 1 >= exam.total) {
    await finishExam(examId);
    redirect(`/simulados/${examId}/resultado`);
  }
  redirect(`/simulados/${examId}?q=${position + 1}`);
}
