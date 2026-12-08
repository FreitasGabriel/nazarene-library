import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { parseMaterial, parseTopic, plural, splitTitle } from "@/lib/titles";
import { disciplineTones } from "@/lib/tones";
import { Breadcrumb, Cover, ProgressBar, pct } from "@/components/ui";

export default async function DisciplinaPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();
  const [discipline, done, tones] = await Promise.all([
    db.discipline.findUnique({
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
    }),
    db.readingProgress.findMany({ where: { userId: user.id }, select: { materialId: true } }),
    disciplineTones(),
  ]);
  if (!discipline) notFound();
  const doneIds = new Set(done.map((d) => d.materialId));
  const ids = discipline.topics.flatMap((t) => t.materials.map((m) => m.id));
  const read = ids.filter((m) => doneIds.has(m)).length;
  const nextId = ids.find((m) => !doneIds.has(m));
  const [light, bold] = splitTitle(discipline.name);

  const status = (materialId: string) =>
    doneIds.has(materialId) ? (
      <span className="text-[15px] font-bold text-verde-900">Lido</span>
    ) : materialId === nextId ? (
      <span aria-hidden="true" className="text-[15px] font-bold text-roxo-700 underline">Ler</span>
    ) : null;

  return (
    <>
      <Breadcrumb items={[{ href: "/disciplinas", label: "Disciplinas" }, { label: discipline.name }]} />
      <header className="flex flex-col gap-6 sm:flex-row sm:items-center sm:gap-10 mb-12">
        <Cover label={discipline.topics.length === 1 ? "Tema" : "Temas"} number={String(discipline.topics.length)} tone={tones.get(discipline.id)} labelBelow />
        <div className="flex flex-col gap-3 min-w-0">
          <h1 className="font-titulo uppercase tracking-[0.03em] text-[32px] leading-[1.18] md:text-[42px]">
            {light && <span className="font-light">{light} </span>}
            <span className="inline-block font-semibold">{bold}</span>
          </h1>
          {discipline.description && <p className="text-[17px] leading-[26px] text-cinza-800">{discipline.description}</p>}
          {ids.length > 0 && (
            <div className="flex items-center gap-4 pt-2">
              <ProgressBar value={pct(read, ids.length)} label={`Progresso em ${discipline.name}`} className="max-w-70" />
              <span className="text-[15px] text-cinza-800 whitespace-nowrap"><strong>{read} de {ids.length}</strong> materiais lidos</span>
            </div>
          )}
        </div>
      </header>

      <ul className="border-t-3 border-cinza-800">
        {discipline.topics.map((t) => {
          const topic = parseTopic(t);
          const only = t.materials.length === 1 ? t.materials[0] : undefined;
          // Um único material com o mesmo nome do tema ocupa a própria linha do tema.
          const merged = only && parseMaterial(only.title, t).title.toLowerCase() === topic.name.toLowerCase() ? only : undefined;
          const highlight = merged && merged.id === nextId;
          return (
            <li key={t.id} className={`grid grid-cols-[52px_1fr] md:grid-cols-[80px_1fr] border-b border-cinza-200 py-5 ${highlight ? "rounded-controle bg-roxo-50 -mx-4 px-4" : ""}`}>
              <span className="font-titulo font-semibold text-xl leading-6 text-roxo-700">{topic.number}</span>
              <div className="flex flex-col gap-2 min-w-0">
                <div className="flex flex-wrap items-baseline gap-x-6 gap-y-2">
                  <h2 className={`flex-1 min-w-40 text-[17px] leading-6 ${highlight || !merged ? "font-bold" : ""}`}>
                    {merged ? <Link href={`/materiais/${merged.id}`} className="text-cinza-900 no-underline hover:underline">{topic.name}</Link> : topic.name}
                  </h2>
                  {t._count.questions > 0 && (
                    <Link href={`/simulados/novo?tema=${t.id}`} className="link text-[15px] max-md:order-last max-md:w-full">
                      Praticar {plural(t._count.questions, "questão", "questões")}
                    </Link>
                  )}
                  <span className={`w-10 text-right ${merged ? "" : "max-md:hidden"}`}>{merged && status(merged.id)}</span>
                </div>
                {t.materials.length === 0 && <p className="text-[15px] text-cinza-800">Sem materiais neste tema ainda.</p>}
                {!merged && t.materials.length > 0 && (
                  <ul className="flex flex-col">
                    {t.materials.map((m) => (
                      <li key={m.id} className={`flex items-baseline justify-between gap-4 py-1.5 ${m.id === nextId ? "rounded-controle bg-roxo-50 -mx-3 px-3" : ""}`}>
                        <Link href={`/materiais/${m.id}`} className={`text-base leading-6 text-cinza-900 no-underline hover:underline ${m.id === nextId ? "font-bold" : ""}`}>{m.title}</Link>
                        {status(m.id)}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}
