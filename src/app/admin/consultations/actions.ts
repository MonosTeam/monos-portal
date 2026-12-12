"use server";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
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

// Gives the client a normal MONOS portal login (Supabase invite email → set password → /login),
// exactly like website clients, then routes them to their consultation after sign-in.
export async function inviteConsultClient(form: FormData) {
  await requireAdmin();
  const slug = String(form.get("slug"));
  const c = CONSULT_CLIENTS[slug];
  if (!c) throw new Error("Unknown client");
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error("Enter a valid email");
  const origin = (await headers()).get("origin") ?? process.env.NEXT_PUBLIC_SITE_URL!;
  const db = createServiceClient();
  const { error } = await db.auth.admin.inviteUserByEmail(email, {
    data: { full_name: c.clientName },
    redirectTo: `${origin}/auth/callback?next=/set-password`,
  });
  // Already registered: they just sign in at /login with their existing password or a sign-in link.
  if (error && !/already been registered/i.test(error.message)) throw new Error(error.message);
  const state = await getState(slug);
  state.email = email;
  state.invitedAt = new Date().toISOString();
  await saveState(slug, state);
  revalidatePath("/admin/consultations");
  revalidatePath("/admin");
}
