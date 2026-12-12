import "server-only";
import { createHash, createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createServiceClient } from "@/lib/supabase-server";
import { CONSULT_CLIENTS, FORM, type Answers, type ConsultClient, type Field, fmtUK } from "./config";

// Consultation portals keep their data in the existing private "client-files" bucket
// under consult/<slug>/, so they need no database migration and stay on the free tier.
export const BUCKET = "client-files";
const COOKIE = "monos_consult";
const DAYS = 30;

function secret() {
  const s = process.env.CONSULT_SESSION_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!s) throw new Error("No session secret configured");
  return s;
}

function sign(payload: string) {
  return createHmac("sha256", secret()).update(payload).digest("base64url");
}

export function sha256(text: string) {
  return createHash("sha256").update(text).digest("hex");
}

export function checkLogin(login: string, code: string): ConsultClient | null {
  const id = login.trim().toLowerCase();
  const hash = Buffer.from(sha256(code.trim().toUpperCase()));
  for (const c of Object.values(CONSULT_CLIENTS)) {
    const expected = Buffer.from(c.accessCodeSha256);
    if ((c.logins.includes(id) || c.slug === id) && expected.length === hash.length && timingSafeEqual(expected, hash)) return c;
  }
  return null;
}

export async function startSession(slug: string) {
  const exp = Date.now() + DAYS * 864e5;
  const payload = `${slug}.${exp}`;
  (await cookies()).set(COOKIE, `${payload}.${sign(payload)}`, { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: DAYS * 86400 });
}

export async function endSession() {
  (await cookies()).delete(COOKIE);
}

export async function sessionSlug(): Promise<string | null> {
  const raw = (await cookies()).get(COOKIE)?.value;
  if (!raw) return null;
  const [slug, exp, sig] = raw.split(".");
  if (!slug || !exp || !sig) return null;
  const good = Buffer.from(sign(`${slug}.${exp}`));
  const given = Buffer.from(sig);
  if (good.length !== given.length || !timingSafeEqual(good, given)) return null;
  if (Number(exp) < Date.now() || !CONSULT_CLIENTS[slug]) return null;
  return slug;
}

export async function requireConsultClient(slug: string): Promise<ConsultClient> {
  const s = await sessionSlug();
  if (!s || s !== slug) redirect("/consult");
  return CONSULT_CLIENTS[slug];
}

// ---------- storage ----------
export type ConsultState = {
  unlocked: Record<string, boolean>;
  content: Record<string, string>;
  meetingLink?: string;
  meetingNote?: string;
};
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
        const rows = ((answers[f.id] as Record<string, string>[]) ?? []).filter((r) => Object.values(r ?? {}).some((x) => String(x ?? "").trim()));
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
