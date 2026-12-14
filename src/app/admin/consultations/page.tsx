import { requireAdmin } from "@/lib/data";
import { CONSULT_CLIENTS, fmtUK } from "@/lib/consult/config";
import { answersToHtml, getDraft, getState, getSubmission, journey, meetingLine, signedUrls } from "@/lib/consult/server";
import { createConsultLogin, updateAgreement, updateConsultState, updatePayment } from "./actions";

export const dynamic = "force-dynamic";

const AGREEMENT_TEMPLATE = `This agreement is between MONOS Group ("MONOS") and [CLIENT NAME / BUSINESS] ("the Client").

1. SERVICES
MONOS will deliver: [e.g. Brand Strategy, Marketing Plan & 90-Day Roadmap, Content & Social Calendar].

2. TIMELINE
Work starts once this agreement is signed and payment is received. Delivery by: [DATE].

3. FEES & PAYMENT
Total fee: £[AMOUNT]. Payable [in full / 75% on signing, 25% on delivery] via the Payment page in this portal.

4. REVISIONS
Includes [1] round of revisions per deliverable.

5. CONFIDENTIALITY
Both parties keep each other's business information confidential.

6. OWNERSHIP
On full payment, the Client owns the final deliverables. MONOS may show the work in its portfolio unless the Client asks otherwise.

7. CANCELLATION
[Cancellation terms].`;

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
              <p className="text-sm text-muted">Login: {state.email ? <b className="text-ink">{state.email}</b> : <span className="text-warn">no email yet</span>}{state.loginCreatedAt ? ` · login created ${fmtUK(state.loginCreatedAt, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}` : ""}{state.firstSeenAt ? ` · first logged in ${fmtUK(state.firstSeenAt, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}` : state.loginCreatedAt ? " · not logged in yet" : ""}</p>
            </div>
            <span className={`rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider ${sub ? "bg-ok/15 text-ok" : draft ? "bg-highlight/15 text-highlight" : "bg-field text-muted"}`}>
              {sub ? `Submitted ${fmtUK(sub.submittedAt, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}` : draft ? `Draft saved ${fmtUK(draft.savedAt, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}` : "Not started"}
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            {journey(c, state, !!sub, !!draft).map((st, i) => (
              <span key={st.id} className={`rounded-full px-3 py-1 text-xs font-bold ${st.state === "done" ? "bg-ok/15 text-ok" : st.state === "now" ? "bg-highlight/15 text-highlight" : "bg-field text-muted"}`}>{i + 1}. {st.title} · {st.detail}</span>
            ))}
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
              <div><label className="label">Meeting or directions link (optional)</label><input name="meetingLink" className="input" defaultValue={state.meetingLink ?? ""} placeholder="https://" /></div>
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

          <form action={updateAgreement} className="space-y-3 rounded-2xl border border-line p-4">
            <input type="hidden" name="slug" value={c.slug} />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-bold">Stage 3 · Agreement</p>
              <span className={`text-xs font-bold uppercase tracking-wider ${state.agreement?.signedAt ? "text-ok" : state.agreement?.ready ? "text-highlight" : "text-muted"}`}>
                {state.agreement?.signedAt ? `Signed by ${state.agreement.signedName} · ${fmtUK(state.agreement.signedAt, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}` : state.agreement?.ready ? "Published, awaiting signature" : "Not published"}
              </span>
            </div>
            <label className="flex items-center gap-2 font-medium"><input type="checkbox" name="ready" defaultChecked={!!state.agreement?.ready} /> Publish to {c.clientName} (they can read and sign it)</label>
            <div className="grid gap-3 sm:grid-cols-2">
              <div><label className="label">Title</label><input name="title" className="input" defaultValue={state.agreement?.title ?? "Brand & Marketing Services Agreement"} /></div>
              <div><label className="label">PDF link (optional)</label><input name="fileUrl" className="input" defaultValue={state.agreement?.fileUrl ?? ""} placeholder="https://" /></div>
            </div>
            <div><label className="label">Agreement text (edit the [brackets])</label><textarea name="body" className="input font-mono text-xs" rows={12} defaultValue={state.agreement?.body ?? AGREEMENT_TEMPLATE} /></div>
            {state.agreement?.signedAt && <label className="flex items-center gap-2 text-sm text-warn"><input type="checkbox" name="resetSignature" /> Clear the signature (they must sign again)</label>}
            <button className="btn">Save agreement</button>
          </form>

          <form action={updatePayment} className="space-y-3 rounded-2xl border border-line p-4">
            <input type="hidden" name="slug" value={c.slug} />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-bold">Stage 4 · Payment</p>
              <span className={`text-xs font-bold uppercase tracking-wider ${state.payment?.paidAt ? "text-ok" : state.payment?.ready ? "text-highlight" : "text-muted"}`}>
                {state.payment?.paidAt ? `Paid · ${fmtUK(state.payment.paidAt, { day: "numeric", month: "short" })}` : state.payment?.ready ? "Shown to client (after signing)" : "Not set up"}
              </span>
            </div>
            <label className="flex items-center gap-2 font-medium"><input type="checkbox" name="ready" defaultChecked={!!state.payment?.ready} /> Show payment to {c.clientName} once the agreement is signed</label>
            <div className="grid gap-3 sm:grid-cols-2">
              <div><label className="label">Amount shown</label><input name="amount" className="input" defaultValue={state.payment?.amount ?? ""} placeholder="£1,500" /></div>
              <div><label className="label">PayPal / card payment link</label><input name="link" className="input" defaultValue={state.payment?.link ?? ""} placeholder="https://www.paypal.com/ncp/payment/…" /></div>
            </div>
            <div><label className="label">What it covers</label><input name="description" className="input" defaultValue={state.payment?.description ?? ""} placeholder="Brand strategy, 90-day marketing plan and content calendar" /></div>
            <div><label className="label">Extra payment note (optional, e.g. bank transfer details)</label><textarea name="bankNote" className="input" rows={2} defaultValue={state.payment?.bankNote ?? ""} /></div>
            <label className="flex items-center gap-2 font-medium text-ok"><input type="checkbox" name="paid" defaultChecked={!!state.payment?.paidAt} /> Payment received (marks the step green for {c.clientName})</label>
            <button className="btn">Save payment</button>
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
