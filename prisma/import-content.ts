/**
 * Importa os materiais da pasta content/ para o banco.
 *   npm run content:import              -> cria o que ainda não existe
 *   npm run content:import -- --atualizar -> também reescreve materiais existentes
 */
import { PrismaClient } from "@prisma/client";
import { importContent } from "./content";

// Carrega o .env da raiz (o tsx não faz isso sozinho, ao contrário do Prisma CLI).
try {
  process.loadEnvFile();
} catch {
  // sem .env: usa as variáveis já definidas no ambiente
}

const db = new PrismaClient();

importContent(db, { update: process.argv.includes("--atualizar") })
  .then((s) =>
    console.log(
      `Conteúdo importado: ${s.disciplinas} disciplina(s) e ${s.temas} tema(s) novos; ` +
        `${s.criados} material(is) criado(s), ${s.atualizados} atualizado(s), ${s.mantidos} mantido(s).`,
    ),
  )
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
