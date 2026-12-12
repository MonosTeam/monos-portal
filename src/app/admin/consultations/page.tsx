import { requireAdmin } from "@/lib/data";
import { CONSULT_CLIENTS, fmtUK } from "@/lib/consult/config";
import { answersToHtml, getDraft, getState, getSubmission, meetingLine, signedUrls } from "@/lib/consult/server";
import { updateConsultState } from "./actions";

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
        <p className="text-muted mt-2">Brand &amp; marketing consultation portals. Clients sign in at <code>/consult</code> with their client ID and access code.</p>
      </div>
      {clients.map(({ c, sub, draft, state, shown, files }) => (
        <section key={c.slug} className="card space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-display uppercase text-2xl tracking-wide">{c.clientName}{shown?.answers.business_name ? ` · ${String(shown.answers.business_name)}` : ""}</h2>
              <p className="text-sm text-muted">Meeting: {meetingLine(c)} · Form due {fmtUK(c.formDueISO, { weekday: "short", day: "numeric", month: "short", hour: "numeric", hour12: true })}</p>
              <p className="text-sm text-muted">Client ID: <b className="text-ink">{c.logins.join(" or ")}</b></p>
            </div>
            <span className={`rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider ${sub ? "bg-ok/15 text-ok" : draft ? "bg-highlight/15 text-highlight" : "bg-field text-muted"}`}>
              {sub ? `Submitted ${fmtUK(sub.submittedAt, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}` : draft ? `Draft saved ${fmtUK(draft.savedAt, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}` : "Not started"}
            </span>
          </div>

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
