"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const ICONS: Record<string, React.ReactNode> = {
  overview: <path d="M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z" />,
  form: <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6zm-1 7V3.5L18.5 9H13zM8 13h8v2H8v-2zm0 4h5v2H8v-2z" />,
  meeting: <path d="M17 10.5V7a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-3.5l4 4v-11l-4 4z" />,
  agreement: <path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a1 1 0 0 0 0-1.41l-2.34-2.34a1 1 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z" />,
  payment: <path d="M20 4H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2zm0 14H4v-6h16v6zm0-10H4V6h16v2z" />,
  strategy: <path d="M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4L9 16.2z" />,
};
const ITEMS = [
  { id: "overview", label: "Overview", path: "" },
  { id: "form", label: "Consultation form", path: "/form" },
  { id: "meeting", label: "Consultation meeting", path: "/meeting" },
  { id: "agreement", label: "Agreement", path: "/agreement" },
  { id: "payment", label: "Payment", path: "/payment" },
  { id: "strategy", label: "Your strategy", path: "/strategy" },
];
export const TITLES: Record<string, string> = { "": "Overview", "/form": "Consultation form", "/meeting": "Consultation meeting", "/agreement": "Agreement", "/payment": "Payment", "/strategy": "Your strategy" };

export function ShellNav({ slug, stages }: { slug: string; stages: { id: string; state: "done" | "now" | "locked" }[] }) {
  const path = usePathname();
  const base = `/consult/${slug}`;
  const st = (id: string) => stages.find((s) => s.id === id)?.state;
  const link = (it: (typeof ITEMS)[number]) => {
    const href = base + it.path;
    const s = st(it.id);
    return (
      <Link key={it.id} href={href} className={path === href ? "on" : ""}>
        <svg viewBox="0 0 24 24" fill="currentColor">{ICONS[it.id]}</svg>{it.label}
        {s === "done" && <span className="mg-done">✓</span>}
        {s === "locked" && <span className="mg-soon">LOCKED</span>}
        {s === "now" && it.id === "form" && <span className="mg-badge">1</span>}
      </Link>
    );
  };
  return (
    <nav className="mg-nav" aria-label="Portal sections">
      <div className="mg-nav-label">Portal</div>
      {ITEMS.slice(0, 3).map(link)}
      <div className="mg-nav-label">Account</div>
      {ITEMS.slice(3, 5).map(link)}
      <div className="mg-nav-label">Delivery</div>
      {ITEMS.slice(5).map(link)}
    </nav>
  );
}

export function TopTitle({ slug, sub }: { slug: string; sub: string }) {
  const path = usePathname();
  const t = TITLES[path.replace(`/consult/${slug}`, "")] ?? "Overview";
  return <div><h1>{t}</h1><div className="sub">{sub}</div></div>;
}
