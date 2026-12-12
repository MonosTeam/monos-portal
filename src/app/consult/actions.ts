"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createServiceClient } from "@/lib/supabase-server";
import { sendEmail, ADMIN_EMAIL } from "@/lib/email";
import { CONSULT_CLIENTS, requiredMissing, type Answers } from "@/lib/consult/config";
import {
  BUCKET, answersToHtml, checkLogin, endSession, meetingLine, paths, saveDraftFile, saveSubmission,
  sessionSlug, signedUrls, startSession, type Submission,
} from "@/lib/consult/server";

export async function consultLogin(_: string | null, form: FormData): Promise<string | null> {
  const client = checkLogin(String(form.get("login") ?? ""), String(form.get("code") ?? ""));
  if (!client) return "That login or access code isn't right. Check your invitation and try again.";
  await startSession(client.slug);
  redirect(`/consult/${client.slug}`);
}

export async function consultLogout() {
  await endSession();
  redirect("/consult");
}

async function mySlug() {
  const slug = await sessionSlug();
  if (!slug) throw new Error("Your session has expired. Please sign in again.");
  return slug;
}

export async function saveDraft(answers: Answers, files: Submission["files"]) {
  const slug = await mySlug();
  await saveDraftFile(slug, answers, files);
  return { savedAt: new Date().toISOString() };
}

// Browser uploads go straight to storage with a one-time signed URL, so no file passes through the server.
export async function getUploadUrl(fileName: string) {
  const slug = await mySlug();
  const path = `${paths.files(slug)}${Date.now()}-${fileName.replace(/[^\w.\-]/g, "_").slice(-80)}`;
  const { data, error } = await createServiceClient().storage.from(BUCKET).createSignedUploadUrl(path);
  if (error || !data) throw new Error(error?.message ?? "Upload not available");
  return { path, token: data.token };
}

export async function submitConsultation(answers: Answers, files: Submission["files"]) {
  const slug = await mySlug();
  const client = CONSULT_CLIENTS[slug];
  const missing = requiredMissing(answers);
  if (missing.length) return { ok: false as const, missing };

  const sub: Submission = { submittedAt: new Date().toISOString(), answers, files };
  await saveSubmission(slug, sub);
  await saveDraftFile(slug, answers, files);

  const linked = await signedUrls(files);
  const site = process.env.NEXT_PUBLIC_SITE_URL || "https://monos-portal.netlify.app";
  const name = String(answers.full_name ?? client.clientName);
  const business = String(answers.business_name ?? "");
  let emailed = false;
  try {
    const r = await sendEmail({
      to: ADMIN_EMAIL,
      subject: `Consultation form submitted: ${name}${business ? ` (${business})` : ""}`,
      html: `<p style="margin:0 0 8px">${name} has completed the pre-meeting form for <b>${meetingLine(client)}</b>.</p>
<p style="margin:0 0 16px"><a href="${site}/admin/consultations" style="display:inline-block;background:#d23b2c;color:#fff;padding:10px 18px;border-radius:999px;text-decoration:none;font-weight:bold">Open in the portal</a></p>
${answersToHtml(answers, linked)}
<p style="color:#5f595b;font-size:12px;margin-top:20px">File links expire in 7 days; the portal always has fresh links.</p>`,
    });
    emailed = r.sent;
  } catch (e) {
    console.error("[consult] notify failed", e);
  }
  revalidatePath(`/consult/${slug}`);
  return { ok: true as const, emailed };
}
