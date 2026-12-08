import Image from "next/image";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { hasBrandFiles } from "@/lib/brand";
import { db } from "@/lib/db";
import { getPlan } from "@/lib/plan";
import { topicStats } from "@/lib/stats";
import { parseMaterial, parseTopic, readingMinutes, splitTitle } from "@/lib/titles";
import { disciplineTones } from "@/lib/tones";
import { PlanToday } from "@/components/plan-today";
import { Cover, EmptyState, PageHeader, ProgressBar, ScoreBar, SectionTitle, pct } from "@/components/ui";

export default async function HomePage() {
  const user = await requireUser();
  const firstName = user.name.split(" ")[0];

  const [materials, done, stats, exams, tones, plan] = await Promise.all([
    db.material.findMany({
      orderBy: [{ topic: { discipline: { order: "asc" } } }, { topic: { order: "asc" } }, { order: "asc" }],
      include: { topic: { include: { discipline: true } } },
    }),
    db.readingProgress.findMany({ where: { userId: user.id }, select: { materialId: true } }),
    topicStats(user.id),
    db.exam.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 5 }),
    disciplineTones(),
    getPlan(user.id),
  ]);
  const activePlan = plan && plan.done.length < plan.items.length ? plan : null;

  const doneIds = new Set(done.map((d) => d.materialId));
  const next = materials.find((m) => !doneIds.has(m.id));
  const info = next && parseMaterial(next.title, next.topic);
  const [light, bold] = info ? splitTitle(info.title) : ["", ""];
  const recent = [...exams.filter((e) => !e.finishedAt), ...exams.filter((e) => e.finishedAt)];
  const today = new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "numeric", month: "long" }).format(new Date());
  const fmt = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "long" });

  return (
    <>
      <PageHeader
        kicker={today.charAt(0).toUpperCase() + today.slice(1)}
        light="Bom estudo,"
        bold={firstName}
        stacked
        action={<Link href="/simulados/novo" className="btn btn-primary max-md:hidden">Novo simulado</Link>}
      />

      <section aria-labelledby="continuar" className="relative mb-14 md:mt-14 md:mb-16">
        {hasBrandFiles() && (
          <Image src="/marca/mapa-cinza.svg" alt="" width={1109} height={588} loading="eager" className="hidden xl:block absolute right-0 top-10 w-[380px]" />
        )}
        {activePlan ? (
          <PlanToday plan={activePlan} tones={tones} />
        ) : next && info ? (
          <div className="relative flex flex-col gap-5 md:flex-row md:items-center md:gap-14">
            <div className="hidden md:block"><Cover label={info.label} number={info.number} tone={tones.get(next.topic.disciplineId)} size="lg" /></div>
            <div className="flex flex-col items-start gap-5 min-w-0 xl:max-w-[430px]">
              <h2 id="continuar" className="etiqueta">{doneIds.size > 0 ? "Continue de onde parou" : "Comece por aqui"}</h2>
              <div className="flex items-center gap-5">
                <div className="md:hidden"><Cover label={info.label} number={info.number} tone={tones.get(next.topic.disciplineId)} size="sm" /></div>
                <div className="flex flex-col gap-2 md:gap-4">
                  <p className="font-titulo text-[26px] leading-8 md:text-[38px] md:leading-[48px]">
                    {light && <span className="font-light">{light} </span>}
                    <span className="inline-block font-semibold">{bold}</span>
                  </p>
                  <p className="text-[15px] md:text-base text-cinza-800">{next.topic.discipline.name}, {readingMinutes(next.content)} min de leitura</p>
                </div>
              </div>
              <div className="w-full flex flex-col gap-5 md:flex-row md:items-center md:gap-7">
                <Link href={`/materiais/${next.id}`} className="btn btn-primary md:px-9">Ler agora</Link>
                <div className="flex flex-col gap-2 w-full md:w-55">
                  <p className="text-[15px] text-cinza-800"><strong>{doneIds.size} de {materials.length}</strong> materiais lidos</p>
                  <ProgressBar value={pct(doneIds.size, materials.length)} label="Materiais lidos" />
                </div>
              </div>
              <Link href="/plano/novo" className="link text-[15px]">Montar um plano de estudos</Link>
            </div>
          </div>
        ) : (
          <div className="relative flex flex-col items-start gap-5 xl:max-w-[560px]">
            <h2 id="continuar" className="etiqueta">Leitura</h2>
            <p className="text-lg text-cinza-800">
              {materials.length === 0 ? "Ainda não há materiais de leitura cadastrados." : "Você leu todos os materiais disponíveis."}
            </p>
          </div>
        )}
      </section>

      <div className="grid gap-14 xl:grid-cols-[3fr_2fr] xl:gap-18">
        <section aria-labelledby="temas" className="flex flex-col gap-6">
          <SectionTitle id="temas" light="Acertos" bold="por tema" action={<Link href="/estatisticas" className="link hidden sm:inline">Ver estatísticas</Link>} />
          {stats.length === 0 ? (
            <p className="text-base text-cinza-800">Faça um simulado para ver seu desempenho por tema.</p>
          ) : (
            <>
              {stats.slice(0, 6).map((s) => {
                const p = pct(s.correct, s.total);
                return (
                  <div key={s.topicId} className="flex flex-col gap-2.5">
                    <div className="flex items-baseline justify-between gap-4">
                      <span className="text-base leading-6">{parseTopic({ name: s.topic, order: 0 }).name}</span>
                      <span className="font-titulo font-semibold text-xl leading-6">{p}%</span>
                    </div>
                    <ScoreBar value={p} />
                  </div>
                );
              })}
              <p className="text-sm text-cinza-800">Temas abaixo de 60% aparecem em laranja.</p>
            </>
          )}
          <Link href="/estatisticas" className="link self-start text-[15px] sm:hidden">Ver estatísticas</Link>
        </section>

        <section aria-labelledby="recentes" className="flex flex-col">
          <SectionTitle id="recentes" light="Simulados" bold="recentes" />
          {recent.length === 0 ? (
            <div className="pt-6"><EmptyState text="Nenhum simulado ainda." href="/simulados/novo" cta="Fazer o primeiro" /></div>
          ) : (
            <ul>
              {recent.map((e) => (
                <li key={e.id} className="flex items-center justify-between gap-4 py-4 border-b border-cinza-200 last:border-0">
                  <div className="flex flex-col gap-0.5 min-w-0">
                    {e.finishedAt ? (
                      <Link href={`/simulados/${e.id}/resultado`} className="text-base leading-6 text-cinza-900 hover:underline">{e.title}</Link>
                    ) : (
                      <span className="text-base leading-6 font-bold">{e.title}</span>
                    )}
                    <span className="text-sm text-cinza-800">{e.finishedAt ? fmt.format(e.finishedAt) : "Em andamento"}</span>
                  </div>
                  {e.finishedAt ? (
                    <span className="font-titulo font-semibold text-xl whitespace-nowrap">{e.correct} de {e.total}</span>
                  ) : (
                    <Link href={`/simulados/${e.id}`} aria-label={`Continuar ${e.title}`} className="link font-bold text-[15px]">Continuar</Link>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
      <Link href="/simulados/novo" className="btn btn-outline w-full mt-8 md:hidden">Novo simulado</Link>
    </>
  );
}
