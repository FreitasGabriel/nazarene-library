import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { Breadcrumb, PageHeader } from "@/components/ui";

export default async function DisciplinaPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();
  const discipline = await db.discipline.findUnique({
    where: { id },
    include: {
      topics: {
        orderBy: { order: "asc" },
        include: {
          materials: { orderBy: { order: "asc" }, select: { id: true, title: true } },
          _count: { select: { questions: { where: { status: "PUBLICADA" } } } },
        },
      },
    },
  });
  if (!discipline) notFound();
  const done = await db.readingProgress.findMany({ where: { userId: user.id }, select: { materialId: true } });
  const doneIds = new Set(done.map((d) => d.materialId));

  return (
    <>
      <Breadcrumb items={[{ href: "/disciplinas", label: "Disciplinas" }, { label: discipline.name }]} />
      <PageHeader light="" bold={discipline.name} subtitle={discipline.description ?? undefined} />
      <div className="flex flex-col gap-4">
        {discipline.topics.map((t) => (
          <section key={t.id} className="card p-6 flex flex-col gap-3">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <h2 className="text-lg font-bold">{t.name}</h2>
              {t._count.questions > 0 && (
                <Link href={`/simulados/novo?tema=${t.id}`} className="text-sm text-roxo-700 font-bold">
                  Praticar · {t._count.questions} questões
                </Link>
              )}
            </div>
            {t.materials.length === 0 ? (
              <p className="text-sm text-cinza-800">Sem materiais neste tema ainda.</p>
            ) : (
              <ul className="flex flex-col">
                {t.materials.map((m) => (
                  <li key={m.id} className="flex justify-between gap-3 py-2.5 border-b border-cinza-100 last:border-0">
                    <Link href={`/materiais/${m.id}`} className="text-[15px] text-cinza-900">{m.title}</Link>
                    {doneIds.has(m.id) && <span className="text-sm font-bold text-verde-900">Lido</span>}
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>
    </>
  );
}
