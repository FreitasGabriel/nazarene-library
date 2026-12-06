import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { EmptyState, PageHeader } from "@/components/ui";

export default async function SimuladosPage() {
  const user = await requireUser();
  const exams = await db.exam.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" } });
  const fmt = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short", year: "numeric" });

  return (
    <>
      <PageHeader light="Seus" bold="simulados" action={<Link href="/simulados/novo" className="btn btn-primary">Novo simulado</Link>} />
      {exams.length === 0 ? (
        <EmptyState text="Monte seu primeiro simulado escolhendo temas e quantidade de questões." href="/simulados/novo" cta="Novo simulado" />
      ) : (
        <ul className="card divide-y divide-cinza-100">
          {exams.map((e) => (
            <li key={e.id} className="flex flex-wrap items-center justify-between gap-3 px-6 py-4">
              <div className="flex flex-col">
                <span className="font-bold">{e.title}</span>
                <span className="text-sm text-cinza-800">{fmt.format(e.createdAt)} · {e.total} questões</span>
              </div>
              {e.finishedAt ? (
                <Link href={`/simulados/${e.id}/resultado`} className="text-roxo-700 font-bold text-[15px]">
                  {e.correct} de {e.total} · ver correção
                </Link>
              ) : (
                <Link href={`/simulados/${e.id}`} className="btn btn-outline">Continuar</Link>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
