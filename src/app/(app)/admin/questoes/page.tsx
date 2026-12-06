import Link from "next/link";
import { db } from "@/lib/db";
import { PageHeader } from "@/components/ui";
import type { QuestionStatus } from "@prisma/client";

const TABS: { status: QuestionStatus; label: string }[] = [
  { status: "RASCUNHO", label: "Para revisar" },
  { status: "PUBLICADA", label: "Publicadas" },
  { status: "DESCARTADA", label: "Descartadas" },
];

export default async function AdminQuestoesPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; tema?: string; geradas?: string }>;
}) {
  const sp = await searchParams;
  const status = (TABS.find((t) => t.status === sp.status)?.status ?? "RASCUNHO") as QuestionStatus;
  const [counts, questions, disciplines] = await Promise.all([
    db.question.groupBy({ by: ["status"], _count: true }),
    db.question.findMany({
      where: { status, ...(sp.tema ? { topicId: sp.tema } : {}) },
      orderBy: { createdAt: status === "RASCUNHO" ? "asc" : "desc" },
      include: { topic: true },
      take: 200,
    }),
    db.discipline.findMany({ orderBy: { order: "asc" }, include: { topics: { orderBy: { order: "asc" } } } }),
  ]);
  const countOf = (s: QuestionStatus) => counts.find((c) => c.status === s)?._count ?? 0;

  return (
    <>
      <PageHeader
        light="Banco de"
        bold="questões"
        subtitle="Administração"
        action={
          <div className="flex flex-wrap gap-3">
            <Link href="/admin/questoes/nova" className="btn btn-outline">Escrever questão</Link>
            <Link href="/admin/questoes/gerar" className="btn btn-primary">Gerar questões com IA</Link>
          </div>
        }
      />

      {sp.geradas && (
        <p role="status" className="card p-4 mb-6 border-azul-500 bg-azul-50 text-azul-900 font-bold">
          {sp.geradas} questões geradas. Revise cada uma antes de publicar.
        </p>
      )}

      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-cinza-200 mb-6">
        <nav aria-label="Situação" className="flex gap-1">
          {TABS.map((t) => (
            <Link
              key={t.status}
              href={`?status=${t.status}${sp.tema ? `&tema=${sp.tema}` : ""}`}
              aria-current={t.status === status ? "page" : undefined}
              className={`px-4 py-3 text-[15px] border-b-3 no-underline ${t.status === status ? "border-roxo-700 font-bold text-roxo-900" : "border-transparent text-cinza-800"}`}
            >
              {t.label} · {countOf(t.status)}
            </Link>
          ))}
        </nav>
        <form className="flex gap-2 pb-2">
          <input type="hidden" name="status" value={status} />
          <label htmlFor="tema" className="sr-only">Filtrar por tema</label>
          <select id="tema" name="tema" defaultValue={sp.tema ?? ""} className="field w-auto">
            <option value="">Todos os temas</option>
            {disciplines.map((d) => (
              <optgroup key={d.id} label={d.name}>
                {d.topics.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </optgroup>
            ))}
          </select>
          <button type="submit" className="btn btn-outline">Filtrar</button>
        </form>
      </div>

      {questions.length === 0 ? (
        <p className="card p-6 text-cinza-800">Nenhuma questão aqui.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {questions.map((q) => (
            <li key={q.id}>
              <Link href={`/admin/questoes/${q.id}`} className="card px-5 py-4 flex flex-col gap-1 no-underline text-cinza-900 hover:border-roxo-500">
                <span className="text-sm text-cinza-800">{q.topic.name} · {q.origin === "IA" ? "gerada pela IA" : "escrita à mão"}</span>
                <span className="font-bold leading-snug">{q.statement}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
