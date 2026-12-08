import Link from "next/link";
import { startPlanItem } from "@/app/(app)/plano/actions";
import type { PlanItem } from "@/lib/plan";
import { plural } from "@/lib/titles";

/** Botão (ou link) do próximo passo de um item do plano. */
export function PlanAction({ item, className }: { item: PlanItem; className: string }) {
  if (item.step === "concluido") return null;
  const button = `${className} max-md:w-full`;
  if (item.step === "ler") {
    return <Link href={`/materiais/${item.material!.id}`} aria-label={`Ler ${item.title}`} className={button}>Ler agora</Link>;
  }
  if (item.openExamId) {
    return <Link href={`/simulados/${item.openExamId}`} aria-label={`Continuar as questões de ${item.title}`} className={button}>Continuar questões</Link>;
  }
  const label =
    item.step === "questoes"
      ? `Responder ${plural(item.questions, "questão", "questões")}`
      : item.questions > 0
        ? `Revisar ${plural(item.questions, "erro", "erros")}`
        : "Concluir revisão";
  return (
    <form action={startPlanItem.bind(null, item.id)}>
      <button type="submit" aria-label={`${label}: ${item.title}`} className={button}>{label}</button>
    </form>
  );
}

/** O que falta fazer no item, em texto. */
export function planItemDetail(item: PlanItem) {
  if (item.kind === "REVISAO") {
    if (item.step === "concluido") return "Revisão da semana";
    return item.questions > 0 || item.openExamId ? "Questões que você errou na última vez" : "Nenhum erro pendente até agora";
  }
  if (item.step === "concluido") return item.discipline!;
  if (item.step === "questoes") return `${item.discipline}, leitura feita`;
  const questions = item.questions > 0 ? ` e ${plural(item.questions, "questão", "questões")}` : "";
  return `${item.discipline}, ${item.material!.minutes} min de leitura${questions}`;
}
