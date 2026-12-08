import Link from "next/link";
import { notFound } from "next/navigation";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { parseMaterial, plural, readingMinutes, splitTitle } from "@/lib/titles";
import { disciplineTones } from "@/lib/tones";
import { Breadcrumb, Cover, TaggedBox } from "@/components/ui";
import { ManualRef, ManualRefsProvider } from "@/components/manual-ref";
import { PlanAction } from "@/components/plan-item";
import { manualExcerptsFor } from "@/lib/manual";
import { getPlan } from "@/lib/plan";
import { splitManualRefs } from "@/lib/manual-refs";
import { remarkManualRefs } from "@/lib/remark-manual-refs";
import { toggleRead } from "./actions";

/** Texto simples com as referências ao Manual clicáveis. */
function WithManualRefs({ text }: { text: string }) {
  return splitManualRefs(text).map((s, i) =>
    typeof s === "string" ? s : <ManualRef key={i} spec={s.spec} label={s.label} />,
  );
}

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
          _count: { select: { questions: { where: { status: "PUBLICADA" } } } },
        },
      },
    },
  });
  if (!material) notFound();

  const [read, tones, siblings, plan] = await Promise.all([
    db.readingProgress.findUnique({ where: { userId_materialId: { userId: user.id, materialId: material.id } } }),
    disciplineTones(),
    db.material.findMany({
      where: { topic: { disciplineId: material.topic.disciplineId } },
      orderBy: [{ topic: { order: "asc" } }, { order: "asc" }],
      select: { id: true, title: true, topic: { select: { name: true, order: true } } },
    }),
    getPlan(user.id),
  ]);
  const next = siblings[siblings.findIndex((m) => m.id === material.id) + 1];
  // Depois da leitura, o próximo passo do plano são as questões deste material.
  const planItem = plan?.items.find((i) => i.material?.id === material.id && i.step === "questoes");
  const refs = parseRefs(material.references);
  const info = parseMaterial(material.title, material.topic);
  const [light, bold] = splitTitle(info.title);
  const questions = material.topic._count.questions;
  const excerpts = manualExcerptsFor(material.content, material.references);

  return (
    <ManualRefsProvider excerpts={excerpts}>
    <article>
      <Breadcrumb
        items={[
          { href: "/disciplinas", label: "Disciplinas" },
          { href: `/disciplinas/${material.topic.disciplineId}`, label: material.topic.discipline.name },
          { label: material.topic.name },
        ]}
      />
      <header className="flex flex-col gap-7 sm:flex-row sm:items-center sm:gap-10 mb-12">
        <Cover label={info.label} number={info.number} tone={tones.get(material.topic.disciplineId)} />
        <div className="flex flex-col gap-3 min-w-0">
          <h1 className="font-titulo text-[34px] leading-[42px] md:text-[44px] md:leading-[54px] max-w-[22ch]">
            {light && <span className="font-light">{light} </span>}
            <span className="inline-block font-semibold">{bold}</span>
          </h1>
          <p className="text-base text-cinza-800">{info.kicker}, {readingMinutes(material.content)} min de leitura</p>
        </div>
      </header>

      <div className="grid gap-14 items-start xl:grid-cols-[minmax(0,1fr)_312px] xl:gap-20">
        <div className="prose-leitura min-w-0 max-w-[68ch] text-[18px] md:text-[19px] leading-[1.75]">
          <ReactMarkdown
            remarkPlugins={[remarkGfm, remarkManualRefs]}
            components={{
              h2: ({ children }) => <h2><span>{children}</span></h2>,
              span: ({ node, children, ...props }) => {
                const spec = node?.properties?.dataManualRef;
                return typeof spec === "string" ? <ManualRef spec={spec} label={String(children)} /> : <span {...props}>{children}</span>;
              },
            }}
          >
            {material.content}
          </ReactMarkdown>
        </div>
        {refs.length > 0 && (
          <TaggedBox as="aside" tag="Referências" className="max-w-[68ch]">
            <ol className="flex flex-col gap-6">
              {refs.map((r, i) => (
                <li key={i} id={`r${i + 1}`} className="flex gap-3">
                  <span className="w-5 shrink-0 font-titulo font-semibold text-lg leading-6 text-roxo-700">{i + 1}</span>
                  <div className="flex flex-col gap-1 min-w-0">
                    <span className="text-base leading-6 font-bold"><WithManualRefs text={r.title} /></span>
                    {r.detail && <span className="text-[15px] leading-[22px] text-cinza-800"><WithManualRefs text={r.detail} /></span>}
                  </div>
                </li>
              ))}
            </ol>
          </TaggedBox>
        )}
      </div>

      <footer className="mt-14 pt-8 border-t border-cinza-300 flex flex-col gap-8 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:gap-4">
          <form action={toggleRead.bind(null, material.id)}>
            <button type="submit" className={`btn w-full ${read ? "btn-outline" : "btn-primary"}`}>
              {read ? "Lido (desmarcar)" : "Marcar como lido"}
            </button>
          </form>
          {planItem && <PlanAction item={planItem} className="btn btn-primary" />}
          {questions > 0 && !planItem && (
            <Link href={`/simulados/novo?tema=${material.topicId}`} className="btn btn-outline">
              Praticar este tema ({plural(questions, "questão", "questões")})
            </Link>
          )}
        </div>
        {next && (
          <Link href={`/materiais/${next.id}`} className="group flex flex-col gap-0.5 no-underline md:text-right md:max-w-[320px]">
            <span className="text-[15px] text-cinza-800">Próximo estudo</span>
            <span className="font-titulo font-semibold text-xl leading-[26px] text-roxo-700 group-hover:underline">{parseMaterial(next.title, next.topic).short}</span>
          </Link>
        )}
      </footer>
    </article>
    </ManualRefsProvider>
  );
}
