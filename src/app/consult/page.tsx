"use client";
import { useActionState } from "react";
import { Logo } from "@/components/Logo";
import { consultLogin } from "./actions";

export default function ConsultLogin() {
  const [error, action, pending] = useActionState(consultLogin, null);
  return (
    <main className="min-h-screen grid place-items-center px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center"><Logo className="text-lg" /></div>
        <form action={action} className="card space-y-4">
          <div>
            <p className="text-xs font-bold tracking-[.2em] text-brand uppercase">Private client portal</p>
            <h1 className="h1 mt-2">Your consultation</h1>
            <p className="text-sm text-muted mt-2">Sign in with the login and access code from your invitation.</p>
          </div>
          <div>
            <label className="label" htmlFor="login">Login (email or client ID)</label>
            <input id="login" name="login" required autoComplete="username" className="input" />
          </div>
          <div>
            <label className="label" htmlFor="code">Access code</label>
            <input id="code" name="code" type="password" required autoComplete="current-password" className="input uppercase tracking-widest" />
          </div>
          <button className="btn w-full" disabled={pending}>{pending ? "Signing in…" : "Enter portal"}</button>
          {error && <p className="text-sm text-bad text-center">{error}</p>}
        </form>
        <p className="text-center text-xs text-muted mt-6">MONOS Technology · Multi-award winning agency</p>
      </div>
    </main>
  );
}
