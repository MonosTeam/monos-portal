"use server";
import { revalidatePath } from "next/cache";
import { createServiceClient } from "@/lib/supabase-server";
import { sendEmail, ADMIN_EMAIL } from "@/lib/email";
import { requireUser } from "@/lib/data";
import { requiredMissing, type Answers } from "@/lib/consult/config";
import {
  BUCKET, answersToHtml, getState, meetingLine, paths, requireConsultClient, saveDraftFile, saveState, saveSubmission,
  signedUrls, type Submission,
} from "@/lib/consult/server";

export async function saveDraft(slug: string, answers: Answers, files: Submission["files"]) {
  const { isAdmin } = await requireConsultClient(slug);
  if (isAdmin) return { savedAt: new Date().toISOString() }; // admin preview never overwrites the client's answers
  await saveDraftFile(slug, answers, files);
  return { savedAt: new Date().toISOString() };
}

// Browser uploads go straight to storage with a one-time signed URL, so no file passes through the server.
export async function getUploadUrl(slug: string, fileName: string) {
  await requireConsultClient(slug);
  const path = `${paths.files(slug)}${Date.now()}-${fileName.replace(/[^\w.\-]/g, "_").slice(-80)}`;
  const { data, error } = await createServiceClient().storage.from(BUCKET).createSignedUploadUrl(path);
  if (error || !data) throw new Error(error?.message ?? "Upload not available");
  return { path, token: data.token };
}

export async function submitConsultation(slug: string, answers: Answers, files: Submission["files"]) {
  const { client } = await requireConsultClient(slug);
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

// The client signs by typing their full name. Stored with the time and their login email, then Aisha is notified.
export async function signAgreement(slug: string, signedName: string) {
  const { client, isAdmin } = await requireConsultClient(slug);
  if (isAdmin) throw new Error("Admin preview: signing is disabled.");
  if (signedName.trim().length < 3) throw new Error("Type your full name to sign.");
  const { user } = await requireUser();
  const state = await getState(slug);
  if (!state.agreement?.ready) throw new Error("The agreement is not ready yet.");
  if (state.agreement.signedAt) return { ok: true };
  state.agreement = { ...state.agreement, signedName: signedName.trim().slice(0, 120), signedAt: new Date().toISOString(), signedEmail: user.email ?? undefined };
  await saveState(slug, state);
  try {
    await sendEmail({
      to: ADMIN_EMAIL,
      subject: `Agreement signed: ${client.clientName}`,
      html: `<p>${state.agreement.signedName} (${user.email}) signed “${state.agreement.title || "Service agreement"}” in the portal.</p><p>Next: set the payment amount and link in Admin &gt; Consultations.</p>`,
    });
  } catch (e) { console.error("[consult] sign notify failed", e); }
  revalidatePath(`/consult/${slug}`, "layout");
  return { ok: true };
}
