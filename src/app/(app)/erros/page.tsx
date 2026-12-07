import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { wrongQuestionIds } from "@/lib/stats";
import { plural } from "@/lib/titles";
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
        subtitle="Questões que você errou na última vez em que respondeu. Cada uma sai daqui quando você acertar."
        action={
          questions.length > 0 ? (
            <form action={startReviewExam.bind(null, undefined)}>
              <button type="submit" className="btn btn-primary">Refazer {plural(questions.length, "questão", "questões")}</button>
            </form>
          ) : undefined
        }
      />
      {questions.length === 0 ? (
        <EmptyState text="Nenhum erro pendente. Quando você errar uma questão, ela aparece aqui até acertar." href="/simulados/novo" cta="Fazer um simulado" />
      ) : (
        <ul className="border-t border-cinza-300">
          {questions.map((q) => (
            <li key={q.id} className="border-b border-cinza-300 py-6">
              <div className="border-l-4 border-vermelho-700 pl-5 md:pl-6 flex flex-col gap-1.5">
                <p className="font-titulo font-medium text-xl leading-7 md:text-2xl md:leading-8">{q.statement}</p>
                <p className="text-[15px] leading-[22px] text-cinza-800">{q.topic.discipline.name}, {q.topic.name}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
