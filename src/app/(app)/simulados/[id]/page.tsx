import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { answerQuestion } from "../actions";

const LETTERS = "ABCDEFGH";

export default async function ExamPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ q?: string }>;
}) {
  const { id } = await params;
  const user = await requireUser();
  const exam = await db.exam.findFirst({
    where: { id, userId: user.id },
    include: { answers: { orderBy: { order: "asc" }, select: { order: true, alternativeId: true } } },
  });
  if (!exam) notFound();
  if (exam.finishedAt) redirect(`/simulados/${id}/resultado`);

  const { q } = await searchParams;
  const firstOpen = exam.answers.find((a) => !a.alternativeId)?.order ?? 0;
  const position = q !== undefined ? Math.min(exam.total - 1, Math.max(0, Number(q) || 0)) : firstOpen;

  const answer = await db.examAnswer.findFirst({
    where: { examId: id, order: position },
    include: {
      question: {
        include: { alternatives: { orderBy: { order: "asc" } }, topic: { include: { discipline: true } } },
      },
    },
  });
  if (!answer) notFound();
  const { question } = answer;
  const isLast = position + 1 >= exam.total;
  const answered = exam.answers.filter((a) => a.alternativeId).length;

  return (
    <div className="max-w-2xl mx-auto flex flex-col gap-6">
      <header className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <span className="text-[15px] font-bold">Questão {position + 1} de {exam.total}</span>
          <span className="text-sm text-cinza-800">{answered} respondidas</span>
        </div>
        <div
          role="progressbar"
          aria-valuenow={position + 1}
          aria-valuemin={1}
          aria-valuemax={exam.total}
          aria-label="Progresso do simulado"
          className="flex gap-1"
        >
          {exam.answers.map((a) => (
            <div
              key={a.order}
              className={`h-1.5 flex-1 rounded ${
                a.order === position ? "bg-roxo-700" : a.alternativeId ? "bg-roxo-300" : "bg-cinza-200"
              }`}
            />
          ))}
        </div>
      </header>

      <form action={answerQuestion.bind(null, exam.id, position)} className="flex flex-col gap-6">
        <p className="text-sm text-cinza-800">
          {question.topic.discipline.name} · {question.topic.name}
        </p>
        <fieldset className="flex flex-col gap-5">
          <legend className="text-xl md:text-2xl font-bold leading-snug mb-5">{question.statement}</legend>
          <div className="flex flex-col gap-2.5">
            {question.alternatives.map((alt, i) => (
              <label
                key={alt.id}
                className="group flex gap-4 items-start rounded-xl border-2 border-cinza-200 bg-white p-4 cursor-pointer has-[:checked]:border-roxo-700 has-[:checked]:bg-roxo-50 has-[:focus-visible]:outline has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-roxo-700"
              >
                <input
                  type="radio"
                  name="alternative"
                  value={alt.id}
                  defaultChecked={answer.alternativeId === alt.id}
                  className="sr-only"
                />
                <span className="flex-none size-7 rounded-full grid place-items-center text-sm font-bold bg-cinza-100 group-has-[:checked]:bg-roxo-700 group-has-[:checked]:text-white">
                  {LETTERS[i]}
                </span>
                <span className="text-base leading-normal">{alt.text}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="flex flex-wrap gap-3 pt-2 border-t border-cinza-200">
          <button type="submit" name="intent" value="pause" className="btn text-roxo-700 px-2">Pausar e sair</button>
          <div className="flex-1" />
          {position > 0 && (
            <button type="submit" name="intent" value="prev" className="btn btn-outline">Anterior</button>
          )}
          {isLast ? (
            <button type="submit" name="intent" value="finish" className="btn btn-primary">Finalizar e ver nota</button>
          ) : (
            <button type="submit" name="intent" value="next" className="btn btn-primary">Próxima</button>
          )}
        </div>
      </form>
    </div>
  );
}
