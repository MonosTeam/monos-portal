"use server";
import { revalidatePath } from "next/cache";
import { randomBytes } from "crypto";
import { createServiceClient } from "@/lib/supabase-server";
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

// Creates the client's normal MONOS portal login WITHOUT sending any email (Aisha contacts clients herself).
// A temporary password is generated and shown to the admin; the client signs in at /login and can change it at /set-password.
export async function createConsultLogin(form: FormData) {
  await requireAdmin();
  const slug = String(form.get("slug"));
  const c = CONSULT_CLIENTS[slug];
  if (!c) throw new Error("Unknown client");
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error("Enter a valid email");
  const state = await getState(slug);
  const db = createServiceClient();
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
  const password = Array.from(randomBytes(12), (b) => alphabet[b % alphabet.length]).join("");
  const { error } = await db.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: c.clientName } });
  if (error && !/already been registered|already exists/i.test(error.message)) throw new Error(error.message);
  state.email = email;
  state.loginCreatedAt = new Date().toISOString();
  state.tempPassword = error ? undefined : password; // existing accounts keep their own password
  await saveState(slug, state);
  revalidatePath("/admin/consultations");
  revalidatePath("/admin");
}
