"use client";

import { useSyncExternalStore } from "react";

function subscribe(onChange: () => void) {
  const timer = window.setInterval(onChange, 30_000);
  return () => window.clearInterval(timer);
}

/** Current minute; `null` on the server so the static shell stays deterministic. */
const now = () => Math.floor(Date.now() / 60_000) * 60_000;
const serverNow = () => null;

/** Compte à rebours discret (jours · heures · minutes). */
export function Countdown({ target }: { target: number }) {
  const current = useSyncExternalStore(subscribe, now, serverNow);
  if (current === null) return <div className="h-[3.4rem]" aria-hidden />;
  const remaining = target - current;
  if (remaining <= 0) {
    return <p className="flex h-[3.4rem] items-center text-sm text-pierre">Le grand jour est arrivé.</p>;
  }
  const units = [
    { value: Math.floor(remaining / 86_400_000), label: "jours" },
    { value: Math.floor(remaining / 3_600_000) % 24, label: "heures" },
    { value: Math.floor(remaining / 60_000) % 60, label: "minutes" },
  ];
  return (
    <dl className="flex h-[3.4rem] items-center gap-6" aria-label="Temps restant avant la cérémonie">
      {units.map((u) => (
        <div key={u.label} className="flex flex-col-reverse">
          <dt className="text-[0.68rem] font-medium uppercase tracking-[0.2em] text-pierre">{u.label}</dt>
          <dd className="text-2xl font-light tabular-nums">{u.value}</dd>
        </div>
      ))}
    </dl>
  );
}
