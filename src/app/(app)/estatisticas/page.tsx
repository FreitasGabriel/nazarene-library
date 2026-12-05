import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { topicStats } from "@/lib/stats";
import { EmptyState, PageHeader, pct } from "@/components/ui";

export default async function EstatisticasPage() {
  const user = await requireUser();
  const [stats, exams] = await Promise.all([
    topicStats(user.id),
    db.exam.findMany({ where: { userId: user.id, finishedAt: { not: null } }, orderBy: { finishedAt: "asc" } }),
  ]);
  const totalCorrect = stats.reduce((s, t) => s + t.correct, 0);
  const totalAnswered = stats.reduce((s, t) => s + t.total, 0);
  const fmt = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short" });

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
      <div className="grid gap-4 grid-cols-[repeat(auto-fit,minmax(180px,1fr))] mb-8">
        <div className="card p-5"><p className="text-sm text-cinza-800">Acerto geral</p><p className="text-3xl font-black">{pct(totalCorrect, totalAnswered)}%</p></div>
        <div className="card p-5"><p className="text-sm text-cinza-800">Questões respondidas</p><p className="text-3xl font-black">{totalAnswered}</p></div>
        <div className="card p-5"><p className="text-sm text-cinza-800">Simulados concluídos</p><p className="text-3xl font-black">{exams.length}</p></div>
      </div>

      <section aria-labelledby="tema" className="card p-6 mb-8">
        <h2 id="tema" className="text-lg font-bold mb-4">Acertos por tema</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-[15px]">
            <thead>
              <tr className="text-left text-sm text-cinza-800 border-b border-cinza-200">
                <th scope="col" className="py-2 pr-4 font-bold">Tema</th>
                <th scope="col" className="py-2 pr-4 font-bold">Disciplina</th>
                <th scope="col" className="py-2 pr-4 font-bold text-right">Acertos</th>
                <th scope="col" className="py-2 font-bold w-1/3">%</th>
              </tr>
            </thead>
            <tbody>
              {stats.map((s) => {
                const p = pct(s.correct, s.total);
                return (
                  <tr key={s.topicId} className="border-b border-cinza-100 last:border-0">
                    <td className="py-3 pr-4">{s.topic}</td>
                    <td className="py-3 pr-4 text-cinza-800">{s.discipline}</td>
                    <td className="py-3 pr-4 text-right whitespace-nowrap">{s.correct} de {s.total}</td>
                    <td className="py-3">
                      <div className="flex items-center gap-3">
                        <div className="h-2 flex-1 rounded bg-cinza-100 overflow-hidden">
                          <div className={`h-full ${p < 60 ? "bg-laranja-600" : "brand-gradient"}`} style={{ width: `${p}%` }} />
                        </div>
                        <span className="font-bold w-10 text-right">{p}%</span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="hist" className="card p-6">
        <h2 id="hist" className="text-lg font-bold mb-4">Histórico de notas</h2>
        <ol className="flex flex-col">
          {exams.map((e) => (
            <li key={e.id} className="flex justify-between gap-3 py-2.5 border-b border-cinza-100 last:border-0">
              <span>{fmt.format(e.finishedAt!)} · {e.title}</span>
              <span className="font-bold">{pct(e.correct ?? 0, e.total)}%</span>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
