import Link from "next/link";
import { db } from "@/lib/db";
import { EmptyState, Notice, PageHeader } from "@/components/ui";
import type { QuestionStatus } from "@prisma/client";

const LIMIT = 200;

const TABS: { status: QuestionStatus; label: string }[] = [
  { status: "RASCUNHO", label: "Rascunhos" },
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
      take: LIMIT,
    }),
    db.discipline.findMany({ orderBy: { order: "asc" }, include: { topics: { orderBy: { order: "asc" } } } }),
  ]);
  const countOf = (s: QuestionStatus) => counts.find((c) => c.status === s)?._count ?? 0;
  const truncated = !sp.tema && countOf(status) > questions.length;

  return (
    <>
      <PageHeader
        light="Banco de"
        bold="questões"
        action={
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link href="/admin/questoes/nova" className="btn btn-outline">Escrever questão</Link>
            <Link href="/admin/questoes/gerar" className="btn btn-primary">Gerar com IA</Link>
          </div>
        }
      />

      {sp.geradas && (
        <Notice>{sp.geradas === "1" ? "1 questão gerada. Revise antes de publicar." : `${sp.geradas} questões geradas. Revise cada uma antes de publicar.`}</Notice>
      )}

      <div className="flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between mb-8">
        <nav aria-label="Situação" className="flex max-sm:flex-col">
          {TABS.map((t) => (
            <Link
              key={t.status}
              href={`?status=${t.status}${sp.tema ? `&tema=${sp.tema}` : ""}`}
              aria-current={t.status === status ? "page" : undefined}
              className={`flex items-center min-h-[50px] px-5 text-[15px] no-underline border sm:[&+a]:-ml-px max-sm:[&+a]:-mt-px sm:first:rounded-l-controle sm:last:rounded-r-controle max-sm:first:rounded-t-controle max-sm:last:rounded-b-controle ${t.status === status ? "relative bg-cinza-800 border-cinza-800 font-bold text-white" : "border-cinza-300 text-cinza-900 hover:bg-papel"}`}
            >
              {t.label} ({countOf(t.status)})
            </Link>
          ))}
        </nav>
        <form className="flex gap-3">
          <input type="hidden" name="status" value={status} />
          <label htmlFor="tema" className="sr-only">Filtrar por tema</label>
          <select id="tema" name="tema" defaultValue={sp.tema ?? ""} className="field min-w-0 xl:w-65">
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

      {truncated && <Notice>Mostrando {questions.length} de {countOf(status)} questões. Filtre por tema para ver as demais.</Notice>}

      {questions.length === 0 ? (
        <EmptyState text="Nenhuma questão aqui." />
      ) : (
        <ul className="border-t border-cinza-300">
          {questions.map((q) => (
            <li key={q.id} className="border-b border-cinza-200">
              <Link href={`/admin/questoes/${q.id}`} className="group grid gap-x-8 gap-y-1 py-5 no-underline text-cinza-900 md:grid-cols-[1fr_130px_60px] md:items-center">
                <span className="flex flex-col gap-1 min-w-0">
                  <span className="text-[17px] leading-6 font-bold group-hover:text-roxo-700">{q.statement}</span>
                  <span className="text-[15px] leading-[22px] text-cinza-800">{q.topic.name}</span>
                </span>
                <span className="text-[15px] text-cinza-800">{q.code ? "Banco de questões" : q.origin === "IA" ? "Gerada pela IA" : "Escrita à mão"}</span>
                <span className="link text-[15px] md:text-right">{q.status === "RASCUNHO" ? "Revisar" : "Editar"}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
