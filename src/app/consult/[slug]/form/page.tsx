import { fmtUK } from "@/lib/consult/config";
import { getDraft, getSubmission, requireConsultClient } from "@/lib/consult/server";
import { ConsultForm } from "./ConsultForm";

export const dynamic = "force-dynamic";

export default async function FormPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { client: c, isAdmin } = await requireConsultClient(slug);
  const [draft, sub] = await Promise.all([getDraft(slug), getSubmission(slug)]);
  const start = draft ?? sub;
  const due = `${fmtUK(c.formDueISO, { weekday: "long", day: "numeric", month: "long" })}, ${fmtUK(c.formDueISO, { hour: "numeric", hour12: true }).replace(" ", "")}`;
  return (
    <div style={{ maxWidth: 860, width: "100%" }}>
      <section className="mg-card" style={{ display: "flex", gap: 16, alignItems: "center", flexWrap: "wrap" }}>
        <div style={{ flex: 1, minWidth: 240 }}>
          <p className="mg-eyebrow">Before your consultation · about 10 minutes</p>
          <p style={{ margin: "6px 0 0" }}>Mostly tap-to-answer. Please complete by <b>{due}</b>. It saves as you go, so you can stop and come back.</p>
        </div>
        {sub && <span className="mg-chip green">Submitted {fmtUK(sub.submittedAt, { day: "numeric", month: "short" })}</span>}
      </section>
      <ConsultForm initialAnswers={start?.answers ?? {}} initialFiles={start?.files ?? []} submittedAt={sub?.submittedAt ?? null} backHref={`/consult/${slug}`} slug={slug} readOnly={isAdmin} />
    </div>
  );
}
