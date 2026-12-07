import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { Breadcrumb, PageHeader } from "@/components/ui";
import { deleteMaterial, saveMaterial } from "../../catalog-actions";

export default async function AdminMaterialPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const isNew = id === "novo";
  const material = isNew ? null : await db.material.findUnique({ where: { id } });
  if (!isNew && !material) notFound();
  const disciplines = await db.discipline.findMany({ orderBy: { order: "asc" }, include: { topics: { orderBy: { order: "asc" } } } });

  return (
    <>
      <Breadcrumb items={[{ href: "/admin/materiais", label: "Materiais" }, { label: isNew ? "Novo" : material!.title }]} />
      <PageHeader light={isNew ? "Novo" : "Editar"} bold="material" />
      <form action={saveMaterial} className="flex flex-col gap-8">
        {material && <input type="hidden" name="id" value={material.id} />}
        <div className="grid gap-6 md:grid-cols-[2fr_1fr_100px]">
          <div><label className="label" htmlFor="title">Título</label><input id="title" name="title" required defaultValue={material?.title} className="field" /></div>
          <div>
            <label className="label" htmlFor="topicId">Tema</label>
            <select id="topicId" name="topicId" required defaultValue={material?.topicId} className="field">
              {disciplines.map((d) => (
                <optgroup key={d.id} label={d.name}>
                  {d.topics.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                </optgroup>
              ))}
            </select>
          </div>
          <div><label className="label" htmlFor="order">Ordem</label><input id="order" name="order" type="number" defaultValue={material?.order ?? 1} className="field" /></div>
        </div>
        <div>
          <label className="label" htmlFor="content">Texto (Markdown)</label>
          <p className="text-[15px] leading-[22px] text-cinza-800 mb-3">Marque as referências da margem com números sobrescritos (¹ ² ³). Subtítulos com <code>##</code>, citações com <code>&gt;</code>.</p>
          <textarea id="content" name="content" required rows={18} defaultValue={material?.content} className="field font-mono text-sm leading-relaxed" />
        </div>
        <div>
          <label className="label" htmlFor="references">Referências na margem</label>
          <p className="text-[15px] leading-[22px] text-cinza-800 mb-3">Uma por linha, na ordem dos números: <code>Artigos de Fé, VII | Graça Preveniente</code></p>
          <textarea id="references" name="references" rows={5} defaultValue={material?.references ?? ""} className="field text-sm" />
        </div>
        <button type="submit" className="btn btn-primary sm:self-start">Salvar material</button>
      </form>
      {material && (
        <form action={deleteMaterial.bind(null, material.id)} className="mt-6">
          <button type="submit" className="link-perigo text-[15px]">Excluir material</button>
        </form>
      )}
    </>
  );
}
