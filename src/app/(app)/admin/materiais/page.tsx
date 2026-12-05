import Link from "next/link";
import { db } from "@/lib/db";
import { EmptyState, PageHeader } from "@/components/ui";

export default async function AdminMateriaisPage() {
  const materials = await db.material.findMany({
    orderBy: [{ topic: { discipline: { order: "asc" } } }, { topic: { order: "asc" } }, { order: "asc" }],
    include: { topic: { include: { discipline: true } } },
  });
  return (
    <>
      <PageHeader light="Materiais de" bold="leitura" subtitle="Administração" action={<Link href="/admin/materiais/novo" className="btn btn-primary">Novo material</Link>} />
      {materials.length === 0 ? (
        <EmptyState text="Nenhum material ainda. Crie o primeiro a partir das fontes." href="/admin/materiais/novo" cta="Novo material" />
      ) : (
        <ul className="card divide-y divide-cinza-100">
          {materials.map((m) => (
            <li key={m.id} className="px-6 py-4 flex flex-wrap justify-between gap-3">
              <Link href={`/admin/materiais/${m.id}`} className="font-bold text-cinza-900">{m.title}</Link>
              <span className="text-sm text-cinza-800">{m.topic.discipline.name} › {m.topic.name}</span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
