import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { wrongQuestionIds } from "@/lib/stats";
import { EmptyState, PageHeader } from "@/components/ui";
import { startReviewExam } from "../simulados/actions";

export default async function ErrosPage() {
  const user = await requireUser();
  const ids = await wrongQuestionIds(user.id);
  const questions = await db.question.findMany({
    where: { id: { in: ids } },
    include: { topic: { include: { discipline: true } } },
    orderBy: { topic: { name: "asc" } },
  });

  return (
    <>
      <PageHeader
        light="Revisar"
        bold="erros"
        subtitle="Questões que você errou na última vez em que respondeu."
        action={
          questions.length > 0 ? (
            <form action={startReviewExam.bind(null, undefined)}>
              <button type="submit" className="btn btn-primary">Refazer {questions.length} questões</button>
            </form>
          ) : undefined
        }
      />
      {questions.length === 0 ? (
        <EmptyState text="Nenhum erro pendente. Quando você errar uma questão, ela aparece aqui até acertar." href="/simulados/novo" cta="Fazer um simulado" />
      ) : (
        <ul className="card divide-y divide-cinza-100">
          {questions.map((q) => (
            <li key={q.id} className="px-6 py-4 flex flex-col gap-1">
              <span className="text-sm text-cinza-800">{q.topic.discipline.name} · {q.topic.name}</span>
              <span className="font-bold">{q.statement}</span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
