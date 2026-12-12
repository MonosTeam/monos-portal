import Link from "next/link";
import { fmtUK } from "@/lib/consult/config";
import { getDraft, getState, getSubmission, journey, requireConsultClient } from "@/lib/consult/server";
import { Countdown } from "./Countdown";

export const dynamic = "force-dynamic";

export default async function ConsultOverview({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { client: c } = await requireConsultClient(slug);
  const [draft, sub, state] = await Promise.all([getDraft(slug), getSubmission(slug), getState(slug)]);
  const stages = journey(c, state, !!sub, !!draft);
  const done = stages.filter((s) => s.state === "done").length;
  const next = stages.find((s) => s.state === "now");
  const due = `${fmtUK(c.formDueISO, { weekday: "long", day: "numeric", month: "long" })}, ${fmtUK(c.formDueISO, { hour: "numeric", hour12: true }).replace(" ", "")}`;
  const firstName = String(sub?.answers.full_name ?? draft?.answers.full_name ?? c.clientName).split(" ")[0];
  const meetDay = fmtUK(c.meetingStartISO, { weekday: "short", day: "numeric", month: "long", year: "numeric" });
  const meetTime = `${fmtUK(c.meetingStartISO, { hour: "2-digit", minute: "2-digit" })} to ${fmtUK(c.meetingEndISO, { hour: "2-digit", minute: "2-digit" })}`;
  const a = state.agreement ?? {};
  const p = state.payment ?? {};
  const unlocked = c.locked.filter((l) => state.unlocked[l.id]).length;

  return (
    <>
      <section className="mg-hero">
        <p className="mg-eyebrow">Welcome, {firstName}</p>
        <h2>{c.businessLabel}</h2>
        <div className="mg-pills">
          <span className="mg-pill">{meetDay} at {fmtUK(c.meetingStartISO, { hour: "2-digit", minute: "2-digit" })}</span>
          <span className="mg-pill">{meetTime} (UK time)</span>
          {c.location && <span className="mg-pill">At {c.location}</span>}
          <span className="mg-pill">With Aisha Ansari</span>
        </div>
        <div className="mg-stats">
          <div className="mg-stat"><div className="k">Form</div><div className="v">{sub ? "Done" : draft ? "Started" : "To do"}</div><div className="s">{sub ? "submitted" : `due ${fmtUK(c.formDueISO, { weekday: "short", hour: "numeric", hour12: true })}`}</div></div>
          <div className="mg-stat"><div className="k">Meeting</div><div className="v num"><Countdown to={c.meetingStartISO} done="Done" /></div><div className="s">until we meet</div></div>
          <div className="mg-stat"><div className="k">Agreement</div><div className="v">{a.signedAt ? "Signed" : a.ready ? "Ready" : "Next"}</div><div className="s">{a.signedAt ? fmtUK(a.signedAt, { day: "numeric", month: "short" }) : "after the meeting"}</div></div>
          <div className="mg-stat"><div className="k">Strategy</div><div className="v num">{unlocked}/{c.locked.length}</div><div className="s">sections unlocked</div></div>
        </div>
        {!sub && (
          <div className="mg-countbox"><span className="k">Form due in</span><span className="v num"><Countdown to={c.formDueISO} done="Due now, please submit" /></span></div>
        )}
      </section>

      <div className="mg-grid mg-gmain">
        <section className="mg-card">
          <div className="mg-card-h"><h3>Your journey</h3><span className="muted">{done} of {stages.length} complete</span></div>
          <div className="mg-progress"><div style={{ width: `${Math.max(4, (done / stages.length) * 100)}%` }} /></div>
          <div className="mg-steps" style={{ marginTop: 8 }}>
            {stages.map((s, i) => (
              <Link key={s.id} href={s.href} className={`mg-step ${s.state}`}>
                <span className="n">{s.state === "done" ? "✓" : i + 1}</span>
                <span><b>{s.title}</b><span className="d">{s.detail}</span></span>
                <span className={`mg-chip ${s.state === "done" ? "green" : s.state === "now" ? "ink" : ""}`}>{s.state === "done" ? "Done" : s.state === "now" ? "Open" : "Locked"}</span>
              </Link>
            ))}
          </div>
        </section>

        <section className="mg-card">
          <div className="mg-card-h"><h3>Next step</h3></div>
          {!sub ? (
            <>
              <p style={{ margin: 0 }}>Complete your consultation form by <b>{due}</b> so Aisha can prepare your strategy before the meeting. It&apos;s mostly tap-to-answer and takes about 10 minutes.</p>
              <Link href={`/consult/${slug}/form`} className="mg-btn primary lg block" style={{ marginTop: 16 }}>{draft ? "Continue your form" : "Start your form"}</Link>
            </>
          ) : next ? (
            <>
              <p style={{ margin: 0 }}><b>{next.title}</b>: {next.detail}.</p>
              <Link href={next.href} className="mg-btn primary lg block" style={{ marginTop: 16 }}>Open {next.title.toLowerCase()}</Link>
            </>
          ) : (
            <p style={{ margin: 0 }}>You&apos;re all caught up. We&apos;ll unlock the next stage here as soon as it&apos;s ready.</p>
          )}
          {p.paidAt && <p className="mg-alert green" style={{ marginTop: 14 }}>Payment received. Thank you!</p>}
        </section>
      </div>

      <section className="mg-card">
        <div className="mg-card-h"><h3>How this portal works</h3></div>
        <div className="mg-grid mg-g3">
          <div><p className="mg-eyebrow">Before the meeting</p><p style={{ margin: "6px 0 0" }}>Fill in the quick consultation form so Aisha arrives with ideas built around your business.</p></div>
          <div><p className="mg-eyebrow">After the meeting</p><p style={{ margin: "6px 0 0" }}>Review and sign your agreement online, then complete payment securely from the Payment page.</p></div>
          <div><p className="mg-eyebrow">Your strategy</p><p style={{ margin: "6px 0 0" }}>Your brand strategy, marketing plan and content calendar unlock here as each one is delivered.</p></div>
        </div>
      </section>
    </>
  );
}
