import { fmtUK } from "@/lib/consult/config";
import { getState, requireConsultClient } from "@/lib/consult/server";
import { Locked } from "../Locked";

export const dynamic = "force-dynamic";

export default async function PaymentPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  await requireConsultClient(slug);
  const state = await getState(slug);
  const a = state.agreement ?? {};
  const p = state.payment ?? {};
  if (!a.signedAt) return <Locked title="Payment unlocks once your agreement is signed" text="After you sign your agreement, your payment details will appear here." />;
  if (!p.ready) return <Locked title="Your invoice is being prepared" text="Thanks for signing. Your payment details will appear here shortly." />;
  return (
    <div className="mg-grid mg-gmain">
      <section className="mg-hero">
        <p className="mg-eyebrow">{p.paidAt ? "Paid" : "Amount due"}</p>
        <h2 className="num">{p.amount}</h2>
        {p.description && <p style={{ color: "#C9D2CD", margin: "10px 0 0" }} className="mg-prose">{p.description}</p>}
        {p.paidAt
          ? <div className="mg-countbox"><span className="k">Payment received</span><span className="v">{fmtUK(p.paidAt, { day: "numeric", month: "long", year: "numeric" })}</span></div>
          : p.link && <a href={p.link} target="_blank" rel="noreferrer" className="mg-btn primary lg" style={{ marginTop: 20 }}>Pay securely now</a>}
      </section>
      <section className="mg-card">
        <div className="mg-card-h"><h3>{p.paidAt ? "Thank you" : "How it works"}</h3>{p.paidAt ? <span className="mg-chip green">Paid</span> : <span className="mg-chip amber">Awaiting payment</span>}</div>
        {p.paidAt
          ? <p style={{ margin: 0 }}>Your payment is confirmed. Your strategy sections will unlock in the portal as each one is delivered.</p>
          : <>
              <p style={{ margin: 0 }}>Pay by card or PayPal using the secure button. Once MONOS confirms your payment, this step turns green and your strategy work begins.</p>
              {p.bankNote && <p className="mg-prose" style={{ marginTop: 12 }}>{p.bankNote}</p>}
            </>}
      </section>
    </div>
  );
}
