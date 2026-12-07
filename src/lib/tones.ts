import "server-only";
import { cache } from "react";
import { db } from "./db";

/** Cada disciplina com materiais recebe um dos degradês da marca, na ordem em que aparece. */
export const disciplineTones = cache(async () => {
  const rows = await db.discipline.findMany({
    where: { topics: { some: { materials: { some: {} } } } },
    orderBy: { order: "asc" },
    select: { id: true },
  });
  return new Map(rows.map((d, i) => [d.id, i % 3]));
});
