import Link from "next/link";
import { db } from "@/lib/db";
import { plural } from "@/lib/titles";
import { EmptyState, PageHeader, TaggedBox } from "@/components/ui";
import { saveSource } from "../catalog-actions";

const KINDS: Record<string, string> = { manual: "Manual da Igreja", livro: "Livro", sermao: "Sermão", biblia: "Bíblia" };

export default async function AdminFontesPage() {
  const sources = await db.source.findMany({ orderBy: { title: "asc" }, include: { _count: { select: { excerpts: true } } } });
  return (
    <>
      <PageHeader light="Fontes de" bold="estudo" subtitle="Os trechos cadastrados aqui alimentam a geração de questões." />
      {sources.length === 0 ? (
        <EmptyState text="Nenhuma fonte cadastrada." />
      ) : (
        <ul className="border-t border-cinza-300">
          {sources.map((s) => (
            <li key={s.id} className="border-b border-cinza-200">
              <Link href={`/admin/fontes/${s.id}`} className="grid grid-cols-[1fr_auto] md:grid-cols-[1fr_240px_90px] items-center gap-x-4 min-h-15 py-3 no-underline text-cinza-900 hover:text-roxo-700">
                <span className="font-bold">{s.title}</span>
                <span className="text-cinza-800 max-md:row-start-2 max-md:text-[15px]">{s.author ?? KINDS[s.kind] ?? s.kind}</span>
                <span className="text-cinza-800 text-right max-md:text-[15px]">{plural(s._count.excerpts, "trecho", "trechos")}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <TaggedBox tag="Nova fonte" className="mt-14">
        <form action={saveSource} className="grid gap-4 xl:grid-cols-[1fr_200px_200px_auto] items-end">
          <div><label className="label" htmlFor="title">Título</label><input id="title" name="title" required className="field" placeholder="Manual da Igreja do Nazareno 2023–2027" /></div>
          <div><label className="label" htmlFor="author">Autor</label><input id="author" name="author" className="field" /></div>
          <div>
            <label className="label" htmlFor="kind">Tipo</label>
            <select id="kind" name="kind" className="field">
              {Object.entries(KINDS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </div>
          <button type="submit" className="btn btn-primary">Criar</button>
        </form>
      </TaggedBox>
    </>
  );
}
