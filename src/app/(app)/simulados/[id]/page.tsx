import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { plural } from "@/lib/titles";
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
    <div className="max-w-[760px] mx-auto flex flex-col gap-9">
      <header className="flex flex-col gap-3.5">
        <div className="flex items-baseline justify-between gap-4">
          <h1 className="font-titulo uppercase tracking-[0.03em] text-2xl leading-[30px]">
            <span className="font-light">Questão</span> <span className="font-semibold">{position + 1} de {exam.total}</span>
          </h1>
          <span className="text-[15px] text-cinza-800">{plural(answered, "respondida", "respondidas")}</span>
        </div>
        <div
          role="progressbar"
          aria-valuenow={position + 1}
          aria-valuemin={1}
          aria-valuemax={exam.total}
          aria-label="Progresso do simulado"
          className={`flex ${exam.total > 20 ? "gap-px" : "gap-1"}`}
        >
          {exam.answers.map((a) => (
            <div key={a.order} className={`h-1.5 flex-1 rounded-full ${a.order === position ? "bg-roxo-700" : a.alternativeId ? "bg-roxo-300" : "bg-cinza-200"}`} />
          ))}
        </div>
      </header>

      <form key={position} action={answerQuestion.bind(null, exam.id, position)} className="flex flex-col gap-9">
        <div>
          <p className="text-[15px] leading-[22px] text-cinza-800 mb-2">{question.topic.discipline.name}, {question.topic.name}</p>
          <fieldset>
            <legend className="font-titulo font-medium text-[26px] leading-[35px] md:text-[32px] md:leading-[43px] mb-8">{question.statement}</legend>
            <div className="flex flex-col gap-3">
              {question.alternatives.map((alt, i) => (
                <label
                  key={alt.id}
                  className="group flex items-center gap-5 min-h-16 rounded-controle border border-cinza-300 bg-white px-5 py-4 cursor-pointer hover:border-roxo-700 has-[:checked]:border-roxo-700 has-[:checked]:bg-roxo-700 has-[:checked]:text-white has-[:checked]:shadow-[inset_0_0_0_3px_white] has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-roxo-700"
                >
                  <input type="radio" name="alternative" value={alt.id} defaultChecked={answer.alternativeId === alt.id} className="sr-only" />
                  <span className="w-6 shrink-0 font-titulo font-semibold text-xl leading-7 text-roxo-700 group-has-[:checked]:text-white">{LETTERS[i]}</span>
                  <span className="text-[17px] leading-7">{alt.text}</span>
                </label>
              ))}
            </div>
          </fieldset>
        </div>

        <div className="flex flex-col-reverse gap-5 pt-7 border-t border-cinza-300 sm:flex-row sm:items-center sm:justify-between">
          <button type="submit" name="intent" value="pause" className="link font-bold text-[15px] min-h-11">Pausar e sair</button>
          <div className="flex gap-4 max-sm:*:flex-1">
            {position > 0 && (
              <button type="submit" name="intent" value="prev" className="btn btn-outline">Anterior</button>
            )}
            {isLast ? (
              <button type="submit" name="intent" value="finish" className="btn btn-primary">Finalizar e ver nota</button>
            ) : (
              <button type="submit" name="intent" value="next" className="btn btn-primary">Próxima</button>
            )}
          </div>
        </div>
      </form>
    </div>
  );
}
