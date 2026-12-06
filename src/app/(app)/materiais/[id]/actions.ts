"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";

export async function toggleRead(materialId: string) {
  const user = await requireUser();
  const existing = await db.readingProgress.findUnique({
    where: { userId_materialId: { userId: user.id, materialId } },
  });
  if (existing) await db.readingProgress.delete({ where: { id: existing.id } });
  else await db.readingProgress.create({ data: { userId: user.id, materialId } });
  revalidatePath(`/materiais/${materialId}`);
}
