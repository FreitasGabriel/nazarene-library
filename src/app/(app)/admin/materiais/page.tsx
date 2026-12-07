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
      <PageHeader light="Materiais de" bold="leitura" action={<Link href="/admin/materiais/novo" className="btn btn-primary">Novo material</Link>} />
      {materials.length === 0 ? (
        <EmptyState text="Nenhum material ainda. Crie o primeiro a partir das fontes." href="/admin/materiais/novo" cta="Novo material" />
      ) : (
        <ul className="border-t border-cinza-300">
          {materials.map((m) => (
            <li key={m.id} className="border-b border-cinza-200">
              <Link href={`/admin/materiais/${m.id}`} className="grid gap-x-8 gap-y-1 lg:grid-cols-[3fr_2fr] lg:items-center min-h-15 py-3.5 no-underline text-cinza-900 hover:text-roxo-700">
                <span className="font-bold leading-6">{m.title}</span>
                <span className="text-[15px] leading-[22px] text-cinza-800">{m.topic.discipline.name}, {m.topic.name}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
