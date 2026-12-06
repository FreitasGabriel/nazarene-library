import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { Breadcrumb, PageHeader } from "@/components/ui";
import { deleteQuestion } from "../actions";
import { QuestionForm } from "./form";

export default async function AdminQuestaoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const isNew = id === "nova";
  const question = isNew
    ? null
    : await db.question.findUnique({
        where: { id },
        include: { alternatives: { orderBy: { order: "asc" } }, excerpt: { include: { source: true } } },
      });
  if (!isNew && !question) notFound();
  const disciplines = await db.discipline.findMany({ orderBy: { order: "asc" }, include: { topics: { orderBy: { order: "asc" } } } });
  const groups = disciplines.map((d) => ({ id: d.id, name: d.name, topics: d.topics.map((t) => ({ id: t.id, name: t.name })) }));
  const label = question?.status === "RASCUNHO" ? "Revisar" : isNew ? "Nova" : "Editar";

  return (
    <>
      <Breadcrumb items={[{ href: "/admin/questoes", label: "Banco de questões" }, { label: isNew ? "Nova" : "Questão" }]} />
      <PageHeader light={label} bold="questão" subtitle={question?.origin === "IA" ? "Gerada pela IA" : undefined} />
      <QuestionForm
        groups={groups}
        question={question ?? undefined}
        excerpt={question?.excerpt ? { reference: `${question.excerpt.source.title}, ${question.excerpt.reference}`, text: question.excerpt.text } : undefined}
      />
      {question?.status === "DESCARTADA" && (
        <form action={deleteQuestion.bind(null, question.id)} className="mt-6">
          <button type="submit" className="text-sm text-vermelho-700 underline cursor-pointer">Excluir definitivamente</button>
        </form>
      )}
    </>
  );
}
