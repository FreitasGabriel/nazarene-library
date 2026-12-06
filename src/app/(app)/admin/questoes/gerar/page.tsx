import { db } from "@/lib/db";
import { aiEnabled } from "@/lib/ai";
import { Breadcrumb, PageHeader } from "@/components/ui";
import { GenerateForm } from "./form";

export default async function GerarPage() {
  const [disciplines, sources] = await Promise.all([
    db.discipline.findMany({ orderBy: { order: "asc" }, include: { topics: { orderBy: { order: "asc" } } } }),
    db.source.findMany({ orderBy: { title: "asc" }, include: { excerpts: { orderBy: { createdAt: "asc" }, select: { id: true, reference: true } } } }),
  ]);
  return (
    <>
      <Breadcrumb items={[{ href: "/admin/questoes", label: "Banco de questões" }, { label: "Gerar com IA" }]} />
      <PageHeader light="Gerar questões" bold="com IA" subtitle="As questões entram como rascunho para você revisar." />
      {!aiEnabled() && (
        <p role="status" className="card p-4 mb-6 bg-vermelho-50 border-vermelho-700 text-vermelho-700 font-bold">
          A geração está desligada: defina ANTHROPIC_API_KEY no arquivo .env e reinicie o servidor.
        </p>
      )}
      <GenerateForm
        groups={disciplines.map((d) => ({ id: d.id, name: d.name, topics: d.topics.map((t) => ({ id: t.id, name: t.name })) }))}
        sources={sources.map((s) => ({ id: s.id, title: s.title, excerpts: s.excerpts }))}
      />
    </>
  );
}
