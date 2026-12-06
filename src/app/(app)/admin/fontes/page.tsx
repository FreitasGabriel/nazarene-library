import Link from "next/link";
import { db } from "@/lib/db";
import { PageHeader } from "@/components/ui";
import { saveSource } from "../catalog-actions";

export default async function AdminFontesPage() {
  const sources = await db.source.findMany({ orderBy: { title: "asc" }, include: { _count: { select: { excerpts: true } } } });
  return (
    <>
      <PageHeader light="Fontes de" bold="estudo" subtitle="Administração · os trechos cadastrados alimentam a geração de questões" />
      <ul className="card divide-y divide-cinza-100 mb-8">
        {sources.length === 0 && <li className="px-6 py-4 text-cinza-800">Nenhuma fonte cadastrada.</li>}
        {sources.map((s) => (
          <li key={s.id} className="px-6 py-4 flex flex-wrap justify-between gap-3">
            <Link href={`/admin/fontes/${s.id}`} className="font-bold text-cinza-900">{s.title}</Link>
            <span className="text-sm text-cinza-800">{s.author ?? s.kind} · {s._count.excerpts} trechos</span>
          </li>
        ))}
      </ul>
      <section className="card p-6">
        <h2 className="text-lg font-bold mb-4">Nova fonte</h2>
        <form action={saveSource} className="grid gap-3 md:grid-cols-[2fr_1fr_1fr_auto] items-end">
          <div><label className="label" htmlFor="title">Título</label><input id="title" name="title" required className="field" placeholder="Manual da Igreja do Nazareno 2023–2027" /></div>
          <div><label className="label" htmlFor="author">Autor</label><input id="author" name="author" className="field" /></div>
          <div>
            <label className="label" htmlFor="kind">Tipo</label>
            <select id="kind" name="kind" className="field">
              <option value="manual">Manual da Igreja</option>
              <option value="livro">Livro</option>
              <option value="sermao">Sermão</option>
              <option value="biblia">Bíblia</option>
            </select>
          </div>
          <button type="submit" className="btn btn-primary">Criar</button>
        </form>
      </section>
    </>
  );
}
