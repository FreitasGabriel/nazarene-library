import "server-only";
import { readFileSync, statSync } from "node:fs";
import path from "node:path";
import type { ManualData, ManualParagraph } from "./manual-parse";
import { manualRefSpecs } from "./manual-refs";

/**
 * Texto do Manual 2023, gerado localmente por `npm run manual:extrair` em data/manual-2023.json
 * (fora do git). Sem o arquivo, as referências aparecem como texto comum.
 */
const FILE = path.join(process.cwd(), "data", "manual-2023.json");
const MAX_CHARS = 40_000;

let cache: { mtime: number; data: ManualData; index: Map<string, number> } | null = null;
let warned = false;

function load() {
  try {
    const mtime = statSync(FILE).mtimeMs;
    if (cache?.mtime !== mtime) {
      const data = JSON.parse(readFileSync(FILE, "utf8")) as ManualData;
      cache = { mtime, data, index: new Map(data.paragrafos.map((p, i) => [p.n, i])) };
    }
    return cache;
  } catch {
    if (!warned) {
      console.warn(`Texto do Manual não encontrado em ${FILE}. Rode: npm run manual:extrair -- "/caminho/do/manual.pdf"`);
      warned = true;
    }
    return null;
  }
}

export type ManualExcerpt = { paragrafos: ManualParagraph[]; truncado: boolean };

/** Itens como "21.2.2" (o item (2) do ¶21.2) não são parágrafos próprios: usa o parágrafo que os contém. */
function findOrParent(index: Map<string, number>, n: string): number | undefined {
  for (let k = n; k; k = k.includes(".") ? k.slice(0, k.lastIndexOf(".")) : "") {
    const i = index.get(k);
    if (i !== undefined) return i;
  }
  return undefined;
}

const cmp = (a: string, b: string) => {
  const x = a.split(".").map(Number);
  const y = b.split(".").map(Number);
  for (let i = 0; i < Math.max(x.length, y.length); i++) if ((x[i] ?? -1) !== (y[i] ?? -1)) return (x[i] ?? -1) - (y[i] ?? -1);
  return 0;
};

/** Fim de intervalo que cai num número vago (ex.: ¶503–539, se 539 não existe): o último parágrafo antes dele. */
function lastAtOrBefore(list: ManualParagraph[], n: string): number | undefined {
  let found: number | undefined;
  list.forEach((p, i) => {
    if (cmp(p.n, n) <= 0) found = i;
  });
  return found;
}

const isWithin = (n: string, root: string) => n === root || n.startsWith(`${root}.`);

/** "30.5" -> ¶30.5 e seus subparágrafos; "9-9.3" -> de ¶9 até ¶9.3 (com os subparágrafos de 9.3). */
export function resolveManualSpec(spec: string): ManualExcerpt | null {
  const m = load();
  if (!m) return null;
  const [from, to = from] = spec.split("-");
  const list = m.data.paragrafos;
  const start = findOrParent(m.index, from);
  let end = to === from ? start : (findOrParent(m.index, to) ?? lastAtOrBefore(list, to));
  if (start === undefined || end === undefined || end < start) return null;
  while (end + 1 < list.length && isWithin(list[end + 1].n, to)) end++;

  const paragrafos: ManualParagraph[] = [];
  let chars = 0;
  for (let i = start; i <= end; i++) {
    if (chars > MAX_CHARS) return { paragrafos, truncado: true };
    paragrafos.push(list[i]);
    chars += list[i].texto.length;
  }
  return { paragrafos, truncado: false };
}

/** Resolve todas as referências encontradas nos textos (as que não existem no Manual ficam de fora). */
export function manualExcerptsFor(...texts: (string | null | undefined)[]): Record<string, ManualExcerpt> {
  const out: Record<string, ManualExcerpt> = {};
  for (const spec of new Set(texts.flatMap((t) => (t ? manualRefSpecs(t) : [])))) {
    const r = resolveManualSpec(spec);
    if (r) out[spec] = r;
  }
  return out;
}
