import { requireUser } from "@/lib/auth";
import { getPlan, planCandidates } from "@/lib/plan";
import { today } from "@/lib/plan-schedule";
import { Breadcrumb, EmptyState, Notice, PageHeader } from "@/components/ui";
import { NewPlanForm } from "./form";

export default async function NovoPlanoPage() {
  const user = await requireUser();
  const [plan, candidates] = await Promise.all([getPlan(user.id), planCandidates(user.id)]);
  const inPlan = new Set(plan?.items.map((i) => i.material?.topic.disciplineId));

  return (
    <>
      <Breadcrumb items={[{ href: "/plano", label: "Plano de estudos" }, { label: plan ? "Refazer" : "Montar" }]} />
      <PageHeader light={plan ? "Refazer" : "Montar"} bold="plano" subtitle="Cada estudo é uma leitura curta seguida das questões dela." />
      {plan && <Notice>O novo plano substitui o atual e começa hoje. O que você já concluiu continua guardado, e o que está atrasado ganha novas datas.</Notice>}
      {candidates.length === 0 ? (
        <EmptyState text="Ainda não há materiais de leitura cadastrados." />
      ) : (
        <NewPlanForm
          today={today()}
          disciplines={candidates.map((d) => ({ id: d.id, name: d.name, total: d.all.length, pending: d.pending.length, checked: inPlan.has(d.id) }))}
          initial={{ weekdays: plan?.weekdays ?? [1, 2, 3, 4, 5], perDay: plan?.perDay ?? 2, until: plan?.until ?? "" }}
        />
      )}
    </>
  );
}
