import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { topicStats } from "@/lib/stats";
import { EmptyState, PageHeader, pct } from "@/components/ui";

export default async function HomePage() {
  const user = await requireUser();
  const firstName = user.name.split(" ")[0];

  const [materials, done, stats, exams] = await Promise.all([
    db.material.findMany({
      orderBy: [{ topic: { discipline: { order: "asc" } } }, { topic: { order: "asc" } }, { order: "asc" }],
      include: { topic: { include: { discipline: true } } },
    }),
    db.readingProgress.findMany({ where: { userId: user.id }, select: { materialId: true } }),
    topicStats(user.id),
    db.exam.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 5 }),
  ]);

  const doneIds = new Set(done.map((d) => d.materialId));
  const next = materials.find((m) => !doneIds.has(m.id));
  const unfinished = exams.find((e) => !e.finishedAt);
  const today = new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "numeric", month: "long" }).format(new Date());

  return (
    <>
      <PageHeader
        subtitle={today.charAt(0).toUpperCase() + today.slice(1)}
        light="Bom estudo,"
        bold={firstName}
        action={<Link href="/simulados/novo" className="btn btn-primary">Novo simulado</Link>}
      />

      <div className="flex flex-col gap-6">
        {unfinished && (
          <div className="card p-5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-[15px]">Você tem um simulado em andamento: <strong>{unfinished.title}</strong></p>
            <Link href={`/simulados/${unfinished.id}`} className="btn btn-outline">Continuar simulado</Link>
          </div>
        )}

        <section aria-labelledby="continuar" className="card overflow-hidden">
          <div className="h-1.5 brand-gradient" />
          <div className="p-6 md:p-8 flex flex-col gap-3">
            <h2 id="continuar" className="text-[15px] font-bold text-cinza-800">
              {doneIds.size > 0 ? "Continue de onde parou" : "Comece por aqui"}
            </h2>
            {next ? (
              <>
                <p className="text-sm text-cinza-800">
                  {next.topic.discipline.name} › {next.topic.name}
                </p>
                <p className="text-2xl md:text-3xl font-bold leading-tight">{next.title}</p>
                <p className="text-sm text-cinza-800">
                  {doneIds.size} de {materials.length} materiais lidos
                </p>
                <Link href={`/materiais/${next.id}`} className="btn btn-outline self-start mt-2">
                  Ler agora
                </Link>
              </>
            ) : (
              <p className="text-[15px] text-cinza-800">
                {materials.length === 0
                  ? "Ainda não há materiais de leitura cadastrados."
                  : "Você leu todos os materiais disponíveis."}
              </p>
            )}
          </div>
        </section>

        <div className="grid gap-6 md:grid-cols-2">
          <section aria-labelledby="temas" className="card p-6 flex flex-col gap-4">
            <div className="flex items-baseline justify-between">
              <h2 id="temas" className="text-lg font-bold">Acertos por tema</h2>
              <Link href="/estatisticas" className="text-sm text-roxo-700">Ver estatísticas</Link>
            </div>
            {stats.length === 0 ? (
              <p className="text-[15px] text-cinza-800">Faça um simulado para ver seu desempenho por tema.</p>
            ) : (
              stats.slice(0, 6).map((s) => {
                const p = pct(s.correct, s.total);
                return (
                  <div key={s.topicId} className="flex flex-col gap-1.5">
                    <div className="flex justify-between text-[15px]">
                      <span>{s.topic}</span>
                      <span className="font-bold">{p}%</span>
                    </div>
                    <div className="h-2 rounded bg-cinza-100 overflow-hidden">
                      <div className={`h-full ${p < 60 ? "bg-laranja-600" : "brand-gradient"}`} style={{ width: `${p}%` }} />
                    </div>
                  </div>
                );
              })
            )}
            {stats.length > 0 && (
              <p className="text-sm text-cinza-800">Temas abaixo de 60% aparecem em laranja.</p>
            )}
          </section>

          <section aria-labelledby="recentes" className="card p-6 flex flex-col gap-3">
            <h2 id="recentes" className="text-lg font-bold">Simulados recentes</h2>
            {exams.length === 0 ? (
              <EmptyState text="Nenhum simulado ainda." href="/simulados/novo" cta="Fazer o primeiro" />
            ) : (
              <ul className="flex flex-col">
                {exams.map((e) => (
                  <li key={e.id} className="flex justify-between gap-3 py-3 border-b border-cinza-100 last:border-0">
                    <Link href={e.finishedAt ? `/simulados/${e.id}/resultado` : `/simulados/${e.id}`} className="text-[15px] text-cinza-900">
                      {e.title}
                    </Link>
                    <span className="text-sm text-cinza-800 whitespace-nowrap">
                      {e.finishedAt ? `${e.correct} de ${e.total}` : "Em andamento"}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </>
  );
}
