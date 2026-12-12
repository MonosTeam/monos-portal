import { fmtUK } from "@/lib/consult/config";
import { getState, requireConsultClient } from "@/lib/consult/server";
import { Locked } from "../Locked";
import { SignForm } from "./SignForm";

export const dynamic = "force-dynamic";

export default async function AgreementPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { client: c, isAdmin } = await requireConsultClient(slug);
  const a = (await getState(slug)).agreement ?? {};
  if (!a.ready) return <Locked title="Your agreement unlocks after your consultation" text="Once you and Aisha agree the plan at your meeting, your agreement will appear here to read and sign online. No printing or scanning." />;
  return (
    <div className="mg-grid mg-gmain">
      <section className="mg-card">
        <div className="mg-card-h"><h3>{a.title || "Service agreement"}</h3>{a.signedAt ? <span className="mg-chip green">Signed</span> : <span className="mg-chip amber">Awaiting your signature</span>}</div>
        {a.body && <div className="mg-doc mg-prose">{a.body}</div>}
        {a.fileUrl && <a href={a.fileUrl} target="_blank" rel="noreferrer" className="mg-btn" style={{ marginTop: 14 }}>Open the full agreement (PDF)</a>}
      </section>
      <section className="mg-card">
        <div className="mg-card-h"><h3>{a.signedAt ? "Signed" : "Sign online"}</h3></div>
        {a.signedAt ? (
          <div className="mg-alert green">
            Signed by <b>{a.signedName}</b> on {fmtUK(a.signedAt, { weekday: "long", day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" })} (UK time).
            <br />Next step: <a href={`/consult/${slug}/payment`}>Payment</a>.
          </div>
        ) : (
          <SignForm slug={slug} clientName={c.clientName} readOnly={isAdmin} />
        )}
      </section>
    </div>
  );
}
