import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { plural, splitTitle } from "@/lib/titles";
import { Breadcrumb, PageHeader, TaggedBox } from "@/components/ui";
import { addExcerpts, deleteExcerpt, deleteSource, saveSource, updateExcerpt } from "../../catalog-actions";

export default async function AdminFontePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const source = await db.source.findUnique({
    where: { id },
    include: { excerpts: { orderBy: { createdAt: "asc" }, include: { _count: { select: { questions: true } } } } },
  });
  if (!source) notFound();
  const [light, bold] = splitTitle(source.title);

  return (
    <>
      <Breadcrumb items={[{ href: "/admin/fontes", label: "Fontes" }, { label: source.title }]} />
      <PageHeader light={light} bold={bold} subtitle={plural(source.excerpts.length, "trecho", "trechos")} />

      <section aria-label="Dados da fonte" className="mb-14">
        <form action={saveSource} className="grid gap-4 md:grid-cols-[2fr_1fr_auto] items-end">
          <input type="hidden" name="id" value={source.id} />
          <input type="hidden" name="kind" value={source.kind} />
          <div><label className="label" htmlFor="title">Título</label><input id="title" name="title" defaultValue={source.title} className="field" /></div>
          <div><label className="label" htmlFor="author">Autor</label><input id="author" name="author" defaultValue={source.author ?? ""} className="field" /></div>
          <button type="submit" className="btn btn-outline">Salvar</button>
        </form>
      </section>

      <TaggedBox tag="Adicionar trechos" className="mb-14 flex flex-col gap-8">
        <form action={addExcerpts.bind(null, source.id)} className="flex flex-col gap-3">
          <label className="label" htmlFor="bulk">Colar vários de uma vez</label>
          <p className="text-[15px] leading-[22px] text-cinza-800 -mt-3">Comece cada trecho com uma linha <code>## Referência</code> (ex.: <code>## Artigo VII. Graça Preveniente</code>) e cole o texto logo abaixo.</p>
          <textarea id="bulk" name="bulk" rows={8} className="field font-mono text-sm" />
          <button type="submit" className="btn btn-primary sm:self-start">Importar trechos</button>
        </form>
        <form action={addExcerpts.bind(null, source.id)} className="flex flex-col gap-4 pt-7 border-t border-cinza-200">
          <div><label className="label" htmlFor="reference">Ou um trecho: referência</label><input id="reference" name="reference" className="field" /></div>
          <div><label className="label" htmlFor="text">Texto</label><textarea id="text" name="text" rows={4} className="field" /></div>
          <button type="submit" className="btn btn-outline sm:self-start">Adicionar trecho</button>
        </form>
      </TaggedBox>

      <div className="border-t border-cinza-300 mb-10 empty:hidden">
        {source.excerpts.map((e) => (
          <details key={e.id} className="border-b border-cinza-200 py-4">
            <summary className="cursor-pointer font-bold">
              {e.reference} <span className="font-normal text-[15px] text-cinza-800 pl-2">{plural(e._count.questions, "questão gerada", "questões geradas")}</span>
            </summary>
            <form action={updateExcerpt} className="flex flex-col gap-3 mt-4">
              <input type="hidden" name="id" value={e.id} />
              <input name="reference" defaultValue={e.reference} className="field" aria-label="Referência" />
              <textarea name="text" defaultValue={e.text} rows={6} className="field" aria-label="Texto do trecho" />
              <div className="flex gap-3">
                <button type="submit" className="btn btn-outline">Salvar trecho</button>
              </div>
            </form>
            <form action={deleteExcerpt.bind(null, e.id)} className="mt-2">
              <button type="submit" className="link-perigo text-[15px]">Excluir trecho</button>
            </form>
          </details>
        ))}
      </div>

      <form action={deleteSource.bind(null, source.id)}>
        <button type="submit" className="link-perigo text-[15px]">Excluir fonte e todos os trechos</button>
      </form>
    </>
  );
}
