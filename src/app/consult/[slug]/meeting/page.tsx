import { fmtUK } from "@/lib/consult/config";
import { getState, requireConsultClient } from "@/lib/consult/server";
import { Countdown } from "../Countdown";

export const dynamic = "force-dynamic";

export default async function MeetingPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { client: c } = await requireConsultClient(slug);
  const state = await getState(slug);
  const day = fmtUK(c.meetingStartISO, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const time = `${fmtUK(c.meetingStartISO, { hour: "2-digit", minute: "2-digit" })} to ${fmtUK(c.meetingEndISO, { hour: "2-digit", minute: "2-digit" })}`;
  return (
    <>
      <section className="mg-hero">
        <p className="mg-eyebrow">Your consultation meeting</p>
        <h2>{c.meetingTitle}</h2>
        <div className="mg-pills"><span className="mg-pill">{day}</span><span className="mg-pill">{time} (UK time)</span>{c.location && <span className="mg-pill">At {c.location}</span>}<span className="mg-pill">45 minutes</span></div>
        <div className="mg-countbox"><span className="k">Starts in</span><span className="v num"><Countdown to={c.meetingStartISO} done="Live now or finished" /></span></div>
      </section>
      <div className="mg-grid mg-g2">
        <section className="mg-card">
          <div className="mg-card-h"><h3>{c.location ? "Where we're meeting" : "Join the call"}</h3></div>
          {c.location && <p style={{ margin: "0 0 12px" }}>In person at <b>{c.location}</b>, {fmtUK(c.meetingStartISO, { weekday: "long", day: "numeric", month: "long" })}, {time}.</p>}
          {state.meetingLink
            ? <a href={state.meetingLink} target="_blank" rel="noreferrer" className="mg-btn primary lg block">{c.location ? "Open directions" : "Join the meeting"}</a>
            : !c.location && <p className="muted" style={{ margin: 0 }}>Your meeting link will appear here before the meeting.</p>}
          {state.meetingNote && <p className="mg-prose" style={{ marginTop: 12 }}>{state.meetingNote}</p>}
          <a href={`/consult/${slug}/calendar.ics`} className="mg-btn block" style={{ marginTop: 12 }}>Add to calendar</a>
        </section>
        <section className="mg-card">
          <div className="mg-card-h"><h3>What we&apos;ll cover</h3></div>
          <ul style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
            <li>Your goals and where the business is today</li>
            <li>Your brand: positioning, look and voice</li>
            <li>Competitors and the gap you can own</li>
            <li>A marketing plan for the next 90 days</li>
            <li>How your other businesses can work together</li>
            <li>Next steps, agreement and timeline</li>
          </ul>
        </section>
      </div>
    </>
  );
}
