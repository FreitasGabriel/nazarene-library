/**
 * Converte o texto do Manual 2023 (saída do pdftotext) numa lista ordenada de parágrafos (¶).
 * Usado só pelo script scripts/manual-extrair.ts.
 */

export type ManualParagraph = { n: string; pagina: number | null; texto: string };
export type ManualData = { fonte: string; geradoEm: string; paragrafos: ManualParagraph[] };

// "30. Texto", "30.1. Texto" e, nos Estatutos das auxiliares, "810.1 Texto" (sem ponto final).
const START = /^(\d{1,3})((?:\.\d{1,3}){0,2})(\.?)\s+(\S.*)$/;
const SENTENCE_END = /[.:;!?)"”]$/;

type Num = number[];

function parseNum(main: string, sub: string): Num {
  return [Number(main), ...sub.split(".").filter(Boolean).map(Number)];
}

/** O número `b` pode vir logo depois de `a` na sequência do Manual? */
function follows(a: Num, b: Num): boolean {
  if (b[0] !== a[0]) {
    // Novo parágrafo principal: sempre maior; o Manual pula números entre seções (35 → 100, 160 → 200...).
    return b[0] > a[0] && b[0] - a[0] <= 120 && b.length <= 2 && (b.length === 1 || b[1] === 1);
  }
  // Mesmo principal: subparágrafo seguinte (30 → 30.1, 30.1 → 30.2, 30.1 → 30.1.1, 30.1.2 → 30.2).
  for (let i = 1; i < b.length; i++) {
    const ai = a[i] ?? 0;
    if (b[i] === ai) continue;
    if (b[i] < ai) return false;
    // Primeiro dígito diferente: tem de ser o próximo (ou começar em 1 num nível novo)
    // e não pode haver níveis mais fundos que não começam em 1.
    // Nos Estatutos a numeração salta para centenas (810.7 → 810.100).
    const okStep = a[i] === undefined ? b[i] === 1 : b[i] - ai <= 3 || (b[i] % 100 === 0 && b[i] > ai);
    return okStep && b.slice(i + 1).every((x) => x === 1);
  }
  return false;
}

/** Remove número de página e cabeçalho corrido do topo (e números soltos no rodapé) de uma página. */
function cleanPage(raw: string): { lines: string[]; page: number | null } {
  const lines = raw.split("\n");
  let page: number | null = null;
  let removed = 0;
  while (lines.length && removed < 3) {
    const l = lines[0].trim();
    if (l === "") {
      lines.shift();
      continue;
    }
    if (START.test(l)) break; // título de parágrafo em maiúsculas (ex.: "702. BATISMO DE CRIANÇAS")
    if (/^\d{1,3}$/.test(l)) page = Number(l);
    else if (/[a-zà-ÿ]/.test(l)) break; // tem minúsculas: é texto, não cabeçalho
    lines.shift();
    removed++;
  }
  while (lines.length && /^\s*(\d{1,3})?\s*$/.test(lines[lines.length - 1])) {
    const m = lines.pop()!.trim();
    if (m && page === null) page = Number(m);
  }
  return { lines, page };
}

function isHeading(line: string): boolean {
  const l = line.trim();
  if (!l) return false;
  if (!/[a-zà-ÿ]/.test(l) && /[A-ZÀ-Ý]{3}/.test(l)) return true; // TUDO EM MAIÚSCULAS
  return /^([A-Z]|[IVX]+)\.\s+\S/.test(l) && l.length < 90 && !SENTENCE_END.test(l);
}

function joinLines(lines: string[]): string {
  const blocks: string[] = [];
  let cur = "";
  let blank = false;
  for (const raw of lines) {
    const l = raw.trim();
    if (!l) {
      blank = true;
      continue;
    }
    if (!cur) cur = l;
    else if (blank && SENTENCE_END.test(cur)) {
      blocks.push(cur);
      cur = l;
    } else if (/^\(/.test(l) && SENTENCE_END.test(cur)) {
      // Referências bíblicas entre parênteses ficam em linha própria
      blocks.push(cur);
      cur = l;
    } else cur += (cur.endsWith("-") && /^[a-zà-ÿ]/.test(l) ? "" : " ") + l;
    blank = false;
  }
  if (cur) blocks.push(cur);
  return blocks.join("\n\n").replace(/[ \t]+/g, " ").trim();
}

export function parseManualText(text: string): ManualParagraph[] {
  let body = text.normalize("NFKC");
  // Os índices do fim do volume não são parágrafos.
  const end = body.lastIndexOf("\nÍNDICE ESPECIAL DE REVISÕES");
  if (end > body.length / 2) body = body.slice(0, end);
  const pages = body.split("\f");
  const out: ManualParagraph[] = [];
  let current: { n: Num; pagina: number | null; lines: string[] } | null = null;
  let started = false;

  const flush = () => {
    if (current) out.push({ n: current.n.join("."), pagina: current.pagina, texto: joinLines(current.lines) });
  };

  for (const rawPage of pages) {
    const { lines, page } = cleanPage(rawPage);
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!started) {
        if (/^1\.\s+Cremos\b/.test(line)) started = true;
        else continue;
      }
      const m = START.exec(line);
      if (m && (m[3] === "." || m[2])) {
        const n = parseNum(m[1], m[2]);
        if (!current || follows(current.n, n)) {
          // Um título de seção logo antes do novo parágrafo não pertence ao anterior.
          if (current) {
            while (current.lines.length && (current.lines.at(-1)!.trim() === "" || isHeading(current.lines.at(-1)!)))
              current.lines.pop();
          }
          flush();
          current = { n, pagina: page, lines: [m[4]] };
          continue;
        }
      }
      current?.lines.push(line);
    }
    current?.lines.push(""); // quebra de página
  }
  flush();
  return out;
}
