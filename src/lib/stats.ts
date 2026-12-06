import "server-only";
import { db } from "./db";

export type TopicStat = {
  topicId: string;
  topic: string;
  discipline: string;
  correct: number;
  total: number;
};

/** Acertos por tema, considerando só simulados concluídos. */
export async function topicStats(userId: string): Promise<TopicStat[]> {
  const answers = await db.examAnswer.findMany({
    where: { exam: { userId, finishedAt: { not: null } }, isCorrect: { not: null } },
    select: {
      isCorrect: true,
      question: { select: { topic: { select: { id: true, name: true, discipline: { select: { name: true } } } } } },
    },
  });
  const map = new Map<string, TopicStat>();
  for (const a of answers) {
    const t = a.question.topic;
    const s = map.get(t.id) ?? { topicId: t.id, topic: t.name, discipline: t.discipline.name, correct: 0, total: 0 };
    s.total += 1;
    if (a.isCorrect) s.correct += 1;
    map.set(t.id, s);
  }
  return [...map.values()].sort((a, b) => a.correct / a.total - b.correct / b.total);
}

/** Questões que o aluno errou na última vez em que respondeu. */
export async function wrongQuestionIds(userId: string): Promise<string[]> {
  const answers = await db.examAnswer.findMany({
    where: { exam: { userId, finishedAt: { not: null } }, isCorrect: { not: null } },
    orderBy: { exam: { finishedAt: "desc" } },
    select: { questionId: true, isCorrect: true },
  });
  const latest = new Map<string, boolean>();
  for (const a of answers) if (!latest.has(a.questionId)) latest.set(a.questionId, Boolean(a.isCorrect));
  return [...latest.entries()].filter(([, ok]) => !ok).map(([id]) => id);
}
