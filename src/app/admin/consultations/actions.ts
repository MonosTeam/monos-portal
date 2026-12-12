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
  revalidatePath(`/consult/${slug}`, "layout");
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

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim() || undefined;

// Stage 3: publish the agreement for the client to sign (or reset a signature).
export async function updateAgreement(form: FormData) {
  await requireAdmin();
  const slug = String(form.get("slug"));
  if (!CONSULT_CLIENTS[slug]) throw new Error("Unknown client");
  const state = await getState(slug);
  const prev = state.agreement ?? {};
  const reset = form.get("resetSignature") === "on";
  state.agreement = {
    ready: form.get("ready") === "on",
    title: str(form, "title"),
    body: str(form, "body"),
    fileUrl: str(form, "fileUrl"),
    signedName: reset ? undefined : prev.signedName,
    signedAt: reset ? undefined : prev.signedAt,
    signedEmail: reset ? undefined : prev.signedEmail,
  };
  await saveState(slug, state);
  revalidatePath("/admin/consultations");
  revalidatePath(`/consult/${slug}`, "layout");
}

// Stage 4: amount + payment link. Only Aisha marks it paid (never the client).
export async function updatePayment(form: FormData) {
  await requireAdmin();
  const slug = String(form.get("slug"));
  if (!CONSULT_CLIENTS[slug]) throw new Error("Unknown client");
  const state = await getState(slug);
  const prev = state.payment ?? {};
  const paid = form.get("paid") === "on";
  state.payment = {
    ready: form.get("ready") === "on",
    amount: str(form, "amount"),
    description: str(form, "description"),
    link: str(form, "link"),
    bankNote: str(form, "bankNote"),
    paidAt: paid ? prev.paidAt ?? new Date().toISOString() : undefined,
  };
  await saveState(slug, state);
  revalidatePath("/admin/consultations");
  revalidatePath(`/consult/${slug}`, "layout");
}
