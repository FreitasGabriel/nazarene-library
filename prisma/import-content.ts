/**
 * Importa os materiais e o banco de questões da pasta content/ para o banco.
 *   npm run content:import                  -> cria o que ainda não existe
 *   npm run content:import -- --atualizar   -> também reescreve materiais e questões existentes
 *   npm run content:import -- --rascunho    -> questões novas entram como rascunho (padrão: publicadas)
 */
import { PrismaClient } from "@prisma/client";
import { importContent } from "./content";
import { importQuestions } from "./questions";

// Carrega o .env da raiz (o tsx não faz isso sozinho, ao contrário do Prisma CLI).
try {
  process.loadEnvFile();
} catch {
  // sem .env: usa as variáveis já definidas no ambiente
}

const db = new PrismaClient();
const update = process.argv.includes("--atualizar");

async function main() {
  const s = await importContent(db, { update });
  console.log(
    `Conteúdo importado: ${s.disciplinas} disciplina(s) e ${s.temas} tema(s) novos; ` +
      `${s.criados} material(is) criado(s), ${s.atualizados} atualizado(s), ${s.mantidos} mantido(s).`,
  );
  const q = await importQuestions(db, { update, status: process.argv.includes("--rascunho") ? "RASCUNHO" : "PUBLICADA" });
  console.log(`Banco de questões: ${q.criadas} criada(s), ${q.atualizadas} atualizada(s), ${q.mantidas} mantida(s).`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
