import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { Breadcrumb, PageHeader } from "@/components/ui";
import { NewExamForm } from "./form";

export default async function NovoSimuladoPage({ searchParams }: { searchParams: Promise<{ tema?: string }> }) {
  await requireUser();
  const { tema } = await searchParams;
  const disciplines = await db.discipline.findMany({
    orderBy: { order: "asc" },
    include: {
      topics: {
        orderBy: { order: "asc" },
        include: { _count: { select: { questions: { where: { status: "PUBLICADA" } } } } },
      },
    },
  });
  const groups = disciplines
    .map((d) => ({
      id: d.id,
      name: d.name,
      topics: d.topics.filter((t) => t._count.questions > 0).map((t) => ({ id: t.id, name: t.name, count: t._count.questions })),
    }))
    .filter((d) => d.topics.length > 0);

  return (
    <>
      <Breadcrumb items={[{ href: "/simulados", label: "Simulados" }, { label: "Novo" }]} />
      <PageHeader light="Novo" bold="simulado" subtitle="Sem tempo limite. Você pode pausar e continuar depois." />
      <NewExamForm groups={groups} preselected={tema} />
    </>
  );
}
