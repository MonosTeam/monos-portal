"use server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/data";
import { CONSULT_CLIENTS } from "@/lib/consult/config";
import { getState, saveState } from "@/lib/consult/server";

export async function updateConsultState(form: FormData) {
  await requireAdmin();
  const slug = String(form.get("slug"));
  const c = CONSULT_CLIENTS[slug];
  if (!c) throw new Error("Unknown client");
  const state = await getState(slug);
  state.meetingLink = String(form.get("meetingLink") ?? "").trim() || undefined;
  state.meetingNote = String(form.get("meetingNote") ?? "").trim() || undefined;
  for (const l of c.locked) {
    state.unlocked[l.id] = form.get(`unlock_${l.id}`) === "on";
    state.content[l.id] = String(form.get(`content_${l.id}`) ?? "");
  }
  await saveState(slug, state);
  revalidatePath("/admin/consultations");
  revalidatePath(`/consult/${slug}`);
}
