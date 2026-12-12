"use client";
import { useEffect, useState } from "react";

export function Countdown({ to, done }: { to: string; done?: string }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => { setNow(Date.now()); const t = setInterval(() => setNow(Date.now()), 30_000); return () => clearInterval(t); }, []);
  if (now === null) return <span className="opacity-0">00d 00h 00m</span>;
  const ms = new Date(to).getTime() - now;
  if (ms <= 0) return <span>{done ?? "Now"}</span>;
  const d = Math.floor(ms / 864e5), h = Math.floor((ms % 864e5) / 36e5), m = Math.floor((ms % 36e5) / 6e4);
  return <span className="tabular-nums">{d > 0 && `${d}d `}{h}h {String(m).padStart(2, "0")}m</span>;
}
