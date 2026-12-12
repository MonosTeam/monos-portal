"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { signAgreement } from "../../actions";

export function SignForm({ slug, clientName, readOnly }: { slug: string; clientName: string; readOnly: boolean }) {
  const [name, setName] = useState("");
  const [agree, setAgree] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  async function sign() {
    setErr(null);
    if (name.trim().length < 3) return setErr("Type your full name to sign.");
    if (!agree) return setErr("Tick the box to confirm you agree.");
    setBusy(true);
    try { await signAgreement(slug, name.trim()); router.refresh(); }
    catch (e) { setErr((e as Error).message); setBusy(false); }
  }
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <p className="muted" style={{ margin: 0 }}>Read the agreement, then type your full name below. This counts as your signature.</p>
      <div className="mg-field"><label htmlFor="sig">Full name</label><input id="sig" className="mg-input" placeholder={clientName} value={name} onChange={(e) => setName(e.target.value)} disabled={readOnly} /></div>
      {name.trim() && <p style={{ margin: 0, fontFamily: "'Brush Script MT', 'Segoe Script', cursive", fontSize: 30 }}>{name}</p>}
      <label className="mg-check"><input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} disabled={readOnly} /> I have read and agree to this agreement, and I&apos;m authorised to sign for the business.</label>
      {err && <p className="mg-alert red" style={{ margin: 0 }}>{err}</p>}
      <button className="mg-btn primary lg block" onClick={sign} disabled={busy || readOnly}>{readOnly ? "Admin preview, signing disabled" : busy ? "Signing…" : "Sign agreement"}</button>
    </div>
  );
}
