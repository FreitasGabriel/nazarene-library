import Link from "next/link";
import { notFound } from "next/navigation";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { Breadcrumb } from "@/components/ui";
import { toggleRead } from "./actions";

/** Referências: uma por linha, no formato "Título | detalhe". */
function parseRefs(text: string | null) {
  return (text ?? "")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => {
      const [title, ...rest] = l.split("|");
      return { title: title.trim(), detail: rest.join("|").trim() };
    });
}

export default async function MaterialPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();
  const material = await db.material.findUnique({
    where: { id },
    include: {
      topic: {
        include: {
          discipline: true,
          materials: { orderBy: { order: "asc" }, select: { id: true, title: true } },
          _count: { select: { questions: { where: { status: "PUBLICADA" } } } },
        },
      },
    },
  });
  if (!material) notFound();

  const read = await db.readingProgress.findUnique({
    where: { userId_materialId: { userId: user.id, materialId: material.id } },
  });
  const siblings = material.topic.materials;
  const index = siblings.findIndex((m) => m.id === material.id);
  const next = siblings[index + 1];
  const refs = parseRefs(material.references);
  const minutes = Math.max(1, Math.round(material.content.split(/\s+/).length / 200));

  return (
    <article>
      <Breadcrumb
        items={[
          { href: "/disciplinas", label: "Disciplinas" },
          { href: `/disciplinas/${material.topic.disciplineId}`, label: material.topic.discipline.name },
          { label: material.topic.name },
        ]}
      />
      <p className="text-[15px] text-cinza-800 mb-3">
        Material {index + 1} de {siblings.length} · {minutes} min de leitura
      </p>
      <h1 className="text-4xl md:text-5xl font-black leading-tight mb-10 max-w-[18ch]">{material.title}</h1>

      <div className="flex flex-wrap gap-x-14 gap-y-8 items-start">
        <div className="prose-leitura flex-[999_1_480px] min-w-0 max-w-[66ch] text-[18px] md:text-[19px] leading-[1.75]">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>{material.content}</ReactMarkdown>
        </div>
        {refs.length > 0 && (
          <aside aria-label="Referências nas fontes" className="flex-[1_1_240px] flex flex-col gap-5">
            {refs.map((r, i) => (
              <div key={i} id={`r${i + 1}`} className="flex gap-3">
                <span className="font-bold text-roxo-700 text-[15px]">{i + 1}</span>
                <div className="flex flex-col gap-1">
                  <span className="text-[15px] font-bold">{r.title}</span>
                  {r.detail && <span className="text-sm text-cinza-800 leading-normal">{r.detail}</span>}
                </div>
              </div>
            ))}
          </aside>
        )}
      </div>

      <footer className="mt-14 pt-7 border-t border-cinza-200 flex flex-wrap gap-4 items-center justify-between">
        <div className="flex flex-wrap gap-3">
          <form action={toggleRead.bind(null, material.id)}>
            <button type="submit" className={`btn ${read ? "btn-outline" : "btn-primary"}`}>
              {read ? "Lido · desmarcar" : "Marcar como lido"}
            </button>
          </form>
          {material.topic._count.questions > 0 && (
            <Link href={`/simulados/novo?tema=${material.topicId}`} className="btn btn-outline">
              Praticar este tema · {material.topic._count.questions} questões
            </Link>
          )}
        </div>
        {next && (
          <Link href={`/materiais/${next.id}`} className="text-[15px] text-roxo-700 font-bold">
            Próximo: {next.title}
          </Link>
        )}
      </footer>
    </article>
  );
}
