import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { plural } from "@/lib/titles";
import { EmptyState, PageHeader, ProgressBar, SectionTitle, TaggedBox, pct } from "@/components/ui";

export default async function SimuladosPage() {
  const user = await requireUser();
  const exams = await db.exam.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { answers: { where: { alternativeId: { not: null } } } } } },
  });
  const open = exams.filter((e) => !e.finishedAt);
  const finished = exams.filter((e) => e.finishedAt);
  const fmt = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "long" });

  return (
    <>
      <PageHeader light="Seus" bold="simulados" action={exams.length > 0 && <Link href="/simulados/novo" className="btn btn-primary">Novo simulado</Link>} />
      {exams.length === 0 && (
        <EmptyState text="Monte seu primeiro simulado escolhendo temas e quantidade de questões." href="/simulados/novo" cta="Novo simulado" />
      )}

      {open.length > 0 && (
        <TaggedBox tag="Em andamento" className="mb-14 md:mt-14">
          <ul className="flex flex-col gap-6">
            {open.map((e) => (
              <li key={e.id} className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between [&+li]:border-t [&+li]:border-cinza-200 [&+li]:pt-6">
                <div className="flex flex-col gap-3 min-w-0 flex-1">
                  <h2 className="font-titulo font-semibold text-[26px] leading-8">{e.title}</h2>
                  <div className="flex items-center gap-4">
                    <ProgressBar value={pct(e._count.answers, e.total)} label={`Respondidas em ${e.title}`} className="max-w-70" />
                    <span className="text-[15px] text-cinza-800 whitespace-nowrap"><strong>{e._count.answers} de {e.total}</strong> respondidas</span>
                  </div>
                </div>
                <Link href={`/simulados/${e.id}`} aria-label={`Continuar ${e.title}`} className="btn btn-outline">Continuar</Link>
              </li>
            ))}
          </ul>
        </TaggedBox>
      )}

      {finished.length > 0 && (
        <section aria-labelledby="concluidos">
          <SectionTitle id="concluidos" light="Simulados" bold="concluídos" />
          <ul>
            {finished.map((e) => (
              <li key={e.id} className="grid grid-cols-[1fr_auto] sm:grid-cols-[1fr_auto_120px] items-center gap-x-6 gap-y-1 py-4 border-b border-cinza-200">
                <div className="flex flex-col gap-0.5 min-w-0">
                  <span className="text-base leading-6 font-bold">{e.title}</span>
                  <span className="text-[15px] text-cinza-800">{fmt.format(e.finishedAt!)}, {plural(e.total, "questão", "questões")}</span>
                </div>
                <span className="font-titulo font-semibold text-2xl whitespace-nowrap">{e.correct} de {e.total}</span>
                <Link href={`/simulados/${e.id}/resultado`} aria-label={`Ver correção de ${e.title}`} className="link text-[15px] sm:text-right">Ver correção</Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
