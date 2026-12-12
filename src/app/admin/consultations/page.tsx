import { requireAdmin } from "@/lib/data";
import { CONSULT_CLIENTS, fmtUK } from "@/lib/consult/config";
import { answersToHtml, getDraft, getState, getSubmission, meetingLine, signedUrls } from "@/lib/consult/server";
import { createConsultLogin, updateConsultState } from "./actions";

export const dynamic = "force-dynamic";

export default async function ConsultationsAdmin() {
  await requireAdmin();
  const clients = await Promise.all(Object.values(CONSULT_CLIENTS).map(async (c) => {
    const [sub, draft, state] = await Promise.all([getSubmission(c.slug), getDraft(c.slug), getState(c.slug)]);
    const shown = sub ?? draft;
    const files = shown ? await signedUrls(shown.files, 3600) : [];
    return { c, sub, draft, state, shown, files };
  }));

  return (
    <div className="space-y-8">
      <div>
        <h1 className="h1">Consultations</h1>
        <p className="text-muted mt-2">Brand &amp; marketing consultation portals. Clients sign in at <code>/login</code> with their email, like website clients, and land on their consultation.</p>
      </div>
      {clients.map(({ c, sub, draft, state, shown, files }) => (
        <section key={c.slug} id={c.slug} className="card space-y-5 scroll-mt-24">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-display uppercase text-2xl tracking-wide">{c.clientName}{shown?.answers.business_name ? ` · ${String(shown.answers.business_name)}` : ""}</h2>
              <p className="text-sm text-muted">Meeting: {meetingLine(c)} · Form due {fmtUK(c.formDueISO, { weekday: "short", day: "numeric", month: "short", hour: "numeric", hour12: true })}</p>
              <p className="text-sm text-muted">Login: {state.email ? <b className="text-ink">{state.email}</b> : <span className="text-warn">no email yet</span>}{state.loginCreatedAt ? ` · login created ${fmtUK(state.loginCreatedAt, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}` : ""}</p>
            </div>
            <span className={`rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider ${sub ? "bg-ok/15 text-ok" : draft ? "bg-highlight/15 text-highlight" : "bg-field text-muted"}`}>
              {sub ? `Submitted ${fmtUK(sub.submittedAt, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}` : draft ? `Draft saved ${fmtUK(draft.savedAt, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}` : "Not started"}
            </span>
          </div>

          <form action={createConsultLogin} className="space-y-3 rounded-2xl border border-line p-4">
            <input type="hidden" name="slug" value={c.slug} />
            <div className="flex flex-wrap items-end gap-3">
              <div className="flex-1 min-w-60"><label className="label">{c.clientName}&apos;s email (their portal login)</label><input name="email" type="email" required className="input" defaultValue={state.email ?? ""} /></div>
              <button className="btn">{state.loginCreatedAt ? "Update login" : "Create login"}</button>
              <a href={`/consult/${c.slug}`} className="btn-ghost">View as client</a>
            </div>
            <p className="text-xs text-muted">No email is sent. Send the details below to {c.clientName} yourself.</p>
            {state.email && state.loginCreatedAt && (
              <div className="rounded-xl bg-field border border-line p-3 text-sm space-y-1">
                <p>Sign in: <b>{(process.env.NEXT_PUBLIC_SITE_URL || "https://monos-portal.netlify.app") + "/login"}</b></p>
                <p>Email: <b>{state.email}</b></p>
                <p>Password: {state.tempPassword ? <b className="font-mono">{state.tempPassword}</b> : <span className="text-muted">their existing portal password (or &quot;Email me a sign-in link&quot;)</span>}</p>
                <p className="text-muted text-xs">They can change the password after signing in at /set-password.</p>
              </div>
            )}
          </form>

          <form action={updateConsultState} className="space-y-4 rounded-2xl border border-line p-4">
            <input type="hidden" name="slug" value={c.slug} />
            <p className="font-bold">Portal controls</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <div><label className="label">Meeting link (Zoom, Meet, Teams…)</label><input name="meetingLink" className="input" defaultValue={state.meetingLink ?? ""} placeholder="https://" /></div>
              <div><label className="label">Note shown under the meeting</label><input name="meetingNote" className="input" defaultValue={state.meetingNote ?? ""} /></div>
            </div>
            {c.locked.map((l) => (
              <div key={l.id} className="rounded-xl bg-field border border-line p-3">
                <label className="flex items-center gap-2 font-medium"><input type="checkbox" name={`unlock_${l.id}`} defaultChecked={!!state.unlocked[l.id]} /> Unlock “{l.title}”</label>
                <textarea name={`content_${l.id}`} className="input mt-2" rows={3} defaultValue={state.content[l.id] ?? ""} placeholder={`What ${c.clientName} sees when unlocked. Links are fine.`} />
              </div>
            ))}
            <button className="btn">Save portal</button>
          </form>

          {shown ? (
            <details open={!!sub} className="rounded-2xl border border-line p-4">
              <summary className="cursor-pointer font-bold">{sub ? "Submitted answers" : "Draft answers so far (not submitted yet)"}</summary>
              <div className="consult-answers text-sm mt-3" dangerouslySetInnerHTML={{ __html: answersToHtml(shown.answers, files) }} />
            </details>
          ) : <p className="text-sm text-muted">No answers yet.</p>}
        </section>
      ))}
    </div>
  );
}
