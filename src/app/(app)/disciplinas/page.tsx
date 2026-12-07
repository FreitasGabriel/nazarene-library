import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { plural } from "@/lib/titles";
import { disciplineTones } from "@/lib/tones";
import { Cover, EmptyState, PageHeader, ProgressBar, TaggedBox, pct } from "@/components/ui";

export default async function DisciplinasPage() {
  const user = await requireUser();
  const [disciplines, done, tones] = await Promise.all([
    db.discipline.findMany({
      orderBy: { order: "asc" },
      include: { topics: { include: { materials: { select: { id: true } } } } },
    }),
    db.readingProgress.findMany({ where: { userId: user.id }, select: { materialId: true } }),
    disciplineTones(),
  ]);
  const doneIds = new Set(done.map((d) => d.materialId));
  const withMaterials = disciplines.filter((d) => tones.has(d.id));
  const empty = disciplines.filter((d) => !tones.has(d.id));

  return (
    <>
      <PageHeader light="Suas" bold="disciplinas" />
      {disciplines.length === 0 && <EmptyState text="Nenhuma disciplina cadastrada ainda." />}
      {withMaterials.length > 0 && (
        <ul className="grid gap-x-12 gap-y-12 sm:grid-cols-2 xl:grid-cols-3 mb-16 md:mt-14">
          {withMaterials.map((d) => {
            const ids = d.topics.flatMap((t) => t.materials.map((m) => m.id));
            const read = ids.filter((id) => doneIds.has(id)).length;
            return (
              <li key={d.id}>
                <Link href={`/disciplinas/${d.id}`} className="group h-full flex flex-col gap-5 no-underline text-cinza-900">
                  <Cover label={d.topics.length === 1 ? "Tema" : "Temas"} number={String(d.topics.length)} tone={tones.get(d.id)} size="wide" labelBelow />
                  <div className="flex flex-col gap-1">
                    <h2 className="font-titulo font-semibold text-2xl leading-[30px] group-hover:text-roxo-700">{d.name}</h2>
                    {d.description && <p className="text-base leading-[25px] text-cinza-800">{d.description}</p>}
                  </div>
                  <div className="mt-auto flex flex-col gap-2">
                    <p className="text-[15px] text-cinza-800"><strong>{read} de {ids.length}</strong> materiais lidos</p>
                    <ProgressBar value={pct(read, ids.length)} label={`Progresso em ${d.name}`} />
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      {empty.length > 0 && (
        <TaggedBox tag="Ainda sem materiais">
          <ul>
            {empty.map((d) => (
              <li key={d.id} className="border-b border-cinza-200 last:border-0">
                <Link href={`/disciplinas/${d.id}`} className="flex items-center justify-between gap-4 min-h-14 py-3 no-underline text-cinza-900 hover:text-roxo-700">
                  <span className="font-bold">{d.name}</span>
                  <span className="text-[15px] text-cinza-800 whitespace-nowrap">{plural(d.topics.length, "tema", "temas")}</span>
                </Link>
              </li>
            ))}
          </ul>
        </TaggedBox>
      )}
    </>
  );
}
