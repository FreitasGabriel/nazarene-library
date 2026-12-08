/**
 * Banco de questões versionado em content/<pasta>/questoes/<material>.json.
 *
 * Cada arquivo tem o mesmo nome do material (.md) de que as questões foram tiradas:
 *   content/artigos-de-fe/01-deus-trino.md
 *   content/artigos-de-fe/questoes/01-deus-trino.json
 *
 * Formato:
 *   {
 *     "fonte": "Artigos de Fé, I (Manual 2023, ¶1)",      // fonte padrão mostrada na correção
 *     "questoes": [
 *       {
 *         "enunciado": "...",
 *         "alternativas": ["...", "...", "...", "..."],   // 2 a 5
 *         "correta": 2,                                    // índice (0 = A)
 *         "comentario": "...",                             // correção comentada
 *         "fonte": "..."                                   // opcional: substitui a fonte padrão
 *       }
 *     ]
 *   }
 *
 * Cada questão recebe um código estável "<pasta>/<arquivo>#<n>" (n = posição no arquivo, a partir de 1).
 * Por isso questões novas devem entrar no FIM do arquivo; não reordene nem apague do meio
 * (para tirar uma questão de circulação, descarte-a no admin).
 *
 * A questão herda o tema (topico) do material correspondente e fica ligada a ele.
 */
import fs from "node:fs";
import path from "node:path";
import type { PrismaClient, QuestionStatus } from "@prisma/client";
import { readContent } from "./content";

type RawQuestion = { enunciado?: unknown; alternativas?: unknown; correta?: unknown; comentario?: unknown; fonte?: unknown };
type RawFile = { fonte?: unknown; questoes?: unknown };

export type BankQuestion = {
  code: string;
  discipline: string;
  topic: string;
  material: string;
  statement: string;
  alternatives: string[];
  correct: number;
  explanation: string;
  sourceRef: string;
};

const text = (v: unknown) => (typeof v === "string" ? v.trim() : "");

export function readQuestions(root: string): BankQuestion[] {
  const out: BankQuestion[] = [];
  const errors: string[] = [];

  for (const { dir, meta, materials } of readContent(root)) {
    const qdir = path.join(root, dir, "questoes");
    if (!fs.existsSync(qdir)) continue;
    const byFile = new Map(materials.map((m) => [m.file.slice(dir.length + 1).replace(/\.md$/, ""), m]));

    for (const f of fs.readdirSync(qdir).filter((f) => f.endsWith(".json")).sort()) {
      const base = f.replace(/\.json$/, "");
      const where = `${dir}/questoes/${f}`;
      const material = byFile.get(base);
      if (!material) {
        errors.push(`${where}: não existe ${dir}/${base}.md`);
        continue;
      }
      let data: RawFile;
      try {
        data = JSON.parse(fs.readFileSync(path.join(qdir, f), "utf8"));
      } catch (e) {
        errors.push(`${where}: JSON inválido (${(e as Error).message})`);
        continue;
      }
      if (!Array.isArray(data.questoes)) {
        errors.push(`${where}: campo "questoes" deve ser uma lista`);
        continue;
      }
      const defaultSource = text(data.fonte) || `${meta.name}: ${material.titulo}`;

      (data.questoes as RawQuestion[]).forEach((q, i) => {
        const at = `${where}, questão ${i + 1}`;
        const statement = text(q.enunciado);
        const explanation = text(q.comentario);
        const alternatives = Array.isArray(q.alternativas) ? q.alternativas.map(text) : [];
        const correct = q.correta;
        if (!statement) errors.push(`${at}: "enunciado" vazio`);
        if (!explanation) errors.push(`${at}: "comentario" vazio`);
        if (alternatives.length < 2 || alternatives.length > 5) errors.push(`${at}: use de 2 a 5 alternativas`);
        if (alternatives.some((a) => !a)) errors.push(`${at}: alternativa vazia`);
        if (new Set(alternatives).size !== alternatives.length) errors.push(`${at}: alternativas repetidas`);
        if (typeof correct !== "number" || !Number.isInteger(correct) || correct < 0 || correct >= alternatives.length)
          errors.push(`${at}: "correta" deve ser o índice (0 a ${alternatives.length - 1}) da alternativa certa`);
        out.push({
          code: `${dir}/${base}#${i + 1}`,
          discipline: meta.name,
          topic: material.topico,
          material: material.titulo,
          statement,
          alternatives,
          correct: correct as number,
          explanation,
          sourceRef: text(q.fonte) || defaultSource,
        });
      });
    }
  }

  if (errors.length) throw new Error(`Banco de questões com problemas:\n- ${errors.join("\n- ")}`);
  return out;
}

/**
 * Importa o banco para o banco de dados. É idempotente: cada questão é encontrada pelo código.
 * Por padrão só cria as que faltam (edições feitas no admin nunca são sobrescritas).
 * Com { update: true }, reescreve enunciado, alternativas, comentário, fonte e tema das que já existem,
 * mantendo a situação (publicada, rascunho ou descartada) definida no admin.
 * Rode depois de importContent, que cria as disciplinas e os temas.
 */
export async function importQuestions(
  db: PrismaClient,
  opts: { root?: string; update?: boolean; status?: QuestionStatus } = {},
) {
  const root = opts.root ?? path.join(process.cwd(), "content");
  const status = opts.status ?? "PUBLICADA";
  const stats = { criadas: 0, atualizadas: 0, mantidas: 0 };
  const topicCache = new Map<string, string>();
  const materialCache = new Map<string, string | null>();

  for (const q of readQuestions(root)) {
    const key = `${q.discipline}\u0000${q.topic}`;
    let topicId = topicCache.get(key);
    if (!topicId) {
      const topic = await db.topic.findFirst({ where: { name: q.topic, discipline: { name: q.discipline } }, select: { id: true } });
      if (!topic) throw new Error(`${q.code}: tema "${q.topic}" (${q.discipline}) não existe no banco. Rode a importação dos materiais antes.`);
      topicId = topic.id;
      topicCache.set(key, topicId);
    }

    const materialKey = `${topicId}\u0000${q.material}`;
    let materialId = materialCache.get(materialKey);
    if (materialId === undefined) {
      const material = await db.material.findFirst({ where: { topicId, title: q.material }, select: { id: true } });
      materialId = material?.id ?? null;
      materialCache.set(materialKey, materialId);
    }

    const data = { topicId, statement: q.statement, explanation: q.explanation, sourceRef: q.sourceRef };
    const existing = await db.question.findUnique({
      where: { code: q.code },
      include: { alternatives: { orderBy: { order: "asc" } } },
    });

    // A ligação com o material não é editável no admin, então é preenchida mesmo sem { update: true }.
    if (existing && materialId && existing.materialId !== materialId) {
      await db.question.update({ where: { id: existing.id }, data: { materialId } });
    }

    if (!existing) {
      await db.question.create({
        data: {
          ...data,
          materialId,
          code: q.code,
          status,
          origin: "MANUAL",
          alternatives: { create: q.alternatives.map((text, order) => ({ text, order, isCorrect: order === q.correct })) },
        },
      });
      stats.criadas++;
    } else if (opts.update) {
      // Atualiza as alternativas no lugar, para não perder as respostas de simulados já feitos.
      await db.$transaction(async (tx) => {
        await tx.question.update({ where: { id: existing.id }, data });
        for (const [order, text] of q.alternatives.entries()) {
          const alt = existing.alternatives[order];
          const fields = { text, order, isCorrect: order === q.correct, explanation: null };
          if (alt) await tx.alternative.update({ where: { id: alt.id }, data: fields });
          else await tx.alternative.create({ data: { ...fields, questionId: existing.id } });
        }
        const extra = existing.alternatives.slice(q.alternatives.length).map((a) => a.id);
        if (extra.length) await tx.alternative.deleteMany({ where: { id: { in: extra } } });
      });
      stats.atualizadas++;
    } else {
      stats.mantidas++;
    }
  }
  return stats;
}
