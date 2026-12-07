import { db } from "@/lib/db";
import { plural } from "@/lib/titles";
import { PageHeader, SectionTitle, TaggedBox } from "@/components/ui";
import { deleteDiscipline, deleteTopic, saveDiscipline, saveTopic } from "../catalog-actions";

export default async function AdminDisciplinasPage() {
  const disciplines = await db.discipline.findMany({
    orderBy: { order: "asc" },
    include: { topics: { orderBy: { order: "asc" }, include: { _count: { select: { materials: true, questions: true } } } } },
  });

  return (
    <>
      <PageHeader light="Disciplinas" bold="e temas" />
      <div className="flex flex-col gap-14 md:mt-14">
        {disciplines.map((d, i) => (
          <TaggedBox key={d.id} tag={`Disciplina ${i + 1}`}>
            <form action={saveDiscipline} className="grid gap-4 items-end md:grid-cols-[1fr_90px] xl:grid-cols-[2fr_3fr_80px_auto]">
              <input type="hidden" name="id" value={d.id} />
              <div className="max-xl:md:col-span-2"><label className="label" htmlFor={`n-${d.id}`}>Disciplina</label><input id={`n-${d.id}`} name="name" defaultValue={d.name} className="field font-bold" /></div>
              <div><label className="label" htmlFor={`d-${d.id}`}>Descrição</label><input id={`d-${d.id}`} name="description" defaultValue={d.description ?? ""} className="field" /></div>
              <div><label className="label" htmlFor={`o-${d.id}`}>Ordem</label><input id={`o-${d.id}`} name="order" type="number" defaultValue={d.order} className="field" /></div>
              <button type="submit" aria-label={`Salvar disciplina ${d.name}`} className="btn btn-outline">Salvar</button>
            </form>

            <ul className="mt-7 border-t border-cinza-300">
              {d.topics.map((t) => (
                <li key={t.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3 border-b border-cinza-200">
                  <form id={`f-${t.id}`} action={saveTopic} className="flex gap-3 md:gap-4 flex-1 min-w-full md:min-w-80">
                    <input type="hidden" name="id" value={t.id} />
                    <input name="name" defaultValue={t.name} aria-label="Tema" className="field flex-1 min-w-0" />
                    <input name="order" type="number" defaultValue={t.order} aria-label={`Ordem de ${t.name}`} className="field w-18 shrink-0" />
                  </form>
                  <span className="text-[15px] text-cinza-800 max-md:flex-1 md:w-48">
                    {plural(t._count.materials, "material", "materiais")}, {plural(t._count.questions, "questão", "questões")}
                  </span>
                  <button type="submit" form={`f-${t.id}`} aria-label={`Salvar tema ${t.name}`} className="link font-bold text-[15px] min-h-11">Salvar</button>
                  <form action={deleteTopic.bind(null, t.id)}>
                    <button type="submit" className="link-perigo text-[15px] min-h-11" aria-label={`Excluir tema ${t.name}`}>Excluir</button>
                  </form>
                </li>
              ))}
            </ul>

            <form action={saveTopic} className="mt-7 grid gap-4 items-end grid-cols-[1fr_80px] md:grid-cols-[1fr_80px_auto]">
              <input type="hidden" name="disciplineId" value={d.id} />
              <div><label className="label" htmlFor={`nt-${d.id}`}>Novo tema</label><input id={`nt-${d.id}`} name="name" className="field" placeholder="Ex.: Graça preveniente" /></div>
              <div><label className="label" htmlFor={`nto-${d.id}`}>Ordem</label><input id={`nto-${d.id}`} name="order" type="number" defaultValue={d.topics.length + 1} className="field" /></div>
              <button type="submit" className="btn btn-primary max-md:col-span-2">Adicionar tema</button>
            </form>

            <form action={deleteDiscipline.bind(null, d.id)} className="mt-6">
              <button type="submit" className="link-perigo text-[15px]">Excluir disciplina e tudo dentro dela</button>
            </form>
          </TaggedBox>
        ))}

        <section aria-labelledby="nova" className="flex flex-col gap-6">
          <SectionTitle id="nova" light="Nova" bold="disciplina" />
          <form action={saveDiscipline} className="grid gap-4 items-end md:grid-cols-[2fr_3fr_80px_auto]">
            <div><label className="label" htmlFor="nd">Nome</label><input id="nd" name="name" required className="field" /></div>
            <div><label className="label" htmlFor="ndd">Descrição</label><input id="ndd" name="description" className="field" /></div>
            <div><label className="label" htmlFor="ndo">Ordem</label><input id="ndo" name="order" type="number" defaultValue={disciplines.length + 1} className="field" /></div>
            <button type="submit" className="btn btn-primary">Criar</button>
          </form>
        </section>
      </div>
    </>
  );
}
