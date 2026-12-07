/**
 * Importa os materiais de leitura escritos em Markdown na pasta content/.
 *
 * Estrutura:
 *   content/<pasta>/disciplina.json  -> { name, description, order, topics: [nomes em ordem] }
 *   (a ordem dos temas é sempre sincronizada com a lista em topics)
 *   content/<pasta>/*.md             -> um material por arquivo, com front matter:
 *       ---
 *       topico: Nome exato de um dos topics
 *       titulo: "Título do material"
 *       ordem: 1
 *       referencias:
 *         - Título | detalhe
 *       ---
 *       corpo em Markdown
 *
 * É idempotente: disciplinas, temas e materiais são encontrados pelo nome/título.
 * Por padrão só cria o que falta; com { update: true } também reescreve o
 * conteúdo dos materiais que já existem (sobrescreve edições feitas no admin).
 */
import fs from "node:fs";
import path from "node:path";
import type { PrismaClient } from "@prisma/client";

type DisciplineMeta = { name: string; description?: string; order?: number; topics: string[] };
type MaterialFile = { topico: string; titulo: string; ordem: number; referencias: string[]; content: string; file: string };

function unquote(v: string) {
  const t = v.trim();
  return (t.startsWith('"') && t.endsWith('"')) || (t.startsWith("'") && t.endsWith("'")) ? t.slice(1, -1) : t;
}

export function parseMaterial(raw: string, file: string): MaterialFile {
  const m = raw.replace(/\r\n/g, "\n").match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m) throw new Error(`${file}: front matter ausente`);
  const meta: Record<string, string> = {};
  const referencias: string[] = [];
  let inRefs = false;
  for (const line of m[1].split("\n")) {
    if (!line.trim()) continue;
    const item = line.match(/^\s+-\s+(.*)$/);
    if (item && inRefs) {
      referencias.push(unquote(item[1]));
      continue;
    }
    const kv = line.match(/^([a-zA-Z_]+):\s*(.*)$/);
    if (!kv) throw new Error(`${file}: linha inválida no front matter: ${line}`);
    inRefs = kv[1] === "referencias";
    if (!inRefs) meta[kv[1]] = unquote(kv[2]);
  }
  for (const k of ["topico", "titulo"]) if (!meta[k]) throw new Error(`${file}: campo "${k}" obrigatório`);
  return {
    topico: meta.topico,
    titulo: meta.titulo,
    ordem: Number(meta.ordem ?? 0),
    referencias,
    content: m[2].trim(),
    file,
  };
}

export function readContent(root: string) {
  if (!fs.existsSync(root)) return [];
  return fs
    .readdirSync(root, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort()
    .map((dir) => {
      const base = path.join(root, dir);
      const meta = JSON.parse(fs.readFileSync(path.join(base, "disciplina.json"), "utf8")) as DisciplineMeta;
      const materials = fs
        .readdirSync(base)
        .filter((f) => f.endsWith(".md"))
        .sort()
        .map((f) => parseMaterial(fs.readFileSync(path.join(base, f), "utf8"), `${dir}/${f}`));
      for (const mat of materials)
        if (!meta.topics.includes(mat.topico)) throw new Error(`${mat.file}: tema "${mat.topico}" não está em ${dir}/disciplina.json`);
      return { dir, meta, materials };
    });
}

export async function importContent(db: PrismaClient, opts: { root?: string; update?: boolean } = {}) {
  const root = opts.root ?? path.join(process.cwd(), "content");
  const stats = { disciplinas: 0, temas: 0, criados: 0, atualizados: 0, mantidos: 0 };

  for (const { meta, materials } of readContent(root)) {
    let discipline = await db.discipline.findFirst({ where: { name: meta.name } });
    if (!discipline) {
      const last = await db.discipline.aggregate({ _max: { order: true } });
      discipline = await db.discipline.create({
        data: { name: meta.name, description: meta.description, order: meta.order ?? (last._max.order ?? 0) + 1 },
      });
      stats.disciplinas++;
    }

    const topicIds = new Map<string, string>();
    for (const [i, name] of meta.topics.entries()) {
      let topic = await db.topic.findFirst({ where: { disciplineId: discipline.id, name } });
      if (!topic) {
        topic = await db.topic.create({ data: { disciplineId: discipline.id, name, order: i + 1 } });
        stats.temas++;
      } else if (topic.order !== i + 1) {
        // A ordem dos temas segue o disciplina.json, inclusive para temas que já existiam.
        await db.topic.update({ where: { id: topic.id }, data: { order: i + 1 } });
      }
      topicIds.set(name, topic.id);
    }

    for (const mat of materials) {
      const topicId = topicIds.get(mat.topico)!;
      const data = { title: mat.titulo, content: mat.content, references: mat.referencias.join("\n") || null, order: mat.ordem };
      const existing = await db.material.findFirst({ where: { topicId, title: mat.titulo } });
      if (!existing) {
        await db.material.create({ data: { topicId, ...data } });
        stats.criados++;
      } else if (opts.update) {
        await db.material.update({ where: { id: existing.id }, data });
        stats.atualizados++;
      } else {
        stats.mantidos++;
      }
    }
  }
  return stats;
}
