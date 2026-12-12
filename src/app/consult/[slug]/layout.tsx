import { Montserrat } from "next/font/google";
import { getDraft, getState, getSubmission, journey, requireConsultClient, saveState } from "@/lib/consult/server";
import { sendEmail, ADMIN_EMAIL } from "@/lib/email";
import { requireUser } from "@/lib/data";
import { ShellNav, TopTitle } from "./ShellNav";
import "./mg.css";

const mont = Montserrat({ variable: "--font-mg", subsets: ["latin"], weight: ["400", "500", "600", "700", "800"] });

export const dynamic = "force-dynamic";
export const metadata = { title: "MONOS Client Portal" };

export default async function ConsultLayout({ children, params }: { children: React.ReactNode; params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { client: c, isAdmin } = await requireConsultClient(slug);
  const { user } = await requireUser();
  const [draft, sub, state] = await Promise.all([getDraft(slug), getSubmission(slug), getState(slug)]);
  if (!isAdmin && !state.firstSeenAt) {
    // First visit by the client: record it and tell Aisha (never emails the client).
    state.firstSeenAt = new Date().toISOString();
    try {
      await saveState(slug, state);
      await sendEmail({
        to: ADMIN_EMAIL,
        subject: `${c.clientName} has logged in to their portal`,
        html: `<p><b>${c.clientName}</b> (${user.email ?? ""}) just opened their consultation portal for the first time.</p><p>You'll get another email when they submit the form.</p><p><a href="${process.env.NEXT_PUBLIC_SITE_URL || ""}/admin/consultations#${slug}">Open in admin</a></p>`,
      });
    } catch (e) {
      console.error("[consult] first-visit alert failed", e);
    }
  }
  const stages = journey(c, state, !!sub, !!draft);
  const name = String(sub?.answers.full_name ?? draft?.answers.full_name ?? c.clientName);
  const business = String(sub?.answers.business_name ?? draft?.answers.business_name ?? "");
  const initials = name.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();

  return (
    <div className={`mg ${mont.variable}`}>
      <div className="mg-shell">
        <div className="mg-rail" aria-hidden />
        <aside className="mg-sidebar">
          <div className="mg-brand">
            <svg width="38" height="38" viewBox="0 0 100 100" role="img" aria-label="MONOS Group"><rect width="100" height="100" rx="22" fill="#0F9148" /><polygon points="22,74 22,28 34,28 50,50 66,28 78,28 78,74 66,74 66,48 50,70 34,48 34,74" fill="#fff" /></svg>
            <div className="mg-brand-words"><b>MONOS</b><span>GROUP</span></div>
          </div>
          <div className="mg-tag"><span className="mg-avatar">{initials}</span><div><b>{c.businessLabel}</b>Client portal for {business || c.clientName}</div></div>
          <ShellNav slug={slug} stages={stages.map((s) => ({ id: s.id, state: s.state }))} />
          <div className="mg-side-foot">
            {isAdmin && <a href="/admin/consultations" style={{ color: "#A9B4AD", fontSize: 12, fontWeight: 600, textDecoration: "none" }}>← Back to admin</a>}
            <form action="/auth/signout" method="post"><button>Sign out</button></form>
            <a className="mg-powered" href="https://monostechnology.co.uk" target="_blank" rel="noopener noreferrer"><span className="pb">Powered by</span><span><span className="mg-mt-word">MONOS<i className="mg-mt-dot" /></span><span className="mg-mt-tech">Technology</span></span></a>
          </div>
        </aside>
        <div className="mg-main">
          <header className="mg-topbar">
            <TopTitle slug={slug} sub={`${business || c.clientName} · ${c.businessLabel}`} />
            <div className="mg-spacer" />
            <div className="mg-userchip"><div className="who"><b>{name}</b><span>{isAdmin ? "Admin preview" : user.email}</span></div><span className="mg-avatar">{initials}</span></div>
          </header>
          {isAdmin && <div className="mg-banner">Admin preview: you are seeing {c.clientName}&apos;s portal exactly as they see it. Nothing you type here is saved.</div>}
          <main className="mg-content">{children}</main>
          <footer className="mg-footer">MONOS Group Client Portal · {business || c.clientName} · Questions? Contact your MONOS team.</footer>
        </div>
      </div>
    </div>
  );
}
