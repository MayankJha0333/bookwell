"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "@/components/ui";
import { getSettings, resetDemo, saveSettings, useDataVersion } from "@/lib/store";
import type { Settings } from "@/lib/types";

const SQL = `ALTER TABLE bookings ADD CONSTRAINT no_double_booking
EXCLUDE USING gist (
  staff_id WITH =,
  tstzrange(start_at, blocked_until) WITH &&
) WHERE (status = 'confirmed');`;

export default function SettingsPage() {
  const version = useDataVersion();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const current = useMemo(() => (mounted ? getSettings() : null), [mounted, version]);
  const [form, setForm] = useState<Settings | null>(null);
  useEffect(() => {
    if (current && !form) setForm(current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current]);

  if (!mounted || !form) return null;

  const set = <KEY extends keyof Settings>(k: KEY, v: Settings[KEY]) =>
    setForm({ ...form, [k]: v });

  return (
    <div className="mx-auto max-w-3xl">
      <p className="eyebrow">Settings</p>
      <h1 className="mt-1 font-display text-3xl font-semibold">Booking rules</h1>

      <div className="card-surface mt-7 space-y-5 p-7">
        <label className="block">
          <span className="mb-1.5 block text-[11px] uppercase tracking-widest2 text-sub">Business name</span>
          <input className="input" value={form.businessName} onChange={(e) => set("businessName", e.target.value)} />
        </label>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1.5 block text-[11px] uppercase tracking-widest2 text-sub">Minimum lead time</span>
            <select className="input" value={form.leadTimeMin} onChange={(e) => set("leadTimeMin", Number(e.target.value))}>
              <option value={0}>None — book instantly</option>
              <option value={60}>1 hour ahead</option>
              <option value={120}>2 hours ahead</option>
              <option value={240}>4 hours ahead</option>
              <option value={1440}>1 day ahead</option>
            </select>
          </label>
          <label className="block">
            <span className="mb-1.5 block text-[11px] uppercase tracking-widest2 text-sub">Booking window</span>
            <select className="input" value={form.maxAdvanceDays} onChange={(e) => set("maxAdvanceDays", Number(e.target.value))}>
              <option value={14}>2 weeks out</option>
              <option value={30}>30 days out</option>
              <option value={60}>60 days out</option>
              <option value={90}>90 days out</option>
            </select>
          </label>
          <label className="block">
            <span className="mb-1.5 block text-[11px] uppercase tracking-widest2 text-sub">Free cancellation until</span>
            <select className="input" value={form.cancellationHours} onChange={(e) => set("cancellationHours", Number(e.target.value))}>
              <option value={12}>12h before</option>
              <option value={24}>24h before</option>
              <option value={48}>48h before</option>
            </select>
          </label>
          <label className="block">
            <span className="mb-1.5 block text-[11px] uppercase tracking-widest2 text-sub">Slot granularity</span>
            <select className="input" value={form.slotStepMin} onChange={(e) => set("slotStepMin", Number(e.target.value))}>
              <option value={15}>Every 15 min</option>
              <option value={30}>Every 30 min</option>
              <option value={60}>Every hour</option>
            </select>
          </label>
        </div>

        <button
          onClick={() => {
            saveSettings(form);
            toast("Rules saved — the booking flow follows them immediately");
          }}
          className="btn-primary w-full"
        >
          Save rules
        </button>
      </div>

      {/* engineering note — the demo's favorite talking point */}
      <div className="card-surface mt-4 p-7">
        <p className="eyebrow">Under the hood</p>
        <h2 className="mt-2 font-display text-xl font-semibold">
          Why this system can't be double-booked
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-sub">
          Every booking attempt is re-validated against the freshest data in a
          single transaction — not just checked in the UI. In the production
          build the same rule lives in Postgres as an exclusion constraint, so
          even two simultaneous requests can't both win the same slot:
        </p>
        <pre className="mt-4 overflow-x-auto rounded-xl bg-inverse p-5 font-mono text-[12px] leading-relaxed text-champagne slim-scroll">
          {SQL}
        </pre>
        <p className="mt-3 text-xs text-sub/80">
          Try it: open the booking page in a second tab, pick the same slot in
          both, confirm both — one succeeds, one is rejected and re-offered
          fresh times.
        </p>
      </div>

      {/* danger zone */}
      <div className="mt-4 rounded-2xl border border-terra/40 p-7">
        <h2 className="font-display text-xl font-semibold text-terra">Demo data</h2>
        <p className="mt-2 text-sm text-sub">
          Clears every booking, edit and rule you've made on this device and
          regenerates the seeded calendar.
        </p>
        <button
          onClick={() => {
            resetDemo();
            toast("Demo reset — fresh seeded data loaded", "info");
          }}
          className="mt-4 rounded-full border border-terra px-6 py-2.5 text-[11px] font-medium uppercase tracking-widest2 text-terra transition hover:bg-terra hover:text-white"
        >
          Reset demo data
        </button>
      </div>
    </div>
  );
}
