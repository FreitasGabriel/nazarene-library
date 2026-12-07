import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { topicStats } from "@/lib/stats";
import { EmptyState, PageHeader, ScoreBar, SectionTitle, pct } from "@/components/ui";

export default async function EstatisticasPage() {
  const user = await requireUser();
  const [stats, exams] = await Promise.all([
    topicStats(user.id),
    db.exam.findMany({ where: { userId: user.id, finishedAt: { not: null } }, orderBy: { finishedAt: "desc" } }),
  ]);
  const totalCorrect = stats.reduce((s, t) => s + t.correct, 0);
  const totalAnswered = stats.reduce((s, t) => s + t.total, 0);
  const fmt = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "long" });

  if (totalAnswered === 0) {
    return (
      <>
        <PageHeader light="Suas" bold="estatísticas" />
        <EmptyState text="Conclua um simulado para ver seu desempenho por tema." href="/simulados/novo" cta="Fazer um simulado" />
      </>
    );
  }

  return (
    <>
      <PageHeader light="Suas" bold="estatísticas" />
      <dl className="flex flex-col gap-8 sm:flex-row sm:items-center sm:gap-14 mb-14 md:mt-14">
        <div className="brand-gradient shrink-0 rounded-full size-48 md:size-58 flex flex-col-reverse items-center justify-center text-white">
          <dt className="text-[15px] font-bold">Acerto geral</dt>
          <dd className="font-titulo font-light text-[56px] md:text-[64px] leading-none pb-2">{pct(totalCorrect, totalAnswered)}%</dd>
        </div>
        <div className="flex flex-1 gap-8 *:flex-1">
          <div className="flex flex-col-reverse">
            <dt className="text-base text-cinza-800">{totalAnswered === 1 ? "questão respondida" : "questões respondidas"}</dt>
            <dd className="font-titulo font-light text-[52px] md:text-[64px] leading-none pb-2">{totalAnswered}</dd>
          </div>
          <div className="flex flex-col-reverse">
            <dt className="text-base text-cinza-800">{exams.length === 1 ? "simulado concluído" : "simulados concluídos"}</dt>
            <dd className="font-titulo font-light text-[52px] md:text-[64px] leading-none pb-2">{exams.length}</dd>
          </div>
        </div>
      </dl>

      <section aria-labelledby="tema" className="mb-14">
        <SectionTitle id="tema" light="Acertos" bold="por tema" />
        <table className="w-full text-base max-md:block">
          <thead className="max-md:sr-only">
            <tr className="text-left text-[15px] border-b border-cinza-200">
              <th scope="col" className="py-3 pr-6 font-bold">Tema</th>
              <th scope="col" className="py-3 pr-6 font-bold">Disciplina</th>
              <th scope="col" className="py-3 pr-6 font-bold text-right">Acertos</th>
              <th scope="col" className="py-3 font-bold text-right w-[32%]">Percentual</th>
            </tr>
          </thead>
          <tbody className="max-md:block">
            {stats.map((s) => {
              const p = pct(s.correct, s.total);
              return (
                <tr key={s.topicId} className="border-b border-cinza-200 max-md:grid max-md:grid-cols-[1fr_auto] max-md:gap-x-4 max-md:gap-y-1 max-md:py-4">
                  <td className="md:py-5 md:pr-6 max-md:col-span-2 max-md:font-bold">{s.topic}</td>
                  <td className="md:py-5 md:pr-6 text-cinza-800 max-md:text-[15px]">{s.discipline}</td>
                  <td className="md:py-5 md:pr-6 text-right whitespace-nowrap text-cinza-800 max-md:text-[15px]">{s.correct} de {s.total}</td>
                  <td className="md:py-5 max-md:col-span-2">
                    <div className="flex items-center gap-5">
                      <ScoreBar value={p} />
                      <span className="font-titulo font-semibold text-xl w-14 shrink-0 text-right">{p}%</span>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      <section aria-labelledby="hist">
        <SectionTitle id="hist" light="Histórico" bold="de notas" />
        <ol>
          {exams.map((e) => (
            <li key={e.id} className="grid grid-cols-[1fr_auto] md:grid-cols-[180px_1fr_auto] items-center gap-x-4 py-4 border-b border-cinza-200">
              <span className="text-cinza-800 max-md:col-start-1 max-md:text-sm">{fmt.format(e.finishedAt!)}</span>
              <Link href={`/simulados/${e.id}/resultado`} className="text-cinza-900 hover:underline max-md:col-start-1">{e.title}</Link>
              <span className="font-titulo font-semibold text-xl max-md:col-start-2 max-md:row-start-1 max-md:row-span-2">{pct(e.correct ?? 0, e.total)}%</span>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
