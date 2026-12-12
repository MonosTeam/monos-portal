import Link from "next/link";
import { Logo } from "@/components/Logo";
import { fmtUK } from "@/lib/consult/config";
import { getDraft, getSubmission, requireConsultClient } from "@/lib/consult/server";
import { ConsultForm } from "./ConsultForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Consultation form · MONOS" };

export default async function FormPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { client: c, isAdmin } = await requireConsultClient(slug);
  const [draft, sub] = await Promise.all([getDraft(slug), getSubmission(slug)]);
  const start = draft ?? sub;
  const due = `${fmtUK(c.formDueISO, { weekday: "long", day: "numeric", month: "long" })}, ${fmtUK(c.formDueISO, { hour: "numeric", hour12: true }).replace(" ", "")}`;
  return (
    <div className="min-h-screen">
      <header className="border-b border-line bg-page/80 backdrop-blur sticky top-0 z-10">
        <div className="mx-auto max-w-3xl px-4 h-16 flex items-center justify-between">
          <Logo />
          <Link href={`/consult/${slug}`} className="btn-ghost">Back to portal</Link>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-8">
        {isAdmin && <p className="card border-highlight/60 text-sm text-highlight mb-6">Admin view: you are seeing this as the client sees it. Nothing you type here is saved.</p>}
        <p className="text-xs font-bold tracking-[.2em] text-brand uppercase">Pre-meeting consultation form</p>
        <h1 className="h1 mt-2">Tell us everything</h1>
        <p className="text-muted mt-3">Please complete by <b className="text-ink">{due}</b>. Your answers save automatically, so you can leave and come back. Fields marked <span className="text-brand">*</span> are required.</p>
        <ConsultForm initialAnswers={start?.answers ?? {}} initialFiles={start?.files ?? []} submittedAt={sub?.submittedAt ?? null} backHref={`/consult/${slug}`} slug={slug} readOnly={isAdmin} />
      </main>
    </div>
  );
}
