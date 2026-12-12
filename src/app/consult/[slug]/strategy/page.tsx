import { getState, requireConsultClient } from "@/lib/consult/server";

export const dynamic = "force-dynamic";

export default async function StrategyPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { client: c } = await requireConsultClient(slug);
  const state = await getState(slug);
  return (
    <>
      <p className="muted" style={{ margin: 0 }}>These sections unlock as Aisha delivers your plan.</p>
      <div className="mg-grid mg-g3">
        {c.locked.map((l, i) => {
          const open = !!state.unlocked[l.id];
          return (
            <article key={l.id} className="mg-card" style={open ? { borderColor: "var(--green)" } : { opacity: .85 }}>
              <div className="mg-card-h"><span className="mg-eyebrow">{String(i + 1).padStart(2, "0")}</span><span className={`mg-chip ${open ? "green" : ""}`}>{open ? "Unlocked" : "🔒 Locked"}</span></div>
              <h3 style={{ fontSize: 17 }}>{l.title}</h3>
              {open
                ? <div className="mg-prose" style={{ marginTop: 8 }}>{state.content[l.id] || l.blurb}</div>
                : <><p className="muted" style={{ margin: "8px 0 0" }}>{l.blurb}</p><p className="mg-eyebrow" style={{ color: "var(--amber)", marginTop: 12 }}>{l.unlocksWhen}</p></>}
            </article>
          );
        })}
      </div>
    </>
  );
}
