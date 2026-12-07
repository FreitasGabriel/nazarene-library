/**
 * Encontra, num texto, as referências ao Manual da Igreja do Nazareno:
 *   "¶30", "¶ 30.5", "¶9–9.3", "¶115ss.", "Artigo IX", "Artigo X.1", "Artigos XI, XII e XIII", "Artigos de Fé, I–III".
 * Cada referência vira { label, spec }, em que spec é "30.5" ou um intervalo "9-9.3".
 * Os Artigos de Fé são os ¶1–16 do Manual (Artigo IX = ¶9).
 */

export type RefSegment = string | { label: string; spec: string };

const NUM = String.raw`\d{1,3}(?:\.\d{1,3}){0,2}`;
const ROMAN = String.raw`(?:XVI|XV|XIV|XIII|XII|XI|X|IX|VIII|VII|VI|V|IV|III|II|I)(?![A-Za-zÀ-ÿ])`;
const ROMAN_ITEM = String.raw`${ROMAN}(?:\.\d{1,2})?(?:\s?[–-]\s?${ROMAN})?`;

const PARA = String.raw`¶¶?\s?(${NUM})(?:\s?[–-]\s?(${NUM}))?(?:\s?ss\.)?`;
const ARTICLES = String.raw`\bArtigos?(?: de Fé)?,?\s(?:${ROMAN_ITEM})(?:(?:,\s|\se\s)(?:${ROMAN_ITEM}))*`;
const ANY = new RegExp(`${PARA}|${ARTICLES}`, "g");
const ROMAN_ITEM_RE = new RegExp(`(${ROMAN})(\\.\\d{1,2})?(?:\\s?[–-]\\s?(${ROMAN}))?`, "g");

const ROMAN_VALUES: Record<string, number> = { I: 1, V: 5, X: 10 };
function romanToInt(r: string): number {
  let total = 0;
  for (let i = 0; i < r.length; i++) {
    const v = ROMAN_VALUES[r[i]];
    const next = ROMAN_VALUES[r[i + 1]] ?? 0;
    total += v < next ? -v : v;
  }
  return total;
}

export function splitManualRefs(text: string): RefSegment[] {
  const out: RefSegment[] = [];
  let last = 0;
  const push = (s: string) => {
    if (!s) return;
    if (typeof out.at(-1) === "string") out[out.length - 1] += s;
    else out.push(s);
  };

  for (const m of text.matchAll(ANY)) {
    const start = m.index!;
    push(text.slice(last, start));
    last = start + m[0].length;

    if (m[0].startsWith("¶")) {
      out.push({ label: m[0], spec: m[2] ? `${m[1]}-${m[2]}` : m[1] });
      continue;
    }
    // "Artigos XI, XII e XIII": só os numerais viram referência.
    const phrase = m[0];
    const firstRoman = phrase.search(new RegExp(String.raw`\s${ROMAN}`)) + 1;
    push(phrase.slice(0, firstRoman));
    let pos = firstRoman;
    const items = phrase.slice(firstRoman);
    for (const r of items.matchAll(ROMAN_ITEM_RE)) {
      const abs = firstRoman + r.index!;
      push(phrase.slice(pos, abs));
      const from = `${romanToInt(r[1])}${r[2] ?? ""}`;
      out.push({ label: r[0], spec: r[3] ? `${from}-${romanToInt(r[3])}` : from });
      pos = abs + r[0].length;
    }
    push(phrase.slice(pos));
  }
  push(text.slice(last));
  return out;
}

export function manualRefSpecs(text: string): string[] {
  return splitManualRefs(text).flatMap((s) => (typeof s === "string" ? [] : [s.spec]));
}
