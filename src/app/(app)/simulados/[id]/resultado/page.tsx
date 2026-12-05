import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { Breadcrumb } from "@/components/ui";
import { startReviewExam } from "../../actions";

const LETTERS = "ABCDEFGH";

export default async function ResultadoPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ filtro?: string }>;
}) {
  const { id } = await params;
  const { filtro } = await searchParams;
  const user = await requireUser();
  const exam = await db.exam.findFirst({
    where: { id, userId: user.id },
    include: {
      answers: {
        orderBy: { order: "asc" },
        include: {
          question: {
            include: {
              alternatives: { orderBy: { order: "asc" } },
              topic: true,
              excerpt: { include: { source: true } },
            },
          },
        },
      },
    },
  });
  if (!exam) notFound();
  if (!exam.finishedAt) redirect(`/simulados/${id}`);

  const byTopic = new Map<string, { name: string; correct: number; total: number }>();
  for (const a of exam.answers) {
    const t = byTopic.get(a.question.topicId) ?? { name: a.question.topic.name, correct: 0, total: 0 };
    t.total += 1;
    if (a.isCorrect) t.correct += 1;
    byTopic.set(a.question.topicId, t);
  }
  const wrongCount = exam.answers.filter((a) => !a.isCorrect).length;
  const onlyWrong = filtro === "erros";
  const shown = onlyWrong ? exam.answers.filter((a) => !a.isCorrect) : exam.answers;

  return (
    <div className="flex flex-col gap-8">
      <Breadcrumb items={[{ href: "/simulados", label: "Simulados" }, { label: exam.title }]} />

      <header className="card overflow-hidden">
        <div className="h-1.5 brand-gradient" />
        <div className="p-6 md:p-10 flex flex-wrap items-center justify-between gap-6">
          <div className="flex flex-col gap-2">
            <p className="text-[15px] text-cinza-800">{exam.title} · {exam.total} questões</p>
            <h1 className="text-3xl md:text-4xl leading-tight">
              <span className="font-light">Você acertou</span> <span className="font-black">{exam.correct} de {exam.total}</span>
            </h1>
          </div>
          <div className="flex flex-wrap gap-3">
            {wrongCount > 0 && (
              <form action={startReviewExam.bind(null, exam.id)}>
                <button type="submit" className="btn btn-primary">Refazer só os {wrongCount} erros</button>
              </form>
            )}
            <Link href="/simulados/novo" className="btn btn-outline">Novo simulado</Link>
          </div>
        </div>
      </header>

      <section aria-labelledby="pt" className="flex flex-col gap-3">
        <h2 id="pt" className="text-xl font-bold">Por tema neste simulado</h2>
        <div className="grid gap-4 grid-cols-[repeat(auto-fit,minmax(200px,1fr))]">
          {[...byTopic.values()].map((t) => (
            <div key={t.name} className="card p-5 flex flex-col gap-1">
              <span className="text-[15px]">{t.name}</span>
              <span className={`text-2xl font-black ${t.correct / t.total < 0.6 ? "text-vermelho-700" : ""}`}>
                {t.correct} de {t.total}
              </span>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="corr" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 id="corr" className="text-xl font-bold">Correção comentada</h2>
          <nav aria-label="Filtrar questões" className="flex gap-2">
            <Link href="?" aria-current={!onlyWrong ? "true" : undefined} className={`rounded-full px-4 py-2 text-sm border ${!onlyWrong ? "bg-roxo-700 text-white border-roxo-700 font-bold" : "bg-white border-cinza-200 text-cinza-900"}`}>Todas</Link>
            <Link href="?filtro=erros" aria-current={onlyWrong ? "true" : undefined} className={`rounded-full px-4 py-2 text-sm border ${onlyWrong ? "bg-roxo-700 text-white border-roxo-700 font-bold" : "bg-white border-cinza-200 text-cinza-900"}`}>Só erros</Link>
          </nav>
        </div>

        {shown.length === 0 && <p className="card p-6 text-[15px]">Nenhum erro neste simulado.</p>}

        {shown.map((a) => {
          const q = a.question;
          const correct = q.alternatives.find((x) => x.isCorrect);
          return (
            <article key={a.id} className="card p-6 md:p-8 flex flex-col gap-4">
              <div className="flex flex-wrap justify-between gap-2 text-sm">
                <span className="text-cinza-800">Questão {a.order + 1} · {q.topic.name}</span>
                <span className={`font-bold ${a.isCorrect ? "text-verde-900" : "text-vermelho-700"}`}>
                  {a.isCorrect ? "Você acertou" : a.alternativeId ? "Você errou" : "Sem resposta"}
                </span>
              </div>
              <h3 className="text-lg md:text-xl font-bold leading-snug max-w-[64ch]">{q.statement}</h3>
              <ul className="flex flex-col gap-2">
                {q.alternatives.map((alt, i) => {
                  const chosen = alt.id === a.alternativeId;
                  const tone = alt.isCorrect
                    ? "border-verde-900 bg-verde-50"
                    : chosen
                      ? "border-vermelho-700 bg-vermelho-50"
                      : "border-cinza-200";
                  return (
                    <li key={alt.id} className={`flex gap-4 rounded-lg border-2 px-4 py-3 ${tone}`}>
                      <span className={`font-black ${alt.isCorrect ? "text-verde-900" : chosen ? "text-vermelho-700" : "text-cinza-800"}`}>{LETTERS[i]}</span>
                      <div className="flex flex-col gap-1">
                        <span>{alt.text}</span>
                        {alt.isCorrect && <span className="text-sm font-bold text-verde-900">Resposta correta</span>}
                        {chosen && !alt.isCorrect && <span className="text-sm text-cinza-800">Sua resposta.</span>}
                        {(chosen || alt.isCorrect) && alt.explanation && (
                          <span className="text-sm text-cinza-800">{alt.explanation}</span>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
              <div className="flex flex-wrap gap-6 pt-4 border-t border-cinza-100">
                <p className="flex-[2_1_360px] leading-relaxed max-w-[64ch]">{q.explanation}</p>
                {(q.sourceRef || q.excerpt) && (
                  <div className="flex-[1_1_200px] flex flex-col gap-1 text-sm">
                    <span className="font-bold">Fonte</span>
                    <span>{q.sourceRef ?? `${q.excerpt?.source.title}, ${q.excerpt?.reference}`}</span>
                  </div>
                )}
              </div>
              {!correct && <p className="text-sm text-vermelho-700">Esta questão não tem alternativa correta marcada.</p>}
            </article>
          );
        })}
      </section>
    </div>
  );
}
