import "server-only";
import { db } from "./db";

function shuffle<T>(items: T[]): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export async function createExam(opts: {
  userId: string;
  title: string;
  topicIds?: string[];
  questionIds?: string[];
  count: number;
}) {
  const candidates = await db.question.findMany({
    where: {
      status: "PUBLICADA",
      ...(opts.topicIds?.length ? { topicId: { in: opts.topicIds } } : {}),
      ...(opts.questionIds ? { id: { in: opts.questionIds } } : {}),
    },
    select: { id: true },
  });
  const chosen = shuffle(candidates).slice(0, Math.max(1, opts.count));
  if (chosen.length === 0) return null;

  return db.exam.create({
    data: {
      userId: opts.userId,
      title: opts.title,
      total: chosen.length,
      answers: { create: chosen.map((q, i) => ({ questionId: q.id, order: i })) },
    },
  });
}

export async function finishExam(examId: string) {
  const answers = await db.examAnswer.findMany({
    where: { examId },
    include: { alternative: { select: { isCorrect: true } } },
  });
  for (const a of answers) {
    await db.examAnswer.update({
      where: { id: a.id },
      data: { isCorrect: a.alternative ? a.alternative.isCorrect : false },
    });
  }
  const correct = answers.filter((a) => a.alternative?.isCorrect).length;
  return db.exam.update({ where: { id: examId }, data: { finishedAt: new Date(), correct } });
}
