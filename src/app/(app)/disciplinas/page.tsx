import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { EmptyState, PageHeader, ProgressBar } from "@/components/ui";

export default async function DisciplinasPage() {
  const user = await requireUser();
  const [disciplines, done] = await Promise.all([
    db.discipline.findMany({
      orderBy: { order: "asc" },
      include: { topics: { include: { materials: { select: { id: true } } } } },
    }),
    db.readingProgress.findMany({ where: { userId: user.id }, select: { materialId: true } }),
  ]);
  const doneIds = new Set(done.map((d) => d.materialId));

  return (
    <>
      <PageHeader light="Suas" bold="disciplinas" />
      {disciplines.length === 0 ? (
        <EmptyState text="Nenhuma disciplina cadastrada ainda." />
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {disciplines.map((d) => {
            const ids = d.topics.flatMap((t) => t.materials.map((m) => m.id));
            const read = ids.filter((id) => doneIds.has(id)).length;
            return (
              <li key={d.id}>
                <Link href={`/disciplinas/${d.id}`} className="card p-6 flex flex-col gap-3 no-underline text-cinza-900 hover:border-roxo-500 h-full">
                  <span className="text-xl font-bold">{d.name}</span>
                  {d.description && <span className="text-[15px] text-cinza-800">{d.description}</span>}
                  <span className="text-sm text-cinza-800">
                    {d.topics.length} temas · {read} de {ids.length} materiais lidos
                  </span>
                  <ProgressBar value={ids.length ? (read / ids.length) * 100 : 0} label={`Progresso em ${d.name}`} />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
