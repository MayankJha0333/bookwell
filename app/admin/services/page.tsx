"use client";

import { useEffect, useMemo, useState } from "react";
import { Modal, ServiceMotif, toast } from "@/components/ui";
import { getServices, patchService, useDataVersion } from "@/lib/store";
import type { Service } from "@/lib/types";
import { cn, fmtDur, money } from "@/lib/utils";

export default function ServicesPage() {
  const version = useDataVersion();
  const [mounted, setMounted] = useState(false);
  const [editing, setEditing] = useState<Service | null>(null);
  useEffect(() => setMounted(true), []);

  const services = useMemo(() => (mounted ? getServices() : []), [mounted, version]);
  if (!mounted) return null;

  return (
    <div className="mx-auto max-w-6xl">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Services</p>
          <h1 className="mt-1 font-display text-3xl font-semibold">The menu</h1>
        </div>
        <p className="max-w-sm text-xs leading-relaxed text-sub">
          Duration and buffer feed the availability engine directly — change them
          here and the public booking slots update instantly.
        </p>
      </div>

      <div className="mt-7 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
        {services.map((s) => (
          <div
            key={s.id}
            className={cn(
              "card-surface flex flex-col p-6 transition",
              !s.active && "opacity-55"
            )}
          >
            <div className="flex items-start justify-between">
              <ServiceMotif motif={s.motif} className="h-10 w-10 text-gold" />
              <Toggle
                on={s.active}
                onChange={(v) => {
                  patchService(s.id, { active: v });
                  toast(v ? `${s.name} is bookable again` : `${s.name} hidden from booking`, "info");
                }}
              />
            </div>
            <h3 className="mt-4 font-display text-xl font-semibold leading-tight">{s.name}</h3>
            <p className="mt-1 text-xs italic text-sub">{s.tagline}</p>
            <div className="mt-4 flex flex-wrap gap-1.5 text-[11px]">
              <span className="chip">{s.category}</span>
              <span className="chip">{fmtDur(s.durationMin)}</span>
              <span className="chip">+{s.bufferMin}m buffer</span>
            </div>
            <div className="mt-auto flex items-end justify-between pt-5">
              <span className="font-display text-2xl font-semibold text-gold">{money(s.price)}</span>
              <button onClick={() => setEditing(s)} className="btn-ghost !px-4 !py-1.5 !text-[10px]">
                Edit
              </button>
            </div>
          </div>
        ))}
      </div>

      <EditService service={editing} onClose={() => setEditing(null)} />
    </div>
  );
}

function Toggle({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      onClick={() => onChange(!on)}
      aria-label="Toggle active"
      className={cn(
        "relative h-6 w-11 rounded-full transition",
        on ? "bg-sage" : "bg-line"
      )}
    >
      <span
        className={cn(
          "absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all",
          on ? "left-[22px]" : "left-0.5"
        )}
      />
    </button>
  );
}

function EditService({ service, onClose }: { service: Service | null; onClose: () => void }) {
  const [form, setForm] = useState({ name: "", durationMin: 60, bufferMin: 10, price: 0 });
  useEffect(() => {
    if (service) {
      setForm({
        name: service.name,
        durationMin: service.durationMin,
        bufferMin: service.bufferMin,
        price: service.price,
      });
    }
  }, [service]);

  if (!service) return null;

  const num = (v: string) => Math.max(0, Number(v) || 0);

  return (
    <Modal open={!!service} onClose={onClose} title={`Edit — ${service.name}`}>
      <div className="space-y-4">
        <label className="block">
          <span className="mb-1.5 block text-[11px] uppercase tracking-widest2 text-sub">Name</span>
          <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </label>
        <div className="grid grid-cols-3 gap-3">
          <label className="block">
            <span className="mb-1.5 block text-[11px] uppercase tracking-widest2 text-sub">Duration (min)</span>
            <input type="number" step={5} className="input" value={form.durationMin} onChange={(e) => setForm({ ...form, durationMin: num(e.target.value) })} />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-[11px] uppercase tracking-widest2 text-sub">Buffer (min)</span>
            <input type="number" step={5} className="input" value={form.bufferMin} onChange={(e) => setForm({ ...form, bufferMin: num(e.target.value) })} />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-[11px] uppercase tracking-widest2 text-sub">Price ($)</span>
            <input type="number" className="input" value={form.price} onChange={(e) => setForm({ ...form, price: num(e.target.value) })} />
          </label>
        </div>
        <p className="rounded-xl bg-gold/[0.07] px-4 py-3 text-xs leading-relaxed text-sub">
          A {form.durationMin}-min service + {form.bufferMin}-min buffer blocks{" "}
          <span className="font-medium text-gold">{form.durationMin + form.bufferMin} minutes</span>{" "}
          per appointment on the calendar.
        </p>
        <button
          onClick={() => {
            if (form.name.trim().length < 2 || form.durationMin < 5) {
              toast("Name and a duration of at least 5 min are required", "error");
              return;
            }
            patchService(service.id, form);
            toast("Service updated — slots recalculated");
            onClose();
          }}
          className="btn-primary w-full"
        >
          Save changes
        </button>
      </div>
    </Modal>
  );
}
