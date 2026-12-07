/**
 * Confere o banco de questões em content/<pasta>/questoes/ sem tocar no banco de dados.
 *   npm run questoes:validar
 */
import path from "node:path";
import { readQuestions } from "../prisma/questions";

const questions = readQuestions(path.join(process.cwd(), "content"));
const byDiscipline = new Map<string, number>();
const positions = [0, 0, 0, 0, 0];
for (const q of questions) {
  byDiscipline.set(q.discipline, (byDiscipline.get(q.discipline) ?? 0) + 1);
  positions[q.correct]++;
}
console.log(`${questions.length} questões válidas.`);
for (const [d, n] of byDiscipline) console.log(`  ${d}: ${n}`);
console.log(`Gabarito: ${["A", "B", "C", "D", "E"].map((l, i) => `${l}=${positions[i]}`).join(" ")}`);
