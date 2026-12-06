"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { aiEnabled, generateQuestions } from "@/lib/ai";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

export type QuestionFormState = { error?: string } | undefined;

export async function saveQuestion(_prev: QuestionFormState, formData: FormData): Promise<QuestionFormState> {
  await requireAdmin();
  const id = str(formData, "id");
  const intent = str(formData, "intent");
  const statement = str(formData, "statement");
  const topicId = str(formData, "topicId");
  const explanation = str(formData, "explanation");
  const correct = str(formData, "correct");

  const alternatives = [0, 1, 2, 3, 4]
    .map((i) => ({ text: str(formData, `alt${i}`), explanation: str(formData, `altExp${i}`) || null, isCorrect: correct === String(i) }))
    .filter((a) => a.text);

  if (!statement || !topicId) return { error: "Preencha o enunciado e o tema." };
  if (alternatives.length < 2) return { error: "Escreva pelo menos duas alternativas." };
  if (alternatives.filter((a) => a.isCorrect).length !== 1) return { error: "Marque a alternativa correta (ela precisa ter texto)." };
  if (intent === "publish" && !explanation) return { error: "Escreva o comentário da correção antes de publicar." };

  const status = intent === "publish" ? "PUBLICADA" : intent === "discard" ? "DESCARTADA" : "RASCUNHO";
  const data = { statement, topicId, explanation, status, sourceRef: str(formData, "sourceRef") || null } as const;
  const alts = alternatives.map((a, order) => ({ ...a, order }));

  if (id) {
    await db.$transaction([
      db.alternative.deleteMany({ where: { questionId: id } }),
      db.question.update({ where: { id }, data: { ...data, alternatives: { create: alts } } }),
    ]);
  } else {
    await db.question.create({ data: { ...data, origin: "MANUAL", alternatives: { create: alts } } });
  }
  revalidatePath("/admin/questoes");

  // Depois de revisar, segue para o próximo rascunho, se houver.
  const nextDraft = await db.question.findFirst({ where: { status: "RASCUNHO", id: { not: id || undefined } }, orderBy: { createdAt: "asc" } });
  redirect(nextDraft && id ? `/admin/questoes/${nextDraft.id}` : "/admin/questoes");
}

export async function setStatus(id: string, status: "RASCUNHO" | "DESCARTADA") {
  await requireAdmin();
  await db.question.update({ where: { id }, data: { status } });
  revalidatePath("/admin/questoes");
}

export async function deleteQuestion(id: string) {
  await requireAdmin();
  await db.question.delete({ where: { id } });
  redirect("/admin/questoes?status=DESCARTADA");
}

export type GenerateState = { error?: string } | undefined;

export async function generate(_prev: GenerateState, formData: FormData): Promise<GenerateState> {
  await requireAdmin();
  if (!aiEnabled()) return { error: "Defina ANTHROPIC_API_KEY no arquivo .env para gerar questões com IA." };

  const topicId = str(formData, "topicId");
  const excerptIds = formData.getAll("excerpts").map(String);
  const count = Math.min(15, Math.max(1, Number(formData.get("count")) || 5));
  if (!topicId) return { error: "Escolha o tema." };
  if (excerptIds.length === 0) return { error: "Escolha pelo menos um trecho das fontes." };

  const [topic, excerpts] = await Promise.all([
    db.topic.findUnique({ where: { id: topicId }, include: { discipline: true } }),
    db.excerpt.findMany({ where: { id: { in: excerptIds } }, include: { source: true } }),
  ]);
  if (!topic) return { error: "Tema não encontrado." };

  let generated;
  try {
    generated = await generateQuestions({
      topic: topic.name,
      discipline: topic.discipline.name,
      count,
      instructions: str(formData, "instructions") || undefined,
      excerpts: excerpts.map((e) => ({ reference: e.reference, source: e.source.title, text: e.text })),
    });
  } catch (err) {
    console.error(err);
    return { error: err instanceof Error ? err.message : "Falha ao gerar questões." };
  }

  for (const q of generated) {
    const match =
      excerpts.find((e) => q.excerptReference.includes(e.reference)) ??
      (excerpts.length === 1 ? excerpts[0] : undefined);
    await db.question.create({
      data: {
        topicId,
        statement: q.statement,
        explanation: q.explanation,
        status: "RASCUNHO",
        origin: "IA",
        excerptId: match?.id,
        sourceRef: match ? `${match.source.title}, ${match.reference}` : q.excerptReference,
        alternatives: {
          create: q.alternatives.map((a, order) => ({ text: a.text, isCorrect: a.isCorrect, explanation: a.explanation, order })),
        },
      },
    });
  }
  revalidatePath("/admin/questoes");
  redirect(`/admin/questoes?status=RASCUNHO&geradas=${generated.length}`);
}
