import { db } from "@/lib/db";
import { PageHeader } from "@/components/ui";
import { deleteDiscipline, deleteTopic, saveDiscipline, saveTopic } from "../catalog-actions";

export default async function AdminDisciplinasPage() {
  const disciplines = await db.discipline.findMany({
    orderBy: { order: "asc" },
    include: { topics: { orderBy: { order: "asc" }, include: { _count: { select: { materials: true, questions: true } } } } },
  });

  return (
    <>
      <PageHeader light="Disciplinas e" bold="temas" subtitle="Administração" />
      <div className="flex flex-col gap-6">
        {disciplines.map((d) => (
          <section key={d.id} className="card p-6 flex flex-col gap-5">
            <form action={saveDiscipline} className="grid gap-3 md:grid-cols-[1fr_2fr_90px_auto] items-end">
              <input type="hidden" name="id" value={d.id} />
              <div><label className="label" htmlFor={`n-${d.id}`}>Disciplina</label><input id={`n-${d.id}`} name="name" defaultValue={d.name} className="field font-bold" /></div>
              <div><label className="label" htmlFor={`d-${d.id}`}>Descrição</label><input id={`d-${d.id}`} name="description" defaultValue={d.description ?? ""} className="field" /></div>
              <div><label className="label" htmlFor={`o-${d.id}`}>Ordem</label><input id={`o-${d.id}`} name="order" type="number" defaultValue={d.order} className="field" /></div>
              <button type="submit" className="btn btn-outline">Salvar</button>
            </form>

            <div className="flex flex-col gap-2 pl-0 md:pl-6 border-l-0 md:border-l-2 border-cinza-100">
              {d.topics.map((t) => (
                <div key={t.id} className="flex flex-wrap items-end gap-3">
                  <form action={saveTopic} className="flex flex-wrap items-end gap-3 flex-1">
                    <input type="hidden" name="id" value={t.id} />
                    <div className="flex-1 min-w-48"><label className="sr-only" htmlFor={`t-${t.id}`}>Tema</label><input id={`t-${t.id}`} name="name" defaultValue={t.name} className="field" /></div>
                    <div className="w-20"><label className="sr-only" htmlFor={`to-${t.id}`}>Ordem</label><input id={`to-${t.id}`} name="order" type="number" defaultValue={t.order} className="field" /></div>
                    <button type="submit" className="btn btn-outline">Salvar</button>
                  </form>
                  <span className="text-sm text-cinza-800 pb-3">{t._count.materials} materiais · {t._count.questions} questões</span>
                  <form action={deleteTopic.bind(null, t.id)}>
                    <button type="submit" className="btn text-vermelho-700 px-2" aria-label={`Excluir tema ${t.name}`}>Excluir</button>
                  </form>
                </div>
              ))}
              <form action={saveTopic} className="flex flex-wrap items-end gap-3 pt-2">
                <input type="hidden" name="disciplineId" value={d.id} />
                <div className="flex-1 min-w-48"><label className="label" htmlFor={`nt-${d.id}`}>Novo tema</label><input id={`nt-${d.id}`} name="name" className="field" placeholder="Ex.: Graça preveniente" /></div>
                <div className="w-20"><label className="label" htmlFor={`nto-${d.id}`}>Ordem</label><input id={`nto-${d.id}`} name="order" type="number" defaultValue={d.topics.length + 1} className="field" /></div>
                <button type="submit" className="btn btn-primary">Adicionar tema</button>
              </form>
            </div>

            <form action={deleteDiscipline.bind(null, d.id)} className="self-end">
              <button type="submit" className="text-sm text-vermelho-700 underline cursor-pointer">Excluir disciplina e tudo dentro dela</button>
            </form>
          </section>
        ))}

        <section className="card p-6">
          <h2 className="text-lg font-bold mb-4">Nova disciplina</h2>
          <form action={saveDiscipline} className="grid gap-3 md:grid-cols-[1fr_2fr_90px_auto] items-end">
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
