/** Cada bloco começa com uma linha "## Referência"; o texto abaixo dela é o trecho. */
export function splitExcerpts(raw: string) {
  const blocks: { reference: string; text: string }[] = [];
  let current: { reference: string; lines: string[] } | null = null;
  for (const line of raw.split(/\r?\n/)) {
    const m = line.match(/^##\s+(.+)$/);
    if (m) {
      if (current) blocks.push({ reference: current.reference, text: current.lines.join("\n").trim() });
      current = { reference: m[1].trim(), lines: [] };
    } else if (current) {
      current.lines.push(line);
    }
  }
  if (current) blocks.push({ reference: current.reference, text: current.lines.join("\n").trim() });
  return blocks.filter((b) => b.text);
}

