import "server-only";
import { existsSync } from "node:fs";
import { join } from "node:path";

/**
 * Os arquivos da marca não vão para o repositório (veja o README).
 * Sem eles, o sistema mostra só o nome do app.
 */
export function hasBrandFiles() {
  return existsSync(join(process.cwd(), "public", "marca", "logo-1-branco.svg"));
}
