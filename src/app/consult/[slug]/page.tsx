import Link from "next/link";
import { Logo } from "@/components/Logo";
import { fmtUK } from "@/lib/consult/config";
import { getDraft, getState, getSubmission, requireConsultClient } from "@/lib/consult/server";
import { Countdown } from "./Countdown";

export const dynamic = "force-dynamic";
export const metadata = { title: "Your consultation · MONOS" };

export default async function ConsultDashboard({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { client: c, isAdmin } = await requireConsultClient(slug);
  const [draft, sub, state] = await Promise.all([getDraft(slug), getSubmission(slug), getState(slug)]);
  const due = `${fmtUK(c.formDueISO, { weekday: "long", day: "numeric", month: "long" })}, ${fmtUK(c.formDueISO, { hour: "numeric", hour12: true }).replace(" ", "")}`;
  const meetDay = fmtUK(c.meetingStartISO, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const meetTime = `${fmtUK(c.meetingStartISO, { hour: "2-digit", minute: "2-digit" })} to ${fmtUK(c.meetingEndISO, { hour: "2-digit", minute: "2-digit" })}`;
  const status = sub ? "Submitted" : draft ? "In progress" : "Not started";
  const firstName = String(sub?.answers.full_name ?? draft?.answers.full_name ?? c.clientName).split(" ")[0];
  const unlockedCount = c.locked.filter((l) => state.unlocked[l.id]).length;
  const progress = Math.round(((sub ? 1 : draft ? 0.5 : 0) + (Date.now() > new Date(c.meetingEndISO).getTime() ? 1 : 0) + unlockedCount) / (2 + c.locked.length) * 100);

  return (
    <div className="min-h-screen">
      <header className="border-b border-line bg-page/80 backdrop-blur">
        <div className="mx-auto max-w-5xl px-4 h-16 flex items-center justify-between">
          <Logo />
          <div className="flex items-center gap-2">{isAdmin && <a href="/admin/consultations" className="btn-ghost">Admin view</a>}<form action="/auth/signout" method="post"><button className="btn-ghost">Sign out</button></form></div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-8 space-y-6">
        <section className="card relative overflow-hidden">
          <div className="absolute -right-24 -top-24 size-72 rounded-full bg-brand/20 blur-3xl" aria-hidden />
          <p className="text-xs font-bold tracking-[.2em] text-brand uppercase flex items-center gap-2"><span className="onair-dot" /> On air · {c.businessLabel}</p>
          <h1 className="h1 mt-3">Welcome, {firstName}</h1>
          <p className="text-muted mt-3 max-w-2xl">This is your private MONOS portal for your brand &amp; marketing consultation with Aisha Ansari. Complete your consultation form by <b className="text-ink">{due}</b> so Aisha can fully prepare your strategy before you meet.</p>
          <div className="mt-6">
            <div className="flex justify-between text-xs text-muted mb-1.5"><span>Your journey</span><span>{progress}%</span></div>
            <div className="h-2 rounded-full bg-field overflow-hidden"><div className="h-full bg-brand rounded-full" style={{ width: `${Math.max(progress, 4)}%` }} /></div>
          </div>
        </section>

        <div className="grid gap-6 md:grid-cols-2">
          <section className={`card border-2 ${sub ? "border-ok/60" : "border-brand"}`}>
            <div className="flex items-center justify-between gap-3">
              <span className="font-display text-5xl text-brand/80 leading-none">01</span>
              <span className={`rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider ${sub ? "bg-ok/15 text-ok" : "bg-highlight/15 text-highlight"}`}>{status}</span>
            </div>
            <h2 className="font-display uppercase text-2xl tracking-wide mt-4">Consultation form</h2>
            <p className="text-sm text-muted mt-2">Your business, goals, challenges, audience, brand, competitors, current marketing and your other businesses. About 20 to 30 minutes. It saves as you go.</p>
            <div className="mt-4 rounded-xl bg-field border border-line p-4">
              <p className="text-xs uppercase tracking-wider text-muted">Deadline</p>
              <p className="font-bold mt-1">{due}</p>
              {!sub && <p className="text-sm text-highlight mt-1">Time left: <Countdown to={c.formDueISO} done="Deadline passed, please submit as soon as possible" /></p>}
              {sub && <p className="text-sm text-ok mt-1">Submitted {fmtUK(sub.submittedAt, { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}. Thank you!</p>}
            </div>
            <Link href={`/consult/${slug}/form`} className="btn mt-5 w-full">{sub ? "View or update your answers" : draft ? "Continue your form" : "Start your form"}</Link>
          </section>

          <section className="card">
            <div className="flex items-center justify-between gap-3">
              <span className="font-display text-5xl text-brand/80 leading-none">02</span>
              <span className="rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider bg-brand/15 text-brand">Booked</span>
            </div>
            <h2 className="font-display uppercase text-2xl tracking-wide mt-4">Your consultation</h2>
            <p className="text-sm text-muted mt-2">{c.meetingTitle}</p>
            <div className="mt-4 rounded-xl bg-field border border-line p-4 space-y-1">
              <p className="font-bold">{meetDay}</p>
              <p className="text-ink">{meetTime} <span className="text-muted">(UK time) · 45 minutes</span></p>
              <p className="text-sm text-muted">Starts in <Countdown to={c.meetingStartISO} done="Live now or finished" /></p>
            </div>
            {state.meetingLink
              ? <a href={state.meetingLink} target="_blank" rel="noreferrer" className="btn mt-5 w-full">Join the meeting</a>
              : <p className="text-sm text-muted mt-4">Your meeting link will appear here before the call.</p>}
            {state.meetingNote && <p className="text-sm mt-3 whitespace-pre-line">{state.meetingNote}</p>}
            <a href={`/consult/${slug}/calendar.ics`} className="btn-ghost mt-3 w-full">Add to calendar</a>
          </section>
        </div>

        <section>
          <h2 className="font-display uppercase text-2xl tracking-wide">Your strategy</h2>
          <p className="text-sm text-muted mt-1">These sections unlock as Aisha delivers your plan.</p>
          <div className="grid gap-4 mt-4 sm:grid-cols-2 lg:grid-cols-3">
            {c.locked.map((l, i) => {
              const open = !!state.unlocked[l.id];
              return (
                <article key={l.id} className={`card ${open ? "border-ok/50" : "opacity-90"}`}>
                  <div className="flex items-center justify-between">
                    <span className="font-display text-3xl text-muted/60">{String(i + 3).padStart(2, "0")}</span>
                    <span className={`text-xs font-bold uppercase tracking-wider ${open ? "text-ok" : "text-muted"}`}>{open ? "Unlocked" : "🔒 Locked"}</span>
                  </div>
                  <h3 className="font-bold text-lg mt-3">{l.title}</h3>
                  {open
                    ? <div className="text-sm mt-2 whitespace-pre-line leading-relaxed">{state.content[l.id] || l.blurb}</div>
                    : <><p className="text-sm text-muted mt-2">{l.blurb}</p><p className="text-xs text-highlight mt-3 uppercase tracking-wider font-bold">{l.unlocksWhen}</p></>}
                </article>
              );
            })}
          </div>
        </section>
        <p className="text-center text-xs text-muted pt-4">MONOS Technology · Multi-award winning agency 2024 &amp; 2025 · monostechnology.co.uk</p>
      </main>
    </div>
  );
}
