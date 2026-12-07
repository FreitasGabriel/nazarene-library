/** Leitura dos nomes de temas e materiais para montar capas e títulos. */

const TOPIC = /^(Parte\s+)?([IVXLC]+)\.\s+(.+)$/;
const ARTICLE = /^Estudo do Artigo ([IVXLC]+):\s*(.+)$/;
const CHAPTER = /^Cap\. ([IVXLC]+):\s*(.+)$/;

/** "VII. Graça preveniente" vira { number: "VII", name: "Graça preveniente" }. */
export function parseTopic(topic: { name: string; order: number }) {
  const m = TOPIC.exec(topic.name);
  if (!m) return { label: "Tema", number: String(topic.order), name: topic.name };
  return { label: m[1] ? "Parte" : "Artigo", number: m[2], name: m[3] };
}

/** O que aparece na capa e no título de um material. */
export function parseMaterial(title: string, topic: { name: string; order: number }) {
  const article = ARTICLE.exec(title);
  if (article) return { label: "Artigo", number: article[1], title: article[2], kicker: `Estudo do Artigo ${article[1]}`, short: `${article[1]}. ${article[2]}` };
  const chapter = CHAPTER.exec(title);
  if (chapter) return { label: "Capítulo", number: chapter[1], title: chapter[2], kicker: `Capítulo ${chapter[1]}`, short: `${chapter[1]}. ${chapter[2]}` };
  const t = parseTopic(topic);
  return { label: t.label, number: t.number, title, kicker: t.name, short: title };
}

const CONNECTIVES = new Set(["a", "o", "as", "os", "e", "é", "de", "da", "do", "das", "dos", "em", "na", "no", "nas", "nos", "à", "ao", "para", "por", "que", "ou", "com", "&"]);

/** Divide o título em parte leve e parte forte, sem começar a parte forte por conectivo. */
export function splitTitle(title: string): [light: string, bold: string] {
  const words = title.trim().split(/\s+/);
  if (words.length < 2) return ["", title.trim()];
  let cut = 1;
  while (cut < words.length - 1 && words.slice(0, cut + 1).join(" ").length <= title.length / 2) cut++;
  const middle = cut;
  while (cut < words.length - 1 && CONNECTIVES.has(words[cut].toLowerCase())) cut++;
  if (words.slice(cut).join(" ").length < 4) cut = middle;
  return [words.slice(0, cut).join(" "), words.slice(cut).join(" ")];
}

export function plural(n: number, one: string, many: string) {
  return `${n} ${n === 1 ? one : many}`;
}

export function readingMinutes(content: string) {
  return Math.max(1, Math.round(content.split(/\s+/).length / 200));
}
