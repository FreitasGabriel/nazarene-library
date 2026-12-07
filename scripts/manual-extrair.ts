/**
 * Extrai o texto de cada parágrafo (¶) do Manual da Igreja do Nazareno 2023 (PDF em PT-BR)
 * e grava em data/manual-2023.json. Esse arquivo NÃO é versionado (o repositório é público
 * e o Manual tem direitos autorais): cada instalação gera o seu a partir do próprio PDF.
 *
 *   npm run manual:extrair -- "/caminho/para/PT-BR-2023-manual.pdf"
 *
 * Requer o pdftotext (Poppler): no Mac, `brew install poppler`.
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { parseManualText, type ManualData } from "../src/lib/manual-parse";

const pdf = process.argv[2];
if (!pdf) {
  console.error('Uso: npm run manual:extrair -- "/caminho/para/manual.pdf"');
  process.exit(1);
}

let text: string;
try {
  text = execFileSync("pdftotext", ["-enc", "UTF-8", pdf, "-"], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
} catch (e) {
  const err = e as NodeJS.ErrnoException;
  console.error(
    err.code === "ENOENT"
      ? "pdftotext não encontrado. No Mac, instale com: brew install poppler"
      : `Falha ao ler o PDF: ${err.message}`,
  );
  process.exit(1);
}

const paragraphs = parseManualText(text);
const data: ManualData = { fonte: "Manual da Igreja do Nazareno 2023", geradoEm: new Date().toISOString(), paragrafos: paragraphs };
const out = path.join(process.cwd(), "data", "manual-2023.json");
mkdirSync(path.dirname(out), { recursive: true });
writeFileSync(out, JSON.stringify(data));
console.log(`${Object.keys(paragraphs).length} parágrafos gravados em ${path.relative(process.cwd(), out)}`);
