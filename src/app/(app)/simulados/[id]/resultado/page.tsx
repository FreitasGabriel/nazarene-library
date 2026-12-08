import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { parseTopic, plural } from "@/lib/titles";
import { Breadcrumb, EmptyState, TaggedBox, pct } from "@/components/ui";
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
      planItem: { select: { id: true } },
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

  const tab = (active: boolean) =>
    `flex items-center min-h-11 px-5 text-[15px] no-underline border first:rounded-l-controle last:rounded-r-controle ${active ? "bg-cinza-800 border-cinza-800 text-white font-bold" : "bg-white border-cinza-300 text-cinza-900 hover:bg-papel"}`;

  return (
    <>
      <Breadcrumb items={[{ href: "/simulados", label: "Simulados" }, { label: exam.title }]} />

      <header className="flex flex-col gap-8 sm:flex-row sm:items-center sm:gap-14 mb-14">
        <div aria-hidden="true" className="brand-gradient shrink-0 grid place-items-center rounded-full size-44 md:size-58 text-white font-titulo font-light text-[56px] md:text-[72px]">
          {pct(exam.correct ?? 0, exam.total)}%
        </div>
        <div className="flex flex-col gap-4 min-w-0">
          <h1 className="font-titulo uppercase tracking-[0.03em] text-[34px] leading-[42px] md:text-[46px] md:leading-[55px]">
            <span className="block font-light">Você acertou</span>
            <span className="block font-semibold">{exam.correct} de {exam.total}</span>
          </h1>
          <p className="text-base text-cinza-800">{exam.title}, {plural(exam.total, "questão", "questões")}</p>
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:gap-4">
            {wrongCount > 0 && (
              <form action={startReviewExam.bind(null, exam.id)}>
                <button type="submit" className="btn btn-primary w-full">{wrongCount === 1 ? "Refazer só o erro" : `Refazer só os ${wrongCount} erros`}</button>
              </form>
            )}
            {exam.planItem ? (
              <Link href="/plano" className="btn btn-outline">Voltar ao plano</Link>
            ) : (
              <Link href="/simulados/novo" className="btn btn-outline">Novo simulado</Link>
            )}
          </div>
        </div>
      </header>

      <section aria-label="Por tema neste simulado" className="mb-14 overflow-hidden border-t-3 border-cinza-800 border-b border-b-cinza-300">
        <ul className="grid md:grid-cols-[repeat(auto-fit,minmax(240px,1fr))] md:-ml-[25px]">
          {[...byTopic.values()].map((t) => (
            <li key={t.name} className="flex flex-col gap-1 md:pl-6 pr-4 py-5 md:border-l border-cinza-300 max-md:[&+li]:border-t max-md:[&+li]:border-cinza-200">
              <span className={`font-titulo font-semibold text-[30px] leading-9 ${t.correct / t.total < 0.6 ? "text-vermelho-700" : ""}`}>{t.correct} de {t.total}</span>
              <span className="text-base leading-6 text-cinza-800">{parseTopic({ name: t.name, order: 0 }).name}</span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="corr" className="flex flex-col gap-11">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 id="corr" className="font-titulo uppercase tracking-[0.03em] text-[28px] leading-9">
            <span className="font-light">Correção</span> <span className="font-semibold">comentada</span>
          </h2>
          <nav aria-label="Filtrar questões" className="flex">
            <Link href="?" scroll={false} aria-current={!onlyWrong ? "true" : undefined} className={tab(!onlyWrong)}>Todas</Link>
            <Link href="?filtro=erros" scroll={false} aria-current={onlyWrong ? "true" : undefined} className={tab(onlyWrong)}>Só erros</Link>
          </nav>
        </div>

        {shown.length === 0 && <EmptyState text="Nenhum erro neste simulado." />}

        {shown.map((a) => {
          const q = a.question;
          const correct = q.alternatives.find((x) => x.isCorrect);
          return (
            <TaggedBox
              key={a.id}
              as="article"
              tag={a.isCorrect ? "Você acertou" : a.alternativeId ? "Você errou" : "Sem resposta"}
              tone={a.isCorrect ? "bg-verde-900" : "bg-vermelho-700"}
              className="md:px-10"
            >
              <p className="text-[15px] leading-[22px] text-cinza-800 mb-1">Questão {a.order + 1}, {q.topic.name}</p>
              <h3 className="font-titulo font-medium text-[22px] leading-[30px] md:text-[26px] md:leading-[35px] mb-5">{q.statement}</h3>
              <ul>
                {q.alternatives.map((alt, i) => {
                  const chosen = alt.id === a.alternativeId;
                  const [row, text] = alt.isCorrect
                    ? ["bg-verde-50", "text-verde-900"]
                    : chosen
                      ? ["bg-vermelho-50", "text-vermelho-700"]
                      : ["", "text-cinza-800"];
                  return (
                    <li key={alt.id} className={`flex gap-4 md:gap-5 border-b border-cinza-200 px-3 md:px-4 py-3.5 ${row}`}>
                      <span className={`w-6 shrink-0 font-titulo font-semibold text-xl leading-[26px] ${text}`}>{LETTERS[i]}</span>
                      <div className="flex-1 min-w-0 flex flex-col gap-x-6 gap-y-1 md:flex-row md:justify-between">
                        <div className="flex flex-col gap-1">
                          <span className="text-base leading-[26px]">{alt.text}</span>
                          {(chosen || alt.isCorrect) && alt.explanation && <span className="text-[15px] leading-[22px] text-cinza-800">{alt.explanation}</span>}
                        </div>
                        {(alt.isCorrect || chosen) && (
                          <span className={`text-[15px] leading-[26px] font-bold whitespace-nowrap ${text}`}>
                            {alt.isCorrect ? (chosen ? "Sua resposta, correta" : "Resposta correta") : "Sua resposta"}
                          </span>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
              <div className="flex flex-col gap-6 pt-6 md:flex-row md:gap-12">
                <p className="flex-1 text-base leading-[27px] max-w-[70ch]">{q.explanation}</p>
                {(q.sourceRef || q.excerpt) && (
                  <div className="md:w-55 flex flex-col gap-1 text-[15px] leading-[22px]">
                    <span className="font-bold">Fonte</span>
                    <span className="text-cinza-800">{q.sourceRef ?? `${q.excerpt?.source.title}, ${q.excerpt?.reference}`}</span>
                  </div>
                )}
              </div>
              {!correct && <p className="text-[15px] text-vermelho-700 pt-4">Esta questão não tem alternativa correta marcada.</p>}
            </TaggedBox>
          );
        })}
      </section>
    </>
  );
}
