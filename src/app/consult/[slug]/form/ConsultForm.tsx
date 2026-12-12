"use client";
import { useEffect, useRef, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import { FORM, requiredMissing, type Answers, type Field } from "@/lib/consult/config";
import { getUploadUrl, saveDraft, submitConsultation } from "../../actions";

type FileRef = { path: string; name: string };
type Row = Record<string, string>;

export function ConsultForm({ initialAnswers, initialFiles, submittedAt, backHref, slug, readOnly = false }: { initialAnswers: Answers; initialFiles: FileRef[]; submittedAt: string | null; backHref: string; slug: string; readOnly?: boolean }) {
  const [answers, setAnswers] = useState<Answers>(() => {
    const a = { ...initialAnswers };
    for (const s of FORM) for (const f of s.fields) if (f.type === "repeat" && !Array.isArray(a[f.id])) a[f.id] = Array.from({ length: Math.max(f.min, 1) }, () => ({}));
    return a;
  });
  const [files, setFiles] = useState<FileRef[]>(initialFiles);
  const [step, setStep] = useState(0);
  const [saved, setSaved] = useState<string>(submittedAt ? "Submitted" : "");
  const [upload, setUpload] = useState<string | null>(null);
  const [missing, setMissing] = useState<string[]>([]);
  const [done, setDone] = useState<null | "ok">(null);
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
    }, 1500);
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
      if (!r.ok) setMissing(r.missing); else { setDone("ok"); setSaved("Submitted"); window.scrollTo({ top: 0, behavior: "smooth" }); }
    } catch (e) { setMissing([(e as Error).message]); }
    setBusy(false);
  }

  if (done) return (
    <div className="card mt-8 border-ok/60 text-center py-12">
      <p className="text-5xl">✓</p>
      <h2 className="font-display uppercase text-3xl tracking-wide mt-4">Thank you, it&apos;s with Aisha</h2>
      <p className="text-muted mt-3 max-w-md mx-auto">Aisha will review everything before your consultation. You can update your answers at any time before the meeting.</p>
      <div className="flex gap-3 justify-center mt-6"><a href={backHref} className="btn">Back to portal</a><button className="btn-ghost" onClick={() => setDone(null)}>Edit answers</button></div>
    </div>
  );

  const section = FORM[step];
  return (
    <div className="mt-8">
      {missing.length > 0 && (
        <div className="card border-bad/60 mb-6">
          <p className="font-bold text-bad">Almost there. Please complete:</p>
          <ul className="text-sm mt-2 list-disc pl-5 space-y-0.5">{missing.slice(0, 12).map((m) => <li key={m}>{m}</li>)}</ul>
          {missing.length > 12 && <p className="text-sm text-muted mt-1">…and {missing.length - 12} more</p>}
        </div>
      )}
      <nav className="flex gap-1.5 overflow-x-auto pb-2" aria-label="Form sections">
        {FORM.map((s, i) => (
          <button key={s.id} onClick={() => setStep(i)} className={`whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-bold uppercase tracking-wider border ${i === step ? "bg-brand border-brand text-white" : "border-line text-muted hover:text-ink"}`}>
            {String(i + 1).padStart(2, "0")} {s.title}
          </button>
        ))}
      </nav>
      <div className="h-1 rounded-full bg-field mt-3 overflow-hidden"><div className="h-full bg-brand transition-all" style={{ width: `${((step + 1) / FORM.length) * 100}%` }} /></div>

      <section className="card mt-6">
        <p className="font-display text-5xl text-brand/80 leading-none">{String(step + 1).padStart(2, "0")}</p>
        <h2 className="font-display uppercase text-3xl tracking-wide mt-3">{section.title}</h2>
        {section.intro && <p className="text-muted mt-2">{section.intro}</p>}
        <div className="mt-6 space-y-5">
          {section.fields.map((f) => <FieldInput key={f.id} f={f} value={answers[f.id]} onChange={(v) => set(f.id, v)} files={files} onFiles={onFiles} removeFile={(p) => { dirty.current = true; setFiles((x) => x.filter((y) => y.path !== p)); }} upload={upload} />)}
        </div>
      </section>

      <div className="flex items-center justify-between gap-3 mt-6 sticky bottom-0 bg-page/90 backdrop-blur py-4 border-t border-line">
        <button className="btn-ghost" disabled={step === 0} onClick={() => { setStep(step - 1); window.scrollTo({ top: 0 }); }}>Back</button>
        <span className="text-xs text-muted">{saved}</span>
        {step < FORM.length - 1
          ? <button className="btn" onClick={() => { setStep(step + 1); window.scrollTo({ top: 0 }); }}>Next</button>
          : <button className="btn" disabled={busy || readOnly} onClick={submit}>{busy ? "Sending…" : submittedAt ? "Update submission" : "Submit to Aisha"}</button>}
      </div>
    </div>
  );
}

function Label({ f, htmlFor }: { f: Field; htmlFor?: string }) {
  return (
    <>
      <label className="label !text-ink" htmlFor={htmlFor}>{f.label}{"required" in f && f.required && <span className="text-brand"> *</span>}</label>
      {f.hint && <p className="text-xs text-muted -mt-1 mb-2">{f.hint}</p>}
    </>
  );
}

function FieldInput({ f, value, onChange, files, onFiles, removeFile, upload }: {
  f: Field; value: unknown; onChange: (v: unknown) => void;
  files: FileRef[]; onFiles: (l: FileList | null) => void; removeFile: (p: string) => void; upload: string | null;
}) {
  const id = `f-${f.id}`;
  switch (f.type) {
    case "textarea":
      return <div><Label f={f} htmlFor={id} /><textarea id={id} className="input" rows={f.rows ?? 3} placeholder={f.placeholder} value={String(value ?? "")} onChange={(e) => onChange(e.target.value)} /></div>;
    case "select":
      return (
        <div><Label f={f} htmlFor={id} />
          <select id={id} className="input" value={String(value ?? "")} onChange={(e) => onChange(e.target.value)}>
            <option value="">Choose…</option>{f.options.map((o) => <option key={o}>{o}</option>)}
          </select>
        </div>
      );
    case "chips": {
      const arr = Array.isArray(value) ? (value as string[]) : [];
      const custom = arr.filter((v) => !f.options.includes(v));
      const toggle = (o: string) => onChange(arr.includes(o) ? arr.filter((x) => x !== o) : f.max && arr.length >= f.max ? arr : [...arr, o]);
      return (
        <div><Label f={f} />
          <div className="flex flex-wrap gap-2">
            {f.options.map((o) => (
              <button type="button" key={o} onClick={() => toggle(o)} className={`rounded-full border px-3 py-1.5 text-sm ${arr.includes(o) ? "bg-brand border-brand text-white" : "border-line bg-field text-muted hover:text-ink"}`}>{o}</button>
            ))}
          </div>
          {f.other && <input className="input mt-2" placeholder="Other (separate with commas)" defaultValue={custom.join(", ")}
            onBlur={(e) => onChange([...arr.filter((v) => f.options.includes(v)), ...e.target.value.split(",").map((s) => s.trim()).filter(Boolean)])} />}
          {f.max && <p className="text-xs text-muted mt-1">{arr.filter((v) => f.options.includes(v)).length}/{f.max} selected</p>}
        </div>
      );
    }
    case "repeat": {
      const rows = (Array.isArray(value) ? value : []) as Row[];
      const update = (i: number, k: string, v: string) => onChange(rows.map((r, j) => (j === i ? { ...r, [k]: v } : r)));
      return (
        <div className="space-y-4">
          {rows.map((r, i) => (
            <div key={i} className="rounded-2xl border border-line bg-field/60 p-4">
              <div className="flex items-center justify-between mb-3">
                <p className="font-bold uppercase tracking-wider text-sm text-brand">{f.itemLabel} {i + 1}</p>
                {rows.length > Math.max(f.min, 1) && <button type="button" className="text-xs text-muted hover:text-bad" onClick={() => onChange(rows.filter((_, j) => j !== i))}>Remove</button>}
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {f.fields.map((sf) => (
                  <div key={sf.id} className={sf.type === "textarea" || sf.id.startsWith("reason") || sf.id === "weakness" ? "sm:col-span-2" : ""}>
                    <Label f={sf} htmlFor={`${f.id}-${i}-${sf.id}`} />
                    {sf.type === "textarea"
                      ? <textarea id={`${f.id}-${i}-${sf.id}`} className="input" rows={2} value={r[sf.id] ?? ""} onChange={(e) => update(i, sf.id, e.target.value)} />
                      : <input id={`${f.id}-${i}-${sf.id}`} className="input" type={sf.type === "url" ? "url" : "text"} placeholder={"placeholder" in sf ? sf.placeholder : sf.type === "url" ? "https://" : undefined} value={r[sf.id] ?? ""} onChange={(e) => update(i, sf.id, e.target.value)} />}
                  </div>
                ))}
              </div>
            </div>
          ))}
          {rows.length < f.max && <button type="button" className="btn-ghost w-full" onClick={() => onChange([...rows, {}])}>+ Add {f.itemLabel.toLowerCase()}</button>}
        </div>
      );
    }
    case "files":
      return (
        <div><Label f={f} />
          <label className="flex flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-line bg-field/60 py-8 cursor-pointer hover:border-brand text-center">
            <span className="font-bold">Click to upload files</span><span className="text-xs text-muted">{f.hint}</span>
            <input type="file" multiple className="hidden" onChange={(e) => { onFiles(e.target.files); e.target.value = ""; }} />
          </label>
          {upload && <p className="text-sm text-highlight mt-2">{upload}</p>}
          {files.length > 0 && <ul className="mt-3 space-y-1.5">{files.map((x) => (
            <li key={x.path} className="flex items-center justify-between rounded-xl bg-field border border-line px-3 py-2 text-sm"><span className="truncate">📎 {x.name}</span><button type="button" className="text-xs text-muted hover:text-bad ml-3" onClick={() => removeFile(x.path)}>Remove</button></li>
          ))}</ul>}
        </div>
      );
    default:
      return <div><Label f={f} htmlFor={id} /><input id={id} className="input" type={f.type === "url" ? "url" : f.type === "email" ? "email" : "text"} placeholder={f.placeholder ?? (f.type === "url" ? "https://" : undefined)} value={String(value ?? "")} onChange={(e) => onChange(e.target.value)} /></div>;
  }
}
