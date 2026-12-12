import "server-only";
import { redirect } from "next/navigation";
import { createServiceClient } from "@/lib/supabase-server";
import { requireUser } from "@/lib/data";
import { CONSULT_CLIENTS, FORM, type Answers, type ConsultClient, type Field, fmtUK } from "./config";

// Consultation portals keep their data in the existing private "client-files" bucket
// under consult/<slug>/, so they need no database migration and stay on the free tier.
export const BUCKET = "client-files";

// Access: the client signs in to the normal portal (/login) with the email Aisha invited.
// Their email is kept in consult/<slug>/state.json, so it can be set from the admin page without a redeploy.
export async function requireConsultClient(slug: string) {
  const c = CONSULT_CLIENTS[slug];
  if (!c) redirect("/");
  const { user, profile } = await requireUser();
  const isAdmin = profile?.role === "admin";
  if (!isAdmin) {
    const state = await getState(slug);
    if (!state.email || state.email !== (user.email ?? "").toLowerCase()) redirect("/");
  }
  return { client: c, isAdmin };
}

// Which consultation portal (if any) belongs to this signed-in email.
export async function consultSlugForEmail(email: string | undefined | null) {
  if (!email) return null;
  const e = email.toLowerCase();
  for (const slug of Object.keys(CONSULT_CLIENTS)) {
    if ((await getState(slug)).email === e) return slug;
  }
  return null;
}

// ---------- storage ----------
export type ConsultState = {
  unlocked: Record<string, boolean>;
  content: Record<string, string>;
  meetingLink?: string;
  meetingNote?: string;
  email?: string;
  loginCreatedAt?: string;
  tempPassword?: string; // admin-only (state.json is private, service-role only)
  agreement?: Agreement;
  payment?: Payment;
  firstSeenAt?: string; // first time the client (not admin) opened their portal
};
// Stage 3: Aisha publishes the agreement after the consultation; the client reads it and signs by typing their name.
export type Agreement = { ready?: boolean; title?: string; body?: string; fileUrl?: string; signedName?: string; signedAt?: string; signedEmail?: string };
// Stage 4: Aisha sets the amount and a payment link. It only counts as paid when Aisha marks it paid (never on a client click).
export type Payment = { ready?: boolean; amount?: string; description?: string; link?: string; bankNote?: string; paidAt?: string };

export type Stage = { id: "form" | "meeting" | "agreement" | "payment" | "strategy"; title: string; href: string; state: "done" | "now" | "locked"; detail: string };

export function journey(c: ConsultClient, state: ConsultState, submitted: boolean, drafted: boolean): Stage[] {
  const base = `/consult/${c.slug}`;
  const meetingDone = Date.now() > new Date(c.meetingEndISO).getTime();
  const a = state.agreement ?? {};
  const p = state.payment ?? {};
  const unlocked = c.locked.filter((l) => state.unlocked[l.id]).length;
  const list = [
    { id: "form", title: "Consultation form", href: `${base}/form`, done: submitted, open: true, detail: submitted ? "Submitted, thank you" : drafted ? "In progress, about 10 minutes" : "About 10 minutes" },
    { id: "meeting", title: "Consultation meeting", href: `${base}/meeting`, done: meetingDone, open: true, detail: `${fmtUK(c.meetingStartISO, { weekday: "short", day: "numeric", month: "short" })}, ${fmtUK(c.meetingStartISO, { hour: "2-digit", minute: "2-digit" })}${c.location ? ` at ${c.location}` : ""}` },
    { id: "agreement", title: "Agreement", href: `${base}/agreement`, done: !!a.signedAt, open: !!a.ready, detail: a.signedAt ? `Signed ${fmtUK(a.signedAt, { day: "numeric", month: "short" })}` : a.ready ? "Ready to sign" : "Unlocks after your consultation" },
    { id: "payment", title: "Payment", href: `${base}/payment`, done: !!p.paidAt, open: !!p.ready && !!a.signedAt, detail: p.paidAt ? "Paid, thank you" : p.ready && a.signedAt ? `${p.amount ?? ""} due`.trim() : "Unlocks once your agreement is signed" },
    { id: "strategy", title: "Your strategy", href: `${base}/strategy`, done: c.locked.length > 0 && unlocked === c.locked.length, open: unlocked > 0, detail: unlocked ? `${unlocked} of ${c.locked.length} sections ready` : "Unlocks after payment" },
  ] as const;
  return list.map((x) => ({ id: x.id, title: x.title, href: x.href, state: x.done ? "done" : x.open ? "now" : "locked", detail: x.detail }));
}
export type Submission = { submittedAt: string; answers: Answers; files: { path: string; name: string }[] };

async function readJson<T>(path: string): Promise<T | null> {
  const db = createServiceClient();
  const { data, error } = await db.storage.from(BUCKET).download(path);
  if (error || !data) return null;
  try { return JSON.parse(await data.text()) as T; } catch { return null; }
}

async function writeJson(path: string, value: unknown) {
  const db = createServiceClient();
  const { error } = await db.storage.from(BUCKET).upload(path, new Blob([JSON.stringify(value)], { type: "application/json" }), { upsert: true, contentType: "application/json" });
  if (error) throw new Error(error.message);
}

export const paths = {
  draft: (slug: string) => `consult/${slug}/draft.json`,
  submission: (slug: string) => `consult/${slug}/submission.json`,
  history: (slug: string, ts: string) => `consult/${slug}/history/${ts}.json`,
  state: (slug: string) => `consult/${slug}/state.json`,
  files: (slug: string) => `consult/${slug}/files/`,
};

export const getDraft = (slug: string) => readJson<{ savedAt: string; answers: Answers; files: Submission["files"] }>(paths.draft(slug));
export const getSubmission = (slug: string) => readJson<Submission>(paths.submission(slug));
export async function getState(slug: string): Promise<ConsultState> {
  return (await readJson<ConsultState>(paths.state(slug))) ?? { unlocked: {}, content: {} };
}
export const saveDraftFile = (slug: string, answers: Answers, files: Submission["files"]) => writeJson(paths.draft(slug), { savedAt: new Date().toISOString(), answers, files });
export const saveState = (slug: string, state: ConsultState) => writeJson(paths.state(slug), state);
export async function saveSubmission(slug: string, sub: Submission) {
  await writeJson(paths.submission(slug), sub);
  await writeJson(paths.history(slug, sub.submittedAt.replace(/[:.]/g, "-")), sub);
}

export async function signedUrls(files: Submission["files"], seconds = 60 * 60 * 24 * 7) {
  const db = createServiceClient();
  return Promise.all(files.map(async (f) => {
    const { data } = await db.storage.from(BUCKET).createSignedUrl(f.path, seconds);
    return { ...f, url: data?.signedUrl ?? null };
  }));
}

// ---------- rendering answers (admin page + email) ----------
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));

function valueText(f: Field, v: unknown): string {
  if (Array.isArray(v)) return v.join(", ");
  return String(v ?? "").trim();
}

export function answersToHtml(answers: Answers, files: { name: string; url: string | null }[]) {
  let html = "";
  for (const s of FORM) {
    html += `<h3 style="margin:24px 0 8px;font-size:15px;text-transform:uppercase;letter-spacing:.04em;color:#d23b2c">${esc(s.title)}</h3>`;
    for (const f of s.fields) {
      if (f.type === "files") {
        html += `<p style="margin:6px 0"><b>${esc(f.label)}</b><br>${files.length ? files.map((x) => x.url ? `<a href="${esc(x.url)}">${esc(x.name)}</a>` : esc(x.name)).join("<br>") : "<i>None uploaded</i>"}</p>`;
      } else if (f.type === "repeat") {
        const rows = ((answers[f.id] as Record<string, unknown>[]) ?? []).filter((r) => Object.values(r ?? {}).some((x) => (Array.isArray(x) ? x.length > 0 : String(x ?? "").trim())));
        if (!rows.length) html += `<p style="margin:6px 0"><i>No ${esc(f.label.toLowerCase())} added</i></p>`;
        rows.forEach((r, i) => {
          html += `<div style="border-left:3px solid #d23b2c;padding:4px 0 4px 12px;margin:10px 0"><b>${esc(f.itemLabel)} ${i + 1}</b>`;
          for (const sf of f.fields) { const t = valueText(sf, r[sf.id]); if (t) html += `<br><span style="color:#5f595b">${esc(sf.label)}:</span> ${esc(t)}`; }
          html += `</div>`;
        });
      } else {
        const t = valueText(f, answers[f.id]);
        html += `<p style="margin:6px 0"><b>${esc(f.label)}</b><br>${t ? esc(t).replace(/\n/g, "<br>") : "<i>—</i>"}</p>`;
      }
    }
  }
  return html;
}

export function meetingLine(c: ConsultClient) {
  return `${fmtUK(c.meetingStartISO, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}, ${fmtUK(c.meetingStartISO, { hour: "2-digit", minute: "2-digit" })} to ${fmtUK(c.meetingEndISO, { hour: "2-digit", minute: "2-digit" })} (UK time)`;
}
