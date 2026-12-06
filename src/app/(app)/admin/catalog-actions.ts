"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { splitExcerpts } from "@/lib/excerpts";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const num = (f: FormData, k: string) => Number(f.get(k)) || 0;

// Disciplinas e temas
export async function saveDiscipline(formData: FormData) {
  await requireAdmin();
  const id = str(formData, "id");
  const data = { name: str(formData, "name"), description: str(formData, "description") || null, order: num(formData, "order") };
  if (!data.name) return;
  if (id) await db.discipline.update({ where: { id }, data });
  else await db.discipline.create({ data });
  revalidatePath("/admin/disciplinas");
}

export async function deleteDiscipline(id: string) {
  await requireAdmin();
  await db.discipline.delete({ where: { id } });
  revalidatePath("/admin/disciplinas");
}

export async function saveTopic(formData: FormData) {
  await requireAdmin();
  const id = str(formData, "id");
  const data = { name: str(formData, "name"), order: num(formData, "order") };
  if (!data.name) return;
  if (id) await db.topic.update({ where: { id }, data });
  else await db.topic.create({ data: { ...data, disciplineId: str(formData, "disciplineId") } });
  revalidatePath("/admin/disciplinas");
}

export async function deleteTopic(id: string) {
  await requireAdmin();
  await db.topic.delete({ where: { id } });
  revalidatePath("/admin/disciplinas");
}

// Fontes e trechos
export async function saveSource(formData: FormData) {
  await requireAdmin();
  const id = str(formData, "id");
  const data = { title: str(formData, "title"), author: str(formData, "author") || null, kind: str(formData, "kind") || "livro" };
  if (!data.title) return;
  if (id) {
    await db.source.update({ where: { id }, data });
    revalidatePath(`/admin/fontes/${id}`);
  } else {
    const s = await db.source.create({ data });
    redirect(`/admin/fontes/${s.id}`);
  }
}

export async function deleteSource(id: string) {
  await requireAdmin();
  await db.source.delete({ where: { id } });
  redirect("/admin/fontes");
}

export async function addExcerpts(sourceId: string, formData: FormData) {
  await requireAdmin();
  const reference = str(formData, "reference");
  const text = str(formData, "text");
  const bulk = str(formData, "bulk");
  const items = bulk ? splitExcerpts(bulk) : reference && text ? [{ reference, text }] : [];
  if (items.length) await db.excerpt.createMany({ data: items.map((i) => ({ ...i, sourceId })) });
  revalidatePath(`/admin/fontes/${sourceId}`);
}

export async function updateExcerpt(formData: FormData) {
  await requireAdmin();
  const id = str(formData, "id");
  const e = await db.excerpt.update({ where: { id }, data: { reference: str(formData, "reference"), text: str(formData, "text") } });
  revalidatePath(`/admin/fontes/${e.sourceId}`);
}

export async function deleteExcerpt(id: string) {
  await requireAdmin();
  const e = await db.excerpt.delete({ where: { id } });
  revalidatePath(`/admin/fontes/${e.sourceId}`);
}

// Materiais
export async function saveMaterial(formData: FormData) {
  await requireAdmin();
  const id = str(formData, "id");
  const data = {
    title: str(formData, "title"),
    topicId: str(formData, "topicId"),
    order: num(formData, "order"),
    content: str(formData, "content"),
    references: str(formData, "references") || null,
  };
  if (!data.title || !data.topicId || !data.content) return;
  if (id) await db.material.update({ where: { id }, data });
  else await db.material.create({ data });
  revalidatePath("/admin/materiais");
  redirect("/admin/materiais");
}

export async function deleteMaterial(id: string) {
  await requireAdmin();
  await db.material.delete({ where: { id } });
  redirect("/admin/materiais");
}
