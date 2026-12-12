"use client";
import { useEffect, useRef, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import { FORM, requiredMissing, type Answers, type Field } from "@/lib/consult/config";
import { getUploadUrl, saveDraft, submitConsultation } from "../../actions";

type FileRef = { path: string; name: string };
type Row = Record<string, unknown>;

export function ConsultForm({ initialAnswers, initialFiles, submittedAt, backHref, slug, readOnly = false }: { initialAnswers: Answers; initialFiles: FileRef[]; submittedAt: string | null; backHref: string; slug: string; readOnly?: boolean }) {
  const [answers, setAnswers] = useState<Answers>(() => {
    const a = { ...initialAnswers };
    for (const s of FORM) for (const f of s.fields) if (f.type === "repeat" && !Array.isArray(a[f.id])) a[f.id] = Array.from({ length: f.min }, () => ({}));
    return a;
  });
  const [files, setFiles] = useState<FileRef[]>(initialFiles);
  const [step, setStep] = useState(0);
  const [saved, setSaved] = useState<string>(submittedAt ? "Submitted" : "");
  const [upload, setUpload] = useState<string | null>(null);
  const [missing, setMissing] = useState<string[]>([]);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const dirty = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  function set(id: string, v: unknown) { dirty.current = true; setAnswers((a) => ({ ...a, [id]: v })); }

  useEffect(() => {
    if (!dirty.current || readOnly) return;
    setSaved("Saving…");
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      try { await saveDraft(slug, answers, files); setSaved(`Saved ${new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}`); }
      catch { setSaved("Not saved, check your connection"); }
    }, 1200);
  }, [answers, files, slug, readOnly]);

  async function onFiles(list: FileList | null) {
    if (!list?.length || readOnly) return;
    const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { auth: { persistSession: false } });
    const added: FileRef[] = [];
    for (const file of Array.from(list)) {
      if (file.size > 50 * 1024 * 1024) { setUpload(`${file.name} is over 50MB. Please share it as a link instead.`); continue; }
      setUpload(`Uploading ${file.name}…`);
      try {
        const { path, token } = await getUploadUrl(slug, file.name);
        const { error } = await sb.storage.from("client-files").uploadToSignedUrl(path, token, file);
        if (error) throw error;
        added.push({ path, name: file.name });
      } catch (e) { setUpload(`${file.name}: ${(e as Error).message}`); return; }
    }
    dirty.current = true;
    setFiles((f) => [...f, ...added]);
    setUpload(added.length ? `${added.length} file${added.length > 1 ? "s" : ""} uploaded.` : null);
  }

  async function submit() {
    const m = requiredMissing(answers);
    setMissing(m);
    if (m.length) { window.scrollTo({ top: 0, behavior: "smooth" }); return; }
    setBusy(true);
    try {
      const r = await submitConsultation(slug, answers, files);
      if (!r.ok) setMissing(r.missing); else { setDone(true); setSaved("Submitted"); window.scrollTo({ top: 0, behavior: "smooth" }); }
    } catch (e) { setMissing([(e as Error).message]); }
    setBusy(false);
  }

  const go = (i: number) => { setStep(i); window.scrollTo({ top: 0 }); };

  if (done) return (
    <section className="mg-card mg-lock" style={{ marginTop: 18 }}>
      <span className="ic" style={{ background: "var(--green)", color: "#fff", borderColor: "var(--green)" }}>✓</span>
      <h3 style={{ fontSize: 20 }}>Thank you, it&apos;s with Aisha</h3>
      <p className="muted" style={{ margin: 0, maxWidth: 420 }}>Aisha will review everything before your consultation. You can update your answers any time before the meeting.</p>
      <div style={{ display: "flex", gap: 10, marginTop: 8 }}><a href={backHref} className="mg-btn primary">Back to overview</a><button className="mg-btn" onClick={() => setDone(false)}>Edit answers</button></div>
    </section>
  );

  const section = FORM[step];
  const sectionMissing = (i: number) => requiredMissing(answers, [FORM[i]]).length > 0;
  return (
    <div style={{ marginTop: 18, display: "flex", flexDirection: "column", gap: 16 }}>
      {missing.length > 0 && (
        <div className="mg-alert red">
          <b>Almost there. Please complete:</b>
          <ul style={{ margin: "6px 0 0", paddingLeft: 18 }}>{missing.slice(0, 10).map((m) => <li key={m}>{m}</li>)}</ul>
        </div>
      )}
      <div className="mg-tabs" role="tablist">
        {FORM.map((s, i) => (
          <button key={s.id} onClick={() => go(i)} className={i === step ? "on" : !sectionMissing(i) ? "ok" : ""}>{!sectionMissing(i) && i !== step ? "✓ " : `${i + 1}. `}{s.title}</button>
        ))}
      </div>
      <div className="mg-progress"><div style={{ width: `${((step + 1) / FORM.length) * 100}%` }} /></div>

      <section className="mg-card">
        <p className="mg-eyebrow">Step {step + 1} of {FORM.length}</p>
        <h2 style={{ fontSize: 22, marginTop: 4 }}>{section.title}</h2>
        {section.intro && <p className="muted" style={{ margin: "4px 0 0" }}>{section.intro}</p>}
        <div style={{ display: "flex", flexDirection: "column", gap: 22, marginTop: 20 }}>
          {section.fields.map((f) => <FieldInput key={f.id} f={f} value={answers[f.id]} onChange={(v) => set(f.id, v)} files={files} onFiles={onFiles} removeFile={(p) => { dirty.current = true; setFiles((x) => x.filter((y) => y.path !== p)); }} upload={upload} readOnly={readOnly} />)}
        </div>
      </section>

      <div className="mg-sticky">
        <button className="mg-btn" disabled={step === 0} onClick={() => go(step - 1)}>Back</button>
        <span className="muted" style={{ fontSize: 12 }}>{readOnly ? "Admin preview, not saved" : saved}</span>
        {step < FORM.length - 1
          ? <button className="mg-btn primary" onClick={() => go(step + 1)}>Next</button>
          : <button className="mg-btn primary" disabled={busy || readOnly} onClick={submit}>{busy ? "Sending…" : submittedAt ? "Update submission" : "Submit to Aisha"}</button>}
      </div>
    </div>
  );
}

function Q({ f, htmlFor }: { f: Field; htmlFor?: string }) {
  return (
    <>
      <label className="mg-q" htmlFor={htmlFor}>{f.label}{"required" in f && f.required && <span className="req"> *</span>}</label>
      {f.hint && <p className="mg-hint">{f.hint}</p>}
    </>
  );
}

function Options({ f, value, onChange, readOnly }: { f: Extract<Field, { type: "chips" | "choice" | "select" }>; value: unknown; onChange: (v: unknown) => void; readOnly: boolean }) {
  if (f.type !== "chips") {
    const v = String(value ?? "");
    return <div className="mg-opts">{f.options.map((o) => <button type="button" key={o} disabled={readOnly} className={`mg-opt ${v === o ? "on" : ""}`} onClick={() => onChange(v === o ? "" : o)}>{o}</button>)}</div>;
  }
  const arr = Array.isArray(value) ? (value as string[]) : [];
  const custom = arr.filter((v) => !f.options.includes(v));
  const toggle = (o: string) => {
    if (arr.includes(o)) return onChange(arr.filter((x) => x !== o));
    if (f.max && arr.length >= f.max) return onChange(f.max === 1 ? [o] : arr);
    onChange([...arr, o]);
  };
  return (
    <>
      <div className="mg-opts">{f.options.map((o) => <button type="button" key={o} disabled={readOnly} className={`mg-opt ${arr.includes(o) ? "on" : ""}`} onClick={() => toggle(o)}>{o}</button>)}</div>
      {f.other && <input className="mg-input" disabled={readOnly} placeholder="Something else? Type it here" defaultValue={custom.join(", ")}
        onBlur={(e) => onChange([...arr.filter((v) => f.options.includes(v)), ...e.target.value.split(",").map((s) => s.trim()).filter(Boolean)])} />}
      {f.max && <p className="mg-hint" style={{ margin: 0 }}>{arr.length}/{f.max} picked</p>}
    </>
  );
}

function FieldInput({ f, value, onChange, files, onFiles, removeFile, upload, readOnly }: {
  f: Field; value: unknown; onChange: (v: unknown) => void;
  files: FileRef[]; onFiles: (l: FileList | null) => void; removeFile: (p: string) => void; upload: string | null; readOnly: boolean;
}) {
  const id = `f-${f.id}`;
  switch (f.type) {
    case "textarea":
      return <div className="mg-field"><Q f={f} htmlFor={id} /><textarea id={id} className="mg-input" rows={f.rows ?? 3} placeholder={f.placeholder} value={String(value ?? "")} onChange={(e) => onChange(e.target.value)} readOnly={readOnly} /></div>;
    case "select":
    case "choice":
    case "chips":
      return <div className="mg-field"><Q f={f} /><Options f={f} value={value} onChange={onChange} readOnly={readOnly} /></div>;
    case "repeat": {
      const rows = (Array.isArray(value) ? value : []) as Row[];
      const update = (i: number, k: string, v: unknown) => onChange(rows.map((r, j) => (j === i ? { ...r, [k]: v } : r)));
      return (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {rows.map((r, i) => (
            <div key={i} className="mg-row">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span className="mg-eyebrow">{f.itemLabel} {i + 1}</span>
                {rows.length > f.min && !readOnly && <button type="button" className="mg-btn sm" style={{ padding: "4px 10px", fontSize: 12 }} onClick={() => onChange(rows.filter((_, j) => j !== i))}>Remove</button>}
              </div>
              <div className="mg-grid mg-g2">
                {f.fields.filter((sf) => sf.type !== "chips").map((sf) => (
                  <div key={sf.id} className="mg-field">
                    <Q f={sf} htmlFor={`${f.id}-${i}-${sf.id}`} />
                    <input id={`${f.id}-${i}-${sf.id}`} className="mg-input" readOnly={readOnly} placeholder={"placeholder" in sf ? sf.placeholder : undefined} value={String(r[sf.id] ?? "")} onChange={(e) => update(i, sf.id, e.target.value)} />
                  </div>
                ))}
              </div>
              {f.fields.filter((sf) => sf.type === "chips").map((sf) => (
                <div key={sf.id} className="mg-field"><Q f={sf} /><Options f={sf as Extract<Field, { type: "chips" }>} value={r[sf.id]} onChange={(v) => update(i, sf.id, v)} readOnly={readOnly} /></div>
              ))}
            </div>
          ))}
          {rows.length < f.max && !readOnly && <button type="button" className="mg-btn block" onClick={() => onChange([...rows, {}])}>+ Add {f.itemLabel.toLowerCase()}</button>}
        </div>
      );
    }
    case "files":
      return (
        <div className="mg-field"><Q f={{ ...f, hint: undefined }} />
          <label style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4, padding: "26px 12px", border: "2px dashed var(--line)", borderRadius: 12, background: "var(--surface-2)", cursor: readOnly ? "default" : "pointer", textAlign: "center" }}>
            <b>Tap to upload files</b><span className="mg-hint" style={{ margin: 0 }}>{f.hint}</span>
            <input type="file" multiple hidden disabled={readOnly} onChange={(e) => { onFiles(e.target.files); e.target.value = ""; }} />
          </label>
          {upload && <p className="mg-hint" style={{ margin: 0, color: "var(--amber)" }}>{upload}</p>}
          {files.length > 0 && <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: 6 }}>{files.map((x) => (
            <li key={x.path} className="mg-row" style={{ flexDirection: "row", justifyContent: "space-between", padding: "8px 12px" }}><span style={{ overflow: "hidden", textOverflow: "ellipsis" }}>📎 {x.name}</span>{!readOnly && <button type="button" className="mg-btn" style={{ padding: "3px 9px", fontSize: 12 }} onClick={() => removeFile(x.path)}>Remove</button>}</li>
          ))}</ul>}
        </div>
      );
    default:
      return <div className="mg-field"><Q f={f} htmlFor={id} /><input id={id} className="mg-input" readOnly={readOnly} type={f.type === "email" ? "email" : "text"} placeholder={f.placeholder} value={String(value ?? "")} onChange={(e) => onChange(e.target.value)} /></div>;
  }
}
