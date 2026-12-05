import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";

const GeneratedQuestions = z.object({
  questions: z.array(
    z.object({
      statement: z.string().describe("Enunciado da questão"),
      alternatives: z
        .array(
          z.object({
            text: z.string(),
            isCorrect: z.boolean(),
            explanation: z.string().describe("Por que esta alternativa está certa ou errada, em uma frase"),
          }),
        )
        .describe("Exatamente 4 alternativas, só uma correta"),
      explanation: z.string().describe("Comentário da correção, 2 a 4 frases"),
      excerptReference: z.string().describe("A referência do trecho usado, exatamente como veio na entrada"),
    }),
  ),
});

export type GeneratedQuestion = z.infer<typeof GeneratedQuestions>["questions"][number];

const SYSTEM = `Você cria questões de múltipla escolha para estudantes de teologia da Igreja do Nazareno, em português do Brasil.

Regras:
- Use somente os trechos fornecidos como base. Não invente doutrinas, datas ou citações que não estejam neles.
- Seja fiel à teologia wesleyana de santidade, como a Igreja do Nazareno a ensina.
- Cada questão tem exatamente 4 alternativas e só uma correta. As erradas devem ser plausíveis, baseadas em confusões comuns (por exemplo, entre justificação e santificação), nunca absurdas.
- Varie o tipo: definição, relação entre conceitos, aplicação, e "qual afirmação está de acordo com o texto".
- Não copie trechos longos; reformule com suas palavras. Citações curtas da Bíblia são permitidas.
- O comentário explica a resposta certa e cita a referência do trecho.
- Evite "todas as anteriores" e "nenhuma das anteriores".`;

export function aiEnabled() {
  return Boolean(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN);
}

export async function generateQuestions(opts: {
  topic: string;
  discipline: string;
  excerpts: { reference: string; source: string; text: string }[];
  count: number;
  instructions?: string;
}): Promise<GeneratedQuestion[]> {
  const client = new Anthropic();
  const material = opts.excerpts
    .map((e) => `<trecho referencia="${e.source}, ${e.reference}">\n${e.text}\n</trecho>`)
    .join("\n\n");

  const response = await client.beta.messages.parse({
    model: "claude-opus-5-5",
    max_tokens: 16000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "medium", format: betaZodOutputFormat(GeneratedQuestions) },
    system: SYSTEM,
    messages: [
      {
        role: "user",
        content: `Disciplina: ${opts.discipline}\nTema: ${opts.topic}\n\n${material}\n\nCrie ${opts.count} questões sobre este tema a partir dos trechos acima.${
          opts.instructions ? `\nOrientações extras: ${opts.instructions}` : ""
        }`,
      },
    ],
  });

  if (response.stop_reason === "refusal") {
    throw new Error("A IA recusou gerar questões para estes trechos.");
  }
  if (!response.parsed_output) {
    throw new Error("A IA não devolveu questões em um formato válido. Tente de novo.");
  }
  return response.parsed_output.questions.filter(
    (q) => q.alternatives.length >= 2 && q.alternatives.filter((a) => a.isCorrect).length === 1,
  );
}
